import React, { useMemo, useState } from 'react';
import { CheckCircle2, Info, XCircle } from 'lucide-react';
import type { InteractiveLabSpec } from '../../types/accounting';
import { formatYen, parseNumericString, useIsDark } from './tableUtils';

type FixedAssetLeaseSpec = Extract<InteractiveLabSpec, { type: 'fixed-asset-lease' }>;

interface Props {
  spec: FixedAssetLeaseSpec;
  nodeId: string;
  onComplete?: () => void;
}

interface DepRow {
  year: number;
  beginBook: number;
  dep: number;
  accumDep: number;
  endBook: number;
  note?: string;
}

export const FixedAssetAndLeaseSchedule: React.FC<Props> = ({ spec, onComplete }) => {
  const isDark = useIsDark();
  const [depMethod, setDepMethod] = useState<'straight' | 'declining200' | 'units'>('declining200');
  const [totalEstimatedUnits, setTotalEstimatedUnits] = useState<number>(10000);
  const [annualUnits, setAnnualUnits] = useState<number>(2500);

  const [leaseRegime, setLeaseRegime] = useState<'legacy-fin' | 'legacy-op' | 'new-2027'>('new-2027');
  const [interestMethod, setInterestMethod] = useState<'excluded' | 'included'>('excluded');

  const [quizInput, setQuizInput] = useState('');
  const [quizResult, setQuizResult] = useState<'ok' | 'ng' | null>(null);

  const depSchedule = useMemo<DepRow[]>(() => {
    const cost = spec.cost;
    const life = Math.max(1, spec.usefulLife);
    const salvage = Math.round(cost * spec.residualRate);
    const depreciable = Math.max(0, cost - salvage);
    const rows: DepRow[] = [];

    if (depMethod === 'straight') {
      let accum = 0;
      for (let y = 1; y <= life; y++) {
        const beginBook = cost - accum;
        const dep =
          y === life
            ? Math.max(0, depreciable - accum)
            : Math.round(depreciable / life);
        accum += dep;
        rows.push({
          year: y,
          beginBook,
          dep,
          accumDep: accum,
          endBook: cost - accum,
          note: `均等償却 (${Math.round((1 / life) * 1000) / 10}%)`,
        });
      }
      return rows;
    }

    if (depMethod === 'declining200') {
      const rate200 = spec.decliningRate ?? 2 / life;
      // 保証額（簡易学習用：取得原価 × (1/耐用年数) 相当の一定割合、または均等残存切替判定）
      const guaranteeThreshold = Math.round(cost * (1 / life) * 0.5);
      let accum = 0;
      let switched = false;
      let revisedYearsLeft = life;
      let revisedBase = cost;

      for (let y = 1; y <= life; y++) {
        const beginBook = cost - accum;
        const rawDep = Math.round(beginBook * rate200);
        let dep = rawDep;
        let note = `200%定率 (${Math.round(rate200 * 1000) / 10}%)`;

        if (!switched && rawDep < guaranteeThreshold && y < life) {
          switched = true;
          revisedBase = beginBook;
          revisedYearsLeft = life - y + 1;
        }
        if (switched) {
          dep =
            y === life
              ? Math.max(0, beginBook - salvage)
              : Math.round((revisedBase - salvage) / revisedYearsLeft);
          note = '保証額割れ→改定償却率で均等!';
        } else if (y === life) {
          dep = Math.max(0, beginBook - salvage);
          note = '最終年（残存価額調整）';
        }
        accum += dep;
        rows.push({
          year: y,
          beginBook,
          dep,
          accumDep: accum,
          endBook: cost - accum,
          note,
        });
      }
      return rows;
    }

    // Units of production
    let accum = 0;
    for (let y = 1; y <= life; y++) {
      const beginBook = cost - accum;
      const ratio = totalEstimatedUnits > 0 ? annualUnits / totalEstimatedUnits : 0;
      const raw = Math.round(depreciable * ratio);
      const dep = Math.min(raw, Math.max(0, depreciable - accum));
      accum += dep;
      rows.push({
        year: y,
        beginBook,
        dep,
        accumDep: accum,
        endBook: cost - accum,
        note: `利用実績 ${annualUnits.toLocaleString()} / ${totalEstimatedUnits.toLocaleString()}`,
      });
    }
    return rows;
  }, [spec, depMethod, totalEstimatedUnits, annualUnits]);

  const leaseSchedule = useMemo(() => {
    const years = Math.max(1, spec.leaseTermYears ?? spec.usefulLife ?? 5);
    const payment = spec.leasePaymentAnnual ?? Math.round(spec.cost / years);
    const pv = spec.presentValue ?? spec.cost;
    const rate = (spec.discountRatePct ?? 0) / 100;
    const totalPayments = payment * years;
    const totalInterest = Math.max(0, totalPayments - pv);

    const rows: {
      year: number;
      beginLiability: number;
      interest: number;
      principal: number;
      endLiability: number;
      assetDep: number;
      totalExpenseOnPL: number;
    }[] = [];

    let bal = pv;
    for (let y = 1; y <= years; y++) {
      const beginLiability = bal;
      let interest = 0;
      let principal = 0;
      let assetDep = 0;
      let totalExpenseOnPL = 0;

      if (leaseRegime === 'legacy-op') {
        totalExpenseOnPL = payment;
        rows.push({
          year: y,
          beginLiability: 0,
          interest: 0,
          principal: 0,
          endLiability: 0,
          assetDep: 0,
          totalExpenseOnPL,
        });
        continue;
      }

      if (leaseRegime === 'legacy-fin' && interestMethod === 'included') {
        // 利子込法: 資産=リース料総額、利息区分なし
        const totalBalStart = totalPayments - payment * (y - 1);
        assetDep = Math.round(totalPayments / years);
        rows.push({
          year: y,
          beginLiability: totalBalStart,
          interest: 0,
          principal: payment,
          endLiability: Math.max(0, totalBalStart - payment),
          assetDep,
          totalExpenseOnPL: assetDep,
        });
        continue;
      }

      // 利子抜法 or 2027.4新リース基準
      interest =
        y === years
          ? Math.max(0, payment - beginLiability)
          : rate > 0
            ? Math.round(beginLiability * rate)
            : Math.round(totalInterest / years);
      principal = payment - interest;
      bal = Math.max(0, beginLiability - principal);
      assetDep = y === years ? pv - Math.round(pv / years) * (years - 1) : Math.round(pv / years);
      totalExpenseOnPL = assetDep + interest;

      rows.push({
        year: y,
        beginLiability,
        interest,
        principal,
        endLiability: bal,
        assetDep,
        totalExpenseOnPL,
      });
    }
    return { rows, pv, payment, years, totalPayments };
  }, [spec, leaseRegime, interestMethod]);

  const targetYear1Value =
    spec.mode === 'depreciation'
      ? depSchedule[0]?.dep ?? 0
      : leaseSchedule.rows[0]?.assetDep ?? 0;

  const handleVerifyQuiz = () => {
    const parsed = Math.round(parseNumericString(quizInput));
    if (parsed === Math.round(targetYear1Value)) {
      setQuizResult('ok');
      onComplete?.();
    } else {
      setQuizResult('ng');
    }
  };

  const cardBg = isDark
    ? 'bg-slate-900/90 border-slate-700 text-slate-100'
    : 'bg-white border-slate-200 text-slate-900';

  return (
    <div className={`rounded-xl border p-4 shadow-sm space-y-4 ${cardBg}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 text-[11px] font-bold rounded-full bg-purple-600 text-white">
              {spec.mode === 'depreciation' ? '減価償却シミュレータ' : 'リース会計 新旧比較ラボ'}
            </span>
            <h3 className="text-base font-bold">
              {spec.title}（対象: {spec.assetName}）
            </h3>
          </div>
          <p className={`text-xs mt-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
            取得原価 / リース価額: <strong className="font-mono-num">{formatYen(spec.cost)} 円</strong> ／ 耐用年数・期間:{' '}
            <strong className="font-mono-num">{spec.usefulLife} 年</strong>
          </p>
        </div>
      </div>

      {spec.mode === 'depreciation' ? (
        <>
          {/* Method Toggle */}
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['straight', '定額法（毎年均等）'],
                ['declining200', '200%定率法（初年度厚め）'],
                ['units', '生産高比例法（利用量に比例）'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setDepMethod(key);
                  setQuizResult(null);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                  depMethod === key
                    ? 'bg-purple-600 text-white border-purple-600'
                    : isDark
                      ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {depMethod === 'units' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-lg border border-slate-300 dark:border-slate-700 p-3 text-xs">
              <label className="space-y-1">
                <div className="flex justify-between font-bold">
                  <span>総利用可能量（見積総生産高）</span>
                  <span className="font-mono-num">{totalEstimatedUnits.toLocaleString()}</span>
                </div>
                <input
                  type="range"
                  min={2000}
                  max={20000}
                  step={500}
                  value={totalEstimatedUnits}
                  onChange={(e) => setTotalEstimatedUnits(Number(e.target.value))}
                  className="w-full accent-purple-600"
                />
              </label>
              <label className="space-y-1">
                <div className="flex justify-between font-bold">
                  <span>各期の実際利用量</span>
                  <span className="font-mono-num">{annualUnits.toLocaleString()}</span>
                </div>
                <input
                  type="range"
                  min={500}
                  max={5000}
                  step={250}
                  value={annualUnits}
                  onChange={(e) => setAnnualUnits(Number(e.target.value))}
                  className="w-full accent-purple-600"
                />
              </label>
            </div>
          )}

          {depMethod === 'declining200' && (
            <div
              className={`rounded-lg border p-2.5 text-xs flex items-start gap-2 ${
                isDark ? 'bg-purple-950/30 border-purple-800 text-purple-200' : 'bg-purple-50 border-purple-200 text-purple-900'
              }`}
            >
              <Info className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                <strong>200%定率法と改定償却率のポイント：</strong>
                定額法償却率（1÷{spec.usefulLife}年）の2倍の率（
                {Math.round(((spec.decliningRate ?? 2 / spec.usefulLife) * 1000)) / 10}%）を未償却残高に掛けます。償却額が「償却保証額」を下回った年からは改定償却率で残りを均等償却します。
              </span>
            </div>
          )}

          {/* Visual Bar Chart + Schedule Table */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div
              className={`lg:col-span-5 rounded-lg border p-3 space-y-2 ${
                isDark ? 'bg-slate-950/60 border-slate-700' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="text-xs font-bold">年次・帳簿価額 vs 償却累計額</div>
              <div className="space-y-2">
                {depSchedule.map((r) => {
                  const pctBook = spec.cost > 0 ? Math.round((r.endBook / spec.cost) * 100) : 0;
                  const pctAccum = 100 - pctBook;
                  return (
                    <div key={r.year} className="space-y-0.5 text-[11px]">
                      <div className="flex justify-between font-mono-num">
                        <span className="font-bold">{r.year}年目</span>
                        <span>
                          償却費 {formatYen(r.dep)} / 期末簿価 {formatYen(r.endBook)}
                        </span>
                      </div>
                      <div className="h-3 w-full rounded-full overflow-hidden flex bg-slate-200 dark:bg-slate-700">
                        <div
                          className="bg-blue-600 transition-all duration-300"
                          style={{ width: `${pctBook}%` }}
                          title={`期末帳簿価額: ${formatYen(r.endBook)}`}
                        />
                        <div
                          className="bg-orange-500 transition-all duration-300"
                          style={{ width: `${pctAccum}%` }}
                          title={`減価償却累計額: ${formatYen(r.accumDep)}`}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="flex items-center gap-4 text-[10px] pt-1">
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-sm bg-blue-600 inline-block" /> 期末帳簿価額
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-sm bg-orange-500 inline-block" /> 減価償却累計額
                </span>
              </div>
            </div>

            <div className="lg:col-span-7 overflow-x-auto rounded-lg border border-slate-300 dark:border-slate-700">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className={isDark ? 'bg-slate-800' : 'bg-slate-100'}>
                    <th className="px-2.5 py-1.5 text-left">年次</th>
                    <th className="px-2.5 py-1.5 text-right">期首簿価</th>
                    <th className="px-2.5 py-1.5 text-right text-orange-600 dark:text-orange-400">
                      当期償却額
                    </th>
                    <th className="px-2.5 py-1.5 text-right">累計額</th>
                    <th className="px-2.5 py-1.5 text-right text-blue-600 dark:text-blue-400">
                      期末簿価
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {depSchedule.map((r) => (
                    <tr key={r.year}>
                      <td className="px-2.5 py-1.5 font-bold whitespace-nowrap">
                        第{r.year}期
                        {r.note && (
                          <div className="text-[10px] font-normal opacity-70">{r.note}</div>
                        )}
                      </td>
                      <td className="px-2.5 py-1.5 text-right font-mono-num">
                        {formatYen(r.beginBook)}
                      </td>
                      <td className="px-2.5 py-1.5 text-right font-mono-num font-bold text-orange-600 dark:text-orange-400">
                        {formatYen(r.dep)}
                      </td>
                      <td className="px-2.5 py-1.5 text-right font-mono-num">
                        {formatYen(r.accumDep)}
                      </td>
                      <td className="px-2.5 py-1.5 text-right font-mono-num font-bold text-blue-600 dark:text-blue-400">
                        {formatYen(r.endBook)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        /* Mode: lease-compare */
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setLeaseRegime('legacy-fin')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                  leaseRegime === 'legacy-fin'
                    ? 'bg-amber-600 text-white border-amber-600'
                    : isDark
                      ? 'bg-slate-800 border-slate-700 text-slate-300'
                      : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                旧基準（〜2027.3）ファイナンス・リース
              </button>
              <button
                type="button"
                onClick={() => setLeaseRegime('legacy-op')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                  leaseRegime === 'legacy-op'
                    ? 'bg-slate-600 text-white border-slate-600'
                    : isDark
                      ? 'bg-slate-800 border-slate-700 text-slate-300'
                      : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                旧基準（〜2027.3）オペレーティング・リース
              </button>
              <button
                type="button"
                onClick={() => setLeaseRegime('new-2027')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                  leaseRegime === 'new-2027'
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : isDark
                      ? 'bg-slate-800 border-slate-700 text-slate-300'
                      : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                2027.4 新リース基準（原則オンバランス）
              </button>
            </div>

            {leaseRegime === 'legacy-fin' && (
              <div className="inline-flex rounded-lg border border-slate-300 dark:border-slate-700 overflow-hidden text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setInterestMethod('excluded')}
                  className={`px-2.5 py-1 ${
                    interestMethod === 'excluded'
                      ? 'bg-blue-600 text-white'
                      : isDark
                        ? 'bg-slate-800 text-slate-300'
                        : 'bg-white text-slate-700'
                  }`}
                >
                  利子抜法
                </button>
                <button
                  type="button"
                  onClick={() => setInterestMethod('included')}
                  className={`px-2.5 py-1 ${
                    interestMethod === 'included'
                      ? 'bg-blue-600 text-white'
                      : isDark
                        ? 'bg-slate-800 text-slate-300'
                        : 'bg-white text-slate-700'
                  }`}
                >
                  利子込法
                </button>
              </div>
            )}
          </div>

          {/* Journal preview banner */}
          <div
            className={`rounded-lg border p-3 text-xs space-y-1 ${
              leaseRegime === 'new-2027'
                ? 'bg-emerald-500/10 border-emerald-500/40'
                : leaseRegime === 'legacy-op'
                  ? 'bg-slate-500/10 border-slate-500/40'
                  : 'bg-amber-500/10 border-amber-500/40'
            }`}
          >
            <div className="font-bold">
              {leaseRegime === 'new-2027'
                ? '【2027.4 新基準】原則すべてのリースをオンバランス化！'
                : leaseRegime === 'legacy-op'
                  ? '【旧基準 オペレーティング】B/Sに載せない（賃貸借処理・オフバランス）'
                  : `【旧基準 ファイナンス・${interestMethod === 'excluded' ? '利子抜法' : '利子込法'}】売買処理（オンバランス）`}
            </div>
            <div className="font-mono-num">
              {leaseRegime === 'new-2027' && (
                <>
                  契約時: (借) <strong>使用権資産</strong> {formatYen(leaseSchedule.pv)} ／ (貸){' '}
                  <strong>リース負債</strong> {formatYen(leaseSchedule.pv)}
                </>
              )}
              {leaseRegime === 'legacy-fin' && (
                <>
                  契約時: (借) <strong>リース資産</strong>{' '}
                  {formatYen(interestMethod === 'excluded' ? leaseSchedule.pv : leaseSchedule.totalPayments)}{' '}
                  ／ (貸) <strong>リース債務</strong>{' '}
                  {formatYen(interestMethod === 'excluded' ? leaseSchedule.pv : leaseSchedule.totalPayments)}
                </>
              )}
              {leaseRegime === 'legacy-op' && (
                <>
                  契約時: 仕訳なし ／ 支払時: (借) <strong>支払リース料</strong>{' '}
                  {formatYen(leaseSchedule.payment)} ／ (貸) 普通預金 {formatYen(leaseSchedule.payment)}
                </>
              )}
            </div>
          </div>

          {/* Year-by-year schedule */}
          <div className="overflow-x-auto rounded-lg border border-slate-300 dark:border-slate-700">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className={isDark ? 'bg-slate-800' : 'bg-slate-100'}>
                  <th className="px-2.5 py-1.5 text-left">年次</th>
                  <th className="px-2.5 py-1.5 text-right">期首負債</th>
                  <th className="px-2.5 py-1.5 text-right">支払リース料</th>
                  <th className="px-2.5 py-1.5 text-right text-orange-600 dark:text-orange-400">
                    支払利息
                  </th>
                  <th className="px-2.5 py-1.5 text-right">元本返済</th>
                  <th className="px-2.5 py-1.5 text-right">期末負債</th>
                  <th className="px-2.5 py-1.5 text-right text-blue-600 dark:text-blue-400">
                    減価償却費
                  </th>
                  <th className="px-2.5 py-1.5 text-right font-bold">P/L費用計</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {leaseSchedule.rows.map((r) => (
                  <tr key={r.year}>
                    <td className="px-2.5 py-1.5 font-bold">第{r.year}期</td>
                    <td className="px-2.5 py-1.5 text-right font-mono-num">
                      {formatYen(r.beginLiability)}
                    </td>
                    <td className="px-2.5 py-1.5 text-right font-mono-num">
                      {formatYen(leaseSchedule.payment)}
                    </td>
                    <td className="px-2.5 py-1.5 text-right font-mono-num text-orange-600 dark:text-orange-400">
                      {formatYen(r.interest)}
                    </td>
                    <td className="px-2.5 py-1.5 text-right font-mono-num">
                      {formatYen(r.principal)}
                    </td>
                    <td className="px-2.5 py-1.5 text-right font-mono-num">
                      {formatYen(r.endLiability)}
                    </td>
                    <td className="px-2.5 py-1.5 text-right font-mono-num text-blue-600 dark:text-blue-400">
                      {formatYen(r.assetDep)}
                    </td>
                    <td className="px-2.5 py-1.5 text-right font-mono-num font-bold">
                      {formatYen(r.totalExpenseOnPL)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Explanation & Verification Check */}
      <div
        className={`rounded-lg border p-3 text-xs space-y-2 ${
          isDark ? 'bg-slate-800/60 border-slate-700' : 'bg-slate-50 border-slate-200'
        }`}
      >
        <p className="leading-relaxed">{spec.explanation}</p>
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-300/40 dark:border-slate-700">
          <span className="font-bold">
            確認問題：現在表示中のモードにおける「第1期の減価償却費」はいくら？
          </span>
          <div className="flex items-center gap-2">
            <input
              type="text"
              inputMode="numeric"
              value={quizInput}
              onChange={(e) => {
                setQuizInput(e.target.value);
                setQuizResult(null);
              }}
              placeholder="金額 (円)"
              className={`w-32 rounded border px-2 py-1 text-right font-mono-num ${
                isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-300'
              }`}
            />
            <button
              type="button"
              onClick={handleVerifyQuiz}
              className="px-3 py-1 rounded-lg font-bold bg-purple-600 text-white hover:bg-purple-700"
            >
              判定する
            </button>
          </div>
        </div>
        {quizResult && (
          <div
            className={`flex items-center gap-1.5 font-bold ${
              quizResult === 'ok'
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {quizResult === 'ok' ? (
              <>
                <CheckCircle2 className="w-4 h-4" /> 正解！表の第1期減価償却費を正確に読み取れました。
              </>
            ) : (
              <>
                <XCircle className="w-4 h-4" /> 上記スケジュールの「第1期・減価償却費」列を確認しましょう。
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

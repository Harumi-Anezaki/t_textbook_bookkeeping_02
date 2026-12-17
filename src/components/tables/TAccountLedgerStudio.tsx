import React, { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Play, Sparkles, XCircle } from 'lucide-react';
import type { InteractiveLabSpec } from '../../types/accounting';
import { ELEMENT_META, formatYen, parseNumericString, useIsDark } from './tableUtils';

type TAccountSpec = Extract<InteractiveLabSpec, { type: 't-account' }>;

interface Props {
  spec: TAccountSpec;
  nodeId: string;
  onComplete?: () => void;
}

export const TAccountLedgerStudio: React.FC<Props> = ({ spec, onComplete }) => {
  const isDark = useIsDark();
  const [activeJournalIdx, setActiveJournalIdx] = useState<number>(0);
  const [showClosing, setShowClosing] = useState<boolean>(false);
  const [inputs, setInputs] = useState<Record<number, string>>({});
  const [closingInput, setClosingInput] = useState<string>('');
  const [checked, setChecked] = useState<boolean>(false);

  const debitRows = useMemo(
    () => spec.rows.map((r, idx) => ({ ...r, idx })).filter((r) => r.side === 'debit'),
    [spec.rows],
  );
  const creditRows = useMemo(
    () => spec.rows.map((r, idx) => ({ ...r, idx })).filter((r) => r.side === 'credit'),
    [spec.rows],
  );

  const debitTotal = debitRows.reduce((s, r) => s + r.amount, 0);
  const creditTotal = creditRows.reduce((s, r) => s + r.amount, 0);
  const diffAmount = Math.abs(debitTotal - creditTotal);
  const closingSide: 'debit' | 'credit' = debitTotal >= creditTotal ? 'credit' : 'debit';
  const grandTotal = Math.max(debitTotal, creditTotal);
  const closingLabel =
    spec.closingType === 'income-summary' ? '損益' : '次期繰越';

  const blankRows = spec.rows
    .map((r, idx) => ({ ...r, idx }))
    .filter((r) => r.isBlank);

  const activeJournal = spec.journals[activeJournalIdx];

  const isRowHighlighted = (date: string, amount: number) => {
    if (!activeJournal) return false;
    const allLines = [...activeJournal.debits, ...activeJournal.credits];
    const targetMatch = allLines.some(
      (l) => l.account === spec.targetAccountName && l.amount === amount,
    );
    return activeJournal.date === date && targetMatch;
  };

  const handleVerify = () => {
    setChecked(true);
    const blanksOk = blankRows.every(
      (r) => Math.round(parseNumericString(inputs[r.idx] ?? '')) === r.amount,
    );
    const closingOk =
      !spec.closingType ||
      !showClosing ||
      diffAmount === 0 ||
      Math.round(parseNumericString(closingInput)) === diffAmount;

    if (blanksOk && closingOk) {
      setShowClosing(true);
      onComplete?.();
    }
  };

  const allCorrect =
    checked &&
    blankRows.every(
      (r) => Math.round(parseNumericString(inputs[r.idx] ?? '')) === r.amount,
    ) &&
    (!spec.closingType ||
      diffAmount === 0 ||
      Math.round(parseNumericString(closingInput)) === diffAmount ||
      !showClosing);

  const meta = ELEMENT_META[spec.element];
  const cardBg = isDark
    ? 'bg-slate-900/90 border-slate-700 text-slate-100'
    : 'bg-white border-slate-200 text-slate-900';

  const renderCellAmount = (row: (typeof debitRows)[number]) => {
    if (!row.isBlank) {
      return <span className="font-mono-num">{formatYen(row.amount)}</span>;
    }
    const parsed = Math.round(parseNumericString(inputs[row.idx] ?? ''));
    const ok = checked && parsed === row.amount;
    const ng = checked && parsed !== row.amount;
    return (
      <input
        type="text"
        inputMode="numeric"
        placeholder="?"
        value={inputs[row.idx] ?? ''}
        onChange={(e) => {
          setInputs((p) => ({ ...p, [row.idx]: e.target.value }));
          setChecked(false);
        }}
        className={`w-24 rounded border px-1.5 py-0.5 text-right text-xs font-mono-num focus:outline-none focus:ring-2 ${
          ok
            ? 'border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
            : ng
              ? 'border-rose-500 bg-rose-500/10 text-rose-700 dark:text-rose-300'
              : isDark
                ? 'bg-slate-800 border-amber-500/60 text-amber-200'
                : 'bg-amber-50 border-amber-400 text-slate-900'
        }`}
      />
    );
  };

  return (
    <div className={`rounded-xl border p-4 shadow-sm space-y-4 ${cardBg}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 text-[11px] font-bold rounded-full bg-indigo-600 text-white">
              総勘定元帳 T勘定スタジオ
            </span>
            <h3 className="text-base font-bold">{spec.title}</h3>
          </div>
          <p className={`text-xs mt-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
            {spec.scenario}
          </p>
        </div>
        {spec.closingType && (
          <button
            type="button"
            onClick={() => setShowClosing((v) => !v)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
              showClosing
                ? 'bg-red-600 text-white border-red-600'
                : isDark
                  ? 'bg-slate-800 border-slate-700 text-red-300 hover:bg-slate-700'
                  : 'bg-red-50 border-red-300 text-red-700 hover:bg-red-100'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            {showClosing ? '締め切り表示中（赤二重線）' : `決算締め切り (${closingLabel})`}
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left: Source Journals */}
        <div className="lg:col-span-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold">① 仕訳帳（クリックして転記を追跡）</span>
            <button
              type="button"
              onClick={() => setActiveJournalIdx((i) => (i + 1) % spec.journals.length)}
              className="flex items-center gap-1 text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline"
            >
              <Play className="w-3 h-3" /> 次の仕訳へ
            </button>
          </div>
          <div className="space-y-1.5">
            {spec.journals.map((j, idx) => {
              const active = idx === activeJournalIdx;
              return (
                <button
                  key={`${j.date}-${idx}`}
                  type="button"
                  onClick={() => setActiveJournalIdx(idx)}
                  className={`w-full text-left rounded-lg border p-2.5 text-xs transition-all ${
                    active
                      ? isDark
                        ? 'bg-blue-950/50 border-blue-500 ring-1 ring-blue-500'
                        : 'bg-blue-50 border-blue-500 ring-1 ring-blue-500'
                      : isDark
                        ? 'bg-slate-800/60 border-slate-700 hover:bg-slate-800'
                        : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-mono-num font-bold">{j.date}</span>
                    <span className="text-[11px] opacity-75">{j.description}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 font-mono-num text-[11px]">
                    <div className="space-y-0.5">
                      {j.debits.map((d, di) => (
                        <div
                          key={di}
                          className={
                            d.account === spec.targetAccountName
                              ? 'font-bold text-blue-600 dark:text-blue-400 underline'
                              : ''
                          }
                        >
                          {d.account} {formatYen(d.amount)}
                        </div>
                      ))}
                    </div>
                    <div className="space-y-0.5 text-right">
                      {j.credits.map((c, ci) => (
                        <div
                          key={ci}
                          className={
                            c.account === spec.targetAccountName
                              ? 'font-bold text-rose-600 dark:text-rose-400 underline'
                              : ''
                          }
                        >
                          {c.account} {formatYen(c.amount)}
                        </div>
                      ))}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Authentic T-Account */}
        <div className="lg:col-span-7 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold">
            <ArrowRight className="w-4 h-4 text-blue-500" />
            <span>② 総勘定元帳への転記（相手勘定科目を書くのがルール！）</span>
          </div>

          <div
            className={`rounded-xl border p-3 ${
              isDark ? 'bg-slate-950/70 border-slate-700' : 'bg-amber-50/20 border-slate-300'
            }`}
          >
            {/* T-account title bar */}
            <div className="flex items-center justify-center gap-2 pb-2 border-b-2 border-slate-700 dark:border-slate-300">
              <span className={`px-2 py-0.5 text-[10px] font-bold rounded border ${meta.badgeCls}`}>
                {meta.label}
              </span>
              <span className="text-base font-extrabold tracking-wide">
                {spec.targetAccountName}
              </span>
            </div>

            {/* T-bar split */}
            <div className="grid grid-cols-2 divide-x-2 divide-slate-700 dark:divide-slate-300">
              {/* Debit Side */}
              <div className="pr-2 pt-2 flex flex-col justify-between min-h-[180px]">
                <div>
                  <div className="text-[10px] font-bold text-blue-600 dark:text-blue-400 mb-1">
                    借方（左）
                  </div>
                  <table className="w-full text-xs">
                    <tbody>
                      {debitRows.map((row) => {
                        const hl = isRowHighlighted(row.date, row.amount);
                        return (
                          <tr
                            key={row.idx}
                            className={`transition-colors ${
                              hl ? 'bg-blue-500/20 font-bold' : ''
                            }`}
                          >
                            <td className="py-1 pr-1 font-mono-num text-[11px] opacity-75 whitespace-nowrap">
                              {row.date}
                            </td>
                            <td className="py-1 pr-1">
                              <span
                                className={
                                  row.counterAccount === '諸口'
                                    ? 'px-1 rounded bg-amber-500/20 text-amber-700 dark:text-amber-300 font-bold'
                                    : ''
                                }
                              >
                                {row.counterAccount}
                              </span>
                            </td>
                            <td className="py-1 text-right">{renderCellAmount(row)}</td>
                          </tr>
                        );
                      })}
                      {showClosing && spec.closingType && closingSide === 'debit' && diffAmount > 0 && (
                        <tr className="text-red-600 dark:text-red-400 font-bold">
                          <td className="py-1 pr-1 font-mono-num text-[11px]">期末</td>
                          <td className="py-1 pr-1">{closingLabel}</td>
                          <td className="py-1 text-right">
                            <input
                              type="text"
                              inputMode="numeric"
                              placeholder="差額?"
                              value={closingInput}
                              onChange={(e) => {
                                setClosingInput(e.target.value);
                                setChecked(false);
                              }}
                              className={`w-24 rounded border px-1.5 py-0.5 text-right text-xs font-mono-num ${
                                isDark
                                  ? 'bg-slate-800 border-red-500/60 text-red-300'
                                  : 'bg-red-50 border-red-400 text-red-700'
                              }`}
                            />
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Debit Total & Double Red Line */}
                <div className="pt-2 mt-2">
                  <div
                    className={`border-t border-slate-400 pt-1 text-right font-mono-num text-xs font-bold ${
                      showClosing
                        ? 'border-b-4 border-b-red-600 border-double pb-1 text-red-600 dark:text-red-400'
                        : ''
                    }`}
                  >
                    {showClosing ? formatYen(grandTotal) : formatYen(debitTotal)}
                  </div>
                </div>
              </div>

              {/* Credit Side */}
              <div className="pl-2 pt-2 flex flex-col justify-between min-h-[180px]">
                <div>
                  <div className="text-[10px] font-bold text-rose-600 dark:text-rose-400 mb-1">
                    貸方（右）
                  </div>
                  <table className="w-full text-xs">
                    <tbody>
                      {creditRows.map((row) => {
                        const hl = isRowHighlighted(row.date, row.amount);
                        return (
                          <tr
                            key={row.idx}
                            className={`transition-colors ${
                              hl ? 'bg-rose-500/20 font-bold' : ''
                            }`}
                          >
                            <td className="py-1 pr-1 font-mono-num text-[11px] opacity-75 whitespace-nowrap">
                              {row.date}
                            </td>
                            <td className="py-1 pr-1">
                              <span
                                className={
                                  row.counterAccount === '諸口'
                                    ? 'px-1 rounded bg-amber-500/20 text-amber-700 dark:text-amber-300 font-bold'
                                    : ''
                                }
                              >
                                {row.counterAccount}
                              </span>
                            </td>
                            <td className="py-1 text-right">{renderCellAmount(row)}</td>
                          </tr>
                        );
                      })}
                      {showClosing && spec.closingType && closingSide === 'credit' && diffAmount > 0 && (
                        <tr className="text-red-600 dark:text-red-400 font-bold">
                          <td className="py-1 pr-1 font-mono-num text-[11px]">期末</td>
                          <td className="py-1 pr-1">{closingLabel}</td>
                          <td className="py-1 text-right">
                            <input
                              type="text"
                              inputMode="numeric"
                              placeholder="差額?"
                              value={closingInput}
                              onChange={(e) => {
                                setClosingInput(e.target.value);
                                setChecked(false);
                              }}
                              className={`w-24 rounded border px-1.5 py-0.5 text-right text-xs font-mono-num ${
                                isDark
                                  ? 'bg-slate-800 border-red-500/60 text-red-300'
                                  : 'bg-red-50 border-red-400 text-red-700'
                              }`}
                            />
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Credit Total & Double Red Line */}
                <div className="pt-2 mt-2">
                  <div
                    className={`border-t border-slate-400 pt-1 text-right font-mono-num text-xs font-bold ${
                      showClosing
                        ? 'border-b-4 border-b-red-600 border-double pb-1 text-red-600 dark:text-red-400'
                        : ''
                    }`}
                  >
                    {showClosing ? formatYen(grandTotal) : formatYen(creditTotal)}
                  </div>
                </div>
              </div>
            </div>

            {showClosing && spec.closingType === 'balance-carry' && diffAmount > 0 && (
              <div className="mt-2 pt-1.5 border-t border-dashed border-red-400/50 text-[11px] font-semibold text-red-600 dark:text-red-400 flex justify-between">
                <span>
                  翌期首（{closingSide === 'credit' ? '借方' : '貸方'}）：前期繰越{' '}
                  {formatYen(diffAmount)} 円
                </span>
                <span>赤二重線＝この期の帳簿を締切った合図</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Verify Button & Feedback */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs opacity-75">
          {blankRows.length > 0
            ? `空欄 (${blankRows.length}箇所) を入力して判定しよう`
            : '仕訳の転記と締め切りを確認したら完了ボタンを押そう'}
        </div>
        <button
          type="button"
          onClick={handleVerify}
          className="px-4 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm"
        >
          転記・締切を判定する
        </button>
      </div>

      {checked && (
        <div
          className={`rounded-lg border p-2.5 text-xs flex items-center gap-2 ${
            allCorrect
              ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
              : 'bg-rose-500/10 border-rose-500/40 text-rose-700 dark:text-rose-300'
          }`}
        >
          {allCorrect ? (
            <>
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>完璧！T勘定の転記と締め切り（貸借合計 {formatYen(grandTotal)} 円）が正しく完成しました。</span>
            </>
          ) : (
            <>
              <XCircle className="w-4 h-4 shrink-0" />
              <span>空欄または締切差額（{formatYen(diffAmount)} 円）の数値を確認してください。</span>
            </>
          )}
        </div>
      )}
    </div>
  );
};

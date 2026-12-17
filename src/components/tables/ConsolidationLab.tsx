import React, { useMemo, useState } from 'react';
import { CheckCircle2, GitMerge, RotateCcw, XCircle } from 'lucide-react';
import type { InteractiveLabSpec, JournalLine } from '../../types/accounting';
import { AccountSelect } from './AccountSelect';
import { formatYen, gradeJournal, parseNumericString, useIsDark } from './tableUtils';

type ConsolidationSpec = Extract<InteractiveLabSpec, { type: 'consolidation' }>;

interface Props {
  spec: ConsolidationSpec;
  nodeId: string;
  onComplete?: () => void;
}

interface EditableJournalState {
  debits: { id: string; account: string; amountStr: string }[];
  credits: { id: string; account: string; amountStr: string }[];
}

export const ConsolidationLab: React.FC<Props> = ({ spec, onComplete }) => {
  const isDark = useIsDark();
  const [selectedYearIdx, setSelectedYearIdx] = useState(0);
  const [entriesState, setEntriesState] = useState<Record<string, EditableJournalState>>({});
  const [results, setResults] = useState<Record<string, { ok: boolean; reason?: string }>>({});
  const [allConfirmed, setAllConfirmed] = useState(false);

  const acqEquityTotal =
    spec.subEquityAtAcq.capital +
    spec.subEquityAtAcq.capitalSurplus +
    spec.subEquityAtAcq.retainedEarnings;

  const parentRatio = spec.ownershipPct / 100;
  const nciRatio = 1 - parentRatio;
  const parentShareAtAcq = Math.round(acqEquityTotal * parentRatio);
  const nciAtAcq = acqEquityTotal - parentShareAtAcq;
  const goodwill = spec.investmentCost - parentShareAtAcq;
  const annualGoodwillAmort =
    goodwill > 0 && spec.goodwillYears > 0 ? Math.round(goodwill / spec.goodwillYears) : 0;

  const isAcquisitionDateEntry = (
    y: ConsolidationSpec['years'][number],
    idx: number,
  ) =>
    y.yearLabel === spec.acquisitionYear ||
    (idx === 0 &&
      y.subNetIncome === 0 &&
      y.subDividend === 0 &&
      (y.yearLabel.includes('支配獲得') || y.yearLabel.includes('取得日')));

  const acqYearEntryIdx = useMemo(
    () => spec.years.findIndex((y, idx) => isAcquisitionDateEntry(y, idx)),
    [spec.years, spec.acquisitionYear],
  );

  // Build consolidation timetable across acquisition + subsequent years (skipping duplicate acquisition-date entry)
  const timetable = useMemo(() => {
    let cumRetained = spec.subEquityAtAcq.retainedEarnings;
    let cumNci = nciAtAcq;
    let remGoodwill = Math.max(0, goodwill);

    const cols: {
      yearIndex: number;
      yearLabel: string;
      subCapital: number;
      subCapSurplus: number;
      subRetainedEnd: number;
      subEquityTotalEnd: number;
      nciIncome: number;
      nciDividend: number;
      nciEnd: number;
      goodwillAmort: number;
      goodwillEnd: number;
      internalSales: number;
      unrealizedProfitEnding: number;
    }[] = [];

    spec.years.forEach((y, idx) => {
      if (isAcquisitionDateEntry(y, idx)) {
        return;
      }
      cumRetained = cumRetained + y.subNetIncome - y.subDividend;
      const nciIncome = Math.round(y.subNetIncome * nciRatio);
      const nciDividend = Math.round(y.subDividend * nciRatio);
      cumNci = cumNci + nciIncome - nciDividend;
      const amort = goodwill > 0 ? Math.min(remGoodwill, annualGoodwillAmort) : 0;
      remGoodwill = Math.max(0, remGoodwill - amort);

      cols.push({
        yearIndex: idx,
        yearLabel: y.yearLabel,
        subCapital: spec.subEquityAtAcq.capital,
        subCapSurplus: spec.subEquityAtAcq.capitalSurplus,
        subRetainedEnd: cumRetained,
        subEquityTotalEnd:
          spec.subEquityAtAcq.capital + spec.subEquityAtAcq.capitalSurplus + cumRetained,
        nciIncome,
        nciDividend,
        nciEnd: cumNci,
        goodwillAmort: amort,
        goodwillEnd: remGoodwill,
        internalSales: y.internalSales ?? 0,
        unrealizedProfitEnding: y.unrealizedProfitEnding ?? 0,
      });
    });

    return cols;
  }, [spec, nciAtAcq, nciRatio, goodwill, annualGoodwillAmort]);

  const currentYear = spec.years[selectedYearIdx] ?? spec.years[0];

  const extraAccounts = useMemo(() => {
    const s = new Set<string>();
    for (const y of spec.years) {
      for (const je of y.journalEntries) {
        je.debits.forEach((d) => s.add(d.account));
        je.credits.forEach((c) => s.add(c.account));
      }
    }
    return Array.from(s);
  }, [spec.years]);

  const editableKeys = useMemo(() => {
    const keys: { key: string; debits: JournalLine[]; credits: JournalLine[] }[] = [];
    spec.years.forEach((y, yIdx) => {
      y.journalEntries.forEach((je, jIdx) => {
        if (je.isEditable) {
          keys.push({ key: `${yIdx}:${jIdx}`, debits: je.debits, credits: je.credits });
        }
      });
    });
    return keys;
  }, [spec.years]);

  const getEditableState = (key: string): EditableJournalState =>
    entriesState[key] ?? {
      debits: [{ id: 'd-0', account: '', amountStr: '' }],
      credits: [{ id: 'c-0', account: '', amountStr: '' }],
    };

  const updateLine = (
    key: string,
    side: 'debits' | 'credits',
    lineId: string,
    patch: Partial<{ account: string; amountStr: string }>,
  ) => {
    setEntriesState((prev) => {
      const cur = getEditableState(key);
      return {
        ...prev,
        [key]: {
          ...cur,
          [side]: cur[side].map((r) => (r.id === lineId ? { ...r, ...patch } : r)),
        },
      };
    });
    setResults((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const addLine = (key: string, side: 'debits' | 'credits') => {
    setEntriesState((prev) => {
      const cur = getEditableState(key);
      return {
        ...prev,
        [key]: {
          ...cur,
          [side]: [
            ...cur[side],
            { id: `${side[0]}-${Date.now()}-${Math.random()}`, account: '', amountStr: '' },
          ],
        },
      };
    });
  };

  const checkEntry = (key: string, ansDebits: JournalLine[], ansCredits: JournalLine[]) => {
    const st = getEditableState(key);
    const uD: JournalLine[] = st.debits.map((r) => ({
      account: r.account,
      amount: parseNumericString(r.amountStr) || 0,
    }));
    const uC: JournalLine[] = st.credits.map((r) => ({
      account: r.account,
      amount: parseNumericString(r.amountStr) || 0,
    }));
    const verdict = gradeJournal(uD, uC, ansDebits, ansCredits);
    const nextRes = { ...results, [key]: verdict };
    setResults(nextRes);
    if (verdict.ok && editableKeys.every((k) => nextRes[k.key]?.ok)) {
      setAllConfirmed(true);
      onComplete?.();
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
            <span className="px-2 py-0.5 text-[11px] font-bold rounded-full bg-indigo-600 text-white">
              連結タイムテーブル & 仕訳ラボ
            </span>
            <h3 className="text-base font-bold">{spec.title}</h3>
          </div>
          <p className={`text-xs mt-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
            親会社 <strong>{spec.parentName}</strong> が子会社 <strong>{spec.subName}</strong>{' '}
            の株式を <strong>{spec.ownershipPct}%</strong>（非支配株主 {100 - spec.ownershipPct}%）取得（取得原価{' '}
            <strong className="font-mono-num">{formatYen(spec.investmentCost)} 円</strong>）
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEntriesState({});
            setResults({});
            setAllConfirmed(false);
          }}
          className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border ${
            isDark
              ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
              : 'bg-slate-50 border-slate-300 text-slate-700 hover:bg-slate-100'
          }`}
        >
          <RotateCcw className="w-3.5 h-3.5" /> リセット
        </button>
      </div>

      {/* Consolidation Timetable */}
      <div className="space-y-2">
        <div className="flex items-center gap-1.5 text-xs font-bold">
          <GitMerge className="w-4 h-4 text-indigo-500" />
          <span>① 連結タイムテーブル（支配獲得日 → 各連結年度）</span>
        </div>
        <div className="overflow-x-auto rounded-lg border border-slate-300 dark:border-slate-700">
          <table className="w-full text-xs border-collapse min-w-[660px]">
            <thead>
              <tr className={isDark ? 'bg-slate-800 text-slate-200' : 'bg-slate-100 text-slate-800'}>
                <th className="px-3 py-2 text-left border-b border-r border-slate-300 dark:border-slate-700">
                  項目
                </th>
                <th
                  onClick={() => {
                    if (acqYearEntryIdx >= 0) setSelectedYearIdx(acqYearEntryIdx);
                  }}
                  className={`px-3 py-2 text-right border-b border-r border-slate-300 dark:border-slate-700 ${
                    acqYearEntryIdx >= 0 ? 'cursor-pointer transition-colors ' : ''
                  }${
                    acqYearEntryIdx >= 0 && selectedYearIdx === acqYearEntryIdx
                      ? 'bg-indigo-600 text-white'
                      : acqYearEntryIdx >= 0
                        ? 'hover:bg-indigo-500/10'
                        : ''
                  }`}
                >
                  {spec.acquisitionYear}（支配獲得日）
                </th>
                {timetable.map((col) => (
                  <th
                    key={col.yearLabel}
                    onClick={() => setSelectedYearIdx(col.yearIndex)}
                    className={`px-3 py-2 text-right border-b border-r last:border-r-0 border-slate-300 dark:border-slate-700 cursor-pointer transition-colors ${
                      selectedYearIdx === col.yearIndex
                        ? 'bg-indigo-600 text-white'
                        : 'hover:bg-indigo-500/10'
                    }`}
                  >
                    {col.yearLabel}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono-num">
              <tr>
                <td className="px-3 py-1.5 font-sans font-semibold border-r border-slate-200 dark:border-slate-800">
                  {spec.subName} 資本金＋資本剰余金
                </td>
                <td className="px-3 py-1.5 text-right border-r border-slate-200 dark:border-slate-800">
                  {formatYen(spec.subEquityAtAcq.capital + spec.subEquityAtAcq.capitalSurplus)}
                </td>
                {timetable.map((col) => (
                  <td
                    key={col.yearLabel}
                    className="px-3 py-1.5 text-right border-r last:border-r-0 border-slate-200 dark:border-slate-800"
                  >
                    {formatYen(col.subCapital + col.subCapSurplus)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-3 py-1.5 font-sans font-semibold border-r border-slate-200 dark:border-slate-800">
                  {spec.subName} 利益剰余金（純利益−配当）
                </td>
                <td className="px-3 py-1.5 text-right border-r border-slate-200 dark:border-slate-800">
                  {formatYen(spec.subEquityAtAcq.retainedEarnings)}
                </td>
                {timetable.map((col) => (
                  <td
                    key={col.yearLabel}
                    className="px-3 py-1.5 text-right border-r last:border-r-0 border-slate-200 dark:border-slate-800"
                  >
                    {formatYen(col.subRetainedEnd)}
                  </td>
                ))}
              </tr>
              <tr className={isDark ? 'bg-slate-800/40 font-bold' : 'bg-slate-50 font-bold'}>
                <td className="px-3 py-1.5 font-sans border-r border-slate-200 dark:border-slate-800">
                  子会社純資産合計
                </td>
                <td className="px-3 py-1.5 text-right border-r border-slate-200 dark:border-slate-800">
                  {formatYen(acqEquityTotal)}
                </td>
                {timetable.map((col) => (
                  <td
                    key={col.yearLabel}
                    className="px-3 py-1.5 text-right border-r last:border-r-0 border-slate-200 dark:border-slate-800"
                  >
                    {formatYen(col.subEquityTotalEnd)}
                  </td>
                ))}
              </tr>
              <tr className="text-emerald-700 dark:text-emerald-300">
                <td className="px-3 py-1.5 font-sans font-semibold border-r border-slate-200 dark:border-slate-800">
                  非支配株主持分 ({100 - spec.ownershipPct}%)
                </td>
                <td className="px-3 py-1.5 text-right border-r border-slate-200 dark:border-slate-800">
                  {formatYen(nciAtAcq)}
                </td>
                {timetable.map((col) => (
                  <td
                    key={col.yearLabel}
                    className="px-3 py-1.5 text-right border-r last:border-r-0 border-slate-200 dark:border-slate-800"
                  >
                    {formatYen(col.nciEnd)}
                  </td>
                ))}
              </tr>
              <tr className="text-blue-700 dark:text-blue-300">
                <td className="px-3 py-1.5 font-sans font-semibold border-r border-slate-200 dark:border-slate-800">
                  {goodwill >= 0
                    ? `のれん未償却残高（${spec.goodwillYears}年償却）`
                    : '負ののれん発生益（獲得時一括）'}
                </td>
                <td className="px-3 py-1.5 text-right border-r border-slate-200 dark:border-slate-800">
                  {formatYen(goodwill)}
                </td>
                {timetable.map((col) => (
                  <td
                    key={col.yearLabel}
                    className="px-3 py-1.5 text-right border-r last:border-r-0 border-slate-200 dark:border-slate-800"
                  >
                    {goodwill >= 0 ? formatYen(col.goodwillEnd) : '-'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-3 py-1.5 font-sans font-semibold border-r border-slate-200 dark:border-slate-800">
                  内部取引高 / 期末未実現利益
                </td>
                <td className="px-3 py-1.5 text-right border-r border-slate-200 dark:border-slate-800">
                  -
                </td>
                {timetable.map((col) => (
                  <td
                    key={col.yearLabel}
                    className="px-3 py-1.5 text-right border-r last:border-r-0 border-slate-200 dark:border-slate-800"
                  >
                    {col.internalSales || col.unrealizedProfitEnding
                      ? `${formatYen(col.internalSales)} / ${formatYen(col.unrealizedProfitEnding)}`
                      : '-'}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Year Selector & Linked Consolidation Journal Entries */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold">② 連結修正仕訳（年度を切り替えて確認・パズルに挑戦）</span>
          <div className="flex flex-wrap gap-1.5">
            {spec.years.map((y, idx) => (
              <button
                key={y.yearLabel}
                type="button"
                onClick={() => setSelectedYearIdx(idx)}
                className={`px-3 py-1 rounded-lg text-xs font-bold border ${
                  selectedYearIdx === idx
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : isDark
                      ? 'bg-slate-800 border-slate-700 text-slate-300'
                      : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                {y.yearLabel}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2.5">
          {currentYear.journalEntries.map((je, jIdx) => {
            const key = `${selectedYearIdx}:${jIdx}`;
            if (!je.isEditable) {
              return (
                <div
                  key={key}
                  className={`rounded-lg border p-3 text-xs space-y-1.5 ${
                    isDark ? 'bg-slate-800/50 border-slate-700' : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="font-bold text-indigo-600 dark:text-indigo-400">{je.label}</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-mono-num">
                    <div className="space-y-0.5">
                      <div className="text-[10px] font-sans font-bold text-blue-600 dark:text-blue-400">
                        (借方)
                      </div>
                      {je.debits.map((d, i) => (
                        <div key={i}>
                          {d.account} {formatYen(d.amount)}
                        </div>
                      ))}
                    </div>
                    <div className="space-y-0.5">
                      <div className="text-[10px] font-sans font-bold text-rose-600 dark:text-rose-400">
                        (貸方)
                      </div>
                      {je.credits.map((c, i) => (
                        <div key={i}>
                          {c.account} {formatYen(c.amount)}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              );
            }

            const st = getEditableState(key);
            const res = results[key];

            return (
              <div
                key={key}
                className={`rounded-lg border p-3 text-xs space-y-2.5 ${
                  res?.ok
                    ? 'border-emerald-500 bg-emerald-500/10'
                    : isDark
                      ? 'bg-slate-950/70 border-amber-600/50'
                      : 'bg-amber-50/30 border-amber-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-amber-700 dark:text-amber-300">
                    【仕訳パズル】{je.label}
                  </span>
                  <button
                    type="button"
                    onClick={() => checkEntry(key, je.debits, je.credits)}
                    className="px-3 py-1 rounded-md font-bold bg-indigo-600 text-white hover:bg-indigo-700"
                  >
                    この仕訳を判定
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-[11px] font-bold text-blue-600 dark:text-blue-400">
                      <span>借方</span>
                      <button
                        type="button"
                        onClick={() => addLine(key, 'debits')}
                        className="hover:underline"
                      >
                        + 行追加
                      </button>
                    </div>
                    {st.debits.map((row) => (
                      <div key={row.id} className="flex items-center gap-1.5">
                        <AccountSelect
                          value={row.account}
                          onChange={(account) => updateLine(key, 'debits', row.id, { account })}
                          extraAccounts={extraAccounts}
                        />
                        <input
                          type="text"
                          inputMode="numeric"
                          placeholder="金額"
                          value={row.amountStr}
                          onChange={(e) =>
                            updateLine(key, 'debits', row.id, { amountStr: e.target.value })
                          }
                          className={`w-24 rounded border px-2 py-1 text-right font-mono-num ${
                            isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-300'
                          }`}
                        />
                      </div>
                    ))}
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-[11px] font-bold text-rose-600 dark:text-rose-400">
                      <span>貸方</span>
                      <button
                        type="button"
                        onClick={() => addLine(key, 'credits')}
                        className="hover:underline"
                      >
                        + 行追加
                      </button>
                    </div>
                    {st.credits.map((row) => (
                      <div key={row.id} className="flex items-center gap-1.5">
                        <AccountSelect
                          value={row.account}
                          onChange={(account) => updateLine(key, 'credits', row.id, { account })}
                          extraAccounts={extraAccounts}
                        />
                        <input
                          type="text"
                          inputMode="numeric"
                          placeholder="金額"
                          value={row.amountStr}
                          onChange={(e) =>
                            updateLine(key, 'credits', row.id, { amountStr: e.target.value })
                          }
                          className={`w-24 rounded border px-2 py-1 text-right font-mono-num ${
                            isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-300'
                          }`}
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {res && (
                  <div
                    className={`flex items-center gap-1.5 font-bold ${
                      res.ok
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {res.ok ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" /> 正解！タイムテーブルの数値と一致しました。
                      </>
                    ) : (
                      <>
                        <XCircle className="w-4 h-4" /> {res.reason}
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {editableKeys.length === 0 && (
        <div className="flex items-center justify-between pt-2">
          <span className="text-xs opacity-75">
            各年度の連結修正仕訳とタイムテーブルの推移を確認しよう
          </span>
          <button
            type="button"
            onClick={() => {
              setAllConfirmed(true);
              onComplete?.();
            }}
            className="px-4 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700"
          >
            {allConfirmed ? '確認済み ✓' : '確認完了'}
          </button>
        </div>
      )}
    </div>
  );
};

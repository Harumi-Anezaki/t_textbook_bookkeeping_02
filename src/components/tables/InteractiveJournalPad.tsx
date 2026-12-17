import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  HelpCircle,
  Plus,
  RotateCcw,
  Scale,
  Trash2,
  XCircle,
} from 'lucide-react';
import type { InteractiveLabSpec, JournalLine } from '../../types/accounting';
import { getAccountDef } from '../../constants/accountsMaster';
import { AccountSelect } from './AccountSelect';
import {
  ELEMENT_META,
  formatYen,
  gradeJournal,
  parseNumericString,
  useIsDark,
} from './tableUtils';

type JournalPadSpec = Extract<InteractiveLabSpec, { type: 'journal-pad' }>;

interface EditableRow {
  id: string;
  account: string;
  amountStr: string;
}

interface Props {
  spec: JournalPadSpec;
  nodeId: string;
  onComplete?: () => void;
}

function makeEmptyRow(): EditableRow {
  return {
    id: `row-${Math.random().toString(36).slice(2, 9)}`,
    account: '',
    amountStr: '',
  };
}

export const InteractiveJournalPad: React.FC<Props> = ({ spec, onComplete }) => {
  const isDark = useIsDark();
  const [taskIdx, setTaskIdx] = useState(0);

  const [rowsByTask, setRowsByTask] = useState<
    Record<string, { debits: EditableRow[]; credits: EditableRow[] }>
  >(() => {
    const init: Record<string, { debits: EditableRow[]; credits: EditableRow[] }> = {};
    for (const t of spec.tasks) {
      init[t.id] = {
        debits: [makeEmptyRow()],
        credits: [makeEmptyRow()],
      };
    }
    return init;
  });

  const [showHintByTask, setShowHintByTask] = useState<Record<string, boolean>>({});
  const [resultByTask, setResultByTask] = useState<
    Record<string, { ok: boolean; reason?: string } | undefined>
  >({});

  const currentTask = spec.tasks[taskIdx] ?? spec.tasks[0];
  const currentEntry = rowsByTask[currentTask.id] ?? {
    debits: [makeEmptyRow()],
    credits: [makeEmptyRow()],
  };

  const extraAccounts = useMemo(() => {
    const set = new Set<string>();
    for (const t of spec.tasks) {
      t.answer.debits.forEach((d) => set.add(d.account));
      t.answer.credits.forEach((c) => set.add(c.account));
      t.hintAccounts?.forEach((h) => set.add(h));
    }
    return Array.from(set);
  }, [spec.tasks]);

  const parsedDebits: JournalLine[] = useMemo(
    () =>
      currentEntry.debits.map((r) => ({
        account: r.account,
        amount: parseNumericString(r.amountStr) || 0,
      })),
    [currentEntry.debits],
  );

  const parsedCredits: JournalLine[] = useMemo(
    () =>
      currentEntry.credits.map((r) => ({
        account: r.account,
        amount: parseNumericString(r.amountStr) || 0,
      })),
    [currentEntry.credits],
  );

  const debitSum = parsedDebits.reduce((s, l) => s + (l.amount > 0 ? l.amount : 0), 0);
  const creditSum = parsedCredits.reduce((s, l) => s + (l.amount > 0 ? l.amount : 0), 0);
  const isBalanced = debitSum > 0 && debitSum === creditSum;
  const maxSide = Math.max(debitSum, creditSum, 1);

  // Compact live 5-box B/S & P/L delta preview from current journal entry
  const fiveBoxTotals = useMemo(() => {
    const totals = {
      asset: 0,
      liability: 0,
      equity: 0,
      expense: 0,
      revenue: 0,
    };
    const apply = (lines: JournalLine[], side: 'debit' | 'credit') => {
      for (const line of lines) {
        if (!line.account || line.amount <= 0) continue;
        const def = getAccountDef(line.account);
        if (!def) continue;
        const isDebitNormal =
          (def.element === 'asset' || def.element === 'expense') !== Boolean(def.isContra);
        const sign = (side === 'debit') === isDebitNormal ? 1 : -1;
        const signedAmt = def.isContra ? -sign * line.amount : sign * line.amount;
        totals[def.element] += signedAmt;
      }
    };
    apply(parsedDebits, 'debit');
    apply(parsedCredits, 'credit');
    return totals;
  }, [parsedDebits, parsedCredits]);

  const updateRow = (
    side: 'debits' | 'credits',
    rowId: string,
    patch: Partial<EditableRow>,
  ) => {
    setRowsByTask((prev) => {
      const cur = prev[currentTask.id] ?? { debits: [], credits: [] };
      return {
        ...prev,
        [currentTask.id]: {
          ...cur,
          [side]: cur[side].map((r) => (r.id === rowId ? { ...r, ...patch } : r)),
        },
      };
    });
    setResultByTask((prev) => ({ ...prev, [currentTask.id]: undefined }));
  };

  const addRow = (side: 'debits' | 'credits') => {
    setRowsByTask((prev) => {
      const cur = prev[currentTask.id] ?? { debits: [], credits: [] };
      return {
        ...prev,
        [currentTask.id]: {
          ...cur,
          [side]: [...cur[side], makeEmptyRow()],
        },
      };
    });
  };

  const removeRow = (side: 'debits' | 'credits', rowId: string) => {
    setRowsByTask((prev) => {
      const cur = prev[currentTask.id] ?? { debits: [], credits: [] };
      if (cur[side].length <= 1) return prev;
      return {
        ...prev,
        [currentTask.id]: {
          ...cur,
          [side]: cur[side].filter((r) => r.id !== rowId),
        },
      };
    });
  };

  const resetTask = () => {
    setRowsByTask((prev) => ({
      ...prev,
      [currentTask.id]: {
        debits: [makeEmptyRow()],
        credits: [makeEmptyRow()],
      },
    }));
    setResultByTask((prev) => ({ ...prev, [currentTask.id]: undefined }));
  };

  const checkCurrentTask = () => {
    const verdict = gradeJournal(
      parsedDebits,
      parsedCredits,
      currentTask.answer.debits,
      currentTask.answer.credits,
    );
    const nextResults = { ...resultByTask, [currentTask.id]: verdict };
    setResultByTask(nextResults);

    if (verdict.ok) {
      const allPassed = spec.tasks.every((t) => nextResults[t.id]?.ok);
      if (allPassed) {
        onComplete?.();
      }
    }
  };

  const solvedCount = spec.tasks.filter((t) => resultByTask[t.id]?.ok).length;
  const currentResult = resultByTask[currentTask.id];

  const cardBg = isDark
    ? 'bg-slate-900/90 border-slate-700 text-slate-100'
    : 'bg-white border-slate-200 text-slate-900';

  return (
    <div className={`rounded-xl border p-4 shadow-sm space-y-4 ${cardBg}`}>
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 text-[11px] font-bold rounded-full bg-blue-600 text-white">
              仕訳パッド
            </span>
            <h3 className="text-base font-bold">{spec.title}</h3>
          </div>
          <p className={`text-xs mt-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
            {spec.scenario}
          </p>
        </div>
        <div
          className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${
            solvedCount === spec.tasks.length
              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/40'
              : isDark
                ? 'bg-slate-800 text-slate-300 border-slate-700'
                : 'bg-slate-100 text-slate-700 border-slate-200'
          }`}
        >
          クリア: {solvedCount} / {spec.tasks.length}
        </div>
      </div>

      {/* Task Tabs */}
      {spec.tasks.length > 1 && (
        <div className="flex flex-wrap gap-1.5">
          {spec.tasks.map((t, i) => {
            const passed = resultByTask[t.id]?.ok;
            const active = i === taskIdx;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTaskIdx(i)}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                  active
                    ? 'bg-blue-600 text-white border-blue-600'
                    : passed
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-400/50'
                      : isDark
                        ? 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {passed && <CheckCircle2 className="w-3.5 h-3.5" />}
                問{i + 1}
              </button>
            );
          })}
        </div>
      )}

      {/* Prompt + Hint */}
      <div
        className={`rounded-lg border p-3 ${
          isDark ? 'bg-slate-800/70 border-slate-700' : 'bg-slate-50 border-slate-200'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <p className="text-sm font-medium leading-relaxed">{currentTask.prompt}</p>
          {currentTask.hintAccounts && currentTask.hintAccounts.length > 0 && (
            <button
              type="button"
              onClick={() =>
                setShowHintByTask((p) => ({
                  ...p,
                  [currentTask.id]: !p[currentTask.id],
                }))
              }
              className={`shrink-0 flex items-center gap-1 px-2 py-1 rounded-md text-xs font-semibold border ${
                isDark
                  ? 'bg-amber-950/50 text-amber-300 border-amber-800 hover:bg-amber-900/50'
                  : 'bg-amber-50 text-amber-700 border-amber-300 hover:bg-amber-100'
              }`}
            >
              <HelpCircle className="w-3.5 h-3.5" />
              ヒント
            </button>
          )}
        </div>
        {showHintByTask[currentTask.id] && currentTask.hintAccounts && (
          <div className="mt-2 pt-2 border-t border-amber-500/20 flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold text-amber-600 dark:text-amber-300">
              使う勘定科目の候補:
            </span>
            {currentTask.hintAccounts.map((acc) => {
              const def = getAccountDef(acc);
              const meta = ELEMENT_META[def?.element ?? 'asset'];
              return (
                <span
                  key={acc}
                  className={`px-2 py-0.5 rounded text-[11px] font-semibold border ${meta.badgeCls}`}
                >
                  {acc}（{meta.label}）
                </span>
              );
            })}
          </div>
        )}
      </div>

      {/* Main Content + Optional Live 5-Box Preview */}
      <div className={spec.showFiveBoxLive ? 'grid grid-cols-1 lg:grid-cols-12 gap-4' : 'space-y-4'}>
        <div className={spec.showFiveBoxLive ? 'lg:col-span-8 space-y-3' : 'space-y-3'}>
          {/* Debit & Credit columns */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* Debit Side */}
            <div
              className={`rounded-lg border p-3 space-y-2 ${
                isDark ? 'bg-slate-950/60 border-slate-700' : 'bg-blue-50/30 border-blue-200'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-blue-600 dark:text-blue-400">
                  借方（左側）
                </span>
                <button
                  type="button"
                  onClick={() => addRow('debits')}
                  className="flex items-center gap-1 text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                >
                  <Plus className="w-3 h-3" /> 行追加
                </button>
              </div>
              {currentEntry.debits.map((row, idx) => (
                <div key={row.id} className="flex items-center gap-1.5">
                  <AccountSelect
                    value={row.account}
                    onChange={(account) => updateRow('debits', row.id, { account })}
                    hintAccounts={currentTask.hintAccounts}
                    extraAccounts={extraAccounts}
                    ariaLabel={`借方科目${idx + 1}`}
                  />
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="金額"
                    value={row.amountStr}
                    onChange={(e) => updateRow('debits', row.id, { amountStr: e.target.value })}
                    onBlur={() => {
                      const val = parseNumericString(row.amountStr);
                      if (!Number.isNaN(val) && val > 0) {
                        updateRow('debits', row.id, { amountStr: Math.round(val).toLocaleString('ja-JP') });
                      }
                    }}
                    className={`w-28 rounded-md border px-2 py-1.5 text-right text-xs font-mono-num focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      isDark
                        ? 'bg-slate-900 border-slate-700 text-slate-100'
                        : 'bg-white border-slate-300 text-slate-900'
                    }`}
                  />
                  {currentEntry.debits.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeRow('debits', row.id)}
                      className="p-1 text-slate-400 hover:text-red-500"
                      title="行を削除"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            {/* Credit Side */}
            <div
              className={`rounded-lg border p-3 space-y-2 ${
                isDark ? 'bg-slate-950/60 border-slate-700' : 'bg-rose-50/30 border-rose-200'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-rose-600 dark:text-rose-400">
                  貸方（右側）
                </span>
                <button
                  type="button"
                  onClick={() => addRow('credits')}
                  className="flex items-center gap-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:underline"
                >
                  <Plus className="w-3 h-3" /> 行追加
                </button>
              </div>
              {currentEntry.credits.map((row, idx) => (
                <div key={row.id} className="flex items-center gap-1.5">
                  <AccountSelect
                    value={row.account}
                    onChange={(account) => updateRow('credits', row.id, { account })}
                    hintAccounts={currentTask.hintAccounts}
                    extraAccounts={extraAccounts}
                    ariaLabel={`貸方科目${idx + 1}`}
                  />
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="金額"
                    value={row.amountStr}
                    onChange={(e) => updateRow('credits', row.id, { amountStr: e.target.value })}
                    onBlur={() => {
                      const val = parseNumericString(row.amountStr);
                      if (!Number.isNaN(val) && val > 0) {
                        updateRow('credits', row.id, { amountStr: Math.round(val).toLocaleString('ja-JP') });
                      }
                    }}
                    className={`w-28 rounded-md border px-2 py-1.5 text-right text-xs font-mono-num focus:outline-none focus:ring-2 focus:ring-rose-500 ${
                      isDark
                        ? 'bg-slate-900 border-slate-700 text-slate-100'
                        : 'bg-white border-slate-300 text-slate-900'
                    }`}
                  />
                  {currentEntry.credits.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeRow('credits', row.id)}
                      className="p-1 text-slate-400 hover:text-red-500"
                      title="行を削除"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Live Debit vs Credit Balance Scale Bar */}
          <div
            className={`rounded-lg border p-2.5 space-y-1.5 ${
              isDark ? 'bg-slate-800/60 border-slate-700' : 'bg-slate-50 border-slate-200'
            }`}
          >
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="font-mono-num text-blue-600 dark:text-blue-400">
                借方合計: {formatYen(debitSum)} 円
              </span>
              <span
                className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold ${
                  isBalanced
                    ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                    : debitSum === 0 && creditSum === 0
                      ? 'bg-slate-500/15 text-slate-500'
                      : 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                }`}
              >
                <Scale className="w-3.5 h-3.5" />
                {isBalanced
                  ? '貸借一致!'
                  : debitSum === 0 && creditSum === 0
                    ? '金額を入力'
                    : `差額 ${formatYen(Math.abs(debitSum - creditSum))} 円`}
              </span>
              <span className="font-mono-num text-rose-600 dark:text-rose-400">
                貸方合計: {formatYen(creditSum)} 円
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1 h-2.5 rounded-full overflow-hidden bg-slate-200 dark:bg-slate-700 p-0.5">
              <div className="flex justify-end">
                <div
                  className="h-full rounded-l-full bg-blue-500 transition-all duration-300"
                  style={{ width: `${Math.min(100, (debitSum / maxSide) * 100)}%` }}
                />
              </div>
              <div className="flex justify-start">
                <div
                  className="h-full rounded-r-full bg-rose-500 transition-all duration-300"
                  style={{ width: `${Math.min(100, (creditSum / maxSide) * 100)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={resetTask}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                isDark
                  ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                  : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <RotateCcw className="w-3.5 h-3.5" /> リセット
            </button>
            <button
              type="button"
              onClick={checkCurrentTask}
              className="px-4 py-1.5 rounded-lg text-xs font-bold bg-blue-600 text-white hover:bg-blue-700 shadow-sm transition-colors"
            >
              仕訳を判定する
            </button>
          </div>
        </div>

        {/* Optional Live 5-Box Preview */}
        {spec.showFiveBoxLive && (
          <div
            className={`lg:col-span-4 rounded-lg border p-3 space-y-2.5 ${
              isDark ? 'bg-slate-950/60 border-slate-700' : 'bg-slate-50 border-slate-200'
            }`}
          >
            <div className="text-xs font-bold flex items-center justify-between">
              <span>リアルタイム5要素変動</span>
              <span className="text-[10px] font-normal text-slate-500">B/S & P/L</span>
            </div>

            {/* Mini B/S */}
            <div className="space-y-1">
              <div className="text-[10px] font-bold text-slate-500">貸借対照表 (B/S) 増減</div>
              <div className="grid grid-cols-2 gap-1.5">
                <div className={`rounded border p-2 ${ELEMENT_META.asset.softBgCls} ${ELEMENT_META.asset.borderCls}`}>
                  <div className={`text-[10px] font-bold ${ELEMENT_META.asset.textCls}`}>資産</div>
                  <div className="text-xs font-mono-num font-bold mt-0.5">
                    {fiveBoxTotals.asset >= 0 ? '+' : ''}
                    {formatYen(fiveBoxTotals.asset)}
                  </div>
                </div>
                <div className="space-y-1">
                  <div className={`rounded border p-1.5 ${ELEMENT_META.liability.softBgCls} ${ELEMENT_META.liability.borderCls}`}>
                    <div className={`text-[10px] font-bold ${ELEMENT_META.liability.textCls}`}>負債</div>
                    <div className="text-xs font-mono-num font-bold">
                      {fiveBoxTotals.liability >= 0 ? '+' : ''}
                      {formatYen(fiveBoxTotals.liability)}
                    </div>
                  </div>
                  <div className={`rounded border p-1.5 ${ELEMENT_META.equity.softBgCls} ${ELEMENT_META.equity.borderCls}`}>
                    <div className={`text-[10px] font-bold ${ELEMENT_META.equity.textCls}`}>純資産</div>
                    <div className="text-xs font-mono-num font-bold">
                      {fiveBoxTotals.equity >= 0 ? '+' : ''}
                      {formatYen(fiveBoxTotals.equity)}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Mini P/L */}
            <div className="space-y-1">
              <div className="text-[10px] font-bold text-slate-500">損益計算書 (P/L) 増減</div>
              <div className="grid grid-cols-2 gap-1.5">
                <div className={`rounded border p-2 ${ELEMENT_META.expense.softBgCls} ${ELEMENT_META.expense.borderCls}`}>
                  <div className={`text-[10px] font-bold ${ELEMENT_META.expense.textCls}`}>費用</div>
                  <div className="text-xs font-mono-num font-bold mt-0.5">
                    {fiveBoxTotals.expense >= 0 ? '+' : ''}
                    {formatYen(fiveBoxTotals.expense)}
                  </div>
                </div>
                <div className={`rounded border p-2 ${ELEMENT_META.revenue.softBgCls} ${ELEMENT_META.revenue.borderCls}`}>
                  <div className={`text-[10px] font-bold ${ELEMENT_META.revenue.textCls}`}>収益</div>
                  <div className="text-xs font-mono-num font-bold mt-0.5">
                    {fiveBoxTotals.revenue >= 0 ? '+' : ''}
                    {formatYen(fiveBoxTotals.revenue)}
                  </div>
                </div>
              </div>
              <div className="text-[11px] font-mono-num text-right font-semibold text-emerald-600 dark:text-emerald-400">
                利益インパクト: {fiveBoxTotals.revenue - fiveBoxTotals.expense >= 0 ? '+' : ''}
                {formatYen(fiveBoxTotals.revenue - fiveBoxTotals.expense)} 円
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Verdict & Explanation */}
      {currentResult && (
        <div
          className={`rounded-lg border p-3 text-xs space-y-1.5 ${
            currentResult.ok
              ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-800 dark:text-emerald-200'
              : 'bg-rose-500/10 border-rose-500/40 text-rose-800 dark:text-rose-200'
          }`}
        >
          <div className="flex items-center gap-1.5 font-bold text-sm">
            {currentResult.ok ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                正解！バッチリです！
              </>
            ) : (
              <>
                <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                {currentResult.reason}
              </>
            )}
          </div>
          {currentResult.ok && (
            <p className="leading-relaxed opacity-95">{currentTask.explanation}</p>
          )}
        </div>
      )}
    </div>
  );
};

import React, { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Plus, RotateCcw, Trash2 } from 'lucide-react';
import type { InteractiveLabSpec, JournalLine } from '../../types/accounting';
import { getAccountDef } from '../../constants/accountsMaster';
import { AccountSelect } from './AccountSelect';
import { ELEMENT_META, formatYen, parseNumericString, useIsDark } from './tableUtils';

type FiveBoxSpec = Extract<InteractiveLabSpec, { type: 'five-box' }>;

interface Props {
  spec: FiveBoxSpec;
  nodeId: string;
  onComplete?: () => void;
}

export const LinkedFiveBoxBSPL: React.FC<Props> = ({ spec, onComplete }) => {
  const isDark = useIsDark();
  const [selectedPresetIdx, setSelectedPresetIdx] = useState<number | null>(null);
  const [visitedPresets, setVisitedPresets] = useState<Set<number>>(new Set());
  const [customApplied, setCustomApplied] = useState(false);

  const [customDebits, setCustomDebits] = useState<{ id: string; account: string; amountStr: string }[]>([
    { id: 'cd-1', account: '現金', amountStr: '10000' },
  ]);
  const [customCredits, setCustomCredits] = useState<{ id: string; account: string; amountStr: string }[]>([
    { id: 'cc-1', account: '売上', amountStr: '10000' },
  ]);

  const activeMode: 'initial' | 'preset' | 'custom' =
    customApplied ? 'custom' : selectedPresetIdx !== null ? 'preset' : 'initial';

  const activeJournal: { debits: JournalLine[]; credits: JournalLine[]; note: string } | null =
    useMemo(() => {
      if (activeMode === 'preset' && selectedPresetIdx !== null && spec.presets[selectedPresetIdx]) {
        const p = spec.presets[selectedPresetIdx];
        return { debits: p.debits, credits: p.credits, note: p.note };
      }
      if (activeMode === 'custom') {
        return {
          debits: customDebits.map((r) => ({
            account: r.account,
            amount: parseNumericString(r.amountStr) || 0,
          })),
          credits: customCredits.map((r) => ({
            account: r.account,
            amount: parseNumericString(r.amountStr) || 0,
          })),
          note: 'カスタム仕訳を反映中',
        };
      }
      return null;
    }, [activeMode, selectedPresetIdx, spec.presets, customDebits, customCredits]);

  const { bs, pl, delta } = useMemo(() => {
    const d = { asset: 0, liability: 0, equity: 0, expense: 0, revenue: 0 };
    if (activeJournal) {
      const apply = (lines: JournalLine[], side: 'debit' | 'credit') => {
        for (const l of lines) {
          if (!l.account || l.amount <= 0) continue;
          const def = getAccountDef(l.account);
          if (!def) continue;
          const isDebitNormal =
            (def.element === 'asset' || def.element === 'expense') !== Boolean(def.isContra);
          const sign = (side === 'debit') === isDebitNormal ? 1 : -1;
          const net = def.isContra ? -sign * l.amount : sign * l.amount;
          d[def.element] += net;
        }
      };
      apply(activeJournal.debits, 'debit');
      apply(activeJournal.credits, 'credit');
    }

    const assets = Math.max(0, spec.initialBS.assets + d.asset);
    const liabilities = Math.max(0, spec.initialBS.liabilities + d.liability);
    const baseEquity = Math.max(0, spec.initialBS.equity + d.equity);
    const expenses = Math.max(0, spec.initialPL.expenses + d.expense);
    const revenues = Math.max(0, spec.initialPL.revenues + d.revenue);
    const netIncome = revenues - expenses;

    return {
      bs: { assets, liabilities, baseEquity, netIncome },
      pl: { expenses, revenues, netIncome },
      delta: d,
    };
  }, [activeJournal, spec.initialBS, spec.initialPL]);

  const bsMax = Math.max(
    bs.assets,
    bs.liabilities + bs.baseEquity + Math.max(0, bs.netIncome),
    1,
  );
  const plMax = Math.max(pl.revenues, pl.expenses + Math.max(0, pl.netIncome), 1);

  const handleSelectPreset = (idx: number) => {
    setCustomApplied(false);
    setSelectedPresetIdx(idx);
    const next = new Set(visitedPresets);
    next.add(idx);
    setVisitedPresets(next);
    if (next.size >= Math.min(2, spec.presets.length)) {
      onComplete?.();
    }
  };

  const handleApplyCustom = () => {
    const dSum = customDebits.reduce((s, r) => s + (parseNumericString(r.amountStr) || 0), 0);
    const cSum = customCredits.reduce((s, r) => s + (parseNumericString(r.amountStr) || 0), 0);
    if (dSum > 0 && dSum === cSum) {
      setSelectedPresetIdx(null);
      setCustomApplied(true);
      onComplete?.();
    }
  };

  const customDSum = customDebits.reduce((s, r) => s + (parseNumericString(r.amountStr) || 0), 0);
  const customCSum = customCredits.reduce((s, r) => s + (parseNumericString(r.amountStr) || 0), 0);

  const cardBg = isDark
    ? 'bg-slate-900/90 border-slate-700 text-slate-100'
    : 'bg-white border-slate-200 text-slate-900';

  const boxHeight = (val: number, maxVal: number) =>
    Math.max(36, Math.round((Math.max(0, val) / maxVal) * 190));

  return (
    <div className={`rounded-xl border p-4 shadow-sm space-y-4 ${cardBg}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 text-[11px] font-bold rounded-full bg-emerald-600 text-white">
              5要素連動ボックス
            </span>
            <h3 className="text-base font-bold">{spec.title}</h3>
          </div>
          <p className={`text-xs mt-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
            {spec.scenario}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setSelectedPresetIdx(null);
            setCustomApplied(false);
          }}
          className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border ${
            isDark
              ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
              : 'bg-slate-50 border-slate-300 text-slate-700 hover:bg-slate-100'
          }`}
        >
          <RotateCcw className="w-3.5 h-3.5" /> 初期状態に戻す
        </button>
      </div>

      {/* Preset transaction buttons */}
      <div className="space-y-1.5">
        <div className="text-xs font-bold opacity-80">プリセット取引をクリックして連動を確認:</div>
        <div className="flex flex-wrap gap-2">
          {spec.presets.map((p, idx) => {
            const active = activeMode === 'preset' && selectedPresetIdx === idx;
            const visited = visitedPresets.has(idx);
            return (
              <button
                key={p.label}
                type="button"
                onClick={() => handleSelectPreset(idx)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                  active
                    ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                    : isDark
                      ? 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700'
                      : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {visited && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                {p.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Active journal preview */}
      {activeJournal && (
        <div
          className={`rounded-lg border p-3 text-xs flex flex-wrap items-center justify-between gap-3 ${
            isDark ? 'bg-slate-800/70 border-slate-700' : 'bg-blue-50/50 border-blue-200'
          }`}
        >
          <div className="flex flex-wrap items-center gap-2 font-mono-num">
            <span className="font-sans font-bold text-blue-600 dark:text-blue-400">仕訳:</span>
            <span>
              (借){' '}
              {activeJournal.debits.map((d) => `${d.account} ${formatYen(d.amount)}`).join(' / ')}
            </span>
            <span className="opacity-50">|</span>
            <span>
              (貸){' '}
              {activeJournal.credits.map((c) => `${c.account} ${formatYen(c.amount)}`).join(' / ')}
            </span>
          </div>
          <span className="text-[11px] font-medium opacity-85">{activeJournal.note}</span>
        </div>
      )}

      {/* 5-Box Diagram */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* B/S Box */}
        <div
          className={`rounded-xl border p-3 space-y-2 ${
            isDark ? 'bg-slate-950/60 border-slate-700' : 'bg-slate-50 border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-bold">
            <span>貸借対照表 (B/S)</span>
            <span className="font-mono-num opacity-75">
              借方 {formatYen(bs.assets)} = 貸方{' '}
              {formatYen(bs.liabilities + bs.baseEquity + bs.netIncome)}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 items-end min-h-[210px] pt-2">
            {/* Left: Assets */}
            <div
              className={`rounded-lg border-2 p-2.5 flex flex-col justify-between transition-all duration-500 ${ELEMENT_META.asset.softBgCls} ${ELEMENT_META.asset.borderCls}`}
              style={{ height: `${boxHeight(bs.assets, bsMax)}px` }}
            >
              <div className="flex items-center justify-between">
                <span className={`text-xs font-bold ${ELEMENT_META.asset.textCls}`}>資産</span>
                {delta.asset !== 0 && (
                  <span className="text-[10px] font-mono-num font-bold px-1 rounded bg-blue-600 text-white">
                    {delta.asset > 0 ? `+${formatYen(delta.asset)}` : formatYen(delta.asset)}
                  </span>
                )}
              </div>
              <div className="text-sm font-mono-num font-extrabold">{formatYen(bs.assets)} 円</div>
            </div>

            {/* Right: Liabilities + Equity + Net Income */}
            <div className="flex flex-col gap-1.5 justify-end">
              <div
                className={`rounded-lg border-2 p-2 flex flex-col justify-between transition-all duration-500 ${ELEMENT_META.liability.softBgCls} ${ELEMENT_META.liability.borderCls}`}
                style={{ height: `${boxHeight(bs.liabilities, bsMax)}px` }}
              >
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-bold ${ELEMENT_META.liability.textCls}`}>負債</span>
                  {delta.liability !== 0 && (
                    <span className="text-[10px] font-mono-num font-bold px-1 rounded bg-red-600 text-white">
                      {delta.liability > 0 ? `+${formatYen(delta.liability)}` : formatYen(delta.liability)}
                    </span>
                  )}
                </div>
                <div className="text-xs font-mono-num font-extrabold">
                  {formatYen(bs.liabilities)} 円
                </div>
              </div>

              <div
                className={`rounded-lg border-2 p-2 flex flex-col justify-between transition-all duration-500 ${ELEMENT_META.equity.softBgCls} ${ELEMENT_META.equity.borderCls}`}
                style={{
                  height: `${boxHeight(bs.baseEquity + Math.max(0, bs.netIncome), bsMax)}px`,
                }}
              >
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-bold ${ELEMENT_META.equity.textCls}`}>
                    純資産 (元手+利益)
                  </span>
                  {delta.equity !== 0 && (
                    <span className="text-[10px] font-mono-num font-bold px-1 rounded bg-emerald-600 text-white">
                      {delta.equity > 0 ? `+${formatYen(delta.equity)}` : formatYen(delta.equity)}
                    </span>
                  )}
                </div>
                <div className="text-xs font-mono-num font-extrabold">
                  {formatYen(bs.baseEquity + bs.netIncome)} 円
                  {bs.netIncome !== 0 && (
                    <span className="ml-1 text-[10px] font-normal opacity-80">
                      (うち純利益 {formatYen(bs.netIncome)})
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* P/L Box */}
        <div
          className={`rounded-xl border p-3 space-y-2 ${
            isDark ? 'bg-slate-950/60 border-slate-700' : 'bg-slate-50 border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-bold">
            <span>損益計算書 (P/L)</span>
            <span className="font-mono-num text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
              <ArrowRight className="w-3.5 h-3.5" />
              当期純利益: {formatYen(pl.netIncome)} 円
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 items-end min-h-[210px] pt-2">
            {/* Left: Expenses + Net Income */}
            <div className="flex flex-col gap-1.5 justify-end">
              <div
                className={`rounded-lg border-2 p-2 flex flex-col justify-between transition-all duration-500 ${ELEMENT_META.expense.softBgCls} ${ELEMENT_META.expense.borderCls}`}
                style={{ height: `${boxHeight(pl.expenses, plMax)}px` }}
              >
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-bold ${ELEMENT_META.expense.textCls}`}>費用</span>
                  {delta.expense !== 0 && (
                    <span className="text-[10px] font-mono-num font-bold px-1 rounded bg-orange-600 text-white">
                      {delta.expense > 0 ? `+${formatYen(delta.expense)}` : formatYen(delta.expense)}
                    </span>
                  )}
                </div>
                <div className="text-xs font-mono-num font-extrabold">{formatYen(pl.expenses)} 円</div>
              </div>
              {pl.netIncome >= 0 && (
                <div
                  className="rounded-lg border-2 border-dashed border-emerald-500 bg-emerald-500/15 p-2 flex flex-col justify-between transition-all duration-500"
                  style={{ height: `${Math.max(36, Math.round((pl.netIncome / plMax) * 180))}px` }}
                >
                  <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                    当期純利益 → 純資産へ
                  </span>
                  <div className="text-xs font-mono-num font-extrabold text-emerald-700 dark:text-emerald-300">
                    {formatYen(pl.netIncome)} 円
                  </div>
                </div>
              )}
            </div>

            {/* Right: Revenues */}
            <div
              className={`rounded-lg border-2 p-2.5 flex flex-col justify-between transition-all duration-500 ${ELEMENT_META.revenue.softBgCls} ${ELEMENT_META.revenue.borderCls}`}
              style={{ height: `${boxHeight(pl.revenues, plMax)}px` }}
            >
              <div className="flex items-center justify-between">
                <span className={`text-xs font-bold ${ELEMENT_META.revenue.textCls}`}>収益</span>
                {delta.revenue !== 0 && (
                  <span className="text-[10px] font-mono-num font-bold px-1 rounded bg-violet-600 text-white">
                    {delta.revenue > 0 ? `+${formatYen(delta.revenue)}` : formatYen(delta.revenue)}
                  </span>
                )}
              </div>
              <div className="text-sm font-mono-num font-extrabold">{formatYen(pl.revenues)} 円</div>
            </div>
          </div>
        </div>
      </div>

      {/* Custom journal sandbox */}
      <div
        className={`rounded-lg border p-3 space-y-2.5 ${
          isDark ? 'bg-slate-800/50 border-slate-700' : 'bg-slate-50 border-slate-200'
        }`}
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold">自由入力テスト：好きな仕訳を入れて動きを実験！</span>
          <button
            type="button"
            onClick={handleApplyCustom}
            disabled={customDSum <= 0 || customDSum !== customCSum}
            className="px-3 py-1 rounded-md text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-40"
          >
            ボックスに反映
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {/* Custom Debits */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-[11px] font-bold text-blue-600 dark:text-blue-400">
              <span>借方</span>
              <button
                type="button"
                onClick={() =>
                  setCustomDebits((p) => [
                    ...p,
                    { id: `cd-${Date.now()}`, account: '', amountStr: '' },
                  ])
                }
                className="flex items-center gap-0.5 hover:underline"
              >
                <Plus className="w-3 h-3" /> 行
              </button>
            </div>
            {customDebits.map((r) => (
              <div key={r.id} className="flex items-center gap-1.5">
                <AccountSelect
                  value={r.account}
                  onChange={(account) =>
                    setCustomDebits((p) => p.map((x) => (x.id === r.id ? { ...x, account } : x)))
                  }
                />
                <input
                  type="text"
                  value={r.amountStr}
                  onChange={(e) =>
                    setCustomDebits((p) =>
                      p.map((x) => (x.id === r.id ? { ...x, amountStr: e.target.value } : x)),
                    )
                  }
                  placeholder="金額"
                  className={`w-24 rounded border px-2 py-1 text-right text-xs font-mono-num ${
                    isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-300'
                  }`}
                />
                {customDebits.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setCustomDebits((p) => p.filter((x) => x.id !== r.id))}
                    className="text-slate-400 hover:text-red-500"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Custom Credits */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-[11px] font-bold text-rose-600 dark:text-rose-400">
              <span>貸方</span>
              <button
                type="button"
                onClick={() =>
                  setCustomCredits((p) => [
                    ...p,
                    { id: `cc-${Date.now()}`, account: '', amountStr: '' },
                  ])
                }
                className="flex items-center gap-0.5 hover:underline"
              >
                <Plus className="w-3 h-3" /> 行
              </button>
            </div>
            {customCredits.map((r) => (
              <div key={r.id} className="flex items-center gap-1.5">
                <AccountSelect
                  value={r.account}
                  onChange={(account) =>
                    setCustomCredits((p) => p.map((x) => (x.id === r.id ? { ...x, account } : x)))
                  }
                />
                <input
                  type="text"
                  value={r.amountStr}
                  onChange={(e) =>
                    setCustomCredits((p) =>
                      p.map((x) => (x.id === r.id ? { ...x, amountStr: e.target.value } : x)),
                    )
                  }
                  placeholder="金額"
                  className={`w-24 rounded border px-2 py-1 text-right text-xs font-mono-num ${
                    isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-300'
                  }`}
                />
                {customCredits.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setCustomCredits((p) => p.filter((x) => x.id !== r.id))}
                    className="text-slate-400 hover:text-red-500"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
        {customDSum !== customCSum && (
          <div className="text-[11px] text-amber-600 dark:text-amber-400 font-semibold">
            ※ 借方合計 ({formatYen(customDSum)}) と 貸方合計 ({formatYen(customCSum)}) を一致させると反映できます
          </div>
        )}
      </div>
    </div>
  );
};

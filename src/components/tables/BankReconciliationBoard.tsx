import React, { useMemo, useState } from 'react';
import { Building2, CheckCircle2, Landmark, RotateCcw, Scale, XCircle } from 'lucide-react';
import type { InteractiveLabSpec } from '../../types/accounting';
import { formatYen, useIsDark } from './tableUtils';

type BankReconSpec = Extract<InteractiveLabSpec, { type: 'bank-recon' }>;

interface Props {
  spec: BankReconSpec;
  nodeId: string;
  onComplete?: () => void;
}

interface ItemChoice {
  side: 'company' | 'bank';
  sign: 1 | -1;
  journalRequired: boolean;
}

export const BankReconciliationBoard: React.FC<Props> = ({ spec, onComplete }) => {
  const isDark = useIsDark();
  const [choices, setChoices] = useState<Record<string, ItemChoice>>(() => {
    const init: Record<string, ItemChoice> = {};
    for (const item of spec.items) {
      init[item.id] = {
        side: 'company',
        sign: 1,
        journalRequired: true,
      };
    }
    return init;
  });
  const [checked, setChecked] = useState(false);

  const { companyAdjusted, bankAdjusted } = useMemo(() => {
    let comp = spec.companyInitial;
    let bank = spec.bankInitial;
    for (const item of spec.items) {
      const c = choices[item.id];
      if (!c) continue;
      if (c.side === 'company') {
        comp += c.sign * item.amount;
      } else {
        bank += c.sign * item.amount;
      }
    }
    return { companyAdjusted: comp, bankAdjusted: bank };
  }, [spec, choices]);

  const updateChoice = (id: string, patch: Partial<ItemChoice>) => {
    setChoices((prev) => ({
      ...prev,
      [id]: { ...prev[id], ...patch },
    }));
    setChecked(false);
  };

  const isItemCorrect = (id: string) => {
    const item = spec.items.find((i) => i.id === id);
    const c = choices[id];
    if (!item || !c) return false;
    return (
      c.side === item.side &&
      c.sign === item.sign &&
      c.journalRequired === item.journalRequired
    );
  };

  const allCorrect =
    spec.items.every((i) => isItemCorrect(i.id)) &&
    companyAdjusted === spec.reconciledBalance &&
    bankAdjusted === spec.reconciledBalance;

  const handleVerify = () => {
    setChecked(true);
    if (allCorrect) {
      onComplete?.();
    }
  };

  const cardBg = isDark
    ? 'bg-slate-900/90 border-slate-700 text-slate-100'
    : 'bg-white border-slate-200 text-slate-900';

  const renderColumn = (side: 'company' | 'bank') => {
    const isCompany = side === 'company';
    const initial = isCompany ? spec.companyInitial : spec.bankInitial;
    const adjusted = isCompany ? companyAdjusted : bankAdjusted;
    const assigned = spec.items.filter((i) => choices[i.id]?.side === side);

    return (
      <div
        className={`rounded-xl border p-3 space-y-2 ${
          isCompany
            ? isDark
              ? 'bg-blue-950/30 border-blue-800'
              : 'bg-blue-50/40 border-blue-200'
            : isDark
              ? 'bg-violet-950/30 border-violet-800'
              : 'bg-violet-50/40 border-violet-200'
        }`}
      >
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-xs font-extrabold">
            {isCompany ? (
              <Building2 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            ) : (
              <Landmark className="w-4 h-4 text-violet-600 dark:text-violet-400" />
            )}
            {isCompany ? '企業残高基準（帳簿残高）' : '銀行残高基準（銀行証明残高）'}
          </span>
          <span className="text-[10px] font-bold opacity-75">
            {isCompany ? '会社の修正仕訳が必要' : '銀行側の未処理（仕訳不要）'}
          </span>
        </div>

        <div className="flex justify-between items-center text-xs border-b border-slate-300 dark:border-slate-700 pb-1.5">
          <span>修正前残高</span>
          <span className="font-mono-num font-bold">{formatYen(initial)} 円</span>
        </div>

        <div className="space-y-1 min-h-[70px]">
          {assigned.length === 0 ? (
            <div className="text-[11px] opacity-50 py-3 text-center">
              下の項目から「{isCompany ? '企業側' : '銀行側'}」に割り当てると表示されます
            </div>
          ) : (
            assigned.map((item) => {
              const c = choices[item.id];
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between text-xs py-0.5"
                >
                  <span className="truncate pr-2">
                    <span
                      className={`inline-block w-4 font-bold ${
                        c.sign === 1
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {c.sign === 1 ? '+' : '-'}
                    </span>
                    {item.label}
                  </span>
                  <span className="font-mono-num shrink-0">
                    {c.sign === 1 ? '+' : '△'}
                    {formatYen(item.amount)}
                  </span>
                </div>
              );
            })
          )}
        </div>

        <div
          className={`flex justify-between items-center text-xs font-extrabold pt-2 border-t-2 border-double ${
            adjusted === spec.reconciledBalance
              ? 'border-emerald-500 text-emerald-700 dark:text-emerald-300'
              : 'border-slate-400'
          }`}
        >
          <span>修正後残高</span>
          <span className="font-mono-num text-sm">{formatYen(adjusted)} 円</span>
        </div>
      </div>
    );
  };

  return (
    <div className={`rounded-xl border p-4 shadow-sm space-y-4 ${cardBg}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 text-[11px] font-bold rounded-full bg-teal-600 text-white">
              銀行勘定調整表ビルダー
            </span>
            <h3 className="text-base font-bold">{spec.title}</h3>
          </div>
          <p className={`text-xs mt-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
            企業側・銀行側どちらの残高に加減すべきかと、会社の修正仕訳の要否を判定して両残高を一致させよう！
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            const reset: Record<string, ItemChoice> = {};
            for (const item of spec.items) {
              reset[item.id] = { side: 'company', sign: 1, journalRequired: true };
            }
            setChoices(reset);
            setChecked(false);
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

      {/* Side-by-side Live Balances */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {renderColumn('company')}
        {renderColumn('bank')}
      </div>

      {/* Convergence Meter */}
      <div
        className={`rounded-lg border px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs font-bold ${
          companyAdjusted === bankAdjusted && companyAdjusted === spec.reconciledBalance
            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
            : isDark
              ? 'bg-slate-800/70 border-slate-700'
              : 'bg-slate-50 border-slate-200'
        }`}
      >
        <span className="flex items-center gap-1.5">
          <Scale className="w-4 h-4" />
          企業調整後 {formatYen(companyAdjusted)} 円 vs 銀行調整後 {formatYen(bankAdjusted)} 円
        </span>
        <span className="font-mono-num">
          {companyAdjusted === bankAdjusted
            ? `一致！（差額 0 円 / 目標 ${formatYen(spec.reconciledBalance)} 円）`
            : `ズレ: ${formatYen(Math.abs(companyAdjusted - bankAdjusted))} 円`}
        </span>
      </div>

      {/* Item Configuration Cards */}
      <div className="space-y-2">
        <div className="text-xs font-bold">調整項目の分類（すべて設定しよう）:</div>
        {spec.items.map((item) => {
          const c = choices[item.id];
          const ok = checked && isItemCorrect(item.id);
          const ng = checked && !isItemCorrect(item.id);

          return (
            <div
              key={item.id}
              className={`rounded-lg border p-3 space-y-2 transition-colors ${
                ok
                  ? 'border-emerald-500 bg-emerald-500/10'
                  : ng
                    ? 'border-rose-500 bg-rose-500/10'
                    : isDark
                      ? 'bg-slate-800/60 border-slate-700'
                      : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-bold">
                  {item.label}{' '}
                  <span className="font-mono-num text-blue-600 dark:text-blue-400">
                    ({formatYen(item.amount)} 円)
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                  {/* Side Toggle */}
                  <div className="inline-flex rounded border border-slate-300 dark:border-slate-600 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => updateChoice(item.id, { side: 'company' })}
                      className={`px-2 py-1 ${
                        c.side === 'company'
                          ? 'bg-blue-600 text-white'
                          : isDark
                            ? 'bg-slate-900 text-slate-300'
                            : 'bg-white text-slate-700'
                      }`}
                    >
                      企業側
                    </button>
                    <button
                      type="button"
                      onClick={() => updateChoice(item.id, { side: 'bank' })}
                      className={`px-2 py-1 ${
                        c.side === 'bank'
                          ? 'bg-violet-600 text-white'
                          : isDark
                            ? 'bg-slate-900 text-slate-300'
                            : 'bg-white text-slate-700'
                      }`}
                    >
                      銀行側
                    </button>
                  </div>

                  {/* Sign Toggle */}
                  <div className="inline-flex rounded border border-slate-300 dark:border-slate-600 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => updateChoice(item.id, { sign: 1 })}
                      className={`px-2 py-1 ${
                        c.sign === 1
                          ? 'bg-emerald-600 text-white'
                          : isDark
                            ? 'bg-slate-900 text-slate-300'
                            : 'bg-white text-slate-700'
                      }`}
                    >
                      + 加算
                    </button>
                    <button
                      type="button"
                      onClick={() => updateChoice(item.id, { sign: -1 })}
                      className={`px-2 py-1 ${
                        c.sign === -1
                          ? 'bg-rose-600 text-white'
                          : isDark
                            ? 'bg-slate-900 text-slate-300'
                            : 'bg-white text-slate-700'
                      }`}
                    >
                      - 減算
                    </button>
                  </div>

                  {/* Journal Required Toggle */}
                  <div className="inline-flex rounded border border-slate-300 dark:border-slate-600 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => updateChoice(item.id, { journalRequired: true })}
                      className={`px-2 py-1 ${
                        c.journalRequired
                          ? 'bg-amber-600 text-white'
                          : isDark
                            ? 'bg-slate-900 text-slate-300'
                            : 'bg-white text-slate-700'
                      }`}
                    >
                      要仕訳
                    </button>
                    <button
                      type="button"
                      onClick={() => updateChoice(item.id, { journalRequired: false })}
                      className={`px-2 py-1 ${
                        !c.journalRequired
                          ? 'bg-slate-600 text-white'
                          : isDark
                            ? 'bg-slate-900 text-slate-300'
                            : 'bg-white text-slate-700'
                      }`}
                    >
                      仕訳不要
                    </button>
                  </div>
                </div>
              </div>

              {checked && (
                <div className="text-[11px] opacity-90 pt-1 border-t border-slate-300/40 dark:border-slate-700/60">
                  {ok ? '✓ ' : '✗ '}
                  {item.explanation}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={handleVerify}
          className="px-4 py-1.5 rounded-lg text-xs font-bold bg-teal-600 text-white hover:bg-teal-700 shadow-sm"
        >
          銀行勘定調整表を判定する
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
              <span>
                完璧！正しい当座預金残高 {formatYen(spec.reconciledBalance)} 円に一致し、修正仕訳の要否もバッチリです！
              </span>
            </>
          ) : (
            <>
              <XCircle className="w-4 h-4 shrink-0" />
              <span>赤枠の項目の「企業側 vs 銀行側」「加算 vs 減算」「要仕訳 vs 不要」を見直してください。</span>
            </>
          )}
        </div>
      )}
    </div>
  );
};

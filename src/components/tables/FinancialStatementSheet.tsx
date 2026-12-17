import React, { useMemo, useState } from 'react';
import { CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import type { InteractiveLabSpec } from '../../types/accounting';
import { formatYen, parseNumericString, useIsDark } from './tableUtils';

type FinancialStatementSpec = Extract<InteractiveLabSpec, { type: 'financial-statement' }>;

interface Props {
  spec: FinancialStatementSpec;
  nodeId: string;
  onComplete?: () => void;
}

export const FinancialStatementSheet: React.FC<Props> = ({ spec, onComplete }) => {
  const isDark = useIsDark();
  const [lineInputs, setLineInputs] = useState<Record<string, string>>({});
  const [ssInputs, setSsInputs] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState(false);

  const groupedSections = useMemo(() => {
    const groups: { section: string; lines: FinancialStatementSpec['lines'] }[] = [];
    for (const line of spec.lines) {
      const existing = groups.find((g) => g.section === line.section);
      if (existing) {
        existing.lines.push(line);
      } else {
        groups.push({ section: line.section, lines: [line] });
      }
    }
    return groups;
  }, [spec.lines]);

  const variantBadge =
    spec.variant === 'ss'
      ? { label: '株主資本等変動計算書 (S/S)', cls: 'bg-emerald-600 text-white' }
      : spec.variant === 'cr'
        ? { label: '製造原価報告書 (C/R)', cls: 'bg-orange-600 text-white' }
        : { label: '財務諸表 (B/S・P/L)', cls: 'bg-blue-600 text-white' };

  const blankLines = spec.lines.filter((l) => l.isBlank);
  const ssEditableTargets = useMemo(() => {
    const targets: { rowIdx: number; colIdx: number; answer: number }[] = [];
    (spec.ssRows ?? []).forEach((row, rowIdx) => {
      for (const colIdx of row.editableCols ?? []) {
        targets.push({ rowIdx, colIdx, answer: row.values[colIdx] ?? 0 });
      }
    });
    return targets;
  }, [spec.ssRows]);

  const checkAll = () => {
    const linesOk = blankLines.every(
      (l) => Math.round(parseNumericString(lineInputs[l.id] ?? '')) === Math.round(l.amount),
    );
    const ssOk = ssEditableTargets.every(
      (t) =>
        Math.round(parseNumericString(ssInputs[`${t.rowIdx}:${t.colIdx}`] ?? '')) ===
        Math.round(t.answer),
    );
    return linesOk && ssOk;
  };

  const handleVerify = () => {
    setChecked(true);
    if (checkAll()) {
      onComplete?.();
    }
  };

  const allCorrect = checked && checkAll();
  const cardBg = isDark
    ? 'bg-slate-900/90 border-slate-700 text-slate-100'
    : 'bg-white border-slate-200 text-slate-900';

  return (
    <div className={`rounded-xl border p-4 shadow-sm space-y-4 ${cardBg}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <span className={`px-2 py-0.5 text-[11px] font-bold rounded-full ${variantBadge.cls}`}>
              {variantBadge.label}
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
            setLineInputs({});
            setSsInputs({});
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

      {/* Variant: S/S 2D Matrix */}
      {spec.variant === 'ss' && spec.ssColumns && spec.ssRows ? (
        <div className="overflow-x-auto rounded-lg border border-slate-300 dark:border-slate-700">
          <table className="w-full text-xs border-collapse min-w-[640px]">
            <thead>
              <tr className={isDark ? 'bg-slate-800 text-slate-100' : 'bg-slate-100 text-slate-800'}>
                <th className="border-b border-r border-slate-300 dark:border-slate-700 px-3 py-2 text-left">
                  項目
                </th>
                {spec.ssColumns.map((col) => (
                  <th
                    key={col}
                    className="border-b border-r last:border-r-0 border-slate-300 dark:border-slate-700 px-2.5 py-2 text-right font-bold"
                  >
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {spec.ssRows.map((row, rIdx) => {
                const isBalanceRow =
                  row.label.includes('残高') || row.label.includes('合計');
                return (
                  <tr
                    key={`${row.label}-${rIdx}`}
                    className={
                      isBalanceRow
                        ? isDark
                          ? 'bg-slate-800/60 font-bold'
                          : 'bg-slate-50 font-bold'
                        : ''
                    }
                  >
                    <td className="border-r border-slate-200 dark:border-slate-800 px-3 py-2 whitespace-nowrap">
                      {row.label}
                    </td>
                    {row.values.map((val, cIdx) => {
                      const editable = row.editableCols?.includes(cIdx);
                      if (!editable) {
                        return (
                          <td
                            key={cIdx}
                            className={`border-r last:border-r-0 border-slate-200 dark:border-slate-800 px-2.5 py-2 text-right font-mono-num ${
                              val < 0 ? 'text-rose-600 dark:text-rose-400' : ''
                            }`}
                          >
                            {val === 0 ? '-' : formatYen(val)}
                          </td>
                        );
                      }
                      const key = `${rIdx}:${cIdx}`;
                      const raw = ssInputs[key] ?? '';
                      const parsed = Math.round(parseNumericString(raw));
                      const ok = checked && parsed === Math.round(val);
                      const ng = checked && parsed !== Math.round(val);
                      return (
                        <td
                          key={cIdx}
                          className="border-r last:border-r-0 border-slate-200 dark:border-slate-800 px-1.5 py-1 text-right"
                        >
                          <input
                            type="text"
                            inputMode="numeric"
                            placeholder="?"
                            value={raw}
                            onChange={(e) => {
                              setSsInputs((p) => ({ ...p, [key]: e.target.value }));
                              setChecked(false);
                            }}
                            className={`w-24 rounded border px-1.5 py-1 text-right text-xs font-mono-num focus:outline-none focus:ring-2 ${
                              ok
                                ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                : ng
                                  ? 'border-rose-500 bg-rose-500/15 text-rose-700 dark:text-rose-300'
                                  : isDark
                                    ? 'bg-slate-800 border-amber-500/60 text-amber-200'
                                    : 'bg-amber-50 border-amber-400 text-slate-900'
                            }`}
                          />
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        /* Variant: bs-pl or cr */
        <div className="space-y-3">
          {groupedSections.map((group) => (
            <div
              key={group.section}
              className={`rounded-lg border overflow-hidden ${
                isDark ? 'border-slate-700 bg-slate-950/60' : 'border-slate-300 bg-white'
              }`}
            >
              <div
                className={`px-3 py-1.5 text-xs font-extrabold border-b ${
                  isDark
                    ? 'bg-slate-800 border-slate-700 text-slate-100'
                    : 'bg-slate-100 border-slate-200 text-slate-800'
                }`}
              >
                {group.section}
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {group.lines.map((line) => {
                  const indentPad =
                    line.indent === 2 ? 'pl-10' : line.indent === 1 ? 'pl-6' : 'pl-3';
                  const parsed = Math.round(parseNumericString(lineInputs[line.id] ?? ''));
                  const ok = checked && line.isBlank && parsed === Math.round(line.amount);
                  const ng = checked && line.isBlank && parsed !== Math.round(line.amount);

                  return (
                    <div
                      key={line.id}
                      className={`flex items-center justify-between gap-3 pr-3 py-2 text-xs ${indentPad} ${
                        line.isTotal
                          ? isDark
                            ? 'bg-slate-800/60 font-extrabold border-t border-slate-600 border-b-2 border-b-slate-400'
                            : 'bg-slate-50 font-extrabold border-t border-slate-300 border-b-2 border-b-slate-700'
                          : ''
                      } ${line.isContra ? 'text-rose-600 dark:text-rose-400' : ''}`}
                    >
                      <span className="flex items-center gap-1.5">
                        {line.isContra && (
                          <span className="text-[10px] px-1 rounded bg-rose-500/15 border border-rose-500/30 font-bold">
                            控除
                          </span>
                        )}
                        <span>{line.label}</span>
                      </span>

                      {line.isBlank ? (
                        <input
                          type="text"
                          inputMode="numeric"
                          placeholder="金額を入力"
                          value={lineInputs[line.id] ?? ''}
                          onChange={(e) => {
                            setLineInputs((p) => ({ ...p, [line.id]: e.target.value }));
                            setChecked(false);
                          }}
                          className={`w-32 rounded border px-2 py-1 text-right text-xs font-mono-num focus:outline-none focus:ring-2 ${
                            ok
                              ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              : ng
                                ? 'border-rose-500 bg-rose-500/15 text-rose-700 dark:text-rose-300'
                                : isDark
                                  ? 'bg-slate-800 border-amber-500/60 text-amber-200'
                                  : 'bg-amber-50 border-amber-400 text-slate-900'
                          }`}
                        />
                      ) : (
                        <span className="font-mono-num">
                          {line.isContra && line.amount > 0
                            ? `△${formatYen(line.amount)}`
                            : formatYen(line.amount)}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs opacity-75">
          {blankLines.length + ssEditableTargets.length > 0
            ? `空欄（${blankLines.length + ssEditableTargets.length}箇所）を埋めて判定しよう`
            : '財務諸表の構造を確認したら完了ボタンを押そう'}
        </span>
        <button
          type="button"
          onClick={handleVerify}
          className="px-4 py-1.5 rounded-lg text-xs font-bold bg-blue-600 text-white hover:bg-blue-700 shadow-sm"
        >
          解答を判定する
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
              <span>正解！財務諸表の表示区分と金額のつながりが完璧です。</span>
            </>
          ) : (
            <>
              <XCircle className="w-4 h-4 shrink-0" />
              <span>赤枠の空欄を見直してください（控除項目やマイナス表記に注意！）。</span>
            </>
          )}
        </div>
      )}
    </div>
  );
};

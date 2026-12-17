import React, { useMemo, useState } from 'react';
import { CheckCircle2, Info, RotateCcw, XCircle } from 'lucide-react';
import type { InteractiveLabSpec } from '../../types/accounting';
import { getAccountDef } from '../../constants/accountsMaster';
import { ELEMENT_META, formatYen, parseNumericString, useIsDark } from './tableUtils';

type WorksheetSpec = Extract<InteractiveLabSpec, { type: 'worksheet-8col' }>;
type EditableColKey =
  | 'adjDebit'
  | 'adjCredit'
  | 'plDebit'
  | 'plCredit'
  | 'bsDebit'
  | 'bsCredit';

const COL_KEYS: EditableColKey[] = [
  'adjDebit',
  'adjCredit',
  'plDebit',
  'plCredit',
  'bsDebit',
  'bsCredit',
];

interface Props {
  spec: WorksheetSpec;
  nodeId: string;
  onComplete?: () => void;
}

export const Worksheet8ColumnGrid: React.FC<Props> = ({ spec, onComplete }) => {
  const isDark = useIsDark();
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [hoveredRow, setHoveredRow] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);

  const cellKey = (rowIdx: number, col: EditableColKey) => `${rowIdx}:${col}`;

  const getCellNumeric = (rowIdx: number, col: EditableColKey): number => {
    const row = spec.rows[rowIdx];
    const isEditable = row.editableCells?.includes(col);
    if (!isEditable) return row[col];
    const raw = inputs[cellKey(rowIdx, col)] ?? '';
    if (!raw.trim()) return 0;
    const parsed = parseNumericString(raw);
    return Number.isNaN(parsed) ? 0 : Math.round(parsed);
  };

  const totals = useMemo(() => {
    const sum = {
      tbDebit: 0,
      tbCredit: 0,
      adjDebit: 0,
      adjCredit: 0,
      plDebit: 0,
      plCredit: 0,
      bsDebit: 0,
      bsCredit: 0,
    };
    spec.rows.forEach((r, idx) => {
      sum.tbDebit += r.tbDebit;
      sum.tbCredit += r.tbCredit;
      for (const col of COL_KEYS) {
        sum[col] += getCellNumeric(idx, col);
      }
    });
    return sum;
  }, [spec.rows, inputs]);

  const editableList = useMemo(() => {
    const list: { rowIdx: number; col: EditableColKey; expected: number }[] = [];
    spec.rows.forEach((r, rowIdx) => {
      for (const col of r.editableCells ?? []) {
        list.push({ rowIdx, col, expected: r[col] });
      }
    });
    return list;
  }, [spec.rows]);

  const allCorrect =
    checked &&
    editableList.every((item) => {
      const raw = inputs[cellKey(item.rowIdx, item.col)] ?? '';
      const val = raw.trim() === '' ? 0 : Math.round(parseNumericString(raw));
      return val === item.expected;
    });

  const handleVerify = () => {
    setChecked(true);
    const ok = editableList.every((item) => {
      const raw = inputs[cellKey(item.rowIdx, item.col)] ?? '';
      const val = raw.trim() === '' ? 0 : Math.round(parseNumericString(raw));
      return val === item.expected;
    });
    if (ok) {
      onComplete?.();
    }
  };

  const getRowRuleHint = (rowIdx: number) => {
    const r = spec.rows[rowIdx];
    if (!r) return '';
    const def = getAccountDef(r.account);
    if (def?.isContra) {
      return `${r.account}（評価勘定）: 試算表貸 + 修正貸 - 修正借 → 貸借対照表(貸方)`;
    }
    switch (r.element) {
      case 'asset':
        return `${r.account}（資産）: 試算表借 + 修正借 - 修正貸 → 貸借対照表(借方)`;
      case 'liability':
        return `${r.account}（負債）: 試算表貸 + 修正貸 - 修正借 → 貸借対照表(貸方)`;
      case 'equity':
        return `${r.account}（純資産）: 試算表貸 + 修正貸 - 修正借 → 貸借対照表(貸方)`;
      case 'expense':
        return `${r.account}（費用）: 試算表借 + 修正借 - 修正貸 → 損益計算書(借方)`;
      case 'revenue':
        return `${r.account}（収益）: 試算表貸 + 修正貸 - 修正借 → 損益計算書(貸方)`;
    }
  };

  const cardBg = isDark
    ? 'bg-slate-900/90 border-slate-700 text-slate-100'
    : 'bg-white border-slate-200 text-slate-900';

  const plProfitRow = {
    plDebit: spec.netIncomeSide === 'profit' ? spec.netIncome : 0,
    plCredit: spec.netIncomeSide === 'loss' ? spec.netIncome : 0,
    bsDebit: spec.netIncomeSide === 'loss' ? spec.netIncome : 0,
    bsCredit: spec.netIncomeSide === 'profit' ? spec.netIncome : 0,
  };

  const renderCell = (rowIdx: number, col: EditableColKey) => {
    const row = spec.rows[rowIdx];
    const isEditable = row.editableCells?.includes(col);
    const val = row[col];

    if (!isEditable) {
      return (
        <td className="px-2 py-1.5 text-right font-mono-num border-r border-slate-200 dark:border-slate-800 whitespace-nowrap">
          {val !== 0 ? formatYen(val) : <span className="opacity-25">-</span>}
        </td>
      );
    }

    const raw = inputs[cellKey(rowIdx, col)] ?? '';
    const parsed = raw.trim() === '' ? 0 : Math.round(parseNumericString(raw));
    const ok = checked && parsed === val;
    const ng = checked && parsed !== val;

    return (
      <td className="px-1 py-1 border-r border-slate-200 dark:border-slate-800">
        <input
          type="text"
          inputMode="numeric"
          value={raw}
          placeholder="0"
          onChange={(e) => {
            setInputs((p) => ({ ...p, [cellKey(rowIdx, col)]: e.target.value }));
            setChecked(false);
          }}
          className={`w-20 rounded border px-1.5 py-0.5 text-right text-xs font-mono-num focus:outline-none focus:ring-2 ${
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
  };

  return (
    <div className={`rounded-xl border p-4 shadow-sm space-y-3 ${cardBg}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 text-[11px] font-bold rounded-full bg-amber-600 text-white">
              8桁精算表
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
            setInputs({});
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

      {/* Adjustments Memo */}
      {spec.adjustmentsNote.length > 0 && (
        <div
          className={`rounded-lg border p-2.5 text-xs space-y-1 ${
            isDark ? 'bg-slate-800/70 border-slate-700' : 'bg-amber-50/60 border-amber-200'
          }`}
        >
          <div className="font-bold text-amber-700 dark:text-amber-300">決算整理事項:</div>
          <ul className="list-disc list-inside space-y-0.5">
            {spec.adjustmentsNote.map((note, idx) => (
              <li key={idx}>{note}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Horizontal Rule Guide Bar */}
      <div
        className={`rounded-lg border px-3 py-2 text-xs flex items-center gap-2 min-h-[34px] ${
          isDark ? 'bg-slate-800/60 border-slate-700 text-blue-300' : 'bg-blue-50/70 border-blue-200 text-blue-800'
        }`}
      >
        <Info className="w-3.5 h-3.5 shrink-0" />
        <span>
          {hoveredRow !== null
            ? getRowRuleHint(hoveredRow)
            : '各行にカーソルを合わせると、試算表→修正記入→P/L・B/Sへの集計ルールが表示されます'}
        </span>
      </div>

      {/* 8-Column Sticky Table */}
      <div className="overflow-auto max-h-[420px] rounded-lg border border-slate-300 dark:border-slate-700">
        <table className="w-full text-xs border-collapse min-w-[820px]">
          <thead className="sticky top-0 z-20">
            <tr className={isDark ? 'bg-slate-800 text-slate-100' : 'bg-slate-100 text-slate-800'}>
              <th
                rowSpan={2}
                className={`sticky left-0 z-30 border-b border-r border-slate-300 dark:border-slate-700 px-3 py-1.5 text-left ${
                  isDark ? 'bg-slate-800' : 'bg-slate-100'
                }`}
              >
                勘定科目
              </th>
              <th colSpan={2} className="border-b border-r border-slate-300 dark:border-slate-700 px-2 py-1 text-center">
                残高試算表
              </th>
              <th colSpan={2} className="border-b border-r border-slate-300 dark:border-slate-700 px-2 py-1 text-center text-amber-600 dark:text-amber-400">
                修正記入
              </th>
              <th colSpan={2} className="border-b border-r border-slate-300 dark:border-slate-700 px-2 py-1 text-center text-violet-600 dark:text-violet-400">
                損益計算書 (P/L)
              </th>
              <th colSpan={2} className="border-b border-slate-300 dark:border-slate-700 px-2 py-1 text-center text-blue-600 dark:text-blue-400">
                貸借対照表 (B/S)
              </th>
            </tr>
            <tr className={isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-50 text-slate-600'}>
              {['試算表', '修正', 'P/L', 'B/S'].map((g, gi) => (
                <React.Fragment key={g}>
                  <th className="border-b border-r border-slate-300 dark:border-slate-700 px-2 py-1 text-right">
                    借方
                  </th>
                  <th
                    className={`border-b border-slate-300 dark:border-slate-700 px-2 py-1 text-right ${
                      gi < 3 ? 'border-r' : ''
                    }`}
                  >
                    貸方
                  </th>
                </React.Fragment>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {spec.rows.map((r, idx) => {
              const meta = ELEMENT_META[r.element];
              return (
                <tr
                  key={`${r.account}-${idx}`}
                  onMouseEnter={() => setHoveredRow(idx)}
                  onMouseLeave={() => setHoveredRow(null)}
                  className={`transition-colors ${
                    hoveredRow === idx
                      ? isDark
                        ? 'bg-blue-950/40'
                        : 'bg-blue-50/70'
                      : ''
                  }`}
                >
                  <td
                    className={`sticky left-0 z-10 border-r border-slate-200 dark:border-slate-800 px-3 py-1.5 font-semibold whitespace-nowrap ${
                      isDark ? 'bg-slate-900' : 'bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`px-1 py-0.5 text-[9px] font-bold rounded border ${meta.badgeCls}`}
                      >
                        {meta.shortLabel}
                      </span>
                      <span>{r.account}</span>
                    </div>
                  </td>
                  <td className="px-2 py-1.5 text-right font-mono-num border-r border-slate-200 dark:border-slate-800">
                    {r.tbDebit !== 0 ? formatYen(r.tbDebit) : <span className="opacity-25">-</span>}
                  </td>
                  <td className="px-2 py-1.5 text-right font-mono-num border-r border-slate-200 dark:border-slate-800">
                    {r.tbCredit !== 0 ? formatYen(r.tbCredit) : <span className="opacity-25">-</span>}
                  </td>
                  {renderCell(idx, 'adjDebit')}
                  {renderCell(idx, 'adjCredit')}
                  {renderCell(idx, 'plDebit')}
                  {renderCell(idx, 'plCredit')}
                  {renderCell(idx, 'bsDebit')}
                  {renderCell(idx, 'bsCredit')}
                </tr>
              );
            })}

            {/* Subtotal Row */}
            <tr className={`font-bold ${isDark ? 'bg-slate-800/70' : 'bg-slate-100/80'}`}>
              <td className="sticky left-0 px-3 py-1.5 border-r border-slate-300 dark:border-slate-700 bg-inherit">
                合計（利益算定前）
              </td>
              <td className="px-2 py-1.5 text-right font-mono-num border-r border-slate-300 dark:border-slate-700">
                {formatYen(totals.tbDebit)}
              </td>
              <td className="px-2 py-1.5 text-right font-mono-num border-r border-slate-300 dark:border-slate-700">
                {formatYen(totals.tbCredit)}
              </td>
              <td
                className={`px-2 py-1.5 text-right font-mono-num border-r border-slate-300 dark:border-slate-700 ${
                  totals.adjDebit !== totals.adjCredit ? 'text-amber-600 dark:text-amber-400' : ''
                }`}
              >
                {formatYen(totals.adjDebit)}
              </td>
              <td
                className={`px-2 py-1.5 text-right font-mono-num border-r border-slate-300 dark:border-slate-700 ${
                  totals.adjDebit !== totals.adjCredit ? 'text-amber-600 dark:text-amber-400' : ''
                }`}
              >
                {formatYen(totals.adjCredit)}
              </td>
              <td className="px-2 py-1.5 text-right font-mono-num border-r border-slate-300 dark:border-slate-700">
                {formatYen(totals.plDebit)}
              </td>
              <td className="px-2 py-1.5 text-right font-mono-num border-r border-slate-300 dark:border-slate-700">
                {formatYen(totals.plCredit)}
              </td>
              <td className="px-2 py-1.5 text-right font-mono-num border-r border-slate-300 dark:border-slate-700">
                {formatYen(totals.bsDebit)}
              </td>
              <td className="px-2 py-1.5 text-right font-mono-num">
                {formatYen(totals.bsCredit)}
              </td>
            </tr>

            {/* Net Income Balancing Row */}
            <tr className="font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-500/10">
              <td className="sticky left-0 px-3 py-1.5 border-r border-slate-300 dark:border-slate-700 bg-inherit">
                {spec.netIncomeSide === 'profit' ? '当期純利益' : '当期純損失'}
              </td>
              <td className="border-r border-slate-300 dark:border-slate-700" />
              <td className="border-r border-slate-300 dark:border-slate-700" />
              <td className="border-r border-slate-300 dark:border-slate-700" />
              <td className="border-r border-slate-300 dark:border-slate-700" />
              <td className="px-2 py-1.5 text-right font-mono-num border-r border-slate-300 dark:border-slate-700">
                {plProfitRow.plDebit ? formatYen(plProfitRow.plDebit) : ''}
              </td>
              <td className="px-2 py-1.5 text-right font-mono-num border-r border-slate-300 dark:border-slate-700">
                {plProfitRow.plCredit ? formatYen(plProfitRow.plCredit) : ''}
              </td>
              <td className="px-2 py-1.5 text-right font-mono-num border-r border-slate-300 dark:border-slate-700">
                {plProfitRow.bsDebit ? formatYen(plProfitRow.bsDebit) : ''}
              </td>
              <td className="px-2 py-1.5 text-right font-mono-num">
                {plProfitRow.bsCredit ? formatYen(plProfitRow.bsCredit) : ''}
              </td>
            </tr>

            {/* Grand Total with Double Line */}
            <tr
              className={`font-extrabold border-b-4 border-double ${
                isDark ? 'bg-slate-800 border-b-slate-300' : 'bg-slate-100 border-b-slate-800'
              }`}
            >
              <td className="sticky left-0 px-3 py-2 border-r border-slate-300 dark:border-slate-700 bg-inherit">
                最終合計（貸借一致）
              </td>
              <td className="px-2 py-2 text-right font-mono-num border-r border-slate-300 dark:border-slate-700">
                {formatYen(totals.tbDebit)}
              </td>
              <td className="px-2 py-2 text-right font-mono-num border-r border-slate-300 dark:border-slate-700">
                {formatYen(totals.tbCredit)}
              </td>
              <td className="px-2 py-2 text-right font-mono-num border-r border-slate-300 dark:border-slate-700">
                {formatYen(totals.adjDebit)}
              </td>
              <td className="px-2 py-2 text-right font-mono-num border-r border-slate-300 dark:border-slate-700">
                {formatYen(totals.adjCredit)}
              </td>
              <td className="px-2 py-2 text-right font-mono-num border-r border-slate-300 dark:border-slate-700">
                {formatYen(totals.plDebit + plProfitRow.plDebit)}
              </td>
              <td className="px-2 py-2 text-right font-mono-num border-r border-slate-300 dark:border-slate-700">
                {formatYen(totals.plCredit + plProfitRow.plCredit)}
              </td>
              <td className="px-2 py-2 text-right font-mono-num border-r border-slate-300 dark:border-slate-700">
                {formatYen(totals.bsDebit + plProfitRow.bsDebit)}
              </td>
              <td className="px-2 py-2 text-right font-mono-num">
                {formatYen(totals.bsCredit + plProfitRow.bsCredit)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Verify */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs opacity-75">
          色付きの入力欄（{editableList.length}箇所）を埋めて二重線（締切）を完成させよう！
        </span>
        <button
          type="button"
          onClick={handleVerify}
          className="px-4 py-1.5 rounded-lg text-xs font-bold bg-amber-600 text-white hover:bg-amber-700 shadow-sm"
        >
          精算表を判定する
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
                正解！8桁精算表が完成しました（
                {spec.netIncomeSide === 'profit' ? '当期純利益' : '当期純損失'}:{' '}
                {formatYen(spec.netIncome)} 円）。
              </span>
            </>
          ) : (
            <>
              <XCircle className="w-4 h-4 shrink-0" />
              <span>赤枠のセルを見直してください。貸借が一致しているかも確認しましょう！</span>
            </>
          )}
        </div>
      )}
    </div>
  );
};

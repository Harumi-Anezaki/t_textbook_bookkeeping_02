import React, { useMemo, useState } from 'react';
import { ArrowLeftRight, CheckCircle2, XCircle } from 'lucide-react';
import type { InteractiveLabSpec } from '../../types/accounting';
import { formatNumber, formatYen, parseNumericString, useIsDark } from './tableUtils';

type InventorySpec = Extract<InteractiveLabSpec, { type: 'inventory-ledger' }>;

interface Props {
  spec: InventorySpec;
  nodeId: string;
  onComplete?: () => void;
}

interface Lot {
  qty: number;
  unitPrice: number;
}

interface LedgerRow {
  date: string;
  desc: string;
  inLots: Lot[];
  outLots: Lot[];
  balLots: Lot[];
}

interface ComputedInventory {
  rows: LedgerRow[];
  cogs: number;
  endingInventory: number;
  endingQty: number;
}

function computeFifo(events: InventorySpec['events']): ComputedInventory {
  let lots: Lot[] = [];
  const rows: LedgerRow[] = [];
  let cogs = 0;

  for (const ev of events) {
    if (ev.kind === 'bop') {
      const price = ev.unitPrice ?? 0;
      lots.push({ qty: ev.qty, unitPrice: price });
      rows.push({
        date: ev.date,
        desc: ev.note ?? '前月繰越',
        inLots: [{ qty: ev.qty, unitPrice: price }],
        outLots: [],
        balLots: lots.map((l) => ({ ...l })),
      });
    } else if (ev.kind === 'in') {
      const price = ev.unitPrice ?? 0;
      lots.push({ qty: ev.qty, unitPrice: price });
      rows.push({
        date: ev.date,
        desc: ev.note ?? '仕入',
        inLots: [{ qty: ev.qty, unitPrice: price }],
        outLots: [],
        balLots: lots.map((l) => ({ ...l })),
      });
    } else {
      let remaining = ev.qty;
      const outLots: Lot[] = [];
      const nextLots: Lot[] = [];

      for (const lot of lots) {
        if (remaining <= 0) {
          nextLots.push({ ...lot });
          continue;
        }
        const take = Math.min(lot.qty, remaining);
        if (take > 0) {
          outLots.push({ qty: take, unitPrice: lot.unitPrice });
          cogs += take * lot.unitPrice;
          remaining -= take;
        }
        if (lot.qty - take > 0) {
          nextLots.push({ qty: lot.qty - take, unitPrice: lot.unitPrice });
        }
      }
      lots = nextLots;
      rows.push({
        date: ev.date,
        desc: ev.note ?? '売上（払出）',
        inLots: [],
        outLots,
        balLots: lots.length > 0 ? lots.map((l) => ({ ...l })) : [{ qty: 0, unitPrice: 0 }],
      });
    }
  }

  const endingQty = lots.reduce((s, l) => s + l.qty, 0);
  const endingInventory = lots.reduce((s, l) => s + l.qty * l.unitPrice, 0);
  return { rows, cogs: Math.round(cogs), endingInventory: Math.round(endingInventory), endingQty };
}

function computeMovingAvg(events: InventorySpec['events']): ComputedInventory {
  let totalQty = 0;
  let totalAmt = 0;
  let avgPrice = 0;
  const rows: LedgerRow[] = [];
  let cogs = 0;

  for (const ev of events) {
    if (ev.kind === 'bop' || ev.kind === 'in') {
      const price = ev.unitPrice ?? 0;
      const addAmt = ev.qty * price;
      totalQty += ev.qty;
      totalAmt += addAmt;
      avgPrice = totalQty > 0 ? totalAmt / totalQty : 0;
      rows.push({
        date: ev.date,
        desc: ev.note ?? (ev.kind === 'bop' ? '前月繰越' : '仕入'),
        inLots: [{ qty: ev.qty, unitPrice: price }],
        outLots: [],
        balLots: [{ qty: totalQty, unitPrice: avgPrice }],
      });
    } else {
      const outAmt = Math.round(ev.qty * avgPrice);
      totalQty = Math.max(0, totalQty - ev.qty);
      totalAmt = Math.max(0, totalAmt - outAmt);
      cogs += outAmt;
      rows.push({
        date: ev.date,
        desc: ev.note ?? '売上（払出）',
        inLots: [],
        outLots: [{ qty: ev.qty, unitPrice: avgPrice }],
        balLots: [{ qty: totalQty, unitPrice: totalQty > 0 ? avgPrice : 0 }],
      });
    }
  }

  return {
    rows,
    cogs: Math.round(cogs),
    endingInventory: Math.round(totalAmt),
    endingQty: totalQty,
  };
}

export const InventoryLedgerComparator: React.FC<Props> = ({ spec, onComplete }) => {
  const isDark = useIsDark();
  const [method, setMethod] = useState<'fifo' | 'moving-avg'>(
    spec.blankTarget?.method ?? 'fifo',
  );
  const [answerInput, setAnswerInput] = useState('');
  const [verdict, setVerdict] = useState<'ok' | 'ng' | null>(null);

  const fifoData = useMemo(() => computeFifo(spec.events), [spec.events]);
  const avgData = useMemo(() => computeMovingAvg(spec.events), [spec.events]);
  const activeData = method === 'fifo' ? fifoData : avgData;

  const handleCheck = () => {
    if (!spec.blankTarget) {
      setVerdict('ok');
      onComplete?.();
      return;
    }
    const parsed = Math.round(parseNumericString(answerInput));
    if (parsed === Math.round(spec.blankTarget.answer)) {
      setVerdict('ok');
      onComplete?.();
    } else {
      setVerdict('ng');
    }
  };

  const cardBg = isDark
    ? 'bg-slate-900/90 border-slate-700 text-slate-100'
    : 'bg-white border-slate-200 text-slate-900';

  const renderLotCells = (lots: Lot[], isEmpty: boolean, accentCls = '') => {
    if (isEmpty || lots.length === 0) {
      return (
        <>
          <td className="px-1.5 py-1.5 text-right opacity-30">-</td>
          <td className="px-1.5 py-1.5 text-right opacity-30">-</td>
          <td className="px-1.5 py-1.5 text-right opacity-30">-</td>
        </>
      );
    }
    return (
      <>
        <td className={`px-1.5 py-1.5 text-right font-mono-num align-top ${accentCls}`}>
          {lots.map((l, i) => (
            <div key={i}>{formatNumber(l.qty)}</div>
          ))}
        </td>
        <td className={`px-1.5 py-1.5 text-right font-mono-num align-top ${accentCls}`}>
          {lots.map((l, i) => (
            <div key={i}>
              {Number.isInteger(l.unitPrice)
                ? formatNumber(l.unitPrice)
                : formatNumber(l.unitPrice, 2)}
            </div>
          ))}
        </td>
        <td className={`px-1.5 py-1.5 text-right font-mono-num align-top ${accentCls}`}>
          {lots.map((l, i) => (
            <div key={i}>{formatYen(Math.round(l.qty * l.unitPrice))}</div>
          ))}
        </td>
      </>
    );
  };

  return (
    <div className={`rounded-xl border p-4 shadow-sm space-y-4 ${cardBg}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 text-[11px] font-bold rounded-full bg-cyan-600 text-white">
              商品有高帳 9列比較
            </span>
            <h3 className="text-base font-bold">
              {spec.title}（品目: {spec.itemName}）
            </h3>
          </div>
        </div>

        {/* Toggle FIFO vs Moving Average */}
        {spec.allowMethodCompare && (
          <div className="flex rounded-lg border border-slate-300 dark:border-slate-700 overflow-hidden text-xs font-bold">
            <button
              type="button"
              onClick={() => setMethod('fifo')}
              className={`px-3 py-1.5 transition-colors ${
                method === 'fifo'
                  ? 'bg-cyan-600 text-white'
                  : isDark
                    ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              先入先出法 (FIFO)
            </button>
            <button
              type="button"
              onClick={() => setMethod('moving-avg')}
              className={`px-3 py-1.5 transition-colors ${
                method === 'moving-avg'
                  ? 'bg-cyan-600 text-white'
                  : isDark
                    ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              移動平均法
            </button>
          </div>
        )}
      </div>

      {/* 9-column nested header table */}
      <div className="overflow-x-auto rounded-lg border border-slate-300 dark:border-slate-700">
        <table className="w-full text-xs border-collapse min-w-[680px]">
          <thead>
            <tr className={isDark ? 'bg-slate-800 text-slate-200' : 'bg-slate-100 text-slate-800'}>
              <th rowSpan={2} className="border-b border-r border-slate-300 dark:border-slate-700 px-2 py-1.5 text-left">
                日付
              </th>
              <th rowSpan={2} className="border-b border-r border-slate-300 dark:border-slate-700 px-2 py-1.5 text-left">
                摘要
              </th>
              <th colSpan={3} className="border-b border-r border-slate-300 dark:border-slate-700 px-2 py-1 text-center text-blue-600 dark:text-blue-400">
                受入（仕入・繰越）
              </th>
              <th colSpan={3} className="border-b border-r border-slate-300 dark:border-slate-700 px-2 py-1 text-center text-rose-600 dark:text-rose-400">
                払出（売上原価）
              </th>
              <th colSpan={3} className="border-b border-slate-300 dark:border-slate-700 px-2 py-1 text-center text-emerald-600 dark:text-emerald-400">
                残高（在庫）
              </th>
            </tr>
            <tr className={isDark ? 'bg-slate-800/80 text-slate-300' : 'bg-slate-50 text-slate-600'}>
              {['受入', '払出', '残高'].map((grp, gIdx) => (
                <React.Fragment key={grp}>
                  <th className="border-b border-slate-300 dark:border-slate-700 px-1.5 py-1 text-right font-semibold">
                    数量
                  </th>
                  <th className="border-b border-slate-300 dark:border-slate-700 px-1.5 py-1 text-right font-semibold">
                    単価
                  </th>
                  <th
                    className={`border-b border-slate-300 dark:border-slate-700 px-1.5 py-1 text-right font-semibold ${
                      gIdx < 2 ? 'border-r' : ''
                    }`}
                  >
                    金額
                  </th>
                </React.Fragment>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {activeData.rows.map((r, idx) => (
              <tr
                key={`${r.date}-${idx}`}
                className={
                  isDark ? 'hover:bg-slate-800/40' : 'hover:bg-blue-50/40'
                }
              >
                <td className="border-r border-slate-200 dark:border-slate-800 px-2 py-1.5 font-mono-num whitespace-nowrap">
                  {r.date}
                </td>
                <td className="border-r border-slate-200 dark:border-slate-800 px-2 py-1.5 whitespace-nowrap">
                  {r.desc}
                </td>
                {renderLotCells(r.inLots, r.inLots.length === 0, 'text-blue-700 dark:text-blue-300')}
                {renderLotCells(r.outLots, r.outLots.length === 0, 'text-rose-700 dark:text-rose-300')}
                {renderLotCells(r.balLots, r.balLots.length === 0, 'text-emerald-700 dark:text-emerald-300 font-semibold')}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Side-by-side comparison summary */}
      {spec.allowMethodCompare && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div
            className={`rounded-lg border p-3 text-xs space-y-1 ${
              method === 'fifo'
                ? 'border-cyan-500 bg-cyan-500/10'
                : isDark
                  ? 'border-slate-700 bg-slate-800/50'
                  : 'border-slate-200 bg-slate-50'
            }`}
          >
            <div className="font-bold flex items-center justify-between">
              <span>先入先出法 (FIFO) 集計</span>
              <span className="text-[11px] opacity-75">古い単価から払い出す</span>
            </div>
            <div className="flex justify-between font-mono-num">
              <span>売上原価（払出計）:</span>
              <span className="font-bold text-rose-600 dark:text-rose-400">
                {formatYen(fifoData.cogs)} 円
              </span>
            </div>
            <div className="flex justify-between font-mono-num">
              <span>期末商品棚卸高 ({fifoData.endingQty}個):</span>
              <span className="font-bold text-emerald-600 dark:text-emerald-400">
                {formatYen(fifoData.endingInventory)} 円
              </span>
            </div>
          </div>

          <div
            className={`rounded-lg border p-3 text-xs space-y-1 ${
              method === 'moving-avg'
                ? 'border-cyan-500 bg-cyan-500/10'
                : isDark
                  ? 'border-slate-700 bg-slate-800/50'
                  : 'border-slate-200 bg-slate-50'
            }`}
          >
            <div className="font-bold flex items-center justify-between">
              <span>移動平均法 集計</span>
              <span className="text-[11px] opacity-75">仕入のたびに平均単価を更新</span>
            </div>
            <div className="flex justify-between font-mono-num">
              <span>売上原価（払出計）:</span>
              <span className="font-bold text-rose-600 dark:text-rose-400">
                {formatYen(avgData.cogs)} 円
              </span>
            </div>
            <div className="flex justify-between font-mono-num">
              <span>期末商品棚卸高 ({avgData.endingQty}個):</span>
              <span className="font-bold text-emerald-600 dark:text-emerald-400">
                {formatYen(avgData.endingInventory)} 円
              </span>
            </div>
          </div>
        </div>
      )}

      {spec.allowMethodCompare && fifoData.cogs !== avgData.cogs && (
        <div className="flex items-center gap-2 text-[11px] opacity-80">
          <ArrowLeftRight className="w-3.5 h-3.5 text-cyan-500 shrink-0" />
          <span>
            両者の売上原価の差額は{' '}
            <strong className="font-mono-num">
              {formatYen(Math.abs(fifoData.cogs - avgData.cogs))} 円
            </strong>
            （原価＋期末在庫の合計はどちらも{' '}
            <strong className="font-mono-num">
              {formatYen(fifoData.cogs + fifoData.endingInventory)} 円
            </strong>
            で一致！）
          </span>
        </div>
      )}

      {/* Question / Verification */}
      <div
        className={`rounded-lg border p-3 space-y-2 ${
          isDark ? 'bg-slate-800/60 border-slate-700' : 'bg-slate-50 border-slate-200'
        }`}
      >
        {spec.blankTarget ? (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-semibold">
              {spec.questionPrompt ??
                `${spec.blankTarget.method === 'fifo' ? '先入先出法' : '移動平均法'}による${
                  spec.blankTarget.metric === 'cogs' ? '売上原価' : '期末商品棚卸高'
                }を答えよう:`}
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                inputMode="numeric"
                value={answerInput}
                onChange={(e) => {
                  setAnswerInput(e.target.value);
                  setVerdict(null);
                }}
                placeholder="金額 (円)"
                className={`w-32 rounded-md border px-2.5 py-1 text-right text-xs font-mono-num ${
                  isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-300'
                }`}
              />
              <button
                type="button"
                onClick={handleCheck}
                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-cyan-600 text-white hover:bg-cyan-700"
              >
                判定する
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs">
              {spec.questionPrompt ?? '先入先出法と移動平均法の違いを確認できたら完了ボタンを押そう！'}
            </span>
            <button
              type="button"
              onClick={handleCheck}
              className="px-3 py-1.5 rounded-lg text-xs font-bold bg-cyan-600 text-white hover:bg-cyan-700"
            >
              確認完了
            </button>
          </div>
        )}

        {verdict && (
          <div
            className={`text-xs font-semibold flex items-center gap-1.5 ${
              verdict === 'ok'
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {verdict === 'ok' ? (
              <>
                <CheckCircle2 className="w-4 h-4" /> 正解！商品有高帳の仕組みをマスターしました。
              </>
            ) : (
              <>
                <XCircle className="w-4 h-4" /> 上記の有高帳テーブルと計算集計を見直してみましょう。
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

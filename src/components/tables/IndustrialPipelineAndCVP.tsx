import React, { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Factory, RotateCcw, TrendingUp, XCircle } from 'lucide-react';
import type { InteractiveLabSpec } from '../../types/accounting';
import { formatNumber, formatYen, parseNumericString, useIsDark } from './tableUtils';

type IndustrialCvpSpec = Extract<InteractiveLabSpec, { type: 'industrial-cvp' }>;

interface Props {
  spec: IndustrialCvpSpec;
  nodeId: string;
  onComplete?: () => void;
}

export const IndustrialPipelineAndCVP: React.FC<Props> = ({ spec, onComplete }) => {
  const isDark = useIsDark();

  // Pipeline state
  const [selectedPipeIdx, setSelectedPipeIdx] = useState(0);

  // CVP Sliders state
  const [unitPrice, setUnitPrice] = useState(spec.defaultUnitPrice ?? 1000);
  const [unitVarCost, setUnitVarCost] = useState(spec.defaultUnitVarCost ?? 600);
  const [fixedCost, setFixedCost] = useState(spec.defaultFixedCost ?? 400000);
  const [salesQty, setSalesQty] = useState(spec.defaultSalesQty ?? 1500);

  // Metrics quiz
  const [metricInputs, setMetricInputs] = useState<Record<number, string>>({});
  const [checked, setChecked] = useState(false);

  const cvpCalc = useMemo(() => {
    const unitContrib = unitPrice - unitVarCost;
    const contribRatio = unitPrice > 0 ? unitContrib / unitPrice : 0;
    const bepQty = unitContrib > 0 ? fixedCost / unitContrib : Infinity;
    const bepSales = contribRatio > 0 ? fixedCost / contribRatio : Infinity;
    const totalSales = unitPrice * salesQty;
    const totalCost = fixedCost + unitVarCost * salesQty;
    const opProfit = totalSales - totalCost;
    const safetyMarginPct =
      totalSales > 0 && Number.isFinite(bepSales)
        ? ((totalSales - bepSales) / totalSales) * 100
        : 0;
    return {
      unitContrib,
      contribRatio,
      bepQty,
      bepSales,
      totalSales,
      totalCost,
      opProfit,
      safetyMarginPct,
    };
  }, [unitPrice, unitVarCost, fixedCost, salesQty]);

  const metrics = spec.targetMetrics ?? [];

  const handleVerify = () => {
    setChecked(true);
    const ok = metrics.every(
      (m, idx) => Math.round(parseNumericString(metricInputs[idx] ?? '')) === Math.round(m.answer),
    );
    if (ok) {
      onComplete?.();
    }
  };

  const allCorrect =
    checked &&
    metrics.every(
      (m, idx) => Math.round(parseNumericString(metricInputs[idx] ?? '')) === Math.round(m.answer),
    );

  const cardBg = isDark
    ? 'bg-slate-900/90 border-slate-700 text-slate-100'
    : 'bg-white border-slate-200 text-slate-900';

  const nodes = spec.pipelineNodes ?? [];
  const activeNode = nodes[selectedPipeIdx];

  // SVG coordinates for CVP
  const svgW = 540;
  const svgH = 270;
  const padL = 64;
  const padR = 24;
  const padT = 22;
  const padB = 40;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;
  const maxQty = Math.max(
    salesQty * 1.3,
    Number.isFinite(cvpCalc.bepQty) ? cvpCalc.bepQty * 1.6 : 2000,
    100,
  );
  const maxYen = Math.max(unitPrice * maxQty, fixedCost + unitVarCost * maxQty, 1000);
  const xOf = (q: number) => padL + (q / maxQty) * plotW;
  const yOf = (y: number) => padT + plotH - (y / maxYen) * plotH;

  return (
    <div className={`rounded-xl border p-4 shadow-sm space-y-4 ${cardBg}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 text-[11px] font-bold rounded-full bg-teal-600 text-white">
              {spec.variant === 'pipeline' ? '原価計算 T勘定パイプライン' : '動的 CVP損益分岐点グラフ'}
            </span>
            <h3 className="text-base font-bold">{spec.title}</h3>
          </div>
          <p className={`text-xs mt-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
            {spec.scenario}
          </p>
        </div>
        {spec.variant === 'cvp' && (
          <button
            type="button"
            onClick={() => {
              setUnitPrice(spec.defaultUnitPrice ?? 1000);
              setUnitVarCost(spec.defaultUnitVarCost ?? 600);
              setFixedCost(spec.defaultFixedCost ?? 400000);
              setSalesQty(spec.defaultSalesQty ?? 1500);
            }}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border ${
              isDark
                ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                : 'bg-slate-50 border-slate-300 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" /> 初期値へ
          </button>
        )}
      </div>

      {/* Variant: Factory Pipeline */}
      {spec.variant === 'pipeline' && nodes.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-1.5 text-xs font-bold">
            <Factory className="w-4 h-4 text-teal-500" />
            <span>各勘定ボックスをクリックすると次の工程へ流れる金額と仕訳が確認できます</span>
          </div>

          <div className="flex flex-wrap items-center gap-2 overflow-x-auto pb-1">
            {nodes.map((node, idx) => {
              const active = idx === selectedPipeIdx;
              return (
                <React.Fragment key={node.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedPipeIdx(idx)}
                    className={`min-w-[140px] rounded-xl border-2 p-2.5 text-left transition-all ${
                      active
                        ? 'border-teal-500 bg-teal-500/15 shadow-sm'
                        : isDark
                          ? 'border-slate-700 bg-slate-800/60 hover:bg-slate-800'
                          : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                    }`}
                  >
                    <div className="text-xs font-extrabold text-center border-b border-slate-400/50 pb-1 mb-1.5">
                      {node.label}
                    </div>
                    <div className="grid grid-cols-2 divide-x divide-slate-400/50 text-[10px] font-mono-num">
                      <div className="pr-1.5 space-y-0.5">
                        <div className="opacity-70">初 {formatYen(node.beginBal)}</div>
                        <div className="font-bold text-blue-600 dark:text-blue-400">
                          投 {formatYen(node.debitIn)}
                        </div>
                      </div>
                      <div className="pl-1.5 space-y-0.5 text-right">
                        <div className="font-bold text-rose-600 dark:text-rose-400">
                          払 {formatYen(node.creditOut)}
                        </div>
                        <div className="opacity-70">末 {formatYen(node.endBal)}</div>
                      </div>
                    </div>
                  </button>
                  {idx < nodes.length - 1 && (
                    <ArrowRight className="w-5 h-5 text-teal-500 shrink-0" />
                  )}
                </React.Fragment>
              );
            })}
          </div>

          {activeNode && (
            <div
              className={`rounded-lg border p-3 text-xs space-y-1 ${
                isDark ? 'bg-teal-950/30 border-teal-800' : 'bg-teal-50 border-teal-200'
              }`}
            >
              <div className="font-bold text-teal-700 dark:text-teal-300">
                選択中: 【{activeNode.label}】勘定のボックス等式と振替仕訳
              </div>
              <div className="font-mono-num">
                月初 {formatYen(activeNode.beginBal)} + 当月投入 {formatYen(activeNode.debitIn)} − 月末{' '}
                {formatYen(activeNode.endBal)} = <strong>次工程へ振替 {formatYen(activeNode.creditOut)} 円</strong>
              </div>
              {selectedPipeIdx < nodes.length - 1 && (
                <div className="font-mono-num text-[11px] opacity-90">
                  振替仕訳: (借) {nodes[selectedPipeIdx + 1].label} {formatYen(activeNode.creditOut)} ／
                  (貸) {activeNode.label} {formatYen(activeNode.creditOut)}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Variant: CVP Break-Even Graph */}
      {spec.variant === 'cvp' && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div
              className={`lg:col-span-8 rounded-xl border p-2 ${
                isDark ? 'bg-slate-950/70 border-slate-700' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-auto select-none">
                <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} stroke="currentColor" opacity={0.5} />
                <line x1={padL} y1={padT + plotH} x2={padL + plotW} y2={padT + plotH} stroke="currentColor" opacity={0.5} />

                {/* Fixed cost line */}
                <line
                  x1={xOf(0)}
                  y1={yOf(fixedCost)}
                  x2={xOf(maxQty)}
                  y2={yOf(fixedCost)}
                  stroke="#64748b"
                  strokeDasharray="4 4"
                  strokeWidth={1.3}
                />
                <text x={padL + 6} y={yOf(fixedCost) - 5} fontSize={10} fill="#64748b">
                  固定費 {formatYen(fixedCost)}
                </text>

                {/* Total Cost Line */}
                <line
                  x1={xOf(0)}
                  y1={yOf(fixedCost)}
                  x2={xOf(maxQty)}
                  y2={yOf(fixedCost + unitVarCost * maxQty)}
                  stroke="#ea580c"
                  strokeWidth={2.5}
                />
                <text
                  x={xOf(maxQty) - 4}
                  y={yOf(fixedCost + unitVarCost * maxQty) + 12}
                  textAnchor="end"
                  fontSize={10}
                  fontWeight="bold"
                  fill="#ea580c"
                >
                  総原価線
                </text>

                {/* Revenue Line */}
                <line
                  x1={xOf(0)}
                  y1={yOf(0)}
                  x2={xOf(maxQty)}
                  y2={yOf(unitPrice * maxQty)}
                  stroke="#7c3aed"
                  strokeWidth={2.5}
                />
                <text
                  x={xOf(maxQty) - 4}
                  y={yOf(unitPrice * maxQty) - 6}
                  textAnchor="end"
                  fontSize={10}
                  fontWeight="bold"
                  fill="#7c3aed"
                >
                  売上高線
                </text>

                {/* Break-Even Point */}
                {Number.isFinite(cvpCalc.bepQty) && cvpCalc.bepQty <= maxQty && (
                  <g>
                    <line
                      x1={xOf(cvpCalc.bepQty)}
                      y1={yOf(cvpCalc.bepSales)}
                      x2={xOf(cvpCalc.bepQty)}
                      y2={padT + plotH}
                      stroke="#059669"
                      strokeDasharray="3 3"
                    />
                    <circle cx={xOf(cvpCalc.bepQty)} cy={yOf(cvpCalc.bepSales)} r={5.5} fill="#059669" />
                    <text
                      x={xOf(cvpCalc.bepQty)}
                      y={yOf(cvpCalc.bepSales) - 10}
                      textAnchor="middle"
                      fontSize={10}
                      fontWeight="bold"
                      fill="#059669"
                    >
                      BEP {formatNumber(Math.round(cvpCalc.bepQty))}個 ({formatYen(cvpCalc.bepSales)}円)
                    </text>
                  </g>
                )}

                {/* Current Sales Qty marker */}
                <line
                  x1={xOf(salesQty)}
                  y1={padT + 8}
                  x2={xOf(salesQty)}
                  y2={padT + plotH}
                  stroke="#2563eb"
                  strokeDasharray="2 2"
                />
                <circle cx={xOf(salesQty)} cy={yOf(cvpCalc.totalSales)} r={4} fill="#2563eb" />
                <text x={xOf(salesQty)} y={padT + plotH + 14} textAnchor="middle" fontSize={10} fontWeight="bold" fill="#2563eb">
                  販売量 {formatNumber(salesQty)}個
                </text>
              </svg>
            </div>

            {/* Sliders */}
            <div
              className={`lg:col-span-4 rounded-xl border p-3 space-y-2.5 text-xs ${
                isDark ? 'bg-slate-800/60 border-slate-700' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="flex items-center gap-1.5 font-bold">
                <TrendingUp className="w-4 h-4 text-teal-500" />
                <span>CVPパラメータ調整</span>
              </div>

              <label className="block space-y-0.5">
                <div className="flex justify-between font-semibold">
                  <span>販売単価 (P)</span>
                  <span className="font-mono-num">{formatYen(unitPrice)} 円</span>
                </div>
                <input
                  type="range"
                  min={200}
                  max={Math.max(3000, (spec.defaultUnitPrice ?? 1000) * 2)}
                  step={50}
                  value={unitPrice}
                  onChange={(e) => setUnitPrice(Number(e.target.value))}
                  className="w-full accent-violet-600"
                />
              </label>

              <label className="block space-y-0.5">
                <div className="flex justify-between font-semibold">
                  <span>単位変動費 (V)</span>
                  <span className="font-mono-num">{formatYen(unitVarCost)} 円</span>
                </div>
                <input
                  type="range"
                  min={100}
                  max={Math.max(2500, (spec.defaultUnitVarCost ?? 600) * 2)}
                  step={50}
                  value={unitVarCost}
                  onChange={(e) => setUnitVarCost(Number(e.target.value))}
                  className="w-full accent-orange-600"
                />
              </label>

              <label className="block space-y-0.5">
                <div className="flex justify-between font-semibold">
                  <span>固定費 (F)</span>
                  <span className="font-mono-num">{formatYen(fixedCost)} 円</span>
                </div>
                <input
                  type="range"
                  min={50000}
                  max={Math.max(1000000, (spec.defaultFixedCost ?? 400000) * 2)}
                  step={10000}
                  value={fixedCost}
                  onChange={(e) => setFixedCost(Number(e.target.value))}
                  className="w-full accent-slate-600"
                />
              </label>

              <label className="block space-y-0.5">
                <div className="flex justify-between font-semibold">
                  <span>目標/実際販売量</span>
                  <span className="font-mono-num">{formatNumber(salesQty)} 個</span>
                </div>
                <input
                  type="range"
                  min={100}
                  max={Math.max(3000, (spec.defaultSalesQty ?? 1500) * 2)}
                  step={50}
                  value={salesQty}
                  onChange={(e) => setSalesQty(Number(e.target.value))}
                  className="w-full accent-blue-600"
                />
              </label>
            </div>
          </div>

          {/* KPI Summary */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
            <div className={`rounded-lg border p-2.5 ${isDark ? 'bg-slate-800/60 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
              <div className="text-[11px] opacity-75">貢献利益率</div>
              <div className="text-sm font-mono-num font-extrabold text-violet-600 dark:text-violet-400">
                {formatNumber(cvpCalc.contribRatio * 100, 1)}%
              </div>
              <div className="text-[10px] opacity-70">単価差 {formatYen(cvpCalc.unitContrib)}円</div>
            </div>
            <div className={`rounded-lg border p-2.5 ${isDark ? 'bg-slate-800/60 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
              <div className="text-[11px] opacity-75">損益分岐点売上高</div>
              <div className="text-sm font-mono-num font-extrabold text-emerald-600 dark:text-emerald-400">
                {Number.isFinite(cvpCalc.bepSales) ? `${formatYen(cvpCalc.bepSales)} 円` : '達成不可'}
              </div>
              <div className="text-[10px] opacity-70">
                {Number.isFinite(cvpCalc.bepQty) ? `${formatNumber(Math.round(cvpCalc.bepQty))}個` : '-'}
              </div>
            </div>
            <div className={`rounded-lg border p-2.5 ${isDark ? 'bg-slate-800/60 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
              <div className="text-[11px] opacity-75">営業利益</div>
              <div
                className={`text-sm font-mono-num font-extrabold ${
                  cvpCalc.opProfit >= 0
                    ? 'text-blue-600 dark:text-blue-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {formatYen(cvpCalc.opProfit)} 円
              </div>
              <div className="text-[10px] opacity-70">売上 {formatYen(cvpCalc.totalSales)}円</div>
            </div>
            <div className={`rounded-lg border p-2.5 ${isDark ? 'bg-slate-800/60 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
              <div className="text-[11px] opacity-75">安全余裕率</div>
              <div className="text-sm font-mono-num font-extrabold">
                {formatNumber(cvpCalc.safetyMarginPct, 1)}%
              </div>
              <div className="text-[10px] opacity-70">損益分岐点からの余裕</div>
            </div>
          </div>
        </div>
      )}

      {/* Target Metrics Quiz */}
      {metrics.length > 0 ? (
        <div className="space-y-2">
          <div className="text-xs font-bold">確認ミッション（初期条件の数値を求めよう）:</div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {metrics.map((m, idx) => {
              const raw = metricInputs[idx] ?? '';
              const parsed = Math.round(parseNumericString(raw));
              const ok = checked && parsed === Math.round(m.answer);
              const ng = checked && parsed !== Math.round(m.answer);
              return (
                <div
                  key={`${m.label}-${idx}`}
                  className={`rounded-lg border p-2.5 text-xs flex items-center justify-between gap-2 ${
                    ok
                      ? 'border-emerald-500 bg-emerald-500/10'
                      : ng
                        ? 'border-rose-500 bg-rose-500/10'
                        : isDark
                          ? 'bg-slate-800/60 border-slate-700'
                          : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <span className="font-semibold">{m.label}</span>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      inputMode="numeric"
                      value={raw}
                      placeholder="?"
                      onChange={(e) => {
                        setMetricInputs((p) => ({ ...p, [idx]: e.target.value }));
                        setChecked(false);
                      }}
                      className={`w-28 rounded border px-2 py-1 text-right font-mono-num ${
                        isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-300'
                      }`}
                    />
                    <span className="opacity-80">{m.unit}</span>
                  </div>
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
              判定する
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
                  <span>正解！原価の流れ・CVPの計算が完璧に身についています。</span>
                </>
              ) : (
                <>
                  <XCircle className="w-4 h-4 shrink-0" />
                  <span>赤枠の数値を見直してください（スライダーを初期値に戻すと確認できます）。</span>
                </>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => onComplete?.()}
            className="px-4 py-1.5 rounded-lg text-xs font-bold bg-teal-600 text-white hover:bg-teal-700"
          >
            確認完了
          </button>
        </div>
      )}
    </div>
  );
};

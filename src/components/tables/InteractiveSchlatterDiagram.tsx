import React, { useMemo, useState } from 'react';
import { CheckCircle2, RotateCcw, Sliders, XCircle } from 'lucide-react';
import type { InteractiveLabSpec } from '../../types/accounting';
import { formatNumber, formatYen, parseNumericString, useIsDark } from './tableUtils';

type SchlatterSpec = Extract<InteractiveLabSpec, { type: 'schlatter' }>;

interface Props {
  spec: SchlatterSpec;
  nodeId: string;
  onComplete?: () => void;
}

export const InteractiveSchlatterDiagram: React.FC<Props> = ({ spec, onComplete }) => {
  const isDark = useIsDark();
  const [mode, setMode] = useState<'3-way' | '4-way'>(spec.analysisMode);
  const [actualHours, setActualHours] = useState(spec.defaultActualHours);
  const [standardHours, setStandardHours] = useState(spec.defaultStandardHours);
  const [actualOverhead, setActualOverhead] = useState(spec.defaultActualOverhead);

  const [quizBudgetVar, setQuizBudgetVar] = useState('');
  const [quizCapacityVar, setQuizCapacityVar] = useState('');
  const [quizResult, setQuizResult] = useState<'ok' | 'ng' | null>(null);

  const fixedBudget = spec.defaultFixedBudget;
  const varRate = spec.defaultVariableRate;
  const normalCap = Math.max(1, spec.defaultNormalCapacity);
  const fixedRate = fixedBudget / normalCap;
  const stdRate = varRate + fixedRate;

  const calc = useMemo(() => {
    const budgetAtActual = fixedBudget + varRate * actualHours;
    const stdAllocated = stdRate * standardHours;
    const budgetVar = Math.round(budgetAtActual - actualOverhead); // + 有利, - 不利
    const capacityVar = Math.round(fixedRate * (actualHours - normalCap)); // + 有利, - 不利
    const efficiencyVar = Math.round(stdRate * (standardHours - actualHours));
    const varEfficiencyVar = Math.round(varRate * (standardHours - actualHours));
    const fixedEfficiencyVar = Math.round(fixedRate * (standardHours - actualHours));
    const totalVar = Math.round(stdAllocated - actualOverhead);

    return {
      budgetAtActual: Math.round(budgetAtActual),
      stdAllocated: Math.round(stdAllocated),
      budgetVar,
      capacityVar,
      efficiencyVar,
      varEfficiencyVar,
      fixedEfficiencyVar,
      totalVar,
    };
  }, [fixedBudget, varRate, fixedRate, stdRate, normalCap, actualHours, standardHours, actualOverhead]);

  // SVG coordinates
  const svgW = 560;
  const svgH = 290;
  const padL = 62;
  const padR = 32;
  const padT = 26;
  const padB = 46;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const maxH = Math.max(normalCap, actualHours, standardHours, 1) * 1.15;
  const maxY =
    Math.max(
      fixedBudget + varRate * maxH,
      stdRate * Math.max(actualHours, standardHours, normalCap),
      actualOverhead,
      1,
    ) * 1.12;

  const xOf = (h: number) => padL + (h / maxH) * plotW;
  const yOf = (y: number) => padT + plotH - (y / maxY) * plotH;

  const resetDefaults = () => {
    setActualHours(spec.defaultActualHours);
    setStandardHours(spec.defaultStandardHours);
    setActualOverhead(spec.defaultActualOverhead);
    setMode(spec.analysisMode);
    setQuizResult(null);
  };

  const handleVerify = () => {
    // Check default problem's budget variance & capacity variance magnitude
    const defBudgetAtAct = fixedBudget + varRate * spec.defaultActualHours;
    const expectedBudgetAbs = Math.abs(Math.round(defBudgetAtAct - spec.defaultActualOverhead));
    const expectedCapAbs = Math.abs(Math.round(fixedRate * (spec.defaultActualHours - normalCap)));

    const uB = Math.abs(Math.round(parseNumericString(quizBudgetVar)));
    const uC = Math.abs(Math.round(parseNumericString(quizCapacityVar)));

    if (uB === expectedBudgetAbs && uC === expectedCapAbs) {
      setQuizResult('ok');
      onComplete?.();
    } else {
      setQuizResult('ng');
    }
  };

  const renderVarBadge = (val: number) => (
    <span
      className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
        val >= 0
          ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
          : 'bg-rose-500/20 text-rose-700 dark:text-rose-300'
      }`}
    >
      {val >= 0 ? '有利差異(貸方)' : '不利差異(借方)'}
    </span>
  );

  const cardBg = isDark
    ? 'bg-slate-900/90 border-slate-700 text-slate-100'
    : 'bg-white border-slate-200 text-slate-900';

  const sliderMinH = Math.max(10, Math.round(normalCap * 0.4));
  const sliderMaxH = Math.round(normalCap * 1.4);
  const sliderMinOH = Math.round(fixedBudget * 0.8);
  const sliderMaxOH = Math.round((fixedBudget + varRate * sliderMaxH) * 1.35);

  return (
    <div className={`rounded-xl border p-4 shadow-sm space-y-4 ${cardBg}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 text-[11px] font-bold rounded-full bg-rose-600 text-white">
              動的シュラッター＝シュラッター図
            </span>
            <h3 className="text-base font-bold">{spec.title}</h3>
          </div>
          <p className={`text-xs mt-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
            {spec.scenario}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-300 dark:border-slate-700 overflow-hidden text-xs font-bold">
            <button
              type="button"
              onClick={() => setMode('3-way')}
              className={`px-3 py-1.5 ${
                mode === '3-way'
                  ? 'bg-rose-600 text-white'
                  : isDark
                    ? 'bg-slate-800 text-slate-300'
                    : 'bg-slate-50 text-slate-700'
              }`}
            >
              3分法
            </button>
            <button
              type="button"
              onClick={() => setMode('4-way')}
              className={`px-3 py-1.5 ${
                mode === '4-way'
                  ? 'bg-rose-600 text-white'
                  : isDark
                    ? 'bg-slate-800 text-slate-300'
                    : 'bg-slate-50 text-slate-700'
              }`}
            >
              4分法
            </button>
          </div>

          <button
            type="button"
            onClick={resetDefaults}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border ${
              isDark
                ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                : 'bg-slate-50 border-slate-300 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" /> 初期値へ
          </button>
        </div>
      </div>

      {/* SVG Schlatter Diagram + Sliders */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div
          className={`lg:col-span-8 rounded-xl border p-2 ${
            isDark ? 'bg-slate-950/70 border-slate-700' : 'bg-slate-50 border-slate-200'
          }`}
        >
          <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-auto select-none">
            {/* Axes */}
            <line
              x1={padL}
              y1={padT}
              x2={padL}
              y2={padT + plotH}
              stroke="currentColor"
              strokeWidth={1.5}
              opacity={0.6}
            />
            <line
              x1={padL}
              y1={padT + plotH}
              x2={padL + plotW}
              y2={padT + plotH}
              stroke="currentColor"
              strokeWidth={1.5}
              opacity={0.6}
            />

            {/* Fixed cost horizontal dashed line */}
            <line
              x1={padL}
              y1={yOf(fixedBudget)}
              x2={padL + plotW}
              y2={yOf(fixedBudget)}
              stroke="#64748b"
              strokeDasharray="4 4"
              strokeWidth={1.2}
            />
            <text x={padL - 6} y={yOf(fixedBudget) + 4} textAnchor="end" fontSize={10} fill="#64748b">
              固定費 {formatYen(fixedBudget)}
            </text>

            {/* Flexible Budget Line (F + v*h) */}
            <line
              x1={xOf(0)}
              y1={yOf(fixedBudget)}
              x2={xOf(maxH)}
              y2={yOf(fixedBudget + varRate * maxH)}
              stroke="#ea580c"
              strokeWidth={2.5}
            />
            <text
              x={xOf(maxH) - 4}
              y={yOf(fixedBudget + varRate * maxH) - 6}
              textAnchor="end"
              fontSize={10}
              fontWeight="bold"
              fill="#ea580c"
            >
              公式法変動予算線 (傾き@{varRate})
            </text>

            {/* Standard Rate Line (r*h) */}
            <line
              x1={xOf(0)}
              y1={yOf(0)}
              x2={xOf(normalCap * 1.1)}
              y2={yOf(stdRate * normalCap * 1.1)}
              stroke="#2563eb"
              strokeWidth={2.5}
            />
            <text
              x={xOf(normalCap * 1.05)}
              y={yOf(stdRate * normalCap * 1.05) + 14}
              textAnchor="end"
              fontSize={10}
              fontWeight="bold"
              fill="#2563eb"
            >
              標準配賦線 (@{Math.round(stdRate)})
            </text>

            {/* Vertical guide lines for S, A, N */}
            {[
              { h: standardHours, label: `標準 ${standardHours}h`, color: '#059669' },
              { h: actualHours, label: `実際 ${actualHours}h`, color: '#dc2626' },
              { h: normalCap, label: `基準 ${normalCap}h`, color: '#64748b' },
            ].map((mk, i) => (
              <g key={`${mk.label}-${i}`}>
                <line
                  x1={xOf(mk.h)}
                  y1={padT + 8}
                  x2={xOf(mk.h)}
                  y2={padT + plotH}
                  stroke={mk.color}
                  strokeDasharray="3 3"
                  strokeWidth={1.3}
                />
                <text
                  x={xOf(mk.h)}
                  y={padT + plotH + 14 + (i % 2) * 12}
                  textAnchor="middle"
                  fontSize={10}
                  fontWeight="bold"
                  fill={mk.color}
                >
                  {mk.label}
                </text>
              </g>
            ))}

            {/* Budget Variance vertical highlight at Actual Hours */}
            <line
              x1={xOf(actualHours)}
              y1={yOf(actualOverhead)}
              x2={xOf(actualHours)}
              y2={yOf(calc.budgetAtActual)}
              stroke="#e11d48"
              strokeWidth={5}
              opacity={0.7}
            />
            <circle cx={xOf(actualHours)} cy={yOf(actualOverhead)} r={5} fill="#e11d48" />
            <text
              x={xOf(actualHours) + 8}
              y={yOf(actualOverhead) + 4}
              fontSize={10}
              fontWeight="bold"
              fill="#e11d48"
            >
              実際 {formatYen(actualOverhead)}
            </text>

            {/* Capacity Variance segment between Budget Line and Standard Line at Actual Hours */}
            <line
              x1={xOf(actualHours) - 5}
              y1={yOf(calc.budgetAtActual)}
              x2={xOf(actualHours) - 5}
              y2={yOf(stdRate * actualHours)}
              stroke="#7c3aed"
              strokeWidth={5}
              opacity={0.7}
            />

            {/* Efficiency Variance horizontal segment between S and A */}
            <line
              x1={xOf(standardHours)}
              y1={yOf(stdRate * standardHours)}
              x2={xOf(actualHours)}
              y2={yOf(stdRate * standardHours)}
              stroke="#059669"
              strokeWidth={4}
              opacity={0.8}
            />
            <circle cx={xOf(standardHours)} cy={yOf(stdRate * standardHours)} r={4.5} fill="#059669" />
          </svg>
        </div>

        {/* Sliders */}
        <div
          className={`lg:col-span-4 rounded-xl border p-3 space-y-3 text-xs ${
            isDark ? 'bg-slate-800/60 border-slate-700' : 'bg-slate-50 border-slate-200'
          }`}
        >
          <div className="flex items-center gap-1.5 font-bold">
            <Sliders className="w-4 h-4 text-rose-500" />
            <span>スライダーで操業度と発生額を動かそう</span>
          </div>

          <label className="block space-y-1">
            <div className="flex justify-between font-semibold">
              <span>標準操業度 (S)</span>
              <span className="font-mono-num text-emerald-600 dark:text-emerald-400">
                {formatNumber(standardHours)} 時間
              </span>
            </div>
            <input
              type="range"
              min={sliderMinH}
              max={sliderMaxH}
              step={10}
              value={standardHours}
              onChange={(e) => setStandardHours(Number(e.target.value))}
              className="w-full accent-emerald-600"
            />
          </label>

          <label className="block space-y-1">
            <div className="flex justify-between font-semibold">
              <span>実際操業度 (A)</span>
              <span className="font-mono-num text-rose-600 dark:text-rose-400">
                {formatNumber(actualHours)} 時間
              </span>
            </div>
            <input
              type="range"
              min={sliderMinH}
              max={sliderMaxH}
              step={10}
              value={actualHours}
              onChange={(e) => setActualHours(Number(e.target.value))}
              className="w-full accent-rose-600"
            />
          </label>

          <label className="block space-y-1">
            <div className="flex justify-between font-semibold">
              <span>実際発生額</span>
              <span className="font-mono-num text-rose-600 dark:text-rose-400">
                {formatYen(actualOverhead)} 円
              </span>
            </div>
            <input
              type="range"
              min={sliderMinOH}
              max={sliderMaxOH}
              step={1000}
              value={actualOverhead}
              onChange={(e) => setActualOverhead(Number(e.target.value))}
              className="w-full accent-rose-600"
            />
          </label>

          <div className="pt-2 border-t border-slate-300/40 dark:border-slate-700 space-y-1 text-[11px] font-mono-num">
            <div className="flex justify-between">
              <span>基準操業度 (固定):</span>
              <span>{formatNumber(normalCap)} 時間</span>
            </div>
            <div className="flex justify-between">
              <span>固定費率 / 変動費率:</span>
              <span>
                @{formatNumber(fixedRate)} / @{formatNumber(varRate)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Live Variance Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
        <div className={`rounded-lg border p-2.5 space-y-1 ${isDark ? 'bg-slate-800/60 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
          <div className="flex items-center justify-between font-bold">
            <span>① 予算差異</span>
            {renderVarBadge(calc.budgetVar)}
          </div>
          <div className="text-base font-mono-num font-extrabold">
            {formatYen(Math.abs(calc.budgetVar))} 円
          </div>
          <div className="text-[10px] opacity-75">予算許容 {formatYen(calc.budgetAtActual)} − 実際</div>
        </div>

        <div className={`rounded-lg border p-2.5 space-y-1 ${isDark ? 'bg-slate-800/60 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
          <div className="flex items-center justify-between font-bold">
            <span>② 操業度差異</span>
            {renderVarBadge(calc.capacityVar)}
          </div>
          <div className="text-base font-mono-num font-extrabold">
            {formatYen(Math.abs(calc.capacityVar))} 円
          </div>
          <div className="text-[10px] opacity-75">固定費率 × (実際 − 基準)</div>
        </div>

        {mode === '3-way' ? (
          <div className={`rounded-lg border p-2.5 space-y-1 sm:col-span-2 ${isDark ? 'bg-slate-800/60 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
            <div className="flex items-center justify-between font-bold">
              <span>③ 能率差異（3分法：変動＋固定を一括）</span>
              {renderVarBadge(calc.efficiencyVar)}
            </div>
            <div className="text-base font-mono-num font-extrabold">
              {formatYen(Math.abs(calc.efficiencyVar))} 円
            </div>
            <div className="text-[10px] opacity-75">標準配賦率 × (標準 − 実際)</div>
          </div>
        ) : (
          <>
            <div className={`rounded-lg border p-2.5 space-y-1 ${isDark ? 'bg-slate-800/60 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
              <div className="flex items-center justify-between font-bold">
                <span>③ 変動費能率差異</span>
                {renderVarBadge(calc.varEfficiencyVar)}
              </div>
              <div className="text-base font-mono-num font-extrabold">
                {formatYen(Math.abs(calc.varEfficiencyVar))} 円
              </div>
              <div className="text-[10px] opacity-75">変動費率 × (標準 − 実際)</div>
            </div>

            <div className={`rounded-lg border p-2.5 space-y-1 ${isDark ? 'bg-slate-800/60 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
              <div className="flex items-center justify-between font-bold">
                <span>④ 固定費能率差異</span>
                {renderVarBadge(calc.fixedEfficiencyVar)}
              </div>
              <div className="text-base font-mono-num font-extrabold">
                {formatYen(Math.abs(calc.fixedEfficiencyVar))} 円
              </div>
              <div className="text-[10px] opacity-75">固定費率 × (標準 − 実際)</div>
            </div>
          </>
        )}
      </div>

      {/* Explanation & Check */}
      <div
        className={`rounded-lg border p-3 text-xs space-y-2.5 ${
          isDark ? 'bg-slate-800/60 border-slate-700' : 'bg-slate-50 border-slate-200'
        }`}
      >
        <p className="leading-relaxed">{spec.explanation}</p>
        <div className="pt-2 border-t border-slate-300/40 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2">
          <span className="font-bold">
            確認クイズ：初期値条件での「予算差異」と「操業度差異」の金額（絶対値）を入力しよう
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              inputMode="numeric"
              placeholder="予算差異(円)"
              value={quizBudgetVar}
              onChange={(e) => {
                setQuizBudgetVar(e.target.value);
                setQuizResult(null);
              }}
              className={`w-28 rounded border px-2 py-1 text-right font-mono-num ${
                isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-300'
              }`}
            />
            <input
              type="text"
              inputMode="numeric"
              placeholder="操業度差異(円)"
              value={quizCapacityVar}
              onChange={(e) => {
                setQuizCapacityVar(e.target.value);
                setQuizResult(null);
              }}
              className={`w-28 rounded border px-2 py-1 text-right font-mono-num ${
                isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-300'
              }`}
            />
            <button
              type="button"
              onClick={handleVerify}
              className="px-3 py-1 rounded-lg font-bold bg-rose-600 text-white hover:bg-rose-700"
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
                <CheckCircle2 className="w-4 h-4" /> 正解！シュラッター図の読み取りをマスターしました。
              </>
            ) : (
              <>
                <XCircle className="w-4 h-4" /> 「初期値へ」ボタンを押して、上の差異カードの金額を確認してみましょう！
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

import type { FiveElement, PonchieSpec } from '../../types/curriculum';
import { useStudyStore } from '../../store/useStudyStore';

type BalanceElevatorSpec = Extract<PonchieSpec, { kind: 'balance-elevator' }>;

const ELEMENT_META: Record<FiveElement, { label: string; color: string; bgLight: string; bgDark: string }> = {
  asset: {
    label: '資産',
    color: '#2563eb',
    bgLight: 'bg-blue-50 border-blue-200 text-blue-950',
    bgDark: 'bg-blue-950/50 border-blue-700/60 text-blue-100',
  },
  liability: {
    label: '負債',
    color: '#dc2626',
    bgLight: 'bg-red-50 border-red-200 text-red-950',
    bgDark: 'bg-red-950/50 border-red-700/60 text-red-100',
  },
  equity: {
    label: '純資産',
    color: '#059669',
    bgLight: 'bg-emerald-50 border-emerald-200 text-emerald-950',
    bgDark: 'bg-emerald-950/50 border-emerald-700/60 text-emerald-100',
  },
  expense: {
    label: '費用',
    color: '#ea580c',
    bgLight: 'bg-orange-50 border-orange-200 text-orange-950',
    bgDark: 'bg-orange-950/50 border-orange-700/60 text-orange-100',
  },
  revenue: {
    label: '収益',
    color: '#7c3aed',
    bgLight: 'bg-violet-50 border-violet-200 text-violet-950',
    bgDark: 'bg-violet-950/50 border-violet-700/60 text-violet-100',
  },
};

export function BalanceElevatorSvg({ spec }: { spec: BalanceElevatorSpec }) {
  const isDark = useStudyStore((s) => s.theme === 'dark');

  return (
    <div
      className={`rounded-2xl border p-4 transition-colors ${
        isDark
          ? 'bg-slate-900/80 border-slate-700 text-slate-100'
          : 'bg-white border-slate-200 text-slate-900'
      }`}
    >
      <div className="mb-3">
        <h4 className="font-bold text-base">{spec.title}</h4>
        {spec.subtitle && (
          <p className={`text-xs mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            {spec.subtitle}
          </p>
        )}
      </div>

      {spec.mode === 'scale' ? (
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-3">
            {/* Left side: Debit */}
            <div
              className={`rounded-xl border p-3 flex flex-col gap-2 ${
                isDark ? 'bg-slate-800/50 border-slate-700' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="text-xs font-bold uppercase tracking-wider opacity-75 text-center border-b pb-1 border-current/20">
                借方（左）
              </div>
              {(spec.leftItems ?? []).map((item, idx) => {
                const meta = ELEMENT_META[item.element];
                return (
                  <div
                    key={idx}
                    className={`rounded-lg border px-3 py-2 flex items-center justify-between gap-2 ${
                      isDark ? meta.bgDark : meta.bgLight
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="text-[10px] font-bold px-1.5 py-0.5 rounded text-white shrink-0"
                        style={{ backgroundColor: meta.color }}
                      >
                        {meta.label}
                      </span>
                      <span className="font-semibold text-xs truncate">{item.label}</span>
                    </div>
                    <span className="font-mono-num text-xs font-bold shrink-0">
                      {item.amountText}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Right side: Credit */}
            <div
              className={`rounded-xl border p-3 flex flex-col gap-2 ${
                isDark ? 'bg-slate-800/50 border-slate-700' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="text-xs font-bold uppercase tracking-wider opacity-75 text-center border-b pb-1 border-current/20">
                貸方（右）
              </div>
              {(spec.rightItems ?? []).map((item, idx) => {
                const meta = ELEMENT_META[item.element];
                return (
                  <div
                    key={idx}
                    className={`rounded-lg border px-3 py-2 flex items-center justify-between gap-2 ${
                      isDark ? meta.bgDark : meta.bgLight
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="text-[10px] font-bold px-1.5 py-0.5 rounded text-white shrink-0"
                        style={{ backgroundColor: meta.color }}
                      >
                        {meta.label}
                      </span>
                      <span className="font-semibold text-xs truncate">{item.label}</span>
                    </div>
                    <span className="font-mono-num text-xs font-bold shrink-0">
                      {item.amountText}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Balance Fulcrum SVG */}
          <div className="flex justify-center pt-1">
            <svg viewBox="0 0 360 38" className="w-72 h-9">
              <line
                x1={20}
                y1={8}
                x2={340}
                y2={8}
                stroke={isDark ? '#94a3b8' : '#475569'}
                strokeWidth={4}
                strokeLinecap="round"
              />
              <polygon points="180,10 164,34 196,34" fill="#6366f1" />
              <text
                x={180}
                y={30}
                textAnchor="middle"
                fontSize={10}
                fontWeight={700}
                fill="#ffffff"
              >
                ＝
              </text>
            </svg>
          </div>
        </div>
      ) : (
        /* P/L 5-Step Elevator Stairs */
        <div className="space-y-1.5 py-1">
          {(spec.stairs ?? []).map((stair, idx) => {
            const indentPx = Math.min(idx * 16, 80);
            return (
              <div
                key={idx}
                style={{ marginLeft: `${indentPx}px` }}
                className={`rounded-xl border px-3.5 py-2 flex items-center justify-between gap-3 transition-transform ${
                  stair.isProfit
                    ? isDark
                      ? 'bg-emerald-950/60 border-emerald-500 text-emerald-100 shadow-sm'
                      : 'bg-emerald-50 border-emerald-400 text-emerald-950 shadow-sm'
                    : isDark
                      ? 'bg-slate-800/70 border-slate-700 text-slate-200'
                      : 'bg-slate-50 border-slate-200 text-slate-800'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ backgroundColor: stair.color }}
                  />
                  <span className={`text-xs ${stair.isProfit ? 'font-bold text-sm' : 'font-semibold'}`}>
                    {stair.stepLabel}
                  </span>
                </div>
                <span className="font-mono-num text-xs font-semibold opacity-90">
                  {stair.operation}
                </span>
              </div>
            );
          })}
        </div>
      )}

      <div
        className={`mt-3 rounded-xl px-3.5 py-2.5 text-xs font-medium flex items-start gap-2 ${
          isDark
            ? 'bg-amber-950/50 border border-amber-700/60 text-amber-200'
            : 'bg-amber-50 border border-amber-200 text-amber-900'
        }`}
      >
        <span className="text-sm leading-none">📌</span>
        <span>{spec.takeaway}</span>
      </div>
    </div>
  );
}

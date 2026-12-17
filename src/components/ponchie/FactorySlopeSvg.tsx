import { useState } from 'react';
import type { PonchieSpec } from '../../types/curriculum';
import { useStudyStore } from '../../store/useStudyStore';

type FactorySlopeSpec = Extract<PonchieSpec, { kind: 'factory-slope' }>;

const REGION_META: Record<
  'budget' | 'capacity' | 'efficiency',
  { name: string; color: string; bgLight: string; bgDark: string }
> = {
  budget: {
    name: '予算差異',
    color: '#dc2626',
    bgLight: 'bg-red-50 border-red-200 text-red-950',
    bgDark: 'bg-red-950/45 border-red-700/60 text-red-100',
  },
  capacity: {
    name: '操業度差異',
    color: '#2563eb',
    bgLight: 'bg-blue-50 border-blue-200 text-blue-950',
    bgDark: 'bg-blue-950/45 border-blue-700/60 text-blue-100',
  },
  efficiency: {
    name: '能率差異',
    color: '#ea580c',
    bgLight: 'bg-orange-50 border-orange-200 text-orange-950',
    bgDark: 'bg-orange-950/45 border-orange-700/60 text-orange-100',
  },
};

export function FactorySlopeSvg({ spec }: { spec: FactorySlopeSpec }) {
  const isDark = useStudyStore((s) => s.theme === 'dark');
  const [selectedRegion, setSelectedRegion] = useState<'budget' | 'capacity' | 'efficiency' | null>(
    spec.varianceCallouts?.[0]?.region ?? null,
  );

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

      {spec.variant === 'schlatter' ? (
        <div className="space-y-3">
          <div className="w-full overflow-x-auto">
            <svg
              viewBox="0 0 680 265"
              className="w-full min-w-[480px] h-auto select-none"
              role="img"
              aria-label={spec.title}
            >
              {/* Fixed Cost Pillar (bottom block) */}
              <rect
                x={95}
                y={165}
                width={450}
                height={55}
                fill={isDark ? '#1e293b' : '#e2e8f0'}
                stroke={isDark ? '#64748b' : '#94a3b8'}
                strokeWidth={1.5}
              />
              <text
                x={320}
                y={197}
                textAnchor="middle"
                fontSize={12}
                fontWeight={700}
                fill={isDark ? '#e2e8f0' : '#1e293b'}
              >
                {spec.fixedCostLabel ?? '固定費予算額（操業度に関係なく一定）'}
              </text>

              {/* Axes */}
              <line
                x1={95}
                y1={220}
                x2={95}
                y2={24}
                stroke={isDark ? '#cbd5e1' : '#334155'}
                strokeWidth={2}
              />
              <line
                x1={95}
                y1={220}
                x2={590}
                y2={220}
                stroke={isDark ? '#cbd5e1' : '#334155'}
                strokeWidth={2}
              />

              {/* Variable budget slope (from (95,165) through (515,65)) */}
              <line
                x1={95}
                y1={165}
                x2={545}
                y2={58}
                stroke="#059669"
                strokeWidth={3}
              />
              <text x={552} y={62} fontSize={11} fontWeight={700} fill="#059669">
                {spec.variableRateLabel ?? '変動費率'}
              </text>

              {/* Standard allocation diagonal line from origin (95,220) to normal capacity (515,65) */}
              <line
                x1={95}
                y1={220}
                x2={515}
                y2={65}
                stroke="#2563eb"
                strokeWidth={3}
              />
              <text x={522} y={84} fontSize={11} fontWeight={700} fill="#2563eb">
                {spec.standardRateLabel ?? '標準配賦率'}
              </text>

              {/* Vertical guide lines: Standard hours, Actual hours, Normal capacity */}
              {/* Standard Hours: x=330 */}
              <line
                x1={330}
                y1={42}
                x2={330}
                y2={220}
                stroke="#ea580c"
                strokeWidth={2}
                strokeDasharray="4 4"
              />
              <text x={330} y={238} textAnchor="middle" fontSize={11} fontWeight={700} fill="#ea580c">
                標準操業度(SH)
              </text>

              {/* Actual Hours: x=415 */}
              <line
                x1={415}
                y1={36}
                x2={415}
                y2={220}
                stroke="#dc2626"
                strokeWidth={2.5}
              />
              <text x={415} y={238} textAnchor="middle" fontSize={11} fontWeight={700} fill="#dc2626">
                実際操業度(AH)
              </text>

              {/* Normal Capacity: x=515 */}
              <line
                x1={515}
                y1={56}
                x2={515}
                y2={220}
                stroke="#2563eb"
                strokeWidth={1.8}
                strokeDasharray="3 3"
              />
              <text x={515} y={238} textAnchor="middle" fontSize={11} fontWeight={700} fill="#2563eb">
                基準操業度
              </text>

              {/* Actual Overhead point */}
              <circle cx={415} cy={48} r={6} fill="#dc2626" />
              <text x={426} y={46} fontSize={10.5} fontWeight={700} fill="#dc2626">
                実際発生額
              </text>

              {/* Interactive variance hotspots */}
              <g
                className="cursor-pointer"
                onClick={() => setSelectedRegion('budget')}
              >
                <rect
                  x={398}
                  y={48}
                  width={34}
                  height={40}
                  rx={4}
                  fill="#dc2626"
                  fillOpacity={selectedRegion === 'budget' ? 0.35 : 0.16}
                  stroke="#dc2626"
                  strokeWidth={selectedRegion === 'budget' ? 2 : 1}
                />
                <text x={415} y={72} textAnchor="middle" fontSize={9.5} fontWeight={700} fill="#dc2626">
                  予算
                </text>
              </g>

              <g
                className="cursor-pointer"
                onClick={() => setSelectedRegion('efficiency')}
              >
                <rect
                  x={334}
                  y={104}
                  width={78}
                  height={28}
                  rx={4}
                  fill="#ea580c"
                  fillOpacity={selectedRegion === 'efficiency' ? 0.35 : 0.16}
                  stroke="#ea580c"
                  strokeWidth={selectedRegion === 'efficiency' ? 2 : 1}
                />
                <text x={373} y={122} textAnchor="middle" fontSize={9.5} fontWeight={700} fill="#ea580c">
                  能率差異
                </text>
              </g>

              <g
                className="cursor-pointer"
                onClick={() => setSelectedRegion('capacity')}
              >
                <rect
                  x={420}
                  y={84}
                  width={90}
                  height={28}
                  rx={4}
                  fill="#2563eb"
                  fillOpacity={selectedRegion === 'capacity' ? 0.35 : 0.16}
                  stroke="#2563eb"
                  strokeWidth={selectedRegion === 'capacity' ? 2 : 1}
                />
                <text x={465} y={102} textAnchor="middle" fontSize={9.5} fontWeight={700} fill="#2563eb">
                  操業度差異
                </text>
              </g>
            </svg>
          </div>

          {spec.varianceCallouts && spec.varianceCallouts.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {spec.varianceCallouts.map((vc, idx) => {
                const meta = REGION_META[vc.region];
                const isSelected = selectedRegion === vc.region;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedRegion(vc.region)}
                    className={`text-left rounded-xl border p-2.5 text-xs transition-all ${
                      isDark ? meta.bgDark : meta.bgLight
                    } ${isSelected ? 'ring-2 ring-offset-1 ring-indigo-500' : 'opacity-85 hover:opacity-100'}`}
                  >
                    <div className="font-bold flex items-center gap-1.5">
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: meta.color }}
                      />
                      {vc.label}
                    </div>
                    <div className="font-mono-num text-[11px] mt-1 opacity-90">{vc.formula}</div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* Pipeline Progress & Spoilage Points */
        <div className="space-y-4 py-2">
          <div className="relative px-4 pt-6 pb-2">
            <div
              className={`h-2.5 rounded-full w-full ${
                isDark ? 'bg-slate-800' : 'bg-slate-200'
              }`}
            >
              <div className="h-full rounded-full bg-gradient-to-r from-amber-500 via-orange-500 to-emerald-500 w-full" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 mt-4">
              {(spec.stages ?? []).map((st, idx) => (
                <div
                  key={idx}
                  className={`rounded-xl border p-3 text-xs ${
                    st.isSpoilagePoint
                      ? isDark
                        ? 'bg-rose-950/50 border-rose-500 text-rose-100'
                        : 'bg-rose-50 border-rose-300 text-rose-950'
                      : isDark
                        ? 'bg-slate-800/70 border-slate-700 text-slate-200'
                        : 'bg-slate-50 border-slate-200 text-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span className="font-bold">{st.label}</span>
                    <span className="font-mono-num text-[11px] px-1.5 py-0.5 rounded bg-black/10 dark:bg-white/10 font-bold">
                      {st.progressPct}%
                    </span>
                  </div>
                  {st.isSpoilagePoint && (
                    <div className="text-[10px] font-bold text-rose-500 mb-1">
                      ⚠️ 仕損・減損発生点
                    </div>
                  )}
                  <p className="opacity-90 leading-relaxed">{st.note}</p>
                </div>
              ))}
            </div>
          </div>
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

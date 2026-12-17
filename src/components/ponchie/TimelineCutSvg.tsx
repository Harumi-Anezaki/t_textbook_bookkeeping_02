import { useState } from 'react';
import type { FiveElement, PonchieSpec } from '../../types/curriculum';
import { useStudyStore } from '../../store/useStudyStore';

type TimelineCutSpec = Extract<PonchieSpec, { kind: 'timeline-cut' }>;

const ELEMENT_COLOR: Record<FiveElement, string> = {
  asset: '#2563eb',
  liability: '#dc2626',
  equity: '#059669',
  expense: '#ea580c',
  revenue: '#7c3aed',
};

export function TimelineCutSvg({ spec }: { spec: TimelineCutSpec }) {
  const isDark = useStudyStore((s) => s.theme === 'dark');
  const defaultHighlight =
    spec.points.find((p) => p.highlight)?.id ?? spec.points[0]?.id ?? null;
  const [selectedId, setSelectedId] = useState<string | null>(defaultHighlight);

  const count = Math.max(spec.points.length, 1);
  const width = 760;
  const height = 220;
  const padX = 76;
  const stepX = count > 1 ? (width - padX * 2) / (count - 1) : 0;
  const axisY = 128;

  const posMap = new Map<string, number>();
  spec.points.forEach((pt, idx) => {
    const x = count === 1 ? width / 2 : padX + idx * stepX;
    posMap.set(pt.id, x);
  });

  const selectedPoint = spec.points.find((p) => p.id === selectedId) ?? spec.points[0];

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

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full min-w-[540px] h-auto select-none"
          role="img"
          aria-label={spec.title}
        >
          {/* Spans above the timeline */}
          {spec.spans?.map((sp, idx) => {
            const x1 = posMap.get(sp.fromId);
            const x2 = posMap.get(sp.toId);
            if (x1 === undefined || x2 === undefined) return null;
            const left = Math.min(x1, x2);
            const spanW = Math.max(Math.abs(x2 - x1), 24);
            const y = 26 + (idx % 2) * 32;
            const color = sp.element ? ELEMENT_COLOR[sp.element] : '#6366f1';

            return (
              <g key={idx}>
                <rect
                  x={left}
                  y={y}
                  width={spanW}
                  height={24}
                  rx={6}
                  fill={color}
                  fillOpacity={isDark ? 0.25 : 0.14}
                  stroke={color}
                  strokeWidth={1.5}
                />
                <text
                  x={left + spanW / 2}
                  y={y + 16}
                  textAnchor="middle"
                  fontSize={11}
                  fontWeight={700}
                  fill={isDark ? '#f8fafc' : color}
                >
                  {sp.label}
                </text>
              </g>
            );
          })}

          {/* Main timeline axis */}
          <line
            x1={32}
            y1={axisY}
            x2={width - 28}
            y2={axisY}
            stroke={isDark ? '#64748b' : '#94a3b8'}
            strokeWidth={3}
            strokeLinecap="round"
          />
          <polygon
            points={`${width - 20},${axisY} ${width - 32},${axisY - 6} ${width - 32},${axisY + 6}`}
            fill={isDark ? '#64748b' : '#94a3b8'}
          />

          {/* Points */}
          {spec.points.map((pt) => {
            const x = posMap.get(pt.id)!;
            const isSelected = selectedId === pt.id;
            const isCutoff = Boolean(pt.highlight);

            return (
              <g
                key={pt.id}
                className="cursor-pointer"
                onClick={() => setSelectedId(pt.id)}
              >
                {isCutoff && (
                  <>
                    <line
                      x1={x}
                      y1={16}
                      x2={x}
                      y2={axisY + 46}
                      stroke="#dc2626"
                      strokeWidth={2}
                      strokeDasharray="5 4"
                    />
                    <rect
                      x={x - 30}
                      y={6}
                      width={60}
                      height={16}
                      rx={8}
                      fill="#dc2626"
                    />
                    <text
                      x={x}
                      y={17}
                      textAnchor="middle"
                      fontSize={9.5}
                      fontWeight={700}
                      fill="#ffffff"
                    >
                      重要時点
                    </text>
                  </>
                )}

                <circle
                  cx={x}
                  cy={axisY}
                  r={isSelected ? 12 : isCutoff ? 10 : 8}
                  fill={isCutoff ? '#dc2626' : isSelected ? '#2563eb' : isDark ? '#1e293b' : '#ffffff'}
                  stroke={isCutoff ? '#fecaca' : isSelected ? '#93c5fd' : '#475569'}
                  strokeWidth={2.5}
                />

                <text
                  x={x}
                  y={axisY - 18}
                  textAnchor="middle"
                  fontSize={11}
                  fontWeight={700}
                  fill={isCutoff ? '#ef4444' : isDark ? '#cbd5e1' : '#334155'}
                >
                  {pt.dateLabel}
                </text>

                <text
                  x={x}
                  y={axisY + 28}
                  textAnchor="middle"
                  fontSize={11.5}
                  fontWeight={isSelected ? 700 : 600}
                  fill={isDark ? '#f1f5f9' : '#0f172a'}
                >
                  {pt.eventTitle}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Selected point detail card */}
      {selectedPoint && (
        <div
          className={`mt-2 rounded-xl border p-3 text-xs space-y-1.5 ${
            selectedPoint.highlight
              ? isDark
                ? 'bg-rose-950/35 border-rose-700/60'
                : 'bg-rose-50/70 border-rose-200'
              : isDark
                ? 'bg-slate-800/70 border-slate-700'
                : 'bg-slate-50 border-slate-200'
          }`}
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2 py-0.5 rounded bg-slate-700 text-white font-semibold text-[11px]">
              {selectedPoint.dateLabel}
            </span>
            <span className="font-bold text-sm">{selectedPoint.eventTitle}</span>
          </div>
          <p className={isDark ? 'text-slate-300' : 'text-slate-700'}>{selectedPoint.detail}</p>
          {selectedPoint.journalPreview && (
            <div
              className={`px-2.5 py-1.5 rounded-lg font-mono-num border ${
                isDark
                  ? 'bg-slate-900 border-slate-700 text-indigo-200'
                  : 'bg-white border-slate-200 text-indigo-900'
              }`}
            >
              仕訳イメージ: {selectedPoint.journalPreview}
            </div>
          )}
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

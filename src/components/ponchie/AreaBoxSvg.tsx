import { useState } from 'react';
import type { FiveElement, PonchieSpec } from '../../types/curriculum';
import { useStudyStore } from '../../store/useStudyStore';

type AreaBoxSpec = Extract<PonchieSpec, { kind: 'area-box' }>;

const ELEMENT_COLOR: Record<FiveElement, string> = {
  asset: '#2563eb',
  liability: '#dc2626',
  equity: '#059669',
  expense: '#ea580c',
  revenue: '#7c3aed',
};

export function AreaBoxSvg({ spec }: { spec: AreaBoxSpec }) {
  const isDark = useStudyStore((s) => s.theme === 'dark');
  const [selectedId, setSelectedId] = useState<string | null>(
    spec.boxes.find((b) => b.highlightDiff)?.id ?? spec.boxes[0]?.id ?? null,
  );

  const width = 680;
  const height = 310;
  const originX = 90;
  const originY = 250;
  const plotW = 530;
  const plotH = 205;

  // Compute column widths and row heights from ratios
  const col0Max = Math.max(
    0.2,
    ...spec.boxes.filter((b) => b.col === 0).map((b) => b.widthRatio),
  );
  const col1Max = Math.max(
    0,
    ...spec.boxes.filter((b) => b.col === 1).map((b) => b.widthRatio),
  );
  const totalW = Math.max(col0Max + col1Max, 1);

  const row0Max = Math.max(
    0.2,
    ...spec.boxes.filter((b) => b.row === 0).map((b) => b.heightRatio),
  );
  const row1Max = Math.max(
    0,
    ...spec.boxes.filter((b) => b.row === 1).map((b) => b.heightRatio),
  );
  const totalH = Math.max(row0Max + row1Max, 1);

  const selectedBox = spec.boxes.find((b) => b.id === selectedId);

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
          className="w-full min-w-[480px] h-auto select-none"
          role="img"
          aria-label={spec.title}
        >
          <defs>
            <pattern
              id="area-diff-stripe"
              width="8"
              height="8"
              patternTransform="rotate(45 0 0)"
              patternUnits="userSpaceOnUse"
            >
              <line x1="0" y1="0" x2="0" y2="8" stroke="#ef4444" strokeWidth="2.5" strokeOpacity="0.45" />
            </pattern>
          </defs>

          {/* Axes */}
          <line
            x1={originX}
            y1={originY}
            x2={originX}
            y2={originY - plotH - 22}
            stroke={isDark ? '#94a3b8' : '#334155'}
            strokeWidth={2}
          />
          <line
            x1={originX}
            y1={originY}
            x2={originX + plotW + 24}
            y2={originY}
            stroke={isDark ? '#94a3b8' : '#334155'}
            strokeWidth={2}
          />

          <text
            x={originX - 42}
            y={originY - plotH / 2}
            textAnchor="middle"
            transform={`rotate(-90 ${originX - 42} ${originY - plotH / 2})`}
            fontSize={12}
            fontWeight={700}
            fill={isDark ? '#cbd5e1' : '#334155'}
          >
            {spec.yAxisLabel}
          </text>
          <text
            x={originX + plotW / 2}
            y={originY + 34}
            textAnchor="middle"
            fontSize={12}
            fontWeight={700}
            fill={isDark ? '#cbd5e1' : '#334155'}
          >
            {spec.xAxisLabel}
          </text>

          {/* Boxes */}
          {spec.boxes.map((box) => {
            const boxW = Math.max((box.widthRatio / totalW) * plotW, 56);
            const boxH = Math.max((box.heightRatio / totalH) * plotH, 42);
            const xOffset = box.col === 0 ? 0 : (col0Max / totalW) * plotW;
            const yOffsetFromBottom = box.row === 0 ? 0 : (row0Max / totalH) * plotH;

            const x = originX + xOffset + 2;
            const y = originY - yOffsetFromBottom - boxH;
            const color = box.element ? ELEMENT_COLOR[box.element] : '#2563eb';
            const isSelected = selectedId === box.id;

            return (
              <g
                key={box.id}
                className="cursor-pointer"
                onClick={() => setSelectedId(box.id)}
              >
                <rect
                  x={x}
                  y={y}
                  width={boxW - 4}
                  height={boxH - 2}
                  rx={6}
                  fill={color}
                  fillOpacity={isDark ? 0.25 : 0.14}
                  stroke={box.highlightDiff ? '#dc2626' : color}
                  strokeWidth={isSelected ? 3 : box.highlightDiff ? 2.2 : 1.5}
                  strokeDasharray={box.highlightDiff ? '5 3' : undefined}
                />
                {box.highlightDiff && (
                  <rect
                    x={x}
                    y={y}
                    width={boxW - 4}
                    height={boxH - 2}
                    rx={6}
                    fill="url(#area-diff-stripe)"
                  />
                )}
                <text
                  x={x + (boxW - 4) / 2}
                  y={y + (boxH - 2) / 2 - (box.subLabel ? 5 : 0)}
                  textAnchor="middle"
                  fontSize={12}
                  fontWeight={700}
                  fill={isDark ? '#f8fafc' : '#0f172a'}
                >
                  {box.label}
                </text>
                {box.subLabel && (
                  <text
                    x={x + (boxW - 4) / 2}
                    y={y + (boxH - 2) / 2 + 13}
                    textAnchor="middle"
                    fontSize={10.5}
                    fontWeight={600}
                    fill={isDark ? '#cbd5e1' : '#334155'}
                  >
                    {box.subLabel}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Formula / detail bar */}
      {selectedBox && (
        <div
          className={`mt-2 rounded-xl border p-2.5 text-xs flex flex-wrap items-center justify-between gap-2 ${
            selectedBox.highlightDiff
              ? isDark
                ? 'bg-rose-950/40 border-rose-700/70 text-rose-100'
                : 'bg-rose-50 border-rose-200 text-rose-950'
              : isDark
                ? 'bg-slate-800/70 border-slate-700 text-slate-200'
                : 'bg-slate-50 border-slate-200 text-slate-800'
          }`}
        >
          <div>
            <span className="font-bold">{selectedBox.label}</span>
            {selectedBox.subLabel && <span className="ml-2 opacity-80">({selectedBox.subLabel})</span>}
          </div>
          {selectedBox.formula && (
            <span className="font-mono-num font-semibold px-2 py-0.5 rounded bg-black/10 dark:bg-white/10">
              {selectedBox.formula}
            </span>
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

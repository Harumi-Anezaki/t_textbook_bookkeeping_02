import { useState } from 'react';
import type { FiveElement, PonchieSpec } from '../../types/curriculum';
import { useStudyStore } from '../../store/useStudyStore';

type ActorFlowSpec = Extract<PonchieSpec, { kind: 'actor-flow' }>;

const ELEMENT_COLOR: Record<FiveElement, string> = {
  asset: '#2563eb',
  liability: '#dc2626',
  equity: '#059669',
  expense: '#ea580c',
  revenue: '#7c3aed',
};

const FLOW_KIND_META: Record<
  ActorFlowSpec['flows'][number]['kind'],
  { label: string; color: string; dash?: string }
> = {
  goods: { label: 'モノ・サービス', color: '#ea580c' },
  money: { label: 'お金・決済', color: '#2563eb' },
  document: { label: '証憑・契約', color: '#059669', dash: '6 4' },
  journal: { label: '仕訳・会計処理', color: '#7c3aed', dash: '3 3' },
};

export function ActorFlowSvg({ spec }: { spec: ActorFlowSpec }) {
  const isDark = useStudyStore((s) => s.theme === 'dark');
  const [activeActorId, setActiveActorId] = useState<string | null>(null);
  const [activeFlowIdx, setActiveFlowIdx] = useState<number | null>(null);

  const count = Math.max(spec.actors.length, 1);
  const width = 760;
  const paddingX = 95;
  const stepX = count > 1 ? (width - paddingX * 2) / (count - 1) : 0;

  const actorPositions = new Map<string, { x: number; y: number }>();
  spec.actors.forEach((actor, idx) => {
    const x = count === 1 ? width / 2 : paddingX + idx * stepX;
    const y = 78;
    actorPositions.set(actor.id, { x, y });
  });

  // Compute non-overlapping vertical lanes for flow curves and label pills
  const selfCountByActor = new Map<string, number>();
  const occupiedByLane = new Map<number, Array<{ left: number; right: number; pairKey: string }>>();
  let maxLane = 0;

  const flowLayout = spec.flows.map((flow) => {
    const fromPos = actorPositions.get(flow.from);
    const toPos = actorPositions.get(flow.to);
    if (!fromPos || !toPos) {
      return { kind: 'invalid' as const };
    }
    if (flow.from === flow.to) {
      const idx = selfCountByActor.get(flow.from) ?? 0;
      selfCountByActor.set(flow.from, idx + 1);
      return { kind: 'self' as const, fromPos, selfIdx: idx };
    }

    const dx = toPos.x - fromPos.x;
    const sign = dx >= 0 ? 1 : -1;
    const startX = fromPos.x + sign * 44;
    const endX = toPos.x - sign * 44;
    const startY = fromPos.y + 18;
    const endY = toPos.y + 18;
    const midX = (startX + endX) / 2;
    const pillWidth = Math.min(250, Math.max(132, flow.label.length * 13 + 16));
    const pillLeft = midX - pillWidth / 2 - 10;
    const pillRight = midX + pillWidth / 2 + 10;
    const pairKey = [flow.from, flow.to].sort().join('::');

    let lane = 0;
    while (true) {
      const existing = occupiedByLane.get(lane) ?? [];
      const collides = existing.some(
        (box) =>
          box.pairKey === pairKey ||
          !(pillRight < box.left || pillLeft > box.right),
      );
      if (!collides) {
        occupiedByLane.set(lane, [...existing, { left: pillLeft, right: pillRight, pairKey }]);
        break;
      }
      lane += 1;
    }
    if (lane > maxLane) maxLane = lane;

    // Curve midpoint at t=0.5 has y = (startY + ctrlY) / 2
    const curveDrop = 46 + lane * 76 + (dx < 0 ? 18 : 0);
    const ctrlY = Math.max(startY, endY) + curveDrop;
    const labelY = (startY + ctrlY) / 2;

    return {
      kind: 'edge' as const,
      startX,
      endX,
      startY,
      endY,
      midX,
      ctrlY,
      labelY,
      pillWidth,
    };
  });

  const maxSelfLoops = Math.max(0, ...selfCountByActor.values());
  const height = Math.max(270, 185 + maxLane * 44, 155 + maxSelfLoops * 36);

  const selectedFlow =
    activeFlowIdx !== null ? spec.flows[activeFlowIdx] : null;

  return (
    <div
      className={`rounded-2xl border p-4 transition-colors ${
        isDark
          ? 'bg-slate-900/80 border-slate-700 text-slate-100'
          : 'bg-white border-slate-200 text-slate-900'
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
        <div>
          <h4 className="font-bold text-base">{spec.title}</h4>
          {spec.subtitle && (
            <p className={`text-xs mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              {spec.subtitle}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5 text-[11px]">
          {(Object.keys(FLOW_KIND_META) as Array<keyof typeof FLOW_KIND_META>).map((k) => (
            <span
              key={k}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border ${
                isDark ? 'border-slate-700 bg-slate-800/80' : 'border-slate-200 bg-slate-50'
              }`}
            >
              <span
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: FLOW_KIND_META[k].color }}
              />
              {FLOW_KIND_META[k].label}
            </span>
          ))}
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full min-w-[540px] h-auto select-none"
          role="img"
          aria-label={spec.title}
        >
          <defs>
            {(Object.keys(FLOW_KIND_META) as Array<keyof typeof FLOW_KIND_META>).map((k) => (
              <marker
                key={k}
                id={`arrow-${k}`}
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill={FLOW_KIND_META[k].color} />
              </marker>
            ))}
            {(Object.keys(ELEMENT_COLOR) as FiveElement[]).map((el) => (
              <marker
                key={el}
                id={`arrow-el-${el}`}
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill={ELEMENT_COLOR[el]} />
              </marker>
            ))}
          </defs>

          {/* Flows */}
          {spec.flows.map((flow, i) => {
            const layout = flowLayout[i];
            if (layout.kind === 'invalid') return null;

            const meta = FLOW_KIND_META[flow.kind];
            const strokeColor = flow.element ? ELEMENT_COLOR[flow.element] : meta.color;
            const markerId = flow.element ? `arrow-el-${flow.element}` : `arrow-${flow.kind}`;

            const isActive =
              activeFlowIdx === i ||
              (activeActorId !== null && (flow.from === activeActorId || flow.to === activeActorId));
            const isDimmed =
              (activeFlowIdx !== null && activeFlowIdx !== i) ||
              (activeActorId !== null && flow.from !== activeActorId && flow.to !== activeActorId);

            if (layout.kind === 'self') {
              const { fromPos, selfIdx } = layout;
              const loopY = fromPos.y + 44 + selfIdx * 34;
              return (
                <g
                  key={i}
                  className="cursor-pointer transition-opacity"
                  opacity={isDimmed ? 0.28 : 1}
                  onMouseEnter={() => setActiveFlowIdx(i)}
                  onMouseLeave={() => setActiveFlowIdx(null)}
                  onClick={() => setActiveFlowIdx(activeFlowIdx === i ? null : i)}
                >
                  <path
                    d={`M ${fromPos.x - 24} ${fromPos.y + 34} C ${fromPos.x - 42} ${loopY + 28}, ${
                      fromPos.x + 42
                    } ${loopY + 28}, ${fromPos.x + 24} ${fromPos.y + 34}`}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth={isActive ? 3.2 : 2.2}
                    strokeDasharray={meta.dash}
                    markerEnd={`url(#${markerId})`}
                  />
                  <rect
                    x={fromPos.x - 68}
                    y={loopY + 12}
                    width={136}
                    height={22}
                    rx={6}
                    fill={isDark ? '#1e293b' : '#f8fafc'}
                    stroke={strokeColor}
                    strokeWidth={isActive ? 1.8 : 1}
                  />
                  <text
                    x={fromPos.x}
                    y={loopY + 27}
                    textAnchor="middle"
                    fontSize={11}
                    fontWeight={600}
                    fill={isDark ? '#f1f5f9' : '#0f172a'}
                  >
                    {flow.label}
                  </text>
                </g>
              );
            }

            const { startX, endX, startY, endY, midX, ctrlY, labelY, pillWidth } = layout;

            return (
              <g
                key={i}
                className="cursor-pointer transition-opacity"
                opacity={isDimmed ? 0.25 : 1}
                onMouseEnter={() => setActiveFlowIdx(i)}
                onMouseLeave={() => setActiveFlowIdx(null)}
                onClick={() => setActiveFlowIdx(activeFlowIdx === i ? null : i)}
              >
                <path
                  d={`M ${startX} ${startY} Q ${midX} ${ctrlY} ${endX} ${endY}`}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth={isActive ? 3.5 : 2.3}
                  strokeDasharray={meta.dash}
                  markerEnd={`url(#${markerId})`}
                />
                <rect
                  x={midX - pillWidth / 2}
                  y={labelY - 12}
                  width={pillWidth}
                  height={22}
                  rx={6}
                  fill={isDark ? '#1e293b' : '#ffffff'}
                  stroke={strokeColor}
                  strokeWidth={isActive ? 2 : 1.1}
                />
                <text
                  x={midX}
                  y={labelY + 3}
                  textAnchor="middle"
                  fontSize={11}
                  fontWeight={600}
                  fill={isDark ? '#f8fafc' : '#0f172a'}
                >
                  {flow.label}
                </text>
              </g>
            );
          })}

          {/* Actors */}
          {spec.actors.map((actor) => {
            const pos = actorPositions.get(actor.id)!;
            const isSelected = activeActorId === actor.id;
            return (
              <g
                key={actor.id}
                transform={`translate(${pos.x}, ${pos.y})`}
                className="cursor-pointer"
                onClick={() =>
                  setActiveActorId(activeActorId === actor.id ? null : actor.id)
                }
              >
                <rect
                  x={-68}
                  y={-50}
                  width={136}
                  height={84}
                  rx={14}
                  fill={
                    isSelected
                      ? isDark
                        ? '#1e3a8a'
                        : '#eff6ff'
                      : isDark
                        ? '#0f172a'
                        : '#f8fafc'
                  }
                  stroke={isSelected ? '#3b82f6' : isDark ? '#475569' : '#cbd5e1'}
                  strokeWidth={isSelected ? 2.5 : 1.5}
                />
                <text x={0} y={-20} textAnchor="middle" fontSize={24}>
                  {actor.roleIcon}
                </text>
                <text
                  x={0}
                  y={4}
                  textAnchor="middle"
                  fontSize={12.5}
                  fontWeight={700}
                  fill={isDark ? '#f1f5f9' : '#0f172a'}
                >
                  {actor.label}
                </text>
                {actor.sub && (
                  <text
                    x={0}
                    y={21}
                    textAnchor="middle"
                    fontSize={10}
                    fill={isDark ? '#94a3b8' : '#64748b'}
                  >
                    {actor.sub}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Interactive Journal Hint Panel */}
      <div
        className={`mt-2 rounded-xl border p-2.5 text-xs ${
          isDark ? 'bg-slate-800/70 border-slate-700' : 'bg-slate-50 border-slate-200'
        }`}
      >
        <div className="font-semibold mb-1.5 flex items-center justify-between">
          <span>
            {selectedFlow
              ? `💡 選択中の処理：「${selectedFlow.label}」`
              : '👆 アクターや矢印にカーソル／クリックすると仕訳ヒントが強調表示されます'}
          </span>
          {(activeActorId || activeFlowIdx !== null) && (
            <button
              type="button"
              onClick={() => {
                setActiveActorId(null);
                setActiveFlowIdx(null);
              }}
              className="text-[11px] underline opacity-80 hover:opacity-100"
            >
              選択解除
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
          {spec.flows.map((f, idx) => {
            if (!f.journalHint) return null;
            const highlighted = activeFlowIdx === idx;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => setActiveFlowIdx(highlighted ? null : idx)}
                className={`text-left px-2.5 py-1.5 rounded-lg border transition-all ${
                  highlighted
                    ? isDark
                      ? 'bg-indigo-950/70 border-indigo-400 text-indigo-100'
                      : 'bg-indigo-50 border-indigo-400 text-indigo-950'
                    : isDark
                      ? 'bg-slate-900/60 border-slate-700 text-slate-300 hover:border-slate-500'
                      : 'bg-white border-slate-200 text-slate-700 hover:border-slate-400'
                }`}
              >
                <span className="font-semibold">{f.label}: </span>
                <span className="font-mono-num">{f.journalHint}</span>
              </button>
            );
          })}
        </div>
      </div>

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

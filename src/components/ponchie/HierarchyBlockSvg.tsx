import { useState } from 'react';
import type { FiveElement, PonchieSpec } from '../../types/curriculum';
import { useStudyStore } from '../../store/useStudyStore';

type HierarchyBlockSpec = Extract<PonchieSpec, { kind: 'hierarchy-block' }>;

const COLUMNS: { id: HierarchyBlockSpec['blocks'][number]['column']; label: string }[] = [
  { id: 'parent', label: '親会社 (P社)' },
  { id: 'subsidiary', label: '子会社 (S社)' },
  { id: 'eliminated', label: '相殺消去' },
  { id: 'consolidated', label: '連結財務諸表' },
];

const ELEMENT_COLOR: Record<FiveElement, string> = {
  asset: '#2563eb',
  liability: '#dc2626',
  equity: '#059669',
  expense: '#ea580c',
  revenue: '#7c3aed',
};

export function HierarchyBlockSvg({ spec }: { spec: HierarchyBlockSpec }) {
  const isDark = useStudyStore((s) => s.theme === 'dark');
  const [activeBlockId, setActiveBlockId] = useState<string | null>(null);

  const activeColumns = COLUMNS.filter((col) =>
    spec.blocks.some((b) => b.column === col.id),
  );

  const relatedLinks = (spec.links ?? []).filter(
    (l) => !activeBlockId || l.fromId === activeBlockId || l.toId === activeBlockId,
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

      <div
        className="grid gap-3"
        style={{
          gridTemplateColumns: `repeat(${Math.max(activeColumns.length, 1)}, minmax(0, 1fr))`,
        }}
      >
        {activeColumns.map((col) => {
          const blocks = spec.blocks.filter((b) => b.column === col.id);
          return (
            <div
              key={col.id}
              className={`rounded-xl border p-2.5 flex flex-col gap-2 ${
                col.id === 'eliminated'
                  ? isDark
                    ? 'bg-rose-950/25 border-rose-800/50 border-dashed'
                    : 'bg-rose-50/60 border-rose-300 border-dashed'
                  : col.id === 'consolidated'
                    ? isDark
                      ? 'bg-indigo-950/30 border-indigo-700/60'
                      : 'bg-indigo-50/60 border-indigo-200'
                    : isDark
                      ? 'bg-slate-800/50 border-slate-700'
                      : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="text-xs font-bold text-center pb-1 border-b border-current/15">
                {col.label}
              </div>

              <div className="flex flex-col gap-2 flex-1">
                {blocks.map((block) => {
                  const color = block.element ? ELEMENT_COLOR[block.element] : '#6366f1';
                  const minHeight = Math.max(46, Math.min(130, block.heightUnits * 18));
                  const isHighlighted =
                    activeBlockId === block.id ||
                    (activeBlockId !== null &&
                      (spec.links ?? []).some(
                        (l) =>
                          (l.fromId === activeBlockId && l.toId === block.id) ||
                          (l.toId === activeBlockId && l.fromId === block.id),
                      ));

                  return (
                    <button
                      key={block.id}
                      type="button"
                      onClick={() =>
                        setActiveBlockId(activeBlockId === block.id ? null : block.id)
                      }
                      style={{
                        minHeight: `${minHeight}px`,
                        borderColor: color,
                      }}
                      className={`w-full rounded-lg border-2 p-2 text-left flex flex-col justify-between transition-all ${
                        isDark ? 'bg-slate-900/90 text-slate-100' : 'bg-white text-slate-900'
                      } ${isHighlighted ? 'ring-2 ring-amber-400 scale-[1.01]' : ''}`}
                    >
                      <div className="flex items-start justify-between gap-1">
                        <span className="font-bold text-xs leading-snug">{block.label}</span>
                        {block.badge && (
                          <span
                            className="text-[10px] font-bold px-1.5 py-0.5 rounded text-white shrink-0"
                            style={{ backgroundColor: color }}
                          >
                            {block.badge}
                          </span>
                        )}
                      </div>
                      {block.subLabel && (
                        <div className="text-[11px] opacity-80 font-mono-num mt-1">
                          {block.subLabel}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Links explanation */}
      {relatedLinks.length > 0 && (
        <div
          className={`mt-3 rounded-xl border p-2.5 text-xs space-y-1 ${
            isDark ? 'bg-slate-800/70 border-slate-700' : 'bg-slate-50 border-slate-200'
          }`}
        >
          <div className="font-semibold opacity-80">🔗 ブロック間の相殺・振替関係</div>
          <div className="flex flex-wrap gap-1.5">
            {relatedLinks.map((lnk, idx) => {
              const fromBlock = spec.blocks.find((b) => b.id === lnk.fromId);
              const toBlock = spec.blocks.find((b) => b.id === lnk.toId);
              return (
                <span
                  key={idx}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border ${
                    isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'
                  }`}
                >
                  <span className="font-semibold">{fromBlock?.label ?? lnk.fromId}</span>
                  <span>→</span>
                  <span className="font-semibold">{toBlock?.label ?? lnk.toId}</span>
                  <span className="text-indigo-500 font-bold">({lnk.label})</span>
                </span>
              );
            })}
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

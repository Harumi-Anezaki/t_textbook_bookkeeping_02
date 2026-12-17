import { memo } from 'react';
import { Handle, Position, useStore, type Node, type NodeProps } from '@xyflow/react';
import type { FiveElement, NodeMasteryLevel, TopicNodeData } from '../../types/curriculum';
import { useStudyStore } from '../../store/useStudyStore';

export type TopicMapNodeData = {
  topic: TopicNodeData;
};

export type TopicMapFlowNode = Node<TopicMapNodeData, 'topicNode'>;

const ELEMENT_META: Record<FiveElement, { label: string; color: string }> = {
  asset: { label: '資産', color: '#2563eb' },
  liability: { label: '負債', color: '#dc2626' },
  equity: { label: '純資産', color: '#059669' },
  expense: { label: '費用', color: '#ea580c' },
  revenue: { label: '収益', color: '#7c3aed' },
};

const MASTERY_STYLE: Record<
  NodeMasteryLevel,
  { ring: string; badge: string; label: string }
> = {
  unstarted: { ring: '#94a3b8', badge: '未着手', label: '未' },
  ponchie: { ring: '#2563eb', badge: '図解済', label: '図' },
  lab: { ring: '#d97706', badge: 'ラボ済', label: '実' },
  mastered: { ring: '#eab308', badge: '完全習得', label: '★' },
};

export const TopicMapNode = memo(function TopicMapNode({
  data,
}: NodeProps<TopicMapFlowNode>) {
  const { topic } = data;
  const zoom = useStore((s) => s.transform[2]);
  const isDark = useStudyStore((s) => s.theme === 'dark');
  const mastery = useStudyStore((s) => s.masteryByNode[topic.id] ?? 'unstarted');
  const wrongCount = useStudyStore((s) => s.wrongCountByNode[topic.id] ?? 0);
  const showHeatmap = useStudyStore((s) => s.showHeatmap);
  const showGoldenPath = useStudyStore((s) => s.showGoldenPath);
  const examMode = useStudyStore((s) => s.examMode);
  const spatialQuizOpen = useStudyStore((s) => s.spatialQuizOpen);
  const selectedNodeId = useStudyStore((s) => s.selectedNodeId);
  const setSelectedNodeId = useStudyStore((s) => s.setSelectedNodeId);

  const elMeta = ELEMENT_META[topic.primaryElement];
  const mStyle = MASTERY_STYLE[mastery];
  const isWeakAlert = showHeatmap && wrongCount > 0;
  const isSelected = selectedNodeId === topic.id;
  const isMasked = spatialQuizOpen;

  const rev = topic.examRevision2027;
  const showRevisionBadge =
    rev.status !== 'unchanged' &&
    (examMode === 'both' ||
      (examMode === 'from-2027-04' &&
        (rev.status === 'revised-in-2027' ||
          rev.status === 'migrated-to-3kyu-2027' ||
          rev.status === 'deprecated-in-2027')) ||
      (examMode === 'until-2027-03' && rev.status === 'deprecated-in-2027'));

  const isDimmedByExamMode =
    examMode === 'from-2027-04' && rev.status === 'deprecated-in-2027';

  const handles = (
    <>
      <Handle
        type="target"
        position={Position.Left}
        className="!opacity-0 !pointer-events-none"
      />
      <Handle
        type="source"
        position={Position.Right}
        className="!opacity-0 !pointer-events-none"
      />
    </>
  );

  // Level 1: Zoom < 0.45 -> Compact landmark badge
  if (zoom < 0.45) {
    return (
      <div
        onClick={() => setSelectedNodeId(topic.id)}
        style={{ borderColor: isWeakAlert ? '#ef4444' : mStyle.ring }}
        className={`relative w-56 rounded-2xl border-4 px-4 py-3 shadow-lg cursor-pointer transition-transform hover:scale-105 ${
          isDark ? 'bg-slate-900 text-slate-100' : 'bg-white text-slate-900'
        } ${isWeakAlert ? 'animate-pulse ring-4 ring-rose-500/40' : ''} ${
          isDimmedByExamMode ? 'opacity-50' : ''
        }`}
      >
        {handles}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="text-3xl leading-none">{topic.landmarkIcon}</span>
            <div>
              <div className="font-mono-num text-sm font-black tracking-wide">
                {topic.id}
              </div>
              <div className="text-[11px] font-bold truncate max-w-[110px]">
                {isMasked ? '???' : topic.title}
              </div>
            </div>
          </div>
          <span
            style={{ backgroundColor: mStyle.ring }}
            className="w-7 h-7 rounded-full text-white font-bold text-xs flex items-center justify-center shrink-0"
          >
            {mStyle.label}
          </span>
        </div>
      </div>
    );
  }

  // Level 2 & 3: Zoom >= 0.45 -> Mind-map card (+ expanded preview at zoom >= 0.95)
  const isExpanded = zoom >= 0.95;

  return (
    <div
      onClick={() => setSelectedNodeId(topic.id)}
      style={{
        borderColor: isSelected ? '#6366f1' : isWeakAlert ? '#ef4444' : mStyle.ring,
      }}
      className={`relative w-[300px] rounded-2xl border-2 shadow-md cursor-pointer transition-all hover:shadow-xl overflow-hidden ${
        isDark ? 'bg-slate-900/95 text-slate-100' : 'bg-white text-slate-900'
      } ${isSelected ? 'ring-4 ring-indigo-500/35' : ''} ${
        isWeakAlert ? 'ring-4 ring-rose-500/50 animate-pulse' : ''
      } ${isDimmedByExamMode ? 'opacity-55' : ''}`}
    >
      {handles}
      {/* Primary Element top bar */}
      <div
        className="h-2 w-full"
        style={{ backgroundColor: elMeta.color }}
      />

      <div className="p-3.5 space-y-2">
        {/* Top badges */}
        <div className="flex items-center justify-between gap-1.5 text-[10px]">
          <div className="flex items-center gap-1 flex-wrap">
            <span className="font-mono-num font-extrabold px-1.5 py-0.5 rounded bg-slate-800 text-white">
              {topic.id}
            </span>
            <span
              style={{ backgroundColor: elMeta.color }}
              className="font-bold px-1.5 py-0.5 rounded text-white"
            >
              {elMeta.label}
            </span>
            <span
              className={`font-bold px-1.5 py-0.5 rounded ${
                isDark ? 'bg-slate-800 text-slate-200' : 'bg-slate-100 text-slate-700'
              }`}
            >
              {topic.level}
            </span>
            <span
              className={`font-black px-1.5 py-0.5 rounded ${
                topic.importance === 'S'
                  ? 'bg-rose-600 text-white'
                  : topic.importance === 'A'
                    ? 'bg-amber-500 text-white'
                    : 'bg-slate-500 text-white'
              }`}
            >
              重要度{topic.importance}
            </span>
          </div>

          {showGoldenPath && (
            <span className="font-mono-num font-bold text-indigo-500 shrink-0">
              #{topic.goldenOrder}
            </span>
          )}
        </div>

        {/* Title & Icon */}
        <div className="flex items-start gap-2.5">
          <span className="text-2xl leading-none mt-0.5 shrink-0">
            {topic.landmarkIcon}
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="font-bold text-sm leading-snug">
              {isMasked ? '？？？' : topic.title}
            </h3>
            <p
              className={`text-[11px] mt-0.5 line-clamp-2 ${
                isDark ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              {isMasked ? '白地図モード中' : topic.catchphrase}
            </p>
          </div>
        </div>

        {/* 2027 Revision badge & Heatmap warning */}
        {(showRevisionBadge || isWeakAlert) && (
          <div className="flex flex-wrap gap-1">
            {showRevisionBadge && (
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                  rev.status === 'deprecated-in-2027'
                    ? isDark
                      ? 'bg-slate-800 border-slate-600 text-slate-300'
                      : 'bg-slate-100 border-slate-300 text-slate-600'
                    : isDark
                      ? 'bg-amber-950/60 border-amber-600 text-amber-300'
                      : 'bg-amber-50 border-amber-300 text-amber-900'
                }`}
              >
                📅 {rev.badgeText ?? '2027.4 改定対応'}
              </span>
            )}
            {isWeakAlert && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-600 text-white">
                🔥 誤答 {wrongCount}回
              </span>
            )}
          </div>
        )}

        {/* Level 3 expanded preview when zoom >= 0.95 */}
        {isExpanded && !isMasked && (
          <div
            className={`pt-2 mt-1 border-t text-[11px] flex items-center justify-between gap-2 ${
              isDark ? 'border-slate-800 text-slate-300' : 'border-slate-100 text-slate-600'
            }`}
          >
            <span className="line-clamp-2 flex-1">
              • {topic.coreSummaryPoints[0] ?? '論点を開いて学習'}
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white font-bold text-[11px] shrink-0">
              開く →
            </span>
          </div>
        )}

        {/* Mastery footer */}
        <div className="flex items-center justify-between text-[10px] pt-0.5">
          <span className={isDark ? 'text-slate-400' : 'text-slate-500'}>
            目安 {topic.estimatedMinutes}分
          </span>
          <span
            style={{ color: mStyle.ring }}
            className="font-bold flex items-center gap-1"
          >
            <span
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: mStyle.ring }}
            />
            {mStyle.badge}
          </span>
        </div>
      </div>
    </div>
  );
});

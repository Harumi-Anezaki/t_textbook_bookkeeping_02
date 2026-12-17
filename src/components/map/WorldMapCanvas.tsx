import { useCallback, useMemo, useState } from 'react';
import {
  Background,
  Controls,
  MarkerType,
  MiniMap,
  Panel,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Edge,
  type Node,
  type NodeTypes,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { Search, StickyNote as StickyNoteIcon } from 'lucide-react';
import type { FiveElement, TopicNodeData } from '../../types/curriculum';
import { GOLDEN_PATH_ORDER, MAP_ZONES } from '../../constants/mapZones';
import { useStudyStore } from '../../store/useStudyStore';
import { ZoneBackdropNode } from './ZoneBackdropNode';
import { TopicMapNode } from './TopicMapNode';
import { StickyNoteNode } from './StickyNoteNode';

const nodeTypes: NodeTypes = {
  zoneBackdrop: ZoneBackdropNode,
  topicNode: TopicMapNode,
  stickyNote: StickyNoteNode,
};

const ELEMENT_COLOR: Record<FiveElement, string> = {
  asset: '#2563eb',
  liability: '#dc2626',
  equity: '#059669',
  expense: '#ea580c',
  revenue: '#7c3aed',
};

function WorldMapInner({ nodes }: { nodes: TopicNodeData[] }) {
  const { setCenter, getViewport } = useReactFlow();
  const isDark = useStudyStore((s) => s.theme === 'dark');
  const showGoldenPath = useStudyStore((s) => s.showGoldenPath);
  const stickyNotes = useStudyStore((s) => s.stickyNotes);
  const addStickyNote = useStudyStore((s) => s.addStickyNote);
  const updateStickyNote = useStudyStore((s) => s.updateStickyNote);
  const setSelectedNodeId = useStudyStore((s) => s.setSelectedNodeId);

  const [searchQuery, setSearchQuery] = useState('');

  const topicMap = useMemo(() => {
    const map = new Map<string, TopicNodeData>();
    nodes.forEach((n) => map.set(n.id, n));
    return map;
  }, [nodes]);

  const flowNodes: Node[] = useMemo(() => {
    const zoneNodes: Node[] = MAP_ZONES.map((zone) => ({
      id: `backdrop-${zone.id}`,
      type: 'zoneBackdrop',
      position: { x: zone.x, y: zone.y },
      data: { zone },
      draggable: false,
      selectable: false,
      focusable: false,
      zIndex: -10,
      style: { width: zone.width, height: zone.height },
    }));

    const topicNodes: Node[] = nodes.map((topic) => ({
      id: topic.id,
      type: 'topicNode',
      position: topic.position,
      data: { topic },
      draggable: false,
      zIndex: 10,
    }));

    const noteNodes: Node[] = stickyNotes.map((note) => ({
      id: note.id,
      type: 'stickyNote',
      position: { x: note.x, y: note.y },
      data: { note },
      draggable: true,
      zIndex: 20,
    }));

    return [...zoneNodes, ...topicNodes, ...noteNodes];
  }, [nodes, stickyNotes]);

  const flowEdges: Edge[] = useMemo(() => {
    const edges: Edge[] = [];

    // Related edges between topic nodes
    nodes.forEach((n) => {
      n.relatedEdges.forEach((rel, idx) => {
        if (!topicMap.has(rel.targetId)) return;
        const color =
          rel.kind === 'contrast'
            ? '#f59e0b'
            : rel.kind === 'closing'
              ? '#059669'
              : rel.kind === 'prerequisite'
                ? '#64748b'
                : '#3b82f6';
        edges.push({
          id: `rel-${n.id}-${rel.targetId}-${idx}`,
          source: n.id,
          target: rel.targetId,
          label: rel.label,
          type: 'smoothstep',
          style: { stroke: color, strokeWidth: 1.8, opacity: 0.65 },
          labelStyle: { fontSize: 10, fill: isDark ? '#cbd5e1' : '#334155' },
          labelBgStyle: { fill: isDark ? '#0f172a' : '#ffffff', fillOpacity: 0.8 },
          markerEnd: { type: MarkerType.ArrowClosed, color },
        });
      });
    });

    // Golden Path GPS route
    if (showGoldenPath) {
      const presentOrder = GOLDEN_PATH_ORDER.filter((id) => topicMap.has(id));
      for (let i = 0; i < presentOrder.length - 1; i++) {
        const src = presentOrder[i];
        const tgt = presentOrder[i + 1];
        edges.push({
          id: `gps-${src}-${tgt}`,
          source: src,
          target: tgt,
          type: 'default',
          animated: true,
          style: {
            stroke: '#eab308',
            strokeWidth: 3.5,
            strokeDasharray: '8 5',
          },
          markerEnd: { type: MarkerType.ArrowClosed, color: '#eab308' },
          zIndex: 5,
        });
      }
    }

    return edges;
  }, [isDark, nodes, showGoldenPath, topicMap]);

  const filteredMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return nodes
      .filter(
        (n) =>
          n.id.toLowerCase().includes(q) ||
          n.title.toLowerCase().includes(q) ||
          n.catchphrase.toLowerCase().includes(q),
      )
      .slice(0, 8);
  }, [nodes, searchQuery]);

  const jumpToNode = useCallback(
    (node: TopicNodeData, openDrawer = false) => {
      setCenter(node.position.x + 150, node.position.y + 80, {
        zoom: 0.95,
        duration: 500,
      });
      setSearchQuery('');
      if (openDrawer) {
        setSelectedNodeId(node.id);
      }
    },
    [setCenter, setSelectedNodeId],
  );

  const jumpToZone = useCallback(
    (zoneId: string) => {
      const z = MAP_ZONES.find((m) => m.id === zoneId);
      if (!z) return;
      setCenter(z.x + z.width / 2, z.y + z.height / 2, {
        zoom: z.width > 2000 ? 0.48 : 0.65,
        duration: 550,
      });
    },
    [setCenter],
  );

  const handleAddSticky = useCallback(() => {
    const vp = getViewport();
    const centerX = (-vp.x + window.innerWidth / 2) / vp.zoom - 100;
    const centerY = (-vp.y + window.innerHeight / 2) / vp.zoom - 60;
    addStickyNote({
      x: Math.round(centerX),
      y: Math.round(centerY),
      text: '',
      color: 'yellow',
    });
  }, [addStickyNote, getViewport]);

  return (
    <div className="w-full h-full relative">
      <ReactFlow
        nodes={flowNodes}
        edges={flowEdges}
        nodeTypes={nodeTypes}
        minZoom={0.18}
        maxZoom={1.75}
        defaultViewport={{ x: 40, y: 30, zoom: 0.52 }}
        onNodeDragStop={(_evt, node) => {
          if (node.type === 'stickyNote') {
            updateStickyNote(node.id, {
              x: Math.round(node.position.x),
              y: Math.round(node.position.y),
            });
          }
        }}
        colorMode={isDark ? 'dark' : 'light'}
        proOptions={{ hideAttribution: true }}
      >
        <Background
          gap={40}
          size={1.5}
          color={isDark ? '#1e293b' : '#cbd5e1'}
        />
        <Controls />
        <MiniMap
          pannable
          zoomable
          nodeColor={(node) => {
            if (node.type === 'zoneBackdrop') {
              return isDark ? '#1e293b' : '#e2e8f0';
            }
            if (node.type === 'stickyNote') return '#f59e0b';
            const topic = (node.data as { topic?: TopicNodeData })?.topic;
            return topic ? ELEMENT_COLOR[topic.primaryElement] : '#6366f1';
          }}
        />

        {/* Top-left: Search & Zone Quick-Jump + Sticky Button */}
        <Panel position="top-left" className="flex flex-col gap-2 max-w-[92vw]">
          <div
            className={`relative z-30 flex flex-wrap items-center gap-2 rounded-2xl border p-2 shadow-lg backdrop-blur-md ${
              isDark
                ? 'bg-slate-900/90 border-slate-700 text-slate-100'
                : 'bg-white/90 border-slate-200 text-slate-900'
            }`}
          >
            <div className="relative">
              <Search className="w-4 h-4 absolute left-2.5 top-2 opacity-50" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="論点検索 (例: N13 リース / 精算表)"
                className={`pl-8 pr-3 py-1 text-xs rounded-xl border w-56 outline-none ${
                  isDark
                    ? 'bg-slate-950 border-slate-700 text-slate-100'
                    : 'bg-slate-50 border-slate-300 text-slate-900'
                }`}
              />
              {filteredMatches.length > 0 && (
                <div
                  className={`absolute left-0 top-9 w-72 rounded-xl border shadow-xl z-50 overflow-hidden ${
                    isDark
                      ? 'bg-slate-900 border-slate-700'
                      : 'bg-white border-slate-200'
                  }`}
                >
                  {filteredMatches.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => jumpToNode(m, true)}
                      className={`w-full text-left px-3 py-2 text-xs flex items-center gap-2 border-b last:border-b-0 cursor-pointer ${
                        isDark
                          ? 'border-slate-800 hover:bg-slate-800'
                          : 'border-slate-100 hover:bg-slate-50'
                      }`}
                    >
                      <span>{m.landmarkIcon}</span>
                      <span className="font-mono-num font-bold">{m.id}</span>
                      <span className="truncate font-semibold">{m.title}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleAddSticky}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 font-bold text-xs shadow-xs cursor-pointer"
            >
              <StickyNoteIcon className="w-3.5 h-3.5" />
              付箋を貼る
            </button>
          </div>

          {/* Zone Quick-Jump Pills */}
          <div className="relative z-10 flex flex-wrap gap-1.5">
            {MAP_ZONES.map((z) => (
              <button
                key={z.id}
                type="button"
                onClick={() => jumpToZone(z.id)}
                className={`px-2.5 py-1 rounded-full border text-[11px] font-bold shadow-xs backdrop-blur-md transition-transform hover:scale-105 cursor-pointer flex items-center gap-1 ${
                  isDark
                    ? 'bg-slate-900/85 border-slate-700 text-slate-200'
                    : 'bg-white/90 border-slate-200 text-slate-800'
                }`}
              >
                <span>{z.icon}</span>
                <span>{z.title.split('｜')[0].replace(/（.*?）/g, '')}</span>
              </button>
            ))}
          </div>
        </Panel>

        {/* Bottom-left: 5-Element Legend */}
        <Panel position="bottom-left">
          <div
            className={`rounded-xl border px-3 py-2 text-[11px] flex flex-wrap items-center gap-3 shadow-md backdrop-blur-md ${
              isDark
                ? 'bg-slate-900/90 border-slate-700 text-slate-200'
                : 'bg-white/90 border-slate-200 text-slate-800'
            }`}
          >
            <span className="font-bold opacity-75">5要素カラー:</span>
            {(
              [
                ['asset', '資産'],
                ['liability', '負債'],
                ['equity', '純資産'],
                ['expense', '費用'],
                ['revenue', '収益'],
              ] as [FiveElement, string][]
            ).map(([el, label]) => (
              <span key={el} className="inline-flex items-center gap-1 font-semibold">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: ELEMENT_COLOR[el] }}
                />
                {label}
              </span>
            ))}
          </div>
        </Panel>
      </ReactFlow>
    </div>
  );
}

export function WorldMapCanvas({ nodes }: { nodes: TopicNodeData[] }) {
  return (
    <ReactFlowProvider>
      <WorldMapInner nodes={nodes} />
    </ReactFlowProvider>
  );
}

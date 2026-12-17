import { memo } from 'react';
import type { Node, NodeProps } from '@xyflow/react';
import type { MapZoneDef } from '../../constants/mapZones';
import { useStudyStore } from '../../store/useStudyStore';

export type ZoneBackdropNodeData = {
  zone: MapZoneDef;
};

export type ZoneBackdropFlowNode = Node<ZoneBackdropNodeData, 'zoneBackdrop'>;

export const ZoneBackdropNode = memo(function ZoneBackdropNode({
  data,
}: NodeProps<ZoneBackdropFlowNode>) {
  const { zone } = data;
  const isDark = useStudyStore((s) => s.theme === 'dark');
  const setActiveExamId = useStudyStore((s) => s.setActiveExamId);

  return (
    <div
      style={{
        width: zone.width,
        height: zone.height,
        backgroundColor: isDark ? zone.bgTintDark : zone.bgTintLight,
        borderColor: zone.borderColor,
      }}
      className="rounded-3xl border-2 border-dashed p-6 pointer-events-none select-none flex flex-col justify-between"
    >
      <div className="flex items-start justify-between gap-4">
        <div
          className={`inline-flex items-center gap-3 px-4 py-2.5 rounded-2xl border backdrop-blur-xs ${
            isDark
              ? 'bg-slate-900/75 border-slate-700/80 text-slate-100'
              : 'bg-white/85 border-slate-200/90 text-slate-900'
          }`}
        >
          <span className="text-3xl leading-none">{zone.icon}</span>
          <div>
            <h2
              className="text-lg font-extrabold tracking-tight"
              style={{ color: zone.accentColor }}
            >
              {zone.title}
            </h2>
            <p className={`text-xs mt-0.5 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
              {zone.subtitle}
            </p>
          </div>
        </div>

        {zone.id === 'zone7' && (
          <div className="pointer-events-auto flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActiveExamId('exam-3kyu-1')}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shadow-md transition-transform hover:scale-105 cursor-pointer"
            >
              🎯 3級 CBT模擬試験を開く
            </button>
            <button
              type="button"
              onClick={() => setActiveExamId('exam-2kyu-1')}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-md transition-transform hover:scale-105 cursor-pointer"
            >
              🏆 2級 CBT模擬試験を開く
            </button>
          </div>
        )}
      </div>

      {zone.id === 'zone7' && (
        <div
          className={`rounded-2xl border p-4 text-xs ${
            isDark
              ? 'bg-slate-900/70 border-rose-800/60 text-slate-300'
              : 'bg-white/80 border-rose-200 text-slate-700'
          }`}
        >
          <p className="font-bold text-sm mb-1 text-rose-500">
            模擬試験＆弱点ヒートマップ連携エリア
          </p>
          <p>
            模擬試験でミスした論点は自動的にマップ上の「弱点ヒートマップ（赤い脈動リング）」に記録されます。上のボタンから試験を起動できます。
          </p>
        </div>
      )}
    </div>
  );
});

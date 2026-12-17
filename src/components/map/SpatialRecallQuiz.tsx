import { useMemo, useState } from 'react';
import { Award, MapPin, RotateCcw, X } from 'lucide-react';
import type { TopicNodeData } from '../../types/curriculum';
import { MAP_HEIGHT, MAP_WIDTH, MAP_ZONES } from '../../constants/mapZones';
import { useStudyStore } from '../../store/useStudyStore';

export function SpatialRecallQuiz({ nodes }: { nodes: TopicNodeData[] }) {
  const spatialQuizOpen = useStudyStore((s) => s.spatialQuizOpen);
  const setSpatialQuizOpen = useStudyStore((s) => s.setSpatialQuizOpen);
  const wrongCountByNode = useStudyStore((s) => s.wrongCountByNode);
  const isDark = useStudyStore((s) => s.theme === 'dark');

  const [seed, setSeed] = useState(1);
  const [questionIdx, setQuestionIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [pickedNodeId, setPickedNodeId] = useState<string | null>(null);
  const [pickedZoneId, setPickedZoneId] = useState<string | null>(null);

  const quizTopics = useMemo(() => {
    if (nodes.length === 0) return [];
    const sorted = [...nodes].sort((a, b) => {
      const wa = wrongCountByNode[a.id] ?? 0;
      const wb = wrongCountByNode[b.id] ?? 0;
      if (wb !== wa) return wb - wa;
      // deterministic-ish shuffle per seed
      const ha = ((a.id.charCodeAt(1) ?? 0) * 31 + seed * 17) % 97;
      const hb = ((b.id.charCodeAt(1) ?? 0) * 31 + seed * 17) % 97;
      return ha - hb;
    });
    return sorted.slice(0, Math.min(5, sorted.length));
  }, [nodes, seed, wrongCountByNode]);

  if (!spatialQuizOpen) return null;

  const isFinished = questionIdx >= quizTopics.length;
  const current = quizTopics[questionIdx];
  const currentZone = current
    ? MAP_ZONES.find((z) => z.id === current.zoneId)
    : undefined;

  const hasAnswered = pickedNodeId !== null || pickedZoneId !== null;

  const handlePickNode = (clicked: TopicNodeData) => {
    if (hasAnswered || !current) return;
    setPickedNodeId(clicked.id);
    setPickedZoneId(clicked.zoneId);
    if (clicked.id === current.id) {
      setScore((s) => s + 20);
    } else if (clicked.zoneId === current.zoneId) {
      setScore((s) => s + 10);
    }
  };

  const handlePickZone = (zoneId: string) => {
    if (hasAnswered || !current) return;
    setPickedZoneId(zoneId);
    if (zoneId === current.zoneId) {
      setScore((s) => s + 10);
    }
  };

  const handleNext = () => {
    setPickedNodeId(null);
    setPickedZoneId(null);
    setQuestionIdx((i) => i + 1);
  };

  const handleRestart = () => {
    setSeed((s) => s + 1);
    setQuestionIdx(0);
    setScore(0);
    setPickedNodeId(null);
    setPickedZoneId(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4">
      <div
        className={`w-full max-w-4xl rounded-3xl border shadow-2xl overflow-hidden flex flex-col max-h-[92vh] ${
          isDark
            ? 'bg-slate-950 border-slate-800 text-slate-100'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        {/* Header */}
        <div
          className={`px-5 py-3.5 border-b flex items-center justify-between ${
            isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-50 border-slate-200'
          }`}
        >
          <div className="flex items-center gap-2 font-extrabold text-sm">
            <MapPin className="w-4 h-4 text-indigo-500" />
            <span>白地図・場所思い出しクイズ（空間記憶チェック）</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono-num text-xs font-bold px-2.5 py-1 rounded-full bg-indigo-600 text-white">
              スコア: {score} / {quizTopics.length * 20}
            </span>
            <button
              type="button"
              onClick={() => setSpatialQuizOpen(false)}
              className="p-1 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
              aria-label="クイズを閉じる"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {quizTopics.length === 0 ? (
            <p className="text-sm text-center py-10 opacity-70">
              マップデータがまだ読み込まれていません。
            </p>
          ) : isFinished ? (
            <div className="text-center py-8 space-y-4">
              <Award className="w-14 h-14 text-amber-500 mx-auto" />
              <h3 className="text-2xl font-extrabold">
                空間記憶スコア: {score} / {quizTopics.length * 20} 点
              </h3>
              <p className="text-sm opacity-80">
                「どのエリア（5要素）にどの論点があるか」の地図が頭に入っていれば、本試験でも知識を瞬時に引き出せます！
              </p>
              <div className="flex justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleRestart}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" /> 別の5問に挑戦
                </button>
                <button
                  type="button"
                  onClick={() => setSpatialQuizOpen(false)}
                  className="px-5 py-2.5 rounded-xl border font-bold text-sm cursor-pointer"
                >
                  マップへ戻る
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-base font-bold">
                  <span className="text-indigo-500 mr-2">
                    第{questionIdx + 1}問 / {quizTopics.length}
                  </span>
                  『{current.title}』はマップのどのエリア・どの場所にあった？
                </div>
                <span className="text-xs opacity-70">
                  ノードドンピシャ = 20点 / 同エリア = 10点
                </span>
              </div>

              {/* Miniature 6000x4200 SVG Blank Map */}
              <div
                className={`rounded-2xl border overflow-hidden ${
                  isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <svg
                  viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
                  className="w-full h-auto max-h-[420px] select-none"
                >
                  {/* Zones */}
                  {MAP_ZONES.map((z) => {
                    const isCorrectZone = hasAnswered && z.id === current.zoneId;
                    return (
                      <g
                        key={z.id}
                        className="cursor-pointer"
                        onClick={() => handlePickZone(z.id)}
                      >
                        <rect
                          x={z.x}
                          y={z.y}
                          width={z.width}
                          height={z.height}
                          rx={60}
                          fill={z.accentColor}
                          fillOpacity={isCorrectZone ? 0.25 : 0.08}
                          stroke={isCorrectZone ? '#10b981' : z.accentColor}
                          strokeWidth={isCorrectZone ? 24 : 10}
                          strokeDasharray="30 20"
                        />
                        <text
                          x={z.x + 70}
                          y={z.y + 115}
                          fontSize={86}
                          fontWeight={800}
                          fill={z.accentColor}
                        >
                          {z.icon} {z.title.split('｜')[0]}
                        </text>
                      </g>
                    );
                  })}

                  {/* Masked Topic Markers */}
                  {nodes.map((n) => {
                    const isTarget = n.id === current.id;
                    const isPicked = n.id === pickedNodeId;
                    const fill =
                      hasAnswered && isTarget
                        ? '#10b981'
                        : isPicked
                          ? '#ef4444'
                          : isDark
                            ? '#334155'
                            : '#ffffff';
                    const stroke =
                      hasAnswered && isTarget
                        ? '#065f46'
                        : isPicked
                          ? '#991b1b'
                          : '#6366f1';

                    return (
                      <g
                        key={n.id}
                        transform={`translate(${n.position.x + 150}, ${n.position.y + 70})`}
                        className="cursor-pointer"
                        onClick={(e) => {
                          e.stopPropagation();
                          handlePickNode(n);
                        }}
                      >
                        <circle
                          r={hasAnswered && isTarget ? 115 : 85}
                          fill={fill}
                          stroke={stroke}
                          strokeWidth={14}
                        />
                        <text
                          y={24}
                          textAnchor="middle"
                          fontSize={68}
                          fontWeight={800}
                          fill={
                            hasAnswered && (isTarget || isPicked)
                              ? '#ffffff'
                              : isDark
                                ? '#f8fafc'
                                : '#1e293b'
                          }
                        >
                          {hasAnswered && isTarget ? n.landmarkIcon : '???'}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              {hasAnswered && (
                <div
                  className={`rounded-2xl border p-4 text-xs space-y-2 ${
                    pickedNodeId === current.id
                      ? isDark
                        ? 'bg-emerald-950/40 border-emerald-700'
                        : 'bg-emerald-50 border-emerald-300'
                      : pickedZoneId === current.zoneId
                        ? isDark
                          ? 'bg-amber-950/40 border-amber-700'
                          : 'bg-amber-50 border-amber-300'
                        : isDark
                          ? 'bg-rose-950/40 border-rose-700'
                          : 'bg-rose-50 border-rose-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-sm">
                      {pickedNodeId === current.id
                        ? '🎯 ピンポイント正解！（+20点）'
                        : pickedZoneId === current.zoneId
                          ? '👍 エリア正解！（+10点）'
                          : '💡 エリアが違いました（0点）'}
                    </span>
                    <button
                      type="button"
                      onClick={handleNext}
                      className="px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs cursor-pointer"
                    >
                      {questionIdx + 1 >= quizTopics.length ? '結果を見る' : '次の問題 →'}
                    </button>
                  </div>
                  <p className="leading-relaxed">
                    <strong>正解エリア:</strong> {currentZone?.icon} {currentZone?.title}（
                    {current.id} {current.title}）
                  </p>
                  <p className="opacity-85">
                    <strong>空間配置の理由:</strong> {currentZone?.subtitle} — {current.catchphrase}
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

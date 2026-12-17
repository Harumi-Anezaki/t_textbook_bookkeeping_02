import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  MapPin,
  RotateCcw,
  Target,
  X,
  XCircle,
} from 'lucide-react';
import type { CbtExamQuestion, CbtExamSpec, JournalLine } from '../../types/accounting';
import type { TopicNodeData } from '../../types/curriculum';
import { useStudyStore } from '../../store/useStudyStore';
import { MAP_ZONES } from '../../constants/mapZones';

export interface GradedCellResult {
  cellId: string;
  rowLabel: string;
  nodeId: string;
  points: number;
  earnedPoints: number;
  isCorrect: boolean;
  userDisplay: string;
  expectedDisplay: string;
}

export interface GradedQuestionResult {
  question: CbtExamQuestion;
  sectionId: string;
  sectionTitle: string;
  globalIndex: number;
  earnedPoints: number;
  maxPoints: number;
  isFullyCorrect: boolean;
  userDisplay: string;
  expectedDisplay: string;
  cellResults?: GradedCellResult[];
}

export interface GradedExamReport {
  examId: string;
  examTitle: string;
  level: '3級' | '2級';
  score: number;
  totalScore: number;
  passingScore: number;
  passed: boolean;
  elapsedSeconds: number;
  missedNodeIds: string[];
  sectionScores: {
    id: string;
    title: string;
    score: number;
    maxPoints: number;
  }[];
  questionResults: GradedQuestionResult[];
}

export function formatJournalLines(debits: JournalLine[], credits: JournalLine[]): string {
  const fmt = (lines: JournalLine[]) =>
    lines
      .filter((l) => l.account || l.amount > 0)
      .map((l) => `${l.account || '(未選択)'} ${l.amount.toLocaleString()}`)
      .join(' / ');
  return `(借) ${fmt(debits) || '未入力'} ｜ (貸) ${fmt(credits) || '未入力'}`;
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}分${String(s).padStart(2, '0')}秒`;
}

interface ExamResultHeatmapProps {
  report: GradedExamReport;
  exam: CbtExamSpec;
  nodes: TopicNodeData[];
  onRetry: () => void;
  onClose: () => void;
}

export function ExamResultHeatmap({
  report,
  exam,
  nodes,
  onRetry,
  onClose,
}: ExamResultHeatmapProps) {
  const isDark = useStudyStore((s) => s.theme === 'dark');
  const setShowHeatmap = useStudyStore((s) => s.setShowHeatmap);
  const setActiveExamId = useStudyStore((s) => s.setActiveExamId);
  const setSelectedNodeId = useStudyStore((s) => s.setSelectedNodeId);

  const [filterMode, setFilterMode] = useState<'all' | 'missed'>('all');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    for (const qr of report.questionResults) {
      if (!qr.isFullyCorrect) {
        init[qr.question.id] = true;
      }
    }
    return init;
  });

  const nodeMap = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);
  const zoneMap = useMemo(() => new Map(MAP_ZONES.map((z) => [z.id, z])), [MAP_ZONES]);

  const missedNodeStats = useMemo(() => {
    const counts = new Map<string, { missedItems: number; lostPoints: number }>();
    for (const qr of report.questionResults) {
      if (qr.cellResults && qr.cellResults.length > 0) {
        for (const cr of qr.cellResults) {
          if (!cr.isCorrect) {
            const cur = counts.get(cr.nodeId) ?? { missedItems: 0, lostPoints: 0 };
            cur.missedItems += 1;
            cur.lostPoints += cr.points - cr.earnedPoints;
            counts.set(cr.nodeId, cur);
          }
        }
      } else if (!qr.isFullyCorrect) {
        const nid = qr.question.nodeId;
        const cur = counts.get(nid) ?? { missedItems: 0, lostPoints: 0 };
        cur.missedItems += 1;
        cur.lostPoints += qr.maxPoints - qr.earnedPoints;
        counts.set(nid, cur);
      }
    }
    return Array.from(counts.entries()).sort((a, b) => b[1].lostPoints - a[1].lostPoints);
  }, [report.questionResults]);

  const handleJumpToNode = (nodeId: string) => {
    setShowHeatmap(true);
    setActiveExamId(null);
    setSelectedNodeId(nodeId);
    onClose();
  };

  const handleViewFullHeatmap = () => {
    setShowHeatmap(true);
    setActiveExamId(null);
    setSelectedNodeId(null);
    onClose();
  };

  const visibleQuestions =
    filterMode === 'missed'
      ? report.questionResults.filter((qr) => !qr.isFullyCorrect)
      : report.questionResults;

  const toggleExpand = (qId: string) => {
    setExpandedIds((prev) => ({ ...prev, [qId]: !prev[qId] }));
  };

  return (
    <div
      className={`fixed inset-0 z-30 flex flex-col overflow-hidden ${
        isDark ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'
      }`}
    >
      {/* Top Bar */}
      <header
        className={`h-14 shrink-0 border-b px-4 flex items-center justify-between gap-3 ${
          isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <span
            className={`text-xs font-bold px-2.5 py-1 rounded-full ${
              report.passed
                ? 'bg-emerald-500/15 text-emerald-500 border border-emerald-500/30'
                : 'bg-rose-500/15 text-rose-500 border border-rose-500/30'
            }`}
          >
            {report.level} CBT採点結果
          </span>
          <h1 className="font-bold text-sm sm:text-base truncate">{exam.title}</h1>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onRetry}
            className={`inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium px-3 py-1.5 rounded-lg border transition cursor-pointer ${
              isDark
                ? 'border-slate-700 hover:bg-slate-800 text-slate-200'
                : 'border-slate-300 hover:bg-slate-100 text-slate-700'
            }`}
          >
            <RotateCcw className="w-4 h-4" />
            もう一度受験
          </button>
          <button
            type="button"
            onClick={handleViewFullHeatmap}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white transition cursor-pointer"
          >
            <Target className="w-4 h-4" />
            2D弱点ヒートマップを見る
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="結果画面を閉じる"
            className={`p-1.5 rounded-lg border transition cursor-pointer ${
              isDark
                ? 'border-slate-700 hover:bg-slate-800 text-slate-300'
                : 'border-slate-300 hover:bg-slate-100 text-slate-600'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-4 sm:p-6">
        <div className="max-w-5xl mx-auto space-y-6">
          {/* Score Hero + Section Breakdown */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Score Hero Card */}
            <div
              className={`lg:col-span-5 rounded-2xl border p-6 flex flex-col justify-between ${
                report.passed
                  ? isDark
                    ? 'bg-emerald-950/30 border-emerald-700/50'
                    : 'bg-emerald-50/80 border-emerald-200'
                  : isDark
                    ? 'bg-rose-950/30 border-rose-700/50'
                    : 'bg-rose-50/80 border-rose-200'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span
                    className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full ${
                      report.passed
                        ? 'bg-emerald-600 text-white'
                        : 'bg-rose-600 text-white'
                    }`}
                  >
                    {report.passed ? (
                      <>
                        <Award className="w-3.5 h-3.5" />
                        合格基準達成（{report.passingScore}点以上）
                      </>
                    ) : (
                      <>
                        <AlertTriangle className="w-3.5 h-3.5" />
                        合格ラインまであと {Math.max(0, report.passingScore - report.score)}点
                      </>
                    )}
                  </span>
                  <span className="text-xs opacity-75">
                    所要時間: {formatDuration(report.elapsedSeconds)}
                  </span>
                </div>

                <div className="flex items-baseline gap-2 mt-2">
                  <span className="text-5xl font-extrabold font-mono-num tracking-tight">
                    {report.score}
                  </span>
                  <span className="text-lg font-semibold opacity-75">
                    / {report.totalScore} 点
                  </span>
                </div>
                <p className="text-sm mt-2 opacity-80">
                  {report.passed
                    ? '素晴らしい成績です！ミスした論点があればマップ上で最終補強して本番へ進みましょう。'
                    : '間違えた問題は2Dマップ上の「赤枠ヒートマップ」に自動記録されました。下のジャンプボタンで即復習できます！'}
                </p>
              </div>

              <div className="mt-5 pt-4 border-t border-current/10 flex items-center justify-between text-xs">
                <span>ミス検出ノード数: {missedNodeStats.length} 箇所</span>
                <button
                  type="button"
                  onClick={handleViewFullHeatmap}
                  className="font-semibold underline underline-offset-2 hover:opacity-80 cursor-pointer"
                >
                  マップで全体を確認 →
                </button>
              </div>
            </div>

            {/* Section Breakdown */}
            <div
              className={`lg:col-span-7 rounded-2xl border p-5 ${
                isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
              }`}
            >
              <h2 className="text-sm font-bold mb-4 flex items-center gap-2">
                <span>大問別スコア内訳</span>
              </h2>
              <div className="space-y-3.5">
                {report.sectionScores.map((sec) => {
                  const pct = sec.maxPoints > 0 ? Math.round((sec.score / sec.maxPoints) * 100) : 0;
                  const barColor =
                    pct >= 70
                      ? 'bg-emerald-500'
                      : pct >= 50
                        ? 'bg-amber-500'
                        : 'bg-rose-500';
                  return (
                    <div key={sec.id}>
                      <div className="flex items-center justify-between text-xs sm:text-sm mb-1">
                        <span className="font-medium truncate pr-2">{sec.title}</span>
                        <span className="font-mono-num font-bold shrink-0">
                          {sec.score} / {sec.maxPoints} 点 ({pct}%)
                        </span>
                      </div>
                      <div
                        className={`h-2.5 w-full rounded-full overflow-hidden ${
                          isDark ? 'bg-slate-800' : 'bg-slate-100'
                        }`}
                      >
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Missed NodeId Heatmap Jump Cards */}
          <section
            className={`rounded-2xl border p-5 ${
              isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-base font-bold flex items-center gap-2">
                  <Target className="w-4 h-4 text-rose-500" />
                  弱点ノード＆1クリック復習ジャンプ
                </h2>
                <p className="text-xs opacity-70 mt-0.5">
                  間違えた問題に対応する2Dマップ上の知識ノードです。ボタンを押すとヒートマップONで直接その場所を開きます。
                </p>
              </div>
            </div>

            {missedNodeStats.length === 0 ? (
              <div
                className={`rounded-xl p-4 text-sm flex items-center gap-2 ${
                  isDark
                    ? 'bg-emerald-950/30 text-emerald-300 border border-emerald-800/40'
                    : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                }`}
              >
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                全問正解！弱点ノードはありません。完璧な仕上がりです！
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {missedNodeStats.map(([nodeId, stat]) => {
                  const node = nodeMap.get(nodeId);
                  const zone = node ? zoneMap.get(node.zoneId) : undefined;
                  return (
                    <div
                      key={nodeId}
                      className={`rounded-xl border p-4 flex flex-col justify-between gap-3 ${
                        isDark
                          ? 'bg-slate-950/60 border-rose-500/30'
                          : 'bg-rose-50/40 border-rose-200'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <div className="flex items-center gap-2">
                            <span className="text-lg">{node?.landmarkIcon ?? '📍'}</span>
                            <span className="text-xs font-mono-num font-bold px-2 py-0.5 rounded bg-rose-500/15 text-rose-500">
                              {nodeId}
                            </span>
                            {zone && (
                              <span className="text-[11px] opacity-70 truncate max-w-[160px]">
                                {zone.icon} {zone.title.split('｜')[0]}
                              </span>
                            )}
                          </div>
                          <span className="text-xs font-bold text-rose-500 font-mono-num">
                            -{stat.lostPoints}点 ({stat.missedItems}問ミス)
                          </span>
                        </div>
                        <h3 className="font-bold text-sm mt-1">
                          {node?.title ?? `論点ノード ${nodeId}`}
                        </h3>
                        {node?.catchphrase && (
                          <p className="text-xs opacity-75 mt-1 line-clamp-2">{node.catchphrase}</p>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleJumpToNode(nodeId)}
                        className="w-full inline-flex items-center justify-center gap-1.5 text-xs font-bold px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white transition cursor-pointer"
                      >
                        <MapPin className="w-3.5 h-3.5" />
                        マップのこの場所へジャンプして復習
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Item-by-Item Explanations */}
          <section
            className={`rounded-2xl border p-5 ${
              isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h2 className="text-base font-bold">全問解答・詳細解説</h2>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setFilterMode('all')}
                  className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition cursor-pointer ${
                    filterMode === 'all'
                      ? 'bg-indigo-600 text-white'
                      : isDark
                        ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  すべて ({report.questionResults.length})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterMode('missed')}
                  className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition cursor-pointer ${
                    filterMode === 'missed'
                      ? 'bg-rose-600 text-white'
                      : isDark
                        ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  不正解・一部ミスのみ (
                  {report.questionResults.filter((q) => !q.isFullyCorrect).length})
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {visibleQuestions.map((qr) => {
                const isExpanded = !!expandedIds[qr.question.id];
                const node = nodeMap.get(qr.question.nodeId);
                return (
                  <div
                    key={qr.question.id}
                    className={`rounded-xl border overflow-hidden ${
                      qr.isFullyCorrect
                        ? isDark
                          ? 'border-slate-800 bg-slate-950/40'
                          : 'border-slate-200 bg-slate-50/50'
                        : isDark
                          ? 'border-rose-500/40 bg-rose-950/15'
                          : 'border-rose-200 bg-rose-50/30'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleExpand(qr.question.id)}
                      className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {qr.isFullyCorrect ? (
                          <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                        ) : (
                          <XCircle className="w-5 h-5 text-rose-500 shrink-0" />
                        )}
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5 text-xs opacity-75">
                            <span>{qr.sectionTitle}</span>
                            <span>・</span>
                            <span className="font-mono-num font-semibold">
                              問{qr.globalIndex + 1}
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-indigo-500/15 text-indigo-500 font-mono-num font-bold">
                              {qr.question.nodeId}
                              {node ? ` ${node.title}` : ''}
                            </span>
                          </div>
                          <p className="text-sm font-medium truncate mt-0.5">
                            {qr.question.prompt.split('\n')[0]}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span
                          className={`text-sm font-bold font-mono-num ${
                            qr.isFullyCorrect ? 'text-emerald-500' : 'text-rose-500'
                          }`}
                        >
                          {qr.earnedPoints} / {qr.maxPoints}点
                        </span>
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4 opacity-60" />
                        ) : (
                          <ChevronDown className="w-4 h-4 opacity-60" />
                        )}
                      </div>
                    </button>

                    {isExpanded && (
                      <div
                        className={`px-4 pb-4 pt-2 border-t space-y-3 text-sm ${
                          isDark ? 'border-slate-800/80' : 'border-slate-200/80'
                        }`}
                      >
                        <div
                          className={`p-3 rounded-lg text-xs whitespace-pre-line leading-relaxed ${
                            isDark ? 'bg-slate-900 text-slate-300' : 'bg-white text-slate-700'
                          }`}
                        >
                          {qr.question.prompt}
                        </div>

                        {qr.cellResults && qr.cellResults.length > 0 ? (
                          <div className="overflow-x-auto">
                            <table className="w-full text-xs border-collapse">
                              <thead>
                                <tr
                                  className={
                                    isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-700'
                                  }
                                >
                                  <th className="text-left p-2 border border-current/10">項目</th>
                                  <th className="text-left p-2 border border-current/10">あなたの解答</th>
                                  <th className="text-left p-2 border border-current/10">正解</th>
                                  <th className="text-right p-2 border border-current/10">配点</th>
                                  <th className="text-center p-2 border border-current/10">復習</th>
                                </tr>
                              </thead>
                              <tbody>
                                {qr.cellResults.map((cr) => (
                                  <tr
                                    key={cr.cellId}
                                    className={
                                      cr.isCorrect
                                        ? ''
                                        : isDark
                                          ? 'bg-rose-950/30'
                                          : 'bg-rose-50/70'
                                    }
                                  >
                                    <td className="p-2 border border-current/10 font-medium">
                                      {cr.rowLabel}
                                    </td>
                                    <td
                                      className={`p-2 border border-current/10 font-mono-num ${
                                        cr.isCorrect ? 'text-emerald-500' : 'text-rose-500'
                                      }`}
                                    >
                                      {cr.userDisplay}
                                    </td>
                                    <td className="p-2 border border-current/10 font-mono-num font-semibold">
                                      {cr.expectedDisplay}
                                    </td>
                                    <td className="p-2 border border-current/10 text-right font-mono-num">
                                      {cr.earnedPoints}/{cr.points}
                                    </td>
                                    <td className="p-2 border border-current/10 text-center">
                                      <button
                                        type="button"
                                        onClick={() => handleJumpToNode(cr.nodeId)}
                                        className="text-[11px] font-bold px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-500 hover:bg-indigo-500/25 cursor-pointer"
                                      >
                                        {cr.nodeId}へ
                                      </button>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                            <div
                              className={`p-2.5 rounded-lg border ${
                                qr.isFullyCorrect
                                  ? isDark
                                    ? 'bg-emerald-950/20 border-emerald-800/40'
                                    : 'bg-emerald-50 border-emerald-200'
                                  : isDark
                                    ? 'bg-rose-950/25 border-rose-800/40'
                                    : 'bg-rose-50 border-rose-200'
                              }`}
                            >
                              <div className="font-bold opacity-75 mb-1">あなたの解答</div>
                              <div className="font-mono-num">{qr.userDisplay}</div>
                            </div>
                            <div
                              className={`p-2.5 rounded-lg border ${
                                isDark
                                  ? 'bg-slate-900 border-slate-700'
                                  : 'bg-white border-slate-200'
                              }`}
                            >
                              <div className="font-bold opacity-75 mb-1">正解</div>
                              <div className="font-mono-num font-semibold">{qr.expectedDisplay}</div>
                            </div>
                          </div>
                        )}

                        <div
                          className={`p-3 rounded-lg text-xs leading-relaxed whitespace-pre-line ${
                            isDark
                              ? 'bg-indigo-950/30 border border-indigo-800/40 text-indigo-200'
                              : 'bg-indigo-50 border border-indigo-200 text-indigo-950'
                          }`}
                        >
                          <div className="font-bold mb-1">解説ポイント</div>
                          {qr.question.explanation}
                        </div>

                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={() => handleJumpToNode(qr.question.nodeId)}
                            className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white transition cursor-pointer"
                          >
                            <MapPin className="w-3.5 h-3.5" />
                            マップの {qr.question.nodeId} へジャンプして復習
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

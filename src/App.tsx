import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Calculator,
  Download,
  Flame,
  MapPin,
  Moon,
  NotebookPen,
  Route,
  Sun,
  Trophy,
  Upload,
  X,
} from 'lucide-react';
import { useStudyStore } from './store/useStudyStore';
import { ALL_TOPIC_NODES, EXAM_2KYU_LIST, EXAM_3KYU } from './data/index';
import type { ExamMode } from './types/curriculum';
import { WorldMapCanvas } from './components/map/WorldMapCanvas';
import { StudyDrawerModal } from './components/map/StudyDrawerModal';
import { SpatialRecallQuiz } from './components/map/SpatialRecallQuiz';
import { CbtExamRunner } from './components/exam/CbtExamRunner';
import { BokiCalculator } from './components/tools/BokiCalculator';
import { ScratchpadDrawer } from './components/tools/ScratchpadDrawer';

const EXAM_MODES: { value: ExamMode; label: string; short: string }[] = [
  { value: 'until-2027-03', label: '〜2027.3 現行', short: '〜2027.3' },
  { value: 'from-2027-04', label: '2027.4〜 新基準', short: '2027.4〜' },
  { value: 'both', label: '両方比較', short: '両方比較' },
];

export function App() {
  const examMode = useStudyStore((s) => s.examMode);
  const setExamMode = useStudyStore((s) => s.setExamMode);
  const theme = useStudyStore((s) => s.theme);
  const toggleTheme = useStudyStore((s) => s.toggleTheme);
  const showGoldenPath = useStudyStore((s) => s.showGoldenPath);
  const setShowGoldenPath = useStudyStore((s) => s.setShowGoldenPath);
  const showHeatmap = useStudyStore((s) => s.showHeatmap);
  const setShowHeatmap = useStudyStore((s) => s.setShowHeatmap);
  const activeExamId = useStudyStore((s) => s.activeExamId);
  const setActiveExamId = useStudyStore((s) => s.setActiveExamId);
  const setSpatialQuizOpen = useStudyStore((s) => s.setSpatialQuizOpen);
  const calculatorOpen = useStudyStore((s) => s.calculatorOpen);
  const setCalculatorOpen = useStudyStore((s) => s.setCalculatorOpen);
  const scratchpadOpen = useStudyStore((s) => s.scratchpadOpen);
  const setScratchpadOpen = useStudyStore((s) => s.setScratchpadOpen);
  const masteryByNode = useStudyStore((s) => s.masteryByNode);
  const wrongCountByNode = useStudyStore((s) => s.wrongCountByNode);
  const examResults = useStudyStore((s) => s.examResults);
  const exportBackupJson = useStudyStore((s) => s.exportBackupJson);
  const importBackupJson = useStudyStore((s) => s.importBackupJson);
  const resetAllProgress = useStudyStore((s) => s.resetAllProgress);

  const [examMenuOpen, setExamMenuOpen] = useState(false);
  const [backupOpen, setBackupOpen] = useState(false);
  const [importText, setImportText] = useState('');
  const [backupMessage, setBackupMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const isDark = theme === 'dark';

  // Bridge ZoneBackdropNode's 'exam-3kyu-1' trigger to EXAM_3KYU.id ('exam-3kyu-full')
  useEffect(() => {
    if (activeExamId === 'exam-3kyu-1') {
      setActiveExamId(EXAM_3KYU.id);
    }
  }, [activeExamId, setActiveExamId]);

  const allExams = useMemo(() => [EXAM_3KYU, ...EXAM_2KYU_LIST], []);

  const totalNodes = ALL_TOPIC_NODES.length || 38;
  const masteredCount = useMemo(
    () =>
      ALL_TOPIC_NODES.filter((n) => masteryByNode[n.id] === 'mastered').length,
    [masteryByNode],
  );
  const progressPct = Math.round((masteredCount / totalNodes) * 100);

  const weakNodeCount = useMemo(
    () => Object.values(wrongCountByNode).filter((v) => v > 0).length,
    [wrongCountByNode],
  );

  const handleDownloadJson = () => {
    const json = exportBackupJson();
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `boki-map-2d-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupMessage({ ok: true, text: '学習データのJSONバックアップをダウンロードしました。' });
  };

  const handleImportText = () => {
    if (!importText.trim()) {
      setBackupMessage({ ok: false, text: 'JSONテキストを入力またはファイルを選択してください。' });
      return;
    }
    const res = importBackupJson(importText);
    if (res.ok) {
      setBackupMessage({ ok: true, text: '学習データを復元しました！' });
      setImportText('');
    } else {
      setBackupMessage({ ok: false, text: res.error ?? '復元に失敗しました。' });
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const res = importBackupJson(content);
      if (res.ok) {
        setBackupMessage({ ok: true, text: `「${file.name}」から学習データを復元しました！` });
      } else {
        setBackupMessage({ ok: false, text: res.error ?? 'ファイルの読み込みに失敗しました。' });
      }
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  return (
    <div
      className={`h-screen w-screen flex flex-col overflow-hidden ${
        isDark ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'
      }`}
    >
      {/* Top Header Bar */}
      <header
        className={`shrink-0 z-20 border-b px-3 py-2 flex flex-wrap items-center justify-between gap-2 ${
          isDark
            ? 'bg-slate-900/95 border-slate-800 text-slate-100'
            : 'bg-white/95 border-slate-200 text-slate-900 shadow-xs'
        }`}
      >
        {/* Brand & Golden Path Progress */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center gap-2 shrink-0">
            <span className="w-8 h-8 rounded-xl bg-indigo-600 text-white font-black text-sm flex items-center justify-center shadow-xs">
              簿
            </span>
            <div className="leading-tight">
              <div className="text-sm font-black tracking-tight flex items-center gap-1.5">
                <span>BOKI-MAP 2D</span>
                <span className="hidden xl:inline text-[11px] font-semibold opacity-70">
                  ｜空間記憶でゼロから受かる日商簿記2級
                </span>
              </div>
            </div>
          </div>

          {/* Golden Path Progress Bar */}
          <div
            className={`hidden md:flex items-center gap-2 px-2.5 py-1 rounded-xl border text-xs ${
              isDark
                ? 'bg-slate-950/70 border-slate-800'
                : 'bg-slate-50 border-slate-200'
            }`}
            title="全38論点の習得進捗（ゴールデンパス）"
          >
            <Award className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <span className="font-mono-num font-bold">
              {masteredCount}/{totalNodes}
            </span>
            <div className="w-20 h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-indigo-500 to-emerald-500 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <span className="font-mono-num text-[11px] opacity-70">{progressPct}%</span>
          </div>
        </div>

        {/* Center/Right Controls */}
        <div className="flex flex-wrap items-center gap-1.5">
          {/* Exam Revision Mode Toggle */}
          <div
            className={`inline-flex items-center rounded-xl border p-0.5 text-[11px] font-bold ${
              isDark
                ? 'bg-slate-950 border-slate-800'
                : 'bg-slate-100 border-slate-200'
            }`}
            role="group"
            aria-label="試験改定モード切替"
          >
            {EXAM_MODES.map((m) => {
              const active = examMode === m.value;
              return (
                <button
                  key={m.value}
                  type="button"
                  onClick={() => setExamMode(m.value)}
                  className={`px-2 py-1 rounded-lg transition-colors cursor-pointer ${
                    active
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : isDark
                        ? 'text-slate-300 hover:text-white'
                        : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span className="hidden sm:inline">{m.label}</span>
                  <span className="sm:hidden">{m.short}</span>
                </button>
              );
            })}
          </div>

          {/* Golden Path Route Toggle */}
          <button
            type="button"
            onClick={() => setShowGoldenPath(!showGoldenPath)}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
              showGoldenPath
                ? 'bg-amber-500/15 border-amber-500/50 text-amber-600 dark:text-amber-300'
                : isDark
                  ? 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
            title="最短合格ゴールデンパス（GPS導線）を表示/非表示"
          >
            <Route className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">合格ルート</span>
          </button>

          {/* Weakness Heatmap Toggle */}
          <button
            type="button"
            onClick={() => setShowHeatmap(!showHeatmap)}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
              showHeatmap
                ? 'bg-rose-600 text-white border-rose-500 shadow-xs'
                : isDark
                  ? 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
            title="模試・演習でミスした論点をマップ上で赤く表示"
          >
            <Flame className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">弱点ヒートマップ</span>
            {weakNodeCount > 0 && (
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono-num ${
                  showHeatmap
                    ? 'bg-white/25 text-white'
                    : 'bg-rose-100 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300'
                }`}
              >
                {weakNodeCount}
              </span>
            )}
          </button>

          {/* Spatial Recall Quiz */}
          <button
            type="button"
            onClick={() => setSpatialQuizOpen(true)}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-bold cursor-pointer ${
              isDark
                ? 'bg-slate-900 border-slate-700 text-emerald-300 hover:bg-slate-800'
                : 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
            }`}
            title="マップ上の位置から論点を思い出す白地図クイズ"
          >
            <MapPin className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">白地図クイズ</span>
          </button>

          {/* CBT Mock Exam Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setExamMenuOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow-xs cursor-pointer"
            >
              <Trophy className="w-3.5 h-3.5" />
              <span>CBT模擬試験</span>
              {examResults.length > 0 && (
                <span className="px-1.5 rounded-full bg-white/20 text-[10px] font-mono-num">
                  {examResults.length}
                </span>
              )}
            </button>

            {examMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-30"
                  onClick={() => setExamMenuOpen(false)}
                />
                <div
                  className={`absolute right-0 mt-2 w-80 rounded-2xl border shadow-2xl z-40 overflow-hidden ${
                    isDark
                      ? 'bg-slate-900 border-slate-700 text-slate-100'
                      : 'bg-white border-slate-200 text-slate-900'
                  }`}
                >
                  <div
                    className={`px-3.5 py-2.5 border-b text-xs font-bold flex items-center justify-between ${
                      isDark ? 'border-slate-800 bg-slate-950/60' : 'border-slate-100 bg-slate-50'
                    }`}
                  >
                    <span>ZONE 7｜CBT本番模擬試験</span>
                    <span className="text-[11px] opacity-70">全{allExams.length}本</span>
                  </div>
                  <div className="p-2 space-y-1.5">
                    {allExams.map((ex) => {
                      const last = examResults.find((r) => r.examId === ex.id);
                      return (
                        <button
                          key={ex.id}
                          type="button"
                          onClick={() => {
                            setActiveExamId(ex.id);
                            setExamMenuOpen(false);
                          }}
                          className={`w-full text-left p-2.5 rounded-xl border transition-colors cursor-pointer ${
                            isDark
                              ? 'border-slate-800 hover:bg-slate-800'
                              : 'border-slate-200 hover:bg-rose-50/60'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                                ex.level === '3級'
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-indigo-600 text-white'
                              }`}
                            >
                              日商簿記{ex.level}
                            </span>
                            <span className="text-[11px] font-mono-num opacity-70">
                              {ex.durationMinutes}分 / {ex.totalScore}点
                            </span>
                          </div>
                          <div className="text-xs font-bold mt-1">{ex.title}</div>
                          {ex.subtitle && (
                            <div className="text-[11px] opacity-70 mt-0.5 line-clamp-2">
                              {ex.subtitle}
                            </div>
                          )}
                          {last && (
                            <div className="mt-1.5 text-[11px] font-mono-num font-semibold text-amber-600 dark:text-amber-400">
                              前回: {last.score}/{last.totalScore}点（{last.passed ? '合格' : '不合格'}）
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Calculator & Scratchpad */}
          <button
            type="button"
            onClick={() => setCalculatorOpen(!calculatorOpen)}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-bold cursor-pointer ${
              calculatorOpen
                ? 'bg-indigo-600 text-white border-indigo-500'
                : isDark
                  ? 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
            title="簿記電卓（GT/M+/税抜等）"
          >
            <Calculator className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">電卓</span>
          </button>

          <button
            type="button"
            onClick={() => setScratchpadOpen(!scratchpadOpen)}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-bold cursor-pointer ${
              scratchpadOpen
                ? 'bg-indigo-600 text-white border-indigo-500'
                : isDark
                  ? 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
            title="下書きメモ・T勘定・ボックス図"
          >
            <NotebookPen className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">下書き</span>
          </button>

          {/* JSON Backup Modal Trigger */}
          <button
            type="button"
            onClick={() => {
              setBackupMessage(null);
              setBackupOpen(true);
            }}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-bold cursor-pointer ${
              isDark
                ? 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
            title="学習進捗・付箋のJSONバックアップ / 復元"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">保存</span>
          </button>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="テーマ切替"
            className={`p-1.5 rounded-xl border cursor-pointer ${
              isDark
                ? 'bg-slate-900 border-slate-700 text-amber-300 hover:bg-slate-800'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Main 2D Spatial Map Viewport */}
      <main className="flex-1 min-h-0 relative">
        <WorldMapCanvas nodes={ALL_TOPIC_NODES} />
      </main>

      {/* Interactive Overlays & Modals */}
      <StudyDrawerModal nodes={ALL_TOPIC_NODES} />
      <SpatialRecallQuiz nodes={ALL_TOPIC_NODES} />
      <CbtExamRunner exams={allExams} nodes={ALL_TOPIC_NODES} />
      <BokiCalculator />
      <ScratchpadDrawer />

      {/* JSON Backup / Restore Modal */}
      {backupOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div
            className={`w-full max-w-lg rounded-2xl border shadow-2xl overflow-hidden ${
              isDark
                ? 'bg-slate-900 border-slate-700 text-slate-100'
                : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <div
              className={`px-4 py-3 border-b flex items-center justify-between ${
                isDark ? 'border-slate-800' : 'border-slate-200'
              }`}
            >
              <h2 className="text-sm font-bold">学習データのバックアップ・復元 (JSON)</h2>
              <button
                type="button"
                onClick={() => setBackupOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-500/15 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-4 text-xs">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleDownloadJson}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  JSONをダウンロード
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border font-bold cursor-pointer ${
                    isDark
                      ? 'border-slate-700 hover:bg-slate-800'
                      : 'border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <Upload className="w-3.5 h-3.5" />
                  JSONファイルから復元
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block font-bold opacity-80">
                  または JSON テキストを貼り付けて復元:
                </label>
                <textarea
                  rows={5}
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                  placeholder='{"version":1,"data":{...}}'
                  className={`w-full rounded-xl border p-2.5 font-mono-num text-[11px] outline-none ${
                    isDark
                      ? 'bg-slate-950 border-slate-700 text-slate-100'
                      : 'bg-slate-50 border-slate-300 text-slate-900'
                  }`}
                />
                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    onClick={handleImportText}
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
                  >
                    貼り付けたJSONを復元
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm('すべての習得記録・模試履歴・付箋を初期化しますか？')) {
                        resetAllProgress();
                        setBackupMessage({ ok: true, text: '学習データを初期化しました。' });
                      }
                    }}
                    className="px-3 py-1.5 rounded-xl text-rose-600 hover:bg-rose-500/10 font-bold cursor-pointer"
                  >
                    全データ初期化
                  </button>
                </div>
              </div>

              {backupMessage && (
                <div
                  className={`p-2.5 rounded-xl font-semibold ${
                    backupMessage.ok
                      ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                      : 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
                  }`}
                >
                  {backupMessage.text}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Calculator,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  LogOut,
  NotebookPen,
  Plus,
  Send,
  Trash2,
} from 'lucide-react';
import type { CbtExamQuestion, CbtExamSpec, JournalLine } from '../../types/accounting';
import type { TopicNodeData } from '../../types/curriculum';
import { ACCOUNTS_MASTER } from '../../constants/accountsMaster';
import { useStudyStore } from '../../store/useStudyStore';
import {
  ExamResultHeatmap,
  formatJournalLines,
  type GradedCellResult,
  type GradedExamReport,
  type GradedQuestionResult,
} from './ExamResultHeatmap';

interface JournalAnswerDraft {
  debits: { account: string; amount: string }[];
  credits: { account: string; amount: string }[];
}

interface QuestionAnswerDraft {
  journal?: JournalAnswerDraft;
  choiceIndex?: number;
  numeric?: string;
  tableCells?: Record<string, string>;
}

interface FlattenedQuestion {
  globalIndex: number;
  sectionId: string;
  sectionTitle: string;
  sectionDescription: string;
  question: CbtExamQuestion;
}

const ELEMENT_GROUPS: { element: string; label: string }[] = [
  { element: 'asset', label: '資産' },
  { element: 'liability', label: '負債' },
  { element: 'equity', label: '純資産' },
  { element: 'expense', label: '費用' },
  { element: 'revenue', label: '収益' },
];

function createEmptyJournalDraft(): JournalAnswerDraft {
  return {
    debits: [{ account: '', amount: '' }],
    credits: [{ account: '', amount: '' }],
  };
}

function parseNumericValue(raw: string | undefined): number | null {
  if (!raw) return null;
  const cleaned = raw.replace(/,/g, '').replace(/\s+/g, '').trim();
  if (cleaned === '') return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

function normalizeJournalMap(lines: JournalLine[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const line of lines) {
    if (!line.account || !Number.isFinite(line.amount) || line.amount <= 0) continue;
    map.set(line.account, (map.get(line.account) ?? 0) + line.amount);
  }
  return map;
}

function journalsEqual(
  userDebits: JournalLine[],
  userCredits: JournalLine[],
  expectedDebits: JournalLine[],
  expectedCredits: JournalLine[],
): boolean {
  const uD = normalizeJournalMap(userDebits);
  const eD = normalizeJournalMap(expectedDebits);
  const uC = normalizeJournalMap(userCredits);
  const eC = normalizeJournalMap(expectedCredits);

  if (uD.size !== eD.size || uC.size !== eC.size) return false;
  for (const [acc, amt] of eD) {
    if (Math.abs((uD.get(acc) ?? 0) - amt) > 0.001) return false;
  }
  for (const [acc, amt] of eC) {
    if (Math.abs((uC.get(acc) ?? 0) - amt) > 0.001) return false;
  }
  return true;
}

function isQuestionAnswered(q: CbtExamQuestion, draft?: QuestionAnswerDraft): boolean {
  if (!draft) return false;
  if (q.kind === 'journal') {
    const j = draft.journal;
    if (!j) return false;
    const hasD = j.debits.some((d) => d.account && (parseNumericValue(d.amount) ?? 0) > 0);
    const hasC = j.credits.some((c) => c.account && (parseNumericValue(c.amount) ?? 0) > 0);
    return hasD && hasC;
  }
  if (q.kind === 'choice') {
    return typeof draft.choiceIndex === 'number';
  }
  if (q.kind === 'numeric') {
    return parseNumericValue(draft.numeric) !== null;
  }
  if (q.kind === 'table-fill' && q.tableRows) {
    const blanks = q.tableRows.flatMap((r) =>
      r.cells.filter((c) => c.kind === 'blank-num' || c.kind === 'blank-choice'),
    );
    if (blanks.length === 0) return true;
    return blanks.every((b) => {
      if (b.kind === 'blank-num') {
        return parseNumericValue(draft.tableCells?.[b.id]) !== null;
      }
      if (b.kind === 'blank-choice') {
        const val = draft.tableCells?.[b.id];
        return val !== undefined && val !== '';
      }
      return true;
    });
  }
  return false;
}

function formatTimer(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function CbtExamRunner({
  exams,
  nodes,
}: {
  exams: CbtExamSpec[];
  nodes: TopicNodeData[];
}) {
  const activeExamId = useStudyStore((s) => s.activeExamId);
  const setActiveExamId = useStudyStore((s) => s.setActiveExamId);
  const addExamResult = useStudyStore((s) => s.addExamResult);
  const calculatorOpen = useStudyStore((s) => s.calculatorOpen);
  const setCalculatorOpen = useStudyStore((s) => s.setCalculatorOpen);
  const scratchpadOpen = useStudyStore((s) => s.scratchpadOpen);
  const setScratchpadOpen = useStudyStore((s) => s.setScratchpadOpen);
  const examMode = useStudyStore((s) => s.examMode);
  const isDark = useStudyStore((s) => s.theme === 'dark');

  const exam = useMemo(
    () => (activeExamId ? exams.find((e) => e.id === activeExamId) ?? null : null),
    [activeExamId, exams],
  );

  const flatQuestions = useMemo<FlattenedQuestion[]>(() => {
    if (!exam) return [];
    const list: FlattenedQuestion[] = [];
    let idx = 0;
    for (const sec of exam.sections) {
      for (const q of sec.questions) {
        list.push({
          globalIndex: idx++,
          sectionId: sec.id,
          sectionTitle: sec.title,
          sectionDescription: sec.description,
          question: q,
        });
      }
    }
    return list;
  }, [exam]);

  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, QuestionAnswerDraft>>({});
  const [flagged, setFlagged] = useState<Record<string, boolean>>({});
  const [initializedExamId, setInitializedExamId] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [submittedReport, setSubmittedReport] = useState<GradedExamReport | null>(null);

  const resetExamSession = useCallback((targetExam: CbtExamSpec | null) => {
    setCurrentIdx(0);
    setAnswers({});
    setFlagged({});
    setConfirmSubmitOpen(false);
    setSubmittedReport(null);
    setSecondsLeft(targetExam ? targetExam.durationMinutes * 60 : 0);
    setInitializedExamId(targetExam ? targetExam.id : null);
  }, []);

  useEffect(() => {
    resetExamSession(exam);
  }, [exam, resetExamSession]);

  const gradeAndSubmit = useCallback(() => {
    if (!exam || submittedReport) return;

    const sectionScoreMap = new Map<string, number>();
    for (const sec of exam.sections) {
      sectionScoreMap.set(sec.id, 0);
    }

    const missedSet = new Set<string>();
    const questionResults: GradedQuestionResult[] = [];
    let totalEarned = 0;

    for (const item of flatQuestions) {
      const q = item.question;
      const draft = answers[q.id];
      let earned = 0;
      let userDisplay = '未解答';
      let expectedDisplay = '';
      let cellResults: GradedCellResult[] | undefined;

      if (q.kind === 'journal' && q.journalAnswer) {
        const userD: JournalLine[] = (draft?.journal?.debits ?? []).map((d) => ({
          account: d.account,
          amount: parseNumericValue(d.amount) ?? 0,
        }));
        const userC: JournalLine[] = (draft?.journal?.credits ?? []).map((c) => ({
          account: c.account,
          amount: parseNumericValue(c.amount) ?? 0,
        }));
        const ok = journalsEqual(
          userD,
          userC,
          q.journalAnswer.debits,
          q.journalAnswer.credits,
        );
        earned = ok ? q.points : 0;
        userDisplay = formatJournalLines(userD, userC);
        expectedDisplay = formatJournalLines(q.journalAnswer.debits, q.journalAnswer.credits);
        if (!ok) missedSet.add(q.nodeId);
      } else if (q.kind === 'choice' && q.choices && typeof q.correctChoiceIndex === 'number') {
        const userIdx = draft?.choiceIndex;
        const ok = userIdx === q.correctChoiceIndex;
        earned = ok ? q.points : 0;
        userDisplay =
          typeof userIdx === 'number' ? q.choices[userIdx] ?? '未解答' : '未解答';
        expectedDisplay = q.choices[q.correctChoiceIndex] ?? '';
        if (!ok) missedSet.add(q.nodeId);
      } else if (q.kind === 'numeric' && typeof q.numericAnswer === 'number') {
        const userVal = parseNumericValue(draft?.numeric);
        const ok = userVal !== null && Math.abs(userVal - q.numericAnswer) < 0.001;
        earned = ok ? q.points : 0;
        userDisplay =
          userVal !== null ? `${userVal.toLocaleString()}${q.unit ?? ''}` : '未解答';
        expectedDisplay = `${q.numericAnswer.toLocaleString()}${q.unit ?? ''}`;
        if (!ok) missedSet.add(q.nodeId);
      } else if (q.kind === 'table-fill' && q.tableRows) {
        cellResults = [];
        for (const row of q.tableRows) {
          const textHint = row.cells
            .filter((c): c is { kind: 'text'; value: string } => c.kind === 'text')
            .map((c) => c.value)
            .join(' / ');
          const rowLabel = textHint ? `${row.label}（${textHint}）` : row.label;

          for (const cell of row.cells) {
            if (cell.kind === 'blank-num') {
              const userVal = parseNumericValue(draft?.tableCells?.[cell.id]);
              const ok = userVal !== null && Math.abs(userVal - cell.answer) < 0.001;
              const cellEarned = ok ? cell.points : 0;
              earned += cellEarned;
              if (!ok) missedSet.add(cell.nodeId);
              cellResults.push({
                cellId: cell.id,
                rowLabel,
                nodeId: cell.nodeId,
                points: cell.points,
                earnedPoints: cellEarned,
                isCorrect: ok,
                userDisplay: userVal !== null ? userVal.toLocaleString() : '未入力',
                expectedDisplay: cell.answer.toLocaleString(),
              });
            } else if (cell.kind === 'blank-choice') {
              const rawIdx = draft?.tableCells?.[cell.id];
              const parsedIdx = rawIdx !== undefined && rawIdx !== '' ? Number(rawIdx) : null;
              const ok = parsedIdx !== null && parsedIdx === cell.answerIndex;
              const cellEarned = ok ? cell.points : 0;
              earned += cellEarned;
              if (!ok) missedSet.add(cell.nodeId);
              cellResults.push({
                cellId: cell.id,
                rowLabel,
                nodeId: cell.nodeId,
                points: cell.points,
                earnedPoints: cellEarned,
                isCorrect: ok,
                userDisplay:
                  parsedIdx !== null ? cell.options[parsedIdx] ?? '未選択' : '未選択',
                expectedDisplay: cell.options[cell.answerIndex] ?? '',
              });
            }
          }
        }
        userDisplay = `${cellResults.filter((c) => c.isCorrect).length}/${cellResults.length} 箇所正解`;
        expectedDisplay = `${q.points}点満点`;
      }

      totalEarned += earned;
      sectionScoreMap.set(
        item.sectionId,
        (sectionScoreMap.get(item.sectionId) ?? 0) + earned,
      );

      questionResults.push({
        question: q,
        sectionId: item.sectionId,
        sectionTitle: item.sectionTitle,
        globalIndex: item.globalIndex,
        earnedPoints: earned,
        maxPoints: q.points,
        isFullyCorrect: earned === q.points,
        userDisplay,
        expectedDisplay,
        cellResults,
      });
    }

    const sectionScores = exam.sections.map((sec) => ({
      id: sec.id,
      title: sec.title,
      score: sectionScoreMap.get(sec.id) ?? 0,
      maxPoints: sec.maxPoints,
    }));

    const missedNodeIds = Array.from(missedSet);
    const passed = totalEarned >= exam.passingScore;
    const elapsedSeconds = Math.max(0, exam.durationMinutes * 60 - secondsLeft);

    addExamResult({
      examId: exam.id,
      examTitle: exam.title,
      level: exam.level,
      score: totalEarned,
      totalScore: exam.totalScore,
      passed,
      missedNodeIds,
      sectionScores: sectionScores.map(({ title, score, maxPoints }) => ({
        title,
        score,
        maxPoints,
      })),
    });

    setConfirmSubmitOpen(false);
    setSubmittedReport({
      examId: exam.id,
      examTitle: exam.title,
      level: exam.level,
      score: totalEarned,
      totalScore: exam.totalScore,
      passingScore: exam.passingScore,
      passed,
      elapsedSeconds,
      missedNodeIds,
      sectionScores,
      questionResults,
    });
  }, [exam, submittedReport, flatQuestions, answers, secondsLeft, addExamResult]);

  // Countdown timer (only runs once the active exam session is initialized)
  useEffect(() => {
    if (!exam || submittedReport || initializedExamId !== exam.id) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [exam, submittedReport, initializedExamId]);

  useEffect(() => {
    if (exam && !submittedReport && initializedExamId === exam.id && secondsLeft === 0) {
      gradeAndSubmit();
    }
  }, [exam, submittedReport, initializedExamId, secondsLeft, gradeAndSubmit]);

  if (!activeExamId || !exam) return null;

  if (submittedReport) {
    return (
      <ExamResultHeatmap
        report={submittedReport}
        exam={exam}
        nodes={nodes}
        onRetry={() => resetExamSession(exam)}
        onClose={() => {
          setSubmittedReport(null);
          setActiveExamId(null);
        }}
      />
    );
  }

  const currentItem = flatQuestions[currentIdx];
  if (!currentItem) return null;

  const q = currentItem.question;
  const currentDraft = answers[q.id];
  const journalDraft = currentDraft?.journal ?? createEmptyJournalDraft();

  const updateJournal = (updater: (prev: JournalAnswerDraft) => JournalAnswerDraft) => {
    setAnswers((prev) => {
      const existing = prev[q.id] ?? {};
      const base = existing.journal ?? createEmptyJournalDraft();
      return {
        ...prev,
        [q.id]: {
          ...existing,
          journal: updater(base),
        },
      };
    });
  };

  const updateTableCell = (cellId: string, value: string) => {
    setAnswers((prev) => {
      const existing = prev[q.id] ?? {};
      return {
        ...prev,
        [q.id]: {
          ...existing,
          tableCells: {
            ...(existing.tableCells ?? {}),
            [cellId]: value,
          },
        },
      };
    });
  };

  const unansweredCount = flatQuestions.filter(
    (item) => !isQuestionAnswered(item.question, answers[item.question.id]),
  ).length;

  const debitSum = journalDraft.debits.reduce(
    (acc, d) => acc + (parseNumericValue(d.amount) ?? 0),
    0,
  );
  const creditSum = journalDraft.credits.reduce(
    (acc, c) => acc + (parseNumericValue(c.amount) ?? 0),
    0,
  );
  const journalBalanced = debitSum > 0 && debitSum === creditSum;

  const displaySecondsLeft =
    initializedExamId === exam.id ? secondsLeft : exam.durationMinutes * 60;
  const timerUrgent = displaySecondsLeft <= 300;

  return (
    <div
      className={`fixed inset-0 z-30 flex flex-col overflow-hidden ${
        isDark ? 'bg-slate-950 text-slate-100' : 'bg-slate-100 text-slate-900'
      }`}
    >
      {/* Top CBT Header */}
      <header
        className={`shrink-0 border-b px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 ${
          isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-xs'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-xs font-bold px-2.5 py-1 rounded-md bg-rose-600 text-white shrink-0">
            {exam.level} CBT本番モード
          </span>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-bold truncate">{exam.title}</h1>
            {exam.examMode && exam.examMode !== 'both' && examMode !== 'both' && exam.examMode !== examMode && (
              <p className="text-[11px] text-amber-500 font-medium">
                ※現在の受験時期設定（{examMode === 'until-2027-03' ? '〜2027.3' : '2027.4〜'}）とは異なる基準向けの模試です
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Timer */}
          <div
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-mono-num text-sm font-bold ${
              timerUrgent
                ? 'bg-rose-500/15 border-rose-500/50 text-rose-500 animate-pulse'
                : isDark
                  ? 'bg-slate-800 border-slate-700 text-slate-100'
                  : 'bg-slate-100 border-slate-300 text-slate-800'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>{formatTimer(displaySecondsLeft)}</span>
          </div>

          {/* Quick Tools */}
          <button
            type="button"
            onClick={() => setCalculatorOpen(!calculatorOpen)}
            className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-lg border transition cursor-pointer ${
              calculatorOpen
                ? 'bg-indigo-600 border-indigo-500 text-white'
                : isDark
                  ? 'border-slate-700 hover:bg-slate-800 text-slate-200'
                  : 'border-slate-300 hover:bg-slate-100 text-slate-700'
            }`}
          >
            <Calculator className="w-4 h-4" />
            <span className="hidden sm:inline">電卓</span>
          </button>

          <button
            type="button"
            onClick={() => setScratchpadOpen(!scratchpadOpen)}
            className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-lg border transition cursor-pointer ${
              scratchpadOpen
                ? 'bg-indigo-600 border-indigo-500 text-white'
                : isDark
                  ? 'border-slate-700 hover:bg-slate-800 text-slate-200'
                  : 'border-slate-300 hover:bg-slate-100 text-slate-700'
            }`}
          >
            <NotebookPen className="w-4 h-4" />
            <span className="hidden sm:inline">計算用紙</span>
          </button>

          {/* Submit */}
          <button
            type="button"
            onClick={() => setConfirmSubmitOpen(true)}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white transition cursor-pointer"
          >
            <Send className="w-4 h-4" />
            試験終了・採点
          </button>

          {/* Exit */}
          <button
            type="button"
            onClick={() => setActiveExamId(null)}
            className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1.5 rounded-lg border transition cursor-pointer ${
              isDark
                ? 'border-slate-700 hover:bg-slate-800 text-slate-300'
                : 'border-slate-300 hover:bg-slate-100 text-slate-600'
            }`}
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden md:inline">中断</span>
          </button>
        </div>
      </header>

      {/* Question Navigator Strip */}
      <nav
        aria-label="問題ナビゲーター"
        className={`shrink-0 border-b px-4 py-2 overflow-x-auto flex items-center gap-3 ${
          isDark ? 'bg-slate-900/70 border-slate-800' : 'bg-slate-50 border-slate-200'
        }`}
      >
        {exam.sections.map((sec, sIdx) => {
          const secQuestions = flatQuestions.filter((fq) => fq.sectionId === sec.id);
          return (
            <div key={sec.id} className="flex items-center gap-1.5 shrink-0">
              <span className="text-[11px] font-bold opacity-65 mr-0.5">
                第{sIdx + 1}問:
              </span>
              {secQuestions.map((fq) => {
                const isActive = fq.globalIndex === currentIdx;
                const isDone = isQuestionAnswered(fq.question, answers[fq.question.id]);
                const isFlagged = !!flagged[fq.question.id];
                return (
                  <button
                    key={fq.question.id}
                    type="button"
                    onClick={() => setCurrentIdx(fq.globalIndex)}
                    className={`relative h-7 min-w-[30px] px-2 rounded-md text-xs font-mono-num font-bold border transition cursor-pointer flex items-center justify-center gap-1 ${
                      isActive
                        ? 'bg-indigo-600 border-indigo-500 text-white ring-2 ring-indigo-400/50'
                        : isDone
                          ? isDark
                            ? 'bg-emerald-950/60 border-emerald-700 text-emerald-300'
                            : 'bg-emerald-50 border-emerald-300 text-emerald-700'
                          : isDark
                            ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                            : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span>{fq.globalIndex + 1}</span>
                    {isFlagged && (
                      <Flag className="w-2.5 h-2.5 text-amber-400 fill-amber-400" />
                    )}
                  </button>
                );
              })}
            </div>
          );
        })}
      </nav>

      {/* Submit Confirmation Banner */}
      {confirmSubmitOpen && (
        <div
          className={`shrink-0 border-b px-4 py-3 flex flex-wrap items-center justify-between gap-3 ${
            isDark
              ? 'bg-amber-950/50 border-amber-700/60 text-amber-200'
              : 'bg-amber-50 border-amber-300 text-amber-950'
          }`}
        >
          <div className="flex items-center gap-2 text-xs sm:text-sm font-medium">
            <AlertCircle className="w-4 h-4 text-amber-500 shrink-0" />
            <span>
              {unansweredCount > 0
                ? `まだ未解答（または未入力欄あり）の問題が ${unansweredCount} 問あります。このまま採点してよろしいですか？`
                : '全問解答済みです。試験を終了して採点結果を表示しますか？'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setConfirmSubmitOpen(false)}
              className={`text-xs font-semibold px-3 py-1.5 rounded-lg border cursor-pointer ${
                isDark
                  ? 'border-slate-600 bg-slate-800 hover:bg-slate-700'
                  : 'border-slate-300 bg-white hover:bg-slate-100'
              }`}
            >
              試験に戻る
            </button>
            <button
              type="button"
              onClick={gradeAndSubmit}
              className="text-xs font-bold px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
            >
              確定して採点する
            </button>
          </div>
        </div>
      )}

      {/* Split View Body */}
      <main className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
        {/* Left Pane: Problem Statement & Reference Data */}
        <section
          className={`lg:col-span-5 border-b lg:border-b-0 lg:border-r overflow-y-auto p-4 sm:p-6 ${
            isDark ? 'bg-slate-900/40 border-slate-800' : 'bg-white border-slate-200'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <span className="text-xs font-bold text-indigo-500">
                {currentItem.sectionTitle}
              </span>
              <div className="text-[11px] opacity-65 mt-0.5">
                {currentItem.sectionDescription}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span
                className={`text-xs font-mono-num font-bold px-2.5 py-1 rounded-md ${
                  isDark ? 'bg-slate-800 text-slate-200' : 'bg-slate-100 text-slate-800'
                }`}
              >
                問題 {currentIdx + 1} / {flatQuestions.length}（配点 {q.points}点）
              </span>
              <button
                type="button"
                onClick={() =>
                  setFlagged((prev) => ({ ...prev, [q.id]: !prev[q.id] }))
                }
                className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-md border transition cursor-pointer ${
                  flagged[q.id]
                    ? 'bg-amber-500/20 border-amber-500 text-amber-500'
                    : isDark
                      ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                      : 'border-slate-300 text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Flag className="w-3.5 h-3.5" />
                あとで見直す
              </button>
            </div>
          </div>

          {q.examMode && q.examMode !== 'both' && (
            <div
              className={`mb-3 text-xs px-3 py-1.5 rounded-lg border font-medium ${
                q.examMode === 'from-2027-04'
                  ? isDark
                    ? 'bg-purple-950/40 border-purple-700/50 text-purple-300'
                    : 'bg-purple-50 border-purple-200 text-purple-800'
                  : isDark
                    ? 'bg-sky-950/40 border-sky-700/50 text-sky-300'
                    : 'bg-sky-50 border-sky-200 text-sky-800'
              }`}
            >
              {q.examMode === 'from-2027-04'
                ? '🆕 2027年4月以降 新試験範囲対応問題'
                : '📌 〜2027年3月 現行範囲対応問題'}
            </div>
          )}

          <div
            className={`rounded-xl border p-4 text-sm leading-relaxed whitespace-pre-line ${
              isDark
                ? 'bg-slate-900 border-slate-800 text-slate-100'
                : 'bg-slate-50 border-slate-200 text-slate-800'
            }`}
          >
            {q.prompt}
          </div>

          <div className="mt-4 text-xs opacity-65 flex items-center justify-between">
            <span>※画面上部の「電卓」「計算用紙」をいつでも開いて計算できます。</span>
          </div>
        </section>

        {/* Right Pane: Interactive Answer Input */}
        <section className="lg:col-span-7 overflow-y-auto p-4 sm:p-6 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold">解答入力エリア</h2>
              {isQuestionAnswered(q, currentDraft) && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-500">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  入力済み
                </span>
              )}
            </div>

            {/* JOURNAL INPUT */}
            {q.kind === 'journal' && (
              <div
                className={`rounded-xl border p-4 space-y-4 ${
                  isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
                }`}
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Debits */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-blue-500">借方（左）</span>
                      <button
                        type="button"
                        onClick={() =>
                          updateJournal((prev) => ({
                            ...prev,
                            debits: [...prev.debits, { account: '', amount: '' }],
                          }))
                        }
                        className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-500 hover:underline cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        行追加
                      </button>
                    </div>
                    {journalDraft.debits.map((row, idx) => (
                      <div key={`d-${idx}`} className="flex items-center gap-1.5">
                        <select
                          aria-label={`借方勘定科目 ${idx + 1}`}
                          value={row.account}
                          onChange={(e) =>
                            updateJournal((prev) => ({
                              ...prev,
                              debits: prev.debits.map((item, i) =>
                                i === idx ? { ...item, account: e.target.value } : item,
                              ),
                            }))
                          }
                          className={`flex-1 min-w-0 text-xs rounded-lg border px-2 py-2 ${
                            isDark
                              ? 'bg-slate-950 border-slate-700 text-slate-100'
                              : 'bg-slate-50 border-slate-300 text-slate-900'
                          }`}
                        >
                          <option value="">-- 勘定科目を選択 --</option>
                          {ELEMENT_GROUPS.map((grp) => (
                            <optgroup key={grp.element} label={`【${grp.label}】`}>
                              {ACCOUNTS_MASTER.filter((a) => a.element === grp.element).map(
                                (acc) => (
                                  <option key={acc.name} value={acc.name}>
                                    {acc.name}
                                  </option>
                                ),
                              )}
                            </optgroup>
                          ))}
                        </select>
                        <input
                          type="text"
                          inputMode="numeric"
                          placeholder="金額"
                          aria-label={`借方金額 ${idx + 1}`}
                          value={row.amount}
                          onChange={(e) =>
                            updateJournal((prev) => ({
                              ...prev,
                              debits: prev.debits.map((item, i) =>
                                i === idx ? { ...item, amount: e.target.value } : item,
                              ),
                            }))
                          }
                          className={`w-28 text-right font-mono-num text-xs rounded-lg border px-2.5 py-2 ${
                            isDark
                              ? 'bg-slate-950 border-slate-700 text-slate-100'
                              : 'bg-slate-50 border-slate-300 text-slate-900'
                          }`}
                        />
                        {journalDraft.debits.length > 1 && (
                          <button
                            type="button"
                            aria-label="借方行を削除"
                            onClick={() =>
                              updateJournal((prev) => ({
                                ...prev,
                                debits: prev.debits.filter((_, i) => i !== idx),
                              }))
                            }
                            className="p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Credits */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-rose-500">貸方（右）</span>
                      <button
                        type="button"
                        onClick={() =>
                          updateJournal((prev) => ({
                            ...prev,
                            credits: [...prev.credits, { account: '', amount: '' }],
                          }))
                        }
                        className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-500 hover:underline cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        行追加
                      </button>
                    </div>
                    {journalDraft.credits.map((row, idx) => (
                      <div key={`c-${idx}`} className="flex items-center gap-1.5">
                        <select
                          aria-label={`貸方勘定科目 ${idx + 1}`}
                          value={row.account}
                          onChange={(e) =>
                            updateJournal((prev) => ({
                              ...prev,
                              credits: prev.credits.map((item, i) =>
                                i === idx ? { ...item, account: e.target.value } : item,
                              ),
                            }))
                          }
                          className={`flex-1 min-w-0 text-xs rounded-lg border px-2 py-2 ${
                            isDark
                              ? 'bg-slate-950 border-slate-700 text-slate-100'
                              : 'bg-slate-50 border-slate-300 text-slate-900'
                          }`}
                        >
                          <option value="">-- 勘定科目を選択 --</option>
                          {ELEMENT_GROUPS.map((grp) => (
                            <optgroup key={grp.element} label={`【${grp.label}】`}>
                              {ACCOUNTS_MASTER.filter((a) => a.element === grp.element).map(
                                (acc) => (
                                  <option key={acc.name} value={acc.name}>
                                    {acc.name}
                                  </option>
                                ),
                              )}
                            </optgroup>
                          ))}
                        </select>
                        <input
                          type="text"
                          inputMode="numeric"
                          placeholder="金額"
                          aria-label={`貸方金額 ${idx + 1}`}
                          value={row.amount}
                          onChange={(e) =>
                            updateJournal((prev) => ({
                              ...prev,
                              credits: prev.credits.map((item, i) =>
                                i === idx ? { ...item, amount: e.target.value } : item,
                              ),
                            }))
                          }
                          className={`w-28 text-right font-mono-num text-xs rounded-lg border px-2.5 py-2 ${
                            isDark
                              ? 'bg-slate-950 border-slate-700 text-slate-100'
                              : 'bg-slate-50 border-slate-300 text-slate-900'
                          }`}
                        />
                        {journalDraft.credits.length > 1 && (
                          <button
                            type="button"
                            aria-label="貸方行を削除"
                            onClick={() =>
                              updateJournal((prev) => ({
                                ...prev,
                                credits: prev.credits.filter((_, i) => i !== idx),
                              }))
                            }
                            className="p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Live Balance Check */}
                <div
                  className={`rounded-lg px-3 py-2 text-xs flex flex-wrap items-center justify-between gap-2 border ${
                    journalBalanced
                      ? isDark
                        ? 'bg-emerald-950/30 border-emerald-700/50 text-emerald-300'
                        : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : isDark
                        ? 'bg-slate-950 border-slate-800 text-slate-300'
                        : 'bg-slate-50 border-slate-200 text-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-4 font-mono-num">
                    <span>借方合計: ¥{debitSum.toLocaleString()}</span>
                    <span>貸方合計: ¥{creditSum.toLocaleString()}</span>
                  </div>
                  <span className="font-bold">
                    {debitSum === 0 && creditSum === 0
                      ? '金額を入力してください'
                      : journalBalanced
                        ? '貸借一致 OK'
                        : `差額: ¥${Math.abs(debitSum - creditSum).toLocaleString()}`}
                  </span>
                </div>
              </div>
            )}

            {/* CHOICE INPUT */}
            {q.kind === 'choice' && q.choices && (
              <div className="space-y-2">
                {q.choices.map((choiceText, idx) => {
                  const selected = currentDraft?.choiceIndex === idx;
                  return (
                    <label
                      key={idx}
                      className={`flex items-center gap-3 p-3.5 rounded-xl border cursor-pointer transition ${
                        selected
                          ? 'bg-indigo-600/15 border-indigo-500 ring-1 ring-indigo-500'
                          : isDark
                            ? 'bg-slate-900 border-slate-800 hover:bg-slate-800/70'
                            : 'bg-white border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="radio"
                        name={`choice-${q.id}`}
                        checked={selected}
                        onChange={() =>
                          setAnswers((prev) => ({
                            ...prev,
                            [q.id]: { ...(prev[q.id] ?? {}), choiceIndex: idx },
                          }))
                        }
                        className="accent-indigo-600"
                      />
                      <span className="text-sm">{choiceText}</span>
                    </label>
                  );
                })}
              </div>
            )}

            {/* NUMERIC INPUT */}
            {q.kind === 'numeric' && (
              <div
                className={`rounded-xl border p-4 flex items-center gap-3 ${
                  isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
                }`}
              >
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="数値を入力（半角）"
                  value={currentDraft?.numeric ?? ''}
                  onChange={(e) =>
                    setAnswers((prev) => ({
                      ...prev,
                      [q.id]: { ...(prev[q.id] ?? {}), numeric: e.target.value },
                    }))
                  }
                  className={`flex-1 font-mono-num text-base rounded-lg border px-3 py-2 text-right ${
                    isDark
                      ? 'bg-slate-950 border-slate-700 text-slate-100'
                      : 'bg-slate-50 border-slate-300 text-slate-900'
                  }`}
                />
                {q.unit && <span className="text-sm font-bold">{q.unit}</span>}
              </div>
            )}

            {/* TABLE-FILL INPUT */}
            {q.kind === 'table-fill' && q.tableRows && (
              <div
                className={`rounded-xl border overflow-hidden ${
                  isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
                }`}
              >
                <div className="overflow-x-auto">
                  <table className="w-full text-xs sm:text-sm border-collapse">
                    <thead>
                      <tr
                        className={
                          isDark ? 'bg-slate-800 text-slate-200' : 'bg-slate-100 text-slate-800'
                        }
                      >
                        <th className="text-left px-3 py-2.5 border-b border-current/10 font-bold">
                          区分
                        </th>
                        {(q.tableColumns ?? []).map((col, cIdx) => (
                          <th
                            key={cIdx}
                            className="text-left px-3 py-2.5 border-b border-current/10 font-bold"
                          >
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {q.tableRows.map((row, rIdx) => (
                        <tr
                          key={rIdx}
                          className={
                            isDark
                              ? 'border-b border-slate-800/80 hover:bg-slate-800/40'
                              : 'border-b border-slate-200/80 hover:bg-slate-50'
                          }
                        >
                          <td className="px-3 py-2.5 font-semibold whitespace-nowrap">
                            {row.label}
                          </td>
                          {row.cells.map((cell, cellIdx) => {
                            if (cell.kind === 'text') {
                              return (
                                <td key={cellIdx} className="px-3 py-2.5">
                                  {cell.value}
                                </td>
                              );
                            }
                            if (cell.kind === 'blank-num') {
                              const val = currentDraft?.tableCells?.[cell.id] ?? '';
                              return (
                                <td key={cell.id} className="px-3 py-2">
                                  <div className="flex items-center gap-1.5">
                                    <input
                                      type="text"
                                      inputMode="numeric"
                                      placeholder="半角数字"
                                      aria-label={`${row.label} 入力`}
                                      value={val}
                                      onChange={(e) => updateTableCell(cell.id, e.target.value)}
                                      className={`w-36 sm:w-44 text-right font-mono-num text-sm rounded-lg border px-2.5 py-1.5 ${
                                        isDark
                                          ? 'bg-slate-950 border-slate-700 text-slate-100 focus:border-indigo-500'
                                          : 'bg-slate-50 border-slate-300 text-slate-900 focus:border-indigo-500'
                                      }`}
                                    />
                                    <span className="text-[11px] opacity-60 font-mono-num">
                                      ({cell.points}点)
                                    </span>
                                  </div>
                                </td>
                              );
                            }
                            if (cell.kind === 'blank-choice') {
                              const val = currentDraft?.tableCells?.[cell.id] ?? '';
                              return (
                                <td key={cell.id} className="px-3 py-2">
                                  <div className="flex items-center gap-1.5">
                                    <select
                                      aria-label={`${row.label} 選択`}
                                      value={val}
                                      onChange={(e) => updateTableCell(cell.id, e.target.value)}
                                      className={`min-w-[180px] text-xs sm:text-sm rounded-lg border px-2.5 py-1.5 ${
                                        isDark
                                          ? 'bg-slate-950 border-slate-700 text-slate-100'
                                          : 'bg-slate-50 border-slate-300 text-slate-900'
                                      }`}
                                    >
                                      <option value="">-- 選択してください --</option>
                                      {cell.options.map((opt, oIdx) => (
                                        <option key={oIdx} value={String(oIdx)}>
                                          {opt}
                                        </option>
                                      ))}
                                    </select>
                                    <span className="text-[11px] opacity-60 font-mono-num">
                                      ({cell.points}点)
                                    </span>
                                  </div>
                                </td>
                              );
                            }
                            return null;
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          {/* Bottom Navigation */}
          <div
            className={`pt-4 border-t flex items-center justify-between gap-3 ${
              isDark ? 'border-slate-800' : 'border-slate-200'
            }`}
          >
            <button
              type="button"
              disabled={currentIdx === 0}
              onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
              className={`inline-flex items-center gap-1.5 text-sm font-semibold px-4 py-2 rounded-lg border transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                isDark
                  ? 'border-slate-700 bg-slate-900 hover:bg-slate-800'
                  : 'border-slate-300 bg-white hover:bg-slate-100'
              }`}
            >
              <ChevronLeft className="w-4 h-4" />
              前の問題
            </button>

            <span className="text-xs opacity-70 font-mono-num">
              解答済み {flatQuestions.length - unansweredCount} / {flatQuestions.length} 問
            </span>

            {currentIdx < flatQuestions.length - 1 ? (
              <button
                type="button"
                onClick={() =>
                  setCurrentIdx((i) => Math.min(flatQuestions.length - 1, i + 1))
                }
                className="inline-flex items-center gap-1.5 text-sm font-bold px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white transition cursor-pointer"
              >
                次の問題
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmSubmitOpen(true)}
                className="inline-flex items-center gap-1.5 text-sm font-bold px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white transition cursor-pointer"
              >
                <Send className="w-4 h-4" />
                採点へ進む
              </button>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  ExamMode,
  NodeMasteryLevel,
  StickyNote,
  StickyNoteColor,
} from '../types/curriculum';

export interface ExamResultRecord {
  id: string;
  examId: string;
  examTitle: string;
  level: '3級' | '2級';
  score: number;
  totalScore: number;
  passed: boolean;
  takenAt: number;
  missedNodeIds: string[];
  sectionScores?: { title: string; score: number; maxPoints: number }[];
}

export interface StudyPersistedState {
  examMode: ExamMode;
  theme: 'light' | 'dark';
  showGoldenPath: boolean;
  showHeatmap: boolean;
  masteryByNode: Record<string, NodeMasteryLevel>;
  drillResults: Record<string, boolean>;
  wrongCountByNode: Record<string, number>;
  stickyNotes: StickyNote[];
  examResults: ExamResultRecord[];
}

export interface StudyState extends StudyPersistedState {
  selectedNodeId: string | null;
  activeExamId: string | null;
  spatialQuizOpen: boolean;
  calculatorOpen: boolean;
  scratchpadOpen: boolean;

  setExamMode: (mode: ExamMode) => void;
  setTheme: (theme: 'light' | 'dark') => void;
  toggleTheme: () => void;
  setShowGoldenPath: (show: boolean) => void;
  setShowHeatmap: (show: boolean) => void;
  setSelectedNodeId: (nodeId: string | null) => void;
  setActiveExamId: (examId: string | null) => void;
  setSpatialQuizOpen: (open: boolean) => void;
  setCalculatorOpen: (open: boolean) => void;
  setScratchpadOpen: (open: boolean) => void;

  setNodeMastery: (nodeId: string, level: NodeMasteryLevel) => void;
  recordDrillResult: (drillId: string, nodeId: string, isCorrect: boolean) => void;
  incrementWrongCount: (nodeId: string, delta?: number) => void;
  resetWrongCountForNode: (nodeId: string) => void;

  addStickyNote: (note: { x: number; y: number; text: string; color: StickyNoteColor }) => string;
  updateStickyNote: (id: string, patch: Partial<Pick<StickyNote, 'x' | 'y' | 'text' | 'color'>>) => void;
  deleteStickyNote: (id: string) => void;

  addExamResult: (record: Omit<ExamResultRecord, 'id' | 'takenAt'>) => void;
  exportBackupJson: () => string;
  importBackupJson: (json: string) => { ok: boolean; error?: string };
  resetAllProgress: () => void;
}

const DEFAULT_PERSISTED: StudyPersistedState = {
  examMode: 'both',
  theme: 'light',
  showGoldenPath: true,
  showHeatmap: false,
  masteryByNode: {},
  drillResults: {},
  wrongCountByNode: {},
  stickyNotes: [],
  examResults: [],
};

const MASTERY_RANK: Record<NodeMasteryLevel, number> = {
  unstarted: 0,
  ponchie: 1,
  lab: 2,
  mastered: 3,
};

export const useStudyStore = create<StudyState>()(
  persist(
    (set, get) => ({
      ...DEFAULT_PERSISTED,
      selectedNodeId: null,
      activeExamId: null,
      spatialQuizOpen: false,
      calculatorOpen: false,
      scratchpadOpen: false,

      setExamMode: (examMode) => set({ examMode }),
      setTheme: (theme) => set({ theme }),
      toggleTheme: () => set((s) => ({ theme: s.theme === 'light' ? 'dark' : 'light' })),
      setShowGoldenPath: (showGoldenPath) => set({ showGoldenPath }),
      setShowHeatmap: (showHeatmap) => set({ showHeatmap }),
      setSelectedNodeId: (selectedNodeId) => set({ selectedNodeId }),
      setActiveExamId: (activeExamId) => set({ activeExamId }),
      setSpatialQuizOpen: (spatialQuizOpen) => set({ spatialQuizOpen }),
      setCalculatorOpen: (calculatorOpen) => set({ calculatorOpen }),
      setScratchpadOpen: (scratchpadOpen) => set({ scratchpadOpen }),

      setNodeMastery: (nodeId, level) =>
        set((s) => {
          const current = s.masteryByNode[nodeId] ?? 'unstarted';
          if (MASTERY_RANK[level] < MASTERY_RANK[current] && level !== 'unstarted') {
            return s;
          }
          return {
            masteryByNode: { ...s.masteryByNode, [nodeId]: level },
          };
        }),

      recordDrillResult: (drillId, nodeId, isCorrect) =>
        set((s) => {
          const nextDrills = { ...s.drillResults, [drillId]: isCorrect };
          const nextWrong = { ...s.wrongCountByNode };
          if (!isCorrect) {
            nextWrong[nodeId] = (nextWrong[nodeId] ?? 0) + 1;
          }
          return {
            drillResults: nextDrills,
            wrongCountByNode: nextWrong,
          };
        }),

      incrementWrongCount: (nodeId, delta = 1) =>
        set((s) => ({
          wrongCountByNode: {
            ...s.wrongCountByNode,
            [nodeId]: (s.wrongCountByNode[nodeId] ?? 0) + delta,
          },
        })),

      resetWrongCountForNode: (nodeId) =>
        set((s) => {
          const next = { ...s.wrongCountByNode };
          delete next[nodeId];
          return { wrongCountByNode: next };
        }),

      addStickyNote: ({ x, y, text, color }) => {
        const id = `note-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        const newNote: StickyNote = {
          id,
          x,
          y,
          text,
          color,
          createdAt: Date.now(),
        };
        set((s) => ({ stickyNotes: [...s.stickyNotes, newNote] }));
        return id;
      },

      updateStickyNote: (id, patch) =>
        set((s) => ({
          stickyNotes: s.stickyNotes.map((n) => (n.id === id ? { ...n, ...patch } : n)),
        })),

      deleteStickyNote: (id) =>
        set((s) => ({
          stickyNotes: s.stickyNotes.filter((n) => n.id !== id),
        })),

      addExamResult: (record) =>
        set((s) => {
          const newRecord: ExamResultRecord = {
            ...record,
            id: `exam-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            takenAt: Date.now(),
          };
          const nextWrong = { ...s.wrongCountByNode };
          for (const nodeId of record.missedNodeIds) {
            nextWrong[nodeId] = (nextWrong[nodeId] ?? 0) + 1;
          }
          return {
            examResults: [newRecord, ...s.examResults],
            wrongCountByNode: nextWrong,
          };
        }),

      exportBackupJson: () => {
        const s = get();
        const payload: StudyPersistedState = {
          examMode: s.examMode,
          theme: s.theme,
          showGoldenPath: s.showGoldenPath,
          showHeatmap: s.showHeatmap,
          masteryByNode: s.masteryByNode,
          drillResults: s.drillResults,
          wrongCountByNode: s.wrongCountByNode,
          stickyNotes: s.stickyNotes,
          examResults: s.examResults,
        };
        return JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), data: payload }, null, 2);
      },

      importBackupJson: (json) => {
        try {
          const parsed = JSON.parse(json) as { version?: number; data?: Partial<StudyPersistedState> };
          const d = parsed?.data ?? (parsed as Partial<StudyPersistedState>);
          if (!d || typeof d !== 'object') {
            return { ok: false, error: 'JSONの構造が不正です。' };
          }
          set({
            examMode: d.examMode === 'until-2027-03' || d.examMode === 'from-2027-04' || d.examMode === 'both' ? d.examMode : get().examMode,
            theme: d.theme === 'dark' || d.theme === 'light' ? d.theme : get().theme,
            showGoldenPath: typeof d.showGoldenPath === 'boolean' ? d.showGoldenPath : get().showGoldenPath,
            showHeatmap: typeof d.showHeatmap === 'boolean' ? d.showHeatmap : get().showHeatmap,
            masteryByNode: d.masteryByNode && typeof d.masteryByNode === 'object' ? d.masteryByNode : {},
            drillResults: d.drillResults && typeof d.drillResults === 'object' ? d.drillResults : {},
            wrongCountByNode: d.wrongCountByNode && typeof d.wrongCountByNode === 'object' ? d.wrongCountByNode : {},
            stickyNotes: Array.isArray(d.stickyNotes) ? d.stickyNotes : [],
            examResults: Array.isArray(d.examResults) ? d.examResults : [],
          });
          return { ok: true };
        } catch (err) {
          return { ok: false, error: err instanceof Error ? err.message : 'JSONの解析に失敗しました。' };
        }
      },

      resetAllProgress: () =>
        set({
          ...DEFAULT_PERSISTED,
        }),
    }),
    {
      name: 'boki-map-2d-v1',
      partialize: (s): StudyPersistedState => ({
        examMode: s.examMode,
        theme: s.theme,
        showGoldenPath: s.showGoldenPath,
        showHeatmap: s.showHeatmap,
        masteryByNode: s.masteryByNode,
        drillResults: s.drillResults,
        wrongCountByNode: s.wrongCountByNode,
        stickyNotes: s.stickyNotes,
        examResults: s.examResults,
      }),
    },
  ),
);

import type { InteractiveLabSpec, JournalLine } from './accounting';

export type ExamMode = 'until-2027-03' | 'from-2027-04' | 'both';

export type FiveElement = 'asset' | 'liability' | 'equity' | 'expense' | 'revenue';

export type ZoneId = 'zone0' | 'zone1' | 'zone2' | 'zone3' | 'zone5' | 'zone6' | 'zone7';

export type StudyStepPhase = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type NodeMasteryLevel = 'unstarted' | 'ponchie' | 'lab' | 'mastered';

export type StickyNoteColor = 'yellow' | 'pink' | 'blue' | 'green';

export interface StickyNote {
  id: string;
  x: number;
  y: number;
  text: string;
  color: StickyNoteColor;
  createdAt: number;
}

export type PonchieSpec =
  | {
      kind: 'actor-flow';
      title: string;
      subtitle?: string;
      actors: { id: string; label: string; roleIcon: string; sub?: string }[];
      flows: {
        from: string;
        to: string;
        label: string;
        kind: 'goods' | 'money' | 'document' | 'journal';
        element?: FiveElement;
        journalHint?: string;
      }[];
      takeaway: string;
    }
  | {
      kind: 'timeline-cut';
      title: string;
      subtitle?: string;
      points: {
        id: string;
        dateLabel: string;
        eventTitle: string;
        detail: string;
        highlight?: boolean;
        journalPreview?: string;
      }[];
      spans?: { fromId: string; toId: string; label: string; element?: FiveElement }[];
      takeaway: string;
    }
  | {
      kind: 'area-box';
      title: string;
      subtitle?: string;
      xAxisLabel: string;
      yAxisLabel: string;
      boxes: {
        id: string;
        label: string;
        subLabel?: string;
        widthRatio: number;
        heightRatio: number;
        row: 0 | 1;
        col: 0 | 1;
        element?: FiveElement;
        highlightDiff?: boolean;
        formula?: string;
      }[];
      takeaway: string;
    }
  | {
      kind: 'balance-elevator';
      title: string;
      subtitle?: string;
      mode: 'scale' | 'pl-stairs';
      leftItems?: { label: string; element: FiveElement; amountText: string }[];
      rightItems?: { label: string; element: FiveElement; amountText: string }[];
      stairs?: { stepLabel: string; operation: string; color: string; isProfit?: boolean }[];
      takeaway: string;
    }
  | {
      kind: 'factory-slope';
      title: string;
      subtitle?: string;
      variant: 'schlatter' | 'pipeline-progress';
      fixedCostLabel?: string;
      variableRateLabel?: string;
      standardRateLabel?: string;
      varianceCallouts?: {
        label: string;
        formula: string;
        region: 'budget' | 'capacity' | 'efficiency';
      }[];
      stages?: { label: string; progressPct: number; note: string; isSpoilagePoint?: boolean }[];
      takeaway: string;
    }
  | {
      kind: 'hierarchy-block';
      title: string;
      subtitle?: string;
      blocks: {
        id: string;
        column: 'parent' | 'subsidiary' | 'eliminated' | 'consolidated';
        label: string;
        subLabel?: string;
        element?: FiveElement;
        heightUnits: number;
        badge?: string;
      }[];
      links?: { fromId: string; toId: string; label: string }[];
      takeaway: string;
    };

export interface ExamRevision2027Tag {
  status: 'unchanged' | 'deprecated-in-2027' | 'migrated-to-3kyu-2027' | 'revised-in-2027';
  badgeText?: string;
  detailNote?: string;
}

export interface StoryDialogueLine {
  speaker: string;
  avatar: string;
  text: string;
  highlightWord?: string;
}

export interface MiniDrillItem {
  id: string;
  prompt: string;
  kind: 'journal' | 'choice' | 'numeric';
  journalAnswer?: {
    debits: JournalLine[];
    credits: JournalLine[];
  };
  choices?: string[];
  correctChoiceIndex?: number;
  numericAnswer?: number;
  unit?: string;
  explanation: string;
  revisionNote?: string;
}

export type NodeLevel = '3級基礎' | '3級決算' | '2級商業' | '2級工業';

export interface RelatedEdgeDef {
  targetId: string;
  label: string;
  kind: 'prerequisite' | 'contrast' | 'closing' | 'flow';
}

export interface TopicNodeData {
  id: string;
  zoneId: ZoneId;
  stepPhase: StudyStepPhase;
  goldenOrder: number;
  level: NodeLevel;
  primaryElement: FiveElement;
  position: { x: number; y: number };
  landmarkIcon: string;
  title: string;
  catchphrase: string;
  importance: 'S' | 'A' | 'B';
  estimatedMinutes: number;
  examRevision2027: ExamRevision2027Tag;
  relatedEdges: RelatedEdgeDef[];
  storyIntro: StoryDialogueLine[];
  ponchie: PonchieSpec;
  secondaryPonchie?: PonchieSpec;
  coreSummaryPoints: string[];
  interactiveLab: InteractiveLabSpec;
  miniDrills: MiniDrillItem[];
}

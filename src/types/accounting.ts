import type { ExamMode, FiveElement } from './curriculum';

export interface AccountDef {
  name: string;
  element: FiveElement;
  category: string;
  isContra?: boolean;
  scope: '3kyu' | '2kyu-shobo' | '2kyu-kobo';
  revision2027?: 'unchanged' | 'legacy-only' | 'new-2027';
}

export interface JournalLine {
  account: string;
  amount: number;
}

export type InteractiveLabSpec =
  | {
      type: 'journal-pad';
      title: string;
      scenario: string;
      showFiveBoxLive?: boolean;
      tasks: {
        id: string;
        prompt: string;
        hintAccounts?: string[];
        answer: { debits: JournalLine[]; credits: JournalLine[] };
        explanation: string;
      }[];
    }
  | {
      type: 'five-box';
      title: string;
      scenario: string;
      initialBS: { assets: number; liabilities: number; equity: number };
      initialPL: { expenses: number; revenues: number };
      presets: {
        label: string;
        debits: JournalLine[];
        credits: JournalLine[];
        note: string;
      }[];
    }
  | {
      type: 't-account';
      title: string;
      scenario: string;
      journals: {
        date: string;
        description: string;
        debits: JournalLine[];
        credits: JournalLine[];
      }[];
      targetAccountName: string;
      element: FiveElement;
      rows: {
        side: 'debit' | 'credit';
        date: string;
        counterAccount: string;
        amount: number;
        isBlank?: boolean;
      }[];
      closingType?: 'balance-carry' | 'income-summary';
    }
  | {
      type: 'inventory-ledger';
      title: string;
      itemName: string;
      events: {
        date: string;
        kind: 'bop' | 'in' | 'out';
        qty: number;
        unitPrice?: number;
        note?: string;
      }[];
      allowMethodCompare: boolean;
      questionPrompt?: string;
      blankTarget?: {
        method: 'fifo' | 'moving-avg';
        metric: 'cogs' | 'ending-inventory';
        answer: number;
      };
    }
  | {
      type: 'worksheet-8col';
      title: string;
      scenario: string;
      adjustmentsNote: string[];
      rows: {
        account: string;
        element: FiveElement;
        tbDebit: number;
        tbCredit: number;
        adjDebit: number;
        adjCredit: number;
        plDebit: number;
        plCredit: number;
        bsDebit: number;
        bsCredit: number;
        editableCells?: (
          | 'adjDebit'
          | 'adjCredit'
          | 'plDebit'
          | 'plCredit'
          | 'bsDebit'
          | 'bsCredit'
        )[];
      }[];
      netIncome: number;
      netIncomeSide: 'profit' | 'loss';
    }
  | {
      type: 'financial-statement';
      title: string;
      variant: 'bs-pl' | 'ss' | 'cr';
      scenario: string;
      lines: {
        id: string;
        section: string;
        label: string;
        amount: number;
        indent?: 0 | 1 | 2;
        isTotal?: boolean;
        isContra?: boolean;
        isBlank?: boolean;
      }[];
      ssColumns?: string[];
      ssRows?: {
        label: string;
        values: number[];
        editableCols?: number[];
      }[];
    }
  | {
      type: 'bank-recon';
      title: string;
      companyInitial: number;
      bankInitial: number;
      items: {
        id: string;
        label: string;
        amount: number;
        side: 'company' | 'bank';
        sign: 1 | -1;
        journalRequired: boolean;
        explanation: string;
      }[];
      reconciledBalance: number;
    }
  | {
      type: 'fixed-asset-lease';
      title: string;
      mode: 'depreciation' | 'lease-compare';
      assetName: string;
      cost: number;
      residualRate: number;
      usefulLife: number;
      decliningRate?: number;
      leasePaymentAnnual?: number;
      leaseTermYears?: number;
      discountRatePct?: number;
      presentValue?: number;
      explanation: string;
    }
  | {
      type: 'consolidation';
      title: string;
      parentName: string;
      subName: string;
      ownershipPct: number;
      acquisitionYear: string;
      subEquityAtAcq: {
        capital: number;
        capitalSurplus: number;
        retainedEarnings: number;
      };
      investmentCost: number;
      goodwillYears: number;
      years: {
        yearLabel: string;
        subNetIncome: number;
        subDividend: number;
        internalSales?: number;
        unrealizedProfitEnding?: number;
        journalEntries: {
          label: string;
          debits: JournalLine[];
          credits: JournalLine[];
          isEditable?: boolean;
        }[];
      }[];
    }
  | {
      type: 'cost-variance-box';
      title: string;
      variant: 'inventory-loss' | 'process-costing' | 'std-variance';
      scenario: string;
      params: Record<string, number | string>;
      questions: {
        id: string;
        label: string;
        answer: number;
        unit?: string;
        explanation: string;
      }[];
    }
  | {
      type: 'schlatter';
      title: string;
      scenario: string;
      defaultFixedBudget: number;
      defaultVariableRate: number;
      defaultNormalCapacity: number;
      defaultActualHours: number;
      defaultStandardHours: number;
      defaultActualOverhead: number;
      analysisMode: '3-way' | '4-way';
      explanation: string;
    }
  | {
      type: 'industrial-cvp';
      title: string;
      variant: 'pipeline' | 'cvp';
      scenario: string;
      defaultUnitPrice?: number;
      defaultUnitVarCost?: number;
      defaultFixedCost?: number;
      defaultSalesQty?: number;
      pipelineNodes?: {
        id: string;
        label: string;
        beginBal: number;
        debitIn: number;
        creditOut: number;
        endBal: number;
      }[];
      targetMetrics?: {
        label: string;
        answer: number;
        unit: string;
      }[];
    };

export type CbtTableCell =
  | { kind: 'text'; value: string }
  | {
      kind: 'blank-num';
      id: string;
      answer: number;
      points: number;
      nodeId: string;
    }
  | {
      kind: 'blank-choice';
      id: string;
      options: string[];
      answerIndex: number;
      points: number;
      nodeId: string;
    };

export interface CbtExamQuestion {
  id: string;
  nodeId: string;
  kind: 'journal' | 'choice' | 'numeric' | 'table-fill';
  prompt: string;
  points: number;
  examMode?: ExamMode;
  journalAnswer?: {
    debits: JournalLine[];
    credits: JournalLine[];
  };
  choices?: string[];
  correctChoiceIndex?: number;
  numericAnswer?: number;
  unit?: string;
  tableColumns?: string[];
  tableRows?: {
    label: string;
    cells: CbtTableCell[];
  }[];
  explanation: string;
}

export interface CbtExamSection {
  id: string;
  title: string;
  description: string;
  maxPoints: number;
  questions: CbtExamQuestion[];
}

export interface CbtExamSpec {
  id: string;
  level: '3級' | '2級';
  title: string;
  subtitle?: string;
  durationMinutes: number;
  passingScore: number;
  totalScore: number;
  examMode?: ExamMode;
  sections: CbtExamSection[];
}

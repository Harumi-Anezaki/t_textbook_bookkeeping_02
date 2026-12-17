import type { FiveElement } from '../../types/curriculum';
import type { JournalLine } from '../../types/accounting';
import { ACCOUNTS_MASTER, getAccountDef } from '../../constants/accountsMaster';
import { useStudyStore } from '../../store/useStudyStore';

export const ELEMENT_META: Record<
  FiveElement,
  {
    label: string;
    shortLabel: string;
    hex: string;
    badgeCls: string;
    softBgCls: string;
    borderCls: string;
    textCls: string;
    barCls: string;
  }
> = {
  asset: {
    label: '資産',
    shortLabel: '資',
    hex: '#2563eb',
    badgeCls: 'bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800',
    softBgCls: 'bg-blue-50/80 dark:bg-blue-950/30',
    borderCls: 'border-blue-400 dark:border-blue-700',
    textCls: 'text-blue-700 dark:text-blue-300',
    barCls: 'bg-blue-600',
  },
  liability: {
    label: '負債',
    shortLabel: '負',
    hex: '#dc2626',
    badgeCls: 'bg-red-100 text-red-800 border-red-300 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800',
    softBgCls: 'bg-red-50/80 dark:bg-red-950/30',
    borderCls: 'border-red-400 dark:border-red-700',
    textCls: 'text-red-700 dark:text-red-300',
    barCls: 'bg-red-600',
  },
  equity: {
    label: '純資産',
    shortLabel: '純',
    hex: '#059669',
    badgeCls: 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
    softBgCls: 'bg-emerald-50/80 dark:bg-emerald-950/30',
    borderCls: 'border-emerald-400 dark:border-emerald-700',
    textCls: 'text-emerald-700 dark:text-emerald-300',
    barCls: 'bg-emerald-600',
  },
  expense: {
    label: '費用',
    shortLabel: '費',
    hex: '#ea580c',
    badgeCls: 'bg-orange-100 text-orange-800 border-orange-300 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800',
    softBgCls: 'bg-orange-50/80 dark:bg-orange-950/30',
    borderCls: 'border-orange-400 dark:border-orange-700',
    textCls: 'text-orange-700 dark:text-orange-300',
    barCls: 'bg-orange-600',
  },
  revenue: {
    label: '収益',
    shortLabel: '収',
    hex: '#7c3aed',
    badgeCls: 'bg-violet-100 text-violet-800 border-violet-300 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800',
    softBgCls: 'bg-violet-50/80 dark:bg-violet-950/30',
    borderCls: 'border-violet-400 dark:border-violet-700',
    textCls: 'text-violet-700 dark:text-violet-300',
    barCls: 'bg-violet-600',
  },
};

export const ELEMENT_ORDER: FiveElement[] = ['asset', 'liability', 'equity', 'expense', 'revenue'];

export const GROUPED_ACCOUNTS: Record<FiveElement, typeof ACCOUNTS_MASTER> = {
  asset: ACCOUNTS_MASTER.filter((a) => a.element === 'asset'),
  liability: ACCOUNTS_MASTER.filter((a) => a.element === 'liability'),
  equity: ACCOUNTS_MASTER.filter((a) => a.element === 'equity'),
  expense: ACCOUNTS_MASTER.filter((a) => a.element === 'expense'),
  revenue: ACCOUNTS_MASTER.filter((a) => a.element === 'revenue'),
};

export function formatYen(n: number): string {
  const rounded = Math.round(n);
  if (rounded < 0) {
    return `△${Math.abs(rounded).toLocaleString('ja-JP')}`;
  }
  return rounded.toLocaleString('ja-JP');
}

export function formatNumber(n: number, decimals = 0): string {
  if (!Number.isFinite(n)) return '0';
  return n.toLocaleString('ja-JP', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function parseNumericString(raw: string): number {
  const normalized = raw
    .replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .replace(/[,，\s円¥￥]/g, '')
    .replace(/^[△▲]/, '-');
  if (!normalized || normalized === '-') return NaN;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : NaN;
}

export function normalizeLines(lines: JournalLine[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const line of lines) {
    const acc = line.account.trim();
    const amt = Math.round(Number(line.amount) || 0);
    if (!acc || amt <= 0) continue;
    map.set(acc, (map.get(acc) ?? 0) + amt);
  }
  return map;
}

export function mapsEqual(a: Map<string, number>, b: Map<string, number>): boolean {
  if (a.size !== b.size) return false;
  for (const [k, v] of a.entries()) {
    if (b.get(k) !== v) return false;
  }
  return true;
}

export function gradeJournal(
  userDebits: JournalLine[],
  userCredits: JournalLine[],
  ansDebits: JournalLine[],
  ansCredits: JournalLine[],
): { ok: boolean; reason?: string } {
  const uD = normalizeLines(userDebits);
  const uC = normalizeLines(userCredits);
  const aD = normalizeLines(ansDebits);
  const aC = normalizeLines(ansCredits);

  const sumUD = Array.from(uD.values()).reduce((s, v) => s + v, 0);
  const sumUC = Array.from(uC.values()).reduce((s, v) => s + v, 0);

  if (sumUD === 0 || sumUC === 0) {
    return { ok: false, reason: '借方・貸方の勘定科目と金額を入力してください。' };
  }
  if (sumUD !== sumUC) {
    return { ok: false, reason: `貸借が一致していません（借方 ${formatYen(sumUD)} ≠ 貸方 ${formatYen(sumUC)}）。` };
  }

  const debitOk = mapsEqual(uD, aD);
  const creditOk = mapsEqual(uC, aC);

  if (debitOk && creditOk) {
    return { ok: true };
  }
  if (!debitOk && !creditOk) {
    return { ok: false, reason: '借方・貸方の両方を見直してください。' };
  }
  if (!debitOk) {
    return { ok: false, reason: '貸方は正解です！借方の科目または金額を確認してください。' };
  }
  return { ok: false, reason: '借方は正解です！貸方の科目または金額を確認してください。' };
}

export function useIsDark(): boolean {
  return useStudyStore((s) => s.theme === 'dark');
}

export function getElementBadge(accountName: string): {
  element: FiveElement;
  label: string;
  badgeCls: string;
  isContra?: boolean;
} {
  const def = getAccountDef(accountName);
  const element: FiveElement = def?.element ?? 'asset';
  const meta = ELEMENT_META[element];
  return {
    element,
    label: meta.label,
    badgeCls: meta.badgeCls,
    isContra: def?.isContra,
  };
}

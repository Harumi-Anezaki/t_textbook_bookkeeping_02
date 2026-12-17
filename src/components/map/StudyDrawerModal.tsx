import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FlaskConical,
  Layers,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { MiniDrillItem, TopicNodeData } from '../../types/curriculum';
import type { JournalLine } from '../../types/accounting';
import { ACCOUNTS_MASTER } from '../../constants/accountsMaster';
import { GOLDEN_PATH_ORDER, MAP_ZONES } from '../../constants/mapZones';
import { useStudyStore } from '../../store/useStudyStore';
import { PonchieRenderer } from '../ponchie/PonchieRenderer';
import { InteractiveLabDispatcher } from '../tables/InteractiveLabDispatcher';

type DrawerTab = 'story' | 'ponchie' | 'lab' | 'drill';

interface DraftLine {
  account: string;
  amount: string;
}

function normalizeLines(lines: JournalLine[]): JournalLine[] {
  const acc = new Map<string, number>();
  for (const line of lines) {
    if (!line.account || line.amount <= 0) continue;
    acc.set(line.account, (acc.get(line.account) ?? 0) + line.amount);
  }
  return Array.from(acc.entries())
    .map(([account, amount]) => ({ account, amount }))
    .sort((a, b) => a.account.localeCompare(b.account));
}

function journalMatches(
  draftDebits: DraftLine[],
  draftCredits: DraftLine[],
  answer: { debits: JournalLine[]; credits: JournalLine[] },
): boolean {
  const userD = normalizeLines(
    draftDebits.map((l) => ({ account: l.account, amount: Number(l.amount) || 0 })),
  );
  const userC = normalizeLines(
    draftCredits.map((l) => ({ account: l.account, amount: Number(l.amount) || 0 })),
  );
  const ansD = normalizeLines(answer.debits);
  const ansC = normalizeLines(answer.credits);

  if (userD.length !== ansD.length || userC.length !== ansC.length) return false;
  return (
    userD.every((u, i) => u.account === ansD[i].account && u.amount === ansD[i].amount) &&
    userC.every((u, i) => u.account === ansC[i].account && u.amount === ansC[i].amount)
  );
}

function MiniDrillCard({
  drill,
  index,
  nodeId,
  isDark,
  alreadyPassed,
  onPass,
}: {
  drill: MiniDrillItem;
  index: number;
  nodeId: string;
  isDark: boolean;
  alreadyPassed?: boolean;
  onPass: (drillId: string, isCorrect: boolean) => void;
}) {
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const [numericInput, setNumericInput] = useState('');
  const [debits, setDebits] = useState<DraftLine[]>([{ account: '', amount: '' }]);
  const [credits, setCredits] = useState<DraftLine[]>([{ account: '', amount: '' }]);
  const [checked, setChecked] = useState<{ ok: boolean } | null>(null);

  const groupedAccounts = useMemo(() => {
    const groups: Record<string, string[]> = {
      asset: [],
      liability: [],
      equity: [],
      revenue: [],
      expense: [],
    };
    ACCOUNTS_MASTER.forEach((a) => {
      groups[a.element].push(a.name);
    });
    return groups;
  }, []);

  const handleGrade = () => {
    let ok = false;
    if (drill.kind === 'choice') {
      ok = selectedChoice !== null && selectedChoice === drill.correctChoiceIndex;
    } else if (drill.kind === 'numeric') {
      const parsed = Number(numericInput.replace(/,/g, '').trim());
      ok = numericInput.trim() !== '' && parsed === drill.numericAnswer;
    } else if (drill.kind === 'journal' && drill.journalAnswer) {
      ok = journalMatches(debits, credits, drill.journalAnswer);
    }
    setChecked({ ok });
    onPass(drill.id, ok);
  };

  const renderAccountSelect = (
    value: string,
    onChange: (val: string) => void,
  ) => (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={`flex-1 min-w-0 text-xs rounded-lg border px-2 py-1.5 ${
        isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-300 text-slate-900'
      }`}
    >
      <option value="">-- 勘定科目を選択 --</option>
      <optgroup label="資産 (青)">
        {groupedAccounts.asset.map((name) => (
          <option key={name} value={name}>{name}</option>
        ))}
      </optgroup>
      <optgroup label="負債 (赤)">
        {groupedAccounts.liability.map((name) => (
          <option key={name} value={name}>{name}</option>
        ))}
      </optgroup>
      <optgroup label="純資産 (緑)">
        {groupedAccounts.equity.map((name) => (
          <option key={name} value={name}>{name}</option>
        ))}
      </optgroup>
      <optgroup label="収益 (紫)">
        {groupedAccounts.revenue.map((name) => (
          <option key={name} value={name}>{name}</option>
        ))}
      </optgroup>
      <optgroup label="費用 (橙)">
        {groupedAccounts.expense.map((name) => (
          <option key={name} value={name}>{name}</option>
        ))}
      </optgroup>
    </select>
  );

  return (
    <div
      key={`${nodeId}-${drill.id}`}
      className={`rounded-2xl border p-4 space-y-3 ${
        isDark ? 'bg-slate-800/60 border-slate-700' : 'bg-slate-50 border-slate-200'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="font-bold text-sm">
          <span className="inline-block px-2 py-0.5 rounded bg-indigo-600 text-white text-xs mr-2">
            Q{index + 1}
          </span>
          {drill.prompt}
        </div>
        {alreadyPassed && (
          <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-500 shrink-0">
            <CheckCircle2 className="w-4 h-4" /> 正解済
          </span>
        )}
      </div>

      {drill.revisionNote && (
        <div
          className={`text-xs px-2.5 py-1.5 rounded-lg border ${
            isDark
              ? 'bg-amber-950/40 border-amber-700/60 text-amber-200'
              : 'bg-amber-50 border-amber-200 text-amber-900'
          }`}
        >
          📅 {drill.revisionNote}
        </div>
      )}

      {drill.kind === 'choice' && drill.choices && (
        <div className="space-y-1.5">
          {drill.choices.map((c, cIdx) => (
            <label
              key={cIdx}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-xl border text-xs cursor-pointer ${
                selectedChoice === cIdx
                  ? isDark
                    ? 'bg-indigo-950/60 border-indigo-400'
                    : 'bg-indigo-50 border-indigo-400'
                  : isDark
                    ? 'bg-slate-900/70 border-slate-700'
                    : 'bg-white border-slate-200'
              }`}
            >
              <input
                type="radio"
                name={`drill-${drill.id}`}
                checked={selectedChoice === cIdx}
                onChange={() => setSelectedChoice(cIdx)}
              />
              <span>{c}</span>
            </label>
          ))}
        </div>
      )}

      {drill.kind === 'numeric' && (
        <div className="flex items-center gap-2">
          <input
            type="number"
            value={numericInput}
            onChange={(e) => setNumericInput(e.target.value)}
            placeholder="半角数字で金額・数値を入力"
            className={`w-56 font-mono-num text-sm px-3 py-2 rounded-xl border ${
              isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-300'
            }`}
          />
          {drill.unit && <span className="text-sm font-bold">{drill.unit}</span>}
        </div>
      )}

      {drill.kind === 'journal' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {/* Debit side */}
          <div
            className={`rounded-xl border p-2.5 space-y-2 ${
              isDark ? 'bg-slate-900/60 border-slate-700' : 'bg-white border-slate-200'
            }`}
          >
            <div className="flex items-center justify-between text-xs font-bold text-blue-500">
              <span>借方（左）</span>
              <button
                type="button"
                onClick={() => setDebits((p) => [...p, { account: '', amount: '' }])}
                className="inline-flex items-center gap-0.5 text-[11px] hover:underline cursor-pointer"
              >
                <Plus className="w-3 h-3" /> 行追加
              </button>
            </div>
            {debits.map((row, rIdx) => (
              <div key={rIdx} className="flex items-center gap-1.5">
                {renderAccountSelect(row.account, (val) =>
                  setDebits((p) => p.map((x, i) => (i === rIdx ? { ...x, account: val } : x))),
                )}
                <input
                  type="number"
                  placeholder="金額"
                  value={row.amount}
                  onChange={(e) =>
                    setDebits((p) =>
                      p.map((x, i) => (i === rIdx ? { ...x, amount: e.target.value } : x)),
                    )
                  }
                  className={`w-24 font-mono-num text-right text-xs rounded-lg border px-2 py-1.5 ${
                    isDark ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'
                  }`}
                />
                {debits.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setDebits((p) => p.filter((_, i) => i !== rIdx))}
                    className="text-rose-500 p-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Credit side */}
          <div
            className={`rounded-xl border p-2.5 space-y-2 ${
              isDark ? 'bg-slate-900/60 border-slate-700' : 'bg-white border-slate-200'
            }`}
          >
            <div className="flex items-center justify-between text-xs font-bold text-rose-500">
              <span>貸方（右）</span>
              <button
                type="button"
                onClick={() => setCredits((p) => [...p, { account: '', amount: '' }])}
                className="inline-flex items-center gap-0.5 text-[11px] hover:underline cursor-pointer"
              >
                <Plus className="w-3 h-3" /> 行追加
              </button>
            </div>
            {credits.map((row, rIdx) => (
              <div key={rIdx} className="flex items-center gap-1.5">
                {renderAccountSelect(row.account, (val) =>
                  setCredits((p) => p.map((x, i) => (i === rIdx ? { ...x, account: val } : x))),
                )}
                <input
                  type="number"
                  placeholder="金額"
                  value={row.amount}
                  onChange={(e) =>
                    setCredits((p) =>
                      p.map((x, i) => (i === rIdx ? { ...x, amount: e.target.value } : x)),
                    )
                  }
                  className={`w-24 font-mono-num text-right text-xs rounded-lg border px-2 py-1.5 ${
                    isDark ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'
                  }`}
                />
                {credits.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setCredits((p) => p.filter((_, i) => i !== rIdx))}
                    className="text-rose-500 p-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={handleGrade}
          className="px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs cursor-pointer"
        >
          判定する
        </button>
        {checked && (
          <span
            className={`text-xs font-extrabold ${
              checked.ok ? 'text-emerald-500' : 'text-rose-500'
            }`}
          >
            {checked.ok ? '⭕ 正解！' : '❌ もう一度確認しよう'}
          </span>
        )}
      </div>

      {checked && (
        <div
          className={`rounded-xl border p-3 text-xs space-y-1.5 ${
            checked.ok
              ? isDark
                ? 'bg-emerald-950/35 border-emerald-700/60'
                : 'bg-emerald-50 border-emerald-200'
              : isDark
                ? 'bg-rose-950/35 border-rose-700/60'
                : 'bg-rose-50 border-rose-200'
          }`}
        >
          {drill.kind === 'journal' && drill.journalAnswer && (
            <div className="font-mono-num font-bold">
              正答仕訳: （借）
              {drill.journalAnswer.debits
                .map((d) => `${d.account} ${d.amount.toLocaleString()}`)
                .join('・')}{' '}
              ／（貸）
              {drill.journalAnswer.credits
                .map((c) => `${c.account} ${c.amount.toLocaleString()}`)
                .join('・')}
            </div>
          )}
          {drill.kind === 'numeric' && (
            <div className="font-mono-num font-bold">
              正答: {drill.numericAnswer?.toLocaleString()} {drill.unit ?? ''}
            </div>
          )}
          {drill.kind === 'choice' && drill.choices && drill.correctChoiceIndex !== undefined && (
            <div className="font-bold">
              正答: {drill.choices[drill.correctChoiceIndex]}
            </div>
          )}
          <p className="leading-relaxed opacity-90">{drill.explanation}</p>
        </div>
      )}
    </div>
  );
}

export function StudyDrawerModal({ nodes }: { nodes: TopicNodeData[] }) {
  const selectedNodeId = useStudyStore((s) => s.selectedNodeId);
  const setSelectedNodeId = useStudyStore((s) => s.setSelectedNodeId);
  const isDark = useStudyStore((s) => s.theme === 'dark');
  const examMode = useStudyStore((s) => s.examMode);
  const masteryByNode = useStudyStore((s) => s.masteryByNode);
  const setNodeMastery = useStudyStore((s) => s.setNodeMastery);
  const drillResults = useStudyStore((s) => s.drillResults);
  const recordDrillResult = useStudyStore((s) => s.recordDrillResult);

  const [tab, setTab] = useState<DrawerTab>('story');

  const node = useMemo(
    () => nodes.find((n) => n.id === selectedNodeId) ?? null,
    [nodes, selectedNodeId],
  );

  useEffect(() => {
    setTab('story');
  }, [selectedNodeId]);

  if (!node) return null;

  const zone = MAP_ZONES.find((z) => z.id === node.zoneId);
  const gpIdx = GOLDEN_PATH_ORDER.indexOf(node.id);
  const prevId = gpIdx > 0 ? GOLDEN_PATH_ORDER[gpIdx - 1] : null;
  const nextId =
    gpIdx >= 0 && gpIdx < GOLDEN_PATH_ORDER.length - 1
      ? GOLDEN_PATH_ORDER[gpIdx + 1]
      : null;

  const hasPrev = prevId && nodes.some((n) => n.id === prevId);
  const hasNext = nextId && nodes.some((n) => n.id === nextId);

  const handleOpenPonchie = () => {
    setTab('ponchie');
    setNodeMastery(node.id, 'ponchie');
  };

  const handleDrillRecord = (drillId: string, isCorrect: boolean) => {
    recordDrillResult(drillId, node.id, isCorrect);
    if (isCorrect) {
      const nextMap = { ...drillResults, [drillId]: true };
      const allPassed = node.miniDrills.every((d) => nextMap[d.id] === true);
      if (allPassed) {
        setNodeMastery(node.id, 'mastered');
      }
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-black/45 backdrop-blur-xs">
      <div
        className="flex-1 cursor-pointer"
        onClick={() => setSelectedNodeId(null)}
        aria-label="背景クリックで閉じる"
      />
      <aside
        className={`w-[82vw] max-w-5xl h-full flex flex-col border-l shadow-2xl overflow-hidden ${
          isDark
            ? 'bg-slate-950 border-slate-800 text-slate-100'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        {/* Top Breadcrumb & Golden Path Navigation */}
        <div
          className={`px-5 py-3 border-b flex flex-wrap items-center justify-between gap-3 ${
            isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-50 border-slate-200'
          }`}
        >
          <div className="flex items-center gap-2 text-xs flex-wrap">
            {zone && (
              <span
                className="px-2.5 py-1 rounded-full font-bold text-white"
                style={{ backgroundColor: zone.accentColor }}
              >
                {zone.icon} {zone.title.split('｜')[0]}
              </span>
            )}
            <span className="opacity-50">/</span>
            <span className="font-mono-num font-bold">
              Golden Path #{gpIdx >= 0 ? gpIdx + 1 : node.goldenOrder}
            </span>
            <span
              className={`px-2 py-0.5 rounded-full font-bold ${
                isDark ? 'bg-slate-800 text-indigo-300' : 'bg-indigo-100 text-indigo-800'
              }`}
            >
              習得度: {masteryByNode[node.id] ?? 'unstarted'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!hasPrev}
              onClick={() => prevId && setSelectedNodeId(prevId)}
              className="px-2.5 py-1 rounded-lg border text-xs font-semibold disabled:opacity-35 inline-flex items-center gap-1 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> 前の論点
            </button>
            <button
              type="button"
              disabled={!hasNext}
              onClick={() => nextId && setSelectedNodeId(nextId)}
              className="px-2.5 py-1 rounded-lg border text-xs font-semibold disabled:opacity-35 inline-flex items-center gap-1 cursor-pointer"
            >
              次の論点 <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setSelectedNodeId(null)}
              aria-label="閉じる"
              className="p-1.5 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Title Header */}
        <div className="px-6 pt-4 pb-3 border-b border-current/10">
          <div className="flex items-center gap-3">
            <span className="text-4xl leading-none">{node.landmarkIcon}</span>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono-num text-xs font-black px-2 py-0.5 rounded bg-slate-800 text-white">
                  {node.id}
                </span>
                <span className="text-xs font-bold opacity-75">{node.level}</span>
                <h2 className="text-xl font-extrabold">{node.title}</h2>
              </div>
              <p className={`text-sm mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                {node.catchphrase}
              </p>
            </div>
          </div>

          {/* 4-Tab Learning Cycle */}
          <div className="grid grid-cols-4 gap-2 mt-4">
            <button
              type="button"
              onClick={() => setTab('story')}
              className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition-colors cursor-pointer ${
                tab === 'story'
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : isDark
                    ? 'bg-slate-900 border-slate-700 text-slate-300'
                    : 'bg-slate-50 border-slate-200 text-slate-700'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" /> Step A: 30秒導入
            </button>
            <button
              type="button"
              onClick={handleOpenPonchie}
              className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition-colors cursor-pointer ${
                tab === 'ponchie'
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : isDark
                    ? 'bg-slate-900 border-slate-700 text-slate-300'
                    : 'bg-slate-50 border-slate-200 text-slate-700'
              }`}
            >
              <Layers className="w-3.5 h-3.5" /> Step B: 2Dポンチ絵
            </button>
            <button
              type="button"
              onClick={() => setTab('lab')}
              className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition-colors cursor-pointer ${
                tab === 'lab'
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : isDark
                    ? 'bg-slate-900 border-slate-700 text-slate-300'
                    : 'bg-slate-50 border-slate-200 text-slate-700'
              }`}
            >
              <FlaskConical className="w-3.5 h-3.5" /> Step C: 帳票ラボ
            </button>
            <button
              type="button"
              onClick={() => setTab('drill')}
              className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition-colors cursor-pointer ${
                tab === 'drill'
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : isDark
                    ? 'bg-slate-900 border-slate-700 text-slate-300'
                    : 'bg-slate-50 border-slate-200 text-slate-700'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" /> Step D: CBT演習 ({node.miniDrills.length})
            </button>
          </div>
        </div>

        {/* Main Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {tab === 'story' && (
            <div className="space-y-5">
              {node.examRevision2027.status !== 'unchanged' && (
                <div
                  className={`rounded-2xl border p-4 text-xs ${
                    isDark
                      ? 'bg-amber-950/40 border-amber-700 text-amber-100'
                      : 'bg-amber-50 border-amber-300 text-amber-950'
                  }`}
                >
                  <div className="font-bold text-sm mb-1">
                    📅 2027年4月 新試験範囲対応メモ（現在モード: {examMode}）
                  </div>
                  <p className="leading-relaxed">
                    {node.examRevision2027.detailNote ?? node.examRevision2027.badgeText}
                  </p>
                </div>
              )}

              <div className="space-y-3">
                <h3 className="font-bold text-sm opacity-80">💬 30秒ストーリー導入</h3>
                {node.storyIntro.map((line, i) => (
                  <div
                    key={i}
                    className={`flex items-start gap-3 rounded-2xl border p-3.5 ${
                      isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-full bg-indigo-500/15 flex items-center justify-center text-2xl shrink-0">
                      {line.avatar}
                    </div>
                    <div className="space-y-1">
                      <div className="font-bold text-xs text-indigo-500">{line.speaker}</div>
                      <p className="text-sm leading-relaxed">{line.text}</p>
                      {line.highlightWord && (
                        <span className="inline-block text-[11px] font-bold px-2 py-0.5 rounded bg-amber-400/25 text-amber-600 dark:text-amber-300">
                          キーワード: {line.highlightWord}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div
                className={`rounded-2xl border p-4 space-y-2 ${
                  isDark ? 'bg-slate-900 border-slate-800' : 'bg-indigo-50/50 border-indigo-200'
                }`}
              >
                <h3 className="font-bold text-sm">📌 合格の絶対ルール（要点まとめ）</h3>
                <ul className="space-y-1.5 text-sm">
                  {node.coreSummaryPoints.map((pt, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-indigo-500 font-bold">✓</span>
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleOpenPonchie}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm cursor-pointer"
                >
                  Step B: 2Dポンチ絵で直感理解する →
                </button>
              </div>
            </div>
          )}

          {tab === 'ponchie' && (
            <div className="space-y-5">
              <PonchieRenderer spec={node.ponchie} />
              {node.secondaryPonchie && (
                <div className="space-y-2">
                  <div className="text-xs font-bold text-indigo-500">
                    🔄 比較・2027年4月改定対応 ポンチ絵
                  </div>
                  <PonchieRenderer spec={node.secondaryPonchie} />
                </div>
              )}
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setTab('lab')}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm cursor-pointer"
                >
                  Step C: 動かせる帳票ラボへ →
                </button>
              </div>
            </div>
          )}

          {tab === 'lab' && (
            <div className="space-y-4">
              <InteractiveLabDispatcher
                spec={node.interactiveLab}
                nodeId={node.id}
                onComplete={() => setNodeMastery(node.id, 'lab')}
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setTab('drill')}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm cursor-pointer"
                >
                  Step D: CBTミニ演習へ →
                </button>
              </div>
            </div>
          )}

          {tab === 'drill' && (
            <div className="space-y-4">
              {node.miniDrills.map((drill, idx) => (
                <MiniDrillCard
                  key={drill.id}
                  drill={drill}
                  index={idx}
                  nodeId={node.id}
                  isDark={isDark}
                  alreadyPassed={drillResults[drill.id] === true}
                  onPass={handleDrillRecord}
                />
              ))}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}

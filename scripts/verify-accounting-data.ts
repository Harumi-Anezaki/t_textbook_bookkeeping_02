import { ALL_TOPIC_NODES, EXAM_3KYU, EXAM_2KYU_LIST } from '../src/data/index.ts';
import { ACCOUNTS_MASTER } from '../src/constants/accountsMaster.ts';
import { MAP_WIDTH, MAP_HEIGHT } from '../src/constants/mapZones.ts';
import type { JournalLine, CbtExamSpec } from '../src/types/accounting.ts';
import type { TopicNodeData } from '../src/types/curriculum.ts';

const accountSet = new Set(ACCOUNTS_MASTER.map((a) => a.name));
const errors: string[] = [];
const warnings: string[] = [];

function addError(msg: string) {
  errors.push(msg);
}

function validateJournal(
  context: string,
  debits: JournalLine[],
  credits: JournalLine[],
) {
  if (!debits || debits.length === 0) {
    addError(`${context}: debits が空です`);
    return;
  }
  if (!credits || credits.length === 0) {
    addError(`${context}: credits が空です`);
    return;
  }
  let debitSum = 0;
  let creditSum = 0;
  for (const d of debits) {
    if (!accountSet.has(d.account)) {
      addError(`${context}: 借方勘定科目「${d.account}」が ACCOUNTS_MASTER に存在しません`);
    }
    if (typeof d.amount !== 'number' || !Number.isFinite(d.amount) || d.amount <= 0) {
      addError(`${context}: 借方金額が不正です (${d.account}: ${d.amount})`);
    }
    debitSum += d.amount;
  }
  for (const c of credits) {
    if (!accountSet.has(c.account)) {
      addError(`${context}: 貸方勘定科目「${c.account}」が ACCOUNTS_MASTER に存在しません`);
    }
    if (typeof c.amount !== 'number' || !Number.isFinite(c.amount) || c.amount <= 0) {
      addError(`${context}: 貸方金額が不正です (${c.account}: ${c.amount})`);
    }
    creditSum += c.amount;
  }
  if (Math.abs(debitSum - creditSum) > 0.001 || debitSum <= 0) {
    addError(`${context}: 貸借不一致 (借方=${debitSum}, 貸方=${creditSum})`);
  }
}

function validateNode(node: TopicNodeData) {
  const ctx = `[${node.id} ${node.title}]`;
  if (!node.storyIntro || node.storyIntro.length < 2) {
    addError(`${ctx}: storyIntro は2行以上必要です (現在 ${node.storyIntro?.length ?? 0}行)`);
  }
  if (!node.ponchie || !node.ponchie.kind) {
    addError(`${ctx}: ponchie が未定義です`);
  }
  if (!node.coreSummaryPoints || node.coreSummaryPoints.length === 0) {
    addError(`${ctx}: coreSummaryPoints が空です`);
  }
  if (!node.interactiveLab || !node.interactiveLab.type) {
    addError(`${ctx}: interactiveLab が未定義です`);
  }
  if (!node.miniDrills || node.miniDrills.length < 3) {
    addError(`${ctx}: miniDrills は3問以上必要です (現在 ${node.miniDrills?.length ?? 0}問)`);
  }

  // Mini drills journal checks
  for (const drill of node.miniDrills ?? []) {
    if (drill.kind === 'journal') {
      if (!drill.journalAnswer) {
        addError(`${ctx} miniDrill(${drill.id}): journalAnswer が未定義です`);
      } else {
        validateJournal(
          `${ctx} miniDrill(${drill.id})`,
          drill.journalAnswer.debits,
          drill.journalAnswer.credits,
        );
      }
    }
  }

  // Interactive lab checks
  const lab = node.interactiveLab;
  if (lab) {
    if (lab.type === 'journal-pad') {
      for (const t of lab.tasks) {
        validateJournal(`${ctx} lab.journal-pad(${t.id})`, t.answer.debits, t.answer.credits);
      }
    } else if (lab.type === 'five-box') {
      const bsDiff = lab.initialBS.assets - (lab.initialBS.liabilities + lab.initialBS.equity);
      if (bsDiff !== 0) {
        addError(`${ctx} lab.five-box: 初期B/Sが貸借一致していません (資産=${lab.initialBS.assets}, 負債+純資産=${lab.initialBS.liabilities + lab.initialBS.equity})`);
      }
      for (const p of lab.presets) {
        validateJournal(`${ctx} lab.five-box(${p.label})`, p.debits, p.credits);
      }
    } else if (lab.type === 't-account') {
      for (const j of lab.journals) {
        validateJournal(`${ctx} lab.t-account(${j.date} ${j.description})`, j.debits, j.credits);
      }
    } else if (lab.type === 'consolidation') {
      for (const yr of lab.years) {
        for (const je of yr.journalEntries) {
          validateJournal(`${ctx} lab.consolidation(${yr.yearLabel} ${je.label})`, je.debits, je.credits);
        }
      }
    } else if (lab.type === 'worksheet-8col') {
      let tbD = 0;
      let tbC = 0;
      let adjD = 0;
      let adjC = 0;
      let plD = 0;
      let plC = 0;
      let bsD = 0;
      let bsC = 0;
      for (const r of lab.rows) {
        tbD += r.tbDebit;
        tbC += r.tbCredit;
        adjD += r.adjDebit;
        adjC += r.adjCredit;
        plD += r.plDebit;
        plC += r.plCredit;
        bsD += r.bsDebit;
        bsC += r.bsCredit;
        const leftNet = r.tbDebit - r.tbCredit + r.adjDebit - r.adjCredit;
        const rightNet = r.plDebit - r.plCredit + r.bsDebit - r.bsCredit;
        if (Math.abs(leftNet - rightNet) > 0.001) {
          addError(`${ctx} lab.worksheet-8col(${r.account}): 試算表+整理仕訳 と P/L+B/S の金額が不一致`);
        }
      }
      if (tbD !== tbC || tbD <= 0) {
        addError(`${ctx} lab.worksheet-8col: 残高試算表 貸借不一致 (借方=${tbD}, 貸方=${tbC})`);
      }
      if (adjD !== adjC) {
        addError(`${ctx} lab.worksheet-8col: 整理記入欄 貸借不一致 (借方=${adjD}, 貸方=${adjC})`);
      }
      if (lab.netIncomeSide === 'profit') {
        if (plC - plD !== lab.netIncome || bsD - bsC !== lab.netIncome) {
          addError(`${ctx} lab.worksheet-8col: 当期純利益 (${lab.netIncome}) が P/L差額(${plC - plD}) または B/S差額(${bsD - bsC}) と不一致`);
        }
      } else {
        if (plD - plC !== lab.netIncome || bsC - bsD !== lab.netIncome) {
          addError(`${ctx} lab.worksheet-8col: 当期純損失 (${lab.netIncome}) が P/L差額(${plD - plC}) または B/S差額(${bsC - bsD}) と不一致`);
        }
      }
    } else if (lab.type === 'financial-statement') {
      if (lab.variant === 'bs-pl') {
        const assetTotal = lab.lines.find((l) => l.isTotal && l.label.includes('資産合計'));
        const liabEqTotal = lab.lines.find((l) => l.isTotal && (l.label.includes('負債・純資産合計') || l.label.includes('負債純資産合計')));
        if (assetTotal && liabEqTotal && assetTotal.amount !== liabEqTotal.amount) {
          addError(`${ctx} lab.financial-statement: B/S貸借不一致 (資産合計=${assetTotal.amount}, 負債純資産合計=${liabEqTotal.amount})`);
        }
      }
    }
  }
}

function validateExam(exam: CbtExamSpec) {
  const ctx = `[Exam ${exam.id}: ${exam.title}]`;
  let sumSectionMax = 0;
  for (const sec of exam.sections) {
    sumSectionMax += sec.maxPoints;
    let qPoints = 0;
    for (const q of sec.questions) {
      qPoints += q.points;
      if (!/^N(0[1-9]|[12][0-9]|3[0-8])$/.test(q.nodeId)) {
        addError(`${ctx} q(${q.id}): 不正な nodeId (${q.nodeId})`);
      }
      if (q.kind === 'journal') {
        if (!q.journalAnswer) {
          addError(`${ctx} q(${q.id}): journalAnswer が未定義です`);
        } else {
          validateJournal(`${ctx} q(${q.id})`, q.journalAnswer.debits, q.journalAnswer.credits);
        }
      }
      if (q.kind === 'table-fill' && q.tableRows) {
        for (const r of q.tableRows) {
          for (const cell of r.cells) {
            if (cell.kind === 'blank-num' || cell.kind === 'blank-choice') {
              if (!/^N(0[1-9]|[12][0-9]|3[0-8])$/.test(cell.nodeId)) {
                addError(`${ctx} q(${q.id}) cell(${cell.id}): 不正な nodeId (${cell.nodeId})`);
              }
            }
          }
        }
      }
    }
    if (qPoints !== sec.maxPoints) {
      warnings.push(`${ctx} section(${sec.id}): 設問配点合計(${qPoints}) != maxPoints(${sec.maxPoints})`);
    }
  }
  if (sumSectionMax !== exam.totalScore) {
    addError(`${ctx}: セクション配点合計(${sumSectionMax}) != totalScore(${exam.totalScore})`);
  }
}

function main() {
  console.log('=== BOKI-MAP 2D 簿記データ・整合性検証 ===');
  console.log(`登録勘定科目数: ${ACCOUNTS_MASTER.length}`);
  console.log(`登録ノード数: ${ALL_TOPIC_NODES.length}`);

  // a) All 38 node IDs N01..N38 exist with zero duplicates
  const expectedIds = Array.from({ length: 38 }, (_, i) => `N${String(i + 1).padStart(2, '0')}`);
  const seenIds = new Set<string>();
  for (const node of ALL_TOPIC_NODES) {
    if (seenIds.has(node.id)) {
      addError(`ノードID重複: ${node.id}`);
    }
    seenIds.add(node.id);
  }
  const missingIds = expectedIds.filter((id) => !seenIds.has(id));
  if (missingIds.length > 0) {
    addError(`不足しているノードID (${missingIds.length}件): ${missingIds.join(', ')}`);
  }

  // b) 6000x4200 bounds & non-overlapping bounding boxes
  for (let i = 0; i < ALL_TOPIC_NODES.length; i++) {
    const a = ALL_TOPIC_NODES[i];
    if (a.position.x < 0 || a.position.x > MAP_WIDTH || a.position.y < 0 || a.position.y > MAP_HEIGHT) {
      addError(`ノード ${a.id} の座標がマップ範囲外です: (${a.position.x}, ${a.position.y})`);
    }
    for (let j = i + 1; j < ALL_TOPIC_NODES.length; j++) {
      const b = ALL_TOPIC_NODES[j];
      const dx = Math.abs(a.position.x - b.position.x);
      const dy = Math.abs(a.position.y - b.position.y);
      if (dx < 320 && dy < 240) {
        addError(`ノード座標重複: ${a.id}(${a.position.x},${a.position.y}) と ${b.id}(${b.position.x},${b.position.y}) (dx=${dx}, dy=${dy})`);
      }
    }
  }

  // c, d, e) Node content & lab accounting consistency
  for (const node of ALL_TOPIC_NODES) {
    validateNode(node);
  }

  // Exam checks
  const allExams: CbtExamSpec[] = [EXAM_3KYU, ...EXAM_2KYU_LIST];
  for (const exam of allExams) {
    validateExam(exam);
  }

  if (warnings.length > 0) {
    console.log(`\n[WARN] 警告 (${warnings.length}件):`);
    for (const w of warnings) console.log(`  - ${w}`);
  }

  if (errors.length > 0) {
    console.error(`\n[FAIL] 検証エラー (${errors.length}件):`);
    for (const e of errors) console.error(`  x ${e}`);
    process.exit(1);
  }

  console.log('\n[PASS] 全チェック合格！38ノード・座標重複ゼロ・仕訳貸借一致・勘定科目マスタ整合OK');
}

main();

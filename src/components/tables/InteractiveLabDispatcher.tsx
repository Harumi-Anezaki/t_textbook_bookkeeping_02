import type { InteractiveLabSpec } from '../../types/accounting';
import { InteractiveJournalPad } from './InteractiveJournalPad';
import { LinkedFiveBoxBSPL } from './LinkedFiveBoxBSPL';
import { TAccountLedgerStudio } from './TAccountLedgerStudio';
import { InventoryLedgerComparator } from './InventoryLedgerComparator';
import { Worksheet8ColumnGrid } from './Worksheet8ColumnGrid';
import { FinancialStatementSheet } from './FinancialStatementSheet';
import { BankReconciliationBoard } from './BankReconciliationBoard';
import { FixedAssetAndLeaseSchedule } from './FixedAssetAndLeaseSchedule';
import { ConsolidationLab } from './ConsolidationLab';
import { CostAndVarianceBoxBuilder } from './CostAndVarianceBoxBuilder';
import { InteractiveSchlatterDiagram } from './InteractiveSchlatterDiagram';
import { IndustrialPipelineAndCVP } from './IndustrialPipelineAndCVP';

export function InteractiveLabDispatcher({
  spec,
  nodeId,
  onComplete,
}: {
  spec: InteractiveLabSpec;
  nodeId: string;
  onComplete?: () => void;
}) {
  switch (spec.type) {
    case 'journal-pad':
      return <InteractiveJournalPad spec={spec} nodeId={nodeId} onComplete={onComplete} />;
    case 'five-box':
      return <LinkedFiveBoxBSPL spec={spec} nodeId={nodeId} onComplete={onComplete} />;
    case 't-account':
      return <TAccountLedgerStudio spec={spec} nodeId={nodeId} onComplete={onComplete} />;
    case 'inventory-ledger':
      return <InventoryLedgerComparator spec={spec} nodeId={nodeId} onComplete={onComplete} />;
    case 'worksheet-8col':
      return <Worksheet8ColumnGrid spec={spec} nodeId={nodeId} onComplete={onComplete} />;
    case 'financial-statement':
      return <FinancialStatementSheet spec={spec} nodeId={nodeId} onComplete={onComplete} />;
    case 'bank-recon':
      return <BankReconciliationBoard spec={spec} nodeId={nodeId} onComplete={onComplete} />;
    case 'fixed-asset-lease':
      return <FixedAssetAndLeaseSchedule spec={spec} nodeId={nodeId} onComplete={onComplete} />;
    case 'consolidation':
      return <ConsolidationLab spec={spec} nodeId={nodeId} onComplete={onComplete} />;
    case 'cost-variance-box':
      return <CostAndVarianceBoxBuilder spec={spec} nodeId={nodeId} onComplete={onComplete} />;
    case 'schlatter':
      return <InteractiveSchlatterDiagram spec={spec} nodeId={nodeId} onComplete={onComplete} />;
    case 'industrial-cvp':
      return <IndustrialPipelineAndCVP spec={spec} nodeId={nodeId} onComplete={onComplete} />;
  }
}

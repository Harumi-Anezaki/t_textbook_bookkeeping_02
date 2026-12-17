import type { PonchieSpec } from '../../types/curriculum';
import { ActorFlowSvg } from './ActorFlowSvg';
import { TimelineCutSvg } from './TimelineCutSvg';
import { AreaBoxSvg } from './AreaBoxSvg';
import { BalanceElevatorSvg } from './BalanceElevatorSvg';
import { FactorySlopeSvg } from './FactorySlopeSvg';
import { HierarchyBlockSvg } from './HierarchyBlockSvg';

export function PonchieRenderer({ spec }: { spec: PonchieSpec }) {
  switch (spec.kind) {
    case 'actor-flow':
      return <ActorFlowSvg spec={spec} />;
    case 'timeline-cut':
      return <TimelineCutSvg spec={spec} />;
    case 'area-box':
      return <AreaBoxSvg spec={spec} />;
    case 'balance-elevator':
      return <BalanceElevatorSvg spec={spec} />;
    case 'factory-slope':
      return <FactorySlopeSvg spec={spec} />;
    case 'hierarchy-block':
      return <HierarchyBlockSvg spec={spec} />;
  }
}

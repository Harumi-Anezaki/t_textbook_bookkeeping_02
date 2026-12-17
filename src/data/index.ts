import type { TopicNodeData } from '../types/curriculum';
import type { CbtExamSpec } from '../types/accounting';

import { ZONE0_CORE_NODES } from './zones/zone0_core';
import { ZONE1_3KYU_OPS_NODES } from './zones/zone1_3kyu_ops';
import { ZONE1_2KYU_ASSETS_NODES } from './zones/zone1_2kyu_assets';
import { ZONE2_2KYU_LIAB_EQ_NODES } from './zones/zone2_2kyu_liab_eq';
import { ZONE3_3KYU_CLOSING_NODES } from './zones/zone3_3kyu_closing';
import { ZONE5_2KYU_CONSOL_NODES } from './zones/zone5_2kyu_consol';
import { ZONE6_2KYU_KOBO1_NODES } from './zones/zone6_2kyu_kobo1';
import { ZONE6_2KYU_KOBO2_NODES } from './zones/zone6_2kyu_kobo2';

import { EXAM_3KYU as EXAM_3KYU_DATA } from './exams/exam_3kyu_full';
import { EXAM_2KYU_LIST as EXAM_2KYU_LIST_DATA } from './exams/exam_2kyu_full';

export const ALL_TOPIC_NODES: TopicNodeData[] = [
  ...ZONE0_CORE_NODES,
  ...ZONE1_3KYU_OPS_NODES,
  ...ZONE1_2KYU_ASSETS_NODES,
  ...ZONE2_2KYU_LIAB_EQ_NODES,
  ...ZONE3_3KYU_CLOSING_NODES,
  ...ZONE5_2KYU_CONSOL_NODES,
  ...ZONE6_2KYU_KOBO1_NODES,
  ...ZONE6_2KYU_KOBO2_NODES,
].sort((a, b) => a.goldenOrder - b.goldenOrder);

export const TOPIC_NODE_MAP: Record<string, TopicNodeData> = Object.fromEntries(
  ALL_TOPIC_NODES.map((n) => [n.id, n]),
);

export const EXAM_3KYU: CbtExamSpec = EXAM_3KYU_DATA;
export const EXAM_2KYU_LIST: CbtExamSpec[] = EXAM_2KYU_LIST_DATA;

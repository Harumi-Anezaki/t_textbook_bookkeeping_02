import type { ZoneId } from '../types/curriculum';

export const MAP_WIDTH = 6000;
export const MAP_HEIGHT = 4200;

export interface MapZoneDef {
  id: ZoneId;
  title: string;
  subtitle: string;
  icon: string;
  x: number;
  y: number;
  width: number;
  height: number;
  accentColor: string;
  bgTintLight: string;
  bgTintDark: string;
  borderColor: string;
}

export const MAP_ZONES: MapZoneDef[] = [
  {
    id: 'zone0',
    title: 'STEP 0｜簿記の地図＆5要素コア',
    subtitle: 'B/S・P/Lの全体像と借方・貸方の空間ルール',
    icon: '🧭',
    x: 100,
    y: 100,
    width: 1400,
    height: 800,
    accentColor: '#6366f1',
    bgTintLight: 'rgba(99, 102, 241, 0.06)',
    bgTintDark: 'rgba(99, 102, 241, 0.14)',
    borderColor: 'rgba(99, 102, 241, 0.35)',
  },
  {
    id: 'zone1',
    title: '資産・期中取引タウン（3級基礎〜2級商業資産）',
    subtitle: '現金・商品売買・手形/でんさい・固定資産・リース・有価証券',
    icon: '🏦',
    x: 1600,
    y: 100,
    width: 2500,
    height: 1800,
    accentColor: '#2563eb',
    bgTintLight: 'rgba(37, 99, 235, 0.05)',
    bgTintDark: 'rgba(37, 99, 235, 0.12)',
    borderColor: 'rgba(37, 99, 235, 0.35)',
  },
  {
    id: 'zone2',
    title: '負債・純資産・経過勘定＆資本エリア',
    subtitle: '借入金・税金・引当金・株式発行・剰余金配当・経過勘定',
    icon: '⚖️',
    x: 100,
    y: 1000,
    width: 1400,
    height: 1200,
    accentColor: '#dc2626',
    bgTintLight: 'rgba(220, 38, 38, 0.05)',
    bgTintDark: 'rgba(220, 38, 38, 0.12)',
    borderColor: 'rgba(220, 38, 38, 0.35)',
  },
  {
    id: 'zone3',
    title: '3級決算・精算表＆財務諸表タワー',
    subtitle: '試算表・決算整理（C/S・貸引・減価償却・経過勘定）・8桁精算表・B/S・P/L',
    icon: '🏛️',
    x: 4200,
    y: 100,
    width: 1700,
    height: 1800,
    accentColor: '#059669',
    bgTintLight: 'rgba(5, 150, 105, 0.05)',
    bgTintDark: 'rgba(5, 150, 105, 0.12)',
    borderColor: 'rgba(5, 150, 105, 0.35)',
  },
  {
    id: 'zone5',
    title: '2級本支店・連結会計・税効果ビル',
    subtitle: '本支店合併・資本連結・のれん・ダウン/アップストリーム・税効果会計',
    icon: '🏢',
    x: 4200,
    y: 2000,
    width: 1700,
    height: 1400,
    accentColor: '#7c3aed',
    bgTintLight: 'rgba(124, 58, 237, 0.05)',
    bgTintDark: 'rgba(124, 58, 237, 0.12)',
    borderColor: 'rgba(124, 58, 237, 0.35)',
  },
  {
    id: 'zone6',
    title: '2級工業簿記・原価計算ファクトリー',
    subtitle: '勘定連絡図・費目別・個別/部門別・総合原価・標準原価（シュラッター図）・CVP',
    icon: '🏭',
    x: 100,
    y: 2300,
    width: 4000,
    height: 1800,
    accentColor: '#d97706',
    bgTintLight: 'rgba(217, 119, 6, 0.05)',
    bgTintDark: 'rgba(217, 119, 6, 0.12)',
    borderColor: 'rgba(217, 119, 6, 0.35)',
  },
  {
    id: 'zone7',
    title: 'CBT模擬試験・弱点克服アリーナ',
    subtitle: '3級・2級 本番CBT模試＆2D弱点ヒートマップ連携',
    icon: '🎯',
    x: 4200,
    y: 3500,
    width: 1700,
    height: 600,
    accentColor: '#e11d48',
    bgTintLight: 'rgba(225, 29, 72, 0.05)',
    bgTintDark: 'rgba(225, 29, 72, 0.12)',
    borderColor: 'rgba(225, 29, 72, 0.35)',
  },
];

/**
 * 全38ノード（N01..N38）の 6000x4200 マップ上の確定座標。
 * 全ノード間の中心距離は横 >= 460px または 縦 >= 340px を確保（重複ゼロ保証）。
 *
 * Wave 2 コンテンツファイル対応表:
 * - zone0_core.ts        : N01, N02
 * - zone1_3kyu_ops.ts    : N03, N05, N06, N08, N11, N15, N16, N18
 * - zone3_3kyu_closing.ts: N21, N22, N23, N24, N25
 * - zone1_2kyu_assets.ts : N04, N07, N09, N10, N12, N13, N14
 * - zone2_2kyu_liab_eq.ts: N17, N19, N20
 * - zone5_2kyu_consol.ts : N26, N27, N28, N29
 * - zone6_2kyu_kobo1.ts  : N30, N31, N32, N33
 * - zone6_2kyu_kobo2.ts  : N34, N35, N36, N37, N38
 */
export const NODE_COORDINATES: Record<string, { x: number; y: number }> = {
  // zone0: Core
  N01: { x: 260, y: 340 },
  N02: { x: 820, y: 340 },

  // zone1: Assets & Commercial Ops (Row 1..3, dx=460, dy=380)
  N03: { x: 1760, y: 260 },
  N04: { x: 2220, y: 260 },
  N05: { x: 2680, y: 260 },
  N06: { x: 3140, y: 260 },

  N07: { x: 1760, y: 640 },
  N08: { x: 2220, y: 640 },
  N09: { x: 2680, y: 640 },
  N10: { x: 3140, y: 640 },

  N11: { x: 1760, y: 1020 },
  N12: { x: 2220, y: 1020 },
  N13: { x: 2680, y: 1020 },
  N14: { x: 3140, y: 1020 },

  // zone2: Liabilities, Equity, Taxes & Accruals (dx=500, dy=340)
  N15: { x: 240, y: 1140 },
  N16: { x: 740, y: 1140 },
  N17: { x: 240, y: 1480 },
  N18: { x: 740, y: 1480 },
  N19: { x: 240, y: 1820 },
  N20: { x: 740, y: 1820 },

  // zone3: 3-kyu Closing & Financial Statements (dx=500, dy=400)
  N21: { x: 4360, y: 280 },
  N22: { x: 4860, y: 280 },
  N23: { x: 5360, y: 280 },
  N24: { x: 4360, y: 680 },
  N25: { x: 4860, y: 680 },

  // zone5: 2-kyu Branch, Consolidation & Tax Effect (dx=600, dy=420)
  N26: { x: 4400, y: 2180 },
  N27: { x: 5000, y: 2180 },
  N28: { x: 4400, y: 2600 },
  N29: { x: 5000, y: 2600 },

  // zone6: 2-kyu Industrial Bookkeeping (dx=540, dy=440)
  N30: { x: 280, y: 2500 },
  N31: { x: 820, y: 2500 },
  N32: { x: 1360, y: 2500 },
  N33: { x: 1900, y: 2500 },
  N34: { x: 2440, y: 2500 },
  N35: { x: 280, y: 2940 },
  N36: { x: 820, y: 2940 },
  N37: { x: 1360, y: 2940 },
  N38: { x: 1900, y: 2940 },
};

/**
 * 最短合格ゴールデンパス（38ノード学習推奨順）
 * Step 0 Core -> Step 1 3級期中 -> Step 2 3級決算 -> Step 3 2級工業 -> Step 4 2級商業 -> Step 5 2級連結・本支店
 */
export const GOLDEN_PATH_ORDER: string[] = [
  // Step 0: Core
  'N01', 'N02',
  // Step 1: 3-kyu Ops
  'N03', 'N05', 'N06', 'N08', 'N09', 'N11', 'N15', 'N16', 'N18',
  // Step 2: 3-kyu Closing
  'N21', 'N22', 'N23', 'N24', 'N25',
  // Step 3: 2-kyu Kobo
  'N30', 'N31', 'N32', 'N33', 'N34', 'N35', 'N36', 'N37', 'N38',
  // Step 4: 2-kyu Shobo
  'N04', 'N07', 'N10', 'N12', 'N13', 'N14', 'N17', 'N19', 'N20',
  // Step 5: 2-kyu Consol & Branch
  'N26', 'N27', 'N28', 'N29',
];

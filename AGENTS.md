# AGENTS.md — BOKI-MAP 2D プロジェクト規約・構造地図

本ドキュメントは、AIコーディングエージェントおよび開発者が既存機能を壊さず一貫した実装・保守を行うための共通規約です。変更作業を始める前に必ず本ファイルおよび `docs/` 配下を確認してください。

---

## 1. Project Core（地図と絶対制約）

### プロジェクト概要
- **名称**：`boki-map-2d`（BOKI-MAP 2D｜空間記憶でゼロから受かる日商簿記2級）
- **種別**：ローカル完結型フロントエンド SPA Webアプリ（外部API通信なし・バックエンドDBなし）
- **技術スタック**：React 19 / TypeScript 5.7 / Vite 6 / Tailwind CSS v4 (`@tailwindcss/vite`) / Zustand 5 (`persist`) / `@xyflow/react` 12 / `lucide-react`

### ディレクトリ構成図
```text
.
├── AGENTS.md                 # AI・開発者共通のプロジェクト地図・実装規約（本ファイル）
├── README.md                 # 英語版 README（国際標準ルート）
├── README.ja.md              # 日本語版 README（正本）
├── README.zh-CN.md           # 簡体字中国語版 README
├── index.html                # HTMLエントリ（フォント変数・.font-mono-num 定義）
├── package.json              # スクリプト（dev / build / preview / verify:accounting）
├── tsconfig.json             # TypeScript strict 設定
├── vite.config.ts            # Vite + React + Tailwind v4 設定
├── 起動.bat                  # Windows通常起動（初回 install/build ＋ serve-dist 起動）
├── 開発モード起動.bat        # Windows開発起動（Vite dev server --open）
├── docs/
│   ├── SPEC.md               # 実装済み機能・データ構造・画面仕様
│   ├── DECISIONS.md          # 設計判断ログ・Non-Goals・技術的負債バックログ
│   └── VERIFY.md             # 変更後の必須検証コマンド＆スモークテスト手順
├── scripts/
│   ├── serve-dist.mjs        # dist/ 配信用ローカルHTTPサーバー（port 4173〜自動空き探索）
│   └── verify-accounting-data.ts # 全38ノード・座標重複・仕訳貸借・勘定科目マスタ整合性検証
└── src/
    ├── main.tsx              # Reactマウント＆グローバルCSS読込
    ├── App.tsx               # ヘッダー・モード切替・進捗バー・JSONバックアップ・全体レイアウト
    ├── index.css             # Tailwind v4 読込＆5要素CSSカスタムプロパティ
    ├── types/
    │   ├── curriculum.ts     # ゾーン・ノード・ポンチ絵6種・ミニ演習・2027改定タグ型
    │   └── accounting.ts     # 勘定科目・インタラクティブラボ12種・CBT模試スキーマ型
    ├── constants/
    │   ├── accountsMaster.ts # 全172勘定科目マスタ（5要素・控除科目・出題区分・2027改定属性）
    │   └── mapZones.ts       # 6000x4200 マップ寸法・7ゾーン定義・38ノード確定座標・ゴールデンパス順
    ├── data/
    │   ├── index.ts          # ALL_TOPIC_NODES / EXAM_3KYU / EXAM_2KYU_LIST 集約エントリ
    │   ├── zones/            # ゾーン別カリキュラムデータ（zone0〜zone6 計8ファイル・38ノード）
    │   └── exams/            # CBT模擬試験データ（3級1本・2級2本）
    ├── store/
    │   └── useStudyStore.ts  # Zustand 単一ストア（localStorage: 'boki-map-2d-v1' 永続化）
    └── components/
        ├── map/              # 2D空間マップ（WorldMapCanvas, TopicMapNode, ZoneBackdropNode, StickyNoteNode, StudyDrawerModal, SpatialRecallQuiz）
        ├── ponchie/          # 視覚スキーマSVG図解6種＋PonchieRenderer
        ├── tables/           # インタラクティブラボ12種＋InteractiveLabDispatcher＋AccountSelect/tableUtils
        ├── exam/             # CBT模試実行（CbtExamRunner）＆採点ヒートマップ（ExamResultHeatmap）
        └── tools/            # 簿記電卓（BokiCalculator）＆下書きドロワー（ScratchpadDrawer）
```

### 詳細ドキュメント参照先
- **機能・画面・データ仕様**：`docs/SPEC.md`
- **設計判断・Non-Goals・負債バックログ**：`docs/DECISIONS.md`
- **検証コマンド・スモーク手順**：`docs/VERIFY.md`

### 絶対制約（厳守）
1. **シークレット・個人パス直書き禁止**：APIキー・トークンおよびローカルPC固有の絶対パス（`<ドライブ>:\Users\<ユーザー名>\...` 等）をソースコード・ドキュメント・設定ファイルに一切記載しない。
2. **簿記データの会計整合性厳守**：教材ノード（`src/data/zones/*`）、模試（`src/data/exams/*`）、勘定科目マスタ（`src/constants/accountsMaster.ts`）、座標（`src/constants/mapZones.ts`）を編集した際は、必ず `npm.cmd run verify:accounting` を実行してエラー0件を確認する。
3. **永続化データの後方互換維持**：`localStorage` キー `'boki-map-2d-v1'` および JSONバックアップ形式（`version: 1`）のプロパティ名・型を破壊的に変更しない。
4. **公開クリーン維持**：リポジトリ内に `.agents/` フォルダや個人環境依存フックを作成しない。
5. **多言語README同期**：ユーザー可視の機能・UI・起動方法・設定変更時は `README.md` / `README.ja.md` / `README.zh-CN.md` と `docs/SPEC.md` を同時更新する。
6. **Non-Goals の遵守**：`docs/DECISIONS.md` で確定した対象外項目（日商簿記1級範囲、スマートフォン縦画面専用レイアウト）を無断で実装しない。

---

## 2. Coding & UI Conventions（現行コード多数派の凍結規約）

### 命名規則
- **コンポーネント**：`src/components/**` 配下に `PascalCase.tsx` で作成し、**名前付き export**（`export function ComponentName`）を標準とする（外れ値：`src/App.tsx` のみ named + default 両方 export）。
- **型・インターフェース**：`PascalCase`（判別共用体 `PonchieSpec` / `InteractiveLabSpec` の `kind` または `type` フィールドで分岐）。
- **定数・ユーティリティ・ストア**：ファイル名は `camelCase.ts`、モジュール定数は `UPPER_SNAKE_CASE`（例：`ACCOUNTS_MASTER`, `MAP_ZONES`, `GOLDEN_PATH_ORDER`）。
- **教材・模試データファイル**：`src/data/zones/` および `src/data/exams/` 配下のみ既存の `snake_case.ts`（例：`zone1_3kyu_ops.ts`, `exam_2kyu_full.ts`）を踏襲する。
- **ノードID規約**：`N01`〜`N38` のゼロ埋め2桁連番。新規仕訳データで使用する勘定科目名は必ず `ACCOUNTS_MASTER` に登録済みの正式名称と完全一致させる。

### 状態管理の正本
- アプリ全体の永続状態（受験時期モード、テーマ、合格ルート表示、ヒートマップ表示、ノード別習熟度、ドリル正誤、ミス回数、付箋、模試結果）およびグローバルモーダル開閉状態は **`src/store/useStudyStore.ts`（Zustand）を唯一の正本** とする。
- 各ラボ・電卓・下書き内の一時的な入力ドラフト状態のみコンポーネントローカルの `useState` で保持する。

### UIトーン＆スタイリング基準
- **簿記5要素カラー体系（厳守）**：
  - 資産（`asset`）：青 `#2563eb`（blue系）
  - 負債（`liability`）：赤 `#dc2626`（red系）
  - 純資産（`equity`）：緑 `#059669`（emerald系）
  - 費用（`expense`）：橙 `#ea580c`（orange系）
  - 収益（`revenue`）：紫 `#7c3aed`（violet系）
- **数値・金額フォント**：金額・数量・タイマー・配点・進捗率などの数値表示には `.font-mono-num`（`tabular-nums` 等幅数字）を付与し、桁揃えを崩さない。マイナス・控除金額の表記は `tableUtils.ts` の `formatYen`（`△` プレフィックス＋3桁カンマ）に合わせる。
- **角丸・情報密度**：カード・モーダルは `rounded-xl`〜`rounded-2xl`、境界線を明示した高視認レイアウトを維持する。

### ファイル分割の目安と現行外れ値メモ
- **分割目安**：新規UIコンポーネントは **300行前後** を目安に責務分割する（機能追加と同時に既存巨大ファイルを無断分割せず、リファクタリング専用タスクで分離すること）。
- **現行コードの外れ値メモ（改修時の注意）**：
  - **ダークモード指定の混在**：`App.tsx`・`map/`・`tools/` は `useStudyStore((s) => s.theme === 'dark')`（`isDark` 三項演算子）を使用しているが、`src/components/tables/*` は Tailwind の `dark:` クラスを併用している（詳細は `docs/DECISIONS.md` バックログ参照）。周辺ファイル編集時はそのファイル内の既存方式に合わせること。
  - **仕訳採点ヘルパーの分散**：`tableUtils.ts`（`gradeJournal`）、`StudyDrawerModal.tsx`（`journalMatches`）、`CbtExamRunner.tsx`（`journalsEqual`）の3箇所に仕訳一致判定が存在する。採点仕様を変更する場合は3箇所の影響を確認すること。
  - **3級模試起動IDのブリッジ**：`ZoneBackdropNode.tsx` がセットする `'exam-3kyu-1'` を `App.tsx` の `useEffect` で `EXAM_3KYU.id`（`'exam-3kyu-full'`）へ変換している。リファクタリング時までこのブリッジを壊さないこと。

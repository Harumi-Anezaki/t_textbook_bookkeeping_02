# 設計判断ログ・Non-Goals・技術的負債バックログ（DECISIONS）

---

## 1. 確定済みの設計判断（Architectural Decisions）

### ADR-001：ローカル完結・サーバーレスSPA構成
- **判断**：バックエンドサーバーや外部データベース、外部API通信を一切持たず、静的ビルド＋ブラウザ `localStorage`（`boki-map-2d-v1`）＋JSONファイル入出力のみで完結させる。
- **理由**：環境構築やアカウント登録・通信環境に依存せず、`起動.bat` のダブルクリックだけでオフライン環境でも即座に学習を開始・継続できるようにするため。

### ADR-002：単一2D空間キャンバス（6000×4200）と固定座標による空間記憶設計
- **判断**：ページ遷移型の目次ではなく、`@xyflow/react` 上の固定座標（`NODE_COORDINATES`）に全38論点を配置し、最小中心間隔（検証閾値 `dx >= 320` または `dy >= 240`）を機械的に保証する。
- **理由**：「B/S借方＝資産タウン」「下層＝工業簿記ファクトリー」「右上＝決算タワー」といった位置情報と論点を結びつける空間記憶（場所法）を成立させるため。

### ADR-003：2027年4月 日商簿記出題区分改定への3モード併存対応
- **判断**：受験時期スイッチ（`until-2027-03` / `from-2027-04` / `both`）を設け、新リース会計基準（使用権資産・リース負債）や手形・電子記録債権等の移行論点を単一アプリ内で切り替え・比較学習できる構造とする。
- **理由**：改定前後の受験者が混在する移行期間において、旧基準・新基準の双方および差分比較を迷わず学習できるようにするため。

### ADR-004：会計データの静的自動検証（`verify-accounting-data.ts`）
- **判断**：全教材ノード・インタラクティブラボ・CBT模試の仕訳貸借一致、勘定科目マスタ（172科目）との名称一致、精算表・B/Sの合計整合、配点整合をCLIスクリプトで一括検証する。
- **理由**：簿記教材として致命的な「貸借不一致」「未登録科目の混入」「配点ミス」をデグレードなしに防止するため。

---

## 2. 意図的に実装しない機能（Non-Goals）と将来拡張の扱い

### 確定 Non-Goals（意図的に対象外とする項目）
- **日商簿記1級の出題範囲**：日商簿記3級（入門）〜2級（商業簿記・工業簿記）の最短合格支援にスコープを集中し、1級固有論点は実装対象外とする。
- **スマートフォン縦画面専用レイアウト**：`6000 × 4200` の2D空間マップや8桁精算表・連結ラボ等の情報一覧性を損なわないよう、PCおよびタブレット横画面を主対象とし、スマホ縦画面専用の別UI・レイアウト最適化は行わない。

### 将来オプション（現時点では未実装だが禁止しない項目）
- **クラウド同期・ログイン認証・マルチデバイス自動同期**：現行はローカル完結（`localStorage`＋JSON入出力）とするが、将来の拡張選択肢として排除しない。
- **AIチャット解説・外部LLM API連携**：現行はオフライン完結とするが、将来の拡張選択肢として排除しない（※導入する場合はシークレット直書き禁止規約を厳守し、キーの安全な外部注入またはユーザー設定方式とすること）。

---

## 3. Phase 4：技術的負債・リファクタリングバックログ

ガードレール導入時の診断（Phase 1）で検出された改善候補です。機能変更や移行作業と混ぜず、別セッションで `/cleanup_and_split` スキル等を用いて段階的に解消してください。

### 優先度：高（UI一貫性・保守性への影響大）
1. **ダークモード制御方式の統一**
   - **現状**：`App.tsx`・`map/`・`tools/` は Zustand の `isDark` 条件分岐を使用する一方、`src/components/tables/*` 等20ファイル（260箇所以上）で Tailwind の `dark:` 修飾子を使用。`src/index.css` に Tailwind v4 の `@custom-variant dark (&:where(.dark, .dark *));` が未定義かつルートへの `.dark` クラス付与がないため、`dark:` 指定箇所がアプリ内テーマ切替ボタンと連動せずOS設定依存になっている。
   - **対策案**：`src/index.css` に `@custom-variant dark` を追加し、`App.tsx` ルート要素で `isDark` に応じて `dark` クラスを付与して両方連動させる。
2. **仕訳正規化・採点ロジックおよび勘定科目セレクトUIの共通化**
   - **現状**：`src/components/tables/tableUtils.ts`（`normalizeLines`, `gradeJournal`）＋`AccountSelect.tsx` があるにもかかわらず、`StudyDrawerModal.tsx` と `CbtExamRunner.tsx` に独自の仕訳一致判定関数および `<select>` 描画が重複実装されている。
   - **対策案**：`src/utils/journalGrading.ts` 等へ採点関数を一本化し、科目選択UIも共通コンポーネントへ統合する。

### 優先度：中（肥大化コンポーネントの安全な分割）
3. **600行超UIコンポーネントの分割**
   - `src/components/exam/CbtExamRunner.tsx`（1,181行）：問題種別ごとの解答入力サブコンポーネントとタイマー/ナビゲーションヘッダーへ分割
   - `src/components/tables/CostAndVarianceBoxBuilder.tsx`（757行）：`inventory-loss` / `process-costing` / `std-variance` の3バリアント別ファイルへ分割
   - `src/components/map/StudyDrawerModal.tsx`（713行）：4タブ（ストーリー・ポンチ絵・ラボ・ミニ演習）のパネル分離
   - `src/components/exam/ExamResultHeatmap.tsx`（647行）、`FixedAssetAndLeaseSchedule.tsx`（642行）、`InteractiveJournalPad.tsx`（610行）

### 優先度：低（軽微な整理・ビルド衛生）
4. **3級模試IDのハードコードブリッジ解消**
   - `ZoneBackdropNode.tsx` の `'exam-3kyu-1'` 指定を `EXAM_3KYU.id`（`'exam-3kyu-full'`）へ直接統一し、`App.tsx` のブリッジ用 `useEffect` を除去する。
5. **重複CSS import・未使用 export・古いビルド成果物の整理**
   - `WorldMapCanvas.tsx` 側の重複 `import '@xyflow/react/dist/style.css';`（`main.tsx` で読込済み）の整理
   - 未参照の export / ストアアクション（`TOPIC_NODE_MAP`、`setTheme`、`incrementWrongCount`、`resetWrongCountForNode`、`mapsEqual` の export 修飾）の要否確認と整理
   - `dist/assets/` に累積した旧ハッシュバンドルのクリーン再ビルド（`vite.config.ts` の `build.emptyOutDir: true` 確認と再生成）

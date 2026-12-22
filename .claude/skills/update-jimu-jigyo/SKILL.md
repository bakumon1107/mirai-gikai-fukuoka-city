---
name: update-jimu-jigyo
description: 事務事業評価データの更新手順。市の点検結果PDFを構造化JSONにして jimu_jigyo_* テーブルへ取り込む（新年度追加・過年度補完）際に必ず参照すること。
---

# 事務事業評価データ更新（jimu_jigyo_*）

福岡市が毎年公開する「事務事業の点検結果」（事務事業マネジメントシート）を構造化し、KPI・実績推移を複数年度で見られる形でDBに取り込む。

DB接続は `db-access` スキルの規約に従う。

## データソース

- 点検結果ページ: `https://www.city.fukuoka.lg.jp/soki/s_teisu/shisei/{N}jisshi_tenkenkekka.html`（令和6年度実施分は `6jisshi_…`、令和7年度実施分は `7jisshi_…`）
  - **年度ごとに別ページ**になる。URL は規則どおりでないことがある（令和5年度実施分は `4jisshi_tenkenkekka_2.html`）。年度一覧ページ `jimujigyoutennkenn.html` のリンクから特定する
- 局別PDF: `/soki/manage/shisei/documents/{連番}R{年}{局名ローマ字}.pdf`（例: `03R6somu.pdf`）
  - 局名ローマ字の綴りは年度で揺れる（soumu/somu、jyuto/juto/zyuto、kankyo/kankyou、kyoui/kyouiku、R4 は `04r4fukushi` のように小文字 r も）。R7 から道路下水道局（douge）が加わり12区分
- ダウンロードは1件ずつ、1〜2秒のインターバルを置く

### 取込範囲の注意（R6 は一部のみ）

R6 は PDF の個票 136 件のうち、各局10件までの 74 事業しか取り込んでいない（理由の記録なし）。R7 は個票 277 件を全件取り込んだ。年度間で件数が大きく違うのはこのため。

### 新規事業の過去分（history.json）

R7 で新しく取り込む事業は DB に過去の raw_data がないので、令和6・5・4年度実施分の個票から KPI 実績と事業費の推移を補う（R4〜R6 の個票はそれぞれ前年度・当年度の実績を載せているので、R3〜R7 がつながる）。

1. 各年度の局別PDFを `parse-sheet-pdf.py` にかけ、`<作業dir>/r{6,5,4}json/` に出力する（R4 様式や崩れたページは事業名・指標・事業費だけを拾う `_partial` になる）
2. 名前が変わった事業は `jimu-jigyo-r7-history-matching.json` に目視で対応を書く。R7 で他事業と統合された等で範囲が違うものは `kpi_only: true`（事業費は引き継がず、指標名が一致する KPI だけ）。それ以外は事業名の完全一致（全角半角・空白のみ無視。括弧内は区別する）
3. `cd packages/seed && ./node_modules/.bin/tsx jimu-jigyo/build-r7-history.ts <作業dir>` で `jimu-jigyo-r7-history.json` を作る。どの年度を補うかは `mergeWithHistory` が決める（既存事業も同じ）: 実績は空欄ならどの年度でも補い、目標・達成率は当年度シートに載っていない古い年度だけを補う（年度ごとに目標の置き方が違い、同じ年度の達成率を混ぜると予算効率の判定が崩れるため）。既存事業の過去分は R6（2024）行に退避した本文から取る（items.raw_data は取込で上書きされるため）
4. 検証: 重なる年度の実績が隣り合うシート間で一致するか（不一致は「集計中」→確定値や市の修正。新しいシートを優先する）、過去分を重ねても `analyzeJimuJigyo` の判定が変わらないか

## データ経路

```text
局別PDF → parse-sheet-pdf.py → 構造化JSON（packages/seed/fukuoka/jimu-jigyo-r{N}-{局}.json）
        → 年度間マッチング表（jimu-jigyo-r{N}-matching.json）
        → AI分析文（jimu-jigyo-r{N}-analysis.json）
        → importスクリプト（packages/seed/jimu-jigyo/import-r7-data.ts を年度用に流用）
        → jimu_jigyo_* テーブル
```

### PDFの構造化（parse-sheet-pdf.py）

```bash
python3 -P packages/seed/jimu-jigyo/parse-sheet-pdf.py <pdf_dir> <out_dir>   # pdf_dir の局別PDFをすべて読む。pdfplumber が必要。-I だとユーザー site-packages が読めない
```

- 年度はタイトルの「令和N年度実施分」から読み取り、`jimu-jigyo-r{N}-{局コード}.json` を出力する
- 抽出後は必ず検証する: 事業名の取り違え（2行にまたがる事業名）、達成率と 実績÷目標 の不一致、単位付き数値（%・件）の数値化漏れ、事業費の年度ずれ
- 市の原文側の誤り（「R6nd」表記、減らす指標の達成率の算定方法の違い等）は直さずにそのまま取り込む
- 事業費欄に内訳が「15,070（センター）16,855（推進事業）…」と並ぶ様式は合計して読む（R7 プレコンセプションケア推進事業）。歳出が 0 や欠けている事業は、原本の事業費欄を必ず目で確認する

### 年度間マッチング表

`jimu-jigyo-r{N}-matching.json` に `{item_code, r6_name, r7_name, r7_bureau_code, method: "exact"|"renamed"}` を列挙する。名称変更（renamed）と、似ているが別事業として扱うもの（マッチさせない）は目視で判断し、迷うものはユーザーに確認する。

### 事業費の重複（共有先）

市のシートは、1つの予算事業を複数の個票に分けて同じ事業費を載せることがある（R7: 保育士就労継続支援事業の2枚＝備考に記載、就農応援事業の2枚＝備考なし・R6〜R8 が同額）。2枚目以降の `事業費_千円` に `"共有先": "<もう一方の事業名>"` を手で書く。一覧の総事業費は共有先のある事業を足さず、詳細ページには注記を出す。抽出後に「当年度・前年度の歳出が同額の組」を洗い出して確認すること。

### 長い事業名の slug（URL）

新規事業の slug は事業名そのままだが、内訳の経費名まで並んだ長い事業名だと、ビルド時に書き出すページのファイル名が Linux の上限（255 バイト）を超え、Vercel のビルドが `ENAMETOOLONG` で落ちる（R7 初回デプロイで実際に落ちた）。CI のビルドは本番データを読まないので検知できない。UTF-8 で 200 バイト（日本語 約66字）を超える slug は import スクリプトの事前チェックが止めるので、`SLUG_OVERRIDES` に短い slug（括弧の前の主名など）を足す。表示する事業名は元のまま。既に本番にある事業の slug は URL 維持のため変えない（変えるのは未公開のものだけ）。

### AI分析文（analysis.json）

事業名 → `{kpi, budget, efficiency, kpiDirection?, effDirection?}`。数値は `analyzeJimuJigyo` の判定と事実（目標・実績・事業費）だけから書き、因果の推測はしない。

- 減らすほど良い指標（事故件数・焼却量・離職率・被害額など）はロジックが逆向きに判定するので `kpiDirection` で上書きする
- 前年度実績がない・初年度・目標がないなどで評価できないときは本文にそう書き、`effDirection: "unknown"` にする
- **DB反映前にユーザーへ提示して確認を取る（CLAUDE.md の AI生成コンテンツ規約）**。事業名キーの過不足、中国語簡体字の混入、文中の金額が事業費明細と一致するかをスクリプトで検査してから提示する

### 構造化JSONの形式

既存の `jimu-jigyo-r6-*.json`（11ファイル・74事業）が形式の正。1ファイル = 1局の事業配列で、キーは日本語:

```text
事業名 / 所管局 / 所管課 / 根拠法令 / 開始年度 / 行政計画 / 事業きっかけ
事業概要 { 対象, 対象の目指す状態, 実施内容, 成果見直し判断基準 }
ロジックモデル { 活動アウトプット, 結果, 成果 }
（ほか KPI・予算・実績の年度別データ。既存ファイルの構造に完全に合わせること）
```

局コードは importスクリプトの `BUREAUS` に従う（somu / fukushi / hoken / kyouiku / kodomo / juto / keizai / kankyo / shimin / nousui / kouwan / douge）。局名は福岡市の現行名（保健医療局・こども未来局・住宅都市みどり局・経済観光文化局・農林水産局・道路下水道局 等）を使う。

## DB構造（正規化済み・複数年度対応）

- `jimu_jigyo_items`: 事業の基本情報。`item_code` は `{局コード}_{連番}` 形式で**スクリプトが自動採番**（手で振らない）
- `jimu_jigyo_fiscal_years`: 年度別データ（予算・実績など）。fiscal_year は西暦（R6 = 2024）
  - `raw_data`: その年度の個票本文（JimuJigyoData）。年度別ページはこれを優先し、NULL なら `jimu_jigyo_items.raw_data` を使う。新年度取込時は前年度行の `raw_data` が NULL なら items 側の本文を退避してから items を上書きする
  - `analysis_json`: AI分析文を含む分析結果。あれば画面はこれを使う
- `jimu_jigyo_kpi_types` / `kpi_items` / `kpi_results` / `kpi_targets`: KPI定義と年度別実績・目標
- `jimu_jigyo_bureaus`: 局マスター
- `jimu_jigyo_import_logs` / `jimu_jigyo_matching_logs`: 取込・年度間マッチングの記録
- ビュー: `jimu_jigyo_latest`（最新年度）、`jimu_jigyo_budget_timeline`（予算推移）

### 年度間マッチング（重要）

新年度データの取込時は、**同一事業を既存の `item_id` に紐付ける**（新規レコードを作らない）。事業名＋局コードでマッチングし、事業名が年度間で微妙に変わることがあるため、マッチしなかった事業は新規作成する前に既存事業一覧と目視照合すること。判断に迷うものはユーザーに確認する。

## 手順（新年度データの追加）

1. 新年度の点検結果ページ公表を確認し、局別PDFのURL一覧を取得
2. PDFをダウンロードし、`parse-sheet-pdf.py` で構造化JSON化
   - 数値（予算額・KPI実績）はPDF原文と照合。単位（千円/件/％等）の取り違えに注意
3. 前年度の事業とのマッチング表を作る
4. **ユーザーレビュー（必須）**: 生成したJSONのサンプル（数事業分）と全体件数、マッチング結果を提示して確認を取る
5. AI分析文を作り、検査してからユーザーに提示して確認を取る
6. importスクリプトを新年度用に用意（`import-r7-data.ts` の年度定数・`BUREAUS` を更新）し、まず dry-run（引数なし）で件数を確認。`--apply` は分析文が全件そろっていないと実行を拒否する
   ```bash
   cd packages/seed && ./node_modules/.bin/tsx --env-file=<本番の .env.production> jimu-jigyo/import-r7-data.ts [--apply]
   ```
7. 実行して取込 → `jimu_jigyo_import_logs` と件数（局×事業数・新年度の fiscal_years 件数・前年度行の raw_data 退避）を突合
8. web の `/jimu-jigyo/r{N}` 一覧・詳細ページで表示確認（KPI推移グラフ・予算推移に新年度が反映されているか）。前年度ページが前年度の本文のままかも確認する
9. `web/src/features/jimu-jigyo/server/loaders/load-jimu-jigyo-list.ts` の `YEAR_METADATA` に新年度を先頭で追加し、トップのバナー・アーカイブ・サイトリンクを新年度に向ける

スキーマ変更（列追加など）が必要な場合は、本番には `supabase db push` を使わず Management API で単発DDLを流す（db-access スキル参照）。

## 初期データ整備（過去5年分）の方針

新規自治体展開時は過去5年分（R2〜R6相当）を投入し、KPI・実績推移を見られる形にする。過年度分は市サイトに残っていない場合があり、取得困難な年度は欠損のまま取り込む（UIは欠損年度に対応済み）。詳細は設計書参照。

## 関連

- 設計書: [docs/20260602_1100_事務事業評価ページ設計.md](../../../docs/20260602_1100_事務事業評価ページ設計.md)、[docs/20260603_0700_事務事業評価複数年度DB化設計書.md](../../../docs/20260603_0700_事務事業評価複数年度DB化設計書.md)
- importスクリプト: `packages/seed/jimu-jigyo/import-r7-data.ts`（R6 は `import-r6-data.ts`）
- PDFパーサー: `packages/seed/jimu-jigyo/parse-sheet-pdf.py`
- 新規事業の過去分: `packages/seed/jimu-jigyo/build-r7-history.ts` → `packages/seed/fukuoka/jimu-jigyo-r7-history.json`
- 既存JSON: `packages/seed/fukuoka/jimu-jigyo-r6-*.json`、`packages/seed/fukuoka/jimu-jigyo-r7-*.json`
- 前年度との合成（KPI・事業費の推移）: `web/src/features/jimu-jigyo/shared/utils/merge-history.ts`

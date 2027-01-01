---
name: general-questions
description: 一般質問機能の設計・データ管理・UI決定事項のリファレンス
---

# 一般質問機能 リファレンス

## UI設計の決定事項

### セッション一覧ページ `/sessions/[session_slug]/questions`
**テーマ別市民向けビュー**を採用（2026-05-01 確定）。

- `SessionTopicsView` コンポーネント（Server Component）
- `buildTopicGroups()` でトピックを9カテゴリに自動分類
- 市の答弁を先に・大きく表示（課題より結果を前面に）
- 「質疑の詳細→」で個人ページへ遷移
- **「今回の3行まとめ」と各テーマの3行サマリーは消さない**（2027-01-01 確定。福岡県版の画面にはこれが無いので、画面ごと移植しない）

**議員別表示**を `?view=members` で切り替えられる（2027-01-01 追加。最初に開くのはテーマ別）。

- `SessionMembersView`。会派ごとに議員のカードを並べる（人数の多い順、無所属・会派の記載なしは最後）
- `/questions` は、質問を公開済みの最新の会期へリダイレクトする（開催中の会期ではない）

### 個人詳細ページ `/questions/[id]`
**要約のみを表示し、全文は市議会の公式会議録を参照してもらう**（2026-12-28 確定。原文切り替えトグルは廃止）。

- `QuestionChatView`（トピックAIサマリーのチャット形式）＋ `OfficialMinutesReference`（会議録検索システムへの案内）
- 原文はDBにも保存しない。`raw_text` 列は NOT NULL 制約のため空文字を入れる

## カテゴリ分類（9カテゴリ）

| カテゴリ | アイコン | カラー | 代表キーワード |
|---|---|---|---|
| 子育て・教育 | Baby | sky | 保育, 学校, 教育, 不登校, 教員, いじめ, 通級 |
| 健康・医療 | Stethoscope | teal | ワクチン, コロナ, 健康, HPV, がん, 検診, 難聴, 補聴器 |
| 防災・安全 | Shield | orange | 防災, 耐震, 火災, 発令, 警報, 危機管理 |
| 高齢者・福祉 | Heart | rose | 高齢者, 介護, 老人, 孤立, 成年後見 |
| 交通・まちづくり | Building2 | violet | 交通, 道路, まちづくり, 再開発, 回遊, 歩行者 |
| 環境・脱炭素 | Leaf | emerald | 環境, 太陽光, 温室効果, ごみ |
| スポーツ・文化 | Trophy | indigo | スポーツ, 博物館, 公民館, スタジアム, 動植物園, 美術館 |
| 地域・国際交流 | Globe | amber | 地域, 農業, 観光, 外国人, 動物, 人権, 差別 |
| 行財政・経済 | Landmark | slate | 予算, 財政, 行財政, 市債, DX, 副首都, 中小企業, 雇用, スタートアップ |

> 「行財政・経済」は予算・財政・DX・市債・経済産業・雇用など、従来「その他」に落ちていた市政運営・経済系トピックの受け皿として 2026-06 に追加（`CATEGORY_MAP` の**末尾**に配置し、既存カテゴリの判定を奪わない設計）。

キーワード追加が必要な場合は `build-topic-groups.ts` の `CATEGORY_MAP` を編集する。新カテゴリを追加する場合は `session-topics-view.tsx` の `ICON_MAP`（lucide アイコンの import 含む）と `CATEGORY_STYLE`（カラー）も併せて更新する。

> ⚠️ **CATEGORY_MAP を変更する際の注意**: キーワードの追加・削除は既存の全トピックの分類に影響する。変更後は **全議員の全トピックが意図したカテゴリに分類されているか** 必ず確認すること。特にキーワードを削除する場合、そのキーワードに依存していた既存トピックが「その他」に落ちる可能性がある。変更前後で `buildTopicGroups(全データ)` の結果を比較するか、テーマ別ビューを目視確認すること。

## 関連ファイル

```
web/src/features/general-questions/
├── shared/
│   ├── types/index.ts                          # GeneralQuestion 型定義
│   └── utils/
│       ├── build-topic-groups.ts               # カテゴリ分類ロジック（純粋関数）
│       └── build-topic-groups.test.ts          # テスト
├── server/
│   ├── repositories/general-questions-repository.ts
│   ├── loaders/
│   │   ├── get-general-questions-by-session.ts
│   │   ├── get-general-question-by-id.ts
│   │   └── get-latest-session-with-questions.ts  # トップページバナー用
│   └── components/
│       ├── session-questions-page.tsx          # 一覧ページ本体（テーマ別／議員別の切り替え）
│       ├── session-topics-view.tsx             # テーマ別一覧（採用デザイン）
│       ├── session-members-view.tsx            # 議員別一覧
│       └── general-question-list.tsx           # 旧リスト（未使用）
└── client/
    └── components/
        ├── question-chat-view.tsx              # チャット形式（採用デザイン）
        └── general-question-topics.tsx         # 旧アコーディオン（未使用）
```

## データ管理

### データの取込・更新手順
新しい定例会の一般質問を取り込む手順は `update-general-questions` スキルを参照。

### 生データ（会議録テキスト）の場所
```text
docs/fukuoka/meeting-minutes/<会期名>/   # 会議録全文テキスト（会期・日別）。gitignore済み・取り込み時に手元にだけ置く
```
全文はリポジトリにもDBにも残さない（2026-12-28 にDBの原文も消去）。`general_questions.raw_text`・`bill_discussions.question_raw` / `answer_raw` は列だけ残っており中身は空。原文が必要なときは会議録検索システムから取り直す。
（旧: mirai-gikai-fukuoka-master-data リポジトリの output/ に r7-5 の中間JSONがあったが、現在ローカルに存在しない）

### publish_status の管理
現状は **admin UIなし**。DBを直接更新する（2026-04-28 時点の設計書あり）。

```bash
# 本番DBで公開状態に変更（.env.production の値を使用）
source .env.production
curl -s -X PATCH "$SUPABASE_URL/rest/v1/general_questions?council_session_id=eq.<session_id>" \
  -H "apikey: $SUPABASE_SERVICE_ROLE_KEY" \
  -H "Authorization: Bearer $SUPABASE_SERVICE_ROLE_KEY" \
  -H "Content-Type: application/json" \
  -d '{"publish_status": "published"}'
```

### トップページバナー
`GeneralQuestionsBanner` が `get-latest-session-with-questions.ts` で最新の公開済みセッションを動的取得し、`/sessions/[session_slug]/questions` へリンクする。

## トピックタイトル・サマリーの市民向け品質基準

`topics` のタイトル・Qサマリー・Aサマリーは **市民が読む前提** で記述する。

### タイトルの品質基準
- **原文（会議録）に登場する語は変えない**: 「住市総」「公衆衛生医師」「プッシュ型採用広報」など、元の会議録で使われている行政略語・専門用語はそのまま使うこと。誤った言い換えは事実誤認になり、専門語のままの方が安全
- **AI生成で追加した要約語は平易に**: あくまで会議録に存在しないAI生成の補足語・タイトル補完部分を平易にする
- **複合専門語の連続**: タイトルが著しく長くて難解な場合は、原文の語を保ちつつ短くすることを検討する

### タイトルとカテゴリ分類の整合（重要）
`build-topic-groups.ts` の `CATEGORY_MAP` はタイトルのキーワードで分類先を判定する。**タイトルにカテゴリキーワードが含まれないと「その他」に落ちる**。

- 例: 防災系の話題でも「プッシュ型情報発信の強化」というタイトルだと「その他」になる
- → 「**火災警報**のプッシュ型情報発信強化」のようにカテゴリキーワードを含めること

### Qサマリーの文体
- NG: 「〜を**質した**」「〜を**問いただした**」（議会報告調・対立的ニュアンス）
- OK: 「〜を確認した」「〜を求めた」「〜について質問した」

### 複数答弁者の書き方
- `answerer_role`: 「○○局長（氏名）・市長（氏名）」のように役職と氏名をセットで格納
- `answerer_name`: 空にする（UIで `role` と `name` を連結表示するため二重になる）

## AI生成コンテンツの更新ルール

`general_questions.topics` の JSON（要約・答弁者など）を更新する際は **必ずユーザーにレビューを提示してからPATCHを実行すること**。

確認観点：
1. 日本語の自然さ（語尾・助詞・文体）
2. 答弁者の役職と担当内容が一致しているか
3. 中国語漢字の混入がないか
4. 複数トピックをまたぐ場合、A議案の情報がB議案に混入していないか

（CLAUDE.md「AI生成コンテンツのDB更新ルール」も参照）

## 今後の課題（設計書参照）

- Admin UIによる publish_status 管理（設計書: `docs/fukuoka/20260428_1100_一般質問管理画面設計書.md`）
- カテゴリ分類の精度向上（AI分類への移行検討）

※ 新定例会データのインポートフローは `update-general-questions` スキルに整備済み。

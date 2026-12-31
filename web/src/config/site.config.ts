/**
 * サイト設定ファイル
 * Fork して別の地方議会向けに使用する場合はこのファイルを変更してください。
 * @see docs/kawasaki/20260304_1000_別地域向けfork手順.md
 */
export const siteConfig = {
  siteName: "みらい議会＠福岡市",
  siteDescription:
    "福岡市議会で今どんな議案が検討されているか、わかりやすく伝えるプラットフォームです",
  cityName: "福岡市",
  councilName: "福岡市議会",
  keywords: [
    "みらい議会ー福岡市版",
    "議案",
    "福岡市",
    "市議会",
    "地方政治",
    "政策",
    "解説",
  ],
  councilBaseUrl: "https://gikai.city.fukuoka.lg.jp/",
  /** 議案・議決結果の一覧ページ */
  councilBillsDetailUrl: "https://gikai.city.fukuoka.lg.jp/result/result/",
  /**
   * 会議録検索システムの「会議名でさがす」ページ。
   *
   * 同システムは文書を指す DocumentID を随時振り直す（委員会ごとの連番ブロックで
   * 管理されており、前のブロックに文書が追加されると後続が全てずれる）。
   * 個別文書への直リンクは市が新しい議事録を公開するたびに別の会議を指してしまうため、
   * 出典リンクは会議名から辿れるこの検索ページに固定する。
   * パス中の数字はセッションIDで、任意の値を渡すとサーバー側が新しいセッションを払い出す。
   */
  minutesSearchByMeetingUrl:
    "https://www.city.fukuoka.fukuoka.dbsr.jp/index.php/1?Template=search-meeting",
  twitterHashtag: "みらい議会福岡市版", // # なし
  externalLinks: {
    report: "https://forms.gle/PbZdpdRzTrsAuDST7",
    aboutNote: "",
    donation: "https://team-mir.ai/support/donation",
    teamAbout: "https://team-mir.ai/about",
    terms: "https://team-mir.ai/terms",
    privacy: "https://team-mir.ai/privacy",
    faq: "https://team-mirai.notion.site/FAQ-28cf6f56bae180bd84e7f7ae80f806a1",
  },
  /**
   * ページを管理する政党名（空文字列の場合は政党名を省略した汎用表現を使用）
   * 例: "チームみらい"
   */
  managingParty: "" as string,
  /**
   * サービス運営者情報
   * 利用規約や問い合わせ先に使用します。
   */
  operator: {
    name: "バクモン" as string,
    contactUrl: "https://x.com/bakumon0907" as string,
    /** 利用規約の準拠法・管轄裁判所（第一審の専属的合意管轄） */
    jurisdiction: "福岡地方裁判所" as string,
  },
  /**
   * AI機能の有効/無効設定
   * 本番環境のコスト管理のため、機能ごとにオン/オフを切り替えられます。
   */
  features: {
    /** AIチャット機能（議案への質問・テキスト選択からの質問）*/
    aiChat: false,
    /** AIインタビュー機能（議案当事者へのヒアリング）*/
    aiInterview: false,
    /**
     * チームみらいセクションの表示（トップページ・フッター・デスクトップメニュー）
     * 非公式運営など、党の公式サービスとして出さない場合は false にする。
     */
    showTeamMiraiSection: false as boolean,
  },
} as const;

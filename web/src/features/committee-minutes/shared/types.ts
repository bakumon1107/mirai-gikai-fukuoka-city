/** 委員会の区分 */
export type CommitteeType =
  | "standing"
  | "special"
  | "budget"
  | "audit"
  | "management";

/** 発言セグメントの種別（福岡市は発言者名が無い匿名・要約形式） */
export type SpeakerType =
  | "member" // 委員の質疑・意見
  | "executive" // 執行部の答弁
  | "note"; // 開会時刻・傍聴・調査事項などの記録・進行

/**
 * 会議録の1発言セグメント（並び順と種別だけ。件数の集計に使う）。
 * 発言の本文は保存も表示もしない（全文は公式会議録を参照してもらう）。
 */
export type CommitteeSpeech = {
  /** 文書内で一意の連番（会議全体の発言順） */
  seq: number;
  /** 元の発言ブロック番号（VoiceNoN） */
  voiceNo: number;
  speakerType: SpeakerType;
};

/** 議題の中の1論点。質問と答弁それぞれの要点（AI生成・確認後に格納） */
export type TopicExchange = {
  /** 委員の質問の要点。市の説明だけの論点はnull */
  question: string | null;
  /** 答弁の要点。意見・要望だけで答弁が無い論点はnull */
  answer: string | null;
};

/** 会議内の1議題（市の議事録では通常空。将来の手動議題用） */
export type CommitteeMeetingTopic = {
  id: string;
  topicOrder: number;
  title: string;
  summary: string | null;
  discussionSummary: string | null;
  startVoiceNo: number | null;
  endVoiceNo: number | null;
  /** 論点ごとの質問と答弁の要点。未作成なら空 */
  exchanges: TopicExchange[];
};

/** 委員会の開催1回分（一覧用・発言なし） */
export type CommitteeMeetingSummary = {
  id: string;
  committeeName: string;
  committeeSlug: string;
  committeeType: CommitteeType;
  meetingDate: string;
  title: string;
  sourceDocumentId: number;
  /** 会議全体の要約（AI生成・確認後に格納） */
  summary: string | null;
  topics: CommitteeMeetingTopic[];
};

/** 委員会の開催1回分（詳細用・発言つき） */
export type CommitteeMeetingDetail = CommitteeMeetingSummary & {
  speeches: CommitteeSpeech[];
};

/** 委員会（アーカイブの単位） */
export type CommitteeArchive = {
  slug: string;
  /** 委員会名（最新の会議の名称） */
  name: string;
  type: CommitteeType;
  meetingCount: number;
  latestMeetingDate: string;
};

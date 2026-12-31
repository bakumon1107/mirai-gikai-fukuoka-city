import type { CommitteeSpeech } from "../types";

/** DBの発言から並び順と種別だけを取り出す。本文が残っていても画面には渡さない */
export function toPublicSpeeches(raw: unknown): CommitteeSpeech[] {
  if (!Array.isArray(raw)) return [];
  return (raw as CommitteeSpeech[]).map(({ seq, voiceNo, speakerType }) => ({
    seq,
    voiceNo,
    speakerType,
  }));
}

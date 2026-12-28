import type { CommitteeSpeech } from "../types";

/** DBに保存されている発言。原文（text）を含む */
type StoredSpeech = CommitteeSpeech & { text?: string };

/** DBの発言から、会議録の原文（text）を除いた表示用の発言を作る */
export function toPublicSpeeches(raw: unknown): CommitteeSpeech[] {
  if (!Array.isArray(raw)) return [];
  return (raw as StoredSpeech[]).map(
    ({ seq, voiceNo, speakerType, simpleText }) => ({
      seq,
      voiceNo,
      speakerType,
      ...(simpleText ? { simpleText } : {}),
    })
  );
}

/** わかりやすい表現があり、やり取りとして表示できる発言だけに絞る */
export function filterReadableSpeeches(
  speeches: CommitteeSpeech[]
): CommitteeSpeech[] {
  return speeches.filter((s) => s.speakerType !== "note" && s.simpleText);
}

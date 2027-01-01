import type { GeneralQuestion } from "../types";

export type QuestionsView = "topics" | "members";

export type MemberQuestions = {
  name: string;
  questions: GeneralQuestion[];
};

export type PartyGroup = {
  party: string;
  members: MemberQuestions[];
};

const INDEPENDENT_LABEL = "無所属";
const NO_PARTY_LABEL = "会派の記載なし";

/** 会派ではないまとまりは、人数にかかわらず会派の後ろに置く */
function partyRank(party: string): number {
  if (party === NO_PARTY_LABEL) return 2;
  if (party === INDEPENDENT_LABEL) return 1;
  return 0;
}

/** URLの `view` を表示の種類に直す。知らない値はテーマ別にする */
export function parseQuestionsView(
  value: string | string[] | undefined
): QuestionsView {
  return value === "members" ? "members" : "topics";
}

/**
 * 質問を会派 → 議員の順にまとめる。
 *
 * - 会派は人数の多い順（同数なら登場順）。無所属・記載なしは最後
 * - 議員は登場順。1つの定例会で複数回質問した議員は1人にまとめる
 */
export function groupQuestionsByMember(
  questions: GeneralQuestion[]
): PartyGroup[] {
  // 会派の記載がない質問は、同じ議員の別の質問に会派があればそれを使う
  const knownParties = new Map<string, string>();
  for (const { questioner_name, questioner_party } of questions) {
    const party = questioner_party?.trim();
    if (party && !knownParties.has(questioner_name)) {
      knownParties.set(questioner_name, party);
    }
  }

  const parties = new Map<string, Map<string, GeneralQuestion[]>>();

  for (const question of questions) {
    const party = knownParties.get(question.questioner_name) ?? NO_PARTY_LABEL;
    const members = parties.get(party) ?? new Map<string, GeneralQuestion[]>();
    const own = members.get(question.questioner_name) ?? [];
    own.push(question);
    members.set(question.questioner_name, own);
    parties.set(party, members);
  }

  return [...parties]
    .map(([party, members]) => ({
      party,
      members: [...members].map(([name, own]) => ({ name, questions: own })),
    }))
    .sort(
      (a, b) =>
        partyRank(a.party) - partyRank(b.party) ||
        b.members.length - a.members.length
    );
}

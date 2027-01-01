import { describe, expect, it } from "vitest";
import type { GeneralQuestion } from "../types";
import {
  groupQuestionsByMember,
  parseQuestionsView,
} from "./group-questions-by-member";

function question(
  id: string,
  name: string,
  party: string | null
): GeneralQuestion {
  return {
    id,
    council_session_id: "session",
    questioner_name: name,
    questioner_party: party,
    questioner_number: null,
    session_day: 1,
    question_order: 1,
    summary: null,
    topics: [],
    source_url: null,
    publish_status: "published",
    created_at: "",
    updated_at: "",
  };
}

describe("groupQuestionsByMember", () => {
  it("会派を人数の多い順に並べ、議員は登場順にする", () => {
    const groups = groupQuestionsByMember([
      question("1", "山田", "A会"),
      question("2", "鈴木", "B会"),
      question("3", "佐藤", "B会"),
    ]);
    expect(groups.map((g) => g.party)).toEqual(["B会", "A会"]);
    expect(groups[0].members.map((m) => m.name)).toEqual(["鈴木", "佐藤"]);
  });

  it("無所属と会派の記載なしは、人数が多くても会派の後ろに置く", () => {
    const groups = groupQuestionsByMember([
      question("1", "山田", null),
      question("2", "鈴木", " "),
      question("3", "佐藤", "無所属"),
      question("4", "田中", "無所属"),
      question("5", "高橋", "A会"),
    ]);
    expect(groups.map((g) => [g.party, g.members.length])).toEqual([
      ["A会", 1],
      ["無所属", 2],
      ["会派の記載なし", 2],
    ]);
  });

  it("同じ議員の複数の質問を1人にまとめる", () => {
    const groups = groupQuestionsByMember([
      question("1", "山田", "A会"),
      question("2", "山田", "A会"),
    ]);
    expect(groups[0].members).toHaveLength(1);
    expect(groups[0].members[0].questions.map((q) => q.id)).toEqual(["1", "2"]);
  });

  it("会派の記載が片方だけない議員も1人にまとめる", () => {
    const groups = groupQuestionsByMember([
      question("1", "山田", null),
      question("2", "山田", "A会"),
    ]);
    expect(groups.map((g) => g.party)).toEqual(["A会"]);
    expect(groups[0].members).toHaveLength(1);
    expect(groups[0].members[0].questions.map((q) => q.id)).toEqual(["1", "2"]);
  });

  it("質問がなければ空を返す", () => {
    expect(groupQuestionsByMember([])).toEqual([]);
  });
});

describe("parseQuestionsView", () => {
  it.each([
    ["members", "members"],
    ["topics", "topics"],
    ["unknown", "topics"],
    [["members"], "topics"],
    [undefined, "topics"],
  ])("%j は %s にする", (value, expected) => {
    expect(parseQuestionsView(value)).toBe(expected);
  });
});

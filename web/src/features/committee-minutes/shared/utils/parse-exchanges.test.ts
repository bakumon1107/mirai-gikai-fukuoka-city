import { describe, expect, it } from "vitest";
import { parseExchanges } from "./parse-exchanges";

describe("parseExchanges", () => {
  it("質問と答弁の要点を取り出す", () => {
    expect(
      parseExchanges([
        { question: "費用を尋ねました。", answer: "市は100万円と答えました。" },
        { question: "継続を求めました。", answer: null },
      ])
    ).toEqual([
      { question: "費用を尋ねました。", answer: "市は100万円と答えました。" },
      { question: "継続を求めました。", answer: null },
    ]);
  });

  it("空文字はnullにし、どちらも無い要素や不正な要素は捨てる", () => {
    expect(
      parseExchanges([
        { question: " ", answer: "市は説明しました。" },
        { question: null, answer: "" },
        null,
        "文字列",
      ])
    ).toEqual([{ question: null, answer: "市は説明しました。" }]);
  });

  it("配列でなければ空を返す", () => {
    expect(parseExchanges(undefined)).toEqual([]);
  });
});

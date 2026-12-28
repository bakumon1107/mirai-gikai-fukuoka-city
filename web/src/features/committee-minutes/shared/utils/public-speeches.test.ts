import { describe, expect, it } from "vitest";
import { filterReadableSpeeches, toPublicSpeeches } from "./public-speeches";

describe("toPublicSpeeches", () => {
  it("会議録の原文を取り除き、わかりやすい表現は残す", () => {
    const speeches = toPublicSpeeches([
      {
        seq: 1,
        voiceNo: 10,
        speakerType: "member",
        text: "原文",
        simpleText: "やさしい文",
      },
      { seq: 2, voiceNo: 11, speakerType: "executive", text: "原文" },
    ]);
    expect(speeches).toEqual([
      { seq: 1, voiceNo: 10, speakerType: "member", simpleText: "やさしい文" },
      { seq: 2, voiceNo: 11, speakerType: "executive" },
    ]);
  });

  it("配列でなければ空を返す", () => {
    expect(toPublicSpeeches(null)).toEqual([]);
  });
});

describe("filterReadableSpeeches", () => {
  it("わかりやすい表現が無い発言と記録（note）を除く", () => {
    const readable = filterReadableSpeeches([
      { seq: 1, voiceNo: 1, speakerType: "note", simpleText: "開会" },
      { seq: 2, voiceNo: 2, speakerType: "member", simpleText: "質問" },
      { seq: 3, voiceNo: 3, speakerType: "executive" },
    ]);
    expect(readable.map((s) => s.seq)).toEqual([2]);
  });
});

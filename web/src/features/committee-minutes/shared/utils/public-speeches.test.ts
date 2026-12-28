import { describe, expect, it } from "vitest";
import { toPublicSpeeches } from "./public-speeches";

describe("toPublicSpeeches", () => {
  it("発言の本文を取り除き、並び順と種別だけを残す", () => {
    const speeches = toPublicSpeeches([
      {
        seq: 1,
        voiceNo: 10,
        speakerType: "member",
        text: "原文",
        simpleText: "言い換え",
      },
    ]);
    expect(speeches).toEqual([{ seq: 1, voiceNo: 10, speakerType: "member" }]);
  });

  it("配列でなければ空を返す", () => {
    expect(toPublicSpeeches(null)).toEqual([]);
  });
});

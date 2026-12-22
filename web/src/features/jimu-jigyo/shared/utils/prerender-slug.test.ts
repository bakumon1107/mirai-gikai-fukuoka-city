import { describe, expect, it } from "vitest";
import {
  isPrerenderableSlug,
  MAX_PRERENDER_SLUG_BYTES,
} from "./prerender-slug";

describe("isPrerenderableSlug", () => {
  it("短い日本語の slug は事前生成する", () => {
    expect(isPrerenderableSlug("GIGAスクール構想推進事業")).toBe(true);
  });

  it("バイト数が上限ちょうどなら事前生成する", () => {
    expect(isPrerenderableSlug("a".repeat(MAX_PRERENDER_SLUG_BYTES))).toBe(
      true
    );
  });

  it("文字数ではなく UTF-8 のバイト数で判定する", () => {
    // 67 文字 × 3 バイト = 201 バイト
    expect(isPrerenderableSlug("あ".repeat(67))).toBe(false);
    expect(isPrerenderableSlug("あ".repeat(66))).toBe(true);
  });

  it("ビルドを落とした実際の長い事業名は事前生成しない", () => {
    const slug =
      "アジア美術館の魅力向上（魅力向上経費、快適な通信環境の提供、ゲストキュレーターによる展覧会事業、交流事業、アートのまちづくり推進事業（アジア美術館）、常設展等経費、特別企画展、美術資料購入費、資料購入関連経費、アジア美術資料保存経費）";
    expect(isPrerenderableSlug(slug)).toBe(false);
  });
});

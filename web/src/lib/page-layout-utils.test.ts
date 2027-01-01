import { describe, expect, it } from "vitest";

import {
  extractBillIdFromPath,
  isInterviewPage,
  isInterviewSection,
  isMainPage,
  isWidePage,
} from "./page-layout-utils";

describe("isWidePage", () => {
  it.each([
    "/",
    "/search",
    "/sessions",
    "/sessions/r8-4/bills",
    "/sessions/r8-4/questions",
    "/bills/abc-123",
    "/preview/bills/abc-123",
    "/questions/abc-123",
    "/committees",
    "/committees/soumu",
    "/committees/soumu/123",
    "/committees/soumu/123/transcript",
    "/press-conferences",
    "/press-conferences/2026-12-01",
    "/budget",
    "/budget/r8-1",
    "/budget/r8-1/kodomo",
    "/election/2026",
    "/election/2026/issues/transport",
    "/jimu-jigyo",
    "/jimu-jigyo/r7",
    "/jimu-jigyo/r7/some-id",
  ])("幅広にする: %s", (path) => {
    expect(isWidePage(path)).toBe(true);
  });

  it.each([
    "/faq",
    "/terms",
    "/privacy",
    "/bills/abc-123/interview",
    "/bills/abc-123/interview/chat",
    "/bills/abc-123/opinions",
    "/report/abc-123",
    "/jimu-jigyo-other",
  ])("700pxのままにする: %s", (path) => {
    expect(isWidePage(path)).toBe(false);
  });
});

describe("isMainPage", () => {
  it("returns true for the top page", () => {
    expect(isMainPage("/")).toBe(true);
  });

  it("returns true for a bill detail page", () => {
    expect(isMainPage("/bills/abc-123")).toBe(true);
  });

  it("returns false for a bill sub-page", () => {
    expect(isMainPage("/bills/abc-123/interview")).toBe(false);
  });

  it("returns false for an unrelated path", () => {
    expect(isMainPage("/about")).toBe(false);
  });

  it("returns false for the bills list page", () => {
    expect(isMainPage("/bills")).toBe(false);
    expect(isMainPage("/bills/")).toBe(false);
  });
});

describe("isInterviewPage", () => {
  it("returns true for an interview chat page", () => {
    expect(isInterviewPage("/bills/abc-123/interview/chat")).toBe(true);
  });

  it("returns false for an interview page without /chat", () => {
    expect(isInterviewPage("/bills/abc-123/interview")).toBe(false);
  });

  it("returns false for a bill detail page", () => {
    expect(isInterviewPage("/bills/abc-123")).toBe(false);
  });

  it("returns false for the top page", () => {
    expect(isInterviewPage("/")).toBe(false);
  });
});

describe("isInterviewSection", () => {
  it("returns true for the interview LP page", () => {
    expect(isInterviewSection("/bills/abc-123/interview")).toBe(true);
  });

  it("returns true for the interview chat page", () => {
    expect(isInterviewSection("/bills/abc-123/interview/chat")).toBe(true);
  });

  it("returns false for a bill detail page", () => {
    expect(isInterviewSection("/bills/abc-123")).toBe(false);
  });

  it("returns false for the top page", () => {
    expect(isInterviewSection("/")).toBe(false);
  });

  it("returns false for unrelated paths", () => {
    expect(isInterviewSection("/about")).toBe(false);
  });
});

describe("extractBillIdFromPath", () => {
  it("extracts bill ID from a bill detail path", () => {
    expect(extractBillIdFromPath("/bills/abc-123")).toBe("abc-123");
  });

  it("extracts bill ID from a bill sub-path", () => {
    expect(extractBillIdFromPath("/bills/abc-123/interview/chat")).toBe(
      "abc-123"
    );
  });

  it("returns null when path does not contain /bills/", () => {
    expect(extractBillIdFromPath("/about")).toBeNull();
  });

  it("returns null for the top page", () => {
    expect(extractBillIdFromPath("/")).toBeNull();
  });
});

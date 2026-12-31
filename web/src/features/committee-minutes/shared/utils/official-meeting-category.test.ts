import { describe, expect, it } from "vitest";
import { getOfficialMeetingCategory } from "./official-meeting-category";

describe("getOfficialMeetingCategory", () => {
  it.each([
    ["条例予算特別委員会 総務財政分科会", "budget", "条例予算分科会質疑・意見"],
    ["決算特別委員会 福祉都市分科会", "audit", "決算分科会質疑・意見"],
    ["総務財政委員会", "standing", "総務財政委員会・委員協議会記録"],
    ["議会運営委員会", "management", "議会運営委員会"],
    ["交通対策特別委員会", "special", "交通対策特別委員会"],
    ["条例予算特別委員会", "budget", "条例予算特別委員会"],
  ] as const)("%s は「%s」区分から分類名に変換される", (name, type, expected) => {
    expect(getOfficialMeetingCategory(name, type)).toBe(expected);
  });
});

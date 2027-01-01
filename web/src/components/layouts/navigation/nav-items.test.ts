import { describe, expect, it } from "vitest";
import { isNavItemActive, PC_NAV_ITEMS } from "./nav-items";

const activeLabels = (pathname: string) =>
  PC_NAV_ITEMS.filter((item) => isNavItemActive(item, pathname)).map(
    (item) => item.label
  );

describe("isNavItemActive", () => {
  it.each([
    ["/", ["ホーム"]],
    ["/questions/abc", ["質問"]],
    // /questions のリダイレクト先。「議案」（/sessions）を点灯させない
    ["/sessions/r8-4/questions", ["質問"]],
    ["/sessions", ["議案"]],
    ["/sessions/r8-4/bills", ["議案"]],
    ["/bills/abc", ["議案"]],
    ["/committees/keizai-shinko/4671", ["委員会"]],
    ["/press-conferences/2026-11-16", ["市長会見"]],
    ["/budget/r8-1", ["予算"]],
    ["/jimu-jigyo/r7", ["予算"]],
    // 前方一致だけで誤判定しない
    ["/budgets", []],
    ["/faq", []],
    ["/election/2026", []],
  ])("%s の現在地は %j", (pathname, labels) => {
    expect(activeLabels(pathname)).toEqual(labels);
  });
});

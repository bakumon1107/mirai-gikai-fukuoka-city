import { describe, expect, it } from "vitest";
import { formatBudgetAxis, shortShubetsu } from "./budget-axis";

describe("formatBudgetAxis", () => {
  it("1億円以上は億で表す", () => {
    expect(formatBudgetAxis(1_500_000)).toBe("15億");
    expect(formatBudgetAxis(150_000)).toBe("1.5億");
  });

  it("1万円以上1億円未満は万で表す", () => {
    expect(formatBudgetAxis(50_000)).toBe("5,000万");
    expect(formatBudgetAxis(4_008)).toBe("401万");
  });

  it("1万円未満と0は千で表す", () => {
    expect(formatBudgetAxis(5)).toBe("5千");
    expect(formatBudgetAxis(0)).toBe("0千");
  });
});

describe("shortShubetsu", () => {
  it("決算見込だけ「見込」に縮める", () => {
    expect(shortShubetsu("決算見込")).toBe("見込");
    expect(shortShubetsu("決算")).toBe("決算");
    expect(shortShubetsu("予算")).toBe("予算");
  });
});

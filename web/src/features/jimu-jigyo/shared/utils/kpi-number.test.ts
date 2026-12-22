import { describe, expect, it } from "vitest";
import { parseKpiNumber } from "./kpi-number";

describe("parseKpiNumber", () => {
  it("数値はそのまま返す", () => {
    expect(parseKpiNumber(82)).toBe(82);
    expect(parseKpiNumber(0)).toBe(0);
  });

  it("末尾の % や桁区切り、全角の文字を吸収する", () => {
    expect(parseKpiNumber("66.7%")).toBe(66.7);
    expect(parseKpiNumber("９１．４％")).toBe(91.4);
    expect(parseKpiNumber("1,234")).toBe(1234);
    expect(parseKpiNumber(" 12 ")).toBe(12);
  });

  it("数値として読めない値は null", () => {
    expect(parseKpiNumber(null)).toBeNull();
    expect(parseKpiNumber(undefined)).toBeNull();
    expect(parseKpiNumber("未調査")).toBeNull();
    expect(parseKpiNumber("R8年度算出")).toBeNull();
    expect(parseKpiNumber("5.3%（R5年度）")).toBeNull();
    expect(parseKpiNumber("")).toBeNull();
    expect(parseKpiNumber(Number.NaN)).toBeNull();
  });
});

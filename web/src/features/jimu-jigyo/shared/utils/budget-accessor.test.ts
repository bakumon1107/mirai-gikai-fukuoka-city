import { describe, expect, it } from "vitest";
import type { JimuJigyoData } from "../types/jimu-jigyo";
import { sumCurrentBudget } from "./budget-accessor";

function record(
  name: string,
  r7: number,
  共有先: string | null = null
): JimuJigyoData {
  return {
    事業名: name,
    所管課: "課",
    事業費_千円: {
      明細: [
        {
          年度: "R6",
          種別: "決算",
          会計区分: null,
          歳出: 1,
          特定財源: 0,
          一般財源: 1,
        },
        {
          年度: "R7",
          種別: "決算見込",
          会計区分: null,
          歳出: r7,
          特定財源: 0,
          一般財源: r7,
        },
      ],
      備考: null,
      共有先,
    },
  };
}

describe("sumCurrentBudget", () => {
  it("当年度の歳出を合計する", () => {
    expect(sumCurrentBudget([record("A", 100), record("B", 50)], "r7")).toBe(
      150
    );
  });

  it("別の事業と同じ予算を記載している事業は合計に含めない", () => {
    const records = [
      record("保育士就労継続支援事業", 4008),
      record("保育士就職・就労継続支援事業", 4008, "保育士就労継続支援事業"),
      record("C", 10),
    ];
    expect(sumCurrentBudget(records, "r7")).toBe(4018);
  });

  it("事業費が無い事業は 0 として扱う", () => {
    const noBudget: JimuJigyoData = { 事業名: "D", 所管課: "課" };
    expect(sumCurrentBudget([noBudget, record("A", 7)], "r7")).toBe(7);
  });
});

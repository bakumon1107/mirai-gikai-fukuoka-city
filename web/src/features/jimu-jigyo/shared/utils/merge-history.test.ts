import { describe, expect, it } from "vitest";
import type { BudgetMeisai, JimuJigyoData } from "../types/jimu-jigyo";
import { mergeWithHistory, normalizeKpiName } from "./merge-history";

function meisai(
  年度: string,
  種別: BudgetMeisai["種別"],
  歳出: number
): BudgetMeisai {
  return {
    年度: 年度 as BudgetMeisai["年度"],
    種別,
    会計区分: null,
    歳出,
    特定財源: 0,
    一般財源: 歳出,
  };
}

const r6: JimuJigyoData = {
  事業名: "クルーズ船誘致事業",
  所管課: "港湾企画課",
  事業概要: { 実施内容: "R6の実施内容" },
  指標: {
    活動指標: [
      {
        内容: "海外コンベンション参加回数",
        目標: { R5: 3, R6: 3, 最終年度: "R年度" },
        実績: { R5: 3, R6: 2 },
        達成率: { R5: "100.0%", R6: "66.7%" },
      },
    ],
    成果指標: [
      {
        内容: "外航クルーズ客船の初寄港回数（暦年）",
        目標: { R4: 5, R5: 8, R6: 8 },
        実績: { R4: 4, R5: 12, R6: 12 },
      },
    ],
  },
  事業費_千円: {
    明細: [
      meisai("R4", "決算", 2000),
      meisai("R5", "決算", 3681),
      meisai("R6", "決算見込", 3046),
      meisai("R7", "予算", 4975),
    ],
    備考: null,
  },
};

const r7: JimuJigyoData = {
  事業名: "クルーズ誘致事業",
  所管課: "旅客振興課",
  事業概要: { 実施内容: "R7の実施内容" },
  指標: {
    活動指標: [
      {
        // 全角数字・空白の違いがあっても同じ指標として扱う
        内容: "海外コンベンション 参加回数",
        目標: { R6: 3, R7: 3, R8: 3, 最終年度: "R年度" },
        実績: { R6: 2, R7: 3 },
        達成率: { R6: "66.7%", R7: "100.0%" },
      },
      {
        内容: "R7から追加された指標",
        目標: { R6: null, R7: 10 },
        実績: { R6: null, R7: 7 },
      },
    ],
    成果指標: [
      {
        内容: "外航クルーズ客船の初寄港回数（暦年）",
        // 当年度シートで R6 が空欄のときは過去の値で補う
        目標: { R6: null, R7: 8, R8: 8 },
        実績: { R6: null, R7: 4 },
      },
    ],
  },
  事業費_千円: {
    明細: [
      meisai("R6", "決算", 3046),
      meisai("R7", "決算見込", 2154),
      meisai("R8", "予算", 5932),
    ],
    備考: null,
  },
};

describe("normalizeKpiName", () => {
  it("全角半角と空白の違いを吸収する", () => {
    expect(normalizeKpiName("ＫＰＩ １ 件数")).toBe(
      normalizeKpiName("KPI1件数")
    );
  });
});

describe("mergeWithHistory", () => {
  it("previous が無ければ current をそのまま返す", () => {
    expect(mergeWithHistory(r7, null)).toBe(r7);
  });

  it("本文は当年度のものを使う", () => {
    const merged = mergeWithHistory(r7, r6);
    expect(merged.事業名).toBe("クルーズ誘致事業");
    expect(merged.所管課).toBe("旅客振興課");
    expect(merged.事業概要?.実施内容).toBe("R7の実施内容");
  });

  it("同じ名前の KPI に過年度の実績・目標・達成率を補う", () => {
    const kpi = mergeWithHistory(r7, r6).指標?.活動指標?.[0];
    expect(kpi?.実績).toEqual({ R5: 3, R6: 2, R7: 3 });
    expect(kpi?.目標).toMatchObject({ R5: 3, R6: 3, R7: 3, R8: 3 });
    expect(kpi?.達成率).toEqual({
      R5: "100.0%",
      R6: "66.7%",
      R7: "100.0%",
    });
  });

  it("実績は当年度シートの値を優先し、空欄なら過去の値で補う", () => {
    const kpi = mergeWithHistory(r7, r6).指標?.成果指標?.[0];
    expect(kpi?.実績).toEqual({ R4: 4, R5: 12, R6: 12, R7: 4 });
  });

  it("目標・達成率は当年度シートに載る年度（空欄を含む）を過去分で補わない", () => {
    const kpi = mergeWithHistory(r7, r6).指標?.成果指標?.[0];
    // R6 は当年度シートに空欄で載っているので、R6 シートの目標 8 は持ち込まない
    expect(kpi?.目標).toEqual({ R4: 5, R5: 8, R6: null, R7: 8, R8: 8 });
  });

  it("目標の置き方が違う過去シートの同じ年度の達成率を混ぜない", () => {
    const current: JimuJigyoData = {
      ...r7,
      指標: {
        成果指標: [
          {
            内容: "将来の夢をもつ児童の割合",
            目標: { R6: null, R7: 83.2 },
            実績: { R6: 83, R7: 83.2 },
            達成率: { R6: null, R7: "100.0%" },
          },
        ],
      },
    };
    const prev: JimuJigyoData = {
      ...r6,
      指標: {
        成果指標: [
          {
            内容: "将来の夢をもつ児童の割合",
            目標: { R5: 89, R6: 89 },
            実績: { R5: 81, R6: 83 },
            達成率: { R5: "91.0%", R6: "93.3%" },
          },
        ],
      },
    };
    const kpi = mergeWithHistory(current, prev).指標?.成果指標?.[0];
    expect(kpi?.達成率).toEqual({ R5: "91.0%", R6: null, R7: "100.0%" });
    expect(kpi?.目標).toEqual({ R5: 89, R6: null, R7: 83.2 });
  });

  it("最終年度などの年度以外のキーは過去分から持ち込まない", () => {
    const prev: JimuJigyoData = {
      ...r6,
      指標: {
        成果指標: [
          {
            内容: "外航クルーズ客船の初寄港回数（暦年）",
            目標: { R6: 8, 最終年度: "R8年度", 最終年度目標値: 10 },
          },
        ],
      },
    };
    const kpi = mergeWithHistory(r7, prev).指標?.成果指標?.[0];
    expect(kpi?.目標?.最終年度).toBeUndefined();
    expect(kpi?.目標?.最終年度目標値).toBeUndefined();
  });

  it("対応する過去の KPI が無い指標はそのまま", () => {
    const kpi = mergeWithHistory(r7, r6).指標?.活動指標?.[1];
    expect(kpi).toEqual(r7.指標?.活動指標?.[1]);
  });

  it("事業費は当年度シートより古い年度だけを過去分から補い、年度順に並べる", () => {
    const rows = mergeWithHistory(r7, r6).事業費_千円?.明細;
    expect(rows?.map((m) => `${m.年度}${m.種別}${m.歳出}`)).toEqual([
      "R4決算2000",
      "R5決算3681",
      "R6決算3046",
      "R7決算見込2154",
      "R8予算5932",
    ]);
  });

  it("事業費を持たない過去分（KPI だけ引き継ぐ場合）では事業費を変えない", () => {
    const merged = mergeWithHistory(r7, { 指標: r6.指標 });
    expect(merged.事業費_千円).toEqual(r7.事業費_千円);
    expect(merged.指標?.活動指標?.[0]?.実績?.R5).toBe(3);
  });

  it("過去分を古い年度へ順に重ねると、新しいシートの値を優先して推移がつながる", () => {
    const r5Sheet: Pick<JimuJigyoData, "指標" | "事業費_千円"> = {
      指標: {
        活動指標: [
          {
            内容: "海外コンベンション参加回数",
            実績: { R4: 1, R5: 99 },
          },
        ],
      },
    };
    const kpi = [r6, r5Sheet].reduce<JimuJigyoData>(
      (acc, prev) => mergeWithHistory(acc, prev),
      r7
    ).指標?.活動指標?.[0];
    // R5 は R6 シートの値（3）が先に入るので、R5 シートの 99 では上書きしない
    expect(kpi?.実績).toMatchObject({ R4: 1, R5: 3 });
  });

  it("元のオブジェクトを書き換えない", () => {
    const before = JSON.stringify(r7);
    mergeWithHistory(r7, r6);
    expect(JSON.stringify(r7)).toBe(before);
  });
});

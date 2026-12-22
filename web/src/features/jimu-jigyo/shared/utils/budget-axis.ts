import type { BudgetShubetsu } from "../types/jimu-jigyo";

/**
 * 予算グラフの縦軸ラベル。値は千円単位。スマートフォン幅でも欠けないよう
 * 「150億」「5,000万」「800千」のように短くする。
 */
export function formatBudgetAxis(senYen: number): string {
  const abs = Math.abs(senYen);
  if (abs >= 100_000) {
    // 1億円 = 100,000千円
    const oku = senYen / 100_000;
    return `${Number.isInteger(oku) ? oku.toLocaleString() : oku.toFixed(1)}億`;
  }
  if (abs >= 10) {
    // 1万円 = 10千円
    return `${Math.round(senYen / 10).toLocaleString()}万`;
  }
  return `${senYen.toLocaleString()}千`;
}

/** 横軸の種別ラベル（決算見込は長いので「見込」に縮める） */
export function shortShubetsu(shubetsu: BudgetShubetsu): string {
  return shubetsu === "決算見込" ? "見込" : shubetsu;
}

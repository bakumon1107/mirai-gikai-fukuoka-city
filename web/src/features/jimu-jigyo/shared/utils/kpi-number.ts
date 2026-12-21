/**
 * KPI の目標・実績の値を、グラフに描ける数値にする。
 * 取込年度によって「66.7%」「1,234」のような文字列で入っているものがあるので、
 * 全角半角・桁区切り・末尾の % を吸収する。「未調査」「R8年度算出」などは null。
 */
export function parseKpiNumber(val: unknown): number | null {
  if (val === null || val === undefined) return null;
  if (typeof val === "number") return Number.isFinite(val) ? val : null;
  if (typeof val !== "string") return null;
  const t = val.normalize("NFKC").replace(/[,\s]/g, "");
  const m = /^(-?\d+(?:\.\d+)?)%?$/.exec(t);
  return m ? Number(m[1]) : null;
}

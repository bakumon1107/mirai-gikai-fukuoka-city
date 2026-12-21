import "server-only";
import { createAdminClient } from "@mirai-gikai/supabase";
import type {
  JimuJigyoAnalysis,
  JimuJigyoData,
  JimuJigyoRecord,
} from "../../shared/types/jimu-jigyo";
import { analyzeJimuJigyo } from "../../shared/utils/analysis";
import { sumCurrentBudget } from "../../shared/utils/budget-accessor";

// 年度メタデータ: 新年度追加時はここだけ変更する（新しい年度を先頭に）
export const YEAR_METADATA = [
  {
    slug: "r7",
    label: "令和7年度（2025年度）",
    description: "277事業の執行状況を分析",
    fiscalYear: 2025,
  },
  {
    slug: "r6",
    label: "令和6年度（2024年度）",
    description: "74事業の執行状況を分析",
    fiscalYear: 2024,
  },
] as const;

export type JimuJigyoYear = (typeof YEAR_METADATA)[number]["slug"];

export const AVAILABLE_YEARS = YEAR_METADATA.map(
  (m) => m.slug
) as JimuJigyoYear[];

export function isValidYear(year: string): year is JimuJigyoYear {
  return (AVAILABLE_YEARS as string[]).includes(year);
}

export function getYearLabel(year: JimuJigyoYear): string {
  return (
    YEAR_METADATA.find((m) => m.slug === year)?.label ?? year.toUpperCase()
  );
}

function getFiscalYear(year: JimuJigyoYear): number {
  return YEAR_METADATA.find((m) => m.slug === year)?.fiscalYear ?? 2024;
}

const cache = new Map<JimuJigyoYear, JimuJigyoRecord[]>();
// .in() に並べる item_id の上限（URL が長くなりすぎないように分けて取る）
const ITEM_ID_CHUNK = 50;

export async function loadJimuJigyoList(
  year: JimuJigyoYear
): Promise<JimuJigyoRecord[]> {
  const cached = cache.get(year);
  if (cached) return cached;

  const supabase = createAdminClient();
  const fiscalYear = getFiscalYear(year);

  // 当年度データを持つ items だけを、年度の本文・分析文と一緒に取得する
  // （item_id を .in() で並べると件数が多い年度で URL が長くなりすぎるため埋め込みで取る）
  const { data: fyRows, error } = await supabase
    .from("jimu_jigyo_fiscal_years")
    .select("item_id, analysis_json, raw_data, jimu_jigyo_items!inner(slug)")
    .eq("fiscal_year", fiscalYear);

  if (error || !fyRows) {
    console.error("Failed to load jimu_jigyo_fiscal_years:", error?.message);
    return [];
  }

  // 年度ごとの本文が無い行（本文を年度別に持つ前に取り込んだ年度）だけ、
  // items.raw_data を取りに行く（両方を毎回読むとデータ量が倍になるため）
  const missingIds = fyRows
    .filter((fy) => fy.raw_data == null)
    .map((fy) => fy.item_id);
  const itemRaw = new Map<string, unknown>();
  for (let i = 0; i < missingIds.length; i += ITEM_ID_CHUNK) {
    const ids = missingIds.slice(i, i + ITEM_ID_CHUNK);
    const { data: items, error: itemError } = await supabase
      .from("jimu_jigyo_items")
      .select("id, raw_data")
      .in("id", ids);
    if (itemError) {
      console.error("Failed to load jimu_jigyo_items:", itemError.message);
      return [];
    }
    for (const it of items ?? []) itemRaw.set(it.id, it.raw_data);
  }

  const records: JimuJigyoRecord[] = fyRows.flatMap((fy) => {
    const item = fy.jimu_jigyo_items;
    const jimuData = (fy.raw_data ??
      itemRaw.get(fy.item_id) ??
      null) as unknown as JimuJigyoData | null;
    if (!jimuData?.事業名) return [];
    const analysis =
      (fy.analysis_json as JimuJigyoAnalysis | null) ??
      analyzeJimuJigyo(jimuData, year);
    return [{ ...jimuData, id: item?.slug ?? fy.item_id, analysis }];
  });

  // 0 件はキャッシュしない（取込前にアクセスされても、取込後に読み直せるように）
  if (records.length > 0) cache.set(year, records);
  return records;
}

export type DirectionSummary = {
  total: number;
  kpiUp: number;
  kpiDown: number;
  kpiFlat: number;
  kpiUnknown: number;
  budgetUp: number;
  budgetDown: number;
  efficiencyUp: number;
  efficiencyDown: number;
  totalBudgetManYen: number;
};

export async function getDirectionSummary(
  records: JimuJigyoRecord[],
  year: JimuJigyoYear
): Promise<DirectionSummary> {
  const totalBudget = sumCurrentBudget(records, year);
  let kpiUp = 0,
    kpiDown = 0,
    kpiFlat = 0,
    kpiUnknown = 0;
  let budgetUp = 0,
    budgetDown = 0;
  let efficiencyUp = 0,
    efficiencyDown = 0;

  for (const r of records) {
    const kd = r.analysis.kpi.direction;
    if (kd === "up") kpiUp++;
    else if (kd === "down") kpiDown++;
    else if (kd === "flat") kpiFlat++;
    else kpiUnknown++;

    if (r.analysis.budget.direction === "up") budgetUp++;
    else if (r.analysis.budget.direction === "down") budgetDown++;

    if (r.analysis.efficiency.direction === "up") efficiencyUp++;
    else if (r.analysis.efficiency.direction === "down") efficiencyDown++;
  }

  return {
    total: records.length,
    kpiUp,
    kpiDown,
    kpiFlat,
    kpiUnknown,
    budgetUp,
    budgetDown,
    efficiencyUp,
    efficiencyDown,
    totalBudgetManYen: Math.round(totalBudget / 100),
  };
}

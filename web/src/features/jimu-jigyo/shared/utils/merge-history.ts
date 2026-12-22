import type { BudgetMeisai, JimuJigyoData, KpiItem } from "../types/jimu-jigyo";

type YearValues = Partial<Record<string, string | number | null>>;

/** KPI名の表記ゆれ（全角半角・空白）を吸収して突合するためのキー */
export function normalizeKpiName(name: string): string {
  return name.normalize("NFKC").replace(/\s/g, "");
}

function reiwaNum(key: string): number | null {
  const m = /^R(\d+)$/.exec(key);
  return m ? Number(m[1]) : null;
}

/**
 * 目標・達成率を過去分から補うのは、当年度シートの KPI が載せている最も古い年度
 * より前の年だけ。当年度シートが載せている年度（空欄を含む）は当年度シートの値を
 * 使う。年度ごとに目標の置き方が違うことがあり、同じ年度の達成率を混ぜると比較が
 * 崩れるため。実績は年度ごとに一つの事実なので、空欄ならどの年度でも補う
 */
function kpiCutoff(kpi: KpiItem): number {
  const years = [
    ...Object.keys(kpi.実績 ?? {}),
    ...Object.keys(kpi.達成率 ?? {}),
  ]
    .map(reiwaNum)
    .filter((n): n is number => n !== null);
  return years.length > 0 ? Math.min(...years) : Number.POSITIVE_INFINITY;
}

/** 年度キー（R5 等）が cutoff より古いものだけ、空（null/undefined）なら過去の値で補う */
function mergeYearValues<T extends YearValues>(
  current: T | undefined,
  previous: T | undefined,
  cutoff: number
): T | undefined {
  if (!previous) return current;
  const merged: YearValues = { ...(current ?? {}) };
  for (const [key, value] of Object.entries(previous)) {
    const n = reiwaNum(key);
    // 最終年度・最終年度目標値などは当年度シートの値だけを使う
    if (n === null || n >= cutoff) continue;
    if (merged[key] === null || merged[key] === undefined) {
      merged[key] = value;
    }
  }
  return merged as T;
}

function mergeKpis(
  current: KpiItem[] | undefined,
  previous: KpiItem[] | undefined
): KpiItem[] | undefined {
  if (!current) return current;
  const prevByName = new Map(
    (previous ?? []).map((k) => [normalizeKpiName(k.内容), k])
  );
  return current.map((kpi) => {
    const prev = prevByName.get(normalizeKpiName(kpi.内容));
    if (!prev) return kpi;
    const cutoff = kpiCutoff(kpi);
    return {
      ...kpi,
      目標: mergeYearValues(kpi.目標, prev.目標, cutoff),
      実績: mergeYearValues(kpi.実績, prev.実績, Number.POSITIVE_INFINITY),
      達成率: mergeYearValues(kpi.達成率, prev.達成率, cutoff),
    };
  });
}

function mergeBudget(
  current: BudgetMeisai[],
  previous: BudgetMeisai[]
): BudgetMeisai[] {
  const years = current
    .map((m) => reiwaNum(m.年度))
    .filter((n): n is number => n !== null);
  const oldest =
    years.length > 0 ? Math.min(...years) : Number.POSITIVE_INFINITY;
  // 当年度シートに載っていない、より古い年度の行だけを過去分から補う
  const older = previous.filter((m) => {
    const n = reiwaNum(m.年度);
    return n !== null && n < oldest;
  });
  return [...older, ...current].sort(
    (a, b) => (reiwaNum(a.年度) ?? 0) - (reiwaNum(b.年度) ?? 0)
  );
}

/**
 * 新年度の点検シート（current）に、前年度までの raw_data（previous）が持つ
 * 過年度の KPI 実績・目標と事業費を補って、推移を見られる形にする。
 * 本文（事業概要・ロジックモデル等）は current のものだけを使う。
 */
export function mergeWithHistory(
  current: JimuJigyoData,
  previous: Pick<JimuJigyoData, "指標" | "事業費_千円"> | null | undefined
): JimuJigyoData {
  if (!previous) return current;
  const merged: JimuJigyoData = { ...current };

  if (current.指標) {
    merged.指標 = {
      ...current.指標,
      活動指標: mergeKpis(current.指標.活動指標, previous.指標?.活動指標),
      成果指標: mergeKpis(current.指標.成果指標, previous.指標?.成果指標),
    };
  }

  if (current.事業費_千円) {
    merged.事業費_千円 = {
      ...current.事業費_千円,
      明細: mergeBudget(
        current.事業費_千円.明細,
        previous.事業費_千円?.明細 ?? []
      ),
    };
  }

  return merged;
}

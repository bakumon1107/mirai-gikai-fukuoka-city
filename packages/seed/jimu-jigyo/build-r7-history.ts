import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import type {
  JimuJigyoData,
  KpiItem,
} from "../../../web/src/features/jimu-jigyo/shared/types/jimu-jigyo";

/**
 * R7 で新しく取り込む事業（R6 までに取り込んでいないもの）に、過年度の点検シート
 * （令和6・5・4年度実施分）から KPI 実績と事業費の推移を補うための
 * jimu-jigyo-r7-history.json を作る。import-r7-data.ts がこれを読んで
 * mergeWithHistory で R7 シートに重ねる。
 *
 * 入力:
 *   - <past_dir>/r{6,5,4}json/jimu-jigyo-r{N}-*.json … parse-sheet-pdf.py で各年度の PDF から作ったもの
 *     （大きいのでリポジトリには置かない）
 *   - packages/seed/fukuoka/jimu-jigyo-r7-matching.json … 既存事業との対応（これらは対象外）
 *   - packages/seed/fukuoka/jimu-jigyo-r7-history-matching.json … 名前が変わった事業の対応（目視確認済み）
 *       kpi_only: true は、R7 で他事業と統合された等で範囲が違うもの。事業費は引き継がず、
 *       指標名が一致する KPI だけ引き継ぐ
 *
 * 突合: 上記の対応表 → 事業名の完全一致（全角半角・空白の違いだけ無視）。
 *
 * usage（packages/seed から）:
 *   ./node_modules/.bin/tsx jimu-jigyo/build-r7-history.ts <past_dir>
 */

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, "../fukuoka");
const PAST_YEARS = ["R6", "R5", "R4"] as const;

type PastYear = (typeof PAST_YEARS)[number];

type HistoryMatching = {
  r7_name: string;
  year: PastYear;
  prev_name: string;
  kpi_only: boolean;
}[];

export type HistorySheet = {
  year: PastYear;
  name: string;
  kpi_only: boolean;
  指標: JimuJigyoData["指標"];
  事業費_千円?: JimuJigyoData["事業費_千円"];
};

const normalizeName = (s: string) => s.normalize("NFKC").replace(/\s/g, "");

// R7 シートに載っている年度（R6・R7）は R7 シートの値だけを使う。過年度シートの
// 同じ年度の目標・達成率は目標の置き方が違うことがあり、混ぜると比較が崩れる
const CUTOFF_REIWA = 6;

function keepOlderYears<T extends Record<string, unknown> | undefined>(
  values: T
): T {
  if (!values) return values;
  return Object.fromEntries(
    Object.entries(values).filter(([k]) => {
      const m = /^R(\d+)$/.exec(k);
      return m && Number(m[1]) < CUTOFF_REIWA;
    })
  ) as T;
}

function trimKpis(kpis: KpiItem[] | undefined): KpiItem[] | undefined {
  return kpis?.map((k) => ({
    ...k,
    目標: keepOlderYears(k.目標),
    実績: keepOlderYears(k.実績),
    達成率: keepOlderYears(k.達成率),
  }));
}

function readJson<T>(file: string): T {
  return JSON.parse(fs.readFileSync(file, "utf-8")) as T;
}

/** 局別の個票ファイル（jimu-jigyo-r{N}-{局コード}.json）だけを読む */
function loadSheets(dir: string, prefix: string): JimuJigyoData[] {
  const re = new RegExp(`^${prefix}([a-z]+)\\.json$`);
  return fs
    .readdirSync(dir)
    .filter((f) => re.test(f))
    .filter((f) => !/-(matching|analysis|history)\.json$/.test(f))
    .sort()
    .flatMap((f) => readJson<JimuJigyoData[]>(path.join(dir, f)));
}

function main() {
  const pastDir = process.argv[2];
  if (!pastDir) {
    console.error("usage: build-r7-history.ts <past_dir>");
    process.exit(1);
  }

  const linked = new Set(
    readJson<{ r7_name: string }[]>(
      path.join(DATA_DIR, "jimu-jigyo-r7-matching.json")
    ).map((m) => m.r7_name)
  );
  const manual = readJson<HistoryMatching>(
    path.join(DATA_DIR, "jimu-jigyo-r7-history-matching.json")
  );
  const r7New = loadSheets(DATA_DIR, "jimu-jigyo-r7-").filter(
    (d) => !linked.has(d.事業名)
  );

  const problems: string[] = [];
  const result: Record<string, HistorySheet[]> = {};
  const stats: Record<string, { exact: number; manual: number }> = {};

  for (const year of PAST_YEARS) {
    const n = year.slice(1);
    const sheets = loadSheets(
      path.join(pastDir, `r${n}json`),
      `jimu-jigyo-r${n}-`
    );
    const byNorm = new Map<string, JimuJigyoData[]>();
    for (const s of sheets) {
      const k = normalizeName(s.事業名);
      byNorm.set(k, [...(byNorm.get(k) ?? []), s]);
    }
    const byName = new Map(sheets.map((s) => [s.事業名, s]));
    stats[year] = { exact: 0, manual: 0 };

    for (const d of r7New) {
      const m = manual.find((x) => x.r7_name === d.事業名 && x.year === year);
      let sheet: JimuJigyoData | undefined;
      let kpiOnly = false;
      if (m) {
        sheet = byName.get(m.prev_name);
        if (!sheet) {
          problems.push(`${year} に対応表の事業がない: ${m.prev_name}`);
          continue;
        }
        kpiOnly = m.kpi_only;
        stats[year].manual++;
      } else {
        const hits = byNorm.get(normalizeName(d.事業名)) ?? [];
        if (hits.length > 1) {
          problems.push(`${year} に同名の事業が複数: ${d.事業名}`);
          continue;
        }
        sheet = hits[0];
        if (sheet) stats[year].exact++;
      }
      if (!sheet) continue;
      result[d.事業名] ??= [];
      result[d.事業名].push({
        year,
        name: sheet.事業名,
        kpi_only: kpiOnly,
        指標: sheet.指標 && {
          ...sheet.指標,
          活動指標: trimKpis(sheet.指標.活動指標),
          成果指標: trimKpis(sheet.指標.成果指標),
        },
        ...(kpiOnly ? {} : { 事業費_千円: sheet.事業費_千円 }),
      });
    }
  }

  for (const m of manual) {
    if (!r7New.some((d) => d.事業名 === m.r7_name))
      problems.push(`対応表の R7 事業名が新規事業にない: ${m.r7_name}`);
  }

  console.log("突合:", stats);
  console.log(
    `新規 ${r7New.length} 事業のうち、過年度シートが見つかったもの ${Object.keys(result).length} 事業`
  );
  if (problems.length > 0) {
    console.error("❌ 問題:");
    for (const p of problems) console.error(`  - ${p}`);
    process.exit(1);
  }

  const out = path.join(DATA_DIR, "jimu-jigyo-r7-history.json");
  fs.writeFileSync(out, `${JSON.stringify(result, null, 2)}\n`);
  console.log(`✅ ${out}`);
}

main();

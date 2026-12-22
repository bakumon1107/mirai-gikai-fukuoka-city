import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { createAdminClient } from "@mirai-gikai/supabase";
import type {
  JimuJigyoAnalysis,
  JimuJigyoData,
  KpiItem,
} from "../../../web/src/features/jimu-jigyo/shared/types/jimu-jigyo";
import { analyzeJimuJigyo } from "../../../web/src/features/jimu-jigyo/shared/utils/analysis";
import { mergeWithHistory } from "../../../web/src/features/jimu-jigyo/shared/utils/merge-history";
import { isPrerenderableSlug } from "../../../web/src/features/jimu-jigyo/shared/utils/prerender-slug";
import type { HistorySheet } from "./build-r7-history";

/**
 * 令和7年度実施分（fiscal_year 2025）の事務事業点検データを取り込む。
 *
 * 入力（packages/seed/fukuoka/）:
 *   - jimu-jigyo-r7-{局コード}.json  … parse-sheet-pdf.py で PDF から作った個票
 *   - jimu-jigyo-r7-matching.json   … R6 までの事業（item_code）との対応（目視確認済み）
 *   - jimu-jigyo-r7-analysis.json   … AI 生成の分析文（事業名 → kpi/budget/efficiency の text）
 *
 * やること:
 *   1. 局マスター: 道路下水道局を追加し、局名を福岡市の実際の名称に直す
 *   2. 既存事業の R6（2024）行に、今の items.raw_data を年度別本文として退避する
 *   3. R7 の各事業を、対応する既存事業に紐付ける（無ければ新規作成）
 *      - 本文は R7 シート、KPI・事業費は過年度分を補った形（mergeWithHistory）
 *      - jimu_jigyo_fiscal_years(2025) に本文・分析文・事業費を保存
 *      - items.raw_data / item_name 等は最新年度（R7）に更新（slug は URL 維持のため変えない）
 *   4. KPI 指標と 2025 年度の実績を登録
 *
 * 実行方法（既定は dry-run。書き込むときだけ --apply）:
 *   npx tsx --env-file=.env.production packages/seed/jimu-jigyo/import-r7-data.ts
 *   npx tsx --env-file=.env.production packages/seed/jimu-jigyo/import-r7-data.ts --apply
 */

const FISCAL_YEAR = 2025;
const PREV_FISCAL_YEAR = 2024;
const YEAR_SLUG = "r7";

// 事業名に内訳の経費名まで入っていて URL（slug）が長すぎる事業の短い slug。
// slug はビルド時に事前生成するページのファイル名にもなり、Linux の上限
// （255 バイト）を超えると Vercel のビルドが ENAMETOOLONG で落ちる。
// 表示する事業名は元のまま。
const SLUG_OVERRIDES: Record<string, string> = {
  "アジア美術館の魅力向上（魅力向上経費、快適な通信環境の提供、ゲストキュレーターによる展覧会事業、交流事業、アートのまちづくり推進事業（アジア美術館）、常設展等経費、特別企画展、美術資料購入費、資料購入関連経費、アジア美術資料保存経費）":
    "アジア美術館の魅力向上",
  "福岡100プラザ管理（R7：老人福祉センター管理）・福岡100プラザ事業（重層）（R7:老人福祉センター事業（重層）） ・福岡100プラザ事業（投資）（重層）（R7:老人福祉センター事業（投資）（重層））・高齢者生成ＡＩ活用推進事業":
    "福岡100プラザ管理・事業",
  "美術館の魅力向上（ミュージアムウィーク等経費、快適な通信環境の提供、美術館常設展、教育普及、アートのまちづくり推進事業（美術館）、魅力ある展示空間等の演出、美術館特別企画展、美術品購入、美術品補修）":
    "美術館の魅力向上",
  "第二子以降の保育料無償化（教育・保育給付費、子育て支援施設等利用給付費（認可外）、幼稚園３歳未満児受け入れ促進事業、第２子以降のプレ通園支援事業）":
    "第二子以降の保育料無償化",
  "①サービス付き高齢者向け住宅供給促進事業、高齢者等入居支援事業（②住まいサポートふくおか、③高齢者世帯住替え助成事業）、④子育て世帯住替え助成事業":
    "サービス付き高齢者向け住宅供給促進事業ほか",
};
const IMPORTED_BY = "import-r7-data";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, "../fukuoka");

// 局コード → 福岡市の局名（R6 取込時の局名は他市の名称が混入していたので直す）
const BUREAUS: { code: string; name: string; order: number }[] = [
  { code: "somu", name: "総務企画局", order: 0 },
  { code: "fukushi", name: "福祉局", order: 1 },
  { code: "hoken", name: "保健医療局", order: 2 },
  { code: "kyouiku", name: "教育委員会", order: 3 },
  { code: "kodomo", name: "こども未来局", order: 4 },
  { code: "juto", name: "住宅都市みどり局", order: 5 },
  { code: "keizai", name: "経済観光文化局", order: 6 },
  { code: "kankyo", name: "環境局", order: 7 },
  { code: "shimin", name: "市民局", order: 8 },
  { code: "nousui", name: "農林水産局", order: 9 },
  { code: "kouwan", name: "港湾空港局", order: 10 },
  { code: "douge", name: "道路下水道局", order: 11 },
];

type MatchingEntry = {
  item_code: string;
  r6_name: string;
  r7_name: string;
  r7_bureau_code: string;
  method: "exact" | "renamed";
};

type Direction = "up" | "down" | "flat" | "unknown";

/**
 * 事業名 → 分析文。向き（kpiDirection / effDirection）は、ロジックの判定が
 * 実態と逆になるもの（焼却量など「減るほど良い」指標）や、文章で「評価できない」
 * としたものだけ上書きする
 */
type AnalysisTexts = Record<
  string,
  {
    kpi: string;
    budget: string;
    efficiency: string;
    kpiDirection?: Direction;
    effDirection?: Direction;
  }
>;

type ExistingItem = {
  id: string;
  item_code: string;
  item_name: string;
  bureau_code: string;
  slug: string | null;
  raw_data: unknown;
};

type Supabase = ReturnType<typeof createAdminClient>;

const apply = process.argv.includes("--apply");

function readJson<T>(file: string): T {
  return JSON.parse(fs.readFileSync(path.join(DATA_DIR, file), "utf-8")) as T;
}

function loadR7Items(): { bureauCode: string; data: JimuJigyoData }[] {
  return fs
    .readdirSync(DATA_DIR)
    .filter((f) => /^jimu-jigyo-r7-[a-z]+\.json$/.test(f))
    .filter(
      (f) => !["matching", "analysis", "history"].some((s) => f.includes(s))
    )
    .sort()
    .flatMap((f) => {
      const bureauCode = f.replace("jimu-jigyo-r7-", "").replace(".json", "");
      return readJson<JimuJigyoData[]>(f).map((data) => ({ bureauCode, data }));
    });
}

/** 数値の分析結果（方向・変化率）はロジックで出し、文章だけ AI 生成文に差し替える */
function buildAnalysis(
  data: JimuJigyoData,
  texts: AnalysisTexts[string] | undefined
): JimuJigyoAnalysis {
  const computed = analyzeJimuJigyo(data, YEAR_SLUG);
  if (!texts) return computed;
  // 文章で「評価できない」とした（unknown に上書きした）ものは、画面のバッジに
  // 計算上の変化率を出さない
  const rateFor = (dir: Direction | undefined, rate: number | null) =>
    dir === "unknown" ? null : rate;
  return {
    kpi: {
      ...computed.kpi,
      direction: texts.kpiDirection ?? computed.kpi.direction,
      changeRate: rateFor(texts.kpiDirection, computed.kpi.changeRate),
      text: texts.kpi,
    },
    budget: { ...computed.budget, text: texts.budget },
    efficiency: {
      ...computed.efficiency,
      direction: texts.effDirection ?? computed.efficiency.direction,
      changeRate: rateFor(
        texts.effDirection,
        computed.efficiency.changeRate
      ),
      text: texts.efficiency,
    },
  };
}

function currentBudget(data: JimuJigyoData) {
  const rows = data.事業費_千円?.明細 ?? [];
  const cur =
    rows.find((m) => m.年度 === "R7" && m.会計区分 === null) ??
    rows.find((m) => m.年度 === "R7");
  const next =
    rows.find((m) => m.年度 === "R8" && m.種別 === "予算" && m.会計区分 === null) ??
    rows.find((m) => m.年度 === "R8" && m.種別 === "予算");
  return { cur, next };
}

async function must<T>(
  label: string,
  p: PromiseLike<{ data: T; error: { message: string } | null }>
): Promise<T> {
  const { data, error } = await p;
  if (error) throw new Error(`${label}: ${error.message}`);
  return data;
}

async function importKpis(
  supabase: Supabase,
  itemId: string,
  kpis: KpiItem[] | undefined,
  kpiTypeId: string
): Promise<number> {
  let count = 0;
  for (const [i, kpi] of (kpis ?? []).entries()) {
    if (!kpi.内容) continue;
    const rows = await must(
      `upsert kpi item ${kpi.内容}`,
      supabase
        .from("jimu_jigyo_kpi_items")
        .upsert(
          {
            item_id: itemId,
            kpi_type_id: kpiTypeId,
            kpi_name: kpi.内容,
            kpi_order: i,
          },
          { onConflict: "item_id,kpi_type_id,kpi_name" }
        )
        .select("id")
    );
    const kpiItemId = rows?.[0]?.id;
    if (!kpiItemId) throw new Error(`kpi item id missing: ${kpi.内容}`);
    const target = kpi.目標?.R7;
    const actual = kpi.実績?.R7;
    const rate = kpi.達成率?.R7;
    await must(
      `upsert kpi result ${kpi.内容}`,
      supabase.from("jimu_jigyo_kpi_results").upsert(
        {
          kpi_item_id: kpiItemId,
          fiscal_year: FISCAL_YEAR,
          target_value: target != null ? JSON.stringify(target) : null,
          actual_value: actual != null ? JSON.stringify(actual) : null,
          achievement_rate: rate != null ? String(rate) : null,
        },
        { onConflict: "kpi_item_id,fiscal_year" }
      )
    );
    count++;
  }
  return count;
}

async function main() {
  const r7Items = loadR7Items();
  const matching = readJson<MatchingEntry[]>("jimu-jigyo-r7-matching.json");
  const analysisPath = path.join(DATA_DIR, "jimu-jigyo-r7-analysis.json");
  const analysisTexts: AnalysisTexts = fs.existsSync(analysisPath)
    ? readJson<AnalysisTexts>("jimu-jigyo-r7-analysis.json")
    : {};
  // 新規事業の過年度分（build-r7-history.ts で作成。R6 → R5 → R4 の順）
  const history = readJson<Record<string, HistorySheet[]>>(
    "jimu-jigyo-r7-history.json"
  );

  const supabase = createAdminClient();
  const existing = await must(
    "load items",
    supabase
      .from("jimu_jigyo_items")
      .select("id, item_code, item_name, bureau_code, slug, raw_data")
  );
  const byCode = new Map(
    (existing as ExistingItem[]).map((it) => [it.item_code, it])
  );
  const matchByName = new Map(matching.map((m) => [m.r7_name, m]));
  // R6（2024）行。raw_data は R6 時点の本文（初回の取込でここへ退避する）
  const prevRows = (await must(
    "load R6 fiscal years",
    supabase
      .from("jimu_jigyo_fiscal_years")
      .select("item_id, raw_data")
      .eq("fiscal_year", PREV_FISCAL_YEAR)
  )) as { item_id: string; raw_data: unknown }[];
  const prevRowByItem = new Map(prevRows.map((r) => [r.item_id, r]));

  // ── 事前チェック（dry-run でも必ず通す） ──
  const problems: string[] = [];
  const names = new Set<string>();
  for (const { data } of r7Items) {
    if (names.has(data.事業名)) problems.push(`R7 事業名の重複: ${data.事業名}`);
    names.add(data.事業名);
  }
  for (const m of matching) {
    if (!byCode.has(m.item_code))
      problems.push(`matching の item_code が DB にない: ${m.item_code}`);
    if (!names.has(m.r7_name))
      problems.push(`matching の R7 事業名が JSON にない: ${m.r7_name}`);
  }
  // kpi / budget / efficiency の3つとも空でない文章があるものだけを「作成済み」とする
  const missingAnalysis = r7Items.filter(({ data }) => {
    const t = analysisTexts[data.事業名];
    return !t || [t.kpi, t.budget, t.efficiency].some(
      (s) => typeof s !== "string" || s.trim() === ""
    );
  });
  for (const { data } of r7Items) {
    const shared = data.事業費_千円?.共有先;
    if (shared && (!names.has(shared) || shared === data.事業名))
      problems.push(`事業費の共有先が R7 の事業にない: ${data.事業名} → ${shared}`);
  }
  for (const n of Object.keys(history)) {
    if (!names.has(n)) problems.push(`history の事業名が JSON にない: ${n}`);
    if (matchByName.has(n))
      problems.push(`既存事業に紐付く事業に history がある: ${n}`);
  }
  const unusedAnalysis = Object.keys(analysisTexts).filter((n) => !names.has(n));
  if (unusedAnalysis.length > 0)
    problems.push(`分析文の事業名が JSON にない: ${unusedAnalysis.join(", ")}`);
  const knownBureaus = new Set(BUREAUS.map((b) => b.code));
  for (const { bureauCode } of r7Items) {
    if (!knownBureaus.has(bureauCode))
      problems.push(`未知の局コード: ${bureauCode}`);
  }

  // 新規事業の item_code（局ごとの最大番号の続き）と slug（既存と衝突しないもの）
  const maxNo = new Map<string, number>();
  for (const it of existing as ExistingItem[]) {
    const n = Number(/_(\d+)$/.exec(it.item_code)?.[1] ?? 0);
    maxNo.set(it.bureau_code, Math.max(maxNo.get(it.bureau_code) ?? 0, n));
  }
  const usedSlugs = new Set(
    (existing as ExistingItem[]).map((it) => it.slug).filter(Boolean)
  );

  // 前回の実行で新規作成済みの R7 事業（再実行時に二重作成しないため）
  const matchedCodes = new Set(matching.map((m) => m.item_code));
  const insertedByName = new Map<string, ExistingItem>();
  for (const it of existing as ExistingItem[]) {
    if (matchedCodes.has(it.item_code)) continue;
    const key = `${it.bureau_code}\u0000${it.item_name}`;
    if (insertedByName.has(key))
      problems.push(`同じ局・事業名の事業が DB に複数: ${it.item_name}`);
    insertedByName.set(key, it);
  }

  const plan = r7Items.map(({ bureauCode, data }) => {
    const m = matchByName.get(data.事業名);
    const prev = m
      ? byCode.get(m.item_code)
      : insertedByName.get(`${bureauCode}\u0000${data.事業名}`);
    // R6 までの事業は DB の raw_data（R3〜R6 を持つ）、R7 で新しく加わった事業は
    // 過年度シートで補う（再実行時も DB の raw_data ではなく同じ材料から作り直す）
    // R6 までの事業の過去分は R6 行に退避した本文から取る（items.raw_data は初回の
    // 取込で R7 に上書きされるので、再実行時に使うと古い合成結果を持ち込む）
    const prevRaw = prev
      ? (prevRowByItem.get(prev.id)?.raw_data ?? prev.raw_data)
      : null;
    const merged = m
      ? mergeWithHistory(data, (prevRaw as JimuJigyoData | null) ?? null)
      : (history[data.事業名] ?? []).reduce(
          (acc, sheet) => mergeWithHistory(acc, sheet),
          data
        );
    let itemCode = prev?.item_code;
    let slug = prev?.slug ?? undefined;
    if (!prev) {
      const n = (maxNo.get(bureauCode) ?? 0) + 1;
      maxNo.set(bureauCode, n);
      itemCode = `${bureauCode}_${String(n).padStart(3, "0")}`;
      const base = SLUG_OVERRIDES[data.事業名] ?? data.事業名;
      slug = base;
      if (usedSlugs.has(slug)) slug = `${base}-${YEAR_SLUG}`;
      if (usedSlugs.has(slug)) problems.push(`slug が衝突: ${slug}`);
      usedSlugs.add(slug);
    }
    if (slug && !isPrerenderableSlug(slug))
      problems.push(
        `slug が長すぎる（SLUG_OVERRIDES に短い slug を足す）: ${slug}`
      );
    return { bureauCode, data, merged, prev, match: m, itemCode, slug };
  });

  const matched = plan.filter((p) => p.prev);
  const created = plan.filter((p) => !p.prev);
  const loggedItemIds = new Set(
    (
      await must(
        "load matching logs",
        supabase
          .from("jimu_jigyo_matching_logs")
          .select("item_id")
          .eq("fiscal_year", FISCAL_YEAR)
      )
    )?.map((l) => l.item_id)
  );
  console.log(`📂 ${DATA_DIR}`);
  console.log(
    `R7 個票 ${plan.length} 件 / 既存事業に紐付け ${matched.length} 件 / 新規作成 ${created.length} 件`
  );
  const perBureau: Record<string, number> = {};
  for (const p of plan) perBureau[p.bureauCode] = (perBureau[p.bureauCode] ?? 0) + 1;
  console.log("局別:", perBureau);
  console.log(
    `分析文: ${plan.length - missingAnalysis.length} 件あり / 未作成 ${missingAnalysis.length} 件`
  );
  // 実際に更新するのは、R6 行があって raw_data が空のものだけ
  const noPrevRow = (existing as ExistingItem[]).filter((it) => {
    const row = prevRowByItem.get(it.id);
    return it.raw_data && row && row.raw_data == null;
  });
  console.log(`R6 行への本文退避: 対象 ${noPrevRow.length} 事業`);

  if (problems.length > 0) {
    console.error("\n❌ 事前チェックで問題が見つかりました:");
    for (const p of problems) console.error(`  - ${p}`);
    process.exit(1);
  }

  if (!apply) {
    console.log("\n(dry-run) 書き込みは行っていません。--apply で実行します。");
    if (missingAnalysis.length > 0) {
      console.log(
        `分析文が未作成の事業: ${missingAnalysis
          .slice(0, 5)
          .map((x) => x.data.事業名)
          .join(" / ")} …`
      );
    }
    process.exit(0);
  }

  if (missingAnalysis.length > 0) {
    console.error(
      `❌ 分析文が ${missingAnalysis.length} 件未作成です。jimu-jigyo-r7-analysis.json を揃えてから実行してください。`
    );
    process.exit(1);
  }

  // ── 書き込み ──
  const logRows = await must(
    "create import log",
    supabase
      .from("jimu_jigyo_import_logs")
      .insert({
        fiscal_year: FISCAL_YEAR,
        source_type: "json",
        source_url:
          "https://www.city.fukuoka.lg.jp/soki/s_teisu/shisei/7jisshi_tenkenkekka.html",
        status: "pending",
        imported_by: IMPORTED_BY,
      })
      .select("id")
  );
  const logId = logRows?.[0]?.id;

  // 1. 局マスター
  for (const b of BUREAUS) {
    await must(
      `upsert bureau ${b.code}`,
      supabase.from("jimu_jigyo_bureaus").upsert(
        { bureau_code: b.code, bureau_name: b.name, display_order: b.order },
        { onConflict: "bureau_code" }
      )
    );
    await must(
      `update item bureau_name ${b.code}`,
      supabase
        .from("jimu_jigyo_items")
        .update({ bureau_name: b.name })
        .eq("bureau_code", b.code)
    );
  }
  const bureauName = new Map(BUREAUS.map((b) => [b.code, b.name]));

  // 2. R6 行に今の本文を退避（raw_data が空の行だけ。再実行しても上書きしない）
  for (const it of existing as ExistingItem[]) {
    if (!it.raw_data) continue;
    await must(
      `backfill ${it.item_code}`,
      supabase
        .from("jimu_jigyo_fiscal_years")
        .update({ raw_data: it.raw_data as never })
        .eq("item_id", it.id)
        .eq("fiscal_year", PREV_FISCAL_YEAR)
        .is("raw_data", null)
    );
  }

  const kpiTypes = await must(
    "load kpi types",
    supabase.from("jimu_jigyo_kpi_types").select("id, kpi_type_code")
  );
  const kpiTypeId = new Map(
    (kpiTypes ?? []).map((t) => [t.kpi_type_code, t.id])
  );
  const activityId = kpiTypeId.get("activity");
  const achievementId = kpiTypeId.get("achievement");
  if (!activityId || !achievementId) throw new Error("kpi types missing");

  // 3〜4. 事業ごと
  let inserted = 0;
  let updated = 0;
  let kpiCount = 0;
  const errors: string[] = [];
  for (const p of plan) {
    try {
      const d = p.data;
      const itemFields = {
        item_name: d.事業名,
        bureau_code: p.bureauCode,
        bureau_name: bureauName.get(p.bureauCode) ?? d.所管局 ?? "",
        department_code: d.所管課,
        department_name: d.所管課,
        start_fiscal_year: d.開始年度 ?? null,
        root_law: d.根拠法令 ?? null,
        administrative_plan: d.行政計画 ?? null,
        establishment_trigger: d.事業きっかけ ?? null,
        target_description: d.事業概要?.対象 ?? null,
        target_goal_state: d.事業概要?.対象の目指す状態 ?? null,
        implementation_content: d.事業概要?.実施内容 ?? null,
        achievement_criteria: d.事業概要?.成果見直し判断基準 ?? null,
        activity_output: d.ロジックモデル?.活動アウトプット ?? null,
        result_output: d.ロジックモデル?.結果アウトプット ?? null,
        intermediate_outcome: d.ロジックモデル?.中間アウトカム ?? null,
        final_outcome: d.ロジックモデル?.最終アウトカム ?? null,
        raw_data: p.merged as never,
      };

      let itemId: string;
      if (p.prev) {
        itemId = p.prev.id;
        await must(
          `update item ${p.itemCode}`,
          supabase.from("jimu_jigyo_items").update(itemFields).eq("id", itemId)
        );
        // R6 までの事業に紐付けたときだけ記録する（再実行では重ねて記録しない）
        if (p.match && !loggedItemIds.has(itemId))
          await must(
          `matching log ${p.itemCode}`,
          supabase.from("jimu_jigyo_matching_logs").insert({
            fiscal_year: FISCAL_YEAR,
            item_id: itemId,
            source_item_name: d.事業名,
            source_bureau_code: p.bureauCode,
            source_department_name: d.所管課,
            match_score: p.match?.method === "exact" ? 100 : 80,
            match_method: p.match?.method ?? "exact",
            matched_by: IMPORTED_BY,
          })
        );
        updated++;
      } else {
        const rows = await must(
          `insert item ${p.itemCode}`,
          supabase
            .from("jimu_jigyo_items")
            .insert({ ...itemFields, item_code: p.itemCode ?? "", slug: p.slug })
            .select("id")
        );
        const id = rows?.[0]?.id;
        if (!id) throw new Error("insert returned no id");
        itemId = id;
        inserted++;
      }

      const { cur, next } = currentBudget(p.merged);
      await must(
        `upsert fiscal year ${p.itemCode}`,
        supabase.from("jimu_jigyo_fiscal_years").upsert(
          {
            item_id: itemId,
            fiscal_year: FISCAL_YEAR,
            expenditure_amount: cur?.歳出 ?? null,
            expenditure_type: cur?.種別 ?? null,
            specific_revenue: cur?.特定財源 ?? null,
            general_revenue: cur?.一般財源 ?? null,
            next_year_budget: next?.歳出 ?? null,
            basic_plan_data: (d.基本計画 ?? null) as never,
            administrative_plan_data: (d.行政運営プラン ?? null) as never,
            raw_data: p.merged as never,
            analysis_json: buildAnalysis(
              p.merged,
              analysisTexts[d.事業名]
            ) as never,
            data_source: "福岡市HP（令和7年度事業実施分の事務事業点検実施状況）",
            imported_by: IMPORTED_BY,
          },
          { onConflict: "item_id,fiscal_year" }
        )
      );

      kpiCount += await importKpis(
        supabase,
        itemId,
        d.指標?.活動指標,
        activityId
      );
      kpiCount += await importKpis(
        supabase,
        itemId,
        d.指標?.成果指標,
        achievementId
      );
      process.stdout.write(".");
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      errors.push(`${p.data.事業名}: ${message}`);
      process.stdout.write("x");
    }
  }
  console.log("");

  if (logId) {
    await supabase
      .from("jimu_jigyo_import_logs")
      .update({
        status: errors.length > 0 ? "completed_with_errors" : "completed",
        total_items_processed: plan.length,
        total_items_inserted: inserted,
        total_items_updated: updated,
        error_message: errors.length > 0 ? errors.join("\n") : null,
      })
      .eq("id", logId);
  }

  console.log("========================================");
  console.log(`新規作成 ${inserted} / 既存更新 ${updated} / KPI ${kpiCount}`);
  if (errors.length > 0) {
    console.log(`⚠️ エラー ${errors.length} 件:`);
    for (const e of errors) console.log(`  - ${e}`);
    process.exit(1);
  }
  console.log("✨ 完了");
}

main().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});

-- 事務事業の本文（事業概要・ロジックモデル・KPI・事業費）を年度ごとに持てるようにする。
-- これまでは jimu_jigyo_items.raw_data に1件しか持てず、新年度を取り込むと
-- 過年度のページの本文まで新年度の文面に置き換わってしまっていた。
-- 読み込み側は fiscal_years.raw_data を優先し、無ければ items.raw_data を使う。
ALTER TABLE jimu_jigyo_fiscal_years
  ADD COLUMN IF NOT EXISTS raw_data JSONB;

COMMENT ON COLUMN jimu_jigyo_fiscal_years.raw_data IS 'その年度の点検シートの JimuJigyoData（過年度のKPI・事業費の推移を含む）。NULL のときは jimu_jigyo_items.raw_data を使う';

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JimuJigyoDetailPage } from "@/features/jimu-jigyo/server/components/jimu-jigyo-detail-page";
import {
  getAllJimuJigyoIds,
  loadJimuJigyoDetail,
} from "@/features/jimu-jigyo/server/loaders/load-jimu-jigyo-detail";
import {
  AVAILABLE_YEARS,
  isValidYear,
} from "@/features/jimu-jigyo/server/loaders/load-jimu-jigyo-list";
import { isPrerenderableSlug } from "@/features/jimu-jigyo/shared/utils/prerender-slug";

// generateStaticParams が空でも動的レンダリングにフォールバックする
export const dynamicParams = true;

type Props = {
  params: Promise<{ year: string; id: string }>;
};

export async function generateStaticParams() {
  const result = [];
  for (const year of AVAILABLE_YEARS) {
    const ids = await getAllJimuJigyoIds(year);
    for (const id of ids) {
      // 長すぎる slug はファイル名上限でビルドが落ちるため、動的レンダリングに任せる
      if (!isPrerenderableSlug(id)) continue;
      result.push({ year, id });
    }
  }
  return result;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { year, id } = await params;
  if (!isValidYear(year)) return { title: "事業が見つかりません" };
  const decodedId = decodeURIComponent(id);
  const record = await loadJimuJigyoDetail(year, decodedId);
  if (!record) return { title: "事業が見つかりません" };
  return {
    title: `${record.事業名} | 事務事業評価`,
    description: `${record.所管局}・${record.所管課}が実施する「${record.事業名}」の評価スコアと詳細情報です。`,
  };
}

export default async function Page({ params }: Props) {
  const { year, id } = await params;
  if (!isValidYear(year)) notFound();

  // params.id がエンコードされている場合も考慮してデコード
  const decodedId = decodeURIComponent(id);
  const record = await loadJimuJigyoDetail(year, decodedId);
  if (!record) notFound();
  return (
    <JimuJigyoDetailPage
      record={record}
      basePath={`/jimu-jigyo/${year}`}
      year={year}
    />
  );
}

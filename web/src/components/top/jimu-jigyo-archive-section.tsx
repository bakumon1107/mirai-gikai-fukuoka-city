import Link from "next/link";
import { ArchiveLinkList } from "@/components/archive-link-list";
import { Button } from "@/components/ui/button";

export function JimuJigyoArchiveSection() {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="text-[22px] font-bold text-black leading-[1.48]">
          事務事業評価
        </h2>
        <p className="text-xs text-mirai-text-secondary">
          市が実施する事業のKPI・予算・効率の動向を年度ごとに分析します
        </p>
      </div>

      <ArchiveLinkList
        items={[
          {
            href: "/jimu-jigyo/r7",
            label: "令和7年度（2025年度）事務事業評価",
          },
          {
            href: "/jimu-jigyo/r6",
            label: "令和6年度（2024年度）事務事業評価",
          },
        ]}
      />

      <div className="flex justify-center">
        <Button variant="outline" size="lg" asChild className="rounded-full">
          <Link href="/jimu-jigyo/r7">事務事業評価を一覧で表示</Link>
        </Button>
      </div>
    </div>
  );
}

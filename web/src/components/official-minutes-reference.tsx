import { ExternalLink } from "lucide-react";
import { siteConfig } from "@/config/site.config";

type Props = {
  /** 検索ページの「会議名」で選ぶ分類（例: 本会議＜定例会＞） */
  meetingCategory: string;
  /** 分類の中から探す会議（例: 2026年6月16日の記録） */
  target: string;
};

/**
 * 発言の全文を公式の会議録で確認してもらうための案内。
 * 市のシステムは個別の会議へ直リンクできないため、検索ページと探し方を示す。
 */
export function OfficialMinutesReference({ meetingCategory, target }: Props) {
  return (
    <div className="rounded-2xl border border-mirai-border bg-white p-5">
      <p className="text-sm font-bold text-mirai-text">
        発言の全文は公式の会議録で確認できます
      </p>
      <a
        href={siteConfig.minutesSearchByMeetingUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-primary-accent hover:underline"
      >
        {siteConfig.councilName} 会議録検索システム
        <ExternalLink className="size-3.5" />
      </a>
      <p className="mt-2 text-xs text-mirai-text-muted leading-relaxed">
        「会議名でさがす」で「{meetingCategory}」を選び、{target}
        をご覧ください。
      </p>
    </div>
  );
}

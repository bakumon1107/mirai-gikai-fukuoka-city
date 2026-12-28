import "server-only";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { OfficialMinutesReference } from "@/components/official-minutes-reference";
import { TopicExchanges } from "../../client/components/topic-exchanges";
import type { CommitteeMeetingDetail } from "../../shared/types";
import { formatJapaneseDate } from "../../shared/utils/format-japanese-date";
import { getOfficialMeetingCategory } from "../../shared/utils/official-meeting-category";

type Props = {
  meeting: CommitteeMeetingDetail;
};

export function TranscriptView({ meeting }: Props) {
  return (
    <div className="space-y-8">
      <div>
        <Link
          href={`/committees/${meeting.committeeSlug}/${meeting.sourceDocumentId}`}
          className="inline-flex items-center gap-1 text-sm text-mirai-text-muted hover:text-mirai-text"
        >
          <ArrowLeft className="size-3.5" />
          会議のまとめへ戻る
        </Link>
        <h1 className="mt-3 text-xl sm:text-2xl font-bold text-mirai-text">
          質疑と答弁の要点
        </h1>
        <p className="mt-1 text-sm text-mirai-text-secondary">
          {meeting.committeeName}・{formatJapaneseDate(meeting.meetingDate)}{" "}
          開催
        </p>
        <p className="mt-2 text-xs text-mirai-text-muted">
          会議録をもとに、AIが論点ごとに要約したものです。
        </p>
      </div>

      <TopicExchanges
        topics={meeting.topics.filter((t) => t.exchanges.length > 0)}
      />

      <OfficialMinutesReference
        meetingCategory={getOfficialMeetingCategory(
          meeting.committeeName,
          meeting.committeeType
        )}
        target={`${formatJapaneseDate(meeting.meetingDate)}の記録`}
      />
    </div>
  );
}

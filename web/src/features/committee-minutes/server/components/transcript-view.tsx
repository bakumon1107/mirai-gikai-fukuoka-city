import "server-only";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { OfficialMinutesReference } from "@/components/official-minutes-reference";
import { ChatTranscript } from "../../client/components/chat-transcript";
import type { CommitteeMeetingDetail } from "../../shared/types";
import { buildTranscriptSections } from "../../shared/utils/build-transcript-sections";
import { formatJapaneseDate } from "../../shared/utils/format-japanese-date";
import { getOfficialMeetingCategory } from "../../shared/utils/official-meeting-category";
import { filterReadableSpeeches } from "../../shared/utils/public-speeches";

type Props = {
  meeting: CommitteeMeetingDetail;
};

export function TranscriptView({ meeting }: Props) {
  const sections = buildTranscriptSections(
    filterReadableSpeeches(meeting.speeches),
    meeting.topics
  ).filter((section) => section.speeches.length > 0);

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
          発言のやり取り
        </h1>
        <p className="mt-1 text-sm text-mirai-text-secondary">
          {meeting.committeeName}・{formatJapaneseDate(meeting.meetingDate)}{" "}
          開催
        </p>
        <p className="mt-2 text-xs text-mirai-text-muted">
          会議録の内容を、わかりやすい表現に直して掲載しています。
        </p>
      </div>

      <ChatTranscript sections={sections} />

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

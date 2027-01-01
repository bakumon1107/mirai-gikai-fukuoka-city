import "server-only";
import { ArrowLeft, ArrowRight, CalendarDays, FileText } from "lucide-react";
import Link from "next/link";
import { PageToc, SidebarLayout } from "@/components/layouts/sidebar-layout";
import { OfficialMinutesReference } from "@/components/official-minutes-reference";
import type { CommitteeMeetingDetail } from "../../shared/types";
import { buildTranscriptSections } from "../../shared/utils/build-transcript-sections";
import { getCommitteeTypeLabel } from "../../shared/utils/committee-type";
import { countSpeechTypes } from "../../shared/utils/count-speech-types";
import { formatJapaneseDate } from "../../shared/utils/format-japanese-date";
import { getOfficialMeetingCategory } from "../../shared/utils/official-meeting-category";

type Props = {
  meeting: CommitteeMeetingDetail;
};

export function MeetingDetailView({ meeting }: Props) {
  const transcriptPath = `/committees/${meeting.committeeSlug}/${meeting.sourceDocumentId}/transcript`;
  const hasExchangeSummary = meeting.topics.some((t) => t.exchanges.length > 0);
  const hasExchange = meeting.speeches.some((s) => s.speakerType !== "note");

  // 議題の範囲（seq）で発言を分割し、議題を持つセクションだけを議題リストに使う
  const topicSections = buildTranscriptSections(
    meeting.speeches,
    meeting.topics
  ).filter((section) => section.topic !== null);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4">
        <Link
          href={`/committees/${meeting.committeeSlug}`}
          className="inline-flex items-center gap-1 text-sm text-mirai-text-muted hover:text-mirai-text"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          {meeting.committeeName}の一覧へ戻る
        </Link>
        <div className="rounded-2xl bg-gradient-to-br from-mirai-gradient-start to-mirai-gradient-end px-6 py-6 flex flex-col gap-2">
          <span className="text-xs font-medium text-primary-accent bg-white/70 rounded-full px-3 py-1 w-fit">
            {getCommitteeTypeLabel(meeting.committeeType)}
          </span>
          <h1 className="text-xl sm:text-2xl font-bold text-mirai-text leading-snug">
            {meeting.committeeName}
          </h1>
          <p className="flex items-center gap-1.5 text-sm text-mirai-text-secondary">
            <CalendarDays className="w-4 h-4" />
            {formatJapaneseDate(meeting.meetingDate)} 開催
          </p>
          {meeting.summary && (
            <p className="mt-1 text-sm text-mirai-text-secondary leading-relaxed">
              {meeting.summary}
            </p>
          )}
        </div>
      </div>

      <SidebarLayout
        sidebar={
          topicSections.length > 1 && (
            <PageToc
              title="この日の議題"
              items={topicSections.flatMap(({ topic }) =>
                topic
                  ? [
                      {
                        id: `topic-${topic.topicOrder}`,
                        label: `${topic.topicOrder}. ${topic.title}`,
                      },
                    ]
                  : []
              )}
            />
          )
        }
      >
        <div className="flex flex-col gap-8">
          {topicSections.length === 0 ? (
            <div className="rounded-2xl border border-mirai-border bg-white p-5">
              <p className="text-sm text-mirai-text-secondary leading-relaxed">
                {hasExchange
                  ? "この会議の要約は準備中です。くわしい内容は公式の会議録をご覧ください。"
                  : "この会議では、委員長の選出など会議を運営するための手続きが中心でした。くわしい内容は公式の会議録をご覧ください。"}
              </p>
            </div>
          ) : (
            <section className="flex flex-col gap-4">
              <h2 className="text-lg font-bold text-mirai-text">
                この日に話し合われた議題
              </h2>
              <ol className="flex flex-col gap-4">
                {topicSections.map((section) => {
                  const topic = section.topic;
                  if (!topic) return null;
                  const counts = countSpeechTypes(section.speeches);
                  return (
                    <li
                      key={topic.id}
                      id={`topic-${topic.topicOrder}`}
                      className="scroll-mt-28 rounded-2xl border-l-4 border-primary bg-white shadow-sm px-5 py-4"
                    >
                      <div className="flex items-start gap-3">
                        <span className="flex-shrink-0 mt-0.5 w-6 h-6 rounded-full bg-mirai-gradient-start text-primary-accent text-xs font-bold flex items-center justify-center">
                          {topic.topicOrder}
                        </span>
                        <h3 className="font-bold text-mirai-text leading-relaxed">
                          {topic.title}
                        </h3>
                      </div>
                      {topic.summary && (
                        <p className="mt-2 pl-9 text-sm text-mirai-text-secondary leading-relaxed">
                          {topic.summary}
                        </p>
                      )}
                      <div className="mt-3 pl-9 flex flex-wrap gap-1.5">
                        <span className="rounded-full bg-mirai-gradient-end px-2.5 py-0.5 text-xs text-mirai-text-secondary">
                          質疑・意見 {counts.member}件
                        </span>
                        <span className="rounded-full bg-mirai-surface-grouped px-2.5 py-0.5 text-xs text-mirai-text-secondary">
                          答弁 {counts.executive}件
                        </span>
                      </div>
                      {topic.exchanges.length > 0 && (
                        <div className="mt-3 pl-9">
                          <Link
                            href={`${transcriptPath}#topic-${topic.topicOrder}`}
                            className="inline-flex items-center gap-1 text-sm font-medium text-primary-accent hover:underline"
                          >
                            質疑と答弁の要点を読む
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ol>
            </section>
          )}

          {hasExchangeSummary && (
            <div className="rounded-2xl border border-mirai-border bg-white p-5">
              <Link
                href={transcriptPath}
                className="inline-flex items-center gap-2 font-bold text-primary-accent hover:underline"
              >
                <FileText className="w-4 h-4" />
                質疑と答弁の要点をまとめて読む
              </Link>
              <p className="mt-2 text-xs text-mirai-text-muted">
                委員の質問と市の答弁を、論点ごとの要約にしてチャット形式で読めます。
              </p>
            </div>
          )}

          <OfficialMinutesReference
            meetingCategory={getOfficialMeetingCategory(
              meeting.committeeName,
              meeting.committeeType
            )}
            target={`${formatJapaneseDate(meeting.meetingDate)}の記録`}
          />
        </div>
      </SidebarLayout>
    </div>
  );
}

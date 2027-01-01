import { ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/layouts/container";
import { PageToc, SidebarLayout } from "@/components/layouts/sidebar-layout";
import { OfficialMinutesReference } from "@/components/official-minutes-reference";
import { siteConfig } from "@/config/site.config";
import { getCouncilSessionById } from "@/features/council-sessions/server/loaders/get-council-session-by-id";
import { QuestionChatView } from "@/features/general-questions/client/components/question-chat-view";
import { getGeneralQuestionById } from "@/features/general-questions/server/loaders/get-general-question-by-id";

type Props = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const question = await getGeneralQuestionById(id);

  if (!question) {
    return { title: "質問が見つかりません" };
  }

  return {
    title: `${question.questioner_name} 議員の一般質問 | ${siteConfig.siteName}`,
    description: question.summary ?? undefined,
  };
}

const DAY_LABELS: Record<number, string> = {
  1: "第1日",
  2: "第2日",
  3: "第3日",
  4: "第4日",
  5: "第5日",
  6: "第6日",
};

export default async function GeneralQuestionDetailPage({ params }: Props) {
  const { id } = await params;
  const question = await getGeneralQuestionById(id);
  const session = question
    ? await getCouncilSessionById(question.council_session_id)
    : null;

  if (!question) {
    notFound();
  }

  const backHref = session
    ? `/sessions/${session.slug}/questions`
    : "/questions";

  const dayLabel =
    DAY_LABELS[question.session_day] ?? `第${question.session_day}日`;

  return (
    <Container wide clearHeader className="py-8">
      <div className="mb-4">
        <Link
          href={backHref}
          className="inline-flex items-center gap-1 text-sm text-mirai-text-secondary hover:text-mirai-text"
        >
          <ChevronLeft className="w-4 h-4" />
          一般質問の一覧に戻る
        </Link>
      </div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-mirai-text">
          {question.questioner_name} 議員
        </h1>
        <p className="mt-1 text-sm text-mirai-text-secondary">
          {question.questioner_party && (
            <span>{question.questioner_party}　｜　</span>
          )}
          {dayLabel}
        </p>
      </div>

      {question.summary && (
        <p className="mb-6 text-mirai-text leading-relaxed">
          {question.summary}
        </p>
      )}

      <SidebarLayout
        sidebar={
          question.topics.length > 1 && (
            <PageToc
              title="質問した項目"
              items={question.topics.map((topic, i) => ({
                id: `topic-${i}`,
                label: topic.title,
              }))}
            />
          )
        }
      >
        {question.topics.length > 0 ? (
          <QuestionChatView topics={question.topics} />
        ) : (
          <p className="text-sm text-mirai-text-muted">
            質問と答弁の要約は準備中です。
          </p>
        )}

        <div className="mt-8">
          <OfficialMinutesReference
            meetingCategory="本会議＜定例会＞"
            target={`${session ? `${session.name}・` : ""}${dayLabel}の記録`}
          />
        </div>
      </SidebarLayout>
    </Container>
  );
}

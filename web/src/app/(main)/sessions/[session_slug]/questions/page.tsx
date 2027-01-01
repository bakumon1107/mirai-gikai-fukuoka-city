import { notFound } from "next/navigation";
import { siteConfig } from "@/config/site.config";
import { getCouncilSessionBySlug } from "@/features/council-sessions/server/loaders/get-council-session-by-slug";
import { SessionQuestionsPage } from "@/features/general-questions/server/components/session-questions-page";
import { getGeneralQuestionOverviewBySession } from "@/features/general-questions/server/loaders/get-general-question-overview-by-session";
import { getGeneralQuestionsBySession } from "@/features/general-questions/server/loaders/get-general-questions-by-session";
import { parseQuestionsView } from "@/features/general-questions/shared/utils/group-questions-by-member";

type Props = {
  params: Promise<{ session_slug: string }>;
  searchParams: Promise<{ view?: string | string[] }>;
};

export async function generateMetadata({ params }: Props) {
  const { session_slug } = await params;
  const session = await getCouncilSessionBySlug(session_slug);

  if (!session) {
    return { title: "定例会が見つかりません" };
  }

  return {
    title: `${session.name}の一般質問 | ${siteConfig.siteName}`,
    description: `${session.name}で行われた一般質問の一覧です。議員が市長・局長に直接質問した内容をわかりやすく解説します。`,
  };
}

export default async function Page({ params, searchParams }: Props) {
  const [{ session_slug }, { view }] = await Promise.all([
    params,
    searchParams,
  ]);
  const session = await getCouncilSessionBySlug(session_slug);

  if (!session) {
    notFound();
  }

  const [questions, overview] = await Promise.all([
    getGeneralQuestionsBySession(session.id),
    getGeneralQuestionOverviewBySession(session.id),
  ]);

  return (
    <SessionQuestionsPage
      sessionName={session.name}
      sessionSlug={session_slug}
      questions={questions}
      overview={overview}
      view={parseQuestionsView(view)}
    />
  );
}

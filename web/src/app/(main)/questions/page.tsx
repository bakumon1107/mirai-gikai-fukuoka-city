import { redirect } from "next/navigation";
import { getLatestSessionWithQuestions } from "@/features/general-questions/server/loaders/get-latest-session-with-questions";

/** 一般質問の入口。質問を公開済みの最新の定例会へ移動する */
export default async function QuestionsPage() {
  const slug = await getLatestSessionWithQuestions();

  redirect(slug ? `/sessions/${slug}/questions` : "/sessions");
}

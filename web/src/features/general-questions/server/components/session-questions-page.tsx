import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { Container } from "@/components/layouts/container";
import { Button } from "@/components/ui/button";
import type {
  GeneralQuestion,
  SessionQuestionOverview,
} from "../../shared/types";
import {
  groupQuestionsByMember,
  type QuestionsView,
} from "../../shared/utils/group-questions-by-member";
import { SessionMembersView } from "./session-members-view";
import { SessionTopicsView } from "./session-topics-view";

const VIEWS: { value: QuestionsView; label: string; query: string }[] = [
  { value: "topics", label: "テーマ別", query: "" },
  { value: "members", label: "議員別", query: "?view=members" },
];

interface SessionQuestionsPageProps {
  sessionName: string;
  sessionSlug: string;
  questions: GeneralQuestion[];
  /** 全体3行＋テーマ別3行のまとめ。テーマ別表示に出す */
  overview: SessionQuestionOverview;
  view: QuestionsView;
}

/** 定例会ごとの一般質問の一覧（テーマ別／議員別） */
export function SessionQuestionsPage({
  sessionName,
  sessionSlug,
  questions,
  overview,
  view,
}: SessionQuestionsPageProps) {
  const hasQuestions = questions.length > 0;

  return (
    <Container wide clearHeader className="py-8">
      <Link
        href="/"
        className="mb-4 inline-flex items-center gap-1 text-sm text-mirai-text-secondary hover:text-mirai-text"
      >
        <ChevronLeft className="size-4" />
        トップに戻る
      </Link>
      <h1 className="text-2xl font-bold text-mirai-text">
        {sessionName}の一般質問
      </h1>
      <p className="mt-2 text-sm text-mirai-text-secondary">
        議員が問い、市が答えた。あなたの暮らしに関わる取り組みを、テーマや議員ごとに見られます。
      </p>

      {hasQuestions && (
        <nav aria-label="表示の切り替え" className="mt-5 flex gap-2">
          {VIEWS.map(({ value, label, query }) => (
            <Button
              key={value}
              asChild
              size="sm"
              variant={value === view ? "default" : "outline"}
            >
              <Link
                href={`/sessions/${sessionSlug}/questions${query}`}
                aria-current={value === view ? "true" : undefined}
                scroll={false}
              >
                {label}
              </Link>
            </Button>
          ))}
        </nav>
      )}

      <div className="mt-6">
        {hasQuestions && view === "members" ? (
          <SessionMembersView groups={groupQuestionsByMember(questions)} />
        ) : (
          <SessionTopicsView questions={questions} overview={overview} />
        )}
      </div>
    </Container>
  );
}

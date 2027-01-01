import type { Metadata } from "next";
import { ArchiveLinkList } from "@/components/archive-link-list";
import { Container } from "@/components/layouts/container";
import { getSessionsWithBudget } from "@/features/budget-overview/server/loaders/get-sessions-with-budget";

export const metadata: Metadata = {
  title: "過去の予算一覧",
  description: "過去の定例会の予算概要一覧です。",
};

export default async function BudgetIndexPage() {
  const sessions = await getSessionsWithBudget();

  return (
    <Container wide clearHeader className="py-10">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-mirai-text">過去の予算一覧</h1>
        <p className="mt-2 text-sm text-mirai-text-secondary">
          各定例会の各局予算の方向性と主要施策をご覧いただけます。
        </p>
      </div>

      {sessions.length === 0 ? (
        <p className="text-mirai-text-secondary text-sm py-8 text-center">
          掲載されている予算情報はまだありません。
        </p>
      ) : (
        <ArchiveLinkList
          items={sessions.flatMap((session) =>
            session.slug
              ? [{ href: `/budget/${session.slug}`, label: session.name }]
              : []
          )}
        />
      )}
    </Container>
  );
}

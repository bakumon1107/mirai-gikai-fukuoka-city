import { ArchiveLinkList } from "@/components/archive-link-list";
import type { CouncilSession } from "../../shared/types";
import {
  formatSessionPeriod,
  groupSessionsByYear,
} from "../../shared/utils/group-sessions-by-year";

interface SessionListProps {
  sessions: CouncilSession[];
}

export function SessionList({ sessions }: SessionListProps) {
  const grouped = groupSessionsByYear(sessions);

  if (grouped.length === 0) {
    return (
      <p className="text-mirai-text-secondary text-sm">
        表示できる議会はありません。
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      {grouped.map(({ year, sessions: yearSessions }) => (
        <section key={year}>
          <h2 className="text-lg font-bold text-mirai-text mb-3 pb-2 border-b border-mirai-border">
            {year}年
          </h2>
          <ArchiveLinkList
            items={yearSessions.flatMap((session) =>
              session.slug
                ? [
                    {
                      href: `/sessions/${session.slug}/bills`,
                      label: session.name,
                      note: formatSessionPeriod(session),
                    },
                  ]
                : []
            )}
          />
        </section>
      ))}
    </div>
  );
}

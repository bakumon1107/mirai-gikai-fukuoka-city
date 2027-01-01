import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type {
  MemberQuestions,
  PartyGroup,
} from "../../shared/utils/group-questions-by-member";

function MemberCard({ member }: { member: MemberQuestions }) {
  return (
    <div className="flex flex-col rounded-xl border border-border bg-card">
      <h3 className="px-4 pt-4 font-bold text-mirai-text">{member.name}議員</h3>
      <div className="flex flex-1 flex-col divide-y divide-border">
        {member.questions.map((question) => (
          <Link
            key={question.id}
            href={`/questions/${question.id}`}
            className="group flex flex-1 flex-col px-4 pt-1 pb-3"
          >
            <p className="text-xs text-mirai-text-subtle">
              第{question.session_day}日・{question.question_order}番目
            </p>
            <ul className="mt-2 flex-1 list-disc space-y-1 pl-4 text-sm leading-relaxed text-mirai-text">
              {question.topics.map((topic, i) => (
                <li key={`${topic.title}-${i}`}>{topic.title}</li>
              ))}
            </ul>
            <span className="mt-3 inline-flex items-center justify-end gap-1 text-xs font-medium text-primary-deep group-hover:underline">
              質疑の詳細
              <ArrowRight className="size-3" />
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}

interface SessionMembersViewProps {
  groups: PartyGroup[];
}

/** 一般質問の議員別表示（会派ごとに区切る） */
export function SessionMembersView({ groups }: SessionMembersViewProps) {
  return (
    <div className="flex flex-col gap-8">
      {groups.map(({ party, members }) => (
        <section key={party}>
          <h2 className="mb-3 font-bold text-mirai-text">
            {party}
            <span className="ml-2 text-sm font-normal text-mirai-text-secondary">
              {members.length}人
            </span>
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 pc:grid-cols-3">
            {members.map((member) => (
              <MemberCard key={member.name} member={member} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

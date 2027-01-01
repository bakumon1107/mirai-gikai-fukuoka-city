import { PageToc, SidebarLayout } from "@/components/layouts/sidebar-layout";
import type { CommitteeMeetingTopic, TopicExchange } from "../../shared/types";

type Props = {
  /** 質問・答弁の要点がある議題 */
  topics: CommitteeMeetingTopic[];
};

/** 答弁を右、委員の質疑・意見を左に出す */
function SummaryBubble({ text, answer }: { text: string; answer: boolean }) {
  return (
    <div className={`flex ${answer ? "justify-end" : "justify-start"}`}>
      <div className={`max-w-[85%] ${answer ? "text-right" : ""}`}>
        <span
          className={`mb-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${
            answer
              ? "bg-mirai-surface-grouped text-mirai-text-secondary"
              : "bg-mirai-gradient-start text-primary-accent"
          }`}
        >
          {answer ? "答弁" : "質疑・意見"}
        </span>
        <p
          className={`rounded-2xl px-4 py-3 text-left text-sm text-mirai-text-secondary leading-relaxed border ${
            answer
              ? "rounded-tr-sm bg-white border-mirai-border"
              : "rounded-tl-sm bg-mirai-gradient-end border-mirai-gradient-start"
          }`}
        >
          {text}
        </p>
      </div>
    </div>
  );
}

function Exchange({ exchange }: { exchange: TopicExchange }) {
  return (
    <div className="flex flex-col gap-3">
      {exchange.question && (
        <SummaryBubble text={exchange.question} answer={false} />
      )}
      {exchange.answer && <SummaryBubble text={exchange.answer} answer />}
    </div>
  );
}

export function TopicExchanges({ topics }: Props) {
  return (
    <SidebarLayout
      sidebar={
        <PageToc
          title="議題"
          items={topics.map((topic) => ({
            id: `topic-${topic.topicOrder}`,
            label: `${topic.topicOrder}. ${topic.title}`,
          }))}
        />
      }
    >
      {/* PC幅では左の目次に置き換わる */}
      <nav
        aria-label="議題の目次"
        className="mb-8 rounded-2xl border border-mirai-border bg-white p-4 pc:hidden"
      >
        <p className="mb-2 text-xs font-bold text-mirai-text-muted">議題</p>
        <ol className="flex flex-col gap-1.5">
          {topics.map((topic) => (
            <li key={topic.id}>
              <a
                href={`#topic-${topic.topicOrder}`}
                className="inline-flex items-start gap-1.5 text-sm text-primary-accent hover:underline"
              >
                <span className="font-bold">{topic.topicOrder}.</span>
                <span>{topic.title}</span>
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <div className="flex flex-col gap-10">
        {topics.map((topic) => (
          <section
            key={topic.id}
            id={`topic-${topic.topicOrder}`}
            className="scroll-mt-28 flex flex-col gap-6"
          >
            <h2 className="rounded-2xl bg-mirai-surface-grouped px-4 py-2 text-sm font-bold text-mirai-text leading-relaxed w-fit">
              {topic.topicOrder}. {topic.title}
            </h2>
            {topic.exchanges.map((exchange, index) => (
              <Exchange
                // 並び順が固定の表示専用リストのため位置をキーにする
                key={`${topic.id}-${index}`}
                exchange={exchange}
              />
            ))}
          </section>
        ))}
      </div>
    </SidebarLayout>
  );
}

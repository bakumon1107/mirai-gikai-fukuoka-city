import type { CommitteeSpeech } from "../../shared/types";
import type { TranscriptSection } from "../../shared/utils/build-transcript-sections";
import { splitBubbleParagraphs } from "../../shared/utils/split-bubble-paragraphs";

type Props = {
  sections: TranscriptSection[];
};

/** 執行部の答弁を右、委員の質疑・意見を左に出す */
function isRightSide(speech: CommitteeSpeech): boolean {
  return speech.speakerType === "executive";
}

function SpeechBubble({ speech }: { speech: CommitteeSpeech }) {
  const right = isRightSide(speech);
  const badgeLabel = right ? "答弁" : "質疑・意見";
  const speakerLabel = right ? "執行部" : "委員";
  // 空行ごとに吹き出しを分ける
  const paragraphs = splitBubbleParagraphs(
    speech.simpleText ??
      "（この発言のわかりやすい表現は準備中です。公式の会議録をご覧ください）"
  );

  return (
    <div className={`flex ${right ? "justify-end" : "justify-start"}`}>
      <div className={`max-w-[85%] ${right ? "text-right" : ""}`}>
        <div
          className={`mb-1 flex items-center gap-1.5 text-xs ${
            right ? "justify-end" : ""
          }`}
        >
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
              right
                ? "bg-mirai-surface-grouped text-mirai-text-secondary"
                : "bg-mirai-gradient-start text-primary-accent"
            }`}
          >
            {badgeLabel}
          </span>
          <span className="font-bold text-mirai-text">{speakerLabel}</span>
        </div>
        <div
          className={`flex flex-col gap-1.5 ${right ? "items-end" : "items-start"}`}
        >
          {paragraphs.map((paragraph, index) => (
            <div
              // 同じ文の段落が重なっても衝突しないよう位置と本文でキーを作る
              key={`${index}-${paragraph}`}
              data-bubble=""
              className={`rounded-2xl px-4 py-3 text-left text-sm text-mirai-text-secondary leading-relaxed whitespace-pre-wrap border ${
                right
                  ? `${index === 0 ? "rounded-tr-sm" : ""} bg-white border-mirai-border`
                  : `${index === 0 ? "rounded-tl-sm" : ""} bg-mirai-gradient-end border-mirai-gradient-start`
              }`}
            >
              {paragraph}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ChatTranscript({ sections }: Props) {
  const tocItems = sections
    .map((section) => section.topic)
    .filter((topic): topic is NonNullable<typeof topic> => topic !== null);

  return (
    <div className="flex flex-col gap-8">
      {tocItems.length > 0 && (
        <nav
          aria-label="議題の目次"
          className="rounded-2xl border border-mirai-border bg-white p-4"
        >
          <p className="mb-2 text-xs font-bold text-mirai-text-muted">議題</p>
          <ol className="flex flex-col gap-1.5">
            {tocItems.map((topic) => (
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
      )}

      <div className="flex flex-col gap-10">
        {sections.map((section) => (
          <section
            key={section.topic?.id ?? "opening"}
            id={section.topic ? `topic-${section.topic.topicOrder}` : undefined}
            className="scroll-mt-24 flex flex-col gap-4"
          >
            {section.topic && (
              <h2 className="rounded-full bg-mirai-surface-grouped px-4 py-2 text-sm font-bold text-mirai-text leading-relaxed w-fit">
                {section.topic.topicOrder}. {section.topic.title}
              </h2>
            )}
            {section.speeches.map((speech) => (
              <SpeechBubble key={speech.seq} speech={speech} />
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}

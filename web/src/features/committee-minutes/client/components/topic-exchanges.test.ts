import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { TopicExchange } from "../../shared/types";
import { TopicExchanges } from "./topic-exchanges";

function render(exchanges: TopicExchange[]): string {
  return renderToStaticMarkup(
    createElement(TopicExchanges, {
      topics: [
        {
          id: "t1",
          topicOrder: 1,
          title: "議題の名前",
          summary: null,
          discussionSummary: null,
          startVoiceNo: 1,
          endVoiceNo: 2,
          exchanges,
        },
      ],
    })
  );
}

describe("TopicExchanges", () => {
  it("質問の要点と答弁の要点を並べて表示する", () => {
    const html = render([
      { question: "費用を尋ねました。", answer: "市は100万円と答えました。" },
    ]);
    expect(html).toContain('id="topic-1"');
    expect(html.indexOf("費用を尋ねました。")).toBeLessThan(
      html.indexOf("市は100万円と答えました。")
    );
  });

  it("答弁が無い論点は答弁の吹き出しを出さない", () => {
    const html = render([{ question: "継続を求めました。", answer: null }]);
    expect(html).toContain("質疑・意見");
    expect(html).not.toContain("答弁");
  });
});

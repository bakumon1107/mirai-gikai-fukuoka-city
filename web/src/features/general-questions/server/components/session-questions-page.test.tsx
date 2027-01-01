// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { GeneralQuestion } from "../../shared/types";
import { SessionQuestionsPage } from "./session-questions-page";

const question: GeneralQuestion = {
  id: "q1",
  council_session_id: "session",
  questioner_name: "山田花子",
  questioner_party: "テスト会派",
  questioner_number: null,
  session_day: 1,
  question_order: 2,
  summary: null,
  topics: [
    {
      title: "保育所の待機児童対策",
      question_summary: "待機児童は？",
      answer_summary: "解消をめざす。",
      answerer_role: "こども未来局長",
      answerer_name: "",
    },
  ],
  source_url: null,
  publish_status: "published",
  created_at: "",
  updated_at: "",
};

const props = {
  sessionName: "第4回定例会",
  sessionSlug: "r8-4",
  questions: [question],
  overview: {
    lines: ["全体のまとめ"],
    themeLines: { "子育て・教育": ["子育てのまとめ"] },
  },
};

describe("SessionQuestionsPage", () => {
  it("テーマ別では、全体とテーマごとのまとめを表示する", () => {
    render(<SessionQuestionsPage {...props} view="topics" />);

    expect(screen.getByText("全体のまとめ")).toBeInTheDocument();
    expect(screen.getByText("子育てのまとめ")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "テーマ別" })).toHaveAttribute(
      "aria-current",
      "true"
    );
  });

  it("議員別では、会派ごとに議員と質問項目を表示する", () => {
    render(<SessionQuestionsPage {...props} view="members" />);

    expect(
      screen.getByRole("heading", { name: /テスト会派/ })
    ).toBeInTheDocument();
    expect(screen.getByText("山田花子議員")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /保育所の待機児童対策/ })
    ).toHaveAttribute("href", "/questions/q1");
  });

  it("質問がなければ、切り替えを出さず準備中と表示する", () => {
    render(<SessionQuestionsPage {...props} questions={[]} view="members" />);

    expect(screen.queryByRole("link", { name: "議員別" })).toBeNull();
    expect(screen.getByText(/準備中です/)).toBeInTheDocument();
  });
});

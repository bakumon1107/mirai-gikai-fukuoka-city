import type { TopicExchange } from "../types";

function toText(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

/** exchanges(JSON) を正規化する。質問も答弁も無い要素は捨てる */
export function parseExchanges(raw: unknown): TopicExchange[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((e): e is Record<string, unknown> => !!e && typeof e === "object")
    .map((e) => ({ question: toText(e.question), answer: toText(e.answer) }))
    .filter((e) => e.question !== null || e.answer !== null);
}

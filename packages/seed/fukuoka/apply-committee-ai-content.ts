/**
 * apply-committee-ai-content.ts（福岡市版）
 *
 * AI生成した要約を委員会議事録に反映する。
 * docs/data/committee-minutes/<年>/ai/<DocumentID>.json を読み、
 * - committee_meetings.summary（会議全体の要約）
 * - committee_meeting_topics（議題と、論点ごとの質問・答弁の要点）
 * を更新する（冪等・再実行で上書き）。
 *
 * 重要: パッチファイルの内容はAI生成物のため、ユーザーの確認を得てから実行すること。
 *
 * 使い方:
 *   cd packages/seed
 *   pnpm exec tsx --env-file=../../.env fukuoka/apply-committee-ai-content.ts
 */

import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createAdminClient } from "../shared/helper";

const TARGET_YEAR = 2026;

const __dirname = dirname(fileURLToPath(import.meta.url));
const AI_DIR = resolve(
  __dirname,
  "../../../docs/data/committee-minutes",
  String(TARGET_YEAR),
  "ai"
);

type AiPatch = {
  documentId: number;
  /** 会議全体の要約（2〜3文） */
  meetingSummary: string;
  /**
   * 議題（トピック）分割。市の議事録は議題マーカーが無いため境界もAIで判定する。
   * startSeq/endSeq は CommitteeSpeech.seq（会議全体の発言連番）を指し、
   * committee_meeting_topics.start_voice_no/end_voice_no にそのまま格納する。
   * 省略された文書はトピック未生成として扱い、summary のみ更新する。
   */
  topics?: {
    topicOrder: number;
    title: string;
    summary: string;
    startSeq: number;
    endSeq: number;
    /** 論点ごとの質問・答弁の要点 */
    exchanges?: { question: string | null; answer: string | null }[];
  }[];
};

async function main(): Promise<void> {
  const supabase = createAdminClient();
  const files = readdirSync(AI_DIR).filter((f) => f.endsWith(".json"));
  console.log(`AIパッチ: ${files.length}件`);

  for (const file of files) {
    const patch: AiPatch = JSON.parse(readFileSync(join(AI_DIR, file), "utf-8"));

    // 余った議題は件数を基準に消すため、連番でないと書いたばかりの議題を消してしまう
    if (patch.topics?.some((t, i) => t.topicOrder !== i + 1)) {
      throw new Error(
        `topicOrderが1からの連番ではありません (DocumentID=${patch.documentId})`
      );
    }

    const { data: meeting, error: updateError } = await supabase
      .from("committee_meetings")
      .update({ summary: patch.meetingSummary })
      .eq("source_document_id", patch.documentId)
      .select("id")
      .single();
    if (updateError || !meeting) {
      throw new Error(
        `会議の更新に失敗 (DocumentID=${patch.documentId}): ${updateError?.message}`
      );
    }

    // トピックは (meeting_id, topic_order) で上書きし、余った古い議題だけを消す。
    // 公開中の会議で議題が一時的に空にならないよう、先に書いてから消す。
    if (patch.topics) {
      if (patch.topics.length > 0) {
        const rows = patch.topics.map((t) => ({
          meeting_id: meeting.id,
          topic_order: t.topicOrder,
          title: t.title,
          summary: t.summary,
          discussion_summary: null,
          start_voice_no: t.startSeq,
          end_voice_no: t.endSeq,
          exchanges: t.exchanges ?? [],
        }));
        const { error: upsertError } = await supabase
          .from("committee_meeting_topics")
          .upsert(rows, { onConflict: "meeting_id,topic_order" });
        if (upsertError) {
          throw new Error(
            `議題の反映に失敗 (DocumentID=${patch.documentId}): ${upsertError.message}`
          );
        }
      }
      const { error: deleteError } = await supabase
        .from("committee_meeting_topics")
        .delete()
        .eq("meeting_id", meeting.id)
        .gt("topic_order", patch.topics.length);
      if (deleteError) {
        throw new Error(
          `古い議題の削除に失敗 (DocumentID=${patch.documentId}): ${deleteError.message}`
        );
      }
    }

    console.log(
      `反映: DocumentID=${patch.documentId}` +
        (patch.topics ? `（議題${patch.topics.length}件）` : "")
    );
  }

  console.log("完了");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

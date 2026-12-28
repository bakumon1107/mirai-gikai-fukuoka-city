/**
 * seed-committee-meetings.ts（福岡市版）
 *
 * スクレイパーが保存した委員会議事録JSON（docs/data/committee-minutes/<年>/）を
 * committee_meetings に投入する。
 *
 * - 発言の並び（連番・発言者の種別）のみを投入する。原文は保存しない（AI生成なし）
 * - AI要約（summary）は確認後に apply-committee-ai-content.ts で更新する
 * - （開催日 × 委員会）で既存行を確認し、登録済みの会議はスキップする
 *   ※DocumentIDは市が随時振り直すため、突合のキーには使わない
 * - 市の議事録には委員長の議題宣言が無いため議題（committee_meeting_topics）は作らない
 *
 * 使い方:
 *   cd packages/seed
 *   pnpm exec tsx --env-file=../../.env fukuoka/seed-committee-meetings.ts
 */

import {
  appendFileSync,
  existsSync,
  readdirSync,
  readFileSync,
} from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createAdminClient } from "../shared/helper";
import type { Segment } from "./parse-committee-minutes";

const TARGET_YEAR = 2026;

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = resolve(
  __dirname,
  "../../../docs/data/committee-minutes",
  String(TARGET_YEAR)
);

/** スクレイパーが出力するJSONのシェイプ */
type MeetingJson = {
  documentId: number;
  title: string;
  committee: {
    dbsrName: string;
    currentName: string;
    slug: string;
    type: string;
  };
  meetingDate: string;
  sourceUrl: string;
  scrapedAt: string;
  segmentCount: number;
  speeches: Segment[];
  rawText: string;
};

/**
 * 取り込み済みの会議を scraped.txt に記録する（スクレイパーが再取得を避けるために読む）。
 * ローカルDBへの投入だけで記録すると、作業用JSONを消した後に本番へ入れられなくなるため、
 * 本番DBに入った会議だけを記録する。
 */
function recordSeeded(meeting: MeetingJson): void {
  if (/localhost|127\.0\.0\.1/.test(process.env.SUPABASE_URL ?? "")) return;
  const path = join(DATA_DIR, "scraped.txt");
  const key = `${meeting.meetingDate}|${meeting.committee.slug}`;
  const recorded = existsSync(path)
    ? readFileSync(path, "utf-8").split("\n")
    : [];
  if (!recorded.includes(key)) appendFileSync(path, `${key}\n`);
}

async function main(): Promise<void> {
  const supabase = createAdminClient();

  const files = readdirSync(DATA_DIR)
    .filter((f) => f.endsWith(".json"))
    .sort();
  console.log(`対象ファイル: ${files.length}件`);

  let inserted = 0;
  let skipped = 0;

  for (const file of files) {
    const meeting: MeetingJson = JSON.parse(
      readFileSync(join(DATA_DIR, file), "utf-8")
    );

    // DocumentIDは市が随時振り直すため、登録済み判定は（開催日 × 委員会）で行う
    const { data: existing, error: existingError } = await supabase
      .from("committee_meetings")
      .select("id")
      .eq("meeting_date", meeting.meetingDate)
      .eq("committee_slug", meeting.committee.slug)
      .maybeSingle();
    if (existingError) {
      throw new Error(`既存確認に失敗 (${file}): ${existingError.message}`);
    }
    if (existing) {
      recordSeeded(meeting);
      skipped++;
      continue;
    }

    const { error: meetingError } = await supabase
      .from("committee_meetings")
      .insert({
        committee_name: meeting.committee.currentName,
        committee_slug: meeting.committee.slug,
        committee_type: meeting.committee.type,
        meeting_date: meeting.meetingDate,
        title: meeting.title,
        source_document_id: meeting.documentId,
        source_url: meeting.sourceUrl,
        // 原文はDBに保存しない。わかりやすい表現は後から seq で対応づける
        speeches: meeting.speeches.map(({ seq, voiceNo, speakerType }) => ({
          seq,
          voiceNo,
          speakerType,
        })),
        raw_text: "", // NOT NULL 制約のため空文字
        // 公式会議録から取り込んだ確認済みデータのため公開扱いで投入する。
        // 未確認の下書きは公開読み取り（publish_status=publishedのみ）で表示されない。
        publish_status: "published",
      });
    if (meetingError) {
      throw new Error(`会議の投入に失敗 (${file}): ${meetingError.message}`);
    }

    recordSeeded(meeting);
    inserted++;
    console.log(`投入: ${file}（${meeting.speeches.length}セグメント）`);
  }

  console.log(
    `完了: 会議${inserted}件投入 / スキップ（登録済み）${skipped}件`
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

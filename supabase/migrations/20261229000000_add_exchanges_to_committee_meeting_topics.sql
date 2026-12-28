-- 議題ごとの「質問の要点／答弁の要点」（AI生成の要約・確認後に格納）
-- [{ "question": string | null, "answer": string | null }]
-- 会議録の原文は保存しないため、発言単位の本文（speeches[].text / simpleText）に代わる表示用データ。
alter table committee_meeting_topics
  add column if not exists exchanges jsonb not null default '[]'::jsonb;

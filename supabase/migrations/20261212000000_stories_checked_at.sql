-- ingest-feeds reads the opening paragraphs of each story's article once, to settle its type and,
-- for a rumor or transfer, the player, stance and window of its rumor report. checked_at is when.
-- Nothing from the article is stored. Rumors and transfers stored before this are checked too,
-- newest first, since none has a report yet. News stored before this keeps the type its headline
-- gave it.
alter table public.stories add column checked_at timestamptz;

update public.stories set checked_at = now() where type = 'news';

-- Crests take their colour from their kind, so clubs are indigo and leagues are green (see
-- Decisions in CLAUDE.md). No row picks its own colour any more.

alter table public.follow_targets drop column crest_tone;
drop type public.crest_tone;

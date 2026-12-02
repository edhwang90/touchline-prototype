-- Creators found by searching Apple Podcasts and YouTube carry the feed Home reads for them: a
-- podcast's RSS or a YouTube channel's feed. The admin adds them to the catalog from search
-- results. RLS still limits inserts to the admin ("Admin adds creators by link").
alter table public.creators
  add column feed_url text unique check (feed_url ~ '^https?://');

-- Everyone opts in to catalog creators, so each new one is offered under Suggested.
alter table public.creators alter column suggested set default true;

grant insert (found_via, covers, feed_url) on public.creators to authenticated;

-- Stories: news, transfers and rumours. Written by the ingest-feeds Edge Function, read by the app.

create type public.story_type as enum ('news', 'transfer', 'rumour');

create table public.stories (
  id uuid primary key default gen_random_uuid(),
  published_at timestamptz not null,
  type public.story_type not null,
  headline text not null,
  url text,
  club text not null,
  competition text not null,
  -- The source's name and each user's rating for it come from the catalog and user_sources.
  source_id uuid not null references public.news_sources (id),
  created_at timestamptz not null default now()
);

create index stories_published_at_idx on public.stories (published_at desc);
create index stories_type_published_at_idx on public.stories (type, published_at desc);
create index stories_source_id_idx on public.stories (source_id);

alter table public.stories enable row level security;

-- Signed-in users read stories. Only Edge Functions (service role) write.
create policy "Signed-in users read stories"
  on public.stories for select to authenticated using (true);

-- The signed-in user's feed: stories from sources they list and have switched on, with their
-- rating. security_invoker applies the RLS of the tables underneath for the calling user.
create view public.my_stories
with (security_invoker = true)
as
  select
    s.id, s.published_at, s.type, s.headline, s.url, s.club, s.competition, s.source_id,
    s.created_at,
    ns.name as source_name,
    us.rating as source_rating
  from public.stories s
  join public.news_sources ns on ns.id = s.source_id
  join public.user_sources us
    on us.source_id = s.source_id and us.user_id = (select auth.uid())
  where us.enabled;

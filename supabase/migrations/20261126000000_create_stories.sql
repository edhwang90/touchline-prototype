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
  source_name text not null,
  source_rating smallint not null check (source_rating between 1 and 5),
  created_at timestamptz not null default now()
);

create index stories_published_at_idx on public.stories (published_at desc);
create index stories_type_published_at_idx on public.stories (type, published_at desc);

alter table public.stories enable row level security;

-- Single-user install: the signed-in owner reads stories. Only Edge Functions (service role) write.
create policy "Signed-in user can read stories"
  on public.stories
  for select
  to authenticated
  using (true);

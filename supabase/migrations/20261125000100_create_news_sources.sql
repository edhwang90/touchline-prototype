-- News sources: the shared catalog of RSS/Atom feeds, and each user's list of them.
-- Stories and rumour reports point at a catalog source, so this comes before them.

create table public.news_sources (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  -- Null for a feed added by URL that hasn't been classified yet.
  kind text check (kind in ('Club', 'League', 'Newspaper', 'Blog', 'Aggregator', 'Agency')),
  url text not null unique,
  -- Names of the clubs and leagues the source covers.
  covers text[] not null default '{}',
  -- The rating a user starts with, and the one rumour confidence uses when they don't list it.
  default_rating smallint not null default 3 check (default_rating between 1 and 5),
  -- Listed for every new user (see handle_new_user).
  is_default boolean not null default false,
  -- Why it's suggested, e.g. "Covers Liverpool". Null when it isn't a suggestion.
  suggestion_reason text,
  -- Written by ingest-feeds. Null until it has read the source since it was added.
  stories_this_month integer check (stories_this_month >= 0),
  created_at timestamptz not null default now()
);

alter table public.news_sources enable row level security;

create policy "Signed-in users read the source catalog"
  on public.news_sources for select to authenticated using (true);

-- Only the admin adds feeds by URL. Guests pick from the catalog through user_sources.
create policy "Admin adds sources"
  on public.news_sources for insert to authenticated with check (public.is_admin());

create policy "Admin changes sources"
  on public.news_sources for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "Admin deletes sources"
  on public.news_sources for delete to authenticated using (public.is_admin());

-- A user's list: a row means the source is listed. Remove deletes the row, re-add inserts it.
create table public.user_sources (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  source_id uuid not null references public.news_sources (id) on delete cascade,
  enabled boolean not null default true,
  rating smallint not null check (rating between 1 and 5),
  -- Listed order is the order of this column.
  added_at timestamptz not null default now(),
  primary key (user_id, source_id)
);

alter table public.user_sources enable row level security;

create policy "Users manage their own sources"
  on public.user_sources for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

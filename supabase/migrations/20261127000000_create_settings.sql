-- Settings: news sources, journalists & creators, and the scores provider.
-- Single-user install. The app may change only the columns granted below. Edge Functions
-- (service role) write the rest.

create table public.news_sources (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  -- Null for a feed added by URL that hasn't been classified yet.
  kind text check (kind in ('Club', 'League', 'Newspaper', 'Blog', 'Aggregator', 'Agency')),
  url text not null unique,
  -- Names of the clubs and leagues the source covers.
  covers text[] not null default '{}',
  enabled boolean not null default true,
  rating smallint not null default 3 check (rating between 1 and 5),
  -- Written by ingest-feeds. Null until it has read the source since it was added.
  stories_this_month integer check (stories_this_month >= 0),
  -- Why it's suggested, e.g. "Covers Liverpool". Null when it isn't a suggestion.
  suggestion_reason text,
  -- Null when the source isn't in the user's list. Listed order is the order of this column.
  added_at timestamptz
);

alter table public.news_sources enable row level security;

create policy "Signed-in user can read news sources"
  on public.news_sources for select to authenticated using (true);

create policy "Signed-in user can add news sources"
  on public.news_sources for insert to authenticated with check (true);

create policy "Signed-in user can change news sources"
  on public.news_sources for update to authenticated using (true) with check (true);

-- The app adds feeds by URL and switches, rates, removes and re-adds them. Nothing else.
revoke insert, update on public.news_sources from authenticated;
grant insert (name, kind, url, covers, enabled, rating, added_at) on public.news_sources to authenticated;
grant update (enabled, rating, added_at) on public.news_sources to authenticated;

create type public.creator_platform as enum (
  'bluesky', 'mastodon', 'youtube', 'podcast', 'newsletter', 'x'
);

create table public.creators (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  initials text not null check (char_length(initials) between 1 and 3),
  platform public.creator_platform not null,
  -- e.g. "@beatwriter.example" or "Tactics Weekly".
  handle text,
  -- e.g. "Match analysis".
  focus text,
  -- One line about them, shown in search results.
  about text,
  -- e.g. "312 episodes" or "18K followers".
  stat text,
  -- e.g. "New episode 2 days ago".
  freshness text,
  -- The directory they were found in, e.g. "Podcast Index". Non-null rows show up in search.
  found_via text,
  -- Names of the clubs and leagues they cover.
  covers text[] not null default '{}',
  -- Offered as a suggestion under "You follow".
  suggested boolean not null default false,
  -- Null when not followed. "You follow" order is the order of this column.
  followed_at timestamptz
);

alter table public.creators enable row level security;

create policy "Signed-in user can read creators"
  on public.creators for select to authenticated using (true);

create policy "Signed-in user can add creators by link"
  on public.creators for insert to authenticated with check (true);

create policy "Signed-in user can follow and unfollow creators"
  on public.creators for update to authenticated using (true) with check (true);

-- The app follows, unfollows, and adds a creator from a pasted link. Nothing else.
revoke insert, update on public.creators from authenticated;
grant insert (name, initials, platform, handle, followed_at) on public.creators to authenticated;
grant update (followed_at) on public.creators to authenticated;

create type public.scores_provider as enum (
  'football_data', 'api_football', 'sportmonks', 'thesportsdb'
);

create table public.app_settings (
  -- Always true, so the table holds exactly one row.
  id boolean primary key default true check (id),
  -- Null until the user sets a provider up. There is no default provider.
  scores_provider public.scores_provider,
  -- The provider key's last characters, for the masked display. The key itself is a Supabase
  -- secret. Only Edge Functions (service role) write this column.
  scores_key_last4 text check (char_length(scores_key_last4) between 1 and 4),
  scores_refresh_seconds smallint not null default 15
    check (scores_refresh_seconds in (10, 15, 30, 60))
);

-- The app can't insert, so the one row exists from the start.
insert into public.app_settings default values;

alter table public.app_settings enable row level security;

create policy "Signed-in user can read app settings"
  on public.app_settings for select to authenticated using (true);

create policy "Signed-in user can change app settings"
  on public.app_settings for update to authenticated using (true) with check (true);

-- The app picks the provider and refresh interval. The key ending is never client-writable.
revoke update on public.app_settings from authenticated;
grant update (scores_provider, scores_refresh_seconds) on public.app_settings to authenticated;

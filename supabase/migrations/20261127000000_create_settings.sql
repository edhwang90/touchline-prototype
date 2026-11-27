-- Settings: the journalists & creators directory, each user's follows of it, and the scores
-- provider. News sources are in 20261125000100_create_news_sources.sql.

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
  suggested boolean not null default false
);

alter table public.creators enable row level security;

create policy "Signed-in users read creators"
  on public.creators for select to authenticated using (true);

-- Only the admin adds a creator from a pasted link. Everyone else follows from the directory.
create policy "Admin adds creators by link"
  on public.creators for insert to authenticated with check (public.is_admin());

revoke insert on public.creators from authenticated;
grant insert (name, initials, platform, handle) on public.creators to authenticated;

create table public.user_creators (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  creator_id uuid not null references public.creators (id) on delete cascade,
  -- "You follow" order is the order of this column.
  followed_at timestamptz not null default now(),
  primary key (user_id, creator_id)
);

alter table public.user_creators enable row level security;

create policy "Users manage their own creator follows"
  on public.user_creators for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create type public.scores_provider as enum (
  'football_data', 'api_football', 'sportmonks', 'thesportsdb'
);

create table public.app_settings (
  -- Always true, so the table holds exactly one row.
  id boolean primary key default true check (id),
  -- Null until the admin sets a provider up. There is no default provider.
  scores_provider public.scores_provider,
  -- The provider key's last characters, for the masked display. The key itself is a Supabase
  -- secret. Only Edge Functions (service role) write this column.
  scores_key_last4 text check (char_length(scores_key_last4) between 1 and 4)
  -- No refresh interval: live scores refresh every 15 minutes on the poll-scores schedule.
);

-- The app can't insert, so the one row exists from the start.
insert into public.app_settings default values;

alter table public.app_settings enable row level security;

-- Server & data is the admin's alone.
create policy "Admin reads app settings"
  on public.app_settings for select to authenticated using (public.is_admin());

create policy "Admin changes app settings"
  on public.app_settings for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- The admin picks the provider. The key ending is never client-writable.
revoke update on public.app_settings from authenticated;
grant update (scores_provider) on public.app_settings to authenticated;

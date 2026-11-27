-- Clubs and leagues users can follow, the matches shown in Home's live panel, and each user's
-- follows and pins. The catalog and matches are shared. Follows and pins belong to one user.

create type public.follow_kind as enum ('club', 'league');
create type public.crest_tone as enum ('neutral', 'red', 'indigo');

create table public.follow_targets (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  -- Short crest label, e.g. "LI" or "PL".
  code text not null,
  kind public.follow_kind not null,
  -- A club's league ("Premier League") or a league's country ("Italy").
  detail text not null,
  crest_tone public.crest_tone not null default 'neutral'
);

alter table public.follow_targets enable row level security;

-- Signed-in users read the catalog. Only the service role writes it.
create policy "Signed-in users read follow targets"
  on public.follow_targets for select to authenticated using (true);

create table public.user_follows (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  target_id uuid not null references public.follow_targets (id) on delete cascade,
  -- Following order is the order of this column.
  followed_at timestamptz not null default now(),
  primary key (user_id, target_id)
);

alter table public.user_follows enable row level security;

create policy "Users manage their own follows"
  on public.user_follows for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create type public.match_status as enum ('scheduled', 'live', 'half_time', 'finished');

create table public.matches (
  id uuid primary key default gen_random_uuid(),
  competition text not null,
  round text not null,
  venue text not null,
  kickoff_at timestamptz not null,
  status public.match_status not null,
  -- Minute played while live, null otherwise.
  minute smallint check (minute >= 0),
  home_team text not null,
  away_team text not null,
  home_code text not null,
  away_code text not null,
  home_score smallint,
  away_score smallint,
  goal_minutes smallint[] not null default '{}',
  -- e.g. "61′ Goal · Real Madrid".
  last_event text,
  updated_at timestamptz not null default now()
);

create index matches_kickoff_at_idx on public.matches (kickoff_at);

alter table public.matches enable row level security;

-- Signed-in users read matches. Only poll-scores (service role) writes them.
create policy "Signed-in users read matches"
  on public.matches for select to authenticated using (true);

-- Live score changes reach the app through Realtime.
alter publication supabase_realtime add table public.matches;

create table public.user_pins (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  match_id uuid not null references public.matches (id) on delete cascade,
  pinned_at timestamptz not null default now(),
  primary key (user_id, match_id)
);

alter table public.user_pins enable row level security;

create policy "Users manage their own pins"
  on public.user_pins for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

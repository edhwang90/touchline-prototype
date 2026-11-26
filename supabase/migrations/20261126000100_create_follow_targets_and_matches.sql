-- Clubs and leagues the user can follow, and the matches shown in Home's live panel.
-- Single-user install: "followed" and "pinned" are timestamps on the row, not join tables.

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
  crest_tone public.crest_tone not null default 'neutral',
  -- Null when not followed. Following order is the order of this column.
  followed_at timestamptz
);

alter table public.follow_targets enable row level security;

create policy "Signed-in user can read follow targets"
  on public.follow_targets for select to authenticated using (true);

create policy "Signed-in user can follow and unfollow"
  on public.follow_targets for update to authenticated using (true) with check (true);

-- The app may only change followed_at. Everything else is written by the service role.
revoke update on public.follow_targets from authenticated;
grant update (followed_at) on public.follow_targets to authenticated;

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
  pinned_at timestamptz,
  updated_at timestamptz not null default now()
);

create index matches_kickoff_at_idx on public.matches (kickoff_at);

alter table public.matches enable row level security;

create policy "Signed-in user can read matches"
  on public.matches for select to authenticated using (true);

create policy "Signed-in user can pin matches"
  on public.matches for update to authenticated using (true) with check (true);

-- The app may only pin and unpin. poll-scores (service role) writes everything else.
revoke update on public.matches from authenticated;
grant update (pinned_at) on public.matches to authenticated;

-- Live score changes reach the app through Realtime.
alter publication supabase_realtime add table public.matches;

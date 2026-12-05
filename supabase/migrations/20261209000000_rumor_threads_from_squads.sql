-- Rumor threads, built from squads. ingest-feeds groups rumor and transfer stories that name a
-- known player into threads: one per player, club and transfer window. Squads come from
-- API-Football's free plan. Its players/squads request takes no season, so the plan's limit to the
-- 2022-2024 seasons doesn't touch it. ingest-feeds reads one club's squad per run, the stalest
-- first, which keeps it under the plan's 100 requests a day. The team ids below were looked up once
-- from API-Football's 2024-25 team lists.

-- Each catalog club's API-Football team id, and when ingest-feeds last read its squad.
create table public.club_squads (
  club text primary key references public.follow_targets (name) on update cascade on delete cascade,
  api_football_id integer not null unique,
  synced_at timestamptz
);

-- Catalog clubs' current players, named the way API-Football names them ("R. Araújo").
create table public.players (
  -- API-Football's player id.
  id integer primary key,
  name text not null,
  club text not null references public.club_squads (club) on update cascade on delete cascade,
  updated_at timestamptz not null default now()
);

create index players_club_idx on public.players (club);

-- Shared like the rest of the catalog: anyone reads them, only Edge Functions (service role) write.
alter table public.club_squads enable row level security;
alter table public.players enable row level security;

create policy "Anyone reads club squads"
  on public.club_squads for select to anon, authenticated using (true);

create policy "Anyone reads players"
  on public.players for select to anon, authenticated using (true);

insert into public.club_squads (club, api_football_id) values
  ('Arsenal', 42),
  ('Aston Villa', 66),
  ('Bournemouth', 35),
  ('Brentford', 55),
  ('Brighton', 51),
  ('Chelsea', 49),
  ('Coventry City', 1346),
  ('Crystal Palace', 52),
  ('Everton', 45),
  ('Fulham', 36),
  ('Hull City', 64),
  ('Ipswich Town', 57),
  ('Leeds United', 63),
  ('Liverpool', 40),
  ('Manchester City', 50),
  ('Manchester United', 33),
  ('Newcastle United', 34),
  ('Nottingham Forest', 65),
  ('Sunderland', 746),
  ('Tottenham Hotspur', 47),
  ('Alavés', 542),
  ('Athletic Bilbao', 531),
  ('Atlético Madrid', 530),
  ('Barcelona', 529),
  ('Celta Vigo', 538),
  ('Deportivo A Coruña', 544),
  ('Elche', 797),
  ('Espanyol', 540),
  ('Getafe', 546),
  ('Levante', 539),
  ('Málaga', 535),
  ('Osasuna', 727),
  ('Racing Santander', 4665),
  ('Rayo Vallecano', 728),
  ('Real Betis', 543),
  ('Real Madrid', 541),
  ('Real Sociedad', 548),
  ('Sevilla', 536),
  ('Valencia', 532),
  ('Villarreal', 533),
  ('Atalanta', 499),
  ('Bologna', 500),
  ('Cagliari', 490),
  ('Como', 895),
  ('Fiorentina', 502),
  ('Frosinone', 512),
  ('Genoa', 495),
  ('Inter Milan', 505),
  ('Juventus', 496),
  ('Lazio', 487),
  ('Lecce', 867),
  ('AC Milan', 489),
  ('Monza', 1579),
  ('Napoli', 492),
  ('Parma', 523),
  ('Roma', 497),
  ('Sassuolo', 488),
  ('Torino', 503),
  ('Udinese', 494),
  ('Venezia', 517),
  ('Augsburg', 170),
  ('Union Berlin', 182),
  ('Werder Bremen', 162),
  ('Borussia Dortmund', 165),
  ('Elversberg', 1660),
  ('Eintracht Frankfurt', 169),
  ('Freiburg', 160),
  ('Hamburger SV', 175),
  ('Hoffenheim', 167),
  ('Köln', 192),
  ('RB Leipzig', 173),
  ('Bayer Leverkusen', 168),
  ('Mainz', 164),
  ('Borussia Mönchengladbach', 163),
  ('Bayern Munich', 157),
  ('Paderborn', 185),
  ('Schalke 04', 174),
  ('Stuttgart', 172),
  ('Angers', 77),
  ('Auxerre', 108),
  ('Brest', 106),
  ('Le Havre', 111),
  ('Le Mans', 1298),
  ('Lens', 116),
  ('Lille', 79),
  ('Lorient', 97),
  ('Lyon', 80),
  ('Marseille', 81),
  ('Monaco', 91),
  ('Nice', 84),
  ('Paris FC', 114),
  ('Paris Saint-Germain', 85),
  ('Rennes', 94),
  ('Strasbourg', 95),
  ('Toulouse', 96),
  ('Troyes', 110),
  ('Sporting CP', 228),
  ('Porto', 212),
  ('Club Brugge', 569),
  ('PSV Eindhoven', 197),
  ('Feyenoord', 209),
  ('Bodø/Glimt', 327),
  ('Viking', 759),
  ('Fenerbahçe', 611),
  ('Galatasaray', 645),
  ('Shakhtar Donetsk', 550),
  ('Slavia Prague', 560),
  ('Slovan Bratislava', 656),
  ('AEK Athens', 575),
  ('LASK', 1026),
  ('Sabah', 13976);

-- A thread is one player's possible move to or from one club in one window. Both rumor tables are
-- empty until ingest-feeds starts writing them, so the new columns need no default.
alter table public.rumor_threads
  add column player_id integer not null,
  add constraint rumor_threads_player_club_window_key unique (player_id, club, transfer_window);

-- A report is one story, linked to its article. Stories are deleted after 14 days, so a report
-- keeps its own copy of the link and headline (the claim).
alter table public.rumor_reports
  add column url text not null,
  add constraint rumor_reports_url_key unique (url);

-- my_rumor_reports gains the url. create or replace view can only add columns at the end.
create or replace view public.my_rumor_reports
with (security_invoker = true)
as
  select
    r.id, r.thread_id, r.published_at, r.source_id, r.stance, r.stage, r.claim, r.created_at,
    ns.name as source_name,
    coalesce(us.rating, ns.default_rating) as source_rating,
    r.url
  from public.rumor_reports r
  join public.news_sources ns on ns.id = r.source_id
  left join public.user_sources us
    on us.source_id = r.source_id and us.user_id = (select auth.uid());

-- prune-stories also deletes threads with no report in 120 days, and their reports with them.
-- Windows carry no year, so this keeps last year's summer thread from collecting this summer's
-- reports.
select cron.alter_job(
  (select jobid from cron.job where jobname = 'prune-stories'),
  command := $$
    delete from public.stories where published_at < now() - interval '14 days';
    delete from public.rumor_threads t
      where not exists (
        select 1 from public.rumor_reports r
        where r.thread_id = t.id and r.published_at >= now() - interval '120 days'
      );
    delete from cron.job_run_details where end_time < now() - interval '7 days';
  $$
);

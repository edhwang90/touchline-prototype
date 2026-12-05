-- Local seed data: the shared catalog, stories, matches and rumors. Mirrors the mock JSON in
-- each feature's mocks/ folder. Keep them in step when the shape of data changes (see Working
-- Rules in CLAUDE.md). Per-user rows (profiles, follows, pins, sources, creators) aren't seeded:
-- handle_new_user makes a user's profile and default sources when they sign up.

-- Mirrors src/features/settings/mocks/newsSources.json. The defaults first, then the rest.
insert into public.news_sources (name, kind, url, covers, default_rating, is_default, stories_this_month, suggestion_reason) values
  ('Official site', 'Club', 'https://liverpool.example/news/rss', '{Liverpool}', 5, true, 23, null),
  ('Official site', 'Club', 'https://realmadrid.example/news/rss', '{Real Madrid}', 5, true, 18, null),
  ('League site', 'League', 'https://premierleague.example/feed.xml', '{Premier League}', 5, true, 15, null),
  ('League site', 'League', 'https://laliga.example/feed.xml', '{La Liga}', 5, true, 11, null),
  ('Beat reporter', 'Newspaper', 'https://localpaper.example/football/rss', '{Liverpool}', 4, true, 58, null),
  ('National paper', 'Newspaper', 'https://nationalpaper.example/sport/rss', '{}', 4, true, 73, null),
  ('Transfer blog', 'Blog', 'https://transferblog.example/rss', '{}', 2, true, 112, null),
  ('Aggregator', 'Aggregator', 'https://aggregator.example/all.rss', '{}', 1, false, 0, null),
  ('Regional paper', 'Newspaper', 'https://regionalpaper.example/sport/rss', '{Liverpool}', 3, false, null, 'Covers Liverpool'),
  ('Madrid fan site', 'Blog', 'https://madridfans.example/feed', '{Real Madrid}', 3, false, null, 'Covers Real Madrid'),
  ('Stats blog', 'Blog', 'https://statsblog.example/rss', '{Premier League}', 3, false, null, 'Premier League analysis'),
  ('Wire service', 'Agency', 'https://wire.example/football.xml', '{}', 3, false, null, 'Fast breaking news');

-- Mirrors src/features/feed/mocks/stories.json (first few rows).
insert into public.stories (published_at, type, headline, club, competition, source_id)
select s.published_at::timestamptz, s.type::public.story_type, s.headline, s.club, s.competition, ns.id
from (values
  ('2026-11-28T17:21:00Z', 'news', 'Chelsea level at Anfield: how the equaliser came about', 'Liverpool', 'Premier League', 'https://localpaper.example/football/rss'),
  ('2026-11-28T16:58:00Z', 'transfer', 'Liverpool agree fee for midfielder ahead of January window', 'Liverpool', 'Premier League', 'https://liverpool.example/news/rss'),
  ('2026-11-28T15:40:00Z', 'news', 'Manager confirms two starters back in training before Napoli', 'Real Madrid', 'La Liga', 'https://localpaper.example/football/rss'),
  ('2026-11-28T14:05:00Z', 'rumor', 'Scouts reportedly watched young winger in midweek cup tie', 'Liverpool', 'Premier League', 'https://transferblog.example/rss'),
  ('2026-11-28T11:30:00Z', 'news', 'What each league-phase result means for the knockout draw', 'Champions League', 'Champions League', 'https://premierleague.example/feed.xml')
) as s (published_at, type, headline, club, competition, source_url)
join public.news_sources ns on ns.url = s.source_url;

-- Mirrors src/features/following/mocks/followTargets.json.
insert into public.follow_targets (name, code, kind, detail) values
  ('Liverpool', 'LI', 'club', 'Premier League'),
  ('Real Madrid', 'RM', 'club', 'La Liga'),
  ('Premier League', 'PL', 'league', 'England'),
  ('La Liga', 'LL', 'league', 'Spain'),
  ('Champions League', 'CL', 'league', 'Europe'),
  ('Chelsea', 'CH', 'club', 'Premier League'),
  ('Arsenal', 'AR', 'club', 'Premier League'),
  ('Napoli', 'NA', 'club', 'Serie A'),
  ('Bayern', 'BA', 'club', 'Bundesliga'),
  ('Serie A', 'SA', 'league', 'Italy'),
  ('Bundesliga', 'BL', 'league', 'Germany'),
  ('Ligue 1', 'L1', 'league', 'France');

-- Mirrors src/features/live-scores/mocks/matches.json (a few rows of each status).
insert into public.matches (competition, round, venue, kickoff_at, status, minute, home_team, away_team, home_code, away_code, home_score, away_score, goal_minutes, last_event) values
  ('La Liga', 'Matchday 14', 'Bernabéu', '2026-11-28T16:15:00Z', 'live', 67, 'Real Madrid', 'Sevilla', 'RMA', 'SEV', 2, 1, '{12,38,61}', '61′ Goal · Real Madrid'),
  ('Premier League', 'Matchday 13', 'Anfield', '2026-11-28T16:30:00Z', 'live', 58, 'Liverpool', 'Chelsea', 'LIV', 'CHE', 1, 1, '{23,55}', '55′ Goal · Chelsea'),
  ('Premier League', 'Matchday 13', 'Villa Park', '2026-11-28T16:30:00Z', 'live', 52, 'Aston Villa', 'Man City', 'AVL', 'MCI', 0, 0, '{}', '48′ Yellow card · Man City'),
  ('Premier League', 'Matchday 13', 'St James'' Park', '2026-11-28T16:00:00Z', 'half_time', 45, 'Newcastle', 'Tottenham', 'NEW', 'TOT', 2, 0, '{9,31}', 'Half time'),
  ('Serie A', 'Matchday 13', 'San Siro', '2026-11-28T16:00:00Z', 'live', 63, 'Inter', 'Juventus', 'INT', 'JUV', 1, 0, '{41}', '41′ Goal · Inter'),
  ('Champions League', 'League phase', 'Maradona', '2026-12-01T21:00:00Z', 'scheduled', null, 'Napoli', 'Real Madrid', 'NAP', 'RMA', null, null, '{}', null),
  ('Champions League', 'League phase', 'Anfield', '2026-12-02T21:00:00Z', 'scheduled', null, 'Liverpool', 'Bayern', 'LIV', 'BAY', null, null, '{}', null),
  ('Premier League', 'Matchday 12', 'Gtech Community Stadium', '2026-11-21T15:00:00Z', 'finished', null, 'Brentford', 'Liverpool', 'BRE', 'LIV', 0, 2, '{34,77}', 'Full time'),
  ('La Liga', 'Matchday 13', 'Bernabéu', '2026-11-22T17:30:00Z', 'finished', null, 'Real Madrid', 'Getafe', 'RMA', 'GET', 3, 0, '{10,52,88}', 'Full time'),
  ('Premier League', 'Matchday 13', 'Emirates Stadium', '2026-11-29T14:00:00Z', 'scheduled', null, 'Arsenal', 'Everton', 'ARS', 'EVE', null, null, '{}', null),
  ('La Liga', 'Matchday 14', 'Camp Nou', '2026-11-29T20:00:00Z', 'scheduled', null, 'Barcelona', 'Atlético Madrid', 'BAR', 'ATM', null, null, '{}', null),
  ('Serie A', 'Matchday 14', 'Maradona', '2026-11-29T19:45:00Z', 'scheduled', null, 'Napoli', 'Lazio', 'NAP', 'LAZ', null, null, '{}', null),
  ('Premier League', 'Matchday 12', 'Old Trafford', '2026-11-22T16:30:00Z', 'finished', null, 'Man United', 'West Ham', 'MUN', 'WHU', 1, 1, '{19,70}', 'Full time'),
  ('La Liga', 'Matchday 13', 'Ramón Sánchez-Pizjuán', '2026-11-23T20:00:00Z', 'finished', null, 'Sevilla', 'Valencia', 'SEV', 'VAL', 2, 0, '{44,81}', 'Full time');


-- Mirrors src/features/rumors/mocks/rumorThreads.json. Each thread is inserted with its reports.

with thread as (
  insert into public.rumor_threads (player_id, club, direction, transfer_window, title, summary) values
    (1001, 'Liverpool', 'inbound', 'january', 'Young winger from the Eredivisie', 'Liverpool scouts have watched him twice this month. Talks reported, no bid yet.')
  returning id
)
insert into public.rumor_reports (thread_id, published_at, source_id, stance, stage, claim, url)
select thread.id, r.published_at::timestamptz, ns.id, r.stance::public.report_stance, r.stage::public.deal_stage, r.claim, r.url
from thread, (values
  ('2026-11-28T14:05:00Z', 'https://transferblog.example/rss', 'supports', null, 'Scouts reportedly watched the winger again in a midweek cup tie.', 'https://transferblog.example/rr-winger-5'),
  ('2026-11-26T09:30:00Z', 'https://nationalpaper.example/sport/rss', 'new_detail', 'talks', 'Initial talks held with the player’s agent; club yet to make a formal offer.', 'https://nationalpaper.example/rr-winger-4'),
  ('2026-11-23T18:10:00Z', 'https://aggregator.example/all.rss', 'denies', null, 'Selling club says no approach has been made.', 'https://aggregator.example/rr-winger-3'),
  ('2026-11-18T11:45:00Z', 'https://localpaper.example/football/rss', 'supports', 'interest', 'Recruitment staff have the winger on a January shortlist.', 'https://localpaper.example/rr-winger-2'),
  ('2026-11-12T20:00:00Z', 'https://transferblog.example/rss', 'supports', null, 'First mention: Liverpool “monitoring” the winger.', 'https://transferblog.example/rr-winger-1')
) as r (published_at, source_url, stance, stage, claim, url)
join public.news_sources ns on ns.url = r.source_url;

with thread as (
  insert into public.rumor_threads (player_id, club, direction, transfer_window, title, summary) values
    (1002, 'Real Madrid', 'outbound', 'summer', 'Full-back linked with a summer move', 'Contract talks have stalled. Two clubs reportedly interested.')
  returning id
)
insert into public.rumor_reports (thread_id, published_at, source_id, stance, stage, claim, url)
select thread.id, r.published_at::timestamptz, ns.id, r.stance::public.report_stance, r.stage::public.deal_stage, r.claim, r.url
from thread, (values
  ('2026-11-27T22:10:00Z', 'https://nationalpaper.example/sport/rss', 'supports', null, 'Contract talks have stalled over length of the new deal.', 'https://nationalpaper.example/rr-fullback-3'),
  ('2026-11-24T13:20:00Z', 'https://localpaper.example/football/rss', 'supports', 'interest', 'Two clubs have asked to be kept informed.', 'https://localpaper.example/rr-fullback-2'),
  ('2026-11-20T08:15:00Z', 'https://transferblog.example/rss', 'supports', null, 'First mention: player open to a move next summer.', 'https://transferblog.example/rr-fullback-1')
) as r (published_at, source_url, stance, stage, claim, url)
join public.news_sources ns on ns.url = r.source_url;

with thread as (
  insert into public.rumor_threads (player_id, club, direction, transfer_window, title, summary) values
    (1003, 'Liverpool', 'inbound', 'january', 'Midfielder ahead of January', 'Confirmed by the club: fee agreed, medical next week. This rumor became a transfer.')
  returning id
)
insert into public.rumor_reports (thread_id, published_at, source_id, stance, stage, claim, url)
select thread.id, r.published_at::timestamptz, ns.id, r.stance::public.report_stance, r.stage::public.deal_stage, r.claim, r.url
from thread, (values
  ('2026-11-28T16:58:00Z', 'https://liverpool.example/news/rss', 'fee_agreed', 'fee_agreed', 'Club statement: fee agreed with the selling club. Personal terms and a medical to follow.', 'https://liverpool.example/rr-midfielder-9'),
  ('2026-11-27T13:10:00Z', 'https://liverpool.example/news/rss', 'confirms', null, 'Manager confirms in his press conference that an offer has been made.', 'https://liverpool.example/rr-midfielder-8'),
  ('2026-11-25T19:40:00Z', 'https://localpaper.example/football/rss', 'supports', 'talks', 'Clubs in advanced talks over a fee.', 'https://localpaper.example/rr-midfielder-7'),
  ('2026-11-22T19:15:00Z', 'https://aggregator.example/all.rss', 'disputes', null, 'Claims the player would prefer a move to Spain.', 'https://aggregator.example/rr-midfielder-6'),
  ('2026-11-20T09:00:00Z', 'https://transferblog.example/rss', 'new_detail', null, 'Asking price said to be around €40m, add-ons included.', 'https://transferblog.example/rr-midfielder-5'),
  ('2026-11-16T10:05:00Z', 'https://nationalpaper.example/sport/rss', 'supports', 'interest', 'Midfielder is the club’s top January target.', 'https://nationalpaper.example/rr-midfielder-4'),
  ('2026-11-09T18:20:00Z', 'https://nationalpaper.example/sport/rss', 'denies', null, 'Selling club’s coach: “He is not for sale in January.”', 'https://nationalpaper.example/rr-midfielder-3'),
  ('2026-11-05T14:00:00Z', 'https://transferblog.example/rss', 'supports', null, 'Liverpool scouts have watched him in his last two games.', 'https://transferblog.example/rr-midfielder-2'),
  ('2026-11-02T21:30:00Z', 'https://aggregator.example/all.rss', 'first_report', null, 'Interest from Liverpool.', 'https://aggregator.example/rr-midfielder-1')
) as r (published_at, source_url, stance, stage, claim, url)
join public.news_sources ns on ns.url = r.source_url;

with thread as (
  insert into public.rumor_threads (player_id, club, direction, transfer_window, title, summary) values
    (1004, 'Real Madrid', 'inbound', 'summer', 'Striker search back on', 'Low-confidence reports that the club is weighing a summer striker signing.')
  returning id
)
insert into public.rumor_reports (thread_id, published_at, source_id, stance, stage, claim, url)
select thread.id, r.published_at::timestamptz, ns.id, r.stance::public.report_stance, r.stage::public.deal_stage, r.claim, r.url
from thread, (values
  ('2026-11-26T16:00:00Z', 'https://aggregator.example/all.rss', 'supports', null, 'Club said to be compiling a striker shortlist.', 'https://aggregator.example/rr-striker-2'),
  ('2026-11-25T12:00:00Z', 'https://transferblog.example/rss', 'supports', null, 'First mention: summer striker search.', 'https://transferblog.example/rr-striker-1')
) as r (published_at, source_url, stance, stage, claim, url)
join public.news_sources ns on ns.url = r.source_url;

with thread as (
  insert into public.rumor_threads (player_id, club, direction, transfer_window, title, summary) values
    (1005, 'Real Madrid', 'inbound', 'summer', 'Teenage Brazilian midfielder', 'Talks held with his club ahead of a summer move, once he turns 18.')
  returning id
)
insert into public.rumor_reports (thread_id, published_at, source_id, stance, stage, claim, url)
select thread.id, r.published_at::timestamptz, ns.id, r.stance::public.report_stance, r.stage::public.deal_stage, r.claim, r.url
from thread, (values
  ('2026-11-28T11:15:00Z', 'https://nationalpaper.example/sport/rss', 'supports', 'talks', 'Talks held with his club over a summer move.', 'https://nationalpaper.example/rr-brazil-4'),
  ('2026-11-23T16:40:00Z', 'https://transferblog.example/rss', 'new_detail', null, 'Release clause reported at €60m.', 'https://transferblog.example/rr-brazil-3'),
  ('2026-11-16T19:05:00Z', 'https://localpaper.example/football/rss', 'supports', 'interest', 'Scouts watched him at the under-20 tournament.', 'https://localpaper.example/rr-brazil-2'),
  ('2026-11-10T13:00:00Z', 'https://aggregator.example/all.rss', 'first_report', null, 'Real Madrid interested in the teenage midfielder.', 'https://aggregator.example/rr-brazil-1')
) as r (published_at, source_url, stance, stage, claim, url)
join public.news_sources ns on ns.url = r.source_url;

with thread as (
  insert into public.rumor_threads (player_id, club, direction, transfer_window, title, summary) values
    (1006, 'Liverpool', 'inbound', 'january', 'Bundesliga centre-back', 'Liverpool among several clubs tracking him. No contact reported yet.')
  returning id
)
insert into public.rumor_reports (thread_id, published_at, source_id, stance, stage, claim, url)
select thread.id, r.published_at::timestamptz, ns.id, r.stance::public.report_stance, r.stage::public.deal_stage, r.claim, r.url
from thread, (values
  ('2026-11-26T15:50:00Z', 'https://nationalpaper.example/sport/rss', 'supports', 'interest', 'Liverpool among the clubs tracking the centre-back.', 'https://nationalpaper.example/rr-cb-3'),
  ('2026-11-21T10:20:00Z', 'https://aggregator.example/all.rss', 'disputes', null, 'Player’s camp says he is happy in Germany.', 'https://aggregator.example/rr-cb-2'),
  ('2026-11-19T08:45:00Z', 'https://transferblog.example/rss', 'first_report', null, 'Liverpool scouts at his last two games.', 'https://transferblog.example/rr-cb-1')
) as r (published_at, source_url, stance, stage, claim, url)
join public.news_sources ns on ns.url = r.source_url;

with thread as (
  insert into public.rumor_threads (player_id, club, direction, transfer_window, title, summary) values
    (1007, 'Real Madrid', 'inbound', 'summer', 'Premier League centre-back', 'Agent meeting reported. No bid yet.')
  returning id
)
insert into public.rumor_reports (thread_id, published_at, source_id, stance, stage, claim, url)
select thread.id, r.published_at::timestamptz, ns.id, r.stance::public.report_stance, r.stage::public.deal_stage, r.claim, r.url
from thread, (values
  ('2026-11-24T22:15:00Z', 'https://localpaper.example/football/rss', 'supports', 'interest', 'Centre-back is on the summer shortlist.', 'https://localpaper.example/rr-rmcb-3'),
  ('2026-11-18T17:00:00Z', 'https://nationalpaper.example/sport/rss', 'new_detail', null, 'His agent met club officials in Madrid.', 'https://nationalpaper.example/rr-rmcb-2'),
  ('2026-11-14T10:30:00Z', 'https://transferblog.example/rss', 'first_report', null, 'Real Madrid monitoring the defender.', 'https://transferblog.example/rr-rmcb-1')
) as r (published_at, source_url, stance, stage, claim, url)
join public.news_sources ns on ns.url = r.source_url;

with thread as (
  insert into public.rumor_threads (player_id, club, direction, transfer_window, title, summary) values
    (1008, 'Liverpool', 'outbound', 'january', 'Academy goalkeeper loan', 'Done: joins a second-tier side on loan until the end of the season.')
  returning id
)
insert into public.rumor_reports (thread_id, published_at, source_id, stance, stage, claim, url)
select thread.id, r.published_at::timestamptz, ns.id, r.stance::public.report_stance, r.stage::public.deal_stage, r.claim, r.url
from thread, (values
  ('2026-11-27T18:45:00Z', 'https://liverpool.example/news/rss', 'confirms', 'signed', 'Club statement: loan agreed until the end of the season.', 'https://liverpool.example/rr-keeper-3'),
  ('2026-11-23T12:30:00Z', 'https://localpaper.example/football/rss', 'supports', 'talks', 'Two second-tier clubs in talks over a loan.', 'https://localpaper.example/rr-keeper-2'),
  ('2026-11-17T09:10:00Z', 'https://transferblog.example/rss', 'first_report', null, 'Academy goalkeeper could go out on loan in January.', 'https://transferblog.example/rr-keeper-1')
) as r (published_at, source_url, stance, stage, claim, url)
join public.news_sources ns on ns.url = r.source_url;

with thread as (
  insert into public.rumor_threads (player_id, club, direction, transfer_window, title, summary) values
    (1009, 'Real Madrid', 'outbound', 'january', 'Young winger loan', 'Talk of a mid-season loan. The club says he stays.')
  returning id
)
insert into public.rumor_reports (thread_id, published_at, source_id, stance, stage, claim, url)
select thread.id, r.published_at::timestamptz, ns.id, r.stance::public.report_stance, r.stage::public.deal_stage, r.claim, r.url
from thread, (values
  ('2026-11-26T19:20:00Z', 'https://realmadrid.example/news/rss', 'denies', null, 'Manager: “He stays. He is part of our plans.”', 'https://realmadrid.example/rr-rmloan-2'),
  ('2026-11-21T14:00:00Z', 'https://transferblog.example/rss', 'first_report', null, 'Winger could go on loan in January for more minutes.', 'https://transferblog.example/rr-rmloan-1')
) as r (published_at, source_url, stance, stage, claim, url)
join public.news_sources ns on ns.url = r.source_url;

with thread as (
  insert into public.rumor_threads (player_id, club, direction, transfer_window, title, summary) values
    (1010, 'Liverpool', 'outbound', 'summer', 'Veteran forward could leave', 'Early reports of a summer exit as his contract runs down.')
  returning id
)
insert into public.rumor_reports (thread_id, published_at, source_id, stance, stage, claim, url)
select thread.id, r.published_at::timestamptz, ns.id, r.stance::public.report_stance, r.stage::public.deal_stage, r.claim, r.url
from thread, (values
  ('2026-11-25T08:30:00Z', 'https://aggregator.example/all.rss', 'supports', null, 'Forward said to be weighing offers from abroad.', 'https://aggregator.example/rr-fwdexit-2'),
  ('2026-11-24T21:00:00Z', 'https://transferblog.example/rss', 'first_report', null, 'Contract talks yet to begin. An exit next summer is possible.', 'https://transferblog.example/rr-fwdexit-1')
) as r (published_at, source_url, stance, stage, claim, url)
join public.news_sources ns on ns.url = r.source_url;

-- Mirrors src/features/settings/mocks/creators.json. Home reads the feed_url of each one a user follows.
insert into public.creators (name, initials, platform, handle, focus, about, stat, freshness, found_via, covers, suggested, feed_url) values
  ('Liverpool beat writer', 'BW', 'bluesky', '@beatwriter.example', 'Liverpool news', null, null, null, null, '{Liverpool}', false, null),
  ('Tactics analyst', 'TA', 'youtube', 'Tactics Weekly', 'Match analysis', null, null, null, null, '{}', false, null),
  ('Madrid correspondent', 'MC', 'mastodon', '@madridcorr@mastodon.example', 'Real Madrid news', null, null, null, null, '{Real Madrid}', false, null),
  ('Weekly football podcast', 'FP', 'podcast', 'The Touchline Pod', 'Premier League', null, null, null, null, '{Premier League}', false, null),
  ('Scouting newsletter', 'SN', 'newsletter', 'scouting.example', 'Young players', null, null, null, null, '{}', false, null),
  ('Kop End Weekly', 'KE', 'podcast', null, null, 'Fan podcast: match reaction, transfer talk', '312 episodes', 'New episode 2 days ago', 'Podcast Index', '{Liverpool}', false, 'https://feeds.example.com/kop-end-weekly'),
  ('Merseyside Matchday', 'MM', 'youtube', null, null, 'Post-match analysis and press conferences', '210K subscribers', 'Uploads weekly', 'YouTube · cached daily', '{Liverpool}', true, 'https://www.youtube.com/feeds/videos.xml?channel_id=UCmockMerseysideMatchday'),
  ('Bernabéu Bulletin', 'BB', 'podcast', null, null, 'English-language Real Madrid podcast', '96 episodes', 'New episode yesterday', 'Podcast Index', '{Real Madrid}', true, 'https://feeds.example.com/bernabeu-bulletin'),
  ('Reds reporter', 'RR', 'bluesky', null, null, 'Covers Liverpool for a regional paper', '18K followers', 'Posts daily', 'Bluesky search', '{Liverpool}', true, null),
  ('Madrid Tactics Lab', 'ML', 'youtube', null, null, 'Tactical breakdowns with match footage', '85K subscribers', 'Uploads twice a week', 'YouTube · cached daily', '{Real Madrid}', true, null),
  ('Premier League Tactics Hour', 'TH', 'podcast', null, null, 'One match, one hour, every week', '180 episodes', 'New episode 4 days ago', 'Apple Podcasts', '{Premier League}', true, null),
  ('Transfer Ledger', 'TL', 'newsletter', null, null, 'Weekly transfer round-up with sources', 'Weekly', 'Last issue Friday', 'RSS', '{Premier League}', true, null),
  ('Red Pass', 'RP', 'podcast', null, null, 'Tactics and youth-team deep dives', '148 episodes', 'New episode 5 days ago', 'Apple Podcasts', '{Liverpool}', false, null),
  ('La Liga correspondent', 'LC', 'mastodon', null, null, 'Spanish football news in English', '6K followers', 'Posts daily', 'Mastodon search', '{La Liga}', false, null),
  ('La Liga Lowdown', 'LL', 'podcast', null, null, 'Weekly round-up of every match', '210 episodes', 'New episode 3 days ago', 'Podcast Index', '{La Liga}', false, null);

-- Mirrors src/features/settings/mocks/appSettings.json. Seed data only: the app has no default provider.
update public.app_settings
set scores_provider = 'football_data', scores_key_last4 = '3f9a';

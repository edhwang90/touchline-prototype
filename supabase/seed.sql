-- Local seed data. Mirrors src/features/feed/mocks/stories.json (first few rows).
-- Keep the two in step when the shape of data changes (see Working Rules in CLAUDE.md).

insert into public.stories (published_at, type, headline, club, competition, source_name, source_rating) values
  ('2026-11-28T17:21:00Z', 'news', 'Chelsea level at Anfield: how the equaliser came about', 'Liverpool', 'Premier League', 'Beat reporter', 4),
  ('2026-11-28T16:58:00Z', 'transfer', 'Liverpool agree fee for midfielder ahead of January window', 'Liverpool', 'Premier League', 'Official site', 5),
  ('2026-11-28T15:40:00Z', 'news', 'Manager confirms two starters back in training before Napoli', 'Real Madrid', 'La Liga', 'Beat reporter', 4),
  ('2026-11-28T14:05:00Z', 'rumour', 'Scouts reportedly watched young winger in midweek cup tie', 'Liverpool', 'Premier League', 'Transfer blog', 2),
  ('2026-11-28T11:30:00Z', 'news', 'What each league-phase result means for the knockout draw', 'Champions League', 'Champions League', 'League site', 5);

-- Mirrors src/features/following/mocks/followTargets.json.
insert into public.follow_targets (name, code, kind, detail, crest_tone, followed_at) values
  ('Liverpool', 'LI', 'club', 'Premier League', 'red', '2026-11-01T10:00:00Z'),
  ('Real Madrid', 'RM', 'club', 'La Liga', 'indigo', '2026-11-01T10:01:00Z'),
  ('Premier League', 'PL', 'league', 'England', 'neutral', '2026-11-01T10:02:00Z'),
  ('La Liga', 'LL', 'league', 'Spain', 'neutral', '2026-11-01T10:03:00Z'),
  ('Champions League', 'CL', 'league', 'Europe', 'neutral', '2026-11-01T10:04:00Z'),
  ('Chelsea', 'CH', 'club', 'Premier League', 'neutral', null),
  ('Arsenal', 'AR', 'club', 'Premier League', 'neutral', null),
  ('Napoli', 'NA', 'club', 'Serie A', 'neutral', null),
  ('Bayern', 'BA', 'club', 'Bundesliga', 'neutral', null),
  ('Serie A', 'SA', 'league', 'Italy', 'neutral', null),
  ('Bundesliga', 'BL', 'league', 'Germany', 'neutral', null),
  ('Ligue 1', 'L1', 'league', 'France', 'neutral', null);

-- Mirrors src/features/live-scores/mocks/matches.json (a few rows of each status).
insert into public.matches (competition, round, venue, kickoff_at, status, minute, home_team, away_team, home_code, away_code, home_score, away_score, goal_minutes, last_event, pinned_at) values
  ('La Liga', 'Matchday 14', 'Bernabéu', '2026-11-28T16:15:00Z', 'live', 67, 'Real Madrid', 'Sevilla', 'RMA', 'SEV', 2, 1, '{12,38,61}', '61′ Goal · Real Madrid', '2026-11-28T16:10:00Z'),
  ('Premier League', 'Matchday 13', 'Anfield', '2026-11-28T16:30:00Z', 'live', 58, 'Liverpool', 'Chelsea', 'LIV', 'CHE', 1, 1, '{23,55}', '55′ Goal · Chelsea', '2026-11-28T16:11:00Z'),
  ('Premier League', 'Matchday 13', 'Villa Park', '2026-11-28T16:30:00Z', 'live', 52, 'Aston Villa', 'Man City', 'AVL', 'MCI', 0, 0, '{}', '48′ Yellow card · Man City', null),
  ('Premier League', 'Matchday 13', 'St James'' Park', '2026-11-28T16:00:00Z', 'half_time', 45, 'Newcastle', 'Tottenham', 'NEW', 'TOT', 2, 0, '{9,31}', 'Half time', null),
  ('Serie A', 'Matchday 13', 'San Siro', '2026-11-28T16:00:00Z', 'live', 63, 'Inter', 'Juventus', 'INT', 'JUV', 1, 0, '{41}', '41′ Goal · Inter', null),
  ('Champions League', 'League phase', 'Maradona', '2026-12-01T21:00:00Z', 'scheduled', null, 'Napoli', 'Real Madrid', 'NAP', 'RMA', null, null, '{}', null, null),
  ('Champions League', 'League phase', 'Anfield', '2026-12-02T21:00:00Z', 'scheduled', null, 'Liverpool', 'Bayern', 'LIV', 'BAY', null, null, '{}', null, null),
  ('Premier League', 'Matchday 12', 'Gtech Community Stadium', '2026-11-21T15:00:00Z', 'finished', null, 'Brentford', 'Liverpool', 'BRE', 'LIV', 0, 2, '{34,77}', 'Full time', null),
  ('La Liga', 'Matchday 13', 'Bernabéu', '2026-11-22T17:30:00Z', 'finished', null, 'Real Madrid', 'Getafe', 'RMA', 'GET', 3, 0, '{10,52,88}', 'Full time', null);


-- Mirrors src/features/rumours/mocks/rumourThreads.json. Each thread is inserted with its reports.

with thread as (
  insert into public.rumour_threads (club, direction, transfer_window, title, summary) values
    ('Liverpool', 'inbound', 'january', 'Young winger from the Eredivisie', 'Liverpool scouts have watched him twice this month. Talks reported, no bid yet.')
  returning id
)
insert into public.rumour_reports (thread_id, published_at, source_name, source_rating, stance, stage, claim)
select thread.id, r.published_at::timestamptz, r.source_name, r.source_rating, r.stance::public.report_stance, r.stage::public.deal_stage, r.claim
from thread, (values
  ('2026-11-28T14:05:00Z', 'Transfer blog', 2, 'supports', null, 'Scouts reportedly watched the winger again in a midweek cup tie.'),
  ('2026-11-26T09:30:00Z', 'National paper', 4, 'new_detail', 'talks', 'Initial talks held with the player’s agent; club yet to make a formal offer.'),
  ('2026-11-23T18:10:00Z', 'Aggregator', 1, 'denies', null, 'Selling club says no approach has been made.'),
  ('2026-11-18T11:45:00Z', 'Beat reporter', 4, 'supports', 'interest', 'Recruitment staff have the winger on a January shortlist.'),
  ('2026-11-12T20:00:00Z', 'Transfer blog', 2, 'supports', null, 'First mention: Liverpool “monitoring” the winger.')
) as r (published_at, source_name, source_rating, stance, stage, claim);

with thread as (
  insert into public.rumour_threads (club, direction, transfer_window, title, summary) values
    ('Real Madrid', 'outbound', 'summer', 'Full-back linked with a summer move', 'Contract talks have stalled. Two clubs reportedly interested.')
  returning id
)
insert into public.rumour_reports (thread_id, published_at, source_name, source_rating, stance, stage, claim)
select thread.id, r.published_at::timestamptz, r.source_name, r.source_rating, r.stance::public.report_stance, r.stage::public.deal_stage, r.claim
from thread, (values
  ('2026-11-27T22:10:00Z', 'National paper', 4, 'supports', null, 'Contract talks have stalled over length of the new deal.'),
  ('2026-11-24T13:20:00Z', 'Beat reporter', 4, 'supports', 'interest', 'Two clubs have asked to be kept informed.'),
  ('2026-11-20T08:15:00Z', 'Transfer blog', 2, 'supports', null, 'First mention: player open to a move next summer.')
) as r (published_at, source_name, source_rating, stance, stage, claim);

with thread as (
  insert into public.rumour_threads (club, direction, transfer_window, title, summary) values
    ('Liverpool', 'inbound', 'january', 'Midfielder ahead of January', 'Confirmed by the club: fee agreed, medical next week. This rumour became a transfer.')
  returning id
)
insert into public.rumour_reports (thread_id, published_at, source_name, source_rating, stance, stage, claim)
select thread.id, r.published_at::timestamptz, r.source_name, r.source_rating, r.stance::public.report_stance, r.stage::public.deal_stage, r.claim
from thread, (values
  ('2026-11-28T16:58:00Z', 'Official site', 5, 'fee_agreed', 'fee_agreed', 'Club statement: fee agreed with the selling club. Personal terms and a medical to follow.'),
  ('2026-11-27T13:10:00Z', 'Official site', 5, 'confirms', null, 'Manager confirms in his press conference that an offer has been made.'),
  ('2026-11-25T19:40:00Z', 'Beat reporter', 4, 'supports', 'talks', 'Clubs in advanced talks over a fee.'),
  ('2026-11-22T19:15:00Z', 'Aggregator', 1, 'disputes', null, 'Claims the player would prefer a move to Spain.'),
  ('2026-11-20T09:00:00Z', 'Transfer blog', 2, 'new_detail', null, 'Asking price said to be around €40m, add-ons included.'),
  ('2026-11-16T10:05:00Z', 'National paper', 4, 'supports', 'interest', 'Midfielder is the club’s top January target.'),
  ('2026-11-09T18:20:00Z', 'National paper', 4, 'denies', null, 'Selling club’s coach: “He is not for sale in January.”'),
  ('2026-11-05T14:00:00Z', 'Transfer blog', 2, 'supports', null, 'Liverpool scouts have watched him in his last two games.'),
  ('2026-11-02T21:30:00Z', 'Aggregator', 1, 'first_report', null, 'Interest from Liverpool.')
) as r (published_at, source_name, source_rating, stance, stage, claim);

with thread as (
  insert into public.rumour_threads (club, direction, transfer_window, title, summary) values
    ('Real Madrid', 'inbound', 'summer', 'Striker search back on', 'Low-confidence reports that the club is weighing a summer striker signing.')
  returning id
)
insert into public.rumour_reports (thread_id, published_at, source_name, source_rating, stance, stage, claim)
select thread.id, r.published_at::timestamptz, r.source_name, r.source_rating, r.stance::public.report_stance, r.stage::public.deal_stage, r.claim
from thread, (values
  ('2026-11-26T16:00:00Z', 'Aggregator', 1, 'supports', null, 'Club said to be compiling a striker shortlist.'),
  ('2026-11-25T12:00:00Z', 'Transfer blog', 2, 'supports', null, 'First mention: summer striker search.')
) as r (published_at, source_name, source_rating, stance, stage, claim);

with thread as (
  insert into public.rumour_threads (club, direction, transfer_window, title, summary) values
    ('Real Madrid', 'inbound', 'summer', 'Teenage Brazilian midfielder', 'Talks held with his club ahead of a summer move, once he turns 18.')
  returning id
)
insert into public.rumour_reports (thread_id, published_at, source_name, source_rating, stance, stage, claim)
select thread.id, r.published_at::timestamptz, r.source_name, r.source_rating, r.stance::public.report_stance, r.stage::public.deal_stage, r.claim
from thread, (values
  ('2026-11-28T11:15:00Z', 'National paper', 4, 'supports', 'talks', 'Talks held with his club over a summer move.'),
  ('2026-11-23T16:40:00Z', 'Transfer blog', 2, 'new_detail', null, 'Release clause reported at €60m.'),
  ('2026-11-16T19:05:00Z', 'Beat reporter', 4, 'supports', 'interest', 'Scouts watched him at the under-20 tournament.'),
  ('2026-11-10T13:00:00Z', 'Aggregator', 1, 'first_report', null, 'Real Madrid interested in the teenage midfielder.')
) as r (published_at, source_name, source_rating, stance, stage, claim);

with thread as (
  insert into public.rumour_threads (club, direction, transfer_window, title, summary) values
    ('Liverpool', 'inbound', 'january', 'Bundesliga centre-back', 'Liverpool among several clubs tracking him. No contact reported yet.')
  returning id
)
insert into public.rumour_reports (thread_id, published_at, source_name, source_rating, stance, stage, claim)
select thread.id, r.published_at::timestamptz, r.source_name, r.source_rating, r.stance::public.report_stance, r.stage::public.deal_stage, r.claim
from thread, (values
  ('2026-11-26T15:50:00Z', 'National paper', 4, 'supports', 'interest', 'Liverpool among the clubs tracking the centre-back.'),
  ('2026-11-21T10:20:00Z', 'Aggregator', 1, 'disputes', null, 'Player’s camp says he is happy in Germany.'),
  ('2026-11-19T08:45:00Z', 'Transfer blog', 2, 'first_report', null, 'Liverpool scouts at his last two games.')
) as r (published_at, source_name, source_rating, stance, stage, claim);

with thread as (
  insert into public.rumour_threads (club, direction, transfer_window, title, summary) values
    ('Real Madrid', 'inbound', 'summer', 'Premier League centre-back', 'Agent meeting reported. No bid yet.')
  returning id
)
insert into public.rumour_reports (thread_id, published_at, source_name, source_rating, stance, stage, claim)
select thread.id, r.published_at::timestamptz, r.source_name, r.source_rating, r.stance::public.report_stance, r.stage::public.deal_stage, r.claim
from thread, (values
  ('2026-11-24T22:15:00Z', 'Beat reporter', 4, 'supports', 'interest', 'Centre-back is on the summer shortlist.'),
  ('2026-11-18T17:00:00Z', 'National paper', 4, 'new_detail', null, 'His agent met club officials in Madrid.'),
  ('2026-11-14T10:30:00Z', 'Transfer blog', 2, 'first_report', null, 'Real Madrid monitoring the defender.')
) as r (published_at, source_name, source_rating, stance, stage, claim);

with thread as (
  insert into public.rumour_threads (club, direction, transfer_window, title, summary) values
    ('Liverpool', 'outbound', 'january', 'Academy goalkeeper loan', 'Done: joins a second-tier side on loan until the end of the season.')
  returning id
)
insert into public.rumour_reports (thread_id, published_at, source_name, source_rating, stance, stage, claim)
select thread.id, r.published_at::timestamptz, r.source_name, r.source_rating, r.stance::public.report_stance, r.stage::public.deal_stage, r.claim
from thread, (values
  ('2026-11-27T18:45:00Z', 'Official site', 5, 'confirms', 'signed', 'Club statement: loan agreed until the end of the season.'),
  ('2026-11-23T12:30:00Z', 'Beat reporter', 4, 'supports', 'talks', 'Two second-tier clubs in talks over a loan.'),
  ('2026-11-17T09:10:00Z', 'Transfer blog', 2, 'first_report', null, 'Academy goalkeeper could go out on loan in January.')
) as r (published_at, source_name, source_rating, stance, stage, claim);

with thread as (
  insert into public.rumour_threads (club, direction, transfer_window, title, summary) values
    ('Real Madrid', 'outbound', 'january', 'Young winger loan', 'Talk of a mid-season loan. The club says he stays.')
  returning id
)
insert into public.rumour_reports (thread_id, published_at, source_name, source_rating, stance, stage, claim)
select thread.id, r.published_at::timestamptz, r.source_name, r.source_rating, r.stance::public.report_stance, r.stage::public.deal_stage, r.claim
from thread, (values
  ('2026-11-26T19:20:00Z', 'Official site', 5, 'denies', null, 'Manager: “He stays. He is part of our plans.”'),
  ('2026-11-21T14:00:00Z', 'Transfer blog', 2, 'first_report', null, 'Winger could go on loan in January for more minutes.')
) as r (published_at, source_name, source_rating, stance, stage, claim);

with thread as (
  insert into public.rumour_threads (club, direction, transfer_window, title, summary) values
    ('Liverpool', 'outbound', 'summer', 'Veteran forward could leave', 'Early reports of a summer exit as his contract runs down.')
  returning id
)
insert into public.rumour_reports (thread_id, published_at, source_name, source_rating, stance, stage, claim)
select thread.id, r.published_at::timestamptz, r.source_name, r.source_rating, r.stance::public.report_stance, r.stage::public.deal_stage, r.claim
from thread, (values
  ('2026-11-25T08:30:00Z', 'Aggregator', 1, 'supports', null, 'Forward said to be weighing offers from abroad.'),
  ('2026-11-24T21:00:00Z', 'Transfer blog', 2, 'first_report', null, 'Contract talks yet to begin. An exit next summer is possible.')
) as r (published_at, source_name, source_rating, stance, stage, claim);

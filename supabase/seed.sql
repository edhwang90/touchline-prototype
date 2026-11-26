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

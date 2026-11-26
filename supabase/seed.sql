-- Local seed data. Mirrors src/features/feed/mocks/stories.json (first few rows).
-- Keep the two in step when the shape of data changes (see Working Rules in CLAUDE.md).

insert into public.stories (published_at, type, headline, club, competition, source_name, source_rating) values
  ('2026-11-28T17:21:00Z', 'news', 'Chelsea level at Anfield: how the equaliser came about', 'Liverpool', 'Premier League', 'Beat reporter', 4),
  ('2026-11-28T16:58:00Z', 'transfer', 'Liverpool agree fee for midfielder ahead of January window', 'Liverpool', 'Premier League', 'Official site', 5),
  ('2026-11-28T15:40:00Z', 'news', 'Manager confirms two starters back in training before Napoli', 'Real Madrid', 'La Liga', 'Beat reporter', 4),
  ('2026-11-28T14:05:00Z', 'rumour', 'Scouts reportedly watched young winger in midweek cup tie', 'Liverpool', 'Premier League', 'Transfer blog', 2),
  ('2026-11-28T11:30:00Z', 'news', 'What each league-phase result means for the knockout draw', 'Champions League', 'Champions League', 'League site', 5);

-- poll-scores reads football-data.org instead of API-Football, whose free plan doesn't cover the
-- current season. Each match is keyed by its football-data.org id. The table holds no
-- API-Football rows: every run against it failed.
alter table public.matches rename column api_football_id to football_data_id;
alter table public.matches
  rename constraint matches_api_football_id_key to matches_football_data_id_key;

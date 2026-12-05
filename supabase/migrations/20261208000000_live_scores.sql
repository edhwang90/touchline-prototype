-- Live scores: Home's live panel shows each live match's score, minute, team codes, goal times and
-- latest event. poll-scores keeps the score while a match is played. Pins stay in the browser.
-- The columns are nullable where football-data.org may leave them out; poll-scores fills them.
alter table public.matches
  add column minute smallint check (minute >= 0),
  add column home_code text,
  add column away_code text,
  add column goal_minutes smallint[] not null default '{}',
  -- e.g. "61′ Goal · Real Madrid".
  add column last_event text;

-- Every minute, pg_cron asks poll-scores for live scores, the way the 3-hourly job asks for the
-- fixtures (same Vault secrets). poll-scores calls football-data.org only while a catalog match
-- may be in play, with one request, so a run adds at most 1 to the 6 the 3-hourly sync makes.
select cron.schedule(
  'poll-scores-live',
  '* * * * *',
  $$ select net.http_post(
       url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url')
              || '/functions/v1/poll-scores',
       headers := jsonb_build_object(
         'Content-Type', 'application/json',
         'apikey', (select decrypted_secret from vault.decrypted_secrets where name = 'secret_key')
       ),
       body := '{"live": true}'::jsonb,
       timeout_milliseconds := 30000
     ) $$
);

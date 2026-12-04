-- No live scoring: Home's Fixtures lists matches without scores until they finish, and nobody pins
-- them. So pins go, and so do a match's minute, goals, last event and crest codes, which only the
-- live panel showed. poll-scores keys each match by its API-Football fixture id, and a fixture can
-- be listed before its ground is known.
drop table public.user_pins;

alter table public.matches
  drop column minute,
  drop column goal_minutes,
  drop column last_event,
  drop column home_code,
  drop column away_code,
  add column api_football_id bigint unique,
  alter column venue drop not null;

-- Every 3 hours, at 5 past, pg_cron calls poll-scores the way it calls ingest-feeds, with the
-- "cron" secret key from Vault (see the ingest_feeds migration). Each run makes 6 API-Football
-- requests, one per catalog competition: 48 a day, under the free plan's 100.
select cron.schedule(
  'poll-scores',
  '5 */3 * * *',
  $$ select net.http_post(
       url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url')
              || '/functions/v1/poll-scores',
       headers := jsonb_build_object(
         'Content-Type', 'application/json',
         'apikey', (select decrypted_secret from vault.decrypted_secrets where name = 'secret_key')
       ),
       body := '{}'::jsonb,
       timeout_milliseconds := 60000
     ) $$
);

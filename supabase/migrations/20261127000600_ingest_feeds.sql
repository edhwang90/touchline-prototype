-- ingest-feeds: what it needs to write stories, and its 15-minute schedule.

-- stories.url is how reruns recognise a story they already have. Seed stories have no url;
-- a unique constraint allows any number of nulls.
alter table public.stories add constraint stories_url_key unique (url);

-- When ingest-feeds last claimed a run, so it runs at most every 10 minutes whoever calls it.
alter table public.app_settings add column feeds_ingested_at timestamptz;

-- Every 15 minutes, pg_cron calls the function through pg_net. The project URL comes from Vault,
-- so this migration holds nothing project-specific. The owner stores it once:
--   select vault.create_secret('https://<project-ref>.supabase.co', 'project_url');
-- The function has verify_jwt off (supabase/config.toml), so the call carries no key.
create extension if not exists pg_cron with schema pg_catalog;
grant usage on schema cron to postgres;
grant all privileges on all tables in schema cron to postgres;
create extension if not exists pg_net with schema extensions;

-- cron.schedule with an existing job name replaces that job. The timeout keeps the connection
-- open for the whole run: fetching the feeds alone can take 15 seconds.
select cron.schedule(
  'ingest-feeds',
  '*/15 * * * *',
  $$ select net.http_post(
       url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url')
              || '/functions/v1/ingest-feeds',
       headers := '{"Content-Type": "application/json"}'::jsonb,
       body := '{}'::jsonb,
       timeout_milliseconds := 60000
     ) $$
);

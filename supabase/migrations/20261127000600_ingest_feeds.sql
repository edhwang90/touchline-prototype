-- ingest-feeds: what it needs to write stories, and its 15-minute schedule.

-- stories.url is how reruns recognise a story they already have. Seed stories have no url;
-- a unique constraint allows any number of nulls.
alter table public.stories add constraint stories_url_key unique (url);

-- Every 15 minutes, pg_cron calls the function through pg_net, sending the project's "cron" secret
-- key in the apikey header: the function refuses any other caller. Both values come from Vault, so
-- this migration holds nothing project-specific. The owner stores them once, in the SQL editor:
--   select vault.create_secret('https://<project-ref>.supabase.co', 'project_url');
--   select vault.create_secret('<the "cron" secret key, sb_secret_...>', 'secret_key');
-- While a request waits in net.http_request_queue, any role that can log in to the database can
-- read the key there (Supabase's caution for this setup).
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
       headers := jsonb_build_object(
         'Content-Type', 'application/json',
         'apikey', (select decrypted_secret from vault.decrypted_secrets where name = 'secret_key')
       ),
       body := '{}'::jsonb,
       timeout_milliseconds := 60000
     ) $$
);

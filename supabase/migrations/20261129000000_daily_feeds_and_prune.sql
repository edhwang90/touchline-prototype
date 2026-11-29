-- ingest-feeds runs once a day, at 00:00 UTC, instead of every 15 minutes.
select cron.alter_job(
  (select jobid from cron.job where jobname = 'ingest-feeds'),
  schedule := '0 0 * * *'
);

-- Each night, before ingest-feeds runs, delete stories published more than 14 days ago and pg_cron's
-- run log older than 7 days (pg_cron never clears it). A deleted story that a feed still lists comes
-- back with its old date and goes again the next night. cron.schedule replaces a job of the same name.
select cron.schedule(
  'prune-stories',
  '30 23 * * *',
  $$
    delete from public.stories where published_at < now() - interval '14 days';
    delete from cron.job_run_details where end_time < now() - interval '7 days';
  $$
);

-- ingest-feeds goes back to every 15 minutes.
select cron.alter_job(
  (select jobid from cron.job where jobname = 'ingest-feeds'),
  schedule := '*/15 * * * *'
);

-- prune-stories runs twice a day, at 00:00 and 12:00 UTC, still keeping 14 days of stories.
select cron.alter_job(
  (select jobid from cron.job where jobname = 'prune-stories'),
  schedule := '0 0,12 * * *'
);

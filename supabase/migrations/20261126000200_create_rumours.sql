-- Rumour threads and the reports grouped into them. Written by the ingest-feeds Edge Function, read by the app.
-- A thread's stage, confidence and dates are worked out from its reports in the app, so they aren't stored.

create type public.transfer_direction as enum ('inbound', 'outbound');
create type public.transfer_window as enum ('january', 'summer');
create type public.deal_stage as enum ('rumour', 'interest', 'talks', 'fee_agreed', 'signed');
create type public.report_stance as enum (
  'first_report', 'supports', 'new_detail', 'disputes', 'denies', 'confirms', 'fee_agreed'
);

create table public.rumour_threads (
  id uuid primary key default gen_random_uuid(),
  club text not null,
  direction public.transfer_direction not null,
  transfer_window public.transfer_window not null,
  title text not null,
  summary text not null,
  created_at timestamptz not null default now()
);

create index rumour_threads_club_idx on public.rumour_threads (club);

create table public.rumour_reports (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.rumour_threads (id) on delete cascade,
  published_at timestamptz not null,
  source_name text not null,
  source_rating smallint not null check (source_rating between 1 and 5),
  stance public.report_stance not null,
  -- The stage this report moved the deal to. Null when it didn't move it.
  stage public.deal_stage,
  claim text not null,
  created_at timestamptz not null default now()
);

create index rumour_reports_thread_id_published_at_idx
  on public.rumour_reports (thread_id, published_at desc);

alter table public.rumour_threads enable row level security;
alter table public.rumour_reports enable row level security;

-- Single-user install: the signed-in owner reads rumours. Only Edge Functions (service role) write.
create policy "Signed-in user can read rumour threads"
  on public.rumour_threads
  for select
  to authenticated
  using (true);

create policy "Signed-in user can read rumour reports"
  on public.rumour_reports
  for select
  to authenticated
  using (true);

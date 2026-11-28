-- Spell "rumour" the American way, "rumor", in every database name and enum value.
-- Deploy ingest-feeds right after this: until then it writes the old 'rumour' story type.

alter type public.story_type rename value 'rumour' to 'rumor';
alter type public.deal_stage rename value 'rumour' to 'rumor';

alter table public.rumour_threads rename to rumor_threads;
alter table public.rumor_threads rename constraint rumour_threads_pkey to rumor_threads_pkey;
alter index public.rumour_threads_club_idx rename to rumor_threads_club_idx;

alter table public.rumour_reports rename to rumor_reports;
alter table public.rumor_reports rename constraint rumour_reports_pkey to rumor_reports_pkey;
alter table public.rumor_reports
  rename constraint rumour_reports_thread_id_fkey to rumor_reports_thread_id_fkey;
alter table public.rumor_reports
  rename constraint rumour_reports_source_id_fkey to rumor_reports_source_id_fkey;
alter index public.rumour_reports_thread_id_published_at_idx
  rename to rumor_reports_thread_id_published_at_idx;
alter index public.rumour_reports_source_id_idx rename to rumor_reports_source_id_idx;

alter policy "Anyone reads rumour threads" on public.rumor_threads
  rename to "Anyone reads rumor threads";
alter policy "Anyone reads rumour reports" on public.rumor_reports
  rename to "Anyone reads rumor reports";

alter view public.my_rumour_reports rename to my_rumor_reports;

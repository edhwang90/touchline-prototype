-- Guests have no account (see Decisions in CLAUDE.md): they read the shared data with the anon
-- key and keep what they follow, pin and rate in their own browser. So the shared tables are
-- readable by anyone, signed in or not. Writes don't change: only Edge Functions (service role)
-- write these tables, and the admin adds sources and creators by URL.

drop policy "Signed-in users read follow targets" on public.follow_targets;
create policy "Anyone reads follow targets"
  on public.follow_targets for select to anon, authenticated using (true);

drop policy "Signed-in users read the source catalog" on public.news_sources;
create policy "Anyone reads the source catalog"
  on public.news_sources for select to anon, authenticated using (true);

drop policy "Signed-in users read creators" on public.creators;
create policy "Anyone reads creators"
  on public.creators for select to anon, authenticated using (true);

drop policy "Signed-in users read stories" on public.stories;
create policy "Anyone reads stories"
  on public.stories for select to anon, authenticated using (true);

drop policy "Signed-in users read rumour threads" on public.rumour_threads;
create policy "Anyone reads rumour threads"
  on public.rumour_threads for select to anon, authenticated using (true);

drop policy "Signed-in users read rumour reports" on public.rumour_reports;
create policy "Anyone reads rumour reports"
  on public.rumour_reports for select to anon, authenticated using (true);

drop policy "Signed-in users read matches" on public.matches;
create policy "Anyone reads matches"
  on public.matches for select to anon, authenticated using (true);

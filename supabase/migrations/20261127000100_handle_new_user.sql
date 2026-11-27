-- Sign-up: every new auth user gets a guest profile and the catalog's default news sources,
-- switched on at their default rating. Follows, pins and creators start empty.

create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (user_id) values (new.id);

  insert into public.user_sources (user_id, source_id, enabled, rating)
  select new.id, ns.id, true, ns.default_rating
  from public.news_sources ns
  where ns.is_default;

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

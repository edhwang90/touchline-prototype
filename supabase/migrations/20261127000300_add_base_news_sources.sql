-- The base news sources: general football feeds that every guest and every new account starts
-- with, switched on at their default rating (see handle_new_user, and newsSourcesService for
-- guests). Users rate sources themselves in Settings → News sources; the default rating is where
-- they start, and what rumour confidence uses for a source they don't list.

insert into public.news_sources (name, kind, url, covers, default_rating, is_default) values
  ('Sky Sports', 'Newspaper', 'https://www.skysports.com/rss/11095', '{}', 4, true),
  ('CBS Sports', 'Newspaper', 'https://www.cbssports.com/rss/headlines/soccer/', '{}', 4, true),
  ('FourFourTwo', 'Newspaper', 'https://www.fourfourtwo.com/feeds/all', '{}', 3, true),
  ('Football365', 'Blog', 'https://www.football365.com/rss', '{}', 3, true),
  ('Planet Football', 'Blog', 'https://www.planetfootball.com/feed', '{}', 3, true),
  ('TEAMtalk', 'Blog', 'https://www.teamtalk.com/rss', '{}', 2, true),
  ('CaughtOffside', 'Blog', 'https://www.caughtoffside.com/feed/', '{}', 2, true),
  ('GiveMeSport', 'Blog', 'https://www.givemesport.com/feed/', '{}', 2, true)
on conflict (url) do nothing;

-- Accounts made before these sources existed missed them at sign-up, so list them now, as
-- handle_new_user would have.
insert into public.user_sources (user_id, source_id, enabled, rating)
select p.user_id, ns.id, true, ns.default_rating
from public.profiles p
cross join public.news_sources ns
where ns.is_default
on conflict (user_id, source_id) do nothing;

-- Four more base news sources, on for every guest and new account like the others (see
-- 20261127000300_add_base_news_sources.sql): BBC Sport, and English-language sites that each follow
-- one league, which covers names for Settings.

insert into public.news_sources (name, kind, url, covers, default_rating, is_default) values
  ('BBC Sport', 'Newspaper', 'https://feeds.bbci.co.uk/sport/football/rss.xml', '{}', 4, true),
  ('Football España', 'Blog', 'https://football-espana.net/feed', '{"La Liga"}', 3, true),
  ('Football Italia', 'Blog', 'https://football-italia.net/feed', '{"Serie A"}', 3, true),
  ('Bulinews', 'Blog', 'https://bulinews.com/rss.xml', '{"Bundesliga"}', 3, true)
on conflict (url) do nothing;

-- Accounts made before these four existed missed them at sign-up, so list them now. Only these
-- four: a default an account has since removed stays removed.
insert into public.user_sources (user_id, source_id, enabled, rating)
select p.user_id, ns.id, true, ns.default_rating
from public.profiles p
cross join public.news_sources ns
where ns.url in (
  'https://feeds.bbci.co.uk/sport/football/rss.xml',
  'https://football-espana.net/feed',
  'https://football-italia.net/feed',
  'https://bulinews.com/rss.xml'
)
on conflict (user_id, source_id) do nothing;

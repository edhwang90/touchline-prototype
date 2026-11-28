-- Two more base news sources, on for every guest and new account like the first eight (see
-- 20261127000300_add_base_news_sources.sql). Both are English. Google News searches the big-five
-- league and Champions League names in its UK edition. Its titles end in " - <publisher>", which
-- ingest-feeds strips.

insert into public.news_sources (name, kind, url, covers, default_rating, is_default) values
  ('The Guardian', 'Newspaper', 'https://www.theguardian.com/football/rss', '{}', 4, true),
  ('Google News', 'Aggregator', 'https://news.google.com/rss/search?q=%22Premier+League%22+OR+%22La+Liga%22+OR+%22Serie+A%22+OR+Bundesliga+OR+%22Ligue+1%22+OR+%22Champions+League%22&hl=en-GB&gl=GB&ceid=GB:en', '{}', 3, true)
on conflict (url) do nothing;

-- Accounts made before these two existed missed them at sign-up, so list them now. Only these
-- two: a default an account has since removed stays removed.
insert into public.user_sources (user_id, source_id, enabled, rating)
select p.user_id, ns.id, true, ns.default_rating
from public.profiles p
cross join public.news_sources ns
where ns.url in (
  'https://www.theguardian.com/football/rss',
  'https://news.google.com/rss/search?q=%22Premier+League%22+OR+%22La+Liga%22+OR+%22Serie+A%22+OR+Bundesliga+OR+%22Ligue+1%22+OR+%22Champions+League%22&hl=en-GB&gl=GB&ceid=GB:en'
)
on conflict (user_id, source_id) do nothing;

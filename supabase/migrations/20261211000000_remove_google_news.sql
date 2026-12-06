-- Google News is no longer a source. Its links open Google's redirect pages, not the articles, so
-- ingest-feeds can't read what its stories are about, and its descriptions only repeat the
-- headline. Stories and rumor reports don't cascade with their source, so they go first. Accounts'
-- user_sources rows cascade. A guest's saved row for it is never read again, since the app lists
-- sources from the catalog.
delete from public.rumor_reports
where source_id in (
  select id from public.news_sources
  where url = 'https://news.google.com/rss/search?q=%22Premier+League%22+OR+%22La+Liga%22+OR+%22Serie+A%22+OR+Bundesliga+OR+%22Ligue+1%22+OR+%22Champions+League%22&hl=en-GB&gl=GB&ceid=GB:en'
);

delete from public.stories
where source_id in (
  select id from public.news_sources
  where url = 'https://news.google.com/rss/search?q=%22Premier+League%22+OR+%22La+Liga%22+OR+%22Serie+A%22+OR+Bundesliga+OR+%22Ligue+1%22+OR+%22Champions+League%22&hl=en-GB&gl=GB&ceid=GB:en'
);

delete from public.news_sources
where url = 'https://news.google.com/rss/search?q=%22Premier+League%22+OR+%22La+Liga%22+OR+%22Serie+A%22+OR+Bundesliga+OR+%22Ligue+1%22+OR+%22Champions+League%22&hl=en-GB&gl=GB&ceid=GB:en';

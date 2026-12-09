-- The Liverpool Echo's main feed carries the whole paper: city news, what's on, shopping deals.
-- ingest-feeds tags any item that names a catalog club, and the city shares Liverpool's name (and
-- Everton's stadium area), so local news reached Home as Liverpool and Everton stories. Read its
-- football section's feed instead, and take off the stories that came from outside it. None of
-- them has a rumor report. The source keeps its id, so ratings and follows stay.
delete from public.stories
where source_id in (
  select id from public.news_sources where url = 'https://www.liverpoolecho.co.uk/?service=rss'
)
and url not like 'https://www.liverpoolecho.co.uk/sport/football/%';

update public.news_sources
set url = 'https://www.liverpoolecho.co.uk/sport/football/?service=rss'
where url = 'https://www.liverpoolecho.co.uk/?service=rss';

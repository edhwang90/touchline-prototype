-- The Liverpool Echo joined the catalog through the admin's old Add feed, before own feeds moved to
-- the browser, so it took its host as its name and has no kind. Name and classify it, so its
-- stories, its Settings row and its Advanced filters entry say "Liverpool Echo", under Newspapers.
-- A database without the row is left as it is.
update public.news_sources
set name = 'Liverpool Echo', kind = 'Newspaper'
where url = 'https://www.liverpoolecho.co.uk/?service=rss';

-- Journalists & creators work like news sources: a catalog default rating, set by the admin when
-- adding a creator by link, and each follower's own switch and rating (null: the catalog's).
alter table public.creators
  add column default_rating smallint not null default 3 check (default_rating between 1 and 5);

alter table public.user_creators
  add column enabled boolean not null default true,
  add column rating smallint check (rating between 1 and 5);

grant insert (default_rating) on public.creators to authenticated;

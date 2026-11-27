-- Profiles: one row per user, holding their role. Anyone can sign up and becomes a guest.
-- The owner is made admin by hand, once, in the SQL editor (see Data and Security in CLAUDE.md):
--   update public.profiles set role = 'admin'
--   where user_id = (select id from auth.users where email = 'owner@example.com');
-- The app can't insert or change profiles: handle_new_user (a later migration) inserts them.

create type public.user_role as enum ('admin', 'guest');

create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role public.user_role not null default 'guest',
  created_at timestamptz not null default now()
);

-- Only the owner is admin: at most one admin row.
create unique index profiles_one_admin_idx on public.profiles ((true)) where role = 'admin';

-- Security definer so policies can call it without tripping the profiles policy below.
create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles where user_id = (select auth.uid()) and role = 'admin'
  );
$$;

alter table public.profiles enable row level security;

create policy "Users read their own profile, the admin reads all"
  on public.profiles for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());

-- No insert, update or delete policy: nobody can give themselves a role.
revoke insert, update, delete on public.profiles from anon, authenticated;

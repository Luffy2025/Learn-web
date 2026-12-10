-- =====================================================================
-- Sunrise update 17: profiles (a few words about you, and your best art)
-- =====================================================================
-- Run this ONCE in Supabase: SQL Editor -> New query -> paste -> Run.
-- It does NOT delete anything. (It's already part of supabase/setup.sql,
-- so new projects don't need it.) Running it twice is safe.
--
-- Tap someone's name or picture in Sunrise and their profile opens: their
-- name, @username, a few words about them, when they joined, and up to 3
-- of their drawings that they picked to show. Anyone logged in can see a
-- profile (like names and pictures now). Only you can change yours.
-- =====================================================================

-- A few words about you (up to 160 letters)
alter table profiles add column if not exists bio text not null default ''
  check (char_length(bio) <= 160);
grant select (bio) on profiles to authenticated;
grant update (bio) on profiles to authenticated;

-- Your best art: up to 3 of your own drawings, as small pictures (a copy,
-- so nobody can open the drawing itself). Deleting the drawing takes it
-- off your profile too
create table if not exists profile_art (
  owner uuid not null default auth.uid() references profiles (id) on delete cascade,
  slot smallint not null check (slot between 0 and 2),
  drawing_id uuid not null references drawings (id) on delete cascade,
  title text not null default '' check (char_length(title) <= 60),
  picture text not null check (picture like 'data:image/%' and octet_length(picture) < 200000),
  created_at timestamptz not null default now(),
  primary key (owner, slot)
);
alter table profile_art enable row level security;
drop policy if exists "logged in people can see profile art" on profile_art;
create policy "logged in people can see profile art" on profile_art
  for select to authenticated using (true);
-- Only your own, and only drawings you made (not ones shared with you)
drop policy if exists "add your own profile art" on profile_art;
create policy "add your own profile art" on profile_art
  for insert to authenticated with check (
    owner = auth.uid()
    and exists (select 1 from drawings d where d.id = drawing_id and d.owner = auth.uid())
  );
drop policy if exists "change your own profile art" on profile_art;
create policy "change your own profile art" on profile_art
  for update to authenticated using (owner = auth.uid()) with check (
    owner = auth.uid()
    and exists (select 1 from drawings d where d.id = drawing_id and d.owner = auth.uid())
  );
drop policy if exists "remove your own profile art" on profile_art;
create policy "remove your own profile art" on profile_art
  for delete to authenticated using (owner = auth.uid());
revoke all on profile_art from anon;
grant select, insert, update, delete on profile_art to authenticated;

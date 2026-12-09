-- =====================================================================
-- Sunrise update 13: a space limit for each person, and smarter versions
-- =====================================================================
-- Run this ONCE in Supabase: SQL Editor -> New query -> paste -> Run.
-- It does NOT delete anything now. (It's already part of
-- supabase/setup.sql, so new projects don't need it.) Running it twice
-- is safe. Needs update 12 first.
-- =====================================================================

-- ----- Up to 200 MB of drawing files for each person -----
-- Everything in the drawings you own counts (their layers, photos,
-- frames and versions, even what friends drawing with you add)
create or replace function owner_files_size(person uuid) returns bigint
language sql stable security definer set search_path = public as $$
  select coalesce(sum(drawing_files_size(d.id)), 0)::bigint
  from drawings d where d.owner = person;
$$;
revoke execute on function owner_files_size(uuid) from public, anon, authenticated;

-- How much you're using, and how much you can (for the meter in Sunrise)
create or replace function my_drawing_space()
returns table (used bigint, most bigint)
language sql stable security definer set search_path = public as $$
  select owner_files_size(auth.uid()), 200000000::bigint;
$$;
revoke execute on function my_drawing_space() from public, anon;
grant execute on function my_drawing_space() to authenticated;

-- Is there room for another file in this drawing? (Up to 100 MB in one
-- drawing, and up to 200 MB for the drawing's owner.) Only says yes or no
create or replace function drawing_has_room(drawing uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select drawing_files_size(drawing) < 100000000
    and owner_files_size((select d.owner from drawings d where d.id = drawing)) < 200000000;
$$;
revoke execute on function drawing_has_room(uuid) from public, anon;
grant execute on function drawing_has_room(uuid) to authenticated;

-- Adding a file: people who can edit the drawing, if there's room
drop policy if exists "drawing editors add drawing files" on storage.objects;
create policy "drawing editors add drawing files" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'drawing-files'
    and can_edit_drawing(drawing_of_file(name))
    and drawing_has_room(drawing_of_file(name))
  );

-- ----- Smarter version history -----
-- Kept: the newest 5, and the last one of each of the 3 days before
-- those. (It used to be the newest 10: lots of versions from one busy
-- afternoon pushed out everything older)
create or replace function keep_ten_versions() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  with newest as (
    select id from drawing_versions
    where drawing_id = new.drawing_id
    order by id desc limit 5
  ),
  daily as (
    select max(id) as id from drawing_versions
    where drawing_id = new.drawing_id and id not in (select id from newest)
    group by (created_at at time zone 'utc')::date
    order by max(id) desc limit 3
  )
  delete from drawing_versions
  where drawing_id = new.drawing_id
    and id not in (select id from newest)
    and id not in (select id from daily);
  return null;
end $$;
revoke execute on function keep_ten_versions() from public, anon, authenticated;

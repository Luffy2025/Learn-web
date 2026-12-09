-- =====================================================================
-- Sunrise update 12: drawing pictures kept as files (saves space)
-- =====================================================================
-- Run this ONCE in Supabase: SQL Editor -> New query -> paste -> Run.
-- It does NOT delete anything. (It's already part of supabase/setup.sql,
-- so new projects don't need it.) Running it twice is safe.
-- =====================================================================
-- A drawing's pictures (its layers, photos, animation frames, versions
-- and the small picture for the home page) are kept as files in the
-- "drawing-files" storage, in a folder named after the drawing, instead
-- of as text inside the database. File storage is much cheaper, and the
-- database stays small and quick. A file is named after what's in it, so
-- a picture that's the same in many versions or frames is kept once.
-- Old drawings move over by themselves the next time they're saved.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'drawing-files', 'drawing-files', false, 15728640, -- 15 MB a file
  array['image/webp', 'image/png', 'image/jpeg', 'image/gif']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Which drawing a file belongs to: "<drawing id>/<file name>"
create or replace function drawing_of_file(path text) returns uuid
language sql immutable set search_path = public as $$
  select case
    when path ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[a-z0-9-]{1,80}\.(webp|png|jpg|gif)$'
    then split_part(path, '/', 1)::uuid
  end;
$$;

-- How much a drawing's files take up (to stop one drawing filling it up)
create or replace function drawing_files_size(drawing uuid) returns bigint
language sql stable security definer set search_path = public, storage as $$
  select coalesce(sum((o.metadata->>'size')::bigint), 0)
  from storage.objects o
  where o.bucket_id = 'drawing-files' and o.name like drawing::text || '/%';
$$;
revoke execute on function drawing_files_size(uuid) from public, anon;
grant execute on function drawing_files_size(uuid) to authenticated;

-- See: people who can edit the drawing. Someone invited (who hasn't said
-- yes yet) can only see its small picture ("t-…"), for their Inbox
drop policy if exists "drawing editors see drawing files" on storage.objects;
create policy "drawing editors see drawing files" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'drawing-files' and (
      can_edit_drawing(drawing_of_file(name))
      or (
        split_part(name, '/', 2) like 't-%'
        and exists (
          select 1 from drawing_members m
          where m.drawing_id = drawing_of_file(name) and m.user_id = auth.uid()
        )
      )
    )
  );
-- Add: people who can edit it, up to 100 MB of files a drawing
drop policy if exists "drawing editors add drawing files" on storage.objects;
create policy "drawing editors add drawing files" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'drawing-files'
    and can_edit_drawing(drawing_of_file(name))
    and drawing_files_size(drawing_of_file(name)) < 100000000
  );
-- Delete: people who can edit it (old pictures nothing uses any more,
-- and everything when the drawing is deleted)
drop policy if exists "drawing editors delete drawing files" on storage.objects;
create policy "drawing editors delete drawing files" on storage.objects
  for delete to authenticated
  using (bucket_id = 'drawing-files' and can_edit_drawing(drawing_of_file(name)));

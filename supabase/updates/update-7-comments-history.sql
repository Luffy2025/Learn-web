-- =====================================================================
-- Sunrise update 7: comments on drawings, and version history
-- =====================================================================
-- Run this ONCE in Supabase: SQL Editor -> New query -> paste -> Run.
-- It does NOT delete anything. (It's already part of supabase/setup.sql,
-- so new projects don't need it.) Running it twice is safe.
-- =====================================================================

-- ----- Comments: a note pinned to a spot on a drawing -----
-- Only people who can edit the drawing (the owner, and friends it's shared
-- with) can see or add them. Deleting the drawing deletes its comments.
create table if not exists drawing_comments (
  id bigint generated always as identity primary key,
  drawing_id uuid not null references drawings (id) on delete cascade,
  author uuid not null default auth.uid() references profiles (id) on delete cascade,
  x real not null, -- where it's pinned (in drawing pixels)
  y real not null,
  body text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now()
);
create index if not exists drawing_comments_drawing on drawing_comments (drawing_id);
alter table drawing_comments enable row level security;

drop policy if exists "see comments on drawings you can edit" on drawing_comments;
create policy "see comments on drawings you can edit" on drawing_comments
  for select to authenticated using (can_edit_drawing(drawing_id));
drop policy if exists "comment on drawings you can edit" on drawing_comments;
create policy "comment on drawings you can edit" on drawing_comments
  for insert to authenticated
  with check (author = auth.uid() and can_edit_drawing(drawing_id));
-- Delete: your own comments, or any comment on your own drawing
drop policy if exists "delete comments" on drawing_comments;
create policy "delete comments" on drawing_comments
  for delete to authenticated
  using (
    author = auth.uid()
    or exists (select 1 from drawings where id = drawing_id and owner = auth.uid())
  );
revoke update on drawing_comments from authenticated, anon;

-- At most 100 comments on one drawing (stops spam)
create or replace function limit_comments() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from drawing_comments where drawing_id = new.drawing_id) >= 100 then
    raise exception 'This drawing has 100 comments already. Delete some first.';
  end if;
  new.created_at = now();
  return new;
end $$;
revoke execute on function limit_comments() from public, anon, authenticated;
drop trigger if exists drawing_comments_limit on drawing_comments;
create trigger drawing_comments_limit
  before insert on drawing_comments
  for each row execute function limit_comments();

-- ----- Version history: the last 10 saved versions of each drawing -----
create table if not exists drawing_versions (
  id bigint generated always as identity primary key,
  drawing_id uuid not null references drawings (id) on delete cascade,
  saved_by uuid default auth.uid() references profiles (id) on delete set null,
  state jsonb not null,
  pictures jsonb not null default '{}',
  thumbnail text,
  created_at timestamptz not null default now(),
  check (pg_column_size(state) + pg_column_size(pictures) < 30000000)
);
create index if not exists drawing_versions_drawing on drawing_versions (drawing_id, id desc);
alter table drawing_versions enable row level security;

drop policy if exists "see versions of drawings you can edit" on drawing_versions;
create policy "see versions of drawings you can edit" on drawing_versions
  for select to authenticated using (can_edit_drawing(drawing_id));
drop policy if exists "save versions of drawings you can edit" on drawing_versions;
create policy "save versions of drawings you can edit" on drawing_versions
  for insert to authenticated
  with check (saved_by = auth.uid() and can_edit_drawing(drawing_id));
revoke update, delete on drawing_versions from authenticated, anon;

-- Before saving a version: not more than one a minute for each drawing
-- (a quicker one is just skipped)
create or replace function version_not_too_soon() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- (checked first, so a stranger is refused, not just skipped)
  if not can_edit_drawing(new.drawing_id) then
    raise exception 'You can only save versions of drawings you can edit.';
  end if;
  if exists (
    select 1 from drawing_versions
    where drawing_id = new.drawing_id and created_at > now() - interval '1 minute'
  ) then
    return null; -- skip it
  end if;
  new.created_at = now();
  return new;
end $$;
-- After saving one: keep only the newest 10
create or replace function keep_ten_versions() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  delete from drawing_versions
  where drawing_id = new.drawing_id
    and id not in (
      select id from drawing_versions
      where drawing_id = new.drawing_id
      order by id desc limit 10
    );
  return null;
end $$;
revoke execute on function version_not_too_soon(), keep_ten_versions() from public, anon, authenticated;
drop trigger if exists drawing_versions_not_too_soon on drawing_versions;
create trigger drawing_versions_not_too_soon
  before insert on drawing_versions
  for each row execute function version_not_too_soon();
drop trigger if exists drawing_versions_keep_ten on drawing_versions;
create trigger drawing_versions_keep_ten
  after insert on drawing_versions
  for each row execute function keep_ten_versions();

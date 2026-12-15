-- Update 33: Sunrise World, phase 8: visiting friends' islands, and building together
--
-- Friends can visit each other's islands (look, walk about, play its
-- adventures) but not change anything. You choose: friends can visit, or
-- nobody (worlds.visitors). You can let friends build too (world_members:
-- builders); they take turns (the app shows whose turn it is).
-- Everyone on an island sees each other move: a live channel
-- "world:<id>", only for people who can visit it.
-- Visitors see your paintings, models, stickers, badges and games on your
-- island (only the ones you put there), through the functions below.
-- clean_texts: words people typed (signs, names, what characters say)
-- through the rude-word filter, before a visitor sees them.
-- Run it after update 32. Safe to run more than once.

alter table worlds add column if not exists visitors text not null default 'friends';
alter table worlds drop constraint if exists worlds_visitors_check;
alter table worlds add constraint worlds_visitors_check check (visitors in ('friends', 'nobody'));
revoke update on worlds from authenticated, anon;
grant update (name, theme, settings, visitors) on worlds to authenticated;

-- Builders: friends you let build on your island (up to 8)
create table if not exists world_members (
  world uuid not null references worlds (id) on delete cascade,
  member uuid not null references profiles (id) on delete cascade,
  role text not null default 'build' check (role in ('build')),
  added_at timestamptz not null default now(),
  primary key (world, member)
);
alter table world_members enable row level security;

-- Can change it: the owner, or a builder who's still their friend
create or replace function can_edit_world(w uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from worlds where id = w and owner = auth.uid())
    or exists (
      select 1 from world_members m join worlds x on x.id = m.world
      where m.world = w and m.member = auth.uid() and are_friends(x.owner, auth.uid()) and not is_blocked_between(x.owner, auth.uid())
    );
$$;
revoke execute on function can_edit_world(uuid) from public, anon;
grant execute on function can_edit_world(uuid) to authenticated;

-- Can visit it: anyone who can change it, or a friend (if friends may visit)
create or replace function can_visit_world(w uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select can_edit_world(w)
    or exists (
      select 1 from worlds x
      where x.id = w and x.visitors = 'friends' and x.owner <> auth.uid()
        and are_friends(x.owner, auth.uid()) and not is_blocked_between(x.owner, auth.uid())
    );
$$;
revoke execute on function can_visit_world(uuid) from public, anon;
grant execute on function can_visit_world(uuid) to authenticated;

drop policy if exists "friends' worlds" on worlds;
create policy "friends' worlds" on worlds for select to authenticated using (can_visit_world(id));
drop policy if exists "your world's pieces" on world_chunks;
create policy "your world's pieces" on world_chunks for select to authenticated using (can_visit_world(world));

-- (how many builders: counted without the policies, which would ask again and again)
create or replace function world_builders(w uuid) returns integer
language sql stable security definer set search_path = public as $$
  select count(*)::integer from world_members where world = w;
$$;
revoke execute on function world_builders(uuid) from public, anon;
grant execute on function world_builders(uuid) to authenticated;
drop policy if exists "builders: see" on world_members;
create policy "builders: see" on world_members for select to authenticated
  using (member = auth.uid() or exists (select 1 from worlds x where x.id = world and x.owner = auth.uid()));
drop policy if exists "builders: add a friend" on world_members;
create policy "builders: add a friend" on world_members for insert to authenticated
  with check (
    exists (select 1 from worlds x where x.id = world and x.owner = auth.uid())
    and member <> auth.uid() and are_friends(auth.uid(), member)
    and world_builders(world) < 8
  );
drop policy if exists "builders: remove" on world_members;
create policy "builders: remove" on world_members for delete to authenticated
  using (member = auth.uid() or exists (select 1 from worlds x where x.id = world and x.owner = auth.uid()));
revoke update on world_members from authenticated, anon;

-- Friends' islands you can visit (and whether you can build there)
create or replace function friend_worlds()
returns table (id uuid, owner uuid, name text, updated_at timestamptz, can_build boolean)
language sql stable security definer set search_path = public as $$
  select w.id, w.owner, w.name, w.updated_at, can_edit_world(w.id)
  from worlds w
  where w.owner <> auth.uid() and can_visit_world(w.id)
  order by w.updated_at desc
  limit 100;
$$;
revoke execute on function friend_worlds() from public, anon;
grant execute on function friend_worlds() to authenticated;

-- The live channel ("world:<id>"): only people who can visit
create or replace function world_of_topic(topic text) returns uuid
language sql immutable set search_path = public as $$
  select case
    when topic ~ '^world:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    then substring(topic from 7)::uuid
  end;
$$;
drop policy if exists "world visitors can listen" on realtime.messages;
create policy "world visitors can listen" on realtime.messages for select to authenticated
  using (can_visit_world(world_of_topic(realtime.topic())));
drop policy if exists "world visitors can send" on realtime.messages;
create policy "world visitors can send" on realtime.messages for insert to authenticated
  with check (can_visit_world(world_of_topic(realtime.topic())));

-- ----- What's on an island, for its visitors -----
-- (the owner and the builders: whose things can be shown there)
create or replace function world_team(w uuid) returns setof uuid
language sql stable security definer set search_path = public as $$
  select owner from worlds where id = w
  union select member from world_members where world = w;
$$;
revoke execute on function world_team(uuid) from public, anon, authenticated;
-- Every thing on it: its id ("a") and what it shows ("ref")
create or replace function world_objects(w uuid) returns table (a text, ref text)
language sql stable security definer set search_path = public as $$
  select o ->> 'a', o ->> 'ref'
  from world_chunks c, jsonb_array_elements(case when jsonb_typeof(c.data -> 'objects') = 'array' then c.data -> 'objects' else '[]'::jsonb end) o
  where c.world = w;
$$;
revoke execute on function world_objects(uuid) from public, anon, authenticated;

create or replace function world_models(w uuid) returns table (id uuid, name text, parts jsonb, thumbnail text)
language sql stable security definer set search_path = public as $$
  select m.id, m.name, m.parts, m.thumbnail from custom_models m
  where can_visit_world(w)
    and m.owner in (select world_team(w))
    and ('custom.' || m.id::text) in (select a from world_objects(w));
$$;
revoke execute on function world_models(uuid) from public, anon;
grant execute on function world_models(uuid) to authenticated;

-- Drawings on it: in paintings, posters, TVs… and on models' parts
create or replace function world_drawing_ids(w uuid) returns setof text
language sql stable security definer set search_path = public as $$
  select substring(ref from 3) from world_objects(w) where ref like 'd:%'
  union
  select jsonb_path_query(m.parts, 'lax $.parts[*].d') #>> '{}' from world_models(w) m;
$$;
revoke execute on function world_drawing_ids(uuid) from public, anon, authenticated;
create or replace function world_pictures(w uuid) returns table (id uuid, title text, thumbnail text)
language sql stable security definer set search_path = public as $$
  select d.id, d.title, d.thumbnail from drawings d
  where can_visit_world(w) and d.deleted_at is null
    and d.owner in (select world_team(w))
    and d.id::text in (select world_drawing_ids(w));
$$;
revoke execute on function world_pictures(uuid) from public, anon;
grant execute on function world_pictures(uuid) to authenticated;
-- One of them in full (a TV playing an animation)
create or replace function world_drawing(w uuid, d uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select x.state from drawings x
  where can_visit_world(w) and x.id = d and x.deleted_at is null
    and x.owner in (select world_team(w))
    and d::text in (select world_drawing_ids(w));
$$;
revoke execute on function world_drawing(uuid, uuid) from public, anon;
grant execute on function world_drawing(uuid, uuid) to authenticated;
-- A game in an arcade machine on it
create or replace function world_game(w uuid, g uuid) returns table (title text, state jsonb, pictures jsonb, thumbnail text)
language sql stable security definer set search_path = public as $$
  select x.title, x.state, x.pictures, x.thumbnail from drawings x
  where can_visit_world(w) and x.id = g and x.kind = 'maker' and x.deleted_at is null
    and x.owner in (select world_team(w))
    and ('g:' || g::text) in (select ref from world_objects(w));
$$;
revoke execute on function world_game(uuid, uuid) from public, anon;
grant execute on function world_game(uuid, uuid) to authenticated;
create or replace function world_stickers(w uuid) returns table (id bigint, picture text)
language sql stable security definer set search_path = public as $$
  select s.id, s.picture from my_stickers s
  where can_visit_world(w) and s.owner in (select world_team(w))
    and ('s:' || s.id::text) in (select ref from world_objects(w));
$$;
revoke execute on function world_stickers(uuid) from public, anon;
grant execute on function world_stickers(uuid) to authenticated;
create or replace function world_badges(w uuid) returns table (badge text)
language sql stable security definer set search_path = public as $$
  select distinct b.badge from badges b
  where can_visit_world(w) and b.user_id in (select world_team(w))
    and ('b:' || b.badge) in (select ref from world_objects(w));
$$;
revoke execute on function world_badges(uuid) from public, anon;
grant execute on function world_badges(uuid) to authenticated;

-- Words people typed, through the rude-word filter (for visitors)
create or replace function clean_texts(texts text[]) returns text[]
language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(clean_words(left(t, 200)) order by n), '{}')
  from unnest(texts[1:500]) with ordinality as x(t, n);
$$;
revoke execute on function clean_texts(text[]) from public, anon;
grant execute on function clean_texts(text[]) to authenticated;

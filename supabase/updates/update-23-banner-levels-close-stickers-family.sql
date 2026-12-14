-- =====================================================================
-- Sunrise update 23: profile banners, levels, animated frames, close
-- friends, your own stickers, and Family view
-- =====================================================================
-- Run this ONCE in Supabase: SQL Editor -> New query -> paste -> Run.
-- It does NOT delete anything. (It's already part of supabase/setup.sql,
-- so new projects don't need it.) Running it twice is safe.
-- It needs update 22 first.
--
-- - Profile banner: one of your drawings, wide, at the top of your profile.
-- - Levels: points for drawing, challenges, games, posts and badges; your
--   level shows on your profile and by your name. The database works the
--   points out (update_my_level), so nobody can give themselves more.
-- - Animated picture frames (Sparkle, Shimmer, Spin): unlocked by levels.
-- - Close friends: share a post, or your status, with only them.
-- - Your stickers: small pictures made from your drawings (or saved from
--   chats), to send in chats and put in drawings. Up to 40.
-- - Family view: a parent or guardian links with a code from the child's
--   account. They see how long the child uses Sunrise each day and who
--   their friends are, and can set the break reminder and quiet hours.
--   They can't read messages. Only the parent can unlink.
-- =====================================================================

-- ----- Profile banners -----
alter table profiles add column if not exists banner text
  check (banner is null or (banner ~ '^data:image/(webp|jpeg|png);base64,' and char_length(banner) <= 200000));
-- (you change your own; others see it through profile_card, below)
grant update (banner) on profiles to authenticated;

-- ----- Levels -----
alter table profiles add column if not exists points integer not null default 0;
alter table profiles add column if not exists level integer not null default 1;
grant select (level) on profiles to authenticated;

-- Your points and level, worked out from what you've done:
--   10 for each day you drew, 5 more for each daily challenge, 2 for each
--   game, 8 for each win, 5 for each post, 25 for each badge.
-- Level 2 at 40 points, 3 at 160, 5 at 640, 10 at 3240…
create or replace function update_my_level() returns table (points integer, level integer)
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  pts integer;
  lvl integer;
begin
  if me is null then raise exception 'Not logged in.'; end if;
  pts := 10 * (select count(*) from drawing_days d where d.user_id = me)
       + 5 * (select count(*) from drawing_days d where d.user_id = me and d.challenge)
       + 2 * (select coalesce(sum(g.played), 0) from game_stats g where g.user_id = me)
       + 8 * (select coalesce(sum(g.won), 0) from game_stats g where g.user_id = me)
       + 5 * (select count(*) from feed_posts f where f.author = me)
       + 25 * (select count(*) from badges b where b.user_id = me);
  lvl := floor(sqrt(pts / 40.0))::integer + 1;
  update profiles p set points = greatest(p.points, pts), level = greatest(p.level, lvl) where p.id = me;
  return query select p.points, p.level from profiles p where p.id = me;
end $$;
revoke execute on function update_my_level() from public, anon;
grant execute on function update_my_level() to authenticated;

-- ----- Animated picture frames (rewards for levels) -----
alter table profiles drop constraint if exists profiles_frame_check;
alter table profiles add constraint profiles_frame_check
  check (frame in ('', 'sunrise', 'rainbow', 'ocean', 'forest', 'candy', 'fire', 'gold', 'galaxy', 'sparkle', 'shimmer', 'spin'));

-- ----- Close friends -----
create table if not exists close_friends (
  owner uuid not null default auth.uid() references profiles (id) on delete cascade,
  friend uuid not null references profiles (id) on delete cascade,
  primary key (owner, friend)
);
alter table close_friends enable row level security;
drop policy if exists "see your own close friends" on close_friends;
create policy "see your own close friends" on close_friends
  for select to authenticated using (owner = auth.uid());
drop policy if exists "add your friends" on close_friends;
create policy "add your friends" on close_friends
  for insert to authenticated with check (
    owner = auth.uid() and are_friends(owner, friend)
    and (select count(*) from close_friends c where c.owner = auth.uid()) < 50
  );
drop policy if exists "take them off" on close_friends;
create policy "take them off" on close_friends
  for delete to authenticated using (owner = auth.uid());
revoke update on close_friends from anon, authenticated;
grant select, insert, delete on close_friends to authenticated;

create or replace function is_close_friend(person uuid, viewer uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from close_friends where owner = person and friend = viewer);
$$;
revoke execute on function is_close_friend(uuid, uuid) from public, anon, authenticated;
-- (for the posts' rule below, which runs as you: only says whether you're
-- one of their close friends)
create or replace function am_close_friend_of(person uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from close_friends where owner = person and friend = auth.uid());
$$;
revoke execute on function am_close_friend_of(uuid) from public, anon;
grant execute on function am_close_friend_of(uuid) to authenticated;

-- A post for close friends only; your status for close friends only
alter table feed_posts add column if not exists close_only boolean not null default false;
alter table profiles add column if not exists status_close boolean not null default false;
grant update (status_close) on profiles to authenticated;

create or replace function can_see_post(post bigint) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from feed_posts p
    where p.id = post
      and (p.author = auth.uid()
        or (are_friends(auth.uid(), p.author) and not is_blocked_between(auth.uid(), p.author)
          and (not p.close_only or is_close_friend(p.author, auth.uid()))))
  );
$$;
drop policy if exists "see your own and friends' posts" on feed_posts;
create policy "see your own and friends' posts" on feed_posts
  for select to authenticated using (
    author = auth.uid() or (are_friends(auth.uid(), author) and not is_blocked_between(auth.uid(), author)
      and (not close_only or am_close_friend_of(author)))
  );
drop function if exists friend_feed();
create function friend_feed()
returns table (id bigint, author uuid, title text, picture text, created_at timestamptz, likes bigint, liked boolean, comments bigint, close_only boolean)
language sql stable security definer set search_path = public as $$
  select p.id, p.author, p.title, p.picture, p.created_at,
    (select count(*) from feed_likes l where l.post = p.id),
    exists (select 1 from feed_likes l where l.post = p.id and l.liker = auth.uid()),
    (select count(*) from feed_comments c where c.post = p.id),
    p.close_only
  from feed_posts p
  where p.created_at > now() - interval '30 days'
    and (p.author = auth.uid()
      or (are_friends(auth.uid(), p.author) and not is_blocked_between(auth.uid(), p.author)
        and (not p.close_only or is_close_friend(p.author, auth.uid()))))
  order by p.created_at desc
  limit 60;
$$;
revoke execute on function friend_feed() from public, anon;
grant execute on function friend_feed() to authenticated;

create or replace function friend_statuses() returns table (id uuid, status text)
language sql stable security definer set search_path = public as $$
  select p.id, p.status from profiles p
  where p.status <> '' and p.id in (select friend_ids(auth.uid()))
    and (not p.status_close or is_close_friend(p.id, auth.uid()));
$$;
revoke execute on function friend_statuses() from public, anon;
grant execute on function friend_statuses() to authenticated;

-- Someone's profile, now with their banner and level (and a status for
-- close friends only shows to their close friends)
create or replace function profile_card(person uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  p profiles;
  card jsonb;
  friends_now boolean;
begin
  if me is null then raise exception 'Not logged in.'; end if;
  select * into p from profiles where id = person;
  if not found then return null; end if;
  card := jsonb_build_object(
    'id', p.id, 'username', p.username, 'display_name', p.display_name, 'avatar', p.avatar,
    'level', p.level,
    'can_add', person <> me and not is_blocked_between(me, person) and can_add_me(me, person));
  if not can_see_profile(me, person) then
    return card || jsonb_build_object(
      'hidden', true,
      'blocked', exists (select 1 from blocks where blocker = me and blocked = person));
  end if;
  friends_now := person <> me and are_friends(me, person);
  card := card || jsonb_build_object(
    'hidden', false,
    'created_at', p.created_at,
    'bio', p.bio,
    'status', case when p.status_close and person <> me and not is_close_friend(person, me) then '' else p.status end,
    'colour', p.colour,
    'background', p.background,
    'banner', p.banner,
    'art', (select coalesce(jsonb_agg(jsonb_build_object(
        'slot', a.slot, 'drawing_id', a.drawing_id, 'title', a.title, 'picture', a.picture,
        'likes', (select count(*) from art_likes l where l.drawing_id = a.drawing_id),
        'liked', exists (select 1 from art_likes l where l.drawing_id = a.drawing_id and l.liker = me))
        order by a.slot), '[]'::jsonb)
      from profile_art a where a.owner = person),
    'badges', (select coalesce(jsonb_agg(b.badge order by b.earned_at), '[]'::jsonb)
      from badges b where b.user_id = person),
    'games', (select coalesce(jsonb_agg(jsonb_build_object('game', g.game, 'played', g.played, 'won', g.won)
        order by g.played desc), '[]'::jsonb)
      from game_stats g where g.user_id = person),
    'mutual', case when person = me then '[]'::jsonb else (
      select coalesce(jsonb_agg(x.id), '[]'::jsonb) from (
        select f.id from friend_ids(me) as f(id) join friend_ids(person) as g(id) using (id) limit 50) x) end,
    'online', case when person = me then true
      when friends_now and p.show_online then coalesce(p.last_seen > now() - interval '2 minutes', false) end,
    'last_active', case when friends_now and p.show_online then p.last_active end);
  if person = me then
    card := card || jsonb_build_object('who_sees', p.who_sees, 'who_adds', p.who_adds, 'show_online', p.show_online,
      'status_close', p.status_close, 'points', p.points);
  end if;
  return card;
end $$;
revoke execute on function profile_card(uuid) from public, anon;
grant execute on function profile_card(uuid) to authenticated;

-- ----- Your stickers -----
create table if not exists my_stickers (
  id bigint generated always as identity primary key,
  owner uuid not null default auth.uid() references profiles (id) on delete cascade,
  picture text not null check (picture ~ '^data:image/(webp|png);base64,' and char_length(picture) <= 60000),
  created_at timestamptz not null default now()
);
create index if not exists my_stickers_owner on my_stickers (owner, created_at desc);
alter table my_stickers enable row level security;
drop policy if exists "see your own stickers" on my_stickers;
create policy "see your own stickers" on my_stickers for select to authenticated using (owner = auth.uid());
drop policy if exists "make your own stickers" on my_stickers;
create policy "make your own stickers" on my_stickers for insert to authenticated with check (
  owner = auth.uid() and (select count(*) from my_stickers s where s.owner = auth.uid()) < 40
);
drop policy if exists "delete your own stickers" on my_stickers;
create policy "delete your own stickers" on my_stickers for delete to authenticated using (owner = auth.uid());
revoke update on my_stickers from anon, authenticated;
grant select, insert, delete on my_stickers to authenticated;

-- ----- Family view -----
create table if not exists family_links (
  parent uuid not null references profiles (id) on delete cascade,
  child uuid not null references profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (parent, child)
);
create index if not exists family_links_child on family_links (child);
create table if not exists family_codes (
  child uuid primary key references profiles (id) on delete cascade,
  code text not null unique,
  expires_at timestamptz not null
);
create table if not exists family_rules (
  child uuid primary key references profiles (id) on delete cascade,
  break_after integer check (break_after in (0, 30, 60, 120)),
  quiet boolean,
  quiet_from text check (quiet_from ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  quiet_to text check (quiet_to ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  updated_at timestamptz not null default now()
);
create table if not exists usage_days (
  user_id uuid not null references profiles (id) on delete cascade,
  day date not null,
  minutes integer not null default 0 check (minutes between 0 and 1440),
  primary key (user_id, day)
);
alter table family_links enable row level security;
alter table family_codes enable row level security;
alter table family_rules enable row level security;
alter table usage_days enable row level security;
-- (no policies: everything goes through the functions below)
revoke all on family_links, family_codes, family_rules, usage_days from anon, authenticated;

create or replace function is_parent_of(child_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from family_links where parent = auth.uid() and child = child_id);
$$;
revoke execute on function is_parent_of(uuid) from public, anon, authenticated;

-- The child: a code for a parent to type (6 letters, for a day)
create or replace function make_family_code() returns text
language plpgsql security definer set search_path = public as $$
declare
  letters text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; -- (no 0/O or 1/I to mix up)
  new_code text;
begin
  if auth.uid() is null then raise exception 'Not logged in.'; end if;
  if (select count(*) from family_links where child = auth.uid()) >= 2 then
    raise exception 'You''re linked with 2 grown-ups already.';
  end if;
  loop
    new_code := '';
    for i in 1 .. 6 loop
      new_code := new_code || substr(letters, 1 + floor(random() * length(letters))::integer, 1);
    end loop;
    exit when not exists (select 1 from family_codes where code = new_code);
  end loop;
  insert into family_codes (child, code, expires_at) values (auth.uid(), new_code, now() + interval '1 day')
  on conflict (child) do update set code = excluded.code, expires_at = excluded.expires_at;
  return new_code;
end $$;
revoke execute on function make_family_code() from public, anon;
grant execute on function make_family_code() to authenticated;

-- The parent: type the child's code. Gives back the child's id
create or replace function link_child(family_code text) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  c family_codes;
begin
  if auth.uid() is null then raise exception 'Not logged in.'; end if;
  select * into c from family_codes where code = upper(trim(coalesce(family_code, ''))) and expires_at > now();
  if not found then raise exception 'That code isn''t right, or it''s too old. Ask for a new one.'; end if;
  if c.child = auth.uid() then raise exception 'That''s your own code: the grown-up types it on their account.'; end if;
  if (select count(*) from family_links where child = c.child) >= 2 then raise exception 'They''re linked with 2 grown-ups already.'; end if;
  insert into family_links (parent, child) values (auth.uid(), c.child) on conflict do nothing;
  delete from family_codes where child = c.child;
  return c.child;
end $$;
revoke execute on function link_child(text) from public, anon;
grant execute on function link_child(text) to authenticated;

-- Your family links: as a parent (your children) or as a child (your grown-ups)
create or replace function my_family() returns table (parent uuid, child uuid, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select f.parent, f.child, f.created_at from family_links f
  where f.parent = auth.uid() or f.child = auth.uid()
  order by f.created_at;
$$;
revoke execute on function my_family() from public, anon;
grant execute on function my_family() to authenticated;

-- The parent: a child's last 7 days, their friends, and their rules
create or replace function family_child(child_id uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_parent_of(child_id) then raise exception 'You can only see your own family.'; end if;
  return jsonb_build_object(
    'usage', (select coalesce(jsonb_agg(jsonb_build_object('day', u.day, 'minutes', u.minutes) order by u.day), '[]'::jsonb)
      from usage_days u where u.user_id = child_id and u.day > current_date - 8),
    'friends', (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'username', p.username, 'display_name', p.display_name)), '[]'::jsonb)
      from profiles p where p.id in (select friend_ids(child_id))),
    'rules', (select to_jsonb(r) - 'child' from family_rules r where r.child = child_id));
end $$;
revoke execute on function family_child(uuid) from public, anon;
grant execute on function family_child(uuid) to authenticated;

-- The parent: the child's break reminder and quiet hours (null = the child chooses)
create or replace function set_family_rules(child_id uuid, breaks integer, quiet_on boolean, quiet_start text, quiet_end text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_parent_of(child_id) then raise exception 'You can only change your own family''s rules.'; end if;
  insert into family_rules (child, break_after, quiet, quiet_from, quiet_to, updated_at)
  values (child_id, breaks, quiet_on, quiet_start, quiet_end, now())
  on conflict (child) do update set break_after = excluded.break_after, quiet = excluded.quiet,
    quiet_from = excluded.quiet_from, quiet_to = excluded.quiet_to, updated_at = now();
end $$;
revoke execute on function set_family_rules(uuid, integer, boolean, text, text) from public, anon;
grant execute on function set_family_rules(uuid, integer, boolean, text, text) to authenticated;

-- The child: the rules set for you (or nothing)
create or replace function my_family_rules() returns jsonb
language sql stable security definer set search_path = public as $$
  select to_jsonb(r) - 'child' from family_rules r where r.child = auth.uid();
$$;
revoke execute on function my_family_rules() from public, anon;
grant execute on function my_family_rules() to authenticated;

-- The parent: unlink (only the parent can)
create or replace function unlink_child(child_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_parent_of(child_id) then raise exception 'Only the grown-up can unlink.'; end if;
  delete from family_links where parent = auth.uid() and child = child_id;
  if not exists (select 1 from family_links where child = child_id) then
    delete from family_rules where child = child_id;
  end if;
end $$;
revoke execute on function unlink_child(uuid) from public, anon;
grant execute on function unlink_child(uuid) to authenticated;

-- Time on Sunrise: the app adds the minutes you were on it (a few at a
-- time), for your day. Only kept for 14 days
create or replace function add_usage(on_day date, more integer) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return; end if;
  if more is null or more < 1 or more > 15 then return; end if;
  if on_day is null or on_day < current_date - 1 or on_day > current_date + 1 then return; end if;
  insert into usage_days (user_id, day, minutes) values (auth.uid(), on_day, more)
  on conflict (user_id, day) do update set minutes = least(1440, usage_days.minutes + excluded.minutes);
  delete from usage_days where user_id = auth.uid() and day < current_date - 14;
end $$;
revoke execute on function add_usage(date, integer) from public, anon;
grant execute on function add_usage(date, integer) to authenticated;

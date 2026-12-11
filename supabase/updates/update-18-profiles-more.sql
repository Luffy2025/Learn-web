-- =====================================================================
-- Sunrise update 18: more on profiles
-- =====================================================================
-- Run this ONCE in Supabase: SQL Editor -> New query -> paste -> Run.
-- It does NOT delete anything. (It's already part of supabase/setup.sql,
-- so new projects don't need it.) Running it twice is safe.
-- It needs update 17 (profiles) first.
--
-- - Who can see your profile (everyone, friends of friends, or only
--   friends) and who can send you friend requests (everyone, friends of
--   friends, or nobody). Someone you blocked, or who blocked you, can't
--   see it at all. They still see your name and picture (like now).
-- - A status line ("Drawing dragons"), and colours for your profile (the
--   top, and the background)
-- - "Online now" or "Seen 2 hours ago" for your friends, and a switch to
--   hide it (that hides your green dot too)
-- - Hearts on best art
-- - Games played and won, badges and friends you both have, on profiles
-- =====================================================================

alter table profiles add column if not exists status text not null default ''
  check (char_length(status) <= 60);
alter table profiles add column if not exists colour text not null default ''
  check (colour in ('', 'coral', 'sky', 'mint', 'grape', 'sun', 'night'));
alter table profiles add column if not exists background text not null default '';
-- (the backgrounds you can pick: plain colours, and pictures like Night sky)
alter table profiles drop constraint if exists profiles_background_check;
alter table profiles add constraint profiles_background_check
  check (background in ('', 'coral', 'sky', 'mint', 'grape', 'sun', 'night', 'sunrise', 'sunset', 'night-sky', 'ocean', 'forest', 'candy'));
alter table profiles add column if not exists who_sees text not null default 'everyone'
  check (who_sees in ('everyone', 'friends-of-friends', 'friends'));
alter table profiles add column if not exists who_adds text not null default 'everyone'
  check (who_adds in ('everyone', 'friends-of-friends', 'nobody'));
alter table profiles add column if not exists show_online boolean not null default true;
-- When you were last here (last_seen is wiped when you leave, for the dot)
alter table profiles add column if not exists last_active timestamptz;

-- You change these yourself (only your own: "change your own profile").
-- Nobody reads them straight from the table: profile_card below decides
-- who sees what. The words about you (bio) are read the same way now.
grant update (status, colour, background, who_sees, who_adds) on profiles to authenticated;
revoke select (bio) on profiles from authenticated, anon;

-- ----- Who can see what -----
-- Someone's friends
create or replace function friend_ids(person uuid) returns setof uuid
language sql stable security definer set search_path = public as $$
  select case when requester = person then addressee else requester end
  from friendships where status = 'accepted' and person in (requester, addressee);
$$;
-- Someone is friends with both of them
create or replace function friends_of_friends(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from friend_ids(a) as x(id) join friend_ids(b) as y(id) using (id));
$$;
create or replace function can_see_profile(viewer uuid, person uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select case
    when viewer is null or person is null then false
    when viewer = person then true
    when is_blocked_between(viewer, person) then false
    else coalesce((
      select case p.who_sees
        when 'everyone' then true
        when 'friends' then are_friends(viewer, person)
        else are_friends(viewer, person) or friends_of_friends(viewer, person)
      end
      from profiles p where p.id = person), false)
  end;
$$;
create or replace function can_add_me(viewer uuid, person uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((
    select case p.who_adds
      when 'everyone' then true
      when 'nobody' then false
      else friends_of_friends(viewer, person)
    end
    from profiles p where p.id = person), false);
$$;
-- (only for the art rule below: can I see this person's profile?)
create or replace function i_can_see_profile(person uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select can_see_profile(auth.uid(), person);
$$;
revoke execute on function friend_ids(uuid), friends_of_friends(uuid, uuid),
  can_see_profile(uuid, uuid), can_add_me(uuid, uuid) from public, anon, authenticated;
revoke execute on function i_can_see_profile(uuid) from public, anon;
grant execute on function i_can_see_profile(uuid) to authenticated;

-- Best art: only people who can see your profile can see it
drop policy if exists "logged in people can see profile art" on profile_art;
drop policy if exists "people who can see your profile can see your art" on profile_art;
create policy "people who can see your profile can see your art" on profile_art
  for select to authenticated using (i_can_see_profile(owner));

-- Friend requests: say no when they don't take them from you
-- ('not-allowed'). A request they already sent you can still be accepted.
create or replace function send_friend_request(name text) returns text
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  them uuid;
  existing friendships;
begin
  if me is null then raise exception 'Not logged in'; end if;
  select id into them from profiles where username = lower(trim(name));
  if them is null then return 'not-found'; end if;
  if them = me then return 'yourself'; end if;
  if exists (select 1 from blocks where blocker = me and blocked = them) then
    return 'blocked';
  end if;
  -- They blocked you: look the same as a username that doesn't exist
  if exists (select 1 from blocks where blocker = them and blocked = me) then
    return 'not-found';
  end if;

  select * into existing from friendships
  where (requester = me and addressee = them) or (requester = them and addressee = me);
  if found then
    if existing.status = 'pending' and existing.requester = them then
      update friendships set status = 'accepted'
      where requester = them and addressee = me;
      return 'accepted';
    end if;
    return 'already';
  end if;

  if not can_add_me(me, them) then return 'not-allowed'; end if;

  -- Stop spamming: at most 30 requests an hour
  if (select count(*) from friendships
      where requester = me and created_at > now() - interval '1 hour') >= 30 then
    return 'too-many';
  end if;

  insert into friendships (requester, addressee) values (me, them);
  return 'sent';
end $$;
revoke execute on function send_friend_request(text) from public, anon;
grant execute on function send_friend_request(text) to authenticated;

-- ----- Online now / last seen -----
-- "I'm here": only when you show it (hidden = you look offline)
create or replace function i_am_online() returns void
language sql security definer set search_path = public as $$
  update profiles set
    last_seen = case when show_online then now() end,
    last_active = case when show_online then now() else last_active end
  where id = auth.uid();
$$;
-- Show or hide when you're online
create or replace function set_show_online(show boolean) returns void
language sql security definer set search_path = public as $$
  update profiles set
    show_online = coalesce(show, true),
    last_seen = case when coalesce(show, true) then now() end,
    last_active = case when coalesce(show, true) then now() else last_active end
  where id = auth.uid();
$$;
revoke execute on function i_am_online(), set_show_online(boolean) from public, anon;
grant execute on function i_am_online(), set_show_online(boolean) to authenticated;

-- ----- Games played and won -----
create table if not exists game_stats (
  user_id uuid not null default auth.uid() references profiles (id) on delete cascade,
  game text not null check (game ~ '^[a-z-]{2,20}$'),
  played integer not null default 0,
  won integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, game)
);
alter table game_stats enable row level security;
-- (no rules: read with profile_card, counted with count_game)
revoke all on game_stats from anon, authenticated;

-- "I played a game" (and won it). Gives back all your wins.
-- At most once every 5 seconds for each game, and up to 20 games.
create or replace function count_game(game_id text, did_win boolean) returns integer
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  last_time timestamptz;
begin
  if me is null then raise exception 'Not logged in.'; end if;
  if game_id is null or game_id !~ '^[a-z-]{2,20}$' then raise exception 'Which game?'; end if;
  select updated_at into last_time from game_stats where user_id = me and game = game_id;
  if not found then
    if (select count(*) from game_stats where user_id = me) < 20 then
      insert into game_stats (user_id, game, played, won)
      values (me, game_id, 1, case when did_win then 1 else 0 end);
    end if;
  elsif last_time < now() - interval '5 seconds' then
    update game_stats
    set played = played + 1, won = won + case when did_win then 1 else 0 end, updated_at = now()
    where user_id = me and game = game_id;
  end if;
  return (select coalesce(sum(won), 0) from game_stats where user_id = me);
end $$;
revoke execute on function count_game(text, boolean) from public, anon;
grant execute on function count_game(text, boolean) to authenticated;

-- ----- Hearts on best art -----
create table if not exists art_likes (
  drawing_id uuid not null references drawings (id) on delete cascade,
  liker uuid not null default auth.uid() references profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (drawing_id, liker)
);
alter table art_likes enable row level security;
-- (no rules: counted in profile_card, changed with like_art)
revoke all on art_likes from anon, authenticated;

-- Like (or unlike) a drawing on someone's profile. Gives back its hearts.
create or replace function like_art(drawing uuid, liked boolean) returns integer
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  owner_id uuid;
begin
  if me is null then raise exception 'Not logged in.'; end if;
  select a.owner into owner_id from profile_art a where a.drawing_id = drawing limit 1;
  if owner_id is null or not can_see_profile(me, owner_id) then
    raise exception 'That drawing isn''t on a profile you can see.';
  end if;
  if owner_id = me then raise exception 'You can''t like your own art.'; end if;
  if liked then
    insert into art_likes (drawing_id, liker) values (drawing, me) on conflict do nothing;
  else
    delete from art_likes where drawing_id = drawing and liker = me;
  end if;
  return (select count(*) from art_likes where drawing_id = drawing);
end $$;
revoke execute on function like_art(uuid, boolean) from public, anon;
grant execute on function like_art(uuid, boolean) to authenticated;

-- ----- Someone's whole profile, as they let you see it -----
-- Always: name, @username and picture (and whether you can add them).
-- Hidden from you (hidden: true): nothing else. blocked: true = you
-- blocked them (if they blocked you, it just looks hidden).
-- Friends also see "online" and when they were last here (unless hidden).
-- Your own also has your choices (who_sees, who_adds, show_online).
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
    'status', p.status,
    'colour', p.colour,
    'background', p.background,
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
    card := card || jsonb_build_object('who_sees', p.who_sees, 'who_adds', p.who_adds, 'show_online', p.show_online);
  end if;
  return card;
end $$;
revoke execute on function profile_card(uuid) from public, anon;
grant execute on function profile_card(uuid) to authenticated;

-- Your friends' status lines (for the Friends list and a chat's top bar)
create or replace function friend_statuses() returns table (id uuid, status text)
language sql stable security definer set search_path = public as $$
  select p.id, p.status from profiles p
  where p.status <> '' and p.id in (select friend_ids(auth.uid()));
$$;
revoke execute on function friend_statuses() from public, anon;
grant execute on function friend_statuses() to authenticated;

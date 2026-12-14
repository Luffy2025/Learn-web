-- =====================================================================
-- Sunrise update 19: Recently deleted, the friends' feed, a friends
-- leaderboard and challenge streaks with friends
-- =====================================================================
-- Run this ONCE in Supabase: SQL Editor -> New query -> paste -> Run.
-- It does NOT delete anything. (It's already part of supabase/setup.sql,
-- so new projects don't need it.) Running it twice is safe.
-- It needs update 18 first.
--
-- - Recently deleted: deleting a drawing puts it in a bin for 7 days.
--   You can restore it, or delete it for good. While it's in the bin,
--   friends you shared it with can't see it, and it doesn't count
--   towards your 20 drawings.
-- - The friends' feed: post a drawing (a small picture of it) for your
--   friends to see on their Home page, with hearts and comments. Posts
--   go after 30 days.
-- - A friends leaderboard: who won the most games this week.
-- - Challenge streaks with a friend: days in a row you both drew the
--   daily challenge.
-- =====================================================================

-- ----- Recently deleted -----
alter table drawings add column if not exists deleted_at timestamptz;
-- (nobody changes it straight from Sunrise: bin_drawing and
-- restore_drawing below do, and only for the owner)

-- Friends you shared a drawing with can't open it while it's in the bin
create or replace function can_edit_drawing(drawing uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from drawings where id = drawing and owner = auth.uid())
    or exists (
      select 1 from drawing_members m join drawings d on d.id = m.drawing_id
      where m.drawing_id = drawing and m.user_id = auth.uid() and m.status = 'accepted'
        and d.deleted_at is null
    );
$$;

-- Drawings in the bin don't count towards your 20
create or replace function limit_drawings() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from drawings where owner = new.owner and deleted_at is null) >= 20 then
    raise exception 'You can have up to 20 drawings. Delete one to make a new one.';
  end if;
  return new;
end $$;
revoke execute on function limit_drawings() from public, anon, authenticated;

-- Put one of your drawings in the bin (it also comes off your profile)
create or replace function bin_drawing(drawing uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from drawings where id = drawing and owner = auth.uid()) then
    raise exception 'Only the person who made a drawing can delete it.';
  end if;
  update drawings set deleted_at = now() where id = drawing and deleted_at is null;
  delete from profile_art where drawing_id = drawing;
end $$;
-- Take it out of the bin
create or replace function restore_drawing(drawing uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from drawings where id = drawing and owner = auth.uid() and deleted_at is not null) then
    raise exception 'That drawing isn''t in your Recently deleted.';
  end if;
  if (select count(*) from drawings where owner = auth.uid() and deleted_at is null) >= 20 then
    raise exception 'You have 20 drawings already. Delete one to bring this one back.';
  end if;
  update drawings set deleted_at = null where id = drawing;
end $$;
revoke execute on function bin_drawing(uuid), restore_drawing(uuid) from public, anon;
grant execute on function bin_drawing(uuid), restore_drawing(uuid) to authenticated;

-- ----- The friends' feed -----
create table if not exists feed_posts (
  id bigint generated always as identity primary key,
  author uuid not null default auth.uid() references profiles (id) on delete cascade,
  title text not null default '' check (char_length(title) <= 60),
  picture text not null check (picture like 'data:image/%' and octet_length(picture) < 200000),
  created_at timestamptz not null default now()
);
create index if not exists feed_posts_author on feed_posts (author, created_at desc);
create table if not exists feed_likes (
  post bigint not null references feed_posts (id) on delete cascade,
  liker uuid not null default auth.uid() references profiles (id) on delete cascade,
  primary key (post, liker)
);
create table if not exists feed_comments (
  id bigint generated always as identity primary key,
  post bigint not null references feed_posts (id) on delete cascade,
  author uuid not null default auth.uid() references profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 200),
  created_at timestamptz not null default now()
);
create index if not exists feed_comments_post on feed_comments (post, created_at);
alter table feed_posts enable row level security;
alter table feed_likes enable row level security;
alter table feed_comments enable row level security;

-- Can I see this post? Mine, or a friend's (not blocked either way)
create or replace function can_see_post(post bigint) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from feed_posts p
    where p.id = post
      and (p.author = auth.uid()
        or (are_friends(auth.uid(), p.author) and not is_blocked_between(auth.uid(), p.author)))
  );
$$;
-- Can I post or comment? (not while blocked by reports: update 15)
create or replace function may_post_to_feed() returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and not is_restricted(auth.uid());
$$;
revoke execute on function can_see_post(bigint), may_post_to_feed() from public, anon;
grant execute on function can_see_post(bigint), may_post_to_feed() to authenticated;

drop policy if exists "see your own and friends' posts" on feed_posts;
create policy "see your own and friends' posts" on feed_posts
  for select to authenticated using (
    author = auth.uid() or (are_friends(auth.uid(), author) and not is_blocked_between(auth.uid(), author))
  );
-- Post: as yourself, up to 5 a day
drop policy if exists "post as yourself" on feed_posts;
create policy "post as yourself" on feed_posts
  for insert to authenticated with check (
    author = auth.uid() and may_post_to_feed()
    and (select count(*) from feed_posts f where f.author = auth.uid() and f.created_at > now() - interval '1 day') < 5
  );
drop policy if exists "take your own posts down" on feed_posts;
create policy "take your own posts down" on feed_posts
  for delete to authenticated using (author = auth.uid());
revoke all on feed_posts from anon;
revoke update on feed_posts from authenticated;
grant select, insert, delete on feed_posts to authenticated;

-- Posts go after 30 days, and you keep your newest 20
create or replace function tidy_feed() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  delete from feed_posts where created_at < now() - interval '30 days';
  delete from feed_posts where author = new.author and id not in (
    select id from feed_posts where author = new.author order by created_at desc limit 19);
  return new;
end $$;
revoke execute on function tidy_feed() from public, anon, authenticated;
drop trigger if exists feed_posts_tidy on feed_posts;
create trigger feed_posts_tidy
  before insert on feed_posts
  for each row execute function tidy_feed();

-- Hearts: through like_post (no direct access)
revoke all on feed_likes from anon, authenticated;
create or replace function like_post(post bigint, liked boolean) returns integer
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or not can_see_post(post) then
    raise exception 'That post isn''t there any more.';
  end if;
  if liked then
    insert into feed_likes (post, liker) values (post, auth.uid()) on conflict do nothing;
  else
    delete from feed_likes l where l.post = like_post.post and l.liker = auth.uid();
  end if;
  return (select count(*) from feed_likes l where l.post = like_post.post);
end $$;
revoke execute on function like_post(bigint, boolean) from public, anon;
grant execute on function like_post(bigint, boolean) to authenticated;

-- Comments: anyone who can see the post; up to 30 an hour. You can delete
-- your own, and the person who posted can delete any on their post
drop policy if exists "see comments on posts you can see" on feed_comments;
create policy "see comments on posts you can see" on feed_comments
  for select to authenticated using (can_see_post(post));
drop policy if exists "comment as yourself" on feed_comments;
create policy "comment as yourself" on feed_comments
  for insert to authenticated with check (
    author = auth.uid() and can_see_post(post) and may_post_to_feed()
    and (select count(*) from feed_comments c where c.author = auth.uid() and c.created_at > now() - interval '1 hour') < 30
  );
drop policy if exists "delete your comments, or any on your post" on feed_comments;
create policy "delete your comments, or any on your post" on feed_comments
  for delete to authenticated using (
    author = auth.uid() or exists (select 1 from feed_posts p where p.id = post and p.author = auth.uid())
  );
revoke all on feed_comments from anon;
revoke update on feed_comments from authenticated;
grant select, insert, delete on feed_comments to authenticated;

-- The feed: your posts and your friends', newest first (the last 30 days)
drop function if exists friend_feed(); -- (update 23 gives it one more column)
create function friend_feed()
returns table (id bigint, author uuid, title text, picture text, created_at timestamptz, likes bigint, liked boolean, comments bigint)
language sql stable security definer set search_path = public as $$
  select p.id, p.author, p.title, p.picture, p.created_at,
    (select count(*) from feed_likes l where l.post = p.id),
    exists (select 1 from feed_likes l where l.post = p.id and l.liker = auth.uid()),
    (select count(*) from feed_comments c where c.post = p.id)
  from feed_posts p
  where p.created_at > now() - interval '30 days'
    and (p.author = auth.uid()
      or (are_friends(auth.uid(), p.author) and not is_blocked_between(auth.uid(), p.author)))
  order by p.created_at desc
  limit 60;
$$;
revoke execute on function friend_feed() from public, anon;
grant execute on function friend_feed() to authenticated;

-- ----- Games this week (for the friends leaderboard) -----
create table if not exists game_results (
  user_id uuid not null references profiles (id) on delete cascade,
  game text not null,
  won boolean not null default false,
  played_at timestamptz not null default now()
);
create index if not exists game_results_user on game_results (user_id, played_at desc);
alter table game_results enable row level security;
revoke all on game_results from anon, authenticated;

-- count_game (update 18) also keeps each game for 8 weeks
create or replace function count_game(game_id text, did_win boolean) returns integer
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  last_time timestamptz;
  counted boolean := false;
begin
  if me is null then raise exception 'Not logged in.'; end if;
  if game_id is null or game_id !~ '^[a-z-]{2,20}$' then raise exception 'Which game?'; end if;
  select updated_at into last_time from game_stats where user_id = me and game = game_id;
  if not found then
    if (select count(*) from game_stats where user_id = me) < 20 then
      insert into game_stats (user_id, game, played, won)
      values (me, game_id, 1, case when did_win then 1 else 0 end);
      counted := true;
    end if;
  elsif last_time < now() - interval '5 seconds' then
    update game_stats
    set played = played + 1, won = won + case when did_win then 1 else 0 end, updated_at = now()
    where user_id = me and game = game_id;
    counted := true;
  end if;
  if counted then
    insert into game_results (user_id, game, won) values (me, game_id, coalesce(did_win, false));
    delete from game_results where user_id = me and played_at < now() - interval '56 days';
  end if;
  return (select coalesce(sum(won), 0) from game_stats where user_id = me);
end $$;
revoke execute on function count_game(text, boolean) from public, anon;
grant execute on function count_game(text, boolean) to authenticated;

-- You and your friends: wins and games this week (from Monday, UTC)
create or replace function friend_leaderboard()
returns table (id uuid, wins bigint, played bigint)
language sql stable security definer set search_path = public as $$
  with people as (
    select auth.uid() as id
    union
    select friend_ids(auth.uid())
  )
  select pp.id,
    (select count(*) from game_results r where r.user_id = pp.id and r.won and r.played_at >= date_trunc('week', now())),
    (select count(*) from game_results r where r.user_id = pp.id and r.played_at >= date_trunc('week', now()))
  from people pp
  where auth.uid() is not null
  order by 2 desc, 3 desc
  limit 30;
$$;
revoke execute on function friend_leaderboard() from public, anon;
grant execute on function friend_leaderboard() to authenticated;

-- ----- Challenge streaks with a friend -----
-- For each friend: how many days in a row you've BOTH drawn the daily
-- challenge (still going if the last one was today or yesterday, give or
-- take a day for time zones), and the last day they drew it
create or replace function friend_challenge_streaks()
returns table (id uuid, streak integer, last_both date, their_last date)
language plpgsql stable security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f uuid;
  d date;
  expect date;
  n integer;
  newest date;
begin
  if me is null then return; end if;
  for f in select friend_ids(me) loop
    n := 0;
    newest := null;
    expect := null;
    for d in
      select a.day from drawing_days a join drawing_days b on b.day = a.day and b.user_id = f and b.challenge
      where a.user_id = me and a.challenge
      order by a.day desc limit 400
    loop
      if newest is null then
        newest := d;
        if d < current_date - 2 then exit; end if; -- (it stopped)
        n := 1;
      elsif d = expect then
        n := n + 1;
      else
        exit;
      end if;
      expect := d - 1;
    end loop;
    id := f;
    streak := n;
    last_both := newest;
    their_last := (select max(x.day) from drawing_days x where x.user_id = f and x.challenge);
    return next;
  end loop;
end $$;
revoke execute on function friend_challenge_streaks() from public, anon;
grant execute on function friend_challenge_streaks() to authenticated;

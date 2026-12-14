-- =====================================================================
-- Sunrise update 21: the rude-word filter, friend suggestions, comics
-- with friends, drawing requests, and rewards for your profile
-- =====================================================================
-- Run this ONCE in Supabase: SQL Editor -> New query -> paste -> Run.
-- It does NOT delete anything. (It's already part of supabase/setup.sql,
-- so new projects don't need it.) Running it twice is safe.
-- It needs update 20 first.
--
-- - The rude-word filter: rude words in messages, comments, post titles,
--   polls, contests, comics, requests, group names, status lines and
--   "About you" are starred out (****) by the database, so they never
--   reach anyone. The moderator (the admin) can add and take out words
--   (Account -> Safety -> Reports -> Blocked words).
-- - Friend suggestions: friends of your friends, to add (only people who
--   let friends of friends add them).
-- - Comics with friends: a comic strip of 3 to 6 panels. Each person draws
--   the next panel in turn; everyone sees the finished comic. Kept 30 days.
-- - Drawing requests: ask a friend to draw something ("Draw me a dragon!");
--   they draw it and send it back. Kept 14 days.
-- - Rewards: two more profile backgrounds (Galaxy, Gold) and a profile
--   colour (Gold), which you unlock with badges.
-- =====================================================================

-- ----- The rude-word filter -----
create table if not exists blocked_words (
  word text primary key check (word ~ '^[a-z0-9'' ]{2,30}$'),
  added_at timestamptz not null default now()
);
alter table blocked_words enable row level security;
-- (no policies: only clean_words below and the moderator's functions use it)
revoke all on blocked_words from anon, authenticated;

-- A starting list (the moderator can add more, or take some out)
insert into blocked_words (word) values
  ('fuck'), ('fucking'), ('fucker'), ('motherfucker'), ('shit'), ('shitty'), ('bullshit'),
  ('bitch'), ('bastard'), ('asshole'), ('arsehole'), ('dickhead'), ('cunt'), ('wanker'),
  ('twat'), ('bollocks'), ('slut'), ('whore'), ('piss off'), ('kys'), ('kill yourself'),
  ('nigger'), ('nigga'), ('faggot'), ('fag'), ('retard'), ('retarded'), ('spastic')
on conflict do nothing;

-- Star out the blocked words in some words ("you ****!"). Whole words only
-- (and their -s, -ed, -ing), any capitals
create or replace function clean_words(t text) returns text
language plpgsql stable security definer set search_path = public as $$
declare
  w text;
begin
  if t is null or t = '' then return t; end if;
  for w in select word from blocked_words loop
    t := regexp_replace(t, '\m' || w || '(s|es|ed|er|ers|ing|in)?\M', repeat('*', char_length(w)), 'gi');
  end loop;
  return t;
end $$;
revoke execute on function clean_words(text) from public, anon, authenticated;

-- The triggers: before anything is saved
create or replace function clean_message_words() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.body := clean_words(new.body);
  return new;
end $$;
drop trigger if exists messages_clean_words on messages;
create trigger messages_clean_words before insert or update of body on messages
  for each row execute function clean_message_words();
drop trigger if exists feed_comments_clean_words on feed_comments;
create trigger feed_comments_clean_words before insert or update of body on feed_comments
  for each row execute function clean_message_words();

create or replace function clean_title_words() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.title := clean_words(new.title);
  return new;
end $$;
drop trigger if exists feed_posts_clean_words on feed_posts;
create trigger feed_posts_clean_words before insert or update of title on feed_posts
  for each row execute function clean_title_words();
drop trigger if exists contest_entries_clean_words on contest_entries;
create trigger contest_entries_clean_words before insert or update of title on contest_entries
  for each row execute function clean_title_words();

create or replace function clean_poll_words() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.question := clean_words(new.question);
  new.choices := (select array_agg(clean_words(c) order by i) from unnest(new.choices) with ordinality as x(c, i));
  return new;
end $$;
drop trigger if exists polls_clean_words on polls;
create trigger polls_clean_words before insert or update on polls
  for each row execute function clean_poll_words();

create or replace function clean_prompt_words() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.prompt := clean_words(new.prompt);
  return new;
end $$;
drop trigger if exists contests_clean_words on contests;
create trigger contests_clean_words before insert or update of prompt on contests
  for each row execute function clean_prompt_words();

create or replace function clean_chat_name_words() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.name := clean_words(new.name);
  return new;
end $$;
drop trigger if exists chats_clean_words on chats;
create trigger chats_clean_words before insert or update of name on chats
  for each row execute function clean_chat_name_words();

create or replace function clean_profile_words() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.status := clean_words(new.status);
  new.bio := clean_words(new.bio);
  return new;
end $$;
drop trigger if exists profiles_clean_words on profiles;
create trigger profiles_clean_words before insert or update of status, bio on profiles
  for each row execute function clean_profile_words();

-- The moderator's list
create or replace function mod_words() returns setof text
language plpgsql stable security definer set search_path = public as $$
begin
  if not am_i_admin() then raise exception 'Only the admin can do that.'; end if;
  return query select word from blocked_words order by word;
end $$;
create or replace function mod_add_word(new_word text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not am_i_admin() then raise exception 'Only the admin can do that.'; end if;
  new_word := lower(trim(coalesce(new_word, '')));
  if new_word !~ '^[a-z0-9'' ]{2,30}$' then raise exception 'A word is 2 to 30 letters (a to z, numbers, spaces).'; end if;
  insert into blocked_words (word) values (new_word) on conflict do nothing;
end $$;
create or replace function mod_remove_word(old_word text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not am_i_admin() then raise exception 'Only the admin can do that.'; end if;
  delete from blocked_words where word = lower(trim(coalesce(old_word, '')));
end $$;
revoke execute on function mod_words(), mod_add_word(text), mod_remove_word(text) from public, anon;
grant execute on function mod_words(), mod_add_word(text), mod_remove_word(text) to authenticated;

-- ----- Friend suggestions -----
-- Friends of your friends who aren't your friends yet (no request either
-- way, nobody blocked), and who let friends of friends add them. Most
-- friends in common first
create or replace function friend_suggestions()
returns table (id uuid, username text, display_name text, avatar text, mutual bigint)
language sql stable security definer set search_path = public as $$
  with mine as (select friend_ids(auth.uid()) as id),
  theirs as (
    select x.id as person, count(*) as n
    from mine m cross join lateral (select friend_ids(m.id) as id) x
    where x.id <> auth.uid()
    group by x.id
  )
  select p.id, p.username, p.display_name, p.avatar, t.n
  from theirs t join profiles p on p.id = t.person
  where not exists (select 1 from mine where mine.id = t.person)
    and not exists (select 1 from friendships f
      where (f.requester = auth.uid() and f.addressee = t.person) or (f.requester = t.person and f.addressee = auth.uid()))
    and not is_blocked_between(auth.uid(), t.person)
    and p.who_adds <> 'nobody'
    and p.who_sees <> 'friends'
  order by t.n desc, p.username
  limit 10;
$$;
revoke execute on function friend_suggestions() from public, anon;
grant execute on function friend_suggestions() to authenticated;

-- ----- Comics with friends -----
create table if not exists comics (
  id bigint generated always as identity primary key,
  creator uuid not null default auth.uid() references profiles (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 60),
  created_at timestamptz not null default now()
);
create table if not exists comic_panels (
  comic bigint not null references comics (id) on delete cascade,
  n integer not null check (n between 0 and 5), -- panel 0 is the first
  artist uuid not null references profiles (id) on delete cascade,
  picture text check (picture is null or (char_length(picture) <= 80000 and picture ~ '^data:image/(webp|jpeg|png);base64,')),
  drawn_at timestamptz,
  primary key (comic, n)
);
create index if not exists comic_panels_artist on comic_panels (artist);
alter table comics enable row level security;
alter table comic_panels enable row level security;
revoke all on comics, comic_panels from anon, authenticated;

create or replace function in_comic(c bigint) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from comics where id = c and creator = auth.uid())
    or exists (select 1 from comic_panels where comic = c and artist = auth.uid());
$$;
revoke execute on function in_comic(bigint) from public, anon, authenticated;

create or replace function clean_comic_words() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.title := clean_words(new.title);
  return new;
end $$;
drop trigger if exists comics_clean_words on comics;
create trigger comics_clean_words before insert or update of title on comics
  for each row execute function clean_comic_words();

-- Start one: a title, 3 to 6 panels, and 1 to 5 friends. You draw the
-- first panel, then each friend in turn (round again if there are more panels)
create or replace function start_comic(comic_title text, panels integer, people uuid[]) returns bigint
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  c bigint;
  artists uuid[] := array[auth.uid()];
  f uuid;
begin
  if me is null then raise exception 'Not logged in.'; end if;
  if is_restricted(me) then raise exception 'You can''t start comics right now.'; end if;
  comic_title := trim(coalesce(comic_title, ''));
  if char_length(comic_title) not between 1 and 60 then raise exception 'A title is 1 to 60 characters.'; end if;
  if panels is null or panels not between 3 and 6 then raise exception 'A comic has 3 to 6 panels.'; end if;
  delete from comics where created_at < now() - interval '30 days';
  if (select count(*) from comics where creator = me and created_at > now() - interval '1 day') >= 5 then
    raise exception 'You''ve started 5 comics today. Try again tomorrow.';
  end if;
  foreach f in array coalesce(people, '{}') loop
    if f <> me and not (f = any(artists)) and array_length(artists, 1) < 6
       and are_friends(me, f) and not is_blocked_between(me, f) then
      artists := artists || f;
    end if;
  end loop;
  if array_length(artists, 1) < 2 then raise exception 'Pick at least one friend.'; end if;
  insert into comics (creator, title) values (me, comic_title) returning id into c;
  for i in 0 .. panels - 1 loop
    insert into comic_panels (comic, n, artist) values (c, i, artists[(i % array_length(artists, 1)) + 1]);
  end loop;
  return c;
end $$;
revoke execute on function start_comic(text, integer, uuid[]) from public, anon;
grant execute on function start_comic(text, integer, uuid[]) to authenticated;

-- Your comics, newest first. turn = the next panel to draw (null = finished)
create or replace function my_comics()
returns table (id bigint, creator uuid, title text, created_at timestamptz, panels bigint, drawn bigint,
  people jsonb, turn integer, turn_artist uuid)
language sql stable security definer set search_path = public as $$
  select c.id, c.creator, c.title, c.created_at,
    (select count(*) from comic_panels p where p.comic = c.id),
    (select count(*) from comic_panels p where p.comic = c.id and p.picture is not null),
    (select coalesce(jsonb_agg(distinct p.artist), '[]'::jsonb) from comic_panels p where p.comic = c.id),
    (select min(p.n) from comic_panels p where p.comic = c.id and p.picture is null),
    (select p.artist from comic_panels p where p.comic = c.id and p.picture is null order by p.n limit 1)
  from comics c
  where in_comic(c.id) and c.created_at > now() - interval '30 days'
  order by c.created_at desc;
$$;
revoke execute on function my_comics() from public, anon;
grant execute on function my_comics() to authenticated;

-- A comic's panels (the drawn ones have their picture)
create or replace function comic_strip(c bigint)
returns table (n integer, artist uuid, picture text, drawn_at timestamptz)
language sql stable security definer set search_path = public as $$
  select p.n, p.artist, p.picture, p.drawn_at from comic_panels p
  where p.comic = c and in_comic(c)
  order by p.n;
$$;
revoke execute on function comic_strip(bigint) from public, anon;
grant execute on function comic_strip(bigint) to authenticated;

-- Draw your panel (only when it's your turn)
create or replace function draw_comic_panel(c bigint, panel integer, panel_picture text) returns void
language plpgsql security definer set search_path = public as $$
declare
  next_n integer;
begin
  select min(n) into next_n from comic_panels where comic = c and picture is null;
  if next_n is null then raise exception 'That comic is finished.'; end if;
  if next_n <> panel or not exists (select 1 from comic_panels where comic = c and n = panel and artist = auth.uid()) then
    raise exception 'It''s not your turn in that comic.';
  end if;
  if panel_picture is null or char_length(panel_picture) > 80000 or panel_picture !~ '^data:image/(webp|jpeg|png);base64,' then
    raise exception 'Sorry, that picture can''t be posted.';
  end if;
  update comic_panels set picture = panel_picture, drawn_at = now() where comic = c and n = panel;
end $$;
revoke execute on function draw_comic_panel(bigint, integer, text) from public, anon;
grant execute on function draw_comic_panel(bigint, integer, text) to authenticated;

create or replace function delete_comic(c bigint) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from comics where id = c and creator = auth.uid()) then
    raise exception 'Only the person who started it can delete it.';
  end if;
  delete from comics where id = c;
end $$;
revoke execute on function delete_comic(bigint) from public, anon;
grant execute on function delete_comic(bigint) to authenticated;

-- ----- Drawing requests -----
create table if not exists drawing_requests (
  id bigint generated always as identity primary key,
  asker uuid not null default auth.uid() references profiles (id) on delete cascade,
  artist uuid not null references profiles (id) on delete cascade,
  prompt text not null check (char_length(prompt) between 1 and 80),
  picture text check (picture is null or (char_length(picture) <= 80000 and picture ~ '^data:image/(webp|jpeg|png);base64,')),
  created_at timestamptz not null default now(),
  drawn_at timestamptz
);
create index if not exists drawing_requests_artist on drawing_requests (artist, created_at desc);
create index if not exists drawing_requests_asker on drawing_requests (asker, created_at desc);
alter table drawing_requests enable row level security;
revoke all on drawing_requests from anon, authenticated;
drop trigger if exists drawing_requests_clean_words on drawing_requests;
create trigger drawing_requests_clean_words before insert or update of prompt on drawing_requests
  for each row execute function clean_prompt_words();

-- Ask a friend to draw something (up to 10 a day)
create or replace function ask_for_drawing(friend uuid, what text) returns bigint
language plpgsql security definer set search_path = public as $$
declare
  r bigint;
begin
  if auth.uid() is null then raise exception 'Not logged in.'; end if;
  if is_restricted(auth.uid()) then raise exception 'You can''t send requests right now.'; end if;
  if friend is null or friend = auth.uid() or not are_friends(auth.uid(), friend) or is_blocked_between(auth.uid(), friend) then
    raise exception 'You can only ask your friends.';
  end if;
  what := trim(coalesce(what, ''));
  if char_length(what) not between 1 and 80 then raise exception 'Say what to draw (up to 80 characters).'; end if;
  delete from drawing_requests where created_at < now() - interval '14 days';
  if (select count(*) from drawing_requests where asker = auth.uid() and created_at > now() - interval '1 day') >= 10 then
    raise exception 'You''ve asked for 10 drawings today. Try again tomorrow.';
  end if;
  insert into drawing_requests (artist, prompt) values (friend, what) returning id into r;
  return r;
end $$;
revoke execute on function ask_for_drawing(uuid, text) from public, anon;
grant execute on function ask_for_drawing(uuid, text) to authenticated;

-- Requests you sent, and ones for you (the last 14 days), newest first
create or replace function my_requests()
returns table (id bigint, asker uuid, artist uuid, prompt text, picture text, created_at timestamptz, drawn_at timestamptz)
language sql stable security definer set search_path = public as $$
  select r.id, r.asker, r.artist, r.prompt, r.picture, r.created_at, r.drawn_at
  from drawing_requests r
  where (r.asker = auth.uid() or r.artist = auth.uid()) and r.created_at > now() - interval '14 days'
  order by r.created_at desc
  limit 50;
$$;
revoke execute on function my_requests() from public, anon;
grant execute on function my_requests() to authenticated;

-- Send back your drawing for a request
create or replace function answer_request(request bigint, answer_picture text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from drawing_requests where id = request and artist = auth.uid() and picture is null) then
    raise exception 'That request isn''t waiting for you.';
  end if;
  if answer_picture is null or char_length(answer_picture) > 80000 or answer_picture !~ '^data:image/(webp|jpeg|png);base64,' then
    raise exception 'Sorry, that picture can''t be posted.';
  end if;
  update drawing_requests set picture = answer_picture, drawn_at = now() where id = request;
end $$;
revoke execute on function answer_request(bigint, text) from public, anon;
grant execute on function answer_request(bigint, text) to authenticated;

-- Take a request away (either of you)
create or replace function remove_request(request bigint) returns void
language sql security definer set search_path = public as $$
  delete from drawing_requests where id = request and (asker = auth.uid() or artist = auth.uid());
$$;
revoke execute on function remove_request(bigint) from public, anon;
grant execute on function remove_request(bigint) to authenticated;

-- ----- Rewards: more profile backgrounds and a colour -----
alter table profiles drop constraint if exists profiles_background_check;
alter table profiles add constraint profiles_background_check
  check (background in ('', 'coral', 'sky', 'mint', 'grape', 'sun', 'night', 'sunrise', 'sunset', 'night-sky', 'ocean', 'forest', 'candy', 'galaxy', 'gold'));
alter table profiles drop constraint if exists profiles_colour_check;
alter table profiles add constraint profiles_colour_check
  check (colour in ('', 'coral', 'sky', 'mint', 'grape', 'sun', 'night', 'gold'));

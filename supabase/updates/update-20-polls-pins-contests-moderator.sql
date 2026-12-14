-- =====================================================================
-- Sunrise update 20: polls, pinned messages, contests with friends,
-- your month, and the moderator page
-- =====================================================================
-- Run this ONCE in Supabase: SQL Editor -> New query -> paste -> Run.
-- It does NOT delete anything. (It's already part of supabase/setup.sql,
-- so new projects don't need it.) Running it twice is safe.
-- It needs update 19 first.
--
-- - Pinned messages: pin one message at the top of a chat. Anyone in the
--   chat can pin or unpin. (It goes when the message goes, after 7 days.)
-- - Polls: ask a question with 2 to 4 choices; everyone in the chat taps
--   one. A poll is a chat message ("📊 Poll: …") with its choices here.
-- - Contests with friends: pick a theme and some friends; everyone draws
--   it for 1 to 3 days and votes for their favourite. Kept for 7 days
--   after they end.
-- - Your month: your numbers for one month (drawings, games, posts and
--   hearts), for the "Your month" card.
-- - The moderator page: the admin (the first account on Sunrise: the
--   owner) sees every report in Sunrise itself, can mark them dealt
--   with, send a warning, and stop someone sending messages.
-- =====================================================================

-- ----- Pinned messages -----
alter table chats add column if not exists pinned_message bigint references messages (id) on delete set null;

-- Pin a message (or unpin: message = null). Anyone who can post in the chat
create or replace function pin_message(chat uuid, message bigint) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not can_post(chat) then raise exception 'You can''t pin messages in this chat.'; end if;
  if message is not null and not exists (select 1 from messages where id = message and chat_id = chat) then
    raise exception 'That message isn''t in this chat.';
  end if;
  update chats set pinned_message = message where id = chat;
end $$;
revoke execute on function pin_message(uuid, bigint) from public, anon;
grant execute on function pin_message(uuid, bigint) to authenticated;

-- ----- Polls -----
create table if not exists polls (
  message_id bigint primary key references messages (id) on delete cascade,
  chat_id uuid not null references chats (id) on delete cascade,
  question text not null check (char_length(question) between 1 and 120),
  choices text[] not null check (array_length(choices, 1) between 2 and 4),
  created_at timestamptz not null default now()
);
create table if not exists poll_votes (
  message_id bigint not null references polls (message_id) on delete cascade,
  user_id uuid not null default auth.uid() references profiles (id) on delete cascade,
  choice smallint not null check (choice between 0 and 3),
  primary key (message_id, user_id)
);
alter table polls enable row level security;
alter table poll_votes enable row level security;
drop policy if exists "people in the chat see its polls" on polls;
create policy "people in the chat see its polls" on polls
  for select to authenticated using (is_chat_member(chat_id));
drop policy if exists "people in the chat see the votes" on poll_votes;
create policy "people in the chat see the votes" on poll_votes
  for select to authenticated using (
    exists (select 1 from polls p where p.message_id = poll_votes.message_id and is_chat_member(p.chat_id))
  );
-- (asking and voting go through new_poll and vote_poll below)
revoke insert, update, delete on polls, poll_votes from anon, authenticated;
grant select on polls, poll_votes to authenticated;

-- Ask a question: the message and its choices together. Gives back the message
create or replace function new_poll(chat uuid, question text, choices text[]) returns bigint
language plpgsql security definer set search_path = public as $$
declare
  clean text[];
  c text;
  m bigint;
begin
  if not can_post(chat) then raise exception 'You can''t send messages in this chat.'; end if;
  question := trim(coalesce(question, ''));
  if char_length(question) not between 1 and 120 then raise exception 'A question is 1 to 120 characters.'; end if;
  clean := '{}';
  foreach c in array coalesce(choices, '{}') loop
    c := trim(coalesce(c, ''));
    if c <> '' then
      if char_length(c) > 60 then raise exception 'Each choice is up to 60 characters.'; end if;
      clean := clean || c;
    end if;
  end loop;
  if coalesce(array_length(clean, 1), 0) not between 2 and 4 then raise exception 'A poll has 2 to 4 choices.'; end if;
  insert into messages (chat_id, body) values (chat, '📊 Poll: ' || question) returning id into m;
  insert into polls (message_id, chat_id, question, choices) values (m, chat, question, clean);
  return m;
end $$;
revoke execute on function new_poll(uuid, text, text[]) from public, anon;
grant execute on function new_poll(uuid, text, text[]) to authenticated;

-- Vote (voting again changes it; pick = null takes your vote back)
create or replace function vote_poll(message bigint, pick integer) returns void
language plpgsql security definer set search_path = public as $$
declare
  p polls;
begin
  select * into p from polls where message_id = message;
  if not found or not is_chat_member(p.chat_id) then raise exception 'That poll isn''t in your chats.'; end if;
  if pick is null then
    delete from poll_votes where message_id = message and user_id = auth.uid();
    return;
  end if;
  if pick < 0 or pick >= array_length(p.choices, 1) then raise exception 'Pick one of the choices.'; end if;
  insert into poll_votes (message_id, user_id, choice) values (message, auth.uid(), pick)
  on conflict (message_id, user_id) do update set choice = excluded.choice;
end $$;
revoke execute on function vote_poll(bigint, integer) from public, anon;
grant execute on function vote_poll(bigint, integer) to authenticated;

-- ----- Contests with friends -----
create table if not exists contests (
  id bigint generated always as identity primary key,
  creator uuid not null default auth.uid() references profiles (id) on delete cascade,
  prompt text not null check (char_length(prompt) between 1 and 60),
  ends_at timestamptz not null,
  created_at timestamptz not null default now()
);
create table if not exists contest_people (
  contest bigint not null references contests (id) on delete cascade,
  user_id uuid not null references profiles (id) on delete cascade,
  primary key (contest, user_id)
);
create index if not exists contest_people_user on contest_people (user_id);
create table if not exists contest_entries (
  id bigint generated always as identity primary key,
  contest bigint not null references contests (id) on delete cascade,
  author uuid not null default auth.uid() references profiles (id) on delete cascade,
  title text not null default '' check (char_length(title) <= 60),
  picture text not null check (char_length(picture) <= 80000 and picture ~ '^data:image/(webp|jpeg|png);base64,'),
  created_at timestamptz not null default now(),
  unique (contest, author)
);
create table if not exists contest_votes (
  contest bigint not null references contests (id) on delete cascade,
  voter uuid not null references profiles (id) on delete cascade,
  entry bigint not null references contest_entries (id) on delete cascade,
  primary key (contest, voter) -- one vote each: your favourite
);
alter table contests enable row level security;
alter table contest_people enable row level security;
alter table contest_entries enable row level security;
alter table contest_votes enable row level security;
-- (no policies: everything goes through the functions below)
revoke all on contests, contest_people, contest_entries, contest_votes from anon, authenticated;

create or replace function in_contest(c bigint) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from contest_people where contest = c and user_id = auth.uid());
$$;
revoke execute on function in_contest(bigint) from public, anon, authenticated;

-- Start one: a theme, 1 to 3 days, and up to 10 of your friends
create or replace function start_contest(theme text, days integer, people uuid[]) returns bigint
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  c bigint;
  f uuid;
  added integer := 0;
begin
  if me is null then raise exception 'Not logged in.'; end if;
  if is_restricted(me) then raise exception 'You can''t start contests right now.'; end if;
  theme := trim(coalesce(theme, ''));
  if char_length(theme) not between 1 and 60 then raise exception 'A theme is 1 to 60 characters.'; end if;
  if days is null or days not between 1 and 3 then raise exception 'A contest lasts 1, 2 or 3 days.'; end if;
  -- Tidy: contests are kept for 7 days after they end
  delete from contests where ends_at < now() - interval '7 days';
  if (select count(*) from contests where creator = me and ends_at > now()) >= 3 then
    raise exception 'You have 3 contests going already. Wait for one to end.';
  end if;
  insert into contests (creator, prompt, ends_at) values (me, theme, now() + make_interval(days => days)) returning id into c;
  insert into contest_people (contest, user_id) values (c, me);
  foreach f in array coalesce(people, '{}') loop
    if f <> me and added < 10 and are_friends(me, f) and not is_blocked_between(me, f) then
      insert into contest_people (contest, user_id) values (c, f) on conflict do nothing;
      added := added + 1;
    end if;
  end loop;
  if added = 0 then
    delete from contests where id = c;
    raise exception 'Pick at least one friend.';
  end if;
  return c;
end $$;
revoke execute on function start_contest(text, integer, uuid[]) from public, anon;
grant execute on function start_contest(text, integer, uuid[]) to authenticated;

-- Your contests (going, and ended in the last 7 days), newest first.
-- winners: who got the most votes (when it's ended and anyone voted)
create or replace function my_contests()
returns table (id bigint, creator uuid, prompt text, ends_at timestamptz, created_at timestamptz,
  people jsonb, entries bigint, entered boolean, winners jsonb)
language sql stable security definer set search_path = public as $$
  select c.id, c.creator, c.prompt, c.ends_at, c.created_at,
    (select coalesce(jsonb_agg(cp.user_id), '[]'::jsonb) from contest_people cp where cp.contest = c.id),
    (select count(*) from contest_entries e where e.contest = c.id),
    exists (select 1 from contest_entries e where e.contest = c.id and e.author = auth.uid()),
    case when c.ends_at > now() then '[]'::jsonb else (
      with counted as (
        select e.author, (select count(*) from contest_votes v where v.entry = e.id) as n
        from contest_entries e where e.contest = c.id
      )
      select coalesce(jsonb_agg(author), '[]'::jsonb) from counted
      where n > 0 and n = (select max(n) from counted)
    ) end
  from contests c
  where in_contest(c.id) and c.ends_at > now() - interval '7 days'
  order by c.ends_at > now() desc, c.created_at desc;
$$;
revoke execute on function my_contests() from public, anon;
grant execute on function my_contests() to authenticated;

-- One contest's drawings, with their votes
create or replace function contest_board(c bigint)
returns table (id bigint, author uuid, title text, picture text, votes bigint, my_vote boolean, mine boolean)
language sql stable security definer set search_path = public as $$
  select e.id, e.author, e.title, e.picture,
    (select count(*) from contest_votes v where v.entry = e.id),
    exists (select 1 from contest_votes v where v.entry = e.id and v.voter = auth.uid()),
    e.author = auth.uid()
  from contest_entries e
  where e.contest = c and in_contest(c)
  order by e.created_at;
$$;
revoke execute on function contest_board(bigint) from public, anon;
grant execute on function contest_board(bigint) to authenticated;

-- Post (or change) your drawing for a contest that's still going
create or replace function enter_contest(c bigint, entry_title text, entry_picture text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not in_contest(c) then raise exception 'You''re not in that contest.'; end if;
  if (select ends_at from contests where id = c) <= now() then raise exception 'That contest has ended.'; end if;
  if entry_picture is null or char_length(entry_picture) > 80000
     or entry_picture !~ '^data:image/(webp|jpeg|png);base64,' then
    raise exception 'Sorry, that picture can''t be posted.';
  end if;
  insert into contest_entries (contest, author, title, picture)
  values (c, auth.uid(), left(coalesce(entry_title, ''), 60), entry_picture)
  on conflict (contest, author) do update
    set title = excluded.title, picture = excluded.picture, created_at = now();
end $$;
revoke execute on function enter_contest(bigint, text, text) from public, anon;
grant execute on function enter_contest(bigint, text, text) to authenticated;

-- Vote for someone else's drawing (again moves your vote; null takes it back)
create or replace function vote_contest(c bigint, pick bigint) returns void
language plpgsql security definer set search_path = public as $$
declare
  e contest_entries;
begin
  if not in_contest(c) then raise exception 'You''re not in that contest.'; end if;
  if (select ends_at from contests where id = c) <= now() then raise exception 'That contest has ended.'; end if;
  if pick is null then
    delete from contest_votes where contest = c and voter = auth.uid();
    return;
  end if;
  select * into e from contest_entries where id = pick and contest = c;
  if not found then raise exception 'Pick one of the drawings.'; end if;
  if e.author = auth.uid() then raise exception 'You can''t vote for your own drawing!'; end if;
  insert into contest_votes (contest, voter, entry) values (c, auth.uid(), pick)
  on conflict (contest, voter) do update set entry = excluded.entry;
end $$;
revoke execute on function vote_contest(bigint, bigint) from public, anon;
grant execute on function vote_contest(bigint, bigint) to authenticated;

-- The person who started it can call it off
create or replace function delete_contest(c bigint) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from contests where id = c and creator = auth.uid()) then
    raise exception 'Only the person who started it can delete it.';
  end if;
  delete from contests where id = c;
end $$;
revoke execute on function delete_contest(bigint) from public, anon;
grant execute on function delete_contest(bigint) to authenticated;

-- ----- Your month -----
-- Your numbers between two days (from_day up to, not including, to_day)
create or replace function my_month(from_day date, to_day date)
returns table (drawings bigint, games bigint, wins bigint, posts bigint, hearts bigint)
language sql stable security definer set search_path = public as $$
  select
    (select count(*) from drawings d where d.owner = auth.uid() and d.created_at >= from_day and d.created_at < to_day),
    (select count(*) from game_results g where g.user_id = auth.uid() and g.played_at >= from_day and g.played_at < to_day),
    (select count(*) from game_results g where g.user_id = auth.uid() and g.won and g.played_at >= from_day and g.played_at < to_day),
    (select count(*) from feed_posts p where p.author = auth.uid() and p.created_at >= from_day and p.created_at < to_day),
    (select count(*) from feed_likes l join feed_posts p on p.id = l.post
      where p.author = auth.uid() and p.created_at >= from_day and p.created_at < to_day);
$$;
revoke execute on function my_month(date, date) from public, anon;
grant execute on function my_month(date, date) to authenticated;

-- ----- The moderator page (the admin: the owner) -----
-- Warnings: a note from the person who runs Sunrise. You see yours once
create table if not exists warnings (
  id bigint generated always as identity primary key,
  user_id uuid not null references profiles (id) on delete cascade,
  words text not null check (char_length(words) between 1 and 300),
  created_at timestamptz not null default now(),
  seen boolean not null default false
);
create index if not exists warnings_user on warnings (user_id, created_at desc);
alter table warnings enable row level security;
drop policy if exists "see your own warnings" on warnings;
create policy "see your own warnings" on warnings
  for select to authenticated using (user_id = auth.uid() or am_i_admin());
revoke insert, update, delete on warnings from anon, authenticated;
grant select on warnings to authenticated;

-- You've read your warnings
create or replace function warnings_seen() returns void
language sql security definer set search_path = public as $$
  update warnings set seen = true where user_id = auth.uid() and not seen;
$$;
revoke execute on function warnings_seen() from public, anon;
grant execute on function warnings_seen() to authenticated;

-- Every report (they're kept for 3 days), newest first
create or replace function mod_reports()
returns table (id bigint, reporter uuid, reported_user uuid, chat_id uuid, message_id bigint,
  message_text text, message_file text, reason text, details text, created_at timestamptz, handled boolean)
language plpgsql stable security definer set search_path = public as $$
begin
  if not am_i_admin() then raise exception 'Only the admin can do that.'; end if;
  return query
    select r.id, r.reporter, r.reported_user, r.chat_id, r.message_id, r.message_text, r.message_file,
      r.reason, r.details, r.created_at, r.handled
    from reports r
    order by r.handled, r.created_at desc
    limit 200;
end $$;
revoke execute on function mod_reports() from public, anon;
grant execute on function mod_reports() to authenticated;

-- Dealt with (or not)
create or replace function mod_handled(report_id bigint, done boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not am_i_admin() then raise exception 'Only the admin can do that.'; end if;
  update reports set handled = coalesce(done, true) where id = report_id;
end $$;
revoke execute on function mod_handled(bigint, boolean) from public, anon;
grant execute on function mod_handled(bigint, boolean) to authenticated;

-- Send someone a warning
create or replace function mod_warn(person uuid, words text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not am_i_admin() then raise exception 'Only the admin can do that.'; end if;
  if person is null or person = auth.uid() then raise exception 'Pick someone to warn.'; end if;
  words := trim(coalesce(words, ''));
  if char_length(words) not between 1 and 300 then raise exception 'A warning is 1 to 300 characters.'; end if;
  insert into warnings (user_id, words) values (person, words);
end $$;
revoke execute on function mod_warn(uuid, text) from public, anon;
grant execute on function mod_warn(uuid, text) to authenticated;

-- Stop someone sending messages, friend requests and calls: for some
-- days, or (days = null) until you unblock them (admin_unblock)
create or replace function mod_block(person uuid, days integer) returns void
language plpgsql security definer set search_path = public as $$
declare
  stop_at timestamptz;
begin
  if not am_i_admin() then raise exception 'Only the admin can do that.'; end if;
  if person is null or person = auth.uid() then raise exception 'Pick someone to block.'; end if;
  if days is not null and days not between 1 and 365 then raise exception 'Pick 1 to 365 days.'; end if;
  stop_at := case when days is null then null else now() + make_interval(days => days) end;
  insert into restrictions (user_id, until, times, since) values (person, stop_at, 1, now())
  on conflict (user_id) do update set until = excluded.until, times = restrictions.times + 1, since = now();
end $$;
revoke execute on function mod_block(uuid, integer) from public, anon;
grant execute on function mod_block(uuid, integer) to authenticated;

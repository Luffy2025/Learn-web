-- =====================================================================
-- Sunrise update 10: group descriptions, voice and video calls,
-- drawing streaks and badges
-- =====================================================================
-- Run this ONCE in Supabase: SQL Editor -> New query -> paste -> Run.
-- It does NOT delete anything. (It's already part of supabase/setup.sql,
-- so new projects don't need it.) Running it twice is safe.
-- Needs update 9 first.
-- =====================================================================

-- ----- A group's description ("A cozy space to draw together") -----
alter table chats add column if not exists description text;
alter table chats drop constraint if exists chats_description_check;
alter table chats add constraint chats_description_check
  check (description is null or char_length(description) <= 300);

-- Anyone in a group can change its description
create or replace function set_chat_description(chat uuid, words text)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (
    select 1 from chats c join chat_members m on m.chat_id = c.id
    where c.id = chat and c.is_group and m.user_id = auth.uid()
  ) then
    raise exception 'Only people in a group can change its description.';
  end if;
  update chats set description = nullif(btrim(left(words, 300)), '') where id = chat;
end $$;
revoke execute on function set_chat_description(uuid, text) from public, anon;
grant execute on function set_chat_description(uuid, text) to authenticated;

-- Your chats: the same as before, plus each group's description
drop function if exists my_chats();
create function my_chats()
returns table (
  id uuid, is_group boolean, name text, created_by uuid, members jsonb,
  last_body text, last_kind text, last_sender uuid, last_at timestamptz,
  last_read_at timestamptz, last_delivered_at timestamptz,
  unread_count bigint, muted boolean, description text
)
language sql stable security invoker set search_path = public as $$
  select c.id, c.is_group, c.name, c.created_by,
    (select jsonb_agg(jsonb_build_object(
        'id', p.id, 'username', p.username, 'display_name', p.display_name,
        'last_read_at', m2.last_read_at, 'last_delivered_at', m2.last_delivered_at,
        'online', friend_online(p.id))
        order by p.username)
     from chat_members m2 join profiles p on p.id = m2.user_id
     where m2.chat_id = c.id),
    last.body, last.file_kind, last.sender, last.created_at,
    me.last_read_at, me.last_delivered_at,
    (select count(*) from messages x
     where x.chat_id = c.id and x.sender <> auth.uid() and x.created_at > me.last_read_at),
    me.muted, c.description
  from chat_members me
  join chats c on c.id = me.chat_id
  left join lateral (
    select body, file_kind, sender, created_at from messages
    where chat_id = c.id order by id desc limit 1
  ) last on true
  where me.user_id = auth.uid()
  order by coalesce(last.created_at, c.created_at) desc;
$$;
revoke execute on function my_chats() from public, anon;
grant execute on function my_chats() to authenticated;

-- ----- Calls: the short notes two browsers swap to connect a call -----
-- ("ring", "answer", "ice", "hangup"...). The call itself goes straight
-- between the two browsers: it's never sent to or kept on the server.
-- Only friends, in their 1-to-1 chat, can call each other. Notes are
-- deleted after 2 minutes.
create table if not exists call_signals (
  id bigint generated always as identity primary key,
  chat_id uuid not null references chats (id) on delete cascade,
  sender uuid not null default auth.uid() references profiles (id) on delete cascade,
  receiver uuid not null references profiles (id) on delete cascade,
  call_id text not null check (call_id ~ '^[A-Za-z0-9-]{8,40}$'),
  kind text not null check (kind in ('ring', 'answer', 'ice', 'decline', 'busy', 'hangup')),
  data jsonb check (data is null or octet_length(data::text) < 20000),
  created_at timestamptz not null default now()
);
create index if not exists call_signals_receiver on call_signals (receiver, id);
alter table call_signals enable row level security;
drop policy if exists "see call notes to or from you" on call_signals;
create policy "see call notes to or from you" on call_signals
  for select to authenticated
  using (receiver = auth.uid() or sender = auth.uid());
drop policy if exists "send call notes to a friend in your chat" on call_signals;
create policy "send call notes to a friend in your chat" on call_signals
  for insert to authenticated
  with check (
    sender = auth.uid()
    and receiver <> auth.uid()
    and are_friends(auth.uid(), receiver)
    and not is_blocked_between(auth.uid(), receiver)
    and exists (
      select 1 from chats c
      where c.id = chat_id and not c.is_group
        and exists (select 1 from chat_members m where m.chat_id = c.id and m.user_id = auth.uid())
        and exists (select 1 from chat_members m where m.chat_id = c.id and m.user_id = receiver)
    )
  );
revoke update, delete on call_signals from authenticated, anon;

-- Before a note is saved: not too many (stops spam), and tidy away old ones
create or replace function tidy_call_signals() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from call_signals
      where sender = new.sender and created_at > now() - interval '1 minute') >= 150 then
    raise exception 'Too many call messages. Wait a moment.';
  end if;
  -- a new call ringing: at most 5 rings a minute
  if new.kind = 'ring' and (select count(*) from call_signals
      where sender = new.sender and kind = 'ring' and created_at > now() - interval '1 minute') >= 5 then
    raise exception 'Too many calls. Wait a moment.';
  end if;
  delete from call_signals where created_at < now() - interval '2 minutes';
  new.created_at = now();
  return new;
end $$;
revoke execute on function tidy_call_signals() from public, anon, authenticated;
drop trigger if exists call_signals_tidy on call_signals;
create trigger call_signals_tidy
  before insert on call_signals
  for each row execute function tidy_call_signals();

-- The app hears new call notes straight away
do $$ begin
  alter publication supabase_realtime add table call_signals;
exception when duplicate_object then null;
end $$;

-- ----- Streaks: the days you drew something -----
-- ("challenge" = you drew the daily challenge that day)
create table if not exists drawing_days (
  user_id uuid not null default auth.uid() references profiles (id) on delete cascade,
  day date not null,
  challenge boolean not null default false,
  primary key (user_id, day)
);
alter table drawing_days enable row level security;
drop policy if exists "see your own drawing days" on drawing_days;
create policy "see your own drawing days" on drawing_days
  for select to authenticated using (user_id = auth.uid());
revoke insert, update, delete on drawing_days from authenticated, anon;

-- "I drew today" (today where you are, so it can be a day either side
-- of the server's date)
create or replace function i_drew_today(today date, challenge boolean)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Not logged in.'; end if;
  if today not between current_date - 1 and current_date + 1 then
    raise exception 'Sorry, that date is not today.';
  end if;
  insert into drawing_days (user_id, day, challenge)
  values (auth.uid(), today, coalesce(challenge, false))
  on conflict (user_id, day)
  do update set challenge = drawing_days.challenge or excluded.challenge;
end $$;
revoke execute on function i_drew_today(date, boolean) from public, anon;
grant execute on function i_drew_today(date, boolean) to authenticated;

-- ----- Badges you've earned -----
create table if not exists badges (
  user_id uuid not null default auth.uid() references profiles (id) on delete cascade,
  badge text not null check (badge ~ '^[a-z0-9-]{2,30}$'),
  earned_at timestamptz not null default now(),
  primary key (user_id, badge)
);
alter table badges enable row level security;
drop policy if exists "see your own badges" on badges;
create policy "see your own badges" on badges
  for select to authenticated using (user_id = auth.uid());
drop policy if exists "earn your own badges" on badges;
create policy "earn your own badges" on badges
  for insert to authenticated
  with check (user_id = auth.uid() and (select count(*) from badges where user_id = auth.uid()) < 50);
revoke update, delete on badges from authenticated, anon;

-- How many messages you've ever sent (for the "Chatty" badge: messages
-- are deleted after 7 days, so they're counted as they're sent)
alter table profiles add column if not exists messages_sent integer not null default 0;
create or replace function count_sent_message() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update profiles set messages_sent = messages_sent + 1 where id = new.sender;
  return new;
end $$;
revoke execute on function count_sent_message() from public, anon, authenticated;
drop trigger if exists messages_count_sent on messages;
create trigger messages_count_sent
  after insert on messages
  for each row execute function count_sent_message();

-- Your numbers, for the badges
create or replace function my_fun_stats()
returns table (messages_sent integer, friends bigint, days jsonb, badges jsonb)
language sql stable security definer set search_path = public as $$
  select
    (select p.messages_sent from profiles p where p.id = auth.uid()),
    (select count(*) from friendships f
     where f.status = 'accepted' and auth.uid() in (f.requester, f.addressee)),
    (select coalesce(jsonb_agg(jsonb_build_object('day', d.day, 'challenge', d.challenge) order by d.day), '[]')
     from (select * from drawing_days where user_id = auth.uid() order by day desc limit 400) d),
    (select coalesce(jsonb_agg(jsonb_build_object('badge', b.badge, 'earned_at', b.earned_at) order by b.earned_at), '[]')
     from badges b where b.user_id = auth.uid());
$$;
revoke execute on function my_fun_stats() from public, anon;
grant execute on function my_fun_stats() to authenticated;

-- =====================================================================
-- Sunrise update 25: drawing stories, forwarded messages, send later,
-- and your status (Online, Busy, Do not disturb)
-- =====================================================================
-- Run this ONCE in Supabase: SQL Editor -> New query -> paste -> Run.
-- It does NOT delete anything. (It's already part of supabase/setup.sql,
-- so new projects don't need it.) Running it twice is safe.
-- It needs update 24 first. (Also redeploy the send-notifications
-- function: it now tells you when you're @mentioned in a muted group,
-- and doesn't buzz anyone on Do not disturb. See docs/SETUP-ONLINE.md.)
--
-- - Stories: post a drawing your friends see for 24 hours (the circles at
--   the top of the Home page). Up to 10 a day.
-- - Forwarded messages: a message passed on from another chat says
--   "Forwarded".
-- - Send later: a message you write now that sends itself at a time you
--   pick (up to 7 days ahead). The database sends it, every minute.
-- - Your status: Online, Busy or Do not disturb (the dot on your picture).
--   Do not disturb: no alerts or ringing.
-- =====================================================================

-- ----- Stories -----
create table if not exists stories (
  id bigint generated always as identity primary key,
  author uuid not null default auth.uid() references profiles (id) on delete cascade,
  picture text not null check (picture ~ '^data:image/(webp|jpeg|png);base64,' and char_length(picture) <= 200000),
  created_at timestamptz not null default now()
);
create index if not exists stories_author on stories (author, created_at desc);
create table if not exists story_views (
  story bigint not null references stories (id) on delete cascade,
  viewer uuid not null default auth.uid() references profiles (id) on delete cascade,
  seen_at timestamptz not null default now(),
  primary key (story, viewer)
);
alter table stories enable row level security;
alter table story_views enable row level security;
drop policy if exists "see your own and friends' stories" on stories;
create policy "see your own and friends' stories" on stories
  for select to authenticated using (
    created_at > now() - interval '24 hours'
    and (author = auth.uid() or (are_friends(auth.uid(), author) and not is_blocked_between(auth.uid(), author)))
  );
drop policy if exists "post your own stories" on stories;
create policy "post your own stories" on stories
  for insert to authenticated with check (
    author = auth.uid() and may_post_to_feed()
    and (select count(*) from stories s where s.author = auth.uid() and s.created_at > now() - interval '1 day') < 10
  );
drop policy if exists "delete your own stories" on stories;
create policy "delete your own stories" on stories
  for delete to authenticated using (author = auth.uid());
revoke update on stories from anon, authenticated;
grant select, insert, delete on stories to authenticated;
-- (seen: through story_seen below; who saw yours: story_viewers)
revoke all on story_views from anon, authenticated;

-- Your friends' stories (and yours) from the last 24 hours, with whether you've seen each
create or replace function friend_stories()
returns table (id bigint, author uuid, picture text, created_at timestamptz, seen boolean)
language sql stable security definer set search_path = public as $$
  select s.id, s.author, s.picture, s.created_at,
    exists (select 1 from story_views v where v.story = s.id and v.viewer = auth.uid())
  from stories s
  where s.created_at > now() - interval '24 hours'
    and (s.author = auth.uid() or (are_friends(auth.uid(), s.author) and not is_blocked_between(auth.uid(), s.author)))
  order by s.author, s.created_at;
$$;
revoke execute on function friend_stories() from public, anon;
grant execute on function friend_stories() to authenticated;

create or replace function story_seen(s bigint) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from stories st where st.id = s and st.created_at > now() - interval '24 hours'
    and (st.author = auth.uid() or (are_friends(auth.uid(), st.author) and not is_blocked_between(auth.uid(), st.author)))) then
    return;
  end if;
  insert into story_views (story, viewer) values (s, auth.uid()) on conflict do nothing;
  -- (tidy: stories go after a day)
  delete from stories where created_at < now() - interval '2 days';
end $$;
revoke execute on function story_seen(bigint) from public, anon;
grant execute on function story_seen(bigint) to authenticated;

-- Who saw your story
create or replace function story_viewers(s bigint) returns table (viewer uuid, seen_at timestamptz)
language sql stable security definer set search_path = public as $$
  select v.viewer, v.seen_at from story_views v
  where v.story = s and exists (select 1 from stories st where st.id = s and st.author = auth.uid())
  order by v.seen_at desc;
$$;
revoke execute on function story_viewers(bigint) from public, anon;
grant execute on function story_viewers(bigint) to authenticated;

-- ----- Forwarded messages -----
alter table messages add column if not exists forwarded boolean not null default false;

-- ----- Send later -----
create table if not exists later_messages (
  id bigint generated always as identity primary key,
  sender uuid not null default auth.uid() references profiles (id) on delete cascade,
  chat_id uuid not null references chats (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  send_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists later_messages_due on later_messages (send_at);
alter table later_messages enable row level security;
drop policy if exists "see your own waiting messages" on later_messages;
create policy "see your own waiting messages" on later_messages
  for select to authenticated using (sender = auth.uid());
drop policy if exists "write a message for later" on later_messages;
create policy "write a message for later" on later_messages
  for insert to authenticated with check (
    sender = auth.uid() and can_post(chat_id)
    and send_at > now() and send_at < now() + interval '7 days'
    and (select count(*) from later_messages l where l.sender = auth.uid()) < 20
  );
drop policy if exists "cancel your own" on later_messages;
create policy "cancel your own" on later_messages
  for delete to authenticated using (sender = auth.uid());
revoke update on later_messages from anon, authenticated;
grant select, insert, delete on later_messages to authenticated;

-- Every minute: send the ones that are due (as their writer, if they can
-- still post in that chat; otherwise they're dropped)
create or replace function send_due_messages() returns integer
language plpgsql security definer set search_path = public as $$
declare
  m later_messages;
  sent integer := 0;
begin
  for m in select * from later_messages where send_at <= now() order by send_at limit 200 loop
    delete from later_messages where id = m.id;
    if exists (select 1 from chat_members where chat_id = m.chat_id and user_id = m.sender)
       and ((select is_group from chats where id = m.chat_id)
         or exists (select 1 from chat_members cm where cm.chat_id = m.chat_id and cm.user_id <> m.sender and are_friends(m.sender, cm.user_id)))
       and not is_restricted(m.sender) then
      insert into messages (chat_id, sender, body) values (m.chat_id, m.sender, m.body);
      sent := sent + 1;
    end if;
  end loop;
  return sent;
end $$;
revoke execute on function send_due_messages() from public, anon, authenticated;
create extension if not exists pg_cron;
select cron.unschedule(jobid) from cron.job where jobname = 'sunrise-send-later';
select cron.schedule('sunrise-send-later', '* * * * *', $$ select public.send_due_messages() $$);

-- ----- Your status: Online, Busy, Do not disturb -----
alter table profiles add column if not exists presence text not null default 'online'
  check (presence in ('online', 'busy', 'dnd'));
grant update (presence) on profiles to authenticated;
-- Your friends' statuses (only friends who show when they're online)
create or replace function friend_presence() returns table (id uuid, presence text)
language sql stable security definer set search_path = public as $$
  select p.id, p.presence from profiles p
  where p.id in (select friend_ids(auth.uid())) and p.show_online and p.presence <> 'online';
$$;
revoke execute on function friend_presence() from public, anon;
grant execute on function friend_presence() to authenticated;
-- Your own (for Me)
create or replace function my_presence() returns text
language sql stable security definer set search_path = public as $$
  select presence from profiles where id = auth.uid();
$$;
revoke execute on function my_presence() from public, anon;
grant execute on function my_presence() to authenticated;

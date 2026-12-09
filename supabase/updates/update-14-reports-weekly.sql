-- =====================================================================
-- Sunrise update 14: reporting, and the weekly challenge with voting
-- =====================================================================
-- Run this ONCE in Supabase: SQL Editor -> New query -> paste -> Run.
-- It does NOT delete anything. (It's already part of supabase/setup.sql,
-- so new projects don't need it.) Running it twice is safe.
-- Needs updates 1 to 13 first.
-- =====================================================================

-- ----- Reports -----
-- Anyone can report a message or a person. Nobody can read reports from
-- Sunrise (not even the person who sent one): only you, the admin, in
-- the Supabase dashboard (Table Editor -> reports).
-- Reports are kept for 3 days at most, then deleted (see below).
create table if not exists reports (
  id bigint generated always as identity primary key,
  reporter uuid default auth.uid() references profiles (id) on delete set null,
  reported_user uuid references profiles (id) on delete set null,
  chat_id uuid, -- (kept even if the chat is deleted)
  message_id bigint,
  -- a copy of the message as it was, in case it's unsent or deleted
  message_text text check (char_length(message_text) <= 2000),
  message_file text,
  reason text not null check (reason in ('bullying', 'inappropriate', 'spam', 'pretending', 'other')),
  details text not null default '' check (char_length(details) <= 500),
  created_at timestamptz not null default now(),
  -- for you: tick it when you've dealt with it
  handled boolean not null default false
);
create index if not exists reports_reporter on reports (reporter, created_at desc);
alter table reports enable row level security;
-- (no policies: nobody can read, add, change or delete them directly.
-- Reporting goes through report() below.)
revoke all on reports from anon, authenticated;

-- Every hour, delete reports older than 3 days (pg_cron, like the
-- 7-day messages in update 1)
create extension if not exists pg_cron;
select cron.unschedule(jobid) from cron.job where jobname = 'sunrise-delete-old-reports';
select cron.schedule(
  'sunrise-delete-old-reports',
  '15 * * * *', -- a quarter past every hour
  $$ delete from public.reports where created_at < now() - interval '3 days' $$
);

-- Report a person (and maybe one of their messages)
create or replace function report(person uuid, message bigint, why text, more text)
returns void
language plpgsql security definer set search_path = public as $$
declare
  m record;
begin
  if auth.uid() is null then
    raise exception 'Not logged in.';
  end if;
  if person is null or person = auth.uid() then
    raise exception 'Pick someone to report.';
  end if;
  if why not in ('bullying', 'inappropriate', 'spam', 'pretending', 'other') then
    raise exception 'Pick a reason.';
  end if;
  -- (old reports go now too, in case the hourly job hasn't run yet)
  delete from reports where created_at < now() - interval '3 days';
  -- Up to 10 reports a day (so it can't be used to spam you, the admin)
  if (select count(*) from reports
      where reporter = auth.uid() and created_at > now() - interval '1 day') >= 10 then
    raise exception 'You''ve sent a lot of reports today. Thank you! Try again tomorrow.';
  end if;
  if message is not null then
    -- Only a message you can see (in a chat you're in), from that person
    select msg.id, msg.chat_id, msg.body, msg.file_path, msg.sender into m
    from messages msg where msg.id = message;
    if not found or not is_chat_member(m.chat_id) or m.sender <> person then
      raise exception 'You can only report messages in your own chats.';
    end if;
    -- The same message once is enough
    if exists (select 1 from reports where reporter = auth.uid() and message_id = message) then
      raise exception 'You''ve already reported that message. Thank you!';
    end if;
    insert into reports (reported_user, chat_id, message_id, message_text, message_file, reason, details)
    values (person, m.chat_id, m.id, left(m.body, 2000), m.file_path, why, left(coalesce(more, ''), 500));
  else
    if not exists (select 1 from profiles where id = person) then
      raise exception 'Pick someone to report.';
    end if;
    insert into reports (reported_user, reason, details)
    values (person, why, left(coalesce(more, ''), 500));
  end if;
end $$;
revoke execute on function report(uuid, bigint, text, text) from public, anon;
grant execute on function report(uuid, bigint, text, text) to authenticated;

-- ----- The weekly challenge -----
-- Each week (Monday to Sunday, UTC) has a prompt. Post one drawing (a small
-- picture of it), and vote for your favourite of your friends' ones.
-- Only you and your friends see your entry. This week's and last week's
-- are kept; older ones are deleted.
create or replace function this_week() returns date
language sql stable as $$
  select date_trunc('week', now() at time zone 'utc')::date;
$$;

create table if not exists challenge_entries (
  id bigint generated always as identity primary key,
  week date not null default this_week(),
  author uuid not null default auth.uid() references profiles (id) on delete cascade,
  title text not null default '' check (char_length(title) <= 60),
  -- a small picture (WebP or JPG, about 480 pixels wide)
  picture text not null check (char_length(picture) <= 80000 and picture ~ '^data:image/(webp|jpeg|png);base64,'),
  created_at timestamptz not null default now(),
  unique (week, author)
);
alter table challenge_entries enable row level security;
drop policy if exists "see your own and your friends' entries" on challenge_entries;
create policy "see your own and your friends' entries" on challenge_entries
  for select to authenticated using (author = auth.uid() or are_friends(auth.uid(), author));
drop policy if exists "take your own entry out" on challenge_entries;
create policy "take your own entry out" on challenge_entries
  for delete to authenticated using (author = auth.uid() and week = this_week());
revoke insert, update on challenge_entries from anon, authenticated;

create table if not exists challenge_votes (
  week date not null,
  voter uuid not null references profiles (id) on delete cascade,
  entry_id bigint not null references challenge_entries (id) on delete cascade,
  primary key (week, voter) -- one vote a week: your favourite
);
create index if not exists challenge_votes_entry on challenge_votes (entry_id);
alter table challenge_votes enable row level security;
drop policy if exists "see your own vote" on challenge_votes;
create policy "see your own vote" on challenge_votes
  for select to authenticated using (voter = auth.uid());
revoke insert, update, delete on challenge_votes from anon, authenticated;

-- Post (or change) your entry for this week
create or replace function enter_challenge(entry_title text, entry_picture text)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then
    raise exception 'Not logged in.';
  end if;
  if entry_picture is null or char_length(entry_picture) > 80000
     or entry_picture !~ '^data:image/(webp|jpeg|png);base64,' then
    raise exception 'Sorry, that picture can''t be posted.';
  end if;
  insert into challenge_entries (week, author, title, picture)
  values (this_week(), auth.uid(), left(coalesce(entry_title, ''), 60), entry_picture)
  on conflict (week, author) do update
    set title = excluded.title, picture = excluded.picture, created_at = now();
  -- Tidy: only this week and last week are kept
  delete from challenge_entries where week < this_week() - 7;
  delete from challenge_votes where week < this_week() - 7;
end $$;
revoke execute on function enter_challenge(text, text) from public, anon;
grant execute on function enter_challenge(text, text) to authenticated;

-- Vote for a friend's entry this week (voting again moves your vote;
-- entry = null takes your vote back)
create or replace function vote_for(entry bigint)
returns void
language plpgsql security definer set search_path = public as $$
declare
  e record;
begin
  if auth.uid() is null then
    raise exception 'Not logged in.';
  end if;
  if entry is null then
    delete from challenge_votes where week = this_week() and voter = auth.uid();
    return;
  end if;
  select ce.id, ce.week, ce.author into e from challenge_entries ce where ce.id = entry;
  if not found or e.week <> this_week() then
    raise exception 'You can only vote for this week''s drawings.';
  end if;
  if e.author = auth.uid() then
    raise exception 'You can''t vote for your own drawing!';
  end if;
  if not are_friends(auth.uid(), e.author) then
    raise exception 'You can only vote for your friends'' drawings.';
  end if;
  insert into challenge_votes (week, voter, entry_id) values (this_week(), auth.uid(), entry)
  on conflict (week, voter) do update set entry_id = excluded.entry_id;
end $$;
revoke execute on function vote_for(bigint) from public, anon;
grant execute on function vote_for(bigint) to authenticated;

-- The entries you can see for a week (this week, or last week), with
-- their votes. (The number of votes counts everyone's, but you only find
-- out who you voted for)
create or replace function challenge_board(which_week date)
returns table (id bigint, week date, author uuid, title text, picture text, votes bigint, my_vote boolean, mine boolean)
language sql stable security definer set search_path = public as $$
  select ce.id, ce.week, ce.author, ce.title, ce.picture,
    (select count(*) from challenge_votes v where v.entry_id = ce.id),
    exists (select 1 from challenge_votes v where v.entry_id = ce.id and v.voter = auth.uid()),
    ce.author = auth.uid()
  from challenge_entries ce
  where ce.week = coalesce(which_week, this_week())
    and ce.week >= this_week() - 7
    and (ce.author = auth.uid() or are_friends(auth.uid(), ce.author))
  order by ce.created_at;
$$;
revoke execute on function challenge_board(date) from public, anon;
grant execute on function challenge_board(date) to authenticated;

-- =====================================================================
-- Sunrise update 15: automatic safety blocks, and alerts for the admin
-- =====================================================================
-- Run this ONCE in Supabase: SQL Editor -> New query -> paste -> Run.
-- It does NOT delete anything. (It's already part of supabase/setup.sql,
-- so new projects don't need it.) Running it twice is safe.
-- Needs update 14 first.
--
-- How it works:
--   * The admin is the first account ever made on Sunrise.
--   * When 5 different people report the same person, that person can't
--     send messages, friend requests or calls for 7 days. (Drawing,
--     playing on their own and reading messages still work.)
--   * If 5 people report them again after that, they're blocked until the
--     admin unblocks them.
--   * Each time, the admin gets an alert in Sunrise (Account -> Safety),
--     with the reasons and copies of the reported messages.
--   * The admin can't be blocked this way (so nobody can gang up on them).
-- =====================================================================

-- ----- The admin: the first account made on Sunrise -----
create or replace function admin_id() returns uuid
language sql stable security definer set search_path = public as $$
  select id from profiles order by created_at, id limit 1;
$$;
revoke execute on function admin_id() from public, anon, authenticated;

create or replace function am_i_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and auth.uid() = admin_id();
$$;
revoke execute on function am_i_admin() from public, anon;
grant execute on function am_i_admin() to authenticated;

-- ----- Who's blocked from messaging -----
create table if not exists restrictions (
  user_id uuid primary key references profiles (id) on delete cascade,
  until timestamptz, -- when they can message again (null = when the admin unblocks them)
  times integer not null default 1, -- how many times they've been blocked
  since timestamptz not null default now()
);
alter table restrictions enable row level security;
drop policy if exists "see your own block, or all of them (admin)" on restrictions;
create policy "see your own block, or all of them (admin)" on restrictions
  for select to authenticated using (user_id = auth.uid() or am_i_admin());
revoke insert, update, delete on restrictions from anon, authenticated;

-- ----- Alerts for the admin -----
create table if not exists admin_alerts (
  id bigint generated always as identity primary key,
  user_id uuid references profiles (id) on delete cascade, -- who was blocked
  times integer not null,
  until timestamptz,
  -- a copy of the reports (reports themselves go after 3 days)
  reports jsonb not null default '[]',
  seen boolean not null default false,
  created_at timestamptz not null default now()
);
alter table admin_alerts enable row level security;
drop policy if exists "only the admin sees alerts" on admin_alerts;
create policy "only the admin sees alerts" on admin_alerts
  for select to authenticated using (am_i_admin());
revoke insert, update, delete on admin_alerts from anon, authenticated;

-- Is this person blocked from messaging right now?
create or replace function is_restricted(person uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from restrictions where user_id = person and (until is null or until > now()));
$$;
revoke execute on function is_restricted(uuid) from public, anon, authenticated;

-- Say no if they're blocked (used by the triggers below)
create or replace function stop_if_restricted(person uuid) returns void
language plpgsql stable security definer set search_path = public as $$
declare
  r restrictions;
begin
  select * into r from restrictions where user_id = person and (until is null or until > now());
  if found then
    if r.until is null then
      raise exception 'You can''t send messages: several people reported you. The person who runs Sunrise can let you again.';
    else
      raise exception 'You can''t send messages until %: several people reported you.', to_char(r.until at time zone 'utc', 'FMDD Mon YYYY');
    end if;
  end if;
end $$;
revoke execute on function stop_if_restricted(uuid) from public, anon, authenticated;

create or replace function restricted_messages() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform stop_if_restricted(new.sender);
  return new;
end $$;
revoke execute on function restricted_messages() from public, anon, authenticated;
drop trigger if exists messages_stop_restricted on messages;
create trigger messages_stop_restricted
  before insert on messages
  for each row execute function restricted_messages();

create or replace function restricted_friend_requests() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform stop_if_restricted(new.requester);
  return new;
end $$;
revoke execute on function restricted_friend_requests() from public, anon, authenticated;
drop trigger if exists friendships_stop_restricted on friendships;
create trigger friendships_stop_restricted
  before insert on friendships
  for each row execute function restricted_friend_requests();

create or replace function restricted_calls() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.kind = 'ring' then perform stop_if_restricted(new.sender); end if;
  return new;
end $$;
revoke execute on function restricted_calls() from public, anon, authenticated;
drop trigger if exists call_signals_stop_restricted on call_signals;
create trigger call_signals_stop_restricted
  before insert on call_signals
  for each row execute function restricted_calls();

-- ----- After each report: 5 different people? Block, and tell the admin -----
create or replace function check_reports() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  r restrictions;
  people integer;
  times_now integer;
  until_now timestamptz;
  copies jsonb;
begin
  if new.reported_user is null or new.reported_user = admin_id() then return null; end if;
  select * into r from restrictions where user_id = new.reported_user;
  -- Already blocked: nothing more to do
  if found and (r.until is null or r.until > now()) then return null; end if;
  -- Different people who reported them since their last block ended
  select count(distinct reporter) into people
  from reports
  where reported_user = new.reported_user and reporter is not null
    and (r.user_id is null or created_at > r.until);
  if people < 5 then return null; end if;
  times_now := coalesce(r.times, 0) + 1;
  -- The first time: 7 days. After that: until the admin unblocks them
  until_now := case when times_now = 1 then now() + interval '7 days' else null end;
  insert into restrictions (user_id, until, times, since)
  values (new.reported_user, until_now, times_now, now())
  on conflict (user_id) do update set until = excluded.until, times = excluded.times, since = excluded.since;
  select coalesce(jsonb_agg(jsonb_build_object(
      'by', (select p.display_name from profiles p where p.id = rp.reporter),
      'reason', rp.reason, 'details', rp.details,
      'message', rp.message_text, 'file', rp.message_file is not null,
      'at', rp.created_at) order by rp.created_at), '[]')
    into copies
  from reports rp
  where rp.reported_user = new.reported_user
    and (r.user_id is null or rp.created_at > r.until);
  insert into admin_alerts (user_id, times, until, reports) values (new.reported_user, times_now, until_now, copies);
  return null;
end $$;
revoke execute on function check_reports() from public, anon, authenticated;
drop trigger if exists reports_check on reports;
create trigger reports_check
  after insert on reports
  for each row execute function check_reports();

-- ----- What the admin can do -----
-- Let someone message again now (they still count as blocked before:
-- if 5 people report them again, it's until you unblock them)
create or replace function admin_unblock(person uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not am_i_admin() then raise exception 'Only the admin can do that.'; end if;
  update restrictions set until = now() where user_id = person and (until is null or until > now());
end $$;
revoke execute on function admin_unblock(uuid) from public, anon;
grant execute on function admin_unblock(uuid) to authenticated;

-- Mark the alerts as seen (so the pop-up doesn't show them again)
create or replace function admin_alerts_seen() returns void
language plpgsql security definer set search_path = public as $$
begin
  if not am_i_admin() then raise exception 'Only the admin can do that.'; end if;
  update admin_alerts set seen = true where not seen;
end $$;
revoke execute on function admin_alerts_seen() from public, anon;
grant execute on function admin_alerts_seen() to authenticated;

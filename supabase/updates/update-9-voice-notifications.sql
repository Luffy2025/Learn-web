-- =====================================================================
-- Sunrise update 9: voice messages, and notifications
-- =====================================================================
-- Run this ONCE in Supabase: SQL Editor -> New query -> paste -> Run.
-- It does NOT delete anything. (It's already part of supabase/setup.sql,
-- so new projects don't need it.) Running it twice is safe.
-- Needs update 8 first.
-- =====================================================================

-- ----- Voice messages: a chat file can be "audio" too -----
alter table messages drop constraint if exists messages_file_kind_check;
alter table messages add constraint messages_file_kind_check
  check (file_kind in ('image', 'video', 'audio'));

-- The chat-files storage accepts voice recordings too
update storage.buckets set allowed_mime_types = array[
  'image/jpeg', 'image/png', 'image/gif', 'image/webp',
  'video/mp4', 'video/webm', 'video/quicktime',
  'audio/webm', 'audio/ogg', 'audio/mp4', 'audio/mpeg', 'audio/aac', 'audio/x-m4a'
] where id = 'chat-files';

-- The checks when a message is sent (the same as before, plus: voice
-- messages can be up to 2 MB, which is about 2 minutes)
create or replace function slow_down_messages() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  size bigint;
  owner text;
begin
  -- Stop spamming: at most 10 messages in 10 seconds
  if (select count(*) from messages
      where sender = new.sender and created_at > now() - interval '10 seconds') >= 10 then
    raise exception 'Too many messages. Wait a few seconds.';
  end if;
  new.created_at = now(); -- the server's clock, not the device's

  if new.file_path is not null then
    -- The real size of the uploaded file (not what the device says)
    select (o.metadata ->> 'size')::bigint, o.owner_id into size, owner
    from storage.objects o
    where o.bucket_id = 'chat-files' and o.name = new.file_path;
    if size is null or owner is distinct from new.sender::text then
      raise exception 'Upload the photo or video first.';
    end if;
    if new.file_kind = 'image' and size > 1048576 then
      raise exception 'Photos can be up to 1 MB.';
    end if;
    if new.file_kind = 'audio' and size > 2097152 then
      raise exception 'Voice messages can be up to 2 MB (about 2 minutes).';
    end if;
    if size > 5242880 then
      raise exception 'Videos can be up to 5 MB.';
    end if;
    -- At most 50 MB of photos, videos and voice messages in any 7 days
    if (select coalesce(sum(file_size), 0) from messages
        where sender = new.sender and created_at > now() - interval '7 days') + size
       > 52428800 then
      raise exception 'You can send up to 50 MB of photos and videos a week. Try again in a few days.';
    end if;
    new.file_size = size;
  end if;
  return new;
end $$;
revoke execute on function slow_down_messages() from public, anon, authenticated;

-- ----- Notifications: which devices want a "new message" alert -----
-- When you turn on notifications, your browser makes a private address
-- (an "endpoint") the server can send alerts to. Only you can see or
-- change your own. The "send-notifications" Edge Function reads them
-- (it has its own key, kept on the server) to send the alerts.
create table if not exists push_subscriptions (
  endpoint text primary key check (endpoint like 'https://%' and length(endpoint) < 1000),
  user_id uuid not null default auth.uid() references profiles (id) on delete cascade,
  p256dh text not null check (length(p256dh) < 200),
  auth text not null check (length(auth) < 100),
  created_at timestamptz not null default now()
);
create index if not exists push_subscriptions_user on push_subscriptions (user_id);
alter table push_subscriptions enable row level security;
drop policy if exists "see your own devices" on push_subscriptions;
create policy "see your own devices" on push_subscriptions
  for select to authenticated using (user_id = auth.uid());
drop policy if exists "add your own device" on push_subscriptions;
drop policy if exists "remove your own device" on push_subscriptions;
create policy "remove your own device" on push_subscriptions
  for delete to authenticated using (user_id = auth.uid());
revoke insert, update on push_subscriptions from authenticated, anon;

-- Turn on notifications for this device. (A device's address is secret:
-- only that browser knows it. So if someone else used to log in on this
-- device, it now belongs to whoever is logged in.)
create or replace function save_push_device(device text, key text, secret text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Log in first.'; end if;
  delete from push_subscriptions where endpoint = device;
  -- Up to 5 devices each: a 6th replaces the one turned on longest ago
  delete from push_subscriptions where endpoint in (
    select endpoint from push_subscriptions where user_id = auth.uid()
    order by created_at desc offset 4
  );
  insert into push_subscriptions (endpoint, user_id, p256dh, auth)
  values (device, auth.uid(), key, secret);
end $$;
revoke execute on function save_push_device(text, text, text) from public, anon;
grant execute on function save_push_device(text, text, text) to authenticated;

-- At most 5 devices each (a safety net: save_push_device keeps to it)
create or replace function limit_push_devices() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from push_subscriptions where user_id = new.user_id) >= 5 then
    raise exception 'Notifications are on for 5 devices already. Turn them off on one first.';
  end if;
  return new;
end $$;
revoke execute on function limit_push_devices() from public, anon, authenticated;
drop trigger if exists push_subscriptions_limit on push_subscriptions;
create trigger push_subscriptions_limit
  before insert on push_subscriptions
  for each row execute function limit_push_devices();

-- =====================================================================
-- Sunrise online database setup
-- =====================================================================
-- Run this in your Supabase project:
--   Supabase dashboard -> SQL Editor -> New query -> paste all of this -> Run
-- (Running it again is safe: it starts by removing the old Sunrise tables.
--  WARNING: that also deletes every drawing, friend and message in them.
--  Accounts (logins) are kept, but their usernames are lost, so after
--  running it again, delete the old accounts in Authentication -> Users.)
--
-- How the safety works:
--   * Logins (passwords) are handled by Supabase Auth. Passwords are stored
--     scrambled (bcrypt) on Supabase's side.
--   * Every table has "Row Level Security" (RLS) turned on. That means the
--     database itself checks every read and write against the rules
--     ("policies") below, using the logged-in person's id (auth.uid()).
--     Even someone who changes Sunrise's code in their browser can only do
--     what these rules allow.
--   * Things that touch more than one person (making a chat, adding a friend,
--     sharing a drawing) go through functions below that check the rules first.
--   * Chat photos and videos are kept in a private storage "bucket". Only the
--     people in a chat can see its files.
--   * Live drawing together uses private channels: only people the drawing is
--     shared with can join.
-- =====================================================================

-- ----- Start fresh -----
drop trigger if exists on_auth_user_created on auth.users;
drop policy if exists "chat members see chat files" on storage.objects;
drop policy if exists "chat members add chat files" on storage.objects;
drop policy if exists "delete chat files" on storage.objects;
drop policy if exists "drawing editors can listen" on realtime.messages;
drop policy if exists "drawing editors can send" on realtime.messages;
drop policy if exists "world visitors can listen" on realtime.messages;
drop policy if exists "world visitors can send" on realtime.messages;
drop table if exists farm_pace cascade;
drop table if exists farm_requests cascade;
drop table if exists farm_claims cascade;
drop table if exists farm_totals cascade;
drop table if exists farm_counts cascade;
drop table if exists farm_ledger cascade;
drop table if exists farm_wallet cascade;
drop table if exists farm_items cascade;
drop table if exists farm_plots cascade;
drop table if exists farm_farms cascade;
drop table if exists farm_main_tasks cascade;
drop table if exists farm_land cascade;
drop table if exists farm_levels cascade;
drop table if exists farm_crops cascade;
drop table if exists garden_pace cascade;
drop table if exists garden_requests cascade;
drop table if exists garden_claims cascade;
drop table if exists garden_picks cascade;
drop table if exists garden_basket cascade;
drop table if exists garden_plants cascade;
drop table if exists garden_kinds cascade;
drop table if exists world_members cascade;
drop table if exists custom_models cascade;
drop table if exists quest_claims cascade;
drop table if exists quests cascade;
drop table if exists inventory cascade;
drop table if exists shop_items cascade;
drop table if exists coin_ledger cascade;
drop table if exists world_chunks cascade;
drop table if exists worlds cascade;
drop table if exists maker_plays cascade;
drop table if exists maker_comments cascade;
drop table if exists maker_hearts cascade;
drop table if exists maker_shared cascade;
drop table if exists later_messages cascade;
drop table if exists story_views cascade;
drop table if exists stories cascade;
drop table if exists usage_days cascade;
drop table if exists family_rules cascade;
drop table if exists family_codes cascade;
drop table if exists family_links cascade;
drop table if exists my_stickers cascade;
drop table if exists close_friends cascade;
drop table if exists drawing_requests cascade;
drop table if exists comic_panels cascade;
drop table if exists comics cascade;
drop table if exists blocked_words cascade;
drop table if exists poll_votes cascade;
drop table if exists polls cascade;
drop table if exists contest_votes cascade;
drop table if exists contest_entries cascade;
drop table if exists contest_people cascade;
drop table if exists contests cascade;
drop table if exists warnings cascade;
drop table if exists feed_likes cascade;
drop table if exists feed_comments cascade;
drop table if exists feed_posts cascade;
drop table if exists game_results cascade;
drop table if exists art_likes cascade;
drop table if exists game_stats cascade;
drop table if exists profile_art cascade;
drop table if exists user_settings cascade;
drop table if exists admin_alerts cascade;
drop table if exists restrictions cascade;
drop table if exists reports cascade;
drop table if exists challenge_votes cascade;
drop table if exists challenge_entries cascade;
drop table if exists call_signals cascade;
drop table if exists drawing_days cascade;
drop table if exists badges cascade;
drop table if exists push_subscriptions cascade;
drop table if exists message_reactions cascade;
drop table if exists drawing_folders cascade;
drop table if exists file_receipts cascade;
drop table if exists messages cascade;
drop table if exists chat_members cascade;
drop table if exists chats cascade;
drop table if exists friendships cascade;
drop table if exists blocks cascade;
drop table if exists nicknames cascade;
drop table if exists drawing_comments cascade;
drop table if exists drawing_versions cascade;
drop table if exists drawing_members cascade;
drop table if exists drawings cascade;
drop table if exists profiles cascade;
drop function if exists handle_new_user cascade;
drop function if exists set_chat_description cascade;
drop function if exists tidy_call_signals cascade;
drop function if exists bin_drawing cascade;
drop function if exists restore_drawing cascade;
drop function if exists can_see_post cascade;
drop function if exists may_post_to_feed cascade;
drop function if exists tidy_feed cascade;
drop function if exists like_post cascade;
drop function if exists friend_feed cascade;
drop function if exists friend_leaderboard cascade;
drop function if exists friend_challenge_streaks cascade;
drop function if exists profile_card cascade;
drop function if exists friend_statuses cascade;
drop function if exists like_art cascade;
drop function if exists count_game cascade;
drop function if exists set_show_online cascade;
drop function if exists i_can_see_profile cascade;
drop function if exists can_add_me cascade;
drop function if exists can_see_profile cascade;
drop function if exists friends_of_friends cascade;
drop function if exists friend_ids cascade;
drop function if exists i_drew_today cascade;
drop function if exists count_sent_message cascade;
drop function if exists my_fun_stats cascade;
drop function if exists drawing_of_file cascade;
drop function if exists drawing_files_size cascade;
drop function if exists owner_files_size cascade;
drop function if exists drawing_has_room cascade;
drop function if exists report cascade;
drop function if exists admin_id cascade;
drop function if exists am_i_admin cascade;
drop function if exists is_restricted cascade;
drop function if exists stop_if_restricted cascade;
drop function if exists restricted_messages cascade;
drop function if exists restricted_friend_requests cascade;
drop function if exists restricted_calls cascade;
drop function if exists check_reports cascade;
drop function if exists admin_unblock cascade;
drop function if exists admin_alerts_seen cascade;
drop function if exists enter_challenge cascade;
drop function if exists vote_for cascade;
drop function if exists challenge_board cascade;
drop function if exists this_week cascade;
drop function if exists my_drawing_space cascade;
drop function if exists save_push_device cascade;
drop function if exists limit_push_devices cascade;
drop function if exists my_palettes cascade;
drop function if exists save_palettes cascade;
drop function if exists reply_in_same_chat cascade;
drop function if exists message_is_mine_to_see cascade;
drop function if exists username_available cascade;
drop function if exists are_friends cascade;
drop function if exists is_blocked_between cascade;
drop function if exists is_chat_member cascade;
drop function if exists can_post cascade;
drop function if exists can_clear_chat cascade;
drop function if exists chat_of_file cascade;
drop function if exists send_friend_request cascade;
drop function if exists my_friends cascade;
drop function if exists block_user cascade;
drop function if exists my_blocked cascade;
drop function if exists start_direct_chat cascade;
drop function if exists create_group_chat cascade;
drop function if exists add_to_group cascade;
drop function if exists leave_group cascade;
drop function if exists delete_chat cascade;
drop function if exists my_chats cascade;
drop function if exists mark_read cascade;
drop function if exists can_edit_drawing cascade;
drop function if exists drawing_of_topic cascade;
drop function if exists share_drawing cascade;
drop function if exists answer_share cascade;
drop function if exists my_inbox cascade;
drop function if exists delete_my_account cascade;
drop function if exists set_updated_at cascade;
drop function if exists slow_down_messages cascade;
drop function if exists file_delivered cascade;
drop function if exists file_received cascade;
drop function if exists pending_uploads cascade;
drop function if exists limit_drawings cascade;
drop function if exists mark_delivered cascade;
drop function if exists set_muted cascade;
drop function if exists edit_message cascade;
drop function if exists chat_of_topic cascade;
drop function if exists i_am_online cascade;
drop function if exists i_am_offline cascade;
drop function if exists friend_online cascade;
drop function if exists limit_chats cascade;
drop function if exists limit_comments cascade;
drop function if exists version_not_too_soon cascade;
drop function if exists keep_ten_versions cascade;
drop policy if exists "live channel listeners" on realtime.messages;
drop policy if exists "live channel senders" on realtime.messages;

-- =====================================================================
-- Profiles: the public part of an account (username, name and picture).
-- Emails stay private inside Supabase Auth and are NOT in here.
-- =====================================================================
create table profiles (
  id uuid primary key references auth.users on delete cascade,
  -- lowercase, so "Sam" and "sam" are the same account
  username text not null unique check (username ~ '^[a-z0-9_-]{3,20}$'),
  -- how it was typed, like "Sam_W"
  display_name text not null check (char_length(display_name) between 1 and 30),
  -- profile picture: a small picture written as text ("data:image/...")
  avatar text check (
    avatar is null or (avatar like 'data:image/%' and octet_length(avatar) < 100000)
  ),
  created_at timestamptz not null default now()
);
alter table profiles enable row level security;

-- Anyone logged in can see usernames and pictures (needed to add friends)
create policy "logged in people can see profiles" on profiles
  for select to authenticated using (true);
-- You can only change your own name and picture. Usernames can't change.
create policy "change your own profile" on profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
revoke update on profiles from authenticated, anon;
grant update (display_name, avatar) on profiles to authenticated;

-- When someone signs up, make their profile from the username they picked
create function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, username, display_name)
  values (
    new.id,
    lower(new.raw_user_meta_data ->> 'username'),
    left(coalesce(new.raw_user_meta_data ->> 'username', 'user'), 30)
  );
  return new;
end $$;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- Is a username free? (Asked before signing up, so we can say "taken")
create function username_available(name text) returns boolean
language sql stable security definer set search_path = public as $$
  select not exists (select 1 from profiles where username = lower(name));
$$;
grant execute on function username_available(text) to anon, authenticated;

-- =====================================================================
-- Drawings: the owner, and anyone they've shared it with (who said yes),
-- can see and change it. Only the owner can delete it.
-- =====================================================================
create table drawings (
  id uuid primary key,
  owner uuid not null default auth.uid() references profiles (id) on delete cascade,
  title text not null default 'Untitled drawing' check (char_length(title) between 1 and 60),
  state jsonb not null,               -- the drawing and its items (like an Undo snapshot)
  pictures jsonb not null default '{}', -- its photos and stickers
  thumbnail text,                     -- the small picture for the home page
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- about 30 MB at most per drawing, so one drawing can't fill the database
  check (pg_column_size(state) + pg_column_size(pictures) < 30000000)
);
create index drawings_owner on drawings (owner, updated_at desc);
alter table drawings enable row level security;

-- Who a drawing is shared with. "pending" until they say yes in their inbox
create table drawing_members (
  drawing_id uuid not null references drawings (id) on delete cascade,
  user_id uuid not null references profiles (id) on delete cascade,
  invited_by uuid references profiles (id) on delete set null,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  primary key (drawing_id, user_id)
);
create index drawing_members_user on drawing_members (user_id);
alter table drawing_members enable row level security;

-- Can you see and change this drawing? (You own it, or said yes to sharing)
create function can_edit_drawing(drawing uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from drawings where id = drawing and owner = auth.uid())
    or exists (
      select 1 from drawing_members
      where drawing_id = drawing and user_id = auth.uid() and status = 'accepted'
    );
$$;

create policy "see drawings you can edit" on drawings
  for select to authenticated using (can_edit_drawing(id));
create policy "add your own drawings" on drawings
  for insert to authenticated with check (owner = auth.uid());
create policy "change drawings you can edit" on drawings
  for update to authenticated using (can_edit_drawing(id)) with check (can_edit_drawing(id));
-- Only these parts can be changed (not the owner or the id)
revoke update on drawings from authenticated, anon;
grant update (title, state, pictures, thumbnail) on drawings to authenticated;
create policy "only the owner deletes" on drawings
  for delete to authenticated using (owner = auth.uid());

-- Sharing: you see your own invites, and who else is in drawings you can edit
create policy "see sharing" on drawing_members
  for select to authenticated using (user_id = auth.uid() or can_edit_drawing(drawing_id));
-- Leave a shared drawing, or (owner) stop sharing with someone
create policy "leave or remove" on drawing_members
  for delete to authenticated using (
    user_id = auth.uid()
    or exists (select 1 from drawings where id = drawing_id and owner = auth.uid())
  );
-- (Inviting and answering go through share_drawing and answer_share below)

-- The server's clock sets "updated_at", not the device's
create function set_updated_at() returns trigger
language plpgsql set search_path = public as $$
begin
  new.updated_at = now();
  new.created_at = old.created_at;
  return new;
end $$;
create trigger drawings_updated
  before update on drawings
  for each row execute function set_updated_at();

-- =====================================================================
-- Friends: a request from one person to another. "pending" until the
-- other person accepts it.
-- =====================================================================
create table friendships (
  requester uuid not null references profiles (id) on delete cascade,
  addressee uuid not null references profiles (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  primary key (requester, addressee),
  check (requester <> addressee)
);
-- Only one friendship between two people, whoever asked first
create unique index friendships_pair on friendships
  (least(requester, addressee), greatest(requester, addressee));
alter table friendships enable row level security;

-- You can only see friendships you're part of
create policy "see your friendships" on friendships
  for select to authenticated using (auth.uid() in (requester, addressee));
-- Only the person who was asked can accept
create policy "accept requests sent to you" on friendships
  for update to authenticated
  using (addressee = auth.uid())
  with check (addressee = auth.uid() and status = 'accepted');
revoke update on friendships from authenticated, anon;
grant update (status) on friendships to authenticated;
-- Either person can end it (decline, cancel or unfriend)
create policy "end your friendships" on friendships
  for delete to authenticated using (auth.uid() in (requester, addressee));
-- (No insert rule: requests are sent with send_friend_request below)

-- Blocking: the blocked person can't send you friend requests, and
-- blocking ends your friendship (so they can't message you either).
-- Nobody is told they were blocked.
create table blocks (
  blocker uuid not null references profiles (id) on delete cascade,
  blocked uuid not null references profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker, blocked),
  check (blocker <> blocked)
);
alter table blocks enable row level security;
create policy "see who you blocked" on blocks
  for select to authenticated using (blocker = auth.uid());
create policy "unblock" on blocks
  for delete to authenticated using (blocker = auth.uid());

-- Nicknames: your own private name for someone. Only you see it.
create table nicknames (
  owner uuid not null default auth.uid() references profiles (id) on delete cascade,
  target uuid not null references profiles (id) on delete cascade,
  nickname text not null check (char_length(nickname) between 1 and 30),
  primary key (owner, target)
);
alter table nicknames enable row level security;
create policy "your own nicknames" on nicknames
  for all to authenticated using (owner = auth.uid()) with check (owner = auth.uid());

create function are_friends(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from friendships
    where status = 'accepted'
      and ((requester = a and addressee = b) or (requester = b and addressee = a))
  );
$$;

create function is_blocked_between(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from blocks
    where (blocker = a and blocked = b) or (blocker = b and blocked = a)
  );
$$;

-- Send a friend request by username. Gives back what happened:
--   'sent', 'accepted' (they had already asked you), 'already',
--   'not-found', 'yourself', 'blocked' (you blocked them) or 'too-many'
create function send_friend_request(name text) returns text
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

  -- Stop spamming: at most 30 requests an hour
  if (select count(*) from friendships
      where requester = me and created_at > now() - interval '1 hour') >= 30 then
    return 'too-many';
  end if;

  insert into friendships (requester, addressee) values (me, them);
  return 'sent';
end $$;

-- Your friends and requests:
--   state = 'friends', 'incoming' (they asked you) or 'outgoing' (you asked them)
create function my_friends()
returns table (id uuid, username text, display_name text, state text)
language sql stable security definer set search_path = public as $$
  select p.id, p.username, p.display_name,
    case
      when f.status = 'accepted' then 'friends'
      when f.addressee = auth.uid() then 'incoming'
      else 'outgoing'
    end
  from friendships f
  join profiles p
    on p.id = case when f.requester = auth.uid() then f.addressee else f.requester end
  where auth.uid() in (f.requester, f.addressee)
  order by p.username;
$$;

-- Block someone (this also ends your friendship)
create function block_user(person uuid) returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Not logged in'; end if;
  if person = me then raise exception 'You can''t block yourself.'; end if;
  insert into blocks (blocker, blocked) values (me, person) on conflict do nothing;
  delete from friendships
  where (requester = me and addressee = person) or (requester = person and addressee = me);
end $$;

-- The people you blocked
create function my_blocked()
returns table (id uuid, username text, display_name text)
language sql stable security definer set search_path = public as $$
  select p.id, p.username, p.display_name
  from blocks b join profiles p on p.id = b.blocked
  where b.blocker = auth.uid()
  order by p.username;
$$;

-- =====================================================================
-- Chats: a 1-to-1 chat or a group. Only members can see a chat and its
-- messages. Only friends can be put in a chat.
-- =====================================================================
create table chats (
  id uuid primary key default gen_random_uuid(),
  is_group boolean not null default false,
  name text check (char_length(name) <= 40),
  -- set null: a group carries on if the person who made it deletes their account
  created_by uuid references profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
alter table chats enable row level security;

create table chat_members (
  chat_id uuid not null references chats (id) on delete cascade,
  user_id uuid not null references profiles (id) on delete cascade,
  joined_at timestamptz not null default now(),
  last_read_at timestamptz not null default now(), -- for "unread" dots
  primary key (chat_id, user_id)
);
create index chat_members_user on chat_members (user_id);
alter table chat_members enable row level security;

-- Deleting a chat deletes all its messages too ("on delete cascade")
create table messages (
  id bigint generated always as identity primary key,
  chat_id uuid not null references chats (id) on delete cascade,
  sender uuid not null default auth.uid() references profiles (id) on delete cascade,
  body text not null default '' check (char_length(body) <= 2000),
  -- a photo or video: where it is in the "chat-files" storage
  file_path text,
  file_kind text check (file_kind in ('image', 'video')),
  created_at timestamptz not null default now(),
  -- a message needs words, or a file (or both)
  check (body <> '' or file_path is not null),
  -- a file needs to say what kind it is
  check ((file_path is null) = (file_kind is null)),
  -- a chat's files must be in that chat's own folder
  check (file_path is null or (
    file_path like chat_id::text || '/%' and file_path !~ '\.\.'
  ))
);
create index messages_chat on messages (chat_id, id desc);
alter table messages enable row level security;

-- "security definer" lets these look at chat_members without the rules
-- on chat_members asking the same question again (which would loop forever)
create function is_chat_member(chat uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from chat_members where chat_id = chat and user_id = auth.uid()
  );
$$;

-- Can you post in this chat? You must be in it. In a 1-to-1 chat you must
-- also still be friends (so unfriending or blocking stops messages).
create function can_post(chat uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select is_chat_member(chat) and (
    (select is_group from chats where id = chat)
    or exists (
      select 1 from chat_members m
      where m.chat_id = chat and m.user_id <> auth.uid()
        and are_friends(auth.uid(), m.user_id)
    )
  );
$$;

-- Can you delete ALL of this chat's files? (Before deleting the whole chat:
-- either person in a 1-to-1 chat, the person who made a group, or the last
-- person left in a group)
create function can_clear_chat(chat uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select is_chat_member(chat) and (
    not (select is_group from chats where id = chat)
    or (select created_by from chats where id = chat) = auth.uid()
    or (select count(*) from chat_members where chat_id = chat) = 1
  );
$$;

create policy "members see their chats" on chats
  for select to authenticated using (is_chat_member(id));
create policy "members see who's in their chats" on chat_members
  for select to authenticated using (is_chat_member(chat_id));
-- (Leaving and marking as read go through leave_group and mark_read below)
revoke update, delete on chat_members from authenticated, anon;

-- Messages are deleted after 7 days. This hides them the moment they're 7 days
-- old (the hourly job at the bottom deletes them for good)
create policy "members read messages" on messages
  for select to authenticated
  using (is_chat_member(chat_id) and created_at > now() - interval '7 days');
create policy "members send messages as themselves" on messages
  for insert to authenticated with check (sender = auth.uid() and can_post(chat_id));
-- Unsend: delete your own messages (for everyone)
create policy "unsend your own messages" on messages
  for delete to authenticated using (sender = auth.uid());
-- Messages can't be changed (no rule for that = not allowed)
revoke update on messages from authenticated, anon;

-- Stop spamming: at most 10 messages in 10 seconds
create function slow_down_messages() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from messages
      where sender = new.sender and created_at > now() - interval '10 seconds') >= 10 then
    raise exception 'Too many messages. Wait a few seconds.';
  end if;
  new.created_at = now(); -- the server's clock, not the device's
  return new;
end $$;
create trigger messages_slow_down
  before insert on messages
  for each row execute function slow_down_messages();

-- Open the 1-to-1 chat with a friend (makes it the first time)
create function start_direct_chat(friend uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  chat uuid;
begin
  if me is null then raise exception 'Not logged in'; end if;
  if not are_friends(me, friend) then
    raise exception 'You can only chat with friends.';
  end if;
  select c.id into chat from chats c
  where not c.is_group
    and exists (select 1 from chat_members where chat_id = c.id and user_id = me)
    and exists (select 1 from chat_members where chat_id = c.id and user_id = friend)
  limit 1;
  if chat is null then
    insert into chats (is_group, created_by) values (false, me) returning id into chat;
    insert into chat_members (chat_id, user_id) values (chat, me), (chat, friend);
  end if;
  return chat;
end $$;

-- Make a group chat with some of your friends
create function create_group_chat(chat_name text, friend_ids uuid[]) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  chat uuid;
  friend uuid;
begin
  if me is null then raise exception 'Not logged in'; end if;
  if char_length(trim(chat_name)) not between 1 and 40 then
    raise exception 'Group names are 1 to 40 characters.';
  end if;
  if coalesce(array_length(friend_ids, 1), 0) not between 1 and 49 then
    raise exception 'Pick 1 to 49 friends.';
  end if;
  foreach friend in array friend_ids loop
    if not are_friends(me, friend) then
      raise exception 'You can only add your friends.';
    end if;
  end loop;
  insert into chats (is_group, name, created_by)
  values (true, trim(chat_name), me) returning id into chat;
  insert into chat_members (chat_id, user_id)
  select chat, x from (select me as x union select unnest(friend_ids)) people;
  return chat;
end $$;

-- Add one of your friends to a group you're in
create function add_to_group(chat uuid, friend uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_chat_member(chat) or not (select is_group from chats where id = chat) then
    raise exception 'You are not in that group.';
  end if;
  if not are_friends(auth.uid(), friend) then
    raise exception 'You can only add your friends.';
  end if;
  if (select count(*) from chat_members where chat_id = chat) >= 50 then
    raise exception 'Groups can have at most 50 people.';
  end if;
  insert into chat_members (chat_id, user_id) values (chat, friend)
  on conflict do nothing;
end $$;

-- Leave a group. When the last person leaves, the group and all its
-- messages are deleted.
create function leave_group(chat uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_chat_member(chat) or not (select is_group from chats where id = chat) then
    raise exception 'You are not in that group.';
  end if;
  delete from chat_members where chat_id = chat and user_id = auth.uid();
  if not exists (select 1 from chat_members where chat_id = chat) then
    delete from chats where id = chat; -- its messages go too
  end if;
end $$;

-- Delete a chat and all its messages, for everyone in it.
-- 1-to-1 chats: either person. Groups: only the person who made it.
create function delete_chat(chat uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_chat_member(chat) then raise exception 'You are not in that chat.'; end if;
  if (select is_group from chats where id = chat)
     and (select created_by from chats where id = chat) is distinct from auth.uid() then
    raise exception 'Only the person who made the group can delete it.';
  end if;
  delete from chats where id = chat; -- its members and messages go too
end $$;

-- Your chats, newest first, with who's in them and the last message.
-- "security invoker" = the rules above still apply
create function my_chats()
returns table (
  id uuid, is_group boolean, name text, created_by uuid, members jsonb,
  last_body text, last_kind text, last_sender uuid, last_at timestamptz,
  last_read_at timestamptz
)
language sql stable security invoker set search_path = public as $$
  select c.id, c.is_group, c.name, c.created_by,
    (select jsonb_agg(jsonb_build_object(
        'id', p.id, 'username', p.username, 'display_name', p.display_name)
        order by p.username)
     from chat_members m2 join profiles p on p.id = m2.user_id
     where m2.chat_id = c.id),
    last.body, last.file_kind, last.sender, last.created_at, me.last_read_at
  from chat_members me
  join chats c on c.id = me.chat_id
  left join lateral (
    select body, file_kind, sender, created_at from messages
    where chat_id = c.id order by id desc limit 1
  ) last on true
  where me.user_id = auth.uid()
  order by coalesce(last.created_at, c.created_at) desc;
$$;

-- You've read a chat up to now (for the "unread" dots)
create function mark_read(chat uuid) returns void
language sql security definer set search_path = public as $$
  update chat_members set last_read_at = now()
  where chat_id = chat and user_id = auth.uid();
$$;

-- =====================================================================
-- Sharing drawings with friends
-- =====================================================================
-- Share a drawing you own with some friends. They get it in their inbox.
create function share_drawing(drawing uuid, friend_ids uuid[]) returns void
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  friend uuid;
begin
  if not exists (select 1 from drawings where id = drawing and owner = me) then
    raise exception 'Only the owner can share this drawing.';
  end if;
  foreach friend in array coalesce(friend_ids, '{}') loop
    if not are_friends(me, friend) then
      raise exception 'You can only share with your friends.';
    end if;
    insert into drawing_members (drawing_id, user_id, invited_by)
    values (drawing, friend, me) on conflict do nothing;
  end loop;
end $$;

-- Say yes or no to a drawing in your inbox
create function answer_share(drawing uuid, accept boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if accept then
    update drawing_members set status = 'accepted'
    where drawing_id = drawing and user_id = auth.uid();
  else
    delete from drawing_members where drawing_id = drawing and user_id = auth.uid();
  end if;
end $$;

-- Your inbox: drawings friends want to share with you
create function my_inbox()
returns table (
  drawing_id uuid, title text, thumbnail text,
  from_id uuid, from_name text, from_username text, sent_at timestamptz
)
language sql stable security definer set search_path = public as $$
  select d.id, d.title, d.thumbnail, p.id, p.display_name, p.username, m.created_at
  from drawing_members m
  join drawings d on d.id = m.drawing_id
  left join profiles p on p.id = m.invited_by
  where m.user_id = auth.uid() and m.status = 'pending'
  order by m.created_at desc;
$$;

-- =====================================================================
-- Chat photos and videos: a private storage "bucket". Each chat has its
-- own folder, named after the chat. At most 5 MB a file.
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'chat-files', 'chat-files', false, 5242880, -- 5 MB
  array['image/jpeg', 'image/png', 'image/gif', 'image/webp',
        'video/mp4', 'video/webm', 'video/quicktime']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Which chat a file belongs to (its folder name), or nothing if odd
create function chat_of_file(path text) returns uuid
language sql immutable set search_path = public as $$
  select case
    when split_part(path, '/', 1) ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    then split_part(path, '/', 1)::uuid
  end;
$$;

create policy "chat members see chat files" on storage.objects
  for select to authenticated
  using (bucket_id = 'chat-files' and is_chat_member(chat_of_file(name)));
create policy "chat members add chat files" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'chat-files' and can_post(chat_of_file(name)));
-- Your own files, or every file when you're allowed to delete the whole chat
create policy "delete chat files" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'chat-files' and (
      (owner_id = auth.uid()::text and is_chat_member(chat_of_file(name)))
      or can_clear_chat(chat_of_file(name))
    )
  );

-- =====================================================================
-- Drawing together, live: private channels called "drawing:<id>".
-- Only people who can edit that drawing can listen or send.
-- =====================================================================
create function drawing_of_topic(topic text) returns uuid
language sql immutable set search_path = public as $$
  select case
    when topic ~ '^drawing:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    then substring(topic from 9)::uuid
  end;
$$;

create policy "drawing editors can listen" on realtime.messages
  for select to authenticated
  using (can_edit_drawing(drawing_of_topic(realtime.topic())));
create policy "drawing editors can send" on realtime.messages
  for insert to authenticated
  with check (can_edit_drawing(drawing_of_topic(realtime.topic())));

-- =====================================================================
-- Delete your account and everything in it (drawings, friends, messages)
-- =====================================================================
create function delete_my_account() returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then raise exception 'Not logged in'; end if;
  delete from auth.users where id = auth.uid();
end $$;

-- Only logged-in people can use these (not visitors who aren't logged in)
revoke execute on function are_friends(uuid, uuid), is_blocked_between(uuid, uuid),
  is_chat_member(uuid), can_post(uuid), can_clear_chat(uuid),
  send_friend_request(text), my_friends(), block_user(uuid), my_blocked(),
  start_direct_chat(uuid), create_group_chat(text, uuid[]), add_to_group(uuid, uuid),
  leave_group(uuid), delete_chat(uuid), my_chats(), mark_read(uuid),
  can_edit_drawing(uuid), share_drawing(uuid, uuid[]), answer_share(uuid, boolean),
  my_inbox(), delete_my_account()
  from public, anon;
grant execute on function are_friends(uuid, uuid), is_blocked_between(uuid, uuid),
  is_chat_member(uuid), can_post(uuid), can_clear_chat(uuid),
  send_friend_request(text), my_friends(), block_user(uuid), my_blocked(),
  start_direct_chat(uuid), create_group_chat(text, uuid[]), add_to_group(uuid, uuid),
  leave_group(uuid), delete_chat(uuid), my_chats(), mark_read(uuid),
  can_edit_drawing(uuid), share_drawing(uuid, uuid[]), answer_share(uuid, boolean),
  my_inbox(), delete_my_account()
  to authenticated;
revoke execute on function handle_new_user() from public, anon, authenticated;
revoke execute on function slow_down_messages() from public, anon, authenticated;

-- =====================================================================
-- Live updates: new messages, unsent messages, friend requests, chats and
-- inbox shares show up straight away (the rules above still decide who
-- gets told about what)
-- =====================================================================
alter publication supabase_realtime
  add table messages, friendships, chat_members, drawing_members;

-- =====================================================================
-- Every hour, delete chat messages older than 7 days.
-- pg_cron is Supabase's built-in timer for jobs like this.
-- (Their photos and videos are deleted by Sunrise itself, when people log
--  in, because the database isn't allowed to delete stored files.)
-- =====================================================================
create extension if not exists pg_cron;
select cron.unschedule(jobid) from cron.job where jobname = 'drawlab-delete-old-messages';
select cron.schedule(
  'drawlab-delete-old-messages',
  '0 * * * *', -- at the start of every hour
  $$ delete from public.messages where created_at < now() - interval '7 days' $$
);

-- =====================================================================
-- Chat photos and videos: deleted from the server once everyone in the
-- chat has them. Photos up to 1 MB, videos up to 5 MB, 50 MB a week each.
-- (The same as supabase/updates/update-2-files.sql)
-- =====================================================================
-- 1. No file can be bigger than 5 MB (Supabase Storage refuses it)
update storage.buckets set file_size_limit = 5242880 where id = 'chat-files';

-- 2. Remember how big each message's file was (for the weekly limit).
--    The server fills this in itself, from the real uploaded file.
alter table messages add column if not exists file_size bigint;

-- 3. "Receipts": who has received each photo or video
create table if not exists file_receipts (
  message_id bigint not null references messages (id) on delete cascade,
  user_id uuid not null references profiles (id) on delete cascade,
  primary key (message_id, user_id)
);
alter table file_receipts enable row level security;
drop policy if exists "chat members see receipts" on file_receipts;
create policy "chat members see receipts" on file_receipts
  for select to authenticated
  using (exists (select 1 from messages m where m.id = message_id));
-- (Receipts are added with file_received below)

-- Has everyone in the chat (except the sender) received this file?
create or replace function file_delivered(path text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from messages m
    where m.file_path = path
      and not exists (
        select 1 from chat_members cm
        where cm.chat_id = m.chat_id and cm.user_id <> m.sender
          and not exists (
            select 1 from file_receipts r
            where r.message_id = m.id and r.user_id = cm.user_id
          )
      )
  );
$$;

-- "I've got this photo or video now." Gives back true when everyone has
-- it, so the file can be deleted from the server.
create or replace function file_received(message bigint) returns boolean
language plpgsql security definer set search_path = public as $$
declare
  m messages;
begin
  select * into m from messages where id = message;
  if not found or m.file_path is null or m.sender = auth.uid()
     or not is_chat_member(m.chat_id) then
    return false;
  end if;
  insert into file_receipts (message_id, user_id) values (message, auth.uid())
  on conflict do nothing;
  return file_delivered(m.file_path);
end $$;

-- How many files you've uploaded that aren't in a message yet.
-- (Stops anyone uploading lots of files without sending them)
create or replace function pending_uploads() returns bigint
language sql stable security definer set search_path = public as $$
  select count(*) from storage.objects o
  where o.bucket_id = 'chat-files' and o.owner_id = auth.uid()::text
    and not exists (select 1 from messages m where m.file_path = o.name);
$$;

-- 4. Checks when a message is sent (this replaces the old spam check,
--    and keeps it)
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
    if size > 5242880 then
      raise exception 'Videos can be up to 5 MB.';
    end if;
    -- At most 50 MB of photos and videos in any 7 days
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

-- 5. Storage rules
drop policy if exists "chat members add chat files" on storage.objects;
create policy "chat members add chat files" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'chat-files'
    and can_post(chat_of_file(name))
    and pending_uploads() < 5
  );
-- Delete: your own files, every file when you could delete the whole
-- chat, or any file in your chat that everyone has received
drop policy if exists "delete chat files" on storage.objects;
create policy "delete chat files" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'chat-files' and (
      (owner_id = auth.uid()::text and is_chat_member(chat_of_file(name)))
      or can_clear_chat(chat_of_file(name))
      or (is_chat_member(chat_of_file(name)) and file_delivered(name))
    )
  );

revoke execute on function file_delivered(text), file_received(bigint), pending_uploads()
  from public, anon;
grant execute on function file_delivered(text), file_received(bigint), pending_uploads()
  to authenticated;

-- =====================================================================
-- Each person can own up to 20 drawings (shared ones don't count).
-- (The same as supabase/updates/update-3-drawing-limit.sql)
-- =====================================================================
create or replace function limit_drawings() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from drawings where owner = new.owner) >= 20 then
    raise exception 'You can have up to 20 drawings. Delete one to make a new one.';
  end if;
  return new;
end $$;
revoke execute on function limit_drawings() from public, anon, authenticated;

drop trigger if exists drawings_limit on drawings;
create trigger drawings_limit
  before insert on drawings
  for each row execute function limit_drawings();

-- =====================================================================
-- Chat extras: Delivered/Read, unread numbers, Mute, editing messages,
-- and "typing…". (The same as supabase/updates/update-4-chat-extras.sql)
-- =====================================================================
-- When each person last received the chat's messages (for "Delivered"),
-- and whether they muted it
alter table chat_members add column if not exists last_delivered_at timestamptz not null default now();
alter table chat_members add column if not exists muted boolean not null default false;
-- When a message was last edited (null = never)
alter table messages add column if not exists edited_at timestamptz;

-- "My device has got this chat's messages"
create or replace function mark_delivered(chat uuid) returns void
language sql security definer set search_path = public as $$
  update chat_members set last_delivered_at = now()
  where chat_id = chat and user_id = auth.uid();
$$;

-- Mute or unmute a chat (only for you)
create or replace function set_muted(chat uuid, mute boolean) returns void
language sql security definer set search_path = public as $$
  update chat_members set muted = mute
  where chat_id = chat and user_id = auth.uid();
$$;

-- Edit one of your own messages (only its words, and only while you can
-- still post in that chat)
create or replace function edit_message(message bigint, new_body text) returns void
language plpgsql security definer set search_path = public as $$
declare
  m messages;
begin
  select * into m from messages where id = message;
  if not found or m.sender is distinct from auth.uid() then
    raise exception 'You can only edit your own messages.';
  end if;
  if m.body = '' then raise exception 'You can only edit messages with words.'; end if;
  if char_length(trim(new_body)) not between 1 and 2000 then
    raise exception 'Messages are 1 to 2000 characters.';
  end if;
  if not can_post(m.chat_id) then raise exception 'You can''t send messages in this chat.'; end if;
  update messages set body = trim(new_body), edited_at = now() where id = message;
end $$;

-- Your chats, newest first, now with: how many unread messages, whether
-- you muted it, and when each person last got and read it
drop function if exists my_chats();
create function my_chats()
returns table (
  id uuid, is_group boolean, name text, created_by uuid, members jsonb,
  last_body text, last_kind text, last_sender uuid, last_at timestamptz,
  last_read_at timestamptz, last_delivered_at timestamptz,
  unread_count bigint, muted boolean
)
language sql stable security invoker set search_path = public as $$
  select c.id, c.is_group, c.name, c.created_by,
    (select jsonb_agg(jsonb_build_object(
        'id', p.id, 'username', p.username, 'display_name', p.display_name,
        'last_read_at', m2.last_read_at, 'last_delivered_at', m2.last_delivered_at)
        order by p.username)
     from chat_members m2 join profiles p on p.id = m2.user_id
     where m2.chat_id = c.id),
    last.body, last.file_kind, last.sender, last.created_at,
    me.last_read_at, me.last_delivered_at,
    (select count(*) from messages x
     where x.chat_id = c.id and x.sender <> auth.uid() and x.created_at > me.last_read_at),
    me.muted
  from chat_members me
  join chats c on c.id = me.chat_id
  left join lateral (
    select body, file_kind, sender, created_at from messages
    where chat_id = c.id order by id desc limit 1
  ) last on true
  where me.user_id = auth.uid()
  order by coalesce(last.created_at, c.created_at) desc;
$$;

-- "Alex is typing…": each chat gets a private live channel, "chat:<id>".
-- Only people in the chat can listen or send.
create or replace function chat_of_topic(topic text) returns uuid
language sql immutable set search_path = public as $$
  select case
    when topic ~ '^chat:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    then substring(topic from 6)::uuid
  end;
$$;
drop policy if exists "drawing editors can listen" on realtime.messages;
drop policy if exists "drawing editors can send" on realtime.messages;
drop policy if exists "live channel listeners" on realtime.messages;
drop policy if exists "live channel senders" on realtime.messages;
create policy "live channel listeners" on realtime.messages
  for select to authenticated
  using (
    can_edit_drawing(drawing_of_topic(realtime.topic()))
    or is_chat_member(chat_of_topic(realtime.topic()))
  );
create policy "live channel senders" on realtime.messages
  for insert to authenticated
  with check (
    can_edit_drawing(drawing_of_topic(realtime.topic()))
    or is_chat_member(chat_of_topic(realtime.topic()))
  );

revoke execute on function mark_delivered(uuid), set_muted(uuid, boolean),
  edit_message(bigint, text), my_chats() from public, anon;
grant execute on function mark_delivered(uuid), set_muted(uuid, boolean),
  edit_message(bigint, text), my_chats() to authenticated;

-- =====================================================================
-- Green (online) and grey (offline) dots. Only friends can see them.
-- (The same as supabase/updates/update-5-online.sql)
-- =====================================================================
alter table profiles add column if not exists last_seen timestamptz;

-- Keep last_seen private: logged-in people can read every part of a
-- profile EXCEPT last_seen. (Friends find out through the functions below)
revoke select on profiles from authenticated, anon;
grant select (id, username, display_name, avatar, created_at) on profiles to authenticated;

-- "I'm here" (every minute while Sunrise is open)
create or replace function i_am_online() returns void
language sql security definer set search_path = public as $$
  update profiles set last_seen = now() where id = auth.uid();
$$;
-- "I'm leaving" (when you log out or close Sunrise)
create or replace function i_am_offline() returns void
language sql security definer set search_path = public as $$
  update profiles set last_seen = null where id = auth.uid();
$$;

-- Is this person online? Only answers for your friends (otherwise null)
create or replace function friend_online(person uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select case
    when person = auth.uid() then true
    when are_friends(auth.uid(), person) then
      coalesce((select last_seen > now() - interval '2 minutes' from profiles where id = person), false)
  end;
$$;

-- Your friends and requests, now with "online" (only for friends)
drop function if exists my_friends();
create function my_friends()
returns table (id uuid, username text, display_name text, state text, online boolean)
language sql stable security definer set search_path = public as $$
  select p.id, p.username, p.display_name,
    case
      when f.status = 'accepted' then 'friends'
      when f.addressee = auth.uid() then 'incoming'
      else 'outgoing'
    end,
    case
      when f.status = 'accepted' then coalesce(p.last_seen > now() - interval '2 minutes', false)
    end
  from friendships f
  join profiles p
    on p.id = case when f.requester = auth.uid() then f.addressee else f.requester end
  where auth.uid() in (f.requester, f.addressee)
  order by p.username;
$$;

-- Your chats: each person now also has "online" (only for your friends)
create or replace function my_chats()
returns table (
  id uuid, is_group boolean, name text, created_by uuid, members jsonb,
  last_body text, last_kind text, last_sender uuid, last_at timestamptz,
  last_read_at timestamptz, last_delivered_at timestamptz,
  unread_count bigint, muted boolean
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
    me.muted
  from chat_members me
  join chats c on c.id = me.chat_id
  left join lateral (
    select body, file_kind, sender, created_at from messages
    where chat_id = c.id order by id desc limit 1
  ) last on true
  where me.user_id = auth.uid()
  order by coalesce(last.created_at, c.created_at) desc;
$$;

revoke execute on function i_am_online(), i_am_offline(), friend_online(uuid), my_friends(), my_chats()
  from public, anon;
grant execute on function i_am_online(), i_am_offline(), friend_online(uuid), my_friends(), my_chats()
  to authenticated;

-- =====================================================================
-- Each person can be in up to 10 chats (1-to-1 and groups together).
-- (The same as supabase/updates/update-6-chat-limit.sql)
-- =====================================================================
-- Checked every time someone is put in a chat (a new 1-to-1 chat, a new
-- group, or being added to a group)
create or replace function limit_chats() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from chat_members where user_id = new.user_id) >= 10 then
    if new.user_id = auth.uid() then
      raise exception 'You can have up to 10 chats. Delete or leave one first.';
    else
      raise exception '% already has 10 chats.',
        (select display_name from profiles where id = new.user_id);
    end if;
  end if;
  return new;
end $$;
revoke execute on function limit_chats() from public, anon, authenticated;

drop trigger if exists chat_members_limit on chat_members;
create trigger chat_members_limit
  before insert on chat_members
  for each row execute function limit_chats();

-- =====================================================================
-- Comments on drawings, and version history (the last 10 versions).
-- (The same as supabase/updates/update-7-comments-history.sql)
-- =====================================================================
-- ----- Comments: a note pinned to a spot on a drawing -----
-- Only people who can edit the drawing (the owner, and friends it's shared
-- with) can see or add them. Deleting the drawing deletes its comments.
create table if not exists drawing_comments (
  id bigint generated always as identity primary key,
  drawing_id uuid not null references drawings (id) on delete cascade,
  author uuid not null default auth.uid() references profiles (id) on delete cascade,
  x real not null, -- where it's pinned (in drawing pixels)
  y real not null,
  body text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now()
);
create index if not exists drawing_comments_drawing on drawing_comments (drawing_id);
alter table drawing_comments enable row level security;

drop policy if exists "see comments on drawings you can edit" on drawing_comments;
create policy "see comments on drawings you can edit" on drawing_comments
  for select to authenticated using (can_edit_drawing(drawing_id));
drop policy if exists "comment on drawings you can edit" on drawing_comments;
create policy "comment on drawings you can edit" on drawing_comments
  for insert to authenticated
  with check (author = auth.uid() and can_edit_drawing(drawing_id));
-- Delete: your own comments, or any comment on your own drawing
drop policy if exists "delete comments" on drawing_comments;
create policy "delete comments" on drawing_comments
  for delete to authenticated
  using (
    author = auth.uid()
    or exists (select 1 from drawings where id = drawing_id and owner = auth.uid())
  );
revoke update on drawing_comments from authenticated, anon;

-- At most 100 comments on one drawing (stops spam)
create or replace function limit_comments() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from drawing_comments where drawing_id = new.drawing_id) >= 100 then
    raise exception 'This drawing has 100 comments already. Delete some first.';
  end if;
  new.created_at = now();
  return new;
end $$;
revoke execute on function limit_comments() from public, anon, authenticated;
drop trigger if exists drawing_comments_limit on drawing_comments;
create trigger drawing_comments_limit
  before insert on drawing_comments
  for each row execute function limit_comments();

-- ----- Version history: the last 10 saved versions of each drawing -----
create table if not exists drawing_versions (
  id bigint generated always as identity primary key,
  drawing_id uuid not null references drawings (id) on delete cascade,
  saved_by uuid default auth.uid() references profiles (id) on delete set null,
  state jsonb not null,
  pictures jsonb not null default '{}',
  thumbnail text,
  created_at timestamptz not null default now(),
  check (pg_column_size(state) + pg_column_size(pictures) < 30000000)
);
create index if not exists drawing_versions_drawing on drawing_versions (drawing_id, id desc);
alter table drawing_versions enable row level security;

drop policy if exists "see versions of drawings you can edit" on drawing_versions;
create policy "see versions of drawings you can edit" on drawing_versions
  for select to authenticated using (can_edit_drawing(drawing_id));
drop policy if exists "save versions of drawings you can edit" on drawing_versions;
create policy "save versions of drawings you can edit" on drawing_versions
  for insert to authenticated
  with check (saved_by = auth.uid() and can_edit_drawing(drawing_id));
revoke update, delete on drawing_versions from authenticated, anon;

-- Before saving a version: not more than one a minute for each drawing
-- (a quicker one is just skipped)
create or replace function version_not_too_soon() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- (checked first, so a stranger is refused, not just skipped)
  if not can_edit_drawing(new.drawing_id) then
    raise exception 'You can only save versions of drawings you can edit.';
  end if;
  if exists (
    select 1 from drawing_versions
    where drawing_id = new.drawing_id and created_at > now() - interval '1 minute'
  ) then
    return null; -- skip it
  end if;
  new.created_at = now();
  return new;
end $$;
-- After saving one: keep only the newest 10
create or replace function keep_ten_versions() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  delete from drawing_versions
  where drawing_id = new.drawing_id
    and id not in (
      select id from drawing_versions
      where drawing_id = new.drawing_id
      order by id desc limit 10
    );
  return null;
end $$;
revoke execute on function version_not_too_soon(), keep_ten_versions() from public, anon, authenticated;
drop trigger if exists drawing_versions_not_too_soon on drawing_versions;
create trigger drawing_versions_not_too_soon
  before insert on drawing_versions
  for each row execute function version_not_too_soon();
drop trigger if exists drawing_versions_keep_ten on drawing_versions;
create trigger drawing_versions_keep_ten
  after insert on drawing_versions
  for each row execute function keep_ten_versions();

-- =====================================================================
-- Update 8: folders, palettes, replies and reactions
-- =====================================================================
-- ----- Folders: each person files drawings in their own folders -----
-- (per person, so filing a friend's shared drawing doesn't move it for them)
create table if not exists drawing_folders (
  user_id uuid not null default auth.uid() references profiles (id) on delete cascade,
  drawing_id uuid not null references drawings (id) on delete cascade,
  folder text not null check (char_length(folder) between 1 and 40),
  primary key (user_id, drawing_id)
);
alter table drawing_folders enable row level security;
drop policy if exists "see your own folders" on drawing_folders;
create policy "see your own folders" on drawing_folders
  for select to authenticated using (user_id = auth.uid());
drop policy if exists "file drawings you can edit" on drawing_folders;
create policy "file drawings you can edit" on drawing_folders
  for insert to authenticated
  with check (user_id = auth.uid() and can_edit_drawing(drawing_id));
drop policy if exists "move your own filing" on drawing_folders;
create policy "move your own filing" on drawing_folders
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and can_edit_drawing(drawing_id));
drop policy if exists "unfile your own" on drawing_folders;
create policy "unfile your own" on drawing_folders
  for delete to authenticated using (user_id = auth.uid());
revoke update on drawing_folders from authenticated, anon;
grant update (folder) on drawing_folders to authenticated;

-- ----- Your colour palettes (private: only you can read or change them) -----
alter table profiles add column if not exists palettes jsonb not null default '[]';
-- (not readable by others: the column isn't in the list everyone can see)
create or replace function my_palettes() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(palettes, '[]'::jsonb) from profiles where id = auth.uid();
$$;
create or replace function save_palettes(list jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Not logged in.'; end if;
  if jsonb_typeof(list) <> 'array' then raise exception 'Palettes must be a list.'; end if;
  if jsonb_array_length(list) > 20 or pg_column_size(list) > 20000 then
    raise exception 'Sorry, that''s too many palettes.';
  end if;
  update profiles set palettes = list where id = auth.uid();
end $$;
revoke execute on function my_palettes(), save_palettes(jsonb) from public, anon;
grant execute on function my_palettes(), save_palettes(jsonb) to authenticated;

-- ----- Replies: a message can answer an earlier one in the same chat -----
alter table messages add column if not exists reply_to bigint references messages (id) on delete set null;
create or replace function reply_in_same_chat() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.reply_to is not null and not exists (
    select 1 from messages where id = new.reply_to and chat_id = new.chat_id
  ) then
    raise exception 'You can only reply to a message in the same chat.';
  end if;
  return new;
end $$;
revoke execute on function reply_in_same_chat() from public, anon, authenticated;
drop trigger if exists messages_reply_same_chat on messages;
create trigger messages_reply_same_chat
  before insert on messages
  for each row execute function reply_in_same_chat();

-- ----- Reactions: a few emoji on a message -----
create table if not exists message_reactions (
  message_id bigint not null references messages (id) on delete cascade,
  user_id uuid not null default auth.uid() references profiles (id) on delete cascade,
  emoji text not null check (emoji in ('👍', '❤️', '😂', '😮', '😢', '🎉')),
  created_at timestamptz not null default now(),
  primary key (message_id, user_id, emoji)
);
alter table message_reactions enable row level security;
-- Is this message in a chat I'm in?
create or replace function message_is_mine_to_see(message bigint) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from messages m where m.id = message and is_chat_member(m.chat_id)
  );
$$;
revoke execute on function message_is_mine_to_see(bigint) from public, anon;
grant execute on function message_is_mine_to_see(bigint) to authenticated;
drop policy if exists "chat members see reactions" on message_reactions;
create policy "chat members see reactions" on message_reactions
  for select to authenticated using (message_is_mine_to_see(message_id));
drop policy if exists "react as yourself in your chats" on message_reactions;
create policy "react as yourself in your chats" on message_reactions
  for insert to authenticated
  with check (user_id = auth.uid() and message_is_mine_to_see(message_id));
drop policy if exists "take back your own reactions" on message_reactions;
create policy "take back your own reactions" on message_reactions
  for delete to authenticated using (user_id = auth.uid());
revoke update on message_reactions from authenticated, anon;

-- =====================================================================
-- Update 9: voice messages, and notifications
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

-- =====================================================================
-- Update 10: group descriptions, calls, streaks and badges
-- (The same as supabase/updates/update-10-chat-calls-fun.sql)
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

-- =====================================================================
-- Update 11: games
-- (The same as supabase/updates/update-11-games.sql)
-- =====================================================================

-- Draw & Guess is played in a private live channel for a chat,
-- "game:<chat id>", next to its typing channel "chat:<chat id>". Only
-- people in that chat can join, listen or send (the same rule as typing).
create or replace function chat_of_topic(topic text) returns uuid
language sql immutable set search_path = public as $$
  select case
    when topic ~ '^(chat|game):[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    then substring(topic from position(':' in topic) + 1)::uuid
  end;
$$;

-- =====================================================================
-- Update 12: drawing pictures kept as files
-- (The same as supabase/updates/update-12-drawing-files.sql)
-- =====================================================================
-- A drawing's pictures (its layers, photos, animation frames, versions
-- and the small picture for the home page) are kept as files in the
-- "drawing-files" storage, in a folder named after the drawing, instead
-- of as text inside the database. File storage is much cheaper, and the
-- database stays small and quick. A file is named after what's in it, so
-- a picture that's the same in many versions or frames is kept once.
-- Old drawings move over by themselves the next time they're saved.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'drawing-files', 'drawing-files', false, 15728640, -- 15 MB a file
  array['image/webp', 'image/png', 'image/jpeg', 'image/gif']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Which drawing a file belongs to: "<drawing id>/<file name>"
create or replace function drawing_of_file(path text) returns uuid
language sql immutable set search_path = public as $$
  select case
    when path ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[a-z0-9-]{1,80}\.(webp|png|jpg|gif)$'
    then split_part(path, '/', 1)::uuid
  end;
$$;

-- How much a drawing's files take up (to stop one drawing filling it up)
create or replace function drawing_files_size(drawing uuid) returns bigint
language sql stable security definer set search_path = public, storage as $$
  select coalesce(sum((o.metadata->>'size')::bigint), 0)
  from storage.objects o
  where o.bucket_id = 'drawing-files' and o.name like drawing::text || '/%';
$$;
revoke execute on function drawing_files_size(uuid) from public, anon;
grant execute on function drawing_files_size(uuid) to authenticated;

-- See: people who can edit the drawing. Someone invited (who hasn't said
-- yes yet) can only see its small picture ("t-…"), for their Inbox
drop policy if exists "drawing editors see drawing files" on storage.objects;
create policy "drawing editors see drawing files" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'drawing-files' and (
      can_edit_drawing(drawing_of_file(name))
      or (
        split_part(name, '/', 2) like 't-%'
        and exists (
          select 1 from drawing_members m
          where m.drawing_id = drawing_of_file(name) and m.user_id = auth.uid()
        )
      )
    )
  );
-- Add: people who can edit it, up to 100 MB of files a drawing
drop policy if exists "drawing editors add drawing files" on storage.objects;
create policy "drawing editors add drawing files" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'drawing-files'
    and can_edit_drawing(drawing_of_file(name))
    and drawing_files_size(drawing_of_file(name)) < 100000000
  );
-- Delete: people who can edit it (old pictures nothing uses any more,
-- and everything when the drawing is deleted)
drop policy if exists "drawing editors delete drawing files" on storage.objects;
create policy "drawing editors delete drawing files" on storage.objects
  for delete to authenticated
  using (bucket_id = 'drawing-files' and can_edit_drawing(drawing_of_file(name)));

-- =====================================================================
-- Update 13: a space limit for each person, and smarter versions
-- (The same as supabase/updates/update-13-space.sql)
-- =====================================================================

-- ----- Up to 200 MB of drawing files for each person -----
-- Everything in the drawings you own counts (their layers, photos,
-- frames and versions, even what friends drawing with you add)
create or replace function owner_files_size(person uuid) returns bigint
language sql stable security definer set search_path = public as $$
  select coalesce(sum(drawing_files_size(d.id)), 0)::bigint
  from drawings d where d.owner = person;
$$;
revoke execute on function owner_files_size(uuid) from public, anon, authenticated;

-- How much you're using, and how much you can (for the meter in Sunrise)
create or replace function my_drawing_space()
returns table (used bigint, most bigint)
language sql stable security definer set search_path = public as $$
  select owner_files_size(auth.uid()), 200000000::bigint;
$$;
revoke execute on function my_drawing_space() from public, anon;
grant execute on function my_drawing_space() to authenticated;

-- Is there room for another file in this drawing? (Up to 100 MB in one
-- drawing, and up to 200 MB for the drawing's owner.) Only says yes or no
create or replace function drawing_has_room(drawing uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select drawing_files_size(drawing) < 100000000
    and owner_files_size((select d.owner from drawings d where d.id = drawing)) < 200000000;
$$;
revoke execute on function drawing_has_room(uuid) from public, anon;
grant execute on function drawing_has_room(uuid) to authenticated;

-- Adding a file: people who can edit the drawing, if there's room
drop policy if exists "drawing editors add drawing files" on storage.objects;
create policy "drawing editors add drawing files" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'drawing-files'
    and can_edit_drawing(drawing_of_file(name))
    and drawing_has_room(drawing_of_file(name))
  );

-- ----- Smarter version history -----
-- Kept: the newest 5, and the last one of each of the 3 days before
-- those. (It used to be the newest 10: lots of versions from one busy
-- afternoon pushed out everything older)
create or replace function keep_ten_versions() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  with newest as (
    select id from drawing_versions
    where drawing_id = new.drawing_id
    order by id desc limit 5
  ),
  daily as (
    select max(id) as id from drawing_versions
    where drawing_id = new.drawing_id and id not in (select id from newest)
    group by (created_at at time zone 'utc')::date
    order by max(id) desc limit 3
  )
  delete from drawing_versions
  where drawing_id = new.drawing_id
    and id not in (select id from newest)
    and id not in (select id from daily);
  return null;
end $$;
revoke execute on function keep_ten_versions() from public, anon, authenticated;

-- =====================================================================
-- Update 14: reporting, and the weekly challenge with voting
-- (The same as supabase/updates/update-14-reports-weekly.sql)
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

-- =====================================================================
-- Update 15: automatic safety blocks, and alerts for the admin
-- (The same as supabase/updates/update-15-safety.sql)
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

-- =====================================================================
-- Your settings follow your account
-- (The same as supabase/updates/update-16-settings.sql)
-- =====================================================================
create table if not exists user_settings (
  user_id uuid primary key default auth.uid() references profiles (id) on delete cascade,
  look jsonb not null default '{}'::jsonb
    check (jsonb_typeof(look) = 'object' and octet_length(look::text) < 4000),
  updated_at timestamptz not null default now()
);
alter table user_settings enable row level security;
drop policy if exists "see your own settings" on user_settings;
create policy "see your own settings" on user_settings
  for select to authenticated using (user_id = auth.uid());
drop policy if exists "add your own settings" on user_settings;
create policy "add your own settings" on user_settings
  for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "change your own settings" on user_settings;
create policy "change your own settings" on user_settings
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on user_settings from anon;
revoke delete on user_settings from authenticated;
grant select, insert, update on user_settings to authenticated;

-- "When" uses the server's clock (not the device's)
create or replace function tidy_user_settings() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.updated_at = now();
  return new;
end $$;
revoke execute on function tidy_user_settings() from public, anon, authenticated;
drop trigger if exists user_settings_tidy on user_settings;
create trigger user_settings_tidy
  before insert or update on user_settings
  for each row execute function tidy_user_settings();

-- =====================================================================
-- Profiles: a few words about you, and your best art
-- (The same as supabase/updates/update-17-profiles.sql)
-- =====================================================================
-- A few words about you (up to 160 letters)
alter table profiles add column if not exists bio text not null default ''
  check (char_length(bio) <= 160);
grant select (bio) on profiles to authenticated;
grant update (bio) on profiles to authenticated;

-- Your best art: up to 3 of your own drawings, as small pictures (a copy,
-- so nobody can open the drawing itself). Deleting the drawing takes it
-- off your profile too
create table if not exists profile_art (
  owner uuid not null default auth.uid() references profiles (id) on delete cascade,
  slot smallint not null check (slot between 0 and 2),
  drawing_id uuid not null references drawings (id) on delete cascade,
  title text not null default '' check (char_length(title) <= 60),
  picture text not null check (picture like 'data:image/%' and octet_length(picture) < 200000),
  created_at timestamptz not null default now(),
  primary key (owner, slot)
);
alter table profile_art enable row level security;
drop policy if exists "logged in people can see profile art" on profile_art;
create policy "logged in people can see profile art" on profile_art
  for select to authenticated using (true);
-- Only your own, and only drawings you made (not ones shared with you)
drop policy if exists "add your own profile art" on profile_art;
create policy "add your own profile art" on profile_art
  for insert to authenticated with check (
    owner = auth.uid()
    and exists (select 1 from drawings d where d.id = drawing_id and d.owner = auth.uid())
  );
drop policy if exists "change your own profile art" on profile_art;
create policy "change your own profile art" on profile_art
  for update to authenticated using (owner = auth.uid()) with check (
    owner = auth.uid()
    and exists (select 1 from drawings d where d.id = drawing_id and d.owner = auth.uid())
  );
drop policy if exists "remove your own profile art" on profile_art;
create policy "remove your own profile art" on profile_art
  for delete to authenticated using (owner = auth.uid());
revoke all on profile_art from anon;
grant select, insert, update, delete on profile_art to authenticated;

-- =====================================================================
-- More on profiles: who can see them, a status line, a colour, last
-- seen, hearts on art, games, badges and friends you both have
-- (The same as supabase/updates/update-18-profiles-more.sql)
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

-- =====================================================================
-- Recently deleted, the friends' feed, a friends leaderboard and
-- challenge streaks with friends
-- (The same as supabase/updates/update-19-bin-feed-friends.sql)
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

-- =====================================================================
-- Polls, pinned messages, contests with friends, your month, and the
-- moderator page
-- (The same as supabase/updates/update-20-polls-pins-contests-moderator.sql)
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

-- =====================================================================
-- The rude-word filter, friend suggestions, comics with friends,
-- drawing requests, and rewards for your profile
-- (The same as supabase/updates/update-21-filter-friends-comics-requests.sql)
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

-- =====================================================================
-- Picture frames and name colours
-- (The same as supabase/updates/update-22-frames-name-colours.sql)
-- =====================================================================

alter table profiles add column if not exists frame text not null default ''
  check (frame in ('', 'sunrise', 'rainbow', 'ocean', 'forest', 'candy', 'fire', 'gold', 'galaxy'));
alter table profiles add column if not exists name_style text not null default ''
  check (name_style in ('', 'sunrise', 'rainbow', 'ocean', 'forest', 'candy', 'fire', 'gold', 'galaxy'));
-- Everyone can see them (like your picture); you change your own
grant select (frame, name_style) on profiles to authenticated;
grant update (frame, name_style) on profiles to authenticated;

-- =====================================================================
-- Profile banners, levels, animated frames, close friends, your own
-- stickers, and Family view
-- (The same as supabase/updates/update-23-banner-levels-close-stickers-family.sql)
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

-- =====================================================================
-- Your friends' banners behind their chats
-- (The same as supabase/updates/update-24-friend-banners.sql)
-- =====================================================================

create or replace function friend_banners() returns table (id uuid, banner text)
language sql stable security definer set search_path = public as $$
  select p.id, p.banner from profiles p
  where p.banner is not null
    and p.id in (select friend_ids(auth.uid()))
    and not is_blocked_between(auth.uid(), p.id);
$$;
revoke execute on function friend_banners() from public, anon;
grant execute on function friend_banners() to authenticated;

-- =====================================================================
-- Drawing stories, forwarded messages, send later, and your status
-- (The same as supabase/updates/update-25-stories-forward-later-status.sql)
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

-- ===== Update 26: seasonal picture frames =====
alter table profiles drop constraint if exists profiles_frame_check;
alter table profiles add constraint profiles_frame_check
  check (frame in ('', 'sunrise', 'rainbow', 'ocean', 'forest', 'candy', 'fire', 'gold', 'galaxy', 'sparkle', 'shimmer', 'spin',
    'christmas', 'halloween', 'easter', 'valentines', 'newyear'));

-- ===== Update 27: Sunrise Maker (a kind for each saved drawing) =====
alter table drawings add column if not exists kind text not null default 'drawing';
alter table drawings drop constraint if exists drawings_kind_check;
alter table drawings add constraint drawings_kind_check check (kind in ('drawing', 'maker'));
create index if not exists drawings_owner_kind on drawings (owner, kind, updated_at desc);

-- Up to 20 of each kind (drawings in the bin don't count)
create or replace function limit_drawings() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from drawings where owner = new.owner and kind = new.kind and deleted_at is null) >= 20 then
    if new.kind = 'maker' then
      raise exception 'You can have up to 20 games. Delete one to make a new one.';
    end if;
    raise exception 'You can have up to 20 drawings. Delete one to make a new one.';
  end if;
  return new;
end $$;
revoke execute on function limit_drawings() from public, anon, authenticated;

create or replace function restore_drawing(drawing uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  what text;
begin
  select kind into what from drawings where id = drawing and owner = auth.uid() and deleted_at is not null;
  if not found then
    raise exception 'That drawing isn''t in your Recently deleted.';
  end if;
  if (select count(*) from drawings where owner = auth.uid() and kind = what and deleted_at is null) >= 20 then
    raise exception 'You have 20 drawings already. Delete one to bring this one back.';
  end if;
  update drawings set deleted_at = null where id = drawing;
end $$;
revoke execute on function restore_drawing(uuid) from public, anon;
grant execute on function restore_drawing(uuid) to authenticated;

-- The kind is chosen when it's made, and can't change afterwards
revoke update (kind) on drawings from authenticated;

-- ===== Update 28: sharing Maker games with friends =====
-- Where a remixed game came from (not something you can change)
alter table drawings add column if not exists remixed_from uuid;
alter table drawings add column if not exists remixed_from_owner uuid references profiles (id) on delete set null;
alter table drawings add column if not exists remixed_from_title text;
alter table drawings drop constraint if exists drawings_remixed_from_title_check;
alter table drawings add constraint drawings_remixed_from_title_check check (remixed_from_title is null or char_length(remixed_from_title) <= 60);

-- ----- Shared games -----
create table if not exists maker_shared (
  game uuid primary key references drawings (id) on delete cascade,
  owner uuid not null references profiles (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 60),
  state jsonb not null,
  pictures jsonb not null default '{}',
  thumbnail text check (thumbnail is null or (thumbnail like 'data:image/%' and octet_length(thumbnail) < 200000)),
  allow_remix boolean not null default false,
  remixed_from uuid,
  remixed_from_owner uuid references profiles (id) on delete set null,
  remixed_from_title text,
  shared_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (pg_column_size(state) + pg_column_size(pictures) < 12000000)
);
create index if not exists maker_shared_owner on maker_shared (owner, updated_at desc);
alter table maker_shared enable row level security;
-- Yours, and your friends' (not if either of you blocked the other)
create or replace function can_play_game(g uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from maker_shared s where s.game = g
      and (s.owner = auth.uid() or (are_friends(auth.uid(), s.owner) and not is_blocked_between(auth.uid(), s.owner)))
  );
$$;
revoke execute on function can_play_game(uuid) from public, anon;
grant execute on function can_play_game(uuid) to authenticated;
drop policy if exists "see your games and your friends' shared games" on maker_shared;
create policy "see your games and your friends' shared games" on maker_shared
  for select to authenticated
  using (owner = auth.uid() or (are_friends(auth.uid(), owner) and not is_blocked_between(auth.uid(), owner)));
-- (only through share_game and unshare_game below)
revoke insert, update, delete on maker_shared from authenticated, anon;

-- Share your game (or update its shared version). The server copies it
-- from your saved game itself, with rude words starred out
create or replace function share_game(game uuid, remix boolean) returns void
language plpgsql security definer set search_path = public as $$
declare
  d drawings;
  cleaned jsonb;
begin
  if auth.uid() is null then raise exception 'Not logged in.'; end if;
  perform stop_if_restricted(auth.uid());
  select * into d from drawings where id = game and owner = auth.uid() and kind = 'maker' and deleted_at is null;
  if not found then raise exception 'Only the person who made a game can share it.'; end if;
  -- (the words inside it: every word in the saved game goes through the filter)
  begin
    cleaned := clean_words(d.state::text)::jsonb;
  exception when others then
    cleaned := d.state;
  end;
  insert into maker_shared (game, owner, title, state, pictures, thumbnail, allow_remix, remixed_from, remixed_from_owner, remixed_from_title, updated_at)
  values (d.id, auth.uid(), clean_words(d.title), cleaned, d.pictures,
    case when d.thumbnail like 'data:image/%' and octet_length(d.thumbnail) < 200000 then d.thumbnail end,
    coalesce(remix, false), d.remixed_from, d.remixed_from_owner, d.remixed_from_title, now())
  on conflict on constraint maker_shared_pkey do update set
    title = excluded.title, state = excluded.state, pictures = excluded.pictures, thumbnail = excluded.thumbnail,
    allow_remix = excluded.allow_remix, updated_at = now();
end $$;
revoke execute on function share_game(uuid, boolean) from public, anon;
grant execute on function share_game(uuid, boolean) to authenticated;

create or replace function unshare_game(game uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  delete from maker_shared s where s.game = unshare_game.game and (s.owner = auth.uid() or am_i_admin());
end $$;
revoke execute on function unshare_game(uuid) from public, anon;
grant execute on function unshare_game(uuid) to authenticated;

-- ----- Hearts and comments -----
create table if not exists maker_hearts (
  game uuid not null references maker_shared (game) on delete cascade,
  user_id uuid not null default auth.uid() references profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (game, user_id)
);
alter table maker_hearts enable row level security;
drop policy if exists "see hearts on games you can play" on maker_hearts;
create policy "see hearts on games you can play" on maker_hearts
  for select to authenticated using (can_play_game(game));
drop policy if exists "heart games you can play" on maker_hearts;
create policy "heart games you can play" on maker_hearts
  for insert to authenticated with check (user_id = auth.uid() and can_play_game(game));
drop policy if exists "take your heart back" on maker_hearts;
create policy "take your heart back" on maker_hearts
  for delete to authenticated using (user_id = auth.uid());
revoke update on maker_hearts from authenticated;

create table if not exists maker_comments (
  id bigint generated always as identity primary key,
  game uuid not null references maker_shared (game) on delete cascade,
  author uuid not null default auth.uid() references profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 200),
  created_at timestamptz not null default now()
);
create index if not exists maker_comments_game on maker_comments (game, created_at);
alter table maker_comments enable row level security;
drop policy if exists "see comments on games you can play" on maker_comments;
create policy "see comments on games you can play" on maker_comments
  for select to authenticated using (can_play_game(game));
drop policy if exists "comment on games you can play" on maker_comments;
create policy "comment on games you can play" on maker_comments
  for insert to authenticated with check (
    author = auth.uid() and can_play_game(game) and may_post_to_feed()
    and (select count(*) from maker_comments c where c.author = auth.uid() and c.created_at > now() - interval '1 hour') < 30
  );
drop policy if exists "delete your comments, or any on your game" on maker_comments;
create policy "delete your comments, or any on your game" on maker_comments
  for delete to authenticated using (
    author = auth.uid() or exists (select 1 from maker_shared s where s.game = maker_comments.game and s.owner = auth.uid())
  );
revoke update on maker_comments from authenticated;
drop trigger if exists maker_comments_clean_words on maker_comments;
create trigger maker_comments_clean_words before insert on maker_comments
  for each row execute function clean_message_words();

-- ----- Recently played (only you see yours) -----
create table if not exists maker_plays (
  user_id uuid not null default auth.uid() references profiles (id) on delete cascade,
  game uuid not null references maker_shared (game) on delete cascade,
  played_at timestamptz not null default now(),
  primary key (user_id, game)
);
alter table maker_plays enable row level security;
drop policy if exists "your plays" on maker_plays;
create policy "your plays" on maker_plays
  for select to authenticated using (user_id = auth.uid());
drop policy if exists "say you played a game" on maker_plays;
create policy "say you played a game" on maker_plays
  for insert to authenticated with check (user_id = auth.uid() and can_play_game(game));
drop policy if exists "played it again" on maker_plays;
create policy "played it again" on maker_plays
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "forget a play" on maker_plays;
create policy "forget a play" on maker_plays
  for delete to authenticated using (user_id = auth.uid());

-- ----- The list: shared games you can play (yours too), newest first -----
-- (without the game itself: that's loaded when you play it)
create or replace function friend_games()
returns table (game uuid, owner uuid, title text, thumbnail text, allow_remix boolean,
  remixed_from_owner uuid, remixed_from_title text, updated_at timestamptz, hearts integer, my_heart boolean, comments integer, played_at timestamptz)
language sql stable security definer set search_path = public as $$
  select s.game, s.owner, s.title, s.thumbnail, s.allow_remix, s.remixed_from_owner, s.remixed_from_title, s.updated_at,
    (select count(*)::integer from maker_hearts h where h.game = s.game),
    exists (select 1 from maker_hearts h where h.game = s.game and h.user_id = auth.uid()),
    (select count(*)::integer from maker_comments c where c.game = s.game),
    (select p.played_at from maker_plays p where p.game = s.game and p.user_id = auth.uid())
  from maker_shared s
  where s.owner = auth.uid() or (are_friends(auth.uid(), s.owner) and not is_blocked_between(auth.uid(), s.owner))
  order by s.updated_at desc
  limit 200;
$$;
revoke execute on function friend_games() from public, anon;
grant execute on function friend_games() to authenticated;

-- ----- Remix: your own copy of a friend's game (if they said so) -----
create or replace function remix_game(shared uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  s maker_shared;
  new_id uuid := gen_random_uuid();
begin
  if auth.uid() is null then raise exception 'Not logged in.'; end if;
  select * into s from maker_shared where game = shared;
  if not found or not can_play_game(shared) then raise exception 'That game isn''t shared with you.'; end if;
  if not s.allow_remix and s.owner <> auth.uid() then
    raise exception 'Its maker hasn''t said it can be remixed.';
  end if;
  -- (the limit of 20 games still counts: limit_drawings)
  insert into drawings (id, owner, title, state, pictures, thumbnail, kind, remixed_from, remixed_from_owner, remixed_from_title)
  values (new_id, auth.uid(), left('Remix of ' || s.title, 60), s.state, s.pictures, s.thumbnail, 'maker', s.game, s.owner, s.title);
  return new_id;
end $$;
revoke execute on function remix_game(uuid) from public, anon;
grant execute on function remix_game(uuid) to authenticated;

-- ===== Update 29: building a Maker game together =====
drop function if exists my_inbox();
create function my_inbox()
returns table (
  drawing_id uuid, title text, thumbnail text,
  from_id uuid, from_name text, from_username text, sent_at timestamptz, kind text
)
language sql stable security definer set search_path = public as $$
  select d.id, d.title, d.thumbnail, p.id, p.display_name, p.username, m.created_at, d.kind
  from drawing_members m
  join drawings d on d.id = m.drawing_id
  left join profiles p on p.id = m.invited_by
  where m.user_id = auth.uid() and m.status = 'pending'
  order by m.created_at desc;
$$;
revoke execute on function my_inbox() from public, anon;
grant execute on function my_inbox() to authenticated;

-- ===== Update 30: Sunrise World (your own island) =====
create table if not exists worlds (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references profiles (id) on delete cascade,
  name text not null default 'My island' check (char_length(name) between 1 and 40),
  theme text not null default 'meadow' check (theme in ('meadow', 'autumn', 'snow', 'tropical')),
  settings jsonb not null default '{}' check (octet_length(settings::text) < 8000),
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists worlds_owner on worlds (owner, updated_at desc);
alter table worlds enable row level security;

create table if not exists world_chunks (
  world uuid not null references worlds (id) on delete cascade,
  cx integer not null constraint world_chunks_cx_check check (cx between -2048 and 2047), -- (update 34: the big world)
  cz integer not null constraint world_chunks_cz_check check (cz between -2048 and 2047),
  data jsonb not null check (octet_length(data::text) < 65000),
  updated_at timestamptz not null default now(),
  primary key (world, cx, cz)
);
alter table world_chunks enable row level security;

-- Is it your world? (visiting and building together come later: this is where they'll go)
create or replace function can_edit_world(w uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from worlds where id = w and owner = auth.uid());
$$;
revoke execute on function can_edit_world(uuid) from public, anon;
grant execute on function can_edit_world(uuid) to authenticated;

drop policy if exists "your worlds" on worlds;
create policy "your worlds" on worlds for select to authenticated using (owner = auth.uid());
drop policy if exists "make a world" on worlds;
create policy "make a world" on worlds for insert to authenticated
  with check (owner = auth.uid() and (select count(*) from worlds w where w.owner = auth.uid()) < 5);
drop policy if exists "change your world" on worlds;
create policy "change your world" on worlds for update to authenticated using (owner = auth.uid()) with check (owner = auth.uid());
drop policy if exists "delete your world" on worlds;
create policy "delete your world" on worlds for delete to authenticated using (owner = auth.uid());
-- (only these can change: not the owner or the id)
revoke update on worlds from authenticated, anon;
grant update (name, theme, settings) on worlds to authenticated;

drop policy if exists "your world's pieces" on world_chunks;
create policy "your world's pieces" on world_chunks for select to authenticated using (can_edit_world(world));
drop policy if exists "add pieces to your world" on world_chunks;
create policy "add pieces to your world" on world_chunks for insert to authenticated
  with check (can_edit_world(world) and (select count(*) from world_chunks c where c.world = world_chunks.world) < 400);
drop policy if exists "change your world's pieces" on world_chunks;
create policy "change your world's pieces" on world_chunks for update to authenticated using (can_edit_world(world)) with check (can_edit_world(world));
drop policy if exists "remove your world's pieces" on world_chunks;
create policy "remove your world's pieces" on world_chunks for delete to authenticated using (can_edit_world(world));
revoke update on world_chunks from authenticated, anon;
grant update (data) on world_chunks to authenticated;

-- Every change: a new time (careful saving uses it), and the world's time too
create or replace function world_touch() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.updated_at = now();
  return new;
end $$;
revoke execute on function world_touch() from public, anon, authenticated;
drop trigger if exists worlds_touch on worlds;
create trigger worlds_touch before update on worlds for each row execute function world_touch();
drop trigger if exists world_chunks_touch on world_chunks;
create trigger world_chunks_touch before update on world_chunks for each row execute function world_touch();

-- Its name goes through the rude-word filter
create or replace function clean_world_name() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.name := clean_words(new.name);
  return new;
end $$;
revoke execute on function clean_world_name() from public, anon, authenticated;
drop trigger if exists worlds_clean_name on worlds;
create trigger worlds_clean_name before insert or update of name on worlds for each row execute function clean_world_name();

-- ===== Update 31: Sunrise World coins, quests and the shop =====
--
-- Coins live on the server, so nobody can make them up:
--   coin_ledger: every coin in or out (+ for a quest, - for buying), and
--     only these functions can write it. Your coins = the sum of yours.
--   quests: things to do (set here, in SQL). quest_board() works out how
--     far you are, from what's really on the server (your drawings, games,
--     friends, messages, island). claim_quest() checks it again and pays
--     once (quest_claims: one row per quest per day/week/ever).
--   shop_items: what's for sale and its price (set here, in SQL; the app
--     only shows them). buy_item() checks the price and your coins and
--     writes the ledger and your inventory together.
--   A shop thing on your island, or a shop colour on your avatar, has to be
--     yours (bought): checked when your island or look is saved.
-- Coins are only for fun: no real money, ever. (docs/WORLD-PLAN.md)
-- Run it after update 30. Safe to run more than once.

-- ----- The coins -----
create table if not exists coin_ledger (
  id bigint generated always as identity primary key,
  user_id uuid not null references profiles (id) on delete cascade,
  amount integer not null check (amount <> 0 and amount between -100000 and 100000),
  reason text not null check (char_length(reason) between 1 and 60),
  ref text check (ref is null or char_length(ref) <= 60),
  at timestamptz not null default now()
);
create index if not exists coin_ledger_user on coin_ledger (user_id, at desc);
alter table coin_ledger enable row level security;
drop policy if exists "your coins" on coin_ledger;
create policy "your coins" on coin_ledger for select to authenticated using (user_id = auth.uid());
-- (nobody writes it directly: only claim_quest and buy_item, below)
revoke insert, update, delete on coin_ledger from authenticated, anon;

create or replace function my_coins() returns integer
language sql stable security definer set search_path = public as $$
  select coalesce(sum(amount), 0)::integer from coin_ledger where user_id = auth.uid();
$$;
revoke execute on function my_coins() from public, anon;
grant execute on function my_coins() to authenticated;

-- ----- The shop -----
create table if not exists shop_items (
  id text primary key check (id ~ '^[a-z]+\.[a-zA-Z0-9_]{1,40}$'),
  kind text not null check (kind in ('thing', 'outfit')),
  name text not null check (char_length(name) between 1 and 40),
  price integer not null check (price between 0 and 100000),
  active boolean not null default true,
  sort integer not null default 0
);
alter table shop_items enable row level security;
drop policy if exists "the shop" on shop_items;
create policy "the shop" on shop_items for select to authenticated using (true);
revoke insert, update, delete on shop_items from authenticated, anon;

insert into shop_items (id, kind, name, price, sort) values
  ('furniture.couch', 'thing', 'Sofa', 60, 10),
  ('furniture.couch_pillows', 'thing', 'Sofa with cushions', 75, 11),
  ('furniture.armchair', 'thing', 'Armchair', 40, 12),
  ('furniture.armchair_pillows', 'thing', 'Armchair with cushions', 50, 13),
  ('furniture.bed_single_A', 'thing', 'Single bed', 50, 14),
  ('furniture.bed_double_A', 'thing', 'Double bed', 80, 15),
  ('furniture.lamp_standing', 'thing', 'Standing lamp', 30, 16),
  ('furniture.rug_oval_A', 'thing', 'Round rug', 25, 17),
  ('furniture.rug_rectangle_stripes_A', 'thing', 'Striped rug', 30, 18),
  ('furniture.cabinet_medium_decorated', 'thing', 'Cabinet with things', 45, 19),
  ('furniture.shelf_B_large_decorated', 'thing', 'Shelf with things', 45, 20),
  ('city.car_taxi', 'thing', 'Taxi', 120, 21),
  ('city.car_police', 'thing', 'Police car', 120, 22),
  ('city.watertower', 'thing', 'Water tower', 150, 23),
  ('cape.gold', 'outfit', 'Gold cape', 40, 40),
  ('cape.red', 'outfit', 'Red cape', 30, 41),
  ('cape.mint', 'outfit', 'Mint cape', 30, 42),
  ('cape.navy', 'outfit', 'Navy cape', 30, 43),
  ('cape.white', 'outfit', 'White cape', 30, 44),
  ('cape.rainbow', 'outfit', 'Rainbow cape', 80, 45),
  ('hat.gold', 'outfit', 'Gold hat', 40, 50),
  ('hat.pink', 'outfit', 'Pink hat', 30, 51),
  ('hat.sky', 'outfit', 'Sky blue hat', 30, 52),
  ('hat.green', 'outfit', 'Green hat', 30, 53)
on conflict (id) do update set kind = excluded.kind, name = excluded.name, price = excluded.price, sort = excluded.sort;

create table if not exists inventory (
  user_id uuid not null references profiles (id) on delete cascade,
  item text not null references shop_items (id) on delete cascade,
  got_at timestamptz not null default now(),
  primary key (user_id, item)
);
alter table inventory enable row level security;
drop policy if exists "your things" on inventory;
create policy "your things" on inventory for select to authenticated using (user_id = auth.uid());
revoke insert, update, delete on inventory from authenticated, anon;

-- Buy something: the price from the shop, your coins checked, then the
-- ledger and your inventory, together. Gives back your coins after.
create or replace function buy_item(p_item text) returns integer
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  cost integer;
  have integer;
begin
  if me is null then raise exception 'Sign in first.'; end if;
  -- (one purchase or claim at a time for each person: no spending twice)
  perform pg_advisory_xact_lock(hashtext('coins:' || me::text));
  select price into cost from shop_items where id = p_item and active;
  if cost is null then raise exception 'That isn''t in the shop.'; end if;
  if exists (select 1 from inventory where user_id = me and item = p_item) then raise exception 'You already have it.'; end if;
  select coalesce(sum(amount), 0) into have from coin_ledger where user_id = me;
  if have < cost then raise exception 'Not enough coins (it costs %, you have %).', cost, have; end if;
  if cost > 0 then insert into coin_ledger (user_id, amount, reason, ref) values (me, -cost, 'Bought', p_item); end if;
  insert into inventory (user_id, item) values (me, p_item);
  return have - cost;
end $$;
revoke execute on function buy_item(text) from public, anon;
grant execute on function buy_item(text) to authenticated;

-- ----- Quests -----
create table if not exists quests (
  id text primary key check (id ~ '^q\.[a-z0-9_]{1,40}$'),
  name text not null check (char_length(name) between 1 and 60),
  about text not null default '',
  reward integer not null check (reward between 1 and 1000),
  period text not null check (period in ('once', 'day', 'week')),
  measure text not null,
  goal integer not null check (goal >= 1),
  active boolean not null default true,
  sort integer not null default 0
);
alter table quests enable row level security;
drop policy if exists "the quests" on quests;
create policy "the quests" on quests for select to authenticated using (true);
revoke insert, update, delete on quests from authenticated, anon;

insert into quests (id, name, about, reward, period, measure, goal, sort) values
  ('q.island', 'Your own island', 'Open My World: your island is made for you.', 25, 'once', 'worlds', 1, 1),
  ('q.name_island', 'Name your island', 'Give it a name of your own (tap its name at the top).', 10, 'once', 'island_named', 1, 2),
  ('q.build_island', 'Build it up', 'Have 50 things on your island (trees count!).', 30, 'once', 'island_things', 50, 3),
  ('q.first_drawing', 'Your first drawing', 'Draw something and save it.', 20, 'once', 'drawings', 1, 4),
  ('q.five_drawings', 'Five drawings', 'Have 5 drawings saved.', 50, 'once', 'drawings', 5, 5),
  ('q.first_game', 'Make a game', 'Make a game of your own in Maker.', 30, 'once', 'games', 1, 6),
  ('q.share_game', 'Share a game', 'Share one of your games with your friends.', 40, 'once', 'shared_games', 1, 7),
  ('q.first_friend', 'A friend', 'Make a friend on Sunrise.', 20, 'once', 'friends', 1, 8),
  ('q.three_friends', 'Three friends', 'Have 3 friends on Sunrise.', 40, 'once', 'friends', 3, 9),
  ('q.day_drawing', 'Draw today', 'Draw something (or change a drawing) today.', 10, 'day', 'drawn', 1, 20),
  ('q.day_message', 'Say hi today', 'Send a message today.', 5, 'day', 'messages', 1, 21),
  ('q.day_build', 'Build today', 'Change something on your island today.', 10, 'day', 'island_changed', 1, 22),
  ('q.day_play', 'Play a friend''s game', 'Play one of your friends'' games today.', 10, 'day', 'played_games', 1, 23),
  ('q.week_drawings', 'Three this week', 'Make 3 new drawings this week.', 30, 'week', 'drawings', 3, 30),
  ('q.week_games', 'Game week', 'Play 3 of your friends'' games this week.', 25, 'week', 'played_games', 3, 31)
on conflict (id) do update set name = excluded.name, about = excluded.about, reward = excluded.reward, period = excluded.period, measure = excluded.measure, goal = excluded.goal, sort = excluded.sort;

create table if not exists quest_claims (
  user_id uuid not null references profiles (id) on delete cascade,
  quest text not null references quests (id) on delete cascade,
  period_key text not null,
  at timestamptz not null default now(),
  primary key (user_id, quest, period_key)
);
alter table quest_claims enable row level security;
drop policy if exists "your claims" on quest_claims;
create policy "your claims" on quest_claims for select to authenticated using (user_id = auth.uid());
revoke insert, update, delete on quest_claims from authenticated, anon;

-- Days and weeks start at midnight Sydney time (change it here for another place)
create or replace function quest_zone() returns text language sql immutable as $$ select 'Australia/Sydney' $$;
-- When this period started, and its name ('ever', '2026-12-31', 'week 2026-12-28')
create or replace function quest_period(p text, out starts timestamptz, out label text)
language plpgsql stable set search_path = public as $$
declare
  today date := (now() at time zone quest_zone())::date;
  monday date := today - ((extract(isodow from today)::integer) - 1);
begin
  if p = 'day' then
    starts := today::timestamp at time zone quest_zone();
    label := today::text;
  elsif p = 'week' then
    starts := monday::timestamp at time zone quest_zone();
    label := 'week ' || monday::text;
  else
    starts := '-infinity';
    label := 'ever';
  end if;
end $$;

-- How far someone is with one measure, since a time (counted on the server)
create or replace function quest_measure(me uuid, m text, since timestamptz) returns integer
language plpgsql stable security definer set search_path = public as $$
declare
  n integer := 0;
begin
  if m = 'worlds' then
    select count(*) into n from worlds where owner = me;
  elsif m = 'island_named' then
    select count(*) into n from worlds where owner = me and name <> 'My island';
  elsif m = 'island_things' then
    select coalesce(max(things), 0) into n from (
      select sum(case when jsonb_typeof(c.data -> 'objects') = 'array' then jsonb_array_length(c.data -> 'objects') else 0 end) as things
      from worlds w join world_chunks c on c.world = w.id where w.owner = me group by w.id) t;
  elsif m = 'island_changed' then
    select count(*) into n from worlds w join world_chunks c on c.world = w.id where w.owner = me and c.updated_at >= since;
  elsif m = 'drawings' then
    select count(*) into n from drawings where owner = me and kind = 'drawing' and thumbnail is not null and created_at >= since;
  elsif m = 'drawn' then
    select count(*) into n from drawings where owner = me and kind = 'drawing' and thumbnail is not null and updated_at >= since;
  elsif m = 'games' then
    select count(*) into n from drawings where owner = me and kind = 'maker' and created_at >= since;
  elsif m = 'shared_games' then
    select count(*) into n from maker_shared where owner = me and shared_at >= since;
  elsif m = 'friends' then
    select count(*) into n from friendships where status = 'accepted' and (requester = me or addressee = me);
  elsif m = 'messages' then
    select count(*) into n from messages where sender = me and created_at >= since;
  elsif m = 'played_games' then
    select count(*) into n from maker_plays p join maker_shared s on s.game = p.game where p.user_id = me and s.owner <> me and p.played_at >= since;
  end if;
  return n;
end $$;
revoke execute on function quest_measure(uuid, text, timestamptz) from public, anon, authenticated;

-- Your quests: how far you are, and whether you've had the coins
create or replace function quest_board()
returns table (id text, name text, about text, reward integer, period text, goal integer, progress integer, claimed boolean)
language plpgsql stable security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  q record;
  p record;
begin
  if me is null then return; end if;
  for q in select * from quests where active order by sort, quests.id loop
    select * into p from quest_period(q.period);
    id := q.id; name := q.name; about := q.about; reward := q.reward; period := q.period; goal := q.goal;
    progress := least(quest_measure(me, q.measure, p.starts), q.goal);
    claimed := exists (select 1 from quest_claims c where c.user_id = me and c.quest = q.id and c.period_key = p.label);
    return next;
  end loop;
end $$;
revoke execute on function quest_board() from public, anon;
grant execute on function quest_board() to authenticated;

-- Have a quest's coins: only when it's done, and once (each day, week or ever)
create or replace function claim_quest(p_quest text) returns integer
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  q quests;
  p record;
begin
  if me is null then raise exception 'Sign in first.'; end if;
  perform pg_advisory_xact_lock(hashtext('coins:' || me::text));
  select * into q from quests where id = p_quest and active;
  if q.id is null then raise exception 'No such quest.'; end if;
  select * into p from quest_period(q.period);
  if quest_measure(me, q.measure, p.starts) < q.goal then raise exception 'Not done yet.'; end if;
  insert into quest_claims (user_id, quest, period_key) values (me, q.id, p.label)
    on conflict do nothing;
  if not found then raise exception 'You''ve had those coins already.'; end if;
  insert into coin_ledger (user_id, amount, reason, ref) values (me, q.reward, 'Quest', q.id);
  return (select coalesce(sum(amount), 0)::integer from coin_ledger where user_id = me);
end $$;
revoke execute on function claim_quest(text) from public, anon;
grant execute on function claim_quest(text) to authenticated;

-- ----- Shop things and colours have to be yours -----
-- Every shop id named in some JSON (a piece of an island, a world's
-- settings), and how many times
create or replace function shop_refs(j jsonb) returns table (item text, n integer)
language sql stable security definer set search_path = public as $$
  select s.id, count(*)::integer
  from jsonb_path_query(coalesce(j, '{}'::jsonb), 'strict $.**') v
  join shop_items s on jsonb_typeof(v) = 'string' and s.id = v #>> '{}'
  group by s.id;
$$;
revoke execute on function shop_refs(jsonb) from public, anon, authenticated;
-- New ones (more than there were before) must be in the owner's inventory.
-- (things placed before the shop existed stay where they are)
create or replace function shop_check(owner uuid, before jsonb, after jsonb) returns void
language plpgsql stable security definer set search_path = public as $$
declare
  missing text;
begin
  select a.item into missing
  from shop_refs(after) a left join shop_refs(before) b on b.item = a.item
  where a.n > coalesce(b.n, 0) and not exists (select 1 from inventory i where i.user_id = owner and i.item = a.item)
  limit 1;
  if missing is not null then raise exception 'That''s from the shop (%): buy it first.', missing; end if;
end $$;
revoke execute on function shop_check(uuid, jsonb, jsonb) from public, anon, authenticated;

create or replace function world_chunk_shop_check() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform shop_check((select owner from worlds where id = new.world), case when tg_op = 'UPDATE' then old.data else null end, new.data);
  return new;
end $$;
revoke execute on function world_chunk_shop_check() from public, anon, authenticated;
drop trigger if exists world_chunks_shop on world_chunks;
create trigger world_chunks_shop before insert or update on world_chunks for each row execute function world_chunk_shop_check();

create or replace function world_settings_shop_check() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform shop_check(new.owner, case when tg_op = 'UPDATE' then old.settings else null end, new.settings);
  return new;
end $$;
revoke execute on function world_settings_shop_check() from public, anon, authenticated;
drop trigger if exists worlds_shop on worlds;
create trigger worlds_shop before insert or update on worlds for each row execute function world_settings_shop_check();

-- ===== Update 32: Sunrise World Model Maker =====
--
-- A model is a list of parts (boxes, balls, cylinders, cones, wedges,
-- drawn shapes; where, how big, turned, colour, material): numbers, never
-- code, and small. Only you can see or change your models for now
-- (visiting comes later). Up to 30 models each, 200 parts a model; the
-- name goes through the rude-word filter. (docs/WORLD-PLAN.md)
-- Run it after update 31. Safe to run more than once.

create table if not exists custom_models (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references profiles (id) on delete cascade,
  name text not null default 'My model' check (char_length(name) between 1 and 40),
  parts jsonb not null constraint custom_models_parts_size check ( -- (update 36: 250,000 bytes, for edited parts)
    jsonb_typeof(parts) = 'object'
    and jsonb_typeof(parts -> 'parts') = 'array'
    and jsonb_array_length(parts -> 'parts') between 1 and 200
    and octet_length(parts::text) < 250000
  ),
  thumbnail text check (thumbnail is null or (thumbnail like 'data:image/%' and octet_length(thumbnail) < 100000)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists custom_models_owner on custom_models (owner, updated_at desc);
alter table custom_models enable row level security;

drop policy if exists "your models" on custom_models;
create policy "your models" on custom_models for select to authenticated using (owner = auth.uid());
drop policy if exists "make a model" on custom_models;
create policy "make a model" on custom_models for insert to authenticated
  with check (owner = auth.uid() and (select count(*) from custom_models m where m.owner = auth.uid()) < 30);
drop policy if exists "change your model" on custom_models;
create policy "change your model" on custom_models for update to authenticated using (owner = auth.uid()) with check (owner = auth.uid());
drop policy if exists "delete your model" on custom_models;
create policy "delete your model" on custom_models for delete to authenticated using (owner = auth.uid());
revoke update on custom_models from authenticated, anon;
grant update (name, parts, thumbnail) on custom_models to authenticated;

-- A new time on every change, and the name through the filter
create or replace function custom_model_touch() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.updated_at = now();
  new.name := clean_words(new.name);
  return new;
end $$;
revoke execute on function custom_model_touch() from public, anon, authenticated;
drop trigger if exists custom_models_touch on custom_models;
create trigger custom_models_touch before insert or update on custom_models for each row execute function custom_model_touch();

-- ===== Update 33: Sunrise World visits and building together =====
--
-- Friends can visit each other's islands (look, walk about, play its
-- adventures) but not change anything. You choose: friends can visit, or
-- nobody (worlds.visitors). You can let friends build too (world_members:
-- builders); they take turns (the app shows whose turn it is).
-- Everyone on an island sees each other move: a live channel
-- "world:<id>", only for people who can visit it.
-- Visitors see your paintings, models, stickers, badges and games on your
-- island (only the ones you put there), through the functions below.
-- clean_texts: words people typed (signs, names, what characters say)
-- through the rude-word filter, before a visitor sees them.
-- Run it after update 32. Safe to run more than once.

alter table worlds add column if not exists visitors text not null default 'friends';
alter table worlds drop constraint if exists worlds_visitors_check;
alter table worlds add constraint worlds_visitors_check check (visitors in ('friends', 'nobody'));
revoke update on worlds from authenticated, anon;
grant update (name, theme, settings, visitors) on worlds to authenticated;

-- Builders: friends you let build on your island (up to 8)
create table if not exists world_members (
  world uuid not null references worlds (id) on delete cascade,
  member uuid not null references profiles (id) on delete cascade,
  role text not null default 'build' check (role in ('build')),
  added_at timestamptz not null default now(),
  primary key (world, member)
);
alter table world_members enable row level security;

-- Can change it: the owner, or a builder who's still their friend
create or replace function can_edit_world(w uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from worlds where id = w and owner = auth.uid())
    or exists (
      select 1 from world_members m join worlds x on x.id = m.world
      where m.world = w and m.member = auth.uid() and are_friends(x.owner, auth.uid()) and not is_blocked_between(x.owner, auth.uid())
    );
$$;
revoke execute on function can_edit_world(uuid) from public, anon;
grant execute on function can_edit_world(uuid) to authenticated;

-- Can visit it: anyone who can change it, or a friend (if friends may visit)
create or replace function can_visit_world(w uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select can_edit_world(w)
    or exists (
      select 1 from worlds x
      where x.id = w and x.visitors = 'friends' and x.owner <> auth.uid()
        and are_friends(x.owner, auth.uid()) and not is_blocked_between(x.owner, auth.uid())
    );
$$;
revoke execute on function can_visit_world(uuid) from public, anon;
grant execute on function can_visit_world(uuid) to authenticated;

drop policy if exists "friends' worlds" on worlds;
create policy "friends' worlds" on worlds for select to authenticated using (can_visit_world(id));
drop policy if exists "your world's pieces" on world_chunks;
create policy "your world's pieces" on world_chunks for select to authenticated using (can_visit_world(world));

-- (how many builders: counted without the policies, which would ask again and again)
create or replace function world_builders(w uuid) returns integer
language sql stable security definer set search_path = public as $$
  select count(*)::integer from world_members where world = w;
$$;
revoke execute on function world_builders(uuid) from public, anon;
grant execute on function world_builders(uuid) to authenticated;
drop policy if exists "builders: see" on world_members;
create policy "builders: see" on world_members for select to authenticated
  using (member = auth.uid() or exists (select 1 from worlds x where x.id = world and x.owner = auth.uid()));
drop policy if exists "builders: add a friend" on world_members;
create policy "builders: add a friend" on world_members for insert to authenticated
  with check (
    exists (select 1 from worlds x where x.id = world and x.owner = auth.uid())
    and member <> auth.uid() and are_friends(auth.uid(), member)
    and world_builders(world) < 8
  );
drop policy if exists "builders: remove" on world_members;
create policy "builders: remove" on world_members for delete to authenticated
  using (member = auth.uid() or exists (select 1 from worlds x where x.id = world and x.owner = auth.uid()));
revoke update on world_members from authenticated, anon;

-- Friends' islands you can visit (and whether you can build there)
create or replace function friend_worlds()
returns table (id uuid, owner uuid, name text, updated_at timestamptz, can_build boolean)
language sql stable security definer set search_path = public as $$
  select w.id, w.owner, w.name, w.updated_at, can_edit_world(w.id)
  from worlds w
  where w.owner <> auth.uid() and can_visit_world(w.id)
  order by w.updated_at desc
  limit 100;
$$;
revoke execute on function friend_worlds() from public, anon;
grant execute on function friend_worlds() to authenticated;

-- The live channel ("world:<id>"): only people who can visit
create or replace function world_of_topic(topic text) returns uuid
language sql immutable set search_path = public as $$
  select case
    when topic ~ '^world:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    then substring(topic from 7)::uuid
  end;
$$;
drop policy if exists "world visitors can listen" on realtime.messages;
create policy "world visitors can listen" on realtime.messages for select to authenticated
  using (can_visit_world(world_of_topic(realtime.topic())));
drop policy if exists "world visitors can send" on realtime.messages;
create policy "world visitors can send" on realtime.messages for insert to authenticated
  with check (can_visit_world(world_of_topic(realtime.topic())));
-- (update 35: the big world's live channels, one each square km: anyone logged in)
drop policy if exists "the big world: everyone can listen" on realtime.messages;
create policy "the big world: everyone can listen" on realtime.messages for select to authenticated
  using (realtime.topic() ~ '^world:big:-?[0-9]{1,3}:-?[0-9]{1,3}$');
drop policy if exists "the big world: everyone can send" on realtime.messages;
create policy "the big world: everyone can send" on realtime.messages for insert to authenticated
  with check (realtime.topic() ~ '^world:big:-?[0-9]{1,3}:-?[0-9]{1,3}$');

-- ----- What's on an island, for its visitors -----
-- (the owner and the builders: whose things can be shown there)
create or replace function world_team(w uuid) returns setof uuid
language sql stable security definer set search_path = public as $$
  select owner from worlds where id = w
  union select member from world_members where world = w;
$$;
revoke execute on function world_team(uuid) from public, anon, authenticated;
-- Every thing on it: its id ("a") and what it shows ("ref")
create or replace function world_objects(w uuid) returns table (a text, ref text)
language sql stable security definer set search_path = public as $$
  select o ->> 'a', o ->> 'ref'
  from world_chunks c, jsonb_array_elements(case when jsonb_typeof(c.data -> 'objects') = 'array' then c.data -> 'objects' else '[]'::jsonb end) o
  where c.world = w;
$$;
revoke execute on function world_objects(uuid) from public, anon, authenticated;

create or replace function world_models(w uuid) returns table (id uuid, name text, parts jsonb, thumbnail text)
language sql stable security definer set search_path = public as $$
  select m.id, m.name, m.parts, m.thumbnail from custom_models m
  where can_visit_world(w)
    and m.owner in (select world_team(w))
    and ('custom.' || m.id::text) in (select a from world_objects(w));
$$;
revoke execute on function world_models(uuid) from public, anon;
grant execute on function world_models(uuid) to authenticated;

-- Drawings on it: in paintings, posters, TVs… and on models' parts
create or replace function world_drawing_ids(w uuid) returns setof text
language sql stable security definer set search_path = public as $$
  select substring(ref from 3) from world_objects(w) where ref like 'd:%'
  union
  select jsonb_path_query(m.parts, 'lax $.parts[*].d') #>> '{}' from world_models(w) m;
$$;
revoke execute on function world_drawing_ids(uuid) from public, anon, authenticated;
create or replace function world_pictures(w uuid) returns table (id uuid, title text, thumbnail text)
language sql stable security definer set search_path = public as $$
  select d.id, d.title, d.thumbnail from drawings d
  where can_visit_world(w) and d.deleted_at is null
    and d.owner in (select world_team(w))
    and d.id::text in (select world_drawing_ids(w));
$$;
revoke execute on function world_pictures(uuid) from public, anon;
grant execute on function world_pictures(uuid) to authenticated;
-- One of them in full (a TV playing an animation)
create or replace function world_drawing(w uuid, d uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select x.state from drawings x
  where can_visit_world(w) and x.id = d and x.deleted_at is null
    and x.owner in (select world_team(w))
    and d::text in (select world_drawing_ids(w));
$$;
revoke execute on function world_drawing(uuid, uuid) from public, anon;
grant execute on function world_drawing(uuid, uuid) to authenticated;
-- A game in an arcade machine on it
create or replace function world_game(w uuid, g uuid) returns table (title text, state jsonb, pictures jsonb, thumbnail text)
language sql stable security definer set search_path = public as $$
  select x.title, x.state, x.pictures, x.thumbnail from drawings x
  where can_visit_world(w) and x.id = g and x.kind = 'maker' and x.deleted_at is null
    and x.owner in (select world_team(w))
    and ('g:' || g::text) in (select ref from world_objects(w));
$$;
revoke execute on function world_game(uuid, uuid) from public, anon;
grant execute on function world_game(uuid, uuid) to authenticated;
create or replace function world_stickers(w uuid) returns table (id bigint, picture text)
language sql stable security definer set search_path = public as $$
  select s.id, s.picture from my_stickers s
  where can_visit_world(w) and s.owner in (select world_team(w))
    and ('s:' || s.id::text) in (select ref from world_objects(w));
$$;
revoke execute on function world_stickers(uuid) from public, anon;
grant execute on function world_stickers(uuid) to authenticated;
create or replace function world_badges(w uuid) returns table (badge text)
language sql stable security definer set search_path = public as $$
  select distinct b.badge from badges b
  where can_visit_world(w) and b.user_id in (select world_team(w))
    and ('b:' || b.badge) in (select ref from world_objects(w));
$$;
revoke execute on function world_badges(uuid) from public, anon;
grant execute on function world_badges(uuid) to authenticated;

-- Words people typed, through the rude-word filter (for visitors)
create or replace function clean_texts(texts text[]) returns text[]
language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(clean_words(left(t, 200)) order by n), '{}')
  from unnest(texts[1:500]) with ordinality as x(t, n);
$$;
revoke execute on function clean_texts(text[]) from public, anon;
grant execute on function clean_texts(text[]) to authenticated;

-- =====================================================================
-- The Farm (update 38: docs/design/GARDEN_FARM_PRD.md, stage 2a; it replaced update 37's garden): a farm game
-- played in a 2D farm screen; crops grown by the server's clock; farm gold, earned gems, a limited exchange into
-- Sunrise coins. Every change by a checked function.
-- =====================================================================
-- ----- Update 37's garden goes -----
do $$
declare f record;
begin
  for f in select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname like 'garden\_%' loop
    execute 'drop function if exists ' || f.sig || ' cascade';
  end loop;
end $$;
drop table if exists garden_pace, garden_requests, garden_claims, garden_picks, garden_basket, garden_plants, garden_kinds cascade;

-- ----- The farm's tables of numbers (the model's rows, below): read by everyone signed in -----
create table if not exists farm_crops (
  id text primary key check (id ~ '^(veg|fruit|flower)\.[a-z_]{1,30}$'),
  name text not null check (char_length(name) between 1 and 40),
  kind text not null check (kind in ('veg', 'fruit', 'flower')),
  level integer not null check (level between 1 and 100),
  rhythm text not null check (char_length(rhythm) between 1 and 10),
  label text not null check (char_length(label) between 1 and 60),
  grow integer not null check (grow > 0), -- (seconds: the first crop)
  regrow integer not null default 0 check (regrow >= 0), -- (seconds: each crop after, for plants that crop again)
  harvests integer not null default 1 check (harvests between 1 and 10),
  fruit integer not null check (fruit between 1 and 1000),
  sell bigint not null check (sell >= 0),
  seed bigint not null check (seed >= 0),
  xp numeric(10, 2) not null check (xp >= 0),
  stage text not null check (char_length(stage) between 1 and 4),
  for_sale boolean not null default false,
  sort integer not null default 0
);
create table if not exists farm_levels (
  level integer primary key check (level between 1 and 100),
  to_next bigint not null check (to_next >= 0), -- (XP from this level to the next)
  total bigint not null check (total >= 0), -- (XP in all to reach this level)
  gold bigint not null check (gold >= 0), -- (what reaching it pays)
  gems integer not null check (gems >= 0),
  task_gold bigint not null check (task_gold >= 0), -- (a daily task's pay at this level)
  task_xp numeric(10, 2) not null check (task_xp >= 0),
  room integer not null check (room >= 0) -- (Sunrise coins a day the exchange's room fills)
);
create table if not exists farm_land (
  plot integer primary key check (plot between 6 and 23), -- (the 7th plot is plot 6)
  level integer not null check (level between 1 and 100),
  price bigint not null check (price >= 0)
);
create table if not exists farm_main_tasks (
  n integer primary key check (n >= 1),
  words text not null check (char_length(words) between 1 and 80),
  what text not null check (what in ('plant', 'harvest', 'sell', 'tend', 'buy', 'exchange', 'feed', 'kinds', 'level', 'plots')),
  target integer not null check (target >= 1),
  gold bigint not null default 0 check (gold >= 0),
  gems integer not null default 0 check (gems >= 0),
  seed text,
  seeds integer not null default 0 check (seeds >= 0),
  bags integer not null default 0 check (bags >= 0)
);
alter table farm_crops enable row level security;
alter table farm_levels enable row level security;
alter table farm_land enable row level security;
alter table farm_main_tasks enable row level security;
drop policy if exists "the crops" on farm_crops;
create policy "the crops" on farm_crops for select to authenticated using (true);
drop policy if exists "the levels" on farm_levels;
create policy "the levels" on farm_levels for select to authenticated using (true);
drop policy if exists "the land" on farm_land;
create policy "the land" on farm_land for select to authenticated using (true);
drop policy if exists "the main tasks" on farm_main_tasks;
create policy "the main tasks" on farm_main_tasks for select to authenticated using (true);
revoke insert, update, delete on farm_crops, farm_levels, farm_land, farm_main_tasks from authenticated, anon;

-- (the numbers model's rows: node tools/farm-economy.mjs --sql; don't edit by hand)
insert into farm_crops (id, name, kind, level, rhythm, label, grow, regrow, harvests, fruit, sell, seed, xp, stage, for_sale, sort) values
  ('veg.radish', 'Radish', 'veg', 1, 'm1', 'back in a minute', 60, 0, 1, 2, 6, 0, 0.05, '2a', true, 1),
  ('veg.potato', 'Potato', 'veg', 1, 'day', 'once a day', 75600, 0, 1, 20, 800, 1600, 72, '2a', true, 2),
  ('veg.cress', 'Cress', 'veg', 2, 'm2', 'back in 2 minutes', 120, 0, 1, 3, 7, 2, 0.1, '2b', true, 3),
  ('veg.carrot', 'Carrot', 'veg', 2, 'h1', 'back in an hour', 3120, 0, 1, 8, 83, 66, 3, '2a', true, 4),
  ('flower.sunflower', 'Sunflowers', 'flower', 3, 'day2', 'every other day', 151200, 0, 1, 24, 1300, 3100, 144, '2a', true, 5),
  ('veg.spring_onion', 'Spring onions', 'veg', 3, 'm5', 'back in 5 minutes', 300, 0, 1, 4, 14, 6, 0.25, '2b', true, 6),
  ('veg.cabbage', 'Cabbage', 'veg', 4, 'day3', 'a few days away', 226800, 0, 1, 28, 1700, 4800, 216, '2a', true, 7),
  ('veg.pumpkin', 'Pumpkin', 'veg', 5, 'week', 'once a week', 540000, 0, 1, 36, 2600, 9400, 504, '2a', true, 8),
  ('veg.lettuce', 'Lettuce', 'veg', 4, 'm10', 'back in 10 minutes', 600, 0, 1, 5, 22, 11, 0.5, '2a', true, 9),
  ('fruit.tomato', 'Tomato', 'fruit', 5, 'night', 'overnight', 37800, 0, 1, 16, 500, 800, 36, '2a', true, 10),
  ('fruit.strawberry', 'Strawberries', 'fruit', 6, 'school', 'morning to after school', 27000, 0, 1, 14, 400, 560, 25.5, '2b', true, 11),
  ('flower.tulip', 'Tulips', 'flower', 7, 'h2', 'back in a couple of hours', 6300, 0, 1, 10, 130, 130, 6, '2a', true, 12)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, level = excluded.level, rhythm = excluded.rhythm, label = excluded.label, grow = excluded.grow, regrow = excluded.regrow, harvests = excluded.harvests, fruit = excluded.fruit, sell = excluded.sell, seed = excluded.seed, xp = excluded.xp, stage = excluded.stage, for_sale = excluded.for_sale, sort = excluded.sort;
insert into farm_levels (level, to_next, total, gold, gems, task_gold, task_xp, room) values
  (1, 12, 0, 0, 0, 3600, 18, 20),
  (2, 55, 12, 3600, 5, 3600, 18, 21),
  (3, 130, 67, 3600, 5, 3600, 18, 21),
  (4, 250, 197, 3600, 5, 3600, 18, 22),
  (5, 410, 447, 3600, 5, 3600, 18, 22),
  (6, 620, 857, 3600, 5, 3600, 18, 23),
  (7, 870, 1477, 3600, 5, 3600, 18, 23),
  (8, 1200, 2347, 3600, 5, 3600, 18, 24),
  (9, 1500, 3547, 3600, 5, 3600, 18, 24),
  (10, 1900, 5047, 3600, 30, 3600, 18, 25),
  (11, 2300, 6947, 4700, 5, 4700, 25.2, 25),
  (12, 2800, 9247, 4700, 5, 4700, 25.2, 26),
  (13, 3400, 12047, 4700, 5, 4700, 25.2, 26),
  (14, 4000, 15447, 4700, 5, 4700, 25.2, 27),
  (15, 4600, 19447, 4700, 5, 4700, 25.2, 27),
  (16, 5300, 24047, 4700, 5, 4700, 25.2, 28),
  (17, 6100, 29347, 4700, 5, 4700, 25.2, 28),
  (18, 6900, 35447, 4700, 5, 4700, 25.2, 29),
  (19, 7800, 42347, 4700, 5, 4700, 25.2, 29),
  (20, 8700, 50147, 4700, 30, 4700, 25.2, 30),
  (21, 9700, 58847, 4700, 5, 4700, 25.2, 30),
  (22, 11000, 68547, 4700, 5, 4700, 25.2, 31),
  (23, 12000, 79547, 4700, 5, 4700, 25.2, 31),
  (24, 13000, 91547, 4700, 5, 4700, 25.2, 32),
  (25, 14000, 104547, 4700, 5, 4700, 25.2, 32),
  (26, 16000, 118547, 5800, 5, 5800, 32.4, 33),
  (27, 17000, 134547, 5800, 5, 5800, 32.4, 33),
  (28, 18000, 151547, 5800, 5, 5800, 32.4, 34),
  (29, 20000, 169547, 5800, 5, 5800, 32.4, 34),
  (30, 21000, 189547, 5800, 30, 5800, 32.4, 35),
  (31, 23000, 210547, 5800, 5, 5800, 32.4, 35),
  (32, 25000, 233547, 5800, 5, 5800, 32.4, 36),
  (33, 26000, 258547, 5800, 5, 5800, 32.4, 36),
  (34, 28000, 284547, 5800, 5, 5800, 32.4, 37),
  (35, 30000, 312547, 5800, 5, 5800, 32.4, 37),
  (36, 32000, 342547, 5800, 5, 5800, 32.4, 38),
  (37, 34000, 374547, 5800, 5, 5800, 32.4, 38),
  (38, 36000, 408547, 5800, 5, 5800, 32.4, 39),
  (39, 38000, 444547, 5800, 5, 5800, 32.4, 39),
  (40, 40000, 482547, 5800, 30, 5800, 32.4, 40),
  (41, 42000, 522547, 6800, 5, 6800, 39.6, 40),
  (42, 45000, 564547, 6800, 5, 6800, 39.6, 41),
  (43, 47000, 609547, 6800, 5, 6800, 39.6, 41),
  (44, 50000, 656547, 6800, 5, 6800, 39.6, 42),
  (45, 52000, 706547, 6800, 5, 6800, 39.6, 42),
  (46, 55000, 758547, 6800, 5, 6800, 39.6, 43),
  (47, 57000, 813547, 6800, 5, 6800, 39.6, 43),
  (48, 60000, 870547, 6800, 5, 6800, 39.6, 44),
  (49, 63000, 930547, 6800, 5, 6800, 39.6, 44),
  (50, 66000, 993547, 6800, 30, 6800, 39.6, 45),
  (51, 69000, 1059547, 6800, 5, 6800, 39.6, 45),
  (52, 72000, 1128547, 6800, 5, 6800, 39.6, 46),
  (53, 75000, 1200547, 6800, 5, 6800, 39.6, 46),
  (54, 78000, 1275547, 6800, 5, 6800, 39.6, 47),
  (55, 81000, 1353547, 6800, 5, 6800, 39.6, 47),
  (56, 84000, 1434547, 7900, 5, 7900, 46.8, 48),
  (57, 88000, 1518547, 7900, 5, 7900, 46.8, 48),
  (58, 91000, 1606547, 7900, 5, 7900, 46.8, 49),
  (59, 94000, 1697547, 7900, 5, 7900, 46.8, 49),
  (60, 98000, 1791547, 7900, 30, 7900, 46.8, 50),
  (61, 100000, 1889547, 7900, 5, 7900, 46.8, 50),
  (62, 110000, 1989547, 7900, 5, 7900, 46.8, 51),
  (63, 110000, 2099547, 7900, 5, 7900, 46.8, 51),
  (64, 110000, 2209547, 7900, 5, 7900, 46.8, 52),
  (65, 120000, 2319547, 7900, 5, 7900, 46.8, 52),
  (66, 120000, 2439547, 7900, 5, 7900, 46.8, 53),
  (67, 120000, 2559547, 7900, 5, 7900, 46.8, 53),
  (68, 130000, 2679547, 7900, 5, 7900, 46.8, 54),
  (69, 130000, 2809547, 7900, 5, 7900, 46.8, 54),
  (70, 140000, 2939547, 7900, 30, 7900, 46.8, 55),
  (71, 140000, 3079547, 9000, 5, 9000, 54, 55),
  (72, 150000, 3219547, 9000, 5, 9000, 54, 56),
  (73, 150000, 3369547, 9000, 5, 9000, 54, 56),
  (74, 160000, 3519547, 9000, 5, 9000, 54, 57),
  (75, 160000, 3679547, 9000, 5, 9000, 54, 57),
  (76, 160000, 3839547, 9000, 5, 9000, 54, 58),
  (77, 170000, 3999547, 9000, 5, 9000, 54, 58),
  (78, 170000, 4169547, 9000, 5, 9000, 54, 59),
  (79, 180000, 4339547, 9000, 5, 9000, 54, 59),
  (80, 180000, 4519547, 9000, 30, 9000, 54, 60),
  (81, 190000, 4699547, 9000, 5, 9000, 54, 60),
  (82, 190000, 4889547, 9000, 5, 9000, 54, 60),
  (83, 200000, 5079547, 9000, 5, 9000, 54, 60),
  (84, 210000, 5279547, 9000, 5, 9000, 54, 60),
  (85, 210000, 5489547, 9000, 5, 9000, 54, 60),
  (86, 220000, 5699547, 10000, 5, 10000, 61.2, 60),
  (87, 220000, 5919547, 10000, 5, 10000, 61.2, 60),
  (88, 230000, 6139547, 10000, 5, 10000, 61.2, 60),
  (89, 230000, 6369547, 10000, 5, 10000, 61.2, 60),
  (90, 240000, 6599547, 10000, 30, 10000, 61.2, 60),
  (91, 240000, 6839547, 10000, 5, 10000, 61.2, 60),
  (92, 250000, 7079547, 10000, 5, 10000, 61.2, 60),
  (93, 260000, 7329547, 10000, 5, 10000, 61.2, 60),
  (94, 260000, 7589547, 10000, 5, 10000, 61.2, 60),
  (95, 270000, 7849547, 10000, 5, 10000, 61.2, 60),
  (96, 280000, 8119547, 10000, 5, 10000, 61.2, 60),
  (97, 280000, 8399547, 10000, 5, 10000, 61.2, 60),
  (98, 290000, 8679547, 10000, 5, 10000, 61.2, 60),
  (99, 290000, 8969547, 10000, 5, 10000, 61.2, 60),
  (100, 0, 9259547, 10000, 30, 10000, 61.2, 60)
on conflict (level) do update set to_next = excluded.to_next, total = excluded.total, gold = excluded.gold, gems = excluded.gems, task_gold = excluded.task_gold, task_xp = excluded.task_xp, room = excluded.room;
insert into farm_land (plot, level, price) values
  (6, 3, 14000),
  (7, 5, 36000),
  (8, 7, 58000),
  (9, 9, 79000),
  (10, 11, 100000),
  (11, 13, 120000),
  (12, 15, 140000),
  (13, 17, 170000),
  (14, 19, 190000),
  (15, 21, 210000),
  (16, 23, 230000),
  (17, 25, 250000),
  (18, 28, 270000),
  (19, 31, 300000),
  (20, 34, 320000),
  (21, 37, 340000),
  (22, 40, 360000),
  (23, 44, 380000)
on conflict (plot) do update set level = excluded.level, price = excluded.price;
insert into farm_main_tasks (n, words, what, target, gold, gems, seed, seeds, bags) values
  (1, 'Plant your first seed', 'plant', 1, 0, 10, 'veg.potato', 6, 0),
  (2, 'Harvest a crop', 'harvest', 1, 2000, 10, null, 0, 0),
  (3, 'Sell 10 things', 'sell', 10, 2000, 10, null, 0, 0),
  (4, 'Tend a crop (fix a weed, bug or dry patch)', 'tend', 1, 0, 10, null, 0, 3),
  (5, 'Buy 5 seeds in the Shop', 'buy', 5, 3000, 10, null, 0, 0),
  (6, 'Reach level 3', 'level', 3, 5000, 10, null, 0, 0),
  (7, 'Buy your 7th plot', 'plots', 7, 0, 10, 'flower.sunflower', 6, 0),
  (8, 'Harvest 20 crops', 'harvest', 20, 5000, 10, null, 0, 0),
  (9, 'Grow 3 kinds of crop', 'kinds', 3, 0, 10, 'veg.cabbage', 3, 0),
  (10, 'Use fertiliser', 'feed', 1, 0, 10, null, 0, 3),
  (11, 'Change farm gold into a Sunrise coin', 'exchange', 1, 5000, 10, null, 0, 0),
  (12, 'Reach level 5', 'level', 5, 0, 10, 'veg.pumpkin', 3, 0),
  (13, 'Sell 200 things', 'sell', 200, 10000, 10, null, 0, 0),
  (14, 'Have 9 plots', 'plots', 9, 10000, 10, null, 0, 0),
  (15, 'Fix 20 weeds, bugs or dry patches', 'tend', 20, 0, 10, null, 0, 3),
  (16, 'Harvest 100 crops', 'harvest', 100, 20000, 10, null, 0, 0),
  (17, 'Grow 6 kinds of crop', 'kinds', 6, 0, 10, 'fruit.tomato', 6, 0),
  (18, 'Reach level 8', 'level', 8, 20000, 10, null, 0, 0),
  (19, 'Have 12 plots', 'plots', 12, 30000, 10, null, 0, 0),
  (20, 'Reach level 10', 'level', 10, 0, 10, 'flower.tulip', 6, 0)
on conflict (n) do update set words = excluded.words, what = excluded.what, target = excluded.target, gold = excluded.gold, gems = excluded.gems, seed = excluded.seed, seeds = excluded.seeds, bags = excluded.bags;
-- (end of the numbers model's rows)

-- ----- Each person's farm: read by its owner (stage 3 adds friends); written only by the functions below -----
create table if not exists farm_farms (
  owner uuid primary key references profiles (id) on delete cascade, -- (its row is the person's lock: farm_lock)
  level integer not null default 1 check (level between 1 and 100),
  xp numeric(14, 2) not null default 0 check (xp >= 0), -- (XP in all)
  plots integer not null default 6 check (plots between 6 and 24),
  room numeric(12, 4) not null default 0 check (room >= 0), -- (Sunrise coins the exchange may still change, at room_at)
  room_at timestamptz not null,
  main integer not null default 1, -- (the main task you're on)
  tend_day date, -- (tending's XP today: at most 30)
  tend_xp integer not null default 0,
  made_at timestamptz not null,
  made_day date not null
);
-- (a row for each plot bought; crop null: empty. Read by nobody: when its problems come is hidden until they do)
create table if not exists farm_plots (
  owner uuid not null references profiles (id) on delete cascade,
  plot smallint not null check (plot between 0 and 23),
  crop text references farm_crops (id),
  cycle smallint not null default 0 check (cycle >= 0), -- (which crop of the plant: 0, 1, 2…)
  started timestamptz, -- (this crop's start)
  planted_day date, -- (the day its seed went in: digging it up takes the day's planted count back)
  skip integer not null default 0 check (skip >= 0), -- (seconds fertiliser took off)
  fed smallint not null default 0, -- (a bit for each stage fed)
  problems real[] not null default '{}', -- (when each comes: a share of the growing)
  kinds smallint[] not null default '{}', -- (0 dry, 1 weeds, 2 bugs)
  fixed smallint not null default 0, -- (a bit for each problem fixed)
  primary key (owner, plot)
);
-- (the seed bag (seed.veg.potato), produce (veg.potato), fertiliser)
create table if not exists farm_items (
  owner uuid not null references profiles (id) on delete cascade,
  item text not null check (item ~ '^((seed\.)?(veg|fruit|flower)\.[a-z_]{1,30}|fertiliser)$'),
  count integer not null default 0 check (count between 0 and 1000000),
  primary key (owner, item)
);
-- (the farm's money: gold and gems (earned; bought gems, later, a money of their own); never below zero)
create table if not exists farm_wallet (
  owner uuid not null references profiles (id) on delete cascade,
  money text not null check (money in ('gold', 'gems')),
  balance bigint not null default 0 check (balance >= 0),
  primary key (owner, money)
);
-- (every change to the wallet, with its reason: written only with the wallet (farm_pay); old rows cleared after 90 days)
create table if not exists farm_ledger (
  id bigint generated always as identity primary key,
  owner uuid not null references profiles (id) on delete cascade,
  money text not null check (money in ('gold', 'gems')),
  change bigint not null check (change <> 0),
  reason text not null check (char_length(reason) between 1 and 60),
  request text,
  at timestamptz not null
);
create index if not exists farm_ledger_owner on farm_ledger (owner, at desc);
-- (the day's counts, for the daily tasks: kept 8 days; and lifetime totals, for the main tasks)
create table if not exists farm_counts (
  owner uuid not null references profiles (id) on delete cascade,
  day date not null,
  what text not null check (what in ('plant', 'harvest', 'sell', 'tend', 'buy', 'exchange', 'feed')),
  n integer not null default 0,
  primary key (owner, day, what)
);
create table if not exists farm_totals (
  owner uuid not null references profiles (id) on delete cascade,
  what text not null check (what ~ '^(plant|harvest|sell|tend|buy|exchange|feed|kind:(veg|fruit|flower)\.[a-z_]{1,30})$'),
  n bigint not null default 0,
  primary key (owner, what)
);
-- (once-only things: gift:2026-12-22, task:2026-12-22:2, main:3)
create table if not exists farm_claims (
  owner uuid not null references profiles (id) on delete cascade,
  what text not null check (char_length(what) between 1 and 40),
  at timestamptz not null,
  primary key (owner, what)
);
-- (each request's answer, kept a day: a resent request is answered the same and done once)
create table if not exists farm_requests (
  owner uuid not null references profiles (id) on delete cascade,
  request text not null check (request ~ '^[A-Za-z0-9_-]{8,64}$'),
  answer jsonb not null,
  at timestamptz not null,
  primary key (owner, request)
);
-- (calls a second: at most 5)
create table if not exists farm_pace (
  owner uuid primary key references profiles (id) on delete cascade,
  second timestamptz not null,
  calls integer not null default 0
);
alter table farm_farms enable row level security;
alter table farm_plots enable row level security;
alter table farm_items enable row level security;
alter table farm_wallet enable row level security;
alter table farm_ledger enable row level security;
alter table farm_counts enable row level security;
alter table farm_totals enable row level security;
alter table farm_claims enable row level security;
alter table farm_requests enable row level security;
alter table farm_pace enable row level security;
drop policy if exists "your farm" on farm_farms;
create policy "your farm" on farm_farms for select to authenticated using (owner = auth.uid());
drop policy if exists "your things" on farm_items;
create policy "your things" on farm_items for select to authenticated using (owner = auth.uid());
drop policy if exists "your wallet" on farm_wallet;
create policy "your wallet" on farm_wallet for select to authenticated using (owner = auth.uid());
drop policy if exists "your ledger" on farm_ledger;
create policy "your ledger" on farm_ledger for select to authenticated using (owner = auth.uid());
drop policy if exists "your counts" on farm_counts;
create policy "your counts" on farm_counts for select to authenticated using (owner = auth.uid());
drop policy if exists "your totals" on farm_totals;
create policy "your totals" on farm_totals for select to authenticated using (owner = auth.uid());
drop policy if exists "your claims" on farm_claims;
create policy "your claims" on farm_claims for select to authenticated using (owner = auth.uid());
revoke insert, update, delete on farm_farms, farm_items, farm_wallet, farm_ledger, farm_counts, farm_totals, farm_claims from authenticated, anon;
revoke all on farm_plots, farm_requests, farm_pace from authenticated, anon;
revoke truncate, references, trigger on farm_crops, farm_levels, farm_land, farm_main_tasks, farm_farms, farm_items,
  farm_wallet, farm_ledger, farm_counts, farm_totals, farm_claims from authenticated, anon;

-- ----- The clock and the day: everything reads the time here (the tests move it) -----
create or replace function farm_now() returns timestamptz language sql stable as $$ select now() $$;
revoke execute on function farm_now() from public, anon;
grant execute on function farm_now() to authenticated;
-- (the farm's day: Sydney's date, the quests' day)
create or replace function farm_day() returns date language sql stable set search_path = public as $$
  select (farm_now() at time zone quest_zone())::date
$$;
revoke execute on function farm_day() from public, anon, authenticated;

-- ----- Helpers (not called by the page) -----
-- (your farm's row, locked: every change takes it first, so two calls at once go one after the other)
create or replace function farm_lock(me uuid) returns farm_farms
language plpgsql security definer set search_path = public as $$
declare f farm_farms;
begin
  select * into f from farm_farms where owner = me for update;
  if not found then raise exception 'Your farm isn''t made yet: open it first.'; end if;
  return f;
end $$;
revoke execute on function farm_lock(uuid) from public, anon, authenticated;

-- (money in or out: the wallet and the ledger together; never below zero)
create or replace function farm_pay(me uuid, m text, change bigint, why text, req text) returns bigint
language plpgsql security definer set search_path = public as $$
declare b bigint;
begin
  insert into farm_wallet (owner, money, balance) values (me, m, 0) on conflict do nothing;
  if change = 0 then
    select balance into b from farm_wallet where owner = me and money = m;
    return b;
  end if;
  update farm_wallet set balance = balance + change where owner = me and money = m and balance + change >= 0
    returning balance into b;
  if not found then
    raise exception 'Not enough %.', case m when 'gold' then 'farm gold' else m end;
  end if;
  insert into farm_ledger (owner, money, change, reason, request, at) values (me, m, change, left(why, 60), req, farm_now());
  return b;
end $$;
revoke execute on function farm_pay(uuid, text, bigint, text, text) from public, anon, authenticated;

-- (n more of an item (n may be negative: only if there are enough))
create or replace function farm_give(me uuid, it text, n integer) returns void
language plpgsql security definer set search_path = public as $$
begin
  if n = 0 then return; end if;
  if n > 0 then
    if coalesce((select count from farm_items where owner = me and item = it), 0) + n > 1000000 then
      raise exception 'Your warehouse is full of those: sell or use some first.';
    end if;
    insert into farm_items (owner, item, count) values (me, it, n)
      on conflict (owner, item) do update set count = farm_items.count + n;
  else
    update farm_items set count = count + n where owner = me and item = it and count >= -n;
    if not found then raise exception 'You haven''t got enough of those.'; end if;
  end if;
end $$;
revoke execute on function farm_give(uuid, text, integer) from public, anon, authenticated;

-- (how far a plot's crop has grown at `at`, 0 to 1: the time since it started, and what fertiliser took off)
create or replace function farm_progress(p farm_plots, c farm_crops, at timestamptz) returns double precision
language sql immutable as $$
  select case when p.crop is null or p.started is null then 0
    else least(1, greatest(0, (extract(epoch from (at - p.started)) + p.skip)
      / (case when p.cycle > 0 and c.regrow > 0 then c.regrow else c.grow end)::double precision)) end
$$;
revoke execute on function farm_progress(farm_plots, farm_crops, timestamptz) from public, anon, authenticated;

-- (a plot as the page sees it: its crop, start, fertiliser, and only the problems that have come)
create or replace function farm_plot_json(p farm_plots, at timestamptz) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  c farm_crops;
  prog double precision;
  come jsonb := '[]';
  i integer;
begin
  if p.crop is null then return jsonb_build_object('plot', p.plot, 'crop', null); end if;
  select * into c from farm_crops where id = p.crop;
  prog := farm_progress(p, c, at);
  for i in 1 .. coalesce(array_length(p.problems, 1), 0) loop
    if p.problems[i] <= prog + 1e-9 then
      come := come || jsonb_build_array(jsonb_build_object('n', i - 1, 'at', p.problems[i],
        'kind', (array['dry', 'weeds', 'bugs'])[p.kinds[i] + 1], 'fixed', (p.fixed & (1 << (i - 1))) <> 0));
    end if;
  end loop;
  return jsonb_build_object('plot', p.plot, 'crop', p.crop, 'cycle', p.cycle, 'started', p.started, 'skip', p.skip,
    'fed', p.fed, 'problems', come);
end $$;
revoke execute on function farm_plot_json(farm_plots, timestamptz) from public, anon, authenticated;

-- ----- Days: the day number (since 1 January 2026), the day's gift and its 3 tasks (as grow.js) -----
create or replace function farm_day_number(d date) returns integer language sql immutable as $$ select d - date '2026-01-01' $$;
revoke execute on function farm_day_number(date) from public, anon, authenticated;
create or replace function farm_gift_of(d date) returns text language sql immutable as $$
  select (array['seeds', 'fertiliser', 'gold', 'seeds', 'fertiliser', 'gold', 'gems'])[((farm_day_number(d) % 7) + 7) % 7 + 1]
$$;
revoke execute on function farm_gift_of(date) from public, anon, authenticated;
-- (the day's tasks: harvest, plant, sell; how many by the day)
create or replace function farm_tasks_of(d date) returns table (n integer, what text, target integer)
language sql immutable as $$
  select * from (values
    (1, 'harvest', (array[4, 6, 6])[((farm_day_number(d) % 3) + 3) % 3 + 1]),
    (2, 'plant', (array[4, 6, 6])[(((farm_day_number(d) + 1) % 3) + 3) % 3 + 1]),
    (3, 'sell', (array[10, 15, 20])[(((farm_day_number(d) + 2) % 3) + 3) % 3 + 1])) t(n, what, target)
$$;
revoke execute on function farm_tasks_of(date) from public, anon, authenticated;
-- (what you've done of something since a day began)
create or replace function farm_done_since(me uuid, w text, d date) returns bigint language sql stable set search_path = public as $$
  select coalesce(sum(n), 0) from farm_counts where owner = me and what = w and day >= d
$$;
revoke execute on function farm_done_since(uuid, text, date) from public, anon, authenticated;
-- (how far you are with a main task: a lifetime total, your level or your plots)
create or replace function farm_main_progress(me uuid, t farm_main_tasks) returns bigint
language sql stable set search_path = public as $$
  select case t.what
    when 'level' then (select level from farm_farms where owner = me)::bigint
    when 'plots' then (select plots from farm_farms where owner = me)::bigint
    when 'kinds' then (select count(*) from farm_totals where owner = me and what like 'kind:%' and n > 0)
    else coalesce((select n from farm_totals where owner = me and what = t.what), 0) end
$$;
revoke execute on function farm_main_progress(uuid, farm_main_tasks) from public, anon, authenticated;
-- (the exchange's room now: it fills by the hour at your level's rate and saves up a week)
create or replace function farm_room(f farm_farms) returns numeric language sql stable set search_path = public as $$
  select least(l.room * 7, f.room + l.room * extract(epoch from (farm_now() - f.room_at)) / 86400)::numeric
  from farm_levels l where l.level = f.level
$$;
revoke execute on function farm_room(farm_farms) from public, anon, authenticated;

-- (your farm as the page sees it, now: the farm, wallet, things, plots; the room; the gifts and daily tasks of the
-- last week still waiting (with progress); the main task; the week's counts)
create or replace function farm_json(me uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  f farm_farms;
  at timestamptz := farm_now();
  today date := farm_day();
  days date[];
  t farm_main_tasks;
begin
  select * into f from farm_farms where owner = me;
  select array_agg(d::date order by d) into days from generate_series(greatest(f.made_day, today - 6), today, interval '1 day') d;
  select * into t from farm_main_tasks where n = f.main;
  return jsonb_build_object(
    'now', at, 'day', today,
    'farm', jsonb_build_object('level', f.level, 'xp', f.xp, 'plots', f.plots, 'main', f.main, 'made_day', f.made_day,
      'room', floor(farm_room(f) * 100) / 100, 'room_day', (select room from farm_levels where level = f.level)),
    'wallet', coalesce((select jsonb_object_agg(money, balance) from farm_wallet where owner = me), '{}'),
    'items', coalesce((select jsonb_object_agg(item, count) from farm_items where owner = me and count > 0), '{}'),
    'plots', coalesce((select jsonb_agg(farm_plot_json(p, at) order by p.plot) from farm_plots p where p.owner = me), '[]'),
    'gifts', coalesce((select jsonb_agg(jsonb_build_object('day', d, 'gift', farm_gift_of(d)) order by d) from unnest(days) d
      where not exists (select 1 from farm_claims c where c.owner = me and c.what = 'gift:' || to_char(d, 'YYYY-MM-DD'))), '[]'),
    'tasks', coalesce((select jsonb_agg(jsonb_build_object('day', d, 'n', k.n, 'what', k.what, 'target', k.target,
      'done', farm_done_since(me, k.what, d)) order by d, k.n) from unnest(days) d, farm_tasks_of(d) k
      where not exists (select 1 from farm_claims c where c.owner = me and c.what = 'task:' || to_char(d, 'YYYY-MM-DD') || ':' || k.n)), '[]'),
    'main', case when t.n is null then null else to_jsonb(t) || jsonb_build_object('done', farm_main_progress(me, t)) end,
    'counts', coalesce((select jsonb_object_agg(day, w) from (select day, jsonb_object_agg(what, n) w from farm_counts
      where owner = me and day >= today - 6 group by day) x), '{}'));
end $$;
revoke execute on function farm_json(uuid) from public, anon, authenticated;

-- ----- What the page calls -----

-- Your farm, now. Made the first time: 6 plots, 6,000 farm gold, starter seeds (6 potato, 12 radish)
create or replace function farm_get() returns jsonb
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  insert into farm_farms (owner, room_at, made_at, made_day) values (me, farm_now(), farm_now(), farm_day())
    on conflict (owner) do nothing;
  if found then
    insert into farm_plots (owner, plot) select me, g from generate_series(0, 5) g on conflict do nothing;
    perform farm_pay(me, 'gold', 6000, 'A new farm', null);
    perform farm_pay(me, 'gems', 0, 'A new farm', null);
    perform farm_give(me, 'seed.veg.potato', 6);
    perform farm_give(me, 'seed.veg.radish', 12);
  end if;
  perform farm_lock(me);
  -- (keeping only what's needed: the ledger 90 days, answers a day, the day's counts 8 days)
  delete from farm_ledger where owner = me and at < farm_now() - interval '90 days';
  delete from farm_requests where owner = me and at < farm_now() - interval '1 day';
  delete from farm_counts where owner = me and day < farm_day() - 8;
  return farm_json(me);
end $$;
revoke execute on function farm_get() from public, anon;
grant execute on function farm_get() to authenticated;

-- Your farm, now, or null if you have none: it makes nothing (World reads it on your home island to draw the field in
-- 3D, so visiting World doesn't start a farm)
create or replace function farm_mine() returns jsonb
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  if not exists (select 1 from farm_farms where owner = me) then return null; end if;
  perform farm_pace_check(me);
  return farm_json(me);
end $$;
revoke execute on function farm_mine() from public, anon;
grant execute on function farm_mine() to authenticated;

-- ----- More helpers: counts, the pace, request answers -----
-- (the day's count (d: the day it belongs to; null: only the lifetime total) and the lifetime total)
create or replace function farm_count(me uuid, w text, n integer, d date) returns void
language plpgsql security definer set search_path = public as $$
begin
  if n = 0 then return; end if;
  if d is not null and d >= farm_day() - 7 then
    insert into farm_counts (owner, day, what, n) values (me, d, w, n)
      on conflict (owner, day, what) do update set n = farm_counts.n + excluded.n;
  end if;
  insert into farm_totals (owner, what, n) values (me, w, n)
    on conflict (owner, what) do update set n = farm_totals.n + excluded.n;
end $$;
revoke execute on function farm_count(uuid, text, integer, date) from public, anon, authenticated;

-- (at most 5 calls a second a person (the real clock, not the farm's); raises if more)
create or replace function farm_pace_check(me uuid) returns void
language plpgsql security definer set search_path = public as $$
declare r farm_pace;
begin
  insert into farm_pace (owner, second) values (me, clock_timestamp()) on conflict (owner) do nothing;
  select * into r from farm_pace where owner = me for update;
  if clock_timestamp() - r.second < interval '1 second' then
    if r.calls >= 5 then raise exception 'Slow down a little.'; end if;
    update farm_pace set calls = calls + 1 where owner = me;
  else
    update farm_pace set second = clock_timestamp(), calls = 1 where owner = me;
  end if;
end $$;
revoke execute on function farm_pace_check(uuid) from public, anon, authenticated;

-- (a request answered before (within a day): that answer; else null)
create or replace function farm_answered(me uuid, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if req is null then return null; end if;
  if req !~ '^[A-Za-z0-9_-]{8,64}$' then raise exception 'That request isn''t right.'; end if;
  return (select answer from farm_requests where owner = me and request = req and at > farm_now() - interval '1 day');
end $$;
revoke execute on function farm_answered(uuid, text) from public, anon, authenticated;
-- (the answer kept a day for the request, and given back)
create or replace function farm_answer(me uuid, req text, a jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if req is not null then
    insert into farm_requests (owner, request, answer, at) values (me, req, a, farm_now())
      on conflict (owner, request) do update set answer = excluded.answer, at = excluded.at;
  end if;
  return a;
end $$;
revoke execute on function farm_answer(uuid, text, jsonb) from public, anon, authenticated;

-- (XP in: the farm's level goes up as far as it reaches, each level paying its gold and gems; the levels reached)
create or replace function farm_add_xp(me uuid, gained numeric, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  f farm_farms;
  l farm_levels;
  reached jsonb := '[]';
begin
  if gained <= 0 then return reached; end if;
  update farm_farms set xp = xp + gained where owner = me returning * into f;
  for l in select * from farm_levels where level > f.level and total <= f.xp order by level loop
    perform farm_pay(me, 'gold', l.gold, 'Level ' || l.level, req);
    perform farm_pay(me, 'gems', l.gems, 'Level ' || l.level, req);
    update farm_farms set level = l.level where owner = me;
    reached := reached || jsonb_build_array(jsonb_build_object('level', l.level, 'gold', l.gold, 'gems', l.gems));
  end loop;
  return reached;
end $$;
revoke execute on function farm_add_xp(uuid, numeric, text) from public, anon, authenticated;

-- (a crop started on a plot: its problems chosen now by the server's random, hidden until they come: 1 for a crop
-- over half an hour, 2 over 3 hours, each between a tenth and half of the growing; dry, weeds or bugs)
create or replace function farm_start(p farm_plots, c farm_crops, cyc integer) returns farm_plots
language plpgsql volatile set search_path = public as $$
declare
  secs integer := case when cyc > 0 and c.regrow > 0 then c.regrow else c.grow end;
  n integer := case when secs < 1800 then 0 when secs < 10800 then 1 else 2 end;
  ats real[] := '{}';
  ks smallint[] := '{}';
  i integer;
begin
  for i in 1 .. n loop
    ats := ats || (0.1 + 0.4 * random())::real;
    ks := ks || floor(random() * 3)::smallint;
  end loop;
  p.crop := c.id; p.cycle := cyc; p.started := farm_now(); p.skip := 0; p.fed := 0; p.fixed := 0;
  p.problems := (select coalesce(array_agg(x order by x), '{}') from unnest(ats) x);
  p.kinds := ks;
  return p;
end $$;
revoke execute on function farm_start(farm_plots, farm_crops, integer) from public, anon, authenticated;

-- ----- Acting on your plots -----
-- farm_act(plots, what, crop, request): on up to 24 of your plots (each once): plant (a seed of `crop` from your seed
-- bag), tend (problems that have come on crops still growing: 1 XP each, up to 30 a day), harvest (ripe crops: the
-- produce into your warehouse, less 5% a problem still there (whole fruit), its XP), dig (the seed back before it
-- sprouts), feed (a bag of fertiliser: the rest of the crop's stage, at most 4 hours, once a stage). Does what it can
-- and says which plots it skipped and why. A resent request is answered the same and done once.
create or replace function farm_act(plot_list integer[], what text, crop_id text, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  p farm_plots;
  c farm_crops;
  pick farm_crops;
  answered jsonb;
  skipped jsonb := '[]';
  done jsonb := '[]';
  stage_at double precision[] := array[0, 0.1, 0.3, 0.6, 1];
  at timestamptz := farm_now();
  today date := farm_day();
  gained numeric := 0;
  tend_used integer; -- (tending's XP given today)
  give integer;
  reached jsonb;
  prog double precision;
  secs integer;
  st integer;
  n integer;
  i integer;
  kept integer;
  add integer;
  pl integer;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  answered := farm_answered(me, req);
  if answered is not null then return answered; end if;
  if what is null or what not in ('plant', 'tend', 'harvest', 'dig', 'feed') then raise exception 'The farm can''t do that.'; end if;
  if plot_list is null or cardinality(plot_list) = 0 or cardinality(plot_list) > 24 then raise exception 'Choose 1 to 24 plots.'; end if;
  if what = 'plant' then
    select * into pick from farm_crops where id = crop_id;
    if not found then raise exception 'There are no seeds like that.'; end if;
  end if;
  tend_used := case when f.tend_day = today then f.tend_xp else 0 end;
  for pl in select x from unnest(plot_list) with ordinality u(x, o) group by x order by min(o) loop
    select * into p from farm_plots where owner = me and plot = pl for update;
    if not found then
      skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', case when pl between 0 and 23 then 'not yours yet' else 'no such plot' end));
      continue;
    end if;
    if what = 'plant' then
      if p.crop is not null then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'already planted')); continue; end if;
      if not pick.for_sale or pick.level > f.level then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'not open to you yet')); continue; end if;
      update farm_items set count = count - 1 where owner = me and item = 'seed.' || pick.id and count >= 1;
      if not found then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'no seeds left')); continue; end if;
      p := farm_start(p, pick, 0);
      p.planted_day := today;
      update farm_plots set crop = p.crop, cycle = p.cycle, started = p.started, planted_day = p.planted_day, skip = 0, fed = 0,
        problems = p.problems, kinds = p.kinds, fixed = 0 where owner = me and plot = pl;
      perform farm_count(me, 'plant', 1, today);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', pick.id));
      continue;
    end if;
    if p.crop is null then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nothing growing')); continue; end if;
    select * into c from farm_crops where id = p.crop;
    prog := farm_progress(p, c, at);
    secs := case when p.cycle > 0 and c.regrow > 0 then c.regrow else c.grow end;
    if what = 'tend' then
      if prog >= 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'ripe: its care is settled')); continue; end if;
      n := 0;
      for i in 1 .. coalesce(array_length(p.problems, 1), 0) loop
        if p.problems[i] <= prog + 1e-9 and (p.fixed & (1 << (i - 1))) = 0 then
          p.fixed := p.fixed | (1 << (i - 1));
          n := n + 1;
        end if;
      end loop;
      if n = 0 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nothing to tend')); continue; end if;
      update farm_plots set fixed = p.fixed where owner = me and plot = pl;
      give := least(n, greatest(30 - tend_used, 0));
      gained := gained + give;
      tend_used := tend_used + give;
      perform farm_count(me, 'tend', n, today);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'fixed', n));
    elsif what = 'harvest' then
      if prog < 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'not ripe yet')); continue; end if;
      n := 0;
      for i in 1 .. coalesce(array_length(p.problems, 1), 0) loop
        if (p.fixed & (1 << (i - 1))) = 0 then n := n + 1; end if;
      end loop;
      kept := c.fruit - round(c.fruit * least(25, n * 5) / 100.0)::integer;
      perform farm_give(me, c.id, kept);
      gained := gained + c.xp;
      perform farm_count(me, 'harvest', 1, today);
      perform farm_count(me, 'kind:' || c.id, 1, null);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'fruit', kept, 'lost', c.fruit - kept, 'xp', c.xp));
      if p.cycle + 1 < c.harvests then
        p := farm_start(p, c, p.cycle + 1);
        update farm_plots set cycle = p.cycle, started = p.started, skip = 0, fed = 0, problems = p.problems, kinds = p.kinds, fixed = 0
          where owner = me and plot = pl;
      else
        update farm_plots set crop = null, cycle = 0, started = null, planted_day = null, skip = 0, fed = 0, problems = '{}', kinds = '{}', fixed = 0
          where owner = me and plot = pl;
      end if;
    elsif what = 'dig' then
      -- (before it sprouts (the seed stage of its first crop): the seed back, and the day's planted count back)
      if p.cycle = 0 and prog < stage_at[2] then
        perform farm_give(me, 'seed.' || c.id, 1);
        perform farm_count(me, 'plant', -1, p.planted_day);
        done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'seed', true));
      else
        done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'seed', false));
      end if;
      update farm_plots set crop = null, cycle = 0, started = null, planted_day = null, skip = 0, fed = 0, problems = '{}', kinds = '{}', fixed = 0
        where owner = me and plot = pl;
    elsif what = 'feed' then
      if prog >= 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'ripe already')); continue; end if;
      st := 0;
      for i in 1 .. 4 loop
        if prog >= stage_at[i] - 1e-9 then st := i - 1; end if;
      end loop;
      if (p.fed & (1 << st)) <> 0 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'fed this stage')); continue; end if;
      -- (the rest of the stage, at most 4 hours, rounded half up as grow.js; under a second left: nothing to skip)
      add := round(least(14400, (stage_at[st + 2] - prog) * secs)::numeric)::integer;
      if add < 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nearly ripe')); continue; end if;
      update farm_items set count = count - 1 where owner = me and item = 'fertiliser' and count >= 1;
      if not found then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'no fertiliser left')); continue; end if;
      update farm_plots set skip = skip + add, fed = fed | (1 << st) where owner = me and plot = pl;
      perform farm_count(me, 'feed', 1, today);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'skip', add));
    end if;
  end loop;
  if what = 'tend' then update farm_farms set tend_day = today, tend_xp = tend_used where owner = me; end if;
  reached := farm_add_xp(me, gained, req);
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('done', done, 'skipped', skipped, 'levels', reached));
end $$;
revoke execute on function farm_act(integer[], text, text, text) from public, anon;
grant execute on function farm_act(integer[], text, text, text) to authenticated;


-- ----- The Shop, selling, land, the exchange, the gifts and tasks -----

-- Buy n seeds (1 to 99) of a crop for sale and open at your level, for farm gold, into your seed bag
create or replace function farm_buy(crop_id text, n integer, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  c farm_crops;
  a jsonb;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  select * into c from farm_crops where id = crop_id;
  if not found or not c.for_sale then raise exception 'Those seeds aren''t for sale.'; end if;
  if c.level > f.level then raise exception 'You can buy % seeds from level %.', c.name, c.level; end if;
  if n is null or n < 1 or n > 99 then raise exception 'Buy 1 to 99 seeds at a time.'; end if;
  perform farm_pay(me, 'gold', -(c.seed * n), 'Seeds', req);
  perform farm_give(me, 'seed.' || c.id, n);
  perform farm_count(me, 'buy', n, farm_day());
  return farm_answer(me, req, farm_json(me));
end $$;
revoke execute on function farm_buy(text, integer, text) from public, anon;
grant execute on function farm_buy(text, integer, text) to authenticated;

-- Sell produce from your warehouse for farm gold: items {"veg.potato": 10, …}
create or replace function farm_sell(items jsonb, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  a jsonb;
  k text;
  v jsonb;
  c farm_crops;
  n integer;
  total bigint := 0;
  count_all integer := 0;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  perform farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  if items is null or jsonb_typeof(items) <> 'object' or items = '{}' then raise exception 'Choose something to sell.'; end if;
  for k, v in select * from jsonb_each(items) loop
    select * into c from farm_crops where id = k;
    if not found then raise exception 'You can''t sell that.'; end if;
    if jsonb_typeof(v) <> 'number' then raise exception 'Choose how many to sell.'; end if;
    if (v #>> '{}')::numeric > 1000000 then raise exception 'Choose how many to sell.'; end if;
    n := (v #>> '{}')::numeric;
    if n < 1 or n <> (v #>> '{}')::numeric then raise exception 'Choose how many to sell.'; end if;
    perform farm_give(me, c.id, -n);
    total := total + c.sell * n;
    count_all := count_all + n;
  end loop;
  perform farm_pay(me, 'gold', total, 'Sold', req);
  perform farm_count(me, 'sell', count_all, farm_day());
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('sold', count_all, 'gold', total));
end $$;
revoke execute on function farm_sell(jsonb, text) from public, anon;
grant execute on function farm_sell(jsonb, text) to authenticated;

-- Buy the next plot (in order: the 7th is plot 6), from its level, for its price
create or replace function farm_buy_plot(req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  l farm_land;
  a jsonb;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  if f.plots >= 24 then raise exception 'Your farm has all 24 plots.'; end if;
  select * into l from farm_land where plot = f.plots;
  if l.level > f.level then raise exception 'Your next plot comes at level %.', l.level; end if;
  perform farm_pay(me, 'gold', -l.price, 'Plot ' || (l.plot + 1), req);
  insert into farm_plots (owner, plot) values (me, l.plot) on conflict do nothing;
  update farm_farms set plots = plots + 1 where owner = me;
  return farm_answer(me, req, farm_json(me));
end $$;
revoke execute on function farm_buy_plot(text) from public, anon;
grant execute on function farm_buy_plot(text) to authenticated;

-- Change farm gold into Sunrise coins: n coins for n × 1,000, within the room (it fills by the hour, saves up a week).
-- The farm's lock first, then update 31's coins lock (as buy_item and claim_quest take it)
create or replace function farm_exchange(n integer, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  a jsonb;
  space numeric;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  if n is null or n < 1 or n > 1000 then raise exception 'Choose how many Sunrise coins.'; end if;
  space := farm_room(f);
  if n > floor(space) then raise exception 'You can change up to % Sunrise coins now: the room fills up again over time.', floor(space)::integer; end if;
  perform farm_pay(me, 'gold', -(n::bigint * 1000), 'Sunrise coins', req);
  update farm_farms set room = space - n, room_at = farm_now() where owner = me;
  perform pg_advisory_xact_lock(hashtext('coins:' || me::text));
  insert into coin_ledger (user_id, amount, reason, ref) values (me, n, 'From your farm', null);
  perform farm_count(me, 'exchange', n, farm_day());
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('coins',
    (select coalesce(sum(amount), 0)::integer from coin_ledger where user_id = me)));
end $$;
revoke execute on function farm_exchange(integer, text) from public, anon;
grant execute on function farm_exchange(integer, text) to authenticated;

-- Claim: 'gift:2026-12-22' (a day's gift, within the last week, not before your farm), 'task:2026-12-22:2' (a daily
-- task done: counted since its day), 'main' (the main task you're on, done: counted since your farm began)
create or replace function farm_claim(what text, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  l farm_levels;
  t farm_main_tasks;
  c farm_crops;
  a jsonb;
  d date;
  k integer;
  w text;
  target integer;
  gift text;
  reached jsonb := '[]';
  today date := farm_day();
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  select * into l from farm_levels where level = f.level;
  if what ~ '^(gift|task):\d{4}-\d\d-\d\d(:[1-3])?$' then
    begin
      d := substring(what from '\d{4}-\d\d-\d\d')::date;
    exception when others then
      raise exception 'That one isn''t waiting any more.';
    end;
    if d > today or d < today - 6 or d < f.made_day then raise exception 'That one isn''t waiting any more.'; end if;
  end if;
  if what ~ '^gift:\d{4}-\d\d-\d\d$' then
    insert into farm_claims (owner, what, at) values (me, what, farm_now()) on conflict do nothing;
    if not found then raise exception 'You''ve opened that gift.'; end if;
    gift := farm_gift_of(d);
    if gift = 'seeds' then
      -- (6 seeds of the newest "once a day" crop open at your level: the potato in stage 2a)
      select * into c from farm_crops where for_sale and rhythm = 'day' and harvests = 1 and level <= f.level
        order by level desc, sort limit 1;
      perform farm_give(me, 'seed.' || c.id, 6);
    elsif gift = 'fertiliser' then
      perform farm_give(me, 'fertiliser', 3);
    elsif gift = 'gold' then
      perform farm_pay(me, 'gold', l.task_gold, 'The day''s gift', req);
    else
      perform farm_pay(me, 'gems', 10, 'The day''s gift', req);
    end if;
  elsif what ~ '^task:\d{4}-\d\d-\d\d:[1-3]$' then
    k := right(what, 1)::integer;
    select x.what, x.target into w, target from farm_tasks_of(d) x where x.n = k;
    if farm_done_since(me, w, d) < target then raise exception 'That task isn''t done yet.'; end if;
    insert into farm_claims (owner, what, at) values (me, what, farm_now()) on conflict do nothing;
    if not found then raise exception 'You''ve had that task''s reward.'; end if;
    perform farm_pay(me, 'gold', l.task_gold, 'A daily task', req);
    reached := farm_add_xp(me, l.task_xp, req);
  elsif what = 'main' then
    select * into t from farm_main_tasks where n = f.main;
    if not found then raise exception 'You''ve done every main task for now.'; end if;
    if farm_main_progress(me, t) < t.target then raise exception 'That task isn''t done yet.'; end if;
    insert into farm_claims (owner, what, at) values (me, 'main:' || t.n, farm_now()) on conflict do nothing;
    update farm_farms set main = main + 1 where owner = me;
    perform farm_pay(me, 'gold', t.gold, 'Main task ' || t.n, req);
    perform farm_pay(me, 'gems', t.gems, 'Main task ' || t.n, req);
    if t.seed is not null and t.seeds > 0 then perform farm_give(me, 'seed.' || t.seed, t.seeds); end if;
    if t.bags > 0 then perform farm_give(me, 'fertiliser', t.bags); end if;
  else
    raise exception 'There''s nothing like that to claim.';
  end if;
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('levels', reached));
end $$;
revoke execute on function farm_claim(text, text) from public, anon;
grant execute on function farm_claim(text, text) to authenticated;

-- =====================================================================
-- The Farm's friends (update 39: docs/design/GARDEN_FARM_PRD.md, stage 3a): friends' farms to visit and help, the log
-- and thanks; when friendships were accepted; the days each farm is played.
-- =====================================================================
-- ----- When a friendship began: its acceptance (old rows: the day the request was sent) -----
alter table friendships add column if not exists accepted_at timestamptz;
update friendships set accepted_at = created_at where status = 'accepted' and accepted_at is null;
create or replace function friendship_accepted_at() returns trigger language plpgsql set search_path = public as $$
begin
  if new.status = 'accepted' and (tg_op = 'INSERT' or old.status <> 'accepted') then
    new.accepted_at := coalesce(new.accepted_at, now());
  end if;
  return new;
end $$;
drop trigger if exists friendship_accepted_at on friendships;
create trigger friendship_accepted_at before insert or update of status on friendships
  for each row execute function friendship_accepted_at();

-- ----- The days a farm is played (lifetime), and the last one -----
alter table farm_farms add column if not exists played_day date;
-- (`not valid`: running this again after update 42, whose rows have names of their own, still works; run 42 again then)
alter table farm_totals drop constraint if exists farm_totals_what_check;
alter table farm_totals add constraint farm_totals_what_check
  check (what ~ '^(plant|harvest|sell|tend|buy|exchange|feed|days|help|kind:(veg|fruit|flower)\.[a-z_]{1,30})$') not valid;
alter table farm_counts drop constraint if exists farm_counts_what_check;
alter table farm_counts add constraint farm_counts_what_check
  check (what in ('plant', 'harvest', 'sell', 'tend', 'buy', 'exchange', 'feed', 'help')) not valid;

-- ----- Your farm's log: who visited and helped (later: picked, played a trick, was caught), and thanks: kept 7 days -----
create table if not exists farm_log (
  id bigint generated always as identity primary key,
  owner uuid not null references profiles (id) on delete cascade, -- (whose farm)
  who uuid not null references profiles (id) on delete cascade, -- (the friend)
  what text not null check (what in ('visit', 'help', 'pick', 'trick', 'caught', 'thanks')),
  plot smallint check (plot between 0 and 23),
  crop text,
  n integer not null default 1 check (n >= 0),
  at timestamptz not null
);
create index if not exists farm_log_owner on farm_log (owner, at desc);
create index if not exists farm_log_at on farm_log (at); -- (everyone's old entries cleared: see farm_get)
-- (the day's counts of what you did on each friend's farm, for the limits: kept 8 days)
create table if not exists farm_friend_day (
  owner uuid not null references profiles (id) on delete cascade, -- (who did it)
  friend uuid not null references profiles (id) on delete cascade, -- (on whose farm)
  day date not null,
  what text not null check (what in ('visit', 'help_xp', 'thanks')),
  n integer not null default 0 check (n >= 0),
  primary key (owner, friend, day, what)
);
create index if not exists farm_friend_day_day on farm_friend_day (day);
alter table farm_log enable row level security;
alter table farm_friend_day enable row level security;
-- (read only through farm_log_read: no policy, nothing granted)
revoke all on farm_log from authenticated, anon;
revoke all on farm_friend_day from authenticated, anon;

-- ----- Helpers (not called by the page) -----
-- (whether a person's farm is open to friends: their home island (the first of their islands) isn't set to "Nobody
-- can visit"; no island yet: open, as a new island is)
create or replace function farm_open_to_friends(them uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select w.visitors = 'friends' from worlds w where w.owner = them order by w.created_at, w.id limit 1), true)
$$;
revoke execute on function farm_open_to_friends(uuid) from public, anon, authenticated;

-- (a farm you may visit and help: a friend's, not blocked either way, you not restricted, their farm open to friends;
-- raises if not)
create or replace function farm_friend_ok(me uuid, them uuid) returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  if them is null or them = me or not are_friends(me, them) or is_blocked_between(me, them) or is_restricted(me)
    or not farm_open_to_friends(them) then
    raise exception 'That farm isn''t open to you.';
  end if;
  if not exists (select 1 from farm_farms where owner = them) then raise exception 'They haven''t started a farm yet.'; end if;
end $$;
revoke execute on function farm_friend_ok(uuid, uuid) from public, anon, authenticated;

-- (a person's name, as Sunrise shows it)
create or replace function farm_name(p uuid) returns text language sql stable security definer set search_path = public as $$
  select coalesce(nullif(display_name, ''), username, 'A friend') from profiles where id = p
$$;
revoke execute on function farm_name(uuid) from public, anon, authenticated;

-- (the day you did something on a friend's farm, counted; n more)
create or replace function farm_friend_count(me uuid, them uuid, w text, n integer) returns void
language plpgsql security definer set search_path = public as $$
begin
  if n = 0 then return; end if;
  insert into farm_friend_day (owner, friend, day, what, n) values (me, them, farm_day(), w, n)
    on conflict (owner, friend, day, what) do update set n = farm_friend_day.n + excluded.n;
end $$;
revoke execute on function farm_friend_count(uuid, uuid, text, integer) from public, anon, authenticated;

-- (today's played day counted once: the lifetime count of days you've played your farm)
create or replace function farm_mark_day(me uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update farm_farms set played_day = farm_day() where owner = me and played_day is distinct from farm_day();
  if found then perform farm_count(me, 'days', 1, null); end if;
end $$;
revoke execute on function farm_mark_day(uuid) from public, anon, authenticated;

-- (update 38's count, and: something done on your own farm today (planting, tending, harvesting, feeding, buying,
-- selling, exchanging) makes today a played day; opening the farm, or helping a friend, doesn't)
create or replace function farm_count(me uuid, w text, n integer, d date) returns void
language plpgsql security definer set search_path = public as $$
begin
  if n = 0 then return; end if;
  if d is not null and d >= farm_day() - 7 then
    insert into farm_counts (owner, day, what, n) values (me, d, w, n)
      on conflict (owner, day, what) do update set n = farm_counts.n + excluded.n;
  end if;
  insert into farm_totals (owner, what, n) values (me, w, n)
    on conflict (owner, what) do update set n = farm_totals.n + excluded.n;
  if n > 0 and d = farm_day() and w in ('plant', 'tend', 'harvest', 'feed', 'buy', 'sell', 'exchange') then
    perform farm_mark_day(me);
  end if;
end $$;
revoke execute on function farm_count(uuid, text, integer, date) from public, anon, authenticated;

-- (whether a growing crop on a plot has a problem that has come and isn't fixed)
create or replace function farm_needs_help(p farm_plots, at timestamptz) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare
  c farm_crops;
  prog double precision;
  i integer;
begin
  if p.crop is null then return false; end if;
  select * into c from farm_crops where id = p.crop;
  prog := farm_progress(p, c, at);
  if prog >= 1 then return false; end if;
  for i in 1 .. coalesce(array_length(p.problems, 1), 0) loop
    if p.problems[i] <= prog + 1e-9 and (p.fixed & (1 << (i - 1))) = 0 then return true; end if;
  end loop;
  return false;
end $$;
revoke execute on function farm_needs_help(farm_plots, timestamptz) from public, anon, authenticated;

-- (a friend's farm as you see it: their level and plots (only problems that have come: farm_plot_json), their home
-- island (where World draws their field), and how much tending XP you've left today from friends' farms; never their
-- wallet, warehouse, tasks or ledger)
create or replace function farm_visit_json(me uuid, them uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  f farm_farms;
  at timestamptz := farm_now();
begin
  select * into f from farm_farms where owner = them;
  return jsonb_build_object(
    'now', at, 'day', farm_day(),
    'friend', jsonb_build_object('id', them, 'name', farm_name(them), 'level', f.level, 'plots', f.plots,
      'home', (select w.id from worlds w where w.owner = them order by w.created_at, w.id limit 1)),
    'plots', coalesce((select jsonb_agg(farm_plot_json(p, at) order by p.plot) from farm_plots p where p.owner = them), '[]'),
    'help_xp_left', greatest(0, 30 - coalesce((select sum(n) from farm_friend_day where owner = me and day = farm_day() and what = 'help_xp'), 0)),
    'thanked', exists (select 1 from farm_friend_day where owner = me and friend = them and day = farm_day() and what = 'thanks'));
end $$;
revoke execute on function farm_visit_json(uuid, uuid) from public, anon, authenticated;

-- ----- What the page calls -----

-- Your farm, now (update 38's, and: the log and the friends' counts kept only as long as they're needed). Made the first time: 6 plots, 6,000 farm gold, starter seeds (6 potato, 12 radish)
create or replace function farm_get() returns jsonb
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  insert into farm_farms (owner, room_at, made_at, made_day) values (me, farm_now(), farm_now(), farm_day())
    on conflict (owner) do nothing;
  if found then
    insert into farm_plots (owner, plot) select me, g from generate_series(0, 5) g on conflict do nothing;
    perform farm_pay(me, 'gold', 6000, 'A new farm', null);
    perform farm_pay(me, 'gems', 0, 'A new farm', null);
    perform farm_give(me, 'seed.veg.potato', 6);
    perform farm_give(me, 'seed.veg.radish', 12);
  end if;
  perform farm_lock(me);
  -- (keeping only what's needed: the ledger 90 days, answers a day, the day's counts 8 days; and everyone's farm logs 7
  -- days and friends' day counts 8, whoever opens a farm: a child who stops playing doesn't keep collecting who visited)
  delete from farm_ledger where owner = me and at < farm_now() - interval '90 days';
  delete from farm_requests where owner = me and at < farm_now() - interval '1 day';
  delete from farm_counts where owner = me and day < farm_day() - 8;
  delete from farm_log where at < farm_now() - interval '7 days';
  delete from farm_friend_day where day < farm_day() - 8;
  return farm_json(me);
end $$;
revoke execute on function farm_get() from public, anon;
grant execute on function farm_get() to authenticated;

-- Your friends who have a farm open to friends: name, level, and a sign when one of their growing crops needs tending
-- (a problem that has come); those first. Not when they last played (nobody's activity is shown: only what needs a
-- hand). Not blocked either way; while you're restricted, said. Read from your friendships (not every farm)
create or replace function farm_friends() returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  at timestamptz := farm_now();
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  if is_restricted(me) then raise exception 'You can''t visit friends'' farms right now.'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', x.owner, 'name', x.name, 'level', x.level, 'needs_help', x.needs)
      order by x.needs desc, lower(x.name))
    from (select f.owner, f.level, farm_name(f.owner) as name,
        exists (select 1 from farm_plots p where p.owner = f.owner and farm_needs_help(p, at)) as needs
      from friendships fr
      join farm_farms f on f.owner = case when fr.requester = me then fr.addressee else fr.requester end
      where fr.status = 'accepted' and (fr.requester = me or fr.addressee = me) and f.owner <> me
        and not is_blocked_between(me, f.owner) and farm_open_to_friends(f.owner)) x), '[]');
end $$;
revoke execute on function farm_friends() from public, anon;
grant execute on function farm_friends() to authenticated;

-- A friend's farm, as a friend sees it; your visit in their log (once a day)
create or replace function farm_visit(friend_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  perform farm_friend_ok(me, friend_id);
  -- (once a day: the day's key decides, so two windows opening at once log one visit)
  insert into farm_friend_day (owner, friend, day, what, n) values (me, friend_id, farm_day(), 'visit', 1) on conflict do nothing;
  if found then insert into farm_log (owner, who, what, at) values (friend_id, me, 'visit', farm_now()); end if;
  return farm_visit_json(me, friend_id);
end $$;
revoke execute on function farm_visit(uuid) from public, anon;
grant execute on function farm_visit(uuid) to authenticated;

-- A friend's farm, only looked at: what World draws on their home island while you walk there (nothing logged: a visit
-- is opening their farm's window)
create or replace function farm_look(friend_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  perform farm_friend_ok(me, friend_id);
  return farm_visit_json(me, friend_id);
end $$;
revoke execute on function farm_look(uuid) from public, anon;
grant execute on function farm_look(uuid) to authenticated;

-- Help a friend: their crops' problems that have come fixed (each plot once); 1 tending XP a problem for you, at most
-- 30 a day from friends' farms; one entry in their log. Their crop keeps its fruit. Counted as helping (not your own
-- farm's tending: your tasks are about your farm)
create or replace function farm_help(friend_id uuid, plot_list integer[], req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  at timestamptz := farm_now();
  today date := farm_day();
  answered jsonb;
  p farm_plots;
  c farm_crops;
  prog double precision;
  pl integer;
  i integer;
  n integer;
  fixed_all integer := 0;
  xp_left integer;
  give integer := 0;
  done jsonb := '[]';
  skipped jsonb := '[]';
  reached jsonb;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  perform farm_friend_ok(me, friend_id);
  if not exists (select 1 from farm_farms where owner = me) then raise exception 'Open your own farm first.'; end if;
  -- (the locks, always in this order: your pace row (farm_pace_check), then both farms in one statement, the lower id
  -- first, then the plots: two friends helping each other at once never wait on each other forever)
  perform 1 from farm_farms where owner in (me, friend_id) order by owner for update;
  answered := farm_answered(me, req);
  if answered is not null then return answered; end if;
  if plot_list is null or cardinality(plot_list) = 0 or cardinality(plot_list) > 24 then raise exception 'Choose 1 to 24 plots.'; end if;
  xp_left := greatest(0, 30 - coalesce((select sum(x.n) from farm_friend_day x where x.owner = me and x.day = today and x.what = 'help_xp'), 0));
  for pl in select x from unnest(plot_list) with ordinality u(x, o) group by x order by min(o) loop
    select * into p from farm_plots where owner = friend_id and plot = pl for update;
    if not found or p.crop is null then
      skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nothing growing'));
      continue;
    end if;
    select * into c from farm_crops where id = p.crop;
    prog := farm_progress(p, c, at);
    if prog >= 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'ripe: its care is settled')); continue; end if;
    n := 0;
    for i in 1 .. coalesce(array_length(p.problems, 1), 0) loop
      if p.problems[i] <= prog + 1e-9 and (p.fixed & (1 << (i - 1))) = 0 then
        p.fixed := p.fixed | (1 << (i - 1));
        n := n + 1;
      end if;
    end loop;
    if n = 0 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nothing to tend')); continue; end if;
    update farm_plots set fixed = p.fixed where owner = friend_id and plot = pl;
    fixed_all := fixed_all + n;
    done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'fixed', n));
  end loop;
  if fixed_all > 0 then
    give := least(fixed_all, xp_left);
    perform farm_friend_count(me, friend_id, 'help_xp', give);
    perform farm_count(me, 'help', fixed_all, today);
    insert into farm_log (owner, who, what, n, at) values (friend_id, me, 'help', fixed_all, at);
  end if;
  reached := farm_add_xp(me, give, req);
  return farm_answer(me, req, farm_visit_json(me, friend_id) || jsonb_build_object('done', done, 'skipped', skipped,
    'xp', give, 'levels', reached, 'me', jsonb_build_object('level', (select level from farm_farms where owner = me),
      'xp', (select xp from farm_farms where owner = me))));
end $$;
revoke execute on function farm_help(uuid, integer[], text) from public, anon;
grant execute on function farm_help(uuid, integer[], text) to authenticated;

-- Your farm's log: the last 7 days, newest first, with names (a friend you've blocked since stays out)
create or replace function farm_log_read() returns jsonb
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  return coalesce((select jsonb_agg(jsonb_build_object('who', l.who, 'name', farm_name(l.who), 'what', l.what, 'plot', l.plot,
      'crop', l.crop, 'n', l.n, 'at', l.at,
      'can_thank', l.what = 'help' and are_friends(me, l.who) and not is_restricted(me)
        and not exists (select 1 from farm_friend_day d where d.owner = me and d.friend = l.who and d.day = farm_day() and d.what = 'thanks'))
      order by l.at desc)
    from farm_log l where l.owner = me and l.at > farm_now() - interval '7 days' and not is_blocked_between(me, l.who)), '[]');
end $$;
revoke execute on function farm_log_read() from public, anon;
grant execute on function farm_log_read() to authenticated;

-- Thank a friend for helping in the last 7 days (a visit alone isn't thanked: a thanks can't be a poke): in their log;
-- once a day for each friend
create or replace function farm_thank(friend_id uuid, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  answered jsonb;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  -- (a friend, not blocked, you not restricted: as can_thank says; their farm's being open is about visiting it)
  if friend_id is null or friend_id = me or not are_friends(me, friend_id) or is_blocked_between(me, friend_id) or is_restricted(me) then
    raise exception 'That farm isn''t open to you.';
  end if;
  perform 1 from farm_farms where owner = me for update;
  answered := farm_answered(me, req);
  if answered is not null then return answered; end if;
  if not exists (select 1 from farm_log where owner = me and who = friend_id and what = 'help' and at > farm_now() - interval '7 days') then
    raise exception 'They haven''t helped on your farm this week.';
  end if;
  if exists (select 1 from farm_friend_day where owner = me and friend = friend_id and day = farm_day() and what = 'thanks') then
    raise exception 'You''ve thanked them today: tomorrow again.';
  end if;
  perform farm_friend_count(me, friend_id, 'thanks', 1);
  insert into farm_log (owner, who, what, at) values (friend_id, me, 'thanks', farm_now());
  return farm_answer(me, req, jsonb_build_object('thanked', friend_id));
end $$;
revoke execute on function farm_thank(uuid, text) from public, anon;
grant execute on function farm_thank(uuid, text) to authenticated;

-- =====================================================================
-- The Farm: picking, tricks, the rest switch, guard dogs (update 40: docs/design/GARDEN_FARM_PRD.md, stage 3b).
-- =====================================================================
-- ----- The new numbers' places (update 38's tables) -----
alter table farm_levels add column if not exists dog_food bigint not null default 0 check (dog_food >= 0); -- (a day of dog food, in farm gold)
alter table farm_main_tasks add column if not exists dog smallint not null default 0 check (dog between 0 and 3); -- (a guard dog as its reward)
-- (a plot: which of its problems are friends' tricks (a bit by position, as `fixed`: removing one gives no XP), and how
-- much of its crop friends have picked (kept on the plot: a picker's account deleted gives nothing back))
alter table farm_plots add column if not exists tricks smallint not null default 0;
alter table farm_plots add column if not exists picked integer not null default 0 check (picked >= 0);
alter table farm_friend_day drop constraint if exists farm_friend_day_what_check;
alter table farm_friend_day add constraint farm_friend_day_what_check check (what in ('visit', 'help_xp', 'thanks', 'pick', 'pick_worth', 'trick'));

-- ----- Your farm's settings, your dogs, who picked what -----
create table if not exists farm_settings (
  owner uuid primary key references profiles (id) on delete cascade,
  dog smallint not null default 0 check (dog between 0 and 3), -- (the dog guarding: 0 none)
  food_until timestamptz -- (its food lasts till)
);
create table if not exists farm_dogs (
  owner uuid not null references profiles (id) on delete cascade,
  dog smallint not null check (dog between 1 and 3),
  got_at timestamptz not null,
  primary key (owner, dog)
);
-- (owner: whose farm; friend: who picked; keyed by the crop's start, so a new crop on the plot is picked afresh. n 0: the
-- dog caught them (it still counts as their pick of that crop))
create table if not exists farm_picks (
  owner uuid not null references profiles (id) on delete cascade,
  plot smallint not null check (plot between 0 and 23),
  started timestamptz not null,
  friend uuid not null references profiles (id) on delete cascade,
  n integer not null check (n >= 0),
  at timestamptz not null,
  primary key (owner, plot, started, friend)
);
-- (who played which trick on which crop: a weed and a bug, once each a crop for each friend (the product owner: "per
-- plant", and "both on one plant"); keyed by the crop's start, as the picks)
create table if not exists farm_tricked (
  owner uuid not null references profiles (id) on delete cascade,
  plot smallint not null check (plot between 0 and 23),
  started timestamptz not null,
  friend uuid not null references profiles (id) on delete cascade,
  kind text not null default 'weeds' check (kind in ('weeds', 'bugs')),
  at timestamptz not null,
  primary key (owner, plot, started, friend, kind)
);
-- (update 40's first versions keyed it without the kind: the key made again with it)
alter table farm_tricked add column if not exists kind text not null default 'weeds';
alter table farm_tricked drop constraint if exists farm_tricked_kind_check;
alter table farm_tricked add constraint farm_tricked_kind_check check (kind in ('weeds', 'bugs'));
alter table farm_tricked drop constraint if exists farm_tricked_pkey;
alter table farm_tricked add constraint farm_tricked_pkey primary key (owner, plot, started, friend, kind);
alter table farm_tricked enable row level security;
revoke all on farm_tricked from authenticated, anon;
alter table farm_settings enable row level security;
alter table farm_dogs enable row level security;
alter table farm_picks enable row level security;
revoke all on farm_settings, farm_dogs, farm_picks from authenticated, anon;

-- ----- The numbers (the numbers model's, stage 3b) -----
-- (the numbers model's rows for update 40: node tools/farm-economy.mjs --sql40; don't edit by hand)
update farm_levels set dog_food = v.dog_food from (values
  (1, 60),
  (2, 60),
  (3, 60),
  (4, 60),
  (5, 60),
  (6, 60),
  (7, 60),
  (8, 60),
  (9, 60),
  (10, 60),
  (11, 78),
  (12, 78),
  (13, 78),
  (14, 78),
  (15, 78),
  (16, 78),
  (17, 78),
  (18, 78),
  (19, 78),
  (20, 78),
  (21, 78),
  (22, 78),
  (23, 78),
  (24, 78),
  (25, 78),
  (26, 96),
  (27, 96),
  (28, 96),
  (29, 96),
  (30, 96),
  (31, 96),
  (32, 96),
  (33, 96),
  (34, 96),
  (35, 96),
  (36, 96),
  (37, 96),
  (38, 96),
  (39, 96),
  (40, 96),
  (41, 114),
  (42, 114),
  (43, 114),
  (44, 114),
  (45, 114),
  (46, 114),
  (47, 114),
  (48, 114),
  (49, 114),
  (50, 114),
  (51, 114),
  (52, 114),
  (53, 114),
  (54, 114),
  (55, 114),
  (56, 132),
  (57, 132),
  (58, 132),
  (59, 132),
  (60, 132),
  (61, 132),
  (62, 132),
  (63, 132),
  (64, 132),
  (65, 132),
  (66, 132),
  (67, 132),
  (68, 132),
  (69, 132),
  (70, 132),
  (71, 150),
  (72, 150),
  (73, 150),
  (74, 150),
  (75, 150),
  (76, 150),
  (77, 150),
  (78, 150),
  (79, 150),
  (80, 150),
  (81, 150),
  (82, 150),
  (83, 150),
  (84, 150),
  (85, 150),
  (86, 168),
  (87, 168),
  (88, 168),
  (89, 168),
  (90, 168),
  (91, 168),
  (92, 168),
  (93, 168),
  (94, 168),
  (95, 168),
  (96, 168),
  (97, 168),
  (98, 168),
  (99, 168),
  (100, 168)
) v (level, dog_food) where farm_levels.level = v.level;
insert into farm_main_tasks (n, words, what, target, gold, gems, seed, seeds, bags, dog) values
  (21, 'Have 15 plots', 'plots', 15, 0, 10, null, 0, 0, 1)
on conflict (n) do update set words = excluded.words, what = excluded.what, target = excluded.target, gold = excluded.gold, gems = excluded.gems, seed = excluded.seed, seeds = excluded.seeds, bags = excluded.bags, dog = excluded.dog;
-- (end of the numbers model's rows for update 40)

-- ----- Picking and tricks aren't settings (the product owner, 22 December 2026: "it is game feature no one can turn
-- it off"): every real friend may pick and play tricks; no rest switch, no "no more tricks from" list. A guard dog is
-- the farm's own defence; Sunrise's Block ends the friendship (and with it, picking and tricks) -----
drop trigger if exists farm_friendship_gone on friendships;
drop function if exists farm_friendship_gone();

-- ----- Helpers (not called by the page) -----
-- (the dog's chance, rolled here: the tests put their own in its place; nobody calls it from the page)
create or replace function farm_roll() returns double precision language sql volatile set search_path = public as $$ select random() $$;
revoke execute on function farm_roll() from public, anon, authenticated;

-- (a person's settings: the defaults if they've none)
create or replace function farm_settings_of(p uuid) returns farm_settings
language plpgsql stable security definer set search_path = public as $$
declare s farm_settings;
begin
  select * into s from farm_settings where owner = p;
  if not found then
    s.owner := p; s.dog := 0;
  end if;
  return s;
end $$;
revoke execute on function farm_settings_of(uuid) from public, anon, authenticated;

-- (real friends: friends a day (by farm_now()), both farms played on a day (the product owner, 22 December 2026))
create or replace function farm_real_friends(me uuid, them uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from friendships where status = 'accepted' and accepted_at <= farm_now() - interval '1 days'
      and ((requester = me and addressee = them) or (requester = them and addressee = me)))
    and coalesce((select n from farm_totals where owner = me and what = 'days'), 0) >= 1
    and coalesce((select n from farm_totals where owner = them and what = 'days'), 0) >= 1
$$;
revoke execute on function farm_real_friends(uuid, uuid) from public, anon, authenticated;

-- (a dog guards a farm now: one chosen, theirs, its food lasting)
create or replace function farm_dog_guards(p uuid) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare s farm_settings := farm_settings_of(p);
begin
  return s.dog > 0 and coalesce(s.food_until > farm_now(), false) and exists (select 1 from farm_dogs where owner = p and dog = s.dog);
end $$;
revoke execute on function farm_dog_guards(uuid) from public, anon, authenticated;

-- (you may play tricks on their farm: real friends)
create or replace function farm_tricks_ok(me uuid, them uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select farm_real_friends(me, them)
$$;
revoke execute on function farm_tricks_ok(uuid, uuid) from public, anon, authenticated;

-- (a ripe crop's fruit after care: as the harvest works it out)
create or replace function farm_base(p farm_plots, c farm_crops) returns integer
language plpgsql immutable set search_path = public as $$
declare
  n integer := 0;
  i integer;
begin
  for i in 1 .. coalesce(array_length(p.problems, 1), 0) loop
    if (p.fixed & (1 << (i - 1))) = 0 then n := n + 1; end if;
  end loop;
  return c.fruit - round(c.fruit * least(25, n * 5) / 100.0)::integer;
end $$;
revoke execute on function farm_base(farm_plots, farm_crops) from public, anon, authenticated;

-- (one pick: a tenth of the fruit after care, at least 1, while the owner keeps at least 70% (rounded up); 0: no more.
-- The numbers model's pickOf and grow.js's, the same)
create or replace function farm_pick_of(base integer, picked integer) returns integer
language sql immutable set search_path = public as $$
  select case when base - picked - greatest(1, base / 10) >= (7 * base + 9) / 10 then greatest(1, base / 10) else 0 end
$$;
revoke execute on function farm_pick_of(integer, integer) from public, anon, authenticated;

-- (picking as soon as a crop is ripe (the product owner, 22 December 2026: "As soon as it's ripe"; planned: its label's
-- time and a quarter): the pick time's function, from update 40's first version, gone)
drop function if exists farm_pick_secs(farm_crops);

-- (the product owner, 22 December 2026: picking and tricks are limited per plant, not per day: the day's counts and the
-- day's picked worth, from update 40's first version, gone)
drop function if exists farm_worth_left(uuid);
drop function if exists farm_plot_pickable(uuid, farm_plots, timestamptz, bigint);

-- (a plot of theirs you could pick now: a ripe crop, not picked by you, picked fewer than 3 times, some left to pick (the
-- owner keeps 70%))
create or replace function farm_plot_pickable(me uuid, p farm_plots, at timestamptz) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare c farm_crops;
begin
  if p.crop is null then return false; end if;
  select * into c from farm_crops where id = p.crop;
  if farm_progress(p, c, at) < 1 then return false; end if;
  if exists (select 1 from farm_picks k where k.owner = p.owner and k.plot = p.plot and k.started = p.started and k.friend = me) then return false; end if;
  if (select count(*) from farm_picks k where k.owner = p.owner and k.plot = p.plot and k.started = p.started) >= 3 then return false; end if;
  return farm_pick_of(farm_base(p, c), p.picked) > 0;
end $$;
revoke execute on function farm_plot_pickable(uuid, farm_plots, timestamptz) from public, anon, authenticated;

-- (your settings as the page sees them: your dog guarding, its food)
create or replace function farm_settings_json(me uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare s farm_settings := farm_settings_of(me);
begin
  return jsonb_build_object('dog', s.dog, 'food_until', s.food_until);
end $$;
revoke execute on function farm_settings_json(uuid) from public, anon, authenticated;

-- (a friend's farm as you see it (update 39's, and stage 3b's): their level and plots (only problems that have come),
-- whether a dog guards it now (not till when), whether you may play tricks there; per ripe plot, whether
-- you can pick it. Never who else picked, their lists or their dog's food)
create or replace function farm_visit_json(me uuid, them uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  f farm_farms;
  s farm_settings := farm_settings_of(them);
  at timestamptz := farm_now();
  today date := farm_day();
  open_ boolean;
begin
  select * into f from farm_farms where owner = them;
  open_ := farm_real_friends(me, them);
  return jsonb_build_object(
    'now', at, 'day', today,
    'friend', jsonb_build_object('id', them, 'name', farm_name(them), 'level', f.level, 'plots', f.plots,
      'home', (select w.id from worlds w where w.owner = them order by w.created_at, w.id limit 1),
      'guarded', farm_dog_guards(them), 'tricks_ok', farm_tricks_ok(me, them)),
    'plots', coalesce((select jsonb_agg(farm_plot_json(p, at) || case when p.crop is null then '{}'::jsonb else jsonb_build_object('pick',
        jsonb_build_object('can', open_ and farm_plot_pickable(me, p, at),
          'mine', exists (select 1 from farm_picks k where k.owner = p.owner and k.plot = p.plot and k.started = p.started and k.friend = me and k.n > 0),
          'spotted', exists (select 1 from farm_picks k where k.owner = p.owner and k.plot = p.plot and k.started = p.started and k.friend = me and k.n = 0))) end order by p.plot) from farm_plots p where p.owner = them), '[]'),
    'help_xp_left', greatest(0, 30 - coalesce((select sum(n) from farm_friend_day where owner = me and day = today and what = 'help_xp'), 0)),
    'thanked', exists (select 1 from farm_friend_day where owner = me and friend = them and day = today and what = 'thanks'),
    'real', farm_real_friends(me, them));
end $$;
revoke execute on function farm_visit_json(uuid, uuid) from public, anon, authenticated;

-- ----- What the page calls -----

-- Your friends who have a farm open to friends (update 39's, and: a sign when there's something you can pick now)
create or replace function farm_friends() returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  at timestamptz := farm_now();
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  if is_restricted(me) then raise exception 'You can''t visit friends'' farms right now.'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', x.owner, 'name', x.name, 'level', x.level, 'needs_help', x.needs, 'can_pick', x.can_pick)
      order by x.needs desc, lower(x.name))
    from (select f.owner, f.level, farm_name(f.owner) as name,
        exists (select 1 from farm_plots p where p.owner = f.owner and farm_needs_help(p, at)) as needs,
        farm_real_friends(me, f.owner)
          and exists (select 1 from farm_plots p where p.owner = f.owner and farm_plot_pickable(me, p, at)) as can_pick
      from friendships fr
      join farm_farms f on f.owner = case when fr.requester = me then fr.addressee else fr.requester end
      where fr.status = 'accepted' and (fr.requester = me or fr.addressee = me) and f.owner <> me
        and not is_blocked_between(me, f.owner) and farm_open_to_friends(f.owner)) x), '[]');
end $$;
revoke execute on function farm_friends() from public, anon;
grant execute on function farm_friends() to authenticated;

-- Help a friend (update 39's, and: fixing a friend's trick gives nobody XP)
create or replace function farm_help(friend_id uuid, plot_list integer[], req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  at timestamptz := farm_now();
  today date := farm_day();
  answered jsonb;
  p farm_plots;
  c farm_crops;
  prog double precision;
  pl integer;
  i integer;
  n integer;
  nt integer;
  fixed_all integer := 0;
  plain_all integer := 0; -- (fixed, not tricks: the XP and the count)
  xp_left integer;
  give integer := 0;
  done jsonb := '[]';
  skipped jsonb := '[]';
  reached jsonb;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  perform farm_friend_ok(me, friend_id);
  if not exists (select 1 from farm_farms where owner = me) then raise exception 'Open your own farm first.'; end if;
  -- (the locks, always in this order: your pace row (farm_pace_check), then both farms in one statement, the lower id
  -- first, then the plots: two friends acting on each other's farms at once never wait on each other forever)
  perform 1 from farm_farms where owner in (me, friend_id) order by owner for update;
  answered := farm_answered(me, req);
  if answered is not null then return answered; end if;
  if plot_list is null or cardinality(plot_list) = 0 or cardinality(plot_list) > 24 then raise exception 'Choose 1 to 24 plots.'; end if;
  xp_left := greatest(0, 30 - coalesce((select sum(x.n) from farm_friend_day x where x.owner = me and x.day = today and x.what = 'help_xp'), 0));
  for pl in select x from unnest(plot_list) with ordinality u(x, o) group by x order by min(o) loop
    select * into p from farm_plots where owner = friend_id and plot = pl for update;
    if not found or p.crop is null then
      skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nothing growing'));
      continue;
    end if;
    select * into c from farm_crops where id = p.crop;
    prog := farm_progress(p, c, at);
    if prog >= 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'ripe: its care is settled')); continue; end if;
    n := 0;
    nt := 0;
    for i in 1 .. coalesce(array_length(p.problems, 1), 0) loop
      if p.problems[i] <= prog + 1e-9 and (p.fixed & (1 << (i - 1))) = 0 then
        p.fixed := p.fixed | (1 << (i - 1));
        n := n + 1;
        if (p.tricks & (1 << (i - 1))) = 0 then nt := nt + 1; end if;
      end if;
    end loop;
    if n = 0 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nothing to tend')); continue; end if;
    update farm_plots set fixed = p.fixed where owner = friend_id and plot = pl;
    fixed_all := fixed_all + n;
    plain_all := plain_all + nt;
    done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'fixed', n));
  end loop;
  if fixed_all > 0 then
    give := least(plain_all, xp_left);
    perform farm_friend_count(me, friend_id, 'help_xp', give);
    perform farm_count(me, 'help', plain_all, today);
    insert into farm_log (owner, who, what, n, at) values (friend_id, me, 'help', fixed_all, at);
  end if;
  reached := farm_add_xp(me, give, req);
  return farm_answer(me, req, farm_visit_json(me, friend_id) || jsonb_build_object('done', done, 'skipped', skipped,
    'xp', give, 'levels', reached, 'me', jsonb_build_object('level', (select level from farm_farms where owner = me),
      'xp', (select xp from farm_farms where owner = me))));
end $$;
revoke execute on function farm_help(uuid, integer[], text) from public, anon;
grant execute on function farm_help(uuid, integer[], text) to authenticated;

-- Pick a friend's ripe crops (R21): real friends only (friends a day, both farms played on a day); as soon as it's ripe;
-- once per crop for each friend, at most 3 picks a crop (the product owner: per plant, not per day); a tenth of the fruit
-- after care (at least 1), the owner always keeping 70%. The produce into your warehouse; their log. A guard dog with
-- food has its chance at each plot (rolled here): caught, the pick stays with them, still counts as your pick of that
-- crop, and you give them a tenth of its worth (at most what you have). No XP.
create or replace function farm_pick(friend_id uuid, plot_list integer[], req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  at timestamptz := farm_now();
  today date := farm_day();
  answered jsonb;
  theirs farm_settings;
  p farm_plots;
  c farm_crops;
  pl integer;
  n integer;
  worth bigint;
  chance double precision := 0;
  fine bigint;
  done jsonb := '[]';
  skipped jsonb := '[]';
  caught jsonb := '[]';
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  perform farm_friend_ok(me, friend_id);
  if not exists (select 1 from farm_farms where owner = me) then raise exception 'Open your own farm first.'; end if;
  perform 1 from farm_farms where owner in (me, friend_id) order by owner for update;
  answered := farm_answered(me, req);
  if answered is not null then return answered; end if;
  if plot_list is null or cardinality(plot_list) = 0 or cardinality(plot_list) > 24 then raise exception 'Choose 1 to 24 plots.'; end if;
  if not farm_real_friends(me, friend_id) then
    raise exception 'You can pick on a friend''s farm once you''ve been friends a day and you''ve both played your farms.';
  end if;
  theirs := farm_settings_of(friend_id);
  if farm_dog_guards(friend_id) then chance := (array[0, 0.1, 0.3, 0.5])[theirs.dog + 1]; end if;
  for pl in select x from unnest(plot_list) with ordinality u(x, o) group by x order by min(o) loop
    select * into p from farm_plots where owner = friend_id and plot = pl for update;
    if not found or p.crop is null then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nothing growing')); continue; end if;
    select * into c from farm_crops where id = p.crop;
    if farm_progress(p, c, at) < 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'not ripe yet')); continue; end if;
    -- (once a crop: picked, or spotted by its guard dog (a pick of nothing), said apart)
    select k.n into n from farm_picks k where k.owner = friend_id and k.plot = pl and k.started = p.started and k.friend = me;
    if found then
      skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', case when n > 0 then 'picked already' else 'spotted' end));
      continue;
    end if;
    if (select count(*) from farm_picks k where k.owner = friend_id and k.plot = pl and k.started = p.started) >= 3 then
      skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'picked 3 times'));
      continue;
    end if;
    n := farm_pick_of(farm_base(p, c), p.picked);
    -- (none to pick: a crop too small ever to pick (a radish's 2, cress's 3: its owner keeps 70%), or friends have picked
    -- all there is)
    if n = 0 then
      skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', case when p.picked = 0 then 'too small to pick' else 'they keep the rest' end));
      continue;
    end if;
    worth := n * c.sell;
    if chance > 0 and farm_roll() < chance then
      insert into farm_picks (owner, plot, started, friend, n, at) values (friend_id, pl, p.started, me, 0, at);
      fine := least(worth / 10, coalesce((select balance from farm_wallet where owner = me and money = 'gold'), 0));
      if fine > 0 then
        perform farm_pay(me, 'gold', -fine, 'Caught by a guard dog', req);
        perform farm_pay(friend_id, 'gold', fine, 'Your guard dog caught a picker', null);
      end if;
      insert into farm_log (owner, who, what, plot, crop, n, at) values (friend_id, me, 'caught', pl, c.id, fine, at);
      caught := caught || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'fine', fine));
    else
      insert into farm_picks (owner, plot, started, friend, n, at) values (friend_id, pl, p.started, me, n, at);
      update farm_plots set picked = picked + n where owner = friend_id and plot = pl;
      perform farm_give(me, c.id, n);
      insert into farm_log (owner, who, what, plot, crop, n, at) values (friend_id, me, 'pick', pl, c.id, n, at);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'n', n));
    end if;
  end loop;
  return farm_answer(me, req, farm_visit_json(me, friend_id) || jsonb_build_object('done', done, 'skipped', skipped, 'caught', caught,
    'me', jsonb_build_object('gold', coalesce((select balance from farm_wallet where owner = me and money = 'gold'), 0),
      'items', coalesce((select jsonb_object_agg(item, count) from farm_items where owner = me and count > 0), '{}'))));
end $$;
revoke execute on function farm_pick(uuid, integer[], text) from public, anon;
grant execute on function farm_pick(uuid, integer[], text) to authenticated;

-- A trick (R22): a weed or bug on a real friend's growing crop, in its first half: once a crop from you, at most 3 a crop
-- (the product owner: per plant, not per day); added at the end of the crop's problems
-- (it comes now) and marked a trick (removing it gives nobody XP); their log
create or replace function farm_trick(friend_id uuid, plot_n integer, kind text, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  at timestamptz := farm_now();
  today date := farm_day();
  answered jsonb;
  mine farm_settings;
  p farm_plots;
  c farm_crops;
  prog double precision;
  len integer;
  b integer;
  tn integer := 0;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  perform farm_friend_ok(me, friend_id);
  if not exists (select 1 from farm_farms where owner = me) then raise exception 'Open your own farm first.'; end if;
  perform 1 from farm_farms where owner in (me, friend_id) order by owner for update;
  answered := farm_answered(me, req);
  if answered is not null then return answered; end if;
  if kind is null or kind not in ('weeds', 'bugs') then raise exception 'The farm can''t do that.'; end if;
  if not farm_real_friends(me, friend_id) then
    raise exception 'You can play tricks on a friend''s farm once you''ve been friends a day and you''ve both played your farms.';
  end if;
  select * into p from farm_plots where owner = friend_id and plot = plot_n for update;
  if not found or p.crop is null then raise exception 'Nothing''s growing there.'; end if;
  select * into c from farm_crops where id = p.crop;
  prog := farm_progress(p, c, at);
  if prog >= 0.5 then raise exception 'Tricks only on a crop in the first half of its growing.'; end if;
  for b in 0 .. 15 loop
    if (p.tricks & (1 << b)) <> 0 then tn := tn + 1; end if;
  end loop;
  if exists (select 1 from farm_tricked k where k.owner = friend_id and k.plot = plot_n and k.started = p.started and k.friend = me and k.kind = farm_trick.kind) then
    raise exception 'You''ve put a % on that crop already.', case when kind = 'weeds' then 'weed' else 'bug' end;
  end if;
  if tn >= 3 then raise exception 'That crop has had all the tricks it can take.'; end if;
  len := coalesce(array_length(p.problems, 1), 0);
  -- (it comes now: a hair before now, so it shows at once)
  update farm_plots set problems = problems || greatest(0, prog - 0.00001)::real,
    kinds = kinds || (case when kind = 'weeds' then 1 else 2 end)::smallint, tricks = tricks | (1 << len)
    where owner = friend_id and plot = plot_n;
  insert into farm_tricked (owner, plot, started, friend, kind, at) values (friend_id, plot_n, p.started, me, kind, at);
  insert into farm_log (owner, who, what, plot, crop, n, at) values (friend_id, me, 'trick', plot_n, c.id, 1, at);
  return farm_answer(me, req, farm_visit_json(me, friend_id) || jsonb_build_object('tricked', plot_n, 'kind', kind));
end $$;
revoke execute on function farm_trick(uuid, integer, text, text) from public, anon;
grant execute on function farm_trick(uuid, integer, text, text) to authenticated;

-- Your settings (R23): which of your dogs guards (0: none)
create or replace function farm_set(what text, val text, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  answered jsonb;
  d integer;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  perform farm_lock(me);
  answered := farm_answered(me, req);
  if answered is not null then return answered; end if;
  insert into farm_settings (owner) values (me) on conflict do nothing;
  if what = 'dog' then
    if val is null or val !~ '^[0-3]$' then raise exception 'The farm can''t do that.'; end if;
    d := val::integer;
    if d > 0 and not exists (select 1 from farm_dogs where owner = me and dog = d) then raise exception 'You haven''t got that dog.'; end if;
    update farm_settings set dog = d where owner = me;
  else
    raise exception 'The farm can''t do that.';
  end if;
  return farm_answer(me, req, farm_json(me));
end $$;
revoke execute on function farm_set(text, text, text) from public, anon;
grant execute on function farm_set(text, text, text) to authenticated;

-- Guard dogs (R23): buy the second (150,000 farm gold) or the third (600,000: after the second), never for gems; food
-- for the dog guarding, n days (up to 28 days ahead), each day your level's dog food
create or replace function farm_dog(what text, n integer, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  s farm_settings;
  answered jsonb;
  at timestamptz := farm_now();
  until_ timestamptz;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  answered := farm_answered(me, req);
  if answered is not null then return answered; end if;
  insert into farm_settings (owner) values (me) on conflict do nothing;
  s := farm_settings_of(me);
  if what = 'buy' then
    if n is null or n not in (2, 3) then raise exception 'The farm can''t do that.'; end if;
    if exists (select 1 from farm_dogs where owner = me and dog = n) then raise exception 'You''ve got that dog already.'; end if;
    if n = 3 and not exists (select 1 from farm_dogs where owner = me and dog = 2) then raise exception 'The third dog comes after the second.'; end if;
    perform farm_pay(me, 'gold', -(array[0, 0, 150000, 600000])[n + 1], 'A guard dog', req);
    insert into farm_dogs (owner, dog, got_at) values (me, n, at);
    if s.dog = 0 then update farm_settings set dog = n where owner = me; end if;
  elsif what = 'food' then
    if s.dog = 0 or not exists (select 1 from farm_dogs where owner = me and dog = s.dog) then raise exception 'You need a dog guarding to buy its food.'; end if;
    if n is null or n < 1 or n > 28 then raise exception 'Dog food: 1 to 28 days.'; end if;
    until_ := greatest(coalesce(s.food_until, at), at) + make_interval(days => n);
    if until_ > at + interval '28 days' + interval '1 minute' then raise exception 'Dog food can be bought up to 28 days ahead.'; end if;
    perform farm_pay(me, 'gold', -(n * (select dog_food from farm_levels where level = f.level)), 'Dog food', req);
    update farm_settings set food_until = until_ where owner = me;
  else
    raise exception 'The farm can''t do that.';
  end if;
  return farm_answer(me, req, farm_json(me));
end $$;
revoke execute on function farm_dog(text, integer, text) from public, anon;
grant execute on function farm_dog(text, integer, text) to authenticated;

-- ----- Update 38's farm, with stage 3b's changes -----

-- Your farm as the page sees it (update 38's, and: your settings, dogs, what friends picked, your level's dog food and
-- picked-worth cap)
create or replace function farm_json(me uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  f farm_farms;
  at timestamptz := farm_now();
  today date := farm_day();
  days date[];
  t farm_main_tasks;
begin
  select * into f from farm_farms where owner = me;
  select array_agg(d::date order by d) into days from generate_series(greatest(f.made_day, today - 6), today, interval '1 day') d;
  select * into t from farm_main_tasks where n = f.main;
  return jsonb_build_object(
    'now', at, 'day', today,
    'farm', jsonb_build_object('level', f.level, 'xp', f.xp, 'plots', f.plots, 'main', f.main, 'made_day', f.made_day,
      'room', floor(farm_room(f) * 100) / 100, 'room_day', (select room from farm_levels where level = f.level)),
    'wallet', coalesce((select jsonb_object_agg(money, balance) from farm_wallet where owner = me), '{}'),
    'items', coalesce((select jsonb_object_agg(item, count) from farm_items where owner = me and count > 0), '{}'),
    'plots', coalesce((select jsonb_agg(farm_plot_json(p, at) order by p.plot) from farm_plots p where p.owner = me), '[]'),
    'gifts', coalesce((select jsonb_agg(jsonb_build_object('day', d, 'gift', farm_gift_of(d)) order by d) from unnest(days) d
      where not exists (select 1 from farm_claims c where c.owner = me and c.what = 'gift:' || to_char(d, 'YYYY-MM-DD'))), '[]'),
    'tasks', coalesce((select jsonb_agg(jsonb_build_object('day', d, 'n', k.n, 'what', k.what, 'target', k.target,
      'done', farm_done_since(me, k.what, d)) order by d, k.n) from unnest(days) d, farm_tasks_of(d) k
      where not exists (select 1 from farm_claims c where c.owner = me and c.what = 'task:' || to_char(d, 'YYYY-MM-DD') || ':' || k.n)), '[]'),
    'main', case when t.n is null then null else to_jsonb(t) || jsonb_build_object('done', farm_main_progress(me, t)) end,
    'settings', farm_settings_json(me),
    'dogs', coalesce((select jsonb_agg(d.dog order by d.dog) from farm_dogs d where d.owner = me), '[]'),
    'guarded', farm_dog_guards(me),
    'dog_food', (select dog_food from farm_levels where level = f.level),
    'picked', coalesce((select jsonb_object_agg(q.plot, q.picked) from farm_plots q where q.owner = me and q.picked > 0), '{}'),
    'counts', coalesce((select jsonb_object_agg(day, w) from (select day, jsonb_object_agg(what, n) w from farm_counts
      where owner = me and day >= today - 6 group by day) x), '{}'));
end $$;
revoke execute on function farm_json(uuid) from public, anon, authenticated;

-- Acting on your plots (update 38's, and: fixing a friend's trick gives no XP and isn't counted; a harvest gives the
-- fruit after care less what friends picked; a plot's tricks and picks go with its crop)
create or replace function farm_act(plot_list integer[], what text, crop_id text, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  p farm_plots;
  c farm_crops;
  pick farm_crops;
  answered jsonb;
  skipped jsonb := '[]';
  done jsonb := '[]';
  stage_at double precision[] := array[0, 0.1, 0.3, 0.6, 1];
  at timestamptz := farm_now();
  today date := farm_day();
  gained numeric := 0;
  tend_used integer; -- (tending's XP given today)
  give integer;
  reached jsonb;
  prog double precision;
  secs integer;
  st integer;
  n integer;
  i integer;
  kept integer;
  nt integer; -- (of those fixed, not friends' tricks: the XP and the count)
  add integer;
  pl integer;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  answered := farm_answered(me, req);
  if answered is not null then return answered; end if;
  if what is null or what not in ('plant', 'tend', 'harvest', 'dig', 'feed') then raise exception 'The farm can''t do that.'; end if;
  if plot_list is null or cardinality(plot_list) = 0 or cardinality(plot_list) > 24 then raise exception 'Choose 1 to 24 plots.'; end if;
  if what = 'plant' then
    select * into pick from farm_crops where id = crop_id;
    if not found then raise exception 'There are no seeds like that.'; end if;
  end if;
  tend_used := case when f.tend_day = today then f.tend_xp else 0 end;
  for pl in select x from unnest(plot_list) with ordinality u(x, o) group by x order by min(o) loop
    select * into p from farm_plots where owner = me and plot = pl for update;
    if not found then
      skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', case when pl between 0 and 23 then 'not yours yet' else 'no such plot' end));
      continue;
    end if;
    if what = 'plant' then
      if p.crop is not null then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'already planted')); continue; end if;
      if not pick.for_sale or pick.level > f.level then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'not open to you yet')); continue; end if;
      update farm_items set count = count - 1 where owner = me and item = 'seed.' || pick.id and count >= 1;
      if not found then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'no seeds left')); continue; end if;
      p := farm_start(p, pick, 0);
      p.planted_day := today;
      update farm_plots set crop = p.crop, cycle = p.cycle, started = p.started, planted_day = p.planted_day, skip = 0, fed = 0,
        problems = p.problems, kinds = p.kinds, fixed = 0, tricks = 0, picked = 0 where owner = me and plot = pl;
      perform farm_count(me, 'plant', 1, today);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', pick.id));
      continue;
    end if;
    if p.crop is null then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nothing growing')); continue; end if;
    select * into c from farm_crops where id = p.crop;
    prog := farm_progress(p, c, at);
    secs := case when p.cycle > 0 and c.regrow > 0 then c.regrow else c.grow end;
    if what = 'tend' then
      if prog >= 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'ripe: its care is settled')); continue; end if;
      n := 0;
      nt := 0;
      for i in 1 .. coalesce(array_length(p.problems, 1), 0) loop
        if p.problems[i] <= prog + 1e-9 and (p.fixed & (1 << (i - 1))) = 0 then
          p.fixed := p.fixed | (1 << (i - 1));
          n := n + 1;
          if (p.tricks & (1 << (i - 1))) = 0 then nt := nt + 1; end if;
        end if;
      end loop;
      if n = 0 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nothing to tend')); continue; end if;
      update farm_plots set fixed = p.fixed where owner = me and plot = pl;
      give := least(nt, greatest(30 - tend_used, 0));
      gained := gained + give;
      tend_used := tend_used + give;
      perform farm_count(me, 'tend', nt, today);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'fixed', n));
    elsif what = 'harvest' then
      if prog < 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'not ripe yet')); continue; end if;
      n := 0;
      for i in 1 .. coalesce(array_length(p.problems, 1), 0) loop
        if (p.fixed & (1 << (i - 1))) = 0 then n := n + 1; end if;
      end loop;
      kept := greatest(0, c.fruit - round(c.fruit * least(25, n * 5) / 100.0)::integer - p.picked); -- (less what friends picked)
      if kept > 0 then perform farm_give(me, c.id, kept); end if;
      gained := gained + c.xp;
      perform farm_count(me, 'harvest', 1, today);
      perform farm_count(me, 'kind:' || c.id, 1, null);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'fruit', kept, 'picked', p.picked, 'lost', c.fruit - kept - p.picked, 'xp', c.xp));
      if p.cycle + 1 < c.harvests then
        p := farm_start(p, c, p.cycle + 1);
        update farm_plots set cycle = p.cycle, started = p.started, skip = 0, fed = 0, problems = p.problems, kinds = p.kinds, fixed = 0, tricks = 0, picked = 0
          where owner = me and plot = pl;
      else
        update farm_plots set crop = null, cycle = 0, started = null, planted_day = null, skip = 0, fed = 0, problems = '{}', kinds = '{}', fixed = 0, tricks = 0, picked = 0
          where owner = me and plot = pl;
      end if;
    elsif what = 'dig' then
      -- (before it sprouts (the seed stage of its first crop): the seed back, and the day's planted count back)
      if p.cycle = 0 and prog < stage_at[2] then
        perform farm_give(me, 'seed.' || c.id, 1);
        perform farm_count(me, 'plant', -1, p.planted_day);
        done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'seed', true));
      else
        done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'seed', false));
      end if;
      update farm_plots set crop = null, cycle = 0, started = null, planted_day = null, skip = 0, fed = 0, problems = '{}', kinds = '{}', fixed = 0, tricks = 0, picked = 0
        where owner = me and plot = pl;
    elsif what = 'feed' then
      if prog >= 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'ripe already')); continue; end if;
      st := 0;
      for i in 1 .. 4 loop
        if prog >= stage_at[i] - 1e-9 then st := i - 1; end if;
      end loop;
      if (p.fed & (1 << st)) <> 0 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'fed this stage')); continue; end if;
      -- (the rest of the stage, at most 4 hours, rounded half up as grow.js; under a second left: nothing to skip)
      add := round(least(14400, (stage_at[st + 2] - prog) * secs)::numeric)::integer;
      if add < 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nearly ripe')); continue; end if;
      update farm_items set count = count - 1 where owner = me and item = 'fertiliser' and count >= 1;
      if not found then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'no fertiliser left')); continue; end if;
      update farm_plots set skip = skip + add, fed = fed | (1 << st) where owner = me and plot = pl;
      perform farm_count(me, 'feed', 1, today);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'skip', add));
    end if;
  end loop;
  if what = 'tend' then update farm_farms set tend_day = today, tend_xp = tend_used where owner = me; end if;
  -- (who picked or tricked a crop that's gone (harvested, dug): no longer needed)
  if what in ('harvest', 'dig') then
    delete from farm_picks k where k.owner = me
      and not exists (select 1 from farm_plots q where q.owner = me and q.plot = k.plot and q.started = k.started);
    delete from farm_tricked k where k.owner = me
      and not exists (select 1 from farm_plots q where q.owner = me and q.plot = k.plot and q.started = k.started);
  end if;
  reached := farm_add_xp(me, gained, req);
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('done', done, 'skipped', skipped, 'levels', reached));
end $$;
revoke execute on function farm_act(integer[], text, text, text) from public, anon;
grant execute on function farm_act(integer[], text, text, text) to authenticated;

-- Claiming (update 38's, and: a main task's guard dog)
create or replace function farm_claim(what text, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  l farm_levels;
  t farm_main_tasks;
  c farm_crops;
  a jsonb;
  d date;
  k integer;
  w text;
  target integer;
  gift text;
  reached jsonb := '[]';
  today date := farm_day();
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  select * into l from farm_levels where level = f.level;
  if what ~ '^(gift|task):\d{4}-\d\d-\d\d(:[1-3])?$' then
    begin
      d := substring(what from '\d{4}-\d\d-\d\d')::date;
    exception when others then
      raise exception 'That one isn''t waiting any more.';
    end;
    if d > today or d < today - 6 or d < f.made_day then raise exception 'That one isn''t waiting any more.'; end if;
  end if;
  if what ~ '^gift:\d{4}-\d\d-\d\d$' then
    insert into farm_claims (owner, what, at) values (me, what, farm_now()) on conflict do nothing;
    if not found then raise exception 'You''ve opened that gift.'; end if;
    gift := farm_gift_of(d);
    if gift = 'seeds' then
      -- (6 seeds of the newest "once a day" crop open at your level: the potato in stage 2a)
      select * into c from farm_crops where for_sale and rhythm = 'day' and harvests = 1 and level <= f.level
        order by level desc, sort limit 1;
      perform farm_give(me, 'seed.' || c.id, 6);
    elsif gift = 'fertiliser' then
      perform farm_give(me, 'fertiliser', 3);
    elsif gift = 'gold' then
      perform farm_pay(me, 'gold', l.task_gold, 'The day''s gift', req);
    else
      perform farm_pay(me, 'gems', 10, 'The day''s gift', req);
    end if;
  elsif what ~ '^task:\d{4}-\d\d-\d\d:[1-3]$' then
    k := right(what, 1)::integer;
    select x.what, x.target into w, target from farm_tasks_of(d) x where x.n = k;
    if farm_done_since(me, w, d) < target then raise exception 'That task isn''t done yet.'; end if;
    insert into farm_claims (owner, what, at) values (me, what, farm_now()) on conflict do nothing;
    if not found then raise exception 'You''ve had that task''s reward.'; end if;
    perform farm_pay(me, 'gold', l.task_gold, 'A daily task', req);
    reached := farm_add_xp(me, l.task_xp, req);
  elsif what = 'main' then
    select * into t from farm_main_tasks where n = f.main;
    if not found then raise exception 'You''ve done every main task for now.'; end if;
    if farm_main_progress(me, t) < t.target then raise exception 'That task isn''t done yet.'; end if;
    insert into farm_claims (owner, what, at) values (me, 'main:' || t.n, farm_now()) on conflict do nothing;
    update farm_farms set main = main + 1 where owner = me;
    perform farm_pay(me, 'gold', t.gold, 'Main task ' || t.n, req);
    perform farm_pay(me, 'gems', t.gems, 'Main task ' || t.n, req);
    if t.seed is not null and t.seeds > 0 then perform farm_give(me, 'seed.' || t.seed, t.seeds); end if;
    if t.bags > 0 then perform farm_give(me, 'fertiliser', t.bags); end if;
    -- (update 40: a main task's guard dog (main task 21: the first), guarding at once if none is)
    if t.dog > 0 then
      insert into farm_dogs (owner, dog, got_at) values (me, t.dog, farm_now()) on conflict do nothing;
      insert into farm_settings (owner, dog) values (me, t.dog)
        on conflict (owner) do update set dog = case when farm_settings.dog = 0 then excluded.dog else farm_settings.dog end;
    end if;
  else
    raise exception 'There''s nothing like that to claim.';
  end if;
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('levels', reached));
end $$;
revoke execute on function farm_claim(text, text) from public, anon;
grant execute on function farm_claim(text, text) to authenticated;

-- =====================================================================
-- The Farm: inviting friends, a welcome back (update 41: docs/design/GARDEN_FARM_PRD.md, stage 3c).
-- =====================================================================
-- ----- Invites: who invited whom (once a pair), and when its reward was given -----
create table if not exists farm_invites (
  inviter uuid not null references profiles (id) on delete cascade,
  invitee uuid not null references profiles (id) on delete cascade,
  at timestamptz not null,
  rewarded_at timestamptz,
  primary key (inviter, invitee),
  check (inviter <> invitee)
);
create index if not exists farm_invites_invitee on farm_invites (invitee);
alter table farm_invites enable row level security;
revoke all on farm_invites from authenticated, anon;

-- ----- Helpers (not called by the page) -----
-- (who invited you, by name: real Sunrise friends still, not blocked either way; in your farm's first week)
create or replace function farm_invited_by(me uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce((select jsonb_agg(farm_name(i.inviter) order by i.at)
    from farm_invites i join farm_farms f on f.owner = me
    where i.invitee = me and f.made_day >= farm_day() - 6 and are_friends(me, i.inviter) and not is_blocked_between(me, i.inviter)), '[]')
$$;
revoke execute on function farm_invited_by(uuid) from public, anon, authenticated;

-- (a welcome back offered when it's earned: 14 days or more since you last played (or since the farm was made, if it
-- hasn't been played since update 39); one a month (Sydney's). Recorded before the day's first action marks it played
-- (farm_mark_day), and by farm_get: so doing something first never takes it away)
create or replace function farm_offer_welcome(me uuid) returns void
language plpgsql security definer set search_path = public as $$
declare f farm_farms;
begin
  select * into f from farm_farms where owner = me;
  if found and coalesce(f.played_day, f.made_day) <= farm_day() - 14 then
    insert into farm_claims (owner, what, at) values (me, 'welcome-offer:' || to_char(farm_day(), 'YYYY-MM'), farm_now()) on conflict do nothing;
  end if;
end $$;
revoke execute on function farm_offer_welcome(uuid) from public, anon, authenticated;

-- (the month of a welcome back waiting: this month's offer, or last month's (offered on the 31st, claimed on the 1st),
-- not yet claimed; null: none)
create or replace function farm_welcome_month(me uuid) returns text
language sql stable security definer set search_path = public as $$
  select substring(o.what from 15) from farm_claims o
  where o.owner = me and o.what in ('welcome-offer:' || to_char(farm_day(), 'YYYY-MM'), 'welcome-offer:' || to_char(farm_day() - interval '1 month', 'YYYY-MM'))
    and not exists (select 1 from farm_claims c where c.owner = me and c.what = 'welcome:' || substring(o.what from 15))
  order by o.what desc limit 1
$$;
revoke execute on function farm_welcome_month(uuid) from public, anon, authenticated;
create or replace function farm_welcome_waiting(me uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select farm_welcome_month(me) is not null
$$;
revoke execute on function farm_welcome_waiting(uuid) from public, anon, authenticated;

-- (update 39's played day, and: a welcome back earned is offered first)
create or replace function farm_mark_day(me uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform farm_offer_welcome(me);
  update farm_farms set played_day = farm_day() where owner = me and played_day is distinct from farm_day();
  if found then perform farm_count(me, 'days', 1, null); end if;
end $$;
revoke execute on function farm_mark_day(uuid) from public, anon, authenticated;

-- ----- What the page calls -----

-- Your Sunrise friends without a farm (to invite: R24), each with whether you've invited them; not blocked either way;
-- none while you're restricted. (A call of its own: farm_friends keeps its shape for pages from before stage 3c)
create or replace function farm_invitable() returns jsonb
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  if is_restricted(me) then return '[]'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', x.other, 'name', farm_name(x.other),
      'invited', exists (select 1 from farm_invites i where i.inviter = me and i.invitee = x.other)) order by lower(farm_name(x.other)))
    from (select case when fr.requester = me then fr.addressee else fr.requester end as other
      from friendships fr where fr.status = 'accepted' and (fr.requester = me or fr.addressee = me)) x
    where not exists (select 1 from farm_farms f where f.owner = x.other) and not is_blocked_between(me, x.other)), '[]');
end $$;
revoke execute on function farm_invitable() from public, anon;
grant execute on function farm_invitable() to authenticated;

-- Invite a Sunrise friend to the farm (R24): you have a farm; they're a friend without one (not blocked either way, you
-- not restricted); once a pair; at most 20 waiting (not yet started). They see who invited them when they open the farm;
-- nothing else tells them. Your reward is settled in your own farm_get, once they've played on 3 days
create or replace function farm_invite(friend_id uuid, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  answered jsonb;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  if not exists (select 1 from farm_farms where owner = me) then raise exception 'Open your own farm first.'; end if;
  perform farm_lock(me);
  answered := farm_answered(me, req);
  if answered is not null then return answered; end if;
  if friend_id is null or friend_id = me or is_restricted(me) or not are_friends(me, friend_id) or is_blocked_between(me, friend_id) then
    raise exception 'That isn''t one of your friends.';
  end if;
  if exists (select 1 from farm_farms where owner = friend_id) then raise exception 'They''ve a farm already.'; end if;
  if exists (select 1 from farm_invites where inviter = me and invitee = friend_id) then raise exception 'You''ve invited them already.'; end if;
  if (select count(*) from farm_invites i where i.inviter = me and not exists (select 1 from farm_farms f where f.owner = i.invitee)) >= 20 then
    raise exception 'That''s 20 invites waiting: when some start a farm, invite more.';
  end if;
  insert into farm_invites (inviter, invitee, at) values (me, friend_id, farm_now());
  return farm_answer(me, req, jsonb_build_object('invited', friend_id));
end $$;
revoke execute on function farm_invite(uuid, text) from public, anon;
grant execute on function farm_invite(uuid, text) to authenticated;

-- ----- Update 39's and 40's farm, with stage 3c's changes -----

-- Your farm, now (update 39's, and: a friend's invite rewarded; a welcome back offered when it's earned)
create or replace function farm_get() returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  r record;
  rewards jsonb := '[]';
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  insert into farm_farms (owner, room_at, made_at, made_day) values (me, farm_now(), farm_now(), farm_day())
    on conflict (owner) do nothing;
  if found then
    insert into farm_plots (owner, plot) select me, g from generate_series(0, 5) g on conflict do nothing;
    perform farm_pay(me, 'gold', 6000, 'A new farm', null);
    perform farm_pay(me, 'gems', 0, 'A new farm', null);
    perform farm_give(me, 'seed.veg.potato', 6);
    perform farm_give(me, 'seed.veg.radish', 12);
  end if;
  perform farm_lock(me);
  -- (update 41: an invite's reward, settled only in the inviter's own call: a friend you invited has played their farm on
  -- 3 days, and you're real friends (not blocked either way); 2 bags of fertiliser and 10 gems; at most 5 in all)
  for r in select i.invitee from farm_invites i where i.inviter = me and i.rewarded_at is null
      and coalesce((select t.n from farm_totals t where t.owner = i.invitee and t.what = 'days'), 0) >= 3
      and farm_real_friends(me, i.invitee) and not is_blocked_between(me, i.invitee) order by i.at loop
    exit when (select count(*) from farm_invites x where x.inviter = me and x.rewarded_at is not null) >= 5;
    update farm_invites set rewarded_at = farm_now() where inviter = me and invitee = r.invitee;
    perform farm_give(me, 'fertiliser', 2);
    perform farm_pay(me, 'gems', 10, 'Thanks for inviting a friend', null);
    rewards := rewards || jsonb_build_array(farm_name(r.invitee));
  end loop;
  -- (update 41: the welcome back, offered when it's earned (farm_offer_welcome))
  perform farm_offer_welcome(me);
  -- (keeping only what's needed: the ledger 90 days, answers a day, the day's counts 8 days; and everyone's farm logs 7
  -- days and friends' day counts 8, whoever opens a farm: a child who stops playing doesn't keep collecting who visited)
  delete from farm_ledger where owner = me and at < farm_now() - interval '90 days';
  delete from farm_requests where owner = me and at < farm_now() - interval '1 day';
  delete from farm_counts where owner = me and day < farm_day() - 8;
  delete from farm_log where at < farm_now() - interval '7 days';
  delete from farm_friend_day where day < farm_day() - 8;
  return farm_json(me) || jsonb_build_object('invite_rewards', rewards);
end $$;
revoke execute on function farm_get() from public, anon;
grant execute on function farm_get() to authenticated;

-- Your farm as the page sees it (update 40's, and: who invited you; a welcome back waiting)
create or replace function farm_json(me uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  f farm_farms;
  at timestamptz := farm_now();
  today date := farm_day();
  days date[];
  t farm_main_tasks;
begin
  select * into f from farm_farms where owner = me;
  select array_agg(d::date order by d) into days from generate_series(greatest(f.made_day, today - 6), today, interval '1 day') d;
  select * into t from farm_main_tasks where n = f.main;
  return jsonb_build_object(
    'now', at, 'day', today,
    'farm', jsonb_build_object('level', f.level, 'xp', f.xp, 'plots', f.plots, 'main', f.main, 'made_day', f.made_day,
      'room', floor(farm_room(f) * 100) / 100, 'room_day', (select room from farm_levels where level = f.level)),
    'wallet', coalesce((select jsonb_object_agg(money, balance) from farm_wallet where owner = me), '{}'),
    'items', coalesce((select jsonb_object_agg(item, count) from farm_items where owner = me and count > 0), '{}'),
    'plots', coalesce((select jsonb_agg(farm_plot_json(p, at) order by p.plot) from farm_plots p where p.owner = me), '[]'),
    'gifts', coalesce((select jsonb_agg(jsonb_build_object('day', d, 'gift', farm_gift_of(d)) order by d) from unnest(days) d
      where not exists (select 1 from farm_claims c where c.owner = me and c.what = 'gift:' || to_char(d, 'YYYY-MM-DD'))), '[]'),
    'tasks', coalesce((select jsonb_agg(jsonb_build_object('day', d, 'n', k.n, 'what', k.what, 'target', k.target,
      'done', farm_done_since(me, k.what, d)) order by d, k.n) from unnest(days) d, farm_tasks_of(d) k
      where not exists (select 1 from farm_claims c where c.owner = me and c.what = 'task:' || to_char(d, 'YYYY-MM-DD') || ':' || k.n)), '[]'),
    'main', case when t.n is null then null else to_jsonb(t) || jsonb_build_object('done', farm_main_progress(me, t)) end,
    'settings', farm_settings_json(me),
    'dogs', coalesce((select jsonb_agg(d.dog order by d.dog) from farm_dogs d where d.owner = me), '[]'),
    'guarded', farm_dog_guards(me),
    'dog_food', (select dog_food from farm_levels where level = f.level),
    'picked', coalesce((select jsonb_object_agg(q.plot, q.picked) from farm_plots q where q.owner = me and q.picked > 0), '{}'),
    'invited_by', farm_invited_by(me),
    'welcome', farm_welcome_waiting(me),
    'counts', coalesce((select jsonb_object_agg(day, w) from (select day, jsonb_object_agg(what, n) w from farm_counts
      where owner = me and day >= today - 6 group by day) x), '{}'));
end $$;
revoke execute on function farm_json(uuid) from public, anon, authenticated;

-- Claiming (update 40's, and: the welcome back)
create or replace function farm_claim(what text, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  l farm_levels;
  t farm_main_tasks;
  c farm_crops;
  a jsonb;
  d date;
  k integer;
  w text;
  target integer;
  gift text;
  reached jsonb := '[]';
  today date := farm_day();
  mon text; -- (a welcome back's month)
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  select * into l from farm_levels where level = f.level;
  if what ~ '^(gift|task):\d{4}-\d\d-\d\d(:[1-3])?$' then
    begin
      d := substring(what from '\d{4}-\d\d-\d\d')::date;
    exception when others then
      raise exception 'That one isn''t waiting any more.';
    end;
    if d > today or d < today - 6 or d < f.made_day then raise exception 'That one isn''t waiting any more.'; end if;
  end if;
  if what ~ '^gift:\d{4}-\d\d-\d\d$' then
    insert into farm_claims (owner, what, at) values (me, what, farm_now()) on conflict do nothing;
    if not found then raise exception 'You''ve opened that gift.'; end if;
    gift := farm_gift_of(d);
    if gift = 'seeds' then
      -- (6 seeds of the newest "once a day" crop open at your level: the potato in stage 2a)
      select * into c from farm_crops where for_sale and rhythm = 'day' and harvests = 1 and level <= f.level
        order by level desc, sort limit 1;
      perform farm_give(me, 'seed.' || c.id, 6);
    elsif gift = 'fertiliser' then
      perform farm_give(me, 'fertiliser', 3);
    elsif gift = 'gold' then
      perform farm_pay(me, 'gold', l.task_gold, 'The day''s gift', req);
    else
      perform farm_pay(me, 'gems', 10, 'The day''s gift', req);
    end if;
  elsif what ~ '^task:\d{4}-\d\d-\d\d:[1-3]$' then
    k := right(what, 1)::integer;
    select x.what, x.target into w, target from farm_tasks_of(d) x where x.n = k;
    if farm_done_since(me, w, d) < target then raise exception 'That task isn''t done yet.'; end if;
    insert into farm_claims (owner, what, at) values (me, what, farm_now()) on conflict do nothing;
    if not found then raise exception 'You''ve had that task''s reward.'; end if;
    perform farm_pay(me, 'gold', l.task_gold, 'A daily task', req);
    reached := farm_add_xp(me, l.task_xp, req);
  elsif what = 'main' then
    select * into t from farm_main_tasks where n = f.main;
    if not found then raise exception 'You''ve done every main task for now.'; end if;
    if farm_main_progress(me, t) < t.target then raise exception 'That task isn''t done yet.'; end if;
    insert into farm_claims (owner, what, at) values (me, 'main:' || t.n, farm_now()) on conflict do nothing;
    update farm_farms set main = main + 1 where owner = me;
    perform farm_pay(me, 'gold', t.gold, 'Main task ' || t.n, req);
    perform farm_pay(me, 'gems', t.gems, 'Main task ' || t.n, req);
    if t.seed is not null and t.seeds > 0 then perform farm_give(me, 'seed.' || t.seed, t.seeds); end if;
    if t.bags > 0 then perform farm_give(me, 'fertiliser', t.bags); end if;
    -- (update 40: a main task's guard dog (main task 21: the first), guarding at once if none is)
    if t.dog > 0 then
      insert into farm_dogs (owner, dog, got_at) values (me, t.dog, farm_now()) on conflict do nothing;
      insert into farm_settings (owner, dog) values (me, t.dog)
        on conflict (owner) do update set dog = case when farm_settings.dog = 0 then excluded.dog else farm_settings.dog end;
    end if;
  elsif what = 'welcome' then
    -- (update 41: the welcome back offered this month: 6 of the newest once-a-day seed open to you, a bag of fertiliser)
    mon := farm_welcome_month(me); -- (this month's, or last month's still waiting)
    if mon is null then raise exception 'There''s nothing like that to claim.'; end if;
    insert into farm_claims (owner, what, at) values (me, 'welcome:' || mon, farm_now());
    select * into c from farm_crops where for_sale and rhythm = 'day' and harvests = 1 and level <= f.level
      order by level desc, sort limit 1;
    perform farm_give(me, 'seed.' || c.id, 6);
    perform farm_give(me, 'fertiliser', 1);
  else
    raise exception 'There''s nothing like that to claim.';
  end if;
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('levels', reached));
end $$;
revoke execute on function farm_claim(text, text) from public, anon;
grant execute on function farm_claim(text, text) to authenticated;

-- =====================================================================
-- The Farm: better soil, luck, fast fertiliser (update 42: docs/design/GARDEN_FARM_PRD.md, stage 4a).
-- =====================================================================
-- ----- The soils and the luck: the numbers model's rows (read by everyone, as the crops) -----
create table if not exists farm_tiers (
  tier smallint primary key check (tier between 0 and 5),
  name text not null,
  level integer not null,
  crop numeric not null, -- (×fruit)
  time numeric not null, -- (the growing time's share)
  xp numeric not null,
  luck numeric not null,
  beans integer not null, -- (golden beans a plot)
  price bigint not null -- (farm gold a plot)
);
create table if not exists farm_mutations (
  kind text primary key,
  name text not null,
  words text not null,
  chance numeric not null,
  price integer not null, -- (×its price: Plump, Glowing)
  qty integer not null, -- (×its fruit: Bountiful, Abundant)
  sort integer not null
);
alter table farm_tiers enable row level security;
alter table farm_mutations enable row level security;
drop policy if exists "the soils" on farm_tiers;
create policy "the soils" on farm_tiers for select to authenticated using (true);
drop policy if exists "the luck" on farm_mutations;
create policy "the luck" on farm_mutations for select to authenticated using (true);
revoke insert, update, delete, truncate, references, trigger on farm_tiers, farm_mutations from authenticated, anon;
-- (the numbers model's rows for update 42: node tools/farm-economy.mjs --sql42; don't edit by hand)
insert into farm_tiers (tier, name, level, crop, time, xp, luck, beans, price) values
  (0, 'Ordinary soil', 0, 1, 1, 1, 1, 0, 0),
  (1, 'Rich soil', 20, 2, 1, 1, 1, 0, 750000),
  (2, 'Dark loam', 35, 3, 1, 1.05, 1, 0, 1800000),
  (3, 'Golden soil', 50, 4, 0.97, 1.1, 1.05, 0, 3300000),
  (4, 'Blue crystal soil', 70, 4.5, 0.94, 1.2, 1.15, 1, 4100000),
  (5, 'Purple crystal soil', 90, 5, 0.9, 1.3, 1.25, 2, 6500000)
on conflict (tier) do update set name = excluded.name, level = excluded.level, crop = excluded.crop, time = excluded.time, xp = excluded.xp, luck = excluded.luck, beans = excluded.beans, price = excluded.price;
insert into farm_mutations (kind, name, words, chance, price, qty, sort) values
  ('plump', 'Plump', 'sells for twice as much', 0.03, 2, 1, 1),
  ('glowing', 'Glowing', 'sells for three times as much', 0.01, 3, 1, 2),
  ('bountiful', 'Bountiful', 'Double harvest!', 0.03, 1, 2, 3),
  ('abundant', 'Abundant', 'Triple harvest!', 0.01, 1, 3, 4)
on conflict (kind) do update set name = excluded.name, words = excluded.words, chance = excluded.chance, price = excluded.price, qty = excluded.qty, sort = excluded.sort;
-- (end of the numbers model's rows for update 42)

-- ----- Each plot's soil; the soil its crop started on (its growing time); a fast bag used on it -----
alter table farm_plots add column if not exists tier smallint not null default 0 check (tier between 0 and 5);
alter table farm_plots add column if not exists start_tier smallint not null default 0 check (start_tier between 0 and 5);
alter table farm_plots add column if not exists fast boolean not null default false;

-- ----- Finds: every luck found on a crop (and, 4c, rare and golden crops): the crop book's memory; read by nobody -----
create table if not exists farm_found (
  owner uuid not null references profiles (id) on delete cascade,
  crop text not null,
  what text not null check (what in ('plump', 'glowing', 'bountiful', 'abundant', 'rare', 'golden')),
  first_at timestamptz not null,
  n integer not null default 1,
  primary key (owner, crop, what)
);
alter table farm_found enable row level security;
revoke all on farm_found from authenticated, anon;

-- ----- The items' names (stage 4, settled once: produce <crop>[~rare][~plump|~glowing], seeds seed.<crop>[~rare],
-- fertiliser, fertiliser.fast, bean.golden) and the counts' names (soil, fast fertiliser, gem buys); `not valid` (stage L): rows
-- a later update allows (update 47's weeds and bugs) never stop this update running again -----
alter table farm_items drop constraint if exists farm_items_item_check;
alter table farm_items add constraint farm_items_item_check
  check (item ~ '^((veg|fruit|flower)\.[a-z_]{1,30}(~rare)?(~plump|~glowing)?|seed\.(veg|fruit|flower)\.[a-z_]{1,30}(~rare)?|fertiliser(\.fast)?|bean\.golden)$') not valid;
alter table farm_counts drop constraint if exists farm_counts_what_check;
alter table farm_counts add constraint farm_counts_what_check
  check (what in ('plant', 'harvest', 'sell', 'tend', 'buy', 'exchange', 'feed', 'help', 'soil', 'feed_fast', 'buy_gems')) not valid;
alter table farm_totals drop constraint if exists farm_totals_what_check;
alter table farm_totals add constraint farm_totals_what_check
  check (what ~ '^(plant|harvest|sell|tend|buy|exchange|feed|days|help|soil|feed_fast|buy_gems|kind:(veg|fruit|flower)\.[a-z_]{1,30})$') not valid;

-- ----- Helpers (not called by the page) -----
-- (luck's own dice (the guard dog's is farm_roll): a test can fix it)
create or replace function farm_luck_roll() returns double precision language sql volatile set search_path = public as $$ select random() $$;
revoke execute on function farm_luck_roll() from public, anon, authenticated;

-- (update 39's count, and: better soil, fast fertiliser and gem buys make a played day too)
create or replace function farm_count(me uuid, w text, n integer, d date) returns void
language plpgsql security definer set search_path = public as $$
begin
  if n = 0 then return; end if;
  if d is not null and d >= farm_day() - 7 then
    insert into farm_counts (owner, day, what, n) values (me, d, w, n)
      on conflict (owner, day, what) do update set n = farm_counts.n + excluded.n;
  end if;
  insert into farm_totals (owner, what, n) values (me, w, n)
    on conflict (owner, what) do update set n = farm_totals.n + excluded.n;
  if n > 0 and d = farm_day() and w in ('plant', 'tend', 'harvest', 'feed', 'buy', 'sell', 'exchange', 'soil', 'feed_fast', 'buy_gems') then
    perform farm_mark_day(me);
  end if;
end $$;
revoke execute on function farm_count(uuid, text, integer, date) from public, anon, authenticated;

-- (how far a crop has grown, 0 to 1: update 38's, its growing time × the soil it started on)
create or replace function farm_progress(p farm_plots, c farm_crops, at timestamptz) returns double precision
language sql stable set search_path = public as $$
  select case when p.crop is null or p.started is null then 0
    else least(1, greatest(0, (extract(epoch from (at - p.started)) + p.skip)
      / ((case when p.cycle > 0 and c.regrow > 0 then c.regrow else c.grow end)
        * coalesce((select k.time from farm_tiers k where k.tier = p.start_tier), 1))::double precision)) end
$$;
revoke execute on function farm_progress(farm_plots, farm_crops, timestamptz) from public, anon, authenticated;

-- (a crop's start: update 38's, and the soil it starts on (its growing time), no fast bag on it yet)
create or replace function farm_start(p farm_plots, c farm_crops, cyc integer) returns farm_plots
language plpgsql volatile set search_path = public as $$
declare
  secs integer := case when cyc > 0 and c.regrow > 0 then c.regrow else c.grow end;
  n integer := case when secs < 1800 then 0 when secs < 10800 then 1 else 2 end;
  ats real[] := '{}';
  ks smallint[] := '{}';
  i integer;
begin
  for i in 1 .. n loop
    ats := ats || (0.1 + 0.4 * random())::real;
    ks := ks || floor(random() * 3)::smallint;
  end loop;
  p.crop := c.id; p.cycle := cyc; p.started := farm_now(); p.skip := 0; p.fed := 0; p.fixed := 0;
  p.problems := (select coalesce(array_agg(x order by x), '{}') from unnest(ats) x);
  p.kinds := ks;
  p.start_tier := p.tier;
  p.fast := false;
  return p;
end $$;
revoke execute on function farm_start(farm_plots, farm_crops, integer) from public, anon, authenticated;

-- (a plot as the page sees it: update 38's, and its soil, the soil its crop started on, a fast bag used on it; your farm's
-- and a friend's view alike)
create or replace function farm_plot_json(p farm_plots, at timestamptz) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  c farm_crops;
  prog double precision;
  come jsonb := '[]';
  i integer;
begin
  if p.crop is null then return jsonb_build_object('plot', p.plot, 'crop', null, 'tier', p.tier); end if;
  select * into c from farm_crops where id = p.crop;
  prog := farm_progress(p, c, at);
  for i in 1 .. coalesce(array_length(p.problems, 1), 0) loop
    if p.problems[i] <= prog + 1e-9 then
      come := come || jsonb_build_array(jsonb_build_object('n', i - 1, 'at', p.problems[i],
        'kind', (array['dry', 'weeds', 'bugs'])[p.kinds[i] + 1], 'fixed', (p.fixed & (1 << (i - 1))) <> 0));
    end if;
  end loop;
  return jsonb_build_object('plot', p.plot, 'crop', p.crop, 'cycle', p.cycle, 'started', p.started, 'skip', p.skip,
    'fed', p.fed, 'problems', come, 'tier', p.tier, 'start_tier', p.start_tier, 'fast', p.fast);
end $$;
revoke execute on function farm_plot_json(farm_plots, timestamptz) from public, anon, authenticated;

-- (a ripe crop's fruit after care (update 40's), × its soil first, rounded: one sum for the harvest and the picks)
create or replace function farm_base(p farm_plots, c farm_crops) returns integer
language plpgsql stable set search_path = public as $$
declare
  n integer := 0;
  i integer;
  f integer;
begin
  for i in 1 .. coalesce(array_length(p.problems, 1), 0) loop
    if (p.fixed & (1 << (i - 1))) = 0 then n := n + 1; end if;
  end loop;
  f := round(c.fruit * coalesce((select k.crop from farm_tiers k where k.tier = p.tier), 1))::integer;
  return f - round(f * least(25, n * 5) / 100.0)::integer;
end $$;
revoke execute on function farm_base(farm_plots, farm_crops) from public, anon, authenticated;

-- ----- Better soil -----
-- farm_soil(request): the next plot's soil one tier better: the lowest tier first, then the lowest plot (every plot gets
-- Rich soil before any gets Dark loam); its level, farm gold and golden beans checked; a resent request is done once
create or replace function farm_soil(req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  a jsonb;
  p farm_plots;
  t farm_tiers;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  select * into p from farm_plots where owner = me order by tier, plot limit 1 for update;
  if not found then raise exception 'Open your own farm first.'; end if;
  select * into t from farm_tiers where tier = p.tier + 1;
  if not found then raise exception 'Every plot has the best soil already.'; end if;
  if f.level < t.level then raise exception 'You can get % from level %.', t.name, t.level; end if;
  if t.beans > 0 then
    update farm_items set count = count - t.beans where owner = me and item = 'bean.golden' and count >= t.beans;
    if not found then raise exception '% needs % golden bean%.', t.name, t.beans, case when t.beans = 1 then '' else 's' end; end if;
  end if;
  perform farm_pay(me, 'gold', -t.price, t.name, req);
  update farm_plots set tier = t.tier where owner = me and plot = p.plot;
  perform farm_count(me, 'soil', 1, farm_day());
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('soil', jsonb_build_object('plot', p.plot, 'tier', t.tier)));
end $$;
revoke execute on function farm_soil(text) from public, anon;
grant execute on function farm_soil(text) to authenticated;

-- ----- Acting on your plots: update 40's, with the soil, luck and fast fertiliser -----
create or replace function farm_act(plot_list integer[], what text, crop_id text, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  p farm_plots;
  c farm_crops;
  pick farm_crops;
  answered jsonb;
  skipped jsonb := '[]';
  done jsonb := '[]';
  stage_at double precision[] := array[0, 0.1, 0.3, 0.6, 1];
  at timestamptz := farm_now();
  today date := farm_day();
  gained numeric := 0;
  tend_used integer; -- (tending's XP given today)
  give integer;
  reached jsonb;
  prog double precision;
  secs integer;
  st integer;
  n integer;
  i integer;
  kept integer;
  nt integer; -- (of those fixed, not friends' tricks: the XP and the count)
  add integer;
  pl integer;
  span double precision; -- (this crop's growing seconds, × its start soil's time)
  t farm_tiers; -- (the plot's soil)
  luck farm_mutations;
  roll double precision;
  lucky boolean;
  got_item text; -- (the fruit's item: plain, Plump or Glowing)
  got_xp numeric;
  fast_used integer;
  ahead double precision;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  answered := farm_answered(me, req);
  if answered is not null then return answered; end if;
  if what is null or what not in ('plant', 'tend', 'harvest', 'dig', 'feed', 'feed_fast') then raise exception 'The farm can''t do that.'; end if;
  if plot_list is null or cardinality(plot_list) = 0 or cardinality(plot_list) > 24 then raise exception 'Choose 1 to 24 plots.'; end if;
  -- (fast fertiliser: one crop at a time, never a row of them by dragging)
  if what = 'feed_fast' and cardinality(plot_list) > 1 then raise exception 'Fast fertiliser goes on one crop at a time.'; end if;
  fast_used := coalesce((select k.n from farm_counts k where k.owner = me and k.day = today and k.what = 'feed_fast'), 0);
  if what = 'plant' then
    select * into pick from farm_crops where id = crop_id;
    if not found then raise exception 'There are no seeds like that.'; end if;
  end if;
  tend_used := case when f.tend_day = today then f.tend_xp else 0 end;
  for pl in select x from unnest(plot_list) with ordinality u(x, o) group by x order by min(o) loop
    select * into p from farm_plots where owner = me and plot = pl for update;
    if not found then
      skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', case when pl between 0 and 23 then 'not yours yet' else 'no such plot' end));
      continue;
    end if;
    if what = 'plant' then
      if p.crop is not null then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'already planted')); continue; end if;
      if not pick.for_sale or pick.level > f.level then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'not open to you yet')); continue; end if;
      update farm_items set count = count - 1 where owner = me and item = 'seed.' || pick.id and count >= 1;
      if not found then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'no seeds left')); continue; end if;
      p := farm_start(p, pick, 0);
      p.planted_day := today;
      update farm_plots set crop = p.crop, cycle = p.cycle, started = p.started, planted_day = p.planted_day, skip = 0, fed = 0,
        problems = p.problems, kinds = p.kinds, fixed = 0, tricks = 0, picked = 0, start_tier = p.start_tier, fast = false
        where owner = me and plot = pl;
      perform farm_count(me, 'plant', 1, today);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', pick.id));
      continue;
    end if;
    if p.crop is null then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nothing growing')); continue; end if;
    select * into c from farm_crops where id = p.crop;
    prog := farm_progress(p, c, at);
    secs := case when p.cycle > 0 and c.regrow > 0 then c.regrow else c.grow end;
    span := secs * coalesce((select k.time from farm_tiers k where k.tier = p.start_tier), 1)::double precision;
    select * into t from farm_tiers where tier = p.tier;
    if what = 'tend' then
      if prog >= 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'ripe: its care is settled')); continue; end if;
      n := 0;
      nt := 0;
      for i in 1 .. coalesce(array_length(p.problems, 1), 0) loop
        if p.problems[i] <= prog + 1e-9 and (p.fixed & (1 << (i - 1))) = 0 then
          p.fixed := p.fixed | (1 << (i - 1));
          n := n + 1;
          if (p.tricks & (1 << (i - 1))) = 0 then nt := nt + 1; end if;
        end if;
      end loop;
      if n = 0 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nothing to tend')); continue; end if;
      update farm_plots set fixed = p.fixed where owner = me and plot = pl;
      give := least(nt, greatest(30 - tend_used, 0));
      gained := gained + give;
      tend_used := tend_used + give;
      perform farm_count(me, 'tend', nt, today);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'fixed', n));
    elsif what = 'harvest' then
      if prog < 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'not ripe yet')); continue; end if;
      -- (one sum (stage 4a): the fruit × the soil, rounded, after care (farm_base, as a pick's), less what friends picked)
      n := farm_base(p, c);
      kept := greatest(0, n - p.picked);
      -- (luck: one roll a crop of half an hour or more, each chance × the soil's luck; picks are never lucky)
      lucky := false;
      if c.grow >= 1800 then
        roll := farm_luck_roll();
        for luck in select * from farm_mutations order by sort loop
          if roll < luck.chance * coalesce(t.luck, 1) then lucky := true; exit; end if;
          roll := roll - luck.chance * coalesce(t.luck, 1);
        end loop;
      end if;
      if not lucky then luck := null; end if;
      got_item := c.id;
      if luck.kind is not null then
        kept := kept * luck.qty; -- (Bountiful, Abundant: ×2, ×3 the fruit kept)
        if luck.price > 1 then got_item := c.id || '~' || luck.kind; end if; -- (Plump, Glowing: their own fruit)
        insert into farm_found (owner, crop, what, first_at, n) values (me, c.id, luck.kind, at, 1)
          on conflict on constraint farm_found_pkey do update set n = farm_found.n + 1;
      end if;
      if kept > 0 then perform farm_give(me, got_item, kept); end if;
      got_xp := round(c.xp * coalesce(t.xp, 1), 2);
      gained := gained + got_xp;
      perform farm_count(me, 'harvest', 1, today);
      perform farm_count(me, 'kind:' || c.id, 1, null);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'fruit', kept, 'picked', p.picked,
        'lost', round(c.fruit * coalesce(t.crop, 1))::integer - n, 'xp', got_xp, 'luck', luck.kind, 'item', got_item));
      if p.cycle + 1 < c.harvests then
        p := farm_start(p, c, p.cycle + 1);
        update farm_plots set cycle = p.cycle, started = p.started, skip = 0, fed = 0, problems = p.problems, kinds = p.kinds, fixed = 0, tricks = 0, picked = 0,
          start_tier = p.start_tier, fast = false where owner = me and plot = pl;
      else
        update farm_plots set crop = null, cycle = 0, started = null, planted_day = null, skip = 0, fed = 0, problems = '{}', kinds = '{}', fixed = 0, tricks = 0, picked = 0,
          fast = false where owner = me and plot = pl;
      end if;
    elsif what = 'dig' then
      -- (before it sprouts (the seed stage of its first crop): the seed back, and the day's planted count back)
      if p.cycle = 0 and prog < stage_at[2] then
        perform farm_give(me, 'seed.' || c.id, 1);
        perform farm_count(me, 'plant', -1, p.planted_day);
        done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'seed', true));
      else
        done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'seed', false));
      end if;
      update farm_plots set crop = null, cycle = 0, started = null, planted_day = null, skip = 0, fed = 0, problems = '{}', kinds = '{}', fixed = 0, tricks = 0, picked = 0,
        fast = false where owner = me and plot = pl;
    elsif what = 'feed' then
      if prog >= 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'ripe already')); continue; end if;
      st := 0;
      for i in 1 .. 4 loop
        if prog >= stage_at[i] - 1e-9 then st := i - 1; end if;
      end loop;
      if (p.fed & (1 << st)) <> 0 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'fed this stage')); continue; end if;
      -- (the rest of the stage, at most 4 hours, rounded half up as grow.js; under a second left: nothing to skip)
      add := round(least(14400, (stage_at[st + 2] - prog) * span)::numeric)::integer;
      if add < 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nearly ripe')); continue; end if;
      update farm_items set count = count - 1 where owner = me and item = 'fertiliser' and count >= 1;
      if not found then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'no fertiliser left')); continue; end if;
      update farm_plots set skip = skip + add, fed = fed | (1 << st) where owner = me and plot = pl;
      perform farm_count(me, 'feed', 1, today);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'skip', add));
    elsif what = 'feed_fast' then
      -- (fast fertiliser (stage 4a): 4 hours off at once (or all that's left), any stage; the problems that would have come
      -- in the time it skips are fixed with it (no XP: a bag never costs fruit to problems unseen); 3 a day; not on a crop
      -- with under half an hour left)
      if prog >= 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'ripe already')); continue; end if;
      if (1 - prog) * span < 1800 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nearly ripe')); continue; end if;
      if fast_used >= 3 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'three today')); continue; end if;
      add := round(least(14400, (1 - prog) * span)::numeric)::integer;
      update farm_items set count = count - 1 where owner = me and item = 'fertiliser.fast' and count >= 1;
      if not found then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'no fast fertiliser left')); continue; end if;
      ahead := least(1, prog + add / span);
      n := 0;
      for i in 1 .. coalesce(array_length(p.problems, 1), 0) loop
        if p.problems[i] > prog + 1e-9 and p.problems[i] <= ahead + 1e-9 and (p.fixed & (1 << (i - 1))) = 0 then
          p.fixed := p.fixed | (1 << (i - 1));
          n := n + 1;
        end if;
      end loop;
      update farm_plots set skip = skip + add, fixed = p.fixed, fast = true where owner = me and plot = pl;
      fast_used := fast_used + 1;
      perform farm_count(me, 'feed_fast', 1, today);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'skip', add, 'fixed', n, 'left_today', 3 - fast_used));
    end if;
  end loop;
  if what = 'tend' then update farm_farms set tend_day = today, tend_xp = tend_used where owner = me; end if;
  -- (who picked or tricked a crop that's gone (harvested, dug): no longer needed)
  if what in ('harvest', 'dig') then
    delete from farm_picks k where k.owner = me
      and not exists (select 1 from farm_plots q where q.owner = me and q.plot = k.plot and q.started = k.started);
    delete from farm_tricked k where k.owner = me
      and not exists (select 1 from farm_plots q where q.owner = me and q.plot = k.plot and q.started = k.started);
  end if;
  reached := farm_add_xp(me, gained, req);
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('done', done, 'skipped', skipped, 'levels', reached));
end $$;
revoke execute on function farm_act(integer[], text, text, text) from public, anon;
grant execute on function farm_act(integer[], text, text, text) to authenticated;

-- ----- The Shop: seeds (update 38's), and fast fertiliser for gems (5 a bag; never random, never a chance) -----
create or replace function farm_buy(crop_id text, n integer, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  c farm_crops;
  a jsonb;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  if crop_id = 'fertiliser.fast' then
    if n is null or n < 1 or n > 99 then raise exception 'Buy 1 to 99 bags at a time.'; end if;
    perform farm_pay(me, 'gems', -(5 * n), 'Fast fertiliser', req);
    perform farm_give(me, 'fertiliser.fast', n);
    perform farm_count(me, 'buy_gems', n, farm_day()); -- (not 'buy': no task is done by spending gems)
    return farm_answer(me, req, farm_json(me));
  end if;
  select * into c from farm_crops where id = crop_id;
  if not found or not c.for_sale then raise exception 'Those seeds aren''t for sale.'; end if;
  if c.level > f.level then raise exception 'You can buy % seeds from level %.', c.name, c.level; end if;
  if n is null or n < 1 or n > 99 then raise exception 'Buy 1 to 99 seeds at a time.'; end if;
  perform farm_pay(me, 'gold', -(c.seed * n), 'Seeds', req);
  perform farm_give(me, 'seed.' || c.id, n);
  perform farm_count(me, 'buy', n, farm_day());
  return farm_answer(me, req, farm_json(me));
end $$;
revoke execute on function farm_buy(text, integer, text) from public, anon;
grant execute on function farm_buy(text, integer, text) to authenticated;

-- ----- Selling: update 38's, and lucky fruit (Plump ×2, Glowing ×3; 4c's rare ×2), counted as fruit sold -----
create or replace function farm_sell(items jsonb, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  a jsonb;
  k text;
  v jsonb;
  c farm_crops;
  n integer;
  times integer;
  total bigint := 0;
  count_all integer := 0;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  perform farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  if items is null or jsonb_typeof(items) <> 'object' or items = '{}' then raise exception 'Choose something to sell.'; end if;
  for k, v in select * from jsonb_each(items) loop
    if k !~ '^(veg|fruit|flower)\.[a-z_]{1,30}(~rare)?(~plump|~glowing)?$' then raise exception 'You can''t sell that.'; end if;
    select * into c from farm_crops where id = split_part(k, '~', 1);
    if not found then raise exception 'You can''t sell that.'; end if;
    if jsonb_typeof(v) <> 'number' then raise exception 'Choose how many to sell.'; end if;
    if (v #>> '{}')::numeric > 1000000 then raise exception 'Choose how many to sell.'; end if;
    n := (v #>> '{}')::numeric;
    if n < 1 or n <> (v #>> '{}')::numeric then raise exception 'Choose how many to sell.'; end if;
    times := (case when k like '%~rare%' then 2 else 1 end) * (case when k like '%~plump' then 2 when k like '%~glowing' then 3 else 1 end);
    perform farm_give(me, k, -n);
    total := total + c.sell * times * n;
    count_all := count_all + n;
  end loop;
  perform farm_pay(me, 'gold', total, 'Sold', req);
  perform farm_count(me, 'sell', count_all, farm_day());
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('sold', count_all, 'gold', total));
end $$;
revoke execute on function farm_sell(jsonb, text) from public, anon;
grant execute on function farm_sell(jsonb, text) to authenticated;

-- =====================================================================
-- The Farm: grades 2 and 3's crops (update 43: docs/design/GARDEN_FARM_PRD.md, stage 4b).
-- =====================================================================
-- (the numbers model's rows for update 43: node tools/farm-economy.mjs --sql43; don't edit by hand)
insert into farm_crops (id, name, kind, level, rhythm, label, grow, regrow, harvests, fruit, sell, seed, xp, stage, for_sale, sort) values
  ('veg.corn', 'Corn', 'veg', 11, 'day', 'once a day', 75600, 0, 1, 20, 1000, 2000, 100.8, '4', true, 13),
  ('flower.rose', 'Roses', 'flower', 12, 'day2', 'every other day', 151200, 0, 1, 24, 1700, 4100, 201.6, '4', true, 14),
  ('fruit.watermelon', 'Watermelon', 'fruit', 13, 'day3', 'a few days away', 226800, 0, 1, 28, 2200, 6200, 302.4, '4', true, 15),
  ('veg.squash', 'Squash', 'veg', 14, 'week', 'once a week', 540000, 0, 1, 36, 3400, 12000, 705.6, '4', true, 16),
  ('veg.onion', 'Onion', 'veg', 15, 'night', 'overnight', 37800, 0, 1, 16, 650, 1000, 50.4, '4', true, 17),
  ('fruit.blueberry', 'Blueberries', 'fruit', 17, 'school', 'morning to after school', 27000, 0, 1, 14, 530, 740, 35.7, '4', true, 18),
  ('veg.beans', 'Beans', 'veg', 20, 'h2', 'back in a couple of hours', 6300, 0, 1, 10, 170, 170, 8.4, '4', true, 19),
  ('veg.peas', 'Peas', 'veg', 23, 'h1', 'back in an hour', 3120, 0, 1, 8, 110, 88, 4.2, '4', true, 20),
  ('fruit.grape', 'Grapes', 'fruit', 25, 'day', 'once a day, 4 crops', 75600, 75600, 4, 20, 1000, 8000, 100.8, '4', true, 21),
  ('veg.garlic', 'Garlic', 'veg', 26, 'day', 'once a day', 75600, 0, 1, 20, 1300, 2600, 129.6, '4', true, 22),
  ('flower.lily', 'Lilies', 'flower', 27, 'day2', 'every other day', 151200, 0, 1, 24, 2100, 5000, 259.2, '4', true, 23),
  ('fruit.melon', 'Melon', 'fruit', 28, 'day3', 'a few days away', 226800, 0, 1, 28, 2700, 7600, 388.8, '4', true, 24),
  ('veg.sugar_cane', 'Sugar cane', 'veg', 29, 'week', 'once a week', 540000, 0, 1, 36, 4200, 15000, 907.2, '4', true, 25),
  ('veg.pepper', 'Peppers', 'veg', 30, 'night', 'overnight', 37800, 0, 1, 16, 800, 1300, 64.8, '4', true, 26),
  ('fruit.raspberry', 'Raspberries', 'fruit', 32, 'school', 'morning to after school', 27000, 0, 1, 14, 650, 910, 45.9, '4', true, 27),
  ('veg.cucumber', 'Cucumber', 'veg', 35, 'h2', 'back in a couple of hours', 6300, 0, 1, 10, 210, 210, 10.8, '4', true, 28),
  ('veg.wheat', 'Wheat', 'veg', 38, 'h1', 'back in an hour', 3120, 0, 1, 8, 130, 100, 5.4, '4', true, 29),
  ('veg.sweet_potato', 'Sweet potato', 'veg', 40, 'night', 'overnight', 37800, 0, 1, 16, 800, 1300, 64.8, '4', true, 30)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, level = excluded.level, rhythm = excluded.rhythm, label = excluded.label, grow = excluded.grow, regrow = excluded.regrow, harvests = excluded.harvests, fruit = excluded.fruit, sell = excluded.sell, seed = excluded.seed, xp = excluded.xp, stage = excluded.stage, for_sale = excluded.for_sale, sort = excluded.sort;
-- (end of the numbers model's rows for update 43)

-- =====================================================================
-- The Farm: rare seeds, golden crops, the crop book, collections (update 44: docs/design/GARDEN_FARM_PRD.md, stage 4c).
-- =====================================================================
-- ----- Collections: the numbers model's rows (read by everyone) -----
create table if not exists farm_collections (
  n smallint primary key,
  name text not null,
  needs text not null, -- (crop ids, or find:<luck>, find:rare; comma between)
  gems integer not null default 0,
  bags integer not null default 0,
  beans integer not null default 0
);
alter table farm_collections enable row level security;
drop policy if exists "the collections" on farm_collections;
create policy "the collections" on farm_collections for select to authenticated using (true);
revoke insert, update, delete, truncate, references, trigger on farm_collections from authenticated, anon;
-- (the numbers model's rows for update 44: node tools/farm-economy.mjs --sql44; don't edit by hand)
insert into farm_collections (n, name, needs, gems, bags, beans) values
  (1, 'First crops', 'veg.radish,veg.potato,veg.carrot,veg.cress,flower.sunflower', 0, 3, 0),
  (2, 'Kitchen garden', 'veg.cabbage,veg.lettuce,fruit.tomato,veg.spring_onion,veg.onion,veg.garlic', 20, 0, 0),
  (3, 'Berries', 'fruit.strawberry,fruit.blueberry,fruit.raspberry,fruit.grape', 0, 0, 1),
  (4, 'Flowers', 'flower.tulip,flower.sunflower,flower.rose,flower.lily', 20, 0, 0),
  (5, 'Big fruit', 'veg.pumpkin,fruit.watermelon,veg.squash,fruit.melon', 0, 0, 1),
  (6, 'Fields', 'veg.corn,veg.wheat,veg.sugar_cane', 0, 3, 0),
  (7, 'Lucky finds', 'find:plump,find:glowing,find:bountiful,find:abundant', 0, 0, 1),
  (8, 'A rare harvest', 'find:rare', 10, 0, 0)
on conflict (n) do update set name = excluded.name, needs = excluded.needs, gems = excluded.gems, bags = excluded.bags, beans = excluded.beans;
-- (end of the numbers model's rows for update 44)

-- ----- A plot's rare crop (and its golden roll, hidden till ripe); a farm's count to the promise; rare seeds from today -----
alter table farm_plots add column if not exists rare boolean not null default false;
alter table farm_plots add column if not exists golden boolean not null default false;
alter table farm_farms add column if not exists rare_since_golden integer not null default 0;
-- (rare seeds from the day this update first runs: none back-dated; farms made later count from their own first day;
-- running it again changes nothing)
do $$ begin
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'farm_farms' and column_name = 'rare_from') then
    alter table farm_farms add column rare_from date;
    update farm_farms set rare_from = farm_day();
  end if;
end $$;
-- (a rare seed dug before it sprouts keeps its golden roll for the next rare one planted: digging never re-rolls it)
alter table farm_farms add column if not exists rare_held boolean;
-- (rare harvests since the last golden one: the count the crop book shows (never the roll's own count: that would tell)
alter table farm_farms add column if not exists rare_harvests_since integer not null default 0;

-- ----- Helpers (not called by the page) -----
create or replace function farm_golden_roll() returns double precision language sql volatile set search_path = public as $$ select random() $$;
revoke execute on function farm_golden_roll() from public, anon, authenticated;

-- (the week's rare crop: the crops of a day or longer that crop once, open at the level, by level then their order, the day's
-- week number round them; grow.js rareCropOf the same)
create or replace function farm_rare_crop(d date, lv integer) returns text
language sql stable set search_path = public as $$
  with l as (select id, (row_number() over (order by level, sort) - 1)::integer as i, (count(*) over ())::integer as n from farm_crops
             where for_sale and harvests = 1 and level <= lv and rhythm in ('day', 'day2', 'day3', 'week'))
  select id from l where i = (farm_day_number(d) / 7) % n
$$;
revoke execute on function farm_rare_crop(date, integer) from public, anon, authenticated;

-- (a gems day's rare seed opened: the week's crop at your level now; from level 40 a golden bean with it)
create or replace function farm_open_rare(me uuid, d date, lv integer) returns void
language plpgsql security definer set search_path = public as $$
begin
  insert into farm_claims (owner, what, at) values (me, 'rare:' || to_char(d, 'YYYY-MM-DD'), farm_now()) on conflict do nothing;
  if not found then return; end if;
  perform farm_give(me, 'seed.' || farm_rare_crop(d, lv) || '~rare', 1);
  if lv >= 40 then perform farm_give(me, 'bean.golden', 1); end if;
end $$;
revoke execute on function farm_open_rare(uuid, date, integer) from public, anon, authenticated;

-- (a collection's needs met: each crop harvested once (farm_totals' kind:), each find found on any crop)
create or replace function farm_collection_done(me uuid, c farm_collections) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(bool_and(case when x like 'find:%' then exists (select 1 from farm_found f where f.owner = me and f.what = substr(x, 6))
    else coalesce((select t.n from farm_totals t where t.owner = me and t.what = 'kind:' || x), 0) > 0 end), false)
  from unnest(string_to_array(c.needs, ',')) x
$$;
revoke execute on function farm_collection_done(uuid, farm_collections) from public, anon, authenticated;
create or replace function farm_ready_collections(me uuid) returns integer[]
language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(c.n::integer order by c.n), '{}') from farm_collections c
  where farm_collection_done(me, c) and not exists (select 1 from farm_claims k where k.owner = me and k.what = 'collection:' || c.n)
$$;
revoke execute on function farm_ready_collections(uuid) from public, anon, authenticated;

-- ----- The crop book's call: your finds, your harvests by crop, the count to the promise, the collections -----
create or replace function farm_finds() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  select * into f from farm_farms where owner = me;
  if not found then raise exception 'Open your own farm first.'; end if;
  return jsonb_build_object(
    'found', coalesce((select jsonb_agg(jsonb_build_object('crop', x.crop, 'what', x.what, 'n', x.n, 'first_at', x.first_at) order by x.first_at)
      from farm_found x where x.owner = me), '[]'),
    'harvested', coalesce((select jsonb_object_agg(substr(t.what, 6), t.n) from farm_totals t where t.owner = me and t.what like 'kind:%'), '{}'),
    'since_golden', f.rare_harvests_since, -- (rare harvests since the last golden: never the hidden roll's count)
    'claimed', coalesce((select jsonb_agg(substr(k.what, 12)::integer order by k.what) from farm_claims k where k.owner = me and k.what like 'collection:%'), '[]'),
    'ready', to_jsonb(farm_ready_collections(me)));
end $$;
revoke execute on function farm_finds() from public, anon;
grant execute on function farm_finds() to authenticated;

-- ----- A plot as the page sees it: update 42's, and its rare crop, golden once ripe -----
create or replace function farm_plot_json(p farm_plots, at timestamptz) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  c farm_crops;
  prog double precision;
  come jsonb := '[]';
  i integer;
begin
  if p.crop is null then return jsonb_build_object('plot', p.plot, 'crop', null, 'tier', p.tier); end if;
  select * into c from farm_crops where id = p.crop;
  prog := farm_progress(p, c, at);
  for i in 1 .. coalesce(array_length(p.problems, 1), 0) loop
    if p.problems[i] <= prog + 1e-9 then
      come := come || jsonb_build_array(jsonb_build_object('n', i - 1, 'at', p.problems[i],
        'kind', (array['dry', 'weeds', 'bugs'])[p.kinds[i] + 1], 'fixed', (p.fixed & (1 << (i - 1))) <> 0));
    end if;
  end loop;
  return jsonb_build_object('plot', p.plot, 'crop', p.crop, 'cycle', p.cycle, 'started', p.started, 'skip', p.skip,
    'fed', p.fed, 'problems', come, 'tier', p.tier, 'start_tier', p.start_tier, 'fast', p.fast,
    'rare', p.rare, 'golden', p.rare and p.golden and prog >= 1); -- (golden: rolled when planted, shown once ripe)
end $$;
revoke execute on function farm_plot_json(farm_plots, timestamptz) from public, anon, authenticated;

-- ----- A friend's ripe crop they could pick: update 40's, never a rare one -----
create or replace function farm_plot_pickable(me uuid, p farm_plots, at timestamptz) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare c farm_crops;
begin
  if p.crop is null or p.rare then return false; end if; -- (stage 4c: a rare crop is its owner's own)
  select * into c from farm_crops where id = p.crop;
  if farm_progress(p, c, at) < 1 then return false; end if;
  if exists (select 1 from farm_picks k where k.owner = p.owner and k.plot = p.plot and k.started = p.started and k.friend = me) then return false; end if;
  if (select count(*) from farm_picks k where k.owner = p.owner and k.plot = p.plot and k.started = p.started) >= 3 then return false; end if;
  return farm_pick_of(farm_base(p, c), p.picked) > 0;
end $$;
revoke execute on function farm_plot_pickable(uuid, farm_plots, timestamptz) from public, anon, authenticated;

-- ----- Acting on your plots: update 42's, with rare seeds and golden crops -----
create or replace function farm_act(plot_list integer[], what text, crop_id text, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  p farm_plots;
  c farm_crops;
  pick farm_crops;
  answered jsonb;
  skipped jsonb := '[]';
  done jsonb := '[]';
  stage_at double precision[] := array[0, 0.1, 0.3, 0.6, 1];
  at timestamptz := farm_now();
  today date := farm_day();
  gained numeric := 0;
  tend_used integer; -- (tending's XP given today)
  give integer;
  reached jsonb;
  prog double precision;
  secs integer;
  st integer;
  n integer;
  i integer;
  kept integer;
  nt integer; -- (of those fixed, not friends' tricks: the XP and the count)
  add integer;
  pl integer;
  span double precision; -- (this crop's growing seconds, × its start soil's time)
  t farm_tiers; -- (the plot's soil)
  luck farm_mutations;
  roll double precision;
  lucky boolean;
  got_item text; -- (the fruit's item: plain, Plump or Glowing)
  got_xp numeric;
  fast_used integer;
  ahead double precision;
  plant_rare boolean := false; -- (stage 4c: a rare seed planted)
  gold_now boolean := false;
  ready0 integer[]; -- (the collections ready to claim before a harvest)
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  answered := farm_answered(me, req);
  if answered is not null then return answered; end if;
  if what is null or what not in ('plant', 'tend', 'harvest', 'dig', 'feed', 'feed_fast') then raise exception 'The farm can''t do that.'; end if;
  if plot_list is null or cardinality(plot_list) = 0 or cardinality(plot_list) > 24 then raise exception 'Choose 1 to 24 plots.'; end if;
  -- (fast fertiliser: one crop at a time, never a row of them by dragging)
  if what = 'feed_fast' and cardinality(plot_list) > 1 then raise exception 'Fast fertiliser goes on one crop at a time.'; end if;
  fast_used := coalesce((select k.n from farm_counts k where k.owner = me and k.day = today and k.what = 'feed_fast'), 0);
  if what = 'plant' then
    -- (stage 4c: crop_id can be a rare seed's (veg.potato~rare); a rare seed only of a crop that crops once)
    select * into pick from farm_crops where id = split_part(coalesce(crop_id, ''), '~', 1);
    if not found or (crop_id like '%~%' and crop_id <> pick.id || '~rare') then raise exception 'There are no seeds like that.'; end if;
    plant_rare := crop_id = pick.id || '~rare';
    if plant_rare and pick.harvests > 1 then raise exception 'Rare seeds are for crops that crop once.'; end if;
  end if;
  if what = 'harvest' then ready0 := farm_ready_collections(me); end if;
  tend_used := case when f.tend_day = today then f.tend_xp else 0 end;
  for pl in select x from unnest(plot_list) with ordinality u(x, o) group by x order by min(o) loop
    select * into p from farm_plots where owner = me and plot = pl for update;
    if not found then
      skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', case when pl between 0 and 23 then 'not yours yet' else 'no such plot' end));
      continue;
    end if;
    if what = 'plant' then
      if p.crop is not null then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'already planted')); continue; end if;
      if not pick.for_sale or pick.level > f.level then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'not open to you yet')); continue; end if;
      update farm_items set count = count - 1 where owner = me and item = 'seed.' || crop_id and count >= 1;
      if not found then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'no seeds left')); continue; end if;
      p := farm_start(p, pick, 0);
      p.planted_day := today;
      -- (stage 4c: a rare crop's golden rolled now, hidden till it's ripe: 1 in 100, or the 20th rare crop without one;
      -- the count moved here, where golden's decided (two rare crops growing at once keep the promise))
      gold_now := false;
      if plant_rare then
        -- (a dug rare seed's roll kept: used, not rolled again)
        select rare_held into gold_now from farm_farms where owner = me;
        if gold_now is not null then
          update farm_farms set rare_held = null where owner = me;
        else
          gold_now := farm_golden_roll() < 0.01 or (select rare_since_golden from farm_farms where owner = me) + 1 >= 20;
          update farm_farms set rare_since_golden = case when gold_now then 0 else rare_since_golden + 1 end where owner = me;
        end if;
      end if;
      update farm_plots set crop = p.crop, cycle = p.cycle, started = p.started, planted_day = p.planted_day, skip = 0, fed = 0,
        problems = p.problems, kinds = p.kinds, fixed = 0, tricks = 0, picked = 0, start_tier = p.start_tier, fast = false,
        rare = plant_rare, golden = plant_rare and gold_now where owner = me and plot = pl;
      perform farm_count(me, 'plant', 1, today);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', pick.id, 'rare', plant_rare));
      continue;
    end if;
    if p.crop is null then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nothing growing')); continue; end if;
    select * into c from farm_crops where id = p.crop;
    prog := farm_progress(p, c, at);
    secs := case when p.cycle > 0 and c.regrow > 0 then c.regrow else c.grow end;
    span := secs * coalesce((select k.time from farm_tiers k where k.tier = p.start_tier), 1)::double precision;
    select * into t from farm_tiers where tier = p.tier;
    if what = 'tend' then
      if prog >= 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'ripe: its care is settled')); continue; end if;
      n := 0;
      nt := 0;
      for i in 1 .. coalesce(array_length(p.problems, 1), 0) loop
        if p.problems[i] <= prog + 1e-9 and (p.fixed & (1 << (i - 1))) = 0 then
          p.fixed := p.fixed | (1 << (i - 1));
          n := n + 1;
          if (p.tricks & (1 << (i - 1))) = 0 then nt := nt + 1; end if;
        end if;
      end loop;
      if n = 0 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nothing to tend')); continue; end if;
      update farm_plots set fixed = p.fixed where owner = me and plot = pl;
      give := least(nt, greatest(30 - tend_used, 0));
      gained := gained + give;
      tend_used := tend_used + give;
      perform farm_count(me, 'tend', nt, today);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'fixed', n));
    elsif what = 'harvest' then
      if prog < 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'not ripe yet')); continue; end if;
      -- (one sum (stage 4a): the fruit × the soil, rounded, after care (farm_base, as a pick's), less what friends picked)
      n := farm_base(p, c);
      kept := greatest(0, n - p.picked);
      -- (luck: one roll a crop of half an hour or more, each chance × the soil's luck; picks are never lucky)
      lucky := false;
      if c.grow >= 1800 then
        roll := farm_luck_roll();
        for luck in select * from farm_mutations order by sort loop
          if roll < luck.chance * coalesce(t.luck, 1) then lucky := true; exit; end if;
          roll := roll - luck.chance * coalesce(t.luck, 1);
        end loop;
      end if;
      if not lucky then luck := null; end if;
      got_item := c.id || case when p.rare then '~rare' else '' end; -- (stage 4c: a rare crop's fruit)
      if luck.kind is not null then
        kept := kept * luck.qty; -- (Bountiful, Abundant: ×2, ×3 the fruit kept)
        if luck.price > 1 then got_item := got_item || '~' || luck.kind; end if; -- (Plump, Glowing: their own fruit)
        insert into farm_found (owner, crop, what, first_at, n) values (me, c.id, luck.kind, at, 1)
          on conflict on constraint farm_found_pkey do update set n = farm_found.n + 1;
      end if;
      if kept > 0 then perform farm_give(me, got_item, kept); end if;
      -- (stage 4c: a rare crop harvested; golden: 2 golden beans)
      if p.rare then
        update farm_farms set rare_harvests_since = case when p.golden then 0 else rare_harvests_since + 1 end where owner = me;
        insert into farm_found (owner, crop, what, first_at, n) values (me, c.id, 'rare', at, 1)
          on conflict on constraint farm_found_pkey do update set n = farm_found.n + 1;
        if p.golden then
          perform farm_give(me, 'bean.golden', 2);
          insert into farm_found (owner, crop, what, first_at, n) values (me, c.id, 'golden', at, 1)
            on conflict on constraint farm_found_pkey do update set n = farm_found.n + 1;
        end if;
      end if;
      got_xp := round(c.xp * coalesce(t.xp, 1), 2);
      gained := gained + got_xp;
      perform farm_count(me, 'harvest', 1, today);
      perform farm_count(me, 'kind:' || c.id, 1, null);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'fruit', kept, 'picked', p.picked,
        'lost', round(c.fruit * coalesce(t.crop, 1))::integer - n, 'xp', got_xp, 'luck', luck.kind, 'item', got_item,
        'rare', p.rare, 'golden', p.rare and p.golden, 'beans', case when p.rare and p.golden then 2 else 0 end));
      if p.cycle + 1 < c.harvests then
        p := farm_start(p, c, p.cycle + 1);
        update farm_plots set cycle = p.cycle, started = p.started, skip = 0, fed = 0, problems = p.problems, kinds = p.kinds, fixed = 0, tricks = 0, picked = 0,
          start_tier = p.start_tier, fast = false, rare = false, golden = false where owner = me and plot = pl;
      else
        update farm_plots set crop = null, cycle = 0, started = null, planted_day = null, skip = 0, fed = 0, problems = '{}', kinds = '{}', fixed = 0, tricks = 0, picked = 0,
          fast = false, rare = false, golden = false where owner = me and plot = pl;
      end if;
    elsif what = 'dig' then
      -- (before it sprouts (the seed stage of its first crop): the seed back, and the day's planted count back)
      if p.cycle = 0 and prog < stage_at[2] then
        -- (stage 4c: a rare seed comes back rare; its golden roll undone (the promise kept: a golden one's count back to 19))
        perform farm_give(me, 'seed.' || c.id || case when p.rare then '~rare' else '' end, 1);
        if p.rare then update farm_farms set rare_held = p.golden where owner = me; end if; -- (its roll kept for the next)
        perform farm_count(me, 'plant', -1, p.planted_day);
        done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'seed', true));
      else
        done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'seed', false));
      end if;
      update farm_plots set crop = null, cycle = 0, started = null, planted_day = null, skip = 0, fed = 0, problems = '{}', kinds = '{}', fixed = 0, tricks = 0, picked = 0,
        fast = false, rare = false, golden = false where owner = me and plot = pl;
    elsif what = 'feed' then
      if prog >= 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'ripe already')); continue; end if;
      st := 0;
      for i in 1 .. 4 loop
        if prog >= stage_at[i] - 1e-9 then st := i - 1; end if;
      end loop;
      if (p.fed & (1 << st)) <> 0 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'fed this stage')); continue; end if;
      -- (the rest of the stage, at most 4 hours, rounded half up as grow.js; under a second left: nothing to skip)
      add := round(least(14400, (stage_at[st + 2] - prog) * span)::numeric)::integer;
      if add < 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nearly ripe')); continue; end if;
      update farm_items set count = count - 1 where owner = me and item = 'fertiliser' and count >= 1;
      if not found then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'no fertiliser left')); continue; end if;
      update farm_plots set skip = skip + add, fed = fed | (1 << st) where owner = me and plot = pl;
      perform farm_count(me, 'feed', 1, today);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'skip', add));
    elsif what = 'feed_fast' then
      -- (fast fertiliser (stage 4a): 4 hours off at once (or all that's left), any stage; the problems that would have come
      -- in the time it skips are fixed with it (no XP: a bag never costs fruit to problems unseen); 3 a day; not on a crop
      -- with under half an hour left)
      if prog >= 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'ripe already')); continue; end if;
      if (1 - prog) * span < 1800 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nearly ripe')); continue; end if;
      if fast_used >= 3 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'three today')); continue; end if;
      add := round(least(14400, (1 - prog) * span)::numeric)::integer;
      update farm_items set count = count - 1 where owner = me and item = 'fertiliser.fast' and count >= 1;
      if not found then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'no fast fertiliser left')); continue; end if;
      ahead := least(1, prog + add / span);
      n := 0;
      for i in 1 .. coalesce(array_length(p.problems, 1), 0) loop
        if p.problems[i] > prog + 1e-9 and p.problems[i] <= ahead + 1e-9 and (p.fixed & (1 << (i - 1))) = 0 then
          p.fixed := p.fixed | (1 << (i - 1));
          n := n + 1;
        end if;
      end loop;
      update farm_plots set skip = skip + add, fixed = p.fixed, fast = true where owner = me and plot = pl;
      fast_used := fast_used + 1;
      perform farm_count(me, 'feed_fast', 1, today);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'skip', add, 'fixed', n, 'left_today', 3 - fast_used));
    end if;
  end loop;
  if what = 'tend' then update farm_farms set tend_day = today, tend_xp = tend_used where owner = me; end if;
  -- (who picked or tricked a crop that's gone (harvested, dug): no longer needed)
  if what in ('harvest', 'dig') then
    delete from farm_picks k where k.owner = me
      and not exists (select 1 from farm_plots q where q.owner = me and q.plot = k.plot and q.started = k.started);
    delete from farm_tricked k where k.owner = me
      and not exists (select 1 from farm_plots q where q.owner = me and q.plot = k.plot and q.started = k.started);
  end if;
  reached := farm_add_xp(me, gained, req);
  -- (stage 4c: the collections this harvest made ready to claim: said on its card)
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('done', done, 'skipped', skipped, 'levels', reached,
    'completed', case when what = 'harvest' then to_jsonb(array(select x from unnest(farm_ready_collections(me)) x where not x = any(ready0))) else '[]'::jsonb end));
end $$;
revoke execute on function farm_act(integer[], text, text, text) from public, anon;
grant execute on function farm_act(integer[], text, text, text) to authenticated;

-- ----- Picking a friend's crops: update 40's, never a rare one -----
create or replace function farm_pick(friend_id uuid, plot_list integer[], req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  at timestamptz := farm_now();
  today date := farm_day();
  answered jsonb;
  theirs farm_settings;
  p farm_plots;
  c farm_crops;
  pl integer;
  n integer;
  worth bigint;
  chance double precision := 0;
  fine bigint;
  done jsonb := '[]';
  skipped jsonb := '[]';
  caught jsonb := '[]';
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  perform farm_friend_ok(me, friend_id);
  if not exists (select 1 from farm_farms where owner = me) then raise exception 'Open your own farm first.'; end if;
  perform 1 from farm_farms where owner in (me, friend_id) order by owner for update;
  answered := farm_answered(me, req);
  if answered is not null then return answered; end if;
  if plot_list is null or cardinality(plot_list) = 0 or cardinality(plot_list) > 24 then raise exception 'Choose 1 to 24 plots.'; end if;
  if not farm_real_friends(me, friend_id) then
    raise exception 'You can pick on a friend''s farm once you''ve been friends a day and you''ve both played your farms.';
  end if;
  theirs := farm_settings_of(friend_id);
  if farm_dog_guards(friend_id) then chance := (array[0, 0.1, 0.3, 0.5])[theirs.dog + 1]; end if;
  for pl in select x from unnest(plot_list) with ordinality u(x, o) group by x order by min(o) loop
    select * into p from farm_plots where owner = friend_id and plot = pl for update;
    if not found or p.crop is null then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nothing growing')); continue; end if;
    select * into c from farm_crops where id = p.crop;
    if farm_progress(p, c, at) < 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'not ripe yet')); continue; end if;
    -- (stage 4c: a rare crop: only its owner picks it (the product owner: "No, rare crops are safe"))
    if p.rare then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'rare')); continue; end if;
    -- (once a crop: picked, or spotted by its guard dog (a pick of nothing), said apart)
    select k.n into n from farm_picks k where k.owner = friend_id and k.plot = pl and k.started = p.started and k.friend = me;
    if found then
      skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', case when n > 0 then 'picked already' else 'spotted' end));
      continue;
    end if;
    if (select count(*) from farm_picks k where k.owner = friend_id and k.plot = pl and k.started = p.started) >= 3 then
      skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'picked 3 times'));
      continue;
    end if;
    n := farm_pick_of(farm_base(p, c), p.picked);
    -- (none to pick: a crop too small ever to pick (a radish's 2, cress's 3: its owner keeps 70%), or friends have picked
    -- all there is)
    if n = 0 then
      skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', case when p.picked = 0 then 'too small to pick' else 'they keep the rest' end));
      continue;
    end if;
    worth := n * c.sell;
    if chance > 0 and farm_roll() < chance then
      insert into farm_picks (owner, plot, started, friend, n, at) values (friend_id, pl, p.started, me, 0, at);
      fine := least(worth / 10, coalesce((select balance from farm_wallet where owner = me and money = 'gold'), 0));
      if fine > 0 then
        perform farm_pay(me, 'gold', -fine, 'Caught by a guard dog', req);
        perform farm_pay(friend_id, 'gold', fine, 'Your guard dog caught a picker', null);
      end if;
      insert into farm_log (owner, who, what, plot, crop, n, at) values (friend_id, me, 'caught', pl, c.id, fine, at);
      caught := caught || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'fine', fine));
    else
      insert into farm_picks (owner, plot, started, friend, n, at) values (friend_id, pl, p.started, me, n, at);
      update farm_plots set picked = picked + n where owner = friend_id and plot = pl;
      perform farm_give(me, c.id, n);
      insert into farm_log (owner, who, what, plot, crop, n, at) values (friend_id, me, 'pick', pl, c.id, n, at);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'n', n));
    end if;
  end loop;
  return farm_answer(me, req, farm_visit_json(me, friend_id) || jsonb_build_object('done', done, 'skipped', skipped, 'caught', caught,
    'me', jsonb_build_object('gold', coalesce((select balance from farm_wallet where owner = me and money = 'gold'), 0),
      'items', coalesce((select jsonb_object_agg(item, count) from farm_items where owner = me and count > 0), '{}'))));
end $$;
revoke execute on function farm_pick(uuid, integer[], text) from public, anon;
grant execute on function farm_pick(uuid, integer[], text) to authenticated;

-- ----- Your farm as the page sees it: update 41's, and the rare seed gifts waiting -----
create or replace function farm_json(me uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  f farm_farms;
  at timestamptz := farm_now();
  today date := farm_day();
  days date[];
  t farm_main_tasks;
begin
  select * into f from farm_farms where owner = me;
  select array_agg(d::date order by d) into days from generate_series(greatest(f.made_day, today - 6), today, interval '1 day') d;
  select * into t from farm_main_tasks where n = f.main;
  return jsonb_build_object(
    'now', at, 'day', today,
    'farm', jsonb_build_object('level', f.level, 'xp', f.xp, 'plots', f.plots, 'main', f.main, 'made_day', f.made_day,
      'room', floor(farm_room(f) * 100) / 100, 'room_day', (select room from farm_levels where level = f.level)),
    'wallet', coalesce((select jsonb_object_agg(money, balance) from farm_wallet where owner = me), '{}'),
    'items', coalesce((select jsonb_object_agg(item, count) from farm_items where owner = me and count > 0), '{}'),
    'plots', coalesce((select jsonb_agg(farm_plot_json(p, at) order by p.plot) from farm_plots p where p.owner = me), '[]'),
    'gifts', coalesce((select jsonb_agg(jsonb_build_object('day', d, 'gift', farm_gift_of(d)) order by d) from unnest(days) d
      where not exists (select 1 from farm_claims c where c.owner = me and c.what = 'gift:' || to_char(d, 'YYYY-MM-DD'))), '[]'),
    'tasks', coalesce((select jsonb_agg(jsonb_build_object('day', d, 'n', k.n, 'what', k.what, 'target', k.target,
      'done', farm_done_since(me, k.what, d)) order by d, k.n) from unnest(days) d, farm_tasks_of(d) k
      where not exists (select 1 from farm_claims c where c.owner = me and c.what = 'task:' || to_char(d, 'YYYY-MM-DD') || ':' || k.n)), '[]'),
    'main', case when t.n is null then null else to_jsonb(t) || jsonb_build_object('done', farm_main_progress(me, t)) end,
    'settings', farm_settings_json(me),
    'dogs', coalesce((select jsonb_agg(d.dog order by d.dog) from farm_dogs d where d.owner = me), '[]'),
    'guarded', farm_dog_guards(me),
    'dog_food', (select dog_food from farm_levels where level = f.level),
    'picked', coalesce((select jsonb_object_agg(q.plot, q.picked) from farm_plots q where q.owner = me and q.picked > 0), '{}'),
    'invited_by', farm_invited_by(me),
    'welcome', farm_welcome_waiting(me),
    -- (stage 4c: the rare seed gifts waiting (each gems day's, 4 weeks; none from before update 44), their crop at your level)
    'rare_gifts', coalesce((select jsonb_agg(jsonb_build_object('day', d::date, 'crop', farm_rare_crop(d::date, f.level), 'bean', f.level >= 40) order by d)
      from generate_series(greatest(f.made_day, coalesce(f.rare_from, f.made_day), today - 27), today, interval '1 day') d
      where farm_gift_of(d::date) = 'gems' and not exists (select 1 from farm_claims c where c.owner = me and c.what = 'rare:' || to_char(d, 'YYYY-MM-DD'))), '[]'),
    'counts', coalesce((select jsonb_object_agg(day, w) from (select day, jsonb_object_agg(what, n) w from farm_counts
      where owner = me and day >= today - 6 group by day) x), '{}'));
end $$;
revoke execute on function farm_json(uuid) from public, anon, authenticated;

-- ----- Claiming: update 41's, and the rare seed gift, collections -----
create or replace function farm_claim(what text, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  l farm_levels;
  t farm_main_tasks;
  c farm_crops;
  a jsonb;
  d date;
  k integer;
  w text;
  target integer;
  gift text;
  reached jsonb := '[]';
  today date := farm_day();
  mon text; -- (a welcome back's month)
  col farm_collections;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  select * into l from farm_levels where level = f.level;
  if what ~ '^(gift|task):\d{4}-\d\d-\d\d(:[1-3])?$' then
    begin
      d := substring(what from '\d{4}-\d\d-\d\d')::date;
    exception when others then
      raise exception 'That one isn''t waiting any more.';
    end;
    if d > today or d < today - 6 or d < f.made_day then raise exception 'That one isn''t waiting any more.'; end if;
  end if;
  if what ~ '^gift:\d{4}-\d\d-\d\d$' then
    insert into farm_claims (owner, what, at) values (me, what, farm_now()) on conflict do nothing;
    if not found then raise exception 'You''ve opened that gift.'; end if;
    gift := farm_gift_of(d);
    if gift = 'seeds' then
      -- (6 seeds of the newest "once a day" crop open at your level: the potato in stage 2a)
      select * into c from farm_crops where for_sale and rhythm = 'day' and harvests = 1 and level <= f.level
        order by level desc, sort limit 1;
      perform farm_give(me, 'seed.' || c.id, 6);
    elsif gift = 'fertiliser' then
      perform farm_give(me, 'fertiliser', 3);
    elsif gift = 'gold' then
      perform farm_pay(me, 'gold', l.task_gold, 'The day''s gift', req);
    else
      perform farm_pay(me, 'gems', 10, 'The day''s gift', req);
      -- (stage 4c: the gems day's rare seed opened with it, if it's still waiting)
      if d >= coalesce(f.rare_from, f.made_day) and not exists (select 1 from farm_claims k where k.owner = me and k.what = 'rare:' || to_char(d, 'YYYY-MM-DD')) then
        perform farm_open_rare(me, d, f.level);
      end if;
    end if;
  elsif what ~ '^task:\d{4}-\d\d-\d\d:[1-3]$' then
    k := right(what, 1)::integer;
    select x.what, x.target into w, target from farm_tasks_of(d) x where x.n = k;
    if farm_done_since(me, w, d) < target then raise exception 'That task isn''t done yet.'; end if;
    insert into farm_claims (owner, what, at) values (me, what, farm_now()) on conflict do nothing;
    if not found then raise exception 'You''ve had that task''s reward.'; end if;
    perform farm_pay(me, 'gold', l.task_gold, 'A daily task', req);
    reached := farm_add_xp(me, l.task_xp, req);
  elsif what = 'main' then
    select * into t from farm_main_tasks where n = f.main;
    if not found then raise exception 'You''ve done every main task for now.'; end if;
    if farm_main_progress(me, t) < t.target then raise exception 'That task isn''t done yet.'; end if;
    insert into farm_claims (owner, what, at) values (me, 'main:' || t.n, farm_now()) on conflict do nothing;
    update farm_farms set main = main + 1 where owner = me;
    perform farm_pay(me, 'gold', t.gold, 'Main task ' || t.n, req);
    perform farm_pay(me, 'gems', t.gems, 'Main task ' || t.n, req);
    if t.seed is not null and t.seeds > 0 then perform farm_give(me, 'seed.' || t.seed, t.seeds); end if;
    if t.bags > 0 then perform farm_give(me, 'fertiliser', t.bags); end if;
    -- (update 40: a main task's guard dog (main task 21: the first), guarding at once if none is)
    if t.dog > 0 then
      insert into farm_dogs (owner, dog, got_at) values (me, t.dog, farm_now()) on conflict do nothing;
      insert into farm_settings (owner, dog) values (me, t.dog)
        on conflict (owner) do update set dog = case when farm_settings.dog = 0 then excluded.dog else farm_settings.dog end;
    end if;
  elsif what ~ '^rare:\d{4}-\d\d-\d\d$' then
    -- (stage 4c: a gems day's rare seed, waiting 4 weeks; none from before update 44)
    begin
      d := substring(what from '\d{4}-\d\d-\d\d')::date;
    exception when others then
      raise exception 'That one isn''t waiting any more.';
    end;
    if d > today or d < today - 27 or d < greatest(f.made_day, coalesce(f.rare_from, f.made_day)) or farm_gift_of(d) <> 'gems' then
      raise exception 'That one isn''t waiting any more.';
    end if;
    if exists (select 1 from farm_claims k where k.owner = me and k.what = farm_claim.what) then raise exception 'You''ve opened that gift.'; end if;
    perform farm_open_rare(me, d, f.level);
  elsif what ~ '^collection:\d{1,4}$' then
    -- (stage 4c: a collection's reward, once, when its needs are met)
    select * into col from farm_collections where n = substring(what from '\d+')::integer;
    if not found then raise exception 'There''s nothing like that to claim.'; end if;
    if not farm_collection_done(me, col) then raise exception 'That collection isn''t complete yet.'; end if;
    insert into farm_claims (owner, what, at) values (me, what, farm_now()) on conflict do nothing;
    if not found then raise exception 'You''ve had that collection''s reward.'; end if;
    if col.gems > 0 then perform farm_pay(me, 'gems', col.gems, col.name, req); end if;
    if col.bags > 0 then perform farm_give(me, 'fertiliser', col.bags); end if;
    if col.beans > 0 then perform farm_give(me, 'bean.golden', col.beans); end if;
    return farm_answer(me, req, farm_json(me) || jsonb_build_object('levels', reached, 'finds', farm_finds()));
  elsif what = 'welcome' then
    -- (update 41: the welcome back offered this month: 6 of the newest once-a-day seed open to you, a bag of fertiliser)
    mon := farm_welcome_month(me); -- (this month's, or last month's still waiting)
    if mon is null then raise exception 'There''s nothing like that to claim.'; end if;
    insert into farm_claims (owner, what, at) values (me, 'welcome:' || mon, farm_now());
    select * into c from farm_crops where for_sale and rhythm = 'day' and harvests = 1 and level <= f.level
      order by level desc, sort limit 1;
    perform farm_give(me, 'seed.' || c.id, 6);
    perform farm_give(me, 'fertiliser', 1);
  else
    raise exception 'There''s nothing like that to claim.';
  end if;
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('levels', reached));
end $$;
revoke execute on function farm_claim(text, text) from public, anon;
grant execute on function farm_claim(text, text) to authenticated;

-- =====================================================================
-- The Farm: precious crops (update 45: docs/design/GARDEN_FARM_PRD.md, stage 4d).
-- =====================================================================
-- ----- The crops' new columns -----
alter table farm_crops add column if not exists special text;
alter table farm_crops add column if not exists beans integer not null default 0;
alter table farm_crops add column if not exists base text;
alter table farm_crops add column if not exists size integer not null default 0;
alter table farm_crops add column if not exists one text;
alter table farm_crops drop constraint if exists farm_crops_special_check;
alter table farm_crops add constraint farm_crops_special_check check (special is null or special in ('precious', 'giant')) not valid; -- (not valid: a re-run never fails on rows a later update allows (48's special plants))
-- (the finds a keepsake can be: precious and giant crops too)
alter table farm_found drop constraint if exists farm_found_what_check;
alter table farm_found add constraint farm_found_what_check check (what in ('plump', 'glowing', 'bountiful', 'abundant', 'rare', 'golden', 'precious', 'giant')) not valid;

-- (the numbers model's rows for update 45: node tools/farm-economy.mjs --sql45; don't edit by hand)
insert into farm_crops (id, name, kind, level, rhythm, label, grow, regrow, harvests, fruit, sell, seed, xp, stage, for_sale, sort, special, beans, base, size, one) values
  ('fruit.dusk_melon', 'Dusk melon', 'fruit', 40, 'day3', 'a few days away', 226800, 0, 1, 28, 5200, 0, 388.8, '4d', false, 31, 'precious', 1, null, 0, 'Dusk melon'),
  ('flower.glass_rose', 'Glass roses', 'flower', 50, 'day2', 'every other day', 151200, 0, 1, 24, 5900, 0, 316.8, '4d', false, 32, 'precious', 1, null, 0, 'Glass rose'),
  ('fruit.wishing_berry', 'Wishing berries', 'fruit', 60, 'day', 'once a day, 3 crops', 75600, 75600, 3, 20, 5000, 0, 187.2, '4d', false, 33, 'precious', 2, null, 0, 'Wishing berry')
on conflict (id) do update set name = excluded.name, kind = excluded.kind, level = excluded.level, rhythm = excluded.rhythm, label = excluded.label, grow = excluded.grow, regrow = excluded.regrow, harvests = excluded.harvests, fruit = excluded.fruit, sell = excluded.sell, seed = excluded.seed, xp = excluded.xp, stage = excluded.stage, for_sale = excluded.for_sale, sort = excluded.sort, special = excluded.special, beans = excluded.beans, base = excluded.base, size = excluded.size, one = excluded.one;
insert into farm_collections (n, name, needs, gems, bags, beans) values
  (9, 'Precious', 'fruit.dusk_melon,flower.glass_rose,fruit.wishing_berry', 0, 0, 2)
on conflict (n) do update set name = excluded.name, needs = excluded.needs, gems = excluded.gems, bags = excluded.bags, beans = excluded.beans;
-- (end of the numbers model's rows for update 45)

-- ----- Buying: update 42's, and precious seeds for golden beans -----
create or replace function farm_buy(crop_id text, n integer, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  c farm_crops;
  a jsonb;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  if crop_id = 'fertiliser.fast' then
    if n is null or n < 1 or n > 99 then raise exception 'Buy 1 to 99 bags at a time.'; end if;
    perform farm_pay(me, 'gems', -(5 * n), 'Fast fertiliser', req);
    perform farm_give(me, 'fertiliser.fast', n);
    perform farm_count(me, 'buy_gems', n, farm_day()); -- (not 'buy': no task is done by spending gems)
    return farm_answer(me, req, farm_json(me));
  end if;
  select * into c from farm_crops where id = crop_id;
  -- (stage 4d: a precious seed: golden beans, never gold or gems)
  if found and c.special = 'precious' then
    if c.level > f.level then raise exception 'You can buy % seeds from level %.', coalesce(c.one, c.name), c.level; end if;
    if n is null or n < 1 or n > 99 then raise exception 'Buy 1 to 99 seeds at a time.'; end if;
    update farm_items set count = count - c.beans * n where owner = me and item = 'bean.golden' and count >= c.beans * n;
    if not found then raise exception 'Not enough golden beans.'; end if;
    perform farm_give(me, 'seed.' || c.id, n);
    perform farm_count(me, 'buy', n, farm_day());
    return farm_answer(me, req, farm_json(me));
  end if;
  if not found or not c.for_sale then raise exception 'Those seeds aren''t for sale.'; end if;
  if c.level > f.level then raise exception 'You can buy % seeds from level %.', c.name, c.level; end if;
  if n is null or n < 1 or n > 99 then raise exception 'Buy 1 to 99 seeds at a time.'; end if;
  perform farm_pay(me, 'gold', -(c.seed * n), 'Seeds', req);
  perform farm_give(me, 'seed.' || c.id, n);
  perform farm_count(me, 'buy', n, farm_day());
  return farm_answer(me, req, farm_json(me));
end $$;
revoke execute on function farm_buy(text, integer, text) from public, anon;
grant execute on function farm_buy(text, integer, text) to authenticated;

-- ----- A friend's ripe crop they could pick: update 44's, never a precious one -----
create or replace function farm_plot_pickable(me uuid, p farm_plots, at timestamptz) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare c farm_crops;
begin
  if p.crop is null or p.rare then return false; end if; -- (stage 4c: a rare crop is its owner's own)
  select * into c from farm_crops where id = p.crop;
  if c.special is not null then return false; end if; -- (stage 4d: precious (and giant) crops are their owner's own)
  if farm_progress(p, c, at) < 1 then return false; end if;
  if exists (select 1 from farm_picks k where k.owner = p.owner and k.plot = p.plot and k.started = p.started and k.friend = me) then return false; end if;
  if (select count(*) from farm_picks k where k.owner = p.owner and k.plot = p.plot and k.started = p.started) >= 3 then return false; end if;
  return farm_pick_of(farm_base(p, c), p.picked) > 0;
end $$;
revoke execute on function farm_plot_pickable(uuid, farm_plots, timestamptz) from public, anon, authenticated;

-- ----- Acting on your plots: update 44's, with precious seeds (planted, their keepsake) -----
create or replace function farm_act(plot_list integer[], what text, crop_id text, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  p farm_plots;
  c farm_crops;
  pick farm_crops;
  answered jsonb;
  skipped jsonb := '[]';
  done jsonb := '[]';
  stage_at double precision[] := array[0, 0.1, 0.3, 0.6, 1];
  at timestamptz := farm_now();
  today date := farm_day();
  gained numeric := 0;
  tend_used integer; -- (tending's XP given today)
  give integer;
  reached jsonb;
  prog double precision;
  secs integer;
  st integer;
  n integer;
  i integer;
  kept integer;
  nt integer; -- (of those fixed, not friends' tricks: the XP and the count)
  add integer;
  pl integer;
  span double precision; -- (this crop's growing seconds, × its start soil's time)
  t farm_tiers; -- (the plot's soil)
  luck farm_mutations;
  roll double precision;
  lucky boolean;
  got_item text; -- (the fruit's item: plain, Plump or Glowing)
  got_xp numeric;
  fast_used integer;
  ahead double precision;
  plant_rare boolean := false; -- (stage 4c: a rare seed planted)
  gold_now boolean := false;
  ready0 integer[]; -- (the collections ready to claim before a harvest)
  keep_new boolean; -- (stage 4d: a precious crop's first harvest: a keepsake, said in the harvest's card)
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  answered := farm_answered(me, req);
  if answered is not null then return answered; end if;
  if what is null or what not in ('plant', 'tend', 'harvest', 'dig', 'feed', 'feed_fast') then raise exception 'The farm can''t do that.'; end if;
  if plot_list is null or cardinality(plot_list) = 0 or cardinality(plot_list) > 24 then raise exception 'Choose 1 to 24 plots.'; end if;
  -- (fast fertiliser: one crop at a time, never a row of them by dragging)
  if what = 'feed_fast' and cardinality(plot_list) > 1 then raise exception 'Fast fertiliser goes on one crop at a time.'; end if;
  fast_used := coalesce((select k.n from farm_counts k where k.owner = me and k.day = today and k.what = 'feed_fast'), 0);
  if what = 'plant' then
    -- (stage 4c: crop_id can be a rare seed's (veg.potato~rare); a rare seed only of a crop that crops once)
    select * into pick from farm_crops where id = split_part(coalesce(crop_id, ''), '~', 1);
    if not found or (crop_id like '%~%' and crop_id <> pick.id || '~rare') then raise exception 'There are no seeds like that.'; end if;
    plant_rare := crop_id = pick.id || '~rare';
    if plant_rare and pick.harvests > 1 then raise exception 'Rare seeds are for crops that crop once.'; end if;
    if plant_rare and pick.special is not null then raise exception 'There are no seeds like that.'; end if;
  end if;
  if what = 'harvest' then ready0 := farm_ready_collections(me); end if;
  tend_used := case when f.tend_day = today then f.tend_xp else 0 end;
  for pl in select x from unnest(plot_list) with ordinality u(x, o) group by x order by min(o) loop
    select * into p from farm_plots where owner = me and plot = pl for update;
    if not found then
      skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', case when pl between 0 and 23 then 'not yours yet' else 'no such plot' end));
      continue;
    end if;
    if what = 'plant' then
      if p.crop is not null then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'already planted')); continue; end if;
      -- (stage 4d: precious seeds aren't for sale (bought with beans) but are planted as any)
      if (not pick.for_sale and coalesce(pick.special, '') <> 'precious') or pick.level > f.level then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'not open to you yet')); continue; end if;
      update farm_items set count = count - 1 where owner = me and item = 'seed.' || crop_id and count >= 1;
      if not found then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'no seeds left')); continue; end if;
      p := farm_start(p, pick, 0);
      p.planted_day := today;
      -- (stage 4c: a rare crop's golden rolled now, hidden till it's ripe: 1 in 100, or the 20th rare crop without one;
      -- the count moved here, where golden's decided (two rare crops growing at once keep the promise))
      gold_now := false;
      if plant_rare then
        -- (a dug rare seed's roll kept: used, not rolled again)
        select rare_held into gold_now from farm_farms where owner = me;
        if gold_now is not null then
          update farm_farms set rare_held = null where owner = me;
        else
          gold_now := farm_golden_roll() < 0.01 or (select rare_since_golden from farm_farms where owner = me) + 1 >= 20;
          update farm_farms set rare_since_golden = case when gold_now then 0 else rare_since_golden + 1 end where owner = me;
        end if;
      end if;
      update farm_plots set crop = p.crop, cycle = p.cycle, started = p.started, planted_day = p.planted_day, skip = 0, fed = 0,
        problems = p.problems, kinds = p.kinds, fixed = 0, tricks = 0, picked = 0, start_tier = p.start_tier, fast = false,
        rare = plant_rare, golden = plant_rare and gold_now where owner = me and plot = pl;
      perform farm_count(me, 'plant', 1, today);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', pick.id, 'rare', plant_rare));
      continue;
    end if;
    if p.crop is null then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nothing growing')); continue; end if;
    select * into c from farm_crops where id = p.crop;
    prog := farm_progress(p, c, at);
    secs := case when p.cycle > 0 and c.regrow > 0 then c.regrow else c.grow end;
    span := secs * coalesce((select k.time from farm_tiers k where k.tier = p.start_tier), 1)::double precision;
    select * into t from farm_tiers where tier = p.tier;
    if what = 'tend' then
      if prog >= 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'ripe: its care is settled')); continue; end if;
      n := 0;
      nt := 0;
      for i in 1 .. coalesce(array_length(p.problems, 1), 0) loop
        if p.problems[i] <= prog + 1e-9 and (p.fixed & (1 << (i - 1))) = 0 then
          p.fixed := p.fixed | (1 << (i - 1));
          n := n + 1;
          if (p.tricks & (1 << (i - 1))) = 0 then nt := nt + 1; end if;
        end if;
      end loop;
      if n = 0 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nothing to tend')); continue; end if;
      update farm_plots set fixed = p.fixed where owner = me and plot = pl;
      give := least(nt, greatest(30 - tend_used, 0));
      gained := gained + give;
      tend_used := tend_used + give;
      perform farm_count(me, 'tend', nt, today);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'fixed', n));
    elsif what = 'harvest' then
      if prog < 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'not ripe yet')); continue; end if;
      -- (one sum (stage 4a): the fruit × the soil, rounded, after care (farm_base, as a pick's), less what friends picked)
      n := farm_base(p, c);
      kept := greatest(0, n - p.picked);
      -- (luck: one roll a crop of half an hour or more, each chance × the soil's luck; picks are never lucky)
      lucky := false;
      if c.grow >= 1800 then
        roll := farm_luck_roll();
        for luck in select * from farm_mutations order by sort loop
          if roll < luck.chance * coalesce(t.luck, 1) then lucky := true; exit; end if;
          roll := roll - luck.chance * coalesce(t.luck, 1);
        end loop;
      end if;
      if not lucky then luck := null; end if;
      got_item := c.id || case when p.rare then '~rare' else '' end; -- (stage 4c: a rare crop's fruit)
      if luck.kind is not null then
        kept := kept * luck.qty; -- (Bountiful, Abundant: ×2, ×3 the fruit kept)
        if luck.price > 1 then got_item := got_item || '~' || luck.kind; end if; -- (Plump, Glowing: their own fruit)
        insert into farm_found (owner, crop, what, first_at, n) values (me, c.id, luck.kind, at, 1)
          on conflict on constraint farm_found_pkey do update set n = farm_found.n + 1;
      end if;
      if kept > 0 then perform farm_give(me, got_item, kept); end if;
      -- (stage 4d: a precious crop's harvests kept: its first one is a keepsake on the Crop book's shelf)
      keep_new := false;
      if c.special = 'precious' then
        insert into farm_found (owner, crop, what, first_at, n) values (me, c.id, 'precious', at, 1)
          on conflict on constraint farm_found_pkey do update set n = farm_found.n + 1
          returning (farm_found.n = 1) into keep_new;
      end if;
      -- (stage 4c: a rare crop harvested; golden: 2 golden beans)
      if p.rare then
        update farm_farms set rare_harvests_since = case when p.golden then 0 else rare_harvests_since + 1 end where owner = me;
        insert into farm_found (owner, crop, what, first_at, n) values (me, c.id, 'rare', at, 1)
          on conflict on constraint farm_found_pkey do update set n = farm_found.n + 1;
        if p.golden then
          perform farm_give(me, 'bean.golden', 2);
          insert into farm_found (owner, crop, what, first_at, n) values (me, c.id, 'golden', at, 1)
            on conflict on constraint farm_found_pkey do update set n = farm_found.n + 1;
        end if;
      end if;
      got_xp := round(c.xp * coalesce(t.xp, 1), 2);
      gained := gained + got_xp;
      perform farm_count(me, 'harvest', 1, today);
      perform farm_count(me, 'kind:' || c.id, 1, null);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'fruit', kept, 'picked', p.picked,
        'lost', round(c.fruit * coalesce(t.crop, 1))::integer - n, 'xp', got_xp, 'luck', luck.kind, 'item', got_item,
        'rare', p.rare, 'golden', p.rare and p.golden, 'beans', case when p.rare and p.golden then 2 else 0 end,
        'keepsake', coalesce(keep_new, false)));
      if p.cycle + 1 < c.harvests then
        p := farm_start(p, c, p.cycle + 1);
        update farm_plots set cycle = p.cycle, started = p.started, skip = 0, fed = 0, problems = p.problems, kinds = p.kinds, fixed = 0, tricks = 0, picked = 0,
          start_tier = p.start_tier, fast = false, rare = false, golden = false where owner = me and plot = pl;
      else
        update farm_plots set crop = null, cycle = 0, started = null, planted_day = null, skip = 0, fed = 0, problems = '{}', kinds = '{}', fixed = 0, tricks = 0, picked = 0,
          fast = false, rare = false, golden = false where owner = me and plot = pl;
      end if;
    elsif what = 'dig' then
      -- (before it sprouts (the seed stage of its first crop): the seed back, and the day's planted count back)
      if p.cycle = 0 and prog < stage_at[2] then
        -- (stage 4c: a rare seed comes back rare; its golden roll undone (the promise kept: a golden one's count back to 19))
        perform farm_give(me, 'seed.' || c.id || case when p.rare then '~rare' else '' end, 1);
        if p.rare then update farm_farms set rare_held = p.golden where owner = me; end if; -- (its roll kept for the next)
        perform farm_count(me, 'plant', -1, p.planted_day);
        done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'seed', true));
      else
        done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'seed', false));
      end if;
      update farm_plots set crop = null, cycle = 0, started = null, planted_day = null, skip = 0, fed = 0, problems = '{}', kinds = '{}', fixed = 0, tricks = 0, picked = 0,
        fast = false, rare = false, golden = false where owner = me and plot = pl;
    elsif what = 'feed' then
      if prog >= 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'ripe already')); continue; end if;
      st := 0;
      for i in 1 .. 4 loop
        if prog >= stage_at[i] - 1e-9 then st := i - 1; end if;
      end loop;
      if (p.fed & (1 << st)) <> 0 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'fed this stage')); continue; end if;
      -- (the rest of the stage, at most 4 hours, rounded half up as grow.js; under a second left: nothing to skip)
      add := round(least(14400, (stage_at[st + 2] - prog) * span)::numeric)::integer;
      if add < 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nearly ripe')); continue; end if;
      update farm_items set count = count - 1 where owner = me and item = 'fertiliser' and count >= 1;
      if not found then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'no fertiliser left')); continue; end if;
      update farm_plots set skip = skip + add, fed = fed | (1 << st) where owner = me and plot = pl;
      perform farm_count(me, 'feed', 1, today);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'skip', add));
    elsif what = 'feed_fast' then
      -- (fast fertiliser (stage 4a): 4 hours off at once (or all that's left), any stage; the problems that would have come
      -- in the time it skips are fixed with it (no XP: a bag never costs fruit to problems unseen); 3 a day; not on a crop
      -- with under half an hour left)
      if prog >= 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'ripe already')); continue; end if;
      if (1 - prog) * span < 1800 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nearly ripe')); continue; end if;
      if fast_used >= 3 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'three today')); continue; end if;
      add := round(least(14400, (1 - prog) * span)::numeric)::integer;
      update farm_items set count = count - 1 where owner = me and item = 'fertiliser.fast' and count >= 1;
      if not found then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'no fast fertiliser left')); continue; end if;
      ahead := least(1, prog + add / span);
      n := 0;
      for i in 1 .. coalesce(array_length(p.problems, 1), 0) loop
        if p.problems[i] > prog + 1e-9 and p.problems[i] <= ahead + 1e-9 and (p.fixed & (1 << (i - 1))) = 0 then
          p.fixed := p.fixed | (1 << (i - 1));
          n := n + 1;
        end if;
      end loop;
      update farm_plots set skip = skip + add, fixed = p.fixed, fast = true where owner = me and plot = pl;
      fast_used := fast_used + 1;
      perform farm_count(me, 'feed_fast', 1, today);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'skip', add, 'fixed', n, 'left_today', 3 - fast_used));
    end if;
  end loop;
  if what = 'tend' then update farm_farms set tend_day = today, tend_xp = tend_used where owner = me; end if;
  -- (who picked or tricked a crop that's gone (harvested, dug): no longer needed)
  if what in ('harvest', 'dig') then
    delete from farm_picks k where k.owner = me
      and not exists (select 1 from farm_plots q where q.owner = me and q.plot = k.plot and q.started = k.started);
    delete from farm_tricked k where k.owner = me
      and not exists (select 1 from farm_plots q where q.owner = me and q.plot = k.plot and q.started = k.started);
  end if;
  reached := farm_add_xp(me, gained, req);
  -- (stage 4c: the collections this harvest made ready to claim: said on its card)
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('done', done, 'skipped', skipped, 'levels', reached,
    'completed', case when what = 'harvest' then to_jsonb(array(select x from unnest(farm_ready_collections(me)) x where not x = any(ready0))) else '[]'::jsonb end));
end $$;
revoke execute on function farm_act(integer[], text, text, text) from public, anon;
grant execute on function farm_act(integer[], text, text, text) to authenticated;

-- ----- Picking a friend's crops: update 44's, never a precious one -----
create or replace function farm_pick(friend_id uuid, plot_list integer[], req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  at timestamptz := farm_now();
  today date := farm_day();
  answered jsonb;
  theirs farm_settings;
  p farm_plots;
  c farm_crops;
  pl integer;
  n integer;
  worth bigint;
  chance double precision := 0;
  fine bigint;
  done jsonb := '[]';
  skipped jsonb := '[]';
  caught jsonb := '[]';
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  perform farm_friend_ok(me, friend_id);
  if not exists (select 1 from farm_farms where owner = me) then raise exception 'Open your own farm first.'; end if;
  perform 1 from farm_farms where owner in (me, friend_id) order by owner for update;
  answered := farm_answered(me, req);
  if answered is not null then return answered; end if;
  if plot_list is null or cardinality(plot_list) = 0 or cardinality(plot_list) > 24 then raise exception 'Choose 1 to 24 plots.'; end if;
  if not farm_real_friends(me, friend_id) then
    raise exception 'You can pick on a friend''s farm once you''ve been friends a day and you''ve both played your farms.';
  end if;
  theirs := farm_settings_of(friend_id);
  if farm_dog_guards(friend_id) then chance := (array[0, 0.1, 0.3, 0.5])[theirs.dog + 1]; end if;
  for pl in select x from unnest(plot_list) with ordinality u(x, o) group by x order by min(o) loop
    select * into p from farm_plots where owner = friend_id and plot = pl for update;
    if not found or p.crop is null then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nothing growing')); continue; end if;
    select * into c from farm_crops where id = p.crop;
    if farm_progress(p, c, at) < 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'not ripe yet')); continue; end if;
    -- (stage 4c: a rare crop: only its owner picks it (the product owner: "No, rare crops are safe"))
    if p.rare then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'rare')); continue; end if;
    -- (stage 4d: a precious crop (4e: a giant): only its owner picks it, the reason its kind)
    if c.special is not null then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', c.special)); continue; end if;
    -- (once a crop: picked, or spotted by its guard dog (a pick of nothing), said apart)
    select k.n into n from farm_picks k where k.owner = friend_id and k.plot = pl and k.started = p.started and k.friend = me;
    if found then
      skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', case when n > 0 then 'picked already' else 'spotted' end));
      continue;
    end if;
    if (select count(*) from farm_picks k where k.owner = friend_id and k.plot = pl and k.started = p.started) >= 3 then
      skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'picked 3 times'));
      continue;
    end if;
    n := farm_pick_of(farm_base(p, c), p.picked);
    -- (none to pick: a crop too small ever to pick (a radish's 2, cress's 3: its owner keeps 70%), or friends have picked
    -- all there is)
    if n = 0 then
      skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', case when p.picked = 0 then 'too small to pick' else 'they keep the rest' end));
      continue;
    end if;
    worth := n * c.sell;
    if chance > 0 and farm_roll() < chance then
      insert into farm_picks (owner, plot, started, friend, n, at) values (friend_id, pl, p.started, me, 0, at);
      fine := least(worth / 10, coalesce((select balance from farm_wallet where owner = me and money = 'gold'), 0));
      if fine > 0 then
        perform farm_pay(me, 'gold', -fine, 'Caught by a guard dog', req);
        perform farm_pay(friend_id, 'gold', fine, 'Your guard dog caught a picker', null);
      end if;
      insert into farm_log (owner, who, what, plot, crop, n, at) values (friend_id, me, 'caught', pl, c.id, fine, at);
      caught := caught || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'fine', fine));
    else
      insert into farm_picks (owner, plot, started, friend, n, at) values (friend_id, pl, p.started, me, n, at);
      update farm_plots set picked = picked + n where owner = friend_id and plot = pl;
      perform farm_give(me, c.id, n);
      insert into farm_log (owner, who, what, plot, crop, n, at) values (friend_id, me, 'pick', pl, c.id, n, at);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'n', n));
    end if;
  end loop;
  return farm_answer(me, req, farm_visit_json(me, friend_id) || jsonb_build_object('done', done, 'skipped', skipped, 'caught', caught,
    'me', jsonb_build_object('gold', coalesce((select balance from farm_wallet where owner = me and money = 'gold'), 0),
      'items', coalesce((select jsonb_object_agg(item, count) from farm_items where owner = me and count > 0), '{}'))));
end $$;
revoke execute on function farm_pick(uuid, integer[], text) from public, anon;
grant execute on function farm_pick(uuid, integer[], text) to authenticated;

-- ----- Tricks: update 40's, never on a precious crop -----
create or replace function farm_trick(friend_id uuid, plot_n integer, kind text, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  at timestamptz := farm_now();
  today date := farm_day();
  answered jsonb;
  mine farm_settings;
  p farm_plots;
  c farm_crops;
  prog double precision;
  len integer;
  b integer;
  tn integer := 0;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  perform farm_friend_ok(me, friend_id);
  if not exists (select 1 from farm_farms where owner = me) then raise exception 'Open your own farm first.'; end if;
  perform 1 from farm_farms where owner in (me, friend_id) order by owner for update;
  answered := farm_answered(me, req);
  if answered is not null then return answered; end if;
  if kind is null or kind not in ('weeds', 'bugs') then raise exception 'The farm can''t do that.'; end if;
  if not farm_real_friends(me, friend_id) then
    raise exception 'You can play tricks on a friend''s farm once you''ve been friends a day and you''ve both played your farms.';
  end if;
  select * into p from farm_plots where owner = friend_id and plot = plot_n for update;
  if not found or p.crop is null then raise exception 'Nothing''s growing there.'; end if;
  select * into c from farm_crops where id = p.crop;
  -- (stage 4d: no tricks on a precious crop: its beans are never put at risk by others)
  if c.special is not null then raise exception 'Precious crops are only their owner''s: no tricks on them.'; end if;
  prog := farm_progress(p, c, at);
  if prog >= 0.5 then raise exception 'Tricks only on a crop in the first half of its growing.'; end if;
  for b in 0 .. 15 loop
    if (p.tricks & (1 << b)) <> 0 then tn := tn + 1; end if;
  end loop;
  if exists (select 1 from farm_tricked k where k.owner = friend_id and k.plot = plot_n and k.started = p.started and k.friend = me and k.kind = farm_trick.kind) then
    raise exception 'You''ve put a % on that crop already.', case when kind = 'weeds' then 'weed' else 'bug' end;
  end if;
  if tn >= 3 then raise exception 'That crop has had all the tricks it can take.'; end if;
  len := coalesce(array_length(p.problems, 1), 0);
  -- (it comes now: a hair before now, so it shows at once)
  update farm_plots set problems = problems || greatest(0, prog - 0.00001)::real,
    kinds = kinds || (case when kind = 'weeds' then 1 else 2 end)::smallint, tricks = tricks | (1 << len)
    where owner = friend_id and plot = plot_n;
  insert into farm_tricked (owner, plot, started, friend, kind, at) values (friend_id, plot_n, p.started, me, kind, at);
  insert into farm_log (owner, who, what, plot, crop, n, at) values (friend_id, me, 'trick', plot_n, c.id, 1, at);
  return farm_answer(me, req, farm_visit_json(me, friend_id) || jsonb_build_object('tricked', plot_n, 'kind', kind));
end $$;
revoke execute on function farm_trick(uuid, integer, text, text) from public, anon;
grant execute on function farm_trick(uuid, integer, text, text) to authenticated;

-- =====================================================================
-- The Farm: the big bed and giant crops (update 46: docs/design/GARDEN_FARM_PRD.md, stage 4e).
-- =====================================================================
-- ----- The big bed: plot 100 allowed where plots were 0 to 23; the day it was bought -----
alter table farm_plots drop constraint if exists farm_plots_plot_check;
alter table farm_plots add constraint farm_plots_plot_check check (plot between 0 and 23 or plot = 100);
alter table farm_picks drop constraint if exists farm_picks_plot_check;
alter table farm_picks add constraint farm_picks_plot_check check (plot between 0 and 23 or plot = 100);
alter table farm_tricked drop constraint if exists farm_tricked_plot_check;
alter table farm_tricked add constraint farm_tricked_plot_check check (plot between 0 and 23 or plot = 100);
alter table farm_log drop constraint if exists farm_log_plot_check;
alter table farm_log add constraint farm_log_plot_check check (plot between 0 and 23 or plot = 100);
alter table farm_farms add column if not exists bigbed date;

-- (the numbers model's rows for update 46: node tools/farm-economy.mjs --sql46; don't edit by hand)
insert into farm_crops (id, name, kind, level, rhythm, label, grow, regrow, harvests, fruit, sell, seed, xp, stage, for_sale, sort, special, beans, base, size, one) values
  ('veg.giant_pumpkin', 'Giant pumpkin', 'veg', 30, 'week', 'once a week', 540000, 0, 1, 253, 2600, 210000, 907.2, '4e', false, 34, 'giant', 0, 'veg.pumpkin', 2, null),
  ('fruit.giant_watermelon', 'Giant watermelon', 'fruit', 36, 'week', 'once a week', 540000, 0, 1, 330, 2200, 230000, 907.2, '4e', false, 35, 'giant', 0, 'fruit.watermelon', 3, null),
  ('flower.giant_sunflower', 'Giant sunflower', 'flower', 45, 'week', 'once a week', 540000, 0, 1, 758, 1300, 320000, 1108.8, '4e', false, 36, 'giant', 0, 'flower.sunflower', 4, null)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, level = excluded.level, rhythm = excluded.rhythm, label = excluded.label, grow = excluded.grow, regrow = excluded.regrow, harvests = excluded.harvests, fruit = excluded.fruit, sell = excluded.sell, seed = excluded.seed, xp = excluded.xp, stage = excluded.stage, for_sale = excluded.for_sale, sort = excluded.sort, special = excluded.special, beans = excluded.beans, base = excluded.base, size = excluded.size, one = excluded.one;
-- (end of the numbers model's rows for update 46)

-- ----- Buying the big bed (the numbers model's level and price): plot 100 made -----
create or replace function farm_buy_bigbed(req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  a jsonb;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  if f.bigbed is not null then raise exception 'You have the big bed already.'; end if;
  if f.level < 30 then raise exception 'You can get the big bed from level 30.'; end if;
  perform farm_pay(me, 'gold', -3300000, 'The big bed', req);
  update farm_farms set bigbed = farm_day() where owner = me;
  insert into farm_plots (owner, plot) values (me, 100) on conflict do nothing;
  return farm_answer(me, req, farm_json(me));
end $$;
revoke execute on function farm_buy_bigbed(text) from public, anon;
grant execute on function farm_buy_bigbed(text) to authenticated;

-- ----- Buying: update 45's, and giant seeds (farm gold, one held at a time, with the big bed) -----
create or replace function farm_buy(crop_id text, n integer, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  c farm_crops;
  a jsonb;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  if crop_id = 'fertiliser.fast' then
    if n is null or n < 1 or n > 99 then raise exception 'Buy 1 to 99 bags at a time.'; end if;
    perform farm_pay(me, 'gems', -(5 * n), 'Fast fertiliser', req);
    perform farm_give(me, 'fertiliser.fast', n);
    perform farm_count(me, 'buy_gems', n, farm_day()); -- (not 'buy': no task is done by spending gems)
    return farm_answer(me, req, farm_json(me));
  end if;
  select * into c from farm_crops where id = crop_id;
  -- (stage 4d: a precious seed: golden beans, never gold or gems)
  if found and c.special = 'precious' then
    if c.level > f.level then raise exception 'You can buy % seeds from level %.', coalesce(c.one, c.name), c.level; end if;
    if n is null or n < 1 or n > 99 then raise exception 'Buy 1 to 99 seeds at a time.'; end if;
    update farm_items set count = count - c.beans * n where owner = me and item = 'bean.golden' and count >= c.beans * n;
    if not found then raise exception 'Not enough golden beans.'; end if;
    perform farm_give(me, 'seed.' || c.id, n);
    perform farm_count(me, 'buy', n, farm_day());
    return farm_answer(me, req, farm_json(me));
  end if;
  -- (stage 4e: a giant's seed: farm gold, one held at a time, only with the big bed)
  if found and c.special = 'giant' then
    if f.bigbed is null then raise exception 'Giant seeds grow on the big bed: get it in the Shop first.'; end if;
    if c.level > f.level then raise exception 'You can buy % seeds from level %.', c.name, c.level; end if;
    if n is distinct from 1 then raise exception 'Giant seeds: one at a time.'; end if;
    if coalesce((select x.count from farm_items x where x.owner = me and x.item = 'seed.' || c.id), 0) >= 1 then
      raise exception 'You have a % seed already: plant it on the big bed.', lower(c.name);
    end if;
    perform farm_pay(me, 'gold', -c.seed, 'Giant seeds', req);
    perform farm_give(me, 'seed.' || c.id, 1);
    perform farm_count(me, 'buy', 1, farm_day());
    return farm_answer(me, req, farm_json(me));
  end if;
  if not found or not c.for_sale then raise exception 'Those seeds aren''t for sale.'; end if;
  if c.level > f.level then raise exception 'You can buy % seeds from level %.', c.name, c.level; end if;
  if n is null or n < 1 or n > 99 then raise exception 'Buy 1 to 99 seeds at a time.'; end if;
  perform farm_pay(me, 'gold', -(c.seed * n), 'Seeds', req);
  perform farm_give(me, 'seed.' || c.id, n);
  perform farm_count(me, 'buy', n, farm_day());
  return farm_answer(me, req, farm_json(me));
end $$;
revoke execute on function farm_buy(text, integer, text) from public, anon;
grant execute on function farm_buy(text, integer, text) to authenticated;

-- ----- Acting on your plots: update 45's, with the big bed (giants only, there only; a giant's harvest) -----
create or replace function farm_act(plot_list integer[], what text, crop_id text, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  p farm_plots;
  c farm_crops;
  pick farm_crops;
  answered jsonb;
  skipped jsonb := '[]';
  done jsonb := '[]';
  stage_at double precision[] := array[0, 0.1, 0.3, 0.6, 1];
  at timestamptz := farm_now();
  today date := farm_day();
  gained numeric := 0;
  tend_used integer; -- (tending's XP given today)
  give integer;
  reached jsonb;
  prog double precision;
  secs integer;
  st integer;
  n integer;
  i integer;
  kept integer;
  nt integer; -- (of those fixed, not friends' tricks: the XP and the count)
  add integer;
  pl integer;
  span double precision; -- (this crop's growing seconds, × its start soil's time)
  t farm_tiers; -- (the plot's soil)
  luck farm_mutations;
  roll double precision;
  lucky boolean;
  got_item text; -- (the fruit's item: plain, Plump or Glowing)
  got_xp numeric;
  fast_used integer;
  ahead double precision;
  plant_rare boolean := false; -- (stage 4c: a rare seed planted)
  gold_now boolean := false;
  ready0 integer[]; -- (the collections ready to claim before a harvest)
  keep_new boolean; -- (stage 4d: a precious crop's first harvest: a keepsake, said in the harvest's card)
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  answered := farm_answered(me, req);
  if answered is not null then return answered; end if;
  if what is null or what not in ('plant', 'tend', 'harvest', 'dig', 'feed', 'feed_fast') then raise exception 'The farm can''t do that.'; end if;
  -- (stage 4e: 24 plots and the big bed)
  if plot_list is null or cardinality(plot_list) = 0 or cardinality(plot_list) > 25 then raise exception 'Choose 1 to 25 plots.'; end if;
  -- (fast fertiliser: one crop at a time, never a row of them by dragging)
  if what = 'feed_fast' and cardinality(plot_list) > 1 then raise exception 'Fast fertiliser goes on one crop at a time.'; end if;
  fast_used := coalesce((select k.n from farm_counts k where k.owner = me and k.day = today and k.what = 'feed_fast'), 0);
  if what = 'plant' then
    -- (stage 4c: crop_id can be a rare seed's (veg.potato~rare); a rare seed only of a crop that crops once)
    select * into pick from farm_crops where id = split_part(coalesce(crop_id, ''), '~', 1);
    if not found or (crop_id like '%~%' and crop_id <> pick.id || '~rare') then raise exception 'There are no seeds like that.'; end if;
    plant_rare := crop_id = pick.id || '~rare';
    if plant_rare and pick.harvests > 1 then raise exception 'Rare seeds are for crops that crop once.'; end if;
    if plant_rare and pick.special is not null then raise exception 'There are no seeds like that.'; end if;
  end if;
  if what = 'harvest' then ready0 := farm_ready_collections(me); end if;
  tend_used := case when f.tend_day = today then f.tend_xp else 0 end;
  for pl in select x from unnest(plot_list) with ordinality u(x, o) group by x order by min(o) loop
    select * into p from farm_plots where owner = me and plot = pl for update;
    if not found then
      skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', case when pl between 0 and 23 or pl = 100 then 'not yours yet' else 'no such plot' end));
      continue;
    end if;
    if what = 'plant' then
      if p.crop is not null then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'already planted')); continue; end if;
      -- (stage 4d: precious seeds aren't for sale (bought with beans) but are planted as any)
      -- (stage 4e: the big bed (plot 100) grows giants only, and giants only grow there)
      if (pl = 100) <> (coalesce(pick.special, '') = 'giant') then
        skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', case when pl = 100 then 'the big bed grows giants' else 'giants grow on the big bed' end));
        continue;
      end if;
      if (not pick.for_sale and coalesce(pick.special, '') not in ('precious', 'giant')) or pick.level > f.level then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'not open to you yet')); continue; end if;
      update farm_items set count = count - 1 where owner = me and item = 'seed.' || crop_id and count >= 1;
      if not found then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'no seeds left')); continue; end if;
      p := farm_start(p, pick, 0);
      p.planted_day := today;
      -- (stage 4c: a rare crop's golden rolled now, hidden till it's ripe: 1 in 100, or the 20th rare crop without one;
      -- the count moved here, where golden's decided (two rare crops growing at once keep the promise))
      gold_now := false;
      if plant_rare then
        -- (a dug rare seed's roll kept: used, not rolled again)
        select rare_held into gold_now from farm_farms where owner = me;
        if gold_now is not null then
          update farm_farms set rare_held = null where owner = me;
        else
          gold_now := farm_golden_roll() < 0.01 or (select rare_since_golden from farm_farms where owner = me) + 1 >= 20;
          update farm_farms set rare_since_golden = case when gold_now then 0 else rare_since_golden + 1 end where owner = me;
        end if;
      end if;
      update farm_plots set crop = p.crop, cycle = p.cycle, started = p.started, planted_day = p.planted_day, skip = 0, fed = 0,
        problems = p.problems, kinds = p.kinds, fixed = 0, tricks = 0, picked = 0, start_tier = p.start_tier, fast = false,
        rare = plant_rare, golden = plant_rare and gold_now where owner = me and plot = pl;
      perform farm_count(me, 'plant', 1, today);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', pick.id, 'rare', plant_rare));
      continue;
    end if;
    if p.crop is null then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nothing growing')); continue; end if;
    select * into c from farm_crops where id = p.crop;
    prog := farm_progress(p, c, at);
    secs := case when p.cycle > 0 and c.regrow > 0 then c.regrow else c.grow end;
    span := secs * coalesce((select k.time from farm_tiers k where k.tier = p.start_tier), 1)::double precision;
    select * into t from farm_tiers where tier = p.tier;
    if what = 'tend' then
      if prog >= 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'ripe: its care is settled')); continue; end if;
      n := 0;
      nt := 0;
      for i in 1 .. coalesce(array_length(p.problems, 1), 0) loop
        if p.problems[i] <= prog + 1e-9 and (p.fixed & (1 << (i - 1))) = 0 then
          p.fixed := p.fixed | (1 << (i - 1));
          n := n + 1;
          if (p.tricks & (1 << (i - 1))) = 0 then nt := nt + 1; end if;
        end if;
      end loop;
      if n = 0 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nothing to tend')); continue; end if;
      update farm_plots set fixed = p.fixed where owner = me and plot = pl;
      give := least(nt, greatest(30 - tend_used, 0));
      gained := gained + give;
      tend_used := tend_used + give;
      perform farm_count(me, 'tend', nt, today);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'fixed', n));
    elsif what = 'harvest' then
      if prog < 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'not ripe yet')); continue; end if;
      -- (one sum (stage 4a): the fruit × the soil, rounded, after care (farm_base, as a pick's), less what friends picked)
      n := farm_base(p, c);
      kept := greatest(0, n - p.picked);
      -- (luck: one roll a crop of half an hour or more, each chance × the soil's luck; picks are never lucky)
      lucky := false;
      if c.grow >= 1800 and c.special is distinct from 'giant' then -- (stage 4e: a giant's harvest is its own reward)
        roll := farm_luck_roll();
        for luck in select * from farm_mutations order by sort loop
          if roll < luck.chance * coalesce(t.luck, 1) then lucky := true; exit; end if;
          roll := roll - luck.chance * coalesce(t.luck, 1);
        end loop;
      end if;
      if not lucky then luck := null; end if;
      got_item := coalesce(case when c.special = 'giant' then c.base end, c.id) || case when p.rare then '~rare' else '' end; -- (stage 4c: a rare crop's fruit; 4e: a giant's, its base crop's)
      if luck.kind is not null then
        kept := kept * luck.qty; -- (Bountiful, Abundant: ×2, ×3 the fruit kept)
        if luck.price > 1 then got_item := got_item || '~' || luck.kind; end if; -- (Plump, Glowing: their own fruit)
        insert into farm_found (owner, crop, what, first_at, n) values (me, c.id, luck.kind, at, 1)
          on conflict on constraint farm_found_pkey do update set n = farm_found.n + 1;
      end if;
      if kept > 0 then perform farm_give(me, got_item, kept); end if;
      -- (stage 4d: a precious crop's harvests kept: its first one is a keepsake on the Crop book's shelf)
      keep_new := false;
      if c.special in ('precious', 'giant') then -- (stage 4e: a giant's too)
        insert into farm_found (owner, crop, what, first_at, n) values (me, c.id, c.special, at, 1)
          on conflict on constraint farm_found_pkey do update set n = farm_found.n + 1
          returning (farm_found.n = 1) into keep_new;
      end if;
      -- (stage 4c: a rare crop harvested; golden: 2 golden beans)
      if p.rare then
        update farm_farms set rare_harvests_since = case when p.golden then 0 else rare_harvests_since + 1 end where owner = me;
        insert into farm_found (owner, crop, what, first_at, n) values (me, c.id, 'rare', at, 1)
          on conflict on constraint farm_found_pkey do update set n = farm_found.n + 1;
        if p.golden then
          perform farm_give(me, 'bean.golden', 2);
          insert into farm_found (owner, crop, what, first_at, n) values (me, c.id, 'golden', at, 1)
            on conflict on constraint farm_found_pkey do update set n = farm_found.n + 1;
        end if;
      end if;
      got_xp := round(c.xp * coalesce(t.xp, 1), 2);
      gained := gained + got_xp;
      perform farm_count(me, 'harvest', 1, today);
      perform farm_count(me, 'kind:' || c.id, 1, null);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'fruit', kept, 'picked', p.picked,
        'lost', round(c.fruit * coalesce(t.crop, 1))::integer - n, 'xp', got_xp, 'luck', luck.kind, 'item', got_item,
        'rare', p.rare, 'golden', p.rare and p.golden, 'beans', case when p.rare and p.golden then 2 else 0 end,
        'keepsake', coalesce(keep_new, false)));
      if p.cycle + 1 < c.harvests then
        p := farm_start(p, c, p.cycle + 1);
        update farm_plots set cycle = p.cycle, started = p.started, skip = 0, fed = 0, problems = p.problems, kinds = p.kinds, fixed = 0, tricks = 0, picked = 0,
          start_tier = p.start_tier, fast = false, rare = false, golden = false where owner = me and plot = pl;
      else
        update farm_plots set crop = null, cycle = 0, started = null, planted_day = null, skip = 0, fed = 0, problems = '{}', kinds = '{}', fixed = 0, tricks = 0, picked = 0,
          fast = false, rare = false, golden = false where owner = me and plot = pl;
      end if;
    elsif what = 'dig' then
      -- (before it sprouts (the seed stage of its first crop): the seed back, and the day's planted count back)
      if p.cycle = 0 and prog < stage_at[2] then
        -- (stage 4c: a rare seed comes back rare; its golden roll undone (the promise kept: a golden one's count back to 19))
        perform farm_give(me, 'seed.' || c.id || case when p.rare then '~rare' else '' end, 1);
        if p.rare then update farm_farms set rare_held = p.golden where owner = me; end if; -- (its roll kept for the next)
        perform farm_count(me, 'plant', -1, p.planted_day);
        done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'seed', true));
      else
        done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'seed', false));
      end if;
      update farm_plots set crop = null, cycle = 0, started = null, planted_day = null, skip = 0, fed = 0, problems = '{}', kinds = '{}', fixed = 0, tricks = 0, picked = 0,
        fast = false, rare = false, golden = false where owner = me and plot = pl;
    elsif what = 'feed' then
      if prog >= 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'ripe already')); continue; end if;
      st := 0;
      for i in 1 .. 4 loop
        if prog >= stage_at[i] - 1e-9 then st := i - 1; end if;
      end loop;
      if (p.fed & (1 << st)) <> 0 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'fed this stage')); continue; end if;
      -- (the rest of the stage, at most 4 hours, rounded half up as grow.js; under a second left: nothing to skip)
      add := round(least(14400, (stage_at[st + 2] - prog) * span)::numeric)::integer;
      if add < 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nearly ripe')); continue; end if;
      update farm_items set count = count - 1 where owner = me and item = 'fertiliser' and count >= 1;
      if not found then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'no fertiliser left')); continue; end if;
      update farm_plots set skip = skip + add, fed = fed | (1 << st) where owner = me and plot = pl;
      perform farm_count(me, 'feed', 1, today);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'skip', add));
    elsif what = 'feed_fast' then
      -- (fast fertiliser (stage 4a): 4 hours off at once (or all that's left), any stage; the problems that would have come
      -- in the time it skips are fixed with it (no XP: a bag never costs fruit to problems unseen); 3 a day; not on a crop
      -- with under half an hour left)
      if prog >= 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'ripe already')); continue; end if;
      if (1 - prog) * span < 1800 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nearly ripe')); continue; end if;
      if fast_used >= 3 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'three today')); continue; end if;
      add := round(least(14400, (1 - prog) * span)::numeric)::integer;
      update farm_items set count = count - 1 where owner = me and item = 'fertiliser.fast' and count >= 1;
      if not found then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'no fast fertiliser left')); continue; end if;
      ahead := least(1, prog + add / span);
      n := 0;
      for i in 1 .. coalesce(array_length(p.problems, 1), 0) loop
        if p.problems[i] > prog + 1e-9 and p.problems[i] <= ahead + 1e-9 and (p.fixed & (1 << (i - 1))) = 0 then
          p.fixed := p.fixed | (1 << (i - 1));
          n := n + 1;
        end if;
      end loop;
      update farm_plots set skip = skip + add, fixed = p.fixed, fast = true where owner = me and plot = pl;
      fast_used := fast_used + 1;
      perform farm_count(me, 'feed_fast', 1, today);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'skip', add, 'fixed', n, 'left_today', 3 - fast_used));
    end if;
  end loop;
  if what = 'tend' then update farm_farms set tend_day = today, tend_xp = tend_used where owner = me; end if;
  -- (who picked or tricked a crop that's gone (harvested, dug): no longer needed)
  if what in ('harvest', 'dig') then
    delete from farm_picks k where k.owner = me
      and not exists (select 1 from farm_plots q where q.owner = me and q.plot = k.plot and q.started = k.started);
    delete from farm_tricked k where k.owner = me
      and not exists (select 1 from farm_plots q where q.owner = me and q.plot = k.plot and q.started = k.started);
  end if;
  reached := farm_add_xp(me, gained, req);
  -- (stage 4c: the collections this harvest made ready to claim: said on its card)
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('done', done, 'skipped', skipped, 'levels', reached,
    'completed', case when what = 'harvest' then to_jsonb(array(select x from unnest(farm_ready_collections(me)) x where not x = any(ready0))) else '[]'::jsonb end));
end $$;
revoke execute on function farm_act(integer[], text, text, text) from public, anon;
grant execute on function farm_act(integer[], text, text, text) to authenticated;

-- ----- Tricks: update 45's, never on a giant either -----
create or replace function farm_trick(friend_id uuid, plot_n integer, kind text, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  at timestamptz := farm_now();
  today date := farm_day();
  answered jsonb;
  mine farm_settings;
  p farm_plots;
  c farm_crops;
  prog double precision;
  len integer;
  b integer;
  tn integer := 0;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  perform farm_friend_ok(me, friend_id);
  if not exists (select 1 from farm_farms where owner = me) then raise exception 'Open your own farm first.'; end if;
  perform 1 from farm_farms where owner in (me, friend_id) order by owner for update;
  answered := farm_answered(me, req);
  if answered is not null then return answered; end if;
  if kind is null or kind not in ('weeds', 'bugs') then raise exception 'The farm can''t do that.'; end if;
  if not farm_real_friends(me, friend_id) then
    raise exception 'You can play tricks on a friend''s farm once you''ve been friends a day and you''ve both played your farms.';
  end if;
  select * into p from farm_plots where owner = friend_id and plot = plot_n for update;
  if not found or p.crop is null then raise exception 'Nothing''s growing there.'; end if;
  select * into c from farm_crops where id = p.crop;
  -- (stage 4d: no tricks on a precious crop: its beans are never put at risk by others)
  if c.special is not null then raise exception '% crops are only their owner''s: no tricks on them.', case when c.special = 'giant' then 'Giant' else 'Precious' end; end if;
  prog := farm_progress(p, c, at);
  if prog >= 0.5 then raise exception 'Tricks only on a crop in the first half of its growing.'; end if;
  for b in 0 .. 15 loop
    if (p.tricks & (1 << b)) <> 0 then tn := tn + 1; end if;
  end loop;
  if exists (select 1 from farm_tricked k where k.owner = friend_id and k.plot = plot_n and k.started = p.started and k.friend = me and k.kind = farm_trick.kind) then
    raise exception 'You''ve put a % on that crop already.', case when kind = 'weeds' then 'weed' else 'bug' end;
  end if;
  if tn >= 3 then raise exception 'That crop has had all the tricks it can take.'; end if;
  len := coalesce(array_length(p.problems, 1), 0);
  -- (it comes now: a hair before now, so it shows at once)
  update farm_plots set problems = problems || greatest(0, prog - 0.00001)::real,
    kinds = kinds || (case when kind = 'weeds' then 1 else 2 end)::smallint, tricks = tricks | (1 << len)
    where owner = friend_id and plot = plot_n;
  insert into farm_tricked (owner, plot, started, friend, kind, at) values (friend_id, plot_n, p.started, me, kind, at);
  insert into farm_log (owner, who, what, plot, crop, n, at) values (friend_id, me, 'trick', plot_n, c.id, 1, at);
  return farm_answer(me, req, farm_visit_json(me, friend_id) || jsonb_build_object('tricked', plot_n, 'kind', kind));
end $$;
revoke execute on function farm_trick(uuid, integer, text, text) from public, anon;
grant execute on function farm_trick(uuid, integer, text, text) to authenticated;

-- ----- Better soil: update 42's, never on the big bed -----
create or replace function farm_soil(req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  a jsonb;
  p farm_plots;
  t farm_tiers;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  select * into p from farm_plots where owner = me and plot < 24 order by tier, plot limit 1 for update; -- (stage 4e: never the big bed)
  if not found then raise exception 'Open your own farm first.'; end if;
  select * into t from farm_tiers where tier = p.tier + 1;
  if not found then raise exception 'Every plot has the best soil already.'; end if;
  if f.level < t.level then raise exception 'You can get % from level %.', t.name, t.level; end if;
  if t.beans > 0 then
    update farm_items set count = count - t.beans where owner = me and item = 'bean.golden' and count >= t.beans;
    if not found then raise exception '% needs % golden bean%.', t.name, t.beans, case when t.beans = 1 then '' else 's' end; end if;
  end if;
  perform farm_pay(me, 'gold', -t.price, t.name, req);
  update farm_plots set tier = t.tier where owner = me and plot = p.plot;
  perform farm_count(me, 'soil', 1, farm_day());
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('soil', jsonb_build_object('plot', p.plot, 'tier', t.tier)));
end $$;
revoke execute on function farm_soil(text) from public, anon;
grant execute on function farm_soil(text) to authenticated;

-- ----- Helping a friend: update 40's, the big bed too -----
create or replace function farm_help(friend_id uuid, plot_list integer[], req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  at timestamptz := farm_now();
  today date := farm_day();
  answered jsonb;
  p farm_plots;
  c farm_crops;
  prog double precision;
  pl integer;
  i integer;
  n integer;
  nt integer;
  fixed_all integer := 0;
  plain_all integer := 0; -- (fixed, not tricks: the XP and the count)
  xp_left integer;
  give integer := 0;
  done jsonb := '[]';
  skipped jsonb := '[]';
  reached jsonb;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  perform farm_friend_ok(me, friend_id);
  if not exists (select 1 from farm_farms where owner = me) then raise exception 'Open your own farm first.'; end if;
  -- (the locks, always in this order: your pace row (farm_pace_check), then both farms in one statement, the lower id
  -- first, then the plots: two friends acting on each other's farms at once never wait on each other forever)
  perform 1 from farm_farms where owner in (me, friend_id) order by owner for update;
  answered := farm_answered(me, req);
  if answered is not null then return answered; end if;
  if plot_list is null or cardinality(plot_list) = 0 or cardinality(plot_list) > 25 then raise exception 'Choose 1 to 25 plots.'; end if; -- (stage 4e: and the big bed)
  xp_left := greatest(0, 30 - coalesce((select sum(x.n) from farm_friend_day x where x.owner = me and x.day = today and x.what = 'help_xp'), 0));
  for pl in select x from unnest(plot_list) with ordinality u(x, o) group by x order by min(o) loop
    select * into p from farm_plots where owner = friend_id and plot = pl for update;
    if not found or p.crop is null then
      skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nothing growing'));
      continue;
    end if;
    select * into c from farm_crops where id = p.crop;
    prog := farm_progress(p, c, at);
    if prog >= 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'ripe: its care is settled')); continue; end if;
    n := 0;
    nt := 0;
    for i in 1 .. coalesce(array_length(p.problems, 1), 0) loop
      if p.problems[i] <= prog + 1e-9 and (p.fixed & (1 << (i - 1))) = 0 then
        p.fixed := p.fixed | (1 << (i - 1));
        n := n + 1;
        if (p.tricks & (1 << (i - 1))) = 0 then nt := nt + 1; end if;
      end if;
    end loop;
    if n = 0 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nothing to tend')); continue; end if;
    update farm_plots set fixed = p.fixed where owner = friend_id and plot = pl;
    fixed_all := fixed_all + n;
    plain_all := plain_all + nt;
    done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'fixed', n));
  end loop;
  if fixed_all > 0 then
    give := least(plain_all, xp_left);
    perform farm_friend_count(me, friend_id, 'help_xp', give);
    perform farm_count(me, 'help', plain_all, today);
    insert into farm_log (owner, who, what, n, at) values (friend_id, me, 'help', fixed_all, at);
  end if;
  reached := farm_add_xp(me, give, req);
  return farm_answer(me, req, farm_visit_json(me, friend_id) || jsonb_build_object('done', done, 'skipped', skipped,
    'xp', give, 'levels', reached, 'me', jsonb_build_object('level', (select level from farm_farms where owner = me),
      'xp', (select xp from farm_farms where owner = me))));
end $$;
revoke execute on function farm_help(uuid, integer[], text) from public, anon;
grant execute on function farm_help(uuid, integer[], text) to authenticated;

-- =====================================================================
-- The Farm: no daily limits, weeds and bugs for tricks (update 47: docs/design/GARDEN_FARM_PRD.md, stage L).
-- =====================================================================
-- ----- The items' names: update 42's and the weeds and bugs (`not valid`: as 42's) -----
alter table farm_items drop constraint if exists farm_items_item_check;
alter table farm_items add constraint farm_items_item_check
  check (item ~ '^((veg|fruit|flower)\.[a-z_]{1,30}(~rare)?(~plump|~glowing)?|seed\.(veg|fruit|flower)\.[a-z_]{1,30}(~rare)?|fertiliser(\.fast)?|bean\.golden|trick\.(weed|bug))$') not valid;

-- ----- A weed's or a bug's price by level; a trick's kind in the log -----
alter table farm_levels add column if not exists trick integer check (trick >= 0);
-- (the numbers model's rows for update 47: node tools/farm-economy.mjs --sql47; don't edit by hand)
update farm_levels set trick = v.trick from (values
  (1, 300),
  (2, 300),
  (3, 300),
  (4, 300),
  (5, 300),
  (6, 300),
  (7, 300),
  (8, 300),
  (9, 300),
  (10, 300),
  (11, 390),
  (12, 390),
  (13, 390),
  (14, 390),
  (15, 390),
  (16, 390),
  (17, 390),
  (18, 390),
  (19, 390),
  (20, 390),
  (21, 390),
  (22, 390),
  (23, 390),
  (24, 390),
  (25, 390),
  (26, 480),
  (27, 480),
  (28, 480),
  (29, 480),
  (30, 480),
  (31, 480),
  (32, 480),
  (33, 480),
  (34, 480),
  (35, 480),
  (36, 480),
  (37, 480),
  (38, 480),
  (39, 480),
  (40, 480),
  (41, 570),
  (42, 570),
  (43, 570),
  (44, 570),
  (45, 570),
  (46, 570),
  (47, 570),
  (48, 570),
  (49, 570),
  (50, 570),
  (51, 570),
  (52, 570),
  (53, 570),
  (54, 570),
  (55, 570),
  (56, 660),
  (57, 660),
  (58, 660),
  (59, 660),
  (60, 660),
  (61, 660),
  (62, 660),
  (63, 660),
  (64, 660),
  (65, 660),
  (66, 660),
  (67, 660),
  (68, 660),
  (69, 660),
  (70, 660),
  (71, 750),
  (72, 750),
  (73, 750),
  (74, 750),
  (75, 750),
  (76, 750),
  (77, 750),
  (78, 750),
  (79, 750),
  (80, 750),
  (81, 750),
  (82, 750),
  (83, 750),
  (84, 750),
  (85, 750),
  (86, 840),
  (87, 840),
  (88, 840),
  (89, 840),
  (90, 840),
  (91, 840),
  (92, 840),
  (93, 840),
  (94, 840),
  (95, 840),
  (96, 840),
  (97, 840),
  (98, 840),
  (99, 840),
  (100, 840)
) v (level, trick) where farm_levels.level = v.level;
-- (end of the numbers model's rows for update 47)
alter table farm_log add column if not exists kind text check (kind in ('weeds', 'bugs'));

-- ----- Helpers (not called by the page) -----
-- (you have a real friend: friends a day, both played (farm_real_friends), not blocked)
create or replace function farm_any_real_friend(me uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from friendships fr
    where fr.status = 'accepted' and (fr.requester = me or fr.addressee = me)
      and not is_blocked_between(me, case when fr.requester = me then fr.addressee else fr.requester end)
      and farm_real_friends(me, case when fr.requester = me then fr.addressee else fr.requester end))
$$;
revoke execute on function farm_any_real_friend(uuid) from public, anon, authenticated;

-- ----- Your farm, as the page sees it: update 44's, and whether the Shop sells tricks -----
create or replace function farm_json(me uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  f farm_farms;
  at timestamptz := farm_now();
  today date := farm_day();
  days date[];
  t farm_main_tasks;
begin
  select * into f from farm_farms where owner = me;
  select array_agg(d::date order by d) into days from generate_series(greatest(f.made_day, today - 6), today, interval '1 day') d;
  select * into t from farm_main_tasks where n = f.main;
  return jsonb_build_object(
    'now', at, 'day', today,
    'farm', jsonb_build_object('level', f.level, 'xp', f.xp, 'plots', f.plots, 'main', f.main, 'made_day', f.made_day,
      'room', floor(farm_room(f) * 100) / 100, 'room_day', (select room from farm_levels where level = f.level)),
    'wallet', coalesce((select jsonb_object_agg(money, balance) from farm_wallet where owner = me), '{}'),
    'items', coalesce((select jsonb_object_agg(item, count) from farm_items where owner = me and count > 0), '{}'),
    'plots', coalesce((select jsonb_agg(farm_plot_json(p, at) order by p.plot) from farm_plots p where p.owner = me), '[]'),
    'gifts', coalesce((select jsonb_agg(jsonb_build_object('day', d, 'gift', farm_gift_of(d)) order by d) from unnest(days) d
      where not exists (select 1 from farm_claims c where c.owner = me and c.what = 'gift:' || to_char(d, 'YYYY-MM-DD'))), '[]'),
    'tasks', coalesce((select jsonb_agg(jsonb_build_object('day', d, 'n', k.n, 'what', k.what, 'target', k.target,
      'done', farm_done_since(me, k.what, d)) order by d, k.n) from unnest(days) d, farm_tasks_of(d) k
      where not exists (select 1 from farm_claims c where c.owner = me and c.what = 'task:' || to_char(d, 'YYYY-MM-DD') || ':' || k.n)), '[]'),
    'main', case when t.n is null then null else to_jsonb(t) || jsonb_build_object('done', farm_main_progress(me, t)) end,
    'settings', farm_settings_json(me),
    'dogs', coalesce((select jsonb_agg(d.dog order by d.dog) from farm_dogs d where d.owner = me), '[]'),
    'guarded', farm_dog_guards(me),
    'dog_food', (select dog_food from farm_levels where level = f.level),
    'tricks_open', farm_any_real_friend(me), -- (stage L: the Shop's Tricks part opens with a real friend)
    'picked', coalesce((select jsonb_object_agg(q.plot, q.picked) from farm_plots q where q.owner = me and q.picked > 0), '{}'),
    'invited_by', farm_invited_by(me),
    'welcome', farm_welcome_waiting(me),
    -- (stage 4c: the rare seed gifts waiting (each gems day's, 4 weeks; none from before update 44), their crop at your level)
    'rare_gifts', coalesce((select jsonb_agg(jsonb_build_object('day', d::date, 'crop', farm_rare_crop(d::date, f.level), 'bean', f.level >= 40) order by d)
      from generate_series(greatest(f.made_day, coalesce(f.rare_from, f.made_day), today - 27), today, interval '1 day') d
      where farm_gift_of(d::date) = 'gems' and not exists (select 1 from farm_claims c where c.owner = me and c.what = 'rare:' || to_char(d, 'YYYY-MM-DD'))), '[]'),
    'counts', coalesce((select jsonb_object_agg(day, w) from (select day, jsonb_object_agg(what, n) w from farm_counts
      where owner = me and day >= today - 6 group by day) x), '{}'));
end $$;
revoke execute on function farm_json(uuid) from public, anon, authenticated;

-- ----- A friend's farm, as you see it: update 40's, without the day's helping XP left (no cap) -----
create or replace function farm_visit_json(me uuid, them uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  f farm_farms;
  s farm_settings := farm_settings_of(them);
  at timestamptz := farm_now();
  today date := farm_day();
  open_ boolean;
begin
  select * into f from farm_farms where owner = them;
  open_ := farm_real_friends(me, them);
  return jsonb_build_object(
    'now', at, 'day', today,
    'friend', jsonb_build_object('id', them, 'name', farm_name(them), 'level', f.level, 'plots', f.plots,
      'home', (select w.id from worlds w where w.owner = them order by w.created_at, w.id limit 1),
      'guarded', farm_dog_guards(them), 'tricks_ok', farm_tricks_ok(me, them)),
    'plots', coalesce((select jsonb_agg(farm_plot_json(p, at) || case when p.crop is null then '{}'::jsonb else jsonb_build_object('pick',
        jsonb_build_object('can', open_ and farm_plot_pickable(me, p, at),
          'mine', exists (select 1 from farm_picks k where k.owner = p.owner and k.plot = p.plot and k.started = p.started and k.friend = me and k.n > 0),
          'spotted', exists (select 1 from farm_picks k where k.owner = p.owner and k.plot = p.plot and k.started = p.started and k.friend = me and k.n = 0))) end order by p.plot) from farm_plots p where p.owner = them), '[]'),
    'thanked', exists (select 1 from farm_friend_day where owner = me and friend = them and day = today and what = 'thanks'),
    'real', farm_real_friends(me, them));
end $$;
revoke execute on function farm_visit_json(uuid, uuid) from public, anon, authenticated;

-- ----- Buying: update 46's, and weeds and bugs -----
create or replace function farm_buy(crop_id text, n integer, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  c farm_crops;
  a jsonb;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  if crop_id = 'fertiliser.fast' then
    if n is null or n < 1 or n > 99 then raise exception 'Buy 1 to 99 bags at a time.'; end if;
    perform farm_pay(me, 'gems', -(5 * n), 'Fast fertiliser', req);
    perform farm_give(me, 'fertiliser.fast', n);
    perform farm_count(me, 'buy_gems', n, farm_day()); -- (not 'buy': no task is done by spending gems)
    return farm_answer(me, req, farm_json(me));
  end if;
  -- (stage L: a weed or a bug for tricks: farm gold by your level (the levels' trick), only once you have a real friend;
  -- never a task's count (not "buy": the main task "Buy 5 seeds"))
  if crop_id in ('trick.weed', 'trick.bug') then
    if n is null or n < 1 or n > 99 then raise exception 'Buy 1 to 99 at a time.'; end if;
    if not farm_any_real_friend(me) then
      raise exception 'Tricks open once you''ve been friends a day with someone who plays their farm.';
    end if;
    perform farm_pay(me, 'gold', -((select l.trick from farm_levels l where l.level = f.level) * n), case when crop_id = 'trick.weed' then 'Weeds' else 'Bugs' end, req);
    perform farm_give(me, crop_id, n);
    return farm_answer(me, req, farm_json(me));
  end if;
  select * into c from farm_crops where id = crop_id;
  -- (stage 4d: a precious seed: golden beans, never gold or gems)
  if found and c.special = 'precious' then
    if c.level > f.level then raise exception 'You can buy % seeds from level %.', coalesce(c.one, c.name), c.level; end if;
    if n is null or n < 1 or n > 99 then raise exception 'Buy 1 to 99 seeds at a time.'; end if;
    update farm_items set count = count - c.beans * n where owner = me and item = 'bean.golden' and count >= c.beans * n;
    if not found then raise exception 'Not enough golden beans.'; end if;
    perform farm_give(me, 'seed.' || c.id, n);
    perform farm_count(me, 'buy', n, farm_day());
    return farm_answer(me, req, farm_json(me));
  end if;
  -- (stage 4e: a giant's seed: farm gold, one held at a time, only with the big bed)
  if found and c.special = 'giant' then
    if f.bigbed is null then raise exception 'Giant seeds grow on the big bed: get it in the Shop first.'; end if;
    if c.level > f.level then raise exception 'You can buy % seeds from level %.', c.name, c.level; end if;
    if n is distinct from 1 then raise exception 'Giant seeds: one at a time.'; end if;
    if coalesce((select x.count from farm_items x where x.owner = me and x.item = 'seed.' || c.id), 0) >= 1 then
      raise exception 'You have a % seed already: plant it on the big bed.', lower(c.name);
    end if;
    perform farm_pay(me, 'gold', -c.seed, 'Giant seeds', req);
    perform farm_give(me, 'seed.' || c.id, 1);
    perform farm_count(me, 'buy', 1, farm_day());
    return farm_answer(me, req, farm_json(me));
  end if;
  if not found or not c.for_sale then raise exception 'Those seeds aren''t for sale.'; end if;
  if c.level > f.level then raise exception 'You can buy % seeds from level %.', c.name, c.level; end if;
  if n is null or n < 1 or n > 99 then raise exception 'Buy 1 to 99 seeds at a time.'; end if;
  perform farm_pay(me, 'gold', -(c.seed * n), 'Seeds', req);
  perform farm_give(me, 'seed.' || c.id, n);
  perform farm_count(me, 'buy', n, farm_day());
  return farm_answer(me, req, farm_json(me));
end $$;
revoke execute on function farm_buy(text, integer, text) from public, anon;
grant execute on function farm_buy(text, integer, text) to authenticated;

-- ----- Acting on your plots: update 46's: fast fertiliser and tending without their daily limits -----
create or replace function farm_act(plot_list integer[], what text, crop_id text, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  p farm_plots;
  c farm_crops;
  pick farm_crops;
  answered jsonb;
  skipped jsonb := '[]';
  done jsonb := '[]';
  stage_at double precision[] := array[0, 0.1, 0.3, 0.6, 1];
  at timestamptz := farm_now();
  today date := farm_day();
  gained numeric := 0;
  tend_used integer; -- (tending's XP given today)
  give integer;
  reached jsonb;
  prog double precision;
  secs integer;
  st integer;
  n integer;
  i integer;
  kept integer;
  nt integer; -- (of those fixed, not friends' tricks: the XP and the count)
  add integer;
  pl integer;
  span double precision; -- (this crop's growing seconds, × its start soil's time)
  t farm_tiers; -- (the plot's soil)
  luck farm_mutations;
  roll double precision;
  lucky boolean;
  got_item text; -- (the fruit's item: plain, Plump or Glowing)
  got_xp numeric;
  ahead double precision;
  plant_rare boolean := false; -- (stage 4c: a rare seed planted)
  gold_now boolean := false;
  ready0 integer[]; -- (the collections ready to claim before a harvest)
  keep_new boolean; -- (stage 4d: a precious crop's first harvest: a keepsake, said in the harvest's card)
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  answered := farm_answered(me, req);
  if answered is not null then return answered; end if;
  if what is null or what not in ('plant', 'tend', 'harvest', 'dig', 'feed', 'feed_fast') then raise exception 'The farm can''t do that.'; end if;
  -- (stage 4e: 24 plots and the big bed)
  if plot_list is null or cardinality(plot_list) = 0 or cardinality(plot_list) > 25 then raise exception 'Choose 1 to 25 plots.'; end if;
  -- (fast fertiliser: one crop at a time, never a row of them by dragging)
  if what = 'feed_fast' and cardinality(plot_list) > 1 then raise exception 'Fast fertiliser goes on one crop at a time.'; end if;
  if what = 'plant' then
    -- (stage 4c: crop_id can be a rare seed's (veg.potato~rare); a rare seed only of a crop that crops once)
    select * into pick from farm_crops where id = split_part(coalesce(crop_id, ''), '~', 1);
    if not found or (crop_id like '%~%' and crop_id <> pick.id || '~rare') then raise exception 'There are no seeds like that.'; end if;
    plant_rare := crop_id = pick.id || '~rare';
    if plant_rare and pick.harvests > 1 then raise exception 'Rare seeds are for crops that crop once.'; end if;
    if plant_rare and pick.special is not null then raise exception 'There are no seeds like that.'; end if;
  end if;
  if what = 'harvest' then ready0 := farm_ready_collections(me); end if;
  tend_used := case when f.tend_day = today then f.tend_xp else 0 end;
  for pl in select x from unnest(plot_list) with ordinality u(x, o) group by x order by min(o) loop
    select * into p from farm_plots where owner = me and plot = pl for update;
    if not found then
      skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', case when pl between 0 and 23 or pl = 100 then 'not yours yet' else 'no such plot' end));
      continue;
    end if;
    if what = 'plant' then
      if p.crop is not null then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'already planted')); continue; end if;
      -- (stage 4d: precious seeds aren't for sale (bought with beans) but are planted as any)
      -- (stage 4e: the big bed (plot 100) grows giants only, and giants only grow there)
      if (pl = 100) <> (coalesce(pick.special, '') = 'giant') then
        skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', case when pl = 100 then 'the big bed grows giants' else 'giants grow on the big bed' end));
        continue;
      end if;
      if (not pick.for_sale and coalesce(pick.special, '') not in ('precious', 'giant')) or pick.level > f.level then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'not open to you yet')); continue; end if;
      update farm_items set count = count - 1 where owner = me and item = 'seed.' || crop_id and count >= 1;
      if not found then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'no seeds left')); continue; end if;
      p := farm_start(p, pick, 0);
      p.planted_day := today;
      -- (stage 4c: a rare crop's golden rolled now, hidden till it's ripe: 1 in 100, or the 20th rare crop without one;
      -- the count moved here, where golden's decided (two rare crops growing at once keep the promise))
      gold_now := false;
      if plant_rare then
        -- (a dug rare seed's roll kept: used, not rolled again)
        select rare_held into gold_now from farm_farms where owner = me;
        if gold_now is not null then
          update farm_farms set rare_held = null where owner = me;
        else
          gold_now := farm_golden_roll() < 0.01 or (select rare_since_golden from farm_farms where owner = me) + 1 >= 20;
          update farm_farms set rare_since_golden = case when gold_now then 0 else rare_since_golden + 1 end where owner = me;
        end if;
      end if;
      update farm_plots set crop = p.crop, cycle = p.cycle, started = p.started, planted_day = p.planted_day, skip = 0, fed = 0,
        problems = p.problems, kinds = p.kinds, fixed = 0, tricks = 0, picked = 0, start_tier = p.start_tier, fast = false,
        rare = plant_rare, golden = plant_rare and gold_now where owner = me and plot = pl;
      perform farm_count(me, 'plant', 1, today);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', pick.id, 'rare', plant_rare));
      continue;
    end if;
    if p.crop is null then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nothing growing')); continue; end if;
    select * into c from farm_crops where id = p.crop;
    prog := farm_progress(p, c, at);
    secs := case when p.cycle > 0 and c.regrow > 0 then c.regrow else c.grow end;
    span := secs * coalesce((select k.time from farm_tiers k where k.tier = p.start_tier), 1)::double precision;
    select * into t from farm_tiers where tier = p.tier;
    if what = 'tend' then
      if prog >= 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'ripe: its care is settled')); continue; end if;
      n := 0;
      nt := 0;
      for i in 1 .. coalesce(array_length(p.problems, 1), 0) loop
        if p.problems[i] <= prog + 1e-9 and (p.fixed & (1 << (i - 1))) = 0 then
          p.fixed := p.fixed | (1 << (i - 1));
          n := n + 1;
          if (p.tricks & (1 << (i - 1))) = 0 then nt := nt + 1; end if;
        end if;
      end loop;
      if n = 0 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nothing to tend')); continue; end if;
      update farm_plots set fixed = p.fixed where owner = me and plot = pl;
      give := nt; -- (stage L: 1 XP for each natural problem, no daily cap)
      gained := gained + give;
      tend_used := tend_used + give;
      perform farm_count(me, 'tend', nt, today);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'fixed', n));
    elsif what = 'harvest' then
      if prog < 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'not ripe yet')); continue; end if;
      -- (one sum (stage 4a): the fruit × the soil, rounded, after care (farm_base, as a pick's), less what friends picked)
      n := farm_base(p, c);
      kept := greatest(0, n - p.picked);
      -- (luck: one roll a crop of half an hour or more, each chance × the soil's luck; picks are never lucky)
      lucky := false;
      if c.grow >= 1800 and c.special is distinct from 'giant' then -- (stage 4e: a giant's harvest is its own reward)
        roll := farm_luck_roll();
        for luck in select * from farm_mutations order by sort loop
          if roll < luck.chance * coalesce(t.luck, 1) then lucky := true; exit; end if;
          roll := roll - luck.chance * coalesce(t.luck, 1);
        end loop;
      end if;
      if not lucky then luck := null; end if;
      got_item := coalesce(case when c.special = 'giant' then c.base end, c.id) || case when p.rare then '~rare' else '' end; -- (stage 4c: a rare crop's fruit; 4e: a giant's, its base crop's)
      if luck.kind is not null then
        kept := kept * luck.qty; -- (Bountiful, Abundant: ×2, ×3 the fruit kept)
        if luck.price > 1 then got_item := got_item || '~' || luck.kind; end if; -- (Plump, Glowing: their own fruit)
        insert into farm_found (owner, crop, what, first_at, n) values (me, c.id, luck.kind, at, 1)
          on conflict on constraint farm_found_pkey do update set n = farm_found.n + 1;
      end if;
      if kept > 0 then perform farm_give(me, got_item, kept); end if;
      -- (stage 4d: a precious crop's harvests kept: its first one is a keepsake on the Crop book's shelf)
      keep_new := false;
      if c.special in ('precious', 'giant') then -- (stage 4e: a giant's too)
        insert into farm_found (owner, crop, what, first_at, n) values (me, c.id, c.special, at, 1)
          on conflict on constraint farm_found_pkey do update set n = farm_found.n + 1
          returning (farm_found.n = 1) into keep_new;
      end if;
      -- (stage 4c: a rare crop harvested; golden: 2 golden beans)
      if p.rare then
        update farm_farms set rare_harvests_since = case when p.golden then 0 else rare_harvests_since + 1 end where owner = me;
        insert into farm_found (owner, crop, what, first_at, n) values (me, c.id, 'rare', at, 1)
          on conflict on constraint farm_found_pkey do update set n = farm_found.n + 1;
        if p.golden then
          perform farm_give(me, 'bean.golden', 2);
          insert into farm_found (owner, crop, what, first_at, n) values (me, c.id, 'golden', at, 1)
            on conflict on constraint farm_found_pkey do update set n = farm_found.n + 1;
        end if;
      end if;
      got_xp := round(c.xp * coalesce(t.xp, 1), 2);
      gained := gained + got_xp;
      perform farm_count(me, 'harvest', 1, today);
      perform farm_count(me, 'kind:' || c.id, 1, null);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'fruit', kept, 'picked', p.picked,
        'lost', round(c.fruit * coalesce(t.crop, 1))::integer - n, 'xp', got_xp, 'luck', luck.kind, 'item', got_item,
        'rare', p.rare, 'golden', p.rare and p.golden, 'beans', case when p.rare and p.golden then 2 else 0 end,
        'keepsake', coalesce(keep_new, false)));
      if p.cycle + 1 < c.harvests then
        p := farm_start(p, c, p.cycle + 1);
        update farm_plots set cycle = p.cycle, started = p.started, skip = 0, fed = 0, problems = p.problems, kinds = p.kinds, fixed = 0, tricks = 0, picked = 0,
          start_tier = p.start_tier, fast = false, rare = false, golden = false where owner = me and plot = pl;
      else
        update farm_plots set crop = null, cycle = 0, started = null, planted_day = null, skip = 0, fed = 0, problems = '{}', kinds = '{}', fixed = 0, tricks = 0, picked = 0,
          fast = false, rare = false, golden = false where owner = me and plot = pl;
      end if;
    elsif what = 'dig' then
      -- (before it sprouts (the seed stage of its first crop): the seed back, and the day's planted count back)
      if p.cycle = 0 and prog < stage_at[2] then
        -- (stage 4c: a rare seed comes back rare; its golden roll undone (the promise kept: a golden one's count back to 19))
        perform farm_give(me, 'seed.' || c.id || case when p.rare then '~rare' else '' end, 1);
        if p.rare then update farm_farms set rare_held = p.golden where owner = me; end if; -- (its roll kept for the next)
        perform farm_count(me, 'plant', -1, p.planted_day);
        done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'seed', true));
      else
        done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'seed', false));
      end if;
      update farm_plots set crop = null, cycle = 0, started = null, planted_day = null, skip = 0, fed = 0, problems = '{}', kinds = '{}', fixed = 0, tricks = 0, picked = 0,
        fast = false, rare = false, golden = false where owner = me and plot = pl;
    elsif what = 'feed' then
      if prog >= 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'ripe already')); continue; end if;
      st := 0;
      for i in 1 .. 4 loop
        if prog >= stage_at[i] - 1e-9 then st := i - 1; end if;
      end loop;
      if (p.fed & (1 << st)) <> 0 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'fed this stage')); continue; end if;
      -- (the rest of the stage, at most 4 hours, rounded half up as grow.js; under a second left: nothing to skip)
      add := round(least(14400, (stage_at[st + 2] - prog) * span)::numeric)::integer;
      if add < 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nearly ripe')); continue; end if;
      update farm_items set count = count - 1 where owner = me and item = 'fertiliser' and count >= 1;
      if not found then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'no fertiliser left')); continue; end if;
      update farm_plots set skip = skip + add, fed = fed | (1 << st) where owner = me and plot = pl;
      perform farm_count(me, 'feed', 1, today);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'skip', add));
    elsif what = 'feed_fast' then
      -- (fast fertiliser (stage 4a): 4 hours off at once (or all that's left), any stage; the problems that would have come
      -- in the time it skips are fixed with it (no XP: a bag never costs fruit to problems unseen); not on a crop with
      -- under half an hour left; stage L: as many bags as you have, no daily count)
      if prog >= 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'ripe already')); continue; end if;
      if (1 - prog) * span < 1800 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nearly ripe')); continue; end if;
      add := round(least(14400, (1 - prog) * span)::numeric)::integer;
      update farm_items set count = count - 1 where owner = me and item = 'fertiliser.fast' and count >= 1;
      if not found then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'no fast fertiliser left')); continue; end if;
      ahead := least(1, prog + add / span);
      n := 0;
      for i in 1 .. coalesce(array_length(p.problems, 1), 0) loop
        if p.problems[i] > prog + 1e-9 and p.problems[i] <= ahead + 1e-9 and (p.fixed & (1 << (i - 1))) = 0 then
          p.fixed := p.fixed | (1 << (i - 1));
          n := n + 1;
        end if;
      end loop;
      update farm_plots set skip = skip + add, fixed = p.fixed, fast = true where owner = me and plot = pl;
      perform farm_count(me, 'feed_fast', 1, today);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'skip', add, 'fixed', n));
    end if;
  end loop;
  if what = 'tend' then update farm_farms set tend_day = today, tend_xp = tend_used where owner = me; end if;
  -- (who picked or tricked a crop that's gone (harvested, dug): no longer needed)
  if what in ('harvest', 'dig') then
    delete from farm_picks k where k.owner = me
      and not exists (select 1 from farm_plots q where q.owner = me and q.plot = k.plot and q.started = k.started);
    delete from farm_tricked k where k.owner = me
      and not exists (select 1 from farm_plots q where q.owner = me and q.plot = k.plot and q.started = k.started);
  end if;
  reached := farm_add_xp(me, gained, req);
  -- (stage 4c: the collections this harvest made ready to claim: said on its card)
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('done', done, 'skipped', skipped, 'levels', reached,
    'completed', case when what = 'harvest' then to_jsonb(array(select x from unnest(farm_ready_collections(me)) x where not x = any(ready0))) else '[]'::jsonb end));
end $$;
revoke execute on function farm_act(integer[], text, text, text) from public, anon;
grant execute on function farm_act(integer[], text, text, text) to authenticated;

-- ----- A trick: update 46's, one from your bag, crops of half an hour or more, its kind in the log -----
create or replace function farm_trick(friend_id uuid, plot_n integer, kind text, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  at timestamptz := farm_now();
  today date := farm_day();
  answered jsonb;
  mine farm_settings;
  p farm_plots;
  c farm_crops;
  prog double precision;
  len integer;
  b integer;
  tn integer := 0;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  perform farm_friend_ok(me, friend_id);
  if not exists (select 1 from farm_farms where owner = me) then raise exception 'Open your own farm first.'; end if;
  perform 1 from farm_farms where owner in (me, friend_id) order by owner for update;
  answered := farm_answered(me, req);
  if answered is not null then return answered; end if;
  if kind is null or kind not in ('weeds', 'bugs') then raise exception 'The farm can''t do that.'; end if;
  if not farm_real_friends(me, friend_id) then
    raise exception 'You can play tricks on a friend''s farm once you''ve been friends a day and you''ve both played your farms.';
  end if;
  select * into p from farm_plots where owner = friend_id and plot = plot_n for update;
  if not found or p.crop is null then raise exception 'Nothing''s growing there.'; end if;
  select * into c from farm_crops where id = p.crop;
  -- (stage 4d: no tricks on a precious crop: its beans are never put at risk by others)
  if c.special is not null then raise exception '% crops are only their owner''s: no tricks on them.', case when c.special = 'giant' then 'Giant' else 'Precious' end; end if;
  prog := farm_progress(p, c, at);
  if prog >= 0.5 then raise exception 'Tricks only on a crop in the first half of its growing.'; end if;
  for b in 0 .. 15 loop
    if (p.tricks & (1 << b)) <> 0 then tn := tn + 1; end if;
  end loop;
  if exists (select 1 from farm_tricked k where k.owner = friend_id and k.plot = plot_n and k.started = p.started and k.friend = me and k.kind = farm_trick.kind) then
    raise exception 'You''ve put a % on that crop already.', case when kind = 'weeds' then 'weed' else 'bug' end;
  end if;
  if tn >= 3 then raise exception 'That crop has had all the tricks it can take.'; end if;
  -- (stage L: only on crops growing half an hour or more (as natural problems); then one from your bag, last of all)
  if c.grow < 1800 then raise exception 'Tricks only on crops that grow for half an hour or more.'; end if;
  update farm_items set count = count - 1 where owner = me and item = case when farm_trick.kind = 'weeds' then 'trick.weed' else 'trick.bug' end and count >= 1;
  if not found then raise exception 'You have no %.', farm_trick.kind; end if;
  len := coalesce(array_length(p.problems, 1), 0);
  -- (it comes now: a hair before now, so it shows at once)
  update farm_plots set problems = problems || greatest(0, prog - 0.00001)::real,
    kinds = kinds || (case when kind = 'weeds' then 1 else 2 end)::smallint, tricks = tricks | (1 << len)
    where owner = friend_id and plot = plot_n;
  insert into farm_tricked (owner, plot, started, friend, kind, at) values (friend_id, plot_n, p.started, me, kind, at);
  insert into farm_log (owner, who, what, plot, crop, n, at, kind) values (friend_id, me, 'trick', plot_n, c.id, 1, at, farm_trick.kind);
  -- (stage L: your bag's counts with the answer, as farm_pick's)
  return farm_answer(me, req, farm_visit_json(me, friend_id) || jsonb_build_object('tricked', plot_n, 'kind', farm_trick.kind,
    'me', jsonb_build_object('items', coalesce((select jsonb_object_agg(item, count) from farm_items where owner = me and count > 0), '{}'))));
end $$;
revoke execute on function farm_trick(uuid, integer, text, text) from public, anon;
grant execute on function farm_trick(uuid, integer, text, text) to authenticated;

-- ----- Helping a friend: update 46's, without the day's XP cap -----
create or replace function farm_help(friend_id uuid, plot_list integer[], req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  at timestamptz := farm_now();
  today date := farm_day();
  answered jsonb;
  p farm_plots;
  c farm_crops;
  prog double precision;
  pl integer;
  i integer;
  n integer;
  nt integer;
  fixed_all integer := 0;
  plain_all integer := 0; -- (fixed, not tricks: the XP and the count)
  give integer := 0;
  done jsonb := '[]';
  skipped jsonb := '[]';
  reached jsonb;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  perform farm_friend_ok(me, friend_id);
  if not exists (select 1 from farm_farms where owner = me) then raise exception 'Open your own farm first.'; end if;
  -- (the locks, always in this order: your pace row (farm_pace_check), then both farms in one statement, the lower id
  -- first, then the plots: two friends acting on each other's farms at once never wait on each other forever)
  perform 1 from farm_farms where owner in (me, friend_id) order by owner for update;
  answered := farm_answered(me, req);
  if answered is not null then return answered; end if;
  if plot_list is null or cardinality(plot_list) = 0 or cardinality(plot_list) > 25 then raise exception 'Choose 1 to 25 plots.'; end if; -- (stage 4e: and the big bed)
  for pl in select x from unnest(plot_list) with ordinality u(x, o) group by x order by min(o) loop
    select * into p from farm_plots where owner = friend_id and plot = pl for update;
    if not found or p.crop is null then
      skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nothing growing'));
      continue;
    end if;
    select * into c from farm_crops where id = p.crop;
    prog := farm_progress(p, c, at);
    if prog >= 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'ripe: its care is settled')); continue; end if;
    n := 0;
    nt := 0;
    for i in 1 .. coalesce(array_length(p.problems, 1), 0) loop
      if p.problems[i] <= prog + 1e-9 and (p.fixed & (1 << (i - 1))) = 0 then
        p.fixed := p.fixed | (1 << (i - 1));
        n := n + 1;
        if (p.tricks & (1 << (i - 1))) = 0 then nt := nt + 1; end if;
      end if;
    end loop;
    if n = 0 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nothing to tend')); continue; end if;
    update farm_plots set fixed = p.fixed where owner = friend_id and plot = pl;
    fixed_all := fixed_all + n;
    plain_all := plain_all + nt;
    done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'fixed', n));
  end loop;
  if fixed_all > 0 then
    give := plain_all; -- (stage L: 1 XP for each natural problem, no daily cap)
    perform farm_friend_count(me, friend_id, 'help_xp', give);
    perform farm_count(me, 'help', plain_all, today);
    insert into farm_log (owner, who, what, n, at) values (friend_id, me, 'help', fixed_all, at);
  end if;
  reached := farm_add_xp(me, give, req);
  return farm_answer(me, req, farm_visit_json(me, friend_id) || jsonb_build_object('done', done, 'skipped', skipped,
    'xp', give, 'levels', reached, 'me', jsonb_build_object('level', (select level from farm_farms where owner = me),
      'xp', (select xp from farm_farms where owner = me))));
end $$;
revoke execute on function farm_help(uuid, integer[], text) from public, anon;
grant execute on function farm_help(uuid, integer[], text) to authenticated;

-- ----- Your farm's log: update 39's, with a trick's kind -----
create or replace function farm_log_read() returns jsonb
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  return coalesce((select jsonb_agg(jsonb_build_object('who', l.who, 'name', farm_name(l.who), 'what', l.what, 'plot', l.plot,
      'crop', l.crop, 'n', l.n, 'at', l.at, 'kind', l.kind,
      'can_thank', l.what = 'help' and are_friends(me, l.who) and not is_restricted(me)
        and not exists (select 1 from farm_friend_day d where d.owner = me and d.friend = l.who and d.day = farm_day() and d.what = 'thanks'))
      order by l.at desc)
    from farm_log l where l.owner = me and l.at > farm_now() - interval '7 days' and not is_blocked_between(me, l.who)), '[]');
end $$;
revoke execute on function farm_log_read() from public, anon;
grant execute on function farm_log_read() to authenticated;

-- =====================================================================
-- The Farm: special plants and the plant of the day (update 48: docs/design/GARDEN_FARM_PRD.md, stage S).
-- =====================================================================
-- ----- The crops' new columns; special plants in the checks (`not valid`: a re-run never fails on later rows) -----
alter table farm_crops add column if not exists power text check (power is null or power in ('fruit', 'xp', 'luck', 'seeds'));
alter table farm_crops add column if not exists power_n numeric(6, 2) not null default 0 check (power_n >= 0);
alter table farm_crops add column if not exists challenge text check (challenge is null or challenge in ('harvest', 'kinds', 'lucky'));
alter table farm_crops add column if not exists target integer not null default 0 check (target >= 0);
alter table farm_crops drop constraint if exists farm_crops_special_check;
alter table farm_crops add constraint farm_crops_special_check check (special is null or special in ('precious', 'giant', 'plant')) not valid;
alter table farm_found drop constraint if exists farm_found_what_check;
alter table farm_found add constraint farm_found_what_check check (what in ('plump', 'glowing', 'bountiful', 'abundant', 'rare', 'golden', 'precious', 'giant', 'plant')) not valid;
alter table farm_log drop constraint if exists farm_log_what_check;
alter table farm_log add constraint farm_log_what_check check (what in ('visit', 'help', 'pick', 'trick', 'caught', 'thanks', 'gift')) not valid;
-- (a crop's powers from the special plants beside it, set at its start)
alter table farm_plots add column if not exists boosts text[] not null default '{}';
-- (the numbers model's rows for update 48: node tools/farm-economy.mjs --sql48; don't edit by hand)
insert into farm_crops (id, name, kind, level, rhythm, label, grow, regrow, harvests, fruit, sell, seed, xp, stage, for_sale, sort, special, beans, base, size, one, power, power_n, challenge, target) values
  ('fruit.grape', 'Grapes', 'fruit', 10, 'day', 'once a day, 4 crops', 75600, 75600, 4, 20, 1400, 29000, 72, 'S2', false, 37, 'plant', 0, null, 0, 'Grape', null, 0, 'harvest', 20),
  ('flower.honey_bush', 'Honey bush', 'flower', 20, 'day', 'once a day, 6 crops', 75600, 75600, 6, 20, 1700, 37000, 100.8, 'S2', false, 38, 'plant', 0, null, 0, 'Honey bush', 'fruit', 0.1, 'harvest', 60),
  ('flower.marigold', 'Marigolds', 'flower', 35, 'day', 'once a day, 6 crops', 75600, 75600, 6, 20, 2100, 46000, 129.6, 'S2', false, 39, 'plant', 0, null, 0, 'Marigold', 'xp', 0.2, 'kinds', 6),
  ('flower.clover', 'Clover patch', 'flower', 50, 'day', 'once a day, 6 crops', 75600, 75600, 6, 20, 2500, 55000, 158.4, 'S2', false, 40, 'plant', 0, null, 0, 'Clover', 'luck', 1.5, 'lucky', 5),
  ('fruit.lantern_tree', 'Lantern tree', 'fruit', 65, 'day', 'once a day, 6 crops', 75600, 75600, 6, 20, 2900, 63000, 187.2, 'S2', false, 41, 'plant', 0, null, 0, 'Lantern tree', 'seeds', 3, 'harvest', 200)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, level = excluded.level, rhythm = excluded.rhythm, label = excluded.label, grow = excluded.grow, regrow = excluded.regrow, harvests = excluded.harvests, fruit = excluded.fruit, sell = excluded.sell, seed = excluded.seed, xp = excluded.xp, stage = excluded.stage, for_sale = excluded.for_sale, sort = excluded.sort, special = excluded.special, beans = excluded.beans, base = excluded.base, size = excluded.size, one = excluded.one, power = excluded.power, power_n = excluded.power_n, challenge = excluded.challenge, target = excluded.target;
-- (end of the numbers model's rows for update 48)

-- ----- Each special plant's challenge, counted from its level; the gifts friends took (one a friend a plant) -----
create table if not exists farm_challenges (
  owner uuid not null references profiles (id) on delete cascade,
  crop text not null references farm_crops (id) on delete cascade,
  n integer not null default 0 check (n >= 0), -- (harvests, kinds or lucky harvests so far)
  kinds text[] not null default '{}', -- (the kinds harvested, for a "kinds" challenge)
  done_at timestamptz,
  primary key (owner, crop)
);
-- (owner: whose plant; keyed by the plant (its plot, crop and planting day), so a friend takes one gift in its life)
create table if not exists farm_gifts (
  owner uuid not null references profiles (id) on delete cascade,
  plot smallint not null check (plot between 0 and 23),
  crop text not null,
  planted_day date not null,
  friend uuid not null references profiles (id) on delete cascade,
  at timestamptz not null,
  primary key (owner, plot, crop, planted_day, friend)
);
alter table farm_challenges enable row level security;
alter table farm_gifts enable row level security;
revoke all on farm_challenges, farm_gifts from authenticated, anon;

-- ----- Helpers (not called by the page) -----
-- (the plots sharing a side with a plot in its bed: four beds of 6, 2 across and 3 deep (grow.js's neighboursOf); none
-- for the big bed)
create or replace function farm_neighbours(pl integer) returns integer[] language sql immutable as $$
  select case when pl between 0 and 23 then array(select (pl / 6) * 6 + x from unnest(array[(pl % 6) # 1,
    case when pl % 6 >= 2 then pl % 6 - 2 end, case when pl % 6 < 4 then pl % 6 + 2 end]) x where x is not null order by 1)
    else '{}'::integer[] end
$$;
revoke execute on function farm_neighbours(integer) from public, anon, authenticated;
-- (the special plants with a power on their neighbours standing beside a plot now)
create or replace function farm_boosts(me uuid, pl integer) returns text[]
language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(q.crop order by q.plot), '{}') from farm_plots q join farm_crops k on k.id = q.crop
  where q.owner = me and q.plot = any(farm_neighbours(pl)) and k.special = 'plant' and k.power in ('fruit', 'xp', 'luck')
$$;
revoke execute on function farm_boosts(uuid, integer) from public, anon, authenticated;
-- (the plant of the day: the ordinary crops on sale with a seed price, open at that level, by level then sort, the day's
-- number round them (grow.js's plantOfDay, the model's))
create or replace function farm_plant_of_day(d date, lvl integer) returns text
language sql stable set search_path = public as $$
  with list as (select id, row_number() over (order by level, sort) - 1 as i, count(*) over () as n from farm_crops
    where for_sale and special is null and level <= lvl and seed > 0)
  select id from list where i = ((farm_day_number(d) % n) + n) % n
$$;
revoke execute on function farm_plant_of_day(date, integer) from public, anon, authenticated;
-- (a challenge in words: "harvest 60 crops from level 20")
create or replace function farm_challenge_words(c farm_crops) returns text language sql immutable as $$
  select case c.challenge when 'kinds' then 'grow ' || c.target || ' kinds of crop' when 'lucky' then 'have ' || c.target || ' lucky harvests'
    else 'harvest ' || c.target || ' crops' end || ' from level ' || c.level
$$;
revoke execute on function farm_challenge_words(farm_crops) from public, anon, authenticated;
-- (a harvest counted toward each special plant's challenge open at your level, not done: a harvest, a kind, a lucky one)
create or replace function farm_challenge_step(me uuid, c farm_crops, lucky boolean, lvl integer) returns void
language plpgsql volatile security definer set search_path = public as $$
declare k farm_crops;
begin
  for k in select * from farm_crops where special = 'plant' and level <= lvl order by sort loop
    insert into farm_challenges (owner, crop) values (me, k.id) on conflict (owner, crop) do nothing;
    update farm_challenges h set
      kinds = case when k.challenge = 'kinds' and not (c.id = any(h.kinds)) then h.kinds || c.id else h.kinds end,
      n = case when k.challenge = 'harvest' then h.n + 1 when k.challenge = 'lucky' and lucky then h.n + 1
        when k.challenge = 'kinds' then cardinality(h.kinds) + case when c.id = any(h.kinds) then 0 else 1 end else h.n end
      where h.owner = me and h.crop = k.id and h.done_at is null;
    update farm_challenges h set done_at = farm_now() where h.owner = me and h.crop = k.id and h.done_at is null and h.n >= k.target;
  end loop;
end $$;
revoke execute on function farm_challenge_step(uuid, farm_crops, boolean, integer) from public, anon, authenticated;
-- (each special plant's challenge as the page sees it)
create or replace function farm_special_json(me uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('crop', k.id, 'n', coalesce(h.n, 0), 'target', k.target, 'done', h.done_at is not null) order by k.sort), '[]')
  from farm_crops k left join farm_challenges h on h.owner = me and h.crop = k.id where k.special = 'plant'
$$;
revoke execute on function farm_special_json(uuid) from public, anon, authenticated;
-- (a friend's special plant you can take a gift from: yours never; a real friend; not taken from this plant yet)
create or replace function farm_gift_ok(me uuid, p farm_plots) returns boolean
language sql stable security definer set search_path = public as $$
  select p.crop is not null and p.plot between 0 and 23 and p.owner <> me
    and exists (select 1 from farm_crops k where k.id = p.crop and k.special = 'plant')
    and farm_real_friends(me, p.owner)
    and not exists (select 1 from farm_gifts g where g.owner = p.owner and g.plot = p.plot and g.crop = p.crop
      and g.planted_day = coalesce(p.planted_day, date '2000-01-01') and g.friend = me)
$$;
revoke execute on function farm_gift_ok(uuid, farm_plots) from public, anon, authenticated;
-- (a friend's plot's gift as you see it: only on a special plant)
create or replace function farm_gift_json(me uuid, p farm_plots) returns jsonb
language sql stable security definer set search_path = public as $$
  select case when p.crop is not null and exists (select 1 from farm_crops k where k.id = p.crop and k.special = 'plant') then
    jsonb_build_object('gift', jsonb_build_object('can', farm_gift_ok(me, p), 'taken', exists (select 1 from farm_gifts g
      where g.owner = p.owner and g.plot = p.plot and g.crop = p.crop and g.planted_day = coalesce(p.planted_day, date '2000-01-01') and g.friend = me)))
    else '{}'::jsonb end
$$;
revoke execute on function farm_gift_json(uuid, farm_plots) from public, anon, authenticated;

-- ----- A crop's start: update 42's, and the powers of the special plants beside it -----
create or replace function farm_start(p farm_plots, c farm_crops, cyc integer) returns farm_plots
language plpgsql volatile set search_path = public as $$
declare
  secs integer := case when cyc > 0 and c.regrow > 0 then c.regrow else c.grow end;
  n integer := case when secs < 1800 then 0 when secs < 10800 then 1 else 2 end;
  ats real[] := '{}';
  ks smallint[] := '{}';
  i integer;
begin
  for i in 1 .. n loop
    ats := ats || (0.1 + 0.4 * random())::real;
    ks := ks || floor(random() * 3)::smallint;
  end loop;
  p.crop := c.id; p.cycle := cyc; p.started := farm_now(); p.skip := 0; p.fed := 0; p.fixed := 0;
  p.problems := (select coalesce(array_agg(x order by x), '{}') from unnest(ats) x);
  p.kinds := ks;
  p.start_tier := p.tier;
  p.fast := false;
  -- (stage S: the special plants beside it now give it their powers (never to a special plant))
  p.boosts := case when c.special is distinct from 'plant' then farm_boosts(p.owner, p.plot) else '{}'::text[] end;
  return p;
end $$;
revoke execute on function farm_start(farm_plots, farm_crops, integer) from public, anon, authenticated;

-- ----- A plot as the page sees it: update 44's, and its powers -----
create or replace function farm_plot_json(p farm_plots, at timestamptz) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  c farm_crops;
  prog double precision;
  come jsonb := '[]';
  i integer;
begin
  if p.crop is null then return jsonb_build_object('plot', p.plot, 'crop', null, 'tier', p.tier); end if;
  select * into c from farm_crops where id = p.crop;
  prog := farm_progress(p, c, at);
  for i in 1 .. coalesce(array_length(p.problems, 1), 0) loop
    if p.problems[i] <= prog + 1e-9 then
      come := come || jsonb_build_array(jsonb_build_object('n', i - 1, 'at', p.problems[i],
        'kind', (array['dry', 'weeds', 'bugs'])[p.kinds[i] + 1], 'fixed', (p.fixed & (1 << (i - 1))) <> 0));
    end if;
  end loop;
  return jsonb_build_object('plot', p.plot, 'crop', p.crop, 'cycle', p.cycle, 'started', p.started, 'skip', p.skip,
    'fed', p.fed, 'problems', come, 'tier', p.tier, 'start_tier', p.start_tier, 'fast', p.fast,
    'rare', p.rare, 'golden', p.rare and p.golden and prog >= 1, -- (golden: rolled when planted, shown once ripe)
    'boosts', to_jsonb(coalesce(p.boosts, '{}'::text[]))); -- (stage S: the special plants helping it, from its start)
end $$;
revoke execute on function farm_plot_json(farm_plots, timestamptz) from public, anon, authenticated;

-- ----- Your farm, as the page sees it: update 47's, and the special plants' challenges and the plant of the day -----
create or replace function farm_json(me uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  f farm_farms;
  at timestamptz := farm_now();
  today date := farm_day();
  days date[];
  t farm_main_tasks;
begin
  select * into f from farm_farms where owner = me;
  select array_agg(d::date order by d) into days from generate_series(greatest(f.made_day, today - 6), today, interval '1 day') d;
  select * into t from farm_main_tasks where n = f.main;
  return jsonb_build_object(
    'now', at, 'day', today,
    'farm', jsonb_build_object('level', f.level, 'xp', f.xp, 'plots', f.plots, 'main', f.main, 'made_day', f.made_day,
      'room', floor(farm_room(f) * 100) / 100, 'room_day', (select room from farm_levels where level = f.level)),
    'wallet', coalesce((select jsonb_object_agg(money, balance) from farm_wallet where owner = me), '{}'),
    'items', coalesce((select jsonb_object_agg(item, count) from farm_items where owner = me and count > 0), '{}'),
    'plots', coalesce((select jsonb_agg(farm_plot_json(p, at) order by p.plot) from farm_plots p where p.owner = me), '[]'),
    'gifts', coalesce((select jsonb_agg(jsonb_build_object('day', d, 'gift', farm_gift_of(d)) order by d) from unnest(days) d
      where not exists (select 1 from farm_claims c where c.owner = me and c.what = 'gift:' || to_char(d, 'YYYY-MM-DD'))), '[]'),
    'tasks', coalesce((select jsonb_agg(jsonb_build_object('day', d, 'n', k.n, 'what', k.what, 'target', k.target,
      'done', farm_done_since(me, k.what, d)) order by d, k.n) from unnest(days) d, farm_tasks_of(d) k
      where not exists (select 1 from farm_claims c where c.owner = me and c.what = 'task:' || to_char(d, 'YYYY-MM-DD') || ':' || k.n)), '[]'),
    'main', case when t.n is null then null else to_jsonb(t) || jsonb_build_object('done', farm_main_progress(me, t)) end,
    'settings', farm_settings_json(me),
    'dogs', coalesce((select jsonb_agg(d.dog order by d.dog) from farm_dogs d where d.owner = me), '[]'),
    'guarded', farm_dog_guards(me),
    'dog_food', (select dog_food from farm_levels where level = f.level),
    'tricks_open', farm_any_real_friend(me), -- (stage L: the Shop's Tricks part opens with a real friend)
    'picked', coalesce((select jsonb_object_agg(q.plot, q.picked) from farm_plots q where q.owner = me and q.picked > 0), '{}'),
    'invited_by', farm_invited_by(me),
    'welcome', farm_welcome_waiting(me),
    -- (stage 4c: the rare seed gifts waiting (each gems day's, 4 weeks; none from before update 44), their crop at your level)
    'rare_gifts', coalesce((select jsonb_agg(jsonb_build_object('day', d::date, 'crop', farm_rare_crop(d::date, f.level), 'bean', f.level >= 40) order by d)
      from generate_series(greatest(f.made_day, coalesce(f.rare_from, f.made_day), today - 27), today, interval '1 day') d
      where farm_gift_of(d::date) = 'gems' and not exists (select 1 from farm_claims c where c.owner = me and c.what = 'rare:' || to_char(d, 'YYYY-MM-DD'))), '[]'),
    'counts', coalesce((select jsonb_object_agg(day, w) from (select day, jsonb_object_agg(what, n) w from farm_counts
      where owner = me and day >= today - 6 group by day) x), '{}'),
    -- (stage S: each special plant's challenge and how far along; the plant of the day at your level)
    'special', farm_special_json(me), 'plant_of_day', farm_plant_of_day(today, f.level));
end $$;
revoke execute on function farm_json(uuid) from public, anon, authenticated;

-- ----- A friend's farm, as you see it: update 47's, and the gift on each of their special plants -----
create or replace function farm_visit_json(me uuid, them uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  f farm_farms;
  s farm_settings := farm_settings_of(them);
  at timestamptz := farm_now();
  today date := farm_day();
  open_ boolean;
begin
  select * into f from farm_farms where owner = them;
  open_ := farm_real_friends(me, them);
  return jsonb_build_object(
    'now', at, 'day', today,
    'friend', jsonb_build_object('id', them, 'name', farm_name(them), 'level', f.level, 'plots', f.plots,
      'home', (select w.id from worlds w where w.owner = them order by w.created_at, w.id limit 1),
      'guarded', farm_dog_guards(them), 'tricks_ok', farm_tricks_ok(me, them)),
    'plots', coalesce((select jsonb_agg(farm_plot_json(p, at) || case when p.crop is null then '{}'::jsonb else jsonb_build_object('pick',
        jsonb_build_object('can', open_ and farm_plot_pickable(me, p, at),
          'mine', exists (select 1 from farm_picks k where k.owner = p.owner and k.plot = p.plot and k.started = p.started and k.friend = me and k.n > 0),
          'spotted', exists (select 1 from farm_picks k where k.owner = p.owner and k.plot = p.plot and k.started = p.started and k.friend = me and k.n = 0))) end || farm_gift_json(me, p) order by p.plot) from farm_plots p where p.owner = them), '[]'),
    'thanked', exists (select 1 from farm_friend_day where owner = me and friend = them and day = today and what = 'thanks'),
    'real', farm_real_friends(me, them));
end $$;
revoke execute on function farm_visit_json(uuid, uuid) from public, anon, authenticated;

-- ----- Buying: update 47's, and special plants' seeds and the plant of the day -----
create or replace function farm_buy(crop_id text, n integer, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  c farm_crops;
  a jsonb;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  if crop_id = 'fertiliser.fast' then
    if n is null or n < 1 or n > 99 then raise exception 'Buy 1 to 99 bags at a time.'; end if;
    perform farm_pay(me, 'gems', -(5 * n), 'Fast fertiliser', req);
    perform farm_give(me, 'fertiliser.fast', n);
    perform farm_count(me, 'buy_gems', n, farm_day()); -- (not 'buy': no task is done by spending gems)
    return farm_answer(me, req, farm_json(me));
  end if;
  -- (stage L: a weed or a bug for tricks: farm gold by your level (the levels' trick), only once you have a real friend;
  -- never a task's count (not "buy": the main task "Buy 5 seeds"))
  if crop_id in ('trick.weed', 'trick.bug') then
    if n is null or n < 1 or n > 99 then raise exception 'Buy 1 to 99 at a time.'; end if;
    if not farm_any_real_friend(me) then
      raise exception 'Tricks open once you''ve been friends a day with someone who plays their farm.';
    end if;
    perform farm_pay(me, 'gold', -((select l.trick from farm_levels l where l.level = f.level) * n), case when crop_id = 'trick.weed' then 'Weeds' else 'Bugs' end, req);
    perform farm_give(me, crop_id, n);
    return farm_answer(me, req, farm_json(me));
  end if;
  select * into c from farm_crops where id = crop_id;
  -- (stage 4d: a precious seed: golden beans, never gold or gems)
  if found and c.special = 'precious' then
    if c.level > f.level then raise exception 'You can buy % seeds from level %.', coalesce(c.one, c.name), c.level; end if;
    if n is null or n < 1 or n > 99 then raise exception 'Buy 1 to 99 seeds at a time.'; end if;
    update farm_items set count = count - c.beans * n where owner = me and item = 'bean.golden' and count >= c.beans * n;
    if not found then raise exception 'Not enough golden beans.'; end if;
    perform farm_give(me, 'seed.' || c.id, n);
    perform farm_count(me, 'buy', n, farm_day());
    return farm_answer(me, req, farm_json(me));
  end if;
  -- (stage 4e: a giant's seed: farm gold, one held at a time, only with the big bed)
  if found and c.special = 'giant' then
    if f.bigbed is null then raise exception 'Giant seeds grow on the big bed: get it in the Shop first.'; end if;
    if c.level > f.level then raise exception 'You can buy % seeds from level %.', c.name, c.level; end if;
    if n is distinct from 1 then raise exception 'Giant seeds: one at a time.'; end if;
    if coalesce((select x.count from farm_items x where x.owner = me and x.item = 'seed.' || c.id), 0) >= 1 then
      raise exception 'You have a % seed already: plant it on the big bed.', lower(c.name);
    end if;
    perform farm_pay(me, 'gold', -c.seed, 'Giant seeds', req);
    perform farm_give(me, 'seed.' || c.id, 1);
    perform farm_count(me, 'buy', 1, farm_day());
    return farm_answer(me, req, farm_json(me));
  end if;
  -- (stage S: a special plant's seed: farm gold (never discounted), from its level, once its challenge is done)
  if found and c.special = 'plant' then
    if c.level > f.level then raise exception 'You can buy % seeds from level %.', coalesce(c.one, c.name), c.level; end if;
    if not exists (select 1 from farm_challenges h where h.owner = me and h.crop = c.id and h.done_at is not null) then
      raise exception 'Finish its challenge first: %.', farm_challenge_words(c);
    end if;
    if n is null or n < 1 or n > 99 then raise exception 'Buy 1 to 99 seeds at a time.'; end if;
    perform farm_pay(me, 'gold', -(c.seed * n), 'Special plants', req);
    perform farm_give(me, 'seed.' || c.id, n);
    perform farm_count(me, 'buy', n, farm_day());
    return farm_answer(me, req, farm_json(me));
  end if;
  if not found or not c.for_sale then raise exception 'Those seeds aren''t for sale.'; end if;
  if c.level > f.level then raise exception 'You can buy % seeds from level %.', c.name, c.level; end if;
  if n is null or n < 1 or n > 99 then raise exception 'Buy 1 to 99 seeds at a time.'; end if;
  -- (stage S: the plant of the day at half price, rounded up)
  perform farm_pay(me, 'gold', -((case when c.id = farm_plant_of_day(farm_day(), f.level) then ceil(c.seed / 2.0)::bigint else c.seed end) * n), 'Seeds', req);
  perform farm_give(me, 'seed.' || c.id, n);
  perform farm_count(me, 'buy', n, farm_day());
  return farm_answer(me, req, farm_json(me));
end $$;
revoke execute on function farm_buy(text, integer, text) from public, anon;
grant execute on function farm_buy(text, integer, text) to authenticated;

-- ----- Acting on your plots: update 47's, and special plants (one at a time, never refunded, no fast fertiliser, no
-- luck), the powers on the crops beside them, the lantern tree's seeds, the challenges -----
create or replace function farm_act(plot_list integer[], what text, crop_id text, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  p farm_plots;
  c farm_crops;
  pick farm_crops;
  answered jsonb;
  skipped jsonb := '[]';
  done jsonb := '[]';
  stage_at double precision[] := array[0, 0.1, 0.3, 0.6, 1];
  at timestamptz := farm_now();
  today date := farm_day();
  gained numeric := 0;
  tend_used integer; -- (tending's XP given today)
  give integer;
  reached jsonb;
  prog double precision;
  secs integer;
  st integer;
  n integer;
  i integer;
  kept integer;
  nt integer; -- (of those fixed, not friends' tricks: the XP and the count)
  add integer;
  pl integer;
  span double precision; -- (this crop's growing seconds, × its start soil's time)
  t farm_tiers; -- (the plot's soil)
  luck farm_mutations;
  roll double precision;
  lucky boolean;
  got_item text; -- (the fruit's item: plain, Plump or Glowing)
  got_xp numeric;
  ahead double precision;
  plant_rare boolean := false; -- (stage 4c: a rare seed planted)
  gold_now boolean := false;
  ready0 integer[]; -- (the collections ready to claim before a harvest)
  keep_new boolean; -- (stage 4d: a precious crop's first harvest: a keepsake, said in the harvest's card)
  b_fruit numeric; -- (stage S: the powers on a crop from the special plants beside it at its start)
  b_xp numeric;
  b_luck double precision;
  extra integer;
  gift_seed text; -- (the lantern tree's seeds)
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  answered := farm_answered(me, req);
  if answered is not null then return answered; end if;
  if what is null or what not in ('plant', 'tend', 'harvest', 'dig', 'feed', 'feed_fast') then raise exception 'The farm can''t do that.'; end if;
  -- (stage 4e: 24 plots and the big bed)
  if plot_list is null or cardinality(plot_list) = 0 or cardinality(plot_list) > 25 then raise exception 'Choose 1 to 25 plots.'; end if;
  -- (fast fertiliser: one crop at a time, never a row of them by dragging)
  if what = 'feed_fast' and cardinality(plot_list) > 1 then raise exception 'Fast fertiliser goes on one crop at a time.'; end if;
  if what = 'plant' then
    -- (stage 4c: crop_id can be a rare seed's (veg.potato~rare); a rare seed only of a crop that crops once)
    select * into pick from farm_crops where id = split_part(coalesce(crop_id, ''), '~', 1);
    if not found or (crop_id like '%~%' and crop_id <> pick.id || '~rare') then raise exception 'There are no seeds like that.'; end if;
    plant_rare := crop_id = pick.id || '~rare';
    if plant_rare and pick.harvests > 1 then raise exception 'Rare seeds are for crops that crop once.'; end if;
    if plant_rare and pick.special is not null then raise exception 'There are no seeds like that.'; end if;
  end if;
  if what = 'harvest' then ready0 := farm_ready_collections(me); end if;
  tend_used := case when f.tend_day = today then f.tend_xp else 0 end;
  for pl in select x from unnest(plot_list) with ordinality u(x, o) group by x order by min(o) loop
    select * into p from farm_plots where owner = me and plot = pl for update;
    if not found then
      skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', case when pl between 0 and 23 or pl = 100 then 'not yours yet' else 'no such plot' end));
      continue;
    end if;
    if what = 'plant' then
      if p.crop is not null then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'already planted')); continue; end if;
      -- (stage 4d: precious seeds aren't for sale (bought with beans) but are planted as any)
      -- (stage 4e: the big bed (plot 100) grows giants only, and giants only grow there)
      if (pl = 100) <> (coalesce(pick.special, '') = 'giant') then
        skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', case when pl = 100 then 'the big bed grows giants' else 'giants grow on the big bed' end));
        continue;
      end if;
      if (not pick.for_sale and coalesce(pick.special, '') not in ('precious', 'giant', 'plant')) or pick.level > f.level then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'not open to you yet')); continue; end if;
      -- (stage S: one of each special plant planted at a time (spare seeds kept), so powers never stack)
      if pick.special = 'plant' and exists (select 1 from farm_plots q where q.owner = me and q.crop = pick.id) then
        skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'one at a time'));
        continue;
      end if;
      update farm_items set count = count - 1 where owner = me and item = 'seed.' || crop_id and count >= 1;
      if not found then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'no seeds left')); continue; end if;
      p := farm_start(p, pick, 0);
      p.planted_day := today;
      -- (stage 4c: a rare crop's golden rolled now, hidden till it's ripe: 1 in 100, or the 20th rare crop without one;
      -- the count moved here, where golden's decided (two rare crops growing at once keep the promise))
      gold_now := false;
      if plant_rare then
        -- (a dug rare seed's roll kept: used, not rolled again)
        select rare_held into gold_now from farm_farms where owner = me;
        if gold_now is not null then
          update farm_farms set rare_held = null where owner = me;
        else
          gold_now := farm_golden_roll() < 0.01 or (select rare_since_golden from farm_farms where owner = me) + 1 >= 20;
          update farm_farms set rare_since_golden = case when gold_now then 0 else rare_since_golden + 1 end where owner = me;
        end if;
      end if;
      update farm_plots set crop = p.crop, cycle = p.cycle, started = p.started, planted_day = p.planted_day, skip = 0, fed = 0,
        problems = p.problems, kinds = p.kinds, fixed = 0, tricks = 0, picked = 0, start_tier = p.start_tier, fast = false, boosts = p.boosts,
        rare = plant_rare, golden = plant_rare and gold_now where owner = me and plot = pl;
      perform farm_count(me, 'plant', 1, today);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', pick.id, 'rare', plant_rare));
      continue;
    end if;
    if p.crop is null then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nothing growing')); continue; end if;
    select * into c from farm_crops where id = p.crop;
    prog := farm_progress(p, c, at);
    secs := case when p.cycle > 0 and c.regrow > 0 then c.regrow else c.grow end;
    span := secs * coalesce((select k.time from farm_tiers k where k.tier = p.start_tier), 1)::double precision;
    select * into t from farm_tiers where tier = p.tier;
    if what = 'tend' then
      if prog >= 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'ripe: its care is settled')); continue; end if;
      n := 0;
      nt := 0;
      for i in 1 .. coalesce(array_length(p.problems, 1), 0) loop
        if p.problems[i] <= prog + 1e-9 and (p.fixed & (1 << (i - 1))) = 0 then
          p.fixed := p.fixed | (1 << (i - 1));
          n := n + 1;
          if (p.tricks & (1 << (i - 1))) = 0 then nt := nt + 1; end if;
        end if;
      end loop;
      if n = 0 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nothing to tend')); continue; end if;
      update farm_plots set fixed = p.fixed where owner = me and plot = pl;
      give := nt; -- (stage L: 1 XP for each natural problem, no daily cap)
      gained := gained + give;
      tend_used := tend_used + give;
      perform farm_count(me, 'tend', nt, today);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'fixed', n));
    elsif what = 'harvest' then
      if prog < 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'not ripe yet')); continue; end if;
      -- (one sum (stage 4a): the fruit × the soil, rounded, after care (farm_base, as a pick's), less what friends picked)
      n := farm_base(p, c);
      kept := greatest(0, n - p.picked);
      -- (stage S: the special plants beside it at its start: the honey bush's more fruit (before luck), marigolds' more XP,
      -- the clover's luck (one of each at a time, so never two of a kind))
      select coalesce(sum(k.power_n) filter (where k.power = 'fruit'), 0), coalesce(sum(k.power_n) filter (where k.power = 'xp'), 0),
        coalesce(max(k.power_n) filter (where k.power = 'luck'), 1)::double precision
        into b_fruit, b_xp, b_luck from farm_crops k where k.id = any(coalesce(p.boosts, '{}'::text[]));
      extra := round(kept * b_fruit)::integer;
      kept := kept + extra;
      -- (luck: one roll a crop of half an hour or more, each chance × the soil's luck; picks are never lucky)
      lucky := false;
      if c.grow >= 1800 and coalesce(c.special, '') not in ('giant', 'plant') then -- (stage 4e: a giant's harvest is its own reward; stage S: a special plant's too)
        roll := farm_luck_roll();
        for luck in select * from farm_mutations order by sort loop
          if roll < luck.chance * coalesce(t.luck, 1) * b_luck then lucky := true; exit; end if;
          roll := roll - luck.chance * coalesce(t.luck, 1) * b_luck;
        end loop;
      end if;
      if not lucky then luck := null; end if;
      got_item := coalesce(case when c.special = 'giant' then c.base end, c.id) || case when p.rare then '~rare' else '' end; -- (stage 4c: a rare crop's fruit; 4e: a giant's, its base crop's)
      if luck.kind is not null then
        kept := kept * luck.qty; -- (Bountiful, Abundant: ×2, ×3 the fruit kept)
        if luck.price > 1 then got_item := got_item || '~' || luck.kind; end if; -- (Plump, Glowing: their own fruit)
        insert into farm_found (owner, crop, what, first_at, n) values (me, c.id, luck.kind, at, 1)
          on conflict on constraint farm_found_pkey do update set n = farm_found.n + 1;
      end if;
      if kept > 0 then perform farm_give(me, got_item, kept); end if;
      -- (stage 4d: a precious crop's harvests kept: its first one is a keepsake on the Crop book's shelf)
      keep_new := false;
      if c.special in ('precious', 'giant', 'plant') then -- (stage 4e: a giant's too; stage S: a special plant's)
        insert into farm_found (owner, crop, what, first_at, n) values (me, c.id, c.special, at, 1)
          on conflict on constraint farm_found_pkey do update set n = farm_found.n + 1
          returning (farm_found.n = 1) into keep_new;
      end if;
      -- (stage S: the lantern tree's seeds with each harvest: power_n of your grade's day crop (the day's gift's crop))
      gift_seed := null;
      if c.power = 'seeds' then
        select k.id into gift_seed from farm_crops k where k.for_sale and k.rhythm = 'day' and k.harvests = 1 and k.level <= f.level
          order by k.level desc, k.sort limit 1;
        if gift_seed is not null then perform farm_give(me, 'seed.' || gift_seed, c.power_n::integer); end if;
      end if;
      -- (stage S: each harvest counts toward the special plants' challenges open at your level)
      perform farm_challenge_step(me, c, luck.kind is not null, f.level);
      -- (stage 4c: a rare crop harvested; golden: 2 golden beans)
      if p.rare then
        update farm_farms set rare_harvests_since = case when p.golden then 0 else rare_harvests_since + 1 end where owner = me;
        insert into farm_found (owner, crop, what, first_at, n) values (me, c.id, 'rare', at, 1)
          on conflict on constraint farm_found_pkey do update set n = farm_found.n + 1;
        if p.golden then
          perform farm_give(me, 'bean.golden', 2);
          insert into farm_found (owner, crop, what, first_at, n) values (me, c.id, 'golden', at, 1)
            on conflict on constraint farm_found_pkey do update set n = farm_found.n + 1;
        end if;
      end if;
      got_xp := round(c.xp * coalesce(t.xp, 1) * (1 + b_xp), 2); -- (stage S: marigolds' more XP)
      gained := gained + got_xp;
      perform farm_count(me, 'harvest', 1, today);
      perform farm_count(me, 'kind:' || c.id, 1, null);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'fruit', kept, 'picked', p.picked,
        'lost', round(c.fruit * coalesce(t.crop, 1))::integer - n, 'xp', got_xp, 'luck', luck.kind, 'item', got_item,
        'rare', p.rare, 'golden', p.rare and p.golden, 'beans', case when p.rare and p.golden then 2 else 0 end,
        'keepsake', coalesce(keep_new, false), 'extra', extra, 'boosts', to_jsonb(coalesce(p.boosts, '{}'::text[])),
        'seeds', case when gift_seed is null then null else jsonb_build_object('crop', gift_seed, 'n', c.power_n::integer) end));
      if p.cycle + 1 < c.harvests then
        p := farm_start(p, c, p.cycle + 1);
        update farm_plots set cycle = p.cycle, started = p.started, skip = 0, fed = 0, problems = p.problems, kinds = p.kinds, fixed = 0, tricks = 0, picked = 0,
          start_tier = p.start_tier, fast = false, boosts = p.boosts, rare = false, golden = false where owner = me and plot = pl;
      else
        update farm_plots set crop = null, cycle = 0, started = null, planted_day = null, skip = 0, fed = 0, problems = '{}', kinds = '{}', fixed = 0, tricks = 0, picked = 0,
          fast = false, boosts = '{}', rare = false, golden = false where owner = me and plot = pl;
      end if;
    elsif what = 'dig' then
      -- (before it sprouts (the seed stage of its first crop): the seed back, and the day's planted count back)
      if p.cycle = 0 and prog < stage_at[2] and c.special is distinct from 'plant' then -- (stage S: a special plant's seed never comes back)
        -- (stage 4c: a rare seed comes back rare; its golden roll undone (the promise kept: a golden one's count back to 19))
        perform farm_give(me, 'seed.' || c.id || case when p.rare then '~rare' else '' end, 1);
        if p.rare then update farm_farms set rare_held = p.golden where owner = me; end if; -- (its roll kept for the next)
        perform farm_count(me, 'plant', -1, p.planted_day);
        done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'seed', true));
      else
        done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'seed', false));
      end if;
      update farm_plots set crop = null, cycle = 0, started = null, planted_day = null, skip = 0, fed = 0, problems = '{}', kinds = '{}', fixed = 0, tricks = 0, picked = 0,
        fast = false, boosts = '{}', rare = false, golden = false where owner = me and plot = pl;
    elsif what = 'feed' then
      if prog >= 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'ripe already')); continue; end if;
      st := 0;
      for i in 1 .. 4 loop
        if prog >= stage_at[i] - 1e-9 then st := i - 1; end if;
      end loop;
      if (p.fed & (1 << st)) <> 0 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'fed this stage')); continue; end if;
      -- (the rest of the stage, at most 4 hours, rounded half up as grow.js; under a second left: nothing to skip)
      add := round(least(14400, (stage_at[st + 2] - prog) * span)::numeric)::integer;
      if add < 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nearly ripe')); continue; end if;
      update farm_items set count = count - 1 where owner = me and item = 'fertiliser' and count >= 1;
      if not found then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'no fertiliser left')); continue; end if;
      update farm_plots set skip = skip + add, fed = fed | (1 << st) where owner = me and plot = pl;
      perform farm_count(me, 'feed', 1, today);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'skip', add));
    elsif what = 'feed_fast' then
      -- (fast fertiliser (stage 4a): 4 hours off at once (or all that's left), any stage; the problems that would have come
      -- in the time it skips are fixed with it (no XP: a bag never costs fruit to problems unseen); not on a crop with
      -- under half an hour left; stage L: as many bags as you have, no daily count)
      if prog >= 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'ripe already')); continue; end if;
      if c.special = 'plant' then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'special')); continue; end if; -- (stage S)
      if (1 - prog) * span < 1800 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nearly ripe')); continue; end if;
      add := round(least(14400, (1 - prog) * span)::numeric)::integer;
      update farm_items set count = count - 1 where owner = me and item = 'fertiliser.fast' and count >= 1;
      if not found then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'no fast fertiliser left')); continue; end if;
      ahead := least(1, prog + add / span);
      n := 0;
      for i in 1 .. coalesce(array_length(p.problems, 1), 0) loop
        if p.problems[i] > prog + 1e-9 and p.problems[i] <= ahead + 1e-9 and (p.fixed & (1 << (i - 1))) = 0 then
          p.fixed := p.fixed | (1 << (i - 1));
          n := n + 1;
        end if;
      end loop;
      update farm_plots set skip = skip + add, fixed = p.fixed, fast = true where owner = me and plot = pl;
      perform farm_count(me, 'feed_fast', 1, today);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'skip', add, 'fixed', n));
    end if;
  end loop;
  if what = 'tend' then update farm_farms set tend_day = today, tend_xp = tend_used where owner = me; end if;
  -- (who picked or tricked a crop that's gone (harvested, dug): no longer needed)
  if what in ('harvest', 'dig') then
    delete from farm_picks k where k.owner = me
      and not exists (select 1 from farm_plots q where q.owner = me and q.plot = k.plot and q.started = k.started);
    delete from farm_tricked k where k.owner = me
      and not exists (select 1 from farm_plots q where q.owner = me and q.plot = k.plot and q.started = k.started);
    -- (stage S: the gifts friends took from a special plant that's gone)
    delete from farm_gifts k where k.owner = me
      and not exists (select 1 from farm_plots q where q.owner = me and q.plot = k.plot and q.crop = k.crop and coalesce(q.planted_day, date '2000-01-01') = k.planted_day);
  end if;
  reached := farm_add_xp(me, gained, req);
  -- (stage 4c: the collections this harvest made ready to claim: said on its card)
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('done', done, 'skipped', skipped, 'levels', reached,
    'completed', case when what = 'harvest' then to_jsonb(array(select x from unnest(farm_ready_collections(me)) x where not x = any(ready0))) else '[]'::jsonb end));
end $$;
revoke execute on function farm_act(integer[], text, text, text) from public, anon;
grant execute on function farm_act(integer[], text, text, text) to authenticated;

-- ----- A trick: update 47's, never on a special plant -----
create or replace function farm_trick(friend_id uuid, plot_n integer, kind text, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  at timestamptz := farm_now();
  today date := farm_day();
  answered jsonb;
  mine farm_settings;
  p farm_plots;
  c farm_crops;
  prog double precision;
  len integer;
  b integer;
  tn integer := 0;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  perform farm_friend_ok(me, friend_id);
  if not exists (select 1 from farm_farms where owner = me) then raise exception 'Open your own farm first.'; end if;
  perform 1 from farm_farms where owner in (me, friend_id) order by owner for update;
  answered := farm_answered(me, req);
  if answered is not null then return answered; end if;
  if kind is null or kind not in ('weeds', 'bugs') then raise exception 'The farm can''t do that.'; end if;
  if not farm_real_friends(me, friend_id) then
    raise exception 'You can play tricks on a friend''s farm once you''ve been friends a day and you''ve both played your farms.';
  end if;
  select * into p from farm_plots where owner = friend_id and plot = plot_n for update;
  if not found or p.crop is null then raise exception 'Nothing''s growing there.'; end if;
  select * into c from farm_crops where id = p.crop;
  -- (stage 4d: no tricks on a precious crop: its beans are never put at risk by others)
  -- (stage S: nor on a special plant)
  if c.special is not null then raise exception '% are only their owner''s: no tricks on them.', case c.special when 'giant' then 'Giant crops' when 'plant' then 'Special plants' else 'Precious crops' end; end if;
  prog := farm_progress(p, c, at);
  if prog >= 0.5 then raise exception 'Tricks only on a crop in the first half of its growing.'; end if;
  for b in 0 .. 15 loop
    if (p.tricks & (1 << b)) <> 0 then tn := tn + 1; end if;
  end loop;
  if exists (select 1 from farm_tricked k where k.owner = friend_id and k.plot = plot_n and k.started = p.started and k.friend = me and k.kind = farm_trick.kind) then
    raise exception 'You''ve put a % on that crop already.', case when kind = 'weeds' then 'weed' else 'bug' end;
  end if;
  if tn >= 3 then raise exception 'That crop has had all the tricks it can take.'; end if;
  -- (stage L: only on crops growing half an hour or more (as natural problems); then one from your bag, last of all)
  if c.grow < 1800 then raise exception 'Tricks only on crops that grow for half an hour or more.'; end if;
  update farm_items set count = count - 1 where owner = me and item = case when farm_trick.kind = 'weeds' then 'trick.weed' else 'trick.bug' end and count >= 1;
  if not found then raise exception 'You have no %.', farm_trick.kind; end if;
  len := coalesce(array_length(p.problems, 1), 0);
  -- (it comes now: a hair before now, so it shows at once)
  update farm_plots set problems = problems || greatest(0, prog - 0.00001)::real,
    kinds = kinds || (case when kind = 'weeds' then 1 else 2 end)::smallint, tricks = tricks | (1 << len)
    where owner = friend_id and plot = plot_n;
  insert into farm_tricked (owner, plot, started, friend, kind, at) values (friend_id, plot_n, p.started, me, kind, at);
  insert into farm_log (owner, who, what, plot, crop, n, at, kind) values (friend_id, me, 'trick', plot_n, c.id, 1, at, farm_trick.kind);
  -- (stage L: your bag's counts with the answer, as farm_pick's)
  return farm_answer(me, req, farm_visit_json(me, friend_id) || jsonb_build_object('tricked', plot_n, 'kind', farm_trick.kind,
    'me', jsonb_build_object('items', coalesce((select jsonb_object_agg(item, count) from farm_items where owner = me and count > 0), '{}'))));
end $$;
revoke execute on function farm_trick(uuid, integer, text, text) from public, anon;
grant execute on function farm_trick(uuid, integer, text, text) to authenticated;

-- ----- Taking a gift from a friend's special plant: one a friend a plant (its whole life), a seed of your grade's day
-- crop (the day's gift's crop), given by the game (they lose nothing); their log says so; no XP, no count -----
create or replace function farm_take_gift(friend_id uuid, plot_n integer, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  answered jsonb;
  p farm_plots;
  lvl integer;
  seed_id text;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  perform farm_friend_ok(me, friend_id);
  if not exists (select 1 from farm_farms where owner = me) then raise exception 'Open your own farm first.'; end if;
  -- (the locks as farm_trick's: both farms in one statement, the lower id first, then the plot)
  perform 1 from farm_farms where owner in (me, friend_id) order by owner for update;
  answered := farm_answered(me, req);
  if answered is not null then return answered; end if;
  if not farm_real_friends(me, friend_id) then
    raise exception 'You can take gifts from a friend''s special plants once you''ve been friends a day and you''ve both played your farms.';
  end if;
  if plot_n is null or plot_n not between 0 and 23 then raise exception 'There''s no special plant there.'; end if;
  select * into p from farm_plots where owner = friend_id and plot = plot_n for update;
  if not found or p.crop is null or not exists (select 1 from farm_crops k where k.id = p.crop and k.special = 'plant') then
    raise exception 'There''s no special plant there.';
  end if;
  if not farm_gift_ok(me, p) then raise exception 'You''ve taken this plant''s gift already.'; end if;
  select level into lvl from farm_farms where owner = me;
  select k.id into seed_id from farm_crops k where k.for_sale and k.rhythm = 'day' and k.harvests = 1 and k.level <= lvl
    order by k.level desc, k.sort limit 1;
  insert into farm_gifts (owner, plot, crop, planted_day, friend, at) values (friend_id, plot_n, p.crop, coalesce(p.planted_day, date '2000-01-01'), me, farm_now());
  perform farm_give(me, 'seed.' || seed_id, 1);
  insert into farm_log (owner, who, what, plot, crop, n, at) values (friend_id, me, 'gift', plot_n, p.crop, 1, farm_now());
  return farm_answer(me, req, farm_visit_json(me, friend_id) || jsonb_build_object('gift', jsonb_build_object('plot', plot_n, 'crop', p.crop, 'seed', seed_id, 'n', 1),
    'me', jsonb_build_object('items', coalesce((select jsonb_object_agg(item, count) from farm_items where owner = me and count > 0), '{}'))));
end $$;
revoke execute on function farm_take_gift(uuid, integer, text) from public, anon;
grant execute on function farm_take_gift(uuid, integer, text) to authenticated;

-- =====================================================================
-- The Farm: the ranch: the paddock, grass, chickens and ducks (update 49: docs/design/GARDEN_FARM_PRD.md, stage 5a1).
-- =====================================================================
-- ----- What the farm keeps: goods and grass; the ranch's counts; the goods' keepsakes; grass a crop for animals (`not valid`: a re-run of an
-- earlier update never fails on rows this one allows) -----
alter table farm_items drop constraint if exists farm_items_item_check;
alter table farm_items add constraint farm_items_item_check
  check (item ~ '^((veg|fruit|flower)\.[a-z_]{1,30}(~rare)?(~plump|~glowing)?|seed\.(veg|fruit|flower)\.[a-z_]{1,30}(~rare)?|fertiliser(\.fast)?|bean\.golden|trick\.(weed|bug)|goods\.[a-z_]{1,30})$') not valid;
alter table farm_counts drop constraint if exists farm_counts_what_check;
alter table farm_counts add constraint farm_counts_what_check
  check (what in ('plant', 'harvest', 'sell', 'tend', 'buy', 'exchange', 'feed', 'help', 'soil', 'feed_fast', 'buy_gems', 'collect', 'trough', 'animal')) not valid;
alter table farm_totals drop constraint if exists farm_totals_what_check;
alter table farm_totals add constraint farm_totals_what_check
  check (what ~ '^(plant|harvest|sell|tend|buy|exchange|feed|days|help|soil|feed_fast|buy_gems|collect|trough|animal|kind:(veg|fruit|flower)\.[a-z_]{1,30}|kind:goods\.[a-z_]{1,30})$') not valid;
alter table farm_found drop constraint if exists farm_found_what_check;
alter table farm_found add constraint farm_found_what_check check (what in ('plump', 'glowing', 'bountiful', 'abundant', 'rare', 'golden', 'precious', 'giant', 'plant', 'goods')) not valid;
alter table farm_crops drop constraint if exists farm_crops_special_check;
alter table farm_crops add constraint farm_crops_special_check check (special is null or special in ('precious', 'giant', 'plant', 'feed')) not valid;

-- ----- The ranch's rows: the kinds of animal and the names to choose from (read by everyone signed in) -----
create table if not exists farm_animal_kinds (
  kind text primary key check (kind ~ '^[a-z_]{1,20}$'),
  name text not null check (char_length(name) between 1 and 30),
  good text not null check (good ~ '^goods\.[a-z_]{1,30}$'),
  good_name text not null check (char_length(good_name) between 1 and 30),
  level integer not null check (level between 1 and 100),
  price bigint not null check (price >= 0),
  eats integer not null check (eats >= 1), -- (the trough's units a second: 60,000 a grass)
  every integer not null check (every >= 1), -- (seconds a good)
  sell bigint not null check (sell >= 0),
  sort integer not null default 0
);
create table if not exists farm_ranch_names (
  name text primary key check (name ~ '^[A-Z][a-z]{1,15}$'),
  sort integer not null default 0
);
alter table farm_animal_kinds enable row level security;
alter table farm_ranch_names enable row level security;
drop policy if exists "the animal kinds" on farm_animal_kinds;
create policy "the animal kinds" on farm_animal_kinds for select to authenticated using (true);
drop policy if exists "the ranch names" on farm_ranch_names;
create policy "the ranch names" on farm_ranch_names for select to authenticated using (true);
revoke insert, update, delete, truncate, references, trigger on farm_animal_kinds, farm_ranch_names from authenticated, anon;
-- (the numbers model's rows for update 49: node tools/farm-economy.mjs --sql49; don't edit by hand)
insert into farm_crops (id, name, kind, level, rhythm, label, grow, regrow, harvests, fruit, sell, seed, xp, stage, for_sale, sort, special, beans, base, size, one, power, power_n, challenge, target) values
  ('veg.grass', 'Grass', 'veg', 15, 'day', 'once a day, 3 crops', 75600, 75600, 3, 12, 0, 6000, 100.8, '5a1', false, 42, 'feed', 0, null, 0, null, null, 0, null, 0)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, level = excluded.level, rhythm = excluded.rhythm, label = excluded.label, grow = excluded.grow, regrow = excluded.regrow, harvests = excluded.harvests, fruit = excluded.fruit, sell = excluded.sell, seed = excluded.seed, xp = excluded.xp, stage = excluded.stage, for_sale = excluded.for_sale, sort = excluded.sort, special = excluded.special, beans = excluded.beans, base = excluded.base, size = excluded.size, one = excluded.one, power = excluded.power, power_n = excluded.power_n, challenge = excluded.challenge, target = excluded.target;
insert into farm_animal_kinds (kind, name, good, good_name, level, price, eats, every, sell, sort) values
  ('chicken', 'Chicken', 'goods.egg', 'Eggs', 15, 54000, 4, 3600, 750, 1),
  ('duck', 'Duck', 'goods.duck_egg', 'Duck eggs', 17, 62000, 5, 4800, 1200, 2)
on conflict (kind) do update set name = excluded.name, good = excluded.good, good_name = excluded.good_name, level = excluded.level, price = excluded.price, eats = excluded.eats, every = excluded.every, sell = excluded.sell, sort = excluded.sort;
insert into farm_ranch_names (name, sort) values
  ('Daisy', 1),
  ('Poppy', 2),
  ('Maple', 3),
  ('Hazel', 4),
  ('Willow', 5),
  ('Pebble', 6),
  ('Button', 7),
  ('Sunny', 8),
  ('Bramble', 9),
  ('Nutmeg', 10),
  ('Toffee', 11),
  ('Pip', 12),
  ('Mochi', 13),
  ('Waffle', 14),
  ('Dumpling', 15),
  ('Marble', 16),
  ('Rosie', 17),
  ('Fern', 18),
  ('Tilly', 19),
  ('Bubbles', 20),
  ('Noodle', 21),
  ('Pudding', 22),
  ('Lulu', 23),
  ('Oscar', 24),
  ('Rufus', 25),
  ('Winnie', 26),
  ('Bonnie', 27),
  ('Mabel', 28),
  ('Archie', 29),
  ('Frankie', 30),
  ('Pickle', 31),
  ('Doodle', 32),
  ('Muffin', 33),
  ('Lark', 34),
  ('Sprinkles', 35),
  ('Pumpernickel', 36),
  ('Twig', 37),
  ('Flossie', 38),
  ('Bertie', 39),
  ('Juno', 40)
on conflict (name) do update set sort = excluded.sort;
-- (end of the numbers model's rows for update 49)

-- ----- Your ranch: the paddock (when bought), its trough (units), when it was last settled and last ran out; your
-- animals (at most 30 a farm: the buying checks), each its kind, name, when it's grown, where it lives, its progress
-- toward its next good (seconds) and its goods kept till collected -----
alter table farm_farms add column if not exists paddock timestamptz;
alter table farm_farms add column if not exists paddock_room smallint not null default 0 check (paddock_room between 0 and 6); -- (stage 5a2's room: the column only)
alter table farm_farms add column if not exists trough bigint not null default 0 check (trough >= 0);
alter table farm_farms add column if not exists trough_out timestamptz;
alter table farm_farms add column if not exists settled_at timestamptz;
create table if not exists farm_animals (
  owner uuid not null references profiles (id) on delete cascade,
  id integer not null check (id between 1 and 1000),
  kind text not null references farm_animal_kinds (kind),
  name text not null references farm_ranch_names (name),
  favourite boolean not null default false,
  bought_at timestamptz not null,
  grown_at timestamptz not null, -- (a whole second: bought + 3 days)
  place text not null default 'paddock' check (place in ('paddock', 'meadow')),
  progress integer not null default 0 check (progress >= 0),
  goods integer not null default 0 check (goods >= 0),
  primary key (owner, id)
);
create unique index if not exists farm_animals_favourite on farm_animals (owner) where favourite;
alter table farm_animals enable row level security;
revoke all on farm_animals from authenticated, anon;

-- ----- The settle (grow.js's ranchSettle, the same sum: a test checks): from settled_at to now in whole seconds, in
-- pieces each ending where something changes (a young animal in the paddock grows up, or the trough empties at the last
-- whole second it can feed everyone eating); grown animals in the paddock eat at their kinds' rates; each one's progress
-- grows by the piece's seconds, its goods by whole goods, the rest kept; once it's empty nobody eats again till it's fed;
-- the first time it ran out kept (trough_out). Called under the farm's lock, before every change to who eats or how much
-- there is, and by farm_get; never by a read alone (a friend's visit) -----
create or replace function farm_ranch_settle(me uuid) returns void
language plpgsql volatile security definer set search_path = public as $$
declare
  f farm_farms;
  t bigint;
  e bigint;
  nxt bigint;
  rate bigint;
  tr bigint;
  to_ bigint;
  dt bigint;
  out_ bigint;
begin
  select * into f from farm_farms where owner = me;
  if not found or f.paddock is null or f.settled_at is null then return; end if;
  t := extract(epoch from f.settled_at)::bigint;
  e := floor(extract(epoch from farm_now()))::bigint;
  if e <= t then return; end if;
  tr := f.trough;
  out_ := case when f.trough_out is null then null else extract(epoch from f.trough_out)::bigint end;
  loop
    exit when t >= e;
    select coalesce(sum(k.eats), 0) into rate from farm_animals a join farm_animal_kinds k on k.kind = a.kind
      where a.owner = me and a.place = 'paddock' and extract(epoch from a.grown_at)::bigint <= t;
    select coalesce(min(extract(epoch from a.grown_at)::bigint), e) into nxt from farm_animals a
      where a.owner = me and a.place = 'paddock' and extract(epoch from a.grown_at)::bigint > t and extract(epoch from a.grown_at)::bigint < e;
    if rate = 0 then
      t := nxt;
      continue;
    end if;
    to_ := least(nxt, t + tr / rate);
    dt := to_ - t;
    if dt > 0 then
      update farm_animals a set goods = a.goods + (a.progress + dt) / k.every, progress = (a.progress + dt) % k.every
        from farm_animal_kinds k where k.kind = a.kind and a.owner = me and a.place = 'paddock' and extract(epoch from a.grown_at)::bigint <= t;
      tr := tr - rate * dt;
    end if;
    if to_ < nxt then
      if out_ is null then out_ := to_; end if;
      exit;
    end if;
    t := to_;
  end loop;
  update farm_farms set trough = tr, settled_at = to_timestamp(e), trough_out = case when out_ is null then null else to_timestamp(out_) end where owner = me;
end $$;
revoke execute on function farm_ranch_settle(uuid) from public, anon, authenticated;

-- ----- Your farm, now: update 41's, and the ranch settled first -----
create or replace function farm_get() returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  r record;
  rewards jsonb := '[]';
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  insert into farm_farms (owner, room_at, made_at, made_day) values (me, farm_now(), farm_now(), farm_day())
    on conflict (owner) do nothing;
  if found then
    insert into farm_plots (owner, plot) select me, g from generate_series(0, 5) g on conflict do nothing;
    perform farm_pay(me, 'gold', 6000, 'A new farm', null);
    perform farm_pay(me, 'gems', 0, 'A new farm', null);
    perform farm_give(me, 'seed.veg.potato', 6);
    perform farm_give(me, 'seed.veg.radish', 12);
  end if;
  perform farm_lock(me);
  perform farm_ranch_settle(me); -- (update 49: the ranch's goods built up since, settled first)
  -- (update 41: an invite's reward, settled only in the inviter's own call: a friend you invited has played their farm on
  -- 3 days, and you're real friends (not blocked either way); 2 bags of fertiliser and 10 gems; at most 5 in all)
  for r in select i.invitee from farm_invites i where i.inviter = me and i.rewarded_at is null
      and coalesce((select t.n from farm_totals t where t.owner = i.invitee and t.what = 'days'), 0) >= 3
      and farm_real_friends(me, i.invitee) and not is_blocked_between(me, i.invitee) order by i.at loop
    exit when (select count(*) from farm_invites x where x.inviter = me and x.rewarded_at is not null) >= 5;
    update farm_invites set rewarded_at = farm_now() where inviter = me and invitee = r.invitee;
    perform farm_give(me, 'fertiliser', 2);
    perform farm_pay(me, 'gems', 10, 'Thanks for inviting a friend', null);
    rewards := rewards || jsonb_build_array(farm_name(r.invitee));
  end loop;
  -- (update 41: the welcome back, offered when it's earned (farm_offer_welcome))
  perform farm_offer_welcome(me);
  -- (keeping only what's needed: the ledger 90 days, answers a day, the day's counts 8 days; and everyone's farm logs 7
  -- days and friends' day counts 8, whoever opens a farm: a player who stops playing doesn't keep collecting who visited)
  delete from farm_ledger where owner = me and at < farm_now() - interval '90 days';
  delete from farm_requests where owner = me and at < farm_now() - interval '1 day';
  delete from farm_counts where owner = me and day < farm_day() - 8;
  delete from farm_log where at < farm_now() - interval '7 days';
  delete from farm_friend_day where day < farm_day() - 8;
  return farm_json(me) || jsonb_build_object('invite_rewards', rewards);
end $$;
revoke execute on function farm_get() from public, anon;
grant execute on function farm_get() to authenticated;

-- ----- The ranch as the page sees it: the paddock (or null), its trough (units), when settled and when it last ran out,
-- its room, the animals (settled values: the page works out what's built up since with grow.js's ranchSettle) -----
create or replace function farm_ranch_json(owner_id uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select case when f.paddock is null then null else jsonb_build_object('paddock', f.paddock, 'trough', f.trough,
    'settled_at', extract(epoch from f.settled_at)::bigint, 'trough_out', case when f.trough_out is null then null else extract(epoch from f.trough_out)::bigint end,
    'room', 4 + 2 * f.paddock_room,
    'animals', coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'kind', a.kind, 'name', a.name, 'favourite', a.favourite,
      'grown_at', extract(epoch from a.grown_at)::bigint, 'place', a.place, 'progress', a.progress, 'goods', a.goods) order by a.favourite desc, a.id)
      from farm_animals a where a.owner = f.owner), '[]')) end
  from farm_farms f where f.owner = owner_id
$$;
revoke execute on function farm_ranch_json(uuid) from public, anon, authenticated;

-- ----- Buying the paddock: from level 15, for farm gold, once; its trough starts with 30 grass (the page has
-- checked there's room beside your field: the server only sells) -----
create or replace function farm_buy_paddock(req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  a jsonb;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  if f.paddock is not null then raise exception 'You have the paddock already.'; end if;
  if f.level < 15 then raise exception 'The paddock comes at level 15.'; end if;
  perform farm_pay(me, 'gold', -720000, 'The paddock', req);
  update farm_farms set paddock = farm_now(), trough = 1800000, settled_at = to_timestamp(floor(extract(epoch from farm_now()))), trough_out = null where owner = me;
  return farm_answer(me, req, farm_json(me));
end $$;
revoke execute on function farm_buy_paddock(text) from public, anon;
grant execute on function farm_buy_paddock(text) to authenticated;

-- ----- Buying an animal: young (grown in 3 days), from its level, for farm gold; in the paddock while there's room, else
-- the meadow (said in the answer); its name the first on the list not yet yours; at most 30 a farm; settled first -----
create or replace function farm_buy_animal(kind_id text, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  a jsonb;
  k farm_animal_kinds;
  new_id integer;
  nm text;
  where_ text;
  room integer;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  if f.paddock is null then raise exception 'Get the paddock first: it''s in the Shop''s Ranch part.'; end if;
  select * into k from farm_animal_kinds where kind = kind_id;
  if not found then raise exception 'There''s no animal like that.'; end if;
  if k.level > f.level then raise exception 'You can have a % from level %.', lower(k.name), k.level; end if;
  if (select count(*) from farm_animals x where x.owner = me) >= 30 then raise exception 'Your ranch has all the animals it can: 30.'; end if;
  perform farm_ranch_settle(me);
  perform farm_pay(me, 'gold', -k.price, 'A ' || lower(k.name), req);
  room := 4 + 2 * f.paddock_room;
  where_ := case when (select count(*) from farm_animals x where x.owner = me and x.place = 'paddock') < room then 'paddock' else 'meadow' end;
  new_id := coalesce((select max(x.id) from farm_animals x where x.owner = me), 0) + 1;
  select n.name into nm from farm_ranch_names n where not exists (select 1 from farm_animals x where x.owner = me and x.name = n.name) order by n.sort limit 1;
  if nm is null then select n.name into nm from farm_ranch_names n order by n.sort limit 1; end if;
  insert into farm_animals (owner, id, kind, name, favourite, bought_at, grown_at, place)
    values (me, new_id, k.kind, nm, not exists (select 1 from farm_animals x where x.owner = me), farm_now(), to_timestamp(floor(extract(epoch from farm_now())) + 259200), where_);
  perform farm_count(me, 'animal', 1, farm_day());
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('animal', jsonb_build_object('id', new_id, 'kind', k.kind, 'name', nm, 'place', where_)));
end $$;
revoke execute on function farm_buy_animal(text, text) from public, anon;
grant execute on function farm_buy_animal(text, text) to authenticated;

-- ----- Naming an animal: only a name from the list (never typed: friends will see them); one favourite -----
create or replace function farm_name_animal(animal integer, new_name text, make_favourite boolean, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  a jsonb;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  perform farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  if not exists (select 1 from farm_animals x where x.owner = me and x.id = animal) then raise exception 'That isn''t one of your animals.'; end if;
  if new_name is not null then
    if not exists (select 1 from farm_ranch_names n where n.name = new_name) then raise exception 'Choose a name from the list.'; end if;
    update farm_animals set name = new_name where owner = me and id = animal;
  end if;
  if make_favourite then
    update farm_animals x set favourite = false where x.owner = me and x.favourite and x.id <> animal;
    update farm_animals x set favourite = true where x.owner = me and x.id = animal;
  elsif make_favourite is not null and not make_favourite then
    update farm_animals set favourite = false where owner = me and id = animal;
  end if;
  return farm_answer(me, req, farm_json(me));
end $$;
revoke execute on function farm_name_animal(integer, text, boolean, text) from public, anon;
grant execute on function farm_name_animal(integer, text, boolean, text) to authenticated;

-- ----- Swapping: an animal from the meadow into the paddock (the one it swaps with to the meadow, or none while there's
-- room); settled first (who eats changes) -----
create or replace function farm_swap_animal(come_in integer, go_out integer, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  a jsonb;
  room integer;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  if not exists (select 1 from farm_animals x where x.owner = me and x.id = come_in and x.place = 'meadow') then raise exception 'That animal isn''t in the meadow.'; end if;
  room := 4 + 2 * f.paddock_room;
  if go_out is null and (select count(*) from farm_animals x where x.owner = me and x.place = 'paddock') >= room then raise exception 'The paddock is full: choose who goes to the meadow.'; end if;
  if go_out is not null and not exists (select 1 from farm_animals x where x.owner = me and x.id = go_out and x.place = 'paddock') then raise exception 'That animal isn''t in the paddock.'; end if;
  perform farm_ranch_settle(me);
  if go_out is not null then update farm_animals set place = 'meadow' where owner = me and id = go_out; end if;
  update farm_animals set place = 'paddock' where owner = me and id = come_in;
  return farm_answer(me, req, farm_json(me));
end $$;
revoke execute on function farm_swap_animal(integer, integer, text) from public, anon;
grant execute on function farm_swap_animal(integer, integer, text) to authenticated;

-- ----- The trough: grass from the warehouse (all of it, or n), or bales from the Shop (12 grass each for 59000 farm
-- gold: dearer than its goods sell for with any animal); settled first; it's fed, so trough_out cleared -----
create or replace function farm_trough(what text, n integer, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  a jsonb;
  have integer;
  put integer;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  if f.paddock is null then raise exception 'Get the paddock first: it''s in the Shop''s Ranch part.'; end if;
  if what is null or what not in ('grass', 'bale') then raise exception 'The farm can''t do that.'; end if;
  perform farm_ranch_settle(me);
  if what = 'grass' then
    have := coalesce((select x.count from farm_items x where x.owner = me and x.item = 'veg.grass'), 0);
    put := coalesce(n, have);
    if put < 1 or put > have then raise exception 'You have % grass: grow some on your field.', have; end if;
    perform farm_give(me, 'veg.grass', -put);
    update farm_farms set trough = trough + put::bigint * 60000, trough_out = null where owner = me;
  else
    if n is null or n < 1 or n > 20 then raise exception 'Buy 1 to 20 bales at a time.'; end if;
    perform farm_pay(me, 'gold', -(59000::bigint * n), 'Bales of grass', req);
    put := 12 * n;
    update farm_farms set trough = trough + put::bigint * 60000, trough_out = null where owner = me;
  end if;
  perform farm_count(me, 'trough', 1, farm_day());
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('fed', put));
end $$;
revoke execute on function farm_trough(text, integer, text) from public, anon;
grant execute on function farm_trough(text, integer, text) to authenticated;

-- ----- Collecting: one animal's goods, or all (animals null); settled first; each kind's goods to the warehouse; counted
-- (collect, and kind:goods.<good> for the Crop book's Ranch row); each kind's first a keepsake (farm_found 'goods') -----
create or replace function farm_collect(animals integer[], req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  a jsonb;
  r record;
  got jsonb := '[]';
  total integer := 0;
  fresh boolean;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  perform farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  perform farm_ranch_settle(me);
  for r in select x.id, x.name, x.goods, k.good from farm_animals x join farm_animal_kinds k on k.kind = x.kind
      where x.owner = me and x.goods > 0 and (animals is null or x.id = any(animals)) order by x.id for update of x loop
    perform farm_give(me, r.good, r.goods);
    perform farm_count(me, 'kind:' || r.good, r.goods, null);
    total := total + r.goods;
    -- (each kind of goods' first: a keepsake on the Crop book's shelf)
    insert into farm_found (owner, crop, what, first_at, n) values (me, r.good, 'goods', farm_now(), 1)
      on conflict on constraint farm_found_pkey do update set n = farm_found.n + 1
      returning (farm_found.n = 1) into fresh;
    got := got || jsonb_build_array(jsonb_build_object('id', r.id, 'name', r.name, 'good', r.good, 'n', r.goods, 'first', fresh));
    update farm_animals set goods = 0 where owner = me and id = r.id;
  end loop;
  perform farm_count(me, 'collect', total, farm_day());
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('collected', got));
end $$;
revoke execute on function farm_collect(integer[], text) from public, anon;
grant execute on function farm_collect(integer[], text) to authenticated;

-- ----- The main tasks' progress: update 38's, "kinds of crop" counting crops only (never an animal's goods) -----
create or replace function farm_main_progress(me uuid, t farm_main_tasks) returns bigint
language sql stable set search_path = public as $$
  select case t.what
    when 'level' then (select level from farm_farms where owner = me)::bigint
    when 'plots' then (select plots from farm_farms where owner = me)::bigint
    when 'kinds' then (select count(*) from farm_totals where owner = me and what ~ '^kind:(veg|fruit|flower)\.' and n > 0)
    else coalesce((select n from farm_totals where owner = me and what = t.what), 0) end
$$;
revoke execute on function farm_main_progress(uuid, farm_main_tasks) from public, anon, authenticated;

-- ----- A day's counts: update 42's, and feeding the trough and collecting count as a played day -----
create or replace function farm_count(me uuid, w text, n integer, d date) returns void
language plpgsql security definer set search_path = public as $$
begin
  if n = 0 then return; end if;
  if d is not null and d >= farm_day() - 7 then
    insert into farm_counts (owner, day, what, n) values (me, d, w, n)
      on conflict (owner, day, what) do update set n = farm_counts.n + excluded.n;
  end if;
  insert into farm_totals (owner, what, n) values (me, w, n)
    on conflict (owner, what) do update set n = farm_totals.n + excluded.n;
  if n > 0 and d = farm_day() and w in ('plant', 'tend', 'harvest', 'feed', 'buy', 'sell', 'exchange', 'soil', 'feed_fast', 'buy_gems', 'collect', 'trough', 'animal') then
    perform farm_mark_day(me);
  end if;
end $$;
revoke execute on function farm_count(uuid, text, integer, date) from public, anon, authenticated;

-- ----- Selling: update 42's, and an animal's goods (at its kind's price); grass never -----
create or replace function farm_sell(items jsonb, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  a jsonb;
  k text;
  v jsonb;
  c farm_crops;
  n integer;
  times integer;
  total bigint := 0;
  count_all integer := 0;
  gp bigint;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  perform farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  if items is null or jsonb_typeof(items) <> 'object' or items = '{}' then raise exception 'Choose something to sell.'; end if;
  for k, v in select * from jsonb_each(items) loop
    -- (update 49: an animal's goods at its kind's price; grass is for the animals, never sold)
    if k ~ '^goods\.[a-z_]{1,30}$' then
      select k2.sell into gp from farm_animal_kinds k2 where k2.good = k;
      if not found then raise exception 'You can''t sell that.'; end if;
      if jsonb_typeof(v) <> 'number' or (v #>> '{}')::numeric > 1000000 then raise exception 'Choose how many to sell.'; end if;
      n := (v #>> '{}')::numeric;
      if n < 1 or n <> (v #>> '{}')::numeric then raise exception 'Choose how many to sell.'; end if;
      perform farm_give(me, k, -n);
      total := total + gp * n;
      count_all := count_all + n;
      continue;
    end if;
    if k !~ '^(veg|fruit|flower)\.[a-z_]{1,30}(~rare)?(~plump|~glowing)?$' then raise exception 'You can''t sell that.'; end if;
    select * into c from farm_crops where id = split_part(k, '~', 1);
    if not found then raise exception 'You can''t sell that.'; end if;
    if c.special = 'feed' then raise exception 'Grass is for your animals: put it in the trough.'; end if;
    if jsonb_typeof(v) <> 'number' then raise exception 'Choose how many to sell.'; end if;
    if (v #>> '{}')::numeric > 1000000 then raise exception 'Choose how many to sell.'; end if;
    n := (v #>> '{}')::numeric;
    if n < 1 or n <> (v #>> '{}')::numeric then raise exception 'Choose how many to sell.'; end if;
    times := (case when k like '%~rare%' then 2 else 1 end) * (case when k like '%~plump' then 2 when k like '%~glowing' then 3 else 1 end);
    perform farm_give(me, k, -n);
    total := total + c.sell * times * n;
    count_all := count_all + n;
  end loop;
  perform farm_pay(me, 'gold', total, 'Sold', req);
  perform farm_count(me, 'sell', count_all, farm_day());
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('sold', count_all, 'gold', total));
end $$;
revoke execute on function farm_sell(jsonb, text) from public, anon;
grant execute on function farm_sell(jsonb, text) to authenticated;

-- ----- Buying: update 48's, and grass seeds once you have the paddock -----
create or replace function farm_buy(crop_id text, n integer, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  c farm_crops;
  a jsonb;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  if crop_id = 'fertiliser.fast' then
    if n is null or n < 1 or n > 99 then raise exception 'Buy 1 to 99 bags at a time.'; end if;
    perform farm_pay(me, 'gems', -(5 * n), 'Fast fertiliser', req);
    perform farm_give(me, 'fertiliser.fast', n);
    perform farm_count(me, 'buy_gems', n, farm_day()); -- (not 'buy': no task is done by spending gems)
    return farm_answer(me, req, farm_json(me));
  end if;
  -- (stage L: a weed or a bug for tricks: farm gold by your level (the levels' trick), only once you have a real friend;
  -- never a task's count (not "buy": the main task "Buy 5 seeds"))
  if crop_id in ('trick.weed', 'trick.bug') then
    if n is null or n < 1 or n > 99 then raise exception 'Buy 1 to 99 at a time.'; end if;
    if not farm_any_real_friend(me) then
      raise exception 'Tricks open once you''ve been friends a day with someone who plays their farm.';
    end if;
    perform farm_pay(me, 'gold', -((select l.trick from farm_levels l where l.level = f.level) * n), case when crop_id = 'trick.weed' then 'Weeds' else 'Bugs' end, req);
    perform farm_give(me, crop_id, n);
    return farm_answer(me, req, farm_json(me));
  end if;
  select * into c from farm_crops where id = crop_id;
  -- (stage 4d: a precious seed: golden beans, never gold or gems)
  if found and c.special = 'precious' then
    if c.level > f.level then raise exception 'You can buy % seeds from level %.', coalesce(c.one, c.name), c.level; end if;
    if n is null or n < 1 or n > 99 then raise exception 'Buy 1 to 99 seeds at a time.'; end if;
    update farm_items set count = count - c.beans * n where owner = me and item = 'bean.golden' and count >= c.beans * n;
    if not found then raise exception 'Not enough golden beans.'; end if;
    perform farm_give(me, 'seed.' || c.id, n);
    perform farm_count(me, 'buy', n, farm_day());
    return farm_answer(me, req, farm_json(me));
  end if;
  -- (stage 4e: a giant's seed: farm gold, one held at a time, only with the big bed)
  if found and c.special = 'giant' then
    if f.bigbed is null then raise exception 'Giant seeds grow on the big bed: get it in the Shop first.'; end if;
    if c.level > f.level then raise exception 'You can buy % seeds from level %.', c.name, c.level; end if;
    if n is distinct from 1 then raise exception 'Giant seeds: one at a time.'; end if;
    if coalesce((select x.count from farm_items x where x.owner = me and x.item = 'seed.' || c.id), 0) >= 1 then
      raise exception 'You have a % seed already: plant it on the big bed.', lower(c.name);
    end if;
    perform farm_pay(me, 'gold', -c.seed, 'Giant seeds', req);
    perform farm_give(me, 'seed.' || c.id, 1);
    perform farm_count(me, 'buy', 1, farm_day());
    return farm_answer(me, req, farm_json(me));
  end if;
  -- (stage S: a special plant's seed: farm gold (never discounted), from its level, once its challenge is done)
  if found and c.special = 'plant' then
    if c.level > f.level then raise exception 'You can buy % seeds from level %.', coalesce(c.one, c.name), c.level; end if;
    if not exists (select 1 from farm_challenges h where h.owner = me and h.crop = c.id and h.done_at is not null) then
      raise exception 'Finish its challenge first: %.', farm_challenge_words(c);
    end if;
    if n is null or n < 1 or n > 99 then raise exception 'Buy 1 to 99 seeds at a time.'; end if;
    perform farm_pay(me, 'gold', -(c.seed * n), 'Special plants', req);
    perform farm_give(me, 'seed.' || c.id, n);
    perform farm_count(me, 'buy', n, farm_day());
    return farm_answer(me, req, farm_json(me));
  end if;
  -- (update 49: grass seeds: food for your animals, sold only once you have the paddock (the product owner))
  if found and c.special = 'feed' then
    if f.paddock is null then raise exception 'Grass seeds come once you have the paddock: grass is food for your animals.'; end if;
    if c.level > f.level then raise exception 'You can buy % seeds from level %.', c.name, c.level; end if;
    if n is null or n < 1 or n > 99 then raise exception 'Buy 1 to 99 seeds at a time.'; end if;
    perform farm_pay(me, 'gold', -(c.seed * n), 'Grass seeds', req);
    perform farm_give(me, 'seed.' || c.id, n);
    perform farm_count(me, 'buy', n, farm_day());
    return farm_answer(me, req, farm_json(me));
  end if;
  if not found or not c.for_sale then raise exception 'Those seeds aren''t for sale.'; end if;
  if c.level > f.level then raise exception 'You can buy % seeds from level %.', c.name, c.level; end if;
  if n is null or n < 1 or n > 99 then raise exception 'Buy 1 to 99 seeds at a time.'; end if;
  -- (stage S: the plant of the day at half price, rounded up)
  perform farm_pay(me, 'gold', -((case when c.id = farm_plant_of_day(farm_day(), f.level) then ceil(c.seed / 2.0)::bigint else c.seed end) * n), 'Seeds', req);
  perform farm_give(me, 'seed.' || c.id, n);
  perform farm_count(me, 'buy', n, farm_day());
  return farm_answer(me, req, farm_json(me));
end $$;
revoke execute on function farm_buy(text, integer, text) from public, anon;
grant execute on function farm_buy(text, integer, text) to authenticated;

-- ----- Acting on your plots: update 48's, and grass (planted as any; never lucky) -----
create or replace function farm_act(plot_list integer[], what text, crop_id text, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  p farm_plots;
  c farm_crops;
  pick farm_crops;
  answered jsonb;
  skipped jsonb := '[]';
  done jsonb := '[]';
  stage_at double precision[] := array[0, 0.1, 0.3, 0.6, 1];
  at timestamptz := farm_now();
  today date := farm_day();
  gained numeric := 0;
  tend_used integer; -- (tending's XP given today)
  give integer;
  reached jsonb;
  prog double precision;
  secs integer;
  st integer;
  n integer;
  i integer;
  kept integer;
  nt integer; -- (of those fixed, not friends' tricks: the XP and the count)
  add integer;
  pl integer;
  span double precision; -- (this crop's growing seconds, × its start soil's time)
  t farm_tiers; -- (the plot's soil)
  luck farm_mutations;
  roll double precision;
  lucky boolean;
  got_item text; -- (the fruit's item: plain, Plump or Glowing)
  got_xp numeric;
  ahead double precision;
  plant_rare boolean := false; -- (stage 4c: a rare seed planted)
  gold_now boolean := false;
  ready0 integer[]; -- (the collections ready to claim before a harvest)
  keep_new boolean; -- (stage 4d: a precious crop's first harvest: a keepsake, said in the harvest's card)
  b_fruit numeric; -- (stage S: the powers on a crop from the special plants beside it at its start)
  b_xp numeric;
  b_luck double precision;
  extra integer;
  gift_seed text; -- (the lantern tree's seeds)
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  answered := farm_answered(me, req);
  if answered is not null then return answered; end if;
  if what is null or what not in ('plant', 'tend', 'harvest', 'dig', 'feed', 'feed_fast') then raise exception 'The farm can''t do that.'; end if;
  -- (stage 4e: 24 plots and the big bed)
  if plot_list is null or cardinality(plot_list) = 0 or cardinality(plot_list) > 25 then raise exception 'Choose 1 to 25 plots.'; end if;
  -- (fast fertiliser: one crop at a time, never a row of them by dragging)
  if what = 'feed_fast' and cardinality(plot_list) > 1 then raise exception 'Fast fertiliser goes on one crop at a time.'; end if;
  if what = 'plant' then
    -- (stage 4c: crop_id can be a rare seed's (veg.potato~rare); a rare seed only of a crop that crops once)
    select * into pick from farm_crops where id = split_part(coalesce(crop_id, ''), '~', 1);
    if not found or (crop_id like '%~%' and crop_id <> pick.id || '~rare') then raise exception 'There are no seeds like that.'; end if;
    plant_rare := crop_id = pick.id || '~rare';
    if plant_rare and pick.harvests > 1 then raise exception 'Rare seeds are for crops that crop once.'; end if;
    if plant_rare and pick.special is not null then raise exception 'There are no seeds like that.'; end if;
  end if;
  if what = 'harvest' then ready0 := farm_ready_collections(me); end if;
  tend_used := case when f.tend_day = today then f.tend_xp else 0 end;
  for pl in select x from unnest(plot_list) with ordinality u(x, o) group by x order by min(o) loop
    select * into p from farm_plots where owner = me and plot = pl for update;
    if not found then
      skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', case when pl between 0 and 23 or pl = 100 then 'not yours yet' else 'no such plot' end));
      continue;
    end if;
    if what = 'plant' then
      if p.crop is not null then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'already planted')); continue; end if;
      -- (stage 4d: precious seeds aren't for sale (bought with beans) but are planted as any)
      -- (stage 4e: the big bed (plot 100) grows giants only, and giants only grow there)
      if (pl = 100) <> (coalesce(pick.special, '') = 'giant') then
        skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', case when pl = 100 then 'the big bed grows giants' else 'giants grow on the big bed' end));
        continue;
      end if;
      if (not pick.for_sale and coalesce(pick.special, '') not in ('precious', 'giant', 'plant', 'feed')) or pick.level > f.level then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'not open to you yet')); continue; end if;
      -- (stage S: one of each special plant planted at a time (spare seeds kept), so powers never stack)
      if pick.special = 'plant' and exists (select 1 from farm_plots q where q.owner = me and q.crop = pick.id) then
        skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'one at a time'));
        continue;
      end if;
      update farm_items set count = count - 1 where owner = me and item = 'seed.' || crop_id and count >= 1;
      if not found then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'no seeds left')); continue; end if;
      p := farm_start(p, pick, 0);
      p.planted_day := today;
      -- (stage 4c: a rare crop's golden rolled now, hidden till it's ripe: 1 in 100, or the 20th rare crop without one;
      -- the count moved here, where golden's decided (two rare crops growing at once keep the promise))
      gold_now := false;
      if plant_rare then
        -- (a dug rare seed's roll kept: used, not rolled again)
        select rare_held into gold_now from farm_farms where owner = me;
        if gold_now is not null then
          update farm_farms set rare_held = null where owner = me;
        else
          gold_now := farm_golden_roll() < 0.01 or (select rare_since_golden from farm_farms where owner = me) + 1 >= 20;
          update farm_farms set rare_since_golden = case when gold_now then 0 else rare_since_golden + 1 end where owner = me;
        end if;
      end if;
      update farm_plots set crop = p.crop, cycle = p.cycle, started = p.started, planted_day = p.planted_day, skip = 0, fed = 0,
        problems = p.problems, kinds = p.kinds, fixed = 0, tricks = 0, picked = 0, start_tier = p.start_tier, fast = false, boosts = p.boosts,
        rare = plant_rare, golden = plant_rare and gold_now where owner = me and plot = pl;
      perform farm_count(me, 'plant', 1, today);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', pick.id, 'rare', plant_rare));
      continue;
    end if;
    if p.crop is null then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nothing growing')); continue; end if;
    select * into c from farm_crops where id = p.crop;
    prog := farm_progress(p, c, at);
    secs := case when p.cycle > 0 and c.regrow > 0 then c.regrow else c.grow end;
    span := secs * coalesce((select k.time from farm_tiers k where k.tier = p.start_tier), 1)::double precision;
    select * into t from farm_tiers where tier = p.tier;
    if what = 'tend' then
      if prog >= 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'ripe: its care is settled')); continue; end if;
      n := 0;
      nt := 0;
      for i in 1 .. coalesce(array_length(p.problems, 1), 0) loop
        if p.problems[i] <= prog + 1e-9 and (p.fixed & (1 << (i - 1))) = 0 then
          p.fixed := p.fixed | (1 << (i - 1));
          n := n + 1;
          if (p.tricks & (1 << (i - 1))) = 0 then nt := nt + 1; end if;
        end if;
      end loop;
      if n = 0 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nothing to tend')); continue; end if;
      update farm_plots set fixed = p.fixed where owner = me and plot = pl;
      give := nt; -- (stage L: 1 XP for each natural problem, no daily cap)
      gained := gained + give;
      tend_used := tend_used + give;
      perform farm_count(me, 'tend', nt, today);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'fixed', n));
    elsif what = 'harvest' then
      if prog < 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'not ripe yet')); continue; end if;
      -- (one sum (stage 4a): the fruit × the soil, rounded, after care (farm_base, as a pick's), less what friends picked)
      n := farm_base(p, c);
      kept := greatest(0, n - p.picked);
      -- (stage S: the special plants beside it at its start: the honey bush's more fruit (before luck), marigolds' more XP,
      -- the clover's luck (one of each at a time, so never two of a kind))
      select coalesce(sum(k.power_n) filter (where k.power = 'fruit'), 0), coalesce(sum(k.power_n) filter (where k.power = 'xp'), 0),
        coalesce(max(k.power_n) filter (where k.power = 'luck'), 1)::double precision
        into b_fruit, b_xp, b_luck from farm_crops k where k.id = any(coalesce(p.boosts, '{}'::text[]));
      extra := round(kept * b_fruit)::integer;
      kept := kept + extra;
      -- (luck: one roll a crop of half an hour or more, each chance × the soil's luck; picks are never lucky)
      lucky := false;
      if c.grow >= 1800 and coalesce(c.special, '') not in ('giant', 'plant', 'feed') then -- (update 49: grass never rolls luck) -- (stage 4e: a giant's harvest is its own reward; stage S: a special plant's too)
        roll := farm_luck_roll();
        for luck in select * from farm_mutations order by sort loop
          if roll < luck.chance * coalesce(t.luck, 1) * b_luck then lucky := true; exit; end if;
          roll := roll - luck.chance * coalesce(t.luck, 1) * b_luck;
        end loop;
      end if;
      if not lucky then luck := null; end if;
      got_item := coalesce(case when c.special = 'giant' then c.base end, c.id) || case when p.rare then '~rare' else '' end; -- (stage 4c: a rare crop's fruit; 4e: a giant's, its base crop's)
      if luck.kind is not null then
        kept := kept * luck.qty; -- (Bountiful, Abundant: ×2, ×3 the fruit kept)
        if luck.price > 1 then got_item := got_item || '~' || luck.kind; end if; -- (Plump, Glowing: their own fruit)
        insert into farm_found (owner, crop, what, first_at, n) values (me, c.id, luck.kind, at, 1)
          on conflict on constraint farm_found_pkey do update set n = farm_found.n + 1;
      end if;
      if kept > 0 then perform farm_give(me, got_item, kept); end if;
      -- (stage 4d: a precious crop's harvests kept: its first one is a keepsake on the Crop book's shelf)
      keep_new := false;
      if c.special in ('precious', 'giant', 'plant') then -- (stage 4e: a giant's too; stage S: a special plant's)
        insert into farm_found (owner, crop, what, first_at, n) values (me, c.id, c.special, at, 1)
          on conflict on constraint farm_found_pkey do update set n = farm_found.n + 1
          returning (farm_found.n = 1) into keep_new;
      end if;
      -- (stage S: the lantern tree's seeds with each harvest: power_n of your grade's day crop (the day's gift's crop))
      gift_seed := null;
      if c.power = 'seeds' then
        select k.id into gift_seed from farm_crops k where k.for_sale and k.rhythm = 'day' and k.harvests = 1 and k.level <= f.level
          order by k.level desc, k.sort limit 1;
        if gift_seed is not null then perform farm_give(me, 'seed.' || gift_seed, c.power_n::integer); end if;
      end if;
      -- (stage S: each harvest counts toward the special plants' challenges open at your level)
      perform farm_challenge_step(me, c, luck.kind is not null, f.level);
      -- (stage 4c: a rare crop harvested; golden: 2 golden beans)
      if p.rare then
        update farm_farms set rare_harvests_since = case when p.golden then 0 else rare_harvests_since + 1 end where owner = me;
        insert into farm_found (owner, crop, what, first_at, n) values (me, c.id, 'rare', at, 1)
          on conflict on constraint farm_found_pkey do update set n = farm_found.n + 1;
        if p.golden then
          perform farm_give(me, 'bean.golden', 2);
          insert into farm_found (owner, crop, what, first_at, n) values (me, c.id, 'golden', at, 1)
            on conflict on constraint farm_found_pkey do update set n = farm_found.n + 1;
        end if;
      end if;
      got_xp := round(c.xp * coalesce(t.xp, 1) * (1 + b_xp), 2); -- (stage S: marigolds' more XP)
      gained := gained + got_xp;
      perform farm_count(me, 'harvest', 1, today);
      perform farm_count(me, 'kind:' || c.id, 1, null);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'fruit', kept, 'picked', p.picked,
        'lost', round(c.fruit * coalesce(t.crop, 1))::integer - n, 'xp', got_xp, 'luck', luck.kind, 'item', got_item,
        'rare', p.rare, 'golden', p.rare and p.golden, 'beans', case when p.rare and p.golden then 2 else 0 end,
        'keepsake', coalesce(keep_new, false), 'extra', extra, 'boosts', to_jsonb(coalesce(p.boosts, '{}'::text[])),
        'seeds', case when gift_seed is null then null else jsonb_build_object('crop', gift_seed, 'n', c.power_n::integer) end));
      if p.cycle + 1 < c.harvests then
        p := farm_start(p, c, p.cycle + 1);
        update farm_plots set cycle = p.cycle, started = p.started, skip = 0, fed = 0, problems = p.problems, kinds = p.kinds, fixed = 0, tricks = 0, picked = 0,
          start_tier = p.start_tier, fast = false, boosts = p.boosts, rare = false, golden = false where owner = me and plot = pl;
      else
        update farm_plots set crop = null, cycle = 0, started = null, planted_day = null, skip = 0, fed = 0, problems = '{}', kinds = '{}', fixed = 0, tricks = 0, picked = 0,
          fast = false, boosts = '{}', rare = false, golden = false where owner = me and plot = pl;
      end if;
    elsif what = 'dig' then
      -- (before it sprouts (the seed stage of its first crop): the seed back, and the day's planted count back)
      if p.cycle = 0 and prog < stage_at[2] and c.special is distinct from 'plant' then -- (stage S: a special plant's seed never comes back)
        -- (stage 4c: a rare seed comes back rare; its golden roll undone (the promise kept: a golden one's count back to 19))
        perform farm_give(me, 'seed.' || c.id || case when p.rare then '~rare' else '' end, 1);
        if p.rare then update farm_farms set rare_held = p.golden where owner = me; end if; -- (its roll kept for the next)
        perform farm_count(me, 'plant', -1, p.planted_day);
        done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'seed', true));
      else
        done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'seed', false));
      end if;
      update farm_plots set crop = null, cycle = 0, started = null, planted_day = null, skip = 0, fed = 0, problems = '{}', kinds = '{}', fixed = 0, tricks = 0, picked = 0,
        fast = false, boosts = '{}', rare = false, golden = false where owner = me and plot = pl;
    elsif what = 'feed' then
      if prog >= 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'ripe already')); continue; end if;
      st := 0;
      for i in 1 .. 4 loop
        if prog >= stage_at[i] - 1e-9 then st := i - 1; end if;
      end loop;
      if (p.fed & (1 << st)) <> 0 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'fed this stage')); continue; end if;
      -- (the rest of the stage, at most 4 hours, rounded half up as grow.js; under a second left: nothing to skip)
      add := round(least(14400, (stage_at[st + 2] - prog) * span)::numeric)::integer;
      if add < 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nearly ripe')); continue; end if;
      update farm_items set count = count - 1 where owner = me and item = 'fertiliser' and count >= 1;
      if not found then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'no fertiliser left')); continue; end if;
      update farm_plots set skip = skip + add, fed = fed | (1 << st) where owner = me and plot = pl;
      perform farm_count(me, 'feed', 1, today);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'skip', add));
    elsif what = 'feed_fast' then
      -- (fast fertiliser (stage 4a): 4 hours off at once (or all that's left), any stage; the problems that would have come
      -- in the time it skips are fixed with it (no XP: a bag never costs fruit to problems unseen); not on a crop with
      -- under half an hour left; stage L: as many bags as you have, no daily count)
      if prog >= 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'ripe already')); continue; end if;
      if c.special = 'plant' then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'special')); continue; end if; -- (stage S)
      if (1 - prog) * span < 1800 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nearly ripe')); continue; end if;
      add := round(least(14400, (1 - prog) * span)::numeric)::integer;
      update farm_items set count = count - 1 where owner = me and item = 'fertiliser.fast' and count >= 1;
      if not found then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'no fast fertiliser left')); continue; end if;
      ahead := least(1, prog + add / span);
      n := 0;
      for i in 1 .. coalesce(array_length(p.problems, 1), 0) loop
        if p.problems[i] > prog + 1e-9 and p.problems[i] <= ahead + 1e-9 and (p.fixed & (1 << (i - 1))) = 0 then
          p.fixed := p.fixed | (1 << (i - 1));
          n := n + 1;
        end if;
      end loop;
      update farm_plots set skip = skip + add, fixed = p.fixed, fast = true where owner = me and plot = pl;
      perform farm_count(me, 'feed_fast', 1, today);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'skip', add, 'fixed', n));
    end if;
  end loop;
  if what = 'tend' then update farm_farms set tend_day = today, tend_xp = tend_used where owner = me; end if;
  -- (who picked or tricked a crop that's gone (harvested, dug): no longer needed)
  if what in ('harvest', 'dig') then
    delete from farm_picks k where k.owner = me
      and not exists (select 1 from farm_plots q where q.owner = me and q.plot = k.plot and q.started = k.started);
    delete from farm_tricked k where k.owner = me
      and not exists (select 1 from farm_plots q where q.owner = me and q.plot = k.plot and q.started = k.started);
    -- (stage S: the gifts friends took from a special plant that's gone)
    delete from farm_gifts k where k.owner = me
      and not exists (select 1 from farm_plots q where q.owner = me and q.plot = k.plot and q.crop = k.crop and coalesce(q.planted_day, date '2000-01-01') = k.planted_day);
  end if;
  reached := farm_add_xp(me, gained, req);
  -- (stage 4c: the collections this harvest made ready to claim: said on its card)
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('done', done, 'skipped', skipped, 'levels', reached,
    'completed', case when what = 'harvest' then to_jsonb(array(select x from unnest(farm_ready_collections(me)) x where not x = any(ready0))) else '[]'::jsonb end));
end $$;
revoke execute on function farm_act(integer[], text, text, text) from public, anon;
grant execute on function farm_act(integer[], text, text, text) to authenticated;

-- ----- A trick: update 48's, never on grass -----
create or replace function farm_trick(friend_id uuid, plot_n integer, kind text, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  at timestamptz := farm_now();
  today date := farm_day();
  answered jsonb;
  mine farm_settings;
  p farm_plots;
  c farm_crops;
  prog double precision;
  len integer;
  b integer;
  tn integer := 0;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  perform farm_friend_ok(me, friend_id);
  if not exists (select 1 from farm_farms where owner = me) then raise exception 'Open your own farm first.'; end if;
  perform 1 from farm_farms where owner in (me, friend_id) order by owner for update;
  answered := farm_answered(me, req);
  if answered is not null then return answered; end if;
  if kind is null or kind not in ('weeds', 'bugs') then raise exception 'The farm can''t do that.'; end if;
  if not farm_real_friends(me, friend_id) then
    raise exception 'You can play tricks on a friend''s farm once you''ve been friends a day and you''ve both played your farms.';
  end if;
  select * into p from farm_plots where owner = friend_id and plot = plot_n for update;
  if not found or p.crop is null then raise exception 'Nothing''s growing there.'; end if;
  select * into c from farm_crops where id = p.crop;
  -- (stage 4d: no tricks on a precious crop: its beans are never put at risk by others)
  -- (stage S: nor on a special plant)
  if c.special = 'feed' then raise exception 'Grass is for your animals: no tricks on it.'; end if; -- (update 49)
  if c.special is not null then raise exception '% are only their owner''s: no tricks on them.', case c.special when 'giant' then 'Giant crops' when 'plant' then 'Special plants' else 'Precious crops' end; end if;
  prog := farm_progress(p, c, at);
  if prog >= 0.5 then raise exception 'Tricks only on a crop in the first half of its growing.'; end if;
  for b in 0 .. 15 loop
    if (p.tricks & (1 << b)) <> 0 then tn := tn + 1; end if;
  end loop;
  if exists (select 1 from farm_tricked k where k.owner = friend_id and k.plot = plot_n and k.started = p.started and k.friend = me and k.kind = farm_trick.kind) then
    raise exception 'You''ve put a % on that crop already.', case when kind = 'weeds' then 'weed' else 'bug' end;
  end if;
  if tn >= 3 then raise exception 'That crop has had all the tricks it can take.'; end if;
  -- (stage L: only on crops growing half an hour or more (as natural problems); then one from your bag, last of all)
  if c.grow < 1800 then raise exception 'Tricks only on crops that grow for half an hour or more.'; end if;
  update farm_items set count = count - 1 where owner = me and item = case when farm_trick.kind = 'weeds' then 'trick.weed' else 'trick.bug' end and count >= 1;
  if not found then raise exception 'You have no %.', farm_trick.kind; end if;
  len := coalesce(array_length(p.problems, 1), 0);
  -- (it comes now: a hair before now, so it shows at once)
  update farm_plots set problems = problems || greatest(0, prog - 0.00001)::real,
    kinds = kinds || (case when kind = 'weeds' then 1 else 2 end)::smallint, tricks = tricks | (1 << len)
    where owner = friend_id and plot = plot_n;
  insert into farm_tricked (owner, plot, started, friend, kind, at) values (friend_id, plot_n, p.started, me, kind, at);
  insert into farm_log (owner, who, what, plot, crop, n, at, kind) values (friend_id, me, 'trick', plot_n, c.id, 1, at, farm_trick.kind);
  -- (stage L: your bag's counts with the answer, as farm_pick's)
  return farm_answer(me, req, farm_visit_json(me, friend_id) || jsonb_build_object('tricked', plot_n, 'kind', farm_trick.kind,
    'me', jsonb_build_object('items', coalesce((select jsonb_object_agg(item, count) from farm_items where owner = me and count > 0), '{}'))));
end $$;
revoke execute on function farm_trick(uuid, integer, text, text) from public, anon;
grant execute on function farm_trick(uuid, integer, text, text) to authenticated;

-- ----- Your farm, as the page sees it: update 48's, and the ranch -----
create or replace function farm_json(me uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  f farm_farms;
  at timestamptz := farm_now();
  today date := farm_day();
  days date[];
  t farm_main_tasks;
begin
  select * into f from farm_farms where owner = me;
  select array_agg(d::date order by d) into days from generate_series(greatest(f.made_day, today - 6), today, interval '1 day') d;
  select * into t from farm_main_tasks where n = f.main;
  return jsonb_build_object(
    'now', at, 'day', today,
    'farm', jsonb_build_object('level', f.level, 'xp', f.xp, 'plots', f.plots, 'main', f.main, 'made_day', f.made_day,
      'room', floor(farm_room(f) * 100) / 100, 'room_day', (select room from farm_levels where level = f.level)),
    'wallet', coalesce((select jsonb_object_agg(money, balance) from farm_wallet where owner = me), '{}'),
    'items', coalesce((select jsonb_object_agg(item, count) from farm_items where owner = me and count > 0), '{}'),
    'plots', coalesce((select jsonb_agg(farm_plot_json(p, at) order by p.plot) from farm_plots p where p.owner = me), '[]'),
    'gifts', coalesce((select jsonb_agg(jsonb_build_object('day', d, 'gift', farm_gift_of(d)) order by d) from unnest(days) d
      where not exists (select 1 from farm_claims c where c.owner = me and c.what = 'gift:' || to_char(d, 'YYYY-MM-DD'))), '[]'),
    'tasks', coalesce((select jsonb_agg(jsonb_build_object('day', d, 'n', k.n, 'what', k.what, 'target', k.target,
      'done', farm_done_since(me, k.what, d)) order by d, k.n) from unnest(days) d, farm_tasks_of(d) k
      where not exists (select 1 from farm_claims c where c.owner = me and c.what = 'task:' || to_char(d, 'YYYY-MM-DD') || ':' || k.n)), '[]'),
    'main', case when t.n is null then null else to_jsonb(t) || jsonb_build_object('done', farm_main_progress(me, t)) end,
    'settings', farm_settings_json(me),
    'dogs', coalesce((select jsonb_agg(d.dog order by d.dog) from farm_dogs d where d.owner = me), '[]'),
    'guarded', farm_dog_guards(me),
    'dog_food', (select dog_food from farm_levels where level = f.level),
    'tricks_open', farm_any_real_friend(me), -- (stage L: the Shop's Tricks part opens with a real friend)
    'picked', coalesce((select jsonb_object_agg(q.plot, q.picked) from farm_plots q where q.owner = me and q.picked > 0), '{}'),
    'invited_by', farm_invited_by(me),
    'welcome', farm_welcome_waiting(me),
    -- (stage 4c: the rare seed gifts waiting (each gems day's, 4 weeks; none from before update 44), their crop at your level)
    'rare_gifts', coalesce((select jsonb_agg(jsonb_build_object('day', d::date, 'crop', farm_rare_crop(d::date, f.level), 'bean', f.level >= 40) order by d)
      from generate_series(greatest(f.made_day, coalesce(f.rare_from, f.made_day), today - 27), today, interval '1 day') d
      where farm_gift_of(d::date) = 'gems' and not exists (select 1 from farm_claims c where c.owner = me and c.what = 'rare:' || to_char(d, 'YYYY-MM-DD'))), '[]'),
    'counts', coalesce((select jsonb_object_agg(day, w) from (select day, jsonb_object_agg(what, n) w from farm_counts
      where owner = me and day >= today - 6 group by day) x), '{}'),
    -- (stage S: each special plant's challenge and how far along; the plant of the day at your level)
    'special', farm_special_json(me), 'plant_of_day', farm_plant_of_day(today, f.level),
    'ranch', farm_ranch_json(me)); -- (update 49)
end $$;
revoke execute on function farm_json(uuid) from public, anon, authenticated;

-- ----- A friend's farm, as you see it: update 48's, and their ranch -----
create or replace function farm_visit_json(me uuid, them uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  f farm_farms;
  s farm_settings := farm_settings_of(them);
  at timestamptz := farm_now();
  today date := farm_day();
  open_ boolean;
begin
  select * into f from farm_farms where owner = them;
  open_ := farm_real_friends(me, them);
  return jsonb_build_object(
    'now', at, 'day', today,
    'friend', jsonb_build_object('id', them, 'name', farm_name(them), 'level', f.level, 'plots', f.plots,
      'home', (select w.id from worlds w where w.owner = them order by w.created_at, w.id limit 1),
      'guarded', farm_dog_guards(them), 'tricks_ok', farm_tricks_ok(me, them)),
    'plots', coalesce((select jsonb_agg(farm_plot_json(p, at) || case when p.crop is null then '{}'::jsonb else jsonb_build_object('pick',
        jsonb_build_object('can', open_ and farm_plot_pickable(me, p, at),
          'mine', exists (select 1 from farm_picks k where k.owner = p.owner and k.plot = p.plot and k.started = p.started and k.friend = me and k.n > 0),
          'spotted', exists (select 1 from farm_picks k where k.owner = p.owner and k.plot = p.plot and k.started = p.started and k.friend = me and k.n = 0))) end || farm_gift_json(me, p) order by p.plot) from farm_plots p where p.owner = them), '[]'),
    'thanked', exists (select 1 from farm_friend_day where owner = me and friend = them and day = today and what = 'thanks'),
    'real', farm_real_friends(me, them),
    'ranch', farm_ranch_json(them)); -- (update 49: their animals to see and pet; never settled by a visit)
end $$;
revoke execute on function farm_visit_json(uuid, uuid) from public, anon, authenticated;

-- =====================================================================
-- The Farm: the ranch: sheep, cows, pigs, alpacas and room (update 50: docs/design/GARDEN_FARM_PRD.md, stage 5a2).
-- =====================================================================
-- (the numbers model's rows for update 50: node tools/farm-economy.mjs --sql50; don't edit by hand)
insert into farm_animal_kinds (kind, name, good, good_name, level, price, eats, every, sell, sort) values
  ('sheep', 'Sheep', 'goods.wool', 'Wool bundles', 20, 52000, 4, 10800, 2200, 3),
  ('cow', 'Cow', 'goods.milk', 'Milk bottles', 24, 66000, 5, 14400, 3700, 4),
  ('pig', 'Pig', 'goods.truffle', 'Truffles', 28, 83000, 5, 28800, 9200, 5),
  ('alpaca', 'Alpaca', 'goods.fleece', 'Fleece bundles', 32, 83000, 5, 21600, 6900, 6)
on conflict (kind) do update set name = excluded.name, good = excluded.good, good_name = excluded.good_name, level = excluded.level, price = excluded.price, eats = excluded.eats, every = excluded.every, sell = excluded.sell, sort = excluded.sort;
-- (end of the numbers model's rows for update 50)

-- ----- Room: the next step (in order, from its level, for farm gold); settled first (who eats changes); animals from
-- the meadow moved into the new places, the oldest first (named in the answer); a played day -----
create or replace function farm_buy_room(req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  a jsonb;
  step integer;
  lvl integer;
  cost bigint;
  nm text;
  free integer;
  moved jsonb := '[]';
  r record;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  if f.paddock is null then raise exception 'Get the paddock first: it''s in the Shop''s Ranch part.'; end if;
  step := f.paddock_room + 1;
  select x.level, x.price, x.name into lvl, cost, nm from (values (1, 18, 410000::bigint, 'A bigger shelter'), (2, 26, 440000::bigint, 'A hay barn'), (3, 34, 550000::bigint, 'A second shelter')) as x(n, level, price, name) where x.n = step;
  if not found then raise exception 'Your paddock has all the room it can: 10 places.'; end if;
  if f.level < lvl then raise exception '% comes at level %.', nm, lvl; end if;
  perform farm_ranch_settle(me);
  perform farm_pay(me, 'gold', -cost, nm, req);
  update farm_farms set paddock_room = step where owner = me;
  free := 4 + 2 * step - (select count(*) from farm_animals y where y.owner = me and y.place = 'paddock');
  for r in select x.id, x.name from farm_animals x where x.owner = me and x.place = 'meadow' order by x.bought_at, x.id limit greatest(free, 0) loop
    update farm_animals set place = 'paddock' where owner = me and id = r.id;
    moved := moved || to_jsonb(r.name);
  end loop;
  perform farm_mark_day(me); -- (a played day; never counted as an animal bought)
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('bought_room', jsonb_build_object('n', step, 'name', nm), 'moved_in', moved));
end $$;
revoke execute on function farm_buy_room(text) from public, anon;
grant execute on function farm_buy_room(text) to authenticated;

-- =====================================================================
-- The Farm: long grass, giant goods, acorns, the travelling merchant (update 51: docs/design/GARDEN_FARM_PRD.md, stage 5b1).
-- =====================================================================
-- ----- What the farm keeps: giant goods; acorns in the wallet and the ledger; the giant goods' keepsakes (`not valid`: a
-- re-run of an earlier update never fails on rows this one allows) -----
alter table farm_items drop constraint if exists farm_items_item_check;
alter table farm_items add constraint farm_items_item_check
  check (item ~ '^((veg|fruit|flower)\.[a-z_]{1,30}(~rare)?(~plump|~glowing)?|seed\.(veg|fruit|flower)\.[a-z_]{1,30}(~rare)?|fertiliser(\.fast)?|bean\.golden|trick\.(weed|bug)|goods\.[a-z_]{1,30}(~giant)?)$') not valid;
alter table farm_wallet drop constraint if exists farm_wallet_money_check;
alter table farm_wallet add constraint farm_wallet_money_check check (money in ('gold', 'gems', 'acorns')) not valid;
alter table farm_ledger drop constraint if exists farm_ledger_money_check;
alter table farm_ledger add constraint farm_ledger_money_check check (money in ('gold', 'gems', 'acorns')) not valid;
alter table farm_found drop constraint if exists farm_found_what_check;
alter table farm_found add constraint farm_found_what_check check (what in ('plump', 'glowing', 'bountiful', 'abundant', 'rare', 'golden', 'precious', 'giant', 'plant', 'goods', 'giant_good')) not valid;

-- ----- Each kind's acorns a giant; each farm's count of each kind's goods since its last giant -----
alter table farm_animal_kinds add column if not exists acorns integer not null default 1 check (acorns >= 0);
create table if not exists farm_giant_counts (
  owner uuid not null references profiles (id) on delete cascade,
  kind text not null references farm_animal_kinds (kind),
  since integer not null default 0 check (since >= 0),
  primary key (owner, kind)
);
alter table farm_giant_counts enable row level security;
-- (the merchant's days: the days you open your farm from when you have the paddock, and the one last counted; each visit's
-- rare seed fixed when it starts, the next visit's chosen then too)
alter table farm_farms add column if not exists merchant_days integer not null default 0 check (merchant_days >= 0);
alter table farm_farms add column if not exists merchant_day date;
alter table farm_farms add column if not exists merchant_visit integer;
alter table farm_farms add column if not exists merchant_crop text;
alter table farm_farms add column if not exists merchant_next text;
revoke all on farm_giant_counts from authenticated, anon;

-- (the numbers model's rows for update 51: node tools/farm-economy.mjs --sql51; don't edit by hand)
insert into farm_crops (id, name, kind, level, rhythm, label, grow, regrow, harvests, fruit, sell, seed, xp, stage, for_sale, sort, special, beans, base, size, one, power, power_n, challenge, target) values
  ('veg.long_grass', 'Long grass', 'veg', 15, 'week', 'once a week, 3 crops', 540000, 540000, 3, 84, 0, 37000, 705.6, '5b1', false, 43, 'feed', 0, null, 0, null, null, 0, null, 0)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, level = excluded.level, rhythm = excluded.rhythm, label = excluded.label, grow = excluded.grow, regrow = excluded.regrow, harvests = excluded.harvests, fruit = excluded.fruit, sell = excluded.sell, seed = excluded.seed, xp = excluded.xp, stage = excluded.stage, for_sale = excluded.for_sale, sort = excluded.sort, special = excluded.special, beans = excluded.beans, base = excluded.base, size = excluded.size, one = excluded.one, power = excluded.power, power_n = excluded.power_n, challenge = excluded.challenge, target = excluded.target;
update farm_animal_kinds set acorns = 1 where kind = 'chicken';
update farm_animal_kinds set acorns = 2 where kind = 'duck';
update farm_animal_kinds set acorns = 3 where kind = 'sheep';
update farm_animal_kinds set acorns = 5 where kind = 'cow';
update farm_animal_kinds set acorns = 10 where kind = 'pig';
update farm_animal_kinds set acorns = 8 where kind = 'alpaca';
-- (end of the numbers model's rows for update 51)

-- ----- The giant roll (a function of its own: the SQL test replaces it) -----
create or replace function farm_giant_roll() returns double precision language sql volatile as $$ select random() $$;
revoke execute on function farm_giant_roll() from public, anon, authenticated;

-- ----- The merchant's days: counted when you open your farm (once a day, from when you have the paddock); a new visit's
-- rare seed fixed then (the next visit's chosen as it starts, so what it will bring is what it brings) -----
create or replace function farm_merchant_open(me uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  f farm_farms;
  p integer;
  v integer;
begin
  select * into f from farm_farms where owner = me;
  if f.paddock is null or f.merchant_day is not distinct from farm_day() then return; end if;
  p := f.merchant_days + 1;
  v := (p - 1) / 3;
  update farm_farms set merchant_days = p, merchant_day = farm_day(),
    merchant_crop = case when f.merchant_visit is not distinct from v then f.merchant_crop
      else coalesce(case when f.merchant_visit = v - 1 then f.merchant_next end, farm_rare_crop(date '2026-01-01' + v * 7, f.level)) end,
    merchant_next = case when f.merchant_visit is not distinct from v then f.merchant_next else farm_rare_crop(date '2026-01-01' + (v + 1) * 7, f.level) end,
    merchant_visit = v
    where owner = me;
end $$;
revoke execute on function farm_merchant_open(uuid) from public, anon, authenticated;

-- ----- The travelling merchant: once you have the paddock; here when (day − 1) mod 3 < 2; this visit's stock and the
-- next's (shown while it's away: never a countdown); today counted if the farm hasn't been opened yet today -----
create or replace function farm_merchant_json(me uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  f farm_farms;
  p integer;
  v integer;
  crop text;
  next_crop text;
begin
  select * into f from farm_farms where owner = me;
  if f.paddock is null then return null; end if;
  p := f.merchant_days + case when f.merchant_day is distinct from farm_day() then 1 else 0 end;
  v := (p - 1) / 3;
  -- (this visit's fixed crop; a visit not opened yet today: the one chosen as next when the last began (a page open past
  -- midnight sees what it will be sold), else by the turn at your level)
  crop := case when f.merchant_visit is not distinct from v then f.merchant_crop
    when f.merchant_visit = v - 1 and f.merchant_next is not null then f.merchant_next
    else farm_rare_crop(date '2026-01-01' + v * 7, f.level) end;
  next_crop := case when f.merchant_visit is not distinct from v then f.merchant_next else farm_rare_crop(date '2026-01-01' + (v + 1) * 7, f.level) end;
  return jsonb_build_object('day', p, 'visit', v, 'here', (p - 1) % 3 < 2,
    'stock', case when crop is null then '[]'::jsonb else jsonb_build_array(jsonb_build_object('thing', 'rare:' || crop, 'crop', crop, 'acorns', 90)) end,
    'next', case when next_crop is null then '[]'::jsonb else jsonb_build_array(jsonb_build_object('thing', 'rare:' || next_crop, 'crop', next_crop, 'acorns', 90)) end);
end $$;
revoke execute on function farm_merchant_json(uuid) from public, anon, authenticated;

-- ----- Buying from the merchant: only this visit's stock, while it's here, at its price in acorns; a rare seed only
-- while you hold none (the weekly gift's count too); a played day -----
create or replace function farm_merchant_buy(thing text, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  a jsonb;
  m jsonb;
  it jsonb;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  if f.paddock is null then raise exception 'Get the paddock first: it''s in the Shop''s Ranch part.'; end if;
  perform farm_merchant_open(me); -- (a page open past midnight: today counted)
  m := farm_merchant_json(me);
  if not (m ->> 'here')::boolean then raise exception 'The merchant is away today: back the next day you play.'; end if;
  select x into it from jsonb_array_elements(m -> 'stock') x where x ->> 'thing' = thing;
  if it is null then raise exception 'The merchant hasn''t that today.'; end if;
  if thing like 'rare:%' then
    if exists (select 1 from farm_items i where i.owner = me and i.item like 'seed.%~rare' and i.count > 0) then raise exception 'You have a rare seed already: plant it first.'; end if;
    perform farm_pay(me, 'acorns', -(it ->> 'acorns')::bigint, 'The merchant: a rare seed', req);
    perform farm_give(me, 'seed.' || (it ->> 'crop') || '~rare', 1);
  end if;
  perform farm_mark_day(me);
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('bought', thing));
end $$;
revoke execute on function farm_merchant_buy(text, text) from public, anon;
grant execute on function farm_merchant_buy(text, text) to authenticated;

-- ----- Buying the paddock: update 49's, and the merchant's first day counted -----
create or replace function farm_buy_paddock(req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  a jsonb;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  if f.paddock is not null then raise exception 'You have the paddock already.'; end if;
  if f.level < 15 then raise exception 'The paddock comes at level 15.'; end if;
  perform farm_pay(me, 'gold', -720000, 'The paddock', req);
  update farm_farms set paddock = farm_now(), trough = 1800000, settled_at = to_timestamp(floor(extract(epoch from farm_now()))), trough_out = null where owner = me;
  perform farm_merchant_open(me); -- (update 51: the merchant's first day, its first visit fixed)
  return farm_answer(me, req, farm_json(me));
end $$;
revoke execute on function farm_buy_paddock(text) from public, anon;
grant execute on function farm_buy_paddock(text) to authenticated;

-- ----- Opening your farm: update 49's, and the merchant's days counted -----
create or replace function farm_get() returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  r record;
  rewards jsonb := '[]';
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  insert into farm_farms (owner, room_at, made_at, made_day) values (me, farm_now(), farm_now(), farm_day())
    on conflict (owner) do nothing;
  if found then
    insert into farm_plots (owner, plot) select me, g from generate_series(0, 5) g on conflict do nothing;
    perform farm_pay(me, 'gold', 6000, 'A new farm', null);
    perform farm_pay(me, 'gems', 0, 'A new farm', null);
    perform farm_give(me, 'seed.veg.potato', 6);
    perform farm_give(me, 'seed.veg.radish', 12);
  end if;
  perform farm_lock(me);
  perform farm_ranch_settle(me); -- (update 49: the ranch's goods built up since, settled first)
  perform farm_merchant_open(me); -- (update 51: the merchant's days: today's counted on opening)
  -- (update 41: an invite's reward, settled only in the inviter's own call: a friend you invited has played their farm on
  -- 3 days, and you're real friends (not blocked either way); 2 bags of fertiliser and 10 gems; at most 5 in all)
  for r in select i.invitee from farm_invites i where i.inviter = me and i.rewarded_at is null
      and coalesce((select t.n from farm_totals t where t.owner = i.invitee and t.what = 'days'), 0) >= 3
      and farm_real_friends(me, i.invitee) and not is_blocked_between(me, i.invitee) order by i.at loop
    exit when (select count(*) from farm_invites x where x.inviter = me and x.rewarded_at is not null) >= 5;
    update farm_invites set rewarded_at = farm_now() where inviter = me and invitee = r.invitee;
    perform farm_give(me, 'fertiliser', 2);
    perform farm_pay(me, 'gems', 10, 'Thanks for inviting a friend', null);
    rewards := rewards || jsonb_build_array(farm_name(r.invitee));
  end loop;
  -- (update 41: the welcome back, offered when it's earned (farm_offer_welcome))
  perform farm_offer_welcome(me);
  -- (keeping only what's needed: the ledger 90 days, answers a day, the day's counts 8 days; and everyone's farm logs 7
  -- days and friends' day counts 8, whoever opens a farm: a player who stops playing doesn't keep collecting who visited)
  delete from farm_ledger where owner = me and at < farm_now() - interval '90 days';
  delete from farm_requests where owner = me and at < farm_now() - interval '1 day';
  delete from farm_counts where owner = me and day < farm_day() - 8;
  delete from farm_log where at < farm_now() - interval '7 days';
  delete from farm_friend_day where day < farm_day() - 8;
  return farm_json(me) || jsonb_build_object('invite_rewards', rewards);
end $$;
revoke execute on function farm_get() from public, anon;
grant execute on function farm_get() to authenticated;

-- ----- Collecting: update 49's, and each good rolled giant (1 in 50, surely at 74 of its kind in a row): a giant item,
-- its kind's acorns, its first a keepsake; the count kept per kind; a giant counted as its good -----
create or replace function farm_collect(animals integer[], req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  a jsonb;
  r record;
  got jsonb := '[]';
  total integer := 0;
  fresh boolean;
  gfresh boolean;
  since integer;
  giants integer;
  i integer;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  perform farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  perform farm_ranch_settle(me);
  for r in select x.id, x.name, x.goods, k.good, k.kind, k.acorns from farm_animals x join farm_animal_kinds k on k.kind = x.kind
      where x.owner = me and x.goods > 0 and (animals is null or x.id = any(animals)) order by x.id for update of x loop
    since := coalesce((select g.since from farm_giant_counts g where g.owner = me and g.kind = r.kind), 0);
    giants := 0;
    for i in 1 .. r.goods loop
      since := since + 1;
      if since >= 74 or farm_giant_roll() < 0.020000 then
        giants := giants + 1;
        since := 0;
      end if;
    end loop;
    insert into farm_giant_counts (owner, kind, since) values (me, r.kind, since)
      on conflict (owner, kind) do update set since = excluded.since;
    if r.goods > giants then perform farm_give(me, r.good, r.goods - giants); end if;
    gfresh := false;
    if giants > 0 then
      perform farm_give(me, r.good || '~giant', giants);
      if r.acorns > 0 then perform farm_pay(me, 'acorns', giants::bigint * r.acorns, 'Giant goods', req); end if;
      insert into farm_found (owner, crop, what, first_at, n) values (me, r.good, 'giant_good', farm_now(), giants)
        on conflict on constraint farm_found_pkey do update set n = farm_found.n + excluded.n
        returning (farm_found.n = giants) into gfresh;
    end if;
    perform farm_count(me, 'kind:' || r.good, r.goods, null);
    total := total + r.goods;
    -- (each kind of goods' first: a keepsake on the Crop book's shelf)
    insert into farm_found (owner, crop, what, first_at, n) values (me, r.good, 'goods', farm_now(), 1)
      on conflict on constraint farm_found_pkey do update set n = farm_found.n + 1
      returning (farm_found.n = 1) into fresh;
    got := got || jsonb_build_array(jsonb_build_object('id', r.id, 'name', r.name, 'good', r.good, 'n', r.goods, 'first', fresh,
      'giants', giants, 'acorns', giants * r.acorns, 'giant_first', gfresh));
    update farm_animals set goods = 0 where owner = me and id = r.id;
  end loop;
  perform farm_count(me, 'collect', total, farm_day());
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('collected', got));
end $$;
revoke execute on function farm_collect(integer[], text) from public, anon;
grant execute on function farm_collect(integer[], text) to authenticated;

-- ----- The trough: update 49's, and both grasses from the warehouse (grass first, then long grass; a long grass is a
-- grass in the trough) -----
create or replace function farm_trough(what text, n integer, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  a jsonb;
  have integer;
  short integer;
  put integer;
  from_short integer;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  if f.paddock is null then raise exception 'Get the paddock first: it''s in the Shop''s Ranch part.'; end if;
  if what is null or what not in ('grass', 'bale') then raise exception 'The farm can''t do that.'; end if;
  perform farm_ranch_settle(me);
  if what = 'grass' then
    short := coalesce((select x.count from farm_items x where x.owner = me and x.item = 'veg.grass'), 0);
    have := short + coalesce((select x.count from farm_items x where x.owner = me and x.item = 'veg.long_grass'), 0);
    put := coalesce(n, have);
    if put < 1 or put > have then raise exception 'You have % grass: grow some on your field.', have; end if;
    from_short := least(put, short);
    if from_short > 0 then perform farm_give(me, 'veg.grass', -from_short); end if;
    if put > from_short then perform farm_give(me, 'veg.long_grass', -(put - from_short)); end if;
    update farm_farms set trough = trough + put::bigint * 60000, trough_out = null where owner = me;
  else
    if n is null or n < 1 or n > 20 then raise exception 'Buy 1 to 20 bales at a time.'; end if;
    perform farm_pay(me, 'gold', -(59000::bigint * n), 'Bales of grass', req);
    put := 12 * n;
    update farm_farms set trough = trough + put::bigint * 60000, trough_out = null where owner = me;
  end if;
  perform farm_count(me, 'trough', 1, farm_day());
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('fed', put));
end $$;
revoke execute on function farm_trough(text, integer, text) from public, anon;
grant execute on function farm_trough(text, integer, text) to authenticated;

-- ----- Selling: update 49's, and a giant good at 2 × its good's price -----
create or replace function farm_sell(items jsonb, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  a jsonb;
  k text;
  v jsonb;
  c farm_crops;
  n integer;
  times integer;
  total bigint := 0;
  count_all integer := 0;
  gp bigint;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  perform farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  if items is null or jsonb_typeof(items) <> 'object' or items = '{}' then raise exception 'Choose something to sell.'; end if;
  for k, v in select * from jsonb_each(items) loop
    -- (update 49: an animal's goods at its kind's price; grass is for the animals, never sold)
    if k ~ '^goods\.[a-z_]{1,30}(~giant)?$' then
      select k2.sell * case when k like '%~giant' then 2 else 1 end into gp from farm_animal_kinds k2 where k2.good = split_part(k, '~', 1); -- (update 51: a giant good 2 ×)
      if not found then raise exception 'You can''t sell that.'; end if;
      if jsonb_typeof(v) <> 'number' or (v #>> '{}')::numeric > 1000000 then raise exception 'Choose how many to sell.'; end if;
      n := (v #>> '{}')::numeric;
      if n < 1 or n <> (v #>> '{}')::numeric then raise exception 'Choose how many to sell.'; end if;
      perform farm_give(me, k, -n);
      total := total + gp * n;
      count_all := count_all + n;
      continue;
    end if;
    if k !~ '^(veg|fruit|flower)\.[a-z_]{1,30}(~rare)?(~plump|~glowing)?$' then raise exception 'You can''t sell that.'; end if;
    select * into c from farm_crops where id = split_part(k, '~', 1);
    if not found then raise exception 'You can''t sell that.'; end if;
    if c.special = 'feed' then raise exception 'Grass is for your animals: put it in the trough.'; end if;
    if jsonb_typeof(v) <> 'number' then raise exception 'Choose how many to sell.'; end if;
    if (v #>> '{}')::numeric > 1000000 then raise exception 'Choose how many to sell.'; end if;
    n := (v #>> '{}')::numeric;
    if n < 1 or n <> (v #>> '{}')::numeric then raise exception 'Choose how many to sell.'; end if;
    times := (case when k like '%~rare%' then 2 else 1 end) * (case when k like '%~plump' then 2 when k like '%~glowing' then 3 else 1 end);
    perform farm_give(me, k, -n);
    total := total + c.sell * times * n;
    count_all := count_all + n;
  end loop;
  perform farm_pay(me, 'gold', total, 'Sold', req);
  perform farm_count(me, 'sell', count_all, farm_day());
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('sold', count_all, 'gold', total));
end $$;
revoke execute on function farm_sell(jsonb, text) from public, anon;
grant execute on function farm_sell(jsonb, text) to authenticated;

-- ----- Acting on your plots: update 49's, and fast fertiliser never on grass -----
create or replace function farm_act(plot_list integer[], what text, crop_id text, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  p farm_plots;
  c farm_crops;
  pick farm_crops;
  answered jsonb;
  skipped jsonb := '[]';
  done jsonb := '[]';
  stage_at double precision[] := array[0, 0.1, 0.3, 0.6, 1];
  at timestamptz := farm_now();
  today date := farm_day();
  gained numeric := 0;
  tend_used integer; -- (tending's XP given today)
  give integer;
  reached jsonb;
  prog double precision;
  secs integer;
  st integer;
  n integer;
  i integer;
  kept integer;
  nt integer; -- (of those fixed, not friends' tricks: the XP and the count)
  add integer;
  pl integer;
  span double precision; -- (this crop's growing seconds, × its start soil's time)
  t farm_tiers; -- (the plot's soil)
  luck farm_mutations;
  roll double precision;
  lucky boolean;
  got_item text; -- (the fruit's item: plain, Plump or Glowing)
  got_xp numeric;
  ahead double precision;
  plant_rare boolean := false; -- (stage 4c: a rare seed planted)
  gold_now boolean := false;
  ready0 integer[]; -- (the collections ready to claim before a harvest)
  keep_new boolean; -- (stage 4d: a precious crop's first harvest: a keepsake, said in the harvest's card)
  b_fruit numeric; -- (stage S: the powers on a crop from the special plants beside it at its start)
  b_xp numeric;
  b_luck double precision;
  extra integer;
  gift_seed text; -- (the lantern tree's seeds)
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  answered := farm_answered(me, req);
  if answered is not null then return answered; end if;
  if what is null or what not in ('plant', 'tend', 'harvest', 'dig', 'feed', 'feed_fast') then raise exception 'The farm can''t do that.'; end if;
  -- (stage 4e: 24 plots and the big bed)
  if plot_list is null or cardinality(plot_list) = 0 or cardinality(plot_list) > 25 then raise exception 'Choose 1 to 25 plots.'; end if;
  -- (fast fertiliser: one crop at a time, never a row of them by dragging)
  if what = 'feed_fast' and cardinality(plot_list) > 1 then raise exception 'Fast fertiliser goes on one crop at a time.'; end if;
  if what = 'plant' then
    -- (stage 4c: crop_id can be a rare seed's (veg.potato~rare); a rare seed only of a crop that crops once)
    select * into pick from farm_crops where id = split_part(coalesce(crop_id, ''), '~', 1);
    if not found or (crop_id like '%~%' and crop_id <> pick.id || '~rare') then raise exception 'There are no seeds like that.'; end if;
    plant_rare := crop_id = pick.id || '~rare';
    if plant_rare and pick.harvests > 1 then raise exception 'Rare seeds are for crops that crop once.'; end if;
    if plant_rare and pick.special is not null then raise exception 'There are no seeds like that.'; end if;
  end if;
  if what = 'harvest' then ready0 := farm_ready_collections(me); end if;
  tend_used := case when f.tend_day = today then f.tend_xp else 0 end;
  for pl in select x from unnest(plot_list) with ordinality u(x, o) group by x order by min(o) loop
    select * into p from farm_plots where owner = me and plot = pl for update;
    if not found then
      skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', case when pl between 0 and 23 or pl = 100 then 'not yours yet' else 'no such plot' end));
      continue;
    end if;
    if what = 'plant' then
      if p.crop is not null then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'already planted')); continue; end if;
      -- (stage 4d: precious seeds aren't for sale (bought with beans) but are planted as any)
      -- (stage 4e: the big bed (plot 100) grows giants only, and giants only grow there)
      if (pl = 100) <> (coalesce(pick.special, '') = 'giant') then
        skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', case when pl = 100 then 'the big bed grows giants' else 'giants grow on the big bed' end));
        continue;
      end if;
      if (not pick.for_sale and coalesce(pick.special, '') not in ('precious', 'giant', 'plant', 'feed')) or pick.level > f.level then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'not open to you yet')); continue; end if;
      -- (stage S: one of each special plant planted at a time (spare seeds kept), so powers never stack)
      if pick.special = 'plant' and exists (select 1 from farm_plots q where q.owner = me and q.crop = pick.id) then
        skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'one at a time'));
        continue;
      end if;
      update farm_items set count = count - 1 where owner = me and item = 'seed.' || crop_id and count >= 1;
      if not found then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'no seeds left')); continue; end if;
      p := farm_start(p, pick, 0);
      p.planted_day := today;
      -- (stage 4c: a rare crop's golden rolled now, hidden till it's ripe: 1 in 100, or the 20th rare crop without one;
      -- the count moved here, where golden's decided (two rare crops growing at once keep the promise))
      gold_now := false;
      if plant_rare then
        -- (a dug rare seed's roll kept: used, not rolled again)
        select rare_held into gold_now from farm_farms where owner = me;
        if gold_now is not null then
          update farm_farms set rare_held = null where owner = me;
        else
          gold_now := farm_golden_roll() < 0.01 or (select rare_since_golden from farm_farms where owner = me) + 1 >= 20;
          update farm_farms set rare_since_golden = case when gold_now then 0 else rare_since_golden + 1 end where owner = me;
        end if;
      end if;
      update farm_plots set crop = p.crop, cycle = p.cycle, started = p.started, planted_day = p.planted_day, skip = 0, fed = 0,
        problems = p.problems, kinds = p.kinds, fixed = 0, tricks = 0, picked = 0, start_tier = p.start_tier, fast = false, boosts = p.boosts,
        rare = plant_rare, golden = plant_rare and gold_now where owner = me and plot = pl;
      perform farm_count(me, 'plant', 1, today);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', pick.id, 'rare', plant_rare));
      continue;
    end if;
    if p.crop is null then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nothing growing')); continue; end if;
    select * into c from farm_crops where id = p.crop;
    prog := farm_progress(p, c, at);
    secs := case when p.cycle > 0 and c.regrow > 0 then c.regrow else c.grow end;
    span := secs * coalesce((select k.time from farm_tiers k where k.tier = p.start_tier), 1)::double precision;
    select * into t from farm_tiers where tier = p.tier;
    if what = 'tend' then
      if prog >= 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'ripe: its care is settled')); continue; end if;
      n := 0;
      nt := 0;
      for i in 1 .. coalesce(array_length(p.problems, 1), 0) loop
        if p.problems[i] <= prog + 1e-9 and (p.fixed & (1 << (i - 1))) = 0 then
          p.fixed := p.fixed | (1 << (i - 1));
          n := n + 1;
          if (p.tricks & (1 << (i - 1))) = 0 then nt := nt + 1; end if;
        end if;
      end loop;
      if n = 0 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nothing to tend')); continue; end if;
      update farm_plots set fixed = p.fixed where owner = me and plot = pl;
      give := nt; -- (stage L: 1 XP for each natural problem, no daily cap)
      gained := gained + give;
      tend_used := tend_used + give;
      perform farm_count(me, 'tend', nt, today);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'fixed', n));
    elsif what = 'harvest' then
      if prog < 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'not ripe yet')); continue; end if;
      -- (one sum (stage 4a): the fruit × the soil, rounded, after care (farm_base, as a pick's), less what friends picked)
      n := farm_base(p, c);
      kept := greatest(0, n - p.picked);
      -- (stage S: the special plants beside it at its start: the honey bush's more fruit (before luck), marigolds' more XP,
      -- the clover's luck (one of each at a time, so never two of a kind))
      select coalesce(sum(k.power_n) filter (where k.power = 'fruit'), 0), coalesce(sum(k.power_n) filter (where k.power = 'xp'), 0),
        coalesce(max(k.power_n) filter (where k.power = 'luck'), 1)::double precision
        into b_fruit, b_xp, b_luck from farm_crops k where k.id = any(coalesce(p.boosts, '{}'::text[]));
      extra := round(kept * b_fruit)::integer;
      kept := kept + extra;
      -- (luck: one roll a crop of half an hour or more, each chance × the soil's luck; picks are never lucky)
      lucky := false;
      if c.grow >= 1800 and coalesce(c.special, '') not in ('giant', 'plant', 'feed') then -- (update 49: grass never rolls luck) -- (stage 4e: a giant's harvest is its own reward; stage S: a special plant's too)
        roll := farm_luck_roll();
        for luck in select * from farm_mutations order by sort loop
          if roll < luck.chance * coalesce(t.luck, 1) * b_luck then lucky := true; exit; end if;
          roll := roll - luck.chance * coalesce(t.luck, 1) * b_luck;
        end loop;
      end if;
      if not lucky then luck := null; end if;
      got_item := coalesce(case when c.special = 'giant' then c.base end, c.id) || case when p.rare then '~rare' else '' end; -- (stage 4c: a rare crop's fruit; 4e: a giant's, its base crop's)
      if luck.kind is not null then
        kept := kept * luck.qty; -- (Bountiful, Abundant: ×2, ×3 the fruit kept)
        if luck.price > 1 then got_item := got_item || '~' || luck.kind; end if; -- (Plump, Glowing: their own fruit)
        insert into farm_found (owner, crop, what, first_at, n) values (me, c.id, luck.kind, at, 1)
          on conflict on constraint farm_found_pkey do update set n = farm_found.n + 1;
      end if;
      if kept > 0 then perform farm_give(me, got_item, kept); end if;
      -- (stage 4d: a precious crop's harvests kept: its first one is a keepsake on the Crop book's shelf)
      keep_new := false;
      if c.special in ('precious', 'giant', 'plant') then -- (stage 4e: a giant's too; stage S: a special plant's)
        insert into farm_found (owner, crop, what, first_at, n) values (me, c.id, c.special, at, 1)
          on conflict on constraint farm_found_pkey do update set n = farm_found.n + 1
          returning (farm_found.n = 1) into keep_new;
      end if;
      -- (stage S: the lantern tree's seeds with each harvest: power_n of your grade's day crop (the day's gift's crop))
      gift_seed := null;
      if c.power = 'seeds' then
        select k.id into gift_seed from farm_crops k where k.for_sale and k.rhythm = 'day' and k.harvests = 1 and k.level <= f.level
          order by k.level desc, k.sort limit 1;
        if gift_seed is not null then perform farm_give(me, 'seed.' || gift_seed, c.power_n::integer); end if;
      end if;
      -- (stage S: each harvest counts toward the special plants' challenges open at your level)
      perform farm_challenge_step(me, c, luck.kind is not null, f.level);
      -- (stage 4c: a rare crop harvested; golden: 2 golden beans)
      if p.rare then
        update farm_farms set rare_harvests_since = case when p.golden then 0 else rare_harvests_since + 1 end where owner = me;
        insert into farm_found (owner, crop, what, first_at, n) values (me, c.id, 'rare', at, 1)
          on conflict on constraint farm_found_pkey do update set n = farm_found.n + 1;
        if p.golden then
          perform farm_give(me, 'bean.golden', 2);
          insert into farm_found (owner, crop, what, first_at, n) values (me, c.id, 'golden', at, 1)
            on conflict on constraint farm_found_pkey do update set n = farm_found.n + 1;
        end if;
      end if;
      got_xp := round(c.xp * coalesce(t.xp, 1) * (1 + b_xp), 2); -- (stage S: marigolds' more XP)
      gained := gained + got_xp;
      perform farm_count(me, 'harvest', 1, today);
      perform farm_count(me, 'kind:' || c.id, 1, null);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'fruit', kept, 'picked', p.picked,
        'lost', round(c.fruit * coalesce(t.crop, 1))::integer - n, 'xp', got_xp, 'luck', luck.kind, 'item', got_item,
        'rare', p.rare, 'golden', p.rare and p.golden, 'beans', case when p.rare and p.golden then 2 else 0 end,
        'keepsake', coalesce(keep_new, false), 'extra', extra, 'boosts', to_jsonb(coalesce(p.boosts, '{}'::text[])),
        'seeds', case when gift_seed is null then null else jsonb_build_object('crop', gift_seed, 'n', c.power_n::integer) end));
      if p.cycle + 1 < c.harvests then
        p := farm_start(p, c, p.cycle + 1);
        update farm_plots set cycle = p.cycle, started = p.started, skip = 0, fed = 0, problems = p.problems, kinds = p.kinds, fixed = 0, tricks = 0, picked = 0,
          start_tier = p.start_tier, fast = false, boosts = p.boosts, rare = false, golden = false where owner = me and plot = pl;
      else
        update farm_plots set crop = null, cycle = 0, started = null, planted_day = null, skip = 0, fed = 0, problems = '{}', kinds = '{}', fixed = 0, tricks = 0, picked = 0,
          fast = false, boosts = '{}', rare = false, golden = false where owner = me and plot = pl;
      end if;
    elsif what = 'dig' then
      -- (before it sprouts (the seed stage of its first crop): the seed back, and the day's planted count back)
      if p.cycle = 0 and prog < stage_at[2] and c.special is distinct from 'plant' then -- (stage S: a special plant's seed never comes back)
        -- (stage 4c: a rare seed comes back rare; its golden roll undone (the promise kept: a golden one's count back to 19))
        perform farm_give(me, 'seed.' || c.id || case when p.rare then '~rare' else '' end, 1);
        if p.rare then update farm_farms set rare_held = p.golden where owner = me; end if; -- (its roll kept for the next)
        perform farm_count(me, 'plant', -1, p.planted_day);
        done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'seed', true));
      else
        done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'seed', false));
      end if;
      update farm_plots set crop = null, cycle = 0, started = null, planted_day = null, skip = 0, fed = 0, problems = '{}', kinds = '{}', fixed = 0, tricks = 0, picked = 0,
        fast = false, boosts = '{}', rare = false, golden = false where owner = me and plot = pl;
    elsif what = 'feed' then
      if prog >= 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'ripe already')); continue; end if;
      st := 0;
      for i in 1 .. 4 loop
        if prog >= stage_at[i] - 1e-9 then st := i - 1; end if;
      end loop;
      if (p.fed & (1 << st)) <> 0 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'fed this stage')); continue; end if;
      -- (the rest of the stage, at most 4 hours, rounded half up as grow.js; under a second left: nothing to skip)
      add := round(least(14400, (stage_at[st + 2] - prog) * span)::numeric)::integer;
      if add < 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nearly ripe')); continue; end if;
      update farm_items set count = count - 1 where owner = me and item = 'fertiliser' and count >= 1;
      if not found then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'no fertiliser left')); continue; end if;
      update farm_plots set skip = skip + add, fed = fed | (1 << st) where owner = me and plot = pl;
      perform farm_count(me, 'feed', 1, today);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'skip', add));
    elsif what = 'feed_fast' then
      -- (fast fertiliser (stage 4a): 4 hours off at once (or all that's left), any stage; the problems that would have come
      -- in the time it skips are fixed with it (no XP: a bag never costs fruit to problems unseen); not on a crop with
      -- under half an hour left; stage L: as many bags as you have, no daily count)
      if prog >= 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'ripe already')); continue; end if;
      if c.special = 'plant' then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'special')); continue; end if; -- (stage S)
      if c.special = 'feed' then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'grass')); continue; end if; -- (update 51: never on grass)
      if (1 - prog) * span < 1800 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nearly ripe')); continue; end if;
      add := round(least(14400, (1 - prog) * span)::numeric)::integer;
      update farm_items set count = count - 1 where owner = me and item = 'fertiliser.fast' and count >= 1;
      if not found then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'no fast fertiliser left')); continue; end if;
      ahead := least(1, prog + add / span);
      n := 0;
      for i in 1 .. coalesce(array_length(p.problems, 1), 0) loop
        if p.problems[i] > prog + 1e-9 and p.problems[i] <= ahead + 1e-9 and (p.fixed & (1 << (i - 1))) = 0 then
          p.fixed := p.fixed | (1 << (i - 1));
          n := n + 1;
        end if;
      end loop;
      update farm_plots set skip = skip + add, fixed = p.fixed, fast = true where owner = me and plot = pl;
      perform farm_count(me, 'feed_fast', 1, today);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'skip', add, 'fixed', n));
    end if;
  end loop;
  if what = 'tend' then update farm_farms set tend_day = today, tend_xp = tend_used where owner = me; end if;
  -- (who picked or tricked a crop that's gone (harvested, dug): no longer needed)
  if what in ('harvest', 'dig') then
    delete from farm_picks k where k.owner = me
      and not exists (select 1 from farm_plots q where q.owner = me and q.plot = k.plot and q.started = k.started);
    delete from farm_tricked k where k.owner = me
      and not exists (select 1 from farm_plots q where q.owner = me and q.plot = k.plot and q.started = k.started);
    -- (stage S: the gifts friends took from a special plant that's gone)
    delete from farm_gifts k where k.owner = me
      and not exists (select 1 from farm_plots q where q.owner = me and q.plot = k.plot and q.crop = k.crop and coalesce(q.planted_day, date '2000-01-01') = k.planted_day);
  end if;
  reached := farm_add_xp(me, gained, req);
  -- (stage 4c: the collections this harvest made ready to claim: said on its card)
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('done', done, 'skipped', skipped, 'levels', reached,
    'completed', case when what = 'harvest' then to_jsonb(array(select x from unnest(farm_ready_collections(me)) x where not x = any(ready0))) else '[]'::jsonb end));
end $$;
revoke execute on function farm_act(integer[], text, text, text) from public, anon;
grant execute on function farm_act(integer[], text, text, text) to authenticated;

-- ----- Your farm, as the page sees it: update 49's, and the merchant and the giant counts -----
create or replace function farm_json(me uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  f farm_farms;
  at timestamptz := farm_now();
  today date := farm_day();
  days date[];
  t farm_main_tasks;
begin
  select * into f from farm_farms where owner = me;
  select array_agg(d::date order by d) into days from generate_series(greatest(f.made_day, today - 6), today, interval '1 day') d;
  select * into t from farm_main_tasks where n = f.main;
  return jsonb_build_object(
    'now', at, 'day', today,
    'farm', jsonb_build_object('level', f.level, 'xp', f.xp, 'plots', f.plots, 'main', f.main, 'made_day', f.made_day,
      'room', floor(farm_room(f) * 100) / 100, 'room_day', (select room from farm_levels where level = f.level)),
    'wallet', coalesce((select jsonb_object_agg(money, balance) from farm_wallet where owner = me), '{}'),
    'items', coalesce((select jsonb_object_agg(item, count) from farm_items where owner = me and count > 0), '{}'),
    'plots', coalesce((select jsonb_agg(farm_plot_json(p, at) order by p.plot) from farm_plots p where p.owner = me), '[]'),
    'gifts', coalesce((select jsonb_agg(jsonb_build_object('day', d, 'gift', farm_gift_of(d)) order by d) from unnest(days) d
      where not exists (select 1 from farm_claims c where c.owner = me and c.what = 'gift:' || to_char(d, 'YYYY-MM-DD'))), '[]'),
    'tasks', coalesce((select jsonb_agg(jsonb_build_object('day', d, 'n', k.n, 'what', k.what, 'target', k.target,
      'done', farm_done_since(me, k.what, d)) order by d, k.n) from unnest(days) d, farm_tasks_of(d) k
      where not exists (select 1 from farm_claims c where c.owner = me and c.what = 'task:' || to_char(d, 'YYYY-MM-DD') || ':' || k.n)), '[]'),
    'main', case when t.n is null then null else to_jsonb(t) || jsonb_build_object('done', farm_main_progress(me, t)) end,
    'settings', farm_settings_json(me),
    'dogs', coalesce((select jsonb_agg(d.dog order by d.dog) from farm_dogs d where d.owner = me), '[]'),
    'guarded', farm_dog_guards(me),
    'dog_food', (select dog_food from farm_levels where level = f.level),
    'tricks_open', farm_any_real_friend(me), -- (stage L: the Shop's Tricks part opens with a real friend)
    'picked', coalesce((select jsonb_object_agg(q.plot, q.picked) from farm_plots q where q.owner = me and q.picked > 0), '{}'),
    'invited_by', farm_invited_by(me),
    'welcome', farm_welcome_waiting(me),
    -- (stage 4c: the rare seed gifts waiting (each gems day's, 4 weeks; none from before update 44), their crop at your level)
    'rare_gifts', coalesce((select jsonb_agg(jsonb_build_object('day', d::date, 'crop', farm_rare_crop(d::date, f.level), 'bean', f.level >= 40) order by d)
      from generate_series(greatest(f.made_day, coalesce(f.rare_from, f.made_day), today - 27), today, interval '1 day') d
      where farm_gift_of(d::date) = 'gems' and not exists (select 1 from farm_claims c where c.owner = me and c.what = 'rare:' || to_char(d, 'YYYY-MM-DD'))), '[]'),
    'counts', coalesce((select jsonb_object_agg(day, w) from (select day, jsonb_object_agg(what, n) w from farm_counts
      where owner = me and day >= today - 6 group by day) x), '{}'),
    -- (stage S: each special plant's challenge and how far along; the plant of the day at your level)
    'special', farm_special_json(me), 'plant_of_day', farm_plant_of_day(today, f.level),
    'ranch', farm_ranch_json(me), -- (update 49)
    -- (update 51: the travelling merchant (once you have the paddock); each kind's goods since its last giant)
    'merchant', farm_merchant_json(me),
    'giant_since', coalesce((select jsonb_object_agg(g.kind, g.since) from farm_giant_counts g where g.owner = me), '{}'));
end $$;
revoke execute on function farm_json(uuid) from public, anon, authenticated;

-- =====================================================================
-- The Farm: the paddock's decorations (update 52: docs/design/GARDEN_FARM_PRD.md, stage 5b2).
-- =====================================================================
-- ----- The decorations: the numbers model's rows (read by everyone signed in); the ones each farm has (internal) -----
create table if not exists farm_decoration_kinds (
  id text primary key check (id ~ '^[a-z_]{1,20}$'),
  name text not null check (char_length(name) between 1 and 30),
  one text not null check (char_length(one) between 1 and 40),
  level integer not null check (level between 1 and 100),
  acorns bigint not null check (acorns >= 0),
  good text not null check (good ~ '^goods\.[a-z_]{1,30}$'),
  goods integer not null check (goods >= 1),
  sort integer not null default 0
);
alter table farm_decoration_kinds enable row level security;
drop policy if exists "the decoration kinds" on farm_decoration_kinds;
create policy "the decoration kinds" on farm_decoration_kinds for select to authenticated using (true);
revoke insert, update, delete, truncate, references, trigger on farm_decoration_kinds from authenticated, anon;
create table if not exists farm_decorations (
  owner uuid not null references profiles (id) on delete cascade,
  decoration text not null references farm_decoration_kinds (id),
  at timestamptz not null default now(),
  primary key (owner, decoration)
);
alter table farm_decorations enable row level security;
revoke all on farm_decorations from authenticated, anon;
-- (each visit's decoration fixed when it starts, the next visit's chosen then too)
alter table farm_farms add column if not exists merchant_deco text;
alter table farm_farms add column if not exists merchant_deco_next text;

-- (the numbers model's rows for update 52: node tools/farm-economy.mjs --sql52; don't edit by hand)
insert into farm_decoration_kinds (id, name, one, level, acorns, good, goods, sort) values
  ('flower_box', 'Flower box', 'a flower box', 15, 60, 'goods.egg', 12, 1),
  ('water_tub', 'Water tub', 'a water tub for the ducks', 17, 75, 'goods.duck_egg', 12, 2),
  ('bench', 'Bench', 'a bench', 20, 90, 'goods.egg', 18, 3),
  ('bunting', 'Bunting', 'bunting', 24, 105, 'goods.duck_egg', 18, 4),
  ('scarecrow', 'Scarecrow', 'a scarecrow', 28, 120, 'goods.egg', 24, 5),
  ('weathervane', 'Weathervane', 'a weathervane', 32, 150, 'goods.duck_egg', 24, 6)
on conflict (id) do update set name = excluded.name, one = excluded.one, level = excluded.level, acorns = excluded.acorns, good = excluded.good, goods = excluded.goods, sort = excluded.sort;
-- (end of the numbers model's rows for update 52)

-- ----- The merchant's turn (stage 5b2): of the decorations open to your level you haven't got, in order, the first after
-- `after` (round again from the first; none: the first), never `other` while another is left; null: none left. One rule
-- with grow.js's decoTurn and the numbers model's -----
create or replace function farm_deco_after(me uuid, after text, other text) returns text
language sql stable security definer set search_path = public as $$
  with lv as (select level from farm_farms where owner = me),
  left_ as (select k.id, k.sort from farm_decoration_kinds k, lv where k.level <= lv.level
    and not exists (select 1 from farm_decorations x where x.owner = me and x.decoration = k.id)),
  pool as (select l.id, l.sort from left_ l where other is null or l.id <> other or (select count(*) from left_) <= 1)
  select coalesce(
    (select p.id from pool p where p.sort > (select k.sort from farm_decoration_kinds k where k.id = after) order by p.sort limit 1),
    (select p.id from pool p order by p.sort limit 1))
$$;
revoke execute on function farm_deco_after(uuid, text, text) from public, anon, authenticated;

-- ----- The merchant: a copy of 51's farm_merchant_open with the visit's decoration -----
create or replace function farm_merchant_open(me uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  f farm_farms;
  p integer;
  v integer;
  d text;
  dn text;
begin
  select * into f from farm_farms where owner = me;
  if f.paddock is null or f.merchant_day is not distinct from farm_day() then return; end if;
  p := f.merchant_days + 1;
  v := (p - 1) / 3;
  -- (stage 5b2: a new visit's decoration: the last one's next if you still haven't got it, else the turn's after the last
  -- visit's; its next then too (the first after it, other than it); the same visit: as they are)
  if f.merchant_visit is distinct from v then
    d := case when f.merchant_visit = v - 1 and f.merchant_deco_next is not null
        and not exists (select 1 from farm_decorations x where x.owner = me and x.decoration = f.merchant_deco_next) then f.merchant_deco_next
      else farm_deco_after(me, f.merchant_deco, null) end;
    dn := case when d is null then null else farm_deco_after(me, d, d) end;
  else
    d := f.merchant_deco;
    dn := f.merchant_deco_next;
  end if;
  update farm_farms set merchant_days = p, merchant_day = farm_day(),
    merchant_crop = case when f.merchant_visit is not distinct from v then f.merchant_crop
      else coalesce(case when f.merchant_visit = v - 1 then f.merchant_next end, farm_rare_crop(date '2026-01-01' + v * 7, f.level)) end,
    merchant_next = case when f.merchant_visit is not distinct from v then f.merchant_next else farm_rare_crop(date '2026-01-01' + (v + 1) * 7, f.level) end,
    merchant_visit = v, merchant_deco = d, merchant_deco_next = dn
    where owner = me;
end $$;
revoke execute on function farm_merchant_open(uuid) from public, anon, authenticated;

-- ----- A copy of 51's farm_merchant_json: the decoration in its stock and next; decorations left -----
create or replace function farm_merchant_json(me uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  f farm_farms;
  p integer;
  v integer;
  crop text;
  next_crop text;
  deco text;
  next_deco text;
  card jsonb;
  next_card jsonb;
begin
  select * into f from farm_farms where owner = me;
  if f.paddock is null then return null; end if;
  p := f.merchant_days + case when f.merchant_day is distinct from farm_day() then 1 else 0 end;
  v := (p - 1) / 3;
  -- (this visit's fixed crop; a visit not opened yet today: the one chosen as next when the last began (a page open past
  -- midnight sees what it will be sold), else by the turn at your level)
  crop := case when f.merchant_visit is not distinct from v then f.merchant_crop
    when f.merchant_visit = v - 1 and f.merchant_next is not null then f.merchant_next
    else farm_rare_crop(date '2026-01-01' + v * 7, f.level) end;
  next_crop := case when f.merchant_visit is not distinct from v then f.merchant_next else farm_rare_crop(date '2026-01-01' + (v + 1) * 7, f.level) end;
  -- (stage 5b2: this visit's decoration and the next's, as farm_merchant_open fixes them (a visit not opened yet today:
  -- what it will be); shown while you haven't got them)
  deco := case when f.merchant_visit is not distinct from v then f.merchant_deco
    when f.merchant_visit = v - 1 and f.merchant_deco_next is not null
      and not exists (select 1 from farm_decorations x where x.owner = me and x.decoration = f.merchant_deco_next) then f.merchant_deco_next
    else farm_deco_after(me, f.merchant_deco, null) end;
  next_deco := case when f.merchant_visit is not distinct from v then f.merchant_deco_next when deco is null then null else farm_deco_after(me, deco, deco) end;
  select jsonb_build_object('thing', 'deco:' || k.id, 'deco', k.id, 'name', k.name, 'one', k.one, 'acorns', k.acorns, 'good', k.good, 'goods', k.goods) into card
    from farm_decoration_kinds k where k.id = deco and not exists (select 1 from farm_decorations x where x.owner = me and x.decoration = k.id);
  select jsonb_build_object('thing', 'deco:' || k.id, 'deco', k.id, 'name', k.name, 'one', k.one, 'acorns', k.acorns, 'good', k.good, 'goods', k.goods) into next_card
    from farm_decoration_kinds k where k.id = next_deco and not exists (select 1 from farm_decorations x where x.owner = me and x.decoration = k.id);
  -- (the decoration in fields of its own, never in `stock`/`next`: a page from before 5b2 (the live site's, on the same
  -- database) reads every stock item as a rare seed; the stage review's M1)
  return jsonb_build_object('day', p, 'visit', v, 'here', (p - 1) % 3 < 2,
    'stock', case when crop is null then '[]'::jsonb else jsonb_build_array(jsonb_build_object('thing', 'rare:' || crop, 'crop', crop, 'acorns', 90)) end,
    'next', case when next_crop is null then '[]'::jsonb else jsonb_build_array(jsonb_build_object('thing', 'rare:' || next_crop, 'crop', next_crop, 'acorns', 90)) end,
    'deco', card, 'deco_next', next_card,
    'decos_left', (select count(*) from farm_decoration_kinds k where not exists (select 1 from farm_decorations x where x.owner = me and x.decoration = k.id)));
end $$;
revoke execute on function farm_merchant_json(uuid) from public, anon, authenticated;

-- ----- A copy of 51's farm_merchant_buy: a decoration too -----
create or replace function farm_merchant_buy(thing text, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  a jsonb;
  m jsonb;
  it jsonb;
  k farm_decoration_kinds;
  have integer;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  if f.paddock is null then raise exception 'Get the paddock first: it''s in the Shop''s Ranch part.'; end if;
  perform farm_merchant_open(me); -- (a page open past midnight: today counted)
  -- (stage 5b2: a decoration you have: said so, before anything else)
  if thing like 'deco:%' then
    select * into k from farm_decoration_kinds where id = substr(thing, 6);
    if found and exists (select 1 from farm_decorations x where x.owner = me and x.decoration = k.id) then raise exception 'You have the % already.', lower(k.name); end if;
  end if;
  m := farm_merchant_json(me);
  if not (m ->> 'here')::boolean then raise exception 'The merchant is away today: back the next day you play.'; end if;
  select x into it from jsonb_array_elements(m -> 'stock' || case when jsonb_typeof(m -> 'deco') = 'object' then jsonb_build_array(m -> 'deco') else '[]'::jsonb end) x where x ->> 'thing' = thing;
  if it is null then raise exception 'The merchant hasn''t that today.'; end if;
  if thing like 'rare:%' then
    if exists (select 1 from farm_items i where i.owner = me and i.item like 'seed.%~rare' and i.count > 0) then raise exception 'You have a rare seed already: plant it first.'; end if;
    perform farm_pay(me, 'acorns', -(it ->> 'acorns')::bigint, 'The merchant: a rare seed', req);
    perform farm_give(me, 'seed.' || (it ->> 'crop') || '~rare', 1);
  elsif thing like 'deco:%' then
    -- (stage 5b2: a decoration: once; for its acorns and its ordinary goods (a giant good is never taken))
    select * into k from farm_decoration_kinds where id = it ->> 'deco';
    perform farm_pay(me, 'acorns', -k.acorns, 'The merchant: ' || k.one, req);
    have := coalesce((select count from farm_items where owner = me and item = k.good), 0);
    if have < k.goods then
      raise exception 'You need % % for that: you have %.', k.goods, (select lower(good_name) from farm_animal_kinds where good = k.good), have;
    end if;
    update farm_items set count = count - k.goods where owner = me and item = k.good;
    insert into farm_decorations (owner, decoration, at) values (me, k.id, farm_now());
  end if;
  perform farm_mark_day(me);
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('bought', thing));
end $$;
revoke execute on function farm_merchant_buy(text, text) from public, anon;
grant execute on function farm_merchant_buy(text, text) to authenticated;

-- ----- A copy of 49's farm_ranch_json: the decorations you have (your friends see them) -----
create or replace function farm_ranch_json(owner_id uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select case when f.paddock is null then null else jsonb_build_object('paddock', f.paddock, 'trough', f.trough,
    'settled_at', extract(epoch from f.settled_at)::bigint, 'trough_out', case when f.trough_out is null then null else extract(epoch from f.trough_out)::bigint end,
    'room', 4 + 2 * f.paddock_room,
    'animals', coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'kind', a.kind, 'name', a.name, 'favourite', a.favourite,
      'grown_at', extract(epoch from a.grown_at)::bigint, 'place', a.place, 'progress', a.progress, 'goods', a.goods) order by a.favourite desc, a.id)
      from farm_animals a where a.owner = f.owner), '[]'),
    'decorations', coalesce((select jsonb_agg(d.decoration order by k.sort) from farm_decorations d join farm_decoration_kinds k on k.id = d.decoration where d.owner = f.owner), '[]')) end
  from farm_farms f where f.owner = owner_id
$$;
revoke execute on function farm_ranch_json(uuid) from public, anon, authenticated;

-- ----- A farm already in a visit when this runs: that visit's decoration and the next (never a visit with none shown) -----
update farm_farms set merchant_deco = farm_deco_after(owner, null, null)
  where paddock is not null and merchant_visit is not null and merchant_deco is null;
update farm_farms set merchant_deco_next = farm_deco_after(owner, merchant_deco, merchant_deco)
  where paddock is not null and merchant_visit is not null and merchant_deco is not null and merchant_deco_next is null;

-- =====================================================================
-- The Farm: the travelling merchant by the clock, the testers' panel (update 53: docs/design/GARDEN_FARM_PRD.md, stage M).
-- =====================================================================
-- ----- The merchant's clock: its visit's start and end, the visits counted, the visits you've seen -----
alter table farm_farms add column if not exists merchant_from timestamptz;
alter table farm_farms add column if not exists merchant_until timestamptz;
alter table farm_farms add column if not exists merchant_clock integer;
alter table farm_farms add column if not exists merchant_seen integer not null default 0 check (merchant_seen >= 0);

-- (the hours before a visit, even from 12 to 72: from a hash of the farm and the visit's number; the SQL test replaces it)
create or replace function farm_merchant_gap(owner_id uuid, visit integer) returns double precision
language sql immutable set search_path = public as $$
  select 12 + 60 * (('x' || substr(md5(owner_id::text || ':' || visit::text), 1, 8))::bit(32)::bigint / 4294967296.0)
$$;
revoke execute on function farm_merchant_gap(uuid, integer) from public, anon, authenticated;

-- (the visit due at `at`, from the last one known: each gone visit's next from its gap, at most 2,000 of them (about 20
-- years); past that, the next from `at`)
create or replace function farm_merchant_clock(owner_id uuid, a_from timestamptz, a_until timestamptz, a_visit integer, at timestamptz,
  out c_from timestamptz, out c_until timestamptz, out c_visit integer)
language plpgsql stable set search_path = public as $$
declare
  i integer := 0;
begin
  c_from := a_from;
  c_until := a_until;
  c_visit := coalesce(a_visit, 0);
  if c_from is null then return; end if;
  while at >= c_until and i < 2000 loop
    c_from := c_until + make_interval(secs => farm_merchant_gap(owner_id, c_visit + 1) * 3600);
    c_until := c_from + interval '48 hours';
    c_visit := c_visit + 1;
    i := i + 1;
  end loop;
  if at >= c_until then
    c_from := at + make_interval(secs => farm_merchant_gap(owner_id, c_visit + 1) * 3600);
    c_until := c_from + interval '48 hours';
    c_visit := c_visit + 1;
  end if;
end $$;
revoke execute on function farm_merchant_clock(uuid, timestamptz, timestamptz, integer, timestamptz) from public, anon, authenticated;

-- ----- The merchant opened (your farm read or acted on): the clock moved on; a visit seen for the first time has its stock
-- fixed (the rare seed by the visits seen; the decorations' turn by the last seen), the next visit's chosen then too.
-- (51's and 52's farm_merchant_open, by the clock) -----
create or replace function farm_merchant_open_at(me uuid, at timestamptz) returns void
language plpgsql security definer set search_path = public as $$
declare
  f farm_farms;
  c record;
  k integer;
  d text;
  dn text;
begin
  select * into f from farm_farms where owner = me;
  if f.paddock is null then return; end if;
  if f.merchant_from is null then
    -- (a paddock since update 53: the merchant comes with it)
    update farm_farms set merchant_from = at, merchant_until = at + interval '48 hours', merchant_clock = coalesce(merchant_clock, 0) where owner = me;
    select * into f from farm_farms where owner = me;
  end if;
  select * into c from farm_merchant_clock(me, f.merchant_from, f.merchant_until, f.merchant_clock, at);
  if at >= c.c_from and at < c.c_until and f.merchant_visit is distinct from c.c_visit then
    k := f.merchant_seen;
    d := case when f.merchant_deco_next is not null and not exists (select 1 from farm_decorations x where x.owner = me and x.decoration = f.merchant_deco_next) then f.merchant_deco_next
      else farm_deco_after(me, f.merchant_deco, null) end;
    dn := case when d is null then null else farm_deco_after(me, d, d) end;
    update farm_farms set merchant_from = c.c_from, merchant_until = c.c_until, merchant_clock = c.c_visit,
      merchant_visit = c.c_visit, merchant_seen = k + 1,
      merchant_crop = coalesce(case when f.merchant_visit is not null then f.merchant_next end, farm_rare_crop(date '2026-01-01' + k * 7, f.level)),
      merchant_next = farm_rare_crop(date '2026-01-01' + (k + 1) * 7, f.level),
      merchant_deco = d, merchant_deco_next = dn
      where owner = me;
  elsif (f.merchant_from, f.merchant_until, f.merchant_clock) is distinct from (c.c_from, c.c_until, c.c_visit)
    -- (the 10 minutes after a visit you saw went: kept as it was, so a buy then is still honoured (the next visit is at
    -- least 12 hours on); it's away all the same)
    and not (at >= f.merchant_until and at < f.merchant_until + interval '10 minutes' and f.merchant_visit is not distinct from f.merchant_clock) then
    update farm_farms set merchant_from = c.c_from, merchant_until = c.c_until, merchant_clock = c.c_visit where owner = me;
  end if;
end $$;
revoke execute on function farm_merchant_open_at(uuid, timestamptz) from public, anon, authenticated;
create or replace function farm_merchant_open(me uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform farm_merchant_open_at(me, farm_now());
end $$;
revoke execute on function farm_merchant_open(uuid) from public, anon, authenticated;

-- ----- What the merchant has (52's farm_merchant_json, by the clock): here or away; this visit's stock (a visit not
-- looked at yet: what it will be) and the next's; `until` while it's here, for the page to read the farm again then
-- (never shown: no countdown), never the next visit's start; `day` for a page from before stage M (2: "Here today.") -----
create or replace function farm_merchant_json_at(me uuid, at timestamptz) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  f farm_farms;
  c_from timestamptz;
  c_until timestamptz;
  c_visit integer;
  here boolean;
  k integer;
  crop text;
  next_crop text;
  deco text;
  next_deco text;
  card jsonb;
  next_card jsonb;
  owned_next boolean;
begin
  select * into f from farm_farms where owner = me;
  if f.paddock is null then return null; end if;
  if f.merchant_from is null then
    c_from := at;
    c_until := at + interval '48 hours';
    c_visit := coalesce(f.merchant_clock, 0);
  else
    select x.c_from, x.c_until, x.c_visit into c_from, c_until, c_visit from farm_merchant_clock(me, f.merchant_from, f.merchant_until, f.merchant_clock, at) x;
  end if;
  here := at >= c_from and at < c_until;
  k := f.merchant_seen;
  owned_next := f.merchant_deco_next is not null and exists (select 1 from farm_decorations x where x.owner = me and x.decoration = f.merchant_deco_next);
  if here and f.merchant_visit is not distinct from c_visit then
    crop := f.merchant_crop;
    next_crop := f.merchant_next;
    deco := f.merchant_deco;
    next_deco := f.merchant_deco_next;
  elsif here then
    crop := coalesce(case when f.merchant_visit is not null then f.merchant_next end, farm_rare_crop(date '2026-01-01' + k * 7, f.level));
    next_crop := farm_rare_crop(date '2026-01-01' + (k + 1) * 7, f.level);
    deco := case when f.merchant_deco_next is not null and not owned_next then f.merchant_deco_next else farm_deco_after(me, f.merchant_deco, null) end;
    next_deco := case when deco is null then null else farm_deco_after(me, deco, deco) end;
  else
    next_crop := coalesce(case when f.merchant_visit is not null then f.merchant_next end, farm_rare_crop(date '2026-01-01' + k * 7, f.level));
    next_deco := case when f.merchant_deco_next is not null and not owned_next then f.merchant_deco_next else farm_deco_after(me, f.merchant_deco, null) end;
  end if;
  select jsonb_build_object('thing', 'deco:' || x.id, 'deco', x.id, 'name', x.name, 'one', x.one, 'acorns', x.acorns, 'good', x.good, 'goods', x.goods) into card
    from farm_decoration_kinds x where x.id = deco and not exists (select 1 from farm_decorations y where y.owner = me and y.decoration = x.id);
  select jsonb_build_object('thing', 'deco:' || x.id, 'deco', x.id, 'name', x.name, 'one', x.one, 'acorns', x.acorns, 'good', x.good, 'goods', x.goods) into next_card
    from farm_decoration_kinds x where x.id = next_deco and not exists (select 1 from farm_decorations y where y.owner = me and y.decoration = x.id);
  return jsonb_build_object('day', case when here then 2 else 3 end, 'visit', c_visit, 'here', here,
    'until', case when here then c_until end,
    'stock', case when crop is null then '[]'::jsonb else jsonb_build_array(jsonb_build_object('thing', 'rare:' || crop, 'crop', crop, 'acorns', 90)) end,
    'next', case when next_crop is null then '[]'::jsonb else jsonb_build_array(jsonb_build_object('thing', 'rare:' || next_crop, 'crop', next_crop, 'acorns', 90)) end,
    'deco', card, 'deco_next', next_card,
    'decos_left', (select count(*) from farm_decoration_kinds x where not exists (select 1 from farm_decorations y where y.owner = me and y.decoration = x.id)));
end $$;
revoke execute on function farm_merchant_json_at(uuid, timestamptz) from public, anon, authenticated;
create or replace function farm_merchant_json(me uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select farm_merchant_json_at(me, farm_now())
$$;
revoke execute on function farm_merchant_json(uuid) from public, anon, authenticated;

-- ----- Buying from the merchant: a copy of 52's, by the clock (10 minutes' grace after a visit goes) -----
create or replace function farm_merchant_buy(thing text, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  a jsonb;
  m jsonb;
  it jsonb;
  k farm_decoration_kinds;
  have integer;
  grace boolean;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  if f.paddock is null then raise exception 'Get the paddock first: it''s in the Shop''s Ranch part.'; end if;
  -- (stage M: a buy honoured for 10 minutes after the visit went: its stock as it was; else the clock worked out now)
  grace := f.merchant_until is not null and farm_now() >= f.merchant_until and farm_now() < f.merchant_until + interval '10 minutes'
    and f.merchant_visit is not distinct from f.merchant_clock;
  if not grace then perform farm_merchant_open(me); end if;
  -- (stage 5b2: a decoration you have: said so, before anything else)
  if thing like 'deco:%' then
    select * into k from farm_decoration_kinds where id = substr(thing, 6);
    if found and exists (select 1 from farm_decorations x where x.owner = me and x.decoration = k.id) then raise exception 'You have the % already.', lower(k.name); end if;
  end if;
  m := case when grace then farm_merchant_json_at(me, f.merchant_until - interval '1 second') else farm_merchant_json(me) end;
  if not (m ->> 'here')::boolean then raise exception 'The merchant is away now: it comes back at a random time.'; end if;
  select x into it from jsonb_array_elements(m -> 'stock' || case when jsonb_typeof(m -> 'deco') = 'object' then jsonb_build_array(m -> 'deco') else '[]'::jsonb end) x where x ->> 'thing' = thing;
  if it is null then raise exception 'The merchant hasn''t that now.'; end if;
  if thing like 'rare:%' then
    if exists (select 1 from farm_items i where i.owner = me and i.item like 'seed.%~rare' and i.count > 0) then raise exception 'You have a rare seed already: plant it first.'; end if;
    perform farm_pay(me, 'acorns', -(it ->> 'acorns')::bigint, 'The merchant: a rare seed', req);
    perform farm_give(me, 'seed.' || (it ->> 'crop') || '~rare', 1);
  elsif thing like 'deco:%' then
    -- (stage 5b2: a decoration: once; for its acorns and its ordinary goods (a giant good is never taken))
    select * into k from farm_decoration_kinds where id = it ->> 'deco';
    perform farm_pay(me, 'acorns', -k.acorns, 'The merchant: ' || k.one, req);
    have := coalesce((select count from farm_items where owner = me and item = k.good), 0);
    if have < k.goods then
      raise exception 'You need % % for that: you have %.', k.goods, (select lower(good_name) from farm_animal_kinds where good = k.good), have;
    end if;
    update farm_items set count = count - k.goods where owner = me and item = k.good;
    insert into farm_decorations (owner, decoration, at) values (me, k.id, farm_now());
  end if;
  perform farm_mark_day(me);
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('bought', thing));
end $$;
revoke execute on function farm_merchant_buy(text, text) from public, anon;
grant execute on function farm_merchant_buy(text, text) to authenticated;

-- ----- Every farm with the paddock and no clock yet: a visit from now, its stock kept (safe to run again) -----
update farm_farms set merchant_from = farm_now(), merchant_until = farm_now() + interval '48 hours',
  merchant_clock = coalesce(merchant_visit, 0), merchant_seen = case when merchant_visit is null then 0 else merchant_visit + 1 end
  where paddock is not null and merchant_from is null;

-- ----- The farm's testers: the accounts named test1 and owner when this first ran, by id (never by name again: a mark
-- says it's done, so a name freed by a deleted account never makes a tester); both internal -----
create table if not exists farm_testers (
  user_id uuid primary key references profiles (id) on delete cascade,
  added_at timestamptz not null default now()
);
alter table farm_testers enable row level security;
revoke all on farm_testers from authenticated, anon;
create table if not exists farm_testers_added (
  once boolean primary key default true check (once),
  at timestamptz not null default now()
);
alter table farm_testers_added enable row level security;
revoke all on farm_testers_added from authenticated, anon;
do $$
begin
  if not exists (select 1 from farm_testers_added) then
    insert into farm_testers (user_id) select id from profiles where username in ('test1', 'owner') on conflict do nothing;
    insert into farm_testers_added (once) values (true);
  end if;
end $$;
-- (a tester's main task 11 (the first exchange) counted done: their farms can't exchange)
insert into farm_totals (owner, what, n) select user_id, 'exchange', 1 from farm_testers on conflict (owner, what) do nothing;

-- (are you a tester? yours only)
create or replace function farm_is_tester() returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and exists (select 1 from farm_testers where user_id = auth.uid())
$$;
revoke execute on function farm_is_tester() from public, anon;
grant execute on function farm_is_tester() to authenticated;

-- ----- The testers' panel (tool: level, give, merchant or time): your own farm only; refused to everyone else; each change in the ledger as "Testing" -----
create or replace function farm_tester(tool text, arg jsonb, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  a jsonb;
  num numeric;
  n bigint;
  top integer;
  it text;
  h double precision := 0;
  lo double precision;
  hi double precision;
  mid double precision;
  shift interval;
  i integer;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  if not exists (select 1 from farm_testers where user_id = me) then raise exception 'That''s for the farm''s testers only.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  if arg is null or jsonb_typeof(arg) <> 'object' then raise exception 'The farm can''t do that.'; end if;
  insert into farm_totals (owner, what, n) values (me, 'exchange', 1) on conflict (owner, what) do nothing;
  if tool = 'level' then
    -- (any level, up or down: its XP; no level's gold or gems paid)
    select max(level) into top from farm_levels;
    num := case when jsonb_typeof(arg -> 'n') = 'number' then (arg ->> 'n')::numeric end;
    if num is null or num <> trunc(num) or num < 1 or num > top then raise exception 'Choose a level from 1 to %.', top; end if;
    update farm_farms set level = num::integer, xp = (select total from farm_levels where level = num::integer) where owner = me;
  elsif tool = 'give' then
    num := case when jsonb_typeof(arg -> 'n') = 'number' then (arg ->> 'n')::numeric end;
    if arg ? 'deco' then num := 1; end if;
    if num is null or num <> trunc(num) or num < 1 or num > 1000000 then raise exception 'Choose 1 to 1,000,000.'; end if;
    n := num::bigint;
    if arg ? 'money' then
      if coalesce(arg ->> 'money', '') not in ('gold', 'gems', 'acorns') then raise exception 'The farm can''t do that.'; end if;
      perform farm_pay(me, arg ->> 'money', n, 'Testing', req);
    elsif arg ? 'item' then
      it := arg ->> 'item';
      if it is null or not (it in ('fertiliser', 'fertiliser.fast', 'bean.golden', 'trick.weed', 'trick.bug')
        or exists (select 1 from farm_crops c where it in ('seed.' || c.id, c.id, c.id || '~rare', 'seed.' || c.id || '~rare'))
        or exists (select 1 from farm_animal_kinds k where it in (k.good, k.good || '~giant'))) then
        raise exception 'There''s nothing like that.';
      end if;
      perform farm_give(me, it, n::integer);
    elsif arg ? 'deco' then
      if not exists (select 1 from farm_decoration_kinds where id = arg ->> 'deco') then raise exception 'There''s nothing like that.'; end if;
      if f.paddock is null then raise exception 'Get the paddock first: it''s in the Shop''s Ranch part.'; end if;
      insert into farm_decorations (owner, decoration, at) values (me, arg ->> 'deco', farm_now()) on conflict do nothing;
    else
      raise exception 'The farm can''t do that.';
    end if;
  elsif tool = 'merchant' then
    if f.paddock is null then raise exception 'Get the paddock first: it''s in the Shop''s Ranch part.'; end if;
    if arg ->> 'to' = 'here' then
      -- (a new visit from now, its stock fixed)
      perform farm_merchant_open(me);
      update farm_farms set merchant_from = farm_now(), merchant_until = farm_now() + interval '48 hours', merchant_clock = coalesce(merchant_clock, 0) + 1 where owner = me;
      perform farm_merchant_open(me);
    elsif arg ->> 'to' = 'away' then
      -- (gone now: the next at its gap from now)
      perform farm_merchant_open(me);
      update farm_farms set merchant_until = least(merchant_until, farm_now()), merchant_from = least(merchant_from, farm_now()) where owner = me;
    else
      raise exception 'The farm can''t do that.';
    end if;
  elsif tool = 'time' then
    -- (your farm's own times moved back together, so everything happens as it would have; days stay the real ones)
    if arg ->> 'hours' in ('1', '6', '24') then
      h := (arg ->> 'hours')::double precision;
    elsif arg ->> 'to' = 'ripe' and not exists (select 1 from farm_plots p join farm_crops c on c.id = p.crop where p.owner = me
        and p.crop is not null and p.started is not null and farm_progress(p, c, farm_now()) < 1) then
      h := 0; -- (every crop ripe already: nothing moved)
    elsif arg ->> 'to' = 'ripe' then
      lo := 0;
      hi := 168;
      for i in 1 .. 16 loop
        mid := (lo + hi) / 2;
        if exists (select 1 from farm_plots p join farm_crops c on c.id = p.crop where p.owner = me and p.crop is not null and p.started is not null
            and farm_progress(p, c, farm_now() + make_interval(secs => mid * 3600)) < 1) then
          lo := mid;
        else
          hi := mid;
        end if;
      end loop;
      h := ceil(hi * 60) / 60;
    else
      raise exception 'The farm can''t do that.';
    end if;
    shift := make_interval(secs => h * 3600);
    update farm_plots set started = started - shift where owner = me and started is not null;
    update farm_picks set started = started - shift where owner = me;
    update farm_tricked set started = started - shift where owner = me;
    update farm_animals set grown_at = grown_at - shift, bought_at = bought_at - shift where owner = me;
    update farm_farms set settled_at = settled_at - shift, trough_out = trough_out - shift,
      merchant_from = merchant_from - shift, merchant_until = merchant_until - shift where owner = me;
    update farm_settings set food_until = food_until - shift where owner = me and food_until is not null;
  else
    raise exception 'The farm can''t do that.';
  end if;
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('tested', tool, 'hours', h));
end $$;
revoke execute on function farm_tester(text, jsonb, text) from public, anon;
grant execute on function farm_tester(text, jsonb, text) to authenticated;

-- ----- Changing farm gold into Sunrise coins: a copy of 38's, testers refused -----
create or replace function farm_exchange(n integer, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  a jsonb;
  space numeric;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  -- (stage M: a tester's farm never makes Sunrise coins: its gold may be the testers' panel's)
  if exists (select 1 from farm_testers where user_id = me) then raise exception 'Testers'' farms can''t change gold into Sunrise coins.'; end if;
  if n is null or n < 1 or n > 1000 then raise exception 'Choose how many Sunrise coins.'; end if;
  space := farm_room(f);
  if n > floor(space) then raise exception 'You can change up to % Sunrise coins now: the room fills up again over time.', floor(space)::integer; end if;
  perform farm_pay(me, 'gold', -(n::bigint * 1000), 'Sunrise coins', req);
  update farm_farms set room = space - n, room_at = farm_now() where owner = me;
  perform pg_advisory_xact_lock(hashtext('coins:' || me::text));
  insert into coin_ledger (user_id, amount, reason, ref) values (me, n, 'From your farm', null);
  perform farm_count(me, 'exchange', n, farm_day());
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('coins',
    (select coalesce(sum(amount), 0)::integer from coin_ledger where user_id = me)));
end $$;
revoke execute on function farm_exchange(integer, text) from public, anon;
grant execute on function farm_exchange(integer, text) to authenticated;

-- =====================================================================
-- The Farm: the testers' "Grow every plant now" (update 54: docs/design/GARDEN_FARM_PRD.md, stage M).
-- =====================================================================
-- ----- The testers' panel: a copy of 53's farm_tester with "grow" -----
create or replace function farm_tester(tool text, arg jsonb, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  a jsonb;
  num numeric;
  n bigint;
  top integer;
  it text;
  h double precision := 0;
  lo double precision;
  hi double precision;
  mid double precision;
  shift interval;
  i integer;
  gp farm_plots;
  gc farm_crops;
  g double precision;
  grown integer := 0;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  if not exists (select 1 from farm_testers where user_id = me) then raise exception 'That''s for the farm''s testers only.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  if arg is null or jsonb_typeof(arg) <> 'object' then raise exception 'The farm can''t do that.'; end if;
  insert into farm_totals (owner, what, n) values (me, 'exchange', 1) on conflict (owner, what) do nothing;
  if tool = 'level' then
    -- (any level, up or down: its XP; no level's gold or gems paid)
    select max(level) into top from farm_levels;
    num := case when jsonb_typeof(arg -> 'n') = 'number' then (arg ->> 'n')::numeric end;
    if num is null or num <> trunc(num) or num < 1 or num > top then raise exception 'Choose a level from 1 to %.', top; end if;
    update farm_farms set level = num::integer, xp = (select total from farm_levels where level = num::integer) where owner = me;
  elsif tool = 'give' then
    num := case when jsonb_typeof(arg -> 'n') = 'number' then (arg ->> 'n')::numeric end;
    if arg ? 'deco' then num := 1; end if;
    if num is null or num <> trunc(num) or num < 1 or num > 1000000 then raise exception 'Choose 1 to 1,000,000.'; end if;
    n := num::bigint;
    if arg ? 'money' then
      if coalesce(arg ->> 'money', '') not in ('gold', 'gems', 'acorns') then raise exception 'The farm can''t do that.'; end if;
      perform farm_pay(me, arg ->> 'money', n, 'Testing', req);
    elsif arg ? 'item' then
      it := arg ->> 'item';
      if it is null or not (it in ('fertiliser', 'fertiliser.fast', 'bean.golden', 'trick.weed', 'trick.bug')
        or exists (select 1 from farm_crops c where it in ('seed.' || c.id, c.id, c.id || '~rare', 'seed.' || c.id || '~rare'))
        or exists (select 1 from farm_animal_kinds k where it in (k.good, k.good || '~giant'))) then
        raise exception 'There''s nothing like that.';
      end if;
      perform farm_give(me, it, n::integer);
    elsif arg ? 'deco' then
      if not exists (select 1 from farm_decoration_kinds where id = arg ->> 'deco') then raise exception 'There''s nothing like that.'; end if;
      if f.paddock is null then raise exception 'Get the paddock first: it''s in the Shop''s Ranch part.'; end if;
      insert into farm_decorations (owner, decoration, at) values (me, arg ->> 'deco', farm_now()) on conflict do nothing;
    else
      raise exception 'The farm can''t do that.';
    end if;
  elsif tool = 'merchant' then
    if f.paddock is null then raise exception 'Get the paddock first: it''s in the Shop''s Ranch part.'; end if;
    if arg ->> 'to' = 'here' then
      -- (a new visit from now, its stock fixed)
      perform farm_merchant_open(me);
      update farm_farms set merchant_from = farm_now(), merchant_until = farm_now() + interval '48 hours', merchant_clock = coalesce(merchant_clock, 0) + 1 where owner = me;
      perform farm_merchant_open(me);
    elsif arg ->> 'to' = 'away' then
      -- (gone now: the next at its gap from now)
      perform farm_merchant_open(me);
      update farm_farms set merchant_until = least(merchant_until, farm_now()), merchant_from = least(merchant_from, farm_now()) where owner = me;
    else
      raise exception 'The farm can''t do that.';
    end if;
  elsif tool = 'time' then
    -- (your farm's own times moved back together, so everything happens as it would have; days stay the real ones)
    if arg ->> 'hours' in ('1', '6', '24') then
      h := (arg ->> 'hours')::double precision;
    elsif arg ->> 'to' = 'ripe' and not exists (select 1 from farm_plots p join farm_crops c on c.id = p.crop where p.owner = me
        and p.crop is not null and p.started is not null and farm_progress(p, c, farm_now()) < 1) then
      h := 0; -- (every crop ripe already: nothing moved)
    elsif arg ->> 'to' = 'ripe' then
      lo := 0;
      hi := 168;
      for i in 1 .. 16 loop
        mid := (lo + hi) / 2;
        if exists (select 1 from farm_plots p join farm_crops c on c.id = p.crop where p.owner = me and p.crop is not null and p.started is not null
            and farm_progress(p, c, farm_now() + make_interval(secs => mid * 3600)) < 1) then
          lo := mid;
        else
          hi := mid;
        end if;
      end loop;
      h := ceil(hi * 60) / 60;
    else
      raise exception 'The farm can''t do that.';
    end if;
    shift := make_interval(secs => h * 3600);
    update farm_plots set started = started - shift where owner = me and started is not null;
    update farm_picks set started = started - shift where owner = me;
    update farm_tricked set started = started - shift where owner = me;
    update farm_animals set grown_at = grown_at - shift, bought_at = bought_at - shift where owner = me;
    update farm_farms set settled_at = settled_at - shift, trough_out = trough_out - shift,
      merchant_from = merchant_from - shift, merchant_until = merchant_until - shift where owner = me;
    update farm_settings set food_until = food_until - shift where owner = me and food_until is not null;
  elsif tool = 'grow' then
    -- (update 54: every plant grown now: each plot's own start moved back by what it had left, its friends' picks and
    -- tricks with it; nothing else moves (animals, the trough, the merchant, the days))
    for gp in select * from farm_plots x where x.owner = me and x.crop is not null and x.started is not null loop
      select * into gc from farm_crops where id = gp.crop;
      g := farm_progress(gp, gc, farm_now());
      if g < 1 then
        shift := make_interval(secs => ceil((1 - g) * (case when gp.cycle > 0 and gc.regrow > 0 then gc.regrow else gc.grow end)
          * coalesce((select k.time from farm_tiers k where k.tier = gp.start_tier), 1)) + 1);
        update farm_picks set started = started - shift where owner = me and plot = gp.plot and started = gp.started;
        update farm_tricked set started = started - shift where owner = me and plot = gp.plot and started = gp.started;
        update farm_plots set started = started - shift where owner = me and plot = gp.plot;
        grown := grown + 1;
      end if;
    end loop;
  else
    raise exception 'The farm can''t do that.';
  end if;
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('tested', tool, 'hours', h, 'grown', grown));
end $$;
revoke execute on function farm_tester(text, jsonb, text) from public, anon;
grant execute on function farm_tester(text, jsonb, text) to authenticated;

-- =====================================================================
-- The core's things earned by play (decision 0012) and the Farm's merchant's wares (update 55: stage 5b3a).
-- =====================================================================
-- ----- The core: things earned by play (decision 0012) -----
create table if not exists earned (
  user_id uuid not null references profiles (id) on delete cascade,
  item text not null check (item ~ '^[a-z]+\.[a-zA-Z0-9_]{1,60}$'),
  source text not null check (source in ('farm_merchant', 'farm_testing')),
  got_at timestamptz not null default now(),
  primary key (user_id, item)
);
alter table earned enable row level security;
drop policy if exists "your earned things" on earned;
create policy "your earned things" on earned for select to authenticated using (user_id = auth.uid());
revoke insert, update, delete, truncate, references, trigger on earned from authenticated, anon;
revoke select on earned from anon;
-- (a thing earned: only a feature's own server function calls it, after checking its price; twice is once)
create or replace function earn_item(who uuid, item text, source text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if who is null or item is null or item !~ '^[a-z]+\.[a-zA-Z0-9_]{1,60}$' then raise exception 'That isn''t a thing to earn.'; end if;
  if source is null or source not in ('farm_merchant', 'farm_testing') then raise exception 'That isn''t a way to earn things.'; end if;
  insert into earned (user_id, item, source) values (who, earn_item.item, earn_item.source) on conflict do nothing;
end $$;
revoke execute on function earn_item(uuid, text, text) from public, anon, authenticated;

-- ----- The merchant's wares: the numbers model's rows (read by everyone signed in) -----
create table if not exists farm_ware_kinds (
  id text primary key check (id ~ '^[a-z_]{1,30}$'),
  item text check (item is null or item ~ '^[a-z]+\.[a-zA-Z0-9_]{1,60}$'),
  kind text not null check (kind in ('thing', 'look')),
  name text not null check (char_length(name) between 1 and 30),
  one text not null check (char_length(one) between 1 and 40),
  level integer not null check (level between 1 and 100),
  acorns bigint not null check (acorns >= 0),
  good text check (good is null or good ~ '^goods\.[a-z_]{1,30}$'),
  goods integer check (goods is null or goods >= 1),
  sort integer not null default 0
);
alter table farm_ware_kinds enable row level security;
drop policy if exists "the ware kinds" on farm_ware_kinds;
create policy "the ware kinds" on farm_ware_kinds for select to authenticated using (true);
revoke insert, update, delete, truncate, references, trigger on farm_ware_kinds from authenticated, anon;
-- (each visit's ware fixed when it's first seen, the next's then too; one asked for, and the visit it was asked in)
alter table farm_farms add column if not exists merchant_ware text;
alter table farm_farms add column if not exists merchant_ware_next text;
alter table farm_farms add column if not exists merchant_ware_asked text;
alter table farm_farms add column if not exists merchant_ware_asked_visit integer;

-- (the numbers model's rows for update 55: node tools/farm-economy.mjs --sql55; don't edit by hand)
insert into farm_ware_kinds (id, item, kind, name, one, level, acorns, good, goods, sort) values
  ('beehive', 'garden.farm_beehive', 'thing', 'Straw beehive', 'a straw beehive', 16, 100, 'goods.egg', 15, 1),
  ('farm_sign', 'garden.farm_sign', 'thing', 'Farm sign', 'a farm sign', 19, 110, 'goods.duck_egg', 15, 2),
  ('hay_cart', 'garden.farm_hay_cart', 'thing', 'Hay cart', 'a hay cart', 22, 130, 'goods.egg', 20, 3),
  ('dovecote', 'garden.farm_dovecote', 'thing', 'Dovecote', 'a dovecote', 26, 150, 'goods.duck_egg', 20, 4),
  ('stone_well', 'garden.farm_well', 'thing', 'Stone well', 'a stone well', 30, 170, 'goods.egg', 25, 5),
  ('wind_pump', 'garden.farm_wind_pump', 'thing', 'Garden wind pump', 'a garden wind pump', 34, 200, 'goods.duck_egg', 25, 6)
on conflict (id) do update set item = excluded.item, kind = excluded.kind, name = excluded.name, one = excluded.one, level = excluded.level, acorns = excluded.acorns, good = excluded.good, goods = excluded.goods, sort = excluded.sort;
-- (end of the numbers model's rows for update 55)

-- (a ware you have: a thing when it's in `earned`)
create or replace function farm_ware_had(me uuid, ware_id text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from farm_ware_kinds k join earned e on e.item = k.item where k.id = ware_id and k.kind = 'thing' and e.user_id = me)
$$;
revoke execute on function farm_ware_had(uuid, text) from public, anon, authenticated;
-- (giving one: the merchant's buy and the testers' give, one way)
create or replace function farm_ware_give(me uuid, ware_id text, source text) returns void
language plpgsql security definer set search_path = public as $$
declare
  k farm_ware_kinds;
begin
  select * into k from farm_ware_kinds where id = ware_id;
  if not found or k.kind <> 'thing' then raise exception 'There''s nothing like that.'; end if;
  perform earn_item(me, k.item, source);
end $$;
revoke execute on function farm_ware_give(uuid, text, text) from public, anon, authenticated;
-- (the turn: of the wares open to your level you haven't got, in order, the first after `after` (round again; none:
-- the first), never `other` while another is left; null: none left. grow.js's wareTurn, the numbers model's)
create or replace function farm_ware_after(me uuid, after text, other text) returns text
language sql stable security definer set search_path = public as $$
  with lv as (select level from farm_farms where owner = me),
  left_ as (select k.id, k.sort from farm_ware_kinds k, lv where k.kind = 'thing' and k.level <= lv.level and not farm_ware_had(me, k.id)),
  pool as (select l.id, l.sort from left_ l where other is null or l.id <> other or (select count(*) from left_) <= 1)
  select coalesce(
    (select p.id from pool p where p.sort > (select k.sort from farm_ware_kinds k where k.id = after) order by p.sort limit 1),
    (select p.id from pool p order by p.sort limit 1))
$$;
revoke execute on function farm_ware_after(uuid, text, text) from public, anon, authenticated;

-- ----- The merchant opened: a copy of 53's, its ware too -----
create or replace function farm_merchant_open_at(me uuid, at timestamptz) returns void
language plpgsql security definer set search_path = public as $$
declare
  f farm_farms;
  c record;
  k integer;
  d text;
  dn text;
  wv text;
  wn text;
begin
  select * into f from farm_farms where owner = me;
  if f.paddock is null then return; end if;
  if f.merchant_from is null then
    -- (a paddock since update 53: the merchant comes with it)
    update farm_farms set merchant_from = at, merchant_until = at + interval '48 hours', merchant_clock = coalesce(merchant_clock, 0) where owner = me;
    select * into f from farm_farms where owner = me;
  end if;
  select * into c from farm_merchant_clock(me, f.merchant_from, f.merchant_until, f.merchant_clock, at);
  if at >= c.c_from and at < c.c_until and f.merchant_visit is distinct from c.c_visit then
    k := f.merchant_seen;
    d := case when f.merchant_deco_next is not null and not exists (select 1 from farm_decorations x where x.owner = me and x.decoration = f.merchant_deco_next) then f.merchant_deco_next
      else farm_deco_after(me, f.merchant_deco, null) end;
    dn := case when d is null then null else farm_deco_after(me, d, d) end;
    -- (stage 5b3a: its ware: the one asked for, else the last visit's next, else the turn's after the last; the next's then)
    wv := case when f.merchant_ware_asked is not null and not farm_ware_had(me, f.merchant_ware_asked) then f.merchant_ware_asked
      when f.merchant_ware_next is not null and not farm_ware_had(me, f.merchant_ware_next) then f.merchant_ware_next
      else farm_ware_after(me, f.merchant_ware, null) end;
    wn := case when wv is null then null else farm_ware_after(me, wv, wv) end;
    update farm_farms set merchant_ware = wv, merchant_ware_next = wn, merchant_ware_asked = null where owner = me;
    update farm_farms set merchant_from = c.c_from, merchant_until = c.c_until, merchant_clock = c.c_visit,
      merchant_visit = c.c_visit, merchant_seen = k + 1,
      merchant_crop = coalesce(case when f.merchant_visit is not null then f.merchant_next end, farm_rare_crop(date '2026-01-01' + k * 7, f.level)),
      merchant_next = farm_rare_crop(date '2026-01-01' + (k + 1) * 7, f.level),
      merchant_deco = d, merchant_deco_next = dn
      where owner = me;
  elsif (f.merchant_from, f.merchant_until, f.merchant_clock) is distinct from (c.c_from, c.c_until, c.c_visit)
    -- (the 10 minutes after a visit you saw went: kept as it was, so a buy then is still honoured (the next visit is at
    -- least 12 hours on); it's away all the same)
    and not (at >= f.merchant_until and at < f.merchant_until + interval '10 minutes' and f.merchant_visit is not distinct from f.merchant_clock) then
    update farm_farms set merchant_from = c.c_from, merchant_until = c.c_until, merchant_clock = c.c_visit where owner = me;
  end if;
end $$;
revoke execute on function farm_merchant_open_at(uuid, timestamptz) from public, anon, authenticated;

-- ----- What the merchant has: a copy of 53's, its ware in fields of its own -----
create or replace function farm_merchant_json_at(me uuid, at timestamptz) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  f farm_farms;
  c_from timestamptz;
  c_until timestamptz;
  c_visit integer;
  here boolean;
  k integer;
  crop text;
  next_crop text;
  deco text;
  next_deco text;
  card jsonb;
  next_card jsonb;
  owned_next boolean;
  ware text;
  next_ware text;
  ware_card jsonb;
  next_ware_card jsonb;
  asked text;
begin
  select * into f from farm_farms where owner = me;
  if f.paddock is null then return null; end if;
  if f.merchant_from is null then
    c_from := at;
    c_until := at + interval '48 hours';
    c_visit := coalesce(f.merchant_clock, 0);
  else
    select x.c_from, x.c_until, x.c_visit into c_from, c_until, c_visit from farm_merchant_clock(me, f.merchant_from, f.merchant_until, f.merchant_clock, at) x;
  end if;
  here := at >= c_from and at < c_until;
  k := f.merchant_seen;
  owned_next := f.merchant_deco_next is not null and exists (select 1 from farm_decorations x where x.owner = me and x.decoration = f.merchant_deco_next);
  if here and f.merchant_visit is not distinct from c_visit then
    crop := f.merchant_crop;
    next_crop := f.merchant_next;
    deco := f.merchant_deco;
    next_deco := f.merchant_deco_next;
  elsif here then
    crop := coalesce(case when f.merchant_visit is not null then f.merchant_next end, farm_rare_crop(date '2026-01-01' + k * 7, f.level));
    next_crop := farm_rare_crop(date '2026-01-01' + (k + 1) * 7, f.level);
    deco := case when f.merchant_deco_next is not null and not owned_next then f.merchant_deco_next else farm_deco_after(me, f.merchant_deco, null) end;
    next_deco := case when deco is null then null else farm_deco_after(me, deco, deco) end;
  else
    next_crop := coalesce(case when f.merchant_visit is not null then f.merchant_next end, farm_rare_crop(date '2026-01-01' + k * 7, f.level));
    next_deco := case when f.merchant_deco_next is not null and not owned_next then f.merchant_deco_next else farm_deco_after(me, f.merchant_deco, null) end;
  end if;
  -- (stage 5b3a: the ware: this visit's (a visit not looked at yet: what it will be) and the next's (the one asked for
  -- first); in fields of their own, never in the lists an older page reads)
  asked := case when f.merchant_ware_asked is not null and not farm_ware_had(me, f.merchant_ware_asked) then f.merchant_ware_asked end;
  if here and f.merchant_visit is not distinct from c_visit then
    ware := f.merchant_ware;
    next_ware := coalesce(asked, f.merchant_ware_next);
  elsif here then
    ware := coalesce(asked, case when f.merchant_ware_next is not null and not farm_ware_had(me, f.merchant_ware_next) then f.merchant_ware_next end, farm_ware_after(me, f.merchant_ware, null));
    next_ware := case when ware is null then null else farm_ware_after(me, ware, ware) end;
  else
    next_ware := coalesce(asked, case when f.merchant_ware_next is not null and not farm_ware_had(me, f.merchant_ware_next) then f.merchant_ware_next end, farm_ware_after(me, f.merchant_ware, null));
  end if;
  select jsonb_build_object('thing', 'ware:' || x.id, 'ware', x.id, 'item', x.item, 'kind', x.kind, 'name', x.name, 'one', x.one, 'acorns', x.acorns, 'good', x.good, 'goods', x.goods) into ware_card
    from farm_ware_kinds x where x.id = ware and not farm_ware_had(me, x.id);
  select jsonb_build_object('thing', 'ware:' || x.id, 'ware', x.id, 'item', x.item, 'kind', x.kind, 'name', x.name, 'one', x.one, 'acorns', x.acorns, 'good', x.good, 'goods', x.goods, 'asked', x.id = asked) into next_ware_card
    from farm_ware_kinds x where x.id = next_ware and not farm_ware_had(me, x.id);
  select jsonb_build_object('thing', 'deco:' || x.id, 'deco', x.id, 'name', x.name, 'one', x.one, 'acorns', x.acorns, 'good', x.good, 'goods', x.goods) into card
    from farm_decoration_kinds x where x.id = deco and not exists (select 1 from farm_decorations y where y.owner = me and y.decoration = x.id);
  select jsonb_build_object('thing', 'deco:' || x.id, 'deco', x.id, 'name', x.name, 'one', x.one, 'acorns', x.acorns, 'good', x.good, 'goods', x.goods) into next_card
    from farm_decoration_kinds x where x.id = next_deco and not exists (select 1 from farm_decorations y where y.owner = me and y.decoration = x.id);
  return jsonb_build_object('day', case when here then 2 else 3 end, 'visit', c_visit, 'here', here,
    'until', case when here then c_until end,
    'stock', case when crop is null then '[]'::jsonb else jsonb_build_array(jsonb_build_object('thing', 'rare:' || crop, 'crop', crop, 'acorns', 90)) end,
    'next', case when next_crop is null then '[]'::jsonb else jsonb_build_array(jsonb_build_object('thing', 'rare:' || next_crop, 'crop', next_crop, 'acorns', 90)) end,
    'deco', card, 'deco_next', next_card,
    'decos_left', (select count(*) from farm_decoration_kinds x where not exists (select 1 from farm_decorations y where y.owner = me and y.decoration = x.id)),
    'ware', ware_card, 'ware_next', next_ware_card,
    'wares_left', (select count(*) from farm_ware_kinds x where not farm_ware_had(me, x.id)),
    'wares_turn', coalesce((select jsonb_agg(jsonb_build_object('ware', x.id, 'name', x.name, 'level', x.level, 'kind', x.kind) order by x.sort) from farm_ware_kinds x where not farm_ware_had(me, x.id)), '[]'),
    'ware_asked_now', f.merchant_ware_asked_visit is not distinct from f.merchant_visit and f.merchant_ware_asked is not null
      and not (here and f.merchant_visit is distinct from c_visit));
end $$;
revoke execute on function farm_merchant_json_at(uuid, timestamptz) from public, anon, authenticated;

-- ----- Buying from the merchant: a copy of 53's, a ware too -----
create or replace function farm_merchant_buy(thing text, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  a jsonb;
  m jsonb;
  it jsonb;
  k farm_decoration_kinds;
  have integer;
  grace boolean;
  wk farm_ware_kinds;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  if f.paddock is null then raise exception 'Get the paddock first: it''s in the Shop''s Ranch part.'; end if;
  -- (stage M: a buy honoured for 10 minutes after the visit went: its stock as it was; else the clock worked out now)
  grace := f.merchant_until is not null and farm_now() >= f.merchant_until and farm_now() < f.merchant_until + interval '10 minutes'
    and f.merchant_visit is not distinct from f.merchant_clock;
  if not grace then perform farm_merchant_open(me); end if;
  -- (stage 5b2: a decoration you have: said so, before anything else)
  if thing like 'deco:%' then
    select * into k from farm_decoration_kinds where id = substr(thing, 6);
    if found and exists (select 1 from farm_decorations x where x.owner = me and x.decoration = k.id) then raise exception 'You have the % already.', lower(k.name); end if;
  end if;
  -- (stage 5b3a: a ware you have: said so first)
  if thing like 'ware:%' then
    select * into wk from farm_ware_kinds where id = substr(thing, 6);
    if found and farm_ware_had(me, wk.id) then raise exception 'You have the % already: it''s in Build.', lower(wk.name); end if;
  end if;
  m := case when grace then farm_merchant_json_at(me, f.merchant_until - interval '1 second') else farm_merchant_json(me) end;
  if not (m ->> 'here')::boolean then raise exception 'The merchant is away now: it comes back at a random time.'; end if;
  select x into it from jsonb_array_elements(m -> 'stock' || case when jsonb_typeof(m -> 'deco') = 'object' then jsonb_build_array(m -> 'deco') else '[]'::jsonb end
    || case when jsonb_typeof(m -> 'ware') = 'object' then jsonb_build_array(m -> 'ware') else '[]'::jsonb end) x where x ->> 'thing' = thing;
  if it is null then raise exception 'The merchant hasn''t that now.'; end if;
  if thing like 'rare:%' then
    if exists (select 1 from farm_items i where i.owner = me and i.item like 'seed.%~rare' and i.count > 0) then raise exception 'You have a rare seed already: plant it first.'; end if;
    perform farm_pay(me, 'acorns', -(it ->> 'acorns')::bigint, 'The merchant: a rare seed', req);
    perform farm_give(me, 'seed.' || (it ->> 'crop') || '~rare', 1);
  elsif thing like 'deco:%' then
    -- (stage 5b2: a decoration: once; for its acorns and its ordinary goods (a giant good is never taken))
    select * into k from farm_decoration_kinds where id = it ->> 'deco';
    perform farm_pay(me, 'acorns', -k.acorns, 'The merchant: ' || k.one, req);
    have := coalesce((select count from farm_items where owner = me and item = k.good), 0);
    if have < k.goods then
      raise exception 'You need % % for that: you have %.', k.goods, (select lower(good_name) from farm_animal_kinds where good = k.good), have;
    end if;
    update farm_items set count = count - k.goods where owner = me and item = k.good;
    insert into farm_decorations (owner, decoration, at) values (me, k.id, farm_now());
  elsif thing like 'ware:%' then
    -- (stage 5b3a: a ware: once; for its acorns and its ordinary goods; given through farm_ware_give)
    select * into wk from farm_ware_kinds where id = it ->> 'ware';
    perform farm_pay(me, 'acorns', -wk.acorns, 'The merchant: ' || wk.one, req);
    have := coalesce((select count from farm_items where owner = me and item = wk.good), 0);
    if have < wk.goods then
      raise exception 'You need % % for that: you have %.', wk.goods, (select lower(good_name) from farm_animal_kinds where good = wk.good), have;
    end if;
    update farm_items set count = count - wk.goods where owner = me and item = wk.good;
    perform farm_ware_give(me, wk.id, 'farm_merchant');
  end if;
  perform farm_mark_day(me);
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('bought', thing));
end $$;
revoke execute on function farm_merchant_buy(text, text) from public, anon;
grant execute on function farm_merchant_buy(text, text) to authenticated;

-- ----- Asking the merchant for a ware next: any open ware you haven't got but this visit's, once a visit -----
create or replace function farm_merchant_ask(ware text, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  a jsonb;
  k farm_ware_kinds;
  m jsonb;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  if f.paddock is null then raise exception 'Get the paddock first: it''s in the Shop''s Ranch part.'; end if;
  perform farm_merchant_open(me);
  select * into f from farm_farms where owner = me;
  select * into k from farm_ware_kinds x where x.id = farm_merchant_ask.ware and x.kind = 'thing';
  if not found then raise exception 'There''s nothing like that.'; end if;
  if farm_ware_had(me, k.id) then raise exception 'You have the % already: it''s in Build.', lower(k.name); end if;
  if k.level > f.level then raise exception 'The % comes from level %.', lower(k.name), k.level; end if;
  m := farm_merchant_json(me);
  if (m ->> 'here')::boolean and m -> 'ware' ->> 'ware' = k.id then raise exception 'The % is here now: buy it in the Merchant tab.', lower(k.name); end if;
  if f.merchant_ware_asked is not null and f.merchant_ware_asked_visit is not distinct from f.merchant_visit then
    raise exception 'You''ve asked for one this visit already: the next visit brings it.';
  end if;
  update farm_farms set merchant_ware_asked = k.id, merchant_ware_asked_visit = f.merchant_visit where owner = me;
  perform farm_mark_day(me);
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('asked', k.id));
end $$;
revoke execute on function farm_merchant_ask(text, text) from public, anon;
grant execute on function farm_merchant_ask(text, text) to authenticated;

-- ----- The testers' panel: a copy of 54's farm_tester, giving a ware too -----
create or replace function farm_tester(tool text, arg jsonb, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  a jsonb;
  num numeric;
  n bigint;
  top integer;
  it text;
  h double precision := 0;
  lo double precision;
  hi double precision;
  mid double precision;
  shift interval;
  i integer;
  gp farm_plots;
  gc farm_crops;
  g double precision;
  grown integer := 0;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  if not exists (select 1 from farm_testers where user_id = me) then raise exception 'That''s for the farm''s testers only.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  if arg is null or jsonb_typeof(arg) <> 'object' then raise exception 'The farm can''t do that.'; end if;
  insert into farm_totals (owner, what, n) values (me, 'exchange', 1) on conflict (owner, what) do nothing;
  if tool = 'level' then
    -- (any level, up or down: its XP; no level's gold or gems paid)
    select max(level) into top from farm_levels;
    num := case when jsonb_typeof(arg -> 'n') = 'number' then (arg ->> 'n')::numeric end;
    if num is null or num <> trunc(num) or num < 1 or num > top then raise exception 'Choose a level from 1 to %.', top; end if;
    update farm_farms set level = num::integer, xp = (select total from farm_levels where level = num::integer) where owner = me;
  elsif tool = 'give' then
    num := case when jsonb_typeof(arg -> 'n') = 'number' then (arg ->> 'n')::numeric end;
    if arg ? 'deco' or arg ? 'ware' then num := 1; end if;
    if num is null or num <> trunc(num) or num < 1 or num > 1000000 then raise exception 'Choose 1 to 1,000,000.'; end if;
    n := num::bigint;
    if arg ? 'money' then
      if coalesce(arg ->> 'money', '') not in ('gold', 'gems', 'acorns') then raise exception 'The farm can''t do that.'; end if;
      perform farm_pay(me, arg ->> 'money', n, 'Testing', req);
    elsif arg ? 'item' then
      it := arg ->> 'item';
      if it is null or not (it in ('fertiliser', 'fertiliser.fast', 'bean.golden', 'trick.weed', 'trick.bug')
        or exists (select 1 from farm_crops c where it in ('seed.' || c.id, c.id, c.id || '~rare', 'seed.' || c.id || '~rare'))
        or exists (select 1 from farm_animal_kinds k where it in (k.good, k.good || '~giant'))) then
        raise exception 'There''s nothing like that.';
      end if;
      perform farm_give(me, it, n::integer);
    elsif arg ? 'ware' then
      -- (update 55: a ware, as the merchant gives it: in Build)
      if not exists (select 1 from farm_ware_kinds where id = arg ->> 'ware') then raise exception 'There''s nothing like that.'; end if;
      perform farm_ware_give(me, arg ->> 'ware', 'farm_testing');
    elsif arg ? 'deco' then
      if not exists (select 1 from farm_decoration_kinds where id = arg ->> 'deco') then raise exception 'There''s nothing like that.'; end if;
      if f.paddock is null then raise exception 'Get the paddock first: it''s in the Shop''s Ranch part.'; end if;
      insert into farm_decorations (owner, decoration, at) values (me, arg ->> 'deco', farm_now()) on conflict do nothing;
    else
      raise exception 'The farm can''t do that.';
    end if;
  elsif tool = 'merchant' then
    if f.paddock is null then raise exception 'Get the paddock first: it''s in the Shop''s Ranch part.'; end if;
    if arg ->> 'to' = 'here' then
      -- (a new visit from now, its stock fixed)
      perform farm_merchant_open(me);
      update farm_farms set merchant_from = farm_now(), merchant_until = farm_now() + interval '48 hours', merchant_clock = coalesce(merchant_clock, 0) + 1 where owner = me;
      perform farm_merchant_open(me);
    elsif arg ->> 'to' = 'away' then
      -- (gone now: the next at its gap from now)
      perform farm_merchant_open(me);
      update farm_farms set merchant_until = least(merchant_until, farm_now()), merchant_from = least(merchant_from, farm_now()) where owner = me;
    else
      raise exception 'The farm can''t do that.';
    end if;
  elsif tool = 'time' then
    -- (your farm's own times moved back together, so everything happens as it would have; days stay the real ones)
    if arg ->> 'hours' in ('1', '6', '24') then
      h := (arg ->> 'hours')::double precision;
    elsif arg ->> 'to' = 'ripe' and not exists (select 1 from farm_plots p join farm_crops c on c.id = p.crop where p.owner = me
        and p.crop is not null and p.started is not null and farm_progress(p, c, farm_now()) < 1) then
      h := 0; -- (every crop ripe already: nothing moved)
    elsif arg ->> 'to' = 'ripe' then
      lo := 0;
      hi := 168;
      for i in 1 .. 16 loop
        mid := (lo + hi) / 2;
        if exists (select 1 from farm_plots p join farm_crops c on c.id = p.crop where p.owner = me and p.crop is not null and p.started is not null
            and farm_progress(p, c, farm_now() + make_interval(secs => mid * 3600)) < 1) then
          lo := mid;
        else
          hi := mid;
        end if;
      end loop;
      h := ceil(hi * 60) / 60;
    else
      raise exception 'The farm can''t do that.';
    end if;
    shift := make_interval(secs => h * 3600);
    update farm_plots set started = started - shift where owner = me and started is not null;
    update farm_picks set started = started - shift where owner = me;
    update farm_tricked set started = started - shift where owner = me;
    update farm_animals set grown_at = grown_at - shift, bought_at = bought_at - shift where owner = me;
    update farm_farms set settled_at = settled_at - shift, trough_out = trough_out - shift,
      merchant_from = merchant_from - shift, merchant_until = merchant_until - shift where owner = me;
    update farm_settings set food_until = food_until - shift where owner = me and food_until is not null;
  elsif tool = 'grow' then
    -- (update 54: every plant grown now: each plot's own start moved back by what it had left, its friends' picks and
    -- tricks with it; nothing else moves (animals, the trough, the merchant, the days))
    for gp in select * from farm_plots x where x.owner = me and x.crop is not null and x.started is not null loop
      select * into gc from farm_crops where id = gp.crop;
      g := farm_progress(gp, gc, farm_now());
      if g < 1 then
        shift := make_interval(secs => ceil((1 - g) * (case when gp.cycle > 0 and gc.regrow > 0 then gc.regrow else gc.grow end)
          * coalesce((select k.time from farm_tiers k where k.tier = gp.start_tier), 1)) + 1);
        update farm_picks set started = started - shift where owner = me and plot = gp.plot and started = gp.started;
        update farm_tricked set started = started - shift where owner = me and plot = gp.plot and started = gp.started;
        update farm_plots set started = started - shift where owner = me and plot = gp.plot;
        grown := grown + 1;
      end if;
    end loop;
  else
    raise exception 'The farm can''t do that.';
  end if;
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('tested', tool, 'hours', h, 'grown', grown));
end $$;
revoke execute on function farm_tester(text, jsonb, text) from public, anon;
grant execute on function farm_tester(text, jsonb, text) to authenticated;

-- ----- A farm already in a visit when this runs: that visit's ware and the next (never a visit with none shown) -----
update farm_farms set merchant_ware = farm_ware_after(owner, null, null)
  where paddock is not null and merchant_visit is not null and merchant_visit = merchant_clock and farm_now() < merchant_until and merchant_ware is null;
update farm_farms set merchant_ware_next = farm_ware_after(owner, merchant_ware, merchant_ware)
  where paddock is not null and merchant_ware is not null and merchant_ware_next is null;

-- =====================================================================
-- The Farm's rare looks (update 56: stage 5b3b).
-- =====================================================================
-- ----- The rare looks: the numbers model's rows; an animal's look (the ware's id: one of each a farm) -----
-- (the numbers model's rows for update 56: node tools/farm-economy.mjs --sql56; don't edit by hand)
insert into farm_ware_kinds (id, item, kind, name, one, level, acorns, good, goods, sort) values
  ('speckled_hen', 'animal.chicken', 'look', 'Speckled hen', 'a speckled hen', 16, 100, null, null, 7),
  ('blue_duck', 'animal.duck', 'look', 'Blue duck', 'a blue duck', 18, 110, null, null, 8),
  ('black_sheep', 'animal.sheep', 'look', 'Black sheep', 'a black sheep', 22, 130, null, null, 9),
  ('ginger_cow', 'animal.cow', 'look', 'Ginger cow', 'a ginger cow', 26, 150, null, null, 10),
  ('spotted_pig', 'animal.pig', 'look', 'Spotted pig', 'a spotted pig', 30, 170, null, null, 11),
  ('chocolate_alpaca', 'animal.alpaca', 'look', 'Chocolate alpaca', 'a chocolate alpaca', 34, 200, null, null, 12)
on conflict (id) do update set item = excluded.item, kind = excluded.kind, name = excluded.name, one = excluded.one, level = excluded.level, acorns = excluded.acorns, good = excluded.good, goods = excluded.goods, sort = excluded.sort;
-- (end of the numbers model's rows for update 56)
-- (written only by farm_ware_give, which gives a look to an animal of its own kind: players can't write farm_animals)
alter table farm_animals add column if not exists look text references farm_ware_kinds (id);
create unique index if not exists farm_animals_look on farm_animals (owner, look) where look is not null;

-- ----- A copy of 55's farm_ware_had: a look when you have an animal with it -----
create or replace function farm_ware_had(me uuid, ware_id text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from farm_ware_kinds k join earned e on e.item = k.item where k.id = ware_id and k.kind = 'thing' and e.user_id = me)
    or exists (select 1 from farm_ware_kinds k join farm_animals a on a.look = k.id where k.id = ware_id and k.kind = 'look' and a.owner = me)
$$;
revoke execute on function farm_ware_had(uuid, text) from public, anon, authenticated;
-- (a copy of 55's farm_ware_give: a look: a young animal of its kind with it (named as a bought one; the paddock if
-- there's room, else the meadow), outside the 30 animals; given twice: still one; never without the paddock. Under the
-- farm's lock (the merchant's buy, the testers' give))
create or replace function farm_ware_give(me uuid, ware_id text, source text) returns void
language plpgsql security definer set search_path = public as $$
declare
  k farm_ware_kinds;
  f farm_farms;
  ak farm_animal_kinds;
  new_id integer;
  nm text;
  where_ text;
begin
  select * into k from farm_ware_kinds where id = ware_id;
  if not found or k.kind not in ('thing', 'look') then raise exception 'There''s nothing like that.'; end if;
  if k.kind = 'thing' then
    perform earn_item(me, k.item, source);
    return;
  end if;
  if exists (select 1 from farm_animals x where x.owner = me and x.look = k.id) then return; end if;
  select * into f from farm_farms where owner = me;
  if f.paddock is null then raise exception 'Get the paddock first: it''s in the Shop''s Ranch part.'; end if;
  select * into ak from farm_animal_kinds x where 'animal.' || x.kind = k.item;
  if not found then raise exception 'There''s nothing like that.'; end if;
  perform farm_ranch_settle(me);
  where_ := case when (select count(*) from farm_animals x where x.owner = me and x.place = 'paddock') < 4 + 2 * f.paddock_room then 'paddock' else 'meadow' end;
  new_id := coalesce((select max(x.id) from farm_animals x where x.owner = me), 0) + 1;
  select n.name into nm from farm_ranch_names n where not exists (select 1 from farm_animals x where x.owner = me and x.name = n.name) order by n.sort limit 1;
  if nm is null then select n.name into nm from farm_ranch_names n order by n.sort limit 1; end if;
  insert into farm_animals (owner, id, kind, name, favourite, bought_at, grown_at, place, look)
    values (me, new_id, ak.kind, nm, not exists (select 1 from farm_animals x where x.owner = me), farm_now(), to_timestamp(floor(extract(epoch from farm_now())) + 259200), where_, k.id);
end $$;
revoke execute on function farm_ware_give(uuid, text, text) from public, anon, authenticated;
-- (a copy of 55's farm_ware_after: the looks in the turn with the things)
create or replace function farm_ware_after(me uuid, after text, other text) returns text
language sql stable security definer set search_path = public as $$
  with lv as (select level from farm_farms where owner = me),
  left_ as (select k.id, k.sort from farm_ware_kinds k, lv where k.kind in ('thing', 'look') and k.level <= lv.level and not farm_ware_had(me, k.id)),
  pool as (select l.id, l.sort from left_ l where other is null or l.id <> other or (select count(*) from left_) <= 1)
  select coalesce(
    (select p.id from pool p where p.sort > (select k.sort from farm_ware_kinds k where k.id = after) order by p.sort limit 1),
    (select p.id from pool p order by p.sort limit 1))
$$;
revoke execute on function farm_ware_after(uuid, text, text) from public, anon, authenticated;

-- ----- A copy of 52's farm_ranch_json: each animal's look (your friends see it) -----
create or replace function farm_ranch_json(owner_id uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select case when f.paddock is null then null else jsonb_build_object('paddock', f.paddock, 'trough', f.trough,
    'settled_at', extract(epoch from f.settled_at)::bigint, 'trough_out', case when f.trough_out is null then null else extract(epoch from f.trough_out)::bigint end,
    'room', 4 + 2 * f.paddock_room,
    'animals', coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'kind', a.kind, 'name', a.name, 'favourite', a.favourite,
      'grown_at', extract(epoch from a.grown_at)::bigint, 'place', a.place, 'progress', a.progress, 'goods', a.goods, 'look', a.look) order by a.favourite desc, a.id)
      from farm_animals a where a.owner = f.owner), '[]'),
    'decorations', coalesce((select jsonb_agg(d.decoration order by k.sort) from farm_decorations d join farm_decoration_kinds k on k.id = d.decoration where d.owner = f.owner), '[]')) end
  from farm_farms f where f.owner = owner_id
$$;
revoke execute on function farm_ranch_json(uuid) from public, anon, authenticated;

-- ----- A copy of 49's farm_buy_animal: the 30 counts ordinary animals only (a rare look is outside it) -----
create or replace function farm_buy_animal(kind_id text, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  a jsonb;
  k farm_animal_kinds;
  new_id integer;
  nm text;
  where_ text;
  room integer;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  if f.paddock is null then raise exception 'Get the paddock first: it''s in the Shop''s Ranch part.'; end if;
  select * into k from farm_animal_kinds where kind = kind_id;
  if not found then raise exception 'There''s no animal like that.'; end if;
  if k.level > f.level then raise exception 'You can have a % from level %.', lower(k.name), k.level; end if;
  if (select count(*) from farm_animals x where x.owner = me and x.look is null) >= 30 then raise exception 'Your ranch has all the animals it can: 30.'; end if;
  perform farm_ranch_settle(me);
  perform farm_pay(me, 'gold', -k.price, 'A ' || lower(k.name), req);
  room := 4 + 2 * f.paddock_room;
  where_ := case when (select count(*) from farm_animals x where x.owner = me and x.place = 'paddock') < room then 'paddock' else 'meadow' end;
  new_id := coalesce((select max(x.id) from farm_animals x where x.owner = me), 0) + 1;
  select n.name into nm from farm_ranch_names n where not exists (select 1 from farm_animals x where x.owner = me and x.name = n.name) order by n.sort limit 1;
  if nm is null then select n.name into nm from farm_ranch_names n order by n.sort limit 1; end if;
  insert into farm_animals (owner, id, kind, name, favourite, bought_at, grown_at, place)
    values (me, new_id, k.kind, nm, not exists (select 1 from farm_animals x where x.owner = me), farm_now(), to_timestamp(floor(extract(epoch from farm_now())) + 259200), where_);
  perform farm_count(me, 'animal', 1, farm_day());
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('animal', jsonb_build_object('id', new_id, 'kind', k.kind, 'name', nm, 'place', where_)));
end $$;
revoke execute on function farm_buy_animal(text, text) from public, anon;
grant execute on function farm_buy_animal(text, text) to authenticated;

-- ----- Buying from the merchant: a copy of 55's, a look too -----
create or replace function farm_merchant_buy(thing text, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  a jsonb;
  m jsonb;
  it jsonb;
  k farm_decoration_kinds;
  have integer;
  grace boolean;
  wk farm_ware_kinds;
  ak farm_animal_kinds;
  animal_ jsonb;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  if f.paddock is null then raise exception 'Get the paddock first: it''s in the Shop''s Ranch part.'; end if;
  -- (stage M: a buy honoured for 10 minutes after the visit went: its stock as it was; else the clock worked out now)
  grace := f.merchant_until is not null and farm_now() >= f.merchant_until and farm_now() < f.merchant_until + interval '10 minutes'
    and f.merchant_visit is not distinct from f.merchant_clock;
  if not grace then perform farm_merchant_open(me); end if;
  -- (stage 5b2: a decoration you have: said so, before anything else)
  if thing like 'deco:%' then
    select * into k from farm_decoration_kinds where id = substr(thing, 6);
    if found and exists (select 1 from farm_decorations x where x.owner = me and x.decoration = k.id) then raise exception 'You have the % already.', lower(k.name); end if;
  end if;
  -- (stage 5b3a: a ware you have: said so first; stage 5b3b: a look in its own words)
  if thing like 'ware:%' then
    select * into wk from farm_ware_kinds where id = substr(thing, 6);
    if found and farm_ware_had(me, wk.id) then
      if wk.kind = 'look' then raise exception 'You have the % already.', lower(wk.name); end if;
      raise exception 'You have the % already: it''s in Build.', lower(wk.name);
    end if;
  end if;
  m := case when grace then farm_merchant_json_at(me, f.merchant_until - interval '1 second') else farm_merchant_json(me) end;
  if not (m ->> 'here')::boolean then raise exception 'The merchant is away now: it comes back at a random time.'; end if;
  select x into it from jsonb_array_elements(m -> 'stock' || case when jsonb_typeof(m -> 'deco') = 'object' then jsonb_build_array(m -> 'deco') else '[]'::jsonb end
    || case when jsonb_typeof(m -> 'ware') = 'object' then jsonb_build_array(m -> 'ware') else '[]'::jsonb end) x where x ->> 'thing' = thing;
  if it is null then raise exception 'The merchant hasn''t that now.'; end if;
  if thing like 'rare:%' then
    if exists (select 1 from farm_items i where i.owner = me and i.item like 'seed.%~rare' and i.count > 0) then raise exception 'You have a rare seed already: plant it first.'; end if;
    perform farm_pay(me, 'acorns', -(it ->> 'acorns')::bigint, 'The merchant: a rare seed', req);
    perform farm_give(me, 'seed.' || (it ->> 'crop') || '~rare', 1);
  elsif thing like 'deco:%' then
    -- (stage 5b2: a decoration: once; for its acorns and its ordinary goods (a giant good is never taken))
    select * into k from farm_decoration_kinds where id = it ->> 'deco';
    perform farm_pay(me, 'acorns', -k.acorns, 'The merchant: ' || k.one, req);
    have := coalesce((select count from farm_items where owner = me and item = k.good), 0);
    if have < k.goods then
      raise exception 'You need % % for that: you have %.', k.goods, (select lower(good_name) from farm_animal_kinds where good = k.good), have;
    end if;
    update farm_items set count = count - k.goods where owner = me and item = k.good;
    insert into farm_decorations (owner, decoration, at) values (me, k.id, farm_now());
  elsif thing like 'ware:%' and (select x.kind from farm_ware_kinds x where x.id = it ->> 'ware') = 'look' then
    -- (stage 5b3b: a look: once; for its acorns and its kind's own farm-gold price (never cheaper than an ordinary one),
    -- no goods; a young animal of its kind with that look, outside the 30 (farm_ware_give); counted as an animal bought)
    select * into wk from farm_ware_kinds where id = it ->> 'ware';
    select * into ak from farm_animal_kinds x where 'animal.' || x.kind = wk.item;
    if not found then raise exception 'There''s nothing like that.'; end if;
    perform farm_pay(me, 'acorns', -wk.acorns, 'The merchant: ' || wk.one, req);
    perform farm_pay(me, 'gold', -ak.price, 'The merchant: ' || wk.one, req);
    perform farm_ware_give(me, wk.id, 'farm_merchant'); -- (the ranch settled first, in there)
    perform farm_count(me, 'animal', 1, farm_day());
    select jsonb_build_object('id', x.id, 'kind', x.kind, 'name', x.name, 'place', x.place, 'look', x.look) into animal_
      from farm_animals x where x.owner = me and x.look = wk.id;
  elsif thing like 'ware:%' then
    -- (stage 5b3a: a ware: once; for its acorns and its ordinary goods; given through farm_ware_give)
    select * into wk from farm_ware_kinds where id = it ->> 'ware';
    perform farm_pay(me, 'acorns', -wk.acorns, 'The merchant: ' || wk.one, req);
    have := coalesce((select count from farm_items where owner = me and item = wk.good), 0);
    if have < wk.goods then
      raise exception 'You need % % for that: you have %.', wk.goods, (select lower(good_name) from farm_animal_kinds where good = wk.good), have;
    end if;
    update farm_items set count = count - wk.goods where owner = me and item = wk.good;
    perform farm_ware_give(me, wk.id, 'farm_merchant');
  end if;
  perform farm_mark_day(me);
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('bought', thing) || case when animal_ is null then '{}'::jsonb else jsonb_build_object('animal', animal_) end);
end $$;
revoke execute on function farm_merchant_buy(text, text) from public, anon;
grant execute on function farm_merchant_buy(text, text) to authenticated;

-- ----- Asking the merchant for a ware next: a copy of 55's, a look too -----
create or replace function farm_merchant_ask(ware text, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  a jsonb;
  k farm_ware_kinds;
  m jsonb;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  if f.paddock is null then raise exception 'Get the paddock first: it''s in the Shop''s Ranch part.'; end if;
  perform farm_merchant_open(me);
  select * into f from farm_farms where owner = me;
  select * into k from farm_ware_kinds x where x.id = farm_merchant_ask.ware and x.kind in ('thing', 'look');
  if not found then raise exception 'There''s nothing like that.'; end if;
  if farm_ware_had(me, k.id) then
    if k.kind = 'look' then raise exception 'You have the % already.', lower(k.name); end if;
    raise exception 'You have the % already: it''s in Build.', lower(k.name);
  end if;
  if k.level > f.level then raise exception 'The % comes from level %.', lower(k.name), k.level; end if;
  m := farm_merchant_json(me);
  if (m ->> 'here')::boolean and m -> 'ware' ->> 'ware' = k.id then raise exception 'The % is here now: buy it in the Merchant tab.', lower(k.name); end if;
  if f.merchant_ware_asked is not null and f.merchant_ware_asked_visit is not distinct from f.merchant_visit then
    raise exception 'You''ve asked for one this visit already: the next visit brings it.';
  end if;
  update farm_farms set merchant_ware_asked = k.id, merchant_ware_asked_visit = f.merchant_visit where owner = me;
  perform farm_mark_day(me);
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('asked', k.id));
end $$;
revoke execute on function farm_merchant_ask(text, text) from public, anon;
grant execute on function farm_merchant_ask(text, text) to authenticated;

-- ----- A farm already in a visit when this runs: a ware where all its things were had (a look now in the turn) -----
update farm_farms set merchant_ware = farm_ware_after(owner, null, null)
  where paddock is not null and merchant_visit is not null and merchant_visit = merchant_clock and farm_now() < merchant_until and merchant_ware is null;
update farm_farms set merchant_ware_next = farm_ware_after(owner, merchant_ware, merchant_ware)
  where paddock is not null and merchant_ware is not null and merchant_ware_next is null;

-- =====================================================================
-- The Farm: friends on the ranch: brushing and feeding (update 57: stage 5c1).
-- =====================================================================
-- ----- A friend's brush on an animal (waiting till its next good is made), and the goods made after one -----
alter table farm_animals add column if not exists brushed_by uuid references profiles (id) on delete set null;
alter table farm_animals add column if not exists boosted integer not null default 0 check (boosted >= 0);
-- (who brushed which animal on which day: once a day each; a farm's older days cleared as its animals are brushed; internal)
create table if not exists farm_brushes (
  owner uuid not null references profiles (id) on delete cascade,
  animal integer not null,
  who uuid not null references profiles (id) on delete cascade,
  day date not null,
  primary key (owner, animal, who, day)
);
alter table farm_brushes enable row level security;
revoke all on farm_brushes from authenticated, anon;
-- (a helper's brushes of each kind and grass fed, toward their shares: never expiring; internal)
create table if not exists farm_shares (
  helper uuid not null references profiles (id) on delete cascade,
  what text not null check (what ~ '^[a-z_]{1,30}$'),
  n integer not null default 0 check (n >= 0),
  primary key (helper, what)
);
alter table farm_shares enable row level security;
revoke all on farm_shares from authenticated, anon;
-- (the log: ranch help is help (Thank you as for crops), its kind a brush or a feed)
alter table farm_log drop constraint if exists farm_log_kind_check;
alter table farm_log add constraint farm_log_kind_check check (kind in ('weeds', 'bugs', 'brush', 'feed')) not valid;

-- ----- The settle: a copy of 49's, a waiting brush used by the next good made -----
create or replace function farm_ranch_settle(me uuid) returns void
language plpgsql volatile security definer set search_path = public as $$
declare
  f farm_farms;
  t bigint;
  e bigint;
  nxt bigint;
  rate bigint;
  tr bigint;
  to_ bigint;
  dt bigint;
  out_ bigint;
begin
  select * into f from farm_farms where owner = me;
  if not found or f.paddock is null or f.settled_at is null then return; end if;
  t := extract(epoch from f.settled_at)::bigint;
  e := floor(extract(epoch from farm_now()))::bigint;
  if e <= t then return; end if;
  tr := f.trough;
  out_ := case when f.trough_out is null then null else extract(epoch from f.trough_out)::bigint end;
  loop
    exit when t >= e;
    select coalesce(sum(k.eats), 0) into rate from farm_animals a join farm_animal_kinds k on k.kind = a.kind
      where a.owner = me and a.place = 'paddock' and extract(epoch from a.grown_at)::bigint <= t;
    select coalesce(min(extract(epoch from a.grown_at)::bigint), e) into nxt from farm_animals a
      where a.owner = me and a.place = 'paddock' and extract(epoch from a.grown_at)::bigint > t and extract(epoch from a.grown_at)::bigint < e;
    if rate = 0 then
      t := nxt;
      continue;
    end if;
    to_ := least(nxt, t + tr / rate);
    dt := to_ - t;
    if dt > 0 then
      -- (update 57: a waiting brush used by the next good made: that good's giant chance 1 in 25 when it's collected)
      update farm_animals a set goods = a.goods + (a.progress + dt) / k.every, progress = (a.progress + dt) % k.every,
          boosted = a.boosted + case when a.brushed_by is not null and (a.progress + dt) / k.every > 0 then 1 else 0 end,
          brushed_by = case when (a.progress + dt) / k.every > 0 then null else a.brushed_by end
        from farm_animal_kinds k where k.kind = a.kind and a.owner = me and a.place = 'paddock' and extract(epoch from a.grown_at)::bigint <= t;
      tr := tr - rate * dt;
    end if;
    if to_ < nxt then
      if out_ is null then out_ := to_; end if;
      exit;
    end if;
    t := to_;
  end loop;
  update farm_farms set trough = tr, settled_at = to_timestamp(e), trough_out = case when out_ is null then null else to_timestamp(out_) end where owner = me;
end $$;
revoke execute on function farm_ranch_settle(uuid) from public, anon, authenticated;

-- ----- Collecting: a copy of 51's, the goods made after a brush rolled at 1 in 25 -----
create or replace function farm_collect(animals integer[], req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  a jsonb;
  r record;
  got jsonb := '[]';
  total integer := 0;
  fresh boolean;
  gfresh boolean;
  since integer;
  giants integer;
  i integer;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  perform farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  perform farm_ranch_settle(me);
  for r in select x.id, x.name, x.goods, x.boosted, k.good, k.kind, k.acorns from farm_animals x join farm_animal_kinds k on k.kind = x.kind
      where x.owner = me and x.goods > 0 and (animals is null or x.id = any(animals)) order by x.id for update of x loop
    since := coalesce((select g.since from farm_giant_counts g where g.owner = me and g.kind = r.kind), 0);
    giants := 0;
    for i in 1 .. r.goods loop
      since := since + 1;
      -- (update 57: the goods made after a friend's brush first, each 1 in 25)
      if since >= 74 or farm_giant_roll() < (case when i <= r.boosted then 0.040000 else 0.020000 end) then
        giants := giants + 1;
        since := 0;
      end if;
    end loop;
    insert into farm_giant_counts (owner, kind, since) values (me, r.kind, since)
      on conflict (owner, kind) do update set since = excluded.since;
    if r.goods > giants then perform farm_give(me, r.good, r.goods - giants); end if;
    gfresh := false;
    if giants > 0 then
      perform farm_give(me, r.good || '~giant', giants);
      if r.acorns > 0 then perform farm_pay(me, 'acorns', giants::bigint * r.acorns, 'Giant goods', req); end if;
      insert into farm_found (owner, crop, what, first_at, n) values (me, r.good, 'giant_good', farm_now(), giants)
        on conflict on constraint farm_found_pkey do update set n = farm_found.n + excluded.n
        returning (farm_found.n = giants) into gfresh;
    end if;
    perform farm_count(me, 'kind:' || r.good, r.goods, null);
    total := total + r.goods;
    -- (each kind of goods' first: a keepsake on the Crop book's shelf)
    insert into farm_found (owner, crop, what, first_at, n) values (me, r.good, 'goods', farm_now(), 1)
      on conflict on constraint farm_found_pkey do update set n = farm_found.n + 1
      returning (farm_found.n = 1) into fresh;
    got := got || jsonb_build_array(jsonb_build_object('id', r.id, 'name', r.name, 'good', r.good, 'n', r.goods, 'first', fresh,
      'giants', giants, 'acorns', giants * r.acorns, 'giant_first', gfresh));
    update farm_animals set goods = 0, boosted = 0 where owner = me and id = r.id;
  end loop;
  perform farm_count(me, 'collect', total, farm_day());
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('collected', got));
end $$;
revoke execute on function farm_collect(integer[], text) from public, anon;
grant execute on function farm_collect(integer[], text) to authenticated;

-- ----- The ranch's JSON: a copy of 56's, each animal's waiting brush (who: to the owner only) and the goods made after one -----
create or replace function farm_ranch_json(owner_id uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select case when f.paddock is null then null else jsonb_build_object('paddock', f.paddock, 'trough', f.trough,
    'settled_at', extract(epoch from f.settled_at)::bigint, 'trough_out', case when f.trough_out is null then null else extract(epoch from f.trough_out)::bigint end,
    'room', 4 + 2 * f.paddock_room,
    'animals', coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'kind', a.kind, 'name', a.name, 'favourite', a.favourite,
      'grown_at', extract(epoch from a.grown_at)::bigint, 'place', a.place, 'progress', a.progress, 'goods', a.goods, 'look', a.look,
      -- (update 57: a waiting brush; who, only to the owner (a visitor never learns a third friend's name; blocked: "a
      -- friend"); the goods made after one)
      'brushed', a.brushed_by is not null,
      'brushed_by', case when a.brushed_by is null or auth.uid() is distinct from a.owner then null
        when is_blocked_between(a.owner, a.brushed_by) then 'A friend' else farm_name(a.brushed_by) end,
      'boosted', a.boosted) order by a.favourite desc, a.id)
      from farm_animals a where a.owner = f.owner), '[]'),
    'decorations', coalesce((select jsonb_agg(d.decoration order by k.sort) from farm_decorations d join farm_decoration_kinds k on k.id = d.decoration where d.owner = f.owner), '[]'),
    'brushes', true) end -- (update 57: friends on the ranch are here)
  from farm_farms f where f.owner = owner_id
$$;
revoke execute on function farm_ranch_json(uuid) from public, anon, authenticated;

-- ----- A friend's farm: a copy of 49's farm_visit_json, the animals you've brushed today and your shares -----
create or replace function farm_visit_json(me uuid, them uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  f farm_farms;
  s farm_settings := farm_settings_of(them);
  at timestamptz := farm_now();
  today date := farm_day();
  open_ boolean;
begin
  select * into f from farm_farms where owner = them;
  open_ := farm_real_friends(me, them);
  return jsonb_build_object(
    'now', at, 'day', today,
    'friend', jsonb_build_object('id', them, 'name', farm_name(them), 'level', f.level, 'plots', f.plots,
      'home', (select w.id from worlds w where w.owner = them order by w.created_at, w.id limit 1),
      'guarded', farm_dog_guards(them), 'tricks_ok', farm_tricks_ok(me, them)),
    'plots', coalesce((select jsonb_agg(farm_plot_json(p, at) || case when p.crop is null then '{}'::jsonb else jsonb_build_object('pick',
        jsonb_build_object('can', open_ and farm_plot_pickable(me, p, at),
          'mine', exists (select 1 from farm_picks k where k.owner = p.owner and k.plot = p.plot and k.started = p.started and k.friend = me and k.n > 0),
          'spotted', exists (select 1 from farm_picks k where k.owner = p.owner and k.plot = p.plot and k.started = p.started and k.friend = me and k.n = 0))) end || farm_gift_json(me, p) order by p.plot) from farm_plots p where p.owner = them), '[]'),
    'thanked', exists (select 1 from farm_friend_day where owner = me and friend = them and day = today and what = 'thanks'),
    'real', farm_real_friends(me, them),
    'ranch', farm_ranch_json(them), -- (update 49: their animals to see and pet; never settled by a visit)
    -- (update 57: the animals you've brushed there today, and your shares toward a good of your own)
    'ranch_me', jsonb_build_object(
      'brushed', coalesce((select jsonb_agg(b.animal order by b.animal) from farm_brushes b where b.owner = them and b.who = me and b.day = today), '[]'),
      'shares', coalesce((select jsonb_object_agg(x.what, x.n) from farm_shares x where x.helper = me), '{}')));
end $$;
revoke execute on function farm_visit_json(uuid, uuid) from public, anon, authenticated;

-- ----- Brushing a real friend's grown animal in their paddock: once a day from you, one waiting at a time -----
create or replace function farm_brush(friend_id uuid, animal integer, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  at timestamptz := farm_now();
  today date := farm_day();
  answered jsonb;
  a farm_animals;
  k farm_animal_kinds;
  n integer;
  given integer := 0;
  reached jsonb;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  perform farm_friend_ok(me, friend_id);
  if not exists (select 1 from farm_farms where owner = me) then raise exception 'Open your own farm first.'; end if;
  perform 1 from farm_farms where owner in (me, friend_id) order by owner for update;
  answered := farm_answered(me, req);
  if answered is not null then return answered; end if;
  if not farm_real_friends(me, friend_id) then
    raise exception 'You can brush a friend''s animals once you''ve been friends a day and you''ve both played your farms.';
  end if;
  -- (their ranch settled first: the brush waits for a good made after it)
  perform farm_ranch_settle(friend_id);
  select * into a from farm_animals x where x.owner = friend_id and x.id = farm_brush.animal for update;
  if not found then raise exception 'That animal isn''t on their ranch.'; end if;
  if a.place <> 'paddock' or a.grown_at > at then raise exception 'You can brush a grown animal in their paddock.'; end if;
  if exists (select 1 from farm_brushes b where b.owner = friend_id and b.animal = a.id and b.who = me and b.day = today) then
    raise exception 'You brushed % today already.', a.name;
  end if;
  if a.brushed_by is not null then raise exception 'Already brushed: % has a better chance with its next good.', a.name; end if;
  -- (as many a day from you on a farm as its paddock holds: swapping animals in from the meadow never brushes more)
  if (select count(*) from farm_brushes b where b.owner = friend_id and b.who = me and b.day = today) >= 4 + 2 * (select paddock_room from farm_farms where owner = friend_id) then
    raise exception 'You brushed as many as their paddock holds today.';
  end if;
  select * into k from farm_animal_kinds where kind = a.kind;
  update farm_animals set brushed_by = me where owner = friend_id and id = a.id;
  delete from farm_brushes where owner = friend_id and day < today; -- (only today's count: that farm's older rows go)
  insert into farm_brushes (owner, animal, who, day) values (friend_id, a.id, me, today);
  -- (your share: one of its kind's goods every 20 brushes of it, made new)
  insert into farm_shares (helper, what, n) values (me, a.kind, 1) on conflict (helper, what) do update set n = farm_shares.n + 1 returning farm_shares.n into n;
  if n % 20 = 0 then
    perform farm_give(me, k.good, 1);
    given := 1;
  end if;
  insert into farm_log (owner, who, what, crop, n, at, kind) values (friend_id, me, 'help', a.name, 1, at, 'brush');
  reached := farm_add_xp(me, 0.25, req);
  return farm_answer(me, req, farm_visit_json(me, friend_id) || jsonb_build_object('brushed', jsonb_build_object('id', a.id, 'name', a.name, 'kind', a.kind),
    'share', jsonb_build_object('what', a.kind, 'n', n, 'given', given, 'good', k.good), 'xp', 0.25, 'levels', reached,
    'me', jsonb_build_object('level', (select level from farm_farms where owner = me), 'xp', (select xp from farm_farms where owner = me),
      'items', coalesce((select jsonb_object_agg(item, count) from farm_items where owner = me and count > 0), '{}'))));
end $$;
revoke execute on function farm_brush(uuid, integer, text) from public, anon;
grant execute on function farm_brush(uuid, integer, text) to authenticated;

-- ----- Feeding a real friend's trough with your own grass (both kinds, grass first): never more than you have -----
create or replace function farm_feed_friend(friend_id uuid, n integer, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  at timestamptz := farm_now();
  answered jsonb;
  short integer;
  have integer;
  put integer;
  from_short integer;
  was integer;
  now_n integer;
  eggs integer := 0;
  reached jsonb;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  perform farm_friend_ok(me, friend_id);
  if not exists (select 1 from farm_farms where owner = me) then raise exception 'Open your own farm first.'; end if;
  perform 1 from farm_farms where owner in (me, friend_id) order by owner for update;
  answered := farm_answered(me, req);
  if answered is not null then return answered; end if;
  if not farm_real_friends(me, friend_id) then
    raise exception 'You can feed a friend''s animals once you''ve been friends a day and you''ve both played your farms.';
  end if;
  if (select paddock from farm_farms where owner = friend_id) is null then raise exception 'They haven''t a paddock yet.'; end if;
  short := coalesce((select x.count from farm_items x where x.owner = me and x.item = 'veg.grass'), 0);
  have := short + coalesce((select x.count from farm_items x where x.owner = me and x.item = 'veg.long_grass'), 0);
  put := coalesce(n, have);
  if put < 1 or put > have then raise exception 'You have % grass: grow some on your field.', have; end if;
  -- (their ranch settled first: a write that changes how much there is)
  perform farm_ranch_settle(friend_id);
  from_short := least(put, short);
  if from_short > 0 then perform farm_give(me, 'veg.grass', -from_short); end if;
  if put > from_short then perform farm_give(me, 'veg.long_grass', -(put - from_short)); end if;
  update farm_farms set trough = trough + put::bigint * 60000, trough_out = null where owner = friend_id;
  -- (your share: a thank-you egg every 10 grass, made new)
  was := coalesce((select x.n from farm_shares x where x.helper = me and x.what = 'grass'), 0);
  insert into farm_shares (helper, what, n) values (me, 'grass', put) on conflict (helper, what) do update set n = farm_shares.n + excluded.n returning farm_shares.n into now_n;
  eggs := now_n / 10 - was / 10;
  if eggs > 0 then perform farm_give(me, 'goods.egg', eggs); end if;
  insert into farm_log (owner, who, what, n, at, kind) values (friend_id, me, 'help', put, at, 'feed');
  reached := farm_add_xp(me, round(put * 0.10, 2), req);
  return farm_answer(me, req, farm_visit_json(me, friend_id) || jsonb_build_object('fed', put, 'eggs', eggs, 'grass_n', now_n,
    'xp', round(put * 0.10, 2), 'levels', reached,
    'me', jsonb_build_object('level', (select level from farm_farms where owner = me), 'xp', (select xp from farm_farms where owner = me),
      'items', coalesce((select jsonb_object_agg(item, count) from farm_items where owner = me and count > 0), '{}'))));
end $$;
revoke execute on function farm_feed_friend(uuid, integer, text) from public, anon;
grant execute on function farm_feed_friend(uuid, integer, text) to authenticated;

-- =====================================================================
-- The Farm: weeds and bugs that reward both (update 58: stage 5c2).
-- =====================================================================
-- ----- Each trick's place, its pull and its price (a trick from before 58 has none: no hold, no reward) -----
alter table farm_tricked add column if not exists n smallint check (n is null or n between 0 and 15); -- (its problem's index on the plot)
alter table farm_tricked add column if not exists pulled_at timestamptz;
alter table farm_tricked add column if not exists pay bigint check (pay is null or pay >= 0); -- (the lower of the two levels' trick prices, when it was put down)
alter table farm_levels add column if not exists trick_back bigint check (trick_back is null or trick_back >= 0); -- (a sender's gold back at each level: the page's "58 is here")
-- (the numbers model's rows for update 58: node tools/farm-economy.mjs --sql58; don't edit by hand)
update farm_levels set trick_back = v.trick_back from (values
  (1, 90),
  (2, 90),
  (3, 90),
  (4, 90),
  (5, 90),
  (6, 90),
  (7, 90),
  (8, 90),
  (9, 90),
  (10, 90),
  (11, 117),
  (12, 117),
  (13, 117),
  (14, 117),
  (15, 117),
  (16, 117),
  (17, 117),
  (18, 117),
  (19, 117),
  (20, 117),
  (21, 117),
  (22, 117),
  (23, 117),
  (24, 117),
  (25, 117),
  (26, 144),
  (27, 144),
  (28, 144),
  (29, 144),
  (30, 144),
  (31, 144),
  (32, 144),
  (33, 144),
  (34, 144),
  (35, 144),
  (36, 144),
  (37, 144),
  (38, 144),
  (39, 144),
  (40, 144),
  (41, 171),
  (42, 171),
  (43, 171),
  (44, 171),
  (45, 171),
  (46, 171),
  (47, 171),
  (48, 171),
  (49, 171),
  (50, 171),
  (51, 171),
  (52, 171),
  (53, 171),
  (54, 171),
  (55, 171),
  (56, 198),
  (57, 198),
  (58, 198),
  (59, 198),
  (60, 198),
  (61, 198),
  (62, 198),
  (63, 198),
  (64, 198),
  (65, 198),
  (66, 198),
  (67, 198),
  (68, 198),
  (69, 198),
  (70, 198),
  (71, 225),
  (72, 225),
  (73, 225),
  (74, 225),
  (75, 225),
  (76, 225),
  (77, 225),
  (78, 225),
  (79, 225),
  (80, 225),
  (81, 225),
  (82, 225),
  (83, 225),
  (84, 225),
  (85, 225),
  (86, 252),
  (87, 252),
  (88, 252),
  (89, 252),
  (90, 252),
  (91, 252),
  (92, 252),
  (93, 252),
  (94, 252),
  (95, 252),
  (96, 252),
  (97, 252),
  (98, 252),
  (99, 252),
  (100, 252)
) v (level, trick_back) where farm_levels.level = v.level;
-- (end of the numbers model's rows for update 58)

-- ----- A crop's growing seconds, its holds, its progress and its ripe time (grow.js's growing, holdsOf, progressAt and
-- ripeAt: one sum) -----
create or replace function farm_growing(p farm_plots, c farm_crops) returns double precision
language sql stable set search_path = public as $$
  select ((case when p.cycle > 0 and c.regrow > 0 then c.regrow else c.grow end)
    * coalesce((select k.time from farm_tiers k where k.tier = p.start_tier), 1))::double precision
$$;
revoke execute on function farm_growing(farm_plots, farm_crops) from public, anon, authenticated;
-- (its holds, epoch seconds in pairs (from, to): each trick put down at T held from T + G/4 till it's pulled or T + G,
-- joined, at most 3G/4 in all)
create or replace function farm_holds(p farm_plots, c farm_crops) returns double precision[]
language plpgsql stable set search_path = public as $$
declare
  g double precision;
  r record;
  joined double precision[] := '{}';
  out_ double precision[] := '{}';
  a double precision;
  b double precision;
  left_ double precision;
  len_ double precision;
  i integer;
begin
  if p.crop is null or p.started is null then return out_; end if;
  g := farm_growing(p, c);
  for r in select extract(epoch from t.at)::double precision + g * 0.25 as f,
      least(extract(epoch from t.at)::double precision + g, coalesce(extract(epoch from t.pulled_at)::double precision, 'infinity'::double precision)) as e
    from farm_tricked t where t.owner = p.owner and t.plot = p.plot and t.started = p.started and t.n is not null order by 1, 2 loop
    if r.e <= r.f then continue; end if;
    if array_length(joined, 1) > 0 and r.f <= joined[array_length(joined, 1)] then
      joined[array_length(joined, 1)] := greatest(joined[array_length(joined, 1)], r.e);
    else
      joined := joined || r.f || r.e;
    end if;
  end loop;
  left_ := g * 0.75;
  for i in 1 .. coalesce(array_length(joined, 1), 0) / 2 loop
    exit when left_ <= 0;
    a := joined[2 * i - 1];
    b := joined[2 * i];
    len_ := least(b - a, left_);
    out_ := out_ || a || (a + len_);
    left_ := left_ - len_;
  end loop;
  return out_;
end $$;
revoke execute on function farm_holds(farm_plots, farm_crops) from public, anon, authenticated;
-- (a copy of 42's farm_progress: less half its held seconds)
create or replace function farm_progress(p farm_plots, c farm_crops, at timestamptz) returns double precision
language plpgsql stable set search_path = public as $$
declare
  h double precision[];
  held double precision := 0;
  s0 double precision;
  t1 double precision;
  i integer;
begin
  if p.crop is null or p.started is null then return 0; end if;
  s0 := extract(epoch from p.started)::double precision;
  t1 := extract(epoch from at)::double precision;
  -- (no trick on it: the old sum, no query: the stage review's m3)
  if p.tricks = 0 then return least(1, greatest(0, (t1 - s0 + p.skip) / farm_growing(p, c))); end if;
  h := farm_holds(p, c);
  for i in 1 .. coalesce(array_length(h, 1), 0) / 2 loop
    held := held + greatest(0, least(h[2 * i], t1) - greatest(h[2 * i - 1], s0));
  end loop;
  return least(1, greatest(0, (t1 - s0 + p.skip - 0.5 * held) / farm_growing(p, c)));
end $$;
revoke execute on function farm_progress(farm_plots, farm_crops, timestamptz) from public, anon, authenticated;
-- (its ripe time: farm_progress's inverse, stepping over its holds)
create or replace function farm_ripe_at(p farm_plots, c farm_crops) returns timestamptz
language plpgsql stable set search_path = public as $$
declare
  need double precision;
  t double precision;
  eff double precision := 0;
  h double precision[];
  a double precision;
  b double precision;
  slow double precision;
  i integer;
begin
  if p.crop is null or p.started is null then return null; end if;
  need := farm_growing(p, c) - p.skip;
  t := extract(epoch from p.started)::double precision;
  h := farm_holds(p, c);
  for i in 1 .. coalesce(array_length(h, 1), 0) / 2 loop
    a := h[2 * i - 1];
    b := h[2 * i];
    continue when b <= t;
    a := greatest(a, t);
    if eff + (a - t) >= need then return to_timestamp(t + (need - eff)); end if;
    eff := eff + (a - t);
    t := a;
    slow := (b - t) * 0.5;
    if eff + slow >= need then return to_timestamp(t + (need - eff) / 0.5); end if;
    eff := eff + slow;
    t := b;
  end loop;
  return to_timestamp(t + (need - eff));
end $$;
revoke execute on function farm_ripe_at(farm_plots, farm_crops) from public, anon, authenticated;
-- (a trick past its time is gone: not shown, not pulled, nothing for it)
create or replace function farm_trick_gone(p farm_plots, c farm_crops, i integer, at timestamptz) returns boolean
language sql stable set search_path = public as $$
  select (p.tricks & (1 << (i - 1))) <> 0 and exists (select 1 from farm_tricked t where t.owner = p.owner and t.plot = p.plot
    and t.started = p.started and t.n = i - 1 and t.pulled_at is null and $4 >= t.at + make_interval(secs => farm_growing(p, c)))
$$;
revoke execute on function farm_trick_gone(farm_plots, farm_crops, integer, timestamptz) from public, anon, authenticated;

-- ----- The harvest's sum: a copy of 42's farm_base, no loss for a trick -----
create or replace function farm_base(p farm_plots, c farm_crops) returns integer
language plpgsql stable set search_path = public as $$
declare
  n integer := 0;
  i integer;
  f integer;
begin
  for i in 1 .. coalesce(array_length(p.problems, 1), 0) loop
    if (p.fixed & (1 << (i - 1))) = 0 and (p.tricks & (1 << (i - 1))) = 0 then n := n + 1; end if; -- (update 58: a trick never loses fruit)
  end loop;
  f := round(c.fruit * coalesce((select k.crop from farm_tiers k where k.tier = p.tier), 1))::integer;
  return f - round(f * least(25, n * 5) / 100.0)::integer;
end $$;
revoke execute on function farm_base(farm_plots, farm_crops) from public, anon, authenticated;

-- ----- A plot as the page sees it: a copy of 48's farm_plot_json, a trick past its time gone, each trick's times -----
create or replace function farm_plot_json(p farm_plots, at timestamptz) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  c farm_crops;
  prog double precision;
  come jsonb := '[]';
  i integer;
begin
  if p.crop is null then return jsonb_build_object('plot', p.plot, 'crop', null, 'tier', p.tier); end if;
  select * into c from farm_crops where id = p.crop;
  prog := farm_progress(p, c, at);
  for i in 1 .. coalesce(array_length(p.problems, 1), 0) loop
    if p.problems[i] <= prog + 1e-9 and not farm_trick_gone(p, c, i, at) then
      come := come || jsonb_build_array(jsonb_build_object('n', i - 1, 'at', p.problems[i],
        'kind', (array['dry', 'weeds', 'bugs'])[p.kinds[i] + 1], 'fixed', (p.fixed & (1 << (i - 1))) <> 0));
    end if;
  end loop;
  return jsonb_build_object('plot', p.plot, 'crop', p.crop, 'cycle', p.cycle, 'started', p.started, 'skip', p.skip,
    'fed', p.fed, 'problems', come, 'tier', p.tier, 'start_tier', p.start_tier, 'fast', p.fast,
    'rare', p.rare, 'golden', p.rare and p.golden and prog >= 1, -- (golden: rolled when planted, shown once ripe)
    'boosts', to_jsonb(coalesce(p.boosts, '{}'::text[])), -- (stage S: the special plants helping it, from its start)
    -- (update 58: each trick's times, for the page's sum (holds) and words: its sender to the owner only ("A friend" when
    -- blocked); `mine` for its sender)
    'tricks', coalesce((select jsonb_agg(jsonb_build_object('n', t.n, 'kind', t.kind, 'at', t.at, 'pulled', t.pulled_at,
        'by', case when auth.uid() is distinct from p.owner then null when is_blocked_between(p.owner, t.friend) then 'A friend' else farm_name(t.friend) end,
        'mine', t.friend = auth.uid()) order by t.n)
      from farm_tricked t where t.owner = p.owner and t.plot = p.plot and t.started = p.started and t.n is not null), '[]'));
end $$;
revoke execute on function farm_plot_json(farm_plots, timestamptz) from public, anon, authenticated;

-- ----- A friend needing help: a copy of 39's farm_needs_help, a trick past its time gone -----
create or replace function farm_needs_help(p farm_plots, at timestamptz) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare
  c farm_crops;
  prog double precision;
  i integer;
begin
  if p.crop is null then return false; end if;
  select * into c from farm_crops where id = p.crop;
  prog := farm_progress(p, c, at);
  if prog >= 1 then return false; end if;
  for i in 1 .. coalesce(array_length(p.problems, 1), 0) loop
    if p.problems[i] <= prog + 1e-9 and (p.fixed & (1 << (i - 1))) = 0 and not farm_trick_gone(p, c, i, at) then return true; end if;
  end loop;
  return false;
end $$;
revoke execute on function farm_needs_help(farm_plots, timestamptz) from public, anon, authenticated;

-- ----- A friend's farm needing help, as you see it (never your own trick), and a copy of 40's farm_friends using it -----
create or replace function farm_needs_help_for(viewer uuid, p farm_plots, at timestamptz) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare
  c farm_crops;
  prog double precision;
  i integer;
begin
  if p.crop is null then return false; end if;
  select * into c from farm_crops where id = p.crop;
  prog := farm_progress(p, c, at);
  if prog >= 1 then return false; end if;
  for i in 1 .. coalesce(array_length(p.problems, 1), 0) loop
    if p.problems[i] <= prog + 1e-9 and (p.fixed & (1 << (i - 1))) = 0 and not farm_trick_gone(p, c, i, at)
      and not exists (select 1 from farm_tricked t where t.owner = p.owner and t.plot = p.plot and t.started = p.started and t.n = i - 1 and t.friend = viewer) then return true; end if;
  end loop;
  return false;
end $$;
revoke execute on function farm_needs_help_for(uuid, farm_plots, timestamptz) from public, anon, authenticated;

create or replace function farm_friends() returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  at timestamptz := farm_now();
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  if is_restricted(me) then raise exception 'You can''t visit friends'' farms right now.'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', x.owner, 'name', x.name, 'level', x.level, 'needs_help', x.needs, 'can_pick', x.can_pick)
      order by x.needs desc, lower(x.name))
    from (select f.owner, f.level, farm_name(f.owner) as name,
        exists (select 1 from farm_plots p where p.owner = f.owner and farm_needs_help_for(me, p, at)) as needs, -- (update 58: never for your own trick)
        farm_real_friends(me, f.owner)
          and exists (select 1 from farm_plots p where p.owner = f.owner and farm_plot_pickable(me, p, at)) as can_pick
      from friendships fr
      join farm_farms f on f.owner = case when fr.requester = me then fr.addressee else fr.requester end
      where fr.status = 'accepted' and (fr.requester = me or fr.addressee = me) and f.owner <> me
        and not is_blocked_between(me, f.owner) and farm_open_to_friends(f.owner)) x), '[]');
end $$;
revoke execute on function farm_friends() from public, anon;
grant execute on function farm_friends() to authenticated;

-- ----- A trick: a copy of 49's farm_trick, its index, its price and the sender's thanks (once its crop has sprouted) -----
create or replace function farm_trick(friend_id uuid, plot_n integer, kind text, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  at timestamptz := farm_now();
  today date := farm_day();
  answered jsonb;
  mine farm_settings;
  p farm_plots;
  c farm_crops;
  prog double precision;
  len integer;
  b integer;
  tn integer := 0;
  pay bigint;
  sxp numeric;
  sgold bigint;
  g double precision;
  reached jsonb;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  perform farm_friend_ok(me, friend_id);
  if not exists (select 1 from farm_farms where owner = me) then raise exception 'Open your own farm first.'; end if;
  perform 1 from farm_farms where owner in (me, friend_id) order by owner for update;
  answered := farm_answered(me, req);
  if answered is not null then return answered; end if;
  if kind is null or kind not in ('weeds', 'bugs') then raise exception 'The farm can''t do that.'; end if;
  if not farm_real_friends(me, friend_id) then
    raise exception 'You can play tricks on a friend''s farm once you''ve been friends a day and you''ve both played your farms.';
  end if;
  select * into p from farm_plots where owner = friend_id and plot = plot_n for update;
  if not found or p.crop is null then raise exception 'Nothing''s growing there.'; end if;
  select * into c from farm_crops where id = p.crop;
  -- (stage 4d: no tricks on a precious crop: its beans are never put at risk by others)
  -- (stage S: nor on a special plant)
  if c.special = 'feed' then raise exception 'Grass is for your animals: no tricks on it.'; end if; -- (update 49)
  if c.special is not null then raise exception '% are only their owner''s: no tricks on them.', case c.special when 'giant' then 'Giant crops' when 'plant' then 'Special plants' else 'Precious crops' end; end if;
  prog := farm_progress(p, c, at);
  if prog >= 0.5 then raise exception 'Tricks only on a crop in the first half of its growing.'; end if;
  for b in 0 .. 15 loop
    if (p.tricks & (1 << b)) <> 0 then tn := tn + 1; end if;
  end loop;
  if exists (select 1 from farm_tricked k where k.owner = friend_id and k.plot = plot_n and k.started = p.started and k.friend = me and k.kind = farm_trick.kind) then
    raise exception 'You''ve put a % on that crop already.', case when kind = 'weeds' then 'weed' else 'bug' end;
  end if;
  if tn >= 3 then raise exception 'That crop has had all the tricks it can take.'; end if;
  -- (stage L: only on crops growing half an hour or more (as natural problems); then one from your bag, last of all)
  if c.grow < 1800 then raise exception 'Tricks only on crops that grow for half an hour or more.'; end if;
  -- (update 58: and once it's sprouted, so digging it up after a trick never gives its seed back: the stage review's B1)
  if prog < 0.1 then raise exception 'Tricks only on a crop once it''s sprouted.'; end if;
  update farm_items set count = count - 1 where owner = me and item = case when farm_trick.kind = 'weeds' then 'trick.weed' else 'trick.bug' end and count >= 1;
  if not found then raise exception 'You have no %.', farm_trick.kind; end if;
  len := coalesce(array_length(p.problems, 1), 0);
  -- (it comes now: a hair before now, so it shows at once)
  update farm_plots set problems = problems || greatest(0, prog - 0.00001)::real,
    kinds = kinds || (case when kind = 'weeds' then 1 else 2 end)::smallint, tricks = tricks | (1 << len)
    where owner = friend_id and plot = plot_n;
  -- (update 58: its problem's index; the lower of the two levels' trick prices; the sender's thanks: a share of the crop's
  -- XP and of that price, made new)
  pay := least((select l.trick from farm_levels l where l.level = (select level from farm_farms where owner = me)),
    (select l.trick from farm_levels l where l.level = (select level from farm_farms where owner = friend_id)));
  insert into farm_tricked (owner, plot, started, friend, kind, at, n, pay) values (friend_id, plot_n, p.started, me, kind, at, len, pay);
  sxp := round(0.005 * round(c.xp * coalesce((select k.xp from farm_tiers k where k.tier = p.tier), 1), 2), 2);
  sgold := round(0.3 * pay);
  if sgold > 0 then perform farm_pay(me, 'gold', sgold, 'A trick''s thanks', req); end if;
  reached := farm_add_xp(me, sxp, req);
  g := (case when p.cycle > 0 and c.regrow > 0 then c.regrow else c.grow end) * coalesce((select k.time from farm_tiers k where k.tier = p.start_tier), 1);
  insert into farm_log (owner, who, what, plot, crop, n, at, kind) values (friend_id, me, 'trick', plot_n, c.id, 1, at, farm_trick.kind);
  -- (stage L: your bag's counts with the answer, as farm_pick's)
  return farm_answer(me, req, farm_visit_json(me, friend_id) || jsonb_build_object('tricked', plot_n, 'kind', farm_trick.kind,
    'reward', jsonb_build_object('xp', sxp, 'gold', sgold, 'until', at + make_interval(secs => g * 0.25)), 'levels', reached,
    'me', jsonb_build_object('items', coalesce((select jsonb_object_agg(item, count) from farm_items where owner = me and count > 0), '{}'),
      'level', (select level from farm_farms where owner = me), 'xp', (select xp from farm_farms where owner = me),
      'gold', (select balance from farm_wallet where owner = me and money = 'gold'))));
end $$;
revoke execute on function farm_trick(uuid, integer, text, text) from public, anon;
grant execute on function farm_trick(uuid, integer, text, text) to authenticated;

-- ----- Your farm's acts: a copy of 51's farm_act, tending pulls a trick for your reward -----
create or replace function farm_act(plot_list integer[], what text, crop_id text, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  p farm_plots;
  c farm_crops;
  pick farm_crops;
  answered jsonb;
  skipped jsonb := '[]';
  done jsonb := '[]';
  stage_at double precision[] := array[0, 0.1, 0.3, 0.6, 1];
  at timestamptz := farm_now();
  today date := farm_day();
  gained numeric := 0;
  tend_used integer; -- (tending's XP given today)
  give integer;
  reached jsonb;
  prog double precision;
  secs integer;
  st integer;
  n integer;
  i integer;
  kept integer;
  nt integer; -- (of those fixed, not friends' tricks: the XP and the count)
  trk farm_tricked; -- (update 58: a trick pulled, its reward)
  rxp numeric;
  rgold bigint;
  pxp numeric;
  pgold bigint;
  add integer;
  pl integer;
  span double precision; -- (this crop's growing seconds, × its start soil's time)
  t farm_tiers; -- (the plot's soil)
  luck farm_mutations;
  roll double precision;
  lucky boolean;
  got_item text; -- (the fruit's item: plain, Plump or Glowing)
  got_xp numeric;
  ahead double precision;
  plant_rare boolean := false; -- (stage 4c: a rare seed planted)
  gold_now boolean := false;
  ready0 integer[]; -- (the collections ready to claim before a harvest)
  keep_new boolean; -- (stage 4d: a precious crop's first harvest: a keepsake, said in the harvest's card)
  b_fruit numeric; -- (stage S: the powers on a crop from the special plants beside it at its start)
  b_xp numeric;
  b_luck double precision;
  extra integer;
  gift_seed text; -- (the lantern tree's seeds)
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  answered := farm_answered(me, req);
  if answered is not null then return answered; end if;
  if what is null or what not in ('plant', 'tend', 'harvest', 'dig', 'feed', 'feed_fast') then raise exception 'The farm can''t do that.'; end if;
  -- (stage 4e: 24 plots and the big bed)
  if plot_list is null or cardinality(plot_list) = 0 or cardinality(plot_list) > 25 then raise exception 'Choose 1 to 25 plots.'; end if;
  -- (fast fertiliser: one crop at a time, never a row of them by dragging)
  if what = 'feed_fast' and cardinality(plot_list) > 1 then raise exception 'Fast fertiliser goes on one crop at a time.'; end if;
  if what = 'plant' then
    -- (stage 4c: crop_id can be a rare seed's (veg.potato~rare); a rare seed only of a crop that crops once)
    select * into pick from farm_crops where id = split_part(coalesce(crop_id, ''), '~', 1);
    if not found or (crop_id like '%~%' and crop_id <> pick.id || '~rare') then raise exception 'There are no seeds like that.'; end if;
    plant_rare := crop_id = pick.id || '~rare';
    if plant_rare and pick.harvests > 1 then raise exception 'Rare seeds are for crops that crop once.'; end if;
    if plant_rare and pick.special is not null then raise exception 'There are no seeds like that.'; end if;
  end if;
  if what = 'harvest' then ready0 := farm_ready_collections(me); end if;
  tend_used := case when f.tend_day = today then f.tend_xp else 0 end;
  for pl in select x from unnest(plot_list) with ordinality u(x, o) group by x order by min(o) loop
    select * into p from farm_plots where owner = me and plot = pl for update;
    if not found then
      skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', case when pl between 0 and 23 or pl = 100 then 'not yours yet' else 'no such plot' end));
      continue;
    end if;
    if what = 'plant' then
      if p.crop is not null then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'already planted')); continue; end if;
      -- (stage 4d: precious seeds aren't for sale (bought with beans) but are planted as any)
      -- (stage 4e: the big bed (plot 100) grows giants only, and giants only grow there)
      if (pl = 100) <> (coalesce(pick.special, '') = 'giant') then
        skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', case when pl = 100 then 'the big bed grows giants' else 'giants grow on the big bed' end));
        continue;
      end if;
      if (not pick.for_sale and coalesce(pick.special, '') not in ('precious', 'giant', 'plant', 'feed')) or pick.level > f.level then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'not open to you yet')); continue; end if;
      -- (stage S: one of each special plant planted at a time (spare seeds kept), so powers never stack)
      if pick.special = 'plant' and exists (select 1 from farm_plots q where q.owner = me and q.crop = pick.id) then
        skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'one at a time'));
        continue;
      end if;
      update farm_items set count = count - 1 where owner = me and item = 'seed.' || crop_id and count >= 1;
      if not found then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'no seeds left')); continue; end if;
      p := farm_start(p, pick, 0);
      p.planted_day := today;
      -- (stage 4c: a rare crop's golden rolled now, hidden till it's ripe: 1 in 100, or the 20th rare crop without one;
      -- the count moved here, where golden's decided (two rare crops growing at once keep the promise))
      gold_now := false;
      if plant_rare then
        -- (a dug rare seed's roll kept: used, not rolled again)
        select rare_held into gold_now from farm_farms where owner = me;
        if gold_now is not null then
          update farm_farms set rare_held = null where owner = me;
        else
          gold_now := farm_golden_roll() < 0.01 or (select rare_since_golden from farm_farms where owner = me) + 1 >= 20;
          update farm_farms set rare_since_golden = case when gold_now then 0 else rare_since_golden + 1 end where owner = me;
        end if;
      end if;
      update farm_plots set crop = p.crop, cycle = p.cycle, started = p.started, planted_day = p.planted_day, skip = 0, fed = 0,
        problems = p.problems, kinds = p.kinds, fixed = 0, tricks = 0, picked = 0, start_tier = p.start_tier, fast = false, boosts = p.boosts,
        rare = plant_rare, golden = plant_rare and gold_now where owner = me and plot = pl;
      perform farm_count(me, 'plant', 1, today);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', pick.id, 'rare', plant_rare));
      continue;
    end if;
    if p.crop is null then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nothing growing')); continue; end if;
    select * into c from farm_crops where id = p.crop;
    prog := farm_progress(p, c, at);
    secs := case when p.cycle > 0 and c.regrow > 0 then c.regrow else c.grow end;
    span := secs * coalesce((select k.time from farm_tiers k where k.tier = p.start_tier), 1)::double precision;
    select * into t from farm_tiers where tier = p.tier;
    if what = 'tend' then
      if prog >= 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'ripe: its care is settled')); continue; end if;
      n := 0;
      nt := 0;
      pxp := 0;
      pgold := 0;
      for i in 1 .. coalesce(array_length(p.problems, 1), 0) loop
        if p.problems[i] <= prog + 1e-9 and (p.fixed & (1 << (i - 1))) = 0 and not farm_trick_gone(p, c, i, farm_now()) then
          p.fixed := p.fixed | (1 << (i - 1));
          n := n + 1;
          if (p.tricks & (1 << (i - 1))) = 0 then nt := nt + 1;
          else
            -- (update 58: a friend's trick pulled, in time or late (the product owner): your reward, a share of the crop's
            -- XP and worth (its gold at most a share of the trick's price); its hold stops now; one from before 58: none)
            select * into trk from farm_tricked x where x.owner = me and x.plot = pl and x.started = p.started and x.n = i - 1;
            if found then
              update farm_tricked x set pulled_at = farm_now() where x.owner = me and x.plot = pl and x.started = p.started and x.n = i - 1;
              rxp := round(0.05 * round(c.xp * coalesce(t.xp, 1), 2), 2);
              rgold := least(round(0.1 * c.fruit * c.sell), round(0.3 * trk.pay));
              pxp := pxp + rxp;
              pgold := pgold + rgold;
            end if;
          end if;
        end if;
      end loop;
      if n = 0 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nothing to tend')); continue; end if;
      update farm_plots set fixed = p.fixed where owner = me and plot = pl;
      give := nt; -- (stage L: 1 XP for each natural problem, no daily cap)
      gained := gained + give + pxp;
      tend_used := tend_used + give;
      perform farm_count(me, 'tend', nt, today);
      if pgold > 0 then perform farm_pay(me, 'gold', pgold, 'A trick pulled', req); end if;
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'fixed', n) || case when pxp > 0 or pgold > 0 then jsonb_build_object('reward', jsonb_build_object('xp', pxp, 'gold', pgold)) else '{}'::jsonb end);
    elsif what = 'harvest' then
      if prog < 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'not ripe yet')); continue; end if;
      -- (one sum (stage 4a): the fruit × the soil, rounded, after care (farm_base, as a pick's), less what friends picked)
      n := farm_base(p, c);
      kept := greatest(0, n - p.picked);
      -- (stage S: the special plants beside it at its start: the honey bush's more fruit (before luck), marigolds' more XP,
      -- the clover's luck (one of each at a time, so never two of a kind))
      select coalesce(sum(k.power_n) filter (where k.power = 'fruit'), 0), coalesce(sum(k.power_n) filter (where k.power = 'xp'), 0),
        coalesce(max(k.power_n) filter (where k.power = 'luck'), 1)::double precision
        into b_fruit, b_xp, b_luck from farm_crops k where k.id = any(coalesce(p.boosts, '{}'::text[]));
      extra := round(kept * b_fruit)::integer;
      kept := kept + extra;
      -- (luck: one roll a crop of half an hour or more, each chance × the soil's luck; picks are never lucky)
      lucky := false;
      if c.grow >= 1800 and coalesce(c.special, '') not in ('giant', 'plant', 'feed') then -- (update 49: grass never rolls luck) -- (stage 4e: a giant's harvest is its own reward; stage S: a special plant's too)
        roll := farm_luck_roll();
        for luck in select * from farm_mutations order by sort loop
          if roll < luck.chance * coalesce(t.luck, 1) * b_luck then lucky := true; exit; end if;
          roll := roll - luck.chance * coalesce(t.luck, 1) * b_luck;
        end loop;
      end if;
      if not lucky then luck := null; end if;
      got_item := coalesce(case when c.special = 'giant' then c.base end, c.id) || case when p.rare then '~rare' else '' end; -- (stage 4c: a rare crop's fruit; 4e: a giant's, its base crop's)
      if luck.kind is not null then
        kept := kept * luck.qty; -- (Bountiful, Abundant: ×2, ×3 the fruit kept)
        if luck.price > 1 then got_item := got_item || '~' || luck.kind; end if; -- (Plump, Glowing: their own fruit)
        insert into farm_found (owner, crop, what, first_at, n) values (me, c.id, luck.kind, at, 1)
          on conflict on constraint farm_found_pkey do update set n = farm_found.n + 1;
      end if;
      if kept > 0 then perform farm_give(me, got_item, kept); end if;
      -- (stage 4d: a precious crop's harvests kept: its first one is a keepsake on the Crop book's shelf)
      keep_new := false;
      if c.special in ('precious', 'giant', 'plant') then -- (stage 4e: a giant's too; stage S: a special plant's)
        insert into farm_found (owner, crop, what, first_at, n) values (me, c.id, c.special, at, 1)
          on conflict on constraint farm_found_pkey do update set n = farm_found.n + 1
          returning (farm_found.n = 1) into keep_new;
      end if;
      -- (stage S: the lantern tree's seeds with each harvest: power_n of your grade's day crop (the day's gift's crop))
      gift_seed := null;
      if c.power = 'seeds' then
        select k.id into gift_seed from farm_crops k where k.for_sale and k.rhythm = 'day' and k.harvests = 1 and k.level <= f.level
          order by k.level desc, k.sort limit 1;
        if gift_seed is not null then perform farm_give(me, 'seed.' || gift_seed, c.power_n::integer); end if;
      end if;
      -- (stage S: each harvest counts toward the special plants' challenges open at your level)
      perform farm_challenge_step(me, c, luck.kind is not null, f.level);
      -- (stage 4c: a rare crop harvested; golden: 2 golden beans)
      if p.rare then
        update farm_farms set rare_harvests_since = case when p.golden then 0 else rare_harvests_since + 1 end where owner = me;
        insert into farm_found (owner, crop, what, first_at, n) values (me, c.id, 'rare', at, 1)
          on conflict on constraint farm_found_pkey do update set n = farm_found.n + 1;
        if p.golden then
          perform farm_give(me, 'bean.golden', 2);
          insert into farm_found (owner, crop, what, first_at, n) values (me, c.id, 'golden', at, 1)
            on conflict on constraint farm_found_pkey do update set n = farm_found.n + 1;
        end if;
      end if;
      got_xp := round(c.xp * coalesce(t.xp, 1) * (1 + b_xp), 2); -- (stage S: marigolds' more XP)
      gained := gained + got_xp;
      perform farm_count(me, 'harvest', 1, today);
      perform farm_count(me, 'kind:' || c.id, 1, null);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'fruit', kept, 'picked', p.picked,
        'lost', round(c.fruit * coalesce(t.crop, 1))::integer - n, 'xp', got_xp, 'luck', luck.kind, 'item', got_item,
        'rare', p.rare, 'golden', p.rare and p.golden, 'beans', case when p.rare and p.golden then 2 else 0 end,
        'keepsake', coalesce(keep_new, false), 'extra', extra, 'boosts', to_jsonb(coalesce(p.boosts, '{}'::text[])),
        'seeds', case when gift_seed is null then null else jsonb_build_object('crop', gift_seed, 'n', c.power_n::integer) end));
      if p.cycle + 1 < c.harvests then
        p := farm_start(p, c, p.cycle + 1);
        update farm_plots set cycle = p.cycle, started = p.started, skip = 0, fed = 0, problems = p.problems, kinds = p.kinds, fixed = 0, tricks = 0, picked = 0,
          start_tier = p.start_tier, fast = false, boosts = p.boosts, rare = false, golden = false where owner = me and plot = pl;
      else
        update farm_plots set crop = null, cycle = 0, started = null, planted_day = null, skip = 0, fed = 0, problems = '{}', kinds = '{}', fixed = 0, tricks = 0, picked = 0,
          fast = false, boosts = '{}', rare = false, golden = false where owner = me and plot = pl;
      end if;
    elsif what = 'dig' then
      -- (before it sprouts (the seed stage of its first crop): the seed back, and the day's planted count back)
      if p.cycle = 0 and prog < stage_at[2] and c.special is distinct from 'plant' then -- (stage S: a special plant's seed never comes back)
        -- (stage 4c: a rare seed comes back rare; its golden roll undone (the promise kept: a golden one's count back to 19))
        perform farm_give(me, 'seed.' || c.id || case when p.rare then '~rare' else '' end, 1);
        if p.rare then update farm_farms set rare_held = p.golden where owner = me; end if; -- (its roll kept for the next)
        perform farm_count(me, 'plant', -1, p.planted_day);
        done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'seed', true));
      else
        done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'seed', false));
      end if;
      update farm_plots set crop = null, cycle = 0, started = null, planted_day = null, skip = 0, fed = 0, problems = '{}', kinds = '{}', fixed = 0, tricks = 0, picked = 0,
        fast = false, boosts = '{}', rare = false, golden = false where owner = me and plot = pl;
    elsif what = 'feed' then
      if prog >= 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'ripe already')); continue; end if;
      st := 0;
      for i in 1 .. 4 loop
        if prog >= stage_at[i] - 1e-9 then st := i - 1; end if;
      end loop;
      if (p.fed & (1 << st)) <> 0 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'fed this stage')); continue; end if;
      -- (the rest of the stage, at most 4 hours, rounded half up as grow.js; under a second left: nothing to skip)
      add := round(least(14400, (stage_at[st + 2] - prog) * span)::numeric)::integer;
      if add < 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nearly ripe')); continue; end if;
      update farm_items set count = count - 1 where owner = me and item = 'fertiliser' and count >= 1;
      if not found then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'no fertiliser left')); continue; end if;
      update farm_plots set skip = skip + add, fed = fed | (1 << st) where owner = me and plot = pl;
      perform farm_count(me, 'feed', 1, today);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'skip', add));
    elsif what = 'feed_fast' then
      -- (fast fertiliser (stage 4a): 4 hours off at once (or all that's left), any stage; the problems that would have come
      -- in the time it skips are fixed with it (no XP: a bag never costs fruit to problems unseen); not on a crop with
      -- under half an hour left; stage L: as many bags as you have, no daily count)
      if prog >= 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'ripe already')); continue; end if;
      if c.special = 'plant' then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'special')); continue; end if; -- (stage S)
      if c.special = 'feed' then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'grass')); continue; end if; -- (update 51: never on grass)
      if (1 - prog) * span < 1800 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nearly ripe')); continue; end if;
      add := round(least(14400, (1 - prog) * span)::numeric)::integer;
      update farm_items set count = count - 1 where owner = me and item = 'fertiliser.fast' and count >= 1;
      if not found then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'no fast fertiliser left')); continue; end if;
      ahead := least(1, prog + add / span);
      n := 0;
      for i in 1 .. coalesce(array_length(p.problems, 1), 0) loop
        if p.problems[i] > prog + 1e-9 and p.problems[i] <= ahead + 1e-9 and (p.fixed & (1 << (i - 1))) = 0 then
          p.fixed := p.fixed | (1 << (i - 1));
          n := n + 1;
        end if;
      end loop;
      update farm_plots set skip = skip + add, fixed = p.fixed, fast = true where owner = me and plot = pl;
      perform farm_count(me, 'feed_fast', 1, today);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'skip', add, 'fixed', n));
    end if;
  end loop;
  if what = 'tend' then update farm_farms set tend_day = today, tend_xp = tend_used where owner = me; end if;
  -- (who picked or tricked a crop that's gone (harvested, dug): no longer needed)
  if what in ('harvest', 'dig') then
    delete from farm_picks k where k.owner = me
      and not exists (select 1 from farm_plots q where q.owner = me and q.plot = k.plot and q.started = k.started);
    delete from farm_tricked k where k.owner = me
      and not exists (select 1 from farm_plots q where q.owner = me and q.plot = k.plot and q.started = k.started);
    -- (stage S: the gifts friends took from a special plant that's gone)
    delete from farm_gifts k where k.owner = me
      and not exists (select 1 from farm_plots q where q.owner = me and q.plot = k.plot and q.crop = k.crop and coalesce(q.planted_day, date '2000-01-01') = k.planted_day);
  end if;
  reached := farm_add_xp(me, gained, req);
  -- (stage 4c: the collections this harvest made ready to claim: said on its card)
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('done', done, 'skipped', skipped, 'levels', reached,
    'completed', case when what = 'harvest' then to_jsonb(array(select x from unnest(farm_ready_collections(me)) x where not x = any(ready0))) else '[]'::jsonb end));
end $$;
revoke execute on function farm_act(integer[], text, text, text) from public, anon;
grant execute on function farm_act(integer[], text, text, text) to authenticated;

-- ----- Helping a friend: a copy of 47's farm_help, a trick pulled for them (never your own) a tenth of their reward -----
create or replace function farm_help(friend_id uuid, plot_list integer[], req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  at timestamptz := farm_now();
  today date := farm_day();
  answered jsonb;
  p farm_plots;
  c farm_crops;
  prog double precision;
  pl integer;
  i integer;
  n integer;
  nt integer;
  fixed_all integer := 0;
  plain_all integer := 0; -- (fixed, not tricks: the XP and the count)
  give integer := 0;
  done jsonb := '[]';
  skipped jsonb := '[]';
  reached jsonb;
  trk farm_tricked;
  t farm_tiers;
  hxp numeric := 0;
  hgold bigint := 0;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  perform farm_friend_ok(me, friend_id);
  if not exists (select 1 from farm_farms where owner = me) then raise exception 'Open your own farm first.'; end if;
  -- (the locks, always in this order: your pace row (farm_pace_check), then both farms in one statement, the lower id
  -- first, then the plots: two friends acting on each other's farms at once never wait on each other forever)
  perform 1 from farm_farms where owner in (me, friend_id) order by owner for update;
  answered := farm_answered(me, req);
  if answered is not null then return answered; end if;
  if plot_list is null or cardinality(plot_list) = 0 or cardinality(plot_list) > 25 then raise exception 'Choose 1 to 25 plots.'; end if; -- (stage 4e: and the big bed)
  for pl in select x from unnest(plot_list) with ordinality u(x, o) group by x order by min(o) loop
    select * into p from farm_plots where owner = friend_id and plot = pl for update;
    if not found or p.crop is null then
      skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nothing growing'));
      continue;
    end if;
    select * into c from farm_crops where id = p.crop;
    prog := farm_progress(p, c, at);
    if prog >= 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'ripe: its care is settled')); continue; end if;
    n := 0;
    nt := 0;
    select * into t from farm_tiers where tier = p.tier;
    for i in 1 .. coalesce(array_length(p.problems, 1), 0) loop
      if p.problems[i] <= prog + 1e-9 and (p.fixed & (1 << (i - 1))) = 0 and not farm_trick_gone(p, c, i, at) then
        trk := null;
        if (p.tricks & (1 << (i - 1))) <> 0 then
          select * into trk from farm_tricked x where x.owner = friend_id and x.plot = pl and x.started = p.started and x.n = i - 1;
          if found and trk.friend = me then continue; end if; -- (update 58: never your own trick)
        end if;
        p.fixed := p.fixed | (1 << (i - 1));
        n := n + 1;
        if (p.tricks & (1 << (i - 1))) = 0 then nt := nt + 1;
        elsif trk.n is not null then
          -- (update 58: a friend's trick pulled as help: a tenth of the owner's reward, the helper's; its hold stops now)
          update farm_tricked x set pulled_at = farm_now() where x.owner = friend_id and x.plot = pl and x.started = p.started and x.n = i - 1;
          hxp := hxp + round(0.1 * round(0.05 * round(c.xp * coalesce(t.xp, 1), 2), 2), 2);
          hgold := hgold + round(0.1 * least(round(0.1 * c.fruit * c.sell), round(0.3 * trk.pay)));
        end if;
      end if;
    end loop;
    if n = 0 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nothing to tend')); continue; end if;
    update farm_plots set fixed = p.fixed where owner = friend_id and plot = pl;
    fixed_all := fixed_all + n;
    plain_all := plain_all + nt;
    done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'fixed', n));
  end loop;
  if fixed_all > 0 then
    give := plain_all; -- (stage L: 1 XP for each natural problem, no daily cap)
    perform farm_friend_count(me, friend_id, 'help_xp', give);
    perform farm_count(me, 'help', plain_all, today);
    insert into farm_log (owner, who, what, n, at) values (friend_id, me, 'help', fixed_all, at);
  end if;
  if hgold > 0 then perform farm_pay(me, 'gold', hgold, 'A trick pulled for a friend', req); end if;
  reached := farm_add_xp(me, give + hxp, req);
  return farm_answer(me, req, farm_visit_json(me, friend_id) || jsonb_build_object('done', done, 'skipped', skipped,
    'xp', give + hxp, 'trick_reward', jsonb_build_object('xp', hxp, 'gold', hgold), 'levels', reached, 'me', jsonb_build_object('level', (select level from farm_farms where owner = me),
      'xp', (select xp from farm_farms where owner = me), 'gold', (select balance from farm_wallet where owner = me and money = 'gold'))));
end $$;
revoke execute on function farm_help(uuid, integer[], text) from public, anon;
grant execute on function farm_help(uuid, integer[], text) to authenticated;

-- ----- The testers' panel: a copy of 55's farm_tester, every trick time moved with its crop -----
create or replace function farm_tester(tool text, arg jsonb, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  a jsonb;
  num numeric;
  n bigint;
  top integer;
  it text;
  h double precision := 0;
  lo double precision;
  hi double precision;
  mid double precision;
  shift interval;
  i integer;
  gp farm_plots;
  gc farm_crops;
  g double precision;
  grown integer := 0;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  if not exists (select 1 from farm_testers where user_id = me) then raise exception 'That''s for the farm''s testers only.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  if arg is null or jsonb_typeof(arg) <> 'object' then raise exception 'The farm can''t do that.'; end if;
  insert into farm_totals (owner, what, n) values (me, 'exchange', 1) on conflict (owner, what) do nothing;
  if tool = 'level' then
    -- (any level, up or down: its XP; no level's gold or gems paid)
    select max(level) into top from farm_levels;
    num := case when jsonb_typeof(arg -> 'n') = 'number' then (arg ->> 'n')::numeric end;
    if num is null or num <> trunc(num) or num < 1 or num > top then raise exception 'Choose a level from 1 to %.', top; end if;
    update farm_farms set level = num::integer, xp = (select total from farm_levels where level = num::integer) where owner = me;
  elsif tool = 'give' then
    num := case when jsonb_typeof(arg -> 'n') = 'number' then (arg ->> 'n')::numeric end;
    if arg ? 'deco' or arg ? 'ware' then num := 1; end if;
    if num is null or num <> trunc(num) or num < 1 or num > 1000000 then raise exception 'Choose 1 to 1,000,000.'; end if;
    n := num::bigint;
    if arg ? 'money' then
      if coalesce(arg ->> 'money', '') not in ('gold', 'gems', 'acorns') then raise exception 'The farm can''t do that.'; end if;
      perform farm_pay(me, arg ->> 'money', n, 'Testing', req);
    elsif arg ? 'item' then
      it := arg ->> 'item';
      if it is null or not (it in ('fertiliser', 'fertiliser.fast', 'bean.golden', 'trick.weed', 'trick.bug')
        or exists (select 1 from farm_crops c where it in ('seed.' || c.id, c.id, c.id || '~rare', 'seed.' || c.id || '~rare'))
        or exists (select 1 from farm_animal_kinds k where it in (k.good, k.good || '~giant'))) then
        raise exception 'There''s nothing like that.';
      end if;
      perform farm_give(me, it, n::integer);
    elsif arg ? 'ware' then
      -- (update 55: a ware, as the merchant gives it: in Build)
      if not exists (select 1 from farm_ware_kinds where id = arg ->> 'ware') then raise exception 'There''s nothing like that.'; end if;
      perform farm_ware_give(me, arg ->> 'ware', 'farm_testing');
    elsif arg ? 'deco' then
      if not exists (select 1 from farm_decoration_kinds where id = arg ->> 'deco') then raise exception 'There''s nothing like that.'; end if;
      if f.paddock is null then raise exception 'Get the paddock first: it''s in the Shop''s Ranch part.'; end if;
      insert into farm_decorations (owner, decoration, at) values (me, arg ->> 'deco', farm_now()) on conflict do nothing;
    else
      raise exception 'The farm can''t do that.';
    end if;
  elsif tool = 'merchant' then
    if f.paddock is null then raise exception 'Get the paddock first: it''s in the Shop''s Ranch part.'; end if;
    if arg ->> 'to' = 'here' then
      -- (a new visit from now, its stock fixed)
      perform farm_merchant_open(me);
      update farm_farms set merchant_from = farm_now(), merchant_until = farm_now() + interval '48 hours', merchant_clock = coalesce(merchant_clock, 0) + 1 where owner = me;
      perform farm_merchant_open(me);
    elsif arg ->> 'to' = 'away' then
      -- (gone now: the next at its gap from now)
      perform farm_merchant_open(me);
      update farm_farms set merchant_until = least(merchant_until, farm_now()), merchant_from = least(merchant_from, farm_now()) where owner = me;
    else
      raise exception 'The farm can''t do that.';
    end if;
  elsif tool = 'time' then
    -- (your farm's own times moved back together, so everything happens as it would have; days stay the real ones)
    if arg ->> 'hours' in ('1', '6', '24') then
      h := (arg ->> 'hours')::double precision;
    elsif arg ->> 'to' = 'ripe' and not exists (select 1 from farm_plots p join farm_crops c on c.id = p.crop where p.owner = me
        and p.crop is not null and p.started is not null and farm_progress(p, c, farm_now()) < 1) then
      h := 0; -- (every crop ripe already: nothing moved)
    elsif arg ->> 'to' = 'ripe' then
      lo := 0;
      hi := 168;
      for i in 1 .. 16 loop
        mid := (lo + hi) / 2;
        if exists (select 1 from farm_plots p join farm_crops c on c.id = p.crop where p.owner = me and p.crop is not null and p.started is not null
            and farm_progress(p, c, farm_now() + make_interval(secs => mid * 3600)) < 1) then
          lo := mid;
        else
          hi := mid;
        end if;
      end loop;
      h := ceil(hi * 60) / 60;
    else
      raise exception 'The farm can''t do that.';
    end if;
    shift := make_interval(secs => h * 3600);
    update farm_plots set started = started - shift where owner = me and started is not null;
    update farm_picks set started = started - shift where owner = me;
    update farm_tricked set started = started - shift, at = at - shift, pulled_at = pulled_at - shift where owner = me; -- (update 58: its times too)
    update farm_animals set grown_at = grown_at - shift, bought_at = bought_at - shift where owner = me;
    update farm_farms set settled_at = settled_at - shift, trough_out = trough_out - shift,
      merchant_from = merchant_from - shift, merchant_until = merchant_until - shift where owner = me;
    update farm_settings set food_until = food_until - shift where owner = me and food_until is not null;
  elsif tool = 'grow' then
    -- (update 54: every plant grown now: each plot's own start moved back by what it had left, its friends' picks and
    -- tricks with it; nothing else moves (animals, the trough, the merchant, the days))
    for gp in select * from farm_plots x where x.owner = me and x.crop is not null and x.started is not null loop
      select * into gc from farm_crops where id = gp.crop;
      g := farm_progress(gp, gc, farm_now());
      if g < 1 then
        -- (update 58: by its ripe time (its holds too): every time on the plot moved back so it's ripe now)
        shift := make_interval(secs => ceil(extract(epoch from (farm_ripe_at(gp, gc) - farm_now()))) + 1);
        update farm_picks set started = started - shift where owner = me and plot = gp.plot and started = gp.started;
        update farm_tricked set started = started - shift, at = at - shift, pulled_at = pulled_at - shift where owner = me and plot = gp.plot and started = gp.started;
        update farm_plots set started = started - shift where owner = me and plot = gp.plot;
        grown := grown + 1;
      end if;
    end loop;
  else
    raise exception 'The farm can''t do that.';
  end if;
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('tested', tool, 'hours', h, 'grown', grown));
end $$;
revoke execute on function farm_tester(text, jsonb, text) from public, anon;
grant execute on function farm_tester(text, jsonb, text) to authenticated;

-- =====================================================================
-- The admin panel and big messages (update 59: stage A).
-- =====================================================================
-- ----- Sunrise's admins: the account named owner when this first ran, by id (never by name again: a mark says it's
-- done); made a farm tester too, in that once-only step. Internal. (Safety's admin, am_i_admin(), the first account,
-- is a separate thing) -----
create table if not exists sunrise_admins (
  user_id uuid primary key references profiles (id) on delete cascade,
  added_at timestamptz not null default now()
);
alter table sunrise_admins enable row level security;
revoke all on sunrise_admins from authenticated, anon;
create table if not exists sunrise_admins_added (
  once boolean primary key default true check (once),
  at timestamptz not null default now()
);
alter table sunrise_admins_added enable row level security;
revoke all on sunrise_admins_added from authenticated, anon;
do $$
begin
  if not exists (select 1 from sunrise_admins_added) then
    insert into sunrise_admins (user_id) select id from profiles where username = 'owner' on conflict do nothing;
    insert into farm_testers (user_id) select user_id from sunrise_admins on conflict do nothing;
    -- (a tester's main task 11 counted done, as update 53's: a tester's farm can't exchange)
    insert into farm_totals (owner, what, n) select user_id, 'exchange', 1 from sunrise_admins on conflict (owner, what) do nothing;
    insert into sunrise_admins_added (once) values (true);
  end if;
end $$;

-- (are you one of Sunrise's admins? yours only; false for everyone else)
create or replace function sunrise_is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and exists (select 1 from sunrise_admins where user_id = auth.uid())
$$;
revoke execute on function sunrise_is_admin() from public, anon;
grant execute on function sunrise_is_admin() to authenticated;

-- ----- The admin's record: every use of the panel (yours, a tester's, Me too), a year; read by no page directly -----
create table if not exists admin_log (
  id bigint generated always as identity primary key,
  by_user uuid references profiles (id) on delete set null,
  tool text not null check (char_length(tool) between 1 and 30),
  target text not null check (char_length(target) between 1 and 40), -- ('me', 'everyone' or a username)
  to_user uuid references profiles (id) on delete set null,
  what jsonb not null default '{}',
  request text,
  at timestamptz not null default now()
);
alter table admin_log enable row level security;
revoke all on admin_log from authenticated, anon;
create index if not exists admin_log_at on admin_log (at);
create or replace function admin_note(me uuid, tool text, target text, to_id uuid, what jsonb, req text) returns void
language plpgsql security definer set search_path = public as $$
begin
  insert into admin_log (by_user, tool, target, to_user, what, request) values (me, left(tool, 30), left(coalesce(target, 'me'), 40), to_id, coalesce(what, '{}'), req);
  delete from admin_log where at < now() - interval '1 year';
end $$;
revoke execute on function admin_note(uuid, text, text, uuid, jsonb, text) from public, anon, authenticated;

-- (the admin's name check: found, their display name, whether they have a farm yet; and how many accounts there are)
create or replace function sunrise_admin_who(name text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  p profiles;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  if not exists (select 1 from sunrise_admins where user_id = me) then raise exception 'That''s for Sunrise''s admin only.'; end if;
  if name is not null and btrim(name) <> '' then
    select * into p from profiles where username = lower(btrim(name));
  end if;
  return jsonb_build_object('found', p.id is not null, 'username', p.username, 'name', p.display_name,
    'farm', p.id is not null and exists (select 1 from farm_farms where owner = p.id), 'accounts', (select count(*) from profiles));
end $$;
revoke execute on function sunrise_admin_who(text) from public, anon;
grant execute on function sunrise_admin_who(text) to authenticated;

-- ----- A Build thing given by Sunrise: a third way to earn things (decision 0012) -----
alter table earned drop constraint if exists earned_source_check;
alter table earned add constraint earned_source_check check (source in ('farm_merchant', 'farm_testing', 'farm_gift')) not valid;
create or replace function earn_item(who uuid, item text, source text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if who is null or item is null or item !~ '^[a-z]+\.[a-zA-Z0-9_]{1,60}$' then raise exception 'That isn''t a thing to earn.'; end if;
  if source is null or source not in ('farm_merchant', 'farm_testing', 'farm_gift') then raise exception 'That isn''t a way to earn things.'; end if;
  insert into earned (user_id, item, source) values (who, earn_item.item, earn_item.source) on conflict do nothing;
end $$;
revoke execute on function earn_item(uuid, text, text) from public, anon, authenticated;

-- ----- Gifts from Sunrise: one row a gift (to one player, or none: everyone), each farm opening it once, within 30
-- days; an everyone gift only for the accounts made before it. Internal -----
create table if not exists sunrise_gifts (
  id bigint generated always as identity primary key,
  by_user uuid references profiles (id) on delete set null,
  to_user uuid references profiles (id) on delete cascade,
  what jsonb not null,
  words text not null check (char_length(words) between 1 and 120),
  at timestamptz not null,
  taken_back timestamptz
);
alter table sunrise_gifts enable row level security;
revoke all on sunrise_gifts from authenticated, anon;
create index if not exists sunrise_gifts_to on sunrise_gifts (to_user, at);
create table if not exists sunrise_gifts_opened (
  gift bigint not null references sunrise_gifts (id) on delete cascade,
  owner uuid not null references profiles (id) on delete cascade,
  at timestamptz not null,
  primary key (gift, owner)
);
alter table sunrise_gifts_opened enable row level security;
revoke all on sunrise_gifts_opened from authenticated, anon;

-- (a gift's words for its card: "10,000 farm gold", "12 potato seeds", "a garden bench", "level 20")
create or replace function sunrise_gift_words(what jsonb) returns text
language plpgsql stable security definer set search_path = public as $$
declare
  n bigint := coalesce((what ->> 'n')::bigint, 1);
  it text := what ->> 'item';
  bid text;
  nm text;
  num text := to_char(coalesce((what ->> 'n')::bigint, 1), 'FM999,999,999,999');
begin
  if what ? 'money' then
    return num || ' ' || case what ->> 'money' when 'gold' then 'farm gold' when 'gems' then case when n = 1 then 'gem' else 'gems' end else case when n = 1 then 'acorn' else 'acorns' end end;
  elsif what ? 'item' then
    bid := split_part(regexp_replace(it, '^seed\.', ''), '~', 1);
    nm := case
      when it = 'bean.golden' then case when n = 1 then 'golden bean' else 'golden beans' end
      when it = 'fertiliser' then case when n = 1 then 'bag of fertiliser' else 'bags of fertiliser' end
      when it = 'fertiliser.fast' then case when n = 1 then 'bag of fast fertiliser' else 'bags of fast fertiliser' end
      when it like 'goods.%' then (case when it like '%~giant' then 'giant ' else '' end) || lower((select k.good_name from farm_animal_kinds k where k.good = bid))
      when it like 'seed.%' then (case when it like '%~rare' then 'rare ' else '' end) || lower((select c.name from farm_crops c where c.id = bid)) || case when n = 1 then ' seed' else ' seeds' end
      else (case when it like '%~rare' then 'rare ' else '' end) || lower((select c.name from farm_crops c where c.id = bid))
    end;
    return case when it like 'seed.%' or it like 'bean.%' or it like 'fertiliser%' then num || ' ' || coalesce(nm, it) else num || ' × ' || coalesce(nm, it) end;
  elsif what ? 'deco' then
    return coalesce((select d.one from farm_decoration_kinds d where d.id = what ->> 'deco'), 'a decoration');
  elsif what ? 'ware' then
    return coalesce((select w.one from farm_ware_kinds w where w.id = what ->> 'ware'), 'a thing for Build');
  elsif what ? 'level' then
    return 'up to level ' || (what ->> 'level');
  elsif what ? 'merchant' then
    return 'the travelling merchant, here now';
  end if;
  return 'a gift';
end $$;
revoke execute on function sunrise_gift_words(jsonb) from public, anon, authenticated;

-- (opening your waiting gifts, each in a step of its own: one that can't be taken yet (no paddock; a full warehouse)
-- waits; anything else is passed by and noted in the record, never stopping the farm's opening; the card's words and
-- the levels reached)
create or replace function sunrise_gift_open(me uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  g sunrise_gifts;
  f farm_farms;
  made timestamptz := (select p.created_at from profiles p where p.id = me);
  opened jsonb := '[]';
  reached jsonb := '[]';
  got jsonb;
  lv integer;
  need numeric;
  gave boolean;
begin
  for g in select * from sunrise_gifts x where (x.to_user = me or (x.to_user is null and (made is null or made <= x.at)))
      and x.taken_back is null and x.at > farm_now() - interval '30 days'
      and not exists (select 1 from sunrise_gifts_opened o where o.gift = x.id and o.owner = me)
      order by x.at, x.id loop
    begin
      got := '[]';
      gave := true;
      if g.what ? 'money' then
        perform farm_pay(me, g.what ->> 'money', (g.what ->> 'n')::bigint, 'A gift from Sunrise', null);
      elsif g.what ? 'item' then
        perform farm_give(me, g.what ->> 'item', (g.what ->> 'n')::integer);
      elsif g.what ? 'deco' then
        select * into f from farm_farms where owner = me;
        if f.paddock is null then raise exception 'Get the paddock first: it''s in the Shop''s Ranch part.'; end if;
        gave := not exists (select 1 from farm_decorations d where d.owner = me and d.decoration = g.what ->> 'deco');
        insert into farm_decorations (owner, decoration, at) values (me, g.what ->> 'deco', farm_now()) on conflict do nothing;
      elsif g.what ? 'ware' then
        -- (one you have already (a thing, or a rare animal of that look): opened, no card)
        gave := not (farm_ware_had(me, g.what ->> 'ware') or exists (select 1 from farm_animals x where x.owner = me and x.look = g.what ->> 'ware'));
        perform farm_ware_give(me, g.what ->> 'ware', 'farm_gift');
      elsif g.what ? 'level' then
        -- (up only: the XP it takes, so each level's gold and gems are paid as in play)
        lv := (g.what ->> 'level')::integer;
        select * into f from farm_farms where owner = me;
        need := (select l.total from farm_levels l where l.level = lv) - f.xp;
        gave := need > 0;
        if need > 0 then got := farm_add_xp(me, need, null); end if;
      elsif g.what ? 'merchant' then
        select * into f from farm_farms where owner = me;
        if f.paddock is null then raise exception 'Get the paddock first: it''s in the Shop''s Ranch part.'; end if;
        perform farm_merchant_open(me);
        update farm_farms set merchant_from = farm_now(), merchant_until = farm_now() + interval '48 hours', merchant_clock = coalesce(merchant_clock, 0) + 1 where owner = me;
        perform farm_merchant_open(me);
      end if;
      insert into sunrise_gifts_opened (gift, owner, at) values (g.id, me, farm_now());
      if gave then opened := opened || jsonb_build_array(jsonb_build_object('id', g.id, 'words', g.words, 'ware', g.what ? 'ware')); end if;
      reached := reached || got;
    exception when others then
      -- (can't be taken yet (no paddock, a full warehouse), or the database busy (a deadlock, a lock, short of room):
      -- waits, opened when it can be; anything else is passed by, noted in the record)
      if sqlerrm like 'Your warehouse is full%' or sqlerrm like 'Get the paddock first%' or sqlstate like '40%' or sqlstate like '53%' or sqlstate like '55%' or sqlstate like '57%' then
        null;
      else
        insert into sunrise_gifts_opened (gift, owner, at) values (g.id, me, farm_now()) on conflict do nothing;
        perform admin_note(g.by_user, 'gift_failed', 'me', me, jsonb_build_object('gift', g.id, 'why', left(sqlerrm, 200)), null);
      end if;
    end;
  end loop;
  return jsonb_build_object('gifts', opened, 'levels', reached);
end $$;
revoke execute on function sunrise_gift_open(uuid) from public, anon, authenticated;

-- (a gift sent: the admin's farm_tester for a player or everyone; its words and its row)
create or replace function sunrise_gift_send(me uuid, to_id uuid, gw jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  w text := sunrise_gift_words(gw);
  gid bigint;
begin
  delete from sunrise_gifts where at < farm_now() - interval '60 days';
  insert into sunrise_gifts (by_user, to_user, what, words, at) values (me, to_id, gw, left(w, 120), farm_now()) returning id into gid;
  return jsonb_build_object('id', gid, 'words', w);
end $$;
revoke execute on function sunrise_gift_send(uuid, uuid, jsonb) from public, anon, authenticated;

-- ----- The panel: a copy of 58's farm_tester, for a player or everyone too (stage A), every use in the record -----
create or replace function farm_tester(tool text, arg jsonb, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  a jsonb;
  num numeric;
  n bigint;
  top integer;
  it text;
  h double precision := 0;
  lo double precision;
  hi double precision;
  mid double precision;
  shift interval;
  i integer;
  gp farm_plots;
  gc farm_crops;
  g double precision;
  grown integer := 0;
  tgt jsonb := case when jsonb_typeof(arg) = 'object' then arg -> 'target' end; -- (stage A: whose: me (none), a player, everyone)
  to_id uuid;
  tname text;
  gift_what jsonb;
  sent jsonb;
  cap bigint;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  if not exists (select 1 from farm_testers where user_id = me) then raise exception 'That''s for the farm''s testers only.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  if arg is null or jsonb_typeof(arg) <> 'object' then raise exception 'The farm can''t do that.'; end if;
  insert into farm_totals (owner, what, n) values (me, 'exchange', 1) on conflict (owner, what) do nothing; -- (the caller's own only)
  if tgt is not null and tgt <> '"me"'::jsonb then
    -- (stage A: for a player or everyone: Sunrise's admin only; the adding tools only (give, level up, the merchant here),
    -- each one gift that each farm opens on its own next opening: nothing here touches another farm)
    if not exists (select 1 from sunrise_admins where user_id = me) then raise exception 'That''s for Sunrise''s admin only.'; end if;
    if tgt = '"everyone"'::jsonb then
      tname := 'everyone';
    elsif jsonb_typeof(tgt) = 'object' and jsonb_typeof(tgt -> 'user') = 'string' then
      select p.id, p.username into to_id, tname from profiles p where p.username = lower(btrim(tgt ->> 'user'));
      if to_id is null then raise exception 'There''s nobody called %.', left(btrim(tgt ->> 'user'), 20); end if;
    else
      raise exception 'The farm can''t do that.';
    end if;
    if tool = 'give' then
      num := case when jsonb_typeof(arg -> 'n') = 'number' then (arg ->> 'n')::numeric end;
      if arg ? 'deco' or arg ? 'ware' then num := 1; end if;
      cap := case when arg ? 'money' then 100000 else 1000 end;
      if num is null or num <> trunc(num) or num < 1 or num > cap then raise exception 'For others, choose 1 to %.', to_char(cap, 'FM999,999'); end if;
      if arg ? 'money' then
        if coalesce(arg ->> 'money', '') not in ('gold', 'gems', 'acorns') then raise exception 'The farm can''t do that.'; end if;
        gift_what := jsonb_build_object('money', arg ->> 'money', 'n', num::bigint);
      elsif arg ? 'item' then
        it := arg ->> 'item';
        if it is null or not (it in ('fertiliser', 'fertiliser.fast', 'bean.golden')
          or exists (select 1 from farm_crops c where it in ('seed.' || c.id, c.id, c.id || '~rare', 'seed.' || c.id || '~rare'))
          or exists (select 1 from farm_animal_kinds k where it in (k.good, k.good || '~giant'))) then
          raise exception 'There''s nothing like that.';
        end if;
        gift_what := jsonb_build_object('item', it, 'n', num::bigint);
      elsif arg ? 'ware' then
        if not exists (select 1 from farm_ware_kinds where id = arg ->> 'ware') then raise exception 'There''s nothing like that.'; end if;
        gift_what := jsonb_build_object('ware', arg ->> 'ware');
      elsif arg ? 'deco' then
        if not exists (select 1 from farm_decoration_kinds where id = arg ->> 'deco') then raise exception 'There''s nothing like that.'; end if;
        gift_what := jsonb_build_object('deco', arg ->> 'deco');
      else
        raise exception 'The farm can''t do that.';
      end if;
    elsif tool = 'level' then
      select max(level) into top from farm_levels;
      num := case when jsonb_typeof(arg -> 'n') = 'number' then (arg ->> 'n')::numeric end;
      if num is null or num <> trunc(num) or num < 1 or num > top then raise exception 'Choose a level from 1 to %.', top; end if;
      gift_what := jsonb_build_object('level', num::integer);
    elsif tool = 'merchant' and arg ->> 'to' = 'here' then
      gift_what := jsonb_build_object('merchant', 'here');
    else
      raise exception 'That''s for your own farm only.';
    end if;
    sent := sunrise_gift_send(me, to_id, gift_what) || jsonb_build_object('to', tname);
    perform admin_note(me, tool, tname, to_id, gift_what, req);
    return farm_answer(me, req, farm_json(me) || jsonb_build_object('tested', tool, 'hours', 0, 'grown', 0, 'sent', sent));
  end if;
  if tool = 'level' then
    -- (any level, up or down: its XP; no level's gold or gems paid)
    select max(level) into top from farm_levels;
    num := case when jsonb_typeof(arg -> 'n') = 'number' then (arg ->> 'n')::numeric end;
    if num is null or num <> trunc(num) or num < 1 or num > top then raise exception 'Choose a level from 1 to %.', top; end if;
    update farm_farms set level = num::integer, xp = (select total from farm_levels where level = num::integer) where owner = me;
  elsif tool = 'give' then
    num := case when jsonb_typeof(arg -> 'n') = 'number' then (arg ->> 'n')::numeric end;
    if arg ? 'deco' or arg ? 'ware' then num := 1; end if;
    if num is null or num <> trunc(num) or num < 1 or num > 1000000 then raise exception 'Choose 1 to 1,000,000.'; end if;
    n := num::bigint;
    if arg ? 'money' then
      if coalesce(arg ->> 'money', '') not in ('gold', 'gems', 'acorns') then raise exception 'The farm can''t do that.'; end if;
      perform farm_pay(me, arg ->> 'money', n, 'Testing', req);
    elsif arg ? 'item' then
      it := arg ->> 'item';
      if it is null or not (it in ('fertiliser', 'fertiliser.fast', 'bean.golden', 'trick.weed', 'trick.bug')
        or exists (select 1 from farm_crops c where it in ('seed.' || c.id, c.id, c.id || '~rare', 'seed.' || c.id || '~rare'))
        or exists (select 1 from farm_animal_kinds k where it in (k.good, k.good || '~giant'))) then
        raise exception 'There''s nothing like that.';
      end if;
      perform farm_give(me, it, n::integer);
    elsif arg ? 'ware' then
      -- (update 55: a ware, as the merchant gives it: in Build)
      if not exists (select 1 from farm_ware_kinds where id = arg ->> 'ware') then raise exception 'There''s nothing like that.'; end if;
      perform farm_ware_give(me, arg ->> 'ware', 'farm_testing');
    elsif arg ? 'deco' then
      if not exists (select 1 from farm_decoration_kinds where id = arg ->> 'deco') then raise exception 'There''s nothing like that.'; end if;
      if f.paddock is null then raise exception 'Get the paddock first: it''s in the Shop''s Ranch part.'; end if;
      insert into farm_decorations (owner, decoration, at) values (me, arg ->> 'deco', farm_now()) on conflict do nothing;
    else
      raise exception 'The farm can''t do that.';
    end if;
  elsif tool = 'merchant' then
    if f.paddock is null then raise exception 'Get the paddock first: it''s in the Shop''s Ranch part.'; end if;
    if arg ->> 'to' = 'here' then
      -- (a new visit from now, its stock fixed)
      perform farm_merchant_open(me);
      update farm_farms set merchant_from = farm_now(), merchant_until = farm_now() + interval '48 hours', merchant_clock = coalesce(merchant_clock, 0) + 1 where owner = me;
      perform farm_merchant_open(me);
    elsif arg ->> 'to' = 'away' then
      -- (gone now: the next at its gap from now)
      perform farm_merchant_open(me);
      update farm_farms set merchant_until = least(merchant_until, farm_now()), merchant_from = least(merchant_from, farm_now()) where owner = me;
    else
      raise exception 'The farm can''t do that.';
    end if;
  elsif tool = 'time' then
    -- (your farm's own times moved back together, so everything happens as it would have; days stay the real ones)
    if arg ->> 'hours' in ('1', '6', '24') then
      h := (arg ->> 'hours')::double precision;
    elsif arg ->> 'to' = 'ripe' and not exists (select 1 from farm_plots p join farm_crops c on c.id = p.crop where p.owner = me
        and p.crop is not null and p.started is not null and farm_progress(p, c, farm_now()) < 1) then
      h := 0; -- (every crop ripe already: nothing moved)
    elsif arg ->> 'to' = 'ripe' then
      lo := 0;
      hi := 168;
      for i in 1 .. 16 loop
        mid := (lo + hi) / 2;
        if exists (select 1 from farm_plots p join farm_crops c on c.id = p.crop where p.owner = me and p.crop is not null and p.started is not null
            and farm_progress(p, c, farm_now() + make_interval(secs => mid * 3600)) < 1) then
          lo := mid;
        else
          hi := mid;
        end if;
      end loop;
      h := ceil(hi * 60) / 60;
    else
      raise exception 'The farm can''t do that.';
    end if;
    shift := make_interval(secs => h * 3600);
    update farm_plots set started = started - shift where owner = me and started is not null;
    update farm_picks set started = started - shift where owner = me;
    update farm_tricked set started = started - shift, at = at - shift, pulled_at = pulled_at - shift where owner = me; -- (update 58: its times too)
    update farm_animals set grown_at = grown_at - shift, bought_at = bought_at - shift where owner = me;
    update farm_farms set settled_at = settled_at - shift, trough_out = trough_out - shift,
      merchant_from = merchant_from - shift, merchant_until = merchant_until - shift where owner = me;
    update farm_settings set food_until = food_until - shift where owner = me and food_until is not null;
  elsif tool = 'grow' then
    -- (update 54: every plant grown now: each plot's own start moved back by what it had left, its friends' picks and
    -- tricks with it; nothing else moves (animals, the trough, the merchant, the days))
    for gp in select * from farm_plots x where x.owner = me and x.crop is not null and x.started is not null loop
      select * into gc from farm_crops where id = gp.crop;
      g := farm_progress(gp, gc, farm_now());
      if g < 1 then
        -- (update 58: by its ripe time (its holds too): every time on the plot moved back so it's ripe now)
        shift := make_interval(secs => ceil(extract(epoch from (farm_ripe_at(gp, gc) - farm_now()))) + 1);
        update farm_picks set started = started - shift where owner = me and plot = gp.plot and started = gp.started;
        update farm_tricked set started = started - shift, at = at - shift, pulled_at = pulled_at - shift where owner = me and plot = gp.plot and started = gp.started;
        update farm_plots set started = started - shift where owner = me and plot = gp.plot;
        grown := grown + 1;
      end if;
    end loop;
  else
    raise exception 'The farm can''t do that.';
  end if;
  perform admin_note(me, tool, 'me', me, arg, req); -- (stage A: every use of the panel in the record)
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('tested', tool, 'hours', h, 'grown', grown));
end $$;
revoke execute on function farm_tester(text, jsonb, text) from public, anon;
grant execute on function farm_tester(text, jsonb, text) to authenticated;

-- ----- Opening your farm: a copy of 51's farm_get, opening gifts from Sunrise -----
create or replace function farm_get() returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  r record;
  rewards jsonb := '[]';
  opened jsonb; -- (stage A: gifts from Sunrise opened)
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  insert into farm_farms (owner, room_at, made_at, made_day) values (me, farm_now(), farm_now(), farm_day())
    on conflict (owner) do nothing;
  if found then
    insert into farm_plots (owner, plot) select me, g from generate_series(0, 5) g on conflict do nothing;
    perform farm_pay(me, 'gold', 6000, 'A new farm', null);
    perform farm_pay(me, 'gems', 0, 'A new farm', null);
    perform farm_give(me, 'seed.veg.potato', 6);
    perform farm_give(me, 'seed.veg.radish', 12);
  end if;
  perform farm_lock(me);
  perform farm_ranch_settle(me); -- (update 49: the ranch's goods built up since, settled first)
  perform farm_merchant_open(me); -- (update 51: the merchant's days: today's counted on opening)
  opened := sunrise_gift_open(me); -- (stage A: gifts from Sunrise, each opened once)
  -- (update 41: an invite's reward, settled only in the inviter's own call: a friend you invited has played their farm on
  -- 3 days, and you're real friends (not blocked either way); 2 bags of fertiliser and 10 gems; at most 5 in all)
  for r in select i.invitee from farm_invites i where i.inviter = me and i.rewarded_at is null
      and coalesce((select t.n from farm_totals t where t.owner = i.invitee and t.what = 'days'), 0) >= 3
      and farm_real_friends(me, i.invitee) and not is_blocked_between(me, i.invitee) order by i.at loop
    exit when (select count(*) from farm_invites x where x.inviter = me and x.rewarded_at is not null) >= 5;
    update farm_invites set rewarded_at = farm_now() where inviter = me and invitee = r.invitee;
    perform farm_give(me, 'fertiliser', 2);
    perform farm_pay(me, 'gems', 10, 'Thanks for inviting a friend', null);
    rewards := rewards || jsonb_build_array(farm_name(r.invitee));
  end loop;
  -- (update 41: the welcome back, offered when it's earned (farm_offer_welcome))
  perform farm_offer_welcome(me);
  -- (keeping only what's needed: the ledger 90 days, answers a day, the day's counts 8 days; and everyone's farm logs 7
  -- days and friends' day counts 8, whoever opens a farm: a player who stops playing doesn't keep collecting who visited)
  delete from farm_ledger where owner = me and at < farm_now() - interval '90 days';
  delete from farm_requests where owner = me and at < farm_now() - interval '1 day';
  delete from farm_counts where owner = me and day < farm_day() - 8;
  delete from farm_log where at < farm_now() - interval '7 days';
  delete from farm_friend_day where day < farm_day() - 8;
  return farm_json(me) || jsonb_build_object('invite_rewards', rewards, 'sunrise_gifts', opened -> 'gifts', 'sunrise_levels', opened -> 'levels');
end $$;
revoke execute on function farm_get() from public, anon;
grant execute on function farm_get() to authenticated;

-- ----- Big messages from Sunrise: to one person (yourself, to see it), or none: everyone (the accounts made before it);
-- each shown once, in a big window, within 7 days; read through row-level security (and so heard live) -----
create table if not exists big_messages (
  id bigint generated always as identity primary key,
  by_user uuid references profiles (id) on delete set null,
  to_user uuid references profiles (id) on delete cascade,
  words text not null check (char_length(words) between 1 and 300),
  at timestamptz not null default now(),
  taken_back timestamptz,
  request text not null check (request ~ '^[A-Za-z0-9_-]{8,64}$'),
  unique (by_user, request)
);
alter table big_messages enable row level security;
revoke all on big_messages from anon;
revoke insert, update, delete, truncate, references, trigger on big_messages from authenticated;
grant select on big_messages to authenticated;
create index if not exists big_messages_to on big_messages (to_user, at);
-- (one for you: to you, or to everyone and sent after your account was made; the last 7 days; not taken back)
create or replace function big_message_for(m_to uuid, m_at timestamptz, m_back timestamptz, who uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select who is not null and m_back is null and m_at > now() - interval '7 days'
    and (m_to = who or (m_to is null and m_at >= coalesce((select p.created_at from profiles p where p.id = who), '-infinity'::timestamptz)))
$$;
revoke execute on function big_message_for(uuid, timestamptz, timestamptz, uuid) from public, anon;
grant execute on function big_message_for(uuid, timestamptz, timestamptz, uuid) to authenticated;
drop policy if exists "big messages for you" on big_messages;
create policy "big messages for you" on big_messages for select to authenticated using (big_message_for(to_user, at, taken_back, auth.uid()));
create table if not exists big_message_reads (
  message bigint not null references big_messages (id) on delete cascade,
  user_id uuid not null references profiles (id) on delete cascade,
  at timestamptz not null default now(),
  primary key (message, user_id)
);
alter table big_message_reads enable row level security;
revoke all on big_message_reads from anon, authenticated;
-- (heard live: added to the live updates once; nothing to do where there are none)
do $$ begin
  alter publication supabase_realtime add table big_messages;
exception when duplicate_object or undefined_object then null;
end $$;

-- (a big message sent: Sunrise's admin only; to "me" (or none), {"user": name} or "everyone"; the words trimmed, control
-- and direction-flipping characters taken out, 1 to 300 letters, at most 8 line breaks; 5 a day to everyone; a request
-- answered once)
create or replace function big_message_send(target jsonb, words text, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  to_id uuid;
  tname text;
  w text;
  m big_messages;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  if not exists (select 1 from sunrise_admins where user_id = me) then raise exception 'That''s for Sunrise''s admin only.'; end if;
  if req is null or req !~ '^[A-Za-z0-9_-]{8,64}$' then raise exception 'That request isn''t right.'; end if;
  perform pg_advisory_xact_lock(hashtext('big_message_send:' || me::text));
  select * into m from big_messages x where x.by_user = me and x.request = req;
  if found then
    return jsonb_build_object('id', m.id, 'to', case when m.to_user is null then 'everyone' when m.to_user = me then 'me' else (select p.username from profiles p where p.id = m.to_user) end);
  end if;
  if target is null or target = '"me"'::jsonb then
    to_id := me;
    tname := 'me';
  elsif target = '"everyone"'::jsonb then
    tname := 'everyone';
  elsif jsonb_typeof(target) = 'object' and jsonb_typeof(target -> 'user') = 'string' then
    select p.id, p.username into to_id, tname from profiles p where p.username = lower(btrim(target ->> 'user'));
    if to_id is null then raise exception 'There''s nobody called %.', left(btrim(target ->> 'user'), 20); end if;
  else
    raise exception 'Choose who it''s for.';
  end if;
  w := regexp_replace(coalesce(words, ''), E'\r\n?|[\u2028\u2029]', E'\n', 'g');
  w := regexp_replace(w, '[\u0001-\u0009\u000B-\u001F\u007F-\u009F\u200B\u200C\u200E\u200F\u202A-\u202E\u2066-\u2069\uFEFF]', '', 'g');
  w := regexp_replace(w, '^[\s\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]+|[\s\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]+$', '', 'g');
  if w = '' then raise exception 'Write your message first.'; end if;
  if char_length(w) > 300 then raise exception 'A big message is at most 300 letters.'; end if;
  if char_length(w) - char_length(replace(w, E'\n', '')) > 8 then raise exception 'A big message has at most 8 line breaks.'; end if;
  if to_id is null and (select count(*) from big_messages x where x.to_user is null and x.at > now() - interval '1 day') >= 5 then
    raise exception 'That''s 5 big messages to everyone today: send the next tomorrow.';
  end if;
  delete from big_messages where at < now() - interval '7 days';
  insert into big_messages (by_user, to_user, words, request) values (me, to_id, w, req) returning * into m;
  perform admin_note(me, 'message', tname, to_id, jsonb_build_object('words', w), req);
  return jsonb_build_object('id', m.id, 'to', tname);
end $$;
revoke execute on function big_message_send(jsonb, text, text) from public, anon;
grant execute on function big_message_send(jsonb, text, text) to authenticated;

-- (your big messages not read yet, oldest first)
create or replace function big_messages_waiting() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'words', m.words, 'at', m.at) order by m.at, m.id), '[]'::jsonb)
  from big_messages m
  where big_message_for(m.to_user, m.at, m.taken_back, auth.uid())
    and not exists (select 1 from big_message_reads r where r.message = m.id and r.user_id = auth.uid())
$$;
revoke execute on function big_messages_waiting() from public, anon;
grant execute on function big_messages_waiting() to authenticated;

-- (one read: never shown to you again, on any device; only one that's for you)
create or replace function big_message_read(id bigint) returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  if exists (select 1 from big_messages m where m.id = big_message_read.id and big_message_for(m.to_user, m.at, m.taken_back, me)) then
    insert into big_message_reads (message, user_id) values (big_message_read.id, me) on conflict do nothing;
  end if;
end $$;
revoke execute on function big_message_read(bigint) from public, anon;
grant execute on function big_message_read(bigint) to authenticated;

-- ----- What you've sent: the last 20 gifts and big messages (when, to whom, what, how many opened or read), and taking
-- one back (it stops for everyone who hasn't opened or seen it yet) -----
create or replace function admin_sent() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  if not exists (select 1 from sunrise_admins where user_id = me) then raise exception 'That''s for Sunrise''s admin only.'; end if;
  return coalesce((select jsonb_agg(x.j order by x.at desc, x.id desc) from (
    select * from (
      select g.at, g.id, jsonb_build_object('kind', 'gift', 'id', g.id, 'at', g.at, 'words', g.words, 'back', g.taken_back is not null,
        'to', case when g.to_user is null then 'everyone' when g.to_user = me then 'me' else (select p.username from profiles p where p.id = g.to_user) end,
        'opened', (select count(*) from sunrise_gifts_opened o where o.gift = g.id)) as j
      from sunrise_gifts g where g.by_user = me
      union all
      select m.at, m.id, jsonb_build_object('kind', 'message', 'id', m.id, 'at', m.at, 'words', m.words, 'back', m.taken_back is not null,
        'to', case when m.to_user is null then 'everyone' when m.to_user = me then 'me' else (select p.username from profiles p where p.id = m.to_user) end,
        'opened', (select count(*) from big_message_reads r where r.message = m.id))
      from big_messages m where m.by_user = me
    ) y order by y.at desc, y.id desc limit 20
  ) x), '[]'::jsonb);
end $$;
revoke execute on function admin_sent() from public, anon;
grant execute on function admin_sent() to authenticated;

create or replace function admin_take_back(kind text, id bigint) returns jsonb
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  if not exists (select 1 from sunrise_admins where user_id = me) then raise exception 'That''s for Sunrise''s admin only.'; end if;
  if kind = 'gift' then
    update sunrise_gifts g set taken_back = coalesce(g.taken_back, now()) where g.id = admin_take_back.id and g.by_user = me;
  elsif kind = 'message' then
    update big_messages m set taken_back = coalesce(m.taken_back, now()) where m.id = admin_take_back.id and m.by_user = me;
  else
    raise exception 'There''s nothing like that.';
  end if;
  if not found then raise exception 'There''s nothing like that.'; end if;
  perform admin_note(me, 'take_back', 'me', null, jsonb_build_object('kind', kind, 'id', id), null);
  return admin_sent();
end $$;
revoke execute on function admin_take_back(text, bigint) from public, anon;
grant execute on function admin_take_back(text, bigint) to authenticated;

-- =====================================================================
-- The Farm: picking every plant, and guard berries (update 60: stage P).
-- =====================================================================
-- ----- Guard berries: a crop of their own (`special` guard: never lucky, no fast fertiliser, never sold) -----
alter table farm_crops drop constraint if exists farm_crops_special_check;
alter table farm_crops add constraint farm_crops_special_check check (special is null or special in ('precious', 'giant', 'plant', 'feed', 'guard')) not valid;
-- (the numbers model's rows for update 60: node tools/farm-economy.mjs --sql60; don't edit by hand)
insert into farm_crops (id, name, kind, level, rhythm, label, grow, regrow, harvests, fruit, sell, seed, xp, stage, for_sale, sort, special, beans, base, size, one, power, power_n, challenge, target) values
  ('fruit.guard_berry', 'Guard berries', 'fruit', 8, 'day', 'once a day, 3 crops', 75600, 75600, 3, 4, 0, 4800, 72, 'P', false, 44, 'guard', 0, null, 0, 'Guard berry', null, 0, null, 0)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, level = excluded.level, rhythm = excluded.rhythm, label = excluded.label, grow = excluded.grow, regrow = excluded.regrow, harvests = excluded.harvests, fruit = excluded.fruit, sell = excluded.sell, seed = excluded.seed, xp = excluded.xp, stage = excluded.stage, for_sale = excluded.for_sale, sort = excluded.sort, special = excluded.special, beans = excluded.beans, base = excluded.base, size = excluded.size, one = excluded.one, power = excluded.power, power_n = excluded.power_n, challenge = excluded.challenge, target = excluded.target;
-- (end of the numbers model's rows for update 60)

-- ----- A plot's guard (hours friends can't pick it, from ripe) and the old rule kept for crops planted before this ran
-- (marked the one time the column is added: a second run marks nothing) -----
alter table farm_plots add column if not exists guard numeric not null default 0 check (guard >= 0 and guard <= 100000);
do $$
begin
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'farm_plots' and column_name = 'own_only') then
    alter table farm_plots add column own_only boolean not null default false;
    update farm_plots p set own_only = true from farm_crops c where c.id = p.crop and p.crop is not null and (p.rare or c.special is not null);
  end if;
end $$;

-- (guarded now: guard berries on it, their hours from its ripe time not over)
create or replace function farm_guarded(p farm_plots, c farm_crops, at timestamptz) returns boolean
language plpgsql stable security definer set search_path = public as $$
begin
  if p.crop is null or coalesce(p.guard, 0) <= 0 or c.id is null then return false; end if;
  return at < farm_ripe_at(p, c) + make_interval(secs => (p.guard * 3600)::double precision);
end $$;
revoke execute on function farm_guarded(farm_plots, farm_crops, timestamptz) from public, anon, authenticated;

-- ----- Can this friend pick it? A copy of 45's farm_plot_pickable: every crop (not one kept by the old rule, a guarded
-- one, or grass for a picker with no paddock) -----
create or replace function farm_plot_pickable(me uuid, p farm_plots, at timestamptz) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare c farm_crops;
begin
  if p.crop is null then return false; end if;
  if p.own_only then return false; end if; -- (stage P: planted before update 60: kept by the old rule till it's harvested)
  select * into c from farm_crops where id = p.crop;
  if farm_progress(p, c, at) < 1 then return false; end if;
  if farm_guarded(p, c, at) then return false; end if; -- (stage P: guard berries on it)
  if c.special = 'feed' and not exists (select 1 from farm_farms f where f.owner = me and f.paddock is not null) then return false; end if; -- (stage P: grass, for a picker with a paddock)
  if exists (select 1 from farm_picks k where k.owner = p.owner and k.plot = p.plot and k.started = p.started and k.friend = me) then return false; end if;
  if (select count(*) from farm_picks k where k.owner = p.owner and k.plot = p.plot and k.started = p.started) >= 3 then return false; end if;
  return farm_pick_of(farm_base(p, c), p.picked) > 0;
end $$;
revoke execute on function farm_plot_pickable(uuid, farm_plots, timestamptz) from public, anon, authenticated;

-- ----- Picking: a copy of 45's farm_pick: every crop; what the owner loses (rare fruit, a giant's own); the big bed -----
create or replace function farm_pick(friend_id uuid, plot_list integer[], req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  at timestamptz := farm_now();
  today date := farm_day();
  answered jsonb;
  theirs farm_settings;
  p farm_plots;
  c farm_crops;
  pl integer;
  n integer;
  worth bigint;
  chance double precision := 0;
  fine bigint;
  done jsonb := '[]';
  skipped jsonb := '[]';
  caught jsonb := '[]';
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  perform farm_friend_ok(me, friend_id);
  if not exists (select 1 from farm_farms where owner = me) then raise exception 'Open your own farm first.'; end if;
  perform 1 from farm_farms where owner in (me, friend_id) order by owner for update;
  answered := farm_answered(me, req);
  if answered is not null then return answered; end if;
  if plot_list is null or cardinality(plot_list) = 0 or cardinality(plot_list) > 25 then raise exception 'Choose 1 to 25 plots.'; end if; -- (stage P: the big bed's too)
  if not farm_real_friends(me, friend_id) then
    raise exception 'You can pick on a friend''s farm once you''ve been friends a day and you''ve both played your farms.';
  end if;
  theirs := farm_settings_of(friend_id);
  if farm_dog_guards(friend_id) then chance := (array[0, 0.1, 0.3, 0.5])[theirs.dog + 1]; end if;
  for pl in select x from unnest(plot_list) with ordinality u(x, o) group by x order by min(o) loop
    select * into p from farm_plots where owner = friend_id and plot = pl for update;
    if not found or p.crop is null then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nothing growing')); continue; end if;
    select * into c from farm_crops where id = p.crop;
    if farm_progress(p, c, at) < 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'not ripe yet')); continue; end if;
    -- (stage P: every plant picked (the product owner: "no exception!"), but one planted before update 60 keeps the old
    -- rule till it's harvested (its old reason: rare, or its kind); guarded ones not; grass for a picker with a paddock)
    if p.own_only then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', case when p.rare then 'rare' else coalesce(c.special, 'rare') end)); continue; end if;
    if farm_guarded(p, c, at) then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'guarded')); continue; end if;
    if c.special = 'feed' and not exists (select 1 from farm_farms f where f.owner = me and f.paddock is not null) then
      skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'no paddock'));
      continue;
    end if;
    -- (once a crop: picked, or spotted by its guard dog (a pick of nothing), said apart)
    select k.n into n from farm_picks k where k.owner = friend_id and k.plot = pl and k.started = p.started and k.friend = me;
    if found then
      skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', case when n > 0 then 'picked already' else 'spotted' end));
      continue;
    end if;
    if (select count(*) from farm_picks k where k.owner = friend_id and k.plot = pl and k.started = p.started) >= 3 then
      skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'picked 3 times'));
      continue;
    end if;
    n := farm_pick_of(farm_base(p, c), p.picked);
    -- (none to pick: a crop too small ever to pick (a radish's 2, cress's 3: its owner keeps 70%), or friends have picked
    -- all there is)
    if n = 0 then
      skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', case when p.picked = 0 then 'too small to pick' else 'they keep the rest' end));
      continue;
    end if;
    worth := n * c.sell;
    if chance > 0 and farm_roll() < chance then
      insert into farm_picks (owner, plot, started, friend, n, at) values (friend_id, pl, p.started, me, 0, at);
      fine := least(worth / 10, coalesce((select balance from farm_wallet where owner = me and money = 'gold'), 0));
      if fine > 0 then
        perform farm_pay(me, 'gold', -fine, 'Caught by a guard dog', req);
        perform farm_pay(friend_id, 'gold', fine, 'Your guard dog caught a picker', null);
      end if;
      insert into farm_log (owner, who, what, plot, crop, n, at) values (friend_id, me, 'caught', pl, c.id, fine, at);
      caught := caught || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'fine', fine));
    else
      insert into farm_picks (owner, plot, started, friend, n, at) values (friend_id, pl, p.started, me, n, at);
      update farm_plots set picked = picked + n where owner = friend_id and plot = pl;
      -- (stage P: what the owner loses: a rare crop's rare fruit, a giant's own fruit (its crop's id), any crop's own)
      perform farm_give(me, c.id || case when p.rare then '~rare' else '' end, n);
      insert into farm_log (owner, who, what, plot, crop, n, at) values (friend_id, me, 'pick', pl, c.id, n, at);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'n', n, 'item', c.id || case when p.rare then '~rare' else '' end));
    end if;
  end loop;
  return farm_answer(me, req, farm_visit_json(me, friend_id) || jsonb_build_object('done', done, 'skipped', skipped, 'caught', caught,
    'me', jsonb_build_object('gold', coalesce((select balance from farm_wallet where owner = me and money = 'gold'), 0),
      'items', coalesce((select jsonb_object_agg(item, count) from farm_items where owner = me and count > 0), '{}'))));
end $$;
revoke execute on function farm_pick(uuid, integer[], text) from public, anon;
grant execute on function farm_pick(uuid, integer[], text) to authenticated;

-- ----- A plot as the page sees it: a copy of 58's farm_plot_json, its guard to its owner, the old rule's mark -----
create or replace function farm_plot_json(p farm_plots, at timestamptz) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  c farm_crops;
  prog double precision;
  come jsonb := '[]';
  i integer;
begin
  if p.crop is null then return jsonb_build_object('plot', p.plot, 'crop', null, 'tier', p.tier); end if;
  select * into c from farm_crops where id = p.crop;
  prog := farm_progress(p, c, at);
  for i in 1 .. coalesce(array_length(p.problems, 1), 0) loop
    if p.problems[i] <= prog + 1e-9 and not farm_trick_gone(p, c, i, at) then
      come := come || jsonb_build_array(jsonb_build_object('n', i - 1, 'at', p.problems[i],
        'kind', (array['dry', 'weeds', 'bugs'])[p.kinds[i] + 1], 'fixed', (p.fixed & (1 << (i - 1))) <> 0));
    end if;
  end loop;
  return jsonb_build_object('plot', p.plot, 'crop', p.crop, 'cycle', p.cycle, 'started', p.started, 'skip', p.skip,
    'fed', p.fed, 'problems', come, 'tier', p.tier, 'start_tier', p.start_tier, 'fast', p.fast,
    'rare', p.rare, 'golden', p.rare and p.golden and prog >= 1, -- (golden: rolled when planted, shown once ripe)
    'boosts', to_jsonb(coalesce(p.boosts, '{}'::text[])), -- (stage S: the special plants helping it, from its start)
    -- (update 58: each trick's times, for the page's sum (holds) and words: its sender to the owner only ("A friend" when
    -- blocked); `mine` for its sender)
    'tricks', coalesce((select jsonb_agg(jsonb_build_object('n', t.n, 'kind', t.kind, 'at', t.at, 'pulled', t.pulled_at,
        'by', case when auth.uid() is distinct from p.owner then null when is_blocked_between(p.owner, t.friend) then 'A friend' else farm_name(t.friend) end,
        'mine', t.friend = auth.uid()) order by t.n)
      from farm_tricked t where t.owner = p.owner and t.plot = p.plot and t.started = p.started and t.n is not null), '[]'),
    -- (stage P: its guard's hours (from ripe) to its owner only (a friend: the visit's `pick.guarded`, never when it ends);
    -- planted before update 60: kept by the old rule)
    'guard', case when auth.uid() = p.owner then p.guard else null end, 'own_only', p.own_only);
end $$;
revoke execute on function farm_plot_json(farm_plots, timestamptz) from public, anon, authenticated;

-- ----- A friend's farm: a copy of 57's farm_visit_json, each plot's `pick.guarded` (never when it ends) -----
create or replace function farm_visit_json(me uuid, them uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  f farm_farms;
  s farm_settings := farm_settings_of(them);
  at timestamptz := farm_now();
  today date := farm_day();
  open_ boolean;
begin
  select * into f from farm_farms where owner = them;
  open_ := farm_real_friends(me, them);
  return jsonb_build_object(
    'now', at, 'day', today,
    'friend', jsonb_build_object('id', them, 'name', farm_name(them), 'level', f.level, 'plots', f.plots,
      'home', (select w.id from worlds w where w.owner = them order by w.created_at, w.id limit 1),
      'guarded', farm_dog_guards(them), 'tricks_ok', farm_tricks_ok(me, them)),
    'plots', coalesce((select jsonb_agg(farm_plot_json(p, at) || case when p.crop is null then '{}'::jsonb else jsonb_build_object('pick',
        jsonb_build_object('can', open_ and farm_plot_pickable(me, p, at),
          'mine', exists (select 1 from farm_picks k where k.owner = p.owner and k.plot = p.plot and k.started = p.started and k.friend = me and k.n > 0),
          'spotted', exists (select 1 from farm_picks k where k.owner = p.owner and k.plot = p.plot and k.started = p.started and k.friend = me and k.n = 0),
          'guarded', farm_guarded(p, (select c from farm_crops c where c.id = p.crop), at))) end || farm_gift_json(me, p) order by p.plot) from farm_plots p where p.owner = them), '[]'),
    'thanked', exists (select 1 from farm_friend_day where owner = me and friend = them and day = today and what = 'thanks'),
    'real', farm_real_friends(me, them),
    'ranch', farm_ranch_json(them), -- (update 49: their animals to see and pet; never settled by a visit)
    -- (update 57: the animals you've brushed there today, and your shares toward a good of your own)
    'ranch_me', jsonb_build_object(
      'brushed', coalesce((select jsonb_agg(b.animal order by b.animal) from farm_brushes b where b.owner = them and b.who = me and b.day = today), '[]'),
      'shares', coalesce((select jsonb_object_agg(x.what, x.n) from farm_shares x where x.helper = me), '{}')));
end $$;
revoke execute on function farm_visit_json(uuid, uuid) from public, anon, authenticated;

-- ----- Selling: a copy of 51's farm_sell, guard berries never sold -----
create or replace function farm_sell(items jsonb, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  a jsonb;
  k text;
  v jsonb;
  c farm_crops;
  n integer;
  times integer;
  total bigint := 0;
  count_all integer := 0;
  gp bigint;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  perform farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  if items is null or jsonb_typeof(items) <> 'object' or items = '{}' then raise exception 'Choose something to sell.'; end if;
  for k, v in select * from jsonb_each(items) loop
    -- (update 49: an animal's goods at its kind's price; grass is for the animals, never sold)
    if k ~ '^goods\.[a-z_]{1,30}(~giant)?$' then
      select k2.sell * case when k like '%~giant' then 2 else 1 end into gp from farm_animal_kinds k2 where k2.good = split_part(k, '~', 1); -- (update 51: a giant good 2 ×)
      if not found then raise exception 'You can''t sell that.'; end if;
      if jsonb_typeof(v) <> 'number' or (v #>> '{}')::numeric > 1000000 then raise exception 'Choose how many to sell.'; end if;
      n := (v #>> '{}')::numeric;
      if n < 1 or n <> (v #>> '{}')::numeric then raise exception 'Choose how many to sell.'; end if;
      perform farm_give(me, k, -n);
      total := total + gp * n;
      count_all := count_all + n;
      continue;
    end if;
    if k !~ '^(veg|fruit|flower)\.[a-z_]{1,30}(~rare)?(~plump|~glowing)?$' then raise exception 'You can''t sell that.'; end if;
    select * into c from farm_crops where id = split_part(k, '~', 1);
    if not found then raise exception 'You can''t sell that.'; end if;
    if c.special = 'feed' then raise exception 'Grass is for your animals: put it in the trough.'; end if;
    -- (stage P: guard berries are never sold: passed by in a sale of several (an older page's Sell all), refused alone)
    if c.special = 'guard' then
      if (select count(*) from jsonb_object_keys(items)) = 1 then raise exception 'Guard berries aren''t for selling: use them to guard a crop.'; end if;
      continue;
    end if;
    if jsonb_typeof(v) <> 'number' then raise exception 'Choose how many to sell.'; end if;
    if (v #>> '{}')::numeric > 1000000 then raise exception 'Choose how many to sell.'; end if;
    n := (v #>> '{}')::numeric;
    if n < 1 or n <> (v #>> '{}')::numeric then raise exception 'Choose how many to sell.'; end if;
    times := (case when k like '%~rare%' then 2 else 1 end) * (case when k like '%~plump' then 2 when k like '%~glowing' then 3 else 1 end);
    perform farm_give(me, k, -n);
    total := total + c.sell * times * n;
    count_all := count_all + n;
  end loop;
  perform farm_pay(me, 'gold', total, 'Sold', req);
  perform farm_count(me, 'sell', count_all, farm_day());
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('sold', count_all, 'gold', total));
end $$;
revoke execute on function farm_sell(jsonb, text) from public, anon;
grant execute on function farm_sell(jsonb, text) to authenticated;

-- ----- A trick: a copy of 58's farm_trick, on guard berries as on any ordinary crop -----
create or replace function farm_trick(friend_id uuid, plot_n integer, kind text, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  at timestamptz := farm_now();
  today date := farm_day();
  answered jsonb;
  mine farm_settings;
  p farm_plots;
  c farm_crops;
  prog double precision;
  len integer;
  b integer;
  tn integer := 0;
  pay bigint;
  sxp numeric;
  sgold bigint;
  g double precision;
  reached jsonb;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  perform farm_friend_ok(me, friend_id);
  if not exists (select 1 from farm_farms where owner = me) then raise exception 'Open your own farm first.'; end if;
  perform 1 from farm_farms where owner in (me, friend_id) order by owner for update;
  answered := farm_answered(me, req);
  if answered is not null then return answered; end if;
  if kind is null or kind not in ('weeds', 'bugs') then raise exception 'The farm can''t do that.'; end if;
  if not farm_real_friends(me, friend_id) then
    raise exception 'You can play tricks on a friend''s farm once you''ve been friends a day and you''ve both played your farms.';
  end if;
  select * into p from farm_plots where owner = friend_id and plot = plot_n for update;
  if not found or p.crop is null then raise exception 'Nothing''s growing there.'; end if;
  select * into c from farm_crops where id = p.crop;
  -- (stage 4d: no tricks on a precious crop: its beans are never put at risk by others)
  -- (stage S: nor on a special plant)
  if c.special = 'feed' then raise exception 'Grass is for your animals: no tricks on it.'; end if; -- (update 49)
  if c.special is not null and c.special <> 'guard' then raise exception '% are only their owner''s: no tricks on them.', case c.special when 'giant' then 'Giant crops' when 'plant' then 'Special plants' else 'Precious crops' end; end if;
  prog := farm_progress(p, c, at);
  if prog >= 0.5 then raise exception 'Tricks only on a crop in the first half of its growing.'; end if;
  for b in 0 .. 15 loop
    if (p.tricks & (1 << b)) <> 0 then tn := tn + 1; end if;
  end loop;
  if exists (select 1 from farm_tricked k where k.owner = friend_id and k.plot = plot_n and k.started = p.started and k.friend = me and k.kind = farm_trick.kind) then
    raise exception 'You''ve put a % on that crop already.', case when kind = 'weeds' then 'weed' else 'bug' end;
  end if;
  if tn >= 3 then raise exception 'That crop has had all the tricks it can take.'; end if;
  -- (stage L: only on crops growing half an hour or more (as natural problems); then one from your bag, last of all)
  if c.grow < 1800 then raise exception 'Tricks only on crops that grow for half an hour or more.'; end if;
  -- (update 58: and once it's sprouted, so digging it up after a trick never gives its seed back: the stage review's B1)
  if prog < 0.1 then raise exception 'Tricks only on a crop once it''s sprouted.'; end if;
  update farm_items set count = count - 1 where owner = me and item = case when farm_trick.kind = 'weeds' then 'trick.weed' else 'trick.bug' end and count >= 1;
  if not found then raise exception 'You have no %.', farm_trick.kind; end if;
  len := coalesce(array_length(p.problems, 1), 0);
  -- (it comes now: a hair before now, so it shows at once)
  update farm_plots set problems = problems || greatest(0, prog - 0.00001)::real,
    kinds = kinds || (case when kind = 'weeds' then 1 else 2 end)::smallint, tricks = tricks | (1 << len)
    where owner = friend_id and plot = plot_n;
  -- (update 58: its problem's index; the lower of the two levels' trick prices; the sender's thanks: a share of the crop's
  -- XP and of that price, made new)
  pay := least((select l.trick from farm_levels l where l.level = (select level from farm_farms where owner = me)),
    (select l.trick from farm_levels l where l.level = (select level from farm_farms where owner = friend_id)));
  insert into farm_tricked (owner, plot, started, friend, kind, at, n, pay) values (friend_id, plot_n, p.started, me, kind, at, len, pay);
  sxp := round(0.005 * round(c.xp * coalesce((select k.xp from farm_tiers k where k.tier = p.tier), 1), 2), 2);
  sgold := round(0.3 * pay);
  if sgold > 0 then perform farm_pay(me, 'gold', sgold, 'A trick''s thanks', req); end if;
  reached := farm_add_xp(me, sxp, req);
  g := (case when p.cycle > 0 and c.regrow > 0 then c.regrow else c.grow end) * coalesce((select k.time from farm_tiers k where k.tier = p.start_tier), 1);
  insert into farm_log (owner, who, what, plot, crop, n, at, kind) values (friend_id, me, 'trick', plot_n, c.id, 1, at, farm_trick.kind);
  -- (stage L: your bag's counts with the answer, as farm_pick's)
  return farm_answer(me, req, farm_visit_json(me, friend_id) || jsonb_build_object('tricked', plot_n, 'kind', farm_trick.kind,
    'reward', jsonb_build_object('xp', sxp, 'gold', sgold, 'until', at + make_interval(secs => g * 0.25)), 'levels', reached,
    'me', jsonb_build_object('items', coalesce((select jsonb_object_agg(item, count) from farm_items where owner = me and count > 0), '{}'),
      'level', (select level from farm_farms where owner = me), 'xp', (select xp from farm_farms where owner = me),
      'gold', (select balance from farm_wallet where owner = me and money = 'gold'))));
end $$;
revoke execute on function farm_trick(uuid, integer, text, text) from public, anon;
grant execute on function farm_trick(uuid, integer, text, text) to authenticated;

-- ----- Acting on your plots: a copy of 58's farm_act: a giant's own fruit; the guard and the old rule gone with the crop
-- (planting, its next crop, the last harvest, digging); guard berries never lucky, never fast fertiliser -----
create or replace function farm_act(plot_list integer[], what text, crop_id text, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  p farm_plots;
  c farm_crops;
  pick farm_crops;
  answered jsonb;
  skipped jsonb := '[]';
  done jsonb := '[]';
  stage_at double precision[] := array[0, 0.1, 0.3, 0.6, 1];
  at timestamptz := farm_now();
  today date := farm_day();
  gained numeric := 0;
  tend_used integer; -- (tending's XP given today)
  give integer;
  reached jsonb;
  prog double precision;
  secs integer;
  st integer;
  n integer;
  i integer;
  kept integer;
  nt integer; -- (of those fixed, not friends' tricks: the XP and the count)
  trk farm_tricked; -- (update 58: a trick pulled, its reward)
  rxp numeric;
  rgold bigint;
  pxp numeric;
  pgold bigint;
  add integer;
  pl integer;
  span double precision; -- (this crop's growing seconds, × its start soil's time)
  t farm_tiers; -- (the plot's soil)
  luck farm_mutations;
  roll double precision;
  lucky boolean;
  got_item text; -- (the fruit's item: plain, Plump or Glowing)
  got_xp numeric;
  ahead double precision;
  plant_rare boolean := false; -- (stage 4c: a rare seed planted)
  gold_now boolean := false;
  ready0 integer[]; -- (the collections ready to claim before a harvest)
  keep_new boolean; -- (stage 4d: a precious crop's first harvest: a keepsake, said in the harvest's card)
  b_fruit numeric; -- (stage S: the powers on a crop from the special plants beside it at its start)
  b_xp numeric;
  b_luck double precision;
  extra integer;
  gift_seed text; -- (the lantern tree's seeds)
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  answered := farm_answered(me, req);
  if answered is not null then return answered; end if;
  if what is null or what not in ('plant', 'tend', 'harvest', 'dig', 'feed', 'feed_fast') then raise exception 'The farm can''t do that.'; end if;
  -- (stage 4e: 24 plots and the big bed)
  if plot_list is null or cardinality(plot_list) = 0 or cardinality(plot_list) > 25 then raise exception 'Choose 1 to 25 plots.'; end if;
  -- (fast fertiliser: one crop at a time, never a row of them by dragging)
  if what = 'feed_fast' and cardinality(plot_list) > 1 then raise exception 'Fast fertiliser goes on one crop at a time.'; end if;
  if what = 'plant' then
    -- (stage 4c: crop_id can be a rare seed's (veg.potato~rare); a rare seed only of a crop that crops once)
    select * into pick from farm_crops where id = split_part(coalesce(crop_id, ''), '~', 1);
    if not found or (crop_id like '%~%' and crop_id <> pick.id || '~rare') then raise exception 'There are no seeds like that.'; end if;
    plant_rare := crop_id = pick.id || '~rare';
    if plant_rare and pick.harvests > 1 then raise exception 'Rare seeds are for crops that crop once.'; end if;
    if plant_rare and pick.special is not null then raise exception 'There are no seeds like that.'; end if;
  end if;
  if what = 'harvest' then ready0 := farm_ready_collections(me); end if;
  tend_used := case when f.tend_day = today then f.tend_xp else 0 end;
  for pl in select x from unnest(plot_list) with ordinality u(x, o) group by x order by min(o) loop
    select * into p from farm_plots where owner = me and plot = pl for update;
    if not found then
      skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', case when pl between 0 and 23 or pl = 100 then 'not yours yet' else 'no such plot' end));
      continue;
    end if;
    if what = 'plant' then
      if p.crop is not null then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'already planted')); continue; end if;
      -- (stage 4d: precious seeds aren't for sale (bought with beans) but are planted as any)
      -- (stage 4e: the big bed (plot 100) grows giants only, and giants only grow there)
      if (pl = 100) <> (coalesce(pick.special, '') = 'giant') then
        skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', case when pl = 100 then 'the big bed grows giants' else 'giants grow on the big bed' end));
        continue;
      end if;
      if (not pick.for_sale and coalesce(pick.special, '') not in ('precious', 'giant', 'plant', 'feed', 'guard')) or pick.level > f.level then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'not open to you yet')); continue; end if;
      -- (stage S: one of each special plant planted at a time (spare seeds kept), so powers never stack)
      if pick.special = 'plant' and exists (select 1 from farm_plots q where q.owner = me and q.crop = pick.id) then
        skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'one at a time'));
        continue;
      end if;
      -- (stage P, the product owner: "one bush at a time": one guard berry bush growing at once, so berries can't be saved
      -- up in their thousands)
      if pick.special = 'guard' and exists (select 1 from farm_plots q where q.owner = me and q.crop = pick.id) then
        skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'one bush at a time'));
        continue;
      end if;
      update farm_items set count = count - 1 where owner = me and item = 'seed.' || crop_id and count >= 1;
      if not found then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'no seeds left')); continue; end if;
      p := farm_start(p, pick, 0);
      p.planted_day := today;
      -- (stage 4c: a rare crop's golden rolled now, hidden till it's ripe: 1 in 100, or the 20th rare crop without one;
      -- the count moved here, where golden's decided (two rare crops growing at once keep the promise))
      gold_now := false;
      if plant_rare then
        -- (a dug rare seed's roll kept: used, not rolled again)
        select rare_held into gold_now from farm_farms where owner = me;
        if gold_now is not null then
          update farm_farms set rare_held = null where owner = me;
        else
          gold_now := farm_golden_roll() < 0.01 or (select rare_since_golden from farm_farms where owner = me) + 1 >= 20;
          update farm_farms set rare_since_golden = case when gold_now then 0 else rare_since_golden + 1 end where owner = me;
        end if;
      end if;
      update farm_plots set crop = p.crop, cycle = p.cycle, started = p.started, planted_day = p.planted_day, skip = 0, fed = 0,
        problems = p.problems, kinds = p.kinds, fixed = 0, tricks = 0, picked = 0, guard = 0, own_only = false, start_tier = p.start_tier, fast = false, boosts = p.boosts,
        rare = plant_rare, golden = plant_rare and gold_now where owner = me and plot = pl;
      perform farm_count(me, 'plant', 1, today);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', pick.id, 'rare', plant_rare));
      continue;
    end if;
    if p.crop is null then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nothing growing')); continue; end if;
    select * into c from farm_crops where id = p.crop;
    prog := farm_progress(p, c, at);
    secs := case when p.cycle > 0 and c.regrow > 0 then c.regrow else c.grow end;
    span := secs * coalesce((select k.time from farm_tiers k where k.tier = p.start_tier), 1)::double precision;
    select * into t from farm_tiers where tier = p.tier;
    if what = 'tend' then
      if prog >= 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'ripe: its care is settled')); continue; end if;
      n := 0;
      nt := 0;
      pxp := 0;
      pgold := 0;
      for i in 1 .. coalesce(array_length(p.problems, 1), 0) loop
        if p.problems[i] <= prog + 1e-9 and (p.fixed & (1 << (i - 1))) = 0 and not farm_trick_gone(p, c, i, farm_now()) then
          p.fixed := p.fixed | (1 << (i - 1));
          n := n + 1;
          if (p.tricks & (1 << (i - 1))) = 0 then nt := nt + 1;
          else
            -- (update 58: a friend's trick pulled, in time or late (the product owner): your reward, a share of the crop's
            -- XP and worth (its gold at most a share of the trick's price); its hold stops now; one from before 58: none)
            select * into trk from farm_tricked x where x.owner = me and x.plot = pl and x.started = p.started and x.n = i - 1;
            if found then
              update farm_tricked x set pulled_at = farm_now() where x.owner = me and x.plot = pl and x.started = p.started and x.n = i - 1;
              rxp := round(0.05 * round(c.xp * coalesce(t.xp, 1), 2), 2);
              rgold := least(round(0.1 * c.fruit * c.sell), round(0.3 * trk.pay));
              pxp := pxp + rxp;
              pgold := pgold + rgold;
            end if;
          end if;
        end if;
      end loop;
      if n = 0 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nothing to tend')); continue; end if;
      update farm_plots set fixed = p.fixed where owner = me and plot = pl;
      give := nt; -- (stage L: 1 XP for each natural problem, no daily cap)
      gained := gained + give + pxp;
      tend_used := tend_used + give;
      perform farm_count(me, 'tend', nt, today);
      if pgold > 0 then perform farm_pay(me, 'gold', pgold, 'A trick pulled', req); end if;
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'fixed', n) || case when pxp > 0 or pgold > 0 then jsonb_build_object('reward', jsonb_build_object('xp', pxp, 'gold', pgold)) else '{}'::jsonb end);
    elsif what = 'harvest' then
      if prog < 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'not ripe yet')); continue; end if;
      -- (one sum (stage 4a): the fruit × the soil, rounded, after care (farm_base, as a pick's), less what friends picked)
      n := farm_base(p, c);
      kept := greatest(0, n - p.picked);
      -- (stage S: the special plants beside it at its start: the honey bush's more fruit (before luck), marigolds' more XP,
      -- the clover's luck (one of each at a time, so never two of a kind))
      select coalesce(sum(k.power_n) filter (where k.power = 'fruit'), 0), coalesce(sum(k.power_n) filter (where k.power = 'xp'), 0),
        coalesce(max(k.power_n) filter (where k.power = 'luck'), 1)::double precision
        into b_fruit, b_xp, b_luck from farm_crops k where k.id = any(coalesce(p.boosts, '{}'::text[]));
      extra := round(kept * b_fruit)::integer;
      kept := kept + extra;
      -- (luck: one roll a crop of half an hour or more, each chance × the soil's luck; picks are never lucky)
      lucky := false;
      if c.grow >= 1800 and coalesce(c.special, '') not in ('giant', 'plant', 'feed', 'guard') then -- (stage P: guard berries never lucky) -- (update 49: grass never rolls luck) -- (stage 4e: a giant's harvest is its own reward; stage S: a special plant's too)
        roll := farm_luck_roll();
        for luck in select * from farm_mutations order by sort loop
          if roll < luck.chance * coalesce(t.luck, 1) * b_luck then lucky := true; exit; end if;
          roll := roll - luck.chance * coalesce(t.luck, 1) * b_luck;
        end loop;
      end if;
      if not lucky then luck := null; end if;
      got_item := c.id || case when p.rare then '~rare' else '' end; -- (stage 4c: a rare crop's fruit; stage P: a giant's its own (the product owner: "make the big fruit a separate fruit"), never its base's)
      if luck.kind is not null then
        kept := kept * luck.qty; -- (Bountiful, Abundant: ×2, ×3 the fruit kept)
        if luck.price > 1 then got_item := got_item || '~' || luck.kind; end if; -- (Plump, Glowing: their own fruit)
        insert into farm_found (owner, crop, what, first_at, n) values (me, c.id, luck.kind, at, 1)
          on conflict on constraint farm_found_pkey do update set n = farm_found.n + 1;
      end if;
      if kept > 0 then perform farm_give(me, got_item, kept); end if;
      -- (stage 4d: a precious crop's harvests kept: its first one is a keepsake on the Crop book's shelf)
      keep_new := false;
      if c.special in ('precious', 'giant', 'plant') then -- (stage 4e: a giant's too; stage S: a special plant's)
        insert into farm_found (owner, crop, what, first_at, n) values (me, c.id, c.special, at, 1)
          on conflict on constraint farm_found_pkey do update set n = farm_found.n + 1
          returning (farm_found.n = 1) into keep_new;
      end if;
      -- (stage S: the lantern tree's seeds with each harvest: power_n of your grade's day crop (the day's gift's crop))
      gift_seed := null;
      if c.power = 'seeds' then
        select k.id into gift_seed from farm_crops k where k.for_sale and k.rhythm = 'day' and k.harvests = 1 and k.level <= f.level
          order by k.level desc, k.sort limit 1;
        if gift_seed is not null then perform farm_give(me, 'seed.' || gift_seed, c.power_n::integer); end if;
      end if;
      -- (stage S: each harvest counts toward the special plants' challenges open at your level)
      perform farm_challenge_step(me, c, luck.kind is not null, f.level);
      -- (stage 4c: a rare crop harvested; golden: 2 golden beans)
      if p.rare then
        update farm_farms set rare_harvests_since = case when p.golden then 0 else rare_harvests_since + 1 end where owner = me;
        insert into farm_found (owner, crop, what, first_at, n) values (me, c.id, 'rare', at, 1)
          on conflict on constraint farm_found_pkey do update set n = farm_found.n + 1;
        if p.golden then
          perform farm_give(me, 'bean.golden', 2);
          insert into farm_found (owner, crop, what, first_at, n) values (me, c.id, 'golden', at, 1)
            on conflict on constraint farm_found_pkey do update set n = farm_found.n + 1;
        end if;
      end if;
      got_xp := round(c.xp * coalesce(t.xp, 1) * (1 + b_xp), 2); -- (stage S: marigolds' more XP)
      gained := gained + got_xp;
      perform farm_count(me, 'harvest', 1, today);
      perform farm_count(me, 'kind:' || c.id, 1, null);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'fruit', kept, 'picked', p.picked,
        'lost', round(c.fruit * coalesce(t.crop, 1))::integer - n, 'xp', got_xp, 'luck', luck.kind, 'item', got_item,
        'rare', p.rare, 'golden', p.rare and p.golden, 'beans', case when p.rare and p.golden then 2 else 0 end,
        'keepsake', coalesce(keep_new, false), 'extra', extra, 'boosts', to_jsonb(coalesce(p.boosts, '{}'::text[])),
        'seeds', case when gift_seed is null then null else jsonb_build_object('crop', gift_seed, 'n', c.power_n::integer) end));
      if p.cycle + 1 < c.harvests then
        p := farm_start(p, c, p.cycle + 1);
        update farm_plots set cycle = p.cycle, started = p.started, skip = 0, fed = 0, problems = p.problems, kinds = p.kinds, fixed = 0, tricks = 0, picked = 0, guard = 0, own_only = false,
          start_tier = p.start_tier, fast = false, boosts = p.boosts, rare = false, golden = false where owner = me and plot = pl;
      else
        update farm_plots set crop = null, cycle = 0, started = null, planted_day = null, skip = 0, fed = 0, problems = '{}', kinds = '{}', fixed = 0, tricks = 0, picked = 0, guard = 0, own_only = false,
          fast = false, boosts = '{}', rare = false, golden = false where owner = me and plot = pl;
      end if;
    elsif what = 'dig' then
      -- (before it sprouts (the seed stage of its first crop): the seed back, and the day's planted count back)
      if p.cycle = 0 and prog < stage_at[2] and c.special is distinct from 'plant' then -- (stage S: a special plant's seed never comes back)
        -- (stage 4c: a rare seed comes back rare; its golden roll undone (the promise kept: a golden one's count back to 19))
        perform farm_give(me, 'seed.' || c.id || case when p.rare then '~rare' else '' end, 1);
        if p.rare then update farm_farms set rare_held = p.golden where owner = me; end if; -- (its roll kept for the next)
        perform farm_count(me, 'plant', -1, p.planted_day);
        done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'seed', true));
      else
        done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'seed', false));
      end if;
      update farm_plots set crop = null, cycle = 0, started = null, planted_day = null, skip = 0, fed = 0, problems = '{}', kinds = '{}', fixed = 0, tricks = 0, picked = 0, guard = 0, own_only = false,
        fast = false, boosts = '{}', rare = false, golden = false where owner = me and plot = pl;
    elsif what = 'feed' then
      if prog >= 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'ripe already')); continue; end if;
      st := 0;
      for i in 1 .. 4 loop
        if prog >= stage_at[i] - 1e-9 then st := i - 1; end if;
      end loop;
      if (p.fed & (1 << st)) <> 0 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'fed this stage')); continue; end if;
      -- (the rest of the stage, at most 4 hours, rounded half up as grow.js; under a second left: nothing to skip)
      add := round(least(14400, (stage_at[st + 2] - prog) * span)::numeric)::integer;
      if add < 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nearly ripe')); continue; end if;
      update farm_items set count = count - 1 where owner = me and item = 'fertiliser' and count >= 1;
      if not found then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'no fertiliser left')); continue; end if;
      update farm_plots set skip = skip + add, fed = fed | (1 << st) where owner = me and plot = pl;
      perform farm_count(me, 'feed', 1, today);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'skip', add));
    elsif what = 'feed_fast' then
      -- (fast fertiliser (stage 4a): 4 hours off at once (or all that's left), any stage; the problems that would have come
      -- in the time it skips are fixed with it (no XP: a bag never costs fruit to problems unseen); not on a crop with
      -- under half an hour left; stage L: as many bags as you have, no daily count)
      if prog >= 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'ripe already')); continue; end if;
      if c.special = 'plant' then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'special')); continue; end if; -- (stage S)
      if c.special = 'feed' then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'grass')); continue; end if; -- (update 51: never on grass)
      if c.special = 'guard' then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'guard')); continue; end if; -- (stage P: gems never buy protection)
      if (1 - prog) * span < 1800 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nearly ripe')); continue; end if;
      add := round(least(14400, (1 - prog) * span)::numeric)::integer;
      update farm_items set count = count - 1 where owner = me and item = 'fertiliser.fast' and count >= 1;
      if not found then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'no fast fertiliser left')); continue; end if;
      ahead := least(1, prog + add / span);
      n := 0;
      for i in 1 .. coalesce(array_length(p.problems, 1), 0) loop
        if p.problems[i] > prog + 1e-9 and p.problems[i] <= ahead + 1e-9 and (p.fixed & (1 << (i - 1))) = 0 then
          p.fixed := p.fixed | (1 << (i - 1));
          n := n + 1;
        end if;
      end loop;
      update farm_plots set skip = skip + add, fixed = p.fixed, fast = true where owner = me and plot = pl;
      perform farm_count(me, 'feed_fast', 1, today);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'skip', add, 'fixed', n));
    end if;
  end loop;
  if what = 'tend' then update farm_farms set tend_day = today, tend_xp = tend_used where owner = me; end if;
  -- (who picked or tricked a crop that's gone (harvested, dug): no longer needed)
  if what in ('harvest', 'dig') then
    delete from farm_picks k where k.owner = me
      and not exists (select 1 from farm_plots q where q.owner = me and q.plot = k.plot and q.started = k.started);
    delete from farm_tricked k where k.owner = me
      and not exists (select 1 from farm_plots q where q.owner = me and q.plot = k.plot and q.started = k.started);
    -- (stage S: the gifts friends took from a special plant that's gone)
    delete from farm_gifts k where k.owner = me
      and not exists (select 1 from farm_plots q where q.owner = me and q.plot = k.plot and q.crop = k.crop and coalesce(q.planted_day, date '2000-01-01') = k.planted_day);
  end if;
  reached := farm_add_xp(me, gained, req);
  -- (stage 4c: the collections this harvest made ready to claim: said on its card)
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('done', done, 'skipped', skipped, 'levels', reached,
    'completed', case when what = 'harvest' then to_jsonb(array(select x from unnest(farm_ready_collections(me)) x where not x = any(ready0))) else '[]'::jsonb end));
end $$;
revoke execute on function farm_act(integer[], text, text, text) from public, anon;
grant execute on function farm_act(integer[], text, text, text) to authenticated;

-- ----- Buying: a copy of 49's farm_buy, guard berry seeds one a day (the Shop's Rare tab) -----
create or replace function farm_buy(crop_id text, n integer, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  c farm_crops;
  a jsonb;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  if crop_id = 'fertiliser.fast' then
    if n is null or n < 1 or n > 99 then raise exception 'Buy 1 to 99 bags at a time.'; end if;
    perform farm_pay(me, 'gems', -(5 * n), 'Fast fertiliser', req);
    perform farm_give(me, 'fertiliser.fast', n);
    perform farm_count(me, 'buy_gems', n, farm_day()); -- (not 'buy': no task is done by spending gems)
    return farm_answer(me, req, farm_json(me));
  end if;
  -- (stage L: a weed or a bug for tricks: farm gold by your level (the levels' trick), only once you have a real friend;
  -- never a task's count (not "buy": the main task "Buy 5 seeds"))
  if crop_id in ('trick.weed', 'trick.bug') then
    if n is null or n < 1 or n > 99 then raise exception 'Buy 1 to 99 at a time.'; end if;
    if not farm_any_real_friend(me) then
      raise exception 'Tricks open once you''ve been friends a day with someone who plays their farm.';
    end if;
    perform farm_pay(me, 'gold', -((select l.trick from farm_levels l where l.level = f.level) * n), case when crop_id = 'trick.weed' then 'Weeds' else 'Bugs' end, req);
    perform farm_give(me, crop_id, n);
    return farm_answer(me, req, farm_json(me));
  end if;
  select * into c from farm_crops where id = crop_id;
  -- (stage 4d: a precious seed: golden beans, never gold or gems)
  if found and c.special = 'precious' then
    if c.level > f.level then raise exception 'You can buy % seeds from level %.', coalesce(c.one, c.name), c.level; end if;
    if n is null or n < 1 or n > 99 then raise exception 'Buy 1 to 99 seeds at a time.'; end if;
    update farm_items set count = count - c.beans * n where owner = me and item = 'bean.golden' and count >= c.beans * n;
    if not found then raise exception 'Not enough golden beans.'; end if;
    perform farm_give(me, 'seed.' || c.id, n);
    perform farm_count(me, 'buy', n, farm_day());
    return farm_answer(me, req, farm_json(me));
  end if;
  -- (stage 4e: a giant's seed: farm gold, one held at a time, only with the big bed)
  if found and c.special = 'giant' then
    if f.bigbed is null then raise exception 'Giant seeds grow on the big bed: get it in the Shop first.'; end if;
    if c.level > f.level then raise exception 'You can buy % seeds from level %.', c.name, c.level; end if;
    if n is distinct from 1 then raise exception 'Giant seeds: one at a time.'; end if;
    if coalesce((select x.count from farm_items x where x.owner = me and x.item = 'seed.' || c.id), 0) >= 1 then
      raise exception 'You have a % seed already: plant it on the big bed.', lower(c.name);
    end if;
    perform farm_pay(me, 'gold', -c.seed, 'Giant seeds', req);
    perform farm_give(me, 'seed.' || c.id, 1);
    perform farm_count(me, 'buy', 1, farm_day());
    return farm_answer(me, req, farm_json(me));
  end if;
  -- (stage S: a special plant's seed: farm gold (never discounted), from its level, once its challenge is done)
  if found and c.special = 'plant' then
    if c.level > f.level then raise exception 'You can buy % seeds from level %.', coalesce(c.one, c.name), c.level; end if;
    if not exists (select 1 from farm_challenges h where h.owner = me and h.crop = c.id and h.done_at is not null) then
      raise exception 'Finish its challenge first: %.', farm_challenge_words(c);
    end if;
    if n is null or n < 1 or n > 99 then raise exception 'Buy 1 to 99 seeds at a time.'; end if;
    perform farm_pay(me, 'gold', -(c.seed * n), 'Special plants', req);
    perform farm_give(me, 'seed.' || c.id, n);
    perform farm_count(me, 'buy', n, farm_day());
    return farm_answer(me, req, farm_json(me));
  end if;
  -- (stage P: guard berry seeds, in the Shop's Rare tab: farm gold, from level 8, one at a time and one a day (the
  -- product owner: "only buy one guard berry seed a day"; today's by the ledger, the farm's day))
  if found and c.special = 'guard' then
    if c.level > f.level then raise exception 'You can buy guard berry seeds from level %.', c.level; end if;
    if n is distinct from 1 then raise exception 'Guard berry seeds: one a day.'; end if;
    if exists (select 1 from farm_ledger l where l.owner = me and l.reason = 'Guard berry seeds' and (l.at at time zone quest_zone())::date = farm_day()) then
      raise exception 'You''ve bought today''s guard berry seed: the next one tomorrow.';
    end if;
    perform farm_pay(me, 'gold', -c.seed, 'Guard berry seeds', req);
    perform farm_give(me, 'seed.' || c.id, 1);
    perform farm_count(me, 'buy', 1, farm_day());
    return farm_answer(me, req, farm_json(me));
  end if;
  -- (update 49: grass seeds: food for your animals, sold only once you have the paddock (the product owner))
  if found and c.special = 'feed' then
    if f.paddock is null then raise exception 'Grass seeds come once you have the paddock: grass is food for your animals.'; end if;
    if c.level > f.level then raise exception 'You can buy % seeds from level %.', c.name, c.level; end if;
    if n is null or n < 1 or n > 99 then raise exception 'Buy 1 to 99 seeds at a time.'; end if;
    perform farm_pay(me, 'gold', -(c.seed * n), 'Grass seeds', req);
    perform farm_give(me, 'seed.' || c.id, n);
    perform farm_count(me, 'buy', n, farm_day());
    return farm_answer(me, req, farm_json(me));
  end if;
  if not found or not c.for_sale then raise exception 'Those seeds aren''t for sale.'; end if;
  if c.level > f.level then raise exception 'You can buy % seeds from level %.', c.name, c.level; end if;
  if n is null or n < 1 or n > 99 then raise exception 'Buy 1 to 99 seeds at a time.'; end if;
  -- (stage S: the plant of the day at half price, rounded up)
  perform farm_pay(me, 'gold', -((case when c.id = farm_plant_of_day(farm_day(), f.level) then ceil(c.seed / 2.0)::bigint else c.seed end) * n), 'Seeds', req);
  perform farm_give(me, 'seed.' || c.id, n);
  perform farm_count(me, 'buy', n, farm_day());
  return farm_answer(me, req, farm_json(me));
end $$;
revoke execute on function farm_buy(text, integer, text) from public, anon;
grant execute on function farm_buy(text, integer, text) to authenticated;

-- ----- Guarding a crop: n guard berries from your warehouse, each an hour friends can't pick it from when it's ripe (from
-- now on a ripe one): guard = greatest(guard, hours since ripe) + n; refused, nothing spent, where nobody can pick it -----
create or replace function farm_guard(plot_n integer, n integer, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  a jsonb;
  p farm_plots;
  c farm_crops;
  at timestamptz := farm_now();
  ripe timestamptz;
  g numeric;
  have integer;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  perform farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  if n is null or n < 1 or n > 1000 then raise exception 'Choose 1 to 1,000 hours.'; end if;
  select * into p from farm_plots where owner = me and plot = plot_n for update;
  if not found or p.crop is null then raise exception 'There''s nothing growing there.'; end if;
  select * into c from farm_crops where id = p.crop;
  if p.own_only then raise exception 'Friends can''t pick this one anyway: it was planted before every plant could be picked.'; end if;
  if (select count(*) from farm_picks k where k.owner = me and k.plot = plot_n and k.started = p.started) >= 3 then
    raise exception 'Friends have picked this one 3 times already: nobody else can pick it.';
  end if;
  if farm_pick_of(farm_base(p, c), p.picked) = 0 then
    raise exception '%', case when p.picked = 0 then 'This one is too small for friends to pick: no need to guard it.' else 'Friends have taken all they can of this one: no need to guard it.' end;
  end if;
  have := coalesce((select count from farm_items where owner = me and item = 'fruit.guard_berry'), 0);
  if have < n then raise exception 'You have % guard %.', have, case when have = 1 then 'berry' else 'berries' end; end if;
  perform farm_give(me, 'fruit.guard_berry', -n);
  ripe := farm_ripe_at(p, c);
  g := greatest(p.guard, greatest(0, extract(epoch from (at - ripe)) / 3600)::numeric) + n;
  update farm_plots set guard = g where owner = me and plot = plot_n;
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('guarded', jsonb_build_object('plot', plot_n, 'n', n, 'hours', g,
    'until', ripe + make_interval(secs => (g * 3600)::double precision))));
end $$;
revoke execute on function farm_guard(integer, integer, text) from public, anon;
grant execute on function farm_guard(integer, integer, text) to authenticated;

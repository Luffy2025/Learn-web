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
-- Gardening (update 37: docs/design/CORE_GARDEN_PRD.md): plants grown by the server's clock, watered,
-- harvested and sold; friends may water and pick a little grown fruit. Every change by a checked function.
-- =====================================================================
-- ----- The kinds: their growing, their fruit, their prices (the PRD's balance table) -----
create table if not exists garden_kinds (
  id text primary key check (id ~ '^(veg|fruit|flower|tree)\.[a-z_]{1,30}$'),
  name text not null check (char_length(name) between 1 and 40),
  kind text not null check (kind in ('veg', 'fruit', 'flower', 'tree')),
  stages integer[] not null check (array_length(stages, 1) = 3), -- (seconds of watered growth: sprout, young, grown)
  yield integer not null default 1 check (yield between 0 and 20),
  regrow integer check (regrow is null or regrow > 0), -- (seconds of watered growth for more fruit)
  seed_price integer not null check (seed_price between 0 and 10000),
  sell_price integer not null check (sell_price between 0 and 10000),
  sort integer not null default 0
);
alter table garden_kinds enable row level security;
drop policy if exists "the kinds" on garden_kinds;
create policy "the kinds" on garden_kinds for select to authenticated using (true);
revoke insert, update, delete on garden_kinds from authenticated, anon;
insert into garden_kinds (id, name, kind, stages, yield, regrow, seed_price, sell_price, sort) values
  ('veg.radish', 'Radish', 'veg', array[60, 180, 300], 1, null, 2, 3, 1),
  ('veg.carrot', 'Carrot', 'veg', array[300, 900, 1800], 1, null, 3, 5, 2),
  ('veg.lettuce', 'Lettuce', 'veg', array[600, 1800, 3600], 1, null, 3, 6, 3),
  ('fruit.tomato', 'Tomato', 'fruit', array[1800, 7200, 14400], 3, 7200, 8, 2, 4),
  ('flower.tulip', 'Tulip', 'flower', array[1800, 3600, 7200], 0, null, 4, 0, 5),
  ('tree.apple', 'Apple tree', 'tree', array[3600, 86400, 259200], 5, 86400, 40, 3, 6)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, stages = excluded.stages, yield = excluded.yield,
  regrow = excluded.regrow, seed_price = excluded.seed_price, sell_price = excluded.sell_price, sort = excluded.sort;

-- ----- The plants: read by anyone who may visit the island; written only by the functions below -----
create table if not exists garden_plants (
  id uuid primary key default gen_random_uuid(),
  world uuid not null references worlds (id) on delete cascade,
  owner uuid not null references profiles (id) on delete cascade,
  kind text not null references garden_kinds (id),
  x real not null check (x between -128 and 128),
  z real not null check (z between -128 and 128),
  planted_at timestamptz not null default now(),
  grown double precision not null default 0, -- (seconds of watered growth, counted up to counted_at)
  counted_at timestamptz not null default now(),
  watered_at timestamptz,
  fruit integer not null default 0 check (fruit >= 0),
  fruit_since timestamptz
);
create index if not exists garden_plants_world on garden_plants (world);
alter table garden_plants enable row level security;
drop policy if exists "plants you may see" on garden_plants;
create policy "plants you may see" on garden_plants for select to authenticated using (can_visit_world(world));
revoke insert, update, delete on garden_plants from authenticated, anon;

-- ----- Your basket: seeds ("seed.veg.carrot"), harvests ("veg.carrot"), picked fruit ("fruit.tomato.picked") -----
create table if not exists garden_basket (
  user_id uuid not null references profiles (id) on delete cascade,
  item text not null check (item ~ '^(seed\.)?(veg|fruit|flower|tree)\.[a-z_]{1,30}(\.picked)?$'),
  count integer not null default 0 check (count between 0 and 100000),
  primary key (user_id, item)
);
alter table garden_basket enable row level security;
drop policy if exists "your basket" on garden_basket;
create policy "your basket" on garden_basket for select to authenticated using (user_id = auth.uid());
revoke insert, update, delete on garden_basket from authenticated, anon;

-- ----- Picks by visitors (once each per crop of fruit; the owner's news); kept 30 days -----
create table if not exists garden_picks (
  -- (a pick stays when its plant is dug up: the day's caps and the owner's news count it still)
  plant uuid references garden_plants (id) on delete set null,
  world uuid not null references worlds (id) on delete cascade,
  user_id uuid not null references profiles (id) on delete cascade,
  fruit_since timestamptz not null,
  kind text not null,
  at timestamptz not null default now(),
  seen boolean not null default false,
  unique (plant, user_id, fruit_since)
);
create index if not exists garden_picks_world on garden_picks (world, at desc);
create index if not exists garden_picks_user on garden_picks (user_id, at desc);
alter table garden_picks enable row level security;
revoke all on garden_picks from authenticated, anon; -- (read through garden_news only)

-- (run twice on a database that had the first version: the pick stays when its plant goes)
alter table garden_picks alter column plant drop not null;
alter table garden_picks drop constraint if exists garden_picks_plant_fkey;
alter table garden_picks add constraint garden_picks_plant_fkey foreign key (plant) references garden_plants (id) on delete set null;

-- ----- Once-only things: the starter pack; requests already done (a resent request does nothing twice) -----
create table if not exists garden_claims (
  user_id uuid not null references profiles (id) on delete cascade,
  what text not null check (char_length(what) between 1 and 30),
  at timestamptz not null default now(),
  primary key (user_id, what)
);
create table if not exists garden_requests (
  user_id uuid not null references profiles (id) on delete cascade,
  request text not null check (request ~ '^[A-Za-z0-9_-]{8,64}$'),
  at timestamptz not null default now(),
  primary key (user_id, request)
);
-- (how fast you're calling: at most 5 calls a second; coins from selling today)
create table if not exists garden_pace (
  user_id uuid primary key references profiles (id) on delete cascade,
  second timestamptz not null default now(),
  calls integer not null default 0,
  day date not null default ((now() at time zone 'Australia/Sydney')::date),
  sold integer not null default 0
);
alter table garden_claims enable row level security;
alter table garden_requests enable row level security;
alter table garden_pace enable row level security;
revoke all on garden_claims, garden_requests, garden_pace from authenticated, anon;

-- ----- The sums (the same as js/world/features/garden/grow.js) -----
-- A plant brought up to date at `at`: its watered growth goes up by the time since it was last counted that fell inside
-- its watering (a day); a fruiting kind ripening gets its fruit, from the moment it crossed the last stage
create or replace function garden_bring(p garden_plants, k garden_kinds, at timestamptz) returns garden_plants
language plpgsql stable set search_path = public as $$
declare
  ripe double precision := k.stages[3];
  before double precision := p.grown;
  added double precision := 0;
  from_at timestamptz := p.counted_at;
begin
  if p.watered_at is not null then
    added := greatest(0, extract(epoch from (least(at, p.watered_at + interval '1 day') - greatest(from_at, p.watered_at))));
  end if;
  p.grown := before + added;
  p.counted_at := at;
  if k.kind in ('fruit', 'tree') and p.fruit = 0 and before < ripe and p.grown >= ripe then
    p.fruit := k.yield;
    p.fruit_since := greatest(from_at, p.watered_at) + make_interval(secs => ripe - before);
  end if;
  return p;
end $$;
revoke execute on function garden_bring(garden_plants, garden_kinds, timestamptz) from public, anon, authenticated;

-- (a plant as the page sees it: brought up to date now; the server's time with it)
create or replace function garden_json(p garden_plants) returns jsonb
language sql stable set search_path = public as $$
  select jsonb_build_object('id', p.id, 'kind', p.kind, 'x', p.x, 'z', p.z, 'grown', p.grown, 'counted_at', p.counted_at,
    'watered_at', p.watered_at, 'fruit', p.fruit, 'fruit_since', p.fruit_since, 'owner', p.owner)
$$;
revoke execute on function garden_json(garden_plants) from public, anon, authenticated;

-- (at most 5 calls a second per person; raises if more)
create or replace function garden_pace_check(me uuid) returns void
language plpgsql security definer set search_path = public as $$
declare r garden_pace;
begin
  insert into garden_pace (user_id) values (me) on conflict (user_id) do nothing;
  select * into r from garden_pace where user_id = me for update;
  if now() - r.second < interval '1 second' then
    if r.calls >= 5 then raise exception 'Slow down a little.'; end if;
    update garden_pace set calls = calls + 1 where user_id = me;
  else
    update garden_pace set second = now(), calls = 1 where user_id = me;
  end if;
end $$;
revoke execute on function garden_pace_check(uuid) from public, anon, authenticated;

-- (a request done before: true (do nothing again); else remembered now)
create or replace function garden_done_before(me uuid, req text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if req is null then return false; end if;
  delete from garden_requests where user_id = me and at < now() - interval '1 day';
  insert into garden_requests (user_id, request) values (me, req) on conflict do nothing;
  return not found;
end $$;
revoke execute on function garden_done_before(uuid, text) from public, anon, authenticated;

-- (the basket: n more of an item (n may be negative: only if there are enough))
create or replace function garden_basket_add(me uuid, it text, n integer) returns void
language plpgsql security definer set search_path = public as $$
begin
  if n >= 0 then
    insert into garden_basket (user_id, item, count) values (me, it, n)
      on conflict (user_id, item) do update set count = garden_basket.count + n;
  else
    update garden_basket set count = count + n where user_id = me and item = it and count >= -n;
    if not found then raise exception 'You haven''t got enough of those.'; end if;
  end if;
end $$;
revoke execute on function garden_basket_add(uuid, text, integer) from public, anon, authenticated;

-- ----- What the page calls -----

-- The server's time (the page draws growth with it)
create or replace function garden_now() returns timestamptz language sql stable as $$ select now() $$;
revoke execute on function garden_now() from public, anon;
grant execute on function garden_now() to authenticated;

-- An island's plants, brought up to date now (anyone who may visit it)
create or replace function garden_plants_of(w uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null or not can_visit_world(w) then raise exception 'You can''t see that island.'; end if;
  return jsonb_build_object('now', now(), 'pick', coalesce((select settings -> 'garden' ->> 'friendsPick' from worlds where id = w), 'on') not in ('off', 'false'),
    'plants', coalesce((select jsonb_agg(garden_json(garden_bring(p, k, now()))) from garden_plants p join garden_kinds k on k.id = p.kind where p.world = w), '[]'::jsonb));
end $$;
revoke execute on function garden_plants_of(uuid) from public, anon;
grant execute on function garden_plants_of(uuid) to authenticated;

-- Your basket
create or replace function garden_my_basket() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('now', now(), 'basket', coalesce(jsonb_object_agg(item, count) filter (where count > 0), '{}'::jsonb))
  from garden_basket where user_id = auth.uid();
$$;
revoke execute on function garden_my_basket() from public, anon;
grant execute on function garden_my_basket() to authenticated;

-- The starter pack: once per person
create or replace function garden_start() returns jsonb
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Sign in first.'; end if;
  perform pg_advisory_xact_lock(hashtext('coins:' || me::text));
  insert into garden_claims (user_id, what) values (me, 'starter') on conflict do nothing;
  if found then
    perform garden_basket_add(me, 'seed.veg.carrot', 3);
    perform garden_basket_add(me, 'seed.veg.lettuce', 3);
    perform garden_basket_add(me, 'seed.flower.tulip', 2);
  end if;
  return garden_my_basket();
end $$;
revoke execute on function garden_start() from public, anon;
grant execute on function garden_start() to authenticated;

-- The free garden bed (with 6 planting spots), once per person: true the first time (the page then puts it by your house)
create or replace function garden_claim_bed() returns boolean
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Sign in first.'; end if;
  insert into garden_claims (user_id, what) values (me, 'bed') on conflict do nothing;
  return found;
end $$;
revoke execute on function garden_claim_bed() from public, anon;
grant execute on function garden_claim_bed() to authenticated;

-- Seeds for coins
create or replace function garden_buy_seeds(k text, n integer) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  cost integer;
  have integer;
begin
  if me is null then raise exception 'Sign in first.'; end if;
  if n is null or n < 1 or n > 50 then raise exception 'Between 1 and 50 at a time.'; end if;
  perform garden_pace_check(me);
  perform pg_advisory_xact_lock(hashtext('coins:' || me::text));
  select seed_price * n into cost from garden_kinds where id = k;
  if cost is null then raise exception 'There are no seeds like that.'; end if;
  select coalesce(sum(amount), 0) into have from coin_ledger where user_id = me;
  if have < cost then raise exception 'Not enough coins (they cost %, you have %).', cost, have; end if;
  if cost > 0 then insert into coin_ledger (user_id, amount, reason, ref) values (me, -cost, 'Seeds', k); end if;
  perform garden_basket_add(me, 'seed.' || k, n);
  return garden_my_basket() || jsonb_build_object('coins', have - cost);
end $$;
revoke execute on function garden_buy_seeds(text, integer) from public, anon;
grant execute on function garden_buy_seeds(text, integer) to authenticated;

-- Plant a seed (the island's owner; the page has checked it's soil)
create or replace function garden_plant(w uuid, k text, px real, pz real) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  p garden_plants;
begin
  if me is null then raise exception 'Sign in first.'; end if;
  if not exists (select 1 from worlds where id = w and owner = me) then raise exception 'Only the island''s owner plants.'; end if;
  if px is null or pz is null or abs(px) > 128 or abs(pz) > 128 then raise exception 'That''s not on your island.'; end if;
  if not exists (select 1 from garden_kinds where id = k) then raise exception 'There are no seeds like that.'; end if;
  perform garden_pace_check(me);
  perform pg_advisory_xact_lock(hashtext('coins:' || me::text));
  perform pg_advisory_xact_lock(hashtext('garden:' || w::text)); -- (no two plants squeezed into one spot at once)
  if exists (select 1 from garden_plants where world = w and (x - px) ^ 2 + (z - pz) ^ 2 < 0.36) then raise exception 'Too close to another plant.'; end if;
  perform garden_basket_add(me, 'seed.' || k, -1);
  insert into garden_plants (world, owner, kind, x, z, watered_at) values (w, me, k, px, pz, now()) returning * into p;
  return jsonb_build_object('now', now(), 'plant', garden_json(p));
end $$;
revoke execute on function garden_plant(uuid, text, real, real) from public, anon;
grant execute on function garden_plant(uuid, text, real, real) to authenticated;

-- Water a plant (the owner, a friend allowed on the island, or a builder)
create or replace function garden_water(w uuid, plant uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  p garden_plants;
  k garden_kinds;
begin
  if me is null or not can_visit_world(w) then raise exception 'You can''t water that island''s plants.'; end if;
  perform garden_pace_check(me);
  select * into p from garden_plants where id = plant and world = w for update;
  if p.id is null then raise exception 'That plant isn''t there any more.'; end if;
  select * into k from garden_kinds where id = p.kind;
  p := garden_bring(p, k, now());
  update garden_plants set grown = p.grown, counted_at = p.counted_at, watered_at = now(), fruit = p.fruit, fruit_since = p.fruit_since where id = p.id returning * into p;
  return jsonb_build_object('now', now(), 'plant', garden_json(p));
end $$;
revoke execute on function garden_water(uuid, uuid) from public, anon;
grant execute on function garden_water(uuid, uuid) to authenticated;

-- The owner's harvest: a grown vegetable (gone), or a fruiting plant's fruit (it fruits again later)
create or replace function garden_harvest(w uuid, plant uuid, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  p garden_plants;
  k garden_kinds;
begin
  if me is null or not exists (select 1 from worlds where id = w and owner = me) then raise exception 'Only the island''s owner harvests.'; end if;
  perform garden_pace_check(me);
  perform pg_advisory_xact_lock(hashtext('coins:' || me::text));
  if garden_done_before(me, req) then return garden_my_basket(); end if;
  select * into p from garden_plants where id = plant and world = w for update;
  if p.id is null then raise exception 'That plant isn''t there any more.'; end if;
  select * into k from garden_kinds where id = p.kind;
  p := garden_bring(p, k, now());
  if k.kind = 'veg' then
    if p.grown < k.stages[3] then raise exception 'It isn''t grown yet.'; end if;
    perform garden_basket_add(me, k.id, k.yield);
    delete from garden_plants where id = p.id;
  elsif k.kind in ('fruit', 'tree') then
    if p.fruit < 1 then raise exception 'There''s no fruit on it yet.'; end if;
    perform garden_basket_add(me, k.id, p.fruit);
    update garden_plants set grown = k.stages[3] - k.regrow, counted_at = p.counted_at, fruit = 0, fruit_since = null where id = p.id;
  else
    raise exception 'Flowers stay: there''s nothing to harvest.';
  end if;
  return garden_my_basket();
end $$;
revoke execute on function garden_harvest(uuid, uuid, text) from public, anon;
grant execute on function garden_harvest(uuid, uuid, text) to authenticated;

-- A visitor picks one fruit (a friend allowed on the island, or a builder; never the owner, never vegetables): fully
-- grown, past the owner's first hour, picking allowed, once per crop, the owner keeping half, 5 a day here, 20 in all
create or replace function garden_pick(w uuid, plant uuid, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  p garden_plants;
  k garden_kinds;
  today timestamptz := (((now() at time zone 'Australia/Sydney')::date)::timestamp at time zone 'Australia/Sydney');
begin
  if me is null or not can_visit_world(w) then raise exception 'You can''t pick on that island.'; end if;
  if exists (select 1 from worlds where id = w and owner = me) then raise exception 'It''s your own: harvest it instead.'; end if;
  if (select coalesce(settings -> 'garden' ->> 'friendsPick', 'on') from worlds where id = w) in ('off', 'false') then raise exception 'Picking is turned off on this island.'; end if;
  perform garden_pace_check(me);
  perform pg_advisory_xact_lock(hashtext('coins:' || me::text));
  if garden_done_before(me, req) then return garden_my_basket(); end if;
  select * into p from garden_plants where id = plant and world = w for update;
  if p.id is null then raise exception 'That plant isn''t there any more.'; end if;
  select * into k from garden_kinds where id = p.kind;
  if k.kind not in ('fruit', 'tree') then raise exception 'Only fruit can be picked.'; end if;
  p := garden_bring(p, k, now());
  if p.fruit < 1 or p.fruit_since is null then raise exception 'It isn''t ripe yet.'; end if;
  if now() < p.fruit_since + interval '1 hour' then raise exception 'It''s only just ripe: give its owner an hour first.'; end if;
  if exists (select 1 from garden_picks gp where gp.plant = p.id and gp.user_id = me and gp.fruit_since = p.fruit_since) then raise exception 'You''ve picked from this one already.'; end if;
  if p.fruit - 1 < ceil(k.yield / 2.0) then raise exception 'Leave the rest for its owner.'; end if;
  if (select count(*) from garden_picks where user_id = me and world = w and at >= today) >= 5 then raise exception 'That''s 5 picks here today: come back tomorrow.'; end if;
  if (select count(*) from garden_picks where user_id = me and at >= today) >= 20 then raise exception 'That''s 20 picks today: come back tomorrow.'; end if;
  insert into garden_picks (plant, world, user_id, fruit_since, kind) values (p.id, w, me, p.fruit_since, k.id) on conflict do nothing;
  if not found then raise exception 'You''ve picked from this one already.'; end if;
  update garden_plants set grown = p.grown, counted_at = p.counted_at, fruit = p.fruit - 1, fruit_since = p.fruit_since where id = p.id;
  perform garden_basket_add(me, k.id || '.picked', 1);
  delete from garden_picks where at < now() - interval '30 days';
  return garden_my_basket();
end $$;
revoke execute on function garden_pick(uuid, uuid, text) from public, anon;
grant execute on function garden_pick(uuid, uuid, text) to authenticated;

-- Dig a plant up (the owner): before it sprouts, its seed comes back
create or replace function garden_remove(w uuid, plant uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  p garden_plants;
  k garden_kinds;
begin
  if me is null or not exists (select 1 from worlds where id = w and owner = me) then raise exception 'Only the island''s owner digs up plants.'; end if;
  perform garden_pace_check(me);
  perform pg_advisory_xact_lock(hashtext('coins:' || me::text));
  select * into p from garden_plants where id = plant and world = w for update;
  if p.id is null then return garden_my_basket(); end if;
  select * into k from garden_kinds where id = p.kind;
  p := garden_bring(p, k, now());
  if p.grown < k.stages[1] then perform garden_basket_add(me, 'seed.' || k.id, 1); end if;
  delete from garden_plants where id = p.id;
  return garden_my_basket();
end $$;
revoke execute on function garden_remove(uuid, uuid) from public, anon;
grant execute on function garden_remove(uuid, uuid) to authenticated;

-- Plants whose ground changed (the island made again; soil painted over): their seeds back (the owner)
create or replace function garden_return(w uuid, plants uuid[]) returns jsonb
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null or not exists (select 1 from worlds where id = w and owner = me) then raise exception 'Only the island''s owner.'; end if;
  if plants is null or array_length(plants, 1) > 1000 then raise exception 'Too many at once.'; end if;
  perform garden_pace_check(me);
  perform pg_advisory_xact_lock(hashtext('coins:' || me::text));
  insert into garden_basket (user_id, item, count)
    select me, 'seed.' || kind, count(*) from garden_plants where world = w and id = any (plants) group by kind
    on conflict (user_id, item) do update set count = garden_basket.count + excluded.count;
  delete from garden_plants where world = w and id = any (plants);
  return garden_my_basket();
end $$;
revoke execute on function garden_return(uuid, uuid[]) from public, anon;
grant execute on function garden_return(uuid, uuid[]) to authenticated;

-- Sell from your basket: the server's price (picked fruit half, at least 1), up to 150 coins a day
create or replace function garden_sell(it text, n integer, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  base text := regexp_replace(it, '\.picked$', '');
  price integer;
  pay integer;
  r garden_pace;
  have integer;
begin
  if me is null then raise exception 'Sign in first.'; end if;
  if n is null or n < 1 or n > 1000 then raise exception 'Between 1 and 1000 at a time.'; end if;
  perform garden_pace_check(me);
  perform pg_advisory_xact_lock(hashtext('coins:' || me::text));
  if garden_done_before(me, req) then return garden_my_basket() || jsonb_build_object('coins', (select coalesce(sum(amount), 0) from coin_ledger where user_id = me)); end if;
  select sell_price into price from garden_kinds where id = base and kind in ('veg', 'fruit', 'tree');
  if price is null or price < 1 or it like 'seed.%' then raise exception 'That can''t be sold.'; end if;
  if it like '%.picked' then price := greatest(1, price / 2); end if;
  pay := price * n;
  select * into r from garden_pace where user_id = me for update;
  if r.day <> (now() at time zone 'Australia/Sydney')::date then
    update garden_pace set day = (now() at time zone 'Australia/Sydney')::date, sold = 0 where user_id = me;
    r.sold := 0;
  end if;
  if r.sold + pay > 150 then raise exception 'That''s more than today''s 150 coins from selling (% left).', greatest(0, 150 - r.sold); end if;
  perform garden_basket_add(me, it, -n);
  insert into coin_ledger (user_id, amount, reason, ref) values (me, pay, 'Sold', it);
  update garden_pace set sold = sold + pay where user_id = me;
  select coalesce(sum(amount), 0) into have from coin_ledger where user_id = me;
  return garden_my_basket() || jsonb_build_object('coins', have, 'paid', pay);
end $$;
revoke execute on function garden_sell(text, integer, text) from public, anon;
grant execute on function garden_sell(text, integer, text) to authenticated;

-- Your island's news: who picked what since you last looked (friends' names only)
create or replace function garden_news(w uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  said jsonb;
begin
  if me is null or not exists (select 1 from worlds where id = w and owner = me) then raise exception 'Only the island''s owner.'; end if;
  select coalesce(jsonb_agg(jsonb_build_object('name', pr.display_name, 'kind', g.kind, 'count', g.n) order by g.last desc), '[]'::jsonb) into said
  from (select user_id, kind, count(*) as n, max(at) as last from garden_picks where world = w and not seen group by user_id, kind) g
  join profiles pr on pr.id = g.user_id
  where are_friends(me, g.user_id) and not is_blocked_between(me, g.user_id);
  update garden_picks set seen = true where world = w and not seen;
  return jsonb_build_object('now', now(), 'news', said);
end $$;
revoke execute on function garden_news(uuid) from public, anon;
grant execute on function garden_news(uuid) to authenticated;

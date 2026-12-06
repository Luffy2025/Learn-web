-- =====================================================================
-- Sunrise update 8: folders for drawings, your colour palettes, and
-- replies and reactions in chats
-- =====================================================================
-- Run this ONCE in Supabase: SQL Editor -> New query -> paste -> Run.
-- It does NOT delete anything. (It's already part of supabase/setup.sql,
-- so new projects don't need it.) Running it twice is safe.
-- Needs update 7 first (comments and version history).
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

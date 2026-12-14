-- Update 28: sharing Maker games with friends
--
-- Share: a copy of your game (its shared version) that your friends can
-- play while you keep changing yours. "Update the shared version" copies it
-- again. Only friends (not blocked) can see it: no public list.
--   * Rude words in a shared game (its name, words, buttons, speech) are
--     starred out, like in chats
--   * Friends can give it a heart and comment (up to 30 comments an hour);
--     you can delete any comment on your game
--   * Remix: only if you said so. The copy keeps "Remixed from … by …"
--     for good (it can't be changed)
--   * Your recently played games (only you see them)
--   * The admin can take a shared game down (it stays the maker's game)
-- Run it after update 27. Safe to run more than once.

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

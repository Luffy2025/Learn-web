-- Update 31: Sunrise World, phase 4: coins, quests and the shop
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

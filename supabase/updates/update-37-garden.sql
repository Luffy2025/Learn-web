-- Update 37: Sunrise World, gardening (docs/design/CORE_GARDEN_PRD.md)
--
-- Plant seeds on your island, water them, and they grow by the clock (even while you're away); a watering lasts a day,
-- then a plant wilts (stops growing) until it's watered again: it never dies. Pick what's grown into your basket and
-- sell it for coins. Friends visiting (and your builders) can water, and pick a little of your fully grown fruit
-- (never vegetables; not in your first hour; you always keep half; 5 a day on one island, 20 in all; you can turn
-- picking off). Everything is worked out here, by the server's clock: nothing a page sends can make a plant grow
-- faster, pick twice or pay more. Growth is counted when someone looks or acts (no ticking).
-- Run it after update 36. Safe to run more than once.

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

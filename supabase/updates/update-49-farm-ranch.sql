-- Update 49: Sunrise World, the Farm: the ranch: the paddock, grass, chickens and ducks (docs/design/GARDEN_FARM_PRD.md,
-- "The contract: stage 5", stage 5a1)
--
-- A paddock beside the field (from level 15, for farm gold) where your animals live: chickens (level 15: eggs) and ducks
-- (17: duck eggs), each bought young, grown in 3 days, never sold, never sick, never lost; named from a list, one
-- favourite. Each grown animal in the paddock turns the trough's grass into its goods at its own pace, while there's
-- grass, kept till collected; the meadow's and young ones don't eat. Grass is a crop (once a day, cut 3 times, never
-- sold) whose harvest goes to the warehouse and from there into the trough; a bale of grass can be bought. One settle,
-- the same as grow.js's ranchSettle (a test checks), run before every change to who eats or how much there is.
-- Run it after update 48. Safe to run more than once. After running an earlier farm update (38 to 48) again, run this one
-- again (it copies 38's, 41's, 42's, 47's and 48's functions and widens their checks).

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

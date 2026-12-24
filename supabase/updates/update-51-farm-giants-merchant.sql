-- Sunrise: the Farm, stage 5b1: long grass, giant goods, acorns and the travelling merchant's rare seed
-- (docs/design/GARDEN_FARM_PRD.md, "The contract: stage 5b")
--
-- Long grass: a week's crop cut 3 times (a week's grass a cut), so a ranch pays for every way of playing; both grasses go
-- in the trough. Giant goods: each good collected is giant 1 in 50, or surely when 74 of its kind in a row
-- haven't been (a count per kind); a giant sells for 2 × its good and gives its kind's acorns at once (its first a
-- keepsake). Acorns: a money of the farm's wallet, only from giant goods, spent only at the merchant. Fast fertiliser
-- never on grass (nothing bought with gems grows the ranch's goods). The travelling merchant: here on 2 of every 3 days
-- you open your farm (from when you have the paddock: counted on opening), each visit's rare seed (the week's kind, by
-- the same turn) fixed when it starts; for acorns, one held at a time.
-- Run it after update 50. Safe to run more than once. It copies 49's farm_buy_paddock, farm_get, farm_collect, farm_sell,
-- farm_trough, farm_act and farm_json: after running an earlier farm update again (38 to 49), run this one again.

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

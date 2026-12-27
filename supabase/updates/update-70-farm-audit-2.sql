-- Sunrise: the farm audit's fixes, part 2 (docs/design/GARDEN_FARM_PRD.md, "The contract: stages F1 and F2", F2)
--
-- Each newer animal earns more than the one before, a day and a grass (every ranch settled at the old numbers first); a
-- bale of grass costs less (the lowest that never turns gold into more gold); buying an animal (or a look from the
-- merchant) needs room in the paddock, and an animal can be let go. A friend's bug eats a little of a crop's fruit while
-- it's left (up to 10%) instead of slowing it; whoever clears a weed, a bug or mosquitoes first gets the whole reward (the
-- owner or a friend), lower for everyone. Grapes get a power: the crops beside them pay 10% more in farm gold. Supabase's
-- GitHub link runs it when main gets the stage's page; by hand: after update 69. Safe to run more than once. It copies
-- 51's farm_trough, 56's farm_buy_animal, 58's farm_holds and farm_help, 60's farm_plot_json, 61's farm_collect and
-- farm_wave, 68's farm_base, 69's farm_merchant_buy and farm_act, and stage S's farm_boosts: after running any update that
-- has them again, run this one again.

-- (update 69 first; stopped before anything changes when it isn't there)
do $$
begin
  if not exists (select 1 from pg_proc where proname = 'farm_spare_sell') then
    raise exception 'Run update 69 first (supabase/updates/update-69-farm-audit-1.sql), then this one.';
  end if;
end $$;

-- ----- The animals: every ranch settled at the old numbers, then each kind's new ones (each a step more than the one before);
-- grapes' power (allowed first) -----
-- (the farms held still while it settles: an action already running finishes first, the next waits till this commits, so
-- nobody's bale or collect is settled over)
do $$ begin lock table farm_farms in exclusive mode; perform farm_ranch_settle(f.owner) from farm_farms f where f.paddock is not null; end $$;
alter table farm_crops drop constraint if exists farm_crops_power_check;
alter table farm_crops add constraint farm_crops_power_check check (power is null or power in ('fruit', 'xp', 'luck', 'seeds', 'sell'));
-- (the numbers model's rows for update 70: node tools/farm-economy.mjs --sql70; don't edit by hand)
update farm_animal_kinds set eats = 4, sell = 750, price = 54000, acorns = 1, xp = 4.2 where kind = 'chicken';
update farm_animal_kinds set eats = 5, sell = 1300, price = 73000, acorns = 2, xp = 5.6 where kind = 'duck';
update farm_animal_kinds set eats = 5, sell = 3000, price = 77000, acorns = 4, xp = 12.6 where kind = 'sheep';
update farm_animal_kinds set eats = 5, sell = 4100, price = 80000, acorns = 5, xp = 16.8 where kind = 'cow';
update farm_animal_kinds set eats = 5, sell = 9200, price = 83000, acorns = 10, xp = 43.2 where kind = 'pig';
update farm_animal_kinds set eats = 5, sell = 7100, price = 87000, acorns = 8, xp = 32.4 where kind = 'alpaca';
update farm_crops set power = 'sell', power_n = 0.1 where id = 'fruit.grape';
-- (end of the numbers model's rows for update 70)

-- ----- A bale of grass: the lowest price that never turns gold into more gold (49's farm_trough, update 70's copy) -----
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
    perform farm_pay(me, 'gold', -(50000::bigint * n), 'Bales of grass', req);
    put := 12 * n;
    update farm_farms set trough = trough + put::bigint * 60000, trough_out = null where owner = me;
  end if;
  perform farm_count(me, 'trough', 1, farm_day());
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('fed', put));
end $$;
revoke execute on function farm_trough(text, integer, text) from public, anon;
grant execute on function farm_trough(text, integer, text) to authenticated;

-- ----- Buying needs room in the paddock (50's farm_buy_animal and 69's farm_merchant_buy, update 70's copies) -----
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
  -- (update 70: only when there's room in the paddock (gifts and the testers' still go to the meadow))
  if (select count(*) from farm_animals x where x.owner = me and x.place = 'paddock') >= 4 + 2 * f.paddock_room then
    raise exception 'Your paddock''s full: let an animal go or buy more room.';
  end if;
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
    -- (update 70: a look only when there's room in the paddock (here, never in farm_ware_give: the testers' give and gifts
    -- share it and still reach the meadow))
    if (select count(*) from farm_animals x where x.owner = me and x.place = 'paddock') >= 4 + 2 * f.paddock_room then
      raise exception 'Your paddock''s full: let an animal go or buy more room.';
    end if;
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

-- ----- Letting an animal go: its goods collected first (52's farm_collect's loop, one for both) -----
create or replace function farm_collect_goods(me uuid, animals integer[], req text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  r record;
  got jsonb := '[]';
  total integer := 0;
  fresh boolean;
  gfresh boolean;
  since integer;
  giants integer;
  i integer;
begin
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
    update farm_animals set goods = 0, boosted = 0, clouded = false where owner = me and id = r.id; -- (stage 5c3: collected: another cloud may come)
  end loop;
  perform farm_count(me, 'collect', total, farm_day());
  return got;
end $$;
revoke execute on function farm_collect_goods(uuid, integer[], text) from public, anon, authenticated;

create or replace function farm_collect(animals integer[], req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  a jsonb;
  got jsonb;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  perform farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  perform farm_ranch_settle(me);
  got := farm_collect_goods(me, animals, req);
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('collected', got));
end $$;
revoke execute on function farm_collect(integer[], text) from public, anon;
grant execute on function farm_collect(integer[], text) to authenticated;

create or replace function farm_let_go(animal integer, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  a jsonb;
  x farm_animals;
  got jsonb := '[]';
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  select * into x from farm_animals y where y.owner = me and y.id = farm_let_go.animal for update;
  if not found then raise exception 'That animal isn''t on your ranch.'; end if;
  perform farm_ranch_settle(me);
  -- (its goods collected first, as Collect does (giant rolls, acorns, counts); a full warehouse refuses, never loses them)
  if (select y.goods from farm_animals y where y.owner = me and y.id = x.id) > 0 then got := farm_collect_goods(me, array[x.id], req); end if;
  -- (gone: its friends' brushes today with it (the next animal may take its number); the favourite the oldest left)
  delete from farm_brushes b where b.owner = me and b.animal = x.id;
  delete from farm_animals y where y.owner = me and y.id = x.id;
  if x.favourite then
    update farm_animals y set favourite = true where y.owner = me and y.id = (select z.id from farm_animals z where z.owner = me order by z.bought_at, z.id limit 1);
  end if;
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('let_go', jsonb_build_object('id', x.id, 'name', x.name, 'kind', x.kind, 'look', x.look), 'collected', got));
end $$;
revoke execute on function farm_let_go(integer, text) from public, anon;
grant execute on function farm_let_go(integer, text) to authenticated;

-- ----- A friend's bug eats fruit instead of slowing (bugs put down from now on); weeds still slow -----
alter table farm_tricked add column if not exists eats boolean not null default false;
alter table farm_tricked alter column eats set default true; -- (read on bugs alone: a weed always slows)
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
    from farm_tricked t where t.owner = p.owner and t.plot = p.plot and t.started = p.started and t.n is not null and not (t.eats and t.kind = 'bugs') order by 1, 2 loop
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

-- (68's farm_base, kept as the sum after care)
create or replace function farm_base_cared(p farm_plots, c farm_crops) returns integer
language plpgsql stable set search_path = public as $$
declare
  n integer := 0;
  i integer;
  f integer;
begin
  for i in 1 .. coalesce(array_length(p.problems, 1), 0) loop
    if (p.fixed & (1 << (i - 1))) = 0 and (p.tricks & (1 << (i - 1))) = 0 then n := n + 1; end if; -- (update 58: a trick never loses fruit)
  end loop;
  -- (update 68: travel berries their own fruit, never × the soil)
  f := case when c.special = 'trip' then c.fruit else round(c.fruit * coalesce((select k.crop from farm_tiers k where k.tier = p.tier), 1))::integer end;
  return f - round(f * least(25, n * 5) / 100.0)::integer;
end $$;
revoke execute on function farm_base_cared(farm_plots, farm_crops) from public, anon, authenticated;

-- (a crop's fruit eaten by friends' bugs put down from update 70: each, once its window's past (a quarter of the crop's
-- growing), eats at an even pace till it's pulled, its time's up or the crop's ripe: 10% of the fruit over the rest of the
-- crop's growing; all of them together at most 10%. Bugs from before 70 slow the crop instead (farm_holds))
create or replace function farm_bug_share(p farm_plots, c farm_crops) returns double precision
language plpgsql stable set search_path = public as $$
declare
  g double precision;
  ripe double precision;
  s double precision;
begin
  if p.crop is null or p.started is null or p.tricks = 0 then return 0; end if;
  g := farm_growing(p, c);
  ripe := extract(epoch from farm_ripe_at(p, c))::double precision;
  select coalesce(sum(greatest(0, least(coalesce(extract(epoch from t.pulled_at)::double precision, 'infinity'::double precision),
      extract(epoch from t.at)::double precision + g, ripe) - (extract(epoch from t.at)::double precision + 0.25 * g)) / (0.75 * g)), 0)
    into s from farm_tricked t where t.owner = p.owner and t.plot = p.plot and t.started = p.started and t.n is not null and t.eats and t.kind = 'bugs';
  return least(0.1, 0.1 * s);
end $$;
revoke execute on function farm_bug_share(farm_plots, farm_crops) from public, anon, authenticated;
create or replace function farm_bug_ate(p farm_plots, c farm_crops) returns integer
language sql stable set search_path = public as $$
  select case when p.tricks = 0 then 0 else round((farm_base_cared(p, c) * farm_bug_share(p, c))::numeric)::integer end -- (a half rounded up, as grow.js's)
$$;
revoke execute on function farm_bug_ate(farm_plots, farm_crops) from public, anon, authenticated;
-- (the harvest's sum (a pick's too): after care, less what bugs ate (before friends' picks: the owner's floor from the rest))
create or replace function farm_base(p farm_plots, c farm_crops) returns integer
language sql stable set search_path = public as $$
  select farm_base_cared(p, c) - farm_bug_ate(p, c)
$$;
revoke execute on function farm_base(farm_plots, farm_crops) from public, anon, authenticated;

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
    'tricks', coalesce((select jsonb_agg(jsonb_build_object('n', t.n, 'kind', t.kind, 'at', t.at, 'pulled', t.pulled_at, 'eats', t.eats and t.kind = 'bugs', -- (update 70: a bug that eats)
        'by', case when auth.uid() is distinct from p.owner then null when is_blocked_between(p.owner, t.friend) then 'A friend' else farm_name(t.friend) end,
        'mine', t.friend = auth.uid()) order by t.n)
      from farm_tricked t where t.owner = p.owner and t.plot = p.plot and t.started = p.started and t.n is not null), '[]'),
    -- (stage P: its guard's hours (from ripe) to its owner only (a friend: the visit's `pick.guarded`, never when it ends);
    -- planted before update 60: kept by the old rule)
    'guard', case when auth.uid() = p.owner then p.guard else null end, 'own_only', p.own_only);
end $$;
revoke execute on function farm_plot_json(farm_plots, timestamptz) from public, anon, authenticated;

-- ----- Whoever clears a trick first gets the whole reward; grapes' power; bugs' share on the harvest's card -----
-- (69's farm_act, update 70's copy)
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
  held_golden integer; -- (update 69: dug rare seeds' rolls kept, each its own)
  held_plain integer;
  ready0 integer[]; -- (the collections ready to claim before a harvest)
  keep_new boolean; -- (stage 4d: a precious crop's first harvest: a keepsake, said in the harvest's card)
  b_fruit numeric; -- (stage S: the powers on a crop from the special plants beside it at its start)
  b_xp numeric;
  b_luck double precision;
  b_sell numeric; -- (update 70: grapes' power)
  sell_more bigint;
  grapes_gold bigint := 0;
  ate integer; -- (update 70: what bugs ate)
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
      -- (stage 6b2: a travel crop: never for sale, planted from the seeds your pet brought)
      if (not pick.for_sale and coalesce(pick.special, '') not in ('precious', 'giant', 'plant', 'feed', 'guard', 'travel', 'trip')) or pick.level > f.level then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'not open to you yet')); continue; end if;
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
        -- (update 69: many rare seeds may be held now: each dug one's roll kept (a golden one's first, then a plain one's),
        -- never rolled again; only a seed with no kept roll is rolled, or kept by the promise)
        select f2.rare_held_golden, f2.rare_held_plain into held_golden, held_plain from farm_farms f2 where f2.owner = me;
        if held_golden > 0 then
          gold_now := true;
          update farm_farms set rare_held_golden = rare_held_golden - 1 where owner = me;
        elsif held_plain > 0 then
          gold_now := false;
          update farm_farms set rare_held_plain = rare_held_plain - 1 where owner = me;
        else
          -- (update 69: the promise counts rare harvests, the Crop book's number: sure when the rare harvests since the last
          -- golden one, the rare crops growing now and this one reach 20, and no golden one is growing (never stacked))
          gold_now := farm_golden_roll() < 0.01 or ((select rare_harvests_since from farm_farms where owner = me)
            + (select count(*) from farm_plots q where q.owner = me and q.rare and q.crop is not null and not q.golden) + 1 >= 20
            and not exists (select 1 from farm_plots q where q.owner = me and q.rare and q.golden and q.crop is not null));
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
              -- (update 70: whoever clears it first gets the reward (the owner or a friend): the same, lower for everyone)
              rxp := round(0.002 * round(c.xp * coalesce(t.xp, 1), 2), 2);
              rgold := least(round(0.01 * c.fruit * c.sell), round(0.03 * trk.pay));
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
      ate := farm_bug_ate(p, c); -- (update 70: in n already; said on the card)
      kept := greatest(0, n - p.picked);
      -- (stage S: the special plants beside it at its start: the honey bush's more fruit (before luck), marigolds' more XP,
      -- the clover's luck (one of each at a time, so never two of a kind))
      select coalesce(sum(k.power_n) filter (where k.power = 'fruit'), 0), coalesce(sum(k.power_n) filter (where k.power = 'xp'), 0),
        coalesce(max(k.power_n) filter (where k.power = 'luck'), 1)::double precision, coalesce(sum(k.power_n) filter (where k.power = 'sell'), 0)
        into b_fruit, b_xp, b_luck, b_sell from farm_crops k where k.id = any(coalesce(p.boosts, '{}'::text[]));
      -- (update 70: grapes beside it: b_sell of the fruit kept's worth (before the honey bush's extra and luck) in farm gold,
      -- one ledger line for the whole harvest; never on a special or travel crop)
      sell_more := case when c.special is null then round(kept * c.sell * b_sell)::bigint else 0 end;
      grapes_gold := grapes_gold + sell_more;
      extra := round(kept * b_fruit)::integer;
      kept := kept + extra;
      -- (luck: one roll a crop of half an hour or more, each chance × the soil's luck; picks are never lucky)
      lucky := false;
      if c.grow >= 1800 and coalesce(c.special, '') not in ('giant', 'plant', 'feed', 'guard', 'trip') then -- (update 68: travel berries never lucky)
      -- (stage P: guard berries never lucky) -- (update 49: grass never rolls luck) -- (stage 4e: a giant's harvest is its own reward; stage S: a special plant's too)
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
        'lost', round(c.fruit * case when c.special = 'trip' then 1 else coalesce(t.crop, 1) end)::integer - n - ate, -- (update 68: travel berries from their own fruit; update 70: care's alone)
        'ate', ate, 'grapes', sell_more, -- (update 70: what bugs ate; grapes' gold)
        'xp', got_xp, 'luck', luck.kind, 'item', got_item,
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
        if p.rare then update farm_farms set rare_held_golden = rare_held_golden + (case when p.golden then 1 else 0 end), rare_held_plain = rare_held_plain + (case when p.golden then 0 else 1 end) where owner = me; end if; -- (update 69: its roll kept, counted (never rolled again))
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
  if grapes_gold > 0 then perform farm_pay(me, 'gold', grapes_gold, 'Grapes beside your crops', req); end if; -- (update 70)
  reached := farm_add_xp(me, gained, req);
  -- (stage 4c: the collections this harvest made ready to claim: said on its card)
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('done', done, 'skipped', skipped, 'levels', reached,
    'completed', case when what = 'harvest' then to_jsonb(array(select x from unnest(farm_ready_collections(me)) x where not x = any(ready0))) else '[]'::jsonb end));
end $$;
revoke execute on function farm_act(integer[], text, text, text) from public, anon;
grant execute on function farm_act(integer[], text, text, text) to authenticated;

-- (58's farm_help, update 70's copy)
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
          -- (update 70: a friend's trick pulled as help: the whole reward, the helper's (whoever clears it first); its hold or
          -- its eating stops now)
          update farm_tricked x set pulled_at = farm_now() where x.owner = friend_id and x.plot = pl and x.started = p.started and x.n = i - 1;
          hxp := hxp + round(0.002 * round(c.xp * coalesce(t.xp, 1), 2), 2);
          hgold := hgold + least(round(0.01 * c.fruit * c.sell), round(0.03 * trk.pay));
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

-- (61's farm_wave, update 70's copy)
create or replace function farm_wave(owner_id uuid, animal integer, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  them uuid := coalesce(owner_id, auth.uid());
  at timestamptz := farm_now();
  answered jsonb;
  a farm_animals;
  k farm_animal_kinds;
  gxp numeric := 0;
  ggold bigint := 0;
  reached jsonb;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  if them = me then
    perform farm_lock(me);
  else
    perform farm_friend_ok(me, them);
    if not exists (select 1 from farm_farms where owner = me) then raise exception 'Open your own farm first.'; end if;
    perform 1 from farm_farms where owner in (me, them) order by owner for update;
  end if;
  answered := farm_answered(me, req);
  if answered is not null then return answered; end if;
  perform farm_ranch_settle(them);
  select * into a from farm_animals x where x.owner = them and x.id = farm_wave.animal for update;
  if not found then raise exception 'That animal isn''t on the ranch.'; end if;
  select * into k from farm_animal_kinds where kind = a.kind;
  if not farm_cloud_on(a, k, at) then raise exception 'There are no mosquitoes on % now.', a.name; end if;
  if them <> me and a.mosquito_by = me then raise exception 'Those are your own mosquitoes: only % can wave them off.', farm_name(them); end if;
  update farm_animals set mosquito_pulled = to_timestamp(floor(extract(epoch from at))) where owner = them and id = a.id;
  if a.mosquito_pay is not null then
    -- (update 70: whoever waves them off first gets the reward (the owner or a friend): the same, lower for everyone)
    gxp := round(0.002 * coalesce(k.xp, 0), 2);
    ggold := least(round(0.01 * k.sell), round(0.03 * a.mosquito_pay));
    if ggold > 0 then perform farm_pay(me, 'gold', ggold, case when them = me then 'A trick pulled' else 'A trick pulled for a friend' end, req); end if;
  end if;
  reached := farm_add_xp(me, gxp, req);
  if them <> me then
    insert into farm_log (owner, who, what, crop, n, at, kind) values (them, me, 'help', a.name, 1, at, 'wave');
    return farm_answer(me, req, farm_visit_json(me, them) || jsonb_build_object('waved', jsonb_build_object('id', a.id, 'name', a.name),
      'reward', jsonb_build_object('xp', gxp, 'gold', ggold), 'levels', reached,
      'me', jsonb_build_object('level', (select level from farm_farms where owner = me), 'xp', (select xp from farm_farms where owner = me),
        'gold', (select balance from farm_wallet where owner = me and money = 'gold'))));
  end if;
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('waved', jsonb_build_object('id', a.id, 'name', a.name),
    'reward', jsonb_build_object('xp', gxp, 'gold', ggold), 'levels', reached));
end $$;
revoke execute on function farm_wave(uuid, integer, text) from public, anon;
grant execute on function farm_wave(uuid, integer, text) to authenticated;

-- ----- Grapes' power: the crops beside them pay 10% more in farm gold (stage S's farm_boosts, update 70's copy) -----
create or replace function farm_boosts(me uuid, pl integer) returns text[]
language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(q.crop order by q.plot), '{}') from farm_plots q join farm_crops k on k.id = q.crop
  where q.owner = me and q.plot = any(farm_neighbours(pl)) and k.special = 'plant' and k.power in ('fruit', 'xp', 'luck', 'sell')
$$;
revoke execute on function farm_boosts(uuid, integer) from public, anon, authenticated;

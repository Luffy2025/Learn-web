-- Sunrise: the farm audit's fixes, part 1 (docs/design/GARDEN_FARM_PRD.md, "The contract: stages F1 and F2", F1)
--
-- Islands are always open to friends (an island set to "Nobody" opens to friends, its owner told once; "Nobody" refused
-- kindly). The travelling merchant sells a rare seed however many you hold; a rare seed that can't be planted is never
-- given (and every one held, or waiting in a gift, becomes an ordinary seed of its crop). The golden promise counts rare
-- harvests, as the Crop book does, never stacked. Spare postcards can be sold for a little farm gold. Supabase's GitHub
-- link runs it when main gets the stage's page; by hand: after update 68. Safe to run more than once. It copies 38's
-- farm_give, 56's farm_merchant_buy, 59's sunrise_gift_send and sunrise_admin_who, 67's farm_album and 68's farm_act:
-- after running any update that has them again, run this one again.

-- (update 68 first; stopped before anything changes when it isn't there)
do $$
begin
  if not exists (select 1 from pg_proc where proname = 'farm_merchant_berry') then
    raise exception 'Run update 68 first (supabase/updates/update-68-farm-travel-food.sql), then this one.';
  end if;
end $$;

-- ----- Islands always open to friends: closed ones opened (their owners told once), "Nobody" refused kindly -----
create table if not exists world_reopened (
  owner uuid primary key references profiles (id) on delete cascade,
  at timestamptz not null default now()
);
alter table world_reopened enable row level security;
insert into world_reopened (owner) select distinct w.owner from worlds w where w.visitors = 'nobody' and w.owner is not null on conflict do nothing;
update worlds set visitors = 'friends' where visitors = 'nobody';
create or replace function worlds_visitors_friends() returns trigger language plpgsql set search_path = public as $$
begin
  if new.visitors is distinct from 'friends' then raise exception 'Sorry: Sunrise doesn''t close islands any more: your friends can always visit.'; end if;
  return new;
end $$;
drop trigger if exists worlds_visitors_friends on worlds;
create trigger worlds_visitors_friends before insert or update of visitors on worlds for each row execute function worlds_visitors_friends();
-- (your island was opened by this update: true once, then forgotten)
create or replace function world_reopened_take() returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return false; end if;
  delete from world_reopened where owner = auth.uid();
  return found;
end $$;
revoke execute on function world_reopened_take() from public, anon;
grant execute on function world_reopened_take() to authenticated;

-- ----- Dug rare seeds' rolls, each kept: golden ones and plain ones counted (68 kept one at a time in rare_held) -----
alter table farm_farms add column if not exists rare_held_golden integer not null default 0;
alter table farm_farms add column if not exists rare_held_plain integer not null default 0;
update farm_farms set rare_held_golden = rare_held_golden + (case when rare_held then 1 else 0 end),
  rare_held_plain = rare_held_plain + (case when rare_held then 0 else 1 end), rare_held = null where rare_held is not null;

-- ----- Rare seeds: only for crops that crop once and aren't special (the planting rule's); never given otherwise -----
create or replace function farm_rare_plantable(crop text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select c.harvests = 1 and c.special is null from farm_crops c where c.id = crop), false)
$$;
revoke execute on function farm_rare_plantable(text) from public, anon, authenticated;
-- (every held rare seed that can't be planted: that many ordinary seeds of its crop (counts written directly: never
-- refused for a full warehouse); one waiting in a gift not opened yet, its ordinary seed)
insert into farm_items (owner, item, count)
  select i.owner, 'seed.' || substr(i.item, 6, length(i.item) - 10), least(i.count, 1000000) from farm_items i
  where i.item like 'seed.%~rare' and i.count > 0 and not farm_rare_plantable(substr(i.item, 6, length(i.item) - 10))
  on conflict (owner, item) do update set count = least(farm_items.count + excluded.count, 1000000);
delete from farm_items i where i.item like 'seed.%~rare' and not farm_rare_plantable(substr(i.item, 6, length(i.item) - 10));
update sunrise_gifts set what = jsonb_set(what, '{item}', to_jsonb('seed.' || substr(what ->> 'item', 6, length(what ->> 'item') - 10)))
  where what ->> 'item' like 'seed.%~rare' and not farm_rare_plantable(substr(what ->> 'item', 6, length(what ->> 'item') - 10));
update sunrise_gifts set words = left(sunrise_gift_words(what), 120) where what ->> 'item' like 'seed.%' and words like '%rare%' and what ->> 'item' not like '%~rare';

-- (38's farm_give, update 69's copy: never a rare seed that can't be planted)
-- (n more of an item (n may be negative: only if there are enough))
create or replace function farm_give(me uuid, it text, n integer) returns void
language plpgsql security definer set search_path = public as $$
begin
  if n = 0 then return; end if;
  if n > 0 then
    -- (update 69: never a rare seed that can't be planted (a crop that crops more than once, or a special one))
    if it like 'seed.%~rare' and not farm_rare_plantable(substr(it, 6, length(it) - 10)) then
      raise exception 'Rare seeds are for crops that crop once.';
    end if;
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

-- ----- The merchant: 56's farm_merchant_buy, update 69's copy: a rare seed however many you hold -----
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

-- ----- The golden promise by rare harvests: 68's farm_act, update 69's copy -----
-- ----- Planting, harvesting: 66's farm_act (travel berries planted from their held seed, never lucky, their loss from their own fruit) -----
-- ----- Planting a travel crop from its held seeds (60's farm_act), selling it by your level (60's farm_sell), tricks on it
-- (61's farm_trick) -----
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
        'lost', round(c.fruit * case when c.special = 'trip' then 1 else coalesce(t.crop, 1) end)::integer - n, -- (update 68: travel berries from their own fruit)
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
  reached := farm_add_xp(me, gained, req);
  -- (stage 4c: the collections this harvest made ready to claim: said on its card)
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('done', done, 'skipped', skipped, 'levels', reached,
    'completed', case when what = 'harvest' then to_jsonb(array(select x from unnest(farm_ready_collections(me)) x where not x = any(ready0))) else '[]'::jsonb end));
end $$;
revoke execute on function farm_act(integer[], text, text, text) from public, anon;
grant execute on function farm_act(integer[], text, text, text) to authenticated;

-- ----- The album: 67's farm_album, update 69's copy: each spare's copies in your offers (`offered`) -----
-- ----- The album and the trip as the page sees them -----
-- (63's, update 67's copy: a postcard a friend gave you says so (`given`, and their name while you're still friends). The album: the postcards you've found, each its count, the pet that found it first and when)
create or replace function farm_album() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce((select jsonb_agg(jsonb_build_object('card', x.card, 'n', x.n, 'pet', x.pet, 'first_at', x.first_at,
      'given', x.given, 'given_by', case when x.given then farm_friend_name(auth.uid(), x.given_by) end,
      'offered', (select count(*) from farm_swaps s where s.from_id = auth.uid() and s.give = x.card and farm_swap_live(s))) order by x.first_at)
    from farm_postcards_found x where x.owner = auth.uid()), '[]')
$$;
revoke execute on function farm_album() from public, anon;
grant execute on function farm_album() to authenticated;

-- ----- The Admin's gifts: 59's sunrise_gift_send and sunrise_admin_who, update 69's copies -----
-- (a gift sent: the admin's farm_tester for a player or everyone; its words and its row)
create or replace function sunrise_gift_send(me uuid, to_id uuid, gw jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  w text := sunrise_gift_words(gw);
  gid bigint;
begin
  -- (update 69: never a rare seed that can't be planted)
  if gw ->> 'item' like 'seed.%~rare' and not farm_rare_plantable(substr(gw ->> 'item', 6, length(gw ->> 'item') - 10)) then
    raise exception 'Rare seeds are for crops that crop once.';
  end if;
  delete from sunrise_gifts where at < farm_now() - interval '60 days';
  insert into sunrise_gifts (by_user, to_user, what, words, at) values (me, to_id, gw, left(w, 120), farm_now()) returning id into gid;
  return jsonb_build_object('id', gid, 'words', w);
end $$;
revoke execute on function sunrise_gift_send(uuid, uuid, jsonb) from public, anon, authenticated;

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
    'farm', p.id is not null and exists (select 1 from farm_farms where owner = p.id), 'accounts', (select count(*) from profiles),
    -- (update 69: what a gift needs: the paddock (a rare animal, a merchant visit, a decoration waits till they have it)
    -- and their level; for everyone, how many farms have no paddock yet)
    'paddock', (select f.paddock is not null from farm_farms f where f.owner = p.id), 'level', (select f.level from farm_farms f where f.owner = p.id),
    'no_paddock', (select count(*) from farm_farms f where f.paddock is null));
end $$;
revoke execute on function sunrise_admin_who(text) from public, anon;
grant execute on function sunrise_admin_who(text) to authenticated;

-- ----- A spare postcard sold: a copy beyond the first, never one in your own offers that can still happen; a short trip's
-- bag's worth of farm gold each; offers to you asking for it gone once you've no spare left -----
create or replace function farm_spare_sell(card_id text, copies integer, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  a jsonb;
  have integer;
  offered integer;
  price bigint;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  if copies is null or copies < 1 or copies > 1000 then raise exception 'Choose how many to sell.'; end if;
  have := coalesce((select x.n from farm_postcards_found x where x.owner = me and x.card = card_id), 0);
  offered := (select count(*) from farm_swaps s where s.from_id = me and s.give = card_id and farm_swap_live(s));
  if have - 1 - offered < copies then raise exception 'You can sell only spare copies you haven''t offered to a friend: you keep one.'; end if;
  price := (select b.worth from farm_trip_bags b where b.level = f.level and b.length = 'short');
  update farm_postcards_found set n = n - copies where owner = me and card = card_id;
  perform farm_pay(me, 'gold', price * copies, 'A spare postcard', req);
  if have - copies < 2 then
    update farm_swaps x set state = 'gone', answered_at = farm_now(), went = card_id
      where x.state = 'open' and x.to_id = me and x.take = card_id and x.made > farm_now() - make_interval(days => farm_swap_days());
  end if;
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('sold', jsonb_build_object('card', card_id, 'copies', copies, 'gold', price * copies)));
end $$;
revoke execute on function farm_spare_sell(text, integer, text) from public, anon;
grant execute on function farm_spare_sell(text, integer, text) to authenticated;

-- Sunrise: the Farm's stage 6t: travel food (docs/design/GARDEN_FARM_PRD.md, "The contract: stage 6t")
--
-- No more packing a bag of snacks: a trip takes travel berries, a berry for each 2 hours away (1, 5, 10). Travel berries
-- grow from a seed only the travelling merchant sells, one each visit (a missed visit's waits for the next); a seed
-- grows 20, whatever the soil, luck or a neighbour's power; friends pick them as any crop; never sold. A trip brings
-- back gold (what its snacks cost before) and, by chance, a rare seed (its hours ÷ 100; never more than 200 hours
-- without one). The product owner's new rule for what a trip finds: a random open place, and everything from it: a
-- random one of its six postcards till all are found (a copy you have: a spare), then one souvenir a trip, then its
-- seeds or a spare. Nothing comes by mail while the pet's away: everything at home, listed once. Supabase's GitHub link
-- runs it when main gets the stage's page (supabase/migrations); by hand: after update 67. Safe to run more than once.
-- It copies 58's farm_base, 48's farm_start, 66's farm_act, farm_sell, farm_trick, farm_trip_roll and farm_trip_land,
-- 67's farm_trip_json and farm_get, 63's farm_trip_send and 53's farm_merchant_json: after running any update that has
-- them again, run this one again. (No fast fertiliser multiplies fruit: feed_fast only skips time.)

-- (update 67 first; stopped before anything changes when it isn't there)
do $$
begin
  if not exists (select 1 from pg_proc where proname = 'farm_swap_offer') then
    raise exception 'Run update 67 first (supabase/updates/update-67-farm-swaps.sql), then this one.';
  end if;
end $$;

-- ----- Travel berries: a kind of crop of their own ('trip'), their row -----
alter table farm_crops drop constraint if exists farm_crops_special_check;
alter table farm_crops add constraint farm_crops_special_check check (special is null or special in ('precious', 'giant', 'plant', 'feed', 'guard', 'travel', 'trip')) not valid;

-- (the numbers model's rows for update 68: node tools/farm-economy.mjs --sql68; don't edit by hand)
insert into farm_crops (id, name, kind, level, rhythm, label, grow, regrow, harvests, fruit, sell, seed, xp, stage, for_sale, sort, special, one) values
  ('fruit.travel_berry', 'Travel berries', 'fruit', 10, 'day', 'once a day', 75600, 0, 1, 20, 800, 0, 72, '6t', false, 420, 'trip', 'travel berry')
on conflict (id) do update set name = excluded.name, kind = excluded.kind, level = excluded.level, rhythm = excluded.rhythm, label = excluded.label, grow = excluded.grow, regrow = excluded.regrow, harvests = excluded.harvests, fruit = excluded.fruit, sell = excluded.sell, seed = excluded.seed, xp = excluded.xp, stage = excluded.stage, for_sale = excluded.for_sale, sort = excluded.sort, special = excluded.special, one = excluded.one;
-- (end of the numbers model's rows for update 68)

-- ----- The harvest's sum: 58's farm_base, travel berries never × the soil (their own fruit less care) -----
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
  -- (update 68: travel berries their own fruit, never × the soil)
  f := case when c.special = 'trip' then c.fruit else round(c.fruit * coalesce((select k.crop from farm_tiers k where k.tier = p.tier), 1))::integer end;
  return f - round(f * least(25, n * 5) / 100.0)::integer;
end $$;
revoke execute on function farm_base(farm_plots, farm_crops) from public, anon, authenticated;

-- ----- A crop's start: 48's farm_start, travel berries take no powers -----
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
  -- (update 68: travel berries take no powers, as a special plant: no honey bush fruit, no clover luck)
  p.boosts := case when c.special is distinct from 'plant' and c.special is distinct from 'trip' then farm_boosts(p.owner, p.plot) else '{}'::text[] end;
  return p;
end $$;
revoke execute on function farm_start(farm_plots, farm_crops, integer) from public, anon, authenticated;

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

-- ----- Selling: 66's farm_sell (travel berries never sold) -----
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
  lvl integer;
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
    -- (update 68: travel berries are for your pet's trips: passed by in a sale of several, refused alone)
    if c.special = 'trip' then
      if (select count(*) from jsonb_object_keys(items)) = 1 then raise exception 'Travel berries aren''t for selling: they take your pet travelling.'; end if;
      continue;
    end if;
    if jsonb_typeof(v) <> 'number' then raise exception 'Choose how many to sell.'; end if;
    if (v #>> '{}')::numeric > 1000000 then raise exception 'Choose how many to sell.'; end if;
    n := (v #>> '{}')::numeric;
    if n < 1 or n <> (v #>> '{}')::numeric then raise exception 'Choose how many to sell.'; end if;
    times := (case when k like '%~rare%' then 2 else 1 end) * (case when k like '%~plump' then 2 when k like '%~glowing' then 3 else 1 end);
    perform farm_give(me, k, -n);
    -- (stage 6b2: a travel crop at its price for your level (farm_travel_prices), the same for all eight)
    if c.special = 'travel' then
      if lvl is null then select f2.level into lvl from farm_farms f2 where f2.owner = me; end if;
      total := total + coalesce((select tp.sell from farm_travel_prices tp where tp.level = lvl), c.sell) * times * n;
    else
      total := total + c.sell * times * n;
    end if;
    count_all := count_all + n;
  end loop;
  perform farm_pay(me, 'gold', total, 'Sold', req);
  perform farm_count(me, 'sell', count_all, farm_day());
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('sold', count_all, 'gold', total));
end $$;
revoke execute on function farm_sell(jsonb, text) from public, anon;
grant execute on function farm_sell(jsonb, text) to authenticated;

-- ----- Tricks: 66's farm_trick (on travel berries too) -----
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
  -- (stage 6b2: a travel crop can be tricked, as any crop)
  if c.special is not null and c.special not in ('guard', 'travel', 'trip') then raise exception '% are only their owner''s: no tricks on them.', case c.special when 'giant' then 'Giant crops' when 'plant' then 'Special plants' else 'Precious crops' end; end if;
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
  -- (update 61: never more than you paid for it (the bag's lowest price a unit): the stage 5c3 review)
  pay := least(pay, coalesce((select x.paid from farm_items x where x.owner = me and x.item = case when farm_trick.kind = 'weeds' then 'trick.weed' else 'trick.bug' end), pay));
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

-- ----- Trips: a berry for each 2 hours away; a trip's gold and rare seed rolled when it's sent, kept with it (hidden) -----
alter table farm_trips add column if not exists gold bigint not null default 0;
alter table farm_trips add column if not exists rare text;
alter table farm_totals drop constraint if exists farm_totals_what_check;
alter table farm_totals add constraint farm_totals_what_check
  check (what ~ '^(plant|harvest|sell|tend|buy|exchange|feed|days|help|soil|feed_fast|buy_gems|collect|trough|animal|trip_hours|trip_quiet|trip_plain|trip_rare_hours|seeds:[a-z_]{1,30}|kind:(veg|fruit|flower)\.[a-z_]{1,30}|kind:goods\.[a-z_]{1,30})$') not valid;
-- (the numbers model's TRIP: a berry for each 2 hours; a rare seed's chance a trip's hours ÷ 100; sure at 200 hours)
create or replace function farm_trip_food(len text) returns integer language sql stable set search_path = public as $$
  select ceil(b.hours / 2.0)::integer from farm_trip_bags b where b.length = len limit 1
$$;
revoke execute on function farm_trip_food(text) from public, anon, authenticated;
create or replace function farm_trip_rare_every() returns numeric language sql immutable as $$ select 100::numeric $$;
create or replace function farm_trip_rare_sure() returns numeric language sql immutable as $$ select 200::numeric $$;
-- (the rare seed's dice: random (the SQL test fixes it, as farm_luck_roll))
create or replace function farm_trip_rare_roll() returns double precision language sql volatile as $$ select random() $$;
revoke execute on function farm_trip_rare_roll() from public, anon, authenticated;

-- (what a trip finds (the product owner's rule, 26 December 2026): a random open place, and everything from it; each slot
-- (each time the hours away in all pass a 10): while its six aren't all found (this trip's counted) a random one of its
-- six (one you have: a spare); once they are, the trip's first such slot its next souvenir (one a trip) while any are
-- left; every other slot a plain find (every 4th a spare of it, the rest a packet of its seeds). 66's inputs and outputs)
create or replace function farm_trip_roll(me uuid, lvl integer, hours numeric, started timestamptz, out trip_place text, out trip_cards jsonb)
language plpgsql volatile security definer set search_path = public as $$
declare
  before numeric := coalesce((select t.n from farm_totals t where t.owner = me and t.what = 'trip_hours'), 0);
  per numeric := farm_trip_card_hours();
  due integer := floor((before + hours) / per) - floor(before / per);
  plain bigint := coalesce((select t.n from farm_totals t where t.owner = me and t.what = 'trip_plain'), 0);
  k integer;
  slot bigint;
  at bigint;
  c text;
  sv text;
  crop text;
  packets integer := 0;
  souvenir_taken boolean := false;
  taken text[] := '{}';
begin
  trip_cards := '[]';
  select p.id, p.crop into trip_place, crop from farm_places p where p.level <= lvl order by random() limit 1;
  if trip_place is null then return; end if;
  for k in 1 .. greatest(due, 0) loop
    slot := floor(before / per) + k;
    at := floor(extract(epoch from started) + (slot * per - before) * 3600)::bigint;
    if exists (select 1 from farm_postcards q where q.place = trip_place and not (q.id = any(taken))
        and not exists (select 1 from farm_postcards_found x where x.owner = me and x.card = q.id)) then
      select q.id into c from farm_postcards q where q.place = trip_place order by random() limit 1;
      if not (c = any(taken)) and not exists (select 1 from farm_postcards_found x where x.owner = me and x.card = c) then taken := taken || c; end if;
      trip_cards := trip_cards || jsonb_build_array(jsonb_build_object('card', c, 'found', false, 'at', at));
      continue;
    end if;
    sv := null;
    if not souvenir_taken then
      select s.id into sv from farm_souvenirs s where s.place = trip_place
        and not exists (select 1 from farm_souvenirs_found y where y.owner = me and y.souvenir = s.id) order by s.sort limit 1;
    end if;
    if sv is not null then
      souvenir_taken := true;
      trip_cards := trip_cards || jsonb_build_array(jsonb_build_object('souvenir', sv, 'found', false, 'at', at));
      continue;
    end if;
    plain := plain + 1;
    if plain % farm_trip_spare_every() <> 0 and crop is not null then
      packets := packets + 1;
      trip_cards := trip_cards || jsonb_build_array(jsonb_build_object('seeds', crop, 'n', farm_trip_packet(), 'found', false, 'at', at));
    else
      select q.id into c from farm_postcards q where q.place = trip_place order by random() limit 1;
      trip_cards := trip_cards || jsonb_build_array(jsonb_build_object('card', c, 'found', false, 'at', at));
    end if;
  end loop;
  -- (the counts kept with the trip: a send that's refused afterwards undoes them with everything else)
  insert into farm_totals (owner, what, n) values (me, 'trip_plain', plain) on conflict (owner, what) do update set n = excluded.n;
  if packets > 0 then
    insert into farm_totals (owner, what, n) values (me, 'seeds:' || trip_place, packets) on conflict (owner, what) do update set n = farm_totals.n + excluded.n;
  end if;
end $$;
revoke execute on function farm_trip_roll(uuid, integer, numeric, timestamptz) from public, anon, authenticated;

-- ----- Sending your pet off (one body for both steps): from level 10, with a pet, not away; its travel berries (a berry
-- for each 2 hours away) taken last (a refusal spends nothing); a trip past its back time brought home first (its card in
-- the answer); its gold and its rare seed rolled now, kept with it -----
create or replace function farm_trip_go_as(me uuid, len text, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  f farm_farms;
  a jsonb;
  t farm_trips;
  b farm_trip_bags;
  pet text;
  landed jsonb;
  need integer;
  have integer;
  roll record;
  started timestamptz := farm_now();
  rare text;
  rh numeric;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  if f.level < farm_trip_level() then raise exception 'Trips open at level %.', farm_trip_level(); end if;
  pet := farm_home_pet(me);
  if pet is null then raise exception 'Choose a pet in Your look first: it''s the one that goes travelling.'; end if;
  select * into t from farm_trips where owner = me for update;
  if found and not t.home and t.back_at > farm_now() then raise exception 'Your % is away on a trip.', t.pet; end if;
  if found and not t.home then landed := farm_trip_land(me, req); end if;
  select * into b from farm_trip_bags where level = f.level and length = len;
  if not found then raise exception 'The farm can''t do that.'; end if;
  need := farm_trip_food(len);
  have := coalesce((select x.count from farm_items x where x.owner = me and x.item = 'fruit.travel_berry'), 0);
  if have < need then raise exception 'Your pet needs % travel berries for that trip: you have %.', need, have; end if;
  roll := farm_trip_roll(me, f.level, b.hours, started);
  -- (a rare seed: its chance the trip's hours ÷ 100, or sure once 200 hours have passed without one)
  rh := coalesce((select x.n from farm_totals x where x.owner = me and x.what = 'trip_rare_hours'), 0) + b.hours;
  if farm_trip_rare_roll() < b.hours / farm_trip_rare_every() or rh >= farm_trip_rare_sure() then
    rare := farm_rare_crop(farm_day(), f.level);
    if rare is not null then rh := 0; end if;
  end if;
  insert into farm_totals (owner, what, n) values (me, 'trip_rare_hours', rh) on conflict (owner, what) do update set n = excluded.n;
  -- (taken last: everything above refuses before anything's spent)
  update farm_items set count = count - need where owner = me and item = 'fruit.travel_berry' and count >= need;
  if not found then raise exception 'Your pet needs % travel berries for that trip: you have %.', need, have; end if;
  insert into farm_trips (owner, pet, length, worth, started, back_at, place, cards, home, gold, rare)
    values (me, pet, len, 0, started, started + make_interval(secs => b.hours * 3600), roll.trip_place, roll.trip_cards, false, b.worth, rare)
    on conflict (owner) do update set pet = excluded.pet, length = excluded.length, worth = 0, started = excluded.started,
      back_at = excluded.back_at, place = excluded.place, cards = excluded.cards, home = false, gold = excluded.gold, rare = excluded.rare;
  insert into farm_totals (owner, what, n) values (me, 'trip_hours', b.hours) on conflict (owner, what) do update set n = farm_totals.n + excluded.n;
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('sent', jsonb_build_object('length', len, 'back_at', started + make_interval(secs => b.hours * 3600),
    'place', roll.trip_place, 'place_name', (select p.name from farm_places p where p.id = roll.trip_place)), 'landed', landed));
end $$;
revoke execute on function farm_trip_go_as(uuid, text, text) from public, anon, authenticated;

-- (the step: a friend's invite comes with trips together (6c2); the page sends none)
create or replace function farm_trip_go(len text, invite_friend uuid, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if invite_friend is not null then raise exception 'Trips together come soon.'; end if;
  return farm_trip_go_as(auth.uid(), len, req);
end $$;
revoke execute on function farm_trip_go(text, uuid, text) from public, anon;
grant execute on function farm_trip_go(text, uuid, text) to authenticated;

-- (63's farm_trip_send, for an older page: its bag never read; the berries taken as farm_trip_go's)
create or replace function farm_trip_send(len text, bag jsonb, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  return farm_trip_go_as(auth.uid(), len, req);
end $$;
revoke execute on function farm_trip_send(text, jsonb, text) from public, anon;
grant execute on function farm_trip_send(text, jsonb, text) to authenticated;

-- ----- Home: 66's farm_trip_land, update 68's copy -----
-- (66's, update 68's copy: its gold and rare seed paid at home (`gold`, `rare`); 65's, and the packets it brought (`seeds`: {crop, n}, the mailed ones too, as `cards` has them))
create or replace function farm_trip_land(me uuid, req text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  t farm_trips;
  r jsonb;
begin
  select * into t from farm_trips where owner = me for update;
  if not found or t.home or t.back_at > farm_now() then return null; end if;
  r := farm_trip_find(me, t.back_at, req);
  -- (update 68: its gold and its rare seed, at home (a trip sent before 68: none))
  if t.gold > 0 then perform farm_pay(me, 'gold', t.gold, 'Your pet''s trip', req); end if;
  if t.rare is not null then perform farm_give(me, 'seed.' || t.rare || '~rare', 1); end if;
  update farm_trips set home = true where owner = me;
  return jsonb_build_object('pet', t.pet, 'place', t.place, 'place_name', (select p.name from farm_places p where p.id = t.place),
    'cards', (select coalesce(jsonb_agg(c ->> 'card'), '[]') from jsonb_array_elements(t.cards) c where c ? 'card'),
    'souvenirs', (select coalesce(jsonb_agg(c ->> 'souvenir'), '[]') from jsonb_array_elements(t.cards) c where c ? 'souvenir'),
    'seeds', (select coalesce(jsonb_agg(jsonb_build_object('crop', c ->> 'seeds', 'n', (c ->> 'n')::integer)), '[]') from jsonb_array_elements(t.cards) c where c ? 'seeds'),
    'gems', r -> 'gems', 'gold', t.gold, 'rare', t.rare);
end $$;
revoke execute on function farm_trip_land(uuid, text) from public, anon, authenticated;

-- ----- The trip as the page sees it -----
-- (67's, update 68's copy: `food` and `berries`; 66's, update 67's copy: `swaps` and `swaps_waiting`; 65's, and its packets once found (`seeds`: {crop, n}))
create or replace function farm_trip_json(me uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('pet', farm_home_pet(me), 'level', farm_trip_level(),
    -- (update 67: swaps are here (the page's sign); offers to you that can still happen, from friends you haven't turned off)
    'swaps', true,
    -- (update 68: travel food is here (the page's sign); the travel berries you hold)
    'food', true, 'berries', coalesce((select x.count from farm_items x where x.owner = me and x.item = 'fruit.travel_berry'), 0),
    'swaps_waiting', (select count(*) from farm_swaps s where s.to_id = me and farm_swap_live(s)),
    'out', (select jsonb_build_object('pet', t.pet, 'length', t.length, 'started', t.started, 'back_at', t.back_at, 'place', t.place,
      'home', t.home,
      'found', (select coalesce(jsonb_agg(c ->> 'card'), '[]') from jsonb_array_elements(t.cards) c where c ? 'card' and (c ->> 'found')::boolean),
      'souvenirs', (select coalesce(jsonb_agg(c ->> 'souvenir'), '[]') from jsonb_array_elements(t.cards) c where c ? 'souvenir' and (c ->> 'found')::boolean),
      'seeds', (select coalesce(jsonb_agg(jsonb_build_object('crop', c ->> 'seeds', 'n', (c ->> 'n')::integer)), '[]') from jsonb_array_elements(t.cards) c where c ? 'seeds' and (c ->> 'found')::boolean))
      from farm_trips t where t.owner = me))
$$;
revoke execute on function farm_trip_json(uuid) from public, anon, authenticated;

-- ----- Opening your farm: update 68's copy of 67's (no mail; the change's card); 63's farm_get (59's, a trip's postcards found while it's away); update 67's copy: old swap
-- offers deleted, a place's gems paid once it's open -----
create or replace function farm_get() returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  r record;
  rewards jsonb := '[]';
  opened jsonb; -- (stage A: gifts from Sunrise opened)
  news boolean := false; -- (update 68: the change's card)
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
  -- (update 67: swap offers answered, lapsed or gone more than 7 days ago, any made more than 10 days ago, and any whose
  -- two players' accounts are both gone: everyone's)
  delete from farm_swaps where (state <> 'open' and answered_at < farm_now() - interval '7 days') or made < farm_now() - interval '10 days'
    or (from_id is null and to_id is null);
  -- (update 63: a trip's postcards whose time has come while it's away: found now, said once)
  -- (update 68: nothing comes by mail while your pet's away: everything at home, listed once. The change's card, once: its
  -- claim taken at the first opening after 68, said only to a farm that travelled with snacks before)
  insert into farm_claims (owner, what, at) values (me, 'trip_food_news', farm_now()) on conflict do nothing;
  if found then news := exists (select 1 from farm_trips x where x.owner = me); end if;
  perform farm_place_gems(me, null); -- (update 67: a set whose place opened by the testers' level tool)
  return farm_json(me) || jsonb_build_object('invite_rewards', rewards, 'sunrise_gifts', opened -> 'gifts', 'sunrise_levels', opened -> 'levels', 'trip_news', news);
end $$;
revoke execute on function farm_get() from public, anon;
grant execute on function farm_get() to authenticated;

-- ----- The travelling merchant's travel berry seed: one each visit; a visit's not bought waits for the next (the visit
-- before by the clock, seen or not: at most two at a visit, the waiting one first); its price a day bag's worth -----
create or replace function farm_berry_json(me uuid, m jsonb, lvl integer) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('price', (select b.worth from farm_trip_bags b where b.level = lvl and b.length = 'day'),
    'had', exists (select 1 from farm_claims k where k.owner = me and k.what = 'berry:' || (m ->> 'visit')),
    'waiting', (case when (m ->> 'visit')::integer >= 1 and not exists (select 1 from farm_claims k where k.owner = me and k.what = 'berry:' || ((m ->> 'visit')::integer - 1)) then 1 else 0 end)
      + (case when not exists (select 1 from farm_claims k where k.owner = me and k.what = 'berry:' || (m ->> 'visit')) then 1 else 0 end))
$$;
revoke execute on function farm_berry_json(uuid, jsonb, integer) from public, anon, authenticated;
-- (53's farm_merchant_json, update 68's copy: `berry` beside the rest (never in `stock`: an older page draws every entry
-- there as a rare seed for acorns))
create or replace function farm_merchant_json(me uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select case when x.m is null then null else x.m || jsonb_build_object('berry', farm_berry_json(me, x.m, f.level)) end
  from (select farm_merchant_json_at(me, farm_now()) as m) x, farm_farms f where f.owner = me
$$;
revoke execute on function farm_merchant_json(uuid) from public, anon, authenticated;

create or replace function farm_merchant_berry(req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  a jsonb;
  m jsonb;
  grace boolean;
  v integer;
  pick integer;
  price bigint;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  if f.paddock is null then raise exception 'Get the paddock first: it''s in the Shop''s Ranch part.'; end if;
  -- (a buy honoured for 10 minutes after the visit went, as farm_merchant_buy)
  grace := f.merchant_until is not null and farm_now() >= f.merchant_until and farm_now() < f.merchant_until + interval '10 minutes'
    and f.merchant_visit is not distinct from f.merchant_clock;
  if not grace then perform farm_merchant_open(me); end if;
  m := farm_merchant_json_at(me, case when grace then f.merchant_until - interval '1 second' else farm_now() end);
  if m is null or not (m ->> 'here')::boolean then raise exception 'The merchant is away now: it comes back at a random time.'; end if;
  v := (m ->> 'visit')::integer;
  if v >= 1 and not exists (select 1 from farm_claims k where k.owner = me and k.what = 'berry:' || (v - 1)) then pick := v - 1;
  elsif not exists (select 1 from farm_claims k where k.owner = me and k.what = 'berry:' || v) then pick := v;
  else raise exception 'You''ve had this visit''s travel berry seed: the merchant brings another next time.';
  end if;
  price := (select b.worth from farm_trip_bags b where b.level = f.level and b.length = 'day');
  perform farm_pay(me, 'gold', -price, 'The merchant: a travel berry seed', req);
  insert into farm_claims (owner, what, at) values (me, 'berry:' || pick, farm_now()) on conflict do nothing;
  perform farm_give(me, 'seed.fruit.travel_berry', 1);
  perform farm_mark_day(me);
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('bought', jsonb_build_object('seed', 'fruit.travel_berry', 'price', price, 'waited', pick < v)));
end $$;
revoke execute on function farm_merchant_berry(text) from public, anon;
grant execute on function farm_merchant_berry(text) to authenticated;

-- Update 44: Sunrise World, the Farm: rare seeds, golden crops, the crop book, collections (docs/design/GARDEN_FARM_PRD.md,
-- "The contract: stage 4c")
--
-- A rare seed a week (each gems day's gift, waiting 4 weeks), of a crop you know by turn; its crop grows shimmering, only
-- its owner picks it, its fruit sells ×2; golden 1 in 100 (rolled when planted, shown once ripe) and every 20th rare crop
-- without one: 2 golden beans; from level 40 a golden bean a week. Collections (claimed once) and every find kept for the
-- crop book. Nothing here is sold or bought with gems. Run it after update 43. Safe to run more than once. After running an
-- earlier farm update (38 to 43) again, run this one again (it copies 40's, 41's and 42's functions).

-- ----- Collections: the numbers model's rows (read by everyone) -----
create table if not exists farm_collections (
  n smallint primary key,
  name text not null,
  needs text not null, -- (crop ids, or find:<luck>, find:rare; comma between)
  gems integer not null default 0,
  bags integer not null default 0,
  beans integer not null default 0
);
alter table farm_collections enable row level security;
drop policy if exists "the collections" on farm_collections;
create policy "the collections" on farm_collections for select to authenticated using (true);
revoke insert, update, delete, truncate, references, trigger on farm_collections from authenticated, anon;
-- (the numbers model's rows for update 44: node tools/farm-economy.mjs --sql44; don't edit by hand)
insert into farm_collections (n, name, needs, gems, bags, beans) values
  (1, 'First crops', 'veg.radish,veg.potato,veg.carrot,veg.cress,flower.sunflower', 0, 3, 0),
  (2, 'Kitchen garden', 'veg.cabbage,veg.lettuce,fruit.tomato,veg.spring_onion,veg.onion,veg.garlic', 20, 0, 0),
  (3, 'Berries', 'fruit.strawberry,fruit.blueberry,fruit.raspberry,fruit.grape', 0, 0, 1),
  (4, 'Flowers', 'flower.tulip,flower.sunflower,flower.rose,flower.lily', 20, 0, 0),
  (5, 'Big fruit', 'veg.pumpkin,fruit.watermelon,veg.squash,fruit.melon', 0, 0, 1),
  (6, 'Fields', 'veg.corn,veg.wheat,veg.sugar_cane', 0, 3, 0),
  (7, 'Lucky finds', 'find:plump,find:glowing,find:bountiful,find:abundant', 0, 0, 1),
  (8, 'A rare harvest', 'find:rare', 10, 0, 0)
on conflict (n) do update set name = excluded.name, needs = excluded.needs, gems = excluded.gems, bags = excluded.bags, beans = excluded.beans;
-- (end of the numbers model's rows for update 44)

-- ----- A plot's rare crop (and its golden roll, hidden till ripe); a farm's count to the promise; rare seeds from today -----
alter table farm_plots add column if not exists rare boolean not null default false;
alter table farm_plots add column if not exists golden boolean not null default false;
alter table farm_farms add column if not exists rare_since_golden integer not null default 0;
-- (rare seeds from the day this update first runs: none back-dated; farms made later count from their own first day;
-- running it again changes nothing)
do $$ begin
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'farm_farms' and column_name = 'rare_from') then
    alter table farm_farms add column rare_from date;
    update farm_farms set rare_from = farm_day();
  end if;
end $$;
-- (a rare seed dug before it sprouts keeps its golden roll for the next rare one planted: digging never re-rolls it)
alter table farm_farms add column if not exists rare_held boolean;
-- (rare harvests since the last golden one: the count the crop book shows (never the roll's own count: that would tell)
alter table farm_farms add column if not exists rare_harvests_since integer not null default 0;

-- ----- Helpers (not called by the page) -----
create or replace function farm_golden_roll() returns double precision language sql volatile set search_path = public as $$ select random() $$;
revoke execute on function farm_golden_roll() from public, anon, authenticated;

-- (the week's rare crop: the crops of a day or longer that crop once, open at the level, by level then their order, the day's
-- week number round them; grow.js rareCropOf the same)
create or replace function farm_rare_crop(d date, lv integer) returns text
language sql stable set search_path = public as $$
  with l as (select id, (row_number() over (order by level, sort) - 1)::integer as i, (count(*) over ())::integer as n from farm_crops
             where for_sale and harvests = 1 and level <= lv and rhythm in ('day', 'day2', 'day3', 'week'))
  select id from l where i = (farm_day_number(d) / 7) % n
$$;
revoke execute on function farm_rare_crop(date, integer) from public, anon, authenticated;

-- (a gems day's rare seed opened: the week's crop at your level now; from level 40 a golden bean with it)
create or replace function farm_open_rare(me uuid, d date, lv integer) returns void
language plpgsql security definer set search_path = public as $$
begin
  insert into farm_claims (owner, what, at) values (me, 'rare:' || to_char(d, 'YYYY-MM-DD'), farm_now()) on conflict do nothing;
  if not found then return; end if;
  perform farm_give(me, 'seed.' || farm_rare_crop(d, lv) || '~rare', 1);
  if lv >= 40 then perform farm_give(me, 'bean.golden', 1); end if;
end $$;
revoke execute on function farm_open_rare(uuid, date, integer) from public, anon, authenticated;

-- (a collection's needs met: each crop harvested once (farm_totals' kind:), each find found on any crop)
create or replace function farm_collection_done(me uuid, c farm_collections) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(bool_and(case when x like 'find:%' then exists (select 1 from farm_found f where f.owner = me and f.what = substr(x, 6))
    else coalesce((select t.n from farm_totals t where t.owner = me and t.what = 'kind:' || x), 0) > 0 end), false)
  from unnest(string_to_array(c.needs, ',')) x
$$;
revoke execute on function farm_collection_done(uuid, farm_collections) from public, anon, authenticated;
create or replace function farm_ready_collections(me uuid) returns integer[]
language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(c.n::integer order by c.n), '{}') from farm_collections c
  where farm_collection_done(me, c) and not exists (select 1 from farm_claims k where k.owner = me and k.what = 'collection:' || c.n)
$$;
revoke execute on function farm_ready_collections(uuid) from public, anon, authenticated;

-- ----- The crop book's call: your finds, your harvests by crop, the count to the promise, the collections -----
create or replace function farm_finds() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  select * into f from farm_farms where owner = me;
  if not found then raise exception 'Open your own farm first.'; end if;
  return jsonb_build_object(
    'found', coalesce((select jsonb_agg(jsonb_build_object('crop', x.crop, 'what', x.what, 'n', x.n, 'first_at', x.first_at) order by x.first_at)
      from farm_found x where x.owner = me), '[]'),
    'harvested', coalesce((select jsonb_object_agg(substr(t.what, 6), t.n) from farm_totals t where t.owner = me and t.what like 'kind:%'), '{}'),
    'since_golden', f.rare_harvests_since, -- (rare harvests since the last golden: never the hidden roll's count)
    'claimed', coalesce((select jsonb_agg(substr(k.what, 12)::integer order by k.what) from farm_claims k where k.owner = me and k.what like 'collection:%'), '[]'),
    'ready', to_jsonb(farm_ready_collections(me)));
end $$;
revoke execute on function farm_finds() from public, anon;
grant execute on function farm_finds() to authenticated;

-- ----- A plot as the page sees it: update 42's, and its rare crop, golden once ripe -----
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
    if p.problems[i] <= prog + 1e-9 then
      come := come || jsonb_build_array(jsonb_build_object('n', i - 1, 'at', p.problems[i],
        'kind', (array['dry', 'weeds', 'bugs'])[p.kinds[i] + 1], 'fixed', (p.fixed & (1 << (i - 1))) <> 0));
    end if;
  end loop;
  return jsonb_build_object('plot', p.plot, 'crop', p.crop, 'cycle', p.cycle, 'started', p.started, 'skip', p.skip,
    'fed', p.fed, 'problems', come, 'tier', p.tier, 'start_tier', p.start_tier, 'fast', p.fast,
    'rare', p.rare, 'golden', p.rare and p.golden and prog >= 1); -- (golden: rolled when planted, shown once ripe)
end $$;
revoke execute on function farm_plot_json(farm_plots, timestamptz) from public, anon, authenticated;

-- ----- A friend's ripe crop they could pick: update 40's, never a rare one -----
create or replace function farm_plot_pickable(me uuid, p farm_plots, at timestamptz) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare c farm_crops;
begin
  if p.crop is null or p.rare then return false; end if; -- (stage 4c: a rare crop is its owner's own)
  select * into c from farm_crops where id = p.crop;
  if farm_progress(p, c, at) < 1 then return false; end if;
  if exists (select 1 from farm_picks k where k.owner = p.owner and k.plot = p.plot and k.started = p.started and k.friend = me) then return false; end if;
  if (select count(*) from farm_picks k where k.owner = p.owner and k.plot = p.plot and k.started = p.started) >= 3 then return false; end if;
  return farm_pick_of(farm_base(p, c), p.picked) > 0;
end $$;
revoke execute on function farm_plot_pickable(uuid, farm_plots, timestamptz) from public, anon, authenticated;

-- ----- Acting on your plots: update 42's, with rare seeds and golden crops -----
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
  fast_used integer;
  ahead double precision;
  plant_rare boolean := false; -- (stage 4c: a rare seed planted)
  gold_now boolean := false;
  ready0 integer[]; -- (the collections ready to claim before a harvest)
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  answered := farm_answered(me, req);
  if answered is not null then return answered; end if;
  if what is null or what not in ('plant', 'tend', 'harvest', 'dig', 'feed', 'feed_fast') then raise exception 'The farm can''t do that.'; end if;
  if plot_list is null or cardinality(plot_list) = 0 or cardinality(plot_list) > 24 then raise exception 'Choose 1 to 24 plots.'; end if;
  -- (fast fertiliser: one crop at a time, never a row of them by dragging)
  if what = 'feed_fast' and cardinality(plot_list) > 1 then raise exception 'Fast fertiliser goes on one crop at a time.'; end if;
  fast_used := coalesce((select k.n from farm_counts k where k.owner = me and k.day = today and k.what = 'feed_fast'), 0);
  if what = 'plant' then
    -- (stage 4c: crop_id can be a rare seed's (veg.potato~rare); a rare seed only of a crop that crops once)
    select * into pick from farm_crops where id = split_part(coalesce(crop_id, ''), '~', 1);
    if not found or (crop_id like '%~%' and crop_id <> pick.id || '~rare') then raise exception 'There are no seeds like that.'; end if;
    plant_rare := crop_id = pick.id || '~rare';
    if plant_rare and pick.harvests > 1 then raise exception 'Rare seeds are for crops that crop once.'; end if;
  end if;
  if what = 'harvest' then ready0 := farm_ready_collections(me); end if;
  tend_used := case when f.tend_day = today then f.tend_xp else 0 end;
  for pl in select x from unnest(plot_list) with ordinality u(x, o) group by x order by min(o) loop
    select * into p from farm_plots where owner = me and plot = pl for update;
    if not found then
      skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', case when pl between 0 and 23 then 'not yours yet' else 'no such plot' end));
      continue;
    end if;
    if what = 'plant' then
      if p.crop is not null then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'already planted')); continue; end if;
      if not pick.for_sale or pick.level > f.level then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'not open to you yet')); continue; end if;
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
        problems = p.problems, kinds = p.kinds, fixed = 0, tricks = 0, picked = 0, start_tier = p.start_tier, fast = false,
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
      give := least(nt, greatest(30 - tend_used, 0));
      gained := gained + give;
      tend_used := tend_used + give;
      perform farm_count(me, 'tend', nt, today);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'fixed', n));
    elsif what = 'harvest' then
      if prog < 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'not ripe yet')); continue; end if;
      -- (one sum (stage 4a): the fruit × the soil, rounded, after care (farm_base, as a pick's), less what friends picked)
      n := farm_base(p, c);
      kept := greatest(0, n - p.picked);
      -- (luck: one roll a crop of half an hour or more, each chance × the soil's luck; picks are never lucky)
      lucky := false;
      if c.grow >= 1800 then
        roll := farm_luck_roll();
        for luck in select * from farm_mutations order by sort loop
          if roll < luck.chance * coalesce(t.luck, 1) then lucky := true; exit; end if;
          roll := roll - luck.chance * coalesce(t.luck, 1);
        end loop;
      end if;
      if not lucky then luck := null; end if;
      got_item := c.id || case when p.rare then '~rare' else '' end; -- (stage 4c: a rare crop's fruit)
      if luck.kind is not null then
        kept := kept * luck.qty; -- (Bountiful, Abundant: ×2, ×3 the fruit kept)
        if luck.price > 1 then got_item := got_item || '~' || luck.kind; end if; -- (Plump, Glowing: their own fruit)
        insert into farm_found (owner, crop, what, first_at, n) values (me, c.id, luck.kind, at, 1)
          on conflict on constraint farm_found_pkey do update set n = farm_found.n + 1;
      end if;
      if kept > 0 then perform farm_give(me, got_item, kept); end if;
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
      got_xp := round(c.xp * coalesce(t.xp, 1), 2);
      gained := gained + got_xp;
      perform farm_count(me, 'harvest', 1, today);
      perform farm_count(me, 'kind:' || c.id, 1, null);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'fruit', kept, 'picked', p.picked,
        'lost', round(c.fruit * coalesce(t.crop, 1))::integer - n, 'xp', got_xp, 'luck', luck.kind, 'item', got_item,
        'rare', p.rare, 'golden', p.rare and p.golden, 'beans', case when p.rare and p.golden then 2 else 0 end));
      if p.cycle + 1 < c.harvests then
        p := farm_start(p, c, p.cycle + 1);
        update farm_plots set cycle = p.cycle, started = p.started, skip = 0, fed = 0, problems = p.problems, kinds = p.kinds, fixed = 0, tricks = 0, picked = 0,
          start_tier = p.start_tier, fast = false, rare = false, golden = false where owner = me and plot = pl;
      else
        update farm_plots set crop = null, cycle = 0, started = null, planted_day = null, skip = 0, fed = 0, problems = '{}', kinds = '{}', fixed = 0, tricks = 0, picked = 0,
          fast = false, rare = false, golden = false where owner = me and plot = pl;
      end if;
    elsif what = 'dig' then
      -- (before it sprouts (the seed stage of its first crop): the seed back, and the day's planted count back)
      if p.cycle = 0 and prog < stage_at[2] then
        -- (stage 4c: a rare seed comes back rare; its golden roll undone (the promise kept: a golden one's count back to 19))
        perform farm_give(me, 'seed.' || c.id || case when p.rare then '~rare' else '' end, 1);
        if p.rare then update farm_farms set rare_held = p.golden where owner = me; end if; -- (its roll kept for the next)
        perform farm_count(me, 'plant', -1, p.planted_day);
        done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'seed', true));
      else
        done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'seed', false));
      end if;
      update farm_plots set crop = null, cycle = 0, started = null, planted_day = null, skip = 0, fed = 0, problems = '{}', kinds = '{}', fixed = 0, tricks = 0, picked = 0,
        fast = false, rare = false, golden = false where owner = me and plot = pl;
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
      -- in the time it skips are fixed with it (no XP: a bag never costs fruit to problems unseen); 3 a day; not on a crop
      -- with under half an hour left)
      if prog >= 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'ripe already')); continue; end if;
      if (1 - prog) * span < 1800 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nearly ripe')); continue; end if;
      if fast_used >= 3 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'three today')); continue; end if;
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
      fast_used := fast_used + 1;
      perform farm_count(me, 'feed_fast', 1, today);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'skip', add, 'fixed', n, 'left_today', 3 - fast_used));
    end if;
  end loop;
  if what = 'tend' then update farm_farms set tend_day = today, tend_xp = tend_used where owner = me; end if;
  -- (who picked or tricked a crop that's gone (harvested, dug): no longer needed)
  if what in ('harvest', 'dig') then
    delete from farm_picks k where k.owner = me
      and not exists (select 1 from farm_plots q where q.owner = me and q.plot = k.plot and q.started = k.started);
    delete from farm_tricked k where k.owner = me
      and not exists (select 1 from farm_plots q where q.owner = me and q.plot = k.plot and q.started = k.started);
  end if;
  reached := farm_add_xp(me, gained, req);
  -- (stage 4c: the collections this harvest made ready to claim: said on its card)
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('done', done, 'skipped', skipped, 'levels', reached,
    'completed', case when what = 'harvest' then to_jsonb(array(select x from unnest(farm_ready_collections(me)) x where not x = any(ready0))) else '[]'::jsonb end));
end $$;
revoke execute on function farm_act(integer[], text, text, text) from public, anon;
grant execute on function farm_act(integer[], text, text, text) to authenticated;

-- ----- Picking a friend's crops: update 40's, never a rare one -----
create or replace function farm_pick(friend_id uuid, plot_list integer[], req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  at timestamptz := farm_now();
  today date := farm_day();
  answered jsonb;
  theirs farm_settings;
  p farm_plots;
  c farm_crops;
  pl integer;
  n integer;
  worth bigint;
  chance double precision := 0;
  fine bigint;
  done jsonb := '[]';
  skipped jsonb := '[]';
  caught jsonb := '[]';
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  perform farm_friend_ok(me, friend_id);
  if not exists (select 1 from farm_farms where owner = me) then raise exception 'Open your own farm first.'; end if;
  perform 1 from farm_farms where owner in (me, friend_id) order by owner for update;
  answered := farm_answered(me, req);
  if answered is not null then return answered; end if;
  if plot_list is null or cardinality(plot_list) = 0 or cardinality(plot_list) > 24 then raise exception 'Choose 1 to 24 plots.'; end if;
  if not farm_real_friends(me, friend_id) then
    raise exception 'You can pick on a friend''s farm once you''ve been friends a day and you''ve both played your farms.';
  end if;
  theirs := farm_settings_of(friend_id);
  if farm_dog_guards(friend_id) then chance := (array[0, 0.1, 0.3, 0.5])[theirs.dog + 1]; end if;
  for pl in select x from unnest(plot_list) with ordinality u(x, o) group by x order by min(o) loop
    select * into p from farm_plots where owner = friend_id and plot = pl for update;
    if not found or p.crop is null then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nothing growing')); continue; end if;
    select * into c from farm_crops where id = p.crop;
    if farm_progress(p, c, at) < 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'not ripe yet')); continue; end if;
    -- (stage 4c: a rare crop: only its owner picks it (the product owner: "No, rare crops are safe"))
    if p.rare then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'rare')); continue; end if;
    -- (once a crop: picked, or spotted by its guard dog (a pick of nothing), said apart)
    select k.n into n from farm_picks k where k.owner = friend_id and k.plot = pl and k.started = p.started and k.friend = me;
    if found then
      skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', case when n > 0 then 'picked already' else 'spotted' end));
      continue;
    end if;
    if (select count(*) from farm_picks k where k.owner = friend_id and k.plot = pl and k.started = p.started) >= 3 then
      skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'picked 3 times'));
      continue;
    end if;
    n := farm_pick_of(farm_base(p, c), p.picked);
    -- (none to pick: a crop too small ever to pick (a radish's 2, cress's 3: its owner keeps 70%), or friends have picked
    -- all there is)
    if n = 0 then
      skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', case when p.picked = 0 then 'too small to pick' else 'they keep the rest' end));
      continue;
    end if;
    worth := n * c.sell;
    if chance > 0 and farm_roll() < chance then
      insert into farm_picks (owner, plot, started, friend, n, at) values (friend_id, pl, p.started, me, 0, at);
      fine := least(worth / 10, coalesce((select balance from farm_wallet where owner = me and money = 'gold'), 0));
      if fine > 0 then
        perform farm_pay(me, 'gold', -fine, 'Caught by a guard dog', req);
        perform farm_pay(friend_id, 'gold', fine, 'Your guard dog caught a picker', null);
      end if;
      insert into farm_log (owner, who, what, plot, crop, n, at) values (friend_id, me, 'caught', pl, c.id, fine, at);
      caught := caught || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'fine', fine));
    else
      insert into farm_picks (owner, plot, started, friend, n, at) values (friend_id, pl, p.started, me, n, at);
      update farm_plots set picked = picked + n where owner = friend_id and plot = pl;
      perform farm_give(me, c.id, n);
      insert into farm_log (owner, who, what, plot, crop, n, at) values (friend_id, me, 'pick', pl, c.id, n, at);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'n', n));
    end if;
  end loop;
  return farm_answer(me, req, farm_visit_json(me, friend_id) || jsonb_build_object('done', done, 'skipped', skipped, 'caught', caught,
    'me', jsonb_build_object('gold', coalesce((select balance from farm_wallet where owner = me and money = 'gold'), 0),
      'items', coalesce((select jsonb_object_agg(item, count) from farm_items where owner = me and count > 0), '{}'))));
end $$;
revoke execute on function farm_pick(uuid, integer[], text) from public, anon;
grant execute on function farm_pick(uuid, integer[], text) to authenticated;

-- ----- Your farm as the page sees it: update 41's, and the rare seed gifts waiting -----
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
    'picked', coalesce((select jsonb_object_agg(q.plot, q.picked) from farm_plots q where q.owner = me and q.picked > 0), '{}'),
    'invited_by', farm_invited_by(me),
    'welcome', farm_welcome_waiting(me),
    -- (stage 4c: the rare seed gifts waiting (each gems day's, 4 weeks; none from before update 44), their crop at your level)
    'rare_gifts', coalesce((select jsonb_agg(jsonb_build_object('day', d::date, 'crop', farm_rare_crop(d::date, f.level), 'bean', f.level >= 40) order by d)
      from generate_series(greatest(f.made_day, coalesce(f.rare_from, f.made_day), today - 27), today, interval '1 day') d
      where farm_gift_of(d::date) = 'gems' and not exists (select 1 from farm_claims c where c.owner = me and c.what = 'rare:' || to_char(d, 'YYYY-MM-DD'))), '[]'),
    'counts', coalesce((select jsonb_object_agg(day, w) from (select day, jsonb_object_agg(what, n) w from farm_counts
      where owner = me and day >= today - 6 group by day) x), '{}'));
end $$;
revoke execute on function farm_json(uuid) from public, anon, authenticated;

-- ----- Claiming: update 41's, and the rare seed gift, collections -----
create or replace function farm_claim(what text, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  l farm_levels;
  t farm_main_tasks;
  c farm_crops;
  a jsonb;
  d date;
  k integer;
  w text;
  target integer;
  gift text;
  reached jsonb := '[]';
  today date := farm_day();
  mon text; -- (a welcome back's month)
  col farm_collections;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  select * into l from farm_levels where level = f.level;
  if what ~ '^(gift|task):\d{4}-\d\d-\d\d(:[1-3])?$' then
    begin
      d := substring(what from '\d{4}-\d\d-\d\d')::date;
    exception when others then
      raise exception 'That one isn''t waiting any more.';
    end;
    if d > today or d < today - 6 or d < f.made_day then raise exception 'That one isn''t waiting any more.'; end if;
  end if;
  if what ~ '^gift:\d{4}-\d\d-\d\d$' then
    insert into farm_claims (owner, what, at) values (me, what, farm_now()) on conflict do nothing;
    if not found then raise exception 'You''ve opened that gift.'; end if;
    gift := farm_gift_of(d);
    if gift = 'seeds' then
      -- (6 seeds of the newest "once a day" crop open at your level: the potato in stage 2a)
      select * into c from farm_crops where for_sale and rhythm = 'day' and harvests = 1 and level <= f.level
        order by level desc, sort limit 1;
      perform farm_give(me, 'seed.' || c.id, 6);
    elsif gift = 'fertiliser' then
      perform farm_give(me, 'fertiliser', 3);
    elsif gift = 'gold' then
      perform farm_pay(me, 'gold', l.task_gold, 'The day''s gift', req);
    else
      perform farm_pay(me, 'gems', 10, 'The day''s gift', req);
      -- (stage 4c: the gems day's rare seed opened with it, if it's still waiting)
      if d >= coalesce(f.rare_from, f.made_day) and not exists (select 1 from farm_claims k where k.owner = me and k.what = 'rare:' || to_char(d, 'YYYY-MM-DD')) then
        perform farm_open_rare(me, d, f.level);
      end if;
    end if;
  elsif what ~ '^task:\d{4}-\d\d-\d\d:[1-3]$' then
    k := right(what, 1)::integer;
    select x.what, x.target into w, target from farm_tasks_of(d) x where x.n = k;
    if farm_done_since(me, w, d) < target then raise exception 'That task isn''t done yet.'; end if;
    insert into farm_claims (owner, what, at) values (me, what, farm_now()) on conflict do nothing;
    if not found then raise exception 'You''ve had that task''s reward.'; end if;
    perform farm_pay(me, 'gold', l.task_gold, 'A daily task', req);
    reached := farm_add_xp(me, l.task_xp, req);
  elsif what = 'main' then
    select * into t from farm_main_tasks where n = f.main;
    if not found then raise exception 'You''ve done every main task for now.'; end if;
    if farm_main_progress(me, t) < t.target then raise exception 'That task isn''t done yet.'; end if;
    insert into farm_claims (owner, what, at) values (me, 'main:' || t.n, farm_now()) on conflict do nothing;
    update farm_farms set main = main + 1 where owner = me;
    perform farm_pay(me, 'gold', t.gold, 'Main task ' || t.n, req);
    perform farm_pay(me, 'gems', t.gems, 'Main task ' || t.n, req);
    if t.seed is not null and t.seeds > 0 then perform farm_give(me, 'seed.' || t.seed, t.seeds); end if;
    if t.bags > 0 then perform farm_give(me, 'fertiliser', t.bags); end if;
    -- (update 40: a main task's guard dog (main task 21: the first), guarding at once if none is)
    if t.dog > 0 then
      insert into farm_dogs (owner, dog, got_at) values (me, t.dog, farm_now()) on conflict do nothing;
      insert into farm_settings (owner, dog) values (me, t.dog)
        on conflict (owner) do update set dog = case when farm_settings.dog = 0 then excluded.dog else farm_settings.dog end;
    end if;
  elsif what ~ '^rare:\d{4}-\d\d-\d\d$' then
    -- (stage 4c: a gems day's rare seed, waiting 4 weeks; none from before update 44)
    begin
      d := substring(what from '\d{4}-\d\d-\d\d')::date;
    exception when others then
      raise exception 'That one isn''t waiting any more.';
    end;
    if d > today or d < today - 27 or d < greatest(f.made_day, coalesce(f.rare_from, f.made_day)) or farm_gift_of(d) <> 'gems' then
      raise exception 'That one isn''t waiting any more.';
    end if;
    if exists (select 1 from farm_claims k where k.owner = me and k.what = farm_claim.what) then raise exception 'You''ve opened that gift.'; end if;
    perform farm_open_rare(me, d, f.level);
  elsif what ~ '^collection:\d{1,4}$' then
    -- (stage 4c: a collection's reward, once, when its needs are met)
    select * into col from farm_collections where n = substring(what from '\d+')::integer;
    if not found then raise exception 'There''s nothing like that to claim.'; end if;
    if not farm_collection_done(me, col) then raise exception 'That collection isn''t complete yet.'; end if;
    insert into farm_claims (owner, what, at) values (me, what, farm_now()) on conflict do nothing;
    if not found then raise exception 'You''ve had that collection''s reward.'; end if;
    if col.gems > 0 then perform farm_pay(me, 'gems', col.gems, col.name, req); end if;
    if col.bags > 0 then perform farm_give(me, 'fertiliser', col.bags); end if;
    if col.beans > 0 then perform farm_give(me, 'bean.golden', col.beans); end if;
    return farm_answer(me, req, farm_json(me) || jsonb_build_object('levels', reached, 'finds', farm_finds()));
  elsif what = 'welcome' then
    -- (update 41: the welcome back offered this month: 6 of the newest once-a-day seed open to you, a bag of fertiliser)
    mon := farm_welcome_month(me); -- (this month's, or last month's still waiting)
    if mon is null then raise exception 'There''s nothing like that to claim.'; end if;
    insert into farm_claims (owner, what, at) values (me, 'welcome:' || mon, farm_now());
    select * into c from farm_crops where for_sale and rhythm = 'day' and harvests = 1 and level <= f.level
      order by level desc, sort limit 1;
    perform farm_give(me, 'seed.' || c.id, 6);
    perform farm_give(me, 'fertiliser', 1);
  else
    raise exception 'There''s nothing like that to claim.';
  end if;
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('levels', reached));
end $$;
revoke execute on function farm_claim(text, text) from public, anon;
grant execute on function farm_claim(text, text) to authenticated;

-- Update 42: Sunrise World, the Farm: better soil, luck, fast fertiliser (docs/design/GARDEN_FARM_PRD.md, "The contract:
-- stage 4", part 4a)
--
-- Better soil (R17): each plot's soil upgraded one tier at a time, the lowest tier first, then the lowest plot: Rich soil
-- (level 20; ×2 crop), Dark loam, Golden soil, Blue and Purple crystal soil (golden beans for those two); a crop's fruit
-- and XP by its plot's soil at harvest, its growing time by the soil at each crop's start. Luck (R14): one roll at harvest
-- for a crop of half an hour or more: Plump and Glowing fruit (their own items, selling ×2 and ×3), Bountiful and
-- Abundant (×2 and ×3 the fruit); every find kept for the crop book. Fast fertiliser (R13): 5 gems a bag, 4 hours off a
-- growing crop at once, the problems it skips fixed, at most 3 a day. Nothing bought with gems is random or changes a
-- chance. Run it after update 41. Safe to run more than once. After running an earlier update again, run this one again.

-- ----- The soils and the luck: the numbers model's rows (read by everyone, as the crops) -----
create table if not exists farm_tiers (
  tier smallint primary key check (tier between 0 and 5),
  name text not null,
  level integer not null,
  crop numeric not null, -- (×fruit)
  time numeric not null, -- (the growing time's share)
  xp numeric not null,
  luck numeric not null,
  beans integer not null, -- (golden beans a plot)
  price bigint not null -- (farm gold a plot)
);
create table if not exists farm_mutations (
  kind text primary key,
  name text not null,
  words text not null,
  chance numeric not null,
  price integer not null, -- (×its price: Plump, Glowing)
  qty integer not null, -- (×its fruit: Bountiful, Abundant)
  sort integer not null
);
alter table farm_tiers enable row level security;
alter table farm_mutations enable row level security;
drop policy if exists "the soils" on farm_tiers;
create policy "the soils" on farm_tiers for select to authenticated using (true);
drop policy if exists "the luck" on farm_mutations;
create policy "the luck" on farm_mutations for select to authenticated using (true);
revoke insert, update, delete, truncate, references, trigger on farm_tiers, farm_mutations from authenticated, anon;
-- (the numbers model's rows for update 42: node tools/farm-economy.mjs --sql42; don't edit by hand)
insert into farm_tiers (tier, name, level, crop, time, xp, luck, beans, price) values
  (0, 'Ordinary soil', 0, 1, 1, 1, 1, 0, 0),
  (1, 'Rich soil', 20, 2, 1, 1, 1, 0, 750000),
  (2, 'Dark loam', 35, 3, 1, 1.05, 1, 0, 1800000),
  (3, 'Golden soil', 50, 4, 0.97, 1.1, 1.05, 0, 3300000),
  (4, 'Blue crystal soil', 70, 4.5, 0.94, 1.2, 1.15, 1, 4100000),
  (5, 'Purple crystal soil', 90, 5, 0.9, 1.3, 1.25, 2, 6500000)
on conflict (tier) do update set name = excluded.name, level = excluded.level, crop = excluded.crop, time = excluded.time, xp = excluded.xp, luck = excluded.luck, beans = excluded.beans, price = excluded.price;
insert into farm_mutations (kind, name, words, chance, price, qty, sort) values
  ('plump', 'Plump', 'sells for twice as much', 0.03, 2, 1, 1),
  ('glowing', 'Glowing', 'sells for three times as much', 0.01, 3, 1, 2),
  ('bountiful', 'Bountiful', 'Double harvest!', 0.03, 1, 2, 3),
  ('abundant', 'Abundant', 'Triple harvest!', 0.01, 1, 3, 4)
on conflict (kind) do update set name = excluded.name, words = excluded.words, chance = excluded.chance, price = excluded.price, qty = excluded.qty, sort = excluded.sort;
-- (end of the numbers model's rows for update 42)

-- ----- Each plot's soil; the soil its crop started on (its growing time); a fast bag used on it -----
alter table farm_plots add column if not exists tier smallint not null default 0 check (tier between 0 and 5);
alter table farm_plots add column if not exists start_tier smallint not null default 0 check (start_tier between 0 and 5);
alter table farm_plots add column if not exists fast boolean not null default false;

-- ----- Finds: every luck found on a crop (and, 4c, rare and golden crops): the crop book's memory; read by nobody -----
create table if not exists farm_found (
  owner uuid not null references profiles (id) on delete cascade,
  crop text not null,
  what text not null check (what in ('plump', 'glowing', 'bountiful', 'abundant', 'rare', 'golden')),
  first_at timestamptz not null,
  n integer not null default 1,
  primary key (owner, crop, what)
);
alter table farm_found enable row level security;
revoke all on farm_found from authenticated, anon;

-- ----- The items' names (stage 4, settled once: produce <crop>[~rare][~plump|~glowing], seeds seed.<crop>[~rare],
-- fertiliser, fertiliser.fast, bean.golden) and the counts' names (soil, fast fertiliser, gem buys); `not valid` (stage L): rows
-- a later update allows (update 47's weeds and bugs) never stop this update running again -----
alter table farm_items drop constraint if exists farm_items_item_check;
alter table farm_items add constraint farm_items_item_check
  check (item ~ '^((veg|fruit|flower)\.[a-z_]{1,30}(~rare)?(~plump|~glowing)?|seed\.(veg|fruit|flower)\.[a-z_]{1,30}(~rare)?|fertiliser(\.fast)?|bean\.golden)$') not valid;
alter table farm_counts drop constraint if exists farm_counts_what_check;
alter table farm_counts add constraint farm_counts_what_check
  check (what in ('plant', 'harvest', 'sell', 'tend', 'buy', 'exchange', 'feed', 'help', 'soil', 'feed_fast', 'buy_gems')) not valid;
alter table farm_totals drop constraint if exists farm_totals_what_check;
alter table farm_totals add constraint farm_totals_what_check
  check (what ~ '^(plant|harvest|sell|tend|buy|exchange|feed|days|help|soil|feed_fast|buy_gems|kind:(veg|fruit|flower)\.[a-z_]{1,30})$') not valid;

-- ----- Helpers (not called by the page) -----
-- (luck's own dice (the guard dog's is farm_roll): a test can fix it)
create or replace function farm_luck_roll() returns double precision language sql volatile set search_path = public as $$ select random() $$;
revoke execute on function farm_luck_roll() from public, anon, authenticated;

-- (update 39's count, and: better soil, fast fertiliser and gem buys make a played day too)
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
  if n > 0 and d = farm_day() and w in ('plant', 'tend', 'harvest', 'feed', 'buy', 'sell', 'exchange', 'soil', 'feed_fast', 'buy_gems') then
    perform farm_mark_day(me);
  end if;
end $$;
revoke execute on function farm_count(uuid, text, integer, date) from public, anon, authenticated;

-- (how far a crop has grown, 0 to 1: update 38's, its growing time × the soil it started on)
create or replace function farm_progress(p farm_plots, c farm_crops, at timestamptz) returns double precision
language sql stable set search_path = public as $$
  select case when p.crop is null or p.started is null then 0
    else least(1, greatest(0, (extract(epoch from (at - p.started)) + p.skip)
      / ((case when p.cycle > 0 and c.regrow > 0 then c.regrow else c.grow end)
        * coalesce((select k.time from farm_tiers k where k.tier = p.start_tier), 1))::double precision)) end
$$;
revoke execute on function farm_progress(farm_plots, farm_crops, timestamptz) from public, anon, authenticated;

-- (a crop's start: update 38's, and the soil it starts on (its growing time), no fast bag on it yet)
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
  return p;
end $$;
revoke execute on function farm_start(farm_plots, farm_crops, integer) from public, anon, authenticated;

-- (a plot as the page sees it: update 38's, and its soil, the soil its crop started on, a fast bag used on it; your farm's
-- and a friend's view alike)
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
    'fed', p.fed, 'problems', come, 'tier', p.tier, 'start_tier', p.start_tier, 'fast', p.fast);
end $$;
revoke execute on function farm_plot_json(farm_plots, timestamptz) from public, anon, authenticated;

-- (a ripe crop's fruit after care (update 40's), × its soil first, rounded: one sum for the harvest and the picks)
create or replace function farm_base(p farm_plots, c farm_crops) returns integer
language plpgsql stable set search_path = public as $$
declare
  n integer := 0;
  i integer;
  f integer;
begin
  for i in 1 .. coalesce(array_length(p.problems, 1), 0) loop
    if (p.fixed & (1 << (i - 1))) = 0 then n := n + 1; end if;
  end loop;
  f := round(c.fruit * coalesce((select k.crop from farm_tiers k where k.tier = p.tier), 1))::integer;
  return f - round(f * least(25, n * 5) / 100.0)::integer;
end $$;
revoke execute on function farm_base(farm_plots, farm_crops) from public, anon, authenticated;

-- ----- Better soil -----
-- farm_soil(request): the next plot's soil one tier better: the lowest tier first, then the lowest plot (every plot gets
-- Rich soil before any gets Dark loam); its level, farm gold and golden beans checked; a resent request is done once
create or replace function farm_soil(req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  a jsonb;
  p farm_plots;
  t farm_tiers;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  select * into p from farm_plots where owner = me order by tier, plot limit 1 for update;
  if not found then raise exception 'Open your own farm first.'; end if;
  select * into t from farm_tiers where tier = p.tier + 1;
  if not found then raise exception 'Every plot has the best soil already.'; end if;
  if f.level < t.level then raise exception 'You can get % from level %.', t.name, t.level; end if;
  if t.beans > 0 then
    update farm_items set count = count - t.beans where owner = me and item = 'bean.golden' and count >= t.beans;
    if not found then raise exception '% needs % golden bean%.', t.name, t.beans, case when t.beans = 1 then '' else 's' end; end if;
  end if;
  perform farm_pay(me, 'gold', -t.price, t.name, req);
  update farm_plots set tier = t.tier where owner = me and plot = p.plot;
  perform farm_count(me, 'soil', 1, farm_day());
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('soil', jsonb_build_object('plot', p.plot, 'tier', t.tier)));
end $$;
revoke execute on function farm_soil(text) from public, anon;
grant execute on function farm_soil(text) to authenticated;

-- ----- Acting on your plots: update 40's, with the soil, luck and fast fertiliser -----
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
    select * into pick from farm_crops where id = crop_id;
    if not found then raise exception 'There are no seeds like that.'; end if;
  end if;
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
      update farm_items set count = count - 1 where owner = me and item = 'seed.' || pick.id and count >= 1;
      if not found then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'no seeds left')); continue; end if;
      p := farm_start(p, pick, 0);
      p.planted_day := today;
      update farm_plots set crop = p.crop, cycle = p.cycle, started = p.started, planted_day = p.planted_day, skip = 0, fed = 0,
        problems = p.problems, kinds = p.kinds, fixed = 0, tricks = 0, picked = 0, start_tier = p.start_tier, fast = false
        where owner = me and plot = pl;
      perform farm_count(me, 'plant', 1, today);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', pick.id));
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
      got_item := c.id;
      if luck.kind is not null then
        kept := kept * luck.qty; -- (Bountiful, Abundant: ×2, ×3 the fruit kept)
        if luck.price > 1 then got_item := c.id || '~' || luck.kind; end if; -- (Plump, Glowing: their own fruit)
        insert into farm_found (owner, crop, what, first_at, n) values (me, c.id, luck.kind, at, 1)
          on conflict on constraint farm_found_pkey do update set n = farm_found.n + 1;
      end if;
      if kept > 0 then perform farm_give(me, got_item, kept); end if;
      got_xp := round(c.xp * coalesce(t.xp, 1), 2);
      gained := gained + got_xp;
      perform farm_count(me, 'harvest', 1, today);
      perform farm_count(me, 'kind:' || c.id, 1, null);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'fruit', kept, 'picked', p.picked,
        'lost', round(c.fruit * coalesce(t.crop, 1))::integer - n, 'xp', got_xp, 'luck', luck.kind, 'item', got_item));
      if p.cycle + 1 < c.harvests then
        p := farm_start(p, c, p.cycle + 1);
        update farm_plots set cycle = p.cycle, started = p.started, skip = 0, fed = 0, problems = p.problems, kinds = p.kinds, fixed = 0, tricks = 0, picked = 0,
          start_tier = p.start_tier, fast = false where owner = me and plot = pl;
      else
        update farm_plots set crop = null, cycle = 0, started = null, planted_day = null, skip = 0, fed = 0, problems = '{}', kinds = '{}', fixed = 0, tricks = 0, picked = 0,
          fast = false where owner = me and plot = pl;
      end if;
    elsif what = 'dig' then
      -- (before it sprouts (the seed stage of its first crop): the seed back, and the day's planted count back)
      if p.cycle = 0 and prog < stage_at[2] then
        perform farm_give(me, 'seed.' || c.id, 1);
        perform farm_count(me, 'plant', -1, p.planted_day);
        done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'seed', true));
      else
        done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'seed', false));
      end if;
      update farm_plots set crop = null, cycle = 0, started = null, planted_day = null, skip = 0, fed = 0, problems = '{}', kinds = '{}', fixed = 0, tricks = 0, picked = 0,
        fast = false where owner = me and plot = pl;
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
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('done', done, 'skipped', skipped, 'levels', reached));
end $$;
revoke execute on function farm_act(integer[], text, text, text) from public, anon;
grant execute on function farm_act(integer[], text, text, text) to authenticated;

-- ----- The Shop: seeds (update 38's), and fast fertiliser for gems (5 a bag; never random, never a chance) -----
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
  select * into c from farm_crops where id = crop_id;
  if not found or not c.for_sale then raise exception 'Those seeds aren''t for sale.'; end if;
  if c.level > f.level then raise exception 'You can buy % seeds from level %.', c.name, c.level; end if;
  if n is null or n < 1 or n > 99 then raise exception 'Buy 1 to 99 seeds at a time.'; end if;
  perform farm_pay(me, 'gold', -(c.seed * n), 'Seeds', req);
  perform farm_give(me, 'seed.' || c.id, n);
  perform farm_count(me, 'buy', n, farm_day());
  return farm_answer(me, req, farm_json(me));
end $$;
revoke execute on function farm_buy(text, integer, text) from public, anon;
grant execute on function farm_buy(text, integer, text) to authenticated;

-- ----- Selling: update 38's, and lucky fruit (Plump ×2, Glowing ×3; 4c's rare ×2), counted as fruit sold -----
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
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  perform farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  if items is null or jsonb_typeof(items) <> 'object' or items = '{}' then raise exception 'Choose something to sell.'; end if;
  for k, v in select * from jsonb_each(items) loop
    if k !~ '^(veg|fruit|flower)\.[a-z_]{1,30}(~rare)?(~plump|~glowing)?$' then raise exception 'You can''t sell that.'; end if;
    select * into c from farm_crops where id = split_part(k, '~', 1);
    if not found then raise exception 'You can''t sell that.'; end if;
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

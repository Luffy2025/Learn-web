-- Sunrise: events of more than one kind (stage 7g1; docs/design/GARDEN_FARM_PRD.md, "The contract: stage 7g"): no change
-- a player sees. Each kind of event its own row (farm_event_kinds: its token's money and words, the crop its token's farm
-- gold follows at the end, its premium side's rows and price), read wherever Lunar New Year's red lanterns, mandarins,
-- 6 rows and 300 gems were written in; moon lanterns a money of their own (for Mid-Autumn, 7g2); the Event place: another
-- kind on or coming comes first, an ended one with a step to claim its own line; two endings at once each said; a tester
-- trying another event resets the one they were trying. Supabase's GitHub link runs it when main gets it; by hand:
-- after update 84. Safe to run more than once.

-- (update 84 first; stopped before anything changes when it isn't there)
do $$
begin
  if not exists (select 1 from farm_crops where id = 'fruit.dragon_fruit' and name = 'Lunar dragon fruit tree') then
    raise exception 'Run update 84 first (supabase/updates/update-84-lunar-dragon-fruit.sql), then this one.';
  end if;
end $$;

-- ----- Each kind of event (read by signed-in players, as the events' other rows) -----
create table if not exists farm_event_kinds (
  kind text primary key check (kind ~ '^[a-z_]{1,20}$'),
  money text not null unique, -- (a kind's own token: never shared, so its words are its own)
  token_one text not null,
  token_many text not null,
  gold_crop text not null,
  premium_rows integer not null default 6 check (premium_rows > 0),
  premium_gems integer not null default 300 check (premium_gems > 0),
  sort integer not null default 0
);
alter table farm_event_kinds enable row level security;
drop policy if exists "the events' rows" on farm_event_kinds;
create policy "the events' rows" on farm_event_kinds for select to authenticated using (true);
revoke insert, update, delete, truncate, references, trigger on farm_event_kinds from authenticated, anon;
grant select on farm_event_kinds to authenticated;
-- (the numbers model's rows for update 85: node tools/farm-economy.mjs --sql85; don't edit by hand)
insert into farm_event_kinds (kind, money, token_one, token_many, gold_crop, premium_rows, premium_gems, sort) values
  ('lunar', 'red_lanterns', 'red lantern', 'red lanterns', 'fruit.mandarin', 6, 300, 1)
on conflict (kind) do update set money = excluded.money, token_one = excluded.token_one, token_many = excluded.token_many, gold_crop = excluded.gold_crop, premium_rows = excluded.premium_rows, premium_gems = excluded.premium_gems, sort = excluded.sort;
-- (end of the numbers model's rows for update 85)

-- ----- Moon lanterns: a money of their own (Mid-Autumn's token, from 7g2) -----
alter table farm_wallet drop constraint if exists farm_wallet_money_check;
alter table farm_wallet add constraint farm_wallet_money_check check (money in ('gold', 'gems', 'acorns', 'red_lanterns', 'moon_lanterns')) not valid;
alter table farm_ledger drop constraint if exists farm_ledger_money_check;
alter table farm_ledger add constraint farm_ledger_money_check check (money in ('gold', 'gems', 'acorns', 'red_lanterns', 'moon_lanterns')) not valid;

-- ----- A kind's token: its farm gold after the end (a quarter of its crop's sale at your level), its words -----
create or replace function farm_event_token_gold(k text, lvl integer) returns bigint
language sql stable security definer set search_path = public as $$
  select coalesce((select round(ep.sell / 4.0)::bigint from farm_event_prices ep where ep.level = lvl
    and ep.crop = coalesce((select x.gold_crop from farm_event_kinds x where x.kind = k), 'fruit.mandarin')), 200)
$$;
revoke execute on function farm_event_token_gold(text, integer) from public, anon, authenticated;
create or replace function farm_event_token_title(m text) returns text
language sql stable security definer set search_path = public as $$
  select coalesce((select upper(left(x.token_many, 1)) || substr(x.token_many, 2) from farm_event_kinds x where x.money = m), 'Red lanterns')
$$;
revoke execute on function farm_event_token_title(text) from public, anon, authenticated;

-- ----- An event reset on your farm (a tester's): its premium side's gems back, its red lanterns (its kind's token),
-- steps, end and dates gone; things kept -----
create or replace function farm_event_reset(me uuid, event_id text, req text) returns void
language plpgsql security definer set search_path = public as $$
declare
  e farm_events;
  km text;
  held bigint;
begin
  select x.* into e from farm_events x where x.id = event_id;
  if e.id is null then return; end if;
  km := coalesce((select k.money from farm_event_kinds k where k.kind = e.kind), 'red_lanterns');
  delete from farm_claims c where c.owner = me and c.what = 'event_premium:' || e.id;
  if found then perform farm_pay(me, 'gems', coalesce((select k.premium_gems from farm_event_kinds k where k.kind = e.kind), 300), 'The premium side back (a tester''s reset)', req); end if;
  delete from farm_totals t where t.owner = me and t.what = 'event:' || e.id;
  delete from farm_claims c where c.owner = me and (c.what like 'event:' || e.id || ':%' or c.what = 'event_end:' || e.id);
  held := coalesce((select w.balance from farm_wallet w where w.owner = me and w.money = km), 0);
  if held > 0 then perform farm_pay(me, km, -held, 'Reset by a tester', req); end if; -- (money only through the ledger)
  delete from farm_event_overrides o where o.owner = me;
end $$;
revoke execute on function farm_event_reset(uuid, text, text) from public, anon, authenticated;

-- ----- Planting, tending, harvesting: a copy of the latest farm_act, each kind's token in its own money -----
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
  ev farm_events; -- (update 76: an event crop's event, while it's on)
  lan integer;
  lan_all integer := 0;
  lan_by jsonb := '{}'; -- (update 85: each kind's token, its own money)
  late_by jsonb := '{}';
  km text;
  tok record;
  late_gold bigint := 0;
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
      if (not pick.for_sale and coalesce(pick.special, '') not in ('precious', 'giant', 'plant', 'feed', 'guard', 'travel', 'trip', 'event')) or pick.level > f.level then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'not open to you yet')); continue; end if;
      -- (update 76: an event's crop planted only while its event is on)
      if pick.special = 'event' and farm_event_current(me, pick.event) is null then
        skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'the event is over'));
        continue;
      end if;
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
      -- (update 76: an event crop's red lanterns, fixed a harvest (never by luck), counted toward its steps while it's on;
      -- after it, their worth in farm gold)
      lan := 0;
      if c.special = 'event' then
        ev := farm_event_current(me, c.event);
        km := coalesce((select k.money from farm_event_kinds k where k.kind = c.event), 'red_lanterns');
        if ev.id is not null then
          lan := c.lanterns;
          lan_all := lan_all + lan;
          lan_by := jsonb_set(lan_by, array[km], to_jsonb(coalesce((lan_by ->> km)::bigint, 0) + lan));
          perform farm_count(me, 'event:' || ev.id, lan, null);
        else
          late_gold := late_gold + c.lanterns * farm_event_token_gold(c.event, f.level);
          late_by := jsonb_set(late_by, array[km], to_jsonb(coalesce((late_by ->> km)::bigint, 0) + c.lanterns * farm_event_token_gold(c.event, f.level)));
        end if;
      end if;
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'fruit', kept, 'picked', p.picked, 'lanterns', lan,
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
      if c.special = 'event' then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'event')); continue; end if; -- (update 76: nothing bought with gems speeds red lanterns)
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
  -- (update 85: each kind's token in its own money, a line each; after its event, its worth in farm gold)
  for tok in select x.key, x.value from jsonb_each_text(lan_by) x loop
    perform farm_pay(me, tok.key, tok.value::bigint, farm_event_token_title(tok.key) || ' from your crops', req);
  end loop;
  for tok in select x.key, x.value from jsonb_each_text(late_by) x loop
    perform farm_pay(me, 'gold', tok.value::bigint, farm_event_token_title(tok.key) || ' after the event', req);
  end loop;
  reached := farm_add_xp(me, gained, req);
  -- (stage 4c: the collections this harvest made ready to claim: said on its card)
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('done', done, 'skipped', skipped, 'levels', reached,
    'completed', case when what = 'harvest' then to_jsonb(array(select x from unnest(farm_ready_collections(me)) x where not x = any(ready0))) else '[]'::jsonb end));
end $$;
revoke execute on function farm_act(integer[], text, text, text) from public, anon;
grant execute on function farm_act(integer[], text, text, text) to authenticated;

-- ----- An event's end settled: a copy of 76's farm_event_settle, each kind's token and its ending on its own -----
create or replace function farm_event_settle(me uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  e farm_events;
  lvl integer := coalesce((select f.level from farm_farms f where f.owner = me), 1);
  held bigint;
  seeds jsonb := '[]';
  gold bigint := 0;
  sgold bigint := 0;
  r record;
  said jsonb := null;
  all_held bigint := 0;
  all_gold bigint := 0;
  all_sgold bigint := 0;
  all_seeds jsonb := '[]';
  km text;
  acc jsonb := '{}'; -- (update 85: each kind's ending on its own)
  o jsonb;
  last_kind text;
begin
  for e in select x.* from farm_events x where farm_event_last(me, x) < farm_day()
      -- (an event you took part in; seeds still held go with the newest ended event of their kind)
      and (exists (select 1 from farm_totals t where t.owner = me and t.what = 'event:' || x.id and t.n > 0)
        or (exists (select 1 from farm_items i join farm_crops c on 'seed.' || c.id = i.item where i.owner = me and c.event = x.kind and i.count > 0)
          and x.id = (select y.id from farm_events y where y.kind = x.kind and farm_event_last(me, y) < farm_day() order by y.first_day desc limit 1)))
      -- (not while the next of its kind is on: its red lanterns and seeds carry into it, all settled at its end, together)
      and farm_event_current(me, x.kind) is null
      order by x.first_day loop
    insert into farm_claims (owner, what, at) values (me, 'event_end:' || e.id, farm_now()) on conflict do nothing;
    if not found then continue; end if;
    gold := 0;
    sgold := 0;
    seeds := '[]';
    km := coalesce((select k.money from farm_event_kinds k where k.kind = e.kind), 'red_lanterns');
    held := coalesce((select w.balance from farm_wallet w where w.owner = me and w.money = km), 0);
    if held > 0 then
      perform farm_pay(me, km, -held, farm_event_token_title(km) || ' into farm gold', null);
      gold := held * farm_event_token_gold(e.kind, lvl);
      perform farm_pay(me, 'gold', gold, farm_event_token_title(km) || ' after ' || e.name, null);
    end if;
    for r in select i.item, i.count, i.paid, c.id as crop, c.name from farm_items i join farm_crops c on 'seed.' || c.id = i.item where i.owner = me and c.event = e.kind and i.count > 0 loop
      perform farm_give(me, r.item, -r.count);
      sgold := sgold + r.count * least(coalesce(r.paid, (select ep.seed from farm_event_prices ep where ep.crop = r.crop and ep.level = lvl), 0), coalesce((select ep.seed from farm_event_prices ep where ep.crop = r.crop and ep.level = lvl), 0));
      seeds := seeds || jsonb_build_array(jsonb_build_object('crop', r.crop, 'n', r.count));
    end loop;
    if sgold > 0 then perform farm_pay(me, 'gold', sgold, 'Seeds after ' || e.name, null); end if;
    o := coalesce(acc -> e.kind, jsonb_build_object('lanterns', 0, 'gold', 0, 'seeds', '[]'::jsonb, 'seed_gold', 0));
    acc := jsonb_set(acc, array[e.kind], jsonb_build_object('id', e.id, 'name', e.name, 'kind', e.kind,
      'token_many', coalesce((select k.token_many from farm_event_kinds k where k.kind = e.kind), 'red lanterns'),
      'token_one', coalesce((select k.token_one from farm_event_kinds k where k.kind = e.kind), 'red lantern'),
      'lanterns', (o ->> 'lanterns')::bigint + held, 'gold', (o ->> 'gold')::bigint + gold, 'seeds', (o -> 'seeds') || seeds,
      'seed_gold', (o ->> 'seed_gold')::bigint + sgold));
    last_kind := e.kind;
  end loop;
  if last_kind is null then return null; end if;
  -- (the newest ending first, as before; another kind's in `more`, each said on its own)
  return (acc -> last_kind) || jsonb_build_object('more', coalesce((select jsonb_agg(x.value) from jsonb_each(acc) x where x.key <> last_kind), '[]'));
end $$;
revoke execute on function farm_event_settle(uuid) from public, anon, authenticated;

-- ----- The Event place's part: a copy of 83's farm_event_json, its kind's token and price, another kind first -----
create or replace function farm_event_json(me uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  e farm_events;
  ev_wait farm_events; -- (update 85: an ended one with a step to claim)
  ev_come farm_events; -- (and one coming)
  ev_other farm_events; -- (another kind's ended one, a step to claim: its line)
  state text;
  lvl integer := coalesce((select f.level from farm_farms f where f.owner = me), 1);
begin
  e := farm_event_current(me, null);
  if e.id is not null then state := 'on';
  else
    -- (a step still to claim comes before the next one coming: a step reached stays yours to claim (the stage review))
    select x.* into ev_wait from farm_events x where farm_event_last(me, x) < farm_day()
      and farm_event_waiting(me, x) -- (update 78: a premium reward waiting too)
      order by x.first_day desc limit 1;
    select x.* into ev_come from farm_events x where x.first_day > farm_day() and x.first_day <= farm_day() + 14
      and not exists (select 1 from farm_event_overrides o where o.owner = me and o.event = x.id) order by x.first_day limit 1;
    -- (one of the coming one's kind with a step to claim comes first among the waiting: its step still waits before it)
    if ev_come.id is not null and exists (select 1 from farm_events x where x.kind = ev_come.kind and farm_event_last(me, x) < farm_day() and farm_event_waiting(me, x)) then
      select x.* into ev_wait from farm_events x where x.kind = ev_come.kind and farm_event_last(me, x) < farm_day() and farm_event_waiting(me, x) order by x.first_day desc limit 1;
    end if;
    -- (update 85: another kind coming comes first; one of the same kind waits behind the step still to claim, as before)
    if ev_wait.id is not null and (ev_come.id is null or ev_come.kind = ev_wait.kind) then e := ev_wait; state := 'ended';
    elsif ev_come.id is not null then e := ev_come; state := 'coming';
    end if;
  end if;
  if e.id is null then return null; end if;
  select x.* into ev_other from farm_events x where x.kind <> e.kind and farm_event_last(me, x) < farm_day() and farm_event_waiting(me, x) order by x.first_day desc limit 1;
  return jsonb_build_object('id', e.id, 'kind', e.kind, 'name', e.name, 'year', e.year,
    -- (update 83: the year's animal and its lantern for Build (had or not); the earlier years' lanterns you haven't, for
    -- the stall, the newest first)
    'animal', e.animal, 'thing', e.thing,
    'thing_had', e.thing is not null and exists (select 1 from earned x where x.user_id = me and x.item = e.thing),
    'lanterns_left', coalesce((select jsonb_agg(jsonb_build_object('id', y.id, 'year', y.year, 'animal', y.animal, 'thing', y.thing) order by y.year desc)
      from farm_events y where y.kind = e.kind and y.year < e.year and y.thing is not null
      and not exists (select 1 from earned x where x.user_id = me and x.item = y.thing)), '[]'),
    'first_day', coalesce((select o.first_day from farm_event_overrides o where o.owner = me and o.event = e.id), e.first_day),
    'last_day', farm_event_last(me, e), 'level', e.level, 'state', state, 'open', lvl >= e.level,
    'earned', coalesce((select t.n from farm_totals t where t.owner = me and t.what = 'event:' || e.id), 0),
    'held', coalesce((select w.balance from farm_wallet w where w.owner = me and w.money = coalesce((select k.money from farm_event_kinds k where k.kind = e.kind), 'red_lanterns')), 0),
    -- (update 85: its kind's token, in words; its premium side's price; another kind's step still to claim)
    'token_one', coalesce((select k.token_one from farm_event_kinds k where k.kind = e.kind), 'red lantern'),
    'token_many', coalesce((select k.token_many from farm_event_kinds k where k.kind = e.kind), 'red lanterns'),
    'premium_gems', coalesce((select k.premium_gems from farm_event_kinds k where k.kind = e.kind), 300),
    'waiting_other', case when ev_other.id is not null then jsonb_build_object('id', ev_other.id, 'name', ev_other.name, 'year', ev_other.year) end,
    'claimed', coalesce((select jsonb_agg(s.step order by s.step) from farm_event_steps s where s.kind = e.kind
      and exists (select 1 from farm_claims c where c.owner = me and c.what = 'event:' || e.id || ':' || s.step)), '[]'),
    'bought', coalesce((select jsonb_agg(w.ware order by w.sort) from farm_event_wares w where w.kind = e.kind and w.once
      and exists (select 1 from earned x where x.user_id = me and x.item = w.item)), '[]'),
    -- (update 78: the premium side: bought this event; its steps claimed; what you have of it already; ready for
    -- players (every row there); how many you'd get new; the plants and coats unlocked for good)
    'premium', exists (select 1 from farm_claims c where c.owner = me and c.what = 'event_premium:' || e.id),
    'premium_claimed', coalesce((select jsonb_agg(distinct p.step) from farm_event_premium_steps p where p.kind = e.kind
      and exists (select 1 from farm_claims c where c.owner = me and c.what = 'event:' || e.id || ':' || p.step || ':p')), '[]'),
    'premium_had', coalesce((select jsonb_agg(p.item order by p.sort) from farm_event_premium_steps p where p.kind = e.kind and farm_event_premium_had(me, p)), '[]'),
    'premium_ready', (select count(*) from farm_event_premium_steps p where p.kind = e.kind) >= coalesce((select k.premium_rows from farm_event_kinds k where k.kind = e.kind), 6) or exists (select 1 from farm_testers t where t.user_id = me),
    'premium_new', (select count(*) from farm_event_premium_steps p where p.kind = e.kind and not farm_event_premium_had(me, p)),
    'premium_waiting', coalesce((select jsonb_agg(distinct p.step) from farm_event_premium_steps p where p.kind = e.kind and farm_event_premium_blocked(me, e.kind, p.step)), '[]'),
    'unlocked', coalesce((select jsonb_agg(u.item order by u.item) from farm_event_unlocks u where u.owner = me), '[]'));
end $$;
revoke execute on function farm_event_json(uuid) from public, anon, authenticated;

-- ----- The stall: a copy of 83's farm_event_buy, its kind's token -----
create or replace function farm_event_buy(ware text, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  a jsonb;
  e farm_events;
  w farm_event_wares;
  crop text;
  y farm_events;
  km text;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  e := farm_event_current(me, null);
  if e.id is null then raise exception 'The stall comes with its event.'; end if;
  km := coalesce((select k.money from farm_event_kinds k where k.kind = e.kind), 'red_lanterns'); -- (update 85: its kind's token)
  if f.level < e.level then raise exception '% opens at level %.', e.name, e.level; end if;
  -- (update 83: an earlier year's lantern you haven't (its ware 'zodiac:<the event>'), once each, at the stall's price)
  if farm_event_buy.ware like 'zodiac:%' then
    select * into w from farm_event_wares x where x.kind = e.kind and x.ware = 'zodiac';
    select * into y from farm_events x where x.id = substr(farm_event_buy.ware, 8) and x.kind = e.kind and x.year < e.year and x.thing is not null;
    if w.ware is null or y.id is null then raise exception 'The stall hasn''t got that.'; end if;
    if exists (select 1 from earned x where x.user_id = me and x.item = y.thing) then raise exception 'You have it already.'; end if;
    perform farm_pay(me, km, -w.lanterns, e.name || ': the ' || y.animal || ' lantern', req);
    perform earn_item(me, y.thing, 'farm_event');
    return farm_answer(me, req, farm_json(me) || jsonb_build_object('bought', jsonb_build_object('ware', farm_event_buy.ware, 'name', 'The ' || y.animal || ' lantern', 'crop', null)));
  end if;
  select * into w from farm_event_wares x where x.kind = e.kind and x.ware = farm_event_buy.ware and x.what <> 'zodiac';
  if not found then raise exception 'The stall hasn''t got that.'; end if;
  if w.once and exists (select 1 from earned x where x.user_id = me and x.item = w.item) then raise exception 'You have it already.'; end if;
  perform farm_pay(me, km, -w.lanterns, e.name || ': ' || w.name, req);
  if w.what = 'bags' then perform farm_give(me, 'fertiliser', w.n);
  elsif w.what = 'acorns' then perform farm_pay(me, 'acorns', w.n, e.name || ': ' || w.name, req);
  elsif w.what = 'rare' then
    crop := farm_rare_crop(farm_day(), f.level);
    perform farm_give(me, 'seed.' || crop || '~rare', 1);
  elsif w.what = 'thing' then perform earn_item(me, w.item, 'farm_event');
  elsif w.what = 'seeds' then perform farm_give(me, 'seed.' || w.item, w.n); -- (its own crop's seeds: what you paid for others in the bag kept)
  end if;
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('bought', jsonb_build_object('ware', w.ware, 'name', w.name, 'crop', crop)));
end $$;
revoke execute on function farm_event_buy(text, text) from public, anon;
grant execute on function farm_event_buy(text, text) to authenticated;

-- ----- The premium side bought: a copy of 78's, its kind's rows and price -----
create or replace function farm_event_premium_buy(event_id text, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  a jsonb;
  e farm_events;
  fresh integer;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  e := farm_event_current(me, null);
  if e.id is null or e.id <> event_id then raise exception 'The premium side comes with its event.'; end if;
  if f.level < e.level then raise exception '% opens at level %.', e.name, e.level; end if;
  if exists (select 1 from farm_claims c where c.owner = me and c.what = 'event_premium:' || e.id) then raise exception 'You have the premium side already.'; end if;
  if (select count(*) from farm_event_premium_steps p where p.kind = e.kind) < coalesce((select k.premium_rows from farm_event_kinds k where k.kind = e.kind), 6) -- (update 85: its kind's)
    and not exists (select 1 from farm_testers t where t.user_id = me) then
    raise exception 'The premium side isn''t ready yet: it comes before its event.';
  end if;
  fresh := (select count(*) from farm_event_premium_steps p where p.kind = e.kind and not farm_event_premium_had(me, p));
  if fresh = 0 then raise exception 'You have every premium thing already.'; end if;
  -- (gems are earned only today: once they can be bought, the ledger keeps them apart and this takes earned ones only)
  perform farm_pay(me, 'gems', -coalesce((select k.premium_gems from farm_event_kinds k where k.kind = e.kind), 300), e.name || ': the premium side', req);
  perform farm_count(me, 'buy_gems', 1, farm_day()); -- (counted as gems spent, as fast fertiliser: never a task's 'buy')
  insert into farm_claims (owner, what, at) values (me, 'event_premium:' || e.id, farm_now());
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('premium_bought', jsonb_build_object('event', e.id, 'new', fresh)));
end $$;
revoke execute on function farm_event_premium_buy(text, text) from public, anon;
grant execute on function farm_event_premium_buy(text, text) to authenticated;

-- ----- The testers' own dates: a copy of 78's farm_tester_event, Reset by its kind -----
create or replace function farm_tester_event(tool text, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  a jsonb;
  e farm_events;
  held bigint;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  if not exists (select 1 from farm_testers where user_id = me) then raise exception 'That''s for the farm''s testers only.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  select x.* into e from farm_events x where x.id = coalesce((select o.event from farm_event_overrides o where o.owner = me),
    (select y.id from farm_events y where y.last_day >= farm_day() order by y.first_day limit 1));
  if e.id is null then raise exception 'No event to try.'; end if;
  if tool = 'start' then
    insert into farm_event_overrides (owner, event, first_day, last_day) values (me, e.id, farm_day(), farm_day() + (e.last_day - e.first_day))
      on conflict (owner) do update set event = excluded.event, first_day = excluded.first_day, last_day = excluded.last_day;
    delete from farm_claims c where c.owner = me and c.what = 'event_end:' || e.id; -- (started again: its end pays again)
  elsif tool = 'end' then
    update farm_event_overrides set last_day = farm_day() - 1, first_day = least(first_day, farm_day() - 1) where owner = me;
    if not found then raise exception 'Start it first.'; end if;
  elsif tool = 'reset' then
    perform farm_event_reset(me, e.id, req); -- (update 85: its kind's token and premium price)
  else
    raise exception 'The testers can start, end or reset an event.';
  end if;
  return farm_answer(me, req, farm_json(me));
end $$;
revoke execute on function farm_tester_event(text, text) from public, anon;
grant execute on function farm_tester_event(text, text) to authenticated;

-- ----- A tester's year picked: a copy of 83's, another event being tried reset first -----
create or replace function farm_tester_event_year(event_id text, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  a jsonb;
  e farm_events;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  if not exists (select 1 from farm_testers where user_id = me) then raise exception 'That''s for the farm''s testers only.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  select x.* into e from farm_events x where x.id = event_id;
  if e.id is null then raise exception 'That isn''t an event.'; end if;
  -- (update 85: another kind's event being tried is reset first, so nothing of it leaks into its real days; the same
  -- kind's other year kept as before)
  if exists (select 1 from farm_event_overrides o join farm_events y on y.id = o.event where o.owner = me and y.kind <> e.kind) then
    perform farm_event_reset(me, (select o.event from farm_event_overrides o where o.owner = me), req);
  end if;
  -- (as farm_tester_event's start: on your farm from today, for its days; its end pays again)
  insert into farm_event_overrides (owner, event, first_day, last_day) values (me, e.id, farm_day(), farm_day() + (e.last_day - e.first_day))
    on conflict (owner) do update set event = excluded.event, first_day = excluded.first_day, last_day = excluded.last_day;
  delete from farm_claims c where c.owner = me and c.what = 'event_end:' || e.id;
  return farm_answer(me, req, farm_json(me));
end $$;
revoke execute on function farm_tester_event_year(text, text) from public, anon;
grant execute on function farm_tester_event_year(text, text) to authenticated;

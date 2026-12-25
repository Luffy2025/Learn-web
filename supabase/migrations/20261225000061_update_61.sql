-- Sunrise: the Farm's stage 5c3: mosquitoes that reward both (docs/design/GARDEN_FARM_PRD.md, "The contract: stages
-- 5c2 and 5c3", and the 5c contract's mosquitoes)
--
-- Putting mosquitoes on a real friend's grown paddock animal gives you a little XP and farm gold back; waving them off
-- your own animal (in time or late) gives you XP and farm gold; a friend waving them off for you gets a tenth (never
-- their own). Not waved off within a quarter of the animal's time a good, they slow it to half pace (eating and making
-- its goods) till they're waved off or its time a good is up. One cloud an animal between its collects, whoever sends it.
-- A trick's rewards are never more than the price you paid for it (a weed, a bug or mosquitoes bought cheap at a low level
-- never make gold sent at a higher one). Run it after update 60. Safe to run more than once. It copies 57's
-- farm_ranch_settle, farm_collect and farm_ranch_json, 49's farm_swap_animal, 60's farm_buy and farm_trick, and 59's
-- farm_tester: after running any update that has them again, run this one again. Put the stage's page on main first. In Supabase's SQL editor choose "Run without RLS" if it asks.

-- (update 60 first; stopped before anything changes when it isn't there)
do $$
begin
  if not exists (select 1 from pg_proc where proname = 'farm_guard') then
    raise exception 'Run update 60 first (supabase/updates/update-60-farm-pick-all-guard.sql), then this one.';
  end if;
end $$;

-- ----- Each kind's own XP (a mosquito's reward: its grade's XP an hour × its seconds a good, in hours) -----
alter table farm_animal_kinds add column if not exists xp numeric check (xp is null or xp >= 0);
-- (the numbers model's rows for update 61: node tools/farm-economy.mjs --sql61; don't edit by hand)
update farm_animal_kinds set xp = 4.2 where kind = 'chicken';
update farm_animal_kinds set xp = 5.6 where kind = 'duck';
update farm_animal_kinds set xp = 12.6 where kind = 'sheep';
update farm_animal_kinds set xp = 16.8 where kind = 'cow';
update farm_animal_kinds set xp = 43.2 where kind = 'pig';
update farm_animal_kinds set xp = 32.4 where kind = 'alpaca';
-- (end of the numbers model's rows for update 61)

-- ----- A cloud on an animal: who, when, when it was waved off, the price it was put down at; a cloud since the last
-- collect; a held animal's odd second -----
alter table farm_animals add column if not exists mosquito_by uuid references profiles (id) on delete set null;
alter table farm_animals add column if not exists mosquito_at timestamptz;
alter table farm_animals add column if not exists mosquito_pulled timestamptz;
alter table farm_animals add column if not exists mosquito_pay bigint check (mosquito_pay is null or mosquito_pay >= 0);
alter table farm_animals add column if not exists clouded boolean not null default false;
alter table farm_animals add column if not exists half smallint not null default 0 check (half in (0, 1));
-- (mosquitoes in the bag; the log's kinds)
alter table farm_items drop constraint if exists farm_items_item_check;
alter table farm_items add constraint farm_items_item_check
  check (item ~ '^((veg|fruit|flower)\.[a-z_]{1,30}(~rare)?(~plump|~glowing)?|seed\.(veg|fruit|flower)\.[a-z_]{1,30}(~rare)?|fertiliser(\.fast)?|bean\.golden|trick\.(weed|bug|mosquito)|goods\.[a-z_]{1,30}(~giant)?)$') not valid;
-- (the stage review: the lowest price a unit paid for the tricks in your bag (a trick's rewards never more than it): set
-- when you buy them; null: given, or bought before this update)
alter table farm_items add column if not exists paid bigint check (paid is null or paid >= 0);
alter table farm_log drop constraint if exists farm_log_kind_check;
alter table farm_log add constraint farm_log_kind_check check (kind in ('weeds', 'bugs', 'brush', 'feed', 'mosquitoes', 'wave')) not valid;

-- (a cloud's hold on an animal, whole seconds: from a quarter of its time a good after it came, to when it's waved off
-- or its time a good is up; none: null; held at t)
create or replace function farm_hold_from(a farm_animals, k farm_animal_kinds) returns bigint
language sql immutable set search_path = public as $$
  select case when a.mosquito_at is null then null else floor(extract(epoch from a.mosquito_at))::bigint + floor(k.every * 0.25)::bigint end
$$;
revoke execute on function farm_hold_from(farm_animals, farm_animal_kinds) from public, anon, authenticated;
create or replace function farm_hold_to(a farm_animals, k farm_animal_kinds) returns bigint
language sql immutable set search_path = public as $$
  select case when a.mosquito_at is null then null else least(floor(extract(epoch from a.mosquito_at))::bigint + k.every,
    coalesce(floor(extract(epoch from a.mosquito_pulled))::bigint, 9223372036854775807)) end
$$;
revoke execute on function farm_hold_to(farm_animals, farm_animal_kinds) from public, anon, authenticated;
create or replace function farm_held(a farm_animals, k farm_animal_kinds, t bigint) returns boolean
language sql immutable set search_path = public as $$
  select a.mosquito_at is not null and farm_hold_from(a, k) < farm_hold_to(a, k) and t >= farm_hold_from(a, k) and t < farm_hold_to(a, k)
$$;
revoke execute on function farm_held(farm_animals, farm_animal_kinds, bigint) from public, anon, authenticated;
-- (a cloud on now: put down, not waved off, its time a good not up)
create or replace function farm_cloud_on(a farm_animals, k farm_animal_kinds, at timestamptz) returns boolean
language sql immutable set search_path = public as $$
  select a.mosquito_at is not null and a.mosquito_pulled is null and floor(extract(epoch from at))::bigint < floor(extract(epoch from a.mosquito_at))::bigint + k.every
$$;
revoke execute on function farm_cloud_on(farm_animals, farm_animal_kinds, timestamptz) from public, anon, authenticated;

-- ----- The ranch's settle: a copy of 57's, a held animal at half pace (its seconds in pairs, the odd one kept in `half`;
-- its kind's units eaten for each pair), cut where each hold begins and ends; the trough out at the start: nobody eats
-- till it's fed (so one settle and many always agree); grow.js's ranchSettle the same -----
create or replace function farm_ranch_settle(me uuid) returns void
language plpgsql volatile security definer set search_path = public as $$
declare
  f farm_farms;
  t bigint;
  e bigint;
  nxt bigint;
  full_ bigint;
  tr bigint;
  to_ bigint;
  dt bigint;
  out_ bigint;
  h_eats bigint[];
  h_half integer[];
  eaters integer;
  lo bigint;
  hi bigint;
  mid bigint;
  ate bigint;
  i integer;
begin
  select * into f from farm_farms where owner = me;
  if not found or f.paddock is null or f.settled_at is null then return; end if;
  t := extract(epoch from f.settled_at)::bigint;
  e := floor(extract(epoch from farm_now()))::bigint;
  if e <= t then return; end if;
  tr := f.trough;
  out_ := case when f.trough_out is null then null else extract(epoch from f.trough_out)::bigint end;
  if out_ is not null then
    update farm_farms set settled_at = to_timestamp(e) where owner = me;
    return;
  end if;
  loop
    exit when t >= e;
    select count(*), coalesce(sum(k.eats) filter (where not farm_held(a, k, t)), 0),
        coalesce(array_agg(k.eats) filter (where farm_held(a, k, t)), '{}'), coalesce(array_agg(a.half::integer) filter (where farm_held(a, k, t)), '{}')
      into eaters, full_, h_eats, h_half
      from farm_animals a join farm_animal_kinds k on k.kind = a.kind
      where a.owner = me and a.place = 'paddock' and extract(epoch from a.grown_at)::bigint <= t;
    select least(e, coalesce(min(y.x), e)) into nxt from (
      select extract(epoch from a.grown_at)::bigint as x from farm_animals a where a.owner = me and a.place = 'paddock'
      union all select farm_hold_from(a, k) from farm_animals a join farm_animal_kinds k on k.kind = a.kind where a.owner = me and a.place = 'paddock'
      union all select farm_hold_to(a, k) from farm_animals a join farm_animal_kinds k on k.kind = a.kind where a.owner = me and a.place = 'paddock'
    ) y where y.x > t;
    if eaters = 0 then
      t := nxt;
      continue;
    end if;
    -- (what they eat in dt seconds; the most whole seconds the trough feeds them, at most to the piece's end)
    dt := nxt - t;
    ate := full_ * dt;
    for i in 1 .. coalesce(array_length(h_eats, 1), 0) loop ate := ate + h_eats[i] * ((h_half[i] + dt) / 2); end loop;
    if ate > tr then
      lo := 0;
      hi := dt;
      while hi - lo > 1 loop
        mid := (lo + hi) / 2;
        ate := full_ * mid;
        for i in 1 .. coalesce(array_length(h_eats, 1), 0) loop ate := ate + h_eats[i] * ((h_half[i] + mid) / 2); end loop;
        if ate <= tr then lo := mid; else hi := mid; end if;
      end loop;
      dt := lo;
    end if;
    to_ := t + dt;
    if dt > 0 then
      ate := full_ * dt;
      for i in 1 .. coalesce(array_length(h_eats, 1), 0) loop ate := ate + h_eats[i] * ((h_half[i] + dt) / 2); end loop;
      -- (update 57: a waiting brush used by the next good made: that good's giant chance 1 in 25 when it's collected)
      update farm_animals a set
          goods = a.goods + (a.progress + case when farm_held(a, k, t) then (a.half + dt) / 2 else dt end) / k.every,
          progress = (a.progress + case when farm_held(a, k, t) then (a.half + dt) / 2 else dt end) % k.every,
          boosted = a.boosted + case when a.brushed_by is not null and (a.progress + case when farm_held(a, k, t) then (a.half + dt) / 2 else dt end) / k.every > 0 then 1 else 0 end,
          brushed_by = case when (a.progress + case when farm_held(a, k, t) then (a.half + dt) / 2 else dt end) / k.every > 0 then null else a.brushed_by end,
          half = case when farm_held(a, k, t) then ((a.half + dt) % 2)::smallint else a.half end
        from farm_animal_kinds k where k.kind = a.kind and a.owner = me and a.place = 'paddock' and extract(epoch from a.grown_at)::bigint <= t;
      tr := tr - ate;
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

-- ----- Collecting: a copy of 57's farm_collect, a collected animal's cloud count cleared -----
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
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('collected', got));
end $$;
revoke execute on function farm_collect(integer[], text) from public, anon;
grant execute on function farm_collect(integer[], text) to authenticated;

-- ----- The meadow: a copy of 49's farm_swap_animal, the cloud gone with it -----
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
  if go_out is not null then update farm_animals set place = 'meadow', mosquito_at = null, mosquito_pulled = null, mosquito_by = null, mosquito_pay = null where owner = me and id = go_out; end if; -- (stage 5c3: to the meadow: the cloud flies off)
  update farm_animals set place = 'paddock' where owner = me and id = come_in;
  return farm_answer(me, req, farm_json(me));
end $$;
revoke execute on function farm_swap_animal(integer, integer, text) from public, anon;
grant execute on function farm_swap_animal(integer, integer, text) to authenticated;

-- ----- The ranch as the page sees it: a copy of 57's farm_ranch_json, each animal's cloud -----
create or replace function farm_ranch_json(owner_id uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select case when f.paddock is null then null else jsonb_build_object('paddock', f.paddock, 'trough', f.trough,
    'settled_at', extract(epoch from f.settled_at)::bigint, 'trough_out', case when f.trough_out is null then null else extract(epoch from f.trough_out)::bigint end,
    'room', 4 + 2 * f.paddock_room,
    'animals', coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'kind', a.kind, 'name', a.name, 'favourite', a.favourite,
      'grown_at', extract(epoch from a.grown_at)::bigint, 'place', a.place, 'progress', a.progress, 'goods', a.goods, 'look', a.look,
      -- (update 57: a waiting brush; who, only to the owner (a visitor never learns a third friend's name; blocked: "a
      -- friend"); the goods made after one)
      'brushed', a.brushed_by is not null,
      'brushed_by', case when a.brushed_by is null or auth.uid() is distinct from a.owner then null
        when is_blocked_between(a.owner, a.brushed_by) then 'A friend' else farm_name(a.brushed_by) end,
      'boosted', a.boosted,
      -- (stage 5c3: its cloud's times (whole seconds, as grown_at), its sender to the owner only ("A friend" when blocked),
      -- `mine` for its sender; a cloud since the last collect; a held animal's odd second)
      'mosquito_at', case when a.mosquito_at is null then null else floor(extract(epoch from a.mosquito_at))::bigint end,
      'mosquito_pulled', case when a.mosquito_pulled is null then null else floor(extract(epoch from a.mosquito_pulled))::bigint end,
      'mosquito_by', case when a.mosquito_by is null or auth.uid() is distinct from a.owner then null
        when is_blocked_between(a.owner, a.mosquito_by) then 'A friend' else farm_name(a.mosquito_by) end,
      'mosquito_mine', a.mosquito_by is not null and a.mosquito_by = auth.uid(),
      'clouded', a.clouded, 'half', a.half) order by a.favourite desc, a.id)
      from farm_animals a where a.owner = f.owner), '[]'),
    'decorations', coalesce((select jsonb_agg(d.decoration order by k.sort) from farm_decorations d join farm_decoration_kinds k on k.id = d.decoration where d.owner = f.owner), '[]'),
    'brushes', true) end -- (update 57: friends on the ranch are here)
  from farm_farms f where f.owner = owner_id
$$;
revoke execute on function farm_ranch_json(uuid) from public, anon, authenticated;

-- ----- Buying: a copy of 60's farm_buy, mosquitoes in the Tricks part -----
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
  if crop_id in ('trick.weed', 'trick.bug', 'trick.mosquito') then -- (stage 5c3: mosquitoes too, priced as a weed)
    if n is null or n < 1 or n > 99 then raise exception 'Buy 1 to 99 at a time.'; end if;
    if not farm_any_real_friend(me) then
      raise exception 'Tricks open once you''ve been friends a day with someone who plays their farm.';
    end if;
    perform farm_pay(me, 'gold', -((select l.trick from farm_levels l where l.level = f.level) * n), case when crop_id = 'trick.weed' then 'Weeds' when crop_id = 'trick.mosquito' then 'Mosquitoes' else 'Bugs' end, req);
    perform farm_give(me, crop_id, n);
    -- (stage 5c3: the lowest price a unit paid for what's in the bag: this price when it was empty, or when what was in it
    -- has no price (given, or from before update 61))
    update farm_items set paid = case when count = n or paid is null then (select l.trick from farm_levels l where l.level = f.level)
      else least(paid, (select l.trick from farm_levels l where l.level = f.level)) end
      where owner = me and item = crop_id;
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
  -- (stage P: guard berry seeds, in the Shop's Rare tab: farm gold, from level 8, one at a time and one a day (the
  -- product owner: "only buy one guard berry seed a day"; today's by the ledger, the farm's day))
  if found and c.special = 'guard' then
    if c.level > f.level then raise exception 'You can buy guard berry seeds from level %.', c.level; end if;
    if n is distinct from 1 then raise exception 'Guard berry seeds: one a day.'; end if;
    if exists (select 1 from farm_ledger l where l.owner = me and l.reason = 'Guard berry seeds' and (l.at at time zone quest_zone())::date = farm_day()) then
      raise exception 'You''ve bought today''s guard berry seed: the next one tomorrow.';
    end if;
    perform farm_pay(me, 'gold', -c.seed, 'Guard berry seeds', req);
    perform farm_give(me, 'seed.' || c.id, 1);
    perform farm_count(me, 'buy', 1, farm_day());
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

-- ----- The panel: a copy of 59's farm_tester, the time tool moving clouds, mosquitoes to give yourself -----
create or replace function farm_tester(tool text, arg jsonb, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  a jsonb;
  num numeric;
  n bigint;
  top integer;
  it text;
  h double precision := 0;
  lo double precision;
  hi double precision;
  mid double precision;
  shift interval;
  i integer;
  gp farm_plots;
  gc farm_crops;
  g double precision;
  grown integer := 0;
  tgt jsonb := case when jsonb_typeof(arg) = 'object' then arg -> 'target' end; -- (stage A: whose: me (none), a player, everyone)
  to_id uuid;
  tname text;
  gift_what jsonb;
  sent jsonb;
  cap bigint;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  if not exists (select 1 from farm_testers where user_id = me) then raise exception 'That''s for the farm''s testers only.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  if arg is null or jsonb_typeof(arg) <> 'object' then raise exception 'The farm can''t do that.'; end if;
  insert into farm_totals (owner, what, n) values (me, 'exchange', 1) on conflict (owner, what) do nothing; -- (the caller's own only)
  if tgt is not null and tgt <> '"me"'::jsonb then
    -- (stage A: for a player or everyone: Sunrise's admin only; the adding tools only (give, level up, the merchant here),
    -- each one gift that each farm opens on its own next opening: nothing here touches another farm)
    if not exists (select 1 from sunrise_admins where user_id = me) then raise exception 'That''s for Sunrise''s admin only.'; end if;
    if tgt = '"everyone"'::jsonb then
      tname := 'everyone';
    elsif jsonb_typeof(tgt) = 'object' and jsonb_typeof(tgt -> 'user') = 'string' then
      select p.id, p.username into to_id, tname from profiles p where p.username = lower(btrim(tgt ->> 'user'));
      if to_id is null then raise exception 'There''s nobody called %.', left(btrim(tgt ->> 'user'), 20); end if;
    else
      raise exception 'The farm can''t do that.';
    end if;
    if tool = 'give' then
      num := case when jsonb_typeof(arg -> 'n') = 'number' then (arg ->> 'n')::numeric end;
      if arg ? 'deco' or arg ? 'ware' then num := 1; end if;
      cap := case when arg ? 'money' then 100000 else 1000 end;
      if num is null or num <> trunc(num) or num < 1 or num > cap then raise exception 'For others, choose 1 to %.', to_char(cap, 'FM999,999'); end if;
      if arg ? 'money' then
        if coalesce(arg ->> 'money', '') not in ('gold', 'gems', 'acorns') then raise exception 'The farm can''t do that.'; end if;
        gift_what := jsonb_build_object('money', arg ->> 'money', 'n', num::bigint);
      elsif arg ? 'item' then
        it := arg ->> 'item';
        if it is null or not (it in ('fertiliser', 'fertiliser.fast', 'bean.golden')
          or exists (select 1 from farm_crops c where it in ('seed.' || c.id, c.id, c.id || '~rare', 'seed.' || c.id || '~rare'))
          or exists (select 1 from farm_animal_kinds k where it in (k.good, k.good || '~giant'))) then
          raise exception 'There''s nothing like that.';
        end if;
        gift_what := jsonb_build_object('item', it, 'n', num::bigint);
      elsif arg ? 'ware' then
        if not exists (select 1 from farm_ware_kinds where id = arg ->> 'ware') then raise exception 'There''s nothing like that.'; end if;
        gift_what := jsonb_build_object('ware', arg ->> 'ware');
      elsif arg ? 'deco' then
        if not exists (select 1 from farm_decoration_kinds where id = arg ->> 'deco') then raise exception 'There''s nothing like that.'; end if;
        gift_what := jsonb_build_object('deco', arg ->> 'deco');
      else
        raise exception 'The farm can''t do that.';
      end if;
    elsif tool = 'level' then
      select max(level) into top from farm_levels;
      num := case when jsonb_typeof(arg -> 'n') = 'number' then (arg ->> 'n')::numeric end;
      if num is null or num <> trunc(num) or num < 1 or num > top then raise exception 'Choose a level from 1 to %.', top; end if;
      gift_what := jsonb_build_object('level', num::integer);
    elsif tool = 'merchant' and arg ->> 'to' = 'here' then
      gift_what := jsonb_build_object('merchant', 'here');
    else
      raise exception 'That''s for your own farm only.';
    end if;
    sent := sunrise_gift_send(me, to_id, gift_what) || jsonb_build_object('to', tname);
    perform admin_note(me, tool, tname, to_id, gift_what, req);
    return farm_answer(me, req, farm_json(me) || jsonb_build_object('tested', tool, 'hours', 0, 'grown', 0, 'sent', sent));
  end if;
  if tool = 'level' then
    -- (any level, up or down: its XP; no level's gold or gems paid)
    select max(level) into top from farm_levels;
    num := case when jsonb_typeof(arg -> 'n') = 'number' then (arg ->> 'n')::numeric end;
    if num is null or num <> trunc(num) or num < 1 or num > top then raise exception 'Choose a level from 1 to %.', top; end if;
    update farm_farms set level = num::integer, xp = (select total from farm_levels where level = num::integer) where owner = me;
  elsif tool = 'give' then
    num := case when jsonb_typeof(arg -> 'n') = 'number' then (arg ->> 'n')::numeric end;
    if arg ? 'deco' or arg ? 'ware' then num := 1; end if;
    if num is null or num <> trunc(num) or num < 1 or num > 1000000 then raise exception 'Choose 1 to 1,000,000.'; end if;
    n := num::bigint;
    if arg ? 'money' then
      if coalesce(arg ->> 'money', '') not in ('gold', 'gems', 'acorns') then raise exception 'The farm can''t do that.'; end if;
      perform farm_pay(me, arg ->> 'money', n, 'Testing', req);
    elsif arg ? 'item' then
      it := arg ->> 'item';
      if it is null or not (it in ('fertiliser', 'fertiliser.fast', 'bean.golden', 'trick.weed', 'trick.bug', 'trick.mosquito')
        or exists (select 1 from farm_crops c where it in ('seed.' || c.id, c.id, c.id || '~rare', 'seed.' || c.id || '~rare'))
        or exists (select 1 from farm_animal_kinds k where it in (k.good, k.good || '~giant'))) then
        raise exception 'There''s nothing like that.';
      end if;
      perform farm_give(me, it, n::integer);
    elsif arg ? 'ware' then
      -- (update 55: a ware, as the merchant gives it: in Build)
      if not exists (select 1 from farm_ware_kinds where id = arg ->> 'ware') then raise exception 'There''s nothing like that.'; end if;
      perform farm_ware_give(me, arg ->> 'ware', 'farm_testing');
    elsif arg ? 'deco' then
      if not exists (select 1 from farm_decoration_kinds where id = arg ->> 'deco') then raise exception 'There''s nothing like that.'; end if;
      if f.paddock is null then raise exception 'Get the paddock first: it''s in the Shop''s Ranch part.'; end if;
      insert into farm_decorations (owner, decoration, at) values (me, arg ->> 'deco', farm_now()) on conflict do nothing;
    else
      raise exception 'The farm can''t do that.';
    end if;
  elsif tool = 'merchant' then
    if f.paddock is null then raise exception 'Get the paddock first: it''s in the Shop''s Ranch part.'; end if;
    if arg ->> 'to' = 'here' then
      -- (a new visit from now, its stock fixed)
      perform farm_merchant_open(me);
      update farm_farms set merchant_from = farm_now(), merchant_until = farm_now() + interval '48 hours', merchant_clock = coalesce(merchant_clock, 0) + 1 where owner = me;
      perform farm_merchant_open(me);
    elsif arg ->> 'to' = 'away' then
      -- (gone now: the next at its gap from now)
      perform farm_merchant_open(me);
      update farm_farms set merchant_until = least(merchant_until, farm_now()), merchant_from = least(merchant_from, farm_now()) where owner = me;
    else
      raise exception 'The farm can''t do that.';
    end if;
  elsif tool = 'time' then
    -- (your farm's own times moved back together, so everything happens as it would have; days stay the real ones)
    if arg ->> 'hours' in ('1', '6', '24') then
      h := (arg ->> 'hours')::double precision;
    elsif arg ->> 'to' = 'ripe' and not exists (select 1 from farm_plots p join farm_crops c on c.id = p.crop where p.owner = me
        and p.crop is not null and p.started is not null and farm_progress(p, c, farm_now()) < 1) then
      h := 0; -- (every crop ripe already: nothing moved)
    elsif arg ->> 'to' = 'ripe' then
      lo := 0;
      hi := 168;
      for i in 1 .. 16 loop
        mid := (lo + hi) / 2;
        if exists (select 1 from farm_plots p join farm_crops c on c.id = p.crop where p.owner = me and p.crop is not null and p.started is not null
            and farm_progress(p, c, farm_now() + make_interval(secs => mid * 3600)) < 1) then
          lo := mid;
        else
          hi := mid;
        end if;
      end loop;
      h := ceil(hi * 60) / 60;
    else
      raise exception 'The farm can''t do that.';
    end if;
    shift := make_interval(secs => h * 3600);
    update farm_plots set started = started - shift where owner = me and started is not null;
    update farm_picks set started = started - shift where owner = me;
    update farm_tricked set started = started - shift, at = at - shift, pulled_at = pulled_at - shift where owner = me; -- (update 58: its times too)
    update farm_animals set grown_at = grown_at - shift, bought_at = bought_at - shift, mosquito_at = mosquito_at - shift, mosquito_pulled = mosquito_pulled - shift where owner = me; -- (stage 5c3: a cloud's times too)
    update farm_farms set settled_at = settled_at - shift, trough_out = trough_out - shift,
      merchant_from = merchant_from - shift, merchant_until = merchant_until - shift where owner = me;
    update farm_settings set food_until = food_until - shift where owner = me and food_until is not null;
  elsif tool = 'grow' then
    -- (update 54: every plant grown now: each plot's own start moved back by what it had left, its friends' picks and
    -- tricks with it; nothing else moves (animals, the trough, the merchant, the days))
    for gp in select * from farm_plots x where x.owner = me and x.crop is not null and x.started is not null loop
      select * into gc from farm_crops where id = gp.crop;
      g := farm_progress(gp, gc, farm_now());
      if g < 1 then
        -- (update 58: by its ripe time (its holds too): every time on the plot moved back so it's ripe now)
        shift := make_interval(secs => ceil(extract(epoch from (farm_ripe_at(gp, gc) - farm_now()))) + 1);
        update farm_picks set started = started - shift where owner = me and plot = gp.plot and started = gp.started;
        update farm_tricked set started = started - shift, at = at - shift, pulled_at = pulled_at - shift where owner = me and plot = gp.plot and started = gp.started;
        update farm_plots set started = started - shift where owner = me and plot = gp.plot;
        grown := grown + 1;
      end if;
    end loop;
  else
    raise exception 'The farm can''t do that.';
  end if;
  perform admin_note(me, tool, 'me', me, arg, req); -- (stage A: every use of the panel in the record)
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('tested', tool, 'hours', h, 'grown', grown));
end $$;
revoke execute on function farm_tester(text, jsonb, text) from public, anon;
grant execute on function farm_tester(text, jsonb, text) to authenticated;


-- ----- Weeds and bugs: a copy of 60's farm_trick, the price never more than you paid for it (the stage review) -----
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
  if c.special is not null and c.special <> 'guard' then raise exception '% are only their owner''s: no tricks on them.', case c.special when 'giant' then 'Giant crops' when 'plant' then 'Special plants' else 'Precious crops' end; end if;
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

-- ----- Mosquitoes on a friend's animal: a real friend's grown animal in their paddock, one cloud between its collects and
-- never two at once; from your bag (taken last: a refusal spends nothing); their ranch settled first; your thanks: a
-- little XP and farm gold, at the lower of your two levels' prices -----
create or replace function farm_mosquito(friend_id uuid, animal integer, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  at timestamptz := farm_now();
  answered jsonb;
  a farm_animals;
  k farm_animal_kinds;
  pay bigint;
  gxp numeric;
  ggold bigint;
  reached jsonb;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  perform farm_friend_ok(me, friend_id);
  if not exists (select 1 from farm_farms where owner = me) then raise exception 'Open your own farm first.'; end if;
  perform 1 from farm_farms where owner in (me, friend_id) order by owner for update;
  answered := farm_answered(me, req);
  if answered is not null then return answered; end if;
  if not farm_real_friends(me, friend_id) then
    raise exception 'You can put mosquitoes on a friend''s animals once you''ve been friends a day and you''ve both played your farms.';
  end if;
  if coalesce((select x.count from farm_items x where x.owner = me and x.item = 'trick.mosquito'), 0) < 1 then
    raise exception 'You have no mosquitoes: they''re in the Shop''s Tricks part.';
  end if;
  perform farm_ranch_settle(friend_id);
  select * into a from farm_animals x where x.owner = friend_id and x.id = farm_mosquito.animal for update;
  if not found then raise exception 'That animal isn''t on their ranch.'; end if;
  if a.place <> 'paddock' or a.grown_at > at then raise exception 'Mosquitoes go on a grown animal in their paddock.'; end if;
  select * into k from farm_animal_kinds where kind = a.kind;
  if farm_cloud_on(a, k, at) then raise exception '% has mosquitoes already.', a.name; end if;
  if a.clouded then raise exception '% has had mosquitoes since it was last collected.', a.name; end if;
  pay := (select l.trick from farm_levels l where l.level = least((select level from farm_farms where owner = me), (select level from farm_farms where owner = friend_id)));
  -- (never more than you paid for them: the stage review)
  pay := least(pay, coalesce((select x.paid from farm_items x where x.owner = me and x.item = 'trick.mosquito'), pay));
  update farm_animals set mosquito_by = me, mosquito_at = to_timestamp(floor(extract(epoch from at))), mosquito_pulled = null, mosquito_pay = pay, clouded = true
    where owner = friend_id and id = a.id;
  perform farm_give(me, 'trick.mosquito', -1);
  insert into farm_log (owner, who, what, crop, n, at, kind) values (friend_id, me, 'trick', a.name, 1, at, 'mosquitoes');
  gxp := round(0.005 * coalesce(k.xp, 0), 2);
  ggold := round(0.3 * pay);
  if ggold > 0 then perform farm_pay(me, 'gold', ggold, 'A trick''s thanks', req); end if;
  reached := farm_add_xp(me, gxp, req);
  return farm_answer(me, req, farm_visit_json(me, friend_id) || jsonb_build_object('clouded', jsonb_build_object('id', a.id, 'name', a.name, 'kind', a.kind),
    'reward', jsonb_build_object('xp', gxp, 'gold', ggold, 'until', to_timestamp(floor(extract(epoch from at)) + floor(k.every * 0.25))), 'levels', reached,
    'me', jsonb_build_object('level', (select level from farm_farms where owner = me), 'xp', (select xp from farm_farms where owner = me),
      'gold', (select balance from farm_wallet where owner = me and money = 'gold'),
      'items', coalesce((select jsonb_object_agg(item, count) from farm_items where owner = me and count > 0), '{}'))));
end $$;
revoke execute on function farm_mosquito(uuid, integer, text) from public, anon;
grant execute on function farm_mosquito(uuid, integer, text) to authenticated;

-- ----- Waving mosquitoes off: your own animal (owner_id null or yours: XP and farm gold, in time or late) or a friend's
-- (help: a tenth of that, never your own mosquitoes; the owner then gets none); settled first -----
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
    gxp := round(0.05 * coalesce(k.xp, 0), 2);
    ggold := least(round(0.1 * k.sell), round(0.3 * a.mosquito_pay));
    if them <> me then
      gxp := round(0.1 * gxp, 2);
      ggold := round(0.1 * ggold);
    end if;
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

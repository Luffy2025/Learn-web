-- Sunrise: the Farm, stage M: the travelling merchant at random times by the clock, and the testers' panel
-- (docs/design/GARDEN_FARM_PRD.md, "Stage M")
--
-- The merchant comes when you get the paddock; each visit lasts two days; when it has gone, the next comes 12 to 72
-- hours later (the gap from a hash of the farm and the visit: the same however often it's worked out); a visit that came
-- and went while you were away is passed over, never sold later; each visit's stock fixed when it's first looked at, by
-- the visits you've seen. The testers (the accounts named test1 and owner when this first runs, by id: never added by
-- name again) can change their own farm through farm_tester; their farms can't change gold into Sunrise coins.
-- Put stage M's page on the live site first (it reads the merchant by the clock); then run this after update 52. Safe to
-- run more than once. It copies 52's farm_merchant_open, farm_merchant_json and farm_merchant_buy, and 38's
-- farm_exchange: after running update 38, 51 or 52 again, run this one again.

-- (update 52 first: this copies its merchant functions; stopped before anything changes when it isn't there)
do $$
begin
  if to_regclass('public.farm_decoration_kinds') is null or to_regclass('public.farm_decorations') is null then
    raise exception 'Run update 52 first (supabase/updates/update-52-farm-decorations.sql), then this one.';
  end if;
end $$;

-- ----- The merchant's clock: its visit's start and end, the visits counted, the visits you've seen -----
alter table farm_farms add column if not exists merchant_from timestamptz;
alter table farm_farms add column if not exists merchant_until timestamptz;
alter table farm_farms add column if not exists merchant_clock integer;
alter table farm_farms add column if not exists merchant_seen integer not null default 0 check (merchant_seen >= 0);

-- (the hours before a visit, even from 12 to 72: from a hash of the farm and the visit's number; the SQL test replaces it)
create or replace function farm_merchant_gap(owner_id uuid, visit integer) returns double precision
language sql immutable set search_path = public as $$
  select 12 + 60 * (('x' || substr(md5(owner_id::text || ':' || visit::text), 1, 8))::bit(32)::bigint / 4294967296.0)
$$;
revoke execute on function farm_merchant_gap(uuid, integer) from public, anon, authenticated;

-- (the visit due at `at`, from the last one known: each gone visit's next from its gap, at most 2,000 of them (about 20
-- years); past that, the next from `at`)
create or replace function farm_merchant_clock(owner_id uuid, a_from timestamptz, a_until timestamptz, a_visit integer, at timestamptz,
  out c_from timestamptz, out c_until timestamptz, out c_visit integer)
language plpgsql stable set search_path = public as $$
declare
  i integer := 0;
begin
  c_from := a_from;
  c_until := a_until;
  c_visit := coalesce(a_visit, 0);
  if c_from is null then return; end if;
  while at >= c_until and i < 2000 loop
    c_from := c_until + make_interval(secs => farm_merchant_gap(owner_id, c_visit + 1) * 3600);
    c_until := c_from + interval '48 hours';
    c_visit := c_visit + 1;
    i := i + 1;
  end loop;
  if at >= c_until then
    c_from := at + make_interval(secs => farm_merchant_gap(owner_id, c_visit + 1) * 3600);
    c_until := c_from + interval '48 hours';
    c_visit := c_visit + 1;
  end if;
end $$;
revoke execute on function farm_merchant_clock(uuid, timestamptz, timestamptz, integer, timestamptz) from public, anon, authenticated;

-- ----- The merchant opened (your farm read or acted on): the clock moved on; a visit seen for the first time has its stock
-- fixed (the rare seed by the visits seen; the decorations' turn by the last seen), the next visit's chosen then too.
-- (51's and 52's farm_merchant_open, by the clock) -----
create or replace function farm_merchant_open_at(me uuid, at timestamptz) returns void
language plpgsql security definer set search_path = public as $$
declare
  f farm_farms;
  c record;
  k integer;
  d text;
  dn text;
begin
  select * into f from farm_farms where owner = me;
  if f.paddock is null then return; end if;
  if f.merchant_from is null then
    -- (a paddock since update 53: the merchant comes with it)
    update farm_farms set merchant_from = at, merchant_until = at + interval '48 hours', merchant_clock = coalesce(merchant_clock, 0) where owner = me;
    select * into f from farm_farms where owner = me;
  end if;
  select * into c from farm_merchant_clock(me, f.merchant_from, f.merchant_until, f.merchant_clock, at);
  if at >= c.c_from and at < c.c_until and f.merchant_visit is distinct from c.c_visit then
    k := f.merchant_seen;
    d := case when f.merchant_deco_next is not null and not exists (select 1 from farm_decorations x where x.owner = me and x.decoration = f.merchant_deco_next) then f.merchant_deco_next
      else farm_deco_after(me, f.merchant_deco, null) end;
    dn := case when d is null then null else farm_deco_after(me, d, d) end;
    update farm_farms set merchant_from = c.c_from, merchant_until = c.c_until, merchant_clock = c.c_visit,
      merchant_visit = c.c_visit, merchant_seen = k + 1,
      merchant_crop = coalesce(case when f.merchant_visit is not null then f.merchant_next end, farm_rare_crop(date '2026-01-01' + k * 7, f.level)),
      merchant_next = farm_rare_crop(date '2026-01-01' + (k + 1) * 7, f.level),
      merchant_deco = d, merchant_deco_next = dn
      where owner = me;
  elsif (f.merchant_from, f.merchant_until, f.merchant_clock) is distinct from (c.c_from, c.c_until, c.c_visit)
    -- (the 10 minutes after a visit you saw went: kept as it was, so a buy then is still honoured (the next visit is at
    -- least 12 hours on); it's away all the same)
    and not (at >= f.merchant_until and at < f.merchant_until + interval '10 minutes' and f.merchant_visit is not distinct from f.merchant_clock) then
    update farm_farms set merchant_from = c.c_from, merchant_until = c.c_until, merchant_clock = c.c_visit where owner = me;
  end if;
end $$;
revoke execute on function farm_merchant_open_at(uuid, timestamptz) from public, anon, authenticated;
create or replace function farm_merchant_open(me uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform farm_merchant_open_at(me, farm_now());
end $$;
revoke execute on function farm_merchant_open(uuid) from public, anon, authenticated;

-- ----- What the merchant has (52's farm_merchant_json, by the clock): here or away; this visit's stock (a visit not
-- looked at yet: what it will be) and the next's; `until` while it's here, for the page to read the farm again then
-- (never shown: no countdown), never the next visit's start; `day` for a page from before stage M (2: "Here today.") -----
create or replace function farm_merchant_json_at(me uuid, at timestamptz) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  f farm_farms;
  c_from timestamptz;
  c_until timestamptz;
  c_visit integer;
  here boolean;
  k integer;
  crop text;
  next_crop text;
  deco text;
  next_deco text;
  card jsonb;
  next_card jsonb;
  owned_next boolean;
begin
  select * into f from farm_farms where owner = me;
  if f.paddock is null then return null; end if;
  if f.merchant_from is null then
    c_from := at;
    c_until := at + interval '48 hours';
    c_visit := coalesce(f.merchant_clock, 0);
  else
    select x.c_from, x.c_until, x.c_visit into c_from, c_until, c_visit from farm_merchant_clock(me, f.merchant_from, f.merchant_until, f.merchant_clock, at) x;
  end if;
  here := at >= c_from and at < c_until;
  k := f.merchant_seen;
  owned_next := f.merchant_deco_next is not null and exists (select 1 from farm_decorations x where x.owner = me and x.decoration = f.merchant_deco_next);
  if here and f.merchant_visit is not distinct from c_visit then
    crop := f.merchant_crop;
    next_crop := f.merchant_next;
    deco := f.merchant_deco;
    next_deco := f.merchant_deco_next;
  elsif here then
    crop := coalesce(case when f.merchant_visit is not null then f.merchant_next end, farm_rare_crop(date '2026-01-01' + k * 7, f.level));
    next_crop := farm_rare_crop(date '2026-01-01' + (k + 1) * 7, f.level);
    deco := case when f.merchant_deco_next is not null and not owned_next then f.merchant_deco_next else farm_deco_after(me, f.merchant_deco, null) end;
    next_deco := case when deco is null then null else farm_deco_after(me, deco, deco) end;
  else
    next_crop := coalesce(case when f.merchant_visit is not null then f.merchant_next end, farm_rare_crop(date '2026-01-01' + k * 7, f.level));
    next_deco := case when f.merchant_deco_next is not null and not owned_next then f.merchant_deco_next else farm_deco_after(me, f.merchant_deco, null) end;
  end if;
  select jsonb_build_object('thing', 'deco:' || x.id, 'deco', x.id, 'name', x.name, 'one', x.one, 'acorns', x.acorns, 'good', x.good, 'goods', x.goods) into card
    from farm_decoration_kinds x where x.id = deco and not exists (select 1 from farm_decorations y where y.owner = me and y.decoration = x.id);
  select jsonb_build_object('thing', 'deco:' || x.id, 'deco', x.id, 'name', x.name, 'one', x.one, 'acorns', x.acorns, 'good', x.good, 'goods', x.goods) into next_card
    from farm_decoration_kinds x where x.id = next_deco and not exists (select 1 from farm_decorations y where y.owner = me and y.decoration = x.id);
  return jsonb_build_object('day', case when here then 2 else 3 end, 'visit', c_visit, 'here', here,
    'until', case when here then c_until end,
    'stock', case when crop is null then '[]'::jsonb else jsonb_build_array(jsonb_build_object('thing', 'rare:' || crop, 'crop', crop, 'acorns', 90)) end,
    'next', case when next_crop is null then '[]'::jsonb else jsonb_build_array(jsonb_build_object('thing', 'rare:' || next_crop, 'crop', next_crop, 'acorns', 90)) end,
    'deco', card, 'deco_next', next_card,
    'decos_left', (select count(*) from farm_decoration_kinds x where not exists (select 1 from farm_decorations y where y.owner = me and y.decoration = x.id)));
end $$;
revoke execute on function farm_merchant_json_at(uuid, timestamptz) from public, anon, authenticated;
create or replace function farm_merchant_json(me uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select farm_merchant_json_at(me, farm_now())
$$;
revoke execute on function farm_merchant_json(uuid) from public, anon, authenticated;

-- ----- Buying from the merchant: a copy of 52's, by the clock (10 minutes' grace after a visit goes) -----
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
  m := case when grace then farm_merchant_json_at(me, f.merchant_until - interval '1 second') else farm_merchant_json(me) end;
  if not (m ->> 'here')::boolean then raise exception 'The merchant is away now: it comes back at a random time.'; end if;
  select x into it from jsonb_array_elements(m -> 'stock' || case when jsonb_typeof(m -> 'deco') = 'object' then jsonb_build_array(m -> 'deco') else '[]'::jsonb end) x where x ->> 'thing' = thing;
  if it is null then raise exception 'The merchant hasn''t that now.'; end if;
  if thing like 'rare:%' then
    if exists (select 1 from farm_items i where i.owner = me and i.item like 'seed.%~rare' and i.count > 0) then raise exception 'You have a rare seed already: plant it first.'; end if;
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
  end if;
  perform farm_mark_day(me);
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('bought', thing));
end $$;
revoke execute on function farm_merchant_buy(text, text) from public, anon;
grant execute on function farm_merchant_buy(text, text) to authenticated;

-- ----- Every farm with the paddock and no clock yet: a visit from now, its stock kept (safe to run again) -----
update farm_farms set merchant_from = farm_now(), merchant_until = farm_now() + interval '48 hours',
  merchant_clock = coalesce(merchant_visit, 0), merchant_seen = case when merchant_visit is null then 0 else merchant_visit + 1 end
  where paddock is not null and merchant_from is null;

-- ----- The farm's testers: the accounts named test1 and owner when this first ran, by id (never by name again: a mark
-- says it's done, so a name freed by a deleted account never makes a tester); both internal -----
create table if not exists farm_testers (
  user_id uuid primary key references profiles (id) on delete cascade,
  added_at timestamptz not null default now()
);
alter table farm_testers enable row level security;
revoke all on farm_testers from authenticated, anon;
create table if not exists farm_testers_added (
  once boolean primary key default true check (once),
  at timestamptz not null default now()
);
alter table farm_testers_added enable row level security;
revoke all on farm_testers_added from authenticated, anon;
do $$
begin
  if not exists (select 1 from farm_testers_added) then
    insert into farm_testers (user_id) select id from profiles where username in ('test1', 'owner') on conflict do nothing;
    insert into farm_testers_added (once) values (true);
  end if;
end $$;
-- (a tester's main task 11 (the first exchange) counted done: their farms can't exchange)
insert into farm_totals (owner, what, n) select user_id, 'exchange', 1 from farm_testers on conflict (owner, what) do nothing;

-- (are you a tester? yours only)
create or replace function farm_is_tester() returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and exists (select 1 from farm_testers where user_id = auth.uid())
$$;
revoke execute on function farm_is_tester() from public, anon;
grant execute on function farm_is_tester() to authenticated;

-- ----- The testers' panel (tool: level, give, merchant or time): your own farm only; refused to everyone else; each change in the ledger as "Testing" -----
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
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  if not exists (select 1 from farm_testers where user_id = me) then raise exception 'That''s for the farm''s testers only.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  if arg is null or jsonb_typeof(arg) <> 'object' then raise exception 'The farm can''t do that.'; end if;
  insert into farm_totals (owner, what, n) values (me, 'exchange', 1) on conflict (owner, what) do nothing;
  if tool = 'level' then
    -- (any level, up or down: its XP; no level's gold or gems paid)
    select max(level) into top from farm_levels;
    num := case when jsonb_typeof(arg -> 'n') = 'number' then (arg ->> 'n')::numeric end;
    if num is null or num <> trunc(num) or num < 1 or num > top then raise exception 'Choose a level from 1 to %.', top; end if;
    update farm_farms set level = num::integer, xp = (select total from farm_levels where level = num::integer) where owner = me;
  elsif tool = 'give' then
    num := case when jsonb_typeof(arg -> 'n') = 'number' then (arg ->> 'n')::numeric end;
    if arg ? 'deco' then num := 1; end if;
    if num is null or num <> trunc(num) or num < 1 or num > 1000000 then raise exception 'Choose 1 to 1,000,000.'; end if;
    n := num::bigint;
    if arg ? 'money' then
      if coalesce(arg ->> 'money', '') not in ('gold', 'gems', 'acorns') then raise exception 'The farm can''t do that.'; end if;
      perform farm_pay(me, arg ->> 'money', n, 'Testing', req);
    elsif arg ? 'item' then
      it := arg ->> 'item';
      if it is null or not (it in ('fertiliser', 'fertiliser.fast', 'bean.golden', 'trick.weed', 'trick.bug')
        or exists (select 1 from farm_crops c where it in ('seed.' || c.id, c.id, c.id || '~rare', 'seed.' || c.id || '~rare'))
        or exists (select 1 from farm_animal_kinds k where it in (k.good, k.good || '~giant'))) then
        raise exception 'There''s nothing like that.';
      end if;
      perform farm_give(me, it, n::integer);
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
    update farm_tricked set started = started - shift where owner = me;
    update farm_animals set grown_at = grown_at - shift, bought_at = bought_at - shift where owner = me;
    update farm_farms set settled_at = settled_at - shift, trough_out = trough_out - shift,
      merchant_from = merchant_from - shift, merchant_until = merchant_until - shift where owner = me;
    update farm_settings set food_until = food_until - shift where owner = me and food_until is not null;
  else
    raise exception 'The farm can''t do that.';
  end if;
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('tested', tool, 'hours', h));
end $$;
revoke execute on function farm_tester(text, jsonb, text) from public, anon;
grant execute on function farm_tester(text, jsonb, text) to authenticated;

-- ----- Changing farm gold into Sunrise coins: a copy of 38's, testers refused -----
create or replace function farm_exchange(n integer, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  a jsonb;
  space numeric;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  -- (stage M: a tester's farm never makes Sunrise coins: its gold may be the testers' panel's)
  if exists (select 1 from farm_testers where user_id = me) then raise exception 'Testers'' farms can''t change gold into Sunrise coins.'; end if;
  if n is null or n < 1 or n > 1000 then raise exception 'Choose how many Sunrise coins.'; end if;
  space := farm_room(f);
  if n > floor(space) then raise exception 'You can change up to % Sunrise coins now: the room fills up again over time.', floor(space)::integer; end if;
  perform farm_pay(me, 'gold', -(n::bigint * 1000), 'Sunrise coins', req);
  update farm_farms set room = space - n, room_at = farm_now() where owner = me;
  perform pg_advisory_xact_lock(hashtext('coins:' || me::text));
  insert into coin_ledger (user_id, amount, reason, ref) values (me, n, 'From your farm', null);
  perform farm_count(me, 'exchange', n, farm_day());
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('coins',
    (select coalesce(sum(amount), 0)::integer from coin_ledger where user_id = me)));
end $$;
revoke execute on function farm_exchange(integer, text) from public, anon;
grant execute on function farm_exchange(integer, text) to authenticated;

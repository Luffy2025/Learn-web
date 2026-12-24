-- Sunrise: the core's things earned by play (decision 0012) and the Farm's stage 5b3a: the merchant's wares (six farm
-- things for Build) (docs/design/CORE_EARNED_THINGS_PRD.md; docs/design/GARDEN_FARM_PRD.md, "5b3")
--
-- The core: `earned` (the things earned by play each player has, read by its owner only) and `earn_item` (internal:
-- called only by a feature's own server function after it has checked its price; its sources a fixed list of play
-- sources, never a paid one). The farm: the travelling merchant brings one ware a visit (a farm thing for Build) in a
-- fixed turn, or the one you asked for; bought once for acorns and eggs or duck eggs, then yours in Build.
-- Run it after update 54. Safe to run more than once. It copies 53's farm_merchant_open_at, farm_merchant_json_at and
-- farm_merchant_buy, and 54's farm_tester: after running update 51, 52, 53 or 54 again, run this one again. In
-- Supabase's SQL editor choose "Run without RLS" if it asks: every table here turns it on itself.

-- (update 54 first: this copies its farm_tester; stopped before anything changes when it isn't there)
do $$
begin
  if not exists (select 1 from pg_proc where proname = 'farm_tester' and prosrc like '%tool = ''grow''%') then
    raise exception 'Run update 54 first (supabase/updates/update-54-farm-testers-grow.sql), then this one.';
  end if;
end $$;

-- ----- The core: things earned by play (decision 0012) -----
create table if not exists earned (
  user_id uuid not null references profiles (id) on delete cascade,
  item text not null check (item ~ '^[a-z]+\.[a-zA-Z0-9_]{1,60}$'),
  source text not null check (source in ('farm_merchant', 'farm_testing')),
  got_at timestamptz not null default now(),
  primary key (user_id, item)
);
alter table earned enable row level security;
drop policy if exists "your earned things" on earned;
create policy "your earned things" on earned for select to authenticated using (user_id = auth.uid());
revoke insert, update, delete, truncate, references, trigger on earned from authenticated, anon;
revoke select on earned from anon;
-- (a thing earned: only a feature's own server function calls it, after checking its price; twice is once)
create or replace function earn_item(who uuid, item text, source text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if who is null or item is null or item !~ '^[a-z]+\.[a-zA-Z0-9_]{1,60}$' then raise exception 'That isn''t a thing to earn.'; end if;
  if source is null or source not in ('farm_merchant', 'farm_testing') then raise exception 'That isn''t a way to earn things.'; end if;
  insert into earned (user_id, item, source) values (who, earn_item.item, earn_item.source) on conflict do nothing;
end $$;
revoke execute on function earn_item(uuid, text, text) from public, anon, authenticated;

-- ----- The merchant's wares: the numbers model's rows (read by everyone signed in) -----
create table if not exists farm_ware_kinds (
  id text primary key check (id ~ '^[a-z_]{1,30}$'),
  item text check (item is null or item ~ '^[a-z]+\.[a-zA-Z0-9_]{1,60}$'),
  kind text not null check (kind in ('thing', 'look')),
  name text not null check (char_length(name) between 1 and 30),
  one text not null check (char_length(one) between 1 and 40),
  level integer not null check (level between 1 and 100),
  acorns bigint not null check (acorns >= 0),
  good text check (good is null or good ~ '^goods\.[a-z_]{1,30}$'),
  goods integer check (goods is null or goods >= 1),
  sort integer not null default 0
);
alter table farm_ware_kinds enable row level security;
drop policy if exists "the ware kinds" on farm_ware_kinds;
create policy "the ware kinds" on farm_ware_kinds for select to authenticated using (true);
revoke insert, update, delete, truncate, references, trigger on farm_ware_kinds from authenticated, anon;
-- (each visit's ware fixed when it's first seen, the next's then too; one asked for, and the visit it was asked in)
alter table farm_farms add column if not exists merchant_ware text;
alter table farm_farms add column if not exists merchant_ware_next text;
alter table farm_farms add column if not exists merchant_ware_asked text;
alter table farm_farms add column if not exists merchant_ware_asked_visit integer;

-- (the numbers model's rows for update 55: node tools/farm-economy.mjs --sql55; don't edit by hand)
insert into farm_ware_kinds (id, item, kind, name, one, level, acorns, good, goods, sort) values
  ('beehive', 'garden.farm_beehive', 'thing', 'Straw beehive', 'a straw beehive', 16, 100, 'goods.egg', 15, 1),
  ('farm_sign', 'garden.farm_sign', 'thing', 'Farm sign', 'a farm sign', 19, 110, 'goods.duck_egg', 15, 2),
  ('hay_cart', 'garden.farm_hay_cart', 'thing', 'Hay cart', 'a hay cart', 22, 130, 'goods.egg', 20, 3),
  ('dovecote', 'garden.farm_dovecote', 'thing', 'Dovecote', 'a dovecote', 26, 150, 'goods.duck_egg', 20, 4),
  ('stone_well', 'garden.farm_well', 'thing', 'Stone well', 'a stone well', 30, 170, 'goods.egg', 25, 5),
  ('wind_pump', 'garden.farm_wind_pump', 'thing', 'Garden wind pump', 'a garden wind pump', 34, 200, 'goods.duck_egg', 25, 6)
on conflict (id) do update set item = excluded.item, kind = excluded.kind, name = excluded.name, one = excluded.one, level = excluded.level, acorns = excluded.acorns, good = excluded.good, goods = excluded.goods, sort = excluded.sort;
-- (end of the numbers model's rows for update 55)

-- (a ware you have: a thing when it's in `earned`)
create or replace function farm_ware_had(me uuid, ware_id text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from farm_ware_kinds k join earned e on e.item = k.item where k.id = ware_id and k.kind = 'thing' and e.user_id = me)
$$;
revoke execute on function farm_ware_had(uuid, text) from public, anon, authenticated;
-- (giving one: the merchant's buy and the testers' give, one way)
create or replace function farm_ware_give(me uuid, ware_id text, source text) returns void
language plpgsql security definer set search_path = public as $$
declare
  k farm_ware_kinds;
begin
  select * into k from farm_ware_kinds where id = ware_id;
  if not found or k.kind <> 'thing' then raise exception 'There''s nothing like that.'; end if;
  perform earn_item(me, k.item, source);
end $$;
revoke execute on function farm_ware_give(uuid, text, text) from public, anon, authenticated;
-- (the turn: of the wares open to your level you haven't got, in order, the first after `after` (round again; none:
-- the first), never `other` while another is left; null: none left. grow.js's wareTurn, the numbers model's)
create or replace function farm_ware_after(me uuid, after text, other text) returns text
language sql stable security definer set search_path = public as $$
  with lv as (select level from farm_farms where owner = me),
  left_ as (select k.id, k.sort from farm_ware_kinds k, lv where k.kind = 'thing' and k.level <= lv.level and not farm_ware_had(me, k.id)),
  pool as (select l.id, l.sort from left_ l where other is null or l.id <> other or (select count(*) from left_) <= 1)
  select coalesce(
    (select p.id from pool p where p.sort > (select k.sort from farm_ware_kinds k where k.id = after) order by p.sort limit 1),
    (select p.id from pool p order by p.sort limit 1))
$$;
revoke execute on function farm_ware_after(uuid, text, text) from public, anon, authenticated;

-- ----- The merchant opened: a copy of 53's, its ware too -----
create or replace function farm_merchant_open_at(me uuid, at timestamptz) returns void
language plpgsql security definer set search_path = public as $$
declare
  f farm_farms;
  c record;
  k integer;
  d text;
  dn text;
  wv text;
  wn text;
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
    -- (stage 5b3a: its ware: the one asked for, else the last visit's next, else the turn's after the last; the next's then)
    wv := case when f.merchant_ware_asked is not null and not farm_ware_had(me, f.merchant_ware_asked) then f.merchant_ware_asked
      when f.merchant_ware_next is not null and not farm_ware_had(me, f.merchant_ware_next) then f.merchant_ware_next
      else farm_ware_after(me, f.merchant_ware, null) end;
    wn := case when wv is null then null else farm_ware_after(me, wv, wv) end;
    update farm_farms set merchant_ware = wv, merchant_ware_next = wn, merchant_ware_asked = null where owner = me;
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

-- ----- What the merchant has: a copy of 53's, its ware in fields of its own -----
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
  ware text;
  next_ware text;
  ware_card jsonb;
  next_ware_card jsonb;
  asked text;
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
  -- (stage 5b3a: the ware: this visit's (a visit not looked at yet: what it will be) and the next's (the one asked for
  -- first); in fields of their own, never in the lists an older page reads)
  asked := case when f.merchant_ware_asked is not null and not farm_ware_had(me, f.merchant_ware_asked) then f.merchant_ware_asked end;
  if here and f.merchant_visit is not distinct from c_visit then
    ware := f.merchant_ware;
    next_ware := coalesce(asked, f.merchant_ware_next);
  elsif here then
    ware := coalesce(asked, case when f.merchant_ware_next is not null and not farm_ware_had(me, f.merchant_ware_next) then f.merchant_ware_next end, farm_ware_after(me, f.merchant_ware, null));
    next_ware := case when ware is null then null else farm_ware_after(me, ware, ware) end;
  else
    next_ware := coalesce(asked, case when f.merchant_ware_next is not null and not farm_ware_had(me, f.merchant_ware_next) then f.merchant_ware_next end, farm_ware_after(me, f.merchant_ware, null));
  end if;
  select jsonb_build_object('thing', 'ware:' || x.id, 'ware', x.id, 'item', x.item, 'kind', x.kind, 'name', x.name, 'one', x.one, 'acorns', x.acorns, 'good', x.good, 'goods', x.goods) into ware_card
    from farm_ware_kinds x where x.id = ware and not farm_ware_had(me, x.id);
  select jsonb_build_object('thing', 'ware:' || x.id, 'ware', x.id, 'item', x.item, 'kind', x.kind, 'name', x.name, 'one', x.one, 'acorns', x.acorns, 'good', x.good, 'goods', x.goods, 'asked', x.id = asked) into next_ware_card
    from farm_ware_kinds x where x.id = next_ware and not farm_ware_had(me, x.id);
  select jsonb_build_object('thing', 'deco:' || x.id, 'deco', x.id, 'name', x.name, 'one', x.one, 'acorns', x.acorns, 'good', x.good, 'goods', x.goods) into card
    from farm_decoration_kinds x where x.id = deco and not exists (select 1 from farm_decorations y where y.owner = me and y.decoration = x.id);
  select jsonb_build_object('thing', 'deco:' || x.id, 'deco', x.id, 'name', x.name, 'one', x.one, 'acorns', x.acorns, 'good', x.good, 'goods', x.goods) into next_card
    from farm_decoration_kinds x where x.id = next_deco and not exists (select 1 from farm_decorations y where y.owner = me and y.decoration = x.id);
  return jsonb_build_object('day', case when here then 2 else 3 end, 'visit', c_visit, 'here', here,
    'until', case when here then c_until end,
    'stock', case when crop is null then '[]'::jsonb else jsonb_build_array(jsonb_build_object('thing', 'rare:' || crop, 'crop', crop, 'acorns', 90)) end,
    'next', case when next_crop is null then '[]'::jsonb else jsonb_build_array(jsonb_build_object('thing', 'rare:' || next_crop, 'crop', next_crop, 'acorns', 90)) end,
    'deco', card, 'deco_next', next_card,
    'decos_left', (select count(*) from farm_decoration_kinds x where not exists (select 1 from farm_decorations y where y.owner = me and y.decoration = x.id)),
    'ware', ware_card, 'ware_next', next_ware_card,
    'wares_left', (select count(*) from farm_ware_kinds x where not farm_ware_had(me, x.id)),
    'wares_turn', coalesce((select jsonb_agg(jsonb_build_object('ware', x.id, 'name', x.name, 'level', x.level, 'kind', x.kind) order by x.sort) from farm_ware_kinds x where not farm_ware_had(me, x.id)), '[]'),
    'ware_asked_now', f.merchant_ware_asked_visit is not distinct from f.merchant_visit and f.merchant_ware_asked is not null
      and not (here and f.merchant_visit is distinct from c_visit));
end $$;
revoke execute on function farm_merchant_json_at(uuid, timestamptz) from public, anon, authenticated;

-- ----- Buying from the merchant: a copy of 53's, a ware too -----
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
  -- (stage 5b3a: a ware you have: said so first)
  if thing like 'ware:%' then
    select * into wk from farm_ware_kinds where id = substr(thing, 6);
    if found and farm_ware_had(me, wk.id) then raise exception 'You have the % already: it''s in Build.', lower(wk.name); end if;
  end if;
  m := case when grace then farm_merchant_json_at(me, f.merchant_until - interval '1 second') else farm_merchant_json(me) end;
  if not (m ->> 'here')::boolean then raise exception 'The merchant is away now: it comes back at a random time.'; end if;
  select x into it from jsonb_array_elements(m -> 'stock' || case when jsonb_typeof(m -> 'deco') = 'object' then jsonb_build_array(m -> 'deco') else '[]'::jsonb end
    || case when jsonb_typeof(m -> 'ware') = 'object' then jsonb_build_array(m -> 'ware') else '[]'::jsonb end) x where x ->> 'thing' = thing;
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
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('bought', thing));
end $$;
revoke execute on function farm_merchant_buy(text, text) from public, anon;
grant execute on function farm_merchant_buy(text, text) to authenticated;

-- ----- Asking the merchant for a ware next: any open ware you haven't got but this visit's, once a visit -----
create or replace function farm_merchant_ask(ware text, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  a jsonb;
  k farm_ware_kinds;
  m jsonb;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  if f.paddock is null then raise exception 'Get the paddock first: it''s in the Shop''s Ranch part.'; end if;
  perform farm_merchant_open(me);
  select * into f from farm_farms where owner = me;
  select * into k from farm_ware_kinds x where x.id = farm_merchant_ask.ware and x.kind = 'thing';
  if not found then raise exception 'There''s nothing like that.'; end if;
  if farm_ware_had(me, k.id) then raise exception 'You have the % already: it''s in Build.', lower(k.name); end if;
  if k.level > f.level then raise exception 'The % comes from level %.', lower(k.name), k.level; end if;
  m := farm_merchant_json(me);
  if (m ->> 'here')::boolean and m -> 'ware' ->> 'ware' = k.id then raise exception 'The % is here now: buy it in the Merchant tab.', lower(k.name); end if;
  if f.merchant_ware_asked is not null and f.merchant_ware_asked_visit is not distinct from f.merchant_visit then
    raise exception 'You''ve asked for one this visit already: the next visit brings it.';
  end if;
  update farm_farms set merchant_ware_asked = k.id, merchant_ware_asked_visit = f.merchant_visit where owner = me;
  perform farm_mark_day(me);
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('asked', k.id));
end $$;
revoke execute on function farm_merchant_ask(text, text) from public, anon;
grant execute on function farm_merchant_ask(text, text) to authenticated;

-- ----- The testers' panel: a copy of 54's farm_tester, giving a ware too -----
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
    if arg ? 'deco' or arg ? 'ware' then num := 1; end if;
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
    update farm_tricked set started = started - shift where owner = me;
    update farm_animals set grown_at = grown_at - shift, bought_at = bought_at - shift where owner = me;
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
        shift := make_interval(secs => ceil((1 - g) * (case when gp.cycle > 0 and gc.regrow > 0 then gc.regrow else gc.grow end)
          * coalesce((select k.time from farm_tiers k where k.tier = gp.start_tier), 1)) + 1);
        update farm_picks set started = started - shift where owner = me and plot = gp.plot and started = gp.started;
        update farm_tricked set started = started - shift where owner = me and plot = gp.plot and started = gp.started;
        update farm_plots set started = started - shift where owner = me and plot = gp.plot;
        grown := grown + 1;
      end if;
    end loop;
  else
    raise exception 'The farm can''t do that.';
  end if;
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('tested', tool, 'hours', h, 'grown', grown));
end $$;
revoke execute on function farm_tester(text, jsonb, text) from public, anon;
grant execute on function farm_tester(text, jsonb, text) to authenticated;

-- ----- A farm already in a visit when this runs: that visit's ware and the next (never a visit with none shown) -----
update farm_farms set merchant_ware = farm_ware_after(owner, null, null)
  where paddock is not null and merchant_visit is not null and merchant_visit = merchant_clock and farm_now() < merchant_until and merchant_ware is null;
update farm_farms set merchant_ware_next = farm_ware_after(owner, merchant_ware, merchant_ware)
  where paddock is not null and merchant_ware is not null and merchant_ware_next is null;

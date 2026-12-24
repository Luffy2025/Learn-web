-- Sunrise: the Farm's stage 5b3b: the rare looks (docs/design/GARDEN_FARM_PRD.md, "5b3"; GARDEN_FARM_TASKS.md, 5b3b)
--
-- Six rare looks join the merchant's wares (a speckled hen, a blue duck, a black sheep, a ginger cow, a spotted pig, a
-- chocolate alpaca): each in the wares' turn with the farm things, bought once for its acorns and its kind's own
-- farm-gold price (no goods): a young animal of that kind with its own colouring, the same goods at the same pace,
-- outside the ranch's 30 animals (at most 36). An animal's `look` is the ware's id; your friends see it.
-- Run it after update 55. Safe to run more than once. It copies 49's farm_buy_animal, 52's farm_ranch_json and 55's
-- farm_ware_had, farm_ware_give, farm_ware_after, farm_merchant_buy and farm_merchant_ask: after running update 49, 52
-- or 55 again, run this one again. In Supabase's SQL editor choose "Run without RLS" if it asks.

-- (update 55 first: this copies its ware functions; stopped before anything changes when it isn't there)
do $$
begin
  if not exists (select 1 from pg_proc where proname = 'farm_ware_give') then
    raise exception 'Run update 55 first (supabase/updates/update-55-earned-farm-wares.sql), then this one.';
  end if;
end $$;

-- ----- The rare looks: the numbers model's rows; an animal's look (the ware's id: one of each a farm) -----
-- (the numbers model's rows for update 56: node tools/farm-economy.mjs --sql56; don't edit by hand)
insert into farm_ware_kinds (id, item, kind, name, one, level, acorns, good, goods, sort) values
  ('speckled_hen', 'animal.chicken', 'look', 'Speckled hen', 'a speckled hen', 16, 100, null, null, 7),
  ('blue_duck', 'animal.duck', 'look', 'Blue duck', 'a blue duck', 18, 110, null, null, 8),
  ('black_sheep', 'animal.sheep', 'look', 'Black sheep', 'a black sheep', 22, 130, null, null, 9),
  ('ginger_cow', 'animal.cow', 'look', 'Ginger cow', 'a ginger cow', 26, 150, null, null, 10),
  ('spotted_pig', 'animal.pig', 'look', 'Spotted pig', 'a spotted pig', 30, 170, null, null, 11),
  ('chocolate_alpaca', 'animal.alpaca', 'look', 'Chocolate alpaca', 'a chocolate alpaca', 34, 200, null, null, 12)
on conflict (id) do update set item = excluded.item, kind = excluded.kind, name = excluded.name, one = excluded.one, level = excluded.level, acorns = excluded.acorns, good = excluded.good, goods = excluded.goods, sort = excluded.sort;
-- (end of the numbers model's rows for update 56)
-- (written only by farm_ware_give, which gives a look to an animal of its own kind: players can't write farm_animals)
alter table farm_animals add column if not exists look text references farm_ware_kinds (id);
create unique index if not exists farm_animals_look on farm_animals (owner, look) where look is not null;

-- ----- A copy of 55's farm_ware_had: a look when you have an animal with it -----
create or replace function farm_ware_had(me uuid, ware_id text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from farm_ware_kinds k join earned e on e.item = k.item where k.id = ware_id and k.kind = 'thing' and e.user_id = me)
    or exists (select 1 from farm_ware_kinds k join farm_animals a on a.look = k.id where k.id = ware_id and k.kind = 'look' and a.owner = me)
$$;
revoke execute on function farm_ware_had(uuid, text) from public, anon, authenticated;
-- (a copy of 55's farm_ware_give: a look: a young animal of its kind with it (named as a bought one; the paddock if
-- there's room, else the meadow), outside the 30 animals; given twice: still one; never without the paddock. Under the
-- farm's lock (the merchant's buy, the testers' give))
create or replace function farm_ware_give(me uuid, ware_id text, source text) returns void
language plpgsql security definer set search_path = public as $$
declare
  k farm_ware_kinds;
  f farm_farms;
  ak farm_animal_kinds;
  new_id integer;
  nm text;
  where_ text;
begin
  select * into k from farm_ware_kinds where id = ware_id;
  if not found or k.kind not in ('thing', 'look') then raise exception 'There''s nothing like that.'; end if;
  if k.kind = 'thing' then
    perform earn_item(me, k.item, source);
    return;
  end if;
  if exists (select 1 from farm_animals x where x.owner = me and x.look = k.id) then return; end if;
  select * into f from farm_farms where owner = me;
  if f.paddock is null then raise exception 'Get the paddock first: it''s in the Shop''s Ranch part.'; end if;
  select * into ak from farm_animal_kinds x where 'animal.' || x.kind = k.item;
  if not found then raise exception 'There''s nothing like that.'; end if;
  perform farm_ranch_settle(me);
  where_ := case when (select count(*) from farm_animals x where x.owner = me and x.place = 'paddock') < 4 + 2 * f.paddock_room then 'paddock' else 'meadow' end;
  new_id := coalesce((select max(x.id) from farm_animals x where x.owner = me), 0) + 1;
  select n.name into nm from farm_ranch_names n where not exists (select 1 from farm_animals x where x.owner = me and x.name = n.name) order by n.sort limit 1;
  if nm is null then select n.name into nm from farm_ranch_names n order by n.sort limit 1; end if;
  insert into farm_animals (owner, id, kind, name, favourite, bought_at, grown_at, place, look)
    values (me, new_id, ak.kind, nm, not exists (select 1 from farm_animals x where x.owner = me), farm_now(), to_timestamp(floor(extract(epoch from farm_now())) + 259200), where_, k.id);
end $$;
revoke execute on function farm_ware_give(uuid, text, text) from public, anon, authenticated;
-- (a copy of 55's farm_ware_after: the looks in the turn with the things)
create or replace function farm_ware_after(me uuid, after text, other text) returns text
language sql stable security definer set search_path = public as $$
  with lv as (select level from farm_farms where owner = me),
  left_ as (select k.id, k.sort from farm_ware_kinds k, lv where k.kind in ('thing', 'look') and k.level <= lv.level and not farm_ware_had(me, k.id)),
  pool as (select l.id, l.sort from left_ l where other is null or l.id <> other or (select count(*) from left_) <= 1)
  select coalesce(
    (select p.id from pool p where p.sort > (select k.sort from farm_ware_kinds k where k.id = after) order by p.sort limit 1),
    (select p.id from pool p order by p.sort limit 1))
$$;
revoke execute on function farm_ware_after(uuid, text, text) from public, anon, authenticated;

-- ----- A copy of 52's farm_ranch_json: each animal's look (your friends see it) -----
create or replace function farm_ranch_json(owner_id uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select case when f.paddock is null then null else jsonb_build_object('paddock', f.paddock, 'trough', f.trough,
    'settled_at', extract(epoch from f.settled_at)::bigint, 'trough_out', case when f.trough_out is null then null else extract(epoch from f.trough_out)::bigint end,
    'room', 4 + 2 * f.paddock_room,
    'animals', coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'kind', a.kind, 'name', a.name, 'favourite', a.favourite,
      'grown_at', extract(epoch from a.grown_at)::bigint, 'place', a.place, 'progress', a.progress, 'goods', a.goods, 'look', a.look) order by a.favourite desc, a.id)
      from farm_animals a where a.owner = f.owner), '[]'),
    'decorations', coalesce((select jsonb_agg(d.decoration order by k.sort) from farm_decorations d join farm_decoration_kinds k on k.id = d.decoration where d.owner = f.owner), '[]')) end
  from farm_farms f where f.owner = owner_id
$$;
revoke execute on function farm_ranch_json(uuid) from public, anon, authenticated;

-- ----- A copy of 49's farm_buy_animal: the 30 counts ordinary animals only (a rare look is outside it) -----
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

-- ----- Asking the merchant for a ware next: a copy of 55's, a look too -----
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
  select * into k from farm_ware_kinds x where x.id = farm_merchant_ask.ware and x.kind in ('thing', 'look');
  if not found then raise exception 'There''s nothing like that.'; end if;
  if farm_ware_had(me, k.id) then
    if k.kind = 'look' then raise exception 'You have the % already.', lower(k.name); end if;
    raise exception 'You have the % already: it''s in Build.', lower(k.name);
  end if;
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

-- ----- A farm already in a visit when this runs: a ware where all its things were had (a look now in the turn) -----
update farm_farms set merchant_ware = farm_ware_after(owner, null, null)
  where paddock is not null and merchant_visit is not null and merchant_visit = merchant_clock and farm_now() < merchant_until and merchant_ware is null;
update farm_farms set merchant_ware_next = farm_ware_after(owner, merchant_ware, merchant_ware)
  where paddock is not null and merchant_ware is not null and merchant_ware_next is null;

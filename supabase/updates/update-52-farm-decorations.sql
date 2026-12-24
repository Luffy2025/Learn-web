-- Sunrise: the Farm, stage 5b2: the paddock's decorations
-- (docs/design/GARDEN_FARM_PRD.md, "The contract: stage 5b", 5b2's contract)
--
-- Six decorations for the paddock, looks only, each opening at an animal's level and bought once from the travelling
-- merchant for acorns and eggs or duck eggs (ordinary ones: a giant good is never taken): one a visit in a fixed turn
-- (the ones open to your level you haven't got, the first after the last visit's), fixed when the visit starts with the
-- next visit's, so each comes back within as many visits as you have left to get. Your friends see them.
-- Run it after update 51. Safe to run more than once. It copies 51's farm_merchant_open, farm_merchant_json and
-- farm_merchant_buy, and 49's farm_ranch_json: after running update 49 or 51 again, run this one again.

-- ----- The decorations: the numbers model's rows (read by everyone signed in); the ones each farm has (internal) -----
create table if not exists farm_decoration_kinds (
  id text primary key check (id ~ '^[a-z_]{1,20}$'),
  name text not null check (char_length(name) between 1 and 30),
  one text not null check (char_length(one) between 1 and 40),
  level integer not null check (level between 1 and 100),
  acorns bigint not null check (acorns >= 0),
  good text not null check (good ~ '^goods\.[a-z_]{1,30}$'),
  goods integer not null check (goods >= 1),
  sort integer not null default 0
);
alter table farm_decoration_kinds enable row level security;
drop policy if exists "the decoration kinds" on farm_decoration_kinds;
create policy "the decoration kinds" on farm_decoration_kinds for select to authenticated using (true);
revoke insert, update, delete, truncate, references, trigger on farm_decoration_kinds from authenticated, anon;
create table if not exists farm_decorations (
  owner uuid not null references profiles (id) on delete cascade,
  decoration text not null references farm_decoration_kinds (id),
  at timestamptz not null default now(),
  primary key (owner, decoration)
);
alter table farm_decorations enable row level security;
revoke all on farm_decorations from authenticated, anon;
-- (each visit's decoration fixed when it starts, the next visit's chosen then too)
alter table farm_farms add column if not exists merchant_deco text;
alter table farm_farms add column if not exists merchant_deco_next text;

-- (the numbers model's rows for update 52: node tools/farm-economy.mjs --sql52; don't edit by hand)
insert into farm_decoration_kinds (id, name, one, level, acorns, good, goods, sort) values
  ('flower_box', 'Flower box', 'a flower box', 15, 60, 'goods.egg', 12, 1),
  ('water_tub', 'Water tub', 'a water tub for the ducks', 17, 75, 'goods.duck_egg', 12, 2),
  ('bench', 'Bench', 'a bench', 20, 90, 'goods.egg', 18, 3),
  ('bunting', 'Bunting', 'bunting', 24, 105, 'goods.duck_egg', 18, 4),
  ('scarecrow', 'Scarecrow', 'a scarecrow', 28, 120, 'goods.egg', 24, 5),
  ('weathervane', 'Weathervane', 'a weathervane', 32, 150, 'goods.duck_egg', 24, 6)
on conflict (id) do update set name = excluded.name, one = excluded.one, level = excluded.level, acorns = excluded.acorns, good = excluded.good, goods = excluded.goods, sort = excluded.sort;
-- (end of the numbers model's rows for update 52)

-- ----- The merchant's turn (stage 5b2): of the decorations open to your level you haven't got, in order, the first after
-- `after` (round again from the first; none: the first), never `other` while another is left; null: none left. One rule
-- with grow.js's decoTurn and the numbers model's -----
create or replace function farm_deco_after(me uuid, after text, other text) returns text
language sql stable security definer set search_path = public as $$
  with lv as (select level from farm_farms where owner = me),
  left_ as (select k.id, k.sort from farm_decoration_kinds k, lv where k.level <= lv.level
    and not exists (select 1 from farm_decorations x where x.owner = me and x.decoration = k.id)),
  pool as (select l.id, l.sort from left_ l where other is null or l.id <> other or (select count(*) from left_) <= 1)
  select coalesce(
    (select p.id from pool p where p.sort > (select k.sort from farm_decoration_kinds k where k.id = after) order by p.sort limit 1),
    (select p.id from pool p order by p.sort limit 1))
$$;
revoke execute on function farm_deco_after(uuid, text, text) from public, anon, authenticated;

-- ----- The merchant: a copy of 51's farm_merchant_open with the visit's decoration -----
create or replace function farm_merchant_open(me uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  f farm_farms;
  p integer;
  v integer;
  d text;
  dn text;
begin
  select * into f from farm_farms where owner = me;
  if f.paddock is null or f.merchant_day is not distinct from farm_day() then return; end if;
  p := f.merchant_days + 1;
  v := (p - 1) / 3;
  -- (stage 5b2: a new visit's decoration: the last one's next if you still haven't got it, else the turn's after the last
  -- visit's; its next then too (the first after it, other than it); the same visit: as they are)
  if f.merchant_visit is distinct from v then
    d := case when f.merchant_visit = v - 1 and f.merchant_deco_next is not null
        and not exists (select 1 from farm_decorations x where x.owner = me and x.decoration = f.merchant_deco_next) then f.merchant_deco_next
      else farm_deco_after(me, f.merchant_deco, null) end;
    dn := case when d is null then null else farm_deco_after(me, d, d) end;
  else
    d := f.merchant_deco;
    dn := f.merchant_deco_next;
  end if;
  update farm_farms set merchant_days = p, merchant_day = farm_day(),
    merchant_crop = case when f.merchant_visit is not distinct from v then f.merchant_crop
      else coalesce(case when f.merchant_visit = v - 1 then f.merchant_next end, farm_rare_crop(date '2026-01-01' + v * 7, f.level)) end,
    merchant_next = case when f.merchant_visit is not distinct from v then f.merchant_next else farm_rare_crop(date '2026-01-01' + (v + 1) * 7, f.level) end,
    merchant_visit = v, merchant_deco = d, merchant_deco_next = dn
    where owner = me;
end $$;
revoke execute on function farm_merchant_open(uuid) from public, anon, authenticated;

-- ----- A copy of 51's farm_merchant_json: the decoration in its stock and next; decorations left -----
create or replace function farm_merchant_json(me uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  f farm_farms;
  p integer;
  v integer;
  crop text;
  next_crop text;
  deco text;
  next_deco text;
  card jsonb;
  next_card jsonb;
begin
  select * into f from farm_farms where owner = me;
  if f.paddock is null then return null; end if;
  p := f.merchant_days + case when f.merchant_day is distinct from farm_day() then 1 else 0 end;
  v := (p - 1) / 3;
  -- (this visit's fixed crop; a visit not opened yet today: the one chosen as next when the last began (a page open past
  -- midnight sees what it will be sold), else by the turn at your level)
  crop := case when f.merchant_visit is not distinct from v then f.merchant_crop
    when f.merchant_visit = v - 1 and f.merchant_next is not null then f.merchant_next
    else farm_rare_crop(date '2026-01-01' + v * 7, f.level) end;
  next_crop := case when f.merchant_visit is not distinct from v then f.merchant_next else farm_rare_crop(date '2026-01-01' + (v + 1) * 7, f.level) end;
  -- (stage 5b2: this visit's decoration and the next's, as farm_merchant_open fixes them (a visit not opened yet today:
  -- what it will be); shown while you haven't got them)
  deco := case when f.merchant_visit is not distinct from v then f.merchant_deco
    when f.merchant_visit = v - 1 and f.merchant_deco_next is not null
      and not exists (select 1 from farm_decorations x where x.owner = me and x.decoration = f.merchant_deco_next) then f.merchant_deco_next
    else farm_deco_after(me, f.merchant_deco, null) end;
  next_deco := case when f.merchant_visit is not distinct from v then f.merchant_deco_next when deco is null then null else farm_deco_after(me, deco, deco) end;
  select jsonb_build_object('thing', 'deco:' || k.id, 'deco', k.id, 'name', k.name, 'one', k.one, 'acorns', k.acorns, 'good', k.good, 'goods', k.goods) into card
    from farm_decoration_kinds k where k.id = deco and not exists (select 1 from farm_decorations x where x.owner = me and x.decoration = k.id);
  select jsonb_build_object('thing', 'deco:' || k.id, 'deco', k.id, 'name', k.name, 'one', k.one, 'acorns', k.acorns, 'good', k.good, 'goods', k.goods) into next_card
    from farm_decoration_kinds k where k.id = next_deco and not exists (select 1 from farm_decorations x where x.owner = me and x.decoration = k.id);
  -- (the decoration in fields of its own, never in `stock`/`next`: a page from before 5b2 (the live site's, on the same
  -- database) reads every stock item as a rare seed; the stage review's M1)
  return jsonb_build_object('day', p, 'visit', v, 'here', (p - 1) % 3 < 2,
    'stock', case when crop is null then '[]'::jsonb else jsonb_build_array(jsonb_build_object('thing', 'rare:' || crop, 'crop', crop, 'acorns', 90)) end,
    'next', case when next_crop is null then '[]'::jsonb else jsonb_build_array(jsonb_build_object('thing', 'rare:' || next_crop, 'crop', next_crop, 'acorns', 90)) end,
    'deco', card, 'deco_next', next_card,
    'decos_left', (select count(*) from farm_decoration_kinds k where not exists (select 1 from farm_decorations x where x.owner = me and x.decoration = k.id)));
end $$;
revoke execute on function farm_merchant_json(uuid) from public, anon, authenticated;

-- ----- A copy of 51's farm_merchant_buy: a decoration too -----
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
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  if f.paddock is null then raise exception 'Get the paddock first: it''s in the Shop''s Ranch part.'; end if;
  perform farm_merchant_open(me); -- (a page open past midnight: today counted)
  -- (stage 5b2: a decoration you have: said so, before anything else)
  if thing like 'deco:%' then
    select * into k from farm_decoration_kinds where id = substr(thing, 6);
    if found and exists (select 1 from farm_decorations x where x.owner = me and x.decoration = k.id) then raise exception 'You have the % already.', lower(k.name); end if;
  end if;
  m := farm_merchant_json(me);
  if not (m ->> 'here')::boolean then raise exception 'The merchant is away today: back the next day you play.'; end if;
  select x into it from jsonb_array_elements(m -> 'stock' || case when jsonb_typeof(m -> 'deco') = 'object' then jsonb_build_array(m -> 'deco') else '[]'::jsonb end) x where x ->> 'thing' = thing;
  if it is null then raise exception 'The merchant hasn''t that today.'; end if;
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

-- ----- A copy of 49's farm_ranch_json: the decorations you have (your friends see them) -----
create or replace function farm_ranch_json(owner_id uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select case when f.paddock is null then null else jsonb_build_object('paddock', f.paddock, 'trough', f.trough,
    'settled_at', extract(epoch from f.settled_at)::bigint, 'trough_out', case when f.trough_out is null then null else extract(epoch from f.trough_out)::bigint end,
    'room', 4 + 2 * f.paddock_room,
    'animals', coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'kind', a.kind, 'name', a.name, 'favourite', a.favourite,
      'grown_at', extract(epoch from a.grown_at)::bigint, 'place', a.place, 'progress', a.progress, 'goods', a.goods) order by a.favourite desc, a.id)
      from farm_animals a where a.owner = f.owner), '[]'),
    'decorations', coalesce((select jsonb_agg(d.decoration order by k.sort) from farm_decorations d join farm_decoration_kinds k on k.id = d.decoration where d.owner = f.owner), '[]')) end
  from farm_farms f where f.owner = owner_id
$$;
revoke execute on function farm_ranch_json(uuid) from public, anon, authenticated;

-- ----- A farm already in a visit when this runs: that visit's decoration and the next (never a visit with none shown) -----
update farm_farms set merchant_deco = farm_deco_after(owner, null, null)
  where paddock is not null and merchant_visit is not null and merchant_deco is null;
update farm_farms set merchant_deco_next = farm_deco_after(owner, merchant_deco, merchant_deco)
  where paddock is not null and merchant_visit is not null and merchant_deco is not null and merchant_deco_next is null;


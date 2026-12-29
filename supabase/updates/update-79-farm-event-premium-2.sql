-- Sunrise: the farm's events, the premium side's lanterns (docs/design/GARDEN_FARM_PRD.md, "The contract: stage 7c2",
-- 7c2b)
--
-- The premium side's last row: step 8's red paper lanterns for the paddock (a paddock decoration of its own: never the
-- merchant's, never "Merchant's friend"; waiting, unclaimed, until you have the paddock). With it every premium row is
-- there, so players can buy the premium side (before 6 February 2027). Supabase's GitHub link runs it when main gets
-- the stage's page; by hand: after update 78. Safe to run more than once.

-- (update 78 first; stopped before anything changes when it isn't there)
do $$
begin
  if to_regclass('public.farm_event_premium_steps') is null then
    raise exception 'Run update 78 first (supabase/updates/update-78-farm-event-premium.sql), then this one.';
  end if;
end $$;

-- ----- The paddock's decorations: an event's own (never sold by the merchant); the rows -----
alter table farm_decoration_kinds add column if not exists event text;
-- (the numbers model's rows for update 79: node tools/farm-economy.mjs --sql79; don't edit by hand)
insert into farm_decoration_kinds (id, name, one, level, acorns, good, goods, sort, event) values
  ('lanterns_red', 'Red paper lanterns', 'red paper lanterns', 5, 0, 'goods.egg', 1, 7, 'lunar')
on conflict (id) do update set name = excluded.name, one = excluded.one, level = excluded.level, acorns = excluded.acorns, good = excluded.good, goods = excluded.goods, sort = excluded.sort, event = excluded.event;
insert into farm_event_premium_steps (kind, step, what, item, sort) values
  ('lunar', 8, 'deco', 'lanterns_red', 6)
on conflict (kind, step, item) do update set what = excluded.what, sort = excluded.sort;
-- (end of the numbers model's rows for update 79)

-- ----- The merchant's decoration turn: a copy of the latest farm_deco_after, an event's left out -----
create or replace function farm_deco_after(me uuid, after text, other text) returns text
language sql stable security definer set search_path = public as $$
  with lv as (select level from farm_farms where owner = me),
  left_ as (select k.id, k.sort from farm_decoration_kinds k, lv where k.level <= lv.level and k.event is null -- (update 79: an event's never the merchant's)
    and not exists (select 1 from farm_decorations x where x.owner = me and x.decoration = k.id)),
  pool as (select l.id, l.sort from left_ l where other is null or l.id <> other or (select count(*) from left_) <= 1)
  select coalesce(
    (select p.id from pool p where p.sort > (select k.sort from farm_decoration_kinds k where k.id = after) order by p.sort limit 1),
    (select p.id from pool p order by p.sort limit 1))
$$;
revoke execute on function farm_deco_after(uuid, text, text) from public, anon, authenticated;

-- ----- The merchant as the page sees it: a copy of the latest farm_merchant_json_at, an event's decoration never among
-- the ones left (the stage review: "You have every decoration" stays true) -----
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
    'decos_left', (select count(*) from farm_decoration_kinds x where x.event is null and not exists (select 1 from farm_decorations y where y.owner = me and y.decoration = x.id)),
    'ware', ware_card, 'ware_next', next_ware_card,
    'wares_left', (select count(*) from farm_ware_kinds x where not farm_ware_had(me, x.id)),
    'wares_turn', coalesce((select jsonb_agg(jsonb_build_object('ware', x.id, 'name', x.name, 'level', x.level, 'kind', x.kind) order by x.sort) from farm_ware_kinds x where not farm_ware_had(me, x.id)), '[]'),
    'ware_asked_now', f.merchant_ware_asked_visit is not distinct from f.merchant_visit and f.merchant_ware_asked is not null
      and not (here and f.merchant_visit is distinct from c_visit));
end $$;
revoke execute on function farm_merchant_json_at(uuid, timestamptz) from public, anon, authenticated;

-- ----- The achievements' counts: a copy of 78's farm_ach_have, an event's decoration out of "Merchant's friend" -----
create or replace function farm_ach_have(me uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    -- (crops of half an hour or more harvested: the per-crop counts with the crop's growing time)
    'harvest30', coalesce((select sum(t.n) from farm_totals t join farm_crops c on c.id = substr(t.what, 6) where t.owner = me and t.what like 'kind:%' and c.grow >= 1800), 0),
    'tasks', (select count(*) from farm_claims c where c.owner = me and c.what like 'task:%'),
    'feed', coalesce((select t.n from farm_totals t where t.owner = me and t.what = 'feed'), 0),
    'kinds', (select count(*) from farm_totals t where t.owner = me and t.what ~ '^kind:(veg|fruit|flower)\.' and t.n > 0
      and not exists (select 1 from farm_crops c where c.id = substr(t.what, 6) and c.premium)), -- (update 78: a premium plant counts as its free twin: never a kind more)
    'plots', coalesce((select f.plots from farm_farms f where f.owner = me), 0),
    'soil', coalesce((select sum(p.tier) from farm_plots p where p.owner = me), 0),
    'level', coalesce((select f.level from farm_farms f where f.owner = me), 1),
    'special', (select count(*) from farm_challenges c where c.owner = me and c.done_at is not null),
    'lucky', coalesce((select sum(x.n) from farm_found x where x.owner = me and x.what in ('plump', 'glowing', 'bountiful', 'abundant')), 0),
    'rare', coalesce((select sum(x.n) from farm_found x where x.owner = me and x.what = 'rare'), 0),
    'collections', (select count(*) from farm_claims c where c.owner = me and c.what = any(array(select 'collection:' || k.n from farm_collections k))),
    'giant', coalesce((select sum(t.n) from farm_totals t join farm_crops c on c.id = substr(t.what, 6) where t.owner = me and t.what like 'kind:%' and c.special = 'giant'), 0),
    'collect', coalesce((select t.n from farm_totals t where t.owner = me and t.what = 'collect'), 0),
    'grass', coalesce((select sum(t.n) from farm_totals t where t.owner = me and t.what in ('kind:veg.grass', 'kind:veg.long_grass')), 0),
    'goods', (select count(*) from farm_totals t where t.owner = me and t.what like 'kind:goods.%' and t.n > 0),
    -- (the merchant's decorations, and its things for Build from any source: one a tester was given first still counts)
    'merchant', (select count(*) from farm_decorations d where d.owner = me and not exists (select 1 from farm_decoration_kinds k where k.id = d.decoration and k.event is not null)) -- (update 79: an event's decoration never counts)
      + (select count(*) from earned e where e.user_id = me and e.item in (select w.item from farm_ware_kinds w where w.kind = 'thing')),
    'trip_hours', coalesce((select t.n from farm_totals t where t.owner = me and t.what = 'trip_hours'), 0),
    'postcards', (select count(*) from farm_postcards_found x where x.owner = me),
    'souvenirs', (select count(*) from farm_souvenirs_found x where x.owner = me),
    'places', (select count(*) from farm_places p where exists (select 1 from farm_postcards q where q.place = p.id)
      and not exists (select 1 from farm_postcards q where q.place = p.id and not exists (select 1 from farm_postcards_found x where x.owner = me and x.card = q.id))),
    'help', coalesce((select t.n from farm_totals t where t.owner = me and t.what = 'help'), 0),
    'ranch_help', coalesce((select t.n from farm_totals t where t.owner = me and t.what = 'ranch_help'), 0),
    -- (different postcards received by swap: the one offering gets `take`, the one asked gets `give`; swapping the same
    -- two back and forth counts each once)
    'swaps', (select count(distinct case when w.to_id = me then w.give else w.take end) from farm_swaps w where w.state = 'swapped' and (w.from_id = me or w.to_id = me)),
    'together', coalesce((select t.n from farm_totals t where t.owner = me and t.what = 'together'), 0))
$$;
revoke execute on function farm_ach_have(uuid) from public, anon, authenticated;

-- Sunrise: the Farm's stage 6b2: travel crops from pet trips (docs/design/GARDEN_FARM_PRD.md, "The contract: stage 6b")
--
-- One crop from each place your pet travels to, its seeds only from trips: once a place's postcards are found, the
-- trips' plain finds bring packets of its seeds (from the finished place whose seeds you've had fewest of), every 4th
-- still a spare postcard (for swapping with friends). A travel crop grows in a day and sells at the same price for all
-- eight, by your level (more than the best day crop you can grow); never in the Shop; grown, picked, tricked and lucky
-- as any crop. The twelfth collection, "Travellers' garden" (all eight grown): a golden bean. Supabase's GitHub link runs
-- it when main gets the stage's page (supabase/migrations); by hand: after update 65. Safe to run more than once. It
-- copies 65's farm_trip_roll, farm_trip_find, farm_trip_land and farm_trip_json, 60's farm_act and farm_sell, and 61's
-- farm_trick: after running any update that has them again, run this one again.

-- (update 65 first; stopped before anything changes when it isn't there)
do $$
begin
  if not exists (select 1 from pg_proc where proname = 'farm_shelf') then
    raise exception 'Run update 65 first (supabase/updates/update-65-farm-souvenirs.sql), then this one.';
  end if;
end $$;

-- ----- Travel crops: their kind, their price by level (read by anyone signed in), each place's crop -----
alter table farm_crops drop constraint if exists farm_crops_special_check;
alter table farm_crops add constraint farm_crops_special_check check (special is null or special in ('precious', 'giant', 'plant', 'feed', 'guard', 'travel')) not valid;
create table if not exists farm_travel_prices (
  level integer primary key check (level between 1 and 100),
  sell bigint not null check (sell >= 0)
);
alter table farm_travel_prices enable row level security;
drop policy if exists farm_travel_prices_read on farm_travel_prices;
create policy farm_travel_prices_read on farm_travel_prices for select to authenticated using (true);
grant select on farm_travel_prices to authenticated;
alter table farm_places add column if not exists crop text references farm_crops (id) on delete set null;

-- (the numbers model's rows for update 66: node tools/farm-economy.mjs --sql66; don't edit by hand)
insert into farm_crops (id, name, kind, level, rhythm, label, grow, regrow, harvests, fruit, sell, seed, xp, stage, for_sale, sort, special, one) values
  ('veg.sea_kale', 'Sea kale', 'veg', 10, 'day', 'once a day', 75600, 0, 1, 20, 1300, 0, 72, '6b2', false, 400, 'travel', 'sea kale'),
  ('fruit.cloudberry', 'Cloudberries', 'fruit', 10, 'day', 'once a day', 75600, 0, 1, 20, 1300, 0, 72, '6b2', false, 401, 'travel', 'cloudberry'),
  ('flower.bluebell', 'Bluebells', 'flower', 15, 'day', 'once a day', 75600, 0, 1, 20, 1600, 0, 100.8, '6b2', false, 402, 'travel', 'bluebell'),
  ('fruit.cape_gooseberry', 'Cape gooseberries', 'fruit', 20, 'day', 'once a day', 75600, 0, 1, 20, 1600, 0, 100.8, '6b2', false, 403, 'travel', 'cape gooseberry'),
  ('veg.wasabi', 'Wasabi', 'veg', 25, 'day', 'once a day', 75600, 0, 1, 20, 1600, 0, 100.8, '6b2', false, 404, 'travel', 'wasabi'),
  ('flower.flax', 'Flax', 'flower', 30, 'day', 'once a day', 75600, 0, 1, 20, 2100, 0, 129.6, '6b2', false, 405, 'travel', 'flax'),
  ('fruit.passion_fruit', 'Passion fruit', 'fruit', 40, 'day', 'once a day', 75600, 0, 1, 20, 2100, 0, 129.6, '6b2', false, 406, 'travel', 'passion fruit'),
  ('fruit.prickly_pear', 'Prickly pears', 'fruit', 50, 'day', 'once a day', 75600, 0, 1, 20, 2400, 0, 158.4, '6b2', false, 407, 'travel', 'prickly pear')
on conflict (id) do update set name = excluded.name, kind = excluded.kind, level = excluded.level, rhythm = excluded.rhythm, label = excluded.label, grow = excluded.grow, regrow = excluded.regrow, harvests = excluded.harvests, fruit = excluded.fruit, sell = excluded.sell, seed = excluded.seed, xp = excluded.xp, stage = excluded.stage, for_sale = excluded.for_sale, sort = excluded.sort, special = excluded.special, one = excluded.one;
insert into farm_travel_prices (level, sell) values
  (1, 1300),
  (2, 1300),
  (3, 1300),
  (4, 1300),
  (5, 1300),
  (6, 1300),
  (7, 1300),
  (8, 1300),
  (9, 1300),
  (10, 1300),
  (11, 1600),
  (12, 1600),
  (13, 1600),
  (14, 1600),
  (15, 1600),
  (16, 1600),
  (17, 1600),
  (18, 1600),
  (19, 1600),
  (20, 1600),
  (21, 1600),
  (22, 1600),
  (23, 1600),
  (24, 1600),
  (25, 1600),
  (26, 2100),
  (27, 2100),
  (28, 2100),
  (29, 2100),
  (30, 2100),
  (31, 2100),
  (32, 2100),
  (33, 2100),
  (34, 2100),
  (35, 2100),
  (36, 2100),
  (37, 2100),
  (38, 2100),
  (39, 2100),
  (40, 2100),
  (41, 2400),
  (42, 2400),
  (43, 2400),
  (44, 2400),
  (45, 2400),
  (46, 2400),
  (47, 2400),
  (48, 2400),
  (49, 2400),
  (50, 2400),
  (51, 2400),
  (52, 2400),
  (53, 2400),
  (54, 2400),
  (55, 2400),
  (56, 2400),
  (57, 2400),
  (58, 2400),
  (59, 2400),
  (60, 2400),
  (61, 2400),
  (62, 2400),
  (63, 2400),
  (64, 2400),
  (65, 2400),
  (66, 2400),
  (67, 2400),
  (68, 2400),
  (69, 2400),
  (70, 2400),
  (71, 2400),
  (72, 2400),
  (73, 2400),
  (74, 2400),
  (75, 2400),
  (76, 2400),
  (77, 2400),
  (78, 2400),
  (79, 2400),
  (80, 2400),
  (81, 2400),
  (82, 2400),
  (83, 2400),
  (84, 2400),
  (85, 2400),
  (86, 2400),
  (87, 2400),
  (88, 2400),
  (89, 2400),
  (90, 2400),
  (91, 2400),
  (92, 2400),
  (93, 2400),
  (94, 2400),
  (95, 2400),
  (96, 2400),
  (97, 2400),
  (98, 2400),
  (99, 2400),
  (100, 2400)
on conflict (level) do update set sell = excluded.sell;
update farm_places set crop = 'veg.sea_kale' where id = 'pebble_bay';
update farm_places set crop = 'fruit.cloudberry' where id = 'snowcap';
update farm_places set crop = 'flower.bluebell' where id = 'bluebell_valley';
update farm_places set crop = 'fruit.cape_gooseberry' where id = 'lantern_market';
update farm_places set crop = 'veg.wasabi' where id = 'mossy_bridge';
update farm_places set crop = 'flower.flax' where id = 'windmill_hill';
update farm_places set crop = 'fruit.passion_fruit' where id = 'coral_cove';
update farm_places set crop = 'fruit.prickly_pear' where id = 'starry_dunes';
insert into farm_collections (n, name, needs, gems, bags, beans) values
  (12, 'Travellers'' garden', 'veg.sea_kale,fruit.cloudberry,flower.bluebell,fruit.cape_gooseberry,veg.wasabi,flower.flax,fruit.passion_fruit,fruit.prickly_pear', 0, 0, 1)
on conflict (n) do update set name = excluded.name, needs = excluded.needs, gems = excluded.gems, bags = excluded.bags, beans = excluded.beans;
-- (end of the numbers model's rows for update 66)

-- (the seeds you've had of each place: farm_totals' 'seeds:<place>')
alter table farm_totals drop constraint if exists farm_totals_what_check;
alter table farm_totals add constraint farm_totals_what_check
  check (what ~ '^(plant|harvest|sell|tend|buy|exchange|feed|days|help|soil|feed_fast|buy_gems|collect|trough|animal|trip_hours|trip_quiet|trip_plain|seeds:[a-z_]{1,30}|kind:(veg|fruit|flower)\.[a-z_]{1,30}|kind:goods\.[a-z_]{1,30})$') not valid;

create or replace function farm_trip_packet() returns integer language sql immutable as $$ select 1 $$;
create or replace function farm_trip_spare_every() returns integer language sql immutable as $$ select 4 $$;

-- (the finished place whose seeds you've had fewest of (`had`: counts so far, this trip's too), by level on a tie: every
-- postcard of it found, or rolled earlier in this trip (`taken`), as the line's finished places are)
create or replace function farm_trip_seed_place(me uuid, lvl integer, had jsonb, taken text[]) returns text
language sql stable security definer set search_path = public as $$
  select p.id from farm_places p
  where p.level <= lvl and p.crop is not null
    and not exists (select 1 from farm_postcards q where q.place = p.id and not (q.id = any(taken))
      and not exists (select 1 from farm_postcards_found x where x.owner = me and x.card = q.id))
  order by coalesce((had ->> p.id)::bigint, 0), p.level, p.sort limit 1
$$;
revoke execute on function farm_trip_seed_place(uuid, integer, jsonb, text[]) from public, anon, authenticated;

-- (a trip's place and finds, rolled when it's sent (65's, with 6b2's packets: GARDEN_FARM_TASKS.md, "The finds' rule").
-- The trip's place: an open place with postcards left (the pet's choice); else the first place in line; else the
-- finished place whose seeds you've had fewest of. Each slot: a postcard not found yet; else a souvenir when one's due;
-- else a plain find: every 4th a spare postcard, the rest a packet of seeds from the finished place whose seeds you've
-- had fewest of (by level on a tie), counted with the trip)
create or replace function farm_trip_roll(me uuid, lvl integer, hours numeric, started timestamptz, out trip_place text, out trip_cards jsonb)
language plpgsql volatile security definer set search_path = public as $$
declare
  before numeric := coalesce((select t.n from farm_totals t where t.owner = me and t.what = 'trip_hours'), 0);
  per numeric := farm_trip_card_hours();
  due integer := floor((before + hours) / per) - floor(before / per);
  quiet bigint := (select t.n from farm_totals t where t.owner = me and t.what = 'trip_quiet');
  plain bigint := coalesce((select t.n from farm_totals t where t.owner = me and t.what = 'trip_plain'), 0);
  k integer;
  slot bigint;
  at bigint;
  c text;
  lp text;
  sv text;
  taken text[] := '{}';
  stook text[] := '{}';
  sp text;
  had jsonb := coalesce((select jsonb_object_agg(substr(t.what, 7), t.n) from farm_totals t where t.owner = me and t.what like 'seeds:%'), '{}');
begin
  trip_cards := '[]';
  select p.id into trip_place from farm_places p where p.level <= lvl and exists (select 1 from farm_postcards q where q.place = p.id
      and not exists (select 1 from farm_postcards_found x where x.owner = me and x.card = q.id)) order by random() limit 1;
  if trip_place is null then trip_place := farm_trip_line(me, lvl, taken, stook); end if;
  if trip_place is null then trip_place := farm_trip_seed_place(me, lvl, had, taken); end if;
  if trip_place is null then select p.id into trip_place from farm_places p where p.level <= lvl order by random() limit 1; end if;
  for k in 1 .. greatest(due, 0) loop
    slot := floor(before / per) + k;
    at := floor(extract(epoch from started) + (slot * per - before) * 3600)::bigint;
    c := null;
    select q.id into c from farm_postcards q join farm_places p on p.id = q.place where p.level <= lvl and not (q.id = any(taken))
      and not exists (select 1 from farm_postcards_found x where x.owner = me and x.card = q.id)
      order by (q.place = trip_place) desc, random() limit 1;
    if c is not null then
      taken := taken || c;
      quiet := slot;
      trip_cards := trip_cards || jsonb_build_array(jsonb_build_object('card', c, 'found', false, 'at', at));
    else
      lp := farm_trip_line(me, lvl, taken, stook);
      sv := null;
      if lp is not null and (quiet is null or slot - quiet >= farm_trip_quiet()
          or not exists (select 1 from farm_souvenirs s where s.place = lp and (s.id = any(stook)
            or exists (select 1 from farm_souvenirs_found y where y.owner = me and y.souvenir = s.id)))) then
        select s.id into sv from farm_souvenirs s where s.place = lp and not (s.id = any(stook))
          and not exists (select 1 from farm_souvenirs_found y where y.owner = me and y.souvenir = s.id) order by s.sort limit 1;
      end if;
      if sv is not null then
        stook := stook || sv;
        quiet := slot;
        trip_cards := trip_cards || jsonb_build_array(jsonb_build_object('souvenir', sv, 'found', false, 'at', at));
      else
        -- (counted first: whether it's a spare or a packet goes by the count)
        plain := plain + 1;
        sp := case when plain % farm_trip_spare_every() <> 0 then farm_trip_seed_place(me, lvl, had, taken) end;
        if sp is not null then
          had := jsonb_set(had, array[sp], to_jsonb(coalesce((had ->> sp)::bigint, 0) + 1));
          trip_cards := trip_cards || jsonb_build_array(jsonb_build_object('seeds', (select p.crop from farm_places p where p.id = sp), 'n', farm_trip_packet(), 'found', false, 'at', at));
        else
          select q.id into c from farm_postcards q join farm_places p on p.id = q.place where p.level <= lvl
            order by (q.place = trip_place) desc, random() limit 1;
          exit when c is null;
          trip_cards := trip_cards || jsonb_build_array(jsonb_build_object('card', c, 'found', false, 'at', at));
        end if;
      end if;
    end if;
  end loop;
  -- (the counts kept with the trip: a send that's refused afterwards undoes them with everything else)
  if quiet is not null then
    insert into farm_totals (owner, what, n) values (me, 'trip_quiet', quiet) on conflict (owner, what) do update set n = excluded.n;
  end if;
  insert into farm_totals (owner, what, n) values (me, 'trip_plain', plain) on conflict (owner, what) do update set n = excluded.n;
  insert into farm_totals (owner, what, n) select me, 'seeds:' || e.key, (e.value #>> '{}')::bigint from jsonb_each(had) e
    on conflict (owner, what) do update set n = excluded.n;
end $$;
revoke execute on function farm_trip_roll(uuid, integer, numeric, timestamptz) from public, anon, authenticated;

-- (65's, and: a packet of seeds found (held, as bought seeds are: planted from them), by mail too (as postcards come);
-- the answer's `seeds` ({crop, n}) beside `cards` and `souvenirs`)
create or replace function farm_trip_find(me uuid, upto timestamptz, req text, mail boolean default false) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  t farm_trips;
  c jsonb;
  got jsonb := '[]'::jsonb;
  sgot jsonb := '[]'::jsonb;
  pgot jsonb := '[]'::jsonb;
  kept jsonb := '[]'::jsonb;
  pl farm_places;
  gems integer := 0;
  it text;
begin
  select * into t from farm_trips where owner = me for update;
  if not found or t.home or (mail and t.back_at <= farm_now()) then return jsonb_build_object('cards', '[]'::jsonb, 'souvenirs', '[]'::jsonb, 'seeds', '[]'::jsonb, 'gems', 0); end if;
  for c in select * from jsonb_array_elements(t.cards) loop
    -- (a postcard or a spare (`card`), a packet (`seeds`), or a souvenir (never by mail); any other kind left as it is)
    if not (c ->> 'found')::boolean and (c ->> 'at')::bigint <= floor(extract(epoch from upto)) and (c ? 'card' or c ? 'seeds' or (c ? 'souvenir' and not mail)) then
      if c ? 'seeds' then
        perform farm_give(me, 'seed.' || (c ->> 'seeds'), (c ->> 'n')::integer);
        pgot := pgot || jsonb_build_array(jsonb_build_object('crop', c ->> 'seeds', 'n', (c ->> 'n')::integer));
      elsif c ? 'souvenir' then
        insert into farm_souvenirs_found (owner, souvenir, pet, at) values (me, c ->> 'souvenir', t.pet, farm_now()) on conflict (owner, souvenir) do nothing;
        sgot := sgot || jsonb_build_array(c ->> 'souvenir');
        it := (select s.item from farm_souvenirs s where s.id = c ->> 'souvenir');
        if it is not null then perform earn_item(me, it, 'farm_trip'); end if;
      else
        insert into farm_postcards_found (owner, card, n, pet, first_at) values (me, c ->> 'card', 1, t.pet, farm_now())
          on conflict (owner, card) do update set n = farm_postcards_found.n + 1;
        got := got || jsonb_build_array(c ->> 'card');
      end if;
      c := c || '{"found": true}'::jsonb;
    end if;
    kept := kept || jsonb_build_array(c);
  end loop;
  update farm_trips set cards = kept where owner = me;
  for pl in select p.* from farm_places p
      where p.id in (select q.place from farm_postcards q where q.id in (select jsonb_array_elements_text(got)))
      and not exists (select 1 from farm_postcards q where q.place = p.id and not exists (select 1 from farm_postcards_found x where x.owner = me and x.card = q.id))
      and not exists (select 1 from farm_claims k where k.owner = me and k.what = 'place:' || p.id) loop
    insert into farm_claims (owner, what, at) values (me, 'place:' || pl.id, farm_now());
    if pl.gems > 0 then
      perform farm_pay(me, 'gems', pl.gems, 'A place''s postcards', req);
      gems := gems + pl.gems;
    end if;
  end loop;
  return jsonb_build_object('cards', got, 'souvenirs', sgot, 'seeds', pgot, 'gems', gems);
end $$;
revoke execute on function farm_trip_find(uuid, timestamptz, text, boolean) from public, anon, authenticated;

-- (65's, and the packets it brought (`seeds`: {crop, n}, the mailed ones too, as `cards` has them))
create or replace function farm_trip_land(me uuid, req text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  t farm_trips;
  r jsonb;
begin
  select * into t from farm_trips where owner = me for update;
  if not found or t.home or t.back_at > farm_now() then return null; end if;
  r := farm_trip_find(me, t.back_at, req);
  update farm_trips set home = true where owner = me;
  return jsonb_build_object('pet', t.pet, 'place', t.place, 'place_name', (select p.name from farm_places p where p.id = t.place),
    'cards', (select coalesce(jsonb_agg(c ->> 'card'), '[]') from jsonb_array_elements(t.cards) c where c ? 'card'),
    'souvenirs', (select coalesce(jsonb_agg(c ->> 'souvenir'), '[]') from jsonb_array_elements(t.cards) c where c ? 'souvenir'),
    'seeds', (select coalesce(jsonb_agg(jsonb_build_object('crop', c ->> 'seeds', 'n', (c ->> 'n')::integer)), '[]') from jsonb_array_elements(t.cards) c where c ? 'seeds'),
    'gems', r -> 'gems');
end $$;
revoke execute on function farm_trip_land(uuid, text) from public, anon, authenticated;

-- (65's, and its packets once found (`seeds`: {crop, n}))
create or replace function farm_trip_json(me uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('pet', farm_home_pet(me), 'level', farm_trip_level(),
    'out', (select jsonb_build_object('pet', t.pet, 'length', t.length, 'started', t.started, 'back_at', t.back_at, 'place', t.place,
      'home', t.home,
      'found', (select coalesce(jsonb_agg(c ->> 'card'), '[]') from jsonb_array_elements(t.cards) c where c ? 'card' and (c ->> 'found')::boolean),
      'souvenirs', (select coalesce(jsonb_agg(c ->> 'souvenir'), '[]') from jsonb_array_elements(t.cards) c where c ? 'souvenir' and (c ->> 'found')::boolean),
      'seeds', (select coalesce(jsonb_agg(jsonb_build_object('crop', c ->> 'seeds', 'n', (c ->> 'n')::integer)), '[]') from jsonb_array_elements(t.cards) c where c ? 'seeds' and (c ->> 'found')::boolean))
      from farm_trips t where t.owner = me))
$$;
revoke execute on function farm_trip_json(uuid) from public, anon, authenticated;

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
      if (not pick.for_sale and coalesce(pick.special, '') not in ('precious', 'giant', 'plant', 'feed', 'guard', 'travel')) or pick.level > f.level then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'not open to you yet')); continue; end if;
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
      if c.grow >= 1800 and coalesce(c.special, '') not in ('giant', 'plant', 'feed', 'guard') then -- (stage P: guard berries never lucky) -- (update 49: grass never rolls luck) -- (stage 4e: a giant's harvest is its own reward; stage S: a special plant's too)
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
        'lost', round(c.fruit * coalesce(t.crop, 1))::integer - n, 'xp', got_xp, 'luck', luck.kind, 'item', got_item,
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
  if c.special is not null and c.special not in ('guard', 'travel') then raise exception '% are only their owner''s: no tricks on them.', case c.special when 'giant' then 'Giant crops' when 'plant' then 'Special plants' else 'Precious crops' end; end if;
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

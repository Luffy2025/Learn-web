-- Sunrise: the farm's events (docs/design/GARDEN_FARM_PRD.md, "The contract: stage 7c", 7c1)
--
-- A fixed calendar, the same for everyone, each event back every year: Lunar New Year first (6 to 20 February 2027). Its
-- two crops (mandarins, plum blossom) planted only while it's on, priced by your level; each harvest's red lanterns
-- (never from anything bought with gems: fast fertiliser refuses them); a free pass of ten steps by red lanterns earned,
-- each claimed once, after the end too; a stall; what's left turned into farm gold at the end, said once. The testers can
-- start, end and reset it on their own farm. Supabase's GitHub link runs it when main gets the stage's page; by hand:
-- after update 75. Safe to run more than once.

-- (update 75 first; stopped before anything changes when it isn't there)
do $$
begin
  if not exists (select 1 from farm_field_deco_kinds where id = 'path_brick') then
    raise exception 'Run update 75 first (supabase/updates/update-75-farm-field-decos-2.sql), then this one.';
  end if;
end $$;

-- ----- The calendar, its steps, its stall, its crops' prices: the numbers model's rows (read by signed-in players) -----
create table if not exists farm_events (
  id text primary key check (id ~ '^[a-z_0-9]{1,30}$'),
  kind text not null check (kind ~ '^[a-z_]{1,20}$'),
  name text not null,
  year integer not null,
  first_day date not null,
  last_day date not null,
  level integer not null default 5,
  sort integer not null default 0,
  check (last_day >= first_day)
);
create table if not exists farm_event_steps (
  kind text not null,
  step smallint not null check (step between 1 and 20),
  lanterns integer not null check (lanterns > 0),
  what text not null check (what in ('seeds', 'bags', 'gold', 'gems', 'acorns', 'deco')),
  n integer not null default 1,
  item text,
  primary key (kind, step)
);
create table if not exists farm_event_wares (
  kind text not null,
  ware text not null check (ware ~ '^[a-z_]{1,20}$'),
  name text not null,
  lanterns integer not null check (lanterns > 0),
  what text not null check (what in ('bags', 'acorns', 'rare', 'thing', 'seeds')),
  n integer not null default 1,
  item text,
  once boolean not null default false,
  sort integer not null default 0,
  primary key (kind, ware)
);
create table if not exists farm_event_prices (
  crop text not null,
  level integer not null check (level between 1 and 100),
  sell bigint not null check (sell > 0),
  seed bigint not null check (seed >= 0),
  primary key (crop, level)
);
do $$
declare t text;
begin
  foreach t in array array['farm_events', 'farm_event_steps', 'farm_event_wares', 'farm_event_prices'] loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists "the events'' rows" on %I', t);
    execute format('create policy "the events'' rows" on %I for select to authenticated using (true)', t);
    execute format('revoke insert, update, delete, truncate, references, trigger on %I from authenticated, anon', t);
    execute format('grant select on %I to authenticated', t);
  end loop;
end $$;
-- (the crops: an event's own (special 'event': never in a list of crops on sale), its red lanterns a harvest)
alter table farm_crops add column if not exists event text;
alter table farm_crops add column if not exists lanterns integer not null default 0 check (lanterns >= 0);
alter table farm_crops drop constraint if exists farm_crops_special_check;
alter table farm_crops add constraint farm_crops_special_check check (special is null or special in ('precious', 'giant', 'plant', 'feed', 'guard', 'travel', 'trip', 'event')) not valid;
-- (the field's decorations: an event's own style (the fourth), never sold)
alter table farm_field_deco_kinds add column if not exists event text;
alter table farm_field_deco_kinds drop constraint if exists farm_field_deco_kinds_style_check;
alter table farm_field_deco_kinds add constraint farm_field_deco_kinds_style_check check (style between 1 and 4) not valid;
-- (red lanterns: held in the wallet, earned and spent through the ledger, as acorns)
alter table farm_wallet drop constraint if exists farm_wallet_money_check;
alter table farm_wallet add constraint farm_wallet_money_check check (money in ('gold', 'gems', 'acorns', 'red_lanterns')) not valid;
alter table farm_ledger drop constraint if exists farm_ledger_money_check;
alter table farm_ledger add constraint farm_ledger_money_check check (money in ('gold', 'gems', 'acorns', 'red_lanterns')) not valid;
-- (red lanterns earned in all in an event: farm_totals 'event:<id>')
alter table farm_totals drop constraint if exists farm_totals_what_check;
alter table farm_totals add constraint farm_totals_what_check
  check (what ~ '^(plant|harvest|sell|tend|buy|exchange|feed|days|help|soil|feed_fast|buy_gems|collect|trough|animal|trip_hours|trip_quiet|trip_plain|trip_rare_hours|ranch_help|together|event:[a-z_0-9]{1,30}|seeds:[a-z_]{1,30}|kind:(veg|fruit|flower)\.[a-z_]{1,30}|kind:goods\.[a-z_]{1,30})$') not valid;

-- (the numbers model's rows for update 76: node tools/farm-economy.mjs --sql76; don't edit by hand)
insert into farm_events (id, kind, name, year, first_day, last_day, level, sort) values
  ('lunar_2027', 'lunar', 'Lunar New Year', 2027, '2027-02-06', '2027-02-20', 5, 1),
  ('lunar_2028', 'lunar', 'Lunar New Year', 2028, '2028-01-26', '2028-02-09', 5, 2)
on conflict (id) do update set kind = excluded.kind, name = excluded.name, year = excluded.year, first_day = excluded.first_day, last_day = excluded.last_day, level = excluded.level, sort = excluded.sort;
insert into farm_event_steps (kind, step, lanterns, what, n, item) values
  ('lunar', 1, 10, 'seeds', 6, null),
  ('lunar', 2, 25, 'bags', 3, null),
  ('lunar', 3, 45, 'gold', 3, null),
  ('lunar', 4, 70, 'gems', 10, null),
  ('lunar', 5, 95, 'acorns', 40, null),
  ('lunar', 6, 120, 'gold', 6, null),
  ('lunar', 7, 145, 'gems', 10, null),
  ('lunar', 8, 165, 'bags', 3, null),
  ('lunar', 9, 185, 'gems', 30, null),
  ('lunar', 10, 200, 'deco', 1, 'border_redlantern')
on conflict (kind, step) do update set lanterns = excluded.lanterns, what = excluded.what, n = excluded.n, item = excluded.item;
insert into farm_event_wares (kind, ware, name, lanterns, what, n, item, once, sort) values
  ('lunar', 'bags', '3 bags of fertiliser', 20, 'bags', 3, null, false, 1),
  ('lunar', 'acorns', '40 acorns', 60, 'acorns', 40, null, false, 2),
  ('lunar', 'rare', 'A rare seed', 120, 'rare', 1, null, false, 3),
  ('lunar', 'post', 'A red lantern post for Build', 150, 'thing', 1, 'garden.event_lantern_post', true, 4),
  ('lunar', 'seeds', '5 mandarin seeds', 25, 'seeds', 5, 'fruit.mandarin', false, 5)
on conflict (kind, ware) do update set name = excluded.name, lanterns = excluded.lanterns, what = excluded.what, n = excluded.n, item = excluded.item, once = excluded.once, sort = excluded.sort;
insert into farm_crops (id, name, kind, level, rhythm, label, grow, regrow, harvests, fruit, sell, seed, xp, stage, for_sale, sort, special, event, lanterns) values
  ('fruit.mandarin', 'Mandarins', 'fruit', 5, 'day', 'once a day', 75600, 0, 1, 20, 800, 1600, 72, '7', false, 701, 'event', 'lunar', 4),
  ('flower.plum_blossom', 'Plum blossom', 'flower', 5, 'h2', 'back in a couple of hours', 6300, 0, 1, 10, 130, 130, 5, '7', false, 702, 'event', 'lunar', 1)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, level = excluded.level, rhythm = excluded.rhythm, label = excluded.label, grow = excluded.grow, regrow = excluded.regrow, harvests = excluded.harvests, fruit = excluded.fruit, sell = excluded.sell, seed = excluded.seed, xp = excluded.xp, stage = excluded.stage, for_sale = excluded.for_sale, sort = excluded.sort, special = excluded.special, event = excluded.event, lanterns = excluded.lanterns;
insert into farm_event_prices (crop, level, sell, seed) values
  ('fruit.mandarin', 1, 800, 1600),
  ('fruit.mandarin', 2, 800, 1600),
  ('fruit.mandarin', 3, 800, 1600),
  ('fruit.mandarin', 4, 800, 1600),
  ('fruit.mandarin', 5, 800, 1600),
  ('fruit.mandarin', 6, 800, 1600),
  ('fruit.mandarin', 7, 800, 1600),
  ('fruit.mandarin', 8, 800, 1600),
  ('fruit.mandarin', 9, 800, 1600),
  ('fruit.mandarin', 10, 800, 1600),
  ('fruit.mandarin', 11, 1000, 2000),
  ('fruit.mandarin', 12, 1000, 2000),
  ('fruit.mandarin', 13, 1000, 2000),
  ('fruit.mandarin', 14, 1000, 2000),
  ('fruit.mandarin', 15, 1000, 2000),
  ('fruit.mandarin', 16, 1000, 2000),
  ('fruit.mandarin', 17, 1000, 2000),
  ('fruit.mandarin', 18, 1000, 2000),
  ('fruit.mandarin', 19, 1000, 2000),
  ('fruit.mandarin', 20, 1000, 2000),
  ('fruit.mandarin', 21, 1000, 2000),
  ('fruit.mandarin', 22, 1000, 2000),
  ('fruit.mandarin', 23, 1000, 2000),
  ('fruit.mandarin', 24, 1000, 2000),
  ('fruit.mandarin', 25, 1000, 2000),
  ('fruit.mandarin', 26, 1300, 2600),
  ('fruit.mandarin', 27, 1300, 2600),
  ('fruit.mandarin', 28, 1300, 2600),
  ('fruit.mandarin', 29, 1300, 2600),
  ('fruit.mandarin', 30, 1300, 2600),
  ('fruit.mandarin', 31, 1300, 2600),
  ('fruit.mandarin', 32, 1300, 2600),
  ('fruit.mandarin', 33, 1300, 2600),
  ('fruit.mandarin', 34, 1300, 2600),
  ('fruit.mandarin', 35, 1300, 2600),
  ('fruit.mandarin', 36, 1300, 2600),
  ('fruit.mandarin', 37, 1300, 2600),
  ('fruit.mandarin', 38, 1300, 2600),
  ('fruit.mandarin', 39, 1300, 2600),
  ('fruit.mandarin', 40, 1300, 2600),
  ('fruit.mandarin', 41, 1500, 3000),
  ('fruit.mandarin', 42, 1500, 3000),
  ('fruit.mandarin', 43, 1500, 3000),
  ('fruit.mandarin', 44, 1500, 3000),
  ('fruit.mandarin', 45, 1500, 3000),
  ('fruit.mandarin', 46, 1500, 3000),
  ('fruit.mandarin', 47, 1500, 3000),
  ('fruit.mandarin', 48, 1500, 3000),
  ('fruit.mandarin', 49, 1500, 3000),
  ('fruit.mandarin', 50, 1500, 3000),
  ('fruit.mandarin', 51, 1500, 3000),
  ('fruit.mandarin', 52, 1500, 3000),
  ('fruit.mandarin', 53, 1500, 3000),
  ('fruit.mandarin', 54, 1500, 3000),
  ('fruit.mandarin', 55, 1500, 3000),
  ('fruit.mandarin', 56, 1800, 3600),
  ('fruit.mandarin', 57, 1800, 3600),
  ('fruit.mandarin', 58, 1800, 3600),
  ('fruit.mandarin', 59, 1800, 3600),
  ('fruit.mandarin', 60, 1800, 3600),
  ('fruit.mandarin', 61, 1800, 3600),
  ('fruit.mandarin', 62, 1800, 3600),
  ('fruit.mandarin', 63, 1800, 3600),
  ('fruit.mandarin', 64, 1800, 3600),
  ('fruit.mandarin', 65, 1800, 3600),
  ('fruit.mandarin', 66, 1800, 3600),
  ('fruit.mandarin', 67, 1800, 3600),
  ('fruit.mandarin', 68, 1800, 3600),
  ('fruit.mandarin', 69, 1800, 3600),
  ('fruit.mandarin', 70, 1800, 3600),
  ('fruit.mandarin', 71, 1800, 3600),
  ('fruit.mandarin', 72, 1800, 3600),
  ('fruit.mandarin', 73, 1800, 3600),
  ('fruit.mandarin', 74, 1800, 3600),
  ('fruit.mandarin', 75, 1800, 3600),
  ('fruit.mandarin', 76, 1800, 3600),
  ('fruit.mandarin', 77, 1800, 3600),
  ('fruit.mandarin', 78, 1800, 3600),
  ('fruit.mandarin', 79, 1800, 3600),
  ('fruit.mandarin', 80, 1800, 3600),
  ('fruit.mandarin', 81, 1800, 3600),
  ('fruit.mandarin', 82, 1800, 3600),
  ('fruit.mandarin', 83, 1800, 3600),
  ('fruit.mandarin', 84, 1800, 3600),
  ('fruit.mandarin', 85, 1800, 3600),
  ('fruit.mandarin', 86, 1800, 3600),
  ('fruit.mandarin', 87, 1800, 3600),
  ('fruit.mandarin', 88, 1800, 3600),
  ('fruit.mandarin', 89, 1800, 3600),
  ('fruit.mandarin', 90, 1800, 3600),
  ('fruit.mandarin', 91, 1800, 3600),
  ('fruit.mandarin', 92, 1800, 3600),
  ('fruit.mandarin', 93, 1800, 3600),
  ('fruit.mandarin', 94, 1800, 3600),
  ('fruit.mandarin', 95, 1800, 3600),
  ('fruit.mandarin', 96, 1800, 3600),
  ('fruit.mandarin', 97, 1800, 3600),
  ('fruit.mandarin', 98, 1800, 3600),
  ('fruit.mandarin', 99, 1800, 3600),
  ('fruit.mandarin', 100, 1800, 3600),
  ('flower.plum_blossom', 1, 130, 130),
  ('flower.plum_blossom', 2, 130, 130),
  ('flower.plum_blossom', 3, 130, 130),
  ('flower.plum_blossom', 4, 130, 130),
  ('flower.plum_blossom', 5, 130, 130),
  ('flower.plum_blossom', 6, 130, 130),
  ('flower.plum_blossom', 7, 130, 130),
  ('flower.plum_blossom', 8, 130, 130),
  ('flower.plum_blossom', 9, 130, 130),
  ('flower.plum_blossom', 10, 130, 130),
  ('flower.plum_blossom', 11, 130, 130),
  ('flower.plum_blossom', 12, 130, 130),
  ('flower.plum_blossom', 13, 130, 130),
  ('flower.plum_blossom', 14, 130, 130),
  ('flower.plum_blossom', 15, 130, 130),
  ('flower.plum_blossom', 16, 130, 130),
  ('flower.plum_blossom', 17, 130, 130),
  ('flower.plum_blossom', 18, 130, 130),
  ('flower.plum_blossom', 19, 130, 130),
  ('flower.plum_blossom', 20, 170, 170),
  ('flower.plum_blossom', 21, 170, 170),
  ('flower.plum_blossom', 22, 170, 170),
  ('flower.plum_blossom', 23, 170, 170),
  ('flower.plum_blossom', 24, 170, 170),
  ('flower.plum_blossom', 25, 170, 170),
  ('flower.plum_blossom', 26, 170, 170),
  ('flower.plum_blossom', 27, 170, 170),
  ('flower.plum_blossom', 28, 170, 170),
  ('flower.plum_blossom', 29, 170, 170),
  ('flower.plum_blossom', 30, 170, 170),
  ('flower.plum_blossom', 31, 170, 170),
  ('flower.plum_blossom', 32, 170, 170),
  ('flower.plum_blossom', 33, 170, 170),
  ('flower.plum_blossom', 34, 170, 170),
  ('flower.plum_blossom', 35, 210, 210),
  ('flower.plum_blossom', 36, 210, 210),
  ('flower.plum_blossom', 37, 210, 210),
  ('flower.plum_blossom', 38, 210, 210),
  ('flower.plum_blossom', 39, 210, 210),
  ('flower.plum_blossom', 40, 210, 210),
  ('flower.plum_blossom', 41, 210, 210),
  ('flower.plum_blossom', 42, 210, 210),
  ('flower.plum_blossom', 43, 210, 210),
  ('flower.plum_blossom', 44, 210, 210),
  ('flower.plum_blossom', 45, 210, 210),
  ('flower.plum_blossom', 46, 210, 210),
  ('flower.plum_blossom', 47, 210, 210),
  ('flower.plum_blossom', 48, 250, 250),
  ('flower.plum_blossom', 49, 250, 250),
  ('flower.plum_blossom', 50, 250, 250),
  ('flower.plum_blossom', 51, 250, 250),
  ('flower.plum_blossom', 52, 250, 250),
  ('flower.plum_blossom', 53, 250, 250),
  ('flower.plum_blossom', 54, 250, 250),
  ('flower.plum_blossom', 55, 250, 250),
  ('flower.plum_blossom', 56, 250, 250),
  ('flower.plum_blossom', 57, 250, 250),
  ('flower.plum_blossom', 58, 250, 250),
  ('flower.plum_blossom', 59, 250, 250),
  ('flower.plum_blossom', 60, 250, 250),
  ('flower.plum_blossom', 61, 250, 250),
  ('flower.plum_blossom', 62, 250, 250),
  ('flower.plum_blossom', 63, 250, 250),
  ('flower.plum_blossom', 64, 290, 290),
  ('flower.plum_blossom', 65, 290, 290),
  ('flower.plum_blossom', 66, 290, 290),
  ('flower.plum_blossom', 67, 290, 290),
  ('flower.plum_blossom', 68, 290, 290),
  ('flower.plum_blossom', 69, 290, 290),
  ('flower.plum_blossom', 70, 290, 290),
  ('flower.plum_blossom', 71, 290, 290),
  ('flower.plum_blossom', 72, 290, 290),
  ('flower.plum_blossom', 73, 290, 290),
  ('flower.plum_blossom', 74, 290, 290),
  ('flower.plum_blossom', 75, 290, 290),
  ('flower.plum_blossom', 76, 290, 290),
  ('flower.plum_blossom', 77, 290, 290),
  ('flower.plum_blossom', 78, 290, 290),
  ('flower.plum_blossom', 79, 290, 290),
  ('flower.plum_blossom', 80, 290, 290),
  ('flower.plum_blossom', 81, 290, 290),
  ('flower.plum_blossom', 82, 290, 290),
  ('flower.plum_blossom', 83, 290, 290),
  ('flower.plum_blossom', 84, 290, 290),
  ('flower.plum_blossom', 85, 290, 290),
  ('flower.plum_blossom', 86, 290, 290),
  ('flower.plum_blossom', 87, 290, 290),
  ('flower.plum_blossom', 88, 290, 290),
  ('flower.plum_blossom', 89, 290, 290),
  ('flower.plum_blossom', 90, 290, 290),
  ('flower.plum_blossom', 91, 290, 290),
  ('flower.plum_blossom', 92, 290, 290),
  ('flower.plum_blossom', 93, 290, 290),
  ('flower.plum_blossom', 94, 290, 290),
  ('flower.plum_blossom', 95, 290, 290),
  ('flower.plum_blossom', 96, 290, 290),
  ('flower.plum_blossom', 97, 290, 290),
  ('flower.plum_blossom', 98, 290, 290),
  ('flower.plum_blossom', 99, 290, 290),
  ('flower.plum_blossom', 100, 290, 290)
on conflict (crop, level) do update set sell = excluded.sell, seed = excluded.seed;
insert into farm_field_deco_kinds (id, spot, style, name, level, price, sort, event) values
  ('border_redlantern', 'border', 4, 'Red lantern border', 5, 1000000000000, 13, 'lunar')
on conflict (id) do update set spot = excluded.spot, style = excluded.style, name = excluded.name, level = excluded.level, price = excluded.price, sort = excluded.sort, event = excluded.event;
-- (end of the numbers model's rows for update 76)

-- (a tester's own dates for an event: started, ended or reset early, their farm only)
create table if not exists farm_event_overrides (
  owner uuid primary key references profiles (id) on delete cascade,
  event text not null references farm_events (id) on delete cascade,
  first_day date not null,
  last_day date not null
);
alter table farm_event_overrides enable row level security;
revoke all on farm_event_overrides from authenticated, anon;

-- ----- The event on for you today: a tester's own dates first, else the calendar's (null: none on) -----
create or replace function farm_event_current(me uuid, k text) returns farm_events
language sql stable security definer set search_path = public as $$
  select e.* from farm_events e
  where (k is null or e.kind = k)
    and (case when exists (select 1 from farm_event_overrides o where o.owner = me and o.event = e.id)
      then farm_day() between (select o.first_day from farm_event_overrides o where o.owner = me) and (select o.last_day from farm_event_overrides o where o.owner = me)
      else farm_day() between e.first_day and e.last_day end)
  order by e.sort limit 1
$$;
revoke execute on function farm_event_current(uuid, text) from public, anon, authenticated;
-- (an event's last day for you: a tester's own, else the calendar's)
create or replace function farm_event_last(me uuid, e farm_events) returns date
language sql stable security definer set search_path = public as $$
  select coalesce((select o.last_day from farm_event_overrides o where o.owner = me and o.event = e.id), e.last_day)
$$;
revoke execute on function farm_event_last(uuid, farm_events) from public, anon, authenticated;
-- (a red lantern's worth in farm gold at a level: a quarter of a mandarin's sale (the numbers model's lanternGold))
create or replace function farm_event_lantern_gold(lvl integer) returns bigint
language sql stable security definer set search_path = public as $$
  select coalesce((select round(ep.sell / 4.0)::bigint from farm_event_prices ep where ep.crop = 'fruit.mandarin' and ep.level = lvl), 200)
$$;
revoke execute on function farm_event_lantern_gold(integer) from public, anon, authenticated;

-- ----- The page's part: the event on, else coming (14 days ahead), else the newest with a step reached and unclaimed -----
create or replace function farm_event_json(me uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  e farm_events;
  state text;
  lvl integer := coalesce((select f.level from farm_farms f where f.owner = me), 1);
begin
  e := farm_event_current(me, null);
  if e.id is not null then state := 'on';
  else
    -- (a step still to claim comes before the next one coming: a step reached stays yours to claim (the stage review))
    select x.* into e from farm_events x where farm_event_last(me, x) < farm_day()
      and exists (select 1 from farm_event_steps s where s.kind = x.kind
        and s.lanterns <= coalesce((select t.n from farm_totals t where t.owner = me and t.what = 'event:' || x.id), 0)
        and not exists (select 1 from farm_claims c where c.owner = me and c.what = 'event:' || x.id || ':' || s.step))
      order by x.first_day desc limit 1;
    if e.id is not null then state := 'ended';
    else
      select x.* into e from farm_events x where x.first_day > farm_day() and x.first_day <= farm_day() + 14
        and not exists (select 1 from farm_event_overrides o where o.owner = me and o.event = x.id) order by x.first_day limit 1;
      if e.id is not null then state := 'coming'; end if;
    end if;
  end if;
  if e.id is null then return null; end if;
  return jsonb_build_object('id', e.id, 'kind', e.kind, 'name', e.name, 'year', e.year,
    'first_day', coalesce((select o.first_day from farm_event_overrides o where o.owner = me and o.event = e.id), e.first_day),
    'last_day', farm_event_last(me, e), 'level', e.level, 'state', state, 'open', lvl >= e.level,
    'earned', coalesce((select t.n from farm_totals t where t.owner = me and t.what = 'event:' || e.id), 0),
    'held', coalesce((select w.balance from farm_wallet w where w.owner = me and w.money = 'red_lanterns'), 0),
    'claimed', coalesce((select jsonb_agg(s.step order by s.step) from farm_event_steps s where s.kind = e.kind
      and exists (select 1 from farm_claims c where c.owner = me and c.what = 'event:' || e.id || ':' || s.step)), '[]'),
    'bought', coalesce((select jsonb_agg(w.ware order by w.sort) from farm_event_wares w where w.kind = e.kind and w.once
      and exists (select 1 from earned x where x.user_id = me and x.item = w.item)), '[]'));
end $$;
revoke execute on function farm_event_json(uuid) from public, anon, authenticated;

-- ----- When an event's ended (for you): your red lanterns left and its seeds still in your bag turned into farm gold,
-- once, each its ledger line; what it was, said once (farm_get's `event_end`: every event settled now, added up). Run by
-- the first farm_get after its end; while the next of its kind is on, its red lanterns and seeds carry into it (the same
-- kind's), all settled at that one's end, added up; seeds at the lowest price paid for them (farm_items.paid), never
-- more than today's -----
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
    held := coalesce((select w.balance from farm_wallet w where w.owner = me and w.money = 'red_lanterns'), 0);
    if held > 0 then
      perform farm_pay(me, 'red_lanterns', -held, 'Red lanterns into farm gold', null);
      gold := held * farm_event_lantern_gold(lvl);
      perform farm_pay(me, 'gold', gold, 'Red lanterns after ' || e.name, null);
    end if;
    for r in select i.item, i.count, i.paid, c.id as crop, c.name from farm_items i join farm_crops c on 'seed.' || c.id = i.item where i.owner = me and c.event = e.kind and i.count > 0 loop
      perform farm_give(me, r.item, -r.count);
      sgold := sgold + r.count * least(coalesce(r.paid, (select ep.seed from farm_event_prices ep where ep.crop = r.crop and ep.level = lvl), 0), coalesce((select ep.seed from farm_event_prices ep where ep.crop = r.crop and ep.level = lvl), 0));
      seeds := seeds || jsonb_build_array(jsonb_build_object('crop', r.crop, 'n', r.count));
    end loop;
    if sgold > 0 then perform farm_pay(me, 'gold', sgold, 'Seeds after ' || e.name, null); end if;
    all_held := all_held + held;
    all_gold := all_gold + gold;
    all_sgold := all_sgold + sgold;
    all_seeds := all_seeds || seeds;
    said := jsonb_build_object('id', e.id, 'name', e.name, 'lanterns', all_held, 'gold', all_gold, 'seeds', all_seeds, 'seed_gold', all_sgold);
  end loop;
  return said;
end $$;
revoke execute on function farm_event_settle(uuid) from public, anon, authenticated;

-- ----- A step's reward claimed (one, or every one reached: step null), once, after the end too -----
create or replace function farm_event_claim(event_id text, step integer, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  a jsonb;
  e farm_events;
  s farm_event_steps;
  earned_n bigint;
  got jsonb := '[]';
  crop text;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  select * into e from farm_events x where x.id = event_id;
  if not found then raise exception 'That isn''t an event.'; end if;
  if f.level < e.level then raise exception '% opens at level %.', e.name, e.level; end if;
  earned_n := coalesce((select t.n from farm_totals t where t.owner = me and t.what = 'event:' || e.id), 0);
  for s in select x.* from farm_event_steps x where x.kind = e.kind and (farm_event_claim.step is null or x.step = farm_event_claim.step) and x.lanterns <= earned_n order by x.step loop
    insert into farm_claims (owner, what, at) values (me, 'event:' || e.id || ':' || s.step, farm_now()) on conflict do nothing;
    if not found then continue; end if;
    if s.what = 'seeds' then
      select k.id into crop from farm_crops k where k.for_sale and k.rhythm = 'day' and k.harvests = 1 and k.level <= f.level order by k.level desc, k.sort limit 1;
      perform farm_give(me, 'seed.' || crop, s.n);
    elsif s.what = 'bags' then perform farm_give(me, 'fertiliser', s.n);
    elsif s.what = 'gold' then perform farm_pay(me, 'gold', (select l.task_gold from farm_levels l where l.level = f.level) * s.n, e.name || ': step ' || s.step, req);
    elsif s.what = 'gems' then perform farm_pay(me, 'gems', s.n, e.name || ': step ' || s.step, req);
    elsif s.what = 'acorns' then perform farm_pay(me, 'acorns', s.n, e.name || ': step ' || s.step, req);
    elsif s.what = 'deco' then insert into farm_field_decos (owner, deco, at) values (me, s.item, farm_now()) on conflict do nothing;
    end if;
    got := got || jsonb_build_array(jsonb_build_object('step', s.step, 'what', s.what, 'n', s.n, 'item', s.item, 'crop', case when s.what = 'seeds' then crop end));
  end loop;
  if jsonb_array_length(got) = 0 then raise exception 'Nothing to claim yet.'; end if;
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('claimed', got));
end $$;
revoke execute on function farm_event_claim(text, integer, text) from public, anon;
grant execute on function farm_event_claim(text, integer, text) to authenticated;

-- ----- The stall: red lanterns for things while the event's on, as often as you have them (the post once) -----
create or replace function farm_event_buy(ware text, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  a jsonb;
  e farm_events;
  w farm_event_wares;
  crop text;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  e := farm_event_current(me, null);
  if e.id is null then raise exception 'The stall comes with its event.'; end if;
  if f.level < e.level then raise exception '% opens at level %.', e.name, e.level; end if;
  select * into w from farm_event_wares x where x.kind = e.kind and x.ware = farm_event_buy.ware;
  if not found then raise exception 'The stall hasn''t got that.'; end if;
  if w.once and exists (select 1 from earned x where x.user_id = me and x.item = w.item) then raise exception 'You have it already.'; end if;
  perform farm_pay(me, 'red_lanterns', -w.lanterns, e.name || ': ' || w.name, req);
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

-- ----- The testers' own dates (their farm only): start the next event now, end it now, or reset it (its red lanterns,
-- steps, end and dates gone, for the real one; a thing bought at the stall stays yours) -----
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
    delete from farm_totals t where t.owner = me and t.what = 'event:' || e.id;
    delete from farm_claims c where c.owner = me and (c.what like 'event:' || e.id || ':%' or c.what = 'event_end:' || e.id);
    held := coalesce((select w.balance from farm_wallet w where w.owner = me and w.money = 'red_lanterns'), 0);
    if held > 0 then perform farm_pay(me, 'red_lanterns', -held, 'Reset by a tester', req); end if; -- (money only through the ledger)
    delete from farm_event_overrides o where o.owner = me;
  else
    raise exception 'The testers can start, end or reset an event.';
  end if;
  return farm_answer(me, req, farm_json(me));
end $$;
revoke execute on function farm_tester_event(text, text) from public, anon;
grant execute on function farm_tester_event(text, text) to authenticated;

-- ----- A sixth way to earn things: an event's stall (decision 0012) -----
alter table earned drop constraint if exists earned_source_check;
alter table earned add constraint earned_source_check check (source in ('farm_merchant', 'farm_testing', 'farm_gift', 'farm_trip', 'farm_achievement', 'farm_event')) not valid;
create or replace function earn_item(who uuid, item text, source text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if who is null or item is null or item !~ '^[a-z]+\.[a-zA-Z0-9_]{1,60}$' then raise exception 'That isn''t a thing to earn.'; end if;
  if source is null or source not in ('farm_merchant', 'farm_testing', 'farm_gift', 'farm_trip', 'farm_achievement', 'farm_event') then raise exception 'That isn''t a way to earn things.'; end if;
  insert into earned (user_id, item, source) values (who, earn_item.item, earn_item.source) on conflict do nothing;
end $$;
revoke execute on function earn_item(uuid, text, text) from public, anon, authenticated;

-- ----- The farm as the page sees it: a copy of 74's farm_json, the event in it -----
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
    'tricks_open', farm_any_real_friend(me), -- (stage L: the Shop's Tricks part opens with a real friend)
    'picked', coalesce((select jsonb_object_agg(q.plot, q.picked) from farm_plots q where q.owner = me and q.picked > 0), '{}'),
    'invited_by', farm_invited_by(me),
    'welcome', farm_welcome_waiting(me),
    -- (stage 4c: the rare seed gifts waiting (each gems day's, 4 weeks; none from before update 44), their crop at your level)
    'rare_gifts', coalesce((select jsonb_agg(jsonb_build_object('day', d::date, 'crop', farm_rare_crop(d::date, f.level), 'bean', f.level >= 40) order by d)
      from generate_series(greatest(f.made_day, coalesce(f.rare_from, f.made_day), today - 27), today, interval '1 day') d
      where farm_gift_of(d::date) = 'gems' and not exists (select 1 from farm_claims c where c.owner = me and c.what = 'rare:' || to_char(d, 'YYYY-MM-DD'))), '[]'),
    'counts', coalesce((select jsonb_object_agg(day, w) from (select day, jsonb_object_agg(what, n) w from farm_counts
      where owner = me and day >= today - 6 group by day) x), '{}'),
    -- (stage S: each special plant's challenge and how far along; the plant of the day at your level)
    'special', farm_special_json(me), 'plant_of_day', farm_plant_of_day(today, f.level),
    'ranch', farm_ranch_json(me), -- (update 49)
    -- (update 51: the travelling merchant (once you have the paddock); each kind's goods since its last giant)
    'merchant', farm_merchant_json(me),
    'giant_since', coalesce((select jsonb_object_agg(g.kind, g.since) from farm_giant_counts g where g.owner = me), '{}'),
    'trip', farm_trip_json(me), -- (update 63: your pet's trip)
    'achievements', farm_ach_json(me), -- (update 73: the counts and the stars claimed)
    'field_decos', farm_field_json(me), -- (update 74: the field's decorations you have and the ones shown)
    'event', farm_event_json(me)); -- (update 76: the event on, coming, or with a step still to claim)
end $$;
revoke execute on function farm_json(uuid) from public, anon, authenticated;

-- ----- Opening your farm: a copy of the latest farm_get, an ended event's change said -----
create or replace function farm_get() returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  r record;
  rewards jsonb := '[]';
  opened jsonb; -- (stage A: gifts from Sunrise opened)
  news boolean := false; -- (update 68: the change's card)
  ended jsonb; -- (update 76: an event ended since: what was left, turned into farm gold, said once)
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  insert into farm_farms (owner, room_at, made_at, made_day) values (me, farm_now(), farm_now(), farm_day())
    on conflict (owner) do nothing;
  if found then
    insert into farm_plots (owner, plot) select me, g from generate_series(0, 5) g on conflict do nothing;
    perform farm_pay(me, 'gold', 6000, 'A new farm', null);
    perform farm_pay(me, 'gems', 0, 'A new farm', null);
    perform farm_give(me, 'seed.veg.potato', 6);
    perform farm_give(me, 'seed.veg.radish', 12);
  end if;
  perform farm_lock(me);
  perform farm_ranch_settle(me); -- (update 49: the ranch's goods built up since, settled first)
  perform farm_merchant_open(me); -- (update 51: the merchant's days: today's counted on opening)
  opened := sunrise_gift_open(me); -- (stage A: gifts from Sunrise, each opened once)
  -- (update 41: an invite's reward, settled only in the inviter's own call: a friend you invited has played their farm on
  -- 3 days, and you're real friends (not blocked either way); 2 bags of fertiliser and 10 gems; at most 5 in all)
  for r in select i.invitee from farm_invites i where i.inviter = me and i.rewarded_at is null
      and coalesce((select t.n from farm_totals t where t.owner = i.invitee and t.what = 'days'), 0) >= 3
      and farm_real_friends(me, i.invitee) and not is_blocked_between(me, i.invitee) order by i.at loop
    exit when (select count(*) from farm_invites x where x.inviter = me and x.rewarded_at is not null) >= 5;
    update farm_invites set rewarded_at = farm_now() where inviter = me and invitee = r.invitee;
    perform farm_give(me, 'fertiliser', 2);
    perform farm_pay(me, 'gems', 10, 'Thanks for inviting a friend', null);
    rewards := rewards || jsonb_build_array(farm_name(r.invitee));
  end loop;
  -- (update 41: the welcome back, offered when it's earned (farm_offer_welcome))
  perform farm_offer_welcome(me);
  -- (keeping only what's needed: the ledger 90 days, answers a day, the day's counts 8 days; and everyone's farm logs 7
  -- days and friends' day counts 8, whoever opens a farm: a player who stops playing doesn't keep collecting who visited)
  delete from farm_ledger where owner = me and at < farm_now() - interval '90 days';
  delete from farm_requests where owner = me and at < farm_now() - interval '1 day';
  delete from farm_counts where owner = me and day < farm_day() - 8;
  delete from farm_log where at < farm_now() - interval '7 days';
  delete from farm_friend_day where day < farm_day() - 8;
  -- (update 67: swap offers answered, lapsed or gone more than 7 days ago, any made more than 10 days ago, and any whose
  -- two players' accounts are both gone: everyone's)
  delete from farm_swaps where (state <> 'open' and answered_at < farm_now() - interval '7 days') or made < farm_now() - interval '10 days'
    or (from_id is null and to_id is null);
  -- (update 63: a trip's postcards whose time has come while it's away: found now, said once)
  -- (update 68: nothing comes by mail while your pet's away: everything at home, listed once. The change's card, once: its
  -- claim taken at the first opening after 68, said only to a farm that travelled with snacks before)
  insert into farm_claims (owner, what, at) values (me, 'trip_food_news', farm_now()) on conflict do nothing;
  if found then news := exists (select 1 from farm_trips x where x.owner = me); end if;
  perform farm_place_gems(me, null); -- (update 67: a set whose place opened by the testers' level tool)
  ended := farm_event_settle(me);
  return farm_json(me) || jsonb_build_object('invite_rewards', rewards, 'sunrise_gifts', opened -> 'gifts', 'sunrise_levels', opened -> 'levels', 'trip_news', news, 'event_end', ended);
end $$;
revoke execute on function farm_get() from public, anon;
grant execute on function farm_get() to authenticated;

-- ----- Planting, tending, harvesting: a copy of the latest farm_act: an event's crop only while it's on, never fast
-- fertiliser on it, its red lanterns at each harvest -----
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
        if ev.id is not null then
          lan := c.lanterns;
          lan_all := lan_all + lan;
          perform farm_count(me, 'event:' || ev.id, lan, null);
        else
          late_gold := late_gold + c.lanterns * farm_event_lantern_gold(f.level);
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
  if lan_all > 0 then perform farm_pay(me, 'red_lanterns', lan_all, 'Red lanterns from your crops', req); end if; -- (update 76: one line a call)
  if late_gold > 0 then perform farm_pay(me, 'gold', late_gold, 'Red lanterns after the event', req); end if;
  reached := farm_add_xp(me, gained, req);
  -- (stage 4c: the collections this harvest made ready to claim: said on its card)
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('done', done, 'skipped', skipped, 'levels', reached,
    'completed', case when what = 'harvest' then to_jsonb(array(select x from unnest(farm_ready_collections(me)) x where not x = any(ready0))) else '[]'::jsonb end));
end $$;
revoke execute on function farm_act(integer[], text, text, text) from public, anon;
grant execute on function farm_act(integer[], text, text, text) to authenticated;

-- ----- Seeds: a copy of the latest farm_buy: an event's seeds while it's on, at their price for your level -----
create or replace function farm_buy(crop_id text, n integer, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  c farm_crops;
  a jsonb;
  price bigint; -- (update 76: an event seed's price, kept with it)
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
  -- (update 76: an event's seeds while it's on, from its level, at their price for your level)
  if found and c.special = 'event' then
    if farm_event_current(me, c.event) is null then raise exception 'Those seeds come with their event.'; end if;
    if c.level > f.level then raise exception 'You can buy % seeds from level %.', c.name, c.level; end if;
    if n is null or n < 1 or n > 99 then raise exception 'Buy 1 to 99 seeds at a time.'; end if;
    price := coalesce((select ep.seed from farm_event_prices ep where ep.crop = c.id and ep.level = f.level), c.seed);
    perform farm_pay(me, 'gold', -(price * n), 'Seeds', req);
    perform farm_give(me, 'seed.' || c.id, n);
    -- (the lowest price a seed was paid for (update 61's column): what the end gives back, never more)
    update farm_items set paid = case when count = n or paid is null then price else least(paid, price) end where owner = me and item = 'seed.' || c.id;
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

-- ----- Selling: a copy of the latest farm_sell: an event crop at its price for your level -----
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
    -- (update 68: travel berries are for your pet's trips: passed by in a sale of several, refused alone)
    if c.special = 'trip' then
      if (select count(*) from jsonb_object_keys(items)) = 1 then raise exception 'Travel berries aren''t for selling: they take your pet travelling.'; end if;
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
    elsif c.special = 'event' then
      -- (update 76: an event crop at its price for your level (farm_event_prices))
      if lvl is null then select f2.level into lvl from farm_farms f2 where f2.owner = me; end if;
      total := total + coalesce((select ep.sell from farm_event_prices ep where ep.crop = c.id and ep.level = lvl), c.sell) * times * n;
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

-- ----- Weeds and bugs: a copy of the latest farm_trick: an event's crops as any (the stage review: "Precious crops" was
-- the wrong word for them) -----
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
  if c.special is not null and c.special not in ('guard', 'travel', 'trip', 'event') then raise exception '% are only their owner''s: no tricks on them.', case c.special when 'giant' then 'Giant crops' when 'plant' then 'Special plants' else 'Precious crops' end; end if;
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

-- ----- The field's decorations: a copy of 74's farm_field_deco_buy: an event's style never sold -----
create or replace function farm_field_deco_buy(deco text, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  a jsonb;
  k farm_field_deco_kinds;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  select * into k from farm_field_deco_kinds x where x.id = farm_field_deco_buy.deco;
  if not found then raise exception 'That isn''t a decoration for your field.'; end if;
  if k.event is not null then raise exception 'The % comes from its event, never for farm gold.', lower(k.name); end if; -- (update 76)
  if f.level < k.level then raise exception 'The % comes at level %.', lower(k.name), k.level; end if;
  if exists (select 1 from farm_field_decos d where d.owner = me and d.deco = k.id) then raise exception 'You have the % already.', lower(k.name); end if;
  perform farm_pay(me, 'gold', -k.price, 'Decoration: ' || lower(k.name), req);
  insert into farm_field_decos (owner, deco, at) values (me, k.id, farm_now());
  update farm_farms set field_shown = field_shown || jsonb_build_object(k.spot, k.id) where owner = me;
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('bought', jsonb_build_object('id', k.id, 'name', k.name, 'price', k.price)));
end $$;
revoke execute on function farm_field_deco_buy(text, text) from public, anon;
grant execute on function farm_field_deco_buy(text, text) to authenticated;

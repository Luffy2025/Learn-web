-- Sunrise: the Farm's stage 6a1: pet trips and the album, with two places (docs/design/GARDEN_FARM_PRD.md, "The contract:
-- stage 6")
--
-- From level 10, your farm's home island's pet (the cat, dog or bunny in Your look) goes travelling with a bag of
-- snacks packed from your warehouse (plain crops and ranch goods, used up): three lengths (back in a couple of hours,
-- overnight, once a day), each bag's worth by your level. It comes home at its back time, however late you come, with
-- a postcard for every 10 hours away (a long trip's first while it's still away), never a duplicate till every open
-- postcard is found; a place's set found gives its gems. The first two places (Pebble Bay, Snowcap Village); the album.
-- Run it after update 62. Safe to run more than once. It copies 51's farm_json, 59's farm_get and 61's farm_tester:
-- after running any update that has them again, run this one again. Put the stage's page on main first. In Supabase's
-- SQL editor choose "Run without RLS" if it asks.

-- (update 62 first; stopped before anything changes when it isn't there)
do $$
begin
  if not exists (select 1 from farm_crops where id = 'veg.rice') then
    raise exception 'Run update 62 first (supabase/updates/update-62-farm-crops-4.sql), then this one.';
  end if;
end $$;

-- ----- The places, their postcards, each level's bags (read by anyone signed in) -----
create table if not exists farm_places (
  id text primary key check (id ~ '^[a-z_]{1,30}$'),
  name text not null check (char_length(name) between 1 and 40),
  level integer not null check (level between 1 and 100),
  words text not null default '' check (char_length(words) <= 120),
  cards integer not null check (cards between 1 and 12),
  gems integer not null default 0 check (gems between 0 and 100),
  sort integer not null default 0
);
alter table farm_places enable row level security;
drop policy if exists farm_places_read on farm_places;
create policy farm_places_read on farm_places for select to authenticated using (true);
grant select on farm_places to authenticated;
create table if not exists farm_postcards (
  id text primary key check (id ~ '^[a-z_]{1,30}\.[0-9]{1,2}$'),
  place text not null references farm_places (id) on delete cascade,
  n integer not null check (n between 1 and 12),
  words text not null default '' check (char_length(words) <= 120)
);
alter table farm_postcards enable row level security;
drop policy if exists farm_postcards_read on farm_postcards;
create policy farm_postcards_read on farm_postcards for select to authenticated using (true);
grant select on farm_postcards to authenticated;
create table if not exists farm_trip_bags (
  level integer not null check (level between 1 and 100),
  length text not null check (length in ('short', 'night', 'day')),
  hours numeric not null check (hours > 0 and hours <= 48 and hours = round(hours)), -- (whole hours: farm_totals counts them)
  worth bigint not null check (worth >= 0),
  primary key (level, length)
);
alter table farm_trip_bags enable row level security;
drop policy if exists farm_trip_bags_read on farm_trip_bags;
create policy farm_trip_bags_read on farm_trip_bags for select to authenticated using (true);
grant select on farm_trip_bags to authenticated;
-- (the numbers model's rows for update 63: node tools/farm-economy.mjs --sql63; don't edit by hand)
insert into farm_places (id, name, level, words, cards, gems, sort) values
  ('pebble_bay', 'Pebble Bay', 10, 'a seaside town of little boats and striped huts', 6, 10, 1),
  ('snowcap', 'Snowcap Village', 10, 'a snowy mountain village of wooden houses', 6, 10, 2)
on conflict (id) do update set name = excluded.name, level = excluded.level, words = excluded.words, cards = excluded.cards, gems = excluded.gems, sort = excluded.sort;
insert into farm_postcards (id, place, n, words) values
  ('pebble_bay.1', 'pebble_bay', 1, 'The little boats bob in the harbour.'),
  ('pebble_bay.2', 'pebble_bay', 2, 'Striped huts all along the beach!'),
  ('pebble_bay.3', 'pebble_bay', 3, 'I found a shell as big as my paw.'),
  ('pebble_bay.4', 'pebble_bay', 4, 'The lighthouse winks at me.'),
  ('pebble_bay.5', 'pebble_bay', 5, 'A picnic by the water. Yum!'),
  ('pebble_bay.6', 'pebble_bay', 6, 'Waves to chase and sand to dig.'),
  ('snowcap.1', 'snowcap', 1, 'Snow up to my nose!'),
  ('snowcap.2', 'snowcap', 2, 'Smoke curls from every chimney.'),
  ('snowcap.3', 'snowcap', 3, 'A sled ride down the hill. Whee!'),
  ('snowcap.4', 'snowcap', 4, 'Warm by the fire at the inn.'),
  ('snowcap.5', 'snowcap', 5, 'The mountains glow pink at sunrise.'),
  ('snowcap.6', 'snowcap', 6, 'I made a little snow friend.')
on conflict (id) do update set place = excluded.place, n = excluded.n, words = excluded.words;
insert into farm_trip_bags (level, length, hours, worth) values
  (1, 'short', 2, 690),
  (1, 'night', 10, 3500),
  (1, 'day', 20, 6900),
  (2, 'short', 2, 690),
  (2, 'night', 10, 3500),
  (2, 'day', 20, 6900),
  (3, 'short', 2, 810),
  (3, 'night', 10, 4000),
  (3, 'day', 20, 8100),
  (4, 'short', 2, 810),
  (4, 'night', 10, 4000),
  (4, 'day', 20, 8100),
  (5, 'short', 2, 920),
  (5, 'night', 10, 4600),
  (5, 'day', 20, 9200),
  (6, 'short', 2, 920),
  (6, 'night', 10, 4600),
  (6, 'day', 20, 9200),
  (7, 'short', 2, 1000),
  (7, 'night', 10, 5200),
  (7, 'day', 20, 10000),
  (8, 'short', 2, 1000),
  (8, 'night', 10, 5200),
  (8, 'day', 20, 10000),
  (9, 'short', 2, 1200),
  (9, 'night', 10, 5800),
  (9, 'day', 20, 12000),
  (10, 'short', 2, 1200),
  (10, 'night', 10, 5800),
  (10, 'day', 20, 12000),
  (11, 'short', 2, 1600),
  (11, 'night', 10, 8200),
  (11, 'day', 20, 16000),
  (12, 'short', 2, 1600),
  (12, 'night', 10, 8200),
  (12, 'day', 20, 16000),
  (13, 'short', 2, 1800),
  (13, 'night', 10, 9000),
  (13, 'day', 20, 18000),
  (14, 'short', 2, 1800),
  (14, 'night', 10, 9000),
  (14, 'day', 20, 18000),
  (15, 'short', 2, 1900),
  (15, 'night', 10, 9700),
  (15, 'day', 20, 19000),
  (16, 'short', 2, 1900),
  (16, 'night', 10, 9700),
  (16, 'day', 20, 19000),
  (17, 'short', 2, 2100),
  (17, 'night', 10, 10000),
  (17, 'day', 20, 21000),
  (18, 'short', 2, 2100),
  (18, 'night', 10, 10000),
  (18, 'day', 20, 21000),
  (19, 'short', 2, 2200),
  (19, 'night', 10, 11000),
  (19, 'day', 20, 22000),
  (20, 'short', 2, 2200),
  (20, 'night', 10, 11000),
  (20, 'day', 20, 22000),
  (21, 'short', 2, 2400),
  (21, 'night', 10, 12000),
  (21, 'day', 20, 24000),
  (22, 'short', 2, 2400),
  (22, 'night', 10, 12000),
  (22, 'day', 20, 24000),
  (23, 'short', 2, 2500),
  (23, 'night', 10, 13000),
  (23, 'day', 20, 25000),
  (24, 'short', 2, 2500),
  (24, 'night', 10, 13000),
  (24, 'day', 20, 25000),
  (25, 'short', 2, 2700),
  (25, 'night', 10, 13000),
  (25, 'day', 20, 27000),
  (26, 'short', 2, 3300),
  (26, 'night', 10, 17000),
  (26, 'day', 20, 33000),
  (27, 'short', 2, 3300),
  (27, 'night', 10, 17000),
  (27, 'day', 20, 33000),
  (28, 'short', 2, 3500),
  (28, 'night', 10, 18000),
  (28, 'day', 20, 35000),
  (29, 'short', 2, 3500),
  (29, 'night', 10, 18000),
  (29, 'day', 20, 35000),
  (30, 'short', 2, 3500),
  (30, 'night', 10, 18000),
  (30, 'day', 20, 35000),
  (31, 'short', 2, 3700),
  (31, 'night', 10, 18000),
  (31, 'day', 20, 37000),
  (32, 'short', 2, 3700),
  (32, 'night', 10, 18000),
  (32, 'day', 20, 37000),
  (33, 'short', 2, 3700),
  (33, 'night', 10, 18000),
  (33, 'day', 20, 37000),
  (34, 'short', 2, 3900),
  (34, 'night', 10, 19000),
  (34, 'day', 20, 39000),
  (35, 'short', 2, 3900),
  (35, 'night', 10, 19000),
  (35, 'day', 20, 39000),
  (36, 'short', 2, 3900),
  (36, 'night', 10, 19000),
  (36, 'day', 20, 39000),
  (37, 'short', 2, 4100),
  (37, 'night', 10, 20000),
  (37, 'day', 20, 41000),
  (38, 'short', 2, 4100),
  (38, 'night', 10, 20000),
  (38, 'day', 20, 41000),
  (39, 'short', 2, 4100),
  (39, 'night', 10, 20000),
  (39, 'day', 20, 41000),
  (40, 'short', 2, 4200),
  (40, 'night', 10, 21000),
  (40, 'day', 20, 42000),
  (41, 'short', 2, 5000),
  (41, 'night', 10, 25000),
  (41, 'day', 20, 50000),
  (42, 'short', 2, 5000),
  (42, 'night', 10, 25000),
  (42, 'day', 20, 50000),
  (43, 'short', 2, 5000),
  (43, 'night', 10, 25000),
  (43, 'day', 20, 50000),
  (44, 'short', 2, 5300),
  (44, 'night', 10, 26000),
  (44, 'day', 20, 53000),
  (45, 'short', 2, 5300),
  (45, 'night', 10, 26000),
  (45, 'day', 20, 53000),
  (46, 'short', 2, 5300),
  (46, 'night', 10, 26000),
  (46, 'day', 20, 53000),
  (47, 'short', 2, 5300),
  (47, 'night', 10, 26000),
  (47, 'day', 20, 53000),
  (48, 'short', 2, 5300),
  (48, 'night', 10, 26000),
  (48, 'day', 20, 53000),
  (49, 'short', 2, 5300),
  (49, 'night', 10, 26000),
  (49, 'day', 20, 53000),
  (50, 'short', 2, 5300),
  (50, 'night', 10, 26000),
  (50, 'day', 20, 53000),
  (51, 'short', 2, 5300),
  (51, 'night', 10, 26000),
  (51, 'day', 20, 53000),
  (52, 'short', 2, 5300),
  (52, 'night', 10, 26000),
  (52, 'day', 20, 53000),
  (53, 'short', 2, 5300),
  (53, 'night', 10, 26000),
  (53, 'day', 20, 53000),
  (54, 'short', 2, 5300),
  (54, 'night', 10, 26000),
  (54, 'day', 20, 53000),
  (55, 'short', 2, 5300),
  (55, 'night', 10, 26000),
  (55, 'day', 20, 53000),
  (56, 'short', 2, 6100),
  (56, 'night', 10, 30000),
  (56, 'day', 20, 61000),
  (57, 'short', 2, 6100),
  (57, 'night', 10, 30000),
  (57, 'day', 20, 61000),
  (58, 'short', 2, 6100),
  (58, 'night', 10, 30000),
  (58, 'day', 20, 61000),
  (59, 'short', 2, 6100),
  (59, 'night', 10, 30000),
  (59, 'day', 20, 61000),
  (60, 'short', 2, 6100),
  (60, 'night', 10, 30000),
  (60, 'day', 20, 61000),
  (61, 'short', 2, 6100),
  (61, 'night', 10, 30000),
  (61, 'day', 20, 61000),
  (62, 'short', 2, 6100),
  (62, 'night', 10, 30000),
  (62, 'day', 20, 61000),
  (63, 'short', 2, 6100),
  (63, 'night', 10, 30000),
  (63, 'day', 20, 61000),
  (64, 'short', 2, 6100),
  (64, 'night', 10, 30000),
  (64, 'day', 20, 61000),
  (65, 'short', 2, 6100),
  (65, 'night', 10, 30000),
  (65, 'day', 20, 61000),
  (66, 'short', 2, 6100),
  (66, 'night', 10, 30000),
  (66, 'day', 20, 61000),
  (67, 'short', 2, 6100),
  (67, 'night', 10, 30000),
  (67, 'day', 20, 61000),
  (68, 'short', 2, 6100),
  (68, 'night', 10, 30000),
  (68, 'day', 20, 61000),
  (69, 'short', 2, 6100),
  (69, 'night', 10, 30000),
  (69, 'day', 20, 61000),
  (70, 'short', 2, 6100),
  (70, 'night', 10, 30000),
  (70, 'day', 20, 61000),
  (71, 'short', 2, 6900),
  (71, 'night', 10, 35000),
  (71, 'day', 20, 69000),
  (72, 'short', 2, 6900),
  (72, 'night', 10, 35000),
  (72, 'day', 20, 69000),
  (73, 'short', 2, 6900),
  (73, 'night', 10, 35000),
  (73, 'day', 20, 69000),
  (74, 'short', 2, 6900),
  (74, 'night', 10, 35000),
  (74, 'day', 20, 69000),
  (75, 'short', 2, 6900),
  (75, 'night', 10, 35000),
  (75, 'day', 20, 69000),
  (76, 'short', 2, 6900),
  (76, 'night', 10, 35000),
  (76, 'day', 20, 69000),
  (77, 'short', 2, 6900),
  (77, 'night', 10, 35000),
  (77, 'day', 20, 69000),
  (78, 'short', 2, 6900),
  (78, 'night', 10, 35000),
  (78, 'day', 20, 69000),
  (79, 'short', 2, 6900),
  (79, 'night', 10, 35000),
  (79, 'day', 20, 69000),
  (80, 'short', 2, 6900),
  (80, 'night', 10, 35000),
  (80, 'day', 20, 69000),
  (81, 'short', 2, 6900),
  (81, 'night', 10, 35000),
  (81, 'day', 20, 69000),
  (82, 'short', 2, 6900),
  (82, 'night', 10, 35000),
  (82, 'day', 20, 69000),
  (83, 'short', 2, 6900),
  (83, 'night', 10, 35000),
  (83, 'day', 20, 69000),
  (84, 'short', 2, 6900),
  (84, 'night', 10, 35000),
  (84, 'day', 20, 69000),
  (85, 'short', 2, 6900),
  (85, 'night', 10, 35000),
  (85, 'day', 20, 69000),
  (86, 'short', 2, 7700),
  (86, 'night', 10, 39000),
  (86, 'day', 20, 77000),
  (87, 'short', 2, 7700),
  (87, 'night', 10, 39000),
  (87, 'day', 20, 77000),
  (88, 'short', 2, 7700),
  (88, 'night', 10, 39000),
  (88, 'day', 20, 77000),
  (89, 'short', 2, 7700),
  (89, 'night', 10, 39000),
  (89, 'day', 20, 77000),
  (90, 'short', 2, 7700),
  (90, 'night', 10, 39000),
  (90, 'day', 20, 77000),
  (91, 'short', 2, 7700),
  (91, 'night', 10, 39000),
  (91, 'day', 20, 77000),
  (92, 'short', 2, 7700),
  (92, 'night', 10, 39000),
  (92, 'day', 20, 77000),
  (93, 'short', 2, 7700),
  (93, 'night', 10, 39000),
  (93, 'day', 20, 77000),
  (94, 'short', 2, 7700),
  (94, 'night', 10, 39000),
  (94, 'day', 20, 77000),
  (95, 'short', 2, 7700),
  (95, 'night', 10, 39000),
  (95, 'day', 20, 77000),
  (96, 'short', 2, 7700),
  (96, 'night', 10, 39000),
  (96, 'day', 20, 77000),
  (97, 'short', 2, 7700),
  (97, 'night', 10, 39000),
  (97, 'day', 20, 77000),
  (98, 'short', 2, 7700),
  (98, 'night', 10, 39000),
  (98, 'day', 20, 77000),
  (99, 'short', 2, 7700),
  (99, 'night', 10, 39000),
  (99, 'day', 20, 77000),
  (100, 'short', 2, 7700),
  (100, 'night', 10, 39000),
  (100, 'day', 20, 77000)
on conflict (level, length) do update set hours = excluded.hours, worth = excluded.worth;
-- (end of the numbers model's rows for update 63)

-- (a postcard for every 10 hours away (the numbers model's TRIP.card); trips from level 10 (TRIP.level))
create or replace function farm_trip_card_hours() returns numeric language sql immutable as $$ select 10::numeric $$;
create or replace function farm_trip_level() returns integer language sql immutable as $$ select 10 $$;

-- ----- A farm's trip (one at a time) and the postcards it has found. No read policy: only the farm's own functions read
-- them (R33: the postcards a trip will bring are never seen before they're found) -----
create table if not exists farm_trips (
  owner uuid primary key references profiles (id) on delete cascade,
  pet text not null check (pet in ('cat', 'dog', 'bunny')),
  length text not null check (length in ('short', 'night', 'day')),
  worth bigint not null default 0 check (worth >= 0),
  started timestamptz not null,
  back_at timestamptz not null,
  place text references farm_places (id) on delete set null,
  cards jsonb not null default '[]' check (jsonb_typeof(cards) = 'array'),
  home boolean not null default false
);
alter table farm_trips enable row level security;
create table if not exists farm_postcards_found (
  owner uuid not null references profiles (id) on delete cascade,
  card text not null references farm_postcards (id) on delete cascade,
  n integer not null default 1 check (n >= 1),
  pet text not null check (pet in ('cat', 'dog', 'bunny')),
  first_at timestamptz not null,
  primary key (owner, card)
);
alter table farm_postcards_found enable row level security;
-- (the hours away in all: farm_totals' trip_hours)
alter table farm_totals drop constraint if exists farm_totals_what_check;
alter table farm_totals add constraint farm_totals_what_check
  check (what ~ '^(plant|harvest|sell|tend|buy|exchange|feed|days|help|soil|feed_fast|buy_gems|collect|trough|animal|trip_hours|kind:(veg|fruit|flower)\.[a-z_]{1,30}|kind:goods\.[a-z_]{1,30})$') not valid;

-- (the pet that goes: your farm's home island's (the first island, as update 39 finds it), its look's pet; only a cat, a
-- dog or a bunny (the settings are the page's to write))
create or replace function farm_home_pet(who uuid) returns text
language sql stable security definer set search_path = public as $$
  select case when x.p in ('cat', 'dog', 'bunny') then x.p end
  from (select w.settings -> 'avatar' ->> 'pet' as p from worlds w where w.owner = who order by w.created_at, w.id limit 1) x
$$;
revoke execute on function farm_home_pet(uuid) from public, anon, authenticated;

-- (a snack's worth: a plain ordinary crop's or a ranch good's `sell`; null: it can't go in a bag (lucky, rare, golden,
-- giant, precious, a special plant's, the guard's, grass, seeds, anything else))
create or replace function farm_snack_worth(it text) returns bigint
language sql stable security definer set search_path = public as $$
  select case
    when it ~ '^goods\.[a-z_]{1,30}$' then (select k.sell from farm_animal_kinds k where k.good = it and k.sell > 0 limit 1)
    when it ~ '^(veg|fruit|flower)\.[a-z_]{1,30}$' then (select c.sell from farm_crops c where c.id = it and c.special is null and c.sell > 0)
  end
$$;
revoke execute on function farm_snack_worth(text) from public, anon, authenticated;

-- (a trip's place and postcards, rolled when it's sent: the pet's choice of an open place with postcards still to find;
-- a postcard each time the hours away in all pass a 10; never a duplicate till every open one is found (this place's
-- first, then another's), then spares)
create or replace function farm_trip_roll(me uuid, lvl integer, hours numeric, started timestamptz, out trip_place text, out trip_cards jsonb)
language plpgsql volatile security definer set search_path = public as $$
declare
  before numeric := coalesce((select t.n from farm_totals t where t.owner = me and t.what = 'trip_hours'), 0);
  per numeric := farm_trip_card_hours();
  due integer := floor((before + hours) / per) - floor(before / per);
  k integer;
  c text;
  taken text[] := '{}';
begin
  trip_cards := '[]';
  select p.id into trip_place from farm_places p where p.level <= lvl and exists (select 1 from farm_postcards q where q.place = p.id
      and not exists (select 1 from farm_postcards_found x where x.owner = me and x.card = q.id)) order by random() limit 1;
  if trip_place is null then select p.id into trip_place from farm_places p where p.level <= lvl order by random() limit 1; end if;
  for k in 1 .. greatest(due, 0) loop
    c := null;
    select q.id into c from farm_postcards q join farm_places p on p.id = q.place where p.level <= lvl and not (q.id = any(taken))
      and not exists (select 1 from farm_postcards_found x where x.owner = me and x.card = q.id)
      order by (q.place = trip_place) desc, random() limit 1;
    if c is null then
      select q.id into c from farm_postcards q join farm_places p on p.id = q.place where p.level <= lvl
        order by (q.place = trip_place) desc, random() limit 1;
    end if;
    exit when c is null;
    taken := taken || c;
    trip_cards := trip_cards || jsonb_build_array(jsonb_build_object('card', c, 'found', false,
      'at', floor(extract(epoch from started) + ((floor(before / per) + k) * per - before) * 3600)::bigint));
  end loop;
end $$;
revoke execute on function farm_trip_roll(uuid, integer, numeric, timestamptz) from public, anon, authenticated;

-- (the trip's postcards whose time has come by `upto`: found (counted, the pet that found it kept); a place's set found
-- whole: its gems, once; mail: only while it's still away (farm_get's))
create or replace function farm_trip_find(me uuid, upto timestamptz, req text, mail boolean default false) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  t farm_trips;
  c jsonb;
  got jsonb := '[]'::jsonb;
  kept jsonb := '[]';
  pl farm_places;
  gems integer := 0;
begin
  select * into t from farm_trips where owner = me for update;
  if not found or t.home or (mail and t.back_at <= farm_now()) then return jsonb_build_object('cards', '[]'::jsonb, 'gems', 0); end if;
  for c in select * from jsonb_array_elements(t.cards) loop
    if not (c ->> 'found')::boolean and (c ->> 'at')::bigint <= floor(extract(epoch from upto)) then
      insert into farm_postcards_found (owner, card, n, pet, first_at) values (me, c ->> 'card', 1, t.pet, farm_now())
        on conflict (owner, card) do update set n = farm_postcards_found.n + 1;
      got := got || jsonb_build_array(c ->> 'card');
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
  return jsonb_build_object('cards', got, 'gems', gems);
end $$;
revoke execute on function farm_trip_find(uuid, timestamptz, text, boolean) from public, anon, authenticated;

-- (home: once its back time has come: every postcard found, the card's words' parts)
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
    'cards', (select coalesce(jsonb_agg(c ->> 'card'), '[]') from jsonb_array_elements(t.cards) c), 'gems', r -> 'gems');
end $$;
revoke execute on function farm_trip_land(uuid, text) from public, anon, authenticated;

-- (the trip as the page sees it: its pet, length, times and place; its postcards only once found)
create or replace function farm_trip_json(me uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('pet', farm_home_pet(me), 'level', farm_trip_level(),
    'out', (select jsonb_build_object('pet', t.pet, 'length', t.length, 'started', t.started, 'back_at', t.back_at, 'place', t.place,
      'home', t.home, 'found', (select coalesce(jsonb_agg(c ->> 'card'), '[]') from jsonb_array_elements(t.cards) c where (c ->> 'found')::boolean))
      from farm_trips t where t.owner = me))
$$;
revoke execute on function farm_trip_json(uuid) from public, anon, authenticated;

-- ----- Sending your pet off: from level 10, with a pet, not away; a bag of allowed snacks you hold, worth at least its
-- length's; a trip past its back time brought home first (its card in the answer); what's packed taken last (a refusal
-- spends nothing) -----
create or replace function farm_trip_send(len text, bag jsonb, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  a jsonb;
  t farm_trips;
  b farm_trip_bags;
  pet text;
  landed jsonb;
  e record;
  n integer;
  w bigint;
  worth bigint := 0;
  roll record;
  started timestamptz := farm_now();
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  if f.level < farm_trip_level() then raise exception 'Trips open at level %.', farm_trip_level(); end if;
  pet := farm_home_pet(me);
  if pet is null then raise exception 'Choose a pet in Your look first: it''s the one that goes travelling.'; end if;
  select * into t from farm_trips where owner = me for update;
  if found and not t.home and t.back_at > farm_now() then raise exception 'Your % is away on a trip.', t.pet; end if;
  if found and not t.home then landed := farm_trip_land(me, req); end if;
  select * into b from farm_trip_bags where level = f.level and length = len;
  if not found then raise exception 'The farm can''t do that.'; end if;
  if bag is null or jsonb_typeof(bag) <> 'object' or (select count(*) from jsonb_object_keys(bag)) not between 1 and 12 then
    raise exception 'Pack something in the bag first.';
  end if;
  for e in select key, value from jsonb_each(bag) loop
    if jsonb_typeof(e.value) <> 'number' or (e.value)::text !~ '^[0-9]{1,4}$' or (e.value)::text::integer < 1 then raise exception 'The farm can''t do that.'; end if;
    w := farm_snack_worth(e.key);
    if w is null then raise exception 'That can''t go in the bag.'; end if;
    if coalesce((select x.count from farm_items x where x.owner = me and x.item = e.key), 0) < (e.value)::text::integer then
      raise exception 'You don''t have that many.';
    end if;
    worth := worth + w * (e.value)::text::integer;
  end loop;
  if worth < b.worth then raise exception 'That bag needs snacks worth % farm gold.', b.worth; end if;
  roll := farm_trip_roll(me, f.level, b.hours, started);
  -- (taken last: everything above refuses before anything's spent)
  for e in select key, value from jsonb_each(bag) loop
    n := (e.value)::text::integer;
    update farm_items set count = count - n where owner = me and item = e.key and count >= n;
    if not found then raise exception 'You don''t have that many.'; end if;
  end loop;
  insert into farm_trips (owner, pet, length, worth, started, back_at, place, cards, home)
    values (me, pet, len, worth, started, started + make_interval(secs => b.hours * 3600), roll.trip_place, roll.trip_cards, false)
    on conflict (owner) do update set pet = excluded.pet, length = excluded.length, worth = excluded.worth, started = excluded.started,
      back_at = excluded.back_at, place = excluded.place, cards = excluded.cards, home = false;
  insert into farm_totals (owner, what, n) values (me, 'trip_hours', b.hours) on conflict (owner, what) do update set n = farm_totals.n + excluded.n;
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('sent', jsonb_build_object('length', len, 'back_at', started + make_interval(secs => b.hours * 3600),
    'place', roll.trip_place, 'place_name', (select p.name from farm_places p where p.id = roll.trip_place)), 'landed', landed));
end $$;
revoke execute on function farm_trip_send(text, jsonb, text) from public, anon;
grant execute on function farm_trip_send(text, jsonb, text) to authenticated;

-- ----- Home: once its back time has come (a second call: already home, no card twice) -----
create or replace function farm_trip_home(req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  a jsonb;
  t farm_trips;
  landed jsonb;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  perform farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  select * into t from farm_trips where owner = me for update;
  if not found or t.home then raise exception 'Your pet''s already home.'; end if;
  if t.back_at > farm_now() then raise exception 'Your % is still away on its trip.', t.pet; end if;
  landed := farm_trip_land(me, req);
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('landed', landed));
end $$;
revoke execute on function farm_trip_home(text) from public, anon;
grant execute on function farm_trip_home(text) to authenticated;

-- (for World: your pet away or not, and back when (the pets feature: no pet follows you while it's away))
create or replace function farm_trip_now() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce((select jsonb_build_object('away', not t.home and t.back_at > farm_now(), 'back_at', t.back_at, 'pet', t.pet, 'now', farm_now())
    from farm_trips t where t.owner = auth.uid()), jsonb_build_object('away', false, 'now', farm_now()))
$$;
revoke execute on function farm_trip_now() from public, anon;
grant execute on function farm_trip_now() to authenticated;

-- (the album: the postcards you've found, each its count, the pet that found it first and when)
create or replace function farm_album() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce((select jsonb_agg(jsonb_build_object('card', x.card, 'n', x.n, 'pet', x.pet, 'first_at', x.first_at) order by x.first_at)
    from farm_postcards_found x where x.owner = auth.uid()), '[]')
$$;
revoke execute on function farm_album() from public, anon;
grant execute on function farm_album() to authenticated;

-- ----- The farm as the page sees it: a copy of 51's farm_json, the trip in it -----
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
    'trip', farm_trip_json(me)); -- (update 63: your pet's trip)
end $$;
revoke execute on function farm_json(uuid) from public, anon, authenticated;

-- ----- Opening your farm: a copy of 59's farm_get, a trip's postcards found while it's away -----
create or replace function farm_get() returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  r record;
  rewards jsonb := '[]';
  opened jsonb; -- (stage A: gifts from Sunrise opened)
  mail jsonb; -- (update 63: postcards come while your pet's away)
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
  -- (update 63: a trip's postcards whose time has come while it's away: found now, said once)
  mail := farm_trip_find(me, farm_now(), null, true);
  return farm_json(me) || jsonb_build_object('invite_rewards', rewards, 'sunrise_gifts', opened -> 'gifts', 'sunrise_levels', opened -> 'levels', 'trip_mail', mail);
end $$;
revoke execute on function farm_get() from public, anon;
grant execute on function farm_get() to authenticated;

-- ----- The panel: a copy of 61's farm_tester, its time tool moving a trip, "trip": your pet home now -----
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
    -- (update 63: a trip's times too: its start, its back time, each postcard's time)
    update farm_trips set started = started - shift, back_at = back_at - shift,
      cards = (select coalesce(jsonb_agg(c || jsonb_build_object('at', (c ->> 'at')::bigint - floor(h * 3600)::bigint)), '[]') from jsonb_array_elements(cards) c)
      where owner = me;
  elsif tool = 'trip' then
    -- (update 63: your pet home now: its back time and every postcard's now (none moved later))
    update farm_trips set back_at = least(back_at, farm_now()),
      cards = (select coalesce(jsonb_agg(c || jsonb_build_object('at', least((c ->> 'at')::bigint, floor(extract(epoch from farm_now()))::bigint))), '[]') from jsonb_array_elements(cards) c)
      where owner = me and not home;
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

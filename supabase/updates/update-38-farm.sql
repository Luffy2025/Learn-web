-- Update 38: Sunrise World, the Farm (docs/design/GARDEN_FARM_PRD.md, stage 2a; decision 0011)
--
-- A farm game played in a 2D farm screen: each person has one farm of up to 24 plots. Plant seeds from your seed bag;
-- crops grow by the clock (even while you're away) through five stages; weeds, bugs and dry patches come in the first
-- half of a crop's growing and each still there when it ripens takes 5% of it; harvest into the warehouse and sell for
-- farm gold; buy seeds and land; level up; daily tasks and the day's gift wait a week; change farm gold into Sunrise
-- coins within a room that fills by the hour and saves up a week. Gems are earned (level ups, main tasks, the gift).
-- Everything is worked out here, by the server's clock (farm_now()), when someone looks or acts (no ticking): nothing a
-- page sends can make a crop grow faster, pay twice or show what's hidden. The numbers are the numbers model's
-- (tools/farm-economy.mjs), copied below as literal rows.
-- It replaces update 37's garden (stage 1 never shipped: its tables and functions go, with any test garden).
-- Run it after update 37. Safe to run more than once.

-- ----- Update 37's garden goes -----
do $$
declare f record;
begin
  for f in select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname like 'garden\_%' loop
    execute 'drop function if exists ' || f.sig || ' cascade';
  end loop;
end $$;
drop table if exists garden_pace, garden_requests, garden_claims, garden_picks, garden_basket, garden_plants, garden_kinds cascade;

-- ----- The farm's tables of numbers (the model's rows, below): read by everyone signed in -----
create table if not exists farm_crops (
  id text primary key check (id ~ '^(veg|fruit|flower)\.[a-z_]{1,30}$'),
  name text not null check (char_length(name) between 1 and 40),
  kind text not null check (kind in ('veg', 'fruit', 'flower')),
  level integer not null check (level between 1 and 100),
  rhythm text not null check (char_length(rhythm) between 1 and 10),
  label text not null check (char_length(label) between 1 and 60),
  grow integer not null check (grow > 0), -- (seconds: the first crop)
  regrow integer not null default 0 check (regrow >= 0), -- (seconds: each crop after, for plants that crop again)
  harvests integer not null default 1 check (harvests between 1 and 10),
  fruit integer not null check (fruit between 1 and 1000),
  sell bigint not null check (sell >= 0),
  seed bigint not null check (seed >= 0),
  xp numeric(10, 2) not null check (xp >= 0),
  stage text not null check (char_length(stage) between 1 and 4),
  for_sale boolean not null default false,
  sort integer not null default 0
);
create table if not exists farm_levels (
  level integer primary key check (level between 1 and 100),
  to_next bigint not null check (to_next >= 0), -- (XP from this level to the next)
  total bigint not null check (total >= 0), -- (XP in all to reach this level)
  gold bigint not null check (gold >= 0), -- (what reaching it pays)
  gems integer not null check (gems >= 0),
  task_gold bigint not null check (task_gold >= 0), -- (a daily task's pay at this level)
  task_xp numeric(10, 2) not null check (task_xp >= 0),
  room integer not null check (room >= 0) -- (Sunrise coins a day the exchange's room fills)
);
create table if not exists farm_land (
  plot integer primary key check (plot between 6 and 23), -- (the 7th plot is plot 6)
  level integer not null check (level between 1 and 100),
  price bigint not null check (price >= 0)
);
create table if not exists farm_main_tasks (
  n integer primary key check (n >= 1),
  words text not null check (char_length(words) between 1 and 80),
  what text not null check (what in ('plant', 'harvest', 'sell', 'tend', 'buy', 'exchange', 'feed', 'kinds', 'level', 'plots')),
  target integer not null check (target >= 1),
  gold bigint not null default 0 check (gold >= 0),
  gems integer not null default 0 check (gems >= 0),
  seed text,
  seeds integer not null default 0 check (seeds >= 0),
  bags integer not null default 0 check (bags >= 0)
);
alter table farm_crops enable row level security;
alter table farm_levels enable row level security;
alter table farm_land enable row level security;
alter table farm_main_tasks enable row level security;
drop policy if exists "the crops" on farm_crops;
create policy "the crops" on farm_crops for select to authenticated using (true);
drop policy if exists "the levels" on farm_levels;
create policy "the levels" on farm_levels for select to authenticated using (true);
drop policy if exists "the land" on farm_land;
create policy "the land" on farm_land for select to authenticated using (true);
drop policy if exists "the main tasks" on farm_main_tasks;
create policy "the main tasks" on farm_main_tasks for select to authenticated using (true);
revoke insert, update, delete on farm_crops, farm_levels, farm_land, farm_main_tasks from authenticated, anon;

-- (the numbers model's rows: node tools/farm-economy.mjs --sql; don't edit by hand)
insert into farm_crops (id, name, kind, level, rhythm, label, grow, regrow, harvests, fruit, sell, seed, xp, stage, for_sale, sort) values
  ('veg.radish', 'Radish', 'veg', 1, 'm1', 'back in a minute', 60, 0, 1, 2, 6, 0, 0.05, '2a', true, 1),
  ('veg.potato', 'Potato', 'veg', 1, 'day', 'once a day', 75600, 0, 1, 20, 800, 1600, 72, '2a', true, 2),
  ('veg.cress', 'Cress', 'veg', 2, 'm2', 'back in 2 minutes', 120, 0, 1, 3, 7, 2, 0.1, '2b', true, 3),
  ('veg.carrot', 'Carrot', 'veg', 2, 'h1', 'back in an hour', 3120, 0, 1, 8, 83, 66, 3, '2a', true, 4),
  ('flower.sunflower', 'Sunflowers', 'flower', 3, 'day2', 'every other day', 151200, 0, 1, 24, 1300, 3100, 144, '2a', true, 5),
  ('veg.spring_onion', 'Spring onions', 'veg', 3, 'm5', 'back in 5 minutes', 300, 0, 1, 4, 14, 6, 0.25, '2b', true, 6),
  ('veg.cabbage', 'Cabbage', 'veg', 4, 'day3', 'a few days away', 226800, 0, 1, 28, 1700, 4800, 216, '2a', true, 7),
  ('veg.pumpkin', 'Pumpkin', 'veg', 5, 'week', 'once a week', 540000, 0, 1, 36, 2600, 9400, 504, '2a', true, 8),
  ('veg.lettuce', 'Lettuce', 'veg', 4, 'm10', 'back in 10 minutes', 600, 0, 1, 5, 22, 11, 0.5, '2a', true, 9),
  ('fruit.tomato', 'Tomato', 'fruit', 5, 'night', 'overnight', 37800, 0, 1, 16, 500, 800, 36, '2a', true, 10),
  ('fruit.strawberry', 'Strawberries', 'fruit', 6, 'school', 'morning to after school', 27000, 0, 1, 14, 400, 560, 25.5, '2b', true, 11),
  ('flower.tulip', 'Tulips', 'flower', 7, 'h2', 'back in a couple of hours', 6300, 0, 1, 10, 130, 130, 6, '2a', true, 12)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, level = excluded.level, rhythm = excluded.rhythm, label = excluded.label, grow = excluded.grow, regrow = excluded.regrow, harvests = excluded.harvests, fruit = excluded.fruit, sell = excluded.sell, seed = excluded.seed, xp = excluded.xp, stage = excluded.stage, for_sale = excluded.for_sale, sort = excluded.sort;
insert into farm_levels (level, to_next, total, gold, gems, task_gold, task_xp, room) values
  (1, 12, 0, 0, 0, 3600, 18, 20),
  (2, 55, 12, 3600, 5, 3600, 18, 21),
  (3, 130, 67, 3600, 5, 3600, 18, 21),
  (4, 250, 197, 3600, 5, 3600, 18, 22),
  (5, 410, 447, 3600, 5, 3600, 18, 22),
  (6, 620, 857, 3600, 5, 3600, 18, 23),
  (7, 870, 1477, 3600, 5, 3600, 18, 23),
  (8, 1200, 2347, 3600, 5, 3600, 18, 24),
  (9, 1500, 3547, 3600, 5, 3600, 18, 24),
  (10, 1900, 5047, 3600, 30, 3600, 18, 25),
  (11, 2300, 6947, 4700, 5, 4700, 25.2, 25),
  (12, 2800, 9247, 4700, 5, 4700, 25.2, 26),
  (13, 3400, 12047, 4700, 5, 4700, 25.2, 26),
  (14, 4000, 15447, 4700, 5, 4700, 25.2, 27),
  (15, 4600, 19447, 4700, 5, 4700, 25.2, 27),
  (16, 5300, 24047, 4700, 5, 4700, 25.2, 28),
  (17, 6100, 29347, 4700, 5, 4700, 25.2, 28),
  (18, 6900, 35447, 4700, 5, 4700, 25.2, 29),
  (19, 7800, 42347, 4700, 5, 4700, 25.2, 29),
  (20, 8700, 50147, 4700, 30, 4700, 25.2, 30),
  (21, 9700, 58847, 4700, 5, 4700, 25.2, 30),
  (22, 11000, 68547, 4700, 5, 4700, 25.2, 31),
  (23, 12000, 79547, 4700, 5, 4700, 25.2, 31),
  (24, 13000, 91547, 4700, 5, 4700, 25.2, 32),
  (25, 14000, 104547, 4700, 5, 4700, 25.2, 32),
  (26, 16000, 118547, 5800, 5, 5800, 32.4, 33),
  (27, 17000, 134547, 5800, 5, 5800, 32.4, 33),
  (28, 18000, 151547, 5800, 5, 5800, 32.4, 34),
  (29, 20000, 169547, 5800, 5, 5800, 32.4, 34),
  (30, 21000, 189547, 5800, 30, 5800, 32.4, 35),
  (31, 23000, 210547, 5800, 5, 5800, 32.4, 35),
  (32, 25000, 233547, 5800, 5, 5800, 32.4, 36),
  (33, 26000, 258547, 5800, 5, 5800, 32.4, 36),
  (34, 28000, 284547, 5800, 5, 5800, 32.4, 37),
  (35, 30000, 312547, 5800, 5, 5800, 32.4, 37),
  (36, 32000, 342547, 5800, 5, 5800, 32.4, 38),
  (37, 34000, 374547, 5800, 5, 5800, 32.4, 38),
  (38, 36000, 408547, 5800, 5, 5800, 32.4, 39),
  (39, 38000, 444547, 5800, 5, 5800, 32.4, 39),
  (40, 40000, 482547, 5800, 30, 5800, 32.4, 40),
  (41, 42000, 522547, 6800, 5, 6800, 39.6, 40),
  (42, 45000, 564547, 6800, 5, 6800, 39.6, 41),
  (43, 47000, 609547, 6800, 5, 6800, 39.6, 41),
  (44, 50000, 656547, 6800, 5, 6800, 39.6, 42),
  (45, 52000, 706547, 6800, 5, 6800, 39.6, 42),
  (46, 55000, 758547, 6800, 5, 6800, 39.6, 43),
  (47, 57000, 813547, 6800, 5, 6800, 39.6, 43),
  (48, 60000, 870547, 6800, 5, 6800, 39.6, 44),
  (49, 63000, 930547, 6800, 5, 6800, 39.6, 44),
  (50, 66000, 993547, 6800, 30, 6800, 39.6, 45),
  (51, 69000, 1059547, 6800, 5, 6800, 39.6, 45),
  (52, 72000, 1128547, 6800, 5, 6800, 39.6, 46),
  (53, 75000, 1200547, 6800, 5, 6800, 39.6, 46),
  (54, 78000, 1275547, 6800, 5, 6800, 39.6, 47),
  (55, 81000, 1353547, 6800, 5, 6800, 39.6, 47),
  (56, 84000, 1434547, 7900, 5, 7900, 46.8, 48),
  (57, 88000, 1518547, 7900, 5, 7900, 46.8, 48),
  (58, 91000, 1606547, 7900, 5, 7900, 46.8, 49),
  (59, 94000, 1697547, 7900, 5, 7900, 46.8, 49),
  (60, 98000, 1791547, 7900, 30, 7900, 46.8, 50),
  (61, 100000, 1889547, 7900, 5, 7900, 46.8, 50),
  (62, 110000, 1989547, 7900, 5, 7900, 46.8, 51),
  (63, 110000, 2099547, 7900, 5, 7900, 46.8, 51),
  (64, 110000, 2209547, 7900, 5, 7900, 46.8, 52),
  (65, 120000, 2319547, 7900, 5, 7900, 46.8, 52),
  (66, 120000, 2439547, 7900, 5, 7900, 46.8, 53),
  (67, 120000, 2559547, 7900, 5, 7900, 46.8, 53),
  (68, 130000, 2679547, 7900, 5, 7900, 46.8, 54),
  (69, 130000, 2809547, 7900, 5, 7900, 46.8, 54),
  (70, 140000, 2939547, 7900, 30, 7900, 46.8, 55),
  (71, 140000, 3079547, 9000, 5, 9000, 54, 55),
  (72, 150000, 3219547, 9000, 5, 9000, 54, 56),
  (73, 150000, 3369547, 9000, 5, 9000, 54, 56),
  (74, 160000, 3519547, 9000, 5, 9000, 54, 57),
  (75, 160000, 3679547, 9000, 5, 9000, 54, 57),
  (76, 160000, 3839547, 9000, 5, 9000, 54, 58),
  (77, 170000, 3999547, 9000, 5, 9000, 54, 58),
  (78, 170000, 4169547, 9000, 5, 9000, 54, 59),
  (79, 180000, 4339547, 9000, 5, 9000, 54, 59),
  (80, 180000, 4519547, 9000, 30, 9000, 54, 60),
  (81, 190000, 4699547, 9000, 5, 9000, 54, 60),
  (82, 190000, 4889547, 9000, 5, 9000, 54, 60),
  (83, 200000, 5079547, 9000, 5, 9000, 54, 60),
  (84, 210000, 5279547, 9000, 5, 9000, 54, 60),
  (85, 210000, 5489547, 9000, 5, 9000, 54, 60),
  (86, 220000, 5699547, 10000, 5, 10000, 61.2, 60),
  (87, 220000, 5919547, 10000, 5, 10000, 61.2, 60),
  (88, 230000, 6139547, 10000, 5, 10000, 61.2, 60),
  (89, 230000, 6369547, 10000, 5, 10000, 61.2, 60),
  (90, 240000, 6599547, 10000, 30, 10000, 61.2, 60),
  (91, 240000, 6839547, 10000, 5, 10000, 61.2, 60),
  (92, 250000, 7079547, 10000, 5, 10000, 61.2, 60),
  (93, 260000, 7329547, 10000, 5, 10000, 61.2, 60),
  (94, 260000, 7589547, 10000, 5, 10000, 61.2, 60),
  (95, 270000, 7849547, 10000, 5, 10000, 61.2, 60),
  (96, 280000, 8119547, 10000, 5, 10000, 61.2, 60),
  (97, 280000, 8399547, 10000, 5, 10000, 61.2, 60),
  (98, 290000, 8679547, 10000, 5, 10000, 61.2, 60),
  (99, 290000, 8969547, 10000, 5, 10000, 61.2, 60),
  (100, 0, 9259547, 10000, 30, 10000, 61.2, 60)
on conflict (level) do update set to_next = excluded.to_next, total = excluded.total, gold = excluded.gold, gems = excluded.gems, task_gold = excluded.task_gold, task_xp = excluded.task_xp, room = excluded.room;
insert into farm_land (plot, level, price) values
  (6, 3, 14000),
  (7, 5, 36000),
  (8, 7, 58000),
  (9, 9, 79000),
  (10, 11, 100000),
  (11, 13, 120000),
  (12, 15, 140000),
  (13, 17, 170000),
  (14, 19, 190000),
  (15, 21, 210000),
  (16, 23, 230000),
  (17, 25, 250000),
  (18, 28, 270000),
  (19, 31, 300000),
  (20, 34, 320000),
  (21, 37, 340000),
  (22, 40, 360000),
  (23, 44, 380000)
on conflict (plot) do update set level = excluded.level, price = excluded.price;
insert into farm_main_tasks (n, words, what, target, gold, gems, seed, seeds, bags) values
  (1, 'Plant your first seed', 'plant', 1, 0, 10, 'veg.potato', 6, 0),
  (2, 'Harvest a crop', 'harvest', 1, 2000, 10, null, 0, 0),
  (3, 'Sell 10 things', 'sell', 10, 2000, 10, null, 0, 0),
  (4, 'Tend a crop (fix a weed, bug or dry patch)', 'tend', 1, 0, 10, null, 0, 3),
  (5, 'Buy 5 seeds in the Shop', 'buy', 5, 3000, 10, null, 0, 0),
  (6, 'Reach level 3', 'level', 3, 5000, 10, null, 0, 0),
  (7, 'Buy your 7th plot', 'plots', 7, 0, 10, 'flower.sunflower', 6, 0),
  (8, 'Harvest 20 crops', 'harvest', 20, 5000, 10, null, 0, 0),
  (9, 'Grow 3 kinds of crop', 'kinds', 3, 0, 10, 'veg.cabbage', 3, 0),
  (10, 'Use fertiliser', 'feed', 1, 0, 10, null, 0, 3),
  (11, 'Change farm gold into a Sunrise coin', 'exchange', 1, 5000, 10, null, 0, 0),
  (12, 'Reach level 5', 'level', 5, 0, 10, 'veg.pumpkin', 3, 0),
  (13, 'Sell 200 things', 'sell', 200, 10000, 10, null, 0, 0),
  (14, 'Have 9 plots', 'plots', 9, 10000, 10, null, 0, 0),
  (15, 'Fix 20 weeds, bugs or dry patches', 'tend', 20, 0, 10, null, 0, 3),
  (16, 'Harvest 100 crops', 'harvest', 100, 20000, 10, null, 0, 0),
  (17, 'Grow 6 kinds of crop', 'kinds', 6, 0, 10, 'fruit.tomato', 6, 0),
  (18, 'Reach level 8', 'level', 8, 20000, 10, null, 0, 0),
  (19, 'Have 12 plots', 'plots', 12, 30000, 10, null, 0, 0),
  (20, 'Reach level 10', 'level', 10, 0, 10, 'flower.tulip', 6, 0)
on conflict (n) do update set words = excluded.words, what = excluded.what, target = excluded.target, gold = excluded.gold, gems = excluded.gems, seed = excluded.seed, seeds = excluded.seeds, bags = excluded.bags;
-- (end of the numbers model's rows)

-- ----- Each person's farm: read by its owner (stage 3 adds friends); written only by the functions below -----
create table if not exists farm_farms (
  owner uuid primary key references profiles (id) on delete cascade, -- (its row is the person's lock: farm_lock)
  level integer not null default 1 check (level between 1 and 100),
  xp numeric(14, 2) not null default 0 check (xp >= 0), -- (XP in all)
  plots integer not null default 6 check (plots between 6 and 24),
  room numeric(12, 4) not null default 0 check (room >= 0), -- (Sunrise coins the exchange may still change, at room_at)
  room_at timestamptz not null,
  main integer not null default 1, -- (the main task you're on)
  tend_day date, -- (tending's XP today: at most 30)
  tend_xp integer not null default 0,
  made_at timestamptz not null,
  made_day date not null
);
-- (a row for each plot bought; crop null: empty. Read by nobody: when its problems come is hidden until they do)
create table if not exists farm_plots (
  owner uuid not null references profiles (id) on delete cascade,
  plot smallint not null check (plot between 0 and 23),
  crop text references farm_crops (id),
  cycle smallint not null default 0 check (cycle >= 0), -- (which crop of the plant: 0, 1, 2…)
  started timestamptz, -- (this crop's start)
  planted_day date, -- (the day its seed went in: digging it up takes the day's planted count back)
  skip integer not null default 0 check (skip >= 0), -- (seconds fertiliser took off)
  fed smallint not null default 0, -- (a bit for each stage fed)
  problems real[] not null default '{}', -- (when each comes: a share of the growing)
  kinds smallint[] not null default '{}', -- (0 dry, 1 weeds, 2 bugs)
  fixed smallint not null default 0, -- (a bit for each problem fixed)
  primary key (owner, plot)
);
-- (the seed bag (seed.veg.potato), produce (veg.potato), fertiliser)
create table if not exists farm_items (
  owner uuid not null references profiles (id) on delete cascade,
  item text not null check (item ~ '^((seed\.)?(veg|fruit|flower)\.[a-z_]{1,30}|fertiliser)$'),
  count integer not null default 0 check (count between 0 and 1000000),
  primary key (owner, item)
);
-- (the farm's money: gold and gems (earned; bought gems, later, a money of their own); never below zero)
create table if not exists farm_wallet (
  owner uuid not null references profiles (id) on delete cascade,
  money text not null check (money in ('gold', 'gems')),
  balance bigint not null default 0 check (balance >= 0),
  primary key (owner, money)
);
-- (every change to the wallet, with its reason: written only with the wallet (farm_pay); old rows cleared after 90 days)
create table if not exists farm_ledger (
  id bigint generated always as identity primary key,
  owner uuid not null references profiles (id) on delete cascade,
  money text not null check (money in ('gold', 'gems')),
  change bigint not null check (change <> 0),
  reason text not null check (char_length(reason) between 1 and 60),
  request text,
  at timestamptz not null
);
create index if not exists farm_ledger_owner on farm_ledger (owner, at desc);
-- (the day's counts, for the daily tasks: kept 8 days; and lifetime totals, for the main tasks)
create table if not exists farm_counts (
  owner uuid not null references profiles (id) on delete cascade,
  day date not null,
  what text not null check (what in ('plant', 'harvest', 'sell', 'tend', 'buy', 'exchange', 'feed')),
  n integer not null default 0,
  primary key (owner, day, what)
);
create table if not exists farm_totals (
  owner uuid not null references profiles (id) on delete cascade,
  what text not null check (what ~ '^(plant|harvest|sell|tend|buy|exchange|feed|kind:(veg|fruit|flower)\.[a-z_]{1,30})$'),
  n bigint not null default 0,
  primary key (owner, what)
);
-- (once-only things: gift:2026-12-22, task:2026-12-22:2, main:3)
create table if not exists farm_claims (
  owner uuid not null references profiles (id) on delete cascade,
  what text not null check (char_length(what) between 1 and 40),
  at timestamptz not null,
  primary key (owner, what)
);
-- (each request's answer, kept a day: a resent request is answered the same and done once)
create table if not exists farm_requests (
  owner uuid not null references profiles (id) on delete cascade,
  request text not null check (request ~ '^[A-Za-z0-9_-]{8,64}$'),
  answer jsonb not null,
  at timestamptz not null,
  primary key (owner, request)
);
-- (calls a second: at most 5)
create table if not exists farm_pace (
  owner uuid primary key references profiles (id) on delete cascade,
  second timestamptz not null,
  calls integer not null default 0
);
alter table farm_farms enable row level security;
alter table farm_plots enable row level security;
alter table farm_items enable row level security;
alter table farm_wallet enable row level security;
alter table farm_ledger enable row level security;
alter table farm_counts enable row level security;
alter table farm_totals enable row level security;
alter table farm_claims enable row level security;
alter table farm_requests enable row level security;
alter table farm_pace enable row level security;
drop policy if exists "your farm" on farm_farms;
create policy "your farm" on farm_farms for select to authenticated using (owner = auth.uid());
drop policy if exists "your things" on farm_items;
create policy "your things" on farm_items for select to authenticated using (owner = auth.uid());
drop policy if exists "your wallet" on farm_wallet;
create policy "your wallet" on farm_wallet for select to authenticated using (owner = auth.uid());
drop policy if exists "your ledger" on farm_ledger;
create policy "your ledger" on farm_ledger for select to authenticated using (owner = auth.uid());
drop policy if exists "your counts" on farm_counts;
create policy "your counts" on farm_counts for select to authenticated using (owner = auth.uid());
drop policy if exists "your totals" on farm_totals;
create policy "your totals" on farm_totals for select to authenticated using (owner = auth.uid());
drop policy if exists "your claims" on farm_claims;
create policy "your claims" on farm_claims for select to authenticated using (owner = auth.uid());
revoke insert, update, delete on farm_farms, farm_items, farm_wallet, farm_ledger, farm_counts, farm_totals, farm_claims from authenticated, anon;
revoke all on farm_plots, farm_requests, farm_pace from authenticated, anon;
revoke truncate, references, trigger on farm_crops, farm_levels, farm_land, farm_main_tasks, farm_farms, farm_items,
  farm_wallet, farm_ledger, farm_counts, farm_totals, farm_claims from authenticated, anon;

-- ----- The clock and the day: everything reads the time here (the tests move it) -----
create or replace function farm_now() returns timestamptz language sql stable as $$ select now() $$;
revoke execute on function farm_now() from public, anon;
grant execute on function farm_now() to authenticated;
-- (the farm's day: Sydney's date, the quests' day)
create or replace function farm_day() returns date language sql stable set search_path = public as $$
  select (farm_now() at time zone quest_zone())::date
$$;
revoke execute on function farm_day() from public, anon, authenticated;

-- ----- Helpers (not called by the page) -----
-- (your farm's row, locked: every change takes it first, so two calls at once go one after the other)
create or replace function farm_lock(me uuid) returns farm_farms
language plpgsql security definer set search_path = public as $$
declare f farm_farms;
begin
  select * into f from farm_farms where owner = me for update;
  if not found then raise exception 'Your farm isn''t made yet: open it first.'; end if;
  return f;
end $$;
revoke execute on function farm_lock(uuid) from public, anon, authenticated;

-- (money in or out: the wallet and the ledger together; never below zero)
create or replace function farm_pay(me uuid, m text, change bigint, why text, req text) returns bigint
language plpgsql security definer set search_path = public as $$
declare b bigint;
begin
  insert into farm_wallet (owner, money, balance) values (me, m, 0) on conflict do nothing;
  if change = 0 then
    select balance into b from farm_wallet where owner = me and money = m;
    return b;
  end if;
  update farm_wallet set balance = balance + change where owner = me and money = m and balance + change >= 0
    returning balance into b;
  if not found then
    raise exception 'Not enough %.', case m when 'gold' then 'farm gold' else m end;
  end if;
  insert into farm_ledger (owner, money, change, reason, request, at) values (me, m, change, left(why, 60), req, farm_now());
  return b;
end $$;
revoke execute on function farm_pay(uuid, text, bigint, text, text) from public, anon, authenticated;

-- (n more of an item (n may be negative: only if there are enough))
create or replace function farm_give(me uuid, it text, n integer) returns void
language plpgsql security definer set search_path = public as $$
begin
  if n = 0 then return; end if;
  if n > 0 then
    if coalesce((select count from farm_items where owner = me and item = it), 0) + n > 1000000 then
      raise exception 'Your warehouse is full of those: sell or use some first.';
    end if;
    insert into farm_items (owner, item, count) values (me, it, n)
      on conflict (owner, item) do update set count = farm_items.count + n;
  else
    update farm_items set count = count + n where owner = me and item = it and count >= -n;
    if not found then raise exception 'You haven''t got enough of those.'; end if;
  end if;
end $$;
revoke execute on function farm_give(uuid, text, integer) from public, anon, authenticated;

-- (how far a plot's crop has grown at `at`, 0 to 1: the time since it started, and what fertiliser took off)
create or replace function farm_progress(p farm_plots, c farm_crops, at timestamptz) returns double precision
language sql immutable as $$
  select case when p.crop is null or p.started is null then 0
    else least(1, greatest(0, (extract(epoch from (at - p.started)) + p.skip)
      / (case when p.cycle > 0 and c.regrow > 0 then c.regrow else c.grow end)::double precision)) end
$$;
revoke execute on function farm_progress(farm_plots, farm_crops, timestamptz) from public, anon, authenticated;

-- (a plot as the page sees it: its crop, start, fertiliser, and only the problems that have come)
create or replace function farm_plot_json(p farm_plots, at timestamptz) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  c farm_crops;
  prog double precision;
  come jsonb := '[]';
  i integer;
begin
  if p.crop is null then return jsonb_build_object('plot', p.plot, 'crop', null); end if;
  select * into c from farm_crops where id = p.crop;
  prog := farm_progress(p, c, at);
  for i in 1 .. coalesce(array_length(p.problems, 1), 0) loop
    if p.problems[i] <= prog + 1e-9 then
      come := come || jsonb_build_array(jsonb_build_object('n', i - 1, 'at', p.problems[i],
        'kind', (array['dry', 'weeds', 'bugs'])[p.kinds[i] + 1], 'fixed', (p.fixed & (1 << (i - 1))) <> 0));
    end if;
  end loop;
  return jsonb_build_object('plot', p.plot, 'crop', p.crop, 'cycle', p.cycle, 'started', p.started, 'skip', p.skip,
    'fed', p.fed, 'problems', come);
end $$;
revoke execute on function farm_plot_json(farm_plots, timestamptz) from public, anon, authenticated;

-- ----- Days: the day number (since 1 January 2026), the day's gift and its 3 tasks (as grow.js) -----
create or replace function farm_day_number(d date) returns integer language sql immutable as $$ select d - date '2026-01-01' $$;
revoke execute on function farm_day_number(date) from public, anon, authenticated;
create or replace function farm_gift_of(d date) returns text language sql immutable as $$
  select (array['seeds', 'fertiliser', 'gold', 'seeds', 'fertiliser', 'gold', 'gems'])[((farm_day_number(d) % 7) + 7) % 7 + 1]
$$;
revoke execute on function farm_gift_of(date) from public, anon, authenticated;
-- (the day's tasks: harvest, plant, sell; how many by the day)
create or replace function farm_tasks_of(d date) returns table (n integer, what text, target integer)
language sql immutable as $$
  select * from (values
    (1, 'harvest', (array[4, 6, 6])[((farm_day_number(d) % 3) + 3) % 3 + 1]),
    (2, 'plant', (array[4, 6, 6])[(((farm_day_number(d) + 1) % 3) + 3) % 3 + 1]),
    (3, 'sell', (array[10, 15, 20])[(((farm_day_number(d) + 2) % 3) + 3) % 3 + 1])) t(n, what, target)
$$;
revoke execute on function farm_tasks_of(date) from public, anon, authenticated;
-- (what you've done of something since a day began)
create or replace function farm_done_since(me uuid, w text, d date) returns bigint language sql stable set search_path = public as $$
  select coalesce(sum(n), 0) from farm_counts where owner = me and what = w and day >= d
$$;
revoke execute on function farm_done_since(uuid, text, date) from public, anon, authenticated;
-- (how far you are with a main task: a lifetime total, your level or your plots)
create or replace function farm_main_progress(me uuid, t farm_main_tasks) returns bigint
language sql stable set search_path = public as $$
  select case t.what
    when 'level' then (select level from farm_farms where owner = me)::bigint
    when 'plots' then (select plots from farm_farms where owner = me)::bigint
    when 'kinds' then (select count(*) from farm_totals where owner = me and what like 'kind:%' and n > 0)
    else coalesce((select n from farm_totals where owner = me and what = t.what), 0) end
$$;
revoke execute on function farm_main_progress(uuid, farm_main_tasks) from public, anon, authenticated;
-- (the exchange's room now: it fills by the hour at your level's rate and saves up a week)
create or replace function farm_room(f farm_farms) returns numeric language sql stable set search_path = public as $$
  select least(l.room * 7, f.room + l.room * extract(epoch from (farm_now() - f.room_at)) / 86400)::numeric
  from farm_levels l where l.level = f.level
$$;
revoke execute on function farm_room(farm_farms) from public, anon, authenticated;

-- (your farm as the page sees it, now: the farm, wallet, things, plots; the room; the gifts and daily tasks of the
-- last week still waiting (with progress); the main task; the week's counts)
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
    'counts', coalesce((select jsonb_object_agg(day, w) from (select day, jsonb_object_agg(what, n) w from farm_counts
      where owner = me and day >= today - 6 group by day) x), '{}'));
end $$;
revoke execute on function farm_json(uuid) from public, anon, authenticated;

-- ----- What the page calls -----

-- Your farm, now. Made the first time: 6 plots, 6,000 farm gold, starter seeds (6 potato, 12 radish)
create or replace function farm_get() returns jsonb
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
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
  -- (keeping only what's needed: the ledger 90 days, answers a day, the day's counts 8 days)
  delete from farm_ledger where owner = me and at < farm_now() - interval '90 days';
  delete from farm_requests where owner = me and at < farm_now() - interval '1 day';
  delete from farm_counts where owner = me and day < farm_day() - 8;
  return farm_json(me);
end $$;
revoke execute on function farm_get() from public, anon;
grant execute on function farm_get() to authenticated;

-- Your farm, now, or null if you have none: it makes nothing (World reads it on your home island to draw the field in
-- 3D, so visiting World doesn't start a farm)
create or replace function farm_mine() returns jsonb
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  if not exists (select 1 from farm_farms where owner = me) then return null; end if;
  perform farm_pace_check(me);
  return farm_json(me);
end $$;
revoke execute on function farm_mine() from public, anon;
grant execute on function farm_mine() to authenticated;

-- ----- More helpers: counts, the pace, request answers -----
-- (the day's count (d: the day it belongs to; null: only the lifetime total) and the lifetime total)
create or replace function farm_count(me uuid, w text, n integer, d date) returns void
language plpgsql security definer set search_path = public as $$
begin
  if n = 0 then return; end if;
  if d is not null and d >= farm_day() - 7 then
    insert into farm_counts (owner, day, what, n) values (me, d, w, n)
      on conflict (owner, day, what) do update set n = farm_counts.n + excluded.n;
  end if;
  insert into farm_totals (owner, what, n) values (me, w, n)
    on conflict (owner, what) do update set n = farm_totals.n + excluded.n;
end $$;
revoke execute on function farm_count(uuid, text, integer, date) from public, anon, authenticated;

-- (at most 5 calls a second a person (the real clock, not the farm's); raises if more)
create or replace function farm_pace_check(me uuid) returns void
language plpgsql security definer set search_path = public as $$
declare r farm_pace;
begin
  insert into farm_pace (owner, second) values (me, clock_timestamp()) on conflict (owner) do nothing;
  select * into r from farm_pace where owner = me for update;
  if clock_timestamp() - r.second < interval '1 second' then
    if r.calls >= 5 then raise exception 'Slow down a little.'; end if;
    update farm_pace set calls = calls + 1 where owner = me;
  else
    update farm_pace set second = clock_timestamp(), calls = 1 where owner = me;
  end if;
end $$;
revoke execute on function farm_pace_check(uuid) from public, anon, authenticated;

-- (a request answered before (within a day): that answer; else null)
create or replace function farm_answered(me uuid, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if req is null then return null; end if;
  if req !~ '^[A-Za-z0-9_-]{8,64}$' then raise exception 'That request isn''t right.'; end if;
  return (select answer from farm_requests where owner = me and request = req and at > farm_now() - interval '1 day');
end $$;
revoke execute on function farm_answered(uuid, text) from public, anon, authenticated;
-- (the answer kept a day for the request, and given back)
create or replace function farm_answer(me uuid, req text, a jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if req is not null then
    insert into farm_requests (owner, request, answer, at) values (me, req, a, farm_now())
      on conflict (owner, request) do update set answer = excluded.answer, at = excluded.at;
  end if;
  return a;
end $$;
revoke execute on function farm_answer(uuid, text, jsonb) from public, anon, authenticated;

-- (XP in: the farm's level goes up as far as it reaches, each level paying its gold and gems; the levels reached)
create or replace function farm_add_xp(me uuid, gained numeric, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  f farm_farms;
  l farm_levels;
  reached jsonb := '[]';
begin
  if gained <= 0 then return reached; end if;
  update farm_farms set xp = xp + gained where owner = me returning * into f;
  for l in select * from farm_levels where level > f.level and total <= f.xp order by level loop
    perform farm_pay(me, 'gold', l.gold, 'Level ' || l.level, req);
    perform farm_pay(me, 'gems', l.gems, 'Level ' || l.level, req);
    update farm_farms set level = l.level where owner = me;
    reached := reached || jsonb_build_array(jsonb_build_object('level', l.level, 'gold', l.gold, 'gems', l.gems));
  end loop;
  return reached;
end $$;
revoke execute on function farm_add_xp(uuid, numeric, text) from public, anon, authenticated;

-- (a crop started on a plot: its problems chosen now by the server's random, hidden until they come: 1 for a crop
-- over half an hour, 2 over 3 hours, each between a tenth and half of the growing; dry, weeds or bugs)
create or replace function farm_start(p farm_plots, c farm_crops, cyc integer) returns farm_plots
language plpgsql volatile set search_path = public as $$
declare
  secs integer := case when cyc > 0 and c.regrow > 0 then c.regrow else c.grow end;
  n integer := case when secs < 1800 then 0 when secs < 10800 then 1 else 2 end;
  ats real[] := '{}';
  ks smallint[] := '{}';
  i integer;
begin
  for i in 1 .. n loop
    ats := ats || (0.1 + 0.4 * random())::real;
    ks := ks || floor(random() * 3)::smallint;
  end loop;
  p.crop := c.id; p.cycle := cyc; p.started := farm_now(); p.skip := 0; p.fed := 0; p.fixed := 0;
  p.problems := (select coalesce(array_agg(x order by x), '{}') from unnest(ats) x);
  p.kinds := ks;
  return p;
end $$;
revoke execute on function farm_start(farm_plots, farm_crops, integer) from public, anon, authenticated;

-- ----- Acting on your plots -----
-- farm_act(plots, what, crop, request): on up to 24 of your plots (each once): plant (a seed of `crop` from your seed
-- bag), tend (problems that have come on crops still growing: 1 XP each, up to 30 a day), harvest (ripe crops: the
-- produce into your warehouse, less 5% a problem still there (whole fruit), its XP), dig (the seed back before it
-- sprouts), feed (a bag of fertiliser: the rest of the crop's stage, at most 4 hours, once a stage). Does what it can
-- and says which plots it skipped and why. A resent request is answered the same and done once.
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
  add integer;
  pl integer;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  answered := farm_answered(me, req);
  if answered is not null then return answered; end if;
  if what is null or what not in ('plant', 'tend', 'harvest', 'dig', 'feed') then raise exception 'The farm can''t do that.'; end if;
  if plot_list is null or cardinality(plot_list) = 0 or cardinality(plot_list) > 24 then raise exception 'Choose 1 to 24 plots.'; end if;
  if what = 'plant' then
    select * into pick from farm_crops where id = crop_id;
    if not found then raise exception 'There are no seeds like that.'; end if;
  end if;
  tend_used := case when f.tend_day = today then f.tend_xp else 0 end;
  for pl in select x from unnest(plot_list) with ordinality u(x, o) group by x order by min(o) loop
    select * into p from farm_plots where owner = me and plot = pl for update;
    if not found then
      skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', case when pl between 0 and 23 then 'not yours yet' else 'no such plot' end));
      continue;
    end if;
    if what = 'plant' then
      if p.crop is not null then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'already planted')); continue; end if;
      if not pick.for_sale or pick.level > f.level then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'not open to you yet')); continue; end if;
      update farm_items set count = count - 1 where owner = me and item = 'seed.' || pick.id and count >= 1;
      if not found then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'no seeds left')); continue; end if;
      p := farm_start(p, pick, 0);
      p.planted_day := today;
      update farm_plots set crop = p.crop, cycle = p.cycle, started = p.started, planted_day = p.planted_day, skip = 0, fed = 0,
        problems = p.problems, kinds = p.kinds, fixed = 0 where owner = me and plot = pl;
      perform farm_count(me, 'plant', 1, today);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', pick.id));
      continue;
    end if;
    if p.crop is null then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nothing growing')); continue; end if;
    select * into c from farm_crops where id = p.crop;
    prog := farm_progress(p, c, at);
    secs := case when p.cycle > 0 and c.regrow > 0 then c.regrow else c.grow end;
    if what = 'tend' then
      if prog >= 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'ripe: its care is settled')); continue; end if;
      n := 0;
      for i in 1 .. coalesce(array_length(p.problems, 1), 0) loop
        if p.problems[i] <= prog + 1e-9 and (p.fixed & (1 << (i - 1))) = 0 then
          p.fixed := p.fixed | (1 << (i - 1));
          n := n + 1;
        end if;
      end loop;
      if n = 0 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nothing to tend')); continue; end if;
      update farm_plots set fixed = p.fixed where owner = me and plot = pl;
      give := least(n, greatest(30 - tend_used, 0));
      gained := gained + give;
      tend_used := tend_used + give;
      perform farm_count(me, 'tend', n, today);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'fixed', n));
    elsif what = 'harvest' then
      if prog < 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'not ripe yet')); continue; end if;
      n := 0;
      for i in 1 .. coalesce(array_length(p.problems, 1), 0) loop
        if (p.fixed & (1 << (i - 1))) = 0 then n := n + 1; end if;
      end loop;
      kept := c.fruit - round(c.fruit * least(25, n * 5) / 100.0)::integer;
      perform farm_give(me, c.id, kept);
      gained := gained + c.xp;
      perform farm_count(me, 'harvest', 1, today);
      perform farm_count(me, 'kind:' || c.id, 1, null);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'fruit', kept, 'lost', c.fruit - kept, 'xp', c.xp));
      if p.cycle + 1 < c.harvests then
        p := farm_start(p, c, p.cycle + 1);
        update farm_plots set cycle = p.cycle, started = p.started, skip = 0, fed = 0, problems = p.problems, kinds = p.kinds, fixed = 0
          where owner = me and plot = pl;
      else
        update farm_plots set crop = null, cycle = 0, started = null, planted_day = null, skip = 0, fed = 0, problems = '{}', kinds = '{}', fixed = 0
          where owner = me and plot = pl;
      end if;
    elsif what = 'dig' then
      -- (before it sprouts (the seed stage of its first crop): the seed back, and the day's planted count back)
      if p.cycle = 0 and prog < stage_at[2] then
        perform farm_give(me, 'seed.' || c.id, 1);
        perform farm_count(me, 'plant', -1, p.planted_day);
        done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'seed', true));
      else
        done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'seed', false));
      end if;
      update farm_plots set crop = null, cycle = 0, started = null, planted_day = null, skip = 0, fed = 0, problems = '{}', kinds = '{}', fixed = 0
        where owner = me and plot = pl;
    elsif what = 'feed' then
      if prog >= 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'ripe already')); continue; end if;
      st := 0;
      for i in 1 .. 4 loop
        if prog >= stage_at[i] - 1e-9 then st := i - 1; end if;
      end loop;
      if (p.fed & (1 << st)) <> 0 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'fed this stage')); continue; end if;
      -- (the rest of the stage, at most 4 hours, rounded half up as grow.js; under a second left: nothing to skip)
      add := round(least(14400, (stage_at[st + 2] - prog) * secs)::numeric)::integer;
      if add < 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nearly ripe')); continue; end if;
      update farm_items set count = count - 1 where owner = me and item = 'fertiliser' and count >= 1;
      if not found then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'no fertiliser left')); continue; end if;
      update farm_plots set skip = skip + add, fed = fed | (1 << st) where owner = me and plot = pl;
      perform farm_count(me, 'feed', 1, today);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'skip', add));
    end if;
  end loop;
  if what = 'tend' then update farm_farms set tend_day = today, tend_xp = tend_used where owner = me; end if;
  reached := farm_add_xp(me, gained, req);
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('done', done, 'skipped', skipped, 'levels', reached));
end $$;
revoke execute on function farm_act(integer[], text, text, text) from public, anon;
grant execute on function farm_act(integer[], text, text, text) to authenticated;


-- ----- The Shop, selling, land, the exchange, the gifts and tasks -----

-- Buy n seeds (1 to 99) of a crop for sale and open at your level, for farm gold, into your seed bag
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
  select * into c from farm_crops where id = crop_id;
  if not found or not c.for_sale then raise exception 'Those seeds aren''t for sale.'; end if;
  if c.level > f.level then raise exception 'You can buy % seeds from level %.', c.name, c.level; end if;
  if n is null or n < 1 or n > 99 then raise exception 'Buy 1 to 99 seeds at a time.'; end if;
  perform farm_pay(me, 'gold', -(c.seed * n), 'Seeds', req);
  perform farm_give(me, 'seed.' || c.id, n);
  perform farm_count(me, 'buy', n, farm_day());
  return farm_answer(me, req, farm_json(me));
end $$;
revoke execute on function farm_buy(text, integer, text) from public, anon;
grant execute on function farm_buy(text, integer, text) to authenticated;

-- Sell produce from your warehouse for farm gold: items {"veg.potato": 10, …}
create or replace function farm_sell(items jsonb, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  a jsonb;
  k text;
  v jsonb;
  c farm_crops;
  n integer;
  total bigint := 0;
  count_all integer := 0;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  perform farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  if items is null or jsonb_typeof(items) <> 'object' or items = '{}' then raise exception 'Choose something to sell.'; end if;
  for k, v in select * from jsonb_each(items) loop
    select * into c from farm_crops where id = k;
    if not found then raise exception 'You can''t sell that.'; end if;
    if jsonb_typeof(v) <> 'number' then raise exception 'Choose how many to sell.'; end if;
    if (v #>> '{}')::numeric > 1000000 then raise exception 'Choose how many to sell.'; end if;
    n := (v #>> '{}')::numeric;
    if n < 1 or n <> (v #>> '{}')::numeric then raise exception 'Choose how many to sell.'; end if;
    perform farm_give(me, c.id, -n);
    total := total + c.sell * n;
    count_all := count_all + n;
  end loop;
  perform farm_pay(me, 'gold', total, 'Sold', req);
  perform farm_count(me, 'sell', count_all, farm_day());
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('sold', count_all, 'gold', total));
end $$;
revoke execute on function farm_sell(jsonb, text) from public, anon;
grant execute on function farm_sell(jsonb, text) to authenticated;

-- Buy the next plot (in order: the 7th is plot 6), from its level, for its price
create or replace function farm_buy_plot(req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  l farm_land;
  a jsonb;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  if f.plots >= 24 then raise exception 'Your farm has all 24 plots.'; end if;
  select * into l from farm_land where plot = f.plots;
  if l.level > f.level then raise exception 'Your next plot comes at level %.', l.level; end if;
  perform farm_pay(me, 'gold', -l.price, 'Plot ' || (l.plot + 1), req);
  insert into farm_plots (owner, plot) values (me, l.plot) on conflict do nothing;
  update farm_farms set plots = plots + 1 where owner = me;
  return farm_answer(me, req, farm_json(me));
end $$;
revoke execute on function farm_buy_plot(text) from public, anon;
grant execute on function farm_buy_plot(text) to authenticated;

-- Change farm gold into Sunrise coins: n coins for n × 1,000, within the room (it fills by the hour, saves up a week).
-- The farm's lock first, then update 31's coins lock (as buy_item and claim_quest take it)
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

-- Claim: 'gift:2026-12-22' (a day's gift, within the last week, not before your farm), 'task:2026-12-22:2' (a daily
-- task done: counted since its day), 'main' (the main task you're on, done: counted since your farm began)
create or replace function farm_claim(what text, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  l farm_levels;
  t farm_main_tasks;
  c farm_crops;
  a jsonb;
  d date;
  k integer;
  w text;
  target integer;
  gift text;
  reached jsonb := '[]';
  today date := farm_day();
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  select * into l from farm_levels where level = f.level;
  if what ~ '^(gift|task):\d{4}-\d\d-\d\d(:[1-3])?$' then
    begin
      d := substring(what from '\d{4}-\d\d-\d\d')::date;
    exception when others then
      raise exception 'That one isn''t waiting any more.';
    end;
    if d > today or d < today - 6 or d < f.made_day then raise exception 'That one isn''t waiting any more.'; end if;
  end if;
  if what ~ '^gift:\d{4}-\d\d-\d\d$' then
    insert into farm_claims (owner, what, at) values (me, what, farm_now()) on conflict do nothing;
    if not found then raise exception 'You''ve opened that gift.'; end if;
    gift := farm_gift_of(d);
    if gift = 'seeds' then
      -- (6 seeds of the newest "once a day" crop open at your level: the potato in stage 2a)
      select * into c from farm_crops where for_sale and rhythm = 'day' and harvests = 1 and level <= f.level
        order by level desc, sort limit 1;
      perform farm_give(me, 'seed.' || c.id, 6);
    elsif gift = 'fertiliser' then
      perform farm_give(me, 'fertiliser', 3);
    elsif gift = 'gold' then
      perform farm_pay(me, 'gold', l.task_gold, 'The day''s gift', req);
    else
      perform farm_pay(me, 'gems', 10, 'The day''s gift', req);
    end if;
  elsif what ~ '^task:\d{4}-\d\d-\d\d:[1-3]$' then
    k := right(what, 1)::integer;
    select x.what, x.target into w, target from farm_tasks_of(d) x where x.n = k;
    if farm_done_since(me, w, d) < target then raise exception 'That task isn''t done yet.'; end if;
    insert into farm_claims (owner, what, at) values (me, what, farm_now()) on conflict do nothing;
    if not found then raise exception 'You''ve had that task''s reward.'; end if;
    perform farm_pay(me, 'gold', l.task_gold, 'A daily task', req);
    reached := farm_add_xp(me, l.task_xp, req);
  elsif what = 'main' then
    select * into t from farm_main_tasks where n = f.main;
    if not found then raise exception 'You''ve done every main task for now.'; end if;
    if farm_main_progress(me, t) < t.target then raise exception 'That task isn''t done yet.'; end if;
    insert into farm_claims (owner, what, at) values (me, 'main:' || t.n, farm_now()) on conflict do nothing;
    update farm_farms set main = main + 1 where owner = me;
    perform farm_pay(me, 'gold', t.gold, 'Main task ' || t.n, req);
    perform farm_pay(me, 'gems', t.gems, 'Main task ' || t.n, req);
    if t.seed is not null and t.seeds > 0 then perform farm_give(me, 'seed.' || t.seed, t.seeds); end if;
    if t.bags > 0 then perform farm_give(me, 'fertiliser', t.bags); end if;
  else
    raise exception 'There''s nothing like that to claim.';
  end if;
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('levels', reached));
end $$;
revoke execute on function farm_claim(text, text) from public, anon;
grant execute on function farm_claim(text, text) to authenticated;

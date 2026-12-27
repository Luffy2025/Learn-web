-- Sunrise: the farm's grade 5 crops (docs/design/GARDEN_FARM_PRD.md, "The contract: stage 6d")
--
-- Nine crops for levels 56 to 70 (ginger, peaches, pomegranate, figs, kiwi fruit, cherries, orchids, taro, mango), each
-- on sale from its level, and two collections (Orchard: 20 gems; Sunny garden: a golden bean). It only adds rows: every
-- older row stays as it is, and every list reads the crops' rows (the Shop, the plant of the day, the day's gift, rare
-- seeds, luck, picking, tricks, guarding). Supabase's GitHub link runs it when main gets the stage's page; by hand: after
-- update 71. Safe to run more than once.

-- (update 71 first; stopped before anything changes when it isn't there)
do $$
begin
  if not exists (select 1 from pg_proc where proname = 'farm_trip_join') then
    raise exception 'Run update 71 first (supabase/updates/update-71-farm-trips-together.sql), then this one.';
  end if;
end $$;

-- ----- Grade 5's crops and their two collections: the numbers model's rows -----
-- (the numbers model's rows for update 72: node tools/farm-economy.mjs --sql72; don't edit by hand)
insert into farm_crops (id, name, kind, level, rhythm, label, grow, regrow, harvests, fruit, sell, seed, xp, stage, for_sale, sort) values
  ('veg.ginger', 'Ginger', 'veg', 56, 'day', 'once a day', 75600, 0, 1, 20, 1800, 3600, 187.2, '6', true, 53),
  ('fruit.peach', 'Peaches', 'fruit', 57, 'day2', 'every other day', 151200, 0, 1, 24, 2900, 7000, 374.4, '6', true, 54),
  ('fruit.pomegranate', 'Pomegranate', 'fruit', 58, 'day3', 'a few days away', 226800, 0, 1, 28, 3800, 11000, 561.6, '6', true, 55),
  ('fruit.fig', 'Figs', 'fruit', 59, 'week', 'once a week', 540000, 0, 1, 36, 5800, 21000, 1310.4, '6', true, 56),
  ('fruit.kiwi', 'Kiwi fruit', 'fruit', 61, 'night', 'overnight', 37800, 0, 1, 16, 1100, 1800, 93.6, '6', true, 57),
  ('fruit.cherry', 'Cherries', 'fruit', 62, 'school', 'morning to after school', 27000, 0, 1, 14, 890, 1200, 66.3, '6', true, 58),
  ('flower.orchid', 'Orchids', 'flower', 64, 'h2', 'back in a couple of hours', 6300, 0, 1, 10, 290, 290, 15.6, '6', true, 59),
  ('veg.taro', 'Taro', 'veg', 68, 'h1', 'back in an hour', 3120, 0, 1, 8, 180, 140, 7.8, '6', true, 60),
  ('fruit.mango', 'Mango', 'fruit', 69, 'day', 'once a day', 75600, 0, 1, 20, 1800, 3600, 187.2, '6', true, 61)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, level = excluded.level, rhythm = excluded.rhythm, label = excluded.label, grow = excluded.grow, regrow = excluded.regrow, harvests = excluded.harvests, fruit = excluded.fruit, sell = excluded.sell, seed = excluded.seed, xp = excluded.xp, stage = excluded.stage, for_sale = excluded.for_sale, sort = excluded.sort;
insert into farm_collections (n, name, needs, gems, bags, beans) values
  (13, 'Orchard', 'fruit.peach,fruit.pomegranate,fruit.fig,fruit.cherry', 20, 0, 0),
  (14, 'Sunny garden', 'veg.ginger,fruit.kiwi,flower.orchid,veg.taro,fruit.mango', 0, 0, 1)
on conflict (n) do update set name = excluded.name, needs = excluded.needs, gems = excluded.gems, bags = excluded.bags, beans = excluded.beans;
-- (end of the numbers model's rows for update 72)

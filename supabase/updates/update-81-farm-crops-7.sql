-- Sunrise: the farm's grade 7 crops (docs/design/GARDEN_FARM_PRD.md, "The contract: stages 7d and 7e", 7e)
--
-- Levels 86 to 100: coffee, vanilla, ginseng, yam, cocoa, cherry blossom, saffron, starfruit, olives and moonflowers, on sale
-- from their levels; two Crop book collections (Spice market, Last harvest); the event crops' prices for levels 86 to 100 by the
-- grades now on sale (7c's at least 0.9 x your best crop of the same rhythm). Only adds rows (and those prices).
-- Supabase's GitHub link runs it when main gets the stage's page; by hand: after update 80. Safe to run more than once.

-- (update 80 first; stopped before anything changes when it isn't there)
do $$
begin
  if not exists (select 1 from farm_crops where id = 'fruit.coconut') then
    raise exception 'Run update 80 first (supabase/updates/update-80-farm-crops-6.sql), then this one.';
  end if;
end $$;

-- ----- Grade 7's crops, its collections, the event crops' prices: the numbers model's rows -----
-- (the numbers model's rows for update 81: node tools/farm-economy.mjs --sql81; don't edit by hand)
insert into farm_crops (id, name, kind, level, rhythm, label, grow, regrow, harvests, fruit, sell, seed, xp, stage, for_sale, sort) values
  ('veg.coffee', 'Coffee', 'veg', 86, 'day', 'once a day', 75600, 0, 1, 20, 2200, 4400, 244.8, '7e', true, 71),
  ('veg.vanilla', 'Vanilla', 'veg', 87, 'day2', 'every other day', 151200, 0, 1, 24, 3700, 8900, 489.6, '7e', true, 72),
  ('veg.ginseng', 'Ginseng', 'veg', 88, 'day3', 'a few days away', 226800, 0, 1, 28, 4800, 13000, 734.4, '7e', true, 73),
  ('veg.yam', 'Yam', 'veg', 89, 'week', 'once a week', 540000, 0, 1, 36, 7400, 27000, 1713.6, '7e', true, 74),
  ('fruit.cocoa', 'Cocoa', 'fruit', 91, 'night', 'overnight', 37800, 0, 1, 16, 1400, 2200, 122.4, '7e', true, 75),
  ('flower.cherry_blossom', 'Cherry blossom', 'flower', 92, 'school', 'morning to after school', 27000, 0, 1, 14, 1100, 1500, 86.7, '7e', true, 76),
  ('flower.saffron', 'Saffron', 'flower', 95, 'h2', 'back in a couple of hours', 6300, 0, 1, 10, 370, 370, 20.4, '7e', true, 77),
  ('fruit.starfruit', 'Starfruit', 'fruit', 97, 'h1', 'back in an hour', 3120, 0, 1, 8, 230, 180, 10.2, '7e', true, 78),
  ('fruit.olive', 'Olives', 'fruit', 99, 'day3', 'a few days away', 226800, 0, 1, 28, 4800, 13000, 734.4, '7e', true, 79),
  ('flower.moonflower', 'Moonflowers', 'flower', 100, 'day', 'once a day', 75600, 0, 1, 20, 2200, 4400, 244.8, '7e', true, 80)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, level = excluded.level, rhythm = excluded.rhythm, label = excluded.label, grow = excluded.grow, regrow = excluded.regrow, harvests = excluded.harvests, fruit = excluded.fruit, sell = excluded.sell, seed = excluded.seed, xp = excluded.xp, stage = excluded.stage, for_sale = excluded.for_sale, sort = excluded.sort;
insert into farm_collections (n, name, needs, gems, bags, beans) values
  (17, 'Spice market', 'veg.coffee,veg.vanilla,veg.ginseng,fruit.cocoa,flower.saffron', 20, 0, 0),
  (18, 'Last harvest', 'veg.yam,flower.cherry_blossom,fruit.starfruit,fruit.olive,flower.moonflower', 0, 0, 1)
on conflict (n) do update set name = excluded.name, needs = excluded.needs, gems = excluded.gems, bags = excluded.bags, beans = excluded.beans;
insert into farm_event_prices (crop, level, sell, seed) values
  ('fruit.mandarin', 86, 2200, 4400),
  ('fruit.mandarin', 87, 2200, 4400),
  ('fruit.mandarin', 88, 2200, 4400),
  ('fruit.mandarin', 89, 2200, 4400),
  ('fruit.mandarin', 90, 2200, 4400),
  ('fruit.mandarin', 91, 2200, 4400),
  ('fruit.mandarin', 92, 2200, 4400),
  ('fruit.mandarin', 93, 2200, 4400),
  ('fruit.mandarin', 94, 2200, 4400),
  ('fruit.mandarin', 95, 2200, 4400),
  ('fruit.mandarin', 96, 2200, 4400),
  ('fruit.mandarin', 97, 2200, 4400),
  ('fruit.mandarin', 98, 2200, 4400),
  ('fruit.mandarin', 99, 2200, 4400),
  ('fruit.mandarin', 100, 2200, 4400),
  ('flower.plum_blossom', 86, 330, 330),
  ('flower.plum_blossom', 87, 330, 330),
  ('flower.plum_blossom', 88, 330, 330),
  ('flower.plum_blossom', 89, 330, 330),
  ('flower.plum_blossom', 90, 330, 330),
  ('flower.plum_blossom', 91, 330, 330),
  ('flower.plum_blossom', 92, 330, 330),
  ('flower.plum_blossom', 93, 330, 330),
  ('flower.plum_blossom', 94, 330, 330),
  ('flower.plum_blossom', 95, 370, 370),
  ('flower.plum_blossom', 96, 370, 370),
  ('flower.plum_blossom', 97, 370, 370),
  ('flower.plum_blossom', 98, 370, 370),
  ('flower.plum_blossom', 99, 370, 370),
  ('flower.plum_blossom', 100, 370, 370),
  ('fruit.dragon_fruit', 86, 2200, 4400),
  ('fruit.dragon_fruit', 87, 2200, 4400),
  ('fruit.dragon_fruit', 88, 2200, 4400),
  ('fruit.dragon_fruit', 89, 2200, 4400),
  ('fruit.dragon_fruit', 90, 2200, 4400),
  ('fruit.dragon_fruit', 91, 2200, 4400),
  ('fruit.dragon_fruit', 92, 2200, 4400),
  ('fruit.dragon_fruit', 93, 2200, 4400),
  ('fruit.dragon_fruit', 94, 2200, 4400),
  ('fruit.dragon_fruit', 95, 2200, 4400),
  ('fruit.dragon_fruit', 96, 2200, 4400),
  ('fruit.dragon_fruit', 97, 2200, 4400),
  ('fruit.dragon_fruit', 98, 2200, 4400),
  ('fruit.dragon_fruit', 99, 2200, 4400),
  ('fruit.dragon_fruit', 100, 2200, 4400),
  ('flower.moon_cake_blossom', 86, 330, 330),
  ('flower.moon_cake_blossom', 87, 330, 330),
  ('flower.moon_cake_blossom', 88, 330, 330),
  ('flower.moon_cake_blossom', 89, 330, 330),
  ('flower.moon_cake_blossom', 90, 330, 330),
  ('flower.moon_cake_blossom', 91, 330, 330),
  ('flower.moon_cake_blossom', 92, 330, 330),
  ('flower.moon_cake_blossom', 93, 330, 330),
  ('flower.moon_cake_blossom', 94, 330, 330),
  ('flower.moon_cake_blossom', 95, 370, 370),
  ('flower.moon_cake_blossom', 96, 370, 370),
  ('flower.moon_cake_blossom', 97, 370, 370),
  ('flower.moon_cake_blossom', 98, 370, 370),
  ('flower.moon_cake_blossom', 99, 370, 370),
  ('flower.moon_cake_blossom', 100, 370, 370)
on conflict (crop, level) do update set sell = excluded.sell, seed = excluded.seed;
-- (end of the numbers model's rows for update 81)

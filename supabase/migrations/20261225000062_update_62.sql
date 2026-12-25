-- Sunrise: the Farm's stage 5d: grade 4's crops (docs/design/GARDEN_FARM_PRD.md, "The contract: stage 5d")
--
-- Eight crops for levels 41 to 55, each with its own model and picture in the page: rice, cotton, pineapple, avocado,
-- eggplant, lavender, leeks and asparagus; and two collections for them (Warm fields: 20 gems; Market stall: a golden
-- bean). Only rows added (the numbers model's): every older row stays as it is. Run it after update 61, when the live
-- site has the farm's page for stage 5d (the two share the database). Safe to run more than once. In Supabase's SQL
-- editor choose "Run without RLS" if it asks.

-- (update 61 first; stopped before anything changes when it isn't there)
do $$
begin
  if not exists (select 1 from pg_proc where proname = 'farm_wave') then
    raise exception 'Run update 61 first (supabase/updates/update-61-farm-mosquitoes.sql), then this one.';
  end if;
end $$;

-- ----- Grade 4's crops and their two collections -----
-- (the numbers model's rows for update 62: node tools/farm-economy.mjs --sql62; don't edit by hand)
insert into farm_crops (id, name, kind, level, rhythm, label, grow, regrow, harvests, fruit, sell, seed, xp, stage, for_sale, sort) values
  ('veg.rice', 'Rice', 'veg', 41, 'day', 'once a day', 75600, 0, 1, 20, 1500, 3000, 158.4, '5', true, 45),
  ('flower.cotton', 'Cotton', 'flower', 42, 'day2', 'every other day', 151200, 0, 1, 24, 2500, 6000, 316.8, '5', true, 46),
  ('fruit.pineapple', 'Pineapple', 'fruit', 43, 'day3', 'a few days away', 226800, 0, 1, 28, 3300, 9200, 475.2, '5', true, 47),
  ('fruit.avocado', 'Avocado', 'fruit', 44, 'week', 'once a week', 540000, 0, 1, 36, 5000, 18000, 1108.8, '5', true, 48),
  ('veg.eggplant', 'Eggplant', 'veg', 45, 'night', 'overnight', 37800, 0, 1, 16, 950, 1500, 79.2, '5', true, 49),
  ('flower.lavender', 'Lavender', 'flower', 47, 'school', 'morning to after school', 27000, 0, 1, 14, 770, 1100, 56.1, '5', true, 50),
  ('veg.leek', 'Leeks', 'veg', 48, 'h2', 'back in a couple of hours', 6300, 0, 1, 10, 250, 250, 13.2, '5', true, 51),
  ('veg.asparagus', 'Asparagus', 'veg', 52, 'h1', 'back in an hour', 3120, 0, 1, 8, 160, 130, 6.6, '5', true, 52)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, level = excluded.level, rhythm = excluded.rhythm, label = excluded.label, grow = excluded.grow, regrow = excluded.regrow, harvests = excluded.harvests, fruit = excluded.fruit, sell = excluded.sell, seed = excluded.seed, xp = excluded.xp, stage = excluded.stage, for_sale = excluded.for_sale, sort = excluded.sort;
insert into farm_collections (n, name, needs, gems, bags, beans) values
  (10, 'Warm fields', 'veg.rice,flower.cotton,fruit.pineapple,fruit.avocado', 20, 0, 0),
  (11, 'Market stall', 'veg.eggplant,flower.lavender,veg.leek,veg.asparagus', 0, 0, 1)
on conflict (n) do update set name = excluded.name, needs = excluded.needs, gems = excluded.gems, bags = excluded.bags, beans = excluded.beans;
-- (end of the numbers model's rows for update 62)

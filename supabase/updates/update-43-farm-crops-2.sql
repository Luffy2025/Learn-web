-- Update 43: Sunrise World, the Farm: grades 2 and 3's crops (docs/design/GARDEN_FARM_PRD.md, "The contract: stage 4",
-- part 4b)
--
-- Eighteen new crops for levels 11 to 40, each with its own model and picture in the page: corn, roses, watermelon,
-- squash, onions, blueberries, runner beans, peas, grapes (they crop 4 times, a day apart), garlic, lilies, melon, sugar
-- cane, peppers, raspberries, cucumbers, wheat and sweet potato. Only their rows (the numbers model's): nothing else
-- changes. Run it after update 42, when the live site gets the farm's page for stage 4b (the two share the database).
-- Safe to run more than once.

-- (the numbers model's rows for update 43: node tools/farm-economy.mjs --sql43; don't edit by hand)
insert into farm_crops (id, name, kind, level, rhythm, label, grow, regrow, harvests, fruit, sell, seed, xp, stage, for_sale, sort) values
  ('veg.corn', 'Corn', 'veg', 11, 'day', 'once a day', 75600, 0, 1, 20, 1000, 2000, 100.8, '4', true, 13),
  ('flower.rose', 'Roses', 'flower', 12, 'day2', 'every other day', 151200, 0, 1, 24, 1700, 4100, 201.6, '4', true, 14),
  ('fruit.watermelon', 'Watermelon', 'fruit', 13, 'day3', 'a few days away', 226800, 0, 1, 28, 2200, 6200, 302.4, '4', true, 15),
  ('veg.squash', 'Squash', 'veg', 14, 'week', 'once a week', 540000, 0, 1, 36, 3400, 12000, 705.6, '4', true, 16),
  ('veg.onion', 'Onion', 'veg', 15, 'night', 'overnight', 37800, 0, 1, 16, 650, 1000, 50.4, '4', true, 17),
  ('fruit.blueberry', 'Blueberries', 'fruit', 17, 'school', 'morning to after school', 27000, 0, 1, 14, 530, 740, 35.7, '4', true, 18),
  ('veg.beans', 'Beans', 'veg', 20, 'h2', 'back in a couple of hours', 6300, 0, 1, 10, 170, 170, 8.4, '4', true, 19),
  ('veg.peas', 'Peas', 'veg', 23, 'h1', 'back in an hour', 3120, 0, 1, 8, 110, 88, 4.2, '4', true, 20),
  ('fruit.grape', 'Grapes', 'fruit', 25, 'day', 'once a day, 4 crops', 75600, 75600, 4, 20, 1000, 8000, 100.8, '4', true, 21),
  ('veg.garlic', 'Garlic', 'veg', 26, 'day', 'once a day', 75600, 0, 1, 20, 1300, 2600, 129.6, '4', true, 22),
  ('flower.lily', 'Lilies', 'flower', 27, 'day2', 'every other day', 151200, 0, 1, 24, 2100, 5000, 259.2, '4', true, 23),
  ('fruit.melon', 'Melon', 'fruit', 28, 'day3', 'a few days away', 226800, 0, 1, 28, 2700, 7600, 388.8, '4', true, 24),
  ('veg.sugar_cane', 'Sugar cane', 'veg', 29, 'week', 'once a week', 540000, 0, 1, 36, 4200, 15000, 907.2, '4', true, 25),
  ('veg.pepper', 'Peppers', 'veg', 30, 'night', 'overnight', 37800, 0, 1, 16, 800, 1300, 64.8, '4', true, 26),
  ('fruit.raspberry', 'Raspberries', 'fruit', 32, 'school', 'morning to after school', 27000, 0, 1, 14, 650, 910, 45.9, '4', true, 27),
  ('veg.cucumber', 'Cucumber', 'veg', 35, 'h2', 'back in a couple of hours', 6300, 0, 1, 10, 210, 210, 10.8, '4', true, 28),
  ('veg.wheat', 'Wheat', 'veg', 38, 'h1', 'back in an hour', 3120, 0, 1, 8, 130, 100, 5.4, '4', true, 29),
  ('veg.sweet_potato', 'Sweet potato', 'veg', 40, 'night', 'overnight', 37800, 0, 1, 16, 800, 1300, 64.8, '4', true, 30)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, level = excluded.level, rhythm = excluded.rhythm, label = excluded.label, grow = excluded.grow, regrow = excluded.regrow, harvests = excluded.harvests, fruit = excluded.fruit, sell = excluded.sell, seed = excluded.seed, xp = excluded.xp, stage = excluded.stage, for_sale = excluded.for_sale, sort = excluded.sort;
-- (end of the numbers model's rows for update 43)

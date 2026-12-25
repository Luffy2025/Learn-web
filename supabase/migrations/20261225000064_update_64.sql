-- Sunrise: the Farm's stage 6a2: the other six places for pet trips (docs/design/GARDEN_FARM_PRD.md, "The contract:
-- stage 6", 6a2)
--
-- Six more storybook places your pet travels to, each opening at its level, each with six postcards (painted in the
-- page): Bluebell Valley (15), Lantern Market (20), Mossy Bridge (25), Windmill Hill (30), Coral Cove (40) and Starry
-- Dunes (50). Only rows added (the numbers model's): every older row stays as it is. Supabase's GitHub link runs it
-- when main gets the stage's page (supabase/migrations); by hand: after update 63. Safe to run more than once.

-- (update 63 first; stopped before anything changes when it isn't there)
do $$
begin
  if not exists (select 1 from pg_proc where proname = 'farm_trip_roll') then
    raise exception 'Run update 63 first (supabase/updates/update-63-farm-trips.sql), then this one.';
  end if;
end $$;

-- ----- The other six places and their postcards -----
-- (the numbers model's rows for update 64: node tools/farm-economy.mjs --sql64; don't edit by hand)
insert into farm_places (id, name, level, words, cards, gems, sort) values
  ('bluebell_valley', 'Bluebell Valley', 15, 'a valley of flowers and a winding stream', 6, 10, 3),
  ('lantern_market', 'Lantern Market', 20, 'an evening market under paper lanterns', 6, 10, 4),
  ('mossy_bridge', 'Mossy Bridge', 25, 'a rope bridge in a green rainforest', 6, 10, 5),
  ('windmill_hill', 'Windmill Hill', 30, 'a hill of windmills and tulip fields', 6, 10, 6),
  ('coral_cove', 'Coral Cove', 40, 'a warm cove of palm trees and coral', 6, 10, 7),
  ('starry_dunes', 'Starry Dunes', 50, 'sand dunes under a sky of stars', 6, 10, 8)
on conflict (id) do update set name = excluded.name, level = excluded.level, words = excluded.words, cards = excluded.cards, gems = excluded.gems, sort = excluded.sort;
insert into farm_postcards (id, place, n, words) values
  ('bluebell_valley.1', 'bluebell_valley', 1, 'Bluebells as far as I can see!'),
  ('bluebell_valley.2', 'bluebell_valley', 2, 'A little bridge over the stream.'),
  ('bluebell_valley.3', 'bluebell_valley', 3, 'A butterfly landed on my nose.'),
  ('bluebell_valley.4', 'bluebell_valley', 4, 'I rolled all the way down the flowery hill.'),
  ('bluebell_valley.5', 'bluebell_valley', 5, 'Busy bees in the wildflowers.'),
  ('bluebell_valley.6', 'bluebell_valley', 6, 'Stepping stones across the water.'),
  ('lantern_market.1', 'lantern_market', 1, 'Lanterns glowing all over the square!'),
  ('lantern_market.2', 'lantern_market', 2, 'A stall full of sweet buns.'),
  ('lantern_market.3', 'lantern_market', 3, 'Someone gave me a paper fish.'),
  ('lantern_market.4', 'lantern_market', 4, 'Music and dancing in the lantern light.'),
  ('lantern_market.5', 'lantern_market', 5, 'Lanterns bobbing on the river.'),
  ('lantern_market.6', 'lantern_market', 6, 'A lantern just my size.'),
  ('mossy_bridge.1', 'mossy_bridge', 1, 'The rope bridge wobbles. Eek!'),
  ('mossy_bridge.2', 'mossy_bridge', 2, 'Giant leaves, like umbrellas.'),
  ('mossy_bridge.3', 'mossy_bridge', 3, 'A waterfall behind the ferns.'),
  ('mossy_bridge.4', 'mossy_bridge', 4, 'Bright little frogs on a mossy log.'),
  ('mossy_bridge.5', 'mossy_bridge', 5, 'A parrot said hello.'),
  ('mossy_bridge.6', 'mossy_bridge', 6, 'Mushrooms taller than me!'),
  ('windmill_hill.1', 'windmill_hill', 1, 'The windmills wave their arms.'),
  ('windmill_hill.2', 'windmill_hill', 2, 'Rows and rows of tulips.'),
  ('windmill_hill.3', 'windmill_hill', 3, 'A ride in a little wooden cart.'),
  ('windmill_hill.4', 'windmill_hill', 4, 'Clogs by the door, just my size.'),
  ('windmill_hill.5', 'windmill_hill', 5, 'A picnic by the canal.'),
  ('windmill_hill.6', 'windmill_hill', 6, 'The sails go round and round.'),
  ('coral_cove.1', 'coral_cove', 1, 'Palm trees and warm sand.'),
  ('coral_cove.2', 'coral_cove', 2, 'Little fish in the rock pools.'),
  ('coral_cove.3', 'coral_cove', 3, 'A hammock between two palms.'),
  ('coral_cove.4', 'coral_cove', 4, 'Coconuts! Thump!'),
  ('coral_cove.5', 'coral_cove', 5, 'A turtle came to say hi.'),
  ('coral_cove.6', 'coral_cove', 6, 'The sunset turns the sea orange.'),
  ('starry_dunes.1', 'starry_dunes', 1, 'So many stars tonight!'),
  ('starry_dunes.2', 'starry_dunes', 2, 'Rolling down a big dune.'),
  ('starry_dunes.3', 'starry_dunes', 3, 'A tent glowing in the dark.'),
  ('starry_dunes.4', 'starry_dunes', 4, 'A shooting star! I made a wish.'),
  ('starry_dunes.5', 'starry_dunes', 5, 'Flowers by the oasis.'),
  ('starry_dunes.6', 'starry_dunes', 6, 'The moon over the dunes.')
on conflict (id) do update set place = excluded.place, n = excluded.n, words = excluded.words;
-- (end of the numbers model's rows for update 64)

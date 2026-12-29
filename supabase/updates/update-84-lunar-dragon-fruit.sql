-- Sunrise: the Lunar dragon fruit tree (the product owner, 29 December 2026: "Make the dragon fruit tree call lunar dragon
-- fruit tree", redesigned with it: "fantasy is the key for these limited and special seeds"). Only its name changes
-- here (its look is its model's). Supabase's GitHub link runs it when main gets it; by hand: after update 83. Safe to
-- run more than once.

-- (update 83 first; stopped before anything changes when it isn't there)
do $$
begin
  if not exists (select 1 from pg_proc where proname = 'farm_tester_event_year') then
    raise exception 'Run update 83 first (supabase/updates/update-83-farm-year-animal.sql), then this one.';
  end if;
end $$;

-- ----- Its new name -----
-- (the numbers model's rows for update 84: node tools/farm-economy.mjs --sql84; don't edit by hand)
update farm_crops set name = 'Lunar dragon fruit tree' where id = 'fruit.dragon_fruit';
-- (end of the numbers model's rows for update 84)

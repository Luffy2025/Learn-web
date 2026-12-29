-- Sunrise: Mid-Autumn, the free side (stage 7g2; docs/design/GARDEN_FARM_PRD.md, "The contract: stage 7g"; the product
-- owner, 29 December 2026: the second event, all of Lunar New Year's shape). Its kind (moon lanterns, the pomelos' gold);
-- its calendar to 2036 (15 days with the full moon in the middle), each year's rabbit lantern colour filled in by the
-- database (twelve, 2027 jade) and its lantern for Build; its two crops (pomelos, osmanthus) and their prices by your
-- level; its ten steps (step 10 the osmanthus border, the border's fifth style, and the year's rabbit lantern); its stall
-- (a moon lantern post for Build, each earlier year's rabbit lantern). Supabase's GitHub link runs it when main gets it;
-- by hand: after update 85. Safe to run more than once.

-- (update 85 first; stopped before anything changes when it isn't there)
do $$
begin
  if not exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'farm_event_kinds') then
    raise exception 'Run update 85 first (supabase/updates/update-85-farm-event-kinds.sql), then this one.';
  end if;
end $$;

-- ----- Each year's keepsake: Lunar New Year's animal, Mid-Autumn's rabbit colour, filled in from the year -----
alter table farm_events add column if not exists colour text;
create or replace function farm_events_animal() returns trigger
language plpgsql set search_path = public as $$
begin
  new.animal := null;
  new.colour := null;
  new.thing := null;
  if new.kind = 'lunar' then
    new.animal := (array['rat', 'ox', 'tiger', 'rabbit', 'dragon', 'snake', 'horse', 'goat', 'monkey', 'rooster', 'dog', 'pig'])[(((new.year - 2020) % 12) + 12) % 12 + 1];
    new.thing := 'garden.event_zodiac_' || new.animal;
  elsif new.kind = 'midautumn' then
    new.colour := (array['jade', 'silver', 'gold', 'rose', 'sky', 'violet', 'coral', 'teal', 'amber', 'indigo', 'ruby', 'lilac'])[(((new.year - 2027) % 12) + 12) % 12 + 1];
    new.thing := 'garden.event_rabbit_' || new.colour;
  end if;
  return new;
end $$;
revoke execute on function farm_events_animal() from public, anon, authenticated;

-- ----- The field's styles: five a spot now (the border's fifth, Mid-Autumn's osmanthus) -----
alter table farm_field_deco_kinds drop constraint if exists farm_field_deco_kinds_style_check;
alter table farm_field_deco_kinds add constraint farm_field_deco_kinds_style_check check (style between 1 and 5) not valid;

-- (the numbers model's rows for update 86: node tools/farm-economy.mjs --sql86; don't edit by hand)
insert into farm_event_kinds (kind, money, token_one, token_many, gold_crop, premium_rows, premium_gems, sort) values
  ('midautumn', 'moon_lanterns', 'moon lantern', 'moon lanterns', 'fruit.pomelo', 6, 300, 2)
on conflict (kind) do update set money = excluded.money, token_one = excluded.token_one, token_many = excluded.token_many, gold_crop = excluded.gold_crop, premium_rows = excluded.premium_rows, premium_gems = excluded.premium_gems, sort = excluded.sort;
insert into farm_events (id, kind, name, year, first_day, last_day, level, sort) values
  ('midautumn_2027', 'midautumn', 'Mid-Autumn', 2027, '2027-09-08', '2027-09-22', 5, 11),
  ('midautumn_2028', 'midautumn', 'Mid-Autumn', 2028, '2028-09-26', '2028-10-10', 5, 12),
  ('midautumn_2029', 'midautumn', 'Mid-Autumn', 2029, '2029-09-15', '2029-09-29', 5, 13),
  ('midautumn_2030', 'midautumn', 'Mid-Autumn', 2030, '2030-09-05', '2030-09-19', 5, 14),
  ('midautumn_2031', 'midautumn', 'Mid-Autumn', 2031, '2031-09-24', '2031-10-08', 5, 15),
  ('midautumn_2032', 'midautumn', 'Mid-Autumn', 2032, '2032-09-12', '2032-09-26', 5, 16),
  ('midautumn_2033', 'midautumn', 'Mid-Autumn', 2033, '2033-09-01', '2033-09-15', 5, 17),
  ('midautumn_2034', 'midautumn', 'Mid-Autumn', 2034, '2034-09-20', '2034-10-04', 5, 18),
  ('midautumn_2035', 'midautumn', 'Mid-Autumn', 2035, '2035-09-09', '2035-09-23', 5, 19),
  ('midautumn_2036', 'midautumn', 'Mid-Autumn', 2036, '2036-09-27', '2036-10-11', 5, 20)
on conflict (id) do update set kind = excluded.kind, name = excluded.name, year = excluded.year, first_day = excluded.first_day, last_day = excluded.last_day, level = excluded.level, sort = excluded.sort;
insert into farm_crops (id, name, kind, level, rhythm, label, grow, regrow, harvests, fruit, sell, seed, xp, stage, for_sale, sort, special, event, lanterns) values
  ('fruit.pomelo', 'Pomelos', 'fruit', 5, 'day', 'once a day', 75600, 0, 1, 20, 800, 1600, 72, '7', false, 705, 'event', 'midautumn', 4),
  ('flower.osmanthus', 'Osmanthus', 'flower', 5, 'h2', 'back in a couple of hours', 6300, 0, 1, 10, 130, 130, 5, '7', false, 706, 'event', 'midautumn', 1)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, level = excluded.level, rhythm = excluded.rhythm, label = excluded.label, grow = excluded.grow, regrow = excluded.regrow, harvests = excluded.harvests, fruit = excluded.fruit, sell = excluded.sell, seed = excluded.seed, xp = excluded.xp, stage = excluded.stage, for_sale = excluded.for_sale, sort = excluded.sort, special = excluded.special, event = excluded.event, lanterns = excluded.lanterns;
insert into farm_event_prices (crop, level, sell, seed) values
  ('fruit.pomelo', 1, 800, 1600),
  ('fruit.pomelo', 2, 800, 1600),
  ('fruit.pomelo', 3, 800, 1600),
  ('fruit.pomelo', 4, 800, 1600),
  ('fruit.pomelo', 5, 800, 1600),
  ('fruit.pomelo', 6, 800, 1600),
  ('fruit.pomelo', 7, 800, 1600),
  ('fruit.pomelo', 8, 800, 1600),
  ('fruit.pomelo', 9, 800, 1600),
  ('fruit.pomelo', 10, 800, 1600),
  ('fruit.pomelo', 11, 1000, 2000),
  ('fruit.pomelo', 12, 1000, 2000),
  ('fruit.pomelo', 13, 1000, 2000),
  ('fruit.pomelo', 14, 1000, 2000),
  ('fruit.pomelo', 15, 1000, 2000),
  ('fruit.pomelo', 16, 1000, 2000),
  ('fruit.pomelo', 17, 1000, 2000),
  ('fruit.pomelo', 18, 1000, 2000),
  ('fruit.pomelo', 19, 1000, 2000),
  ('fruit.pomelo', 20, 1000, 2000),
  ('fruit.pomelo', 21, 1000, 2000),
  ('fruit.pomelo', 22, 1000, 2000),
  ('fruit.pomelo', 23, 1000, 2000),
  ('fruit.pomelo', 24, 1000, 2000),
  ('fruit.pomelo', 25, 1000, 2000),
  ('fruit.pomelo', 26, 1300, 2600),
  ('fruit.pomelo', 27, 1300, 2600),
  ('fruit.pomelo', 28, 1300, 2600),
  ('fruit.pomelo', 29, 1300, 2600),
  ('fruit.pomelo', 30, 1300, 2600),
  ('fruit.pomelo', 31, 1300, 2600),
  ('fruit.pomelo', 32, 1300, 2600),
  ('fruit.pomelo', 33, 1300, 2600),
  ('fruit.pomelo', 34, 1300, 2600),
  ('fruit.pomelo', 35, 1300, 2600),
  ('fruit.pomelo', 36, 1300, 2600),
  ('fruit.pomelo', 37, 1300, 2600),
  ('fruit.pomelo', 38, 1300, 2600),
  ('fruit.pomelo', 39, 1300, 2600),
  ('fruit.pomelo', 40, 1300, 2600),
  ('fruit.pomelo', 41, 1500, 3000),
  ('fruit.pomelo', 42, 1500, 3000),
  ('fruit.pomelo', 43, 1500, 3000),
  ('fruit.pomelo', 44, 1500, 3000),
  ('fruit.pomelo', 45, 1500, 3000),
  ('fruit.pomelo', 46, 1500, 3000),
  ('fruit.pomelo', 47, 1500, 3000),
  ('fruit.pomelo', 48, 1500, 3000),
  ('fruit.pomelo', 49, 1500, 3000),
  ('fruit.pomelo', 50, 1500, 3000),
  ('fruit.pomelo', 51, 1500, 3000),
  ('fruit.pomelo', 52, 1500, 3000),
  ('fruit.pomelo', 53, 1500, 3000),
  ('fruit.pomelo', 54, 1500, 3000),
  ('fruit.pomelo', 55, 1500, 3000),
  ('fruit.pomelo', 56, 1800, 3600),
  ('fruit.pomelo', 57, 1800, 3600),
  ('fruit.pomelo', 58, 1800, 3600),
  ('fruit.pomelo', 59, 1800, 3600),
  ('fruit.pomelo', 60, 1800, 3600),
  ('fruit.pomelo', 61, 1800, 3600),
  ('fruit.pomelo', 62, 1800, 3600),
  ('fruit.pomelo', 63, 1800, 3600),
  ('fruit.pomelo', 64, 1800, 3600),
  ('fruit.pomelo', 65, 1800, 3600),
  ('fruit.pomelo', 66, 1800, 3600),
  ('fruit.pomelo', 67, 1800, 3600),
  ('fruit.pomelo', 68, 1800, 3600),
  ('fruit.pomelo', 69, 1800, 3600),
  ('fruit.pomelo', 70, 1800, 3600),
  ('fruit.pomelo', 71, 2000, 4000),
  ('fruit.pomelo', 72, 2000, 4000),
  ('fruit.pomelo', 73, 2000, 4000),
  ('fruit.pomelo', 74, 2000, 4000),
  ('fruit.pomelo', 75, 2000, 4000),
  ('fruit.pomelo', 76, 2000, 4000),
  ('fruit.pomelo', 77, 2000, 4000),
  ('fruit.pomelo', 78, 2000, 4000),
  ('fruit.pomelo', 79, 2000, 4000),
  ('fruit.pomelo', 80, 2000, 4000),
  ('fruit.pomelo', 81, 2000, 4000),
  ('fruit.pomelo', 82, 2000, 4000),
  ('fruit.pomelo', 83, 2000, 4000),
  ('fruit.pomelo', 84, 2000, 4000),
  ('fruit.pomelo', 85, 2000, 4000),
  ('fruit.pomelo', 86, 2200, 4400),
  ('fruit.pomelo', 87, 2200, 4400),
  ('fruit.pomelo', 88, 2200, 4400),
  ('fruit.pomelo', 89, 2200, 4400),
  ('fruit.pomelo', 90, 2200, 4400),
  ('fruit.pomelo', 91, 2200, 4400),
  ('fruit.pomelo', 92, 2200, 4400),
  ('fruit.pomelo', 93, 2200, 4400),
  ('fruit.pomelo', 94, 2200, 4400),
  ('fruit.pomelo', 95, 2200, 4400),
  ('fruit.pomelo', 96, 2200, 4400),
  ('fruit.pomelo', 97, 2200, 4400),
  ('fruit.pomelo', 98, 2200, 4400),
  ('fruit.pomelo', 99, 2200, 4400),
  ('fruit.pomelo', 100, 2200, 4400),
  ('flower.osmanthus', 1, 130, 130),
  ('flower.osmanthus', 2, 130, 130),
  ('flower.osmanthus', 3, 130, 130),
  ('flower.osmanthus', 4, 130, 130),
  ('flower.osmanthus', 5, 130, 130),
  ('flower.osmanthus', 6, 130, 130),
  ('flower.osmanthus', 7, 130, 130),
  ('flower.osmanthus', 8, 130, 130),
  ('flower.osmanthus', 9, 130, 130),
  ('flower.osmanthus', 10, 130, 130),
  ('flower.osmanthus', 11, 130, 130),
  ('flower.osmanthus', 12, 130, 130),
  ('flower.osmanthus', 13, 130, 130),
  ('flower.osmanthus', 14, 130, 130),
  ('flower.osmanthus', 15, 130, 130),
  ('flower.osmanthus', 16, 130, 130),
  ('flower.osmanthus', 17, 130, 130),
  ('flower.osmanthus', 18, 130, 130),
  ('flower.osmanthus', 19, 130, 130),
  ('flower.osmanthus', 20, 170, 170),
  ('flower.osmanthus', 21, 170, 170),
  ('flower.osmanthus', 22, 170, 170),
  ('flower.osmanthus', 23, 170, 170),
  ('flower.osmanthus', 24, 170, 170),
  ('flower.osmanthus', 25, 170, 170),
  ('flower.osmanthus', 26, 170, 170),
  ('flower.osmanthus', 27, 170, 170),
  ('flower.osmanthus', 28, 170, 170),
  ('flower.osmanthus', 29, 170, 170),
  ('flower.osmanthus', 30, 170, 170),
  ('flower.osmanthus', 31, 170, 170),
  ('flower.osmanthus', 32, 170, 170),
  ('flower.osmanthus', 33, 170, 170),
  ('flower.osmanthus', 34, 170, 170),
  ('flower.osmanthus', 35, 210, 210),
  ('flower.osmanthus', 36, 210, 210),
  ('flower.osmanthus', 37, 210, 210),
  ('flower.osmanthus', 38, 210, 210),
  ('flower.osmanthus', 39, 210, 210),
  ('flower.osmanthus', 40, 210, 210),
  ('flower.osmanthus', 41, 210, 210),
  ('flower.osmanthus', 42, 210, 210),
  ('flower.osmanthus', 43, 210, 210),
  ('flower.osmanthus', 44, 210, 210),
  ('flower.osmanthus', 45, 210, 210),
  ('flower.osmanthus', 46, 210, 210),
  ('flower.osmanthus', 47, 210, 210),
  ('flower.osmanthus', 48, 250, 250),
  ('flower.osmanthus', 49, 250, 250),
  ('flower.osmanthus', 50, 250, 250),
  ('flower.osmanthus', 51, 250, 250),
  ('flower.osmanthus', 52, 250, 250),
  ('flower.osmanthus', 53, 250, 250),
  ('flower.osmanthus', 54, 250, 250),
  ('flower.osmanthus', 55, 250, 250),
  ('flower.osmanthus', 56, 250, 250),
  ('flower.osmanthus', 57, 250, 250),
  ('flower.osmanthus', 58, 250, 250),
  ('flower.osmanthus', 59, 250, 250),
  ('flower.osmanthus', 60, 250, 250),
  ('flower.osmanthus', 61, 250, 250),
  ('flower.osmanthus', 62, 250, 250),
  ('flower.osmanthus', 63, 250, 250),
  ('flower.osmanthus', 64, 290, 290),
  ('flower.osmanthus', 65, 290, 290),
  ('flower.osmanthus', 66, 290, 290),
  ('flower.osmanthus', 67, 290, 290),
  ('flower.osmanthus', 68, 290, 290),
  ('flower.osmanthus', 69, 290, 290),
  ('flower.osmanthus', 70, 290, 290),
  ('flower.osmanthus', 71, 290, 290),
  ('flower.osmanthus', 72, 290, 290),
  ('flower.osmanthus', 73, 290, 290),
  ('flower.osmanthus', 74, 290, 290),
  ('flower.osmanthus', 75, 290, 290),
  ('flower.osmanthus', 76, 290, 290),
  ('flower.osmanthus', 77, 290, 290),
  ('flower.osmanthus', 78, 290, 290),
  ('flower.osmanthus', 79, 290, 290),
  ('flower.osmanthus', 80, 330, 330),
  ('flower.osmanthus', 81, 330, 330),
  ('flower.osmanthus', 82, 330, 330),
  ('flower.osmanthus', 83, 330, 330),
  ('flower.osmanthus', 84, 330, 330),
  ('flower.osmanthus', 85, 330, 330),
  ('flower.osmanthus', 86, 330, 330),
  ('flower.osmanthus', 87, 330, 330),
  ('flower.osmanthus', 88, 330, 330),
  ('flower.osmanthus', 89, 330, 330),
  ('flower.osmanthus', 90, 330, 330),
  ('flower.osmanthus', 91, 330, 330),
  ('flower.osmanthus', 92, 330, 330),
  ('flower.osmanthus', 93, 330, 330),
  ('flower.osmanthus', 94, 330, 330),
  ('flower.osmanthus', 95, 370, 370),
  ('flower.osmanthus', 96, 370, 370),
  ('flower.osmanthus', 97, 370, 370),
  ('flower.osmanthus', 98, 370, 370),
  ('flower.osmanthus', 99, 370, 370),
  ('flower.osmanthus', 100, 370, 370)
on conflict (crop, level) do update set sell = excluded.sell, seed = excluded.seed;
insert into farm_event_steps (kind, step, lanterns, what, n, item) values
  ('midautumn', 1, 10, 'seeds', 6, null),
  ('midautumn', 2, 25, 'bags', 3, null),
  ('midautumn', 3, 45, 'gold', 3, null),
  ('midautumn', 4, 70, 'gems', 10, null),
  ('midautumn', 5, 95, 'acorns', 40, null),
  ('midautumn', 6, 120, 'gold', 6, null),
  ('midautumn', 7, 145, 'gems', 10, null),
  ('midautumn', 8, 165, 'bags', 3, null),
  ('midautumn', 9, 185, 'gems', 30, null),
  ('midautumn', 10, 200, 'deco', 1, 'border_osmanthus')
on conflict (kind, step) do update set lanterns = excluded.lanterns, what = excluded.what, n = excluded.n, item = excluded.item;
insert into farm_event_wares (kind, ware, name, lanterns, what, n, item, once, sort) values
  ('midautumn', 'bags', '3 bags of fertiliser', 20, 'bags', 3, null, false, 1),
  ('midautumn', 'acorns', '40 acorns', 60, 'acorns', 40, null, false, 2),
  ('midautumn', 'rare', 'A rare seed', 120, 'rare', 1, null, false, 3),
  ('midautumn', 'post', 'A moon lantern post for Build', 150, 'thing', 1, 'garden.event_moon_post', true, 4),
  ('midautumn', 'seeds', '5 pomelo seeds', 25, 'seeds', 5, 'fruit.pomelo', false, 5),
  ('midautumn', 'zodiac', 'An earlier year''s rabbit lantern', 150, 'zodiac', 1, null, false, 6)
on conflict (kind, ware) do update set name = excluded.name, lanterns = excluded.lanterns, what = excluded.what, n = excluded.n, item = excluded.item, once = excluded.once, sort = excluded.sort;
insert into farm_field_deco_kinds (id, spot, style, name, level, price, sort, event) values
  ('border_osmanthus', 'border', 5, 'Osmanthus border', 5, 1000000000000, 15, 'midautumn')
on conflict (id) do update set spot = excluded.spot, style = excluded.style, name = excluded.name, level = excluded.level, price = excluded.price, sort = excluded.sort, event = excluded.event;
-- (end of the numbers model's rows for update 86)
update farm_events set colour = colour where kind = 'midautumn'; -- (every row filled in)

-- ----- The Event place's part: a copy of 85's farm_event_json, the year's colour; this year's keepsake never at the stall -----
create or replace function farm_event_json(me uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  e farm_events;
  ev_wait farm_events; -- (update 85: an ended one with a step to claim)
  ev_come farm_events; -- (and one coming)
  ev_other farm_events; -- (another kind's ended one, a step to claim: its line)
  state text;
  lvl integer := coalesce((select f.level from farm_farms f where f.owner = me), 1);
begin
  e := farm_event_current(me, null);
  if e.id is not null then state := 'on';
  else
    -- (a step still to claim comes before the next one coming: a step reached stays yours to claim (the stage review))
    select x.* into ev_wait from farm_events x where farm_event_last(me, x) < farm_day()
      and farm_event_waiting(me, x) -- (update 78: a premium reward waiting too)
      order by x.first_day desc limit 1;
    select x.* into ev_come from farm_events x where x.first_day > farm_day() and x.first_day <= farm_day() + 14
      and not exists (select 1 from farm_event_overrides o where o.owner = me and o.event = x.id) order by x.first_day limit 1;
    -- (one of the coming one's kind with a step to claim comes first among the waiting: its step still waits before it)
    if ev_come.id is not null and exists (select 1 from farm_events x where x.kind = ev_come.kind and farm_event_last(me, x) < farm_day() and farm_event_waiting(me, x)) then
      select x.* into ev_wait from farm_events x where x.kind = ev_come.kind and farm_event_last(me, x) < farm_day() and farm_event_waiting(me, x) order by x.first_day desc limit 1;
    end if;
    -- (update 85: another kind coming comes first; one of the same kind waits behind the step still to claim, as before)
    if ev_wait.id is not null and (ev_come.id is null or ev_come.kind = ev_wait.kind) then e := ev_wait; state := 'ended';
    elsif ev_come.id is not null then e := ev_come; state := 'coming';
    end if;
  end if;
  if e.id is null then return null; end if;
  select x.* into ev_other from farm_events x where x.kind <> e.kind and farm_event_last(me, x) < farm_day() and farm_event_waiting(me, x) order by x.first_day desc limit 1;
  return jsonb_build_object('id', e.id, 'kind', e.kind, 'name', e.name, 'year', e.year,
    -- (update 83: the year's animal and its lantern for Build (had or not); the earlier years' lanterns you haven't, for
    -- the stall, the newest first)
    'animal', e.animal, 'thing', e.thing, 'colour', e.colour, -- (update 86: Mid-Autumn's year colour)
    'thing_had', e.thing is not null and exists (select 1 from earned x where x.user_id = me and x.item = e.thing),
    'lanterns_left', coalesce((select jsonb_agg(jsonb_build_object('id', y.id, 'year', y.year, 'animal', y.animal, 'colour', y.colour, 'thing', y.thing) order by y.year desc)
      from farm_events y where y.kind = e.kind and y.year < e.year and y.thing is not null and y.thing <> coalesce(e.thing, '') -- (update 86: never this year's own)
      and not exists (select 1 from earned x where x.user_id = me and x.item = y.thing)), '[]'),
    'first_day', coalesce((select o.first_day from farm_event_overrides o where o.owner = me and o.event = e.id), e.first_day),
    'last_day', farm_event_last(me, e), 'level', e.level, 'state', state, 'open', lvl >= e.level,
    'earned', coalesce((select t.n from farm_totals t where t.owner = me and t.what = 'event:' || e.id), 0),
    'held', coalesce((select w.balance from farm_wallet w where w.owner = me and w.money = coalesce((select k.money from farm_event_kinds k where k.kind = e.kind), 'red_lanterns')), 0),
    -- (update 85: its kind's token, in words; its premium side's price; another kind's step still to claim)
    'token_one', coalesce((select k.token_one from farm_event_kinds k where k.kind = e.kind), 'red lantern'),
    'token_many', coalesce((select k.token_many from farm_event_kinds k where k.kind = e.kind), 'red lanterns'),
    'premium_gems', coalesce((select k.premium_gems from farm_event_kinds k where k.kind = e.kind), 300),
    'waiting_other', case when ev_other.id is not null then jsonb_build_object('id', ev_other.id, 'name', ev_other.name, 'year', ev_other.year) end,
    'claimed', coalesce((select jsonb_agg(s.step order by s.step) from farm_event_steps s where s.kind = e.kind
      and exists (select 1 from farm_claims c where c.owner = me and c.what = 'event:' || e.id || ':' || s.step)), '[]'),
    'bought', coalesce((select jsonb_agg(w.ware order by w.sort) from farm_event_wares w where w.kind = e.kind and w.once
      and exists (select 1 from earned x where x.user_id = me and x.item = w.item)), '[]'),
    -- (update 78: the premium side: bought this event; its steps claimed; what you have of it already; ready for
    -- players (every row there); how many you'd get new; the plants and coats unlocked for good)
    'premium', exists (select 1 from farm_claims c where c.owner = me and c.what = 'event_premium:' || e.id),
    'premium_claimed', coalesce((select jsonb_agg(distinct p.step) from farm_event_premium_steps p where p.kind = e.kind
      and exists (select 1 from farm_claims c where c.owner = me and c.what = 'event:' || e.id || ':' || p.step || ':p')), '[]'),
    'premium_had', coalesce((select jsonb_agg(p.item order by p.sort) from farm_event_premium_steps p where p.kind = e.kind and farm_event_premium_had(me, p)), '[]'),
    'premium_ready', (select count(*) from farm_event_premium_steps p where p.kind = e.kind) >= coalesce((select k.premium_rows from farm_event_kinds k where k.kind = e.kind), 6) or exists (select 1 from farm_testers t where t.user_id = me),
    'premium_new', (select count(*) from farm_event_premium_steps p where p.kind = e.kind and not farm_event_premium_had(me, p)),
    'premium_waiting', coalesce((select jsonb_agg(distinct p.step) from farm_event_premium_steps p where p.kind = e.kind and farm_event_premium_blocked(me, e.kind, p.step)), '[]'),
    'unlocked', coalesce((select jsonb_agg(u.item order by u.item) from farm_event_unlocks u where u.owner = me), '[]'));
end $$;
revoke execute on function farm_event_json(uuid) from public, anon, authenticated;

-- ----- The stall: a copy of 85's farm_event_buy, an earlier year's rabbit lantern too -----
create or replace function farm_event_buy(ware text, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  a jsonb;
  e farm_events;
  w farm_event_wares;
  crop text;
  y farm_events;
  km text;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  e := farm_event_current(me, null);
  if e.id is null then raise exception 'The stall comes with its event.'; end if;
  km := coalesce((select k.money from farm_event_kinds k where k.kind = e.kind), 'red_lanterns'); -- (update 85: its kind's token)
  if f.level < e.level then raise exception '% opens at level %.', e.name, e.level; end if;
  -- (update 83: an earlier year's lantern you haven't (its ware 'zodiac:<the event>'), once each, at the stall's price)
  if farm_event_buy.ware like 'zodiac:%' then
    select * into w from farm_event_wares x where x.kind = e.kind and x.ware = 'zodiac';
    select * into y from farm_events x where x.id = substr(farm_event_buy.ware, 8) and x.kind = e.kind and x.year < e.year and x.thing is not null and x.thing <> coalesce(e.thing, '');
    if w.ware is null or y.id is null then raise exception 'The stall hasn''t got that.'; end if;
    if exists (select 1 from earned x where x.user_id = me and x.item = y.thing) then raise exception 'You have it already.'; end if;
    perform farm_pay(me, km, -w.lanterns, e.name || ': the ' || coalesce(y.animal, y.colour || ' rabbit') || ' lantern', req); -- (update 86: Mid-Autumn's rabbit lanterns too)
    perform earn_item(me, y.thing, 'farm_event');
    return farm_answer(me, req, farm_json(me) || jsonb_build_object('bought', jsonb_build_object('ware', farm_event_buy.ware, 'name', 'The ' || coalesce(y.animal, y.colour || ' rabbit') || ' lantern', 'crop', null)));
  end if;
  select * into w from farm_event_wares x where x.kind = e.kind and x.ware = farm_event_buy.ware and x.what <> 'zodiac';
  if not found then raise exception 'The stall hasn''t got that.'; end if;
  if w.once and exists (select 1 from earned x where x.user_id = me and x.item = w.item) then raise exception 'You have it already.'; end if;
  perform farm_pay(me, km, -w.lanterns, e.name || ': ' || w.name, req);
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

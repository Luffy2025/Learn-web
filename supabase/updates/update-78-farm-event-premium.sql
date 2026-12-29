-- Sunrise: the farm's events, the premium side (docs/design/GARDEN_FARM_PRD.md, "The contract: stage 7c2", 7c2a;
-- decision 0013)
--
-- 300 gems, once an event, only while it's on and from its level, only earned gems: a second reward on steps 2 to 10,
-- reached by the same red lanterns (gems never buy a step, red lanterns or a free-side reward), each step's premium side
-- claimed on its own key (bought late: nothing lost), after the end too. Its things: the dragon fruit tree and moon cake
-- blossom (unlocked for good: their seeds bought with farm gold while it's on, each cropping as its free twin), the red
-- moon gate for the field, a lion dance lion for Build, the New Year coat for a sheep you have (never a new animal). Not
-- offered to someone with all six; players can buy it only once every row's there (update 79 adds the last). Supabase's
-- GitHub link runs it when main gets the stage's page; by hand: after update 77. Safe to run more than once.

-- (update 77 first; stopped before anything changes when it isn't there)
do $$
begin
  if not exists (select 1 from pg_proc where proname = 'farm_tester' and prosrc like '%1000000000000000%') then
    raise exception 'Run update 77 first (supabase/updates/update-77-admin-money.sql), then this one.';
  end if;
end $$;

-- ----- The premium side's rows: its steps, its coats; the crops' `premium` (read by signed-in players) -----
create table if not exists farm_event_premium_steps (
  kind text not null,
  step smallint not null check (step between 1 and 20),
  what text not null check (what in ('crop', 'field', 'deco', 'thing', 'coat')),
  item text not null,
  sort integer not null default 0,
  primary key (kind, step, item)
);
create table if not exists farm_coats (
  id text primary key check (id ~ '^[a-z_]{1,30}$'),
  animal text not null,
  name text not null,
  words text not null
);
do $$
declare t text;
begin
  foreach t in array array['farm_event_premium_steps', 'farm_coats'] loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists "the events'' rows" on %I', t);
    execute format('create policy "the events'' rows" on %I for select to authenticated using (true)', t);
    execute format('revoke insert, update, delete, truncate, references, trigger on %I from authenticated, anon', t);
    execute format('grant select on %I to authenticated', t);
  end loop;
end $$;
alter table farm_crops add column if not exists premium boolean not null default false;
-- (the numbers model's rows for update 78: node tools/farm-economy.mjs --sql78; don't edit by hand)
insert into farm_event_premium_steps (kind, step, what, item, sort) values
  ('lunar', 2, 'crop', 'fruit.dragon_fruit', 1),
  ('lunar', 4, 'crop', 'flower.moon_cake_blossom', 2),
  ('lunar', 6, 'field', 'arch_moongate', 3),
  ('lunar', 10, 'thing', 'garden.event_lion', 4),
  ('lunar', 10, 'coat', 'new_year_coat', 5)
on conflict (kind, step, item) do update set what = excluded.what, sort = excluded.sort;
insert into farm_coats (id, animal, name, words) values
  ('new_year_coat', 'sheep', 'New Year coat', 'red wool with gold dots and gold hooves')
on conflict (id) do update set animal = excluded.animal, name = excluded.name, words = excluded.words;
insert into farm_crops (id, name, kind, level, rhythm, label, grow, regrow, harvests, fruit, sell, seed, xp, stage, for_sale, sort, special, event, lanterns, premium) values
  ('fruit.dragon_fruit', 'Dragon fruit tree', 'fruit', 5, 'day', 'once a day', 75600, 0, 1, 20, 800, 1600, 72, '7', false, 703, 'event', 'lunar', 4, true),
  ('flower.moon_cake_blossom', 'Moon cake blossom', 'flower', 5, 'h2', 'back in a couple of hours', 6300, 0, 1, 10, 130, 130, 5, '7', false, 704, 'event', 'lunar', 1, true)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, level = excluded.level, rhythm = excluded.rhythm, label = excluded.label, grow = excluded.grow, regrow = excluded.regrow, harvests = excluded.harvests, fruit = excluded.fruit, sell = excluded.sell, seed = excluded.seed, xp = excluded.xp, stage = excluded.stage, for_sale = excluded.for_sale, sort = excluded.sort, special = excluded.special, event = excluded.event, lanterns = excluded.lanterns, premium = excluded.premium;
insert into farm_event_prices (crop, level, sell, seed) values
  ('fruit.dragon_fruit', 1, 800, 1600),
  ('fruit.dragon_fruit', 2, 800, 1600),
  ('fruit.dragon_fruit', 3, 800, 1600),
  ('fruit.dragon_fruit', 4, 800, 1600),
  ('fruit.dragon_fruit', 5, 800, 1600),
  ('fruit.dragon_fruit', 6, 800, 1600),
  ('fruit.dragon_fruit', 7, 800, 1600),
  ('fruit.dragon_fruit', 8, 800, 1600),
  ('fruit.dragon_fruit', 9, 800, 1600),
  ('fruit.dragon_fruit', 10, 800, 1600),
  ('fruit.dragon_fruit', 11, 1000, 2000),
  ('fruit.dragon_fruit', 12, 1000, 2000),
  ('fruit.dragon_fruit', 13, 1000, 2000),
  ('fruit.dragon_fruit', 14, 1000, 2000),
  ('fruit.dragon_fruit', 15, 1000, 2000),
  ('fruit.dragon_fruit', 16, 1000, 2000),
  ('fruit.dragon_fruit', 17, 1000, 2000),
  ('fruit.dragon_fruit', 18, 1000, 2000),
  ('fruit.dragon_fruit', 19, 1000, 2000),
  ('fruit.dragon_fruit', 20, 1000, 2000),
  ('fruit.dragon_fruit', 21, 1000, 2000),
  ('fruit.dragon_fruit', 22, 1000, 2000),
  ('fruit.dragon_fruit', 23, 1000, 2000),
  ('fruit.dragon_fruit', 24, 1000, 2000),
  ('fruit.dragon_fruit', 25, 1000, 2000),
  ('fruit.dragon_fruit', 26, 1300, 2600),
  ('fruit.dragon_fruit', 27, 1300, 2600),
  ('fruit.dragon_fruit', 28, 1300, 2600),
  ('fruit.dragon_fruit', 29, 1300, 2600),
  ('fruit.dragon_fruit', 30, 1300, 2600),
  ('fruit.dragon_fruit', 31, 1300, 2600),
  ('fruit.dragon_fruit', 32, 1300, 2600),
  ('fruit.dragon_fruit', 33, 1300, 2600),
  ('fruit.dragon_fruit', 34, 1300, 2600),
  ('fruit.dragon_fruit', 35, 1300, 2600),
  ('fruit.dragon_fruit', 36, 1300, 2600),
  ('fruit.dragon_fruit', 37, 1300, 2600),
  ('fruit.dragon_fruit', 38, 1300, 2600),
  ('fruit.dragon_fruit', 39, 1300, 2600),
  ('fruit.dragon_fruit', 40, 1300, 2600),
  ('fruit.dragon_fruit', 41, 1500, 3000),
  ('fruit.dragon_fruit', 42, 1500, 3000),
  ('fruit.dragon_fruit', 43, 1500, 3000),
  ('fruit.dragon_fruit', 44, 1500, 3000),
  ('fruit.dragon_fruit', 45, 1500, 3000),
  ('fruit.dragon_fruit', 46, 1500, 3000),
  ('fruit.dragon_fruit', 47, 1500, 3000),
  ('fruit.dragon_fruit', 48, 1500, 3000),
  ('fruit.dragon_fruit', 49, 1500, 3000),
  ('fruit.dragon_fruit', 50, 1500, 3000),
  ('fruit.dragon_fruit', 51, 1500, 3000),
  ('fruit.dragon_fruit', 52, 1500, 3000),
  ('fruit.dragon_fruit', 53, 1500, 3000),
  ('fruit.dragon_fruit', 54, 1500, 3000),
  ('fruit.dragon_fruit', 55, 1500, 3000),
  ('fruit.dragon_fruit', 56, 1800, 3600),
  ('fruit.dragon_fruit', 57, 1800, 3600),
  ('fruit.dragon_fruit', 58, 1800, 3600),
  ('fruit.dragon_fruit', 59, 1800, 3600),
  ('fruit.dragon_fruit', 60, 1800, 3600),
  ('fruit.dragon_fruit', 61, 1800, 3600),
  ('fruit.dragon_fruit', 62, 1800, 3600),
  ('fruit.dragon_fruit', 63, 1800, 3600),
  ('fruit.dragon_fruit', 64, 1800, 3600),
  ('fruit.dragon_fruit', 65, 1800, 3600),
  ('fruit.dragon_fruit', 66, 1800, 3600),
  ('fruit.dragon_fruit', 67, 1800, 3600),
  ('fruit.dragon_fruit', 68, 1800, 3600),
  ('fruit.dragon_fruit', 69, 1800, 3600),
  ('fruit.dragon_fruit', 70, 1800, 3600),
  ('fruit.dragon_fruit', 71, 1800, 3600),
  ('fruit.dragon_fruit', 72, 1800, 3600),
  ('fruit.dragon_fruit', 73, 1800, 3600),
  ('fruit.dragon_fruit', 74, 1800, 3600),
  ('fruit.dragon_fruit', 75, 1800, 3600),
  ('fruit.dragon_fruit', 76, 1800, 3600),
  ('fruit.dragon_fruit', 77, 1800, 3600),
  ('fruit.dragon_fruit', 78, 1800, 3600),
  ('fruit.dragon_fruit', 79, 1800, 3600),
  ('fruit.dragon_fruit', 80, 1800, 3600),
  ('fruit.dragon_fruit', 81, 1800, 3600),
  ('fruit.dragon_fruit', 82, 1800, 3600),
  ('fruit.dragon_fruit', 83, 1800, 3600),
  ('fruit.dragon_fruit', 84, 1800, 3600),
  ('fruit.dragon_fruit', 85, 1800, 3600),
  ('fruit.dragon_fruit', 86, 1800, 3600),
  ('fruit.dragon_fruit', 87, 1800, 3600),
  ('fruit.dragon_fruit', 88, 1800, 3600),
  ('fruit.dragon_fruit', 89, 1800, 3600),
  ('fruit.dragon_fruit', 90, 1800, 3600),
  ('fruit.dragon_fruit', 91, 1800, 3600),
  ('fruit.dragon_fruit', 92, 1800, 3600),
  ('fruit.dragon_fruit', 93, 1800, 3600),
  ('fruit.dragon_fruit', 94, 1800, 3600),
  ('fruit.dragon_fruit', 95, 1800, 3600),
  ('fruit.dragon_fruit', 96, 1800, 3600),
  ('fruit.dragon_fruit', 97, 1800, 3600),
  ('fruit.dragon_fruit', 98, 1800, 3600),
  ('fruit.dragon_fruit', 99, 1800, 3600),
  ('fruit.dragon_fruit', 100, 1800, 3600),
  ('flower.moon_cake_blossom', 1, 130, 130),
  ('flower.moon_cake_blossom', 2, 130, 130),
  ('flower.moon_cake_blossom', 3, 130, 130),
  ('flower.moon_cake_blossom', 4, 130, 130),
  ('flower.moon_cake_blossom', 5, 130, 130),
  ('flower.moon_cake_blossom', 6, 130, 130),
  ('flower.moon_cake_blossom', 7, 130, 130),
  ('flower.moon_cake_blossom', 8, 130, 130),
  ('flower.moon_cake_blossom', 9, 130, 130),
  ('flower.moon_cake_blossom', 10, 130, 130),
  ('flower.moon_cake_blossom', 11, 130, 130),
  ('flower.moon_cake_blossom', 12, 130, 130),
  ('flower.moon_cake_blossom', 13, 130, 130),
  ('flower.moon_cake_blossom', 14, 130, 130),
  ('flower.moon_cake_blossom', 15, 130, 130),
  ('flower.moon_cake_blossom', 16, 130, 130),
  ('flower.moon_cake_blossom', 17, 130, 130),
  ('flower.moon_cake_blossom', 18, 130, 130),
  ('flower.moon_cake_blossom', 19, 130, 130),
  ('flower.moon_cake_blossom', 20, 170, 170),
  ('flower.moon_cake_blossom', 21, 170, 170),
  ('flower.moon_cake_blossom', 22, 170, 170),
  ('flower.moon_cake_blossom', 23, 170, 170),
  ('flower.moon_cake_blossom', 24, 170, 170),
  ('flower.moon_cake_blossom', 25, 170, 170),
  ('flower.moon_cake_blossom', 26, 170, 170),
  ('flower.moon_cake_blossom', 27, 170, 170),
  ('flower.moon_cake_blossom', 28, 170, 170),
  ('flower.moon_cake_blossom', 29, 170, 170),
  ('flower.moon_cake_blossom', 30, 170, 170),
  ('flower.moon_cake_blossom', 31, 170, 170),
  ('flower.moon_cake_blossom', 32, 170, 170),
  ('flower.moon_cake_blossom', 33, 170, 170),
  ('flower.moon_cake_blossom', 34, 170, 170),
  ('flower.moon_cake_blossom', 35, 210, 210),
  ('flower.moon_cake_blossom', 36, 210, 210),
  ('flower.moon_cake_blossom', 37, 210, 210),
  ('flower.moon_cake_blossom', 38, 210, 210),
  ('flower.moon_cake_blossom', 39, 210, 210),
  ('flower.moon_cake_blossom', 40, 210, 210),
  ('flower.moon_cake_blossom', 41, 210, 210),
  ('flower.moon_cake_blossom', 42, 210, 210),
  ('flower.moon_cake_blossom', 43, 210, 210),
  ('flower.moon_cake_blossom', 44, 210, 210),
  ('flower.moon_cake_blossom', 45, 210, 210),
  ('flower.moon_cake_blossom', 46, 210, 210),
  ('flower.moon_cake_blossom', 47, 210, 210),
  ('flower.moon_cake_blossom', 48, 250, 250),
  ('flower.moon_cake_blossom', 49, 250, 250),
  ('flower.moon_cake_blossom', 50, 250, 250),
  ('flower.moon_cake_blossom', 51, 250, 250),
  ('flower.moon_cake_blossom', 52, 250, 250),
  ('flower.moon_cake_blossom', 53, 250, 250),
  ('flower.moon_cake_blossom', 54, 250, 250),
  ('flower.moon_cake_blossom', 55, 250, 250),
  ('flower.moon_cake_blossom', 56, 250, 250),
  ('flower.moon_cake_blossom', 57, 250, 250),
  ('flower.moon_cake_blossom', 58, 250, 250),
  ('flower.moon_cake_blossom', 59, 250, 250),
  ('flower.moon_cake_blossom', 60, 250, 250),
  ('flower.moon_cake_blossom', 61, 250, 250),
  ('flower.moon_cake_blossom', 62, 250, 250),
  ('flower.moon_cake_blossom', 63, 250, 250),
  ('flower.moon_cake_blossom', 64, 290, 290),
  ('flower.moon_cake_blossom', 65, 290, 290),
  ('flower.moon_cake_blossom', 66, 290, 290),
  ('flower.moon_cake_blossom', 67, 290, 290),
  ('flower.moon_cake_blossom', 68, 290, 290),
  ('flower.moon_cake_blossom', 69, 290, 290),
  ('flower.moon_cake_blossom', 70, 290, 290),
  ('flower.moon_cake_blossom', 71, 290, 290),
  ('flower.moon_cake_blossom', 72, 290, 290),
  ('flower.moon_cake_blossom', 73, 290, 290),
  ('flower.moon_cake_blossom', 74, 290, 290),
  ('flower.moon_cake_blossom', 75, 290, 290),
  ('flower.moon_cake_blossom', 76, 290, 290),
  ('flower.moon_cake_blossom', 77, 290, 290),
  ('flower.moon_cake_blossom', 78, 290, 290),
  ('flower.moon_cake_blossom', 79, 290, 290),
  ('flower.moon_cake_blossom', 80, 290, 290),
  ('flower.moon_cake_blossom', 81, 290, 290),
  ('flower.moon_cake_blossom', 82, 290, 290),
  ('flower.moon_cake_blossom', 83, 290, 290),
  ('flower.moon_cake_blossom', 84, 290, 290),
  ('flower.moon_cake_blossom', 85, 290, 290),
  ('flower.moon_cake_blossom', 86, 290, 290),
  ('flower.moon_cake_blossom', 87, 290, 290),
  ('flower.moon_cake_blossom', 88, 290, 290),
  ('flower.moon_cake_blossom', 89, 290, 290),
  ('flower.moon_cake_blossom', 90, 290, 290),
  ('flower.moon_cake_blossom', 91, 290, 290),
  ('flower.moon_cake_blossom', 92, 290, 290),
  ('flower.moon_cake_blossom', 93, 290, 290),
  ('flower.moon_cake_blossom', 94, 290, 290),
  ('flower.moon_cake_blossom', 95, 290, 290),
  ('flower.moon_cake_blossom', 96, 290, 290),
  ('flower.moon_cake_blossom', 97, 290, 290),
  ('flower.moon_cake_blossom', 98, 290, 290),
  ('flower.moon_cake_blossom', 99, 290, 290),
  ('flower.moon_cake_blossom', 100, 290, 290)
on conflict (crop, level) do update set sell = excluded.sell, seed = excluded.seed;
insert into farm_field_deco_kinds (id, spot, style, name, level, price, sort, event) values
  ('arch_moongate', 'arch', 4, 'Red moon gate', 5, 1000000000000, 14, 'lunar')
on conflict (id) do update set spot = excluded.spot, style = excluded.style, name = excluded.name, level = excluded.level, price = excluded.price, sort = excluded.sort, event = excluded.event;
-- (end of the numbers model's rows for update 78)

-- (what the premium side unlocked for you, for good: its plants and coats)
create table if not exists farm_event_unlocks (
  owner uuid not null references profiles (id) on delete cascade,
  item text not null,
  at timestamptz not null,
  primary key (owner, item)
);
alter table farm_event_unlocks enable row level security;
revoke all on farm_event_unlocks from authenticated, anon;
-- (a coat on an animal: one you put on, and take off again; never a new animal)
alter table farm_animals add column if not exists coat text references farm_coats (id);

-- ----- Helpers: a premium reward had already (its plant or coat unlocked, its field style or decoration had, its thing
-- earned); a step still waiting for you (free or premium, reached and unclaimed) -----
create or replace function farm_event_premium_had(me uuid, p farm_event_premium_steps) returns boolean
language sql stable security definer set search_path = public as $$
  select case p.what
    when 'crop' then exists (select 1 from farm_event_unlocks u where u.owner = me and u.item = p.item)
    when 'coat' then exists (select 1 from farm_event_unlocks u where u.owner = me and u.item = p.item)
    when 'field' then exists (select 1 from farm_field_decos d where d.owner = me and d.deco = p.item)
    when 'deco' then exists (select 1 from farm_decorations d where d.owner = me and d.decoration = p.item)
    when 'thing' then exists (select 1 from earned x where x.user_id = me and x.item = p.item)
    else false end
$$;
revoke execute on function farm_event_premium_had(uuid, farm_event_premium_steps) from public, anon, authenticated;
-- (a step's premium side that waits for what you haven't yet: a paddock decoration before the paddock (the stage review:
-- never a Claim, a dot or an 'ended' that can't be claimed))
create or replace function farm_event_premium_blocked(me uuid, k text, st integer) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from farm_event_premium_steps p where p.kind = k and p.step = st and p.what = 'deco'
    and (select f.paddock from farm_farms f where f.owner = me) is null and not farm_event_premium_had(me, p))
$$;
revoke execute on function farm_event_premium_blocked(uuid, text, integer) from public, anon, authenticated;
create or replace function farm_event_waiting(me uuid, x farm_events) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from farm_event_steps s where s.kind = x.kind
      and s.lanterns <= coalesce((select t.n from farm_totals t where t.owner = me and t.what = 'event:' || x.id), 0)
      and (not exists (select 1 from farm_claims c where c.owner = me and c.what = 'event:' || x.id || ':' || s.step)
        or (exists (select 1 from farm_claims c where c.owner = me and c.what = 'event_premium:' || x.id)
          and exists (select 1 from farm_event_premium_steps p where p.kind = x.kind and p.step = s.step)
          and not exists (select 1 from farm_claims c where c.owner = me and c.what = 'event:' || x.id || ':' || s.step || ':p')
          and not farm_event_premium_blocked(me, x.kind, s.step))))
$$;
revoke execute on function farm_event_waiting(uuid, farm_events) from public, anon, authenticated;

-- ----- The page's part: a copy of 76's farm_event_json, the premium side in it -----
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
      and farm_event_waiting(me, x) -- (update 78: a premium reward waiting too)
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
      and exists (select 1 from earned x where x.user_id = me and x.item = w.item)), '[]'),
    -- (update 78: the premium side: bought this event; its steps claimed; what you have of it already; ready for
    -- players (every row there); how many you'd get new; the plants and coats unlocked for good)
    'premium', exists (select 1 from farm_claims c where c.owner = me and c.what = 'event_premium:' || e.id),
    'premium_claimed', coalesce((select jsonb_agg(distinct p.step) from farm_event_premium_steps p where p.kind = e.kind
      and exists (select 1 from farm_claims c where c.owner = me and c.what = 'event:' || e.id || ':' || p.step || ':p')), '[]'),
    'premium_had', coalesce((select jsonb_agg(p.item order by p.sort) from farm_event_premium_steps p where p.kind = e.kind and farm_event_premium_had(me, p)), '[]'),
    'premium_ready', (select count(*) from farm_event_premium_steps p where p.kind = e.kind) >= 6 or exists (select 1 from farm_testers t where t.user_id = me),
    'premium_new', (select count(*) from farm_event_premium_steps p where p.kind = e.kind and not farm_event_premium_had(me, p)),
    'premium_waiting', coalesce((select jsonb_agg(distinct p.step) from farm_event_premium_steps p where p.kind = e.kind and farm_event_premium_blocked(me, e.kind, p.step)), '[]'),
    'unlocked', coalesce((select jsonb_agg(u.item order by u.item) from farm_event_unlocks u where u.owner = me), '[]'));
end $$;
revoke execute on function farm_event_json(uuid) from public, anon, authenticated;

-- ----- The premium side bought: 300 earned gems, once an event, while it's on, from its level; not with all six; for
-- players once every row's there (the testers may try it first) -----
create or replace function farm_event_premium_buy(event_id text, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  a jsonb;
  e farm_events;
  fresh integer;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  e := farm_event_current(me, null);
  if e.id is null or e.id <> event_id then raise exception 'The premium side comes with its event.'; end if;
  if f.level < e.level then raise exception '% opens at level %.', e.name, e.level; end if;
  if exists (select 1 from farm_claims c where c.owner = me and c.what = 'event_premium:' || e.id) then raise exception 'You have the premium side already.'; end if;
  if (select count(*) from farm_event_premium_steps p where p.kind = e.kind) < 6
    and not exists (select 1 from farm_testers t where t.user_id = me) then
    raise exception 'The premium side isn''t ready yet: it comes before its event.';
  end if;
  fresh := (select count(*) from farm_event_premium_steps p where p.kind = e.kind and not farm_event_premium_had(me, p));
  if fresh = 0 then raise exception 'You have every premium thing already.'; end if;
  -- (gems are earned only today: once they can be bought, the ledger keeps them apart and this takes earned ones only)
  perform farm_pay(me, 'gems', -300, e.name || ': the premium side', req);
  perform farm_count(me, 'buy_gems', 1, farm_day()); -- (counted as gems spent, as fast fertiliser: never a task's 'buy')
  insert into farm_claims (owner, what, at) values (me, 'event_premium:' || e.id, farm_now());
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('premium_bought', jsonb_build_object('event', e.id, 'new', fresh)));
end $$;
revoke execute on function farm_event_premium_buy(text, text) from public, anon;
grant execute on function farm_event_premium_buy(text, text) to authenticated;

-- ----- A step's rewards claimed: a copy of 76's farm_event_claim, each side its own key -----
create or replace function farm_event_claim(event_id text, step integer, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  a jsonb;
  e farm_events;
  s farm_event_steps;
  p farm_event_premium_steps;
  earned_n bigint;
  got jsonb := '[]';
  crop text;
  premium boolean;
  had boolean;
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
  premium := exists (select 1 from farm_claims c where c.owner = me and c.what = 'event_premium:' || e.id);
  for s in select x.* from farm_event_steps x where x.kind = e.kind and (farm_event_claim.step is null or x.step = farm_event_claim.step) and x.lanterns <= earned_n order by x.step loop
    -- (the free side: its own key, once)
    insert into farm_claims (owner, what, at) values (me, 'event:' || e.id || ':' || s.step, farm_now()) on conflict do nothing;
    if found then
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
    end if;
    -- (update 78: the premium side, bought: the step's own key, apart from the free side's (bought after claiming it
    -- loses nothing); a reward that needs what you haven't yet (the paddock) waits, unclaimed, never failing the claim;
    -- one had already: claimed, said so)
    if premium and exists (select 1 from farm_event_premium_steps x where x.kind = e.kind and x.step = s.step)
      and not farm_event_premium_blocked(me, e.kind, s.step) then
      insert into farm_claims (owner, what, at) values (me, 'event:' || e.id || ':' || s.step || ':p', farm_now()) on conflict do nothing;
      if found then
        for p in select x.* from farm_event_premium_steps x where x.kind = e.kind and x.step = s.step order by x.sort loop
          had := farm_event_premium_had(me, p);
          if not had then
            if p.what in ('crop', 'coat') then insert into farm_event_unlocks (owner, item, at) values (me, p.item, farm_now()) on conflict do nothing;
            elsif p.what = 'field' then insert into farm_field_decos (owner, deco, at) values (me, p.item, farm_now()) on conflict do nothing;
            elsif p.what = 'deco' then insert into farm_decorations (owner, decoration, at) values (me, p.item, farm_now()) on conflict do nothing;
            elsif p.what = 'thing' then perform earn_item(me, p.item, 'farm_event_premium');
            end if;
          end if;
          got := got || jsonb_build_array(jsonb_build_object('step', s.step, 'premium', true, 'what', p.what, 'item', p.item, 'had', had));
        end loop;
      end if;
    end if;
  end loop;
  if jsonb_array_length(got) = 0 then raise exception 'Nothing to claim yet.'; end if;
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('claimed', got));
end $$;
revoke execute on function farm_event_claim(text, integer, text) from public, anon;
grant execute on function farm_event_claim(text, integer, text) to authenticated;

-- ----- A coat put on one of your animals (its kind's, unlocked), or taken off (coat null) -----
create or replace function farm_animal_coat(animal integer, coat text, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  a jsonb;
  an farm_animals;
  c farm_coats;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  select * into an from farm_animals x where x.owner = me and x.id = farm_animal_coat.animal;
  if not found then raise exception 'That isn''t one of your animals.'; end if;
  if farm_animal_coat.coat is not null then
    select * into c from farm_coats x where x.id = farm_animal_coat.coat;
    if not found then raise exception 'There''s no coat like that.'; end if;
    if c.animal <> an.kind then raise exception 'The % is for a %.', lower(c.name), c.animal; end if;
    if not exists (select 1 from farm_event_unlocks u where u.owner = me and u.item = c.id) then raise exception 'The % comes from the premium side''s steps.', lower(c.name); end if;
  end if;
  update farm_animals set coat = farm_animal_coat.coat where owner = me and id = farm_animal_coat.animal;
  return farm_answer(me, req, farm_json(me));
end $$;
revoke execute on function farm_animal_coat(integer, text, text) from public, anon;
grant execute on function farm_animal_coat(integer, text, text) to authenticated;

-- ----- Seeds: a copy of 76's farm_buy: a premium plant's only once unlocked -----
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
    -- (update 78: a premium plant's seeds once its premium step's unlocked it (for good))
    if c.premium and not exists (select 1 from farm_event_unlocks u where u.owner = me and u.item = c.id) then raise exception 'The % comes from the premium side''s steps.', lower(c.name); end if;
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

-- ----- The testers' tool: a copy of 76's, Reset giving the premium side's gems back -----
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
    -- (update 78: the premium side bought: its 300 gems back through the ledger, the buy gone; its things kept)
    delete from farm_claims c where c.owner = me and c.what = 'event_premium:' || e.id;
    if found then perform farm_pay(me, 'gems', 300, 'The premium side back (a tester''s reset)', req); end if;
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

-- ----- The achievements' counts: a copy of 73's farm_ach_have, a premium plant as its free twin -----
create or replace function farm_ach_have(me uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    -- (crops of half an hour or more harvested: the per-crop counts with the crop's growing time)
    'harvest30', coalesce((select sum(t.n) from farm_totals t join farm_crops c on c.id = substr(t.what, 6) where t.owner = me and t.what like 'kind:%' and c.grow >= 1800), 0),
    'tasks', (select count(*) from farm_claims c where c.owner = me and c.what like 'task:%'),
    'feed', coalesce((select t.n from farm_totals t where t.owner = me and t.what = 'feed'), 0),
    'kinds', (select count(*) from farm_totals t where t.owner = me and t.what ~ '^kind:(veg|fruit|flower)\.' and t.n > 0
      and not exists (select 1 from farm_crops c where c.id = substr(t.what, 6) and c.premium)), -- (update 78: a premium plant counts as its free twin: never a kind more)
    'plots', coalesce((select f.plots from farm_farms f where f.owner = me), 0),
    'soil', coalesce((select sum(p.tier) from farm_plots p where p.owner = me), 0),
    'level', coalesce((select f.level from farm_farms f where f.owner = me), 1),
    'special', (select count(*) from farm_challenges c where c.owner = me and c.done_at is not null),
    'lucky', coalesce((select sum(x.n) from farm_found x where x.owner = me and x.what in ('plump', 'glowing', 'bountiful', 'abundant')), 0),
    'rare', coalesce((select sum(x.n) from farm_found x where x.owner = me and x.what = 'rare'), 0),
    'collections', (select count(*) from farm_claims c where c.owner = me and c.what = any(array(select 'collection:' || k.n from farm_collections k))),
    'giant', coalesce((select sum(t.n) from farm_totals t join farm_crops c on c.id = substr(t.what, 6) where t.owner = me and t.what like 'kind:%' and c.special = 'giant'), 0),
    'collect', coalesce((select t.n from farm_totals t where t.owner = me and t.what = 'collect'), 0),
    'grass', coalesce((select sum(t.n) from farm_totals t where t.owner = me and t.what in ('kind:veg.grass', 'kind:veg.long_grass')), 0),
    'goods', (select count(*) from farm_totals t where t.owner = me and t.what like 'kind:goods.%' and t.n > 0),
    -- (the merchant's decorations, and its things for Build from any source: one a tester was given first still counts)
    'merchant', (select count(*) from farm_decorations d where d.owner = me)
      + (select count(*) from earned e where e.user_id = me and e.item in (select w.item from farm_ware_kinds w where w.kind = 'thing')),
    'trip_hours', coalesce((select t.n from farm_totals t where t.owner = me and t.what = 'trip_hours'), 0),
    'postcards', (select count(*) from farm_postcards_found x where x.owner = me),
    'souvenirs', (select count(*) from farm_souvenirs_found x where x.owner = me),
    'places', (select count(*) from farm_places p where exists (select 1 from farm_postcards q where q.place = p.id)
      and not exists (select 1 from farm_postcards q where q.place = p.id and not exists (select 1 from farm_postcards_found x where x.owner = me and x.card = q.id))),
    'help', coalesce((select t.n from farm_totals t where t.owner = me and t.what = 'help'), 0),
    'ranch_help', coalesce((select t.n from farm_totals t where t.owner = me and t.what = 'ranch_help'), 0),
    -- (different postcards received by swap: the one offering gets `take`, the one asked gets `give`; swapping the same
    -- two back and forth counts each once)
    'swaps', (select count(distinct case when w.to_id = me then w.give else w.take end) from farm_swaps w where w.state = 'swapped' and (w.from_id = me or w.to_id = me)),
    'together', coalesce((select t.n from farm_totals t where t.owner = me and t.what = 'together'), 0))
$$;
revoke execute on function farm_ach_have(uuid) from public, anon, authenticated;

-- ----- A seventh way to earn things: an event's premium side (decision 0012, amended by 0013) -----
alter table earned drop constraint if exists earned_source_check;
alter table earned add constraint earned_source_check check (source in ('farm_merchant', 'farm_testing', 'farm_gift', 'farm_trip', 'farm_achievement', 'farm_event', 'farm_event_premium')) not valid;
create or replace function earn_item(who uuid, item text, source text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if who is null or item is null or item !~ '^[a-z]+\.[a-zA-Z0-9_]{1,60}$' then raise exception 'That isn''t a thing to earn.'; end if;
  if source is null or source not in ('farm_merchant', 'farm_testing', 'farm_gift', 'farm_trip', 'farm_achievement', 'farm_event', 'farm_event_premium') then raise exception 'That isn''t a way to earn things.'; end if;
  insert into earned (user_id, item, source) values (who, earn_item.item, earn_item.source) on conflict do nothing;
end $$;
revoke execute on function earn_item(uuid, text, text) from public, anon, authenticated;

-- ----- The ranch as the page sees it: a copy of the latest farm_ranch_json, each animal's coat -----
create or replace function farm_ranch_json(owner_id uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select case when f.paddock is null then null else jsonb_build_object('paddock', f.paddock, 'trough', f.trough,
    'settled_at', extract(epoch from f.settled_at)::bigint, 'trough_out', case when f.trough_out is null then null else extract(epoch from f.trough_out)::bigint end,
    'room', 4 + 2 * f.paddock_room,
    -- (update 78: the coats unlocked for good (an event's premium side): to put on and take off)
    'coats', coalesce((select jsonb_agg(u.item order by u.item) from farm_event_unlocks u join farm_coats c on c.id = u.item where u.owner = f.owner), '[]'),
    'animals', coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'kind', a.kind, 'name', a.name, 'favourite', a.favourite,
      'grown_at', extract(epoch from a.grown_at)::bigint, 'place', a.place, 'progress', a.progress, 'goods', a.goods, 'look', a.look, 'coat', a.coat, -- (update 78: a coat put on it)
      -- (update 57: a waiting brush; who, only to the owner (a visitor never learns a third friend's name; blocked: "a
      -- friend"); the goods made after one)
      'brushed', a.brushed_by is not null,
      'brushed_by', case when a.brushed_by is null or auth.uid() is distinct from a.owner then null
        when is_blocked_between(a.owner, a.brushed_by) then 'A friend' else farm_name(a.brushed_by) end,
      'boosted', a.boosted,
      -- (stage 5c3: its cloud's times (whole seconds, as grown_at), its sender to the owner only ("A friend" when blocked),
      -- `mine` for its sender; a cloud since the last collect; a held animal's odd second)
      'mosquito_at', case when a.mosquito_at is null then null else floor(extract(epoch from a.mosquito_at))::bigint end,
      'mosquito_pulled', case when a.mosquito_pulled is null then null else floor(extract(epoch from a.mosquito_pulled))::bigint end,
      'mosquito_by', case when a.mosquito_by is null or auth.uid() is distinct from a.owner then null
        when is_blocked_between(a.owner, a.mosquito_by) then 'A friend' else farm_name(a.mosquito_by) end,
      'mosquito_mine', a.mosquito_by is not null and a.mosquito_by = auth.uid(),
      'clouded', a.clouded, 'half', a.half) order by a.favourite desc, a.id)
      from farm_animals a where a.owner = f.owner), '[]'),
    'decorations', coalesce((select jsonb_agg(d.decoration order by k.sort) from farm_decorations d join farm_decoration_kinds k on k.id = d.decoration where d.owner = f.owner), '[]'),
    'brushes', true) end -- (update 57: friends on the ranch are here)
  from farm_farms f where f.owner = owner_id
$$;
revoke execute on function farm_ranch_json(uuid) from public, anon, authenticated;

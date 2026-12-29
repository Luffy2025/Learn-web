-- Sunrise: the event stall's fixes (the full review of stages 7f and 7g; docs/design/GARDEN_FARM_PRD.md, "Final review:
-- stages 7f and 7g"). Seeds bought at an event's stall cost their tokens' worth in farm gold, so its end gives back no
-- more (they came back at the Shop's price: more gold than the tokens kept); an earlier year's lantern still yours to
-- claim free (its last step reached, not claimed) is never sold; another kind's line counts its steps waiting; an
-- event kind's money is never the farm's own. Supabase's GitHub link runs it when main gets it; by hand: after update
-- 87. Safe to run more than once.

-- (update 87 first; stopped before anything changes when it isn't there)
do $$
begin
  if not exists (select 1 from farm_event_premium_steps where kind = 'midautumn') then
    raise exception 'Run update 87 first (supabase/updates/update-87-mid-autumn-premium.sql), then this one.';
  end if;
end $$;

-- ----- An event kind's money: its own token, never gold, gems or acorns (its end turns it all into gold) -----
alter table farm_event_kinds drop constraint if exists farm_event_kinds_money_own;
alter table farm_event_kinds add constraint farm_event_kinds_money_own check (money ~ '^[a-z_]{1,30}$' and money not in ('gold', 'gems', 'acorns')) not valid;

-- ----- A year's thing still yours free: its last step reached, not claimed -----
create or replace function farm_event_thing_waiting(me uuid, y farm_events) returns boolean
language sql stable security definer set search_path = public as $$
  select y.thing is not null and exists (select 1 from farm_event_steps s where s.kind = y.kind
    and s.step = (select max(s2.step) from farm_event_steps s2 where s2.kind = y.kind)
    and s.lanterns <= coalesce((select t.n from farm_totals t where t.owner = me and t.what = 'event:' || y.id), 0)
    and not exists (select 1 from farm_claims c where c.owner = me and c.what = 'event:' || y.id || ':' || s.step))
$$;
revoke execute on function farm_event_thing_waiting(uuid, farm_events) from public, anon, authenticated;

-- ----- How many steps an event has waiting (farm_event_waiting's, counted) -----
create or replace function farm_event_waiting_n(me uuid, x farm_events) returns integer
language sql stable security definer set search_path = public as $$
  select count(*)::integer from farm_event_steps s where s.kind = x.kind
      and s.lanterns <= coalesce((select t.n from farm_totals t where t.owner = me and t.what = 'event:' || x.id), 0)
      and (not exists (select 1 from farm_claims c where c.owner = me and c.what = 'event:' || x.id || ':' || s.step)
        or (exists (select 1 from farm_claims c where c.owner = me and c.what = 'event_premium:' || x.id)
          and exists (select 1 from farm_event_premium_steps p where p.kind = x.kind and p.step = s.step)
          and not exists (select 1 from farm_claims c where c.owner = me and c.what = 'event:' || x.id || ':' || s.step || ':p')
          and not farm_event_premium_blocked(me, x.kind, s.step)))
$$;
revoke execute on function farm_event_waiting_n(uuid, farm_events) from public, anon, authenticated;

-- ----- The page's part: a copy of 86's farm_event_json, the stall's lanterns and the other line's count -----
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
      and not exists (select 1 from earned x where x.user_id = me and x.item = y.thing)
      and not farm_event_thing_waiting(me, y)), '[]'), -- (update 88: never one still yours to claim free)
    'first_day', coalesce((select o.first_day from farm_event_overrides o where o.owner = me and o.event = e.id), e.first_day),
    'last_day', farm_event_last(me, e), 'level', e.level, 'state', state, 'open', lvl >= e.level,
    'earned', coalesce((select t.n from farm_totals t where t.owner = me and t.what = 'event:' || e.id), 0),
    'held', coalesce((select w.balance from farm_wallet w where w.owner = me and w.money = coalesce((select k.money from farm_event_kinds k where k.kind = e.kind), 'red_lanterns')), 0),
    -- (update 85: its kind's token, in words; its premium side's price; another kind's step still to claim)
    'token_one', coalesce((select k.token_one from farm_event_kinds k where k.kind = e.kind), 'red lantern'),
    'token_many', coalesce((select k.token_many from farm_event_kinds k where k.kind = e.kind), 'red lanterns'),
    'premium_gems', coalesce((select k.premium_gems from farm_event_kinds k where k.kind = e.kind), 300),
    'waiting_other', case when ev_other.id is not null then jsonb_build_object('id', ev_other.id, 'name', ev_other.name, 'year', ev_other.year, 'waiting', farm_event_waiting_n(me, ev_other)) end,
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

-- =====================================================================
-- Mid-Autumn's premium side (update 87).
-- =====================================================================
-- ----- Its rows: the two plants and their prices, the coat, the paper moons, the caps, the six premium rows -----
-- (the numbers model's rows for update 87: node tools/farm-economy.mjs --sql87; don't edit by hand)
insert into farm_crops (id, name, kind, level, rhythm, label, grow, regrow, harvests, fruit, sell, seed, xp, stage, for_sale, sort, special, event, lanterns, premium) values
  ('fruit.moonlit_pomelo', 'Moonlit pomelo tree', 'fruit', 5, 'day', 'once a day', 75600, 0, 1, 20, 800, 1600, 72, '7', false, 707, 'event', 'midautumn', 4, true),
  ('flower.moon_palace_osmanthus', 'Moon palace osmanthus', 'flower', 5, 'h2', 'back in a couple of hours', 6300, 0, 1, 10, 130, 130, 5, '7', false, 708, 'event', 'midautumn', 1, true)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, level = excluded.level, rhythm = excluded.rhythm, label = excluded.label, grow = excluded.grow, regrow = excluded.regrow, harvests = excluded.harvests, fruit = excluded.fruit, sell = excluded.sell, seed = excluded.seed, xp = excluded.xp, stage = excluded.stage, for_sale = excluded.for_sale, sort = excluded.sort, special = excluded.special, event = excluded.event, lanterns = excluded.lanterns, premium = excluded.premium;
insert into farm_event_prices (crop, level, sell, seed) values
  ('fruit.moonlit_pomelo', 1, 800, 1600),
  ('fruit.moonlit_pomelo', 2, 800, 1600),
  ('fruit.moonlit_pomelo', 3, 800, 1600),
  ('fruit.moonlit_pomelo', 4, 800, 1600),
  ('fruit.moonlit_pomelo', 5, 800, 1600),
  ('fruit.moonlit_pomelo', 6, 800, 1600),
  ('fruit.moonlit_pomelo', 7, 800, 1600),
  ('fruit.moonlit_pomelo', 8, 800, 1600),
  ('fruit.moonlit_pomelo', 9, 800, 1600),
  ('fruit.moonlit_pomelo', 10, 800, 1600),
  ('fruit.moonlit_pomelo', 11, 1000, 2000),
  ('fruit.moonlit_pomelo', 12, 1000, 2000),
  ('fruit.moonlit_pomelo', 13, 1000, 2000),
  ('fruit.moonlit_pomelo', 14, 1000, 2000),
  ('fruit.moonlit_pomelo', 15, 1000, 2000),
  ('fruit.moonlit_pomelo', 16, 1000, 2000),
  ('fruit.moonlit_pomelo', 17, 1000, 2000),
  ('fruit.moonlit_pomelo', 18, 1000, 2000),
  ('fruit.moonlit_pomelo', 19, 1000, 2000),
  ('fruit.moonlit_pomelo', 20, 1000, 2000),
  ('fruit.moonlit_pomelo', 21, 1000, 2000),
  ('fruit.moonlit_pomelo', 22, 1000, 2000),
  ('fruit.moonlit_pomelo', 23, 1000, 2000),
  ('fruit.moonlit_pomelo', 24, 1000, 2000),
  ('fruit.moonlit_pomelo', 25, 1000, 2000),
  ('fruit.moonlit_pomelo', 26, 1300, 2600),
  ('fruit.moonlit_pomelo', 27, 1300, 2600),
  ('fruit.moonlit_pomelo', 28, 1300, 2600),
  ('fruit.moonlit_pomelo', 29, 1300, 2600),
  ('fruit.moonlit_pomelo', 30, 1300, 2600),
  ('fruit.moonlit_pomelo', 31, 1300, 2600),
  ('fruit.moonlit_pomelo', 32, 1300, 2600),
  ('fruit.moonlit_pomelo', 33, 1300, 2600),
  ('fruit.moonlit_pomelo', 34, 1300, 2600),
  ('fruit.moonlit_pomelo', 35, 1300, 2600),
  ('fruit.moonlit_pomelo', 36, 1300, 2600),
  ('fruit.moonlit_pomelo', 37, 1300, 2600),
  ('fruit.moonlit_pomelo', 38, 1300, 2600),
  ('fruit.moonlit_pomelo', 39, 1300, 2600),
  ('fruit.moonlit_pomelo', 40, 1300, 2600),
  ('fruit.moonlit_pomelo', 41, 1500, 3000),
  ('fruit.moonlit_pomelo', 42, 1500, 3000),
  ('fruit.moonlit_pomelo', 43, 1500, 3000),
  ('fruit.moonlit_pomelo', 44, 1500, 3000),
  ('fruit.moonlit_pomelo', 45, 1500, 3000),
  ('fruit.moonlit_pomelo', 46, 1500, 3000),
  ('fruit.moonlit_pomelo', 47, 1500, 3000),
  ('fruit.moonlit_pomelo', 48, 1500, 3000),
  ('fruit.moonlit_pomelo', 49, 1500, 3000),
  ('fruit.moonlit_pomelo', 50, 1500, 3000),
  ('fruit.moonlit_pomelo', 51, 1500, 3000),
  ('fruit.moonlit_pomelo', 52, 1500, 3000),
  ('fruit.moonlit_pomelo', 53, 1500, 3000),
  ('fruit.moonlit_pomelo', 54, 1500, 3000),
  ('fruit.moonlit_pomelo', 55, 1500, 3000),
  ('fruit.moonlit_pomelo', 56, 1800, 3600),
  ('fruit.moonlit_pomelo', 57, 1800, 3600),
  ('fruit.moonlit_pomelo', 58, 1800, 3600),
  ('fruit.moonlit_pomelo', 59, 1800, 3600),
  ('fruit.moonlit_pomelo', 60, 1800, 3600),
  ('fruit.moonlit_pomelo', 61, 1800, 3600),
  ('fruit.moonlit_pomelo', 62, 1800, 3600),
  ('fruit.moonlit_pomelo', 63, 1800, 3600),
  ('fruit.moonlit_pomelo', 64, 1800, 3600),
  ('fruit.moonlit_pomelo', 65, 1800, 3600),
  ('fruit.moonlit_pomelo', 66, 1800, 3600),
  ('fruit.moonlit_pomelo', 67, 1800, 3600),
  ('fruit.moonlit_pomelo', 68, 1800, 3600),
  ('fruit.moonlit_pomelo', 69, 1800, 3600),
  ('fruit.moonlit_pomelo', 70, 1800, 3600),
  ('fruit.moonlit_pomelo', 71, 2000, 4000),
  ('fruit.moonlit_pomelo', 72, 2000, 4000),
  ('fruit.moonlit_pomelo', 73, 2000, 4000),
  ('fruit.moonlit_pomelo', 74, 2000, 4000),
  ('fruit.moonlit_pomelo', 75, 2000, 4000),
  ('fruit.moonlit_pomelo', 76, 2000, 4000),
  ('fruit.moonlit_pomelo', 77, 2000, 4000),
  ('fruit.moonlit_pomelo', 78, 2000, 4000),
  ('fruit.moonlit_pomelo', 79, 2000, 4000),
  ('fruit.moonlit_pomelo', 80, 2000, 4000),
  ('fruit.moonlit_pomelo', 81, 2000, 4000),
  ('fruit.moonlit_pomelo', 82, 2000, 4000),
  ('fruit.moonlit_pomelo', 83, 2000, 4000),
  ('fruit.moonlit_pomelo', 84, 2000, 4000),
  ('fruit.moonlit_pomelo', 85, 2000, 4000),
  ('fruit.moonlit_pomelo', 86, 2200, 4400),
  ('fruit.moonlit_pomelo', 87, 2200, 4400),
  ('fruit.moonlit_pomelo', 88, 2200, 4400),
  ('fruit.moonlit_pomelo', 89, 2200, 4400),
  ('fruit.moonlit_pomelo', 90, 2200, 4400),
  ('fruit.moonlit_pomelo', 91, 2200, 4400),
  ('fruit.moonlit_pomelo', 92, 2200, 4400),
  ('fruit.moonlit_pomelo', 93, 2200, 4400),
  ('fruit.moonlit_pomelo', 94, 2200, 4400),
  ('fruit.moonlit_pomelo', 95, 2200, 4400),
  ('fruit.moonlit_pomelo', 96, 2200, 4400),
  ('fruit.moonlit_pomelo', 97, 2200, 4400),
  ('fruit.moonlit_pomelo', 98, 2200, 4400),
  ('fruit.moonlit_pomelo', 99, 2200, 4400),
  ('fruit.moonlit_pomelo', 100, 2200, 4400),
  ('flower.moon_palace_osmanthus', 1, 130, 130),
  ('flower.moon_palace_osmanthus', 2, 130, 130),
  ('flower.moon_palace_osmanthus', 3, 130, 130),
  ('flower.moon_palace_osmanthus', 4, 130, 130),
  ('flower.moon_palace_osmanthus', 5, 130, 130),
  ('flower.moon_palace_osmanthus', 6, 130, 130),
  ('flower.moon_palace_osmanthus', 7, 130, 130),
  ('flower.moon_palace_osmanthus', 8, 130, 130),
  ('flower.moon_palace_osmanthus', 9, 130, 130),
  ('flower.moon_palace_osmanthus', 10, 130, 130),
  ('flower.moon_palace_osmanthus', 11, 130, 130),
  ('flower.moon_palace_osmanthus', 12, 130, 130),
  ('flower.moon_palace_osmanthus', 13, 130, 130),
  ('flower.moon_palace_osmanthus', 14, 130, 130),
  ('flower.moon_palace_osmanthus', 15, 130, 130),
  ('flower.moon_palace_osmanthus', 16, 130, 130),
  ('flower.moon_palace_osmanthus', 17, 130, 130),
  ('flower.moon_palace_osmanthus', 18, 130, 130),
  ('flower.moon_palace_osmanthus', 19, 130, 130),
  ('flower.moon_palace_osmanthus', 20, 170, 170),
  ('flower.moon_palace_osmanthus', 21, 170, 170),
  ('flower.moon_palace_osmanthus', 22, 170, 170),
  ('flower.moon_palace_osmanthus', 23, 170, 170),
  ('flower.moon_palace_osmanthus', 24, 170, 170),
  ('flower.moon_palace_osmanthus', 25, 170, 170),
  ('flower.moon_palace_osmanthus', 26, 170, 170),
  ('flower.moon_palace_osmanthus', 27, 170, 170),
  ('flower.moon_palace_osmanthus', 28, 170, 170),
  ('flower.moon_palace_osmanthus', 29, 170, 170),
  ('flower.moon_palace_osmanthus', 30, 170, 170),
  ('flower.moon_palace_osmanthus', 31, 170, 170),
  ('flower.moon_palace_osmanthus', 32, 170, 170),
  ('flower.moon_palace_osmanthus', 33, 170, 170),
  ('flower.moon_palace_osmanthus', 34, 170, 170),
  ('flower.moon_palace_osmanthus', 35, 210, 210),
  ('flower.moon_palace_osmanthus', 36, 210, 210),
  ('flower.moon_palace_osmanthus', 37, 210, 210),
  ('flower.moon_palace_osmanthus', 38, 210, 210),
  ('flower.moon_palace_osmanthus', 39, 210, 210),
  ('flower.moon_palace_osmanthus', 40, 210, 210),
  ('flower.moon_palace_osmanthus', 41, 210, 210),
  ('flower.moon_palace_osmanthus', 42, 210, 210),
  ('flower.moon_palace_osmanthus', 43, 210, 210),
  ('flower.moon_palace_osmanthus', 44, 210, 210),
  ('flower.moon_palace_osmanthus', 45, 210, 210),
  ('flower.moon_palace_osmanthus', 46, 210, 210),
  ('flower.moon_palace_osmanthus', 47, 210, 210),
  ('flower.moon_palace_osmanthus', 48, 250, 250),
  ('flower.moon_palace_osmanthus', 49, 250, 250),
  ('flower.moon_palace_osmanthus', 50, 250, 250),
  ('flower.moon_palace_osmanthus', 51, 250, 250),
  ('flower.moon_palace_osmanthus', 52, 250, 250),
  ('flower.moon_palace_osmanthus', 53, 250, 250),
  ('flower.moon_palace_osmanthus', 54, 250, 250),
  ('flower.moon_palace_osmanthus', 55, 250, 250),
  ('flower.moon_palace_osmanthus', 56, 250, 250),
  ('flower.moon_palace_osmanthus', 57, 250, 250),
  ('flower.moon_palace_osmanthus', 58, 250, 250),
  ('flower.moon_palace_osmanthus', 59, 250, 250),
  ('flower.moon_palace_osmanthus', 60, 250, 250),
  ('flower.moon_palace_osmanthus', 61, 250, 250),
  ('flower.moon_palace_osmanthus', 62, 250, 250),
  ('flower.moon_palace_osmanthus', 63, 250, 250),
  ('flower.moon_palace_osmanthus', 64, 290, 290),
  ('flower.moon_palace_osmanthus', 65, 290, 290),
  ('flower.moon_palace_osmanthus', 66, 290, 290),
  ('flower.moon_palace_osmanthus', 67, 290, 290),
  ('flower.moon_palace_osmanthus', 68, 290, 290),
  ('flower.moon_palace_osmanthus', 69, 290, 290),
  ('flower.moon_palace_osmanthus', 70, 290, 290),
  ('flower.moon_palace_osmanthus', 71, 290, 290),
  ('flower.moon_palace_osmanthus', 72, 290, 290),
  ('flower.moon_palace_osmanthus', 73, 290, 290),
  ('flower.moon_palace_osmanthus', 74, 290, 290),
  ('flower.moon_palace_osmanthus', 75, 290, 290),
  ('flower.moon_palace_osmanthus', 76, 290, 290),
  ('flower.moon_palace_osmanthus', 77, 290, 290),
  ('flower.moon_palace_osmanthus', 78, 290, 290),
  ('flower.moon_palace_osmanthus', 79, 290, 290),
  ('flower.moon_palace_osmanthus', 80, 330, 330),
  ('flower.moon_palace_osmanthus', 81, 330, 330),
  ('flower.moon_palace_osmanthus', 82, 330, 330),
  ('flower.moon_palace_osmanthus', 83, 330, 330),
  ('flower.moon_palace_osmanthus', 84, 330, 330),
  ('flower.moon_palace_osmanthus', 85, 330, 330),
  ('flower.moon_palace_osmanthus', 86, 330, 330),
  ('flower.moon_palace_osmanthus', 87, 330, 330),
  ('flower.moon_palace_osmanthus', 88, 330, 330),
  ('flower.moon_palace_osmanthus', 89, 330, 330),
  ('flower.moon_palace_osmanthus', 90, 330, 330),
  ('flower.moon_palace_osmanthus', 91, 330, 330),
  ('flower.moon_palace_osmanthus', 92, 330, 330),
  ('flower.moon_palace_osmanthus', 93, 330, 330),
  ('flower.moon_palace_osmanthus', 94, 330, 330),
  ('flower.moon_palace_osmanthus', 95, 370, 370),
  ('flower.moon_palace_osmanthus', 96, 370, 370),
  ('flower.moon_palace_osmanthus', 97, 370, 370),
  ('flower.moon_palace_osmanthus', 98, 370, 370),
  ('flower.moon_palace_osmanthus', 99, 370, 370),
  ('flower.moon_palace_osmanthus', 100, 370, 370)
on conflict (crop, level) do update set sell = excluded.sell, seed = excluded.seed;
insert into farm_coats (id, animal, name, words) values
  ('moonlight_coat', 'alpaca', 'Moonlight coat', 'silver-blue fleece starred with white and silver hooves')
on conflict (id) do update set animal = excluded.animal, name = excluded.name, words = excluded.words;
insert into farm_decoration_kinds (id, name, one, level, acorns, good, goods, sort, event) values
  ('paper_moons', 'Paper moons', 'a string of paper moons', 5, 0, 'goods.egg', 1, 8, 'midautumn')
on conflict (id) do update set name = excluded.name, one = excluded.one, level = excluded.level, acorns = excluded.acorns, good = excluded.good, goods = excluded.goods, sort = excluded.sort, event = excluded.event;
insert into farm_field_deco_kinds (id, spot, style, name, level, price, sort, event) values
  ('caps_rabbit', 'caps', 4, 'Jade rabbit caps', 5, 1000000000000, 16, 'midautumn')
on conflict (id) do update set spot = excluded.spot, style = excluded.style, name = excluded.name, level = excluded.level, price = excluded.price, sort = excluded.sort, event = excluded.event;
insert into farm_event_premium_steps (kind, step, what, item, sort) values
  ('midautumn', 2, 'crop', 'fruit.moonlit_pomelo', 1),
  ('midautumn', 4, 'crop', 'flower.moon_palace_osmanthus', 2),
  ('midautumn', 6, 'field', 'caps_rabbit', 3),
  ('midautumn', 10, 'thing', 'garden.event_mortar_rabbit', 4),
  ('midautumn', 10, 'coat', 'moonlight_coat', 5),
  ('midautumn', 8, 'deco', 'paper_moons', 6)
on conflict (kind, step, item) do update set what = excluded.what, sort = excluded.sort;
-- (end of the numbers model's rows for update 87)

-- ----- The event on for you today: a copy of 76's farm_event_current, a tester's own first -----
create or replace function farm_event_current(me uuid, k text) returns farm_events
language sql stable security definer set search_path = public as $$
  select e.* from farm_events e
  where (k is null or e.kind = k)
    and (case when exists (select 1 from farm_event_overrides o where o.owner = me and o.event = e.id)
      then farm_day() between (select o.first_day from farm_event_overrides o where o.owner = me) and (select o.last_day from farm_event_overrides o where o.owner = me)
      else farm_day() between e.first_day and e.last_day end)
  -- (update 87: a tester's own event first (the stage review: trying Mid-Autumn while Lunar New Year's real days are on))
  order by (exists (select 1 from farm_event_overrides o where o.owner = me and o.event = e.id)) desc, e.sort limit 1
$$;
revoke execute on function farm_event_json(uuid) from public, anon, authenticated;

-- ----- The stall: a copy of 86's farm_event_buy, its seeds at their tokens' worth, a free lantern never sold -----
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
  sw bigint;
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
    -- (update 88: its year's last step reached and not claimed: it's yours free, never bought)
    if farm_event_thing_waiting(me, y) then raise exception 'It''s yours free: claim the last step of % %, after this event.', y.name, y.year; end if;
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
  elsif w.what = 'seeds' then
    perform farm_give(me, 'seed.' || w.item, w.n);
    -- (update 88: what they cost, in the gold their tokens are worth: the end gives back no more (they came back at the
    -- Shop's price, more than the tokens kept); the lowest paid for what's in the bag, as farm_buy's)
    sw := floor(w.lanterns::numeric * farm_event_token_gold(e.kind, f.level) / greatest(w.n, 1))::bigint;
    update farm_items set paid = case when count = w.n or paid is null then sw else least(paid, sw) end where owner = me and item = 'seed.' || w.item;
  end if;
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('bought', jsonb_build_object('ware', w.ware, 'name', w.name, 'crop', crop)));
end $$;
revoke execute on function farm_event_buy(text, text) from public, anon;
grant execute on function farm_event_buy(text, text) to authenticated;

-- =====================================================================
-- Mid-Autumn's premium side (update 87).
-- =====================================================================
-- ----- Its rows: the two plants and their prices, the coat, the paper moons, the caps, the six premium rows -----
-- (the numbers model's rows for update 87: node tools/farm-economy.mjs --sql87; don't edit by hand)
insert into farm_crops (id, name, kind, level, rhythm, label, grow, regrow, harvests, fruit, sell, seed, xp, stage, for_sale, sort, special, event, lanterns, premium) values
  ('fruit.moonlit_pomelo', 'Moonlit pomelo tree', 'fruit', 5, 'day', 'once a day', 75600, 0, 1, 20, 800, 1600, 72, '7', false, 707, 'event', 'midautumn', 4, true),
  ('flower.moon_palace_osmanthus', 'Moon palace osmanthus', 'flower', 5, 'h2', 'back in a couple of hours', 6300, 0, 1, 10, 130, 130, 5, '7', false, 708, 'event', 'midautumn', 1, true)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, level = excluded.level, rhythm = excluded.rhythm, label = excluded.label, grow = excluded.grow, regrow = excluded.regrow, harvests = excluded.harvests, fruit = excluded.fruit, sell = excluded.sell, seed = excluded.seed, xp = excluded.xp, stage = excluded.stage, for_sale = excluded.for_sale, sort = excluded.sort, special = excluded.special, event = excluded.event, lanterns = excluded.lanterns, premium = excluded.premium;
insert into farm_event_prices (crop, level, sell, seed) values
  ('fruit.moonlit_pomelo', 1, 800, 1600),
  ('fruit.moonlit_pomelo', 2, 800, 1600),
  ('fruit.moonlit_pomelo', 3, 800, 1600),
  ('fruit.moonlit_pomelo', 4, 800, 1600),
  ('fruit.moonlit_pomelo', 5, 800, 1600),
  ('fruit.moonlit_pomelo', 6, 800, 1600),
  ('fruit.moonlit_pomelo', 7, 800, 1600),
  ('fruit.moonlit_pomelo', 8, 800, 1600),
  ('fruit.moonlit_pomelo', 9, 800, 1600),
  ('fruit.moonlit_pomelo', 10, 800, 1600),
  ('fruit.moonlit_pomelo', 11, 1000, 2000),
  ('fruit.moonlit_pomelo', 12, 1000, 2000),
  ('fruit.moonlit_pomelo', 13, 1000, 2000),
  ('fruit.moonlit_pomelo', 14, 1000, 2000),
  ('fruit.moonlit_pomelo', 15, 1000, 2000),
  ('fruit.moonlit_pomelo', 16, 1000, 2000),
  ('fruit.moonlit_pomelo', 17, 1000, 2000),
  ('fruit.moonlit_pomelo', 18, 1000, 2000),
  ('fruit.moonlit_pomelo', 19, 1000, 2000),
  ('fruit.moonlit_pomelo', 20, 1000, 2000),
  ('fruit.moonlit_pomelo', 21, 1000, 2000),
  ('fruit.moonlit_pomelo', 22, 1000, 2000),
  ('fruit.moonlit_pomelo', 23, 1000, 2000),
  ('fruit.moonlit_pomelo', 24, 1000, 2000),
  ('fruit.moonlit_pomelo', 25, 1000, 2000),
  ('fruit.moonlit_pomelo', 26, 1300, 2600),
  ('fruit.moonlit_pomelo', 27, 1300, 2600),
  ('fruit.moonlit_pomelo', 28, 1300, 2600),
  ('fruit.moonlit_pomelo', 29, 1300, 2600),
  ('fruit.moonlit_pomelo', 30, 1300, 2600),
  ('fruit.moonlit_pomelo', 31, 1300, 2600),
  ('fruit.moonlit_pomelo', 32, 1300, 2600),
  ('fruit.moonlit_pomelo', 33, 1300, 2600),
  ('fruit.moonlit_pomelo', 34, 1300, 2600),
  ('fruit.moonlit_pomelo', 35, 1300, 2600),
  ('fruit.moonlit_pomelo', 36, 1300, 2600),
  ('fruit.moonlit_pomelo', 37, 1300, 2600),
  ('fruit.moonlit_pomelo', 38, 1300, 2600),
  ('fruit.moonlit_pomelo', 39, 1300, 2600),
  ('fruit.moonlit_pomelo', 40, 1300, 2600),
  ('fruit.moonlit_pomelo', 41, 1500, 3000),
  ('fruit.moonlit_pomelo', 42, 1500, 3000),
  ('fruit.moonlit_pomelo', 43, 1500, 3000),
  ('fruit.moonlit_pomelo', 44, 1500, 3000),
  ('fruit.moonlit_pomelo', 45, 1500, 3000),
  ('fruit.moonlit_pomelo', 46, 1500, 3000),
  ('fruit.moonlit_pomelo', 47, 1500, 3000),
  ('fruit.moonlit_pomelo', 48, 1500, 3000),
  ('fruit.moonlit_pomelo', 49, 1500, 3000),
  ('fruit.moonlit_pomelo', 50, 1500, 3000),
  ('fruit.moonlit_pomelo', 51, 1500, 3000),
  ('fruit.moonlit_pomelo', 52, 1500, 3000),
  ('fruit.moonlit_pomelo', 53, 1500, 3000),
  ('fruit.moonlit_pomelo', 54, 1500, 3000),
  ('fruit.moonlit_pomelo', 55, 1500, 3000),
  ('fruit.moonlit_pomelo', 56, 1800, 3600),
  ('fruit.moonlit_pomelo', 57, 1800, 3600),
  ('fruit.moonlit_pomelo', 58, 1800, 3600),
  ('fruit.moonlit_pomelo', 59, 1800, 3600),
  ('fruit.moonlit_pomelo', 60, 1800, 3600),
  ('fruit.moonlit_pomelo', 61, 1800, 3600),
  ('fruit.moonlit_pomelo', 62, 1800, 3600),
  ('fruit.moonlit_pomelo', 63, 1800, 3600),
  ('fruit.moonlit_pomelo', 64, 1800, 3600),
  ('fruit.moonlit_pomelo', 65, 1800, 3600),
  ('fruit.moonlit_pomelo', 66, 1800, 3600),
  ('fruit.moonlit_pomelo', 67, 1800, 3600),
  ('fruit.moonlit_pomelo', 68, 1800, 3600),
  ('fruit.moonlit_pomelo', 69, 1800, 3600),
  ('fruit.moonlit_pomelo', 70, 1800, 3600),
  ('fruit.moonlit_pomelo', 71, 2000, 4000),
  ('fruit.moonlit_pomelo', 72, 2000, 4000),
  ('fruit.moonlit_pomelo', 73, 2000, 4000),
  ('fruit.moonlit_pomelo', 74, 2000, 4000),
  ('fruit.moonlit_pomelo', 75, 2000, 4000),
  ('fruit.moonlit_pomelo', 76, 2000, 4000),
  ('fruit.moonlit_pomelo', 77, 2000, 4000),
  ('fruit.moonlit_pomelo', 78, 2000, 4000),
  ('fruit.moonlit_pomelo', 79, 2000, 4000),
  ('fruit.moonlit_pomelo', 80, 2000, 4000),
  ('fruit.moonlit_pomelo', 81, 2000, 4000),
  ('fruit.moonlit_pomelo', 82, 2000, 4000),
  ('fruit.moonlit_pomelo', 83, 2000, 4000),
  ('fruit.moonlit_pomelo', 84, 2000, 4000),
  ('fruit.moonlit_pomelo', 85, 2000, 4000),
  ('fruit.moonlit_pomelo', 86, 2200, 4400),
  ('fruit.moonlit_pomelo', 87, 2200, 4400),
  ('fruit.moonlit_pomelo', 88, 2200, 4400),
  ('fruit.moonlit_pomelo', 89, 2200, 4400),
  ('fruit.moonlit_pomelo', 90, 2200, 4400),
  ('fruit.moonlit_pomelo', 91, 2200, 4400),
  ('fruit.moonlit_pomelo', 92, 2200, 4400),
  ('fruit.moonlit_pomelo', 93, 2200, 4400),
  ('fruit.moonlit_pomelo', 94, 2200, 4400),
  ('fruit.moonlit_pomelo', 95, 2200, 4400),
  ('fruit.moonlit_pomelo', 96, 2200, 4400),
  ('fruit.moonlit_pomelo', 97, 2200, 4400),
  ('fruit.moonlit_pomelo', 98, 2200, 4400),
  ('fruit.moonlit_pomelo', 99, 2200, 4400),
  ('fruit.moonlit_pomelo', 100, 2200, 4400),
  ('flower.moon_palace_osmanthus', 1, 130, 130),
  ('flower.moon_palace_osmanthus', 2, 130, 130),
  ('flower.moon_palace_osmanthus', 3, 130, 130),
  ('flower.moon_palace_osmanthus', 4, 130, 130),
  ('flower.moon_palace_osmanthus', 5, 130, 130),
  ('flower.moon_palace_osmanthus', 6, 130, 130),
  ('flower.moon_palace_osmanthus', 7, 130, 130),
  ('flower.moon_palace_osmanthus', 8, 130, 130),
  ('flower.moon_palace_osmanthus', 9, 130, 130),
  ('flower.moon_palace_osmanthus', 10, 130, 130),
  ('flower.moon_palace_osmanthus', 11, 130, 130),
  ('flower.moon_palace_osmanthus', 12, 130, 130),
  ('flower.moon_palace_osmanthus', 13, 130, 130),
  ('flower.moon_palace_osmanthus', 14, 130, 130),
  ('flower.moon_palace_osmanthus', 15, 130, 130),
  ('flower.moon_palace_osmanthus', 16, 130, 130),
  ('flower.moon_palace_osmanthus', 17, 130, 130),
  ('flower.moon_palace_osmanthus', 18, 130, 130),
  ('flower.moon_palace_osmanthus', 19, 130, 130),
  ('flower.moon_palace_osmanthus', 20, 170, 170),
  ('flower.moon_palace_osmanthus', 21, 170, 170),
  ('flower.moon_palace_osmanthus', 22, 170, 170),
  ('flower.moon_palace_osmanthus', 23, 170, 170),
  ('flower.moon_palace_osmanthus', 24, 170, 170),
  ('flower.moon_palace_osmanthus', 25, 170, 170),
  ('flower.moon_palace_osmanthus', 26, 170, 170),
  ('flower.moon_palace_osmanthus', 27, 170, 170),
  ('flower.moon_palace_osmanthus', 28, 170, 170),
  ('flower.moon_palace_osmanthus', 29, 170, 170),
  ('flower.moon_palace_osmanthus', 30, 170, 170),
  ('flower.moon_palace_osmanthus', 31, 170, 170),
  ('flower.moon_palace_osmanthus', 32, 170, 170),
  ('flower.moon_palace_osmanthus', 33, 170, 170),
  ('flower.moon_palace_osmanthus', 34, 170, 170),
  ('flower.moon_palace_osmanthus', 35, 210, 210),
  ('flower.moon_palace_osmanthus', 36, 210, 210),
  ('flower.moon_palace_osmanthus', 37, 210, 210),
  ('flower.moon_palace_osmanthus', 38, 210, 210),
  ('flower.moon_palace_osmanthus', 39, 210, 210),
  ('flower.moon_palace_osmanthus', 40, 210, 210),
  ('flower.moon_palace_osmanthus', 41, 210, 210),
  ('flower.moon_palace_osmanthus', 42, 210, 210),
  ('flower.moon_palace_osmanthus', 43, 210, 210),
  ('flower.moon_palace_osmanthus', 44, 210, 210),
  ('flower.moon_palace_osmanthus', 45, 210, 210),
  ('flower.moon_palace_osmanthus', 46, 210, 210),
  ('flower.moon_palace_osmanthus', 47, 210, 210),
  ('flower.moon_palace_osmanthus', 48, 250, 250),
  ('flower.moon_palace_osmanthus', 49, 250, 250),
  ('flower.moon_palace_osmanthus', 50, 250, 250),
  ('flower.moon_palace_osmanthus', 51, 250, 250),
  ('flower.moon_palace_osmanthus', 52, 250, 250),
  ('flower.moon_palace_osmanthus', 53, 250, 250),
  ('flower.moon_palace_osmanthus', 54, 250, 250),
  ('flower.moon_palace_osmanthus', 55, 250, 250),
  ('flower.moon_palace_osmanthus', 56, 250, 250),
  ('flower.moon_palace_osmanthus', 57, 250, 250),
  ('flower.moon_palace_osmanthus', 58, 250, 250),
  ('flower.moon_palace_osmanthus', 59, 250, 250),
  ('flower.moon_palace_osmanthus', 60, 250, 250),
  ('flower.moon_palace_osmanthus', 61, 250, 250),
  ('flower.moon_palace_osmanthus', 62, 250, 250),
  ('flower.moon_palace_osmanthus', 63, 250, 250),
  ('flower.moon_palace_osmanthus', 64, 290, 290),
  ('flower.moon_palace_osmanthus', 65, 290, 290),
  ('flower.moon_palace_osmanthus', 66, 290, 290),
  ('flower.moon_palace_osmanthus', 67, 290, 290),
  ('flower.moon_palace_osmanthus', 68, 290, 290),
  ('flower.moon_palace_osmanthus', 69, 290, 290),
  ('flower.moon_palace_osmanthus', 70, 290, 290),
  ('flower.moon_palace_osmanthus', 71, 290, 290),
  ('flower.moon_palace_osmanthus', 72, 290, 290),
  ('flower.moon_palace_osmanthus', 73, 290, 290),
  ('flower.moon_palace_osmanthus', 74, 290, 290),
  ('flower.moon_palace_osmanthus', 75, 290, 290),
  ('flower.moon_palace_osmanthus', 76, 290, 290),
  ('flower.moon_palace_osmanthus', 77, 290, 290),
  ('flower.moon_palace_osmanthus', 78, 290, 290),
  ('flower.moon_palace_osmanthus', 79, 290, 290),
  ('flower.moon_palace_osmanthus', 80, 330, 330),
  ('flower.moon_palace_osmanthus', 81, 330, 330),
  ('flower.moon_palace_osmanthus', 82, 330, 330),
  ('flower.moon_palace_osmanthus', 83, 330, 330),
  ('flower.moon_palace_osmanthus', 84, 330, 330),
  ('flower.moon_palace_osmanthus', 85, 330, 330),
  ('flower.moon_palace_osmanthus', 86, 330, 330),
  ('flower.moon_palace_osmanthus', 87, 330, 330),
  ('flower.moon_palace_osmanthus', 88, 330, 330),
  ('flower.moon_palace_osmanthus', 89, 330, 330),
  ('flower.moon_palace_osmanthus', 90, 330, 330),
  ('flower.moon_palace_osmanthus', 91, 330, 330),
  ('flower.moon_palace_osmanthus', 92, 330, 330),
  ('flower.moon_palace_osmanthus', 93, 330, 330),
  ('flower.moon_palace_osmanthus', 94, 330, 330),
  ('flower.moon_palace_osmanthus', 95, 370, 370),
  ('flower.moon_palace_osmanthus', 96, 370, 370),
  ('flower.moon_palace_osmanthus', 97, 370, 370),
  ('flower.moon_palace_osmanthus', 98, 370, 370),
  ('flower.moon_palace_osmanthus', 99, 370, 370),
  ('flower.moon_palace_osmanthus', 100, 370, 370)
on conflict (crop, level) do update set sell = excluded.sell, seed = excluded.seed;
insert into farm_coats (id, animal, name, words) values
  ('moonlight_coat', 'alpaca', 'Moonlight coat', 'silver-blue fleece starred with white and silver hooves')
on conflict (id) do update set animal = excluded.animal, name = excluded.name, words = excluded.words;
insert into farm_decoration_kinds (id, name, one, level, acorns, good, goods, sort, event) values
  ('paper_moons', 'Paper moons', 'a string of paper moons', 5, 0, 'goods.egg', 1, 8, 'midautumn')
on conflict (id) do update set name = excluded.name, one = excluded.one, level = excluded.level, acorns = excluded.acorns, good = excluded.good, goods = excluded.goods, sort = excluded.sort, event = excluded.event;
insert into farm_field_deco_kinds (id, spot, style, name, level, price, sort, event) values
  ('caps_rabbit', 'caps', 4, 'Jade rabbit caps', 5, 1000000000000, 16, 'midautumn')
on conflict (id) do update set spot = excluded.spot, style = excluded.style, name = excluded.name, level = excluded.level, price = excluded.price, sort = excluded.sort, event = excluded.event;
insert into farm_event_premium_steps (kind, step, what, item, sort) values
  ('midautumn', 2, 'crop', 'fruit.moonlit_pomelo', 1),
  ('midautumn', 4, 'crop', 'flower.moon_palace_osmanthus', 2),
  ('midautumn', 6, 'field', 'caps_rabbit', 3),
  ('midautumn', 10, 'thing', 'garden.event_mortar_rabbit', 4),
  ('midautumn', 10, 'coat', 'moonlight_coat', 5),
  ('midautumn', 8, 'deco', 'paper_moons', 6)
on conflict (kind, step, item) do update set what = excluded.what, sort = excluded.sort;
-- (end of the numbers model's rows for update 87)

-- ----- The event on for you today: a copy of 76's farm_event_current, a tester's own first -----
create or replace function farm_event_current(me uuid, k text) returns farm_events
language sql stable security definer set search_path = public as $$
  select e.* from farm_events e
  where (k is null or e.kind = k)
    and (case when exists (select 1 from farm_event_overrides o where o.owner = me and o.event = e.id)
      then farm_day() between (select o.first_day from farm_event_overrides o where o.owner = me) and (select o.last_day from farm_event_overrides o where o.owner = me)
      else farm_day() between e.first_day and e.last_day end)
  -- (update 87: a tester's own event first (the stage review: trying Mid-Autumn while Lunar New Year's real days are on))
  order by (exists (select 1 from farm_event_overrides o where o.owner = me and o.event = e.id)) desc, e.sort limit 1
$$;
revoke execute on function farm_event_buy(text, text) from public, anon;
grant execute on function farm_event_buy(text, text) to authenticated;

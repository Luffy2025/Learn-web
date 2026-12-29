-- Sunrise: the year's animal (stage 7f; docs/design/GARDEN_FARM_PRD.md, "The contract: stage 7f"; the product owner,
-- 29 December 2026: a banner a year, its animal said in words, and a lantern for Build). Each Lunar New Year's row gets
-- its animal (the Chinese calendar's twelve, 2020 the rat: a check so it can't be wrong) and its lantern for Build
-- (garden.event_zodiac_<animal>); the event's answer says them, and which earlier years' lanterns you haven't; the last
-- step also gives the year's lantern, once (had already: said so, as the border); the stall sells an earlier year's
-- lantern you haven't, once each, for 150 red lanterns (the product owner's answer); a tester's Start it now takes a
-- year (farm_tester_event_year). Supabase's GitHub link runs it when main gets it; by hand: after update 82.
-- Safe to run more than once.

-- (update 82 first; stopped before anything changes when it isn't there)
do $$
begin
  if not exists (select 1 from pg_proc where proname = 'farm_start_over') then
    raise exception 'Run update 82 first (supabase/updates/update-82-admin-start-over.sql), then this one.';
  end if;
end $$;

-- ----- The calendar's animal and lantern: Lunar New Year's rows only, its year's animal (a check) -----
alter table farm_events add column if not exists animal text;
alter table farm_events add column if not exists thing text;
alter table farm_events drop constraint if exists farm_events_animal_check;
alter table farm_events drop constraint if exists farm_events_thing_check;
alter table farm_event_wares drop constraint if exists farm_event_wares_what_check;
alter table farm_event_wares add constraint farm_event_wares_what_check check (what in ('bags', 'acorns', 'rare', 'thing', 'seeds', 'zodiac')) not valid;
-- (the numbers model's rows for update 83: node tools/farm-economy.mjs --sql83; don't edit by hand)
update farm_events set animal = 'goat', thing = 'garden.event_zodiac_goat' where id = 'lunar_2027';
update farm_events set animal = 'monkey', thing = 'garden.event_zodiac_monkey' where id = 'lunar_2028';
update farm_events set animal = 'rooster', thing = 'garden.event_zodiac_rooster' where id = 'lunar_2029';
update farm_events set animal = 'dog', thing = 'garden.event_zodiac_dog' where id = 'lunar_2030';
update farm_events set animal = 'pig', thing = 'garden.event_zodiac_pig' where id = 'lunar_2031';
update farm_events set animal = 'rat', thing = 'garden.event_zodiac_rat' where id = 'lunar_2032';
update farm_events set animal = 'ox', thing = 'garden.event_zodiac_ox' where id = 'lunar_2033';
update farm_events set animal = 'tiger', thing = 'garden.event_zodiac_tiger' where id = 'lunar_2034';
update farm_events set animal = 'rabbit', thing = 'garden.event_zodiac_rabbit' where id = 'lunar_2035';
update farm_events set animal = 'dragon', thing = 'garden.event_zodiac_dragon' where id = 'lunar_2036';
insert into farm_event_wares (kind, ware, name, lanterns, what, n, item, once, sort) values
  ('lunar', 'zodiac', 'An earlier year''s lantern', 150, 'zodiac', 1, null, false, 6)
on conflict (kind, ware) do update set name = excluded.name, lanterns = excluded.lanterns, what = excluded.what, n = excluded.n, item = excluded.item, once = excluded.once, sort = excluded.sort;
-- (end of the numbers model's rows for update 83)
-- (each Lunar New Year row's animal and lantern filled in by the database itself, from its year, whenever a row's added
-- or changed: a later year's row gets its own, and none can be wrong; other kinds none)
create or replace function farm_events_animal() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.kind = 'lunar' then
    new.animal := (array['rat', 'ox', 'tiger', 'rabbit', 'dragon', 'snake', 'horse', 'goat', 'monkey', 'rooster', 'dog', 'pig'])[(((new.year - 2020) % 12) + 12) % 12 + 1];
    new.thing := 'garden.event_zodiac_' || new.animal;
  else
    new.animal := null;
    new.thing := null;
  end if;
  return new;
end $$;
revoke execute on function farm_events_animal() from public, anon, authenticated;
drop trigger if exists farm_events_animal on farm_events;
create trigger farm_events_animal before insert or update on farm_events for each row execute function farm_events_animal();
update farm_events set animal = animal; -- (every row's filled in now)

-- ----- The event's answer: a copy of 78's farm_event_json, the animal, the lantern and the earlier ones left -----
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
    -- (update 83: the year's animal and its lantern for Build (had or not); the earlier years' lanterns you haven't, for
    -- the stall, the newest first)
    'animal', e.animal, 'thing', e.thing,
    'thing_had', e.thing is not null and exists (select 1 from earned x where x.user_id = me and x.item = e.thing),
    'lanterns_left', coalesce((select jsonb_agg(jsonb_build_object('id', y.id, 'year', y.year, 'animal', y.animal, 'thing', y.thing) order by y.year desc)
      from farm_events y where y.kind = e.kind and y.year < e.year and y.thing is not null
      and not exists (select 1 from earned x where x.user_id = me and x.item = y.thing)), '[]'),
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

-- ----- A step's rewards claimed: a copy of 78's farm_event_claim, the last step's lantern too -----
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
  had_deco boolean;
  last_step integer;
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
  last_step := (select max(x.step) from farm_event_steps x where x.kind = e.kind);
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
      elsif s.what = 'deco' then
        had_deco := exists (select 1 from farm_field_decos d where d.owner = me and d.deco = s.item); -- (update 83: had already: said so)
        insert into farm_field_decos (owner, deco, at) values (me, s.item, farm_now()) on conflict do nothing;
      end if;
      got := got || jsonb_build_array(jsonb_build_object('step', s.step, 'what', s.what, 'n', s.n, 'item', s.item, 'crop', case when s.what = 'seeds' then crop end, 'had', case when s.what = 'deco' then had_deco end));
      -- (update 83: the last step also gives the year's lantern for Build, once: had already, said so)
      if s.step = last_step and e.thing is not null then
        had := exists (select 1 from earned x where x.user_id = me and x.item = e.thing);
        if not had then perform earn_item(me, e.thing, 'farm_event'); end if;
        got := got || jsonb_build_array(jsonb_build_object('step', s.step, 'what', 'thing', 'n', 1, 'item', e.thing, 'had', had));
      end if;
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

-- ----- The stall: a copy of 76's farm_event_buy, an earlier year's lantern too -----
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
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  e := farm_event_current(me, null);
  if e.id is null then raise exception 'The stall comes with its event.'; end if;
  if f.level < e.level then raise exception '% opens at level %.', e.name, e.level; end if;
  -- (update 83: an earlier year's lantern you haven't (its ware 'zodiac:<the event>'), once each, at the stall's price)
  if farm_event_buy.ware like 'zodiac:%' then
    select * into w from farm_event_wares x where x.kind = e.kind and x.ware = 'zodiac';
    select * into y from farm_events x where x.id = substr(farm_event_buy.ware, 8) and x.kind = e.kind and x.year < e.year and x.thing is not null;
    if w.ware is null or y.id is null then raise exception 'The stall hasn''t got that.'; end if;
    if exists (select 1 from earned x where x.user_id = me and x.item = y.thing) then raise exception 'You have it already.'; end if;
    perform farm_pay(me, 'red_lanterns', -w.lanterns, e.name || ': the ' || y.animal || ' lantern', req);
    perform earn_item(me, y.thing, 'farm_event');
    return farm_answer(me, req, farm_json(me) || jsonb_build_object('bought', jsonb_build_object('ware', farm_event_buy.ware, 'name', 'The ' || y.animal || ' lantern', 'crop', null)));
  end if;
  select * into w from farm_event_wares x where x.kind = e.kind and x.ware = farm_event_buy.ware and x.what <> 'zodiac';
  if not found then raise exception 'The stall hasn''t got that.'; end if;
  if w.once and exists (select 1 from earned x where x.user_id = me and x.item = w.item) then raise exception 'You have it already.'; end if;
  perform farm_pay(me, 'red_lanterns', -w.lanterns, e.name || ': ' || w.name, req);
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

-- ----- The testers' Start it now with a year picked: that year's event on your farm now (its own function, so
-- farm_tester_event stays as it is: Reset and End it now work on it as before) -----
create or replace function farm_tester_event_year(event_id text, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  a jsonb;
  e farm_events;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  if not exists (select 1 from farm_testers where user_id = me) then raise exception 'That''s for the farm''s testers only.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  select x.* into e from farm_events x where x.id = event_id;
  if e.id is null then raise exception 'That isn''t an event.'; end if;
  -- (as farm_tester_event's start: on your farm from today, for its days; its end pays again)
  insert into farm_event_overrides (owner, event, first_day, last_day) values (me, e.id, farm_day(), farm_day() + (e.last_day - e.first_day))
    on conflict (owner) do update set event = excluded.event, first_day = excluded.first_day, last_day = excluded.last_day;
  delete from farm_claims c where c.owner = me and c.what = 'event_end:' || e.id;
  return farm_answer(me, req, farm_json(me));
end $$;
revoke execute on function farm_tester_event_year(text, text) from public, anon;
grant execute on function farm_tester_event_year(text, text) to authenticated;

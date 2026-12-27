-- Sunrise: the farm's achievements (docs/design/GARDEN_FARM_PRD.md, "The contract: stage 7a")
--
-- 24 achievements of three stars, counted for life from what the server keeps (nothing a minute crop pumps): each star
-- 3, 5 or 10 gems and the level's daily-task gold × the star; three trophies for Build at 10, 30 and 48 stars claimed
-- (a fifth way to earn things: decision 0012). Two new counts kept by triggers (friends' animals helped, trips
-- together), each filled in once from the rows there now; 6c2's together index fixed (a deleted friend's rows apart).
-- Supabase's GitHub link runs it when main gets the stage's page; by hand: after update 72. Safe to run more than once.

-- (update 72 first; stopped before anything changes when it isn't there)
do $$
begin
  if not exists (select 1 from farm_crops where id = 'veg.ginger') then
    raise exception 'Run update 72 first (supabase/updates/update-72-farm-crops-5.sql), then this one.';
  end if;
end $$;

-- ----- The achievements: the numbers model's rows (read by signed-in players) -----
create table if not exists farm_achievements (
  n smallint primary key,
  grp text not null check (grp in ('fields', 'growing', 'luck', 'ranch', 'trips', 'friends')),
  name text not null check (char_length(name) between 1 and 40),
  what text not null check (what ~ '^[a-z_0-9]{1,20}$'),
  t1 integer not null check (t1 > 0),
  t2 integer not null,
  t3 integer not null,
  opens integer not null default 1 check (opens between 1 and 100),
  words text not null,
  sort integer not null default 0,
  check (t1 < t2 and t2 < t3)
);
alter table farm_achievements enable row level security;
drop policy if exists "the achievements" on farm_achievements;
create policy "the achievements" on farm_achievements for select to authenticated using (true);
revoke insert, update, delete, truncate, references, trigger on farm_achievements from authenticated, anon;
grant select on farm_achievements to authenticated;

-- (the numbers model's rows for update 73: node tools/farm-economy.mjs --sql73; don't edit by hand)
insert into farm_achievements (n, grp, name, what, t1, t2, t3, opens, words, sort) values
  (1, 'fields', 'Harvester', 'harvest30', 100, 1000, 10000, 1, 'crops of half an hour or more harvested', 1),
  (2, 'fields', 'Busy farmer', 'tasks', 20, 300, 1500, 1, 'daily tasks done', 2),
  (3, 'fields', 'Well fed', 'feed', 10, 100, 500, 1, 'bags of fertiliser used', 3),
  (4, 'fields', 'Many kinds', 'kinds', 10, 25, 45, 1, 'kinds of crop grown', 4),
  (5, 'growing', 'Landholder', 'plots', 12, 18, 24, 1, 'plots', 5),
  (6, 'growing', 'Good soil', 'soil', 5, 24, 96, 20, 'soil steps on your plots', 6),
  (7, 'growing', 'Farmer', 'level', 10, 30, 60, 1, 'your level', 7),
  (8, 'growing', 'Special plants', 'special', 1, 2, 5, 10, 'special plants'' challenges done', 8),
  (9, 'luck', 'Lucky', 'lucky', 10, 100, 1000, 1, 'lucky harvests (plump, glowing, bountiful, abundant)', 9),
  (10, 'luck', 'Rare grower', 'rare', 1, 10, 100, 1, 'rare crops harvested', 10),
  (11, 'luck', 'Collector', 'collections', 2, 6, 12, 1, 'collections finished', 11),
  (12, 'luck', 'Giant grower', 'giant', 1, 10, 60, 30, 'giant crops harvested', 12),
  (13, 'ranch', 'Rancher', 'collect', 200, 3000, 50000, 15, 'goods collected', 13),
  (14, 'ranch', 'Haymaker', 'grass', 10, 100, 1000, 15, 'grass and long grass harvested', 14),
  (15, 'ranch', 'Many goods', 'goods', 2, 4, 6, 15, 'kinds of goods collected', 15),
  (16, 'ranch', 'Merchant''s friend', 'merchant', 1, 6, 12, 15, 'the merchant''s decorations and things for Build you have', 16),
  (17, 'trips', 'Wanderer', 'trip_hours', 100, 1200, 7500, 10, 'hours your pet''s been away', 17),
  (18, 'trips', 'Postcard album', 'postcards', 8, 24, 40, 10, 'postcards found', 18),
  (19, 'trips', 'Souvenir shelf', 'souvenirs', 1, 12, 32, 10, 'souvenirs found', 19),
  (20, 'trips', 'Seen it all', 'places', 1, 4, 8, 10, 'places with every postcard found', 20),
  (21, 'friends', 'Helping hand', 'help', 20, 200, 1000, 1, 'weeds, bugs and dry patches fixed on friends'' crops', 21),
  (22, 'friends', 'Animal helper', 'ranch_help', 10, 100, 500, 1, 'times you helped friends'' animals (a brush, a cloud waved off, a grass given)', 22),
  (23, 'friends', 'Postcard swapper', 'swaps', 1, 10, 30, 10, 'postcards swapped with friends', 23),
  (24, 'friends', 'Travel buddies', 'together', 1, 10, 30, 10, 'trips together', 24)
on conflict (n) do update set grp = excluded.grp, name = excluded.name, what = excluded.what, t1 = excluded.t1, t2 = excluded.t2, t3 = excluded.t3, opens = excluded.opens, words = excluded.words, sort = excluded.sort;
create or replace function farm_ach_gems(star integer) returns integer language sql immutable as $$ select (array[3, 5, 10])[star] $$;
create or replace function farm_ach_trophies() returns table (item text, stars integer) language sql immutable as $$ values ('garden.trophy_bronze'::text, 10), ('garden.trophy_silver'::text, 30), ('garden.trophy_gold'::text, 48) $$;
-- (end of the numbers model's rows for update 73)

revoke execute on function farm_ach_gems(integer), farm_ach_trophies() from public, anon, authenticated;

-- (the 72 claims' keys: 'ach:<n>:<star>', looked up exactly, never by a pattern)
create or replace function farm_ach_keys() returns text[]
language sql stable set search_path = public as $$
  select coalesce(array(select 'ach:' || a.n || ':' || s from farm_achievements a cross join generate_series(1, 3) s), '{}')
$$;
revoke execute on function farm_ach_keys() from public, anon, authenticated;

-- ----- Two counts kept by triggers (no function copied: a trigger outlives later copies of the functions) -----
alter table farm_totals drop constraint if exists farm_totals_what_check;
alter table farm_totals add constraint farm_totals_what_check
  check (what ~ '^(plant|harvest|sell|tend|buy|exchange|feed|days|help|soil|feed_fast|buy_gems|collect|trough|animal|trip_hours|trip_quiet|trip_plain|trip_rare_hours|ranch_help|together|seeds:[a-z_]{1,30}|kind:(veg|fruit|flower)\.[a-z_]{1,30}|kind:goods\.[a-z_]{1,30})$') not valid;

-- (helping friends' animals: a friend's brush or a cloud waved off 1, a feeding its grass; for the friend who did it.
-- Straight to farm_totals: farm_count's day table has no such row)
create or replace function farm_log_counted() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.what = 'help' and new.kind in ('brush', 'wave', 'feed') and (new.kind <> 'feed' or new.n > 0) then
    insert into farm_totals (owner, what, n) values (new.who, 'ranch_help', case when new.kind = 'feed' then new.n else 1 end)
      on conflict (owner, what) do update set n = farm_totals.n + excluded.n;
  end if;
  return null;
end $$;
revoke execute on function farm_log_counted() from public, anon, authenticated;

-- (trips together: every landing puts a row for each of the two (the table keeps only the newest of a place and friend,
-- so it can't be counted): 1 for its owner)
create or replace function farm_together_counted() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into farm_totals (owner, what, n) values (new.owner, 'together', 1)
    on conflict (owner, what) do update set n = farm_totals.n + 1;
  return null;
end $$;
revoke execute on function farm_together_counted() from public, anon, authenticated;

-- (the two tables held still while their triggers start and the rows there now are counted in once: nothing put in
-- meanwhile is missed or counted twice; a count already there (a second run) is left as it is)
-- (in one block, as update 70's lock: a lock needs a transaction, and a block is always one)
do $$
begin
  lock table farm_log, farm_together_found in share row exclusive mode;
  drop trigger if exists farm_log_counted on farm_log;
  create trigger farm_log_counted after insert on farm_log for each row execute function farm_log_counted();
  drop trigger if exists farm_together_counted on farm_together_found;
  create trigger farm_together_counted after insert on farm_together_found for each row execute function farm_together_counted();
  insert into farm_totals (owner, what, n)
    select l.who, 'ranch_help', sum(case when l.kind = 'feed' then l.n else 1 end) from farm_log l
    where l.what = 'help' and l.kind in ('brush', 'wave', 'feed') and (l.kind <> 'feed' or l.n > 0) group by l.who
    on conflict (owner, what) do nothing;
  insert into farm_totals (owner, what, n)
    select g.owner, 'together', count(*) from farm_together_found g group by g.owner
    on conflict (owner, what) do nothing;
end $$;

-- (6c2's index: a deleted friend's rows apart (ordinary nulls), so two friends who went to the same place with you can
-- both delete their accounts)
drop index if exists farm_together_found_one;
create unique index if not exists farm_together_found_one on farm_together_found (owner, place, friend);

-- ----- A fifth way to earn things: achievements' trophies (decision 0012) -----
alter table earned drop constraint if exists earned_source_check;
alter table earned add constraint earned_source_check check (source in ('farm_merchant', 'farm_testing', 'farm_gift', 'farm_trip', 'farm_achievement')) not valid;
create or replace function earn_item(who uuid, item text, source text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if who is null or item is null or item !~ '^[a-z]+\.[a-zA-Z0-9_]{1,60}$' then raise exception 'That isn''t a thing to earn.'; end if;
  if source is null or source not in ('farm_merchant', 'farm_testing', 'farm_gift', 'farm_trip', 'farm_achievement') then raise exception 'That isn''t a way to earn things.'; end if;
  insert into earned (user_id, item, source) values (who, earn_item.item, earn_item.source) on conflict do nothing;
end $$;
revoke execute on function earn_item(uuid, text, text) from public, anon, authenticated;

-- ----- What each achievement counts (all read by owner; nothing from the page) -----
create or replace function farm_ach_have(me uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    -- (crops of half an hour or more harvested: the per-crop counts with the crop's growing time)
    'harvest30', coalesce((select sum(t.n) from farm_totals t join farm_crops c on c.id = substr(t.what, 6) where t.owner = me and t.what like 'kind:%' and c.grow >= 1800), 0),
    'tasks', (select count(*) from farm_claims c where c.owner = me and c.what like 'task:%'),
    'feed', coalesce((select t.n from farm_totals t where t.owner = me and t.what = 'feed'), 0),
    'kinds', (select count(*) from farm_totals t where t.owner = me and t.what ~ '^kind:(veg|fruit|flower)\.' and t.n > 0),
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

-- (the page's part: the counts, the stars claimed of each, the trophies you have)
create or replace function farm_ach_json(me uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('have', farm_ach_have(me),
    'stars', coalesce((select jsonb_object_agg(x.n, x.s) from (select split_part(c.what, ':', 2) as n, max(split_part(c.what, ':', 3)::integer) as s
      from farm_claims c where c.owner = me and c.what = any(farm_ach_keys()) group by 1) x), '{}'),
    'trophies', coalesce((select jsonb_agg(e.item order by e.item) from earned e where e.user_id = me and e.item in (select t.item from farm_ach_trophies() t)), '[]'))
$$;
revoke execute on function farm_ach_json(uuid) from public, anon, authenticated;

-- ----- The farm as the page sees it: a copy of 63's farm_json, the achievements in it -----
create or replace function farm_json(me uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  f farm_farms;
  at timestamptz := farm_now();
  today date := farm_day();
  days date[];
  t farm_main_tasks;
begin
  select * into f from farm_farms where owner = me;
  select array_agg(d::date order by d) into days from generate_series(greatest(f.made_day, today - 6), today, interval '1 day') d;
  select * into t from farm_main_tasks where n = f.main;
  return jsonb_build_object(
    'now', at, 'day', today,
    'farm', jsonb_build_object('level', f.level, 'xp', f.xp, 'plots', f.plots, 'main', f.main, 'made_day', f.made_day,
      'room', floor(farm_room(f) * 100) / 100, 'room_day', (select room from farm_levels where level = f.level)),
    'wallet', coalesce((select jsonb_object_agg(money, balance) from farm_wallet where owner = me), '{}'),
    'items', coalesce((select jsonb_object_agg(item, count) from farm_items where owner = me and count > 0), '{}'),
    'plots', coalesce((select jsonb_agg(farm_plot_json(p, at) order by p.plot) from farm_plots p where p.owner = me), '[]'),
    'gifts', coalesce((select jsonb_agg(jsonb_build_object('day', d, 'gift', farm_gift_of(d)) order by d) from unnest(days) d
      where not exists (select 1 from farm_claims c where c.owner = me and c.what = 'gift:' || to_char(d, 'YYYY-MM-DD'))), '[]'),
    'tasks', coalesce((select jsonb_agg(jsonb_build_object('day', d, 'n', k.n, 'what', k.what, 'target', k.target,
      'done', farm_done_since(me, k.what, d)) order by d, k.n) from unnest(days) d, farm_tasks_of(d) k
      where not exists (select 1 from farm_claims c where c.owner = me and c.what = 'task:' || to_char(d, 'YYYY-MM-DD') || ':' || k.n)), '[]'),
    'main', case when t.n is null then null else to_jsonb(t) || jsonb_build_object('done', farm_main_progress(me, t)) end,
    'settings', farm_settings_json(me),
    'dogs', coalesce((select jsonb_agg(d.dog order by d.dog) from farm_dogs d where d.owner = me), '[]'),
    'guarded', farm_dog_guards(me),
    'dog_food', (select dog_food from farm_levels where level = f.level),
    'tricks_open', farm_any_real_friend(me), -- (stage L: the Shop's Tricks part opens with a real friend)
    'picked', coalesce((select jsonb_object_agg(q.plot, q.picked) from farm_plots q where q.owner = me and q.picked > 0), '{}'),
    'invited_by', farm_invited_by(me),
    'welcome', farm_welcome_waiting(me),
    -- (stage 4c: the rare seed gifts waiting (each gems day's, 4 weeks; none from before update 44), their crop at your level)
    'rare_gifts', coalesce((select jsonb_agg(jsonb_build_object('day', d::date, 'crop', farm_rare_crop(d::date, f.level), 'bean', f.level >= 40) order by d)
      from generate_series(greatest(f.made_day, coalesce(f.rare_from, f.made_day), today - 27), today, interval '1 day') d
      where farm_gift_of(d::date) = 'gems' and not exists (select 1 from farm_claims c where c.owner = me and c.what = 'rare:' || to_char(d, 'YYYY-MM-DD'))), '[]'),
    'counts', coalesce((select jsonb_object_agg(day, w) from (select day, jsonb_object_agg(what, n) w from farm_counts
      where owner = me and day >= today - 6 group by day) x), '{}'),
    -- (stage S: each special plant's challenge and how far along; the plant of the day at your level)
    'special', farm_special_json(me), 'plant_of_day', farm_plant_of_day(today, f.level),
    'ranch', farm_ranch_json(me), -- (update 49)
    -- (update 51: the travelling merchant (once you have the paddock); each kind's goods since its last giant)
    'merchant', farm_merchant_json(me),
    'giant_since', coalesce((select jsonb_object_agg(g.kind, g.since) from farm_giant_counts g where g.owner = me), '{}'),
    'trip', farm_trip_json(me), -- (update 63: your pet's trip)
    'achievements', farm_ach_json(me)); -- (update 73: the counts and the stars claimed)
end $$;
revoke execute on function farm_json(uuid) from public, anon, authenticated;

-- ----- Claiming an achievement: every star reached and not yet claimed, each paid and recorded; a trophy when the
-- stars claimed reach its number -----
create or replace function farm_ach_claim(n integer, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  a jsonb;
  r farm_achievements;
  have numeric;
  lv farm_levels;
  k integer;
  got integer[] := '{}';
  gems integer := 0;
  gold bigint := 0;
  why text;
  stars integer;
  t record;
  given text[] := '{}';
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  select * into r from farm_achievements x where x.n = farm_ach_claim.n;
  if not found then raise exception 'That isn''t an achievement.'; end if;
  if f.level < r.opens then raise exception 'That opens at level %.', r.opens; end if;
  have := coalesce((farm_ach_have(me) ->> r.what)::numeric, 0);
  select * into lv from farm_levels l where l.level = f.level;
  for k in 1 .. 3 loop
    continue when have < (array[r.t1, r.t2, r.t3])[k];
    continue when exists (select 1 from farm_claims c where c.owner = me and c.what = 'ach:' || r.n || ':' || k);
    insert into farm_claims (owner, what, at) values (me, 'ach:' || r.n || ':' || k, farm_now());
    why := 'Achievement: ' || r.name || ' ' || repeat('★', k);
    perform farm_pay(me, 'gems', farm_ach_gems(k), why, req);
    perform farm_pay(me, 'gold', lv.task_gold * k, why, req);
    got := got || k;
    gems := gems + farm_ach_gems(k);
    gold := gold + lv.task_gold * k;
  end loop;
  if coalesce(array_length(got, 1), 0) = 0 then raise exception 'Nothing to claim yet.'; end if;
  -- (the trophies: by the stars claimed in all)
  stars := (select count(*) from farm_claims c where c.owner = me and c.what = any(farm_ach_keys()));
  for t in select * from farm_ach_trophies() loop
    continue when stars < t.stars or exists (select 1 from earned e where e.user_id = me and e.item = t.item);
    perform earn_item(me, t.item, 'farm_achievement');
    given := given || t.item;
  end loop;
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('claimed', jsonb_build_object('n', r.n, 'name', r.name,
    'stars', to_jsonb(got), 'gems', gems, 'gold', gold), 'trophies_given', to_jsonb(given)));
end $$;
revoke execute on function farm_ach_claim(integer, text) from public, anon;
grant execute on function farm_ach_claim(integer, text) to authenticated;

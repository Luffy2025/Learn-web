-- Sunrise: the farm's field decorations (docs/design/GARDEN_FARM_PRD.md, "The contract: stage 7b", 7b1)
--
-- Decorations at fixed spots round the field (a path, an arch, caps on the corner posts, a flower border), each spot's
-- styles bought once with farm gold, in any order once their level's reached, kept for good; you choose which each spot
-- shows, or none. 7b1: each spot's first style. Friends see what's shown. Supabase's GitHub link runs it when main gets
-- the stage's page; by hand: after update 73. Safe to run more than once.

-- (update 73 first; stopped before anything changes when it isn't there)
do $$
begin
  if not exists (select 1 from pg_proc where proname = 'farm_ach_claim') then
    raise exception 'Run update 73 first (supabase/updates/update-73-farm-achievements.sql), then this one.';
  end if;
end $$;

-- ----- The field's decorations: the numbers model's rows (read by signed-in players) -----
create table if not exists farm_field_deco_kinds (
  id text primary key check (id ~ '^[a-z_]{1,40}$'),
  spot text not null check (spot in ('path', 'arch', 'caps', 'border')),
  style smallint not null check (style between 1 and 3),
  name text not null check (char_length(name) between 1 and 60),
  level integer not null check (level between 1 and 100),
  price bigint not null check (price > 0),
  sort integer not null default 0,
  unique (spot, style)
);
alter table farm_field_deco_kinds enable row level security;
drop policy if exists "the field's decorations" on farm_field_deco_kinds;
create policy "the field's decorations" on farm_field_deco_kinds for select to authenticated using (true);
revoke insert, update, delete, truncate, references, trigger on farm_field_deco_kinds from authenticated, anon;
grant select on farm_field_deco_kinds to authenticated;

-- (the numbers model's rows for update 74: node tools/farm-economy.mjs --sql74; don't edit by hand)
insert into farm_field_deco_kinds (id, spot, style, name, level, price, sort) values
  ('path_gravel', 'path', 1, 'Gravel path', 15, 2000000, 1),
  ('arch_wood', 'arch', 1, 'Wooden arch', 18, 2500000, 2),
  ('caps_acorn', 'caps', 1, 'Carved acorn caps', 20, 3000000, 3),
  ('border_marigold', 'border', 1, 'Marigold border', 22, 3500000, 4)
on conflict (id) do update set spot = excluded.spot, style = excluded.style, name = excluded.name, level = excluded.level, price = excluded.price, sort = excluded.sort;
-- (end of the numbers model's rows for update 74)

-- (the ones you have: bought once, kept for good; gone with your account)
create table if not exists farm_field_decos (
  owner uuid not null references profiles (id) on delete cascade,
  deco text not null references farm_field_deco_kinds (id),
  at timestamptz not null,
  primary key (owner, deco)
);
alter table farm_field_decos enable row level security;
revoke all on farm_field_decos from authenticated, anon;
-- (the one each spot shows: spot -> its style's id; a spot not in it shows nothing)
alter table farm_farms add column if not exists field_shown jsonb not null default '{}';

-- (the page's part: the ones you have, the ones shown)
create or replace function farm_field_json(me uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'have', coalesce((select jsonb_agg(d.deco order by k.sort) from farm_field_decos d join farm_field_deco_kinds k on k.id = d.deco where d.owner = me), '[]'),
    'shown', coalesce((select f.field_shown from farm_farms f where f.owner = me), '{}'))
$$;
revoke execute on function farm_field_json(uuid) from public, anon, authenticated;

-- ----- The farm as the page sees it: a copy of 73's farm_json, the field's decorations in it -----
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
    'achievements', farm_ach_json(me), -- (update 73: the counts and the stars claimed)
    'field_decos', farm_field_json(me)); -- (update 74: the field's decorations you have and the ones shown)
end $$;
revoke execute on function farm_json(uuid) from public, anon, authenticated;

-- ----- A friend's farm as you see it: a copy of 60's farm_visit_json, their field's decorations shown in it -----
create or replace function farm_visit_json(me uuid, them uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  f farm_farms;
  s farm_settings := farm_settings_of(them);
  at timestamptz := farm_now();
  today date := farm_day();
  open_ boolean;
begin
  select * into f from farm_farms where owner = them;
  open_ := farm_real_friends(me, them);
  return jsonb_build_object(
    'now', at, 'day', today,
    'friend', jsonb_build_object('id', them, 'name', farm_name(them), 'level', f.level, 'plots', f.plots,
      'home', (select w.id from worlds w where w.owner = them order by w.created_at, w.id limit 1),
      'guarded', farm_dog_guards(them), 'tricks_ok', farm_tricks_ok(me, them)),
    'plots', coalesce((select jsonb_agg(farm_plot_json(p, at) || case when p.crop is null then '{}'::jsonb else jsonb_build_object('pick',
        jsonb_build_object('can', open_ and farm_plot_pickable(me, p, at),
          'mine', exists (select 1 from farm_picks k where k.owner = p.owner and k.plot = p.plot and k.started = p.started and k.friend = me and k.n > 0),
          'spotted', exists (select 1 from farm_picks k where k.owner = p.owner and k.plot = p.plot and k.started = p.started and k.friend = me and k.n = 0),
          'guarded', farm_guarded(p, (select c from farm_crops c where c.id = p.crop), at))) end || farm_gift_json(me, p) order by p.plot) from farm_plots p where p.owner = them), '[]'),
    'thanked', exists (select 1 from farm_friend_day where owner = me and friend = them and day = today and what = 'thanks'),
    'real', farm_real_friends(me, them),
    'ranch', farm_ranch_json(them), -- (update 49: their animals to see and pet; never settled by a visit)
    -- (update 57: the animals you've brushed there today, and your shares toward a good of your own)
    'ranch_me', jsonb_build_object(
      'brushed', coalesce((select jsonb_agg(b.animal order by b.animal) from farm_brushes b where b.owner = them and b.who = me and b.day = today), '[]'),
      'shares', coalesce((select jsonb_object_agg(x.what, x.n) from farm_shares x where x.helper = me), '{}')),
    'field_decos', jsonb_build_object('shown', coalesce(f.field_shown, '{}'))); -- (update 74: their field's decorations shown)
end $$;
revoke execute on function farm_visit_json(uuid, uuid) from public, anon, authenticated;

-- ----- Buying one: your level, farm gold through the ledger, once; shown on its spot at once -----
create or replace function farm_field_deco_buy(deco text, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  a jsonb;
  k farm_field_deco_kinds;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  select * into k from farm_field_deco_kinds x where x.id = farm_field_deco_buy.deco;
  if not found then raise exception 'That isn''t a decoration for your field.'; end if;
  if f.level < k.level then raise exception 'The % comes at level %.', lower(k.name), k.level; end if;
  if exists (select 1 from farm_field_decos d where d.owner = me and d.deco = k.id) then raise exception 'You have the % already.', lower(k.name); end if;
  perform farm_pay(me, 'gold', -k.price, 'Decoration: ' || lower(k.name), req);
  insert into farm_field_decos (owner, deco, at) values (me, k.id, farm_now());
  update farm_farms set field_shown = field_shown || jsonb_build_object(k.spot, k.id) where owner = me;
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('bought', jsonb_build_object('id', k.id, 'name', k.name, 'price', k.price)));
end $$;
revoke execute on function farm_field_deco_buy(text, text) from public, anon;
grant execute on function farm_field_deco_buy(text, text) to authenticated;

-- ----- Choosing what a spot shows: one you have of that spot, or none -----
create or replace function farm_field_deco_show(spot text, deco text, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  a jsonb;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  if spot is null or spot not in ('path', 'arch', 'caps', 'border') then raise exception 'That isn''t a spot on your field.'; end if;
  if deco is null then
    update farm_farms set field_shown = field_shown - farm_field_deco_show.spot where owner = me;
  else
    if not exists (select 1 from farm_field_decos d join farm_field_deco_kinds k on k.id = d.deco where d.owner = me and d.deco = farm_field_deco_show.deco and k.spot = farm_field_deco_show.spot) then
      raise exception 'You haven''t got that decoration.';
    end if;
    update farm_farms set field_shown = field_shown || jsonb_build_object(farm_field_deco_show.spot, farm_field_deco_show.deco) where owner = me;
  end if;
  return farm_answer(me, req, farm_json(me));
end $$;
revoke execute on function farm_field_deco_show(text, text, text) from public, anon;
grant execute on function farm_field_deco_show(text, text, text) to authenticated;

-- Update 40: Sunrise World, the Farm: picking, tricks, guard dogs (docs/design/GARDEN_FARM_PRD.md,
-- "The contract: stage 3", part 3b)
--
-- Picking a friend's ripe crop (R21): only between real friends (friends a day, both farms played on a day), as soon as
-- it's ripe, once per crop for each friend, a tenth of it (at least 1), the
-- owner always keeping 70%; at most 40 picks a day, 12 from one farm, and the day's picked worth your level's. Tricks
-- (R22): a weed or bug on a real friend's young crop, at most 3 a crop, 3 a day on one farm, 10 a day in all; removing
-- one gives nobody XP. Picking and tricks are a game feature nobody turns off (the product owner). Guard dogs
-- (R23): the first from main task 21, the others for farm gold (never gems); fed, one has its chance to catch a picker,
-- who then gives the owner a tenth of the pick's worth. Every friend action checked here, each time (update 39's
-- checks). Run it after update 39. Safe to run more than once.

-- ----- The new numbers' places (update 38's tables) -----
alter table farm_levels add column if not exists pick_worth bigint not null default 0 check (pick_worth >= 0); -- (the day's picked worth at most, in farm gold)
alter table farm_levels add column if not exists dog_food bigint not null default 0 check (dog_food >= 0); -- (a day of dog food, in farm gold)
alter table farm_main_tasks add column if not exists dog smallint not null default 0 check (dog between 0 and 3); -- (a guard dog as its reward)
-- (a plot: which of its problems are friends' tricks (a bit by position, as `fixed`: removing one gives no XP), and how
-- much of its crop friends have picked (kept on the plot: a picker's account deleted gives nothing back))
alter table farm_plots add column if not exists tricks smallint not null default 0;
alter table farm_plots add column if not exists picked integer not null default 0 check (picked >= 0);
alter table farm_friend_day drop constraint if exists farm_friend_day_what_check;
alter table farm_friend_day add constraint farm_friend_day_what_check check (what in ('visit', 'help_xp', 'thanks', 'pick', 'pick_worth', 'trick'));

-- ----- Your farm's settings, your dogs, who picked what -----
create table if not exists farm_settings (
  owner uuid primary key references profiles (id) on delete cascade,
  dog smallint not null default 0 check (dog between 0 and 3), -- (the dog guarding: 0 none)
  food_until timestamptz -- (its food lasts till)
);
create table if not exists farm_dogs (
  owner uuid not null references profiles (id) on delete cascade,
  dog smallint not null check (dog between 1 and 3),
  got_at timestamptz not null,
  primary key (owner, dog)
);
-- (owner: whose farm; friend: who picked; keyed by the crop's start, so a new crop on the plot is picked afresh. n 0: the
-- dog caught them (it still counts as their pick of that crop))
create table if not exists farm_picks (
  owner uuid not null references profiles (id) on delete cascade,
  plot smallint not null check (plot between 0 and 23),
  started timestamptz not null,
  friend uuid not null references profiles (id) on delete cascade,
  n integer not null check (n >= 0),
  at timestamptz not null,
  primary key (owner, plot, started, friend)
);
alter table farm_settings enable row level security;
alter table farm_dogs enable row level security;
alter table farm_picks enable row level security;
revoke all on farm_settings, farm_dogs, farm_picks from authenticated, anon;

-- ----- The numbers (the numbers model's, stage 3b) -----
-- (the numbers model's rows for update 40: node tools/farm-economy.mjs --sql40; don't edit by hand)
update farm_levels set pick_worth = v.pick_worth, dog_food = v.dog_food from (values
  (1, 5200, 60),
  (2, 5200, 60),
  (3, 6000, 60),
  (4, 6000, 60),
  (5, 6900, 60),
  (6, 6900, 60),
  (7, 7800, 60),
  (8, 7800, 60),
  (9, 8600, 60),
  (10, 8600, 60),
  (11, 12000, 78),
  (12, 12000, 78),
  (13, 13000, 78),
  (14, 13000, 78),
  (15, 15000, 78),
  (16, 15000, 78),
  (17, 16000, 78),
  (18, 16000, 78),
  (19, 17000, 78),
  (20, 17000, 78),
  (21, 18000, 78),
  (22, 18000, 78),
  (23, 19000, 78),
  (24, 19000, 78),
  (25, 20000, 78),
  (26, 25000, 96),
  (27, 25000, 96),
  (28, 26000, 96),
  (29, 26000, 96),
  (30, 26000, 96),
  (31, 28000, 96),
  (32, 28000, 96),
  (33, 28000, 96),
  (34, 29000, 96),
  (35, 29000, 96),
  (36, 29000, 96),
  (37, 30000, 96),
  (38, 30000, 96),
  (39, 30000, 96),
  (40, 32000, 96),
  (41, 38000, 114),
  (42, 38000, 114),
  (43, 38000, 114),
  (44, 39000, 114),
  (45, 39000, 114),
  (46, 39000, 114),
  (47, 39000, 114),
  (48, 39000, 114),
  (49, 39000, 114),
  (50, 39000, 114),
  (51, 39000, 114),
  (52, 39000, 114),
  (53, 39000, 114),
  (54, 39000, 114),
  (55, 39000, 114),
  (56, 46000, 132),
  (57, 46000, 132),
  (58, 46000, 132),
  (59, 46000, 132),
  (60, 46000, 132),
  (61, 46000, 132),
  (62, 46000, 132),
  (63, 46000, 132),
  (64, 46000, 132),
  (65, 46000, 132),
  (66, 46000, 132),
  (67, 46000, 132),
  (68, 46000, 132),
  (69, 46000, 132),
  (70, 46000, 132),
  (71, 52000, 150),
  (72, 52000, 150),
  (73, 52000, 150),
  (74, 52000, 150),
  (75, 52000, 150),
  (76, 52000, 150),
  (77, 52000, 150),
  (78, 52000, 150),
  (79, 52000, 150),
  (80, 52000, 150),
  (81, 52000, 150),
  (82, 52000, 150),
  (83, 52000, 150),
  (84, 52000, 150),
  (85, 52000, 150),
  (86, 58000, 168),
  (87, 58000, 168),
  (88, 58000, 168),
  (89, 58000, 168),
  (90, 58000, 168),
  (91, 58000, 168),
  (92, 58000, 168),
  (93, 58000, 168),
  (94, 58000, 168),
  (95, 58000, 168),
  (96, 58000, 168),
  (97, 58000, 168),
  (98, 58000, 168),
  (99, 58000, 168),
  (100, 58000, 168)
) v (level, pick_worth, dog_food) where farm_levels.level = v.level;
insert into farm_main_tasks (n, words, what, target, gold, gems, seed, seeds, bags, dog) values
  (21, 'Have 15 plots', 'plots', 15, 0, 10, null, 0, 0, 1)
on conflict (n) do update set words = excluded.words, what = excluded.what, target = excluded.target, gold = excluded.gold, gems = excluded.gems, seed = excluded.seed, seeds = excluded.seeds, bags = excluded.bags, dog = excluded.dog;
-- (end of the numbers model's rows for update 40)

-- ----- Picking and tricks aren't settings (the product owner, 22 December 2026: "it is game feature no one can turn
-- it off"): every real friend may pick and play tricks; no rest switch, no "no more tricks from" list. A guard dog is
-- the farm's own defence; Sunrise's Block ends the friendship (and with it, picking and tricks) -----
drop trigger if exists farm_friendship_gone on friendships;
drop function if exists farm_friendship_gone();

-- ----- Helpers (not called by the page) -----
-- (the dog's chance, rolled here: the tests put their own in its place; nobody calls it from the page)
create or replace function farm_roll() returns double precision language sql volatile set search_path = public as $$ select random() $$;
revoke execute on function farm_roll() from public, anon, authenticated;

-- (a person's settings: the defaults if they've none)
create or replace function farm_settings_of(p uuid) returns farm_settings
language plpgsql stable security definer set search_path = public as $$
declare s farm_settings;
begin
  select * into s from farm_settings where owner = p;
  if not found then
    s.owner := p; s.dog := 0;
  end if;
  return s;
end $$;
revoke execute on function farm_settings_of(uuid) from public, anon, authenticated;

-- (real friends: friends a day (by farm_now()), both farms played on a day (the product owner, 22 December 2026))
create or replace function farm_real_friends(me uuid, them uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from friendships where status = 'accepted' and accepted_at <= farm_now() - interval '1 days'
      and ((requester = me and addressee = them) or (requester = them and addressee = me)))
    and coalesce((select n from farm_totals where owner = me and what = 'days'), 0) >= 1
    and coalesce((select n from farm_totals where owner = them and what = 'days'), 0) >= 1
$$;
revoke execute on function farm_real_friends(uuid, uuid) from public, anon, authenticated;

-- (a dog guards a farm now: one chosen, theirs, its food lasting)
create or replace function farm_dog_guards(p uuid) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare s farm_settings := farm_settings_of(p);
begin
  return s.dog > 0 and coalesce(s.food_until > farm_now(), false) and exists (select 1 from farm_dogs where owner = p and dog = s.dog);
end $$;
revoke execute on function farm_dog_guards(uuid) from public, anon, authenticated;

-- (you may play tricks on their farm: real friends)
create or replace function farm_tricks_ok(me uuid, them uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select farm_real_friends(me, them)
$$;
revoke execute on function farm_tricks_ok(uuid, uuid) from public, anon, authenticated;

-- (a ripe crop's fruit after care: as the harvest works it out)
create or replace function farm_base(p farm_plots, c farm_crops) returns integer
language plpgsql immutable set search_path = public as $$
declare
  n integer := 0;
  i integer;
begin
  for i in 1 .. coalesce(array_length(p.problems, 1), 0) loop
    if (p.fixed & (1 << (i - 1))) = 0 then n := n + 1; end if;
  end loop;
  return c.fruit - round(c.fruit * least(25, n * 5) / 100.0)::integer;
end $$;
revoke execute on function farm_base(farm_plots, farm_crops) from public, anon, authenticated;

-- (one pick: a tenth of the fruit after care, at least 1, while the owner keeps at least 70% (rounded up); 0: no more.
-- The numbers model's pickOf and grow.js's, the same)
create or replace function farm_pick_of(base integer, picked integer) returns integer
language sql immutable set search_path = public as $$
  select case when base - picked - greatest(1, base / 10) >= (7 * base + 9) / 10 then greatest(1, base / 10) else 0 end
$$;
revoke execute on function farm_pick_of(integer, integer) from public, anon, authenticated;

-- (picking as soon as a crop is ripe (the product owner, 22 December 2026: "As soon as it's ripe"; planned: its label's
-- time and a quarter): the pick time's function, from update 40's first version, gone)
drop function if exists farm_pick_secs(farm_crops);

-- (a plot of theirs you could pick now: a ripe crop, not picked by you, some left to pick, its worth within what you may
-- still pick today (worth_left); the day's counts are the caller's)
create or replace function farm_plot_pickable(me uuid, p farm_plots, at timestamptz, worth_left bigint) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare
  c farm_crops;
  n integer;
begin
  if p.crop is null then return false; end if;
  select * into c from farm_crops where id = p.crop;
  if farm_progress(p, c, at) < 1 then return false; end if;
  if exists (select 1 from farm_picks k where k.owner = p.owner and k.plot = p.plot and k.started = p.started and k.friend = me) then return false; end if;
  n := farm_pick_of(farm_base(p, c), p.picked);
  return n > 0 and n * c.sell <= worth_left;
end $$;
revoke execute on function farm_plot_pickable(uuid, farm_plots, timestamptz, bigint) from public, anon, authenticated;

-- (what you may still pick today, in farm gold: your level's cap less today's picks' worth)
create or replace function farm_worth_left(me uuid) returns bigint
language sql stable security definer set search_path = public as $$
  select greatest(0, coalesce((select l.pick_worth from farm_levels l join farm_farms f on f.level = l.level where f.owner = me), 0)
    - coalesce((select sum(x.n) from farm_friend_day x where x.owner = me and x.day = farm_day() and x.what = 'pick_worth'), 0))
$$;
revoke execute on function farm_worth_left(uuid) from public, anon, authenticated;

-- (your settings as the page sees them: your dog guarding, its food)
create or replace function farm_settings_json(me uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare s farm_settings := farm_settings_of(me);
begin
  return jsonb_build_object('dog', s.dog, 'food_until', s.food_until);
end $$;
revoke execute on function farm_settings_json(uuid) from public, anon, authenticated;

-- (a friend's farm as you see it (update 39's, and stage 3b's): their level and plots (only problems that have come),
-- whether a dog guards it now (not till when), whether you may play tricks there; per ripe plot, whether
-- you can pick it and from when; your day's picks left. Never who else picked, their lists or their dog's food)
create or replace function farm_visit_json(me uuid, them uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  f farm_farms;
  s farm_settings := farm_settings_of(them);
  at timestamptz := farm_now();
  today date := farm_day();
  open_ boolean;
  left_ bigint := farm_worth_left(me);
  picks_all integer := coalesce((select sum(x.n) from farm_friend_day x where x.owner = me and x.day = today and x.what = 'pick'), 0);
  picks_here integer := coalesce((select x.n from farm_friend_day x where x.owner = me and x.friend = them and x.day = today and x.what = 'pick'), 0);
begin
  select * into f from farm_farms where owner = them;
  open_ := farm_real_friends(me, them) and picks_all < 40 and picks_here < 12;
  return jsonb_build_object(
    'now', at, 'day', today,
    'friend', jsonb_build_object('id', them, 'name', farm_name(them), 'level', f.level, 'plots', f.plots,
      'home', (select w.id from worlds w where w.owner = them order by w.created_at, w.id limit 1),
      'guarded', farm_dog_guards(them), 'tricks_ok', farm_tricks_ok(me, them)),
    'plots', coalesce((select jsonb_agg(farm_plot_json(p, at) || case when p.crop is null then '{}'::jsonb else jsonb_build_object('pick',
        jsonb_build_object('can', open_ and farm_plot_pickable(me, p, at, left_))) end order by p.plot) from farm_plots p where p.owner = them), '[]'),
    'help_xp_left', greatest(0, 30 - coalesce((select sum(n) from farm_friend_day where owner = me and day = today and what = 'help_xp'), 0)),
    'thanked', exists (select 1 from farm_friend_day where owner = me and friend = them and day = today and what = 'thanks'),
    'real', farm_real_friends(me, them),
    'picks_left', greatest(0, least(40 - picks_all, 12 - picks_here)));
end $$;
revoke execute on function farm_visit_json(uuid, uuid) from public, anon, authenticated;

-- ----- What the page calls -----

-- Your friends who have a farm open to friends (update 39's, and: a sign when there's something you can pick now)
create or replace function farm_friends() returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  at timestamptz := farm_now();
  may_pick boolean;
  left_ bigint;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  if is_restricted(me) then raise exception 'You can''t visit friends'' farms right now.'; end if;
  may_pick := coalesce((select sum(x.n) from farm_friend_day x where x.owner = me and x.day = farm_day() and x.what = 'pick'), 0) < 40;
  left_ := farm_worth_left(me);
  return coalesce((select jsonb_agg(jsonb_build_object('id', x.owner, 'name', x.name, 'level', x.level, 'needs_help', x.needs, 'can_pick', x.can_pick)
      order by x.needs desc, lower(x.name))
    from (select f.owner, f.level, farm_name(f.owner) as name,
        exists (select 1 from farm_plots p where p.owner = f.owner and farm_needs_help(p, at)) as needs,
        may_pick and farm_real_friends(me, f.owner)
          and coalesce((select x2.n from farm_friend_day x2 where x2.owner = me and x2.friend = f.owner and x2.day = farm_day() and x2.what = 'pick'), 0) < 12
          and exists (select 1 from farm_plots p where p.owner = f.owner and farm_plot_pickable(me, p, at, left_)) as can_pick
      from friendships fr
      join farm_farms f on f.owner = case when fr.requester = me then fr.addressee else fr.requester end
      where fr.status = 'accepted' and (fr.requester = me or fr.addressee = me) and f.owner <> me
        and not is_blocked_between(me, f.owner) and farm_open_to_friends(f.owner)) x), '[]');
end $$;
revoke execute on function farm_friends() from public, anon;
grant execute on function farm_friends() to authenticated;

-- Help a friend (update 39's, and: fixing a friend's trick gives nobody XP)
create or replace function farm_help(friend_id uuid, plot_list integer[], req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  at timestamptz := farm_now();
  today date := farm_day();
  answered jsonb;
  p farm_plots;
  c farm_crops;
  prog double precision;
  pl integer;
  i integer;
  n integer;
  nt integer;
  fixed_all integer := 0;
  plain_all integer := 0; -- (fixed, not tricks: the XP and the count)
  xp_left integer;
  give integer := 0;
  done jsonb := '[]';
  skipped jsonb := '[]';
  reached jsonb;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  perform farm_friend_ok(me, friend_id);
  if not exists (select 1 from farm_farms where owner = me) then raise exception 'Open your own farm first.'; end if;
  -- (the locks, always in this order: your pace row (farm_pace_check), then both farms in one statement, the lower id
  -- first, then the plots: two friends acting on each other's farms at once never wait on each other forever)
  perform 1 from farm_farms where owner in (me, friend_id) order by owner for update;
  answered := farm_answered(me, req);
  if answered is not null then return answered; end if;
  if plot_list is null or cardinality(plot_list) = 0 or cardinality(plot_list) > 24 then raise exception 'Choose 1 to 24 plots.'; end if;
  xp_left := greatest(0, 30 - coalesce((select sum(x.n) from farm_friend_day x where x.owner = me and x.day = today and x.what = 'help_xp'), 0));
  for pl in select x from unnest(plot_list) with ordinality u(x, o) group by x order by min(o) loop
    select * into p from farm_plots where owner = friend_id and plot = pl for update;
    if not found or p.crop is null then
      skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nothing growing'));
      continue;
    end if;
    select * into c from farm_crops where id = p.crop;
    prog := farm_progress(p, c, at);
    if prog >= 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'ripe: its care is settled')); continue; end if;
    n := 0;
    nt := 0;
    for i in 1 .. coalesce(array_length(p.problems, 1), 0) loop
      if p.problems[i] <= prog + 1e-9 and (p.fixed & (1 << (i - 1))) = 0 then
        p.fixed := p.fixed | (1 << (i - 1));
        n := n + 1;
        if (p.tricks & (1 << (i - 1))) = 0 then nt := nt + 1; end if;
      end if;
    end loop;
    if n = 0 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nothing to tend')); continue; end if;
    update farm_plots set fixed = p.fixed where owner = friend_id and plot = pl;
    fixed_all := fixed_all + n;
    plain_all := plain_all + nt;
    done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'fixed', n));
  end loop;
  if fixed_all > 0 then
    give := least(plain_all, xp_left);
    perform farm_friend_count(me, friend_id, 'help_xp', give);
    perform farm_count(me, 'help', plain_all, today);
    insert into farm_log (owner, who, what, n, at) values (friend_id, me, 'help', fixed_all, at);
  end if;
  reached := farm_add_xp(me, give, req);
  return farm_answer(me, req, farm_visit_json(me, friend_id) || jsonb_build_object('done', done, 'skipped', skipped,
    'xp', give, 'levels', reached, 'me', jsonb_build_object('level', (select level from farm_farms where owner = me),
      'xp', (select xp from farm_farms where owner = me))));
end $$;
revoke execute on function farm_help(uuid, integer[], text) from public, anon;
grant execute on function farm_help(uuid, integer[], text) to authenticated;

-- Pick a friend's ripe crops (R21): real friends only (friends a day, both farms played on a day); as soon as it's ripe;
-- once per crop for each friend; a tenth of the fruit after
-- care (at least 1), the owner always keeping 70%; at most 40 picks a day, 12 from one farm, and the day's picked worth
-- your level's. The produce into your warehouse;
-- their log. A guard dog with food has its chance at each plot (rolled here): caught, the pick stays with them, still
-- counts as your pick (and toward the day's), and you give them a tenth of its worth (at most what you have). No XP.
create or replace function farm_pick(friend_id uuid, plot_list integer[], req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  at timestamptz := farm_now();
  today date := farm_day();
  answered jsonb;
  theirs farm_settings;
  p farm_plots;
  c farm_crops;
  pl integer;
  n integer;
  worth bigint;
  cap bigint;
  picks_all integer;
  picks_here integer;
  worth_all bigint;
  picks_now integer := 0;
  worth_now bigint := 0;
  chance double precision := 0;
  fine bigint;
  done jsonb := '[]';
  skipped jsonb := '[]';
  caught jsonb := '[]';
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  perform farm_friend_ok(me, friend_id);
  if not exists (select 1 from farm_farms where owner = me) then raise exception 'Open your own farm first.'; end if;
  perform 1 from farm_farms where owner in (me, friend_id) order by owner for update;
  answered := farm_answered(me, req);
  if answered is not null then return answered; end if;
  if plot_list is null or cardinality(plot_list) = 0 or cardinality(plot_list) > 24 then raise exception 'Choose 1 to 24 plots.'; end if;
  if not farm_real_friends(me, friend_id) then
    raise exception 'You can pick on a friend''s farm once you''ve been friends a day and you''ve both played your farms.';
  end if;
  theirs := farm_settings_of(friend_id);
  select l.pick_worth into cap from farm_levels l where l.level = (select level from farm_farms where owner = me);
  picks_all := coalesce((select sum(x.n) from farm_friend_day x where x.owner = me and x.day = today and x.what = 'pick'), 0);
  picks_here := coalesce((select x.n from farm_friend_day x where x.owner = me and x.friend = friend_id and x.day = today and x.what = 'pick'), 0);
  worth_all := coalesce((select sum(x.n) from farm_friend_day x where x.owner = me and x.day = today and x.what = 'pick_worth'), 0);
  if farm_dog_guards(friend_id) then chance := (array[0, 0.1, 0.3, 0.5])[theirs.dog + 1]; end if;
  for pl in select x from unnest(plot_list) with ordinality u(x, o) group by x order by min(o) loop
    select * into p from farm_plots where owner = friend_id and plot = pl for update;
    if not found or p.crop is null then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nothing growing')); continue; end if;
    select * into c from farm_crops where id = p.crop;
    if farm_progress(p, c, at) < 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'not ripe yet')); continue; end if;
    if exists (select 1 from farm_picks k where k.owner = friend_id and k.plot = pl and k.started = p.started and k.friend = me) then
      skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'picked already'));
      continue;
    end if;
    n := farm_pick_of(farm_base(p, c), p.picked);
    -- (none to pick: a crop too small ever to pick (a radish's 2, cress's 3: its owner keeps 70%), or friends have picked
    -- all there is)
    if n = 0 then
      skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', case when p.picked = 0 then 'too small to pick' else 'they keep the rest' end));
      continue;
    end if;
    if picks_all + picks_now >= 40 or picks_here + picks_now >= 12 then
      skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'that''s all for today'));
      continue;
    end if;
    worth := n * c.sell;
    if worth > cap then
      skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'too big a pick for your level yet'));
      continue;
    end if;
    if worth_all + worth_now + worth > cap then
      skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'that''s all you can pick today'));
      continue;
    end if;
    picks_now := picks_now + 1;
    worth_now := worth_now + worth;
    if chance > 0 and farm_roll() < chance then
      insert into farm_picks (owner, plot, started, friend, n, at) values (friend_id, pl, p.started, me, 0, at);
      fine := least(worth / 10, coalesce((select balance from farm_wallet where owner = me and money = 'gold'), 0));
      if fine > 0 then
        perform farm_pay(me, 'gold', -fine, 'Caught by a guard dog', req);
        perform farm_pay(friend_id, 'gold', fine, 'Your guard dog caught a picker', null);
      end if;
      insert into farm_log (owner, who, what, plot, crop, n, at) values (friend_id, me, 'caught', pl, c.id, fine, at);
      caught := caught || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'fine', fine));
    else
      insert into farm_picks (owner, plot, started, friend, n, at) values (friend_id, pl, p.started, me, n, at);
      update farm_plots set picked = picked + n where owner = friend_id and plot = pl;
      perform farm_give(me, c.id, n);
      insert into farm_log (owner, who, what, plot, crop, n, at) values (friend_id, me, 'pick', pl, c.id, n, at);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'n', n));
    end if;
  end loop;
  perform farm_friend_count(me, friend_id, 'pick', picks_now);
  perform farm_friend_count(me, friend_id, 'pick_worth', worth_now::integer);
  return farm_answer(me, req, farm_visit_json(me, friend_id) || jsonb_build_object('done', done, 'skipped', skipped, 'caught', caught,
    'me', jsonb_build_object('gold', coalesce((select balance from farm_wallet where owner = me and money = 'gold'), 0),
      'items', coalesce((select jsonb_object_agg(item, count) from farm_items where owner = me and count > 0), '{}'))));
end $$;
revoke execute on function farm_pick(uuid, integer[], text) from public, anon;
grant execute on function farm_pick(uuid, integer[], text) to authenticated;

-- A trick (R22): a weed or bug on a real friend's growing crop, in its first half: at most 3 a crop, 3 a day on one farm from you, 10 a day in all; added at the end of the crop's problems
-- (it comes now) and marked a trick (removing it gives nobody XP); their log
create or replace function farm_trick(friend_id uuid, plot_n integer, kind text, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  at timestamptz := farm_now();
  today date := farm_day();
  answered jsonb;
  mine farm_settings;
  p farm_plots;
  c farm_crops;
  prog double precision;
  len integer;
  b integer;
  tn integer := 0;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  perform farm_friend_ok(me, friend_id);
  if not exists (select 1 from farm_farms where owner = me) then raise exception 'Open your own farm first.'; end if;
  perform 1 from farm_farms where owner in (me, friend_id) order by owner for update;
  answered := farm_answered(me, req);
  if answered is not null then return answered; end if;
  if kind is null or kind not in ('weeds', 'bugs') then raise exception 'The farm can''t do that.'; end if;
  if not farm_real_friends(me, friend_id) then
    raise exception 'You can play tricks on a friend''s farm once you''ve been friends a day and you''ve both played your farms.';
  end if;
  select * into p from farm_plots where owner = friend_id and plot = plot_n for update;
  if not found or p.crop is null then raise exception 'Nothing''s growing there.'; end if;
  select * into c from farm_crops where id = p.crop;
  prog := farm_progress(p, c, at);
  if prog >= 0.5 then raise exception 'Tricks only on a crop in the first half of its growing.'; end if;
  for b in 0 .. 15 loop
    if (p.tricks & (1 << b)) <> 0 then tn := tn + 1; end if;
  end loop;
  if tn >= 3 then raise exception 'That crop has had all the tricks it can take.'; end if;
  if coalesce((select x.n from farm_friend_day x where x.owner = me and x.friend = friend_id and x.day = today and x.what = 'trick'), 0) >= 3 then
    raise exception 'That''s 3 tricks on their farm today: tomorrow again.';
  end if;
  if coalesce((select sum(x.n) from farm_friend_day x where x.owner = me and x.day = today and x.what = 'trick'), 0) >= 10 then
    raise exception 'That''s all your tricks for today.';
  end if;
  len := coalesce(array_length(p.problems, 1), 0);
  -- (it comes now: a hair before now, so it shows at once)
  update farm_plots set problems = problems || greatest(0, prog - 0.00001)::real,
    kinds = kinds || (case when kind = 'weeds' then 1 else 2 end)::smallint, tricks = tricks | (1 << len)
    where owner = friend_id and plot = plot_n;
  perform farm_friend_count(me, friend_id, 'trick', 1);
  insert into farm_log (owner, who, what, plot, crop, n, at) values (friend_id, me, 'trick', plot_n, c.id, 1, at);
  return farm_answer(me, req, farm_visit_json(me, friend_id) || jsonb_build_object('tricked', plot_n, 'kind', kind));
end $$;
revoke execute on function farm_trick(uuid, integer, text, text) from public, anon;
grant execute on function farm_trick(uuid, integer, text, text) to authenticated;

-- Your settings (R23): which of your dogs guards (0: none)
create or replace function farm_set(what text, val text, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  answered jsonb;
  d integer;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  perform farm_lock(me);
  answered := farm_answered(me, req);
  if answered is not null then return answered; end if;
  insert into farm_settings (owner) values (me) on conflict do nothing;
  if what = 'dog' then
    if val is null or val !~ '^[0-3]$' then raise exception 'The farm can''t do that.'; end if;
    d := val::integer;
    if d > 0 and not exists (select 1 from farm_dogs where owner = me and dog = d) then raise exception 'You haven''t got that dog.'; end if;
    update farm_settings set dog = d where owner = me;
  else
    raise exception 'The farm can''t do that.';
  end if;
  return farm_answer(me, req, farm_json(me));
end $$;
revoke execute on function farm_set(text, text, text) from public, anon;
grant execute on function farm_set(text, text, text) to authenticated;

-- Guard dogs (R23): buy the second (150,000 farm gold) or the third (600,000: after the second), never for gems; food
-- for the dog guarding, n days (up to 28 days ahead), each day your level's dog food
create or replace function farm_dog(what text, n integer, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  s farm_settings;
  answered jsonb;
  at timestamptz := farm_now();
  until_ timestamptz;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  answered := farm_answered(me, req);
  if answered is not null then return answered; end if;
  insert into farm_settings (owner) values (me) on conflict do nothing;
  s := farm_settings_of(me);
  if what = 'buy' then
    if n is null or n not in (2, 3) then raise exception 'The farm can''t do that.'; end if;
    if exists (select 1 from farm_dogs where owner = me and dog = n) then raise exception 'You''ve got that dog already.'; end if;
    if n = 3 and not exists (select 1 from farm_dogs where owner = me and dog = 2) then raise exception 'The third dog comes after the second.'; end if;
    perform farm_pay(me, 'gold', -(array[0, 0, 150000, 600000])[n + 1], 'A guard dog', req);
    insert into farm_dogs (owner, dog, got_at) values (me, n, at);
    if s.dog = 0 then update farm_settings set dog = n where owner = me; end if;
  elsif what = 'food' then
    if s.dog = 0 or not exists (select 1 from farm_dogs where owner = me and dog = s.dog) then raise exception 'You need a dog guarding to buy its food.'; end if;
    if n is null or n < 1 or n > 28 then raise exception 'Dog food: 1 to 28 days.'; end if;
    until_ := greatest(coalesce(s.food_until, at), at) + make_interval(days => n);
    if until_ > at + interval '28 days' + interval '1 minute' then raise exception 'Dog food can be bought up to 28 days ahead.'; end if;
    perform farm_pay(me, 'gold', -(n * (select dog_food from farm_levels where level = f.level)), 'Dog food', req);
    update farm_settings set food_until = until_ where owner = me;
  else
    raise exception 'The farm can''t do that.';
  end if;
  return farm_answer(me, req, farm_json(me));
end $$;
revoke execute on function farm_dog(text, integer, text) from public, anon;
grant execute on function farm_dog(text, integer, text) to authenticated;

-- ----- Update 38's farm, with stage 3b's changes -----

-- Your farm as the page sees it (update 38's, and: your settings, dogs, what friends picked, your level's dog food and
-- picked-worth cap)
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
    'pick_worth', (select pick_worth from farm_levels where level = f.level),
    'picked', coalesce((select jsonb_object_agg(q.plot, q.picked) from farm_plots q where q.owner = me and q.picked > 0), '{}'),
    'counts', coalesce((select jsonb_object_agg(day, w) from (select day, jsonb_object_agg(what, n) w from farm_counts
      where owner = me and day >= today - 6 group by day) x), '{}'));
end $$;
revoke execute on function farm_json(uuid) from public, anon, authenticated;

-- Acting on your plots (update 38's, and: fixing a friend's trick gives no XP and isn't counted; a harvest gives the
-- fruit after care less what friends picked; a plot's tricks and picks go with its crop)
create or replace function farm_act(plot_list integer[], what text, crop_id text, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  p farm_plots;
  c farm_crops;
  pick farm_crops;
  answered jsonb;
  skipped jsonb := '[]';
  done jsonb := '[]';
  stage_at double precision[] := array[0, 0.1, 0.3, 0.6, 1];
  at timestamptz := farm_now();
  today date := farm_day();
  gained numeric := 0;
  tend_used integer; -- (tending's XP given today)
  give integer;
  reached jsonb;
  prog double precision;
  secs integer;
  st integer;
  n integer;
  i integer;
  kept integer;
  nt integer; -- (of those fixed, not friends' tricks: the XP and the count)
  add integer;
  pl integer;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  answered := farm_answered(me, req);
  if answered is not null then return answered; end if;
  if what is null or what not in ('plant', 'tend', 'harvest', 'dig', 'feed') then raise exception 'The farm can''t do that.'; end if;
  if plot_list is null or cardinality(plot_list) = 0 or cardinality(plot_list) > 24 then raise exception 'Choose 1 to 24 plots.'; end if;
  if what = 'plant' then
    select * into pick from farm_crops where id = crop_id;
    if not found then raise exception 'There are no seeds like that.'; end if;
  end if;
  tend_used := case when f.tend_day = today then f.tend_xp else 0 end;
  for pl in select x from unnest(plot_list) with ordinality u(x, o) group by x order by min(o) loop
    select * into p from farm_plots where owner = me and plot = pl for update;
    if not found then
      skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', case when pl between 0 and 23 then 'not yours yet' else 'no such plot' end));
      continue;
    end if;
    if what = 'plant' then
      if p.crop is not null then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'already planted')); continue; end if;
      if not pick.for_sale or pick.level > f.level then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'not open to you yet')); continue; end if;
      update farm_items set count = count - 1 where owner = me and item = 'seed.' || pick.id and count >= 1;
      if not found then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'no seeds left')); continue; end if;
      p := farm_start(p, pick, 0);
      p.planted_day := today;
      update farm_plots set crop = p.crop, cycle = p.cycle, started = p.started, planted_day = p.planted_day, skip = 0, fed = 0,
        problems = p.problems, kinds = p.kinds, fixed = 0, tricks = 0, picked = 0 where owner = me and plot = pl;
      perform farm_count(me, 'plant', 1, today);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', pick.id));
      continue;
    end if;
    if p.crop is null then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nothing growing')); continue; end if;
    select * into c from farm_crops where id = p.crop;
    prog := farm_progress(p, c, at);
    secs := case when p.cycle > 0 and c.regrow > 0 then c.regrow else c.grow end;
    if what = 'tend' then
      if prog >= 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'ripe: its care is settled')); continue; end if;
      n := 0;
      nt := 0;
      for i in 1 .. coalesce(array_length(p.problems, 1), 0) loop
        if p.problems[i] <= prog + 1e-9 and (p.fixed & (1 << (i - 1))) = 0 then
          p.fixed := p.fixed | (1 << (i - 1));
          n := n + 1;
          if (p.tricks & (1 << (i - 1))) = 0 then nt := nt + 1; end if;
        end if;
      end loop;
      if n = 0 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nothing to tend')); continue; end if;
      update farm_plots set fixed = p.fixed where owner = me and plot = pl;
      give := least(nt, greatest(30 - tend_used, 0));
      gained := gained + give;
      tend_used := tend_used + give;
      perform farm_count(me, 'tend', nt, today);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'fixed', n));
    elsif what = 'harvest' then
      if prog < 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'not ripe yet')); continue; end if;
      n := 0;
      for i in 1 .. coalesce(array_length(p.problems, 1), 0) loop
        if (p.fixed & (1 << (i - 1))) = 0 then n := n + 1; end if;
      end loop;
      kept := greatest(0, c.fruit - round(c.fruit * least(25, n * 5) / 100.0)::integer - p.picked); -- (less what friends picked)
      if kept > 0 then perform farm_give(me, c.id, kept); end if;
      gained := gained + c.xp;
      perform farm_count(me, 'harvest', 1, today);
      perform farm_count(me, 'kind:' || c.id, 1, null);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'fruit', kept, 'picked', p.picked, 'lost', c.fruit - kept - p.picked, 'xp', c.xp));
      if p.cycle + 1 < c.harvests then
        p := farm_start(p, c, p.cycle + 1);
        update farm_plots set cycle = p.cycle, started = p.started, skip = 0, fed = 0, problems = p.problems, kinds = p.kinds, fixed = 0, tricks = 0, picked = 0
          where owner = me and plot = pl;
      else
        update farm_plots set crop = null, cycle = 0, started = null, planted_day = null, skip = 0, fed = 0, problems = '{}', kinds = '{}', fixed = 0, tricks = 0, picked = 0
          where owner = me and plot = pl;
      end if;
    elsif what = 'dig' then
      -- (before it sprouts (the seed stage of its first crop): the seed back, and the day's planted count back)
      if p.cycle = 0 and prog < stage_at[2] then
        perform farm_give(me, 'seed.' || c.id, 1);
        perform farm_count(me, 'plant', -1, p.planted_day);
        done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'seed', true));
      else
        done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'seed', false));
      end if;
      update farm_plots set crop = null, cycle = 0, started = null, planted_day = null, skip = 0, fed = 0, problems = '{}', kinds = '{}', fixed = 0, tricks = 0, picked = 0
        where owner = me and plot = pl;
    elsif what = 'feed' then
      if prog >= 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'ripe already')); continue; end if;
      st := 0;
      for i in 1 .. 4 loop
        if prog >= stage_at[i] - 1e-9 then st := i - 1; end if;
      end loop;
      if (p.fed & (1 << st)) <> 0 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'fed this stage')); continue; end if;
      -- (the rest of the stage, at most 4 hours, rounded half up as grow.js; under a second left: nothing to skip)
      add := round(least(14400, (stage_at[st + 2] - prog) * secs)::numeric)::integer;
      if add < 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nearly ripe')); continue; end if;
      update farm_items set count = count - 1 where owner = me and item = 'fertiliser' and count >= 1;
      if not found then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'no fertiliser left')); continue; end if;
      update farm_plots set skip = skip + add, fed = fed | (1 << st) where owner = me and plot = pl;
      perform farm_count(me, 'feed', 1, today);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'skip', add));
    end if;
  end loop;
  if what = 'tend' then update farm_farms set tend_day = today, tend_xp = tend_used where owner = me; end if;
  -- (who picked a crop that's gone (harvested, dug): no longer needed)
  if what in ('harvest', 'dig') then
    delete from farm_picks k where k.owner = me
      and not exists (select 1 from farm_plots q where q.owner = me and q.plot = k.plot and q.started = k.started);
  end if;
  reached := farm_add_xp(me, gained, req);
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('done', done, 'skipped', skipped, 'levels', reached));
end $$;
revoke execute on function farm_act(integer[], text, text, text) from public, anon;
grant execute on function farm_act(integer[], text, text, text) to authenticated;

-- Claiming (update 38's, and: a main task's guard dog)
create or replace function farm_claim(what text, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  l farm_levels;
  t farm_main_tasks;
  c farm_crops;
  a jsonb;
  d date;
  k integer;
  w text;
  target integer;
  gift text;
  reached jsonb := '[]';
  today date := farm_day();
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  select * into l from farm_levels where level = f.level;
  if what ~ '^(gift|task):\d{4}-\d\d-\d\d(:[1-3])?$' then
    begin
      d := substring(what from '\d{4}-\d\d-\d\d')::date;
    exception when others then
      raise exception 'That one isn''t waiting any more.';
    end;
    if d > today or d < today - 6 or d < f.made_day then raise exception 'That one isn''t waiting any more.'; end if;
  end if;
  if what ~ '^gift:\d{4}-\d\d-\d\d$' then
    insert into farm_claims (owner, what, at) values (me, what, farm_now()) on conflict do nothing;
    if not found then raise exception 'You''ve opened that gift.'; end if;
    gift := farm_gift_of(d);
    if gift = 'seeds' then
      -- (6 seeds of the newest "once a day" crop open at your level: the potato in stage 2a)
      select * into c from farm_crops where for_sale and rhythm = 'day' and harvests = 1 and level <= f.level
        order by level desc, sort limit 1;
      perform farm_give(me, 'seed.' || c.id, 6);
    elsif gift = 'fertiliser' then
      perform farm_give(me, 'fertiliser', 3);
    elsif gift = 'gold' then
      perform farm_pay(me, 'gold', l.task_gold, 'The day''s gift', req);
    else
      perform farm_pay(me, 'gems', 10, 'The day''s gift', req);
    end if;
  elsif what ~ '^task:\d{4}-\d\d-\d\d:[1-3]$' then
    k := right(what, 1)::integer;
    select x.what, x.target into w, target from farm_tasks_of(d) x where x.n = k;
    if farm_done_since(me, w, d) < target then raise exception 'That task isn''t done yet.'; end if;
    insert into farm_claims (owner, what, at) values (me, what, farm_now()) on conflict do nothing;
    if not found then raise exception 'You''ve had that task''s reward.'; end if;
    perform farm_pay(me, 'gold', l.task_gold, 'A daily task', req);
    reached := farm_add_xp(me, l.task_xp, req);
  elsif what = 'main' then
    select * into t from farm_main_tasks where n = f.main;
    if not found then raise exception 'You''ve done every main task for now.'; end if;
    if farm_main_progress(me, t) < t.target then raise exception 'That task isn''t done yet.'; end if;
    insert into farm_claims (owner, what, at) values (me, 'main:' || t.n, farm_now()) on conflict do nothing;
    update farm_farms set main = main + 1 where owner = me;
    perform farm_pay(me, 'gold', t.gold, 'Main task ' || t.n, req);
    perform farm_pay(me, 'gems', t.gems, 'Main task ' || t.n, req);
    if t.seed is not null and t.seeds > 0 then perform farm_give(me, 'seed.' || t.seed, t.seeds); end if;
    if t.bags > 0 then perform farm_give(me, 'fertiliser', t.bags); end if;
    -- (update 40: a main task's guard dog (main task 21: the first), guarding at once if none is)
    if t.dog > 0 then
      insert into farm_dogs (owner, dog, got_at) values (me, t.dog, farm_now()) on conflict do nothing;
      insert into farm_settings (owner, dog) values (me, t.dog)
        on conflict (owner) do update set dog = case when farm_settings.dog = 0 then excluded.dog else farm_settings.dog end;
    end if;
  else
    raise exception 'There''s nothing like that to claim.';
  end if;
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('levels', reached));
end $$;
revoke execute on function farm_claim(text, text) from public, anon;
grant execute on function farm_claim(text, text) to authenticated;

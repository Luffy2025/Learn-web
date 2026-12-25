-- Sunrise: the Farm's stage 5c2: weeds and bugs that reward both (docs/design/GARDEN_FARM_PRD.md, "The contract: stages
-- 5c2 and 5c3")
--
-- Putting a weed or bug on a real friend's crop gives you a little XP and farm gold back; pulling one from your own crop
-- (in time or late) gives you XP and farm gold; a friend pulling one for you gets a little too (never their own). A trick
-- not pulled within a quarter of the crop's growing time slows it to half speed till it's pulled or its time is up (a
-- crop slowed at most three quarters of its time in all); nothing is lost at harvest for a trick any more.
-- Run it after update 57. Safe to run more than once. It copies the latest farm_progress, farm_base, farm_plot_json,
-- farm_needs_help, farm_trick, farm_act, farm_help and farm_tester: after running any update that has them again, run
-- this one again. Put the stage's page on main first. In Supabase's SQL editor choose "Run without RLS" if it asks.

-- (update 57 first; stopped before anything changes when it isn't there)
do $$
begin
  if not exists (select 1 from pg_proc where proname = 'farm_feed_friend') then
    raise exception 'Run update 57 first (supabase/updates/update-57-farm-ranch-friends.sql), then this one.';
  end if;
end $$;

-- ----- The weeds-and-bugs table's kind (update 40's own lines, again: a database made by an early copy of update 40 has
-- no `kind`, and this update's plot words read it) -----
alter table farm_tricked add column if not exists kind text not null default 'weeds';
alter table farm_tricked drop constraint if exists farm_tricked_kind_check;
alter table farm_tricked add constraint farm_tricked_kind_check check (kind in ('weeds', 'bugs'));
alter table farm_tricked drop constraint if exists farm_tricked_pkey;
alter table farm_tricked add constraint farm_tricked_pkey primary key (owner, plot, started, friend, kind);

-- ----- Each trick's place, its pull and its price (a trick from before 58 has none: no hold, no reward) -----
alter table farm_tricked add column if not exists n smallint check (n is null or n between 0 and 15); -- (its problem's index on the plot)
alter table farm_tricked add column if not exists pulled_at timestamptz;
alter table farm_tricked add column if not exists pay bigint check (pay is null or pay >= 0); -- (the lower of the two levels' trick prices, when it was put down)
alter table farm_levels add column if not exists trick_back bigint check (trick_back is null or trick_back >= 0); -- (a sender's gold back at each level: the page's "58 is here")
-- (the numbers model's rows for update 58: node tools/farm-economy.mjs --sql58; don't edit by hand)
update farm_levels set trick_back = v.trick_back from (values
  (1, 90),
  (2, 90),
  (3, 90),
  (4, 90),
  (5, 90),
  (6, 90),
  (7, 90),
  (8, 90),
  (9, 90),
  (10, 90),
  (11, 117),
  (12, 117),
  (13, 117),
  (14, 117),
  (15, 117),
  (16, 117),
  (17, 117),
  (18, 117),
  (19, 117),
  (20, 117),
  (21, 117),
  (22, 117),
  (23, 117),
  (24, 117),
  (25, 117),
  (26, 144),
  (27, 144),
  (28, 144),
  (29, 144),
  (30, 144),
  (31, 144),
  (32, 144),
  (33, 144),
  (34, 144),
  (35, 144),
  (36, 144),
  (37, 144),
  (38, 144),
  (39, 144),
  (40, 144),
  (41, 171),
  (42, 171),
  (43, 171),
  (44, 171),
  (45, 171),
  (46, 171),
  (47, 171),
  (48, 171),
  (49, 171),
  (50, 171),
  (51, 171),
  (52, 171),
  (53, 171),
  (54, 171),
  (55, 171),
  (56, 198),
  (57, 198),
  (58, 198),
  (59, 198),
  (60, 198),
  (61, 198),
  (62, 198),
  (63, 198),
  (64, 198),
  (65, 198),
  (66, 198),
  (67, 198),
  (68, 198),
  (69, 198),
  (70, 198),
  (71, 225),
  (72, 225),
  (73, 225),
  (74, 225),
  (75, 225),
  (76, 225),
  (77, 225),
  (78, 225),
  (79, 225),
  (80, 225),
  (81, 225),
  (82, 225),
  (83, 225),
  (84, 225),
  (85, 225),
  (86, 252),
  (87, 252),
  (88, 252),
  (89, 252),
  (90, 252),
  (91, 252),
  (92, 252),
  (93, 252),
  (94, 252),
  (95, 252),
  (96, 252),
  (97, 252),
  (98, 252),
  (99, 252),
  (100, 252)
) v (level, trick_back) where farm_levels.level = v.level;
-- (end of the numbers model's rows for update 58)

-- ----- A crop's growing seconds, its holds, its progress and its ripe time (grow.js's growing, holdsOf, progressAt and
-- ripeAt: one sum) -----
create or replace function farm_growing(p farm_plots, c farm_crops) returns double precision
language sql stable set search_path = public as $$
  select ((case when p.cycle > 0 and c.regrow > 0 then c.regrow else c.grow end)
    * coalesce((select k.time from farm_tiers k where k.tier = p.start_tier), 1))::double precision
$$;
revoke execute on function farm_growing(farm_plots, farm_crops) from public, anon, authenticated;
-- (its holds, epoch seconds in pairs (from, to): each trick put down at T held from T + G/4 till it's pulled or T + G,
-- joined, at most 3G/4 in all)
create or replace function farm_holds(p farm_plots, c farm_crops) returns double precision[]
language plpgsql stable set search_path = public as $$
declare
  g double precision;
  r record;
  joined double precision[] := '{}';
  out_ double precision[] := '{}';
  a double precision;
  b double precision;
  left_ double precision;
  len_ double precision;
  i integer;
begin
  if p.crop is null or p.started is null then return out_; end if;
  g := farm_growing(p, c);
  for r in select extract(epoch from t.at)::double precision + g * 0.25 as f,
      least(extract(epoch from t.at)::double precision + g, coalesce(extract(epoch from t.pulled_at)::double precision, 'infinity'::double precision)) as e
    from farm_tricked t where t.owner = p.owner and t.plot = p.plot and t.started = p.started and t.n is not null order by 1, 2 loop
    if r.e <= r.f then continue; end if;
    if array_length(joined, 1) > 0 and r.f <= joined[array_length(joined, 1)] then
      joined[array_length(joined, 1)] := greatest(joined[array_length(joined, 1)], r.e);
    else
      joined := joined || r.f || r.e;
    end if;
  end loop;
  left_ := g * 0.75;
  for i in 1 .. coalesce(array_length(joined, 1), 0) / 2 loop
    exit when left_ <= 0;
    a := joined[2 * i - 1];
    b := joined[2 * i];
    len_ := least(b - a, left_);
    out_ := out_ || a || (a + len_);
    left_ := left_ - len_;
  end loop;
  return out_;
end $$;
revoke execute on function farm_holds(farm_plots, farm_crops) from public, anon, authenticated;
-- (a copy of 42's farm_progress: less half its held seconds)
create or replace function farm_progress(p farm_plots, c farm_crops, at timestamptz) returns double precision
language plpgsql stable set search_path = public as $$
declare
  h double precision[];
  held double precision := 0;
  s0 double precision;
  t1 double precision;
  i integer;
begin
  if p.crop is null or p.started is null then return 0; end if;
  s0 := extract(epoch from p.started)::double precision;
  t1 := extract(epoch from at)::double precision;
  -- (no trick on it: the old sum, no query: the stage review's m3)
  if p.tricks = 0 then return least(1, greatest(0, (t1 - s0 + p.skip) / farm_growing(p, c))); end if;
  h := farm_holds(p, c);
  for i in 1 .. coalesce(array_length(h, 1), 0) / 2 loop
    held := held + greatest(0, least(h[2 * i], t1) - greatest(h[2 * i - 1], s0));
  end loop;
  return least(1, greatest(0, (t1 - s0 + p.skip - 0.5 * held) / farm_growing(p, c)));
end $$;
revoke execute on function farm_progress(farm_plots, farm_crops, timestamptz) from public, anon, authenticated;
-- (its ripe time: farm_progress's inverse, stepping over its holds)
create or replace function farm_ripe_at(p farm_plots, c farm_crops) returns timestamptz
language plpgsql stable set search_path = public as $$
declare
  need double precision;
  t double precision;
  eff double precision := 0;
  h double precision[];
  a double precision;
  b double precision;
  slow double precision;
  i integer;
begin
  if p.crop is null or p.started is null then return null; end if;
  need := farm_growing(p, c) - p.skip;
  t := extract(epoch from p.started)::double precision;
  h := farm_holds(p, c);
  for i in 1 .. coalesce(array_length(h, 1), 0) / 2 loop
    a := h[2 * i - 1];
    b := h[2 * i];
    continue when b <= t;
    a := greatest(a, t);
    if eff + (a - t) >= need then return to_timestamp(t + (need - eff)); end if;
    eff := eff + (a - t);
    t := a;
    slow := (b - t) * 0.5;
    if eff + slow >= need then return to_timestamp(t + (need - eff) / 0.5); end if;
    eff := eff + slow;
    t := b;
  end loop;
  return to_timestamp(t + (need - eff));
end $$;
revoke execute on function farm_ripe_at(farm_plots, farm_crops) from public, anon, authenticated;
-- (a trick past its time is gone: not shown, not pulled, nothing for it)
create or replace function farm_trick_gone(p farm_plots, c farm_crops, i integer, at timestamptz) returns boolean
language sql stable set search_path = public as $$
  select (p.tricks & (1 << (i - 1))) <> 0 and exists (select 1 from farm_tricked t where t.owner = p.owner and t.plot = p.plot
    and t.started = p.started and t.n = i - 1 and t.pulled_at is null and $4 >= t.at + make_interval(secs => farm_growing(p, c)))
$$;
revoke execute on function farm_trick_gone(farm_plots, farm_crops, integer, timestamptz) from public, anon, authenticated;

-- ----- The harvest's sum: a copy of 42's farm_base, no loss for a trick -----
create or replace function farm_base(p farm_plots, c farm_crops) returns integer
language plpgsql stable set search_path = public as $$
declare
  n integer := 0;
  i integer;
  f integer;
begin
  for i in 1 .. coalesce(array_length(p.problems, 1), 0) loop
    if (p.fixed & (1 << (i - 1))) = 0 and (p.tricks & (1 << (i - 1))) = 0 then n := n + 1; end if; -- (update 58: a trick never loses fruit)
  end loop;
  f := round(c.fruit * coalesce((select k.crop from farm_tiers k where k.tier = p.tier), 1))::integer;
  return f - round(f * least(25, n * 5) / 100.0)::integer;
end $$;
revoke execute on function farm_base(farm_plots, farm_crops) from public, anon, authenticated;

-- ----- A plot as the page sees it: a copy of 48's farm_plot_json, a trick past its time gone, each trick's times -----
create or replace function farm_plot_json(p farm_plots, at timestamptz) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  c farm_crops;
  prog double precision;
  come jsonb := '[]';
  i integer;
begin
  if p.crop is null then return jsonb_build_object('plot', p.plot, 'crop', null, 'tier', p.tier); end if;
  select * into c from farm_crops where id = p.crop;
  prog := farm_progress(p, c, at);
  for i in 1 .. coalesce(array_length(p.problems, 1), 0) loop
    if p.problems[i] <= prog + 1e-9 and not farm_trick_gone(p, c, i, at) then
      come := come || jsonb_build_array(jsonb_build_object('n', i - 1, 'at', p.problems[i],
        'kind', (array['dry', 'weeds', 'bugs'])[p.kinds[i] + 1], 'fixed', (p.fixed & (1 << (i - 1))) <> 0));
    end if;
  end loop;
  return jsonb_build_object('plot', p.plot, 'crop', p.crop, 'cycle', p.cycle, 'started', p.started, 'skip', p.skip,
    'fed', p.fed, 'problems', come, 'tier', p.tier, 'start_tier', p.start_tier, 'fast', p.fast,
    'rare', p.rare, 'golden', p.rare and p.golden and prog >= 1, -- (golden: rolled when planted, shown once ripe)
    'boosts', to_jsonb(coalesce(p.boosts, '{}'::text[])), -- (stage S: the special plants helping it, from its start)
    -- (update 58: each trick's times, for the page's sum (holds) and words: its sender to the owner only ("A friend" when
    -- blocked); `mine` for its sender)
    'tricks', coalesce((select jsonb_agg(jsonb_build_object('n', t.n, 'kind', t.kind, 'at', t.at, 'pulled', t.pulled_at,
        'by', case when auth.uid() is distinct from p.owner then null when is_blocked_between(p.owner, t.friend) then 'A friend' else farm_name(t.friend) end,
        'mine', t.friend = auth.uid()) order by t.n)
      from farm_tricked t where t.owner = p.owner and t.plot = p.plot and t.started = p.started and t.n is not null), '[]'));
end $$;
revoke execute on function farm_plot_json(farm_plots, timestamptz) from public, anon, authenticated;

-- ----- A friend needing help: a copy of 39's farm_needs_help, a trick past its time gone -----
create or replace function farm_needs_help(p farm_plots, at timestamptz) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare
  c farm_crops;
  prog double precision;
  i integer;
begin
  if p.crop is null then return false; end if;
  select * into c from farm_crops where id = p.crop;
  prog := farm_progress(p, c, at);
  if prog >= 1 then return false; end if;
  for i in 1 .. coalesce(array_length(p.problems, 1), 0) loop
    if p.problems[i] <= prog + 1e-9 and (p.fixed & (1 << (i - 1))) = 0 and not farm_trick_gone(p, c, i, at) then return true; end if;
  end loop;
  return false;
end $$;
revoke execute on function farm_needs_help(farm_plots, timestamptz) from public, anon, authenticated;

-- ----- A friend's farm needing help, as you see it (never your own trick), and a copy of 40's farm_friends using it -----
create or replace function farm_needs_help_for(viewer uuid, p farm_plots, at timestamptz) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare
  c farm_crops;
  prog double precision;
  i integer;
begin
  if p.crop is null then return false; end if;
  select * into c from farm_crops where id = p.crop;
  prog := farm_progress(p, c, at);
  if prog >= 1 then return false; end if;
  for i in 1 .. coalesce(array_length(p.problems, 1), 0) loop
    if p.problems[i] <= prog + 1e-9 and (p.fixed & (1 << (i - 1))) = 0 and not farm_trick_gone(p, c, i, at)
      and not exists (select 1 from farm_tricked t where t.owner = p.owner and t.plot = p.plot and t.started = p.started and t.n = i - 1 and t.friend = viewer) then return true; end if;
  end loop;
  return false;
end $$;
revoke execute on function farm_needs_help_for(uuid, farm_plots, timestamptz) from public, anon, authenticated;

create or replace function farm_friends() returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  at timestamptz := farm_now();
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  if is_restricted(me) then raise exception 'You can''t visit friends'' farms right now.'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', x.owner, 'name', x.name, 'level', x.level, 'needs_help', x.needs, 'can_pick', x.can_pick)
      order by x.needs desc, lower(x.name))
    from (select f.owner, f.level, farm_name(f.owner) as name,
        exists (select 1 from farm_plots p where p.owner = f.owner and farm_needs_help_for(me, p, at)) as needs, -- (update 58: never for your own trick)
        farm_real_friends(me, f.owner)
          and exists (select 1 from farm_plots p where p.owner = f.owner and farm_plot_pickable(me, p, at)) as can_pick
      from friendships fr
      join farm_farms f on f.owner = case when fr.requester = me then fr.addressee else fr.requester end
      where fr.status = 'accepted' and (fr.requester = me or fr.addressee = me) and f.owner <> me
        and not is_blocked_between(me, f.owner) and farm_open_to_friends(f.owner)) x), '[]');
end $$;
revoke execute on function farm_friends() from public, anon;
grant execute on function farm_friends() to authenticated;

-- ----- A trick: a copy of 49's farm_trick, its index, its price and the sender's thanks (once its crop has sprouted) -----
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
  pay bigint;
  sxp numeric;
  sgold bigint;
  g double precision;
  reached jsonb;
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
  -- (stage 4d: no tricks on a precious crop: its beans are never put at risk by others)
  -- (stage S: nor on a special plant)
  if c.special = 'feed' then raise exception 'Grass is for your animals: no tricks on it.'; end if; -- (update 49)
  if c.special is not null then raise exception '% are only their owner''s: no tricks on them.', case c.special when 'giant' then 'Giant crops' when 'plant' then 'Special plants' else 'Precious crops' end; end if;
  prog := farm_progress(p, c, at);
  if prog >= 0.5 then raise exception 'Tricks only on a crop in the first half of its growing.'; end if;
  for b in 0 .. 15 loop
    if (p.tricks & (1 << b)) <> 0 then tn := tn + 1; end if;
  end loop;
  if exists (select 1 from farm_tricked k where k.owner = friend_id and k.plot = plot_n and k.started = p.started and k.friend = me and k.kind = farm_trick.kind) then
    raise exception 'You''ve put a % on that crop already.', case when kind = 'weeds' then 'weed' else 'bug' end;
  end if;
  if tn >= 3 then raise exception 'That crop has had all the tricks it can take.'; end if;
  -- (stage L: only on crops growing half an hour or more (as natural problems); then one from your bag, last of all)
  if c.grow < 1800 then raise exception 'Tricks only on crops that grow for half an hour or more.'; end if;
  -- (update 58: and once it's sprouted, so digging it up after a trick never gives its seed back: the stage review's B1)
  if prog < 0.1 then raise exception 'Tricks only on a crop once it''s sprouted.'; end if;
  update farm_items set count = count - 1 where owner = me and item = case when farm_trick.kind = 'weeds' then 'trick.weed' else 'trick.bug' end and count >= 1;
  if not found then raise exception 'You have no %.', farm_trick.kind; end if;
  len := coalesce(array_length(p.problems, 1), 0);
  -- (it comes now: a hair before now, so it shows at once)
  update farm_plots set problems = problems || greatest(0, prog - 0.00001)::real,
    kinds = kinds || (case when kind = 'weeds' then 1 else 2 end)::smallint, tricks = tricks | (1 << len)
    where owner = friend_id and plot = plot_n;
  -- (update 58: its problem's index; the lower of the two levels' trick prices; the sender's thanks: a share of the crop's
  -- XP and of that price, made new)
  pay := least((select l.trick from farm_levels l where l.level = (select level from farm_farms where owner = me)),
    (select l.trick from farm_levels l where l.level = (select level from farm_farms where owner = friend_id)));
  insert into farm_tricked (owner, plot, started, friend, kind, at, n, pay) values (friend_id, plot_n, p.started, me, kind, at, len, pay);
  sxp := round(0.005 * round(c.xp * coalesce((select k.xp from farm_tiers k where k.tier = p.tier), 1), 2), 2);
  sgold := round(0.3 * pay);
  if sgold > 0 then perform farm_pay(me, 'gold', sgold, 'A trick''s thanks', req); end if;
  reached := farm_add_xp(me, sxp, req);
  g := (case when p.cycle > 0 and c.regrow > 0 then c.regrow else c.grow end) * coalesce((select k.time from farm_tiers k where k.tier = p.start_tier), 1);
  insert into farm_log (owner, who, what, plot, crop, n, at, kind) values (friend_id, me, 'trick', plot_n, c.id, 1, at, farm_trick.kind);
  -- (stage L: your bag's counts with the answer, as farm_pick's)
  return farm_answer(me, req, farm_visit_json(me, friend_id) || jsonb_build_object('tricked', plot_n, 'kind', farm_trick.kind,
    'reward', jsonb_build_object('xp', sxp, 'gold', sgold, 'until', at + make_interval(secs => g * 0.25)), 'levels', reached,
    'me', jsonb_build_object('items', coalesce((select jsonb_object_agg(item, count) from farm_items where owner = me and count > 0), '{}'),
      'level', (select level from farm_farms where owner = me), 'xp', (select xp from farm_farms where owner = me),
      'gold', (select balance from farm_wallet where owner = me and money = 'gold'))));
end $$;
revoke execute on function farm_trick(uuid, integer, text, text) from public, anon;
grant execute on function farm_trick(uuid, integer, text, text) to authenticated;

-- ----- Your farm's acts: a copy of 51's farm_act, tending pulls a trick for your reward -----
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
  trk farm_tricked; -- (update 58: a trick pulled, its reward)
  rxp numeric;
  rgold bigint;
  pxp numeric;
  pgold bigint;
  add integer;
  pl integer;
  span double precision; -- (this crop's growing seconds, × its start soil's time)
  t farm_tiers; -- (the plot's soil)
  luck farm_mutations;
  roll double precision;
  lucky boolean;
  got_item text; -- (the fruit's item: plain, Plump or Glowing)
  got_xp numeric;
  ahead double precision;
  plant_rare boolean := false; -- (stage 4c: a rare seed planted)
  gold_now boolean := false;
  ready0 integer[]; -- (the collections ready to claim before a harvest)
  keep_new boolean; -- (stage 4d: a precious crop's first harvest: a keepsake, said in the harvest's card)
  b_fruit numeric; -- (stage S: the powers on a crop from the special plants beside it at its start)
  b_xp numeric;
  b_luck double precision;
  extra integer;
  gift_seed text; -- (the lantern tree's seeds)
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  answered := farm_answered(me, req);
  if answered is not null then return answered; end if;
  if what is null or what not in ('plant', 'tend', 'harvest', 'dig', 'feed', 'feed_fast') then raise exception 'The farm can''t do that.'; end if;
  -- (stage 4e: 24 plots and the big bed)
  if plot_list is null or cardinality(plot_list) = 0 or cardinality(plot_list) > 25 then raise exception 'Choose 1 to 25 plots.'; end if;
  -- (fast fertiliser: one crop at a time, never a row of them by dragging)
  if what = 'feed_fast' and cardinality(plot_list) > 1 then raise exception 'Fast fertiliser goes on one crop at a time.'; end if;
  if what = 'plant' then
    -- (stage 4c: crop_id can be a rare seed's (veg.potato~rare); a rare seed only of a crop that crops once)
    select * into pick from farm_crops where id = split_part(coalesce(crop_id, ''), '~', 1);
    if not found or (crop_id like '%~%' and crop_id <> pick.id || '~rare') then raise exception 'There are no seeds like that.'; end if;
    plant_rare := crop_id = pick.id || '~rare';
    if plant_rare and pick.harvests > 1 then raise exception 'Rare seeds are for crops that crop once.'; end if;
    if plant_rare and pick.special is not null then raise exception 'There are no seeds like that.'; end if;
  end if;
  if what = 'harvest' then ready0 := farm_ready_collections(me); end if;
  tend_used := case when f.tend_day = today then f.tend_xp else 0 end;
  for pl in select x from unnest(plot_list) with ordinality u(x, o) group by x order by min(o) loop
    select * into p from farm_plots where owner = me and plot = pl for update;
    if not found then
      skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', case when pl between 0 and 23 or pl = 100 then 'not yours yet' else 'no such plot' end));
      continue;
    end if;
    if what = 'plant' then
      if p.crop is not null then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'already planted')); continue; end if;
      -- (stage 4d: precious seeds aren't for sale (bought with beans) but are planted as any)
      -- (stage 4e: the big bed (plot 100) grows giants only, and giants only grow there)
      if (pl = 100) <> (coalesce(pick.special, '') = 'giant') then
        skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', case when pl = 100 then 'the big bed grows giants' else 'giants grow on the big bed' end));
        continue;
      end if;
      if (not pick.for_sale and coalesce(pick.special, '') not in ('precious', 'giant', 'plant', 'feed')) or pick.level > f.level then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'not open to you yet')); continue; end if;
      -- (stage S: one of each special plant planted at a time (spare seeds kept), so powers never stack)
      if pick.special = 'plant' and exists (select 1 from farm_plots q where q.owner = me and q.crop = pick.id) then
        skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'one at a time'));
        continue;
      end if;
      update farm_items set count = count - 1 where owner = me and item = 'seed.' || crop_id and count >= 1;
      if not found then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'no seeds left')); continue; end if;
      p := farm_start(p, pick, 0);
      p.planted_day := today;
      -- (stage 4c: a rare crop's golden rolled now, hidden till it's ripe: 1 in 100, or the 20th rare crop without one;
      -- the count moved here, where golden's decided (two rare crops growing at once keep the promise))
      gold_now := false;
      if plant_rare then
        -- (a dug rare seed's roll kept: used, not rolled again)
        select rare_held into gold_now from farm_farms where owner = me;
        if gold_now is not null then
          update farm_farms set rare_held = null where owner = me;
        else
          gold_now := farm_golden_roll() < 0.01 or (select rare_since_golden from farm_farms where owner = me) + 1 >= 20;
          update farm_farms set rare_since_golden = case when gold_now then 0 else rare_since_golden + 1 end where owner = me;
        end if;
      end if;
      update farm_plots set crop = p.crop, cycle = p.cycle, started = p.started, planted_day = p.planted_day, skip = 0, fed = 0,
        problems = p.problems, kinds = p.kinds, fixed = 0, tricks = 0, picked = 0, start_tier = p.start_tier, fast = false, boosts = p.boosts,
        rare = plant_rare, golden = plant_rare and gold_now where owner = me and plot = pl;
      perform farm_count(me, 'plant', 1, today);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', pick.id, 'rare', plant_rare));
      continue;
    end if;
    if p.crop is null then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nothing growing')); continue; end if;
    select * into c from farm_crops where id = p.crop;
    prog := farm_progress(p, c, at);
    secs := case when p.cycle > 0 and c.regrow > 0 then c.regrow else c.grow end;
    span := secs * coalesce((select k.time from farm_tiers k where k.tier = p.start_tier), 1)::double precision;
    select * into t from farm_tiers where tier = p.tier;
    if what = 'tend' then
      if prog >= 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'ripe: its care is settled')); continue; end if;
      n := 0;
      nt := 0;
      pxp := 0;
      pgold := 0;
      for i in 1 .. coalesce(array_length(p.problems, 1), 0) loop
        if p.problems[i] <= prog + 1e-9 and (p.fixed & (1 << (i - 1))) = 0 and not farm_trick_gone(p, c, i, farm_now()) then
          p.fixed := p.fixed | (1 << (i - 1));
          n := n + 1;
          if (p.tricks & (1 << (i - 1))) = 0 then nt := nt + 1;
          else
            -- (update 58: a friend's trick pulled, in time or late (the product owner): your reward, a share of the crop's
            -- XP and worth (its gold at most a share of the trick's price); its hold stops now; one from before 58: none)
            select * into trk from farm_tricked x where x.owner = me and x.plot = pl and x.started = p.started and x.n = i - 1;
            if found then
              update farm_tricked x set pulled_at = farm_now() where x.owner = me and x.plot = pl and x.started = p.started and x.n = i - 1;
              rxp := round(0.05 * round(c.xp * coalesce(t.xp, 1), 2), 2);
              rgold := least(round(0.1 * c.fruit * c.sell), round(0.3 * trk.pay));
              pxp := pxp + rxp;
              pgold := pgold + rgold;
            end if;
          end if;
        end if;
      end loop;
      if n = 0 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nothing to tend')); continue; end if;
      update farm_plots set fixed = p.fixed where owner = me and plot = pl;
      give := nt; -- (stage L: 1 XP for each natural problem, no daily cap)
      gained := gained + give + pxp;
      tend_used := tend_used + give;
      perform farm_count(me, 'tend', nt, today);
      if pgold > 0 then perform farm_pay(me, 'gold', pgold, 'A trick pulled', req); end if;
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'fixed', n) || case when pxp > 0 or pgold > 0 then jsonb_build_object('reward', jsonb_build_object('xp', pxp, 'gold', pgold)) else '{}'::jsonb end);
    elsif what = 'harvest' then
      if prog < 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'not ripe yet')); continue; end if;
      -- (one sum (stage 4a): the fruit × the soil, rounded, after care (farm_base, as a pick's), less what friends picked)
      n := farm_base(p, c);
      kept := greatest(0, n - p.picked);
      -- (stage S: the special plants beside it at its start: the honey bush's more fruit (before luck), marigolds' more XP,
      -- the clover's luck (one of each at a time, so never two of a kind))
      select coalesce(sum(k.power_n) filter (where k.power = 'fruit'), 0), coalesce(sum(k.power_n) filter (where k.power = 'xp'), 0),
        coalesce(max(k.power_n) filter (where k.power = 'luck'), 1)::double precision
        into b_fruit, b_xp, b_luck from farm_crops k where k.id = any(coalesce(p.boosts, '{}'::text[]));
      extra := round(kept * b_fruit)::integer;
      kept := kept + extra;
      -- (luck: one roll a crop of half an hour or more, each chance × the soil's luck; picks are never lucky)
      lucky := false;
      if c.grow >= 1800 and coalesce(c.special, '') not in ('giant', 'plant', 'feed') then -- (update 49: grass never rolls luck) -- (stage 4e: a giant's harvest is its own reward; stage S: a special plant's too)
        roll := farm_luck_roll();
        for luck in select * from farm_mutations order by sort loop
          if roll < luck.chance * coalesce(t.luck, 1) * b_luck then lucky := true; exit; end if;
          roll := roll - luck.chance * coalesce(t.luck, 1) * b_luck;
        end loop;
      end if;
      if not lucky then luck := null; end if;
      got_item := coalesce(case when c.special = 'giant' then c.base end, c.id) || case when p.rare then '~rare' else '' end; -- (stage 4c: a rare crop's fruit; 4e: a giant's, its base crop's)
      if luck.kind is not null then
        kept := kept * luck.qty; -- (Bountiful, Abundant: ×2, ×3 the fruit kept)
        if luck.price > 1 then got_item := got_item || '~' || luck.kind; end if; -- (Plump, Glowing: their own fruit)
        insert into farm_found (owner, crop, what, first_at, n) values (me, c.id, luck.kind, at, 1)
          on conflict on constraint farm_found_pkey do update set n = farm_found.n + 1;
      end if;
      if kept > 0 then perform farm_give(me, got_item, kept); end if;
      -- (stage 4d: a precious crop's harvests kept: its first one is a keepsake on the Crop book's shelf)
      keep_new := false;
      if c.special in ('precious', 'giant', 'plant') then -- (stage 4e: a giant's too; stage S: a special plant's)
        insert into farm_found (owner, crop, what, first_at, n) values (me, c.id, c.special, at, 1)
          on conflict on constraint farm_found_pkey do update set n = farm_found.n + 1
          returning (farm_found.n = 1) into keep_new;
      end if;
      -- (stage S: the lantern tree's seeds with each harvest: power_n of your grade's day crop (the day's gift's crop))
      gift_seed := null;
      if c.power = 'seeds' then
        select k.id into gift_seed from farm_crops k where k.for_sale and k.rhythm = 'day' and k.harvests = 1 and k.level <= f.level
          order by k.level desc, k.sort limit 1;
        if gift_seed is not null then perform farm_give(me, 'seed.' || gift_seed, c.power_n::integer); end if;
      end if;
      -- (stage S: each harvest counts toward the special plants' challenges open at your level)
      perform farm_challenge_step(me, c, luck.kind is not null, f.level);
      -- (stage 4c: a rare crop harvested; golden: 2 golden beans)
      if p.rare then
        update farm_farms set rare_harvests_since = case when p.golden then 0 else rare_harvests_since + 1 end where owner = me;
        insert into farm_found (owner, crop, what, first_at, n) values (me, c.id, 'rare', at, 1)
          on conflict on constraint farm_found_pkey do update set n = farm_found.n + 1;
        if p.golden then
          perform farm_give(me, 'bean.golden', 2);
          insert into farm_found (owner, crop, what, first_at, n) values (me, c.id, 'golden', at, 1)
            on conflict on constraint farm_found_pkey do update set n = farm_found.n + 1;
        end if;
      end if;
      got_xp := round(c.xp * coalesce(t.xp, 1) * (1 + b_xp), 2); -- (stage S: marigolds' more XP)
      gained := gained + got_xp;
      perform farm_count(me, 'harvest', 1, today);
      perform farm_count(me, 'kind:' || c.id, 1, null);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'fruit', kept, 'picked', p.picked,
        'lost', round(c.fruit * coalesce(t.crop, 1))::integer - n, 'xp', got_xp, 'luck', luck.kind, 'item', got_item,
        'rare', p.rare, 'golden', p.rare and p.golden, 'beans', case when p.rare and p.golden then 2 else 0 end,
        'keepsake', coalesce(keep_new, false), 'extra', extra, 'boosts', to_jsonb(coalesce(p.boosts, '{}'::text[])),
        'seeds', case when gift_seed is null then null else jsonb_build_object('crop', gift_seed, 'n', c.power_n::integer) end));
      if p.cycle + 1 < c.harvests then
        p := farm_start(p, c, p.cycle + 1);
        update farm_plots set cycle = p.cycle, started = p.started, skip = 0, fed = 0, problems = p.problems, kinds = p.kinds, fixed = 0, tricks = 0, picked = 0,
          start_tier = p.start_tier, fast = false, boosts = p.boosts, rare = false, golden = false where owner = me and plot = pl;
      else
        update farm_plots set crop = null, cycle = 0, started = null, planted_day = null, skip = 0, fed = 0, problems = '{}', kinds = '{}', fixed = 0, tricks = 0, picked = 0,
          fast = false, boosts = '{}', rare = false, golden = false where owner = me and plot = pl;
      end if;
    elsif what = 'dig' then
      -- (before it sprouts (the seed stage of its first crop): the seed back, and the day's planted count back)
      if p.cycle = 0 and prog < stage_at[2] and c.special is distinct from 'plant' then -- (stage S: a special plant's seed never comes back)
        -- (stage 4c: a rare seed comes back rare; its golden roll undone (the promise kept: a golden one's count back to 19))
        perform farm_give(me, 'seed.' || c.id || case when p.rare then '~rare' else '' end, 1);
        if p.rare then update farm_farms set rare_held = p.golden where owner = me; end if; -- (its roll kept for the next)
        perform farm_count(me, 'plant', -1, p.planted_day);
        done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'seed', true));
      else
        done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'crop', c.id, 'seed', false));
      end if;
      update farm_plots set crop = null, cycle = 0, started = null, planted_day = null, skip = 0, fed = 0, problems = '{}', kinds = '{}', fixed = 0, tricks = 0, picked = 0,
        fast = false, boosts = '{}', rare = false, golden = false where owner = me and plot = pl;
    elsif what = 'feed' then
      if prog >= 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'ripe already')); continue; end if;
      st := 0;
      for i in 1 .. 4 loop
        if prog >= stage_at[i] - 1e-9 then st := i - 1; end if;
      end loop;
      if (p.fed & (1 << st)) <> 0 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'fed this stage')); continue; end if;
      -- (the rest of the stage, at most 4 hours, rounded half up as grow.js; under a second left: nothing to skip)
      add := round(least(14400, (stage_at[st + 2] - prog) * span)::numeric)::integer;
      if add < 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nearly ripe')); continue; end if;
      update farm_items set count = count - 1 where owner = me and item = 'fertiliser' and count >= 1;
      if not found then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'no fertiliser left')); continue; end if;
      update farm_plots set skip = skip + add, fed = fed | (1 << st) where owner = me and plot = pl;
      perform farm_count(me, 'feed', 1, today);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'skip', add));
    elsif what = 'feed_fast' then
      -- (fast fertiliser (stage 4a): 4 hours off at once (or all that's left), any stage; the problems that would have come
      -- in the time it skips are fixed with it (no XP: a bag never costs fruit to problems unseen); not on a crop with
      -- under half an hour left; stage L: as many bags as you have, no daily count)
      if prog >= 1 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'ripe already')); continue; end if;
      if c.special = 'plant' then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'special')); continue; end if; -- (stage S)
      if c.special = 'feed' then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'grass')); continue; end if; -- (update 51: never on grass)
      if (1 - prog) * span < 1800 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nearly ripe')); continue; end if;
      add := round(least(14400, (1 - prog) * span)::numeric)::integer;
      update farm_items set count = count - 1 where owner = me and item = 'fertiliser.fast' and count >= 1;
      if not found then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'no fast fertiliser left')); continue; end if;
      ahead := least(1, prog + add / span);
      n := 0;
      for i in 1 .. coalesce(array_length(p.problems, 1), 0) loop
        if p.problems[i] > prog + 1e-9 and p.problems[i] <= ahead + 1e-9 and (p.fixed & (1 << (i - 1))) = 0 then
          p.fixed := p.fixed | (1 << (i - 1));
          n := n + 1;
        end if;
      end loop;
      update farm_plots set skip = skip + add, fixed = p.fixed, fast = true where owner = me and plot = pl;
      perform farm_count(me, 'feed_fast', 1, today);
      done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'skip', add, 'fixed', n));
    end if;
  end loop;
  if what = 'tend' then update farm_farms set tend_day = today, tend_xp = tend_used where owner = me; end if;
  -- (who picked or tricked a crop that's gone (harvested, dug): no longer needed)
  if what in ('harvest', 'dig') then
    delete from farm_picks k where k.owner = me
      and not exists (select 1 from farm_plots q where q.owner = me and q.plot = k.plot and q.started = k.started);
    delete from farm_tricked k where k.owner = me
      and not exists (select 1 from farm_plots q where q.owner = me and q.plot = k.plot and q.started = k.started);
    -- (stage S: the gifts friends took from a special plant that's gone)
    delete from farm_gifts k where k.owner = me
      and not exists (select 1 from farm_plots q where q.owner = me and q.plot = k.plot and q.crop = k.crop and coalesce(q.planted_day, date '2000-01-01') = k.planted_day);
  end if;
  reached := farm_add_xp(me, gained, req);
  -- (stage 4c: the collections this harvest made ready to claim: said on its card)
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('done', done, 'skipped', skipped, 'levels', reached,
    'completed', case when what = 'harvest' then to_jsonb(array(select x from unnest(farm_ready_collections(me)) x where not x = any(ready0))) else '[]'::jsonb end));
end $$;
revoke execute on function farm_act(integer[], text, text, text) from public, anon;
grant execute on function farm_act(integer[], text, text, text) to authenticated;

-- ----- Helping a friend: a copy of 47's farm_help, a trick pulled for them (never your own) a tenth of their reward -----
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
  give integer := 0;
  done jsonb := '[]';
  skipped jsonb := '[]';
  reached jsonb;
  trk farm_tricked;
  t farm_tiers;
  hxp numeric := 0;
  hgold bigint := 0;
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
  if plot_list is null or cardinality(plot_list) = 0 or cardinality(plot_list) > 25 then raise exception 'Choose 1 to 25 plots.'; end if; -- (stage 4e: and the big bed)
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
    select * into t from farm_tiers where tier = p.tier;
    for i in 1 .. coalesce(array_length(p.problems, 1), 0) loop
      if p.problems[i] <= prog + 1e-9 and (p.fixed & (1 << (i - 1))) = 0 and not farm_trick_gone(p, c, i, at) then
        trk := null;
        if (p.tricks & (1 << (i - 1))) <> 0 then
          select * into trk from farm_tricked x where x.owner = friend_id and x.plot = pl and x.started = p.started and x.n = i - 1;
          if found and trk.friend = me then continue; end if; -- (update 58: never your own trick)
        end if;
        p.fixed := p.fixed | (1 << (i - 1));
        n := n + 1;
        if (p.tricks & (1 << (i - 1))) = 0 then nt := nt + 1;
        elsif trk.n is not null then
          -- (update 58: a friend's trick pulled as help: a tenth of the owner's reward, the helper's; its hold stops now)
          update farm_tricked x set pulled_at = farm_now() where x.owner = friend_id and x.plot = pl and x.started = p.started and x.n = i - 1;
          hxp := hxp + round(0.1 * round(0.05 * round(c.xp * coalesce(t.xp, 1), 2), 2), 2);
          hgold := hgold + round(0.1 * least(round(0.1 * c.fruit * c.sell), round(0.3 * trk.pay)));
        end if;
      end if;
    end loop;
    if n = 0 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nothing to tend')); continue; end if;
    update farm_plots set fixed = p.fixed where owner = friend_id and plot = pl;
    fixed_all := fixed_all + n;
    plain_all := plain_all + nt;
    done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'fixed', n));
  end loop;
  if fixed_all > 0 then
    give := plain_all; -- (stage L: 1 XP for each natural problem, no daily cap)
    perform farm_friend_count(me, friend_id, 'help_xp', give);
    perform farm_count(me, 'help', plain_all, today);
    insert into farm_log (owner, who, what, n, at) values (friend_id, me, 'help', fixed_all, at);
  end if;
  if hgold > 0 then perform farm_pay(me, 'gold', hgold, 'A trick pulled for a friend', req); end if;
  reached := farm_add_xp(me, give + hxp, req);
  return farm_answer(me, req, farm_visit_json(me, friend_id) || jsonb_build_object('done', done, 'skipped', skipped,
    'xp', give + hxp, 'trick_reward', jsonb_build_object('xp', hxp, 'gold', hgold), 'levels', reached, 'me', jsonb_build_object('level', (select level from farm_farms where owner = me),
      'xp', (select xp from farm_farms where owner = me), 'gold', (select balance from farm_wallet where owner = me and money = 'gold'))));
end $$;
revoke execute on function farm_help(uuid, integer[], text) from public, anon;
grant execute on function farm_help(uuid, integer[], text) to authenticated;

-- ----- The testers' panel: a copy of 55's farm_tester, every trick time moved with its crop -----
create or replace function farm_tester(tool text, arg jsonb, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  a jsonb;
  num numeric;
  n bigint;
  top integer;
  it text;
  h double precision := 0;
  lo double precision;
  hi double precision;
  mid double precision;
  shift interval;
  i integer;
  gp farm_plots;
  gc farm_crops;
  g double precision;
  grown integer := 0;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  if not exists (select 1 from farm_testers where user_id = me) then raise exception 'That''s for the farm''s testers only.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  if arg is null or jsonb_typeof(arg) <> 'object' then raise exception 'The farm can''t do that.'; end if;
  insert into farm_totals (owner, what, n) values (me, 'exchange', 1) on conflict (owner, what) do nothing;
  if tool = 'level' then
    -- (any level, up or down: its XP; no level's gold or gems paid)
    select max(level) into top from farm_levels;
    num := case when jsonb_typeof(arg -> 'n') = 'number' then (arg ->> 'n')::numeric end;
    if num is null or num <> trunc(num) or num < 1 or num > top then raise exception 'Choose a level from 1 to %.', top; end if;
    update farm_farms set level = num::integer, xp = (select total from farm_levels where level = num::integer) where owner = me;
  elsif tool = 'give' then
    num := case when jsonb_typeof(arg -> 'n') = 'number' then (arg ->> 'n')::numeric end;
    if arg ? 'deco' or arg ? 'ware' then num := 1; end if;
    if num is null or num <> trunc(num) or num < 1 or num > 1000000 then raise exception 'Choose 1 to 1,000,000.'; end if;
    n := num::bigint;
    if arg ? 'money' then
      if coalesce(arg ->> 'money', '') not in ('gold', 'gems', 'acorns') then raise exception 'The farm can''t do that.'; end if;
      perform farm_pay(me, arg ->> 'money', n, 'Testing', req);
    elsif arg ? 'item' then
      it := arg ->> 'item';
      if it is null or not (it in ('fertiliser', 'fertiliser.fast', 'bean.golden', 'trick.weed', 'trick.bug')
        or exists (select 1 from farm_crops c where it in ('seed.' || c.id, c.id, c.id || '~rare', 'seed.' || c.id || '~rare'))
        or exists (select 1 from farm_animal_kinds k where it in (k.good, k.good || '~giant'))) then
        raise exception 'There''s nothing like that.';
      end if;
      perform farm_give(me, it, n::integer);
    elsif arg ? 'ware' then
      -- (update 55: a ware, as the merchant gives it: in Build)
      if not exists (select 1 from farm_ware_kinds where id = arg ->> 'ware') then raise exception 'There''s nothing like that.'; end if;
      perform farm_ware_give(me, arg ->> 'ware', 'farm_testing');
    elsif arg ? 'deco' then
      if not exists (select 1 from farm_decoration_kinds where id = arg ->> 'deco') then raise exception 'There''s nothing like that.'; end if;
      if f.paddock is null then raise exception 'Get the paddock first: it''s in the Shop''s Ranch part.'; end if;
      insert into farm_decorations (owner, decoration, at) values (me, arg ->> 'deco', farm_now()) on conflict do nothing;
    else
      raise exception 'The farm can''t do that.';
    end if;
  elsif tool = 'merchant' then
    if f.paddock is null then raise exception 'Get the paddock first: it''s in the Shop''s Ranch part.'; end if;
    if arg ->> 'to' = 'here' then
      -- (a new visit from now, its stock fixed)
      perform farm_merchant_open(me);
      update farm_farms set merchant_from = farm_now(), merchant_until = farm_now() + interval '48 hours', merchant_clock = coalesce(merchant_clock, 0) + 1 where owner = me;
      perform farm_merchant_open(me);
    elsif arg ->> 'to' = 'away' then
      -- (gone now: the next at its gap from now)
      perform farm_merchant_open(me);
      update farm_farms set merchant_until = least(merchant_until, farm_now()), merchant_from = least(merchant_from, farm_now()) where owner = me;
    else
      raise exception 'The farm can''t do that.';
    end if;
  elsif tool = 'time' then
    -- (your farm's own times moved back together, so everything happens as it would have; days stay the real ones)
    if arg ->> 'hours' in ('1', '6', '24') then
      h := (arg ->> 'hours')::double precision;
    elsif arg ->> 'to' = 'ripe' and not exists (select 1 from farm_plots p join farm_crops c on c.id = p.crop where p.owner = me
        and p.crop is not null and p.started is not null and farm_progress(p, c, farm_now()) < 1) then
      h := 0; -- (every crop ripe already: nothing moved)
    elsif arg ->> 'to' = 'ripe' then
      lo := 0;
      hi := 168;
      for i in 1 .. 16 loop
        mid := (lo + hi) / 2;
        if exists (select 1 from farm_plots p join farm_crops c on c.id = p.crop where p.owner = me and p.crop is not null and p.started is not null
            and farm_progress(p, c, farm_now() + make_interval(secs => mid * 3600)) < 1) then
          lo := mid;
        else
          hi := mid;
        end if;
      end loop;
      h := ceil(hi * 60) / 60;
    else
      raise exception 'The farm can''t do that.';
    end if;
    shift := make_interval(secs => h * 3600);
    update farm_plots set started = started - shift where owner = me and started is not null;
    update farm_picks set started = started - shift where owner = me;
    update farm_tricked set started = started - shift, at = at - shift, pulled_at = pulled_at - shift where owner = me; -- (update 58: its times too)
    update farm_animals set grown_at = grown_at - shift, bought_at = bought_at - shift where owner = me;
    update farm_farms set settled_at = settled_at - shift, trough_out = trough_out - shift,
      merchant_from = merchant_from - shift, merchant_until = merchant_until - shift where owner = me;
    update farm_settings set food_until = food_until - shift where owner = me and food_until is not null;
  elsif tool = 'grow' then
    -- (update 54: every plant grown now: each plot's own start moved back by what it had left, its friends' picks and
    -- tricks with it; nothing else moves (animals, the trough, the merchant, the days))
    for gp in select * from farm_plots x where x.owner = me and x.crop is not null and x.started is not null loop
      select * into gc from farm_crops where id = gp.crop;
      g := farm_progress(gp, gc, farm_now());
      if g < 1 then
        -- (update 58: by its ripe time (its holds too): every time on the plot moved back so it's ripe now)
        shift := make_interval(secs => ceil(extract(epoch from (farm_ripe_at(gp, gc) - farm_now()))) + 1);
        update farm_picks set started = started - shift where owner = me and plot = gp.plot and started = gp.started;
        update farm_tricked set started = started - shift, at = at - shift, pulled_at = pulled_at - shift where owner = me and plot = gp.plot and started = gp.started;
        update farm_plots set started = started - shift where owner = me and plot = gp.plot;
        grown := grown + 1;
      end if;
    end loop;
  else
    raise exception 'The farm can''t do that.';
  end if;
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('tested', tool, 'hours', h, 'grown', grown));
end $$;
revoke execute on function farm_tester(text, jsonb, text) from public, anon;
grant execute on function farm_tester(text, jsonb, text) to authenticated;

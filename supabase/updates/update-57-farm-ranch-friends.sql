-- Sunrise: the Farm's stage 5c1: friends on the ranch: brushing and feeding (docs/design/GARDEN_FARM_PRD.md, "The contract:
-- stage 5c")
--
-- A real friend (friends a day, both played) can brush each grown animal in your paddock once a day (one brush waits at a
-- time: the next good it makes has a 1 in 25 chance of coming out giant) and put their own grass in your trough. Nothing
-- is taken from you; the helper gets helping XP and a share made new: one of a kind's goods every 20 brushes of it, a
-- thank-you egg every 10 grass. Logged as help, so Thank you works as for crop help.
-- Run it after update 56. Safe to run more than once. It copies 49's farm_ranch_settle and farm_visit_json, 51's
-- farm_collect and 56's farm_ranch_json: after running 49, 51 or 56 again, run this one again. In Supabase's SQL
-- editor choose "Run without RLS" if it asks: every table here turns it on itself.

-- (update 56 first: this copies its farm_ranch_json; stopped before anything changes when it isn't there)
do $$
begin
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'farm_animals' and column_name = 'look') then
    raise exception 'Run update 56 first (supabase/updates/update-56-farm-rare-looks.sql), then this one.';
  end if;
end $$;

-- ----- A friend's brush on an animal (waiting till its next good is made), and the goods made after one -----
alter table farm_animals add column if not exists brushed_by uuid references profiles (id) on delete set null;
alter table farm_animals add column if not exists boosted integer not null default 0 check (boosted >= 0);
-- (who brushed which animal on which day: once a day each; a farm's older days cleared as its animals are brushed; internal)
create table if not exists farm_brushes (
  owner uuid not null references profiles (id) on delete cascade,
  animal integer not null,
  who uuid not null references profiles (id) on delete cascade,
  day date not null,
  primary key (owner, animal, who, day)
);
alter table farm_brushes enable row level security;
revoke all on farm_brushes from authenticated, anon;
-- (a helper's brushes of each kind and grass fed, toward their shares: never expiring; internal)
create table if not exists farm_shares (
  helper uuid not null references profiles (id) on delete cascade,
  what text not null check (what ~ '^[a-z_]{1,30}$'),
  n integer not null default 0 check (n >= 0),
  primary key (helper, what)
);
alter table farm_shares enable row level security;
revoke all on farm_shares from authenticated, anon;
-- (the log: ranch help is help (Thank you as for crops), its kind a brush or a feed)
alter table farm_log drop constraint if exists farm_log_kind_check;
alter table farm_log add constraint farm_log_kind_check check (kind in ('weeds', 'bugs', 'brush', 'feed')) not valid;

-- ----- The settle: a copy of 49's, a waiting brush used by the next good made -----
create or replace function farm_ranch_settle(me uuid) returns void
language plpgsql volatile security definer set search_path = public as $$
declare
  f farm_farms;
  t bigint;
  e bigint;
  nxt bigint;
  rate bigint;
  tr bigint;
  to_ bigint;
  dt bigint;
  out_ bigint;
begin
  select * into f from farm_farms where owner = me;
  if not found or f.paddock is null or f.settled_at is null then return; end if;
  t := extract(epoch from f.settled_at)::bigint;
  e := floor(extract(epoch from farm_now()))::bigint;
  if e <= t then return; end if;
  tr := f.trough;
  out_ := case when f.trough_out is null then null else extract(epoch from f.trough_out)::bigint end;
  loop
    exit when t >= e;
    select coalesce(sum(k.eats), 0) into rate from farm_animals a join farm_animal_kinds k on k.kind = a.kind
      where a.owner = me and a.place = 'paddock' and extract(epoch from a.grown_at)::bigint <= t;
    select coalesce(min(extract(epoch from a.grown_at)::bigint), e) into nxt from farm_animals a
      where a.owner = me and a.place = 'paddock' and extract(epoch from a.grown_at)::bigint > t and extract(epoch from a.grown_at)::bigint < e;
    if rate = 0 then
      t := nxt;
      continue;
    end if;
    to_ := least(nxt, t + tr / rate);
    dt := to_ - t;
    if dt > 0 then
      -- (update 57: a waiting brush used by the next good made: that good's giant chance 1 in 25 when it's collected)
      update farm_animals a set goods = a.goods + (a.progress + dt) / k.every, progress = (a.progress + dt) % k.every,
          boosted = a.boosted + case when a.brushed_by is not null and (a.progress + dt) / k.every > 0 then 1 else 0 end,
          brushed_by = case when (a.progress + dt) / k.every > 0 then null else a.brushed_by end
        from farm_animal_kinds k where k.kind = a.kind and a.owner = me and a.place = 'paddock' and extract(epoch from a.grown_at)::bigint <= t;
      tr := tr - rate * dt;
    end if;
    if to_ < nxt then
      if out_ is null then out_ := to_; end if;
      exit;
    end if;
    t := to_;
  end loop;
  update farm_farms set trough = tr, settled_at = to_timestamp(e), trough_out = case when out_ is null then null else to_timestamp(out_) end where owner = me;
end $$;
revoke execute on function farm_ranch_settle(uuid) from public, anon, authenticated;

-- ----- Collecting: a copy of 51's, the goods made after a brush rolled at 1 in 25 -----
create or replace function farm_collect(animals integer[], req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  a jsonb;
  r record;
  got jsonb := '[]';
  total integer := 0;
  fresh boolean;
  gfresh boolean;
  since integer;
  giants integer;
  i integer;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  perform farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  perform farm_ranch_settle(me);
  for r in select x.id, x.name, x.goods, x.boosted, k.good, k.kind, k.acorns from farm_animals x join farm_animal_kinds k on k.kind = x.kind
      where x.owner = me and x.goods > 0 and (animals is null or x.id = any(animals)) order by x.id for update of x loop
    since := coalesce((select g.since from farm_giant_counts g where g.owner = me and g.kind = r.kind), 0);
    giants := 0;
    for i in 1 .. r.goods loop
      since := since + 1;
      -- (update 57: the goods made after a friend's brush first, each 1 in 25)
      if since >= 74 or farm_giant_roll() < (case when i <= r.boosted then 0.040000 else 0.020000 end) then
        giants := giants + 1;
        since := 0;
      end if;
    end loop;
    insert into farm_giant_counts (owner, kind, since) values (me, r.kind, since)
      on conflict (owner, kind) do update set since = excluded.since;
    if r.goods > giants then perform farm_give(me, r.good, r.goods - giants); end if;
    gfresh := false;
    if giants > 0 then
      perform farm_give(me, r.good || '~giant', giants);
      if r.acorns > 0 then perform farm_pay(me, 'acorns', giants::bigint * r.acorns, 'Giant goods', req); end if;
      insert into farm_found (owner, crop, what, first_at, n) values (me, r.good, 'giant_good', farm_now(), giants)
        on conflict on constraint farm_found_pkey do update set n = farm_found.n + excluded.n
        returning (farm_found.n = giants) into gfresh;
    end if;
    perform farm_count(me, 'kind:' || r.good, r.goods, null);
    total := total + r.goods;
    -- (each kind of goods' first: a keepsake on the Crop book's shelf)
    insert into farm_found (owner, crop, what, first_at, n) values (me, r.good, 'goods', farm_now(), 1)
      on conflict on constraint farm_found_pkey do update set n = farm_found.n + 1
      returning (farm_found.n = 1) into fresh;
    got := got || jsonb_build_array(jsonb_build_object('id', r.id, 'name', r.name, 'good', r.good, 'n', r.goods, 'first', fresh,
      'giants', giants, 'acorns', giants * r.acorns, 'giant_first', gfresh));
    update farm_animals set goods = 0, boosted = 0 where owner = me and id = r.id;
  end loop;
  perform farm_count(me, 'collect', total, farm_day());
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('collected', got));
end $$;
revoke execute on function farm_collect(integer[], text) from public, anon;
grant execute on function farm_collect(integer[], text) to authenticated;

-- ----- The ranch's JSON: a copy of 56's, each animal's waiting brush (who: to the owner only) and the goods made after one -----
create or replace function farm_ranch_json(owner_id uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select case when f.paddock is null then null else jsonb_build_object('paddock', f.paddock, 'trough', f.trough,
    'settled_at', extract(epoch from f.settled_at)::bigint, 'trough_out', case when f.trough_out is null then null else extract(epoch from f.trough_out)::bigint end,
    'room', 4 + 2 * f.paddock_room,
    'animals', coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'kind', a.kind, 'name', a.name, 'favourite', a.favourite,
      'grown_at', extract(epoch from a.grown_at)::bigint, 'place', a.place, 'progress', a.progress, 'goods', a.goods, 'look', a.look,
      -- (update 57: a waiting brush; who, only to the owner (a visitor never learns a third friend's name; blocked: "a
      -- friend"); the goods made after one)
      'brushed', a.brushed_by is not null,
      'brushed_by', case when a.brushed_by is null or auth.uid() is distinct from a.owner then null
        when is_blocked_between(a.owner, a.brushed_by) then 'A friend' else farm_name(a.brushed_by) end,
      'boosted', a.boosted) order by a.favourite desc, a.id)
      from farm_animals a where a.owner = f.owner), '[]'),
    'decorations', coalesce((select jsonb_agg(d.decoration order by k.sort) from farm_decorations d join farm_decoration_kinds k on k.id = d.decoration where d.owner = f.owner), '[]'),
    'brushes', true) end -- (update 57: friends on the ranch are here)
  from farm_farms f where f.owner = owner_id
$$;
revoke execute on function farm_ranch_json(uuid) from public, anon, authenticated;

-- ----- A friend's farm: a copy of 49's farm_visit_json, the animals you've brushed today and your shares -----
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
          'spotted', exists (select 1 from farm_picks k where k.owner = p.owner and k.plot = p.plot and k.started = p.started and k.friend = me and k.n = 0))) end || farm_gift_json(me, p) order by p.plot) from farm_plots p where p.owner = them), '[]'),
    'thanked', exists (select 1 from farm_friend_day where owner = me and friend = them and day = today and what = 'thanks'),
    'real', farm_real_friends(me, them),
    'ranch', farm_ranch_json(them), -- (update 49: their animals to see and pet; never settled by a visit)
    -- (update 57: the animals you've brushed there today, and your shares toward a good of your own)
    'ranch_me', jsonb_build_object(
      'brushed', coalesce((select jsonb_agg(b.animal order by b.animal) from farm_brushes b where b.owner = them and b.who = me and b.day = today), '[]'),
      'shares', coalesce((select jsonb_object_agg(x.what, x.n) from farm_shares x where x.helper = me), '{}')));
end $$;
revoke execute on function farm_visit_json(uuid, uuid) from public, anon, authenticated;

-- ----- Brushing a real friend's grown animal in their paddock: once a day from you, one waiting at a time -----
create or replace function farm_brush(friend_id uuid, animal integer, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  at timestamptz := farm_now();
  today date := farm_day();
  answered jsonb;
  a farm_animals;
  k farm_animal_kinds;
  n integer;
  given integer := 0;
  reached jsonb;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  perform farm_friend_ok(me, friend_id);
  if not exists (select 1 from farm_farms where owner = me) then raise exception 'Open your own farm first.'; end if;
  perform 1 from farm_farms where owner in (me, friend_id) order by owner for update;
  answered := farm_answered(me, req);
  if answered is not null then return answered; end if;
  if not farm_real_friends(me, friend_id) then
    raise exception 'You can brush a friend''s animals once you''ve been friends a day and you''ve both played your farms.';
  end if;
  -- (their ranch settled first: the brush waits for a good made after it)
  perform farm_ranch_settle(friend_id);
  select * into a from farm_animals x where x.owner = friend_id and x.id = farm_brush.animal for update;
  if not found then raise exception 'That animal isn''t on their ranch.'; end if;
  if a.place <> 'paddock' or a.grown_at > at then raise exception 'You can brush a grown animal in their paddock.'; end if;
  if exists (select 1 from farm_brushes b where b.owner = friend_id and b.animal = a.id and b.who = me and b.day = today) then
    raise exception 'You brushed % today already.', a.name;
  end if;
  if a.brushed_by is not null then raise exception 'Already brushed: % has a better chance with its next good.', a.name; end if;
  -- (as many a day from you on a farm as its paddock holds: swapping animals in from the meadow never brushes more)
  if (select count(*) from farm_brushes b where b.owner = friend_id and b.who = me and b.day = today) >= 4 + 2 * (select paddock_room from farm_farms where owner = friend_id) then
    raise exception 'You brushed as many as their paddock holds today.';
  end if;
  select * into k from farm_animal_kinds where kind = a.kind;
  update farm_animals set brushed_by = me where owner = friend_id and id = a.id;
  delete from farm_brushes where owner = friend_id and day < today; -- (only today's count: that farm's older rows go)
  insert into farm_brushes (owner, animal, who, day) values (friend_id, a.id, me, today);
  -- (your share: one of its kind's goods every 20 brushes of it, made new)
  insert into farm_shares (helper, what, n) values (me, a.kind, 1) on conflict (helper, what) do update set n = farm_shares.n + 1 returning farm_shares.n into n;
  if n % 20 = 0 then
    perform farm_give(me, k.good, 1);
    given := 1;
  end if;
  insert into farm_log (owner, who, what, crop, n, at, kind) values (friend_id, me, 'help', a.name, 1, at, 'brush');
  reached := farm_add_xp(me, 0.25, req);
  return farm_answer(me, req, farm_visit_json(me, friend_id) || jsonb_build_object('brushed', jsonb_build_object('id', a.id, 'name', a.name, 'kind', a.kind),
    'share', jsonb_build_object('what', a.kind, 'n', n, 'given', given, 'good', k.good), 'xp', 0.25, 'levels', reached,
    'me', jsonb_build_object('level', (select level from farm_farms where owner = me), 'xp', (select xp from farm_farms where owner = me),
      'items', coalesce((select jsonb_object_agg(item, count) from farm_items where owner = me and count > 0), '{}'))));
end $$;
revoke execute on function farm_brush(uuid, integer, text) from public, anon;
grant execute on function farm_brush(uuid, integer, text) to authenticated;

-- ----- Feeding a real friend's trough with your own grass (both kinds, grass first): never more than you have -----
create or replace function farm_feed_friend(friend_id uuid, n integer, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  at timestamptz := farm_now();
  answered jsonb;
  short integer;
  have integer;
  put integer;
  from_short integer;
  was integer;
  now_n integer;
  eggs integer := 0;
  reached jsonb;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  perform farm_friend_ok(me, friend_id);
  if not exists (select 1 from farm_farms where owner = me) then raise exception 'Open your own farm first.'; end if;
  perform 1 from farm_farms where owner in (me, friend_id) order by owner for update;
  answered := farm_answered(me, req);
  if answered is not null then return answered; end if;
  if not farm_real_friends(me, friend_id) then
    raise exception 'You can feed a friend''s animals once you''ve been friends a day and you''ve both played your farms.';
  end if;
  if (select paddock from farm_farms where owner = friend_id) is null then raise exception 'They haven''t a paddock yet.'; end if;
  short := coalesce((select x.count from farm_items x where x.owner = me and x.item = 'veg.grass'), 0);
  have := short + coalesce((select x.count from farm_items x where x.owner = me and x.item = 'veg.long_grass'), 0);
  put := coalesce(n, have);
  if put < 1 or put > have then raise exception 'You have % grass: grow some on your field.', have; end if;
  -- (their ranch settled first: a write that changes how much there is)
  perform farm_ranch_settle(friend_id);
  from_short := least(put, short);
  if from_short > 0 then perform farm_give(me, 'veg.grass', -from_short); end if;
  if put > from_short then perform farm_give(me, 'veg.long_grass', -(put - from_short)); end if;
  update farm_farms set trough = trough + put::bigint * 60000, trough_out = null where owner = friend_id;
  -- (your share: a thank-you egg every 10 grass, made new)
  was := coalesce((select x.n from farm_shares x where x.helper = me and x.what = 'grass'), 0);
  insert into farm_shares (helper, what, n) values (me, 'grass', put) on conflict (helper, what) do update set n = farm_shares.n + excluded.n returning farm_shares.n into now_n;
  eggs := now_n / 10 - was / 10;
  if eggs > 0 then perform farm_give(me, 'goods.egg', eggs); end if;
  insert into farm_log (owner, who, what, n, at, kind) values (friend_id, me, 'help', put, at, 'feed');
  reached := farm_add_xp(me, round(put * 0.10, 2), req);
  return farm_answer(me, req, farm_visit_json(me, friend_id) || jsonb_build_object('fed', put, 'eggs', eggs, 'grass_n', now_n,
    'xp', round(put * 0.10, 2), 'levels', reached,
    'me', jsonb_build_object('level', (select level from farm_farms where owner = me), 'xp', (select xp from farm_farms where owner = me),
      'items', coalesce((select jsonb_object_agg(item, count) from farm_items where owner = me and count > 0), '{}'))));
end $$;
revoke execute on function farm_feed_friend(uuid, integer, text) from public, anon;
grant execute on function farm_feed_friend(uuid, integer, text) to authenticated;

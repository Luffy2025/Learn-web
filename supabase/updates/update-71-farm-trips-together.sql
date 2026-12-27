-- Sunrise: trips together (docs/design/GARDEN_FARM_PRD.md, "The contract: stage 6c", 6c2, and "6c2 rewritten for travel
-- food"; the tasks: GARDEN_FARM_TASKS.md, "Stage 6c2")
--
-- When you send your pet overnight or for a day you can invite a real friend's pet. Your trip is rolled exactly as alone;
-- the invite goes if that place is open to your friend. They join for free in the first 30% of the trip: their pet goes
-- to the same place and comes home with yours. You get 1.5 times the trip's gold; they get half a trip's gold at their
-- level for the hours away, and half the rare seed's chance. Each of you gets a postcard of both pets at that place.
-- Supabase's GitHub link runs it when main gets the stage's page; by hand: after update 70. Safe to run more than once.
-- It copies 68's farm_trip_go, farm_trip_go_as, farm_trip_land and farm_trip_json: after running 68 again, run this one
-- again.

-- (update 70 first; stopped before anything changes when it isn't there)
do $$
begin
  if not exists (select 1 from pg_proc where proname = 'farm_let_go') then
    raise exception 'Run update 70 first (supabase/updates/update-70-farm-audit-2.sql), then this one.';
  end if;
end $$;

-- ----- Trips together: the invites, a trip's friend, the together postcards (no read policy: through the steps) -----
create table if not exists farm_trip_invites (
  inviter uuid primary key references profiles (id) on delete cascade,
  invitee uuid not null references profiles (id) on delete cascade,
  made timestamptz not null,
  declined boolean not null default false
);
create index if not exists farm_trip_invites_invitee on farm_trip_invites (invitee);
alter table farm_trip_invites enable row level security;
revoke all on farm_trip_invites from authenticated, anon;
alter table farm_trips add column if not exists with_friend uuid references profiles (id) on delete set null;
alter table farm_trips add column if not exists with_pet text check (with_pet is null or with_pet in ('cat', 'dog', 'bunny'));
create table if not exists farm_together_found (
  id bigint generated always as identity primary key,
  owner uuid not null references profiles (id) on delete cascade,
  place text not null references farm_places (id) on delete cascade,
  friend uuid references profiles (id) on delete set null,
  my_pet text not null check (my_pet in ('cat', 'dog', 'bunny')),
  their_pet text not null check (their_pet in ('cat', 'dog', 'bunny')),
  at timestamptz not null
);
create unique index if not exists farm_together_found_one on farm_together_found (owner, place, friend) nulls not distinct; -- (one a place a friend)
alter table farm_together_found enable row level security;
revoke all on farm_together_found from authenticated, anon;

-- (the share of a trip's time a friend can still join in: its first 30%)
create or replace function farm_trip_join_share() returns numeric language sql immutable as $$ select 0.3::numeric $$;
revoke execute on function farm_trip_join_share() from public, anon, authenticated;
-- (the last moment to join a trip)
create or replace function farm_trip_join_by(t farm_trips) returns timestamptz
language sql stable set search_path = public as $$
  select t.started + (t.back_at - t.started) * farm_trip_join_share()
$$;
revoke execute on function farm_trip_join_by(farm_trips) from public, anon, authenticated;
-- (the joiner's gold: half a once-a-day trip's worth at their level, for the whole hours away)
create or replace function farm_trip_join_gold(lvl integer, hours integer) returns bigint
language sql stable set search_path = public as $$
  select round(0.5 * coalesce((select b.worth from farm_trip_bags b where b.level = lvl and b.length = 'day'), 0) * hours / 20.0)::bigint
$$;
revoke execute on function farm_trip_join_gold(integer, integer) from public, anon, authenticated;

-- (what a trip to a given place finds: 68's roll with the place fixed (a friend's trip))
create or replace function farm_trip_roll_at(me uuid, lvl integer, hours numeric, started timestamptz, at_place text, out trip_place text, out trip_cards jsonb)
language plpgsql volatile security definer set search_path = public as $$
declare
  before numeric := coalesce((select t.n from farm_totals t where t.owner = me and t.what = 'trip_hours'), 0);
  per numeric := farm_trip_card_hours();
  due integer := floor((before + hours) / per) - floor(before / per);
  plain bigint := coalesce((select t.n from farm_totals t where t.owner = me and t.what = 'trip_plain'), 0);
  k integer;
  slot bigint;
  at bigint;
  c text;
  sv text;
  crop text;
  packets integer := 0;
  souvenir_taken boolean := false;
  taken text[] := '{}';
begin
  trip_cards := '[]';
  select p.id, p.crop into trip_place, crop from farm_places p where p.id = at_place; -- (update 71: the place given: a friend's trip)
  if trip_place is null then return; end if;
  for k in 1 .. greatest(due, 0) loop
    slot := floor(before / per) + k;
    at := floor(extract(epoch from started) + (slot * per - before) * 3600)::bigint;
    if exists (select 1 from farm_postcards q where q.place = trip_place and not (q.id = any(taken))
        and not exists (select 1 from farm_postcards_found x where x.owner = me and x.card = q.id)) then
      select q.id into c from farm_postcards q where q.place = trip_place order by random() limit 1;
      if not (c = any(taken)) and not exists (select 1 from farm_postcards_found x where x.owner = me and x.card = c) then taken := taken || c; end if;
      trip_cards := trip_cards || jsonb_build_array(jsonb_build_object('card', c, 'found', false, 'at', at));
      continue;
    end if;
    sv := null;
    if not souvenir_taken then
      select s.id into sv from farm_souvenirs s where s.place = trip_place
        and not exists (select 1 from farm_souvenirs_found y where y.owner = me and y.souvenir = s.id) order by s.sort limit 1;
    end if;
    if sv is not null then
      souvenir_taken := true;
      trip_cards := trip_cards || jsonb_build_array(jsonb_build_object('souvenir', sv, 'found', false, 'at', at));
      continue;
    end if;
    plain := plain + 1;
    if plain % farm_trip_spare_every() <> 0 and crop is not null then
      packets := packets + 1;
      trip_cards := trip_cards || jsonb_build_array(jsonb_build_object('seeds', crop, 'n', farm_trip_packet(), 'found', false, 'at', at));
    else
      select q.id into c from farm_postcards q where q.place = trip_place order by random() limit 1;
      trip_cards := trip_cards || jsonb_build_array(jsonb_build_object('card', c, 'found', false, 'at', at));
    end if;
  end loop;
  -- (the counts kept with the trip: a send that's refused afterwards undoes them with everything else)
  insert into farm_totals (owner, what, n) values (me, 'trip_plain', plain) on conflict (owner, what) do update set n = excluded.n;
  if packets > 0 then
    insert into farm_totals (owner, what, n) values (me, 'seeds:' || trip_place, packets) on conflict (owner, what) do update set n = farm_totals.n + excluded.n;
  end if;
end $$;
revoke execute on function farm_trip_roll_at(uuid, integer, numeric, timestamptz, text) from public, anon, authenticated;

-- (the invites you can join now: still out, not joined, inside its first 30%, real friends, your pet home, the place open
-- to you; not the ones you said Not this time to)
create or replace function farm_trip_invites_for(me uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('inviter', i.inviter, 'name', farm_friend_name(me, i.inviter), 'pet', t.pet,
      'place', t.place, 'place_name', p.name, 'back_at', t.back_at, 'join_by', farm_trip_join_by(t),
      'gold', farm_trip_join_gold(f.level, floor(extract(epoch from t.back_at - farm_now()) / 3600)::integer)) order by i.made), '[]'::jsonb)
  from farm_trip_invites i
  join farm_trips t on t.owner = i.inviter
  join farm_places p on p.id = t.place
  join farm_farms f on f.owner = me
  where i.invitee = me and not i.declined and not t.home and t.with_pet is null and farm_now() <= farm_trip_join_by(t)
    and t.back_at > farm_now() and farm_swap_ok(me, i.inviter) and p.level <= f.level and f.level >= farm_trip_level()
    and farm_home_pet(me) is not null
    and not exists (select 1 from farm_trips m where m.owner = me and not m.home and m.back_at > farm_now())
$$;
revoke execute on function farm_trip_invites_for(uuid) from public, anon, authenticated;

-- ----- Going: 68's farm_trip_go_as (a new trip alone, its old invite gone) and farm_trip_go (a friend invited) -----
create or replace function farm_trip_go_as(me uuid, len text, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  f farm_farms;
  a jsonb;
  t farm_trips;
  b farm_trip_bags;
  pet text;
  landed jsonb;
  need integer;
  have integer;
  roll record;
  started timestamptz := farm_now();
  rare text;
  rh numeric;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  if f.level < farm_trip_level() then raise exception 'Trips open at level %.', farm_trip_level(); end if;
  pet := farm_home_pet(me);
  if pet is null then raise exception 'Choose a pet in Your look first: it''s the one that goes travelling.'; end if;
  select * into t from farm_trips where owner = me for update;
  if found and not t.home and t.back_at > farm_now() then raise exception 'Your % is away on a trip.', t.pet; end if;
  if found and not t.home then landed := farm_trip_land(me, req); end if;
  select * into b from farm_trip_bags where level = f.level and length = len;
  if not found then raise exception 'The farm can''t do that.'; end if;
  need := farm_trip_food(len);
  have := coalesce((select x.count from farm_items x where x.owner = me and x.item = 'fruit.travel_berry'), 0);
  if have < need then raise exception 'Your pet needs % travel berries for that trip: you have %.', need, have; end if;
  roll := farm_trip_roll(me, f.level, b.hours, started);
  -- (a rare seed: its chance the trip's hours ÷ 100, or sure once 200 hours have passed without one)
  rh := coalesce((select x.n from farm_totals x where x.owner = me and x.what = 'trip_rare_hours'), 0) + b.hours;
  if farm_trip_rare_roll() < b.hours / farm_trip_rare_every() or rh >= farm_trip_rare_sure() then
    rare := farm_rare_crop(farm_day(), f.level);
    if rare is not null then rh := 0; end if;
  end if;
  insert into farm_totals (owner, what, n) values (me, 'trip_rare_hours', rh) on conflict (owner, what) do update set n = excluded.n;
  -- (taken last: everything above refuses before anything's spent)
  update farm_items set count = count - need where owner = me and item = 'fruit.travel_berry' and count >= need;
  if not found then raise exception 'Your pet needs % travel berries for that trip: you have %.', need, have; end if;
  delete from farm_trip_invites i where i.inviter = me; -- (update 71: a new trip: its old invite gone)
  insert into farm_trips (owner, pet, length, worth, started, back_at, place, cards, home, gold, rare)
    values (me, pet, len, 0, started, started + make_interval(secs => b.hours * 3600), roll.trip_place, roll.trip_cards, false, b.worth, rare)
    on conflict (owner) do update set pet = excluded.pet, length = excluded.length, worth = 0, started = excluded.started,
      back_at = excluded.back_at, place = excluded.place, cards = excluded.cards, home = false, gold = excluded.gold, rare = excluded.rare,
      with_friend = null, with_pet = null; -- (update 71: a trip alone till a friend joins)
  insert into farm_totals (owner, what, n) values (me, 'trip_hours', b.hours) on conflict (owner, what) do update set n = farm_totals.n + excluded.n;
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('sent', jsonb_build_object('length', len, 'back_at', started + make_interval(secs => b.hours * 3600),
    'place', roll.trip_place, 'place_name', (select p.name from farm_places p where p.id = roll.trip_place)), 'landed', landed));
end $$;
revoke execute on function farm_trip_go_as(uuid, text, text) from public, anon, authenticated;

create or replace function farm_trip_go(len text, invite_friend uuid, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  a jsonb;
  ft farm_trips;
  t farm_trips;
  flevel integer;
  plevel integer;
  inv jsonb;
begin
  if invite_friend is null then return farm_trip_go_as(me, len, req); end if;
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me); -- (its row first, then the farm's: every step's order)
  perform farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  -- (update 71: a friend invited: checked before anything's spent; only overnight and once-a-day trips)
  if len is null or len not in ('night', 'day') then raise exception 'Only overnight and once-a-day trips can take a friend.'; end if;
  if not farm_swap_ok(me, invite_friend) then raise exception 'You can invite real friends only: friends for a day who''ve both played their farms.'; end if;
  select f.level into flevel from farm_farms f where f.owner = invite_friend;
  if coalesce(flevel, 0) < farm_trip_level() then raise exception '% can travel from level %.', farm_name(invite_friend), farm_trip_level(); end if;
  if farm_home_pet(invite_friend) is null then raise exception '% hasn''t a pet to bring.', farm_name(invite_friend); end if;
  select * into ft from farm_trips x where x.owner = invite_friend;
  if found and not ft.home and ft.back_at > farm_now() then raise exception '%''s pet is away now.', farm_name(invite_friend); end if;
  -- (your trip exactly as alone: the invite never changes your finds)
  a := farm_trip_go_as(me, len, null);
  select * into t from farm_trips x where x.owner = me;
  select p.level into plevel from farm_places p where p.id = t.place;
  if plevel is not null and plevel <= flevel then
    insert into farm_trip_invites (inviter, invitee, made) values (me, invite_friend, farm_now())
      on conflict (inviter) do update set invitee = excluded.invitee, made = excluded.made, declined = false;
    inv := jsonb_build_object('state', 'sent', 'place', t.place, 'name', farm_name(invite_friend));
  else
    inv := jsonb_build_object('state', 'not_open', 'place', t.place, 'name', farm_name(invite_friend));
  end if;
  return farm_answer(me, req, a || farm_json(me) || jsonb_build_object('invite', inv)); -- (the farm read again: its trip says who's invited)
end $$;
revoke execute on function farm_trip_go(text, uuid, text) from public, anon;
grant execute on function farm_trip_go(text, uuid, text) to authenticated;

-- ----- Joining a friend's trip: free, in its first 30%; both farms locked in owner order -----
create or replace function farm_trip_join(inviter uuid, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  a jsonb;
  f farm_farms;
  inv farm_trip_invites;
  it farm_trips;
  mt farm_trips;
  mypet text;
  plevel integer;
  hours integer;
  started timestamptz := farm_now();
  roll record;
  jgold bigint;
  rare text;
  rh numeric;
  landed jsonb;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  if inviter is null or inviter = me then raise exception 'The farm can''t do that.'; end if;
  -- (an invite to you first, unlocked: nobody locks another's farm without one)
  if not exists (select 1 from farm_trip_invites i where i.inviter = farm_trip_join.inviter and i.invitee = me) and farm_answered(me, req) is null then raise exception 'That invite isn''t there any more.'; end if; -- (a request already answered: its answer below)
  perform 1 from farm_farms x where x.owner in (me, inviter) order by x.owner for update;
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  select * into f from farm_farms x where x.owner = me;
  if not found then raise exception 'Open your own farm first.'; end if;
  select * into inv from farm_trip_invites i where i.inviter = farm_trip_join.inviter and i.invitee = me for update;
  if not found or inv.declined then raise exception 'That invite isn''t there any more.'; end if;
  select * into it from farm_trips t where t.owner = farm_trip_join.inviter for update;
  if not found or it.home or it.back_at <= farm_now() or it.with_pet is not null then raise exception 'That trip can''t be joined now.'; end if;
  if farm_now() > farm_trip_join_by(it) then raise exception 'Too late to join: friends join in the first part of a trip.'; end if;
  if not farm_swap_ok(me, farm_trip_join.inviter) then raise exception 'You can join real friends only: friends for a day who''ve both played their farms.'; end if;
  if f.level < farm_trip_level() then raise exception 'Trips open at level %.', farm_trip_level(); end if;
  select p.level into plevel from farm_places p where p.id = it.place;
  if plevel is null or f.level < plevel then raise exception 'That place opens at level %.', coalesce(plevel, 0); end if;
  mypet := farm_home_pet(me);
  if mypet is null then raise exception 'Choose a pet in Your look first: it''s the one that goes travelling.'; end if;
  select * into mt from farm_trips t where t.owner = me for update;
  if found and not mt.home and mt.back_at > farm_now() then raise exception 'Your % is away on a trip.', mt.pet; end if;
  if found and not mt.home then landed := farm_trip_land(me, req); end if;
  hours := floor(extract(epoch from it.back_at - started) / 3600)::integer;
  if hours < 1 then raise exception 'Too late to join: friends join in the first part of a trip.'; end if;
  roll := farm_trip_roll_at(me, f.level, hours, started, it.place);
  jgold := farm_trip_join_gold(f.level, hours);
  -- (half the rare seed's chance; half the hours toward the sure one)
  rh := coalesce((select x.n from farm_totals x where x.owner = me and x.what = 'trip_rare_hours'), 0) + floor(hours / 2.0);
  if farm_trip_rare_roll() < 0.5 * hours / farm_trip_rare_every() or rh >= farm_trip_rare_sure() then
    rare := farm_rare_crop(farm_day(), f.level);
    if rare is not null then rh := 0; end if;
  end if;
  insert into farm_totals (owner, what, n) values (me, 'trip_rare_hours', rh) on conflict (owner, what) do update set n = excluded.n;
  insert into farm_trips (owner, pet, length, worth, started, back_at, place, cards, home, gold, rare, with_friend, with_pet)
    values (me, mypet, it.length, 0, started, it.back_at, it.place, roll.trip_cards, false, jgold, rare, farm_trip_join.inviter, it.pet)
    on conflict (owner) do update set pet = excluded.pet, length = excluded.length, worth = 0, started = excluded.started,
      back_at = excluded.back_at, place = excluded.place, cards = excluded.cards, home = false, gold = excluded.gold, rare = excluded.rare,
      with_friend = excluded.with_friend, with_pet = excluded.with_pet;
  insert into farm_totals (owner, what, n) values (me, 'trip_hours', hours) on conflict (owner, what) do update set n = farm_totals.n + excluded.n;
  -- (theirs: 1.5 × its gold, written now (a joiner who goes later doesn't take it away); you with them)
  update farm_trips x set gold = round(x.gold * 1.5), with_friend = me, with_pet = mypet where x.owner = farm_trip_join.inviter;
  delete from farm_trip_invites i where i.invitee = me;
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('joined', jsonb_build_object('place', it.place,
    'place_name', (select p.name from farm_places p where p.id = it.place), 'back_at', it.back_at, 'gold', jgold,
    'name', farm_friend_name(me, farm_trip_join.inviter), 'pet', it.pet), 'landed', landed));
end $$;
revoke execute on function farm_trip_join(uuid, text) from public, anon;
grant execute on function farm_trip_join(uuid, text) to authenticated;

-- (Not this time: hidden from you; nothing said to them. Your invites whose trips are over gone too)
create or replace function farm_trip_decline(inviter uuid, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  a jsonb;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  perform farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  update farm_trip_invites i set declined = true where i.inviter = farm_trip_decline.inviter and i.invitee = me;
  delete from farm_trip_invites i where i.invitee = me
    and not exists (select 1 from farm_trips t where t.owner = i.inviter and not t.home and t.back_at > farm_now());
  return farm_answer(me, req, farm_json(me));
end $$;
revoke execute on function farm_trip_decline(uuid, text) from public, anon;
grant execute on function farm_trip_decline(uuid, text) to authenticated;

-- (Go's list: real friends at trip level with a pet at home)
create or replace function farm_trip_friends() returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  return coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'name', farm_name(x.id), 'pet', x.pet, 'level', x.level) order by lower(farm_name(x.id)))
    from (select f.owner as id, f.level, farm_home_pet(f.owner) as pet
      from friendships fr
      join farm_farms f on f.owner = case when fr.requester = me then fr.addressee else fr.requester end
      where fr.status = 'accepted' and (fr.requester = me or fr.addressee = me) and farm_swap_ok(me, f.owner)
        and f.level >= farm_trip_level()
        and not exists (select 1 from farm_trips t where t.owner = f.owner and not t.home and t.back_at > farm_now())) x
    where x.pet is not null), '[]'::jsonb);
end $$;
revoke execute on function farm_trip_friends() from public, anon;
grant execute on function farm_trip_friends() to authenticated;

-- (your together postcards: the album's seventh tiles)
create or replace function farm_together() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  me uuid := auth.uid();
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('place', g.place, 'name', farm_friend_name(me, g.friend), 'my_pet', g.my_pet,
    'their_pet', g.their_pet, 'at', g.at) order by g.at desc) from farm_together_found g where g.owner = me), '[]'::jsonb);
end $$;
revoke execute on function farm_together() from public, anon;
grant execute on function farm_together() to authenticated;

-- ----- Coming home: 68's farm_trip_land, the together postcard -----
create or replace function farm_trip_land(me uuid, req text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  t farm_trips;
  r jsonb;
  tog jsonb := null; -- (update 71: the together postcard)
begin
  select * into t from farm_trips where owner = me for update;
  if not found or t.home or t.back_at > farm_now() then return null; end if;
  r := farm_trip_find(me, t.back_at, req);
  -- (update 68: its gold and its rare seed, at home (a trip sent before 68: none))
  if t.gold > 0 then perform farm_pay(me, 'gold', t.gold, 'Your pet''s trip', req); end if;
  if t.rare is not null then perform farm_give(me, 'seed.' || t.rare || '~rare', 1); end if;
  -- (update 71: a trip together (its friend's pet the sign: kept if the friend's account goes): the postcard of you both,
  -- one a place a friend, the newest kept)
  if t.with_pet is not null and t.place is not null then
    delete from farm_together_found g where g.owner = me and g.place = t.place and g.friend is not distinct from t.with_friend;
    insert into farm_together_found (owner, place, friend, my_pet, their_pet, at) values (me, t.place, t.with_friend, t.pet, t.with_pet, t.back_at);
    tog := jsonb_build_object('place', t.place, 'name', farm_friend_name(me, t.with_friend), 'pet', t.pet, 'their_pet', t.with_pet);
  end if;
  delete from farm_trip_invites i where i.inviter = me;
  update farm_trips set home = true, with_friend = null, with_pet = null where owner = me;
  return jsonb_build_object('pet', t.pet, 'place', t.place, 'place_name', (select p.name from farm_places p where p.id = t.place),
    'cards', (select coalesce(jsonb_agg(c ->> 'card'), '[]') from jsonb_array_elements(t.cards) c where c ? 'card'),
    'souvenirs', (select coalesce(jsonb_agg(c ->> 'souvenir'), '[]') from jsonb_array_elements(t.cards) c where c ? 'souvenir'),
    'seeds', (select coalesce(jsonb_agg(jsonb_build_object('crop', c ->> 'seeds', 'n', (c ->> 'n')::integer)), '[]') from jsonb_array_elements(t.cards) c where c ? 'seeds'),
    'gems', r -> 'gems', 'gold', t.gold, 'rare', t.rare, 'together', tog);
end $$;
revoke execute on function farm_trip_land(uuid, text) from public, anon, authenticated;

-- ----- The trip as the page sees it: 68's farm_trip_json, `together`, the invites, who it's with -----
create or replace function farm_trip_json(me uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('pet', farm_home_pet(me), 'level', farm_trip_level(),
    -- (update 67: swaps are here (the page's sign); offers to you that can still happen, from friends you haven't turned off)
    'swaps', true,
    -- (update 68: travel food is here (the page's sign); the travel berries you hold)
    -- (update 71: trips together are here (the page's sign); the invites you can join now)
    'together', true, 'invites', farm_trip_invites_for(me),
    'food', true, 'berries', coalesce((select x.count from farm_items x where x.owner = me and x.item = 'fruit.travel_berry'), 0),
    'swaps_waiting', (select count(*) from farm_swaps s where s.to_id = me and farm_swap_live(s)),
    'out', (select jsonb_build_object('pet', t.pet, 'length', t.length, 'started', t.started, 'back_at', t.back_at, 'place', t.place,
      'home', t.home,
      'with', case when t.with_pet is not null and not t.home then jsonb_build_object('name', farm_friend_name(me, t.with_friend), 'pet', t.with_pet) end,
      'invited', (select jsonb_build_object('name', farm_friend_name(me, i.invitee)) from farm_trip_invites i where i.inviter = me and not t.home and t.with_pet is null and farm_now() <= farm_trip_join_by(t)),
      'found', (select coalesce(jsonb_agg(c ->> 'card'), '[]') from jsonb_array_elements(t.cards) c where c ? 'card' and (c ->> 'found')::boolean),
      'souvenirs', (select coalesce(jsonb_agg(c ->> 'souvenir'), '[]') from jsonb_array_elements(t.cards) c where c ? 'souvenir' and (c ->> 'found')::boolean),
      'seeds', (select coalesce(jsonb_agg(jsonb_build_object('crop', c ->> 'seeds', 'n', (c ->> 'n')::integer)), '[]') from jsonb_array_elements(t.cards) c where c ? 'seeds' and (c ->> 'found')::boolean))
      from farm_trips t where t.owner = me))
$$;
revoke execute on function farm_trip_json(uuid) from public, anon, authenticated;

-- Sunrise: the Farm's stage 6c1: swapping spare postcards with friends (docs/design/GARDEN_FARM_PRD.md, "The contract:
-- stage 6c")
--
-- A spare postcard (one your pet has found more than once) swapped with a real friend's, one for one, from any place: a
-- friend further along can swap you a postcard from a place above your level (shown in the album as a peek; its place's
-- gems come once you reach it). You offer, they say yes or no; an offer lasts 3 days, then lapses by itself; one offer
-- to each friend at a time; after a no, that pair of cards can't be offered again; offers can be turned off from one
-- friend. Real friends only, at every step. Supabase's GitHub link runs it when main gets the stage's page
-- (supabase/migrations); by hand: after update 66. Safe to run more than once. It copies 66's farm_trip_find and
-- farm_trip_json, 63's farm_album and farm_get, and 38's farm_add_xp: after running any update that has them again, run
-- this one again.

-- (update 66 first; stopped before anything changes when it isn't there)
do $$
begin
  if not exists (select 1 from pg_proc where proname = 'farm_trip_seed_place') then
    raise exception 'Run update 66 first (supabase/updates/update-66-farm-travel-crops.sql), then this one.';
  end if;
end $$;

-- ----- Swaps: offers (no read policy: only the farm's own functions read them; a deleted account's side `null`, the
-- other's row kept as "a friend"), the pairs said no to (kept: that pair can't be offered again), offers turned off from
-- a friend; a postcard given by a friend (`given`, and who while their account's there) -----
create table if not exists farm_swaps (
  id bigint generated always as identity primary key,
  from_id uuid references profiles (id) on delete set null,
  to_id uuid references profiles (id) on delete set null,
  give text not null references farm_postcards (id) on delete cascade,
  take text not null references farm_postcards (id) on delete cascade,
  made timestamptz not null,
  state text not null default 'open' check (state in ('open', 'swapped', 'declined', 'lapsed', 'gone')),
  answered_at timestamptz,
  went text, -- (gone: the postcard that went to another friend)
  gems_from integer not null default 0 check (gems_from >= 0),
  gems_to integer not null default 0 check (gems_to >= 0)
);
alter table farm_swaps enable row level security;
create index if not exists farm_swaps_from on farm_swaps (from_id);
create index if not exists farm_swaps_to on farm_swaps (to_id);
create index if not exists farm_swaps_answered on farm_swaps (answered_at);
create index if not exists farm_swaps_made on farm_swaps (made);
create table if not exists farm_swap_nos (
  offerer uuid not null references profiles (id) on delete cascade,
  friend uuid not null references profiles (id) on delete cascade,
  give text not null references farm_postcards (id) on delete cascade,
  take text not null references farm_postcards (id) on delete cascade,
  primary key (offerer, friend, give, take)
);
alter table farm_swap_nos enable row level security;
create table if not exists farm_swap_blocks (
  owner uuid not null references profiles (id) on delete cascade,
  friend uuid not null references profiles (id) on delete cascade,
  primary key (owner, friend)
);
alter table farm_swap_blocks enable row level security;
alter table farm_postcards_found add column if not exists given boolean not null default false;
alter table farm_postcards_found add column if not exists given_by uuid references profiles (id) on delete set null;

-- (an offer lasts 3 days (the numbers model's SWAP.days))
create or replace function farm_swap_days() returns integer language sql immutable as $$ select 3 $$;

-- (who may swap (and, 6c2, travel together): friends a day who've both played their farms, nobody blocked, nobody
-- restricted, both farms made and open to friends. True or false: lists and counts use it; each step says its own words)
create or replace function farm_swap_ok(me uuid, them uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(me is not null and them is not null and me <> them
    and are_friends(me, them) and farm_real_friends(me, them)
    and not is_blocked_between(me, them) and not is_restricted(me) and not is_restricted(them)
    and exists (select 1 from farm_farms where owner = me) and exists (select 1 from farm_farms where owner = them)
    and farm_open_to_friends(me) and farm_open_to_friends(them), false)
$$;
revoke execute on function farm_swap_ok(uuid, uuid) from public, anon, authenticated;

-- (a friend's name while you're still friends and nobody's blocked; otherwise "a friend" (a deleted account too))
create or replace function farm_friend_name(me uuid, them uuid) returns text
language sql stable security definer set search_path = public as $$
  select case when them is not null and me is not null and are_friends(me, them) and not is_blocked_between(me, them) then farm_name(them) else 'a friend' end
$$;
revoke execute on function farm_friend_name(uuid, uuid) from public, anon, authenticated;

-- (an offer that can still happen: open, made less than 3 days ago, the two still free to swap, offers not turned off)
create or replace function farm_swap_live(s farm_swaps) returns boolean
language sql stable security definer set search_path = public as $$
  select s.state = 'open' and s.made > farm_now() - make_interval(days => farm_swap_days()) and farm_swap_ok(s.from_id, s.to_id)
    and not exists (select 1 from farm_swap_blocks b where b.owner = s.to_id and b.friend = s.from_id)
$$;
revoke execute on function farm_swap_live(farm_swaps) from public, anon, authenticated;

-- (a place's gems: every place open to you (its level reached) whose postcards are all found and not paid yet: paid now,
-- once (a find, a swap, a level-up, opening the farm). A set completed at a place above your level waits for it)
create or replace function farm_place_gems(me uuid, req text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  pl farm_places;
  paid jsonb := '[]'::jsonb;
  lvl integer := coalesce((select f.level from farm_farms f where f.owner = me), 0);
begin
  for pl in select p.* from farm_places p where p.level <= lvl
      and exists (select 1 from farm_postcards q where q.place = p.id)
      and not exists (select 1 from farm_postcards q where q.place = p.id and not exists (select 1 from farm_postcards_found x where x.owner = me and x.card = q.id))
      and not exists (select 1 from farm_claims k where k.owner = me and k.what = 'place:' || p.id)
      order by p.level, p.sort loop
    insert into farm_claims (owner, what, at) values (me, 'place:' || pl.id, farm_now());
    if pl.gems > 0 then perform farm_pay(me, 'gems', pl.gems, 'A place''s postcards', req); end if;
    paid := paid || jsonb_build_array(jsonb_build_object('place', pl.id, 'gems', pl.gems));
  end loop;
  return paid;
end $$;
revoke execute on function farm_place_gems(uuid, text) from public, anon, authenticated;

-- ----- The finds, a level-up and opening the farm: a place's gems by farm_place_gems -----
-- (66's, update 67's copy: its gems by farm_place_gems (below); 65's, and: a packet of seeds found (held, as bought seeds are: planted from them), by mail too (as postcards come);
-- the answer's `seeds` ({crop, n}) beside `cards` and `souvenirs`)
create or replace function farm_trip_find(me uuid, upto timestamptz, req text, mail boolean default false) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  t farm_trips;
  c jsonb;
  got jsonb := '[]'::jsonb;
  sgot jsonb := '[]'::jsonb;
  pgot jsonb := '[]'::jsonb;
  kept jsonb := '[]'::jsonb;
  gems integer := 0;
  it text;
begin
  select * into t from farm_trips where owner = me for update;
  if not found or t.home or (mail and t.back_at <= farm_now()) then return jsonb_build_object('cards', '[]'::jsonb, 'souvenirs', '[]'::jsonb, 'seeds', '[]'::jsonb, 'gems', 0); end if;
  for c in select * from jsonb_array_elements(t.cards) loop
    -- (a postcard or a spare (`card`), a packet (`seeds`), or a souvenir (never by mail); any other kind left as it is)
    if not (c ->> 'found')::boolean and (c ->> 'at')::bigint <= floor(extract(epoch from upto)) and (c ? 'card' or c ? 'seeds' or (c ? 'souvenir' and not mail)) then
      if c ? 'seeds' then
        perform farm_give(me, 'seed.' || (c ->> 'seeds'), (c ->> 'n')::integer);
        pgot := pgot || jsonb_build_array(jsonb_build_object('crop', c ->> 'seeds', 'n', (c ->> 'n')::integer));
      elsif c ? 'souvenir' then
        insert into farm_souvenirs_found (owner, souvenir, pet, at) values (me, c ->> 'souvenir', t.pet, farm_now()) on conflict (owner, souvenir) do nothing;
        sgot := sgot || jsonb_build_array(c ->> 'souvenir');
        it := (select s.item from farm_souvenirs s where s.id = c ->> 'souvenir');
        if it is not null then perform earn_item(me, it, 'farm_trip'); end if;
      else
        insert into farm_postcards_found (owner, card, n, pet, first_at) values (me, c ->> 'card', 1, t.pet, farm_now())
          on conflict (owner, card) do update set n = farm_postcards_found.n + 1;
        got := got || jsonb_build_array(c ->> 'card');
      end if;
      c := c || '{"found": true}'::jsonb;
    end if;
    kept := kept || jsonb_build_array(c);
  end loop;
  update farm_trips set cards = kept where owner = me;
  -- (update 67: a place's gems by farm_place_gems: an open place's set, as before; a set swapped whole above your level waits)
  gems := coalesce((select sum((e ->> 'gems')::integer) from jsonb_array_elements(farm_place_gems(me, req)) e), 0);
  return jsonb_build_object('cards', got, 'souvenirs', sgot, 'seeds', pgot, 'gems', gems);
end $$;
revoke execute on function farm_trip_find(uuid, timestamptz, text, boolean) from public, anon, authenticated;

-- (38's, update 67's copy: a level opening a place whose postcards are all found pays its gems. XP in: the farm's level goes up as far as it reaches, each level paying its gold and gems; the levels reached)
create or replace function farm_add_xp(me uuid, gained numeric, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  f farm_farms;
  l farm_levels;
  reached jsonb := '[]';
  sets jsonb;
begin
  if gained <= 0 then return reached; end if;
  update farm_farms set xp = xp + gained where owner = me returning * into f;
  for l in select * from farm_levels where level > f.level and total <= f.xp order by level loop
    perform farm_pay(me, 'gold', l.gold, 'Level ' || l.level, req);
    perform farm_pay(me, 'gems', l.gems, 'Level ' || l.level, req);
    update farm_farms set level = l.level where owner = me;
    -- (update 67: a place whose postcards were all found already (swapped from friends) opens with this level: its gems,
    -- said with the level (`places`, beside: an older page reads the rest as before))
    sets := farm_place_gems(me, req);
    reached := reached || jsonb_build_array(jsonb_build_object('level', l.level, 'gold', l.gold, 'gems', l.gems)
      || case when jsonb_array_length(sets) > 0 then jsonb_build_object('places', sets) else '{}'::jsonb end);
  end loop;
  return reached;
end $$;
revoke execute on function farm_add_xp(uuid, numeric, text) from public, anon, authenticated;

-- ----- Opening your farm: 63's farm_get (59's, a trip's postcards found while it's away); update 67's copy: old swap
-- offers deleted, a place's gems paid once it's open -----
create or replace function farm_get() returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  r record;
  rewards jsonb := '[]';
  opened jsonb; -- (stage A: gifts from Sunrise opened)
  mail jsonb; -- (update 63: postcards come while your pet's away)
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  insert into farm_farms (owner, room_at, made_at, made_day) values (me, farm_now(), farm_now(), farm_day())
    on conflict (owner) do nothing;
  if found then
    insert into farm_plots (owner, plot) select me, g from generate_series(0, 5) g on conflict do nothing;
    perform farm_pay(me, 'gold', 6000, 'A new farm', null);
    perform farm_pay(me, 'gems', 0, 'A new farm', null);
    perform farm_give(me, 'seed.veg.potato', 6);
    perform farm_give(me, 'seed.veg.radish', 12);
  end if;
  perform farm_lock(me);
  perform farm_ranch_settle(me); -- (update 49: the ranch's goods built up since, settled first)
  perform farm_merchant_open(me); -- (update 51: the merchant's days: today's counted on opening)
  opened := sunrise_gift_open(me); -- (stage A: gifts from Sunrise, each opened once)
  -- (update 41: an invite's reward, settled only in the inviter's own call: a friend you invited has played their farm on
  -- 3 days, and you're real friends (not blocked either way); 2 bags of fertiliser and 10 gems; at most 5 in all)
  for r in select i.invitee from farm_invites i where i.inviter = me and i.rewarded_at is null
      and coalesce((select t.n from farm_totals t where t.owner = i.invitee and t.what = 'days'), 0) >= 3
      and farm_real_friends(me, i.invitee) and not is_blocked_between(me, i.invitee) order by i.at loop
    exit when (select count(*) from farm_invites x where x.inviter = me and x.rewarded_at is not null) >= 5;
    update farm_invites set rewarded_at = farm_now() where inviter = me and invitee = r.invitee;
    perform farm_give(me, 'fertiliser', 2);
    perform farm_pay(me, 'gems', 10, 'Thanks for inviting a friend', null);
    rewards := rewards || jsonb_build_array(farm_name(r.invitee));
  end loop;
  -- (update 41: the welcome back, offered when it's earned (farm_offer_welcome))
  perform farm_offer_welcome(me);
  -- (keeping only what's needed: the ledger 90 days, answers a day, the day's counts 8 days; and everyone's farm logs 7
  -- days and friends' day counts 8, whoever opens a farm: a player who stops playing doesn't keep collecting who visited)
  delete from farm_ledger where owner = me and at < farm_now() - interval '90 days';
  delete from farm_requests where owner = me and at < farm_now() - interval '1 day';
  delete from farm_counts where owner = me and day < farm_day() - 8;
  delete from farm_log where at < farm_now() - interval '7 days';
  delete from farm_friend_day where day < farm_day() - 8;
  -- (update 67: swap offers answered, lapsed or gone more than 7 days ago, any made more than 10 days ago, and any whose
  -- two players' accounts are both gone: everyone's)
  delete from farm_swaps where (state <> 'open' and answered_at < farm_now() - interval '7 days') or made < farm_now() - interval '10 days'
    or (from_id is null and to_id is null);
  -- (update 63: a trip's postcards whose time has come while it's away: found now, said once)
  mail := farm_trip_find(me, farm_now(), null, true);
  perform farm_place_gems(me, null); -- (update 67: a set whose place opened by the testers' level tool)
  return farm_json(me) || jsonb_build_object('invite_rewards', rewards, 'sunrise_gifts', opened -> 'gifts', 'sunrise_levels', opened -> 'levels', 'trip_mail', mail);
end $$;
revoke execute on function farm_get() from public, anon;
grant execute on function farm_get() to authenticated;

-- ----- The album and the trip as the page sees them -----
-- (63's, update 67's copy: a postcard a friend gave you says so (`given`, and their name while you're still friends). The album: the postcards you've found, each its count, the pet that found it first and when)
create or replace function farm_album() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce((select jsonb_agg(jsonb_build_object('card', x.card, 'n', x.n, 'pet', x.pet, 'first_at', x.first_at,
      'given', x.given, 'given_by', case when x.given then farm_friend_name(auth.uid(), x.given_by) end) order by x.first_at)
    from farm_postcards_found x where x.owner = auth.uid()), '[]')
$$;
revoke execute on function farm_album() from public, anon;
grant execute on function farm_album() to authenticated;

-- (66's, update 67's copy: `swaps` and `swaps_waiting`; 65's, and its packets once found (`seeds`: {crop, n}))
create or replace function farm_trip_json(me uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('pet', farm_home_pet(me), 'level', farm_trip_level(),
    -- (update 67: swaps are here (the page's sign); offers to you that can still happen, from friends you haven't turned off)
    'swaps', true,
    'swaps_waiting', (select count(*) from farm_swaps s where s.to_id = me and farm_swap_live(s)),
    'out', (select jsonb_build_object('pet', t.pet, 'length', t.length, 'started', t.started, 'back_at', t.back_at, 'place', t.place,
      'home', t.home,
      'found', (select coalesce(jsonb_agg(c ->> 'card'), '[]') from jsonb_array_elements(t.cards) c where c ? 'card' and (c ->> 'found')::boolean),
      'souvenirs', (select coalesce(jsonb_agg(c ->> 'souvenir'), '[]') from jsonb_array_elements(t.cards) c where c ? 'souvenir' and (c ->> 'found')::boolean),
      'seeds', (select coalesce(jsonb_agg(jsonb_build_object('crop', c ->> 'seeds', 'n', (c ->> 'n')::integer)), '[]') from jsonb_array_elements(t.cards) c where c ? 'seeds' and (c ->> 'found')::boolean))
      from farm_trips t where t.owner = me))
$$;
revoke execute on function farm_trip_json(uuid) from public, anon, authenticated;

-- ----- The Swaps place's reads: your real friends with spares; a friend's spares and yours; your offers -----
-- (friends you may swap with who have spares and haven't turned off offers from you: each their spares and how many are
-- new for you; and friends you've turned off (marked `off`), so the switch can turn them back on)
create or replace function farm_swap_friends() returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  return coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'name', farm_name(x.id), 'level', x.level, 'spares', x.spares,
        'new_for_you', x.fresh, 'off', x.off) order by x.off, x.fresh desc, lower(farm_name(x.id)))
    from (select f.owner as id, f.level,
        (select coalesce(sum(y.n - 1), 0) from farm_postcards_found y where y.owner = f.owner and y.n >= 2) as spares,
        (select count(*) from farm_postcards_found y where y.owner = f.owner and y.n >= 2
          and not exists (select 1 from farm_postcards_found z where z.owner = me and z.card = y.card)) as fresh,
        exists (select 1 from farm_swap_blocks b where b.owner = me and b.friend = f.owner) as off
      from friendships fr
      join farm_farms f on f.owner = case when fr.requester = me then fr.addressee else fr.requester end
      where fr.status = 'accepted' and (fr.requester = me or fr.addressee = me) and farm_swap_ok(me, f.owner)
        and not exists (select 1 from farm_swap_blocks b where b.owner = f.owner and b.friend = me)) x
    where x.spares > 0 or x.off), '[]'::jsonb);
end $$;
revoke execute on function farm_swap_friends() from public, anon;
grant execute on function farm_swap_friends() to authenticated;

-- (a friend's spares (only those: never their album), each new for you or not; yours, each new for them or not and in how
-- many of your offers that can still happen)
create or replace function farm_swap_spares(friend_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  if not farm_swap_ok(me, friend_id) then
    raise exception 'You can swap postcards with a friend once you''ve been friends a day and you''ve both played your farms.';
  end if;
  if exists (select 1 from farm_swap_blocks b where b.owner = friend_id and b.friend = me) then raise exception '% isn''t taking swaps right now.', farm_name(friend_id); end if;
  return jsonb_build_object(
    'theirs', coalesce((select jsonb_agg(jsonb_build_object('card', y.card, 'copies', y.n - 1, 'pet', y.pet,
        'new', not exists (select 1 from farm_postcards_found z where z.owner = me and z.card = y.card)) order by y.card)
      from farm_postcards_found y where y.owner = friend_id and y.n >= 2), '[]'::jsonb),
    'mine', coalesce((select jsonb_agg(jsonb_build_object('card', y.card, 'copies', y.n - 1, 'pet', y.pet,
        'new', not exists (select 1 from farm_postcards_found z where z.owner = friend_id and z.card = y.card),
        'in_offers', (select count(*) from farm_swaps s where s.from_id = me and s.give = y.card and farm_swap_live(s))) order by y.card)
      from farm_postcards_found y where y.owner = me and y.n >= 2), '[]'::jsonb));
end $$;
revoke execute on function farm_swap_spares(uuid) from public, anon;
grant execute on function farm_swap_spares(uuid) to authenticated;

-- (your offers, made and received: those that can still happen, and the last 7 days' others. Each: who (their name
-- while you're still friends; their id only while you may swap), the two cards (`new`: the one you'd get is new for you)
-- and the pet in each, its state as it
-- reads now (an open one that can't happen any more: lapsed), your gems from it)
create or replace function farm_swaps() returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  return coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'mine', s.from_id = me,
        'friend', case when farm_swap_ok(me, o.them) then o.them end, 'name', farm_friend_name(me, o.them),
        'give', s.give, 'take', s.take,
        'new', not exists (select 1 from farm_postcards_found z where z.owner = me and z.card = case when s.from_id = me then s.take else s.give end),
        'give_pet', (select y.pet from farm_postcards_found y where y.owner = s.from_id and y.card = s.give),
        'take_pet', (select y.pet from farm_postcards_found y where y.owner = s.to_id and y.card = s.take),
        'made', s.made, 'state', case when s.state = 'open' and not farm_swap_live(s) then 'lapsed' else s.state end, 'went', s.went,
        'answered_at', s.answered_at, 'gems', case when s.from_id = me then s.gems_from else s.gems_to end) order by s.made desc, s.id desc)
    from farm_swaps s, lateral (select case when s.from_id = me then s.to_id else s.from_id end as them) o
    where (s.from_id = me or s.to_id = me)
      and (farm_swap_live(s) or coalesce(s.answered_at, s.made + make_interval(days => farm_swap_days())) > farm_now() - interval '7 days')), '[]'::jsonb);
end $$;
revoke execute on function farm_swaps() from public, anon;
grant execute on function farm_swaps() to authenticated;

-- ----- Offering a swap: one of your spares for one of a real friend's; one offer to each friend at a time; a card in no
-- more offers than its spare copies; never a pair they've said no to. Nothing is taken till they say yes. Your farm
-- locked first, so two taps at once can't both pass the counts -----
create or replace function farm_swap_offer(friend_id uuid, give_card text, take_card text, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  a jsonb;
  copies integer;
  new_id bigint;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  perform farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  if not farm_swap_ok(me, friend_id) then
    raise exception 'You can swap postcards with a friend once you''ve been friends a day and you''ve both played your farms.';
  end if;
  if exists (select 1 from farm_swap_blocks b where b.owner = friend_id and b.friend = me) then raise exception '% isn''t taking swaps right now.', farm_name(friend_id); end if;
  if give_card is null or take_card is null or give_card = take_card then raise exception 'Choose one of your spares and a different one of theirs.'; end if;
  copies := coalesce((select y.n from farm_postcards_found y where y.owner = me and y.card = give_card), 0) - 1;
  if copies < 1 then raise exception 'That isn''t one of your spares.'; end if;
  if coalesce((select y.n from farm_postcards_found y where y.owner = friend_id and y.card = take_card), 0) < 2 then
    raise exception 'That isn''t one of %''s spares.', farm_name(friend_id);
  end if;
  if exists (select 1 from farm_swaps s where s.from_id = me and s.to_id = friend_id and farm_swap_live(s)) then
    raise exception 'Your offer to % is still waiting: take it back first to offer another.', farm_name(friend_id);
  end if;
  if (select count(*) from farm_swaps s where s.from_id = me and s.give = give_card and farm_swap_live(s)) >= copies then
    raise exception 'Your spare copies of that postcard are all in other offers.';
  end if;
  if exists (select 1 from farm_swap_nos n where n.offerer = me and n.friend = friend_id and n.give = give_card and n.take = take_card) then
    raise exception '% kept their cards last time: offer another pair.', farm_name(friend_id);
  end if;
  insert into farm_swaps (from_id, to_id, give, take, made) values (me, friend_id, give_card, take_card, farm_now()) returning id into new_id;
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('offered', new_id));
end $$;
revoke execute on function farm_swap_offer(uuid, text, text, text) from public, anon;
grant execute on function farm_swap_offer(uuid, text, text, text) to authenticated;

-- ----- Answering an offer made to you: yes swaps one copy each way in one step; no keeps your cards (and that pair can't
-- be offered again). Both farms locked in owner order (never one first), then the offer; everything checked again -----
create or replace function farm_swap_answer(swap_id bigint, yes boolean, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  a jsonb;
  s farm_swaps;
  them uuid;
  pet_from text;
  pet_to text;
  gf jsonb;
  gt jsonb;
  nf integer;
  nt integer;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  select x.from_id into them from farm_swaps x where x.id = swap_id and x.to_id = me;
  if them is null then raise exception 'That offer isn''t there any more.'; end if;
  perform 1 from farm_farms where owner in (me, them) order by owner for update;
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  select * into s from farm_swaps where id = swap_id and to_id = me for update;
  if not found or s.from_id is distinct from them then raise exception 'That offer isn''t there any more.'; end if;
  if s.state = 'gone' then raise exception 'One of those postcards already went to another friend.'; end if;
  if s.state <> 'open' then raise exception 'That offer''s been answered already.'; end if;
  if not farm_swap_live(s) then raise exception 'That offer ran out.'; end if;
  if not yes then
    update farm_swaps set state = 'declined', answered_at = farm_now() where id = swap_id;
    insert into farm_swap_nos (offerer, friend, give, take) values (them, me, s.give, s.take) on conflict do nothing;
    return farm_answer(me, req, farm_json(me) || jsonb_build_object('swap', jsonb_build_object('id', swap_id, 'state', 'declined')));
  end if;
  -- (the copies, checked again: one gone (to another friend) and nothing moves)
  nf := coalesce((select y.n from farm_postcards_found y where y.owner = them and y.card = s.give), 0);
  nt := coalesce((select y.n from farm_postcards_found y where y.owner = me and y.card = s.take), 0);
  if nf < 2 or nt < 2 then
    update farm_swaps set state = 'gone', answered_at = farm_now(), went = case when nf < 2 then s.give else s.take end where id = swap_id;
    return farm_answer(me, req, farm_json(me) || jsonb_build_object('swap', jsonb_build_object('id', swap_id, 'state', 'gone', 'card', case when nf < 2 then s.give else s.take end)));
  end if;
  -- (one copy each way: a postcard new to you counts as found, its picture the giver's pet's)
  pet_from := (select y.pet from farm_postcards_found y where y.owner = them and y.card = s.give);
  pet_to := (select y.pet from farm_postcards_found y where y.owner = me and y.card = s.take);
  update farm_postcards_found set n = n - 1 where owner = them and card = s.give;
  update farm_postcards_found set n = n - 1 where owner = me and card = s.take;
  insert into farm_postcards_found (owner, card, n, pet, first_at, given, given_by) values (me, s.give, 1, pet_from, farm_now(), true, them)
    on conflict (owner, card) do update set n = farm_postcards_found.n + 1;
  insert into farm_postcards_found (owner, card, n, pet, first_at, given, given_by) values (them, s.take, 1, pet_to, farm_now(), true, me)
    on conflict (owner, card) do update set n = farm_postcards_found.n + 1;
  -- (every other offer of a card left with no spare: gone, written now (and which card went), so a later find never
  -- brings it back)
  if nf - 1 < 2 then
    update farm_swaps x set state = 'gone', answered_at = farm_now(), went = s.give
      where x.state = 'open' and x.id <> swap_id and x.made > farm_now() - make_interval(days => farm_swap_days())
        and ((x.from_id = them and x.give = s.give) or (x.to_id = them and x.take = s.give));
  end if;
  if nt - 1 < 2 then
    update farm_swaps x set state = 'gone', answered_at = farm_now(), went = s.take
      where x.state = 'open' and x.id <> swap_id and x.made > farm_now() - make_interval(days => farm_swap_days())
        and ((x.from_id = me and x.give = s.take) or (x.to_id = me and x.take = s.take));
  end if;
  -- (a set it completes at a place open to its owner: its gems, as any find's)
  gf := farm_place_gems(them, 'swap:' || swap_id);
  gt := farm_place_gems(me, 'swap:' || swap_id);
  update farm_swaps set state = 'swapped', answered_at = farm_now(),
    gems_from = coalesce((select sum((e ->> 'gems')::integer) from jsonb_array_elements(gf) e), 0),
    gems_to = coalesce((select sum((e ->> 'gems')::integer) from jsonb_array_elements(gt) e), 0)
    where id = swap_id;
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('swap', jsonb_build_object('id', swap_id, 'state', 'swapped', 'card', s.give,
    'gems', coalesce((select sum((e ->> 'gems')::integer) from jsonb_array_elements(gt) e), 0))));
end $$;
revoke execute on function farm_swap_answer(bigint, boolean, text) from public, anon;
grant execute on function farm_swap_answer(bigint, boolean, text) to authenticated;

-- ----- Taking back an offer you made (still open): gone at once (no row kept). Locked as a yes is, so a yes and a
-- take-back can't both happen -----
create or replace function farm_swap_back(swap_id bigint, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  a jsonb;
  s farm_swaps;
  them uuid;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  select x.to_id into them from farm_swaps x where x.id = swap_id and x.from_id = me;
  if not found then
    -- (taken back already by this request (the row's gone): its answer again)
    a := farm_answered(me, req);
    if a is not null then return a; end if;
    raise exception 'That offer isn''t there any more.';
  end if;
  perform 1 from farm_farms where owner in (me, coalesce(them, me)) order by owner for update;
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  select * into s from farm_swaps where id = swap_id and from_id = me for update;
  if not found then raise exception 'That offer isn''t there any more.'; end if;
  if s.state <> 'open' then raise exception 'That offer''s been answered already.'; end if;
  delete from farm_swaps where id = swap_id;
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('back', swap_id));
end $$;
revoke execute on function farm_swap_back(bigint, text) from public, anon;
grant execute on function farm_swap_back(bigint, text) to authenticated;

-- ----- Offers from one friend turned off (their offers waiting for you lapse, nothing said to them) or on again -----
create or replace function farm_swap_off(friend_id uuid, off boolean, req text) returns jsonb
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
  if friend_id is null or friend_id = me then raise exception 'Choose a friend.'; end if;
  if off then
    if not are_friends(me, friend_id) then raise exception 'Choose a friend.'; end if;
    insert into farm_swap_blocks (owner, friend) values (me, friend_id) on conflict do nothing;
    update farm_swaps set state = 'lapsed', answered_at = farm_now() where to_id = me and from_id = friend_id and state = 'open';
  else
    delete from farm_swap_blocks where owner = me and friend = friend_id;
  end if;
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('swaps_off', off));
end $$;
revoke execute on function farm_swap_off(uuid, boolean, text) from public, anon;
grant execute on function farm_swap_off(uuid, boolean, text) to authenticated;

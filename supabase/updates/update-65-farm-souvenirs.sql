-- Sunrise: the Farm's stage 6b1: souvenirs from pet trips (docs/design/GARDEN_FARM_PRD.md, "The contract: stage 6b")
--
-- Once a place's six postcards are all found, your pet brings that place's souvenirs: three keepsakes for the album's
-- shelf, then a decoration for your island (earned by play: Build, Outdoors, Garden). The first comes right after the
-- last postcards, then one every 14 finds with nothing new between, one place at a time (the place finished first);
-- a spare postcard otherwise, as before. A souvenir comes home with your pet (never by mail). Supabase's GitHub link
-- runs it when main gets the stage's page (supabase/migrations); by hand: after update 64. Safe to run more than once.
-- It copies 63's farm_trip_roll, farm_trip_find, farm_trip_land and farm_trip_json, and 59's earn_item: after running
-- any update that has them again, run this one again. Every answer an older page reads keeps its shape (postcards only
-- in `cards` and `found`; souvenirs beside them).

-- (update 64 first; stopped before anything changes when it isn't there)
do $$
begin
  if not exists (select 1 from farm_places where id = 'starry_dunes') then
    raise exception 'Run update 64 first (supabase/updates/update-64-farm-places.sql), then this one.';
  end if;
end $$;

-- ----- The souvenirs (read by anyone signed in) and the ones you've found (no read policy: only the farm's own
-- functions read them) -----
create table if not exists farm_souvenirs (
  id text primary key check (id ~ '^[a-z_]{1,30}$'),
  place text not null references farm_places (id) on delete cascade,
  kind text not null check (kind in ('keepsake', 'thing')),
  item text check (item is null or item ~ '^[a-z]+\.[a-zA-Z0-9_]{1,60}$'),
  name text not null check (char_length(name) between 1 and 40),
  one text not null check (char_length(one) between 1 and 40),
  line text not null default '' check (char_length(line) <= 120),
  sort integer not null default 0,
  check ((kind = 'thing') = (item is not null))
);
alter table farm_souvenirs enable row level security;
drop policy if exists farm_souvenirs_read on farm_souvenirs;
create policy farm_souvenirs_read on farm_souvenirs for select to authenticated using (true);
grant select on farm_souvenirs to authenticated;
create table if not exists farm_souvenirs_found (
  owner uuid not null references profiles (id) on delete cascade,
  souvenir text not null references farm_souvenirs (id) on delete cascade,
  pet text not null check (pet in ('cat', 'dog', 'bunny')),
  at timestamptz not null,
  primary key (owner, souvenir)
);
alter table farm_souvenirs_found enable row level security;

-- (the numbers model's rows for update 65: node tools/farm-economy.mjs --sql65; don't edit by hand)
insert into farm_souvenirs (id, place, kind, item, name, one, line, sort) values
  ('sea_glass', 'pebble_bay', 'keepsake', null, 'Jar of sea glass', 'a jar of sea glass', 'Smooth bits of glass from the beach, every colour.', 1),
  ('painted_pebble', 'pebble_bay', 'keepsake', null, 'Painted pebble', 'a painted pebble', 'I painted a little boat on it. Just for you!', 2),
  ('ship_bottle', 'pebble_bay', 'keepsake', null, 'Ship in a bottle', 'a ship in a bottle', 'How did the ship get in there?', 3),
  ('lighthouse', 'pebble_bay', 'thing', 'garden.trip_lighthouse', 'Little lighthouse', 'a little lighthouse', 'A lighthouse of your own, for your island.', 4),
  ('snow_globe', 'snowcap', 'keepsake', null, 'Snow globe', 'a snow globe', 'Shake it and it snows, just like Snowcap.', 5),
  ('mittens', 'snowcap', 'keepsake', null, 'Knitted mittens', 'knitted mittens', 'Warm mittens from the inn. Cosy!', 6),
  ('wooden_bird', 'snowcap', 'keepsake', null, 'Carved wooden bird', 'a carved wooden bird', 'Carved by the fire at the inn.', 7),
  ('sled', 'snowcap', 'thing', 'garden.trip_sled', 'Wooden sled', 'a wooden sled', 'The sled I rode down the hill, for your island.', 8),
  ('pressed_bluebells', 'bluebell_valley', 'keepsake', null, 'Pressed bluebells', 'pressed bluebells in a frame', 'Bluebells from the valley, pressed flat.', 9),
  ('honey_pot', 'bluebell_valley', 'keepsake', null, 'Honey pot', 'a honey pot', 'Honey from the valley''s busy bees.', 10),
  ('woven_basket', 'bluebell_valley', 'keepsake', null, 'Woven basket', 'a woven basket', 'A basket for picking flowers.', 11),
  ('bluebell_barrow', 'bluebell_valley', 'thing', 'garden.trip_bluebell_barrow', 'Wheelbarrow of bluebells', 'a wheelbarrow of bluebells', 'A whole barrow of bluebells, for your island.', 12),
  ('paper_lantern', 'lantern_market', 'keepsake', null, 'Paper lantern', 'a paper lantern', 'A little lantern from the market.', 13),
  ('folding_fan', 'lantern_market', 'keepsake', null, 'Folding fan', 'a folding fan', 'It opens with a swish!', 14),
  ('bamboo_steamer', 'lantern_market', 'keepsake', null, 'Bamboo steamer', 'a little bamboo steamer', 'The buns were so good. Here''s the basket!', 15),
  ('lantern_post', 'lantern_market', 'thing', 'garden.trip_lantern_post', 'Lantern post', 'a lantern post', 'Lanterns to light up your island.', 16),
  ('moss_jar', 'mossy_bridge', 'keepsake', null, 'Moss garden in a jar', 'a moss garden in a jar', 'A tiny green forest in a jar.', 17),
  ('carved_frog', 'mossy_bridge', 'keepsake', null, 'Carved frog', 'a carved frog', 'It looks just like the frogs on the log.', 18),
  ('leaf_boat', 'mossy_bridge', 'keepsake', null, 'Leaf boat', 'a leaf boat', 'A boat made of a giant leaf.', 19),
  ('stone_lantern', 'mossy_bridge', 'thing', 'garden.trip_stone_lantern', 'Mossy stone lantern', 'a mossy stone lantern', 'A mossy lantern from the forest, for your island.', 20),
  ('clogs', 'windmill_hill', 'keepsake', null, 'Painted clogs', 'painted clogs', 'Clogs with tulips painted on.', 21),
  ('cheese', 'windmill_hill', 'keepsake', null, 'Round cheese', 'a round cheese', 'A whole cheese! I only had a nibble.', 22),
  ('flour_sack', 'windmill_hill', 'keepsake', null, 'Sack of flour', 'a sack of flour', 'Flour from the windmill, for baking.', 23),
  ('windmill', 'windmill_hill', 'thing', 'garden.trip_windmill', 'Garden windmill', 'a garden windmill', 'A windmill of your own, for your island.', 24),
  ('conch', 'coral_cove', 'keepsake', null, 'Conch shell', 'a conch shell', 'Hold it to your ear: you can hear the sea.', 25),
  ('shell_necklace', 'coral_cove', 'keepsake', null, 'Shell necklace', 'a shell necklace', 'Little shells on a string.', 26),
  ('coconut_cup', 'coral_cove', 'keepsake', null, 'Coconut cup', 'a coconut cup', 'A cup made from a coconut. Thump!', 27),
  ('hammock', 'coral_cove', 'thing', 'garden.trip_hammock', 'Beach hammock', 'a beach hammock', 'A hammock for lazy days on your island.', 28),
  ('star_jar', 'starry_dunes', 'keepsake', null, 'Jar of stars', 'a jar of stars', 'It glows a little in the dark.', 29),
  ('compass', 'starry_dunes', 'keepsake', null, 'Brass compass', 'a brass compass', 'So I can always find my way home to you.', 30),
  ('sand_bottle', 'starry_dunes', 'keepsake', null, 'Bottle of coloured sand', 'a bottle of coloured sand', 'Sand from the dunes, in stripes.', 31),
  ('telescope', 'starry_dunes', 'thing', 'garden.trip_telescope', 'Brass telescope', 'a brass telescope', 'A telescope for looking at the stars, for your island.', 32)
on conflict (id) do update set place = excluded.place, kind = excluded.kind, item = excluded.item, name = excluded.name, one = excluded.one, line = excluded.line, sort = excluded.sort;
-- (end of the numbers model's rows for update 65)

-- (the finds' counts: 'trip_quiet' the slot of the last new thing (a first-found postcard or a souvenir); 'trip_plain'
-- the plain finds counted)
alter table farm_totals drop constraint if exists farm_totals_what_check;
alter table farm_totals add constraint farm_totals_what_check
  check (what ~ '^(plant|harvest|sell|tend|buy|exchange|feed|days|help|soil|feed_fast|buy_gems|collect|trough|animal|trip_hours|trip_quiet|trip_plain|kind:(veg|fruit|flower)\.[a-z_]{1,30}|kind:goods\.[a-z_]{1,30})$') not valid;

-- ----- A souvenir decoration found on a trip: a fourth way to earn things (decision 0012) -----
alter table earned drop constraint if exists earned_source_check;
alter table earned add constraint earned_source_check check (source in ('farm_merchant', 'farm_testing', 'farm_gift', 'farm_trip')) not valid;
create or replace function earn_item(who uuid, item text, source text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if who is null or item is null or item !~ '^[a-z]+\.[a-zA-Z0-9_]{1,60}$' then raise exception 'That isn''t a thing to earn.'; end if;
  if source is null or source not in ('farm_merchant', 'farm_testing', 'farm_gift', 'farm_trip') then raise exception 'That isn''t a way to earn things.'; end if;
  insert into earned (user_id, item, source) values (who, earn_item.item, earn_item.source) on conflict do nothing;
end $$;
revoke execute on function earn_item(uuid, text, text) from public, anon, authenticated;

create or replace function farm_trip_quiet() returns integer language sql immutable as $$ select 14 $$;

-- (the first place in line: a finished place (every postcard found, or rolled earlier in this trip: taken) with
-- souvenirs left (not found, not rolled earlier in this trip: stook), by level, then sort)
create or replace function farm_trip_line(me uuid, lvl integer, taken text[], stook text[]) returns text
language sql stable security definer set search_path = public as $$
  select p.id from farm_places p
  where p.level <= lvl
    and not exists (select 1 from farm_postcards q where q.place = p.id and not (q.id = any(taken))
      and not exists (select 1 from farm_postcards_found x where x.owner = me and x.card = q.id))
    and exists (select 1 from farm_souvenirs s where s.place = p.id and not (s.id = any(stook))
      and not exists (select 1 from farm_souvenirs_found y where y.owner = me and y.souvenir = s.id))
  order by p.level, p.sort limit 1
$$;
revoke execute on function farm_trip_line(uuid, integer, text[], text[]) from public, anon, authenticated;

-- (a trip's place and finds, rolled when it's sent (63's, by the finds' rule: GARDEN_FARM_TASKS.md, stage 6b1). The
-- trip's place: an open place with postcards left (the pet's choice); else the first place in line; else the pet's
-- choice. Each slot (each time the hours away in all pass a 10): a postcard not found yet (the trip's place's first),
-- the slot kept as the last new thing; else a souvenir when one's due (the first place in line's first at once, then
-- every 14 slots with nothing new between; its keepsakes, then its thing); else a spare (counted as a plain find))
create or replace function farm_trip_roll(me uuid, lvl integer, hours numeric, started timestamptz, out trip_place text, out trip_cards jsonb)
language plpgsql volatile security definer set search_path = public as $$
declare
  before numeric := coalesce((select t.n from farm_totals t where t.owner = me and t.what = 'trip_hours'), 0);
  per numeric := farm_trip_card_hours();
  due integer := floor((before + hours) / per) - floor(before / per);
  quiet bigint := (select t.n from farm_totals t where t.owner = me and t.what = 'trip_quiet');
  plain bigint := coalesce((select t.n from farm_totals t where t.owner = me and t.what = 'trip_plain'), 0);
  k integer;
  slot bigint;
  at bigint;
  c text;
  lp text;
  sv text;
  taken text[] := '{}';
  stook text[] := '{}';
begin
  trip_cards := '[]';
  select p.id into trip_place from farm_places p where p.level <= lvl and exists (select 1 from farm_postcards q where q.place = p.id
      and not exists (select 1 from farm_postcards_found x where x.owner = me and x.card = q.id)) order by random() limit 1;
  if trip_place is null then trip_place := farm_trip_line(me, lvl, taken, stook); end if;
  if trip_place is null then select p.id into trip_place from farm_places p where p.level <= lvl order by random() limit 1; end if;
  for k in 1 .. greatest(due, 0) loop
    slot := floor(before / per) + k;
    at := floor(extract(epoch from started) + (slot * per - before) * 3600)::bigint;
    c := null;
    select q.id into c from farm_postcards q join farm_places p on p.id = q.place where p.level <= lvl and not (q.id = any(taken))
      and not exists (select 1 from farm_postcards_found x where x.owner = me and x.card = q.id)
      order by (q.place = trip_place) desc, random() limit 1;
    if c is not null then
      taken := taken || c;
      quiet := slot;
      trip_cards := trip_cards || jsonb_build_array(jsonb_build_object('card', c, 'found', false, 'at', at));
    else
      lp := farm_trip_line(me, lvl, taken, stook);
      sv := null;
      if lp is not null and (quiet is null or slot - quiet >= farm_trip_quiet()
          or not exists (select 1 from farm_souvenirs s where s.place = lp and (s.id = any(stook)
            or exists (select 1 from farm_souvenirs_found y where y.owner = me and y.souvenir = s.id)))) then
        select s.id into sv from farm_souvenirs s where s.place = lp and not (s.id = any(stook))
          and not exists (select 1 from farm_souvenirs_found y where y.owner = me and y.souvenir = s.id) order by s.sort limit 1;
      end if;
      if sv is not null then
        stook := stook || sv;
        quiet := slot;
        trip_cards := trip_cards || jsonb_build_array(jsonb_build_object('souvenir', sv, 'found', false, 'at', at));
      else
        select q.id into c from farm_postcards q join farm_places p on p.id = q.place where p.level <= lvl
          order by (q.place = trip_place) desc, random() limit 1;
        exit when c is null;
        plain := plain + 1;
        trip_cards := trip_cards || jsonb_build_array(jsonb_build_object('card', c, 'found', false, 'at', at));
      end if;
    end if;
  end loop;
  -- (the counts kept with the trip: a send that's refused afterwards undoes them with everything else)
  if quiet is not null then
    insert into farm_totals (owner, what, n) values (me, 'trip_quiet', quiet) on conflict (owner, what) do update set n = excluded.n;
  end if;
  insert into farm_totals (owner, what, n) values (me, 'trip_plain', plain) on conflict (owner, what) do update set n = excluded.n;
end $$;
revoke execute on function farm_trip_roll(uuid, integer, numeric, timestamptz) from public, anon, authenticated;

-- (the trip's finds whose time has come by `upto`: postcards found (counted, the pet that found it kept), souvenirs
-- found (a thing earned: decision 0012's `farm_trip`); a place's set of postcards found whole: its gems, once. Mail
-- (farm_get's, only while it's still away): postcards only, a souvenir waits for the homecoming. The answer's `cards`
-- postcards only (farm_get's `trip_mail`: an older page's shape), `souvenirs` beside)
create or replace function farm_trip_find(me uuid, upto timestamptz, req text, mail boolean default false) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  t farm_trips;
  c jsonb;
  got jsonb := '[]'::jsonb;
  sgot jsonb := '[]'::jsonb;
  kept jsonb := '[]'::jsonb;
  pl farm_places;
  gems integer := 0;
  it text;
begin
  select * into t from farm_trips where owner = me for update;
  if not found or t.home or (mail and t.back_at <= farm_now()) then return jsonb_build_object('cards', '[]'::jsonb, 'souvenirs', '[]'::jsonb, 'gems', 0); end if;
  for c in select * from jsonb_array_elements(t.cards) loop
    -- (a postcard or a spare (`card`), or a souvenir; any other kind (a later update's) left as it is)
    if not (c ->> 'found')::boolean and (c ->> 'at')::bigint <= floor(extract(epoch from upto)) and (c ? 'card' or (c ? 'souvenir' and not mail)) then
      if c ? 'souvenir' then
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
  for pl in select p.* from farm_places p
      where p.id in (select q.place from farm_postcards q where q.id in (select jsonb_array_elements_text(got)))
      and not exists (select 1 from farm_postcards q where q.place = p.id and not exists (select 1 from farm_postcards_found x where x.owner = me and x.card = q.id))
      and not exists (select 1 from farm_claims k where k.owner = me and k.what = 'place:' || p.id) loop
    insert into farm_claims (owner, what, at) values (me, 'place:' || pl.id, farm_now());
    if pl.gems > 0 then
      perform farm_pay(me, 'gems', pl.gems, 'A place''s postcards', req);
      gems := gems + pl.gems;
    end if;
  end loop;
  return jsonb_build_object('cards', got, 'souvenirs', sgot, 'gems', gems);
end $$;
revoke execute on function farm_trip_find(uuid, timestamptz, text, boolean) from public, anon, authenticated;

-- (home: once its back time has come: everything found; the card's words' parts: `cards` postcards only (an older
-- page's shape), `souvenirs` beside)
create or replace function farm_trip_land(me uuid, req text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  t farm_trips;
  r jsonb;
begin
  select * into t from farm_trips where owner = me for update;
  if not found or t.home or t.back_at > farm_now() then return null; end if;
  r := farm_trip_find(me, t.back_at, req);
  update farm_trips set home = true where owner = me;
  return jsonb_build_object('pet', t.pet, 'place', t.place, 'place_name', (select p.name from farm_places p where p.id = t.place),
    'cards', (select coalesce(jsonb_agg(c ->> 'card'), '[]') from jsonb_array_elements(t.cards) c where c ? 'card'),
    'souvenirs', (select coalesce(jsonb_agg(c ->> 'souvenir'), '[]') from jsonb_array_elements(t.cards) c where c ? 'souvenir'),
    'gems', r -> 'gems');
end $$;
revoke execute on function farm_trip_land(uuid, text) from public, anon, authenticated;

-- (the trip as the page sees it: its pet, length, times and place; its postcards only once found (`found`: postcards
-- only, an older page's shape), its souvenirs once found beside them)
create or replace function farm_trip_json(me uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('pet', farm_home_pet(me), 'level', farm_trip_level(),
    'out', (select jsonb_build_object('pet', t.pet, 'length', t.length, 'started', t.started, 'back_at', t.back_at, 'place', t.place,
      'home', t.home,
      'found', (select coalesce(jsonb_agg(c ->> 'card'), '[]') from jsonb_array_elements(t.cards) c where c ? 'card' and (c ->> 'found')::boolean),
      'souvenirs', (select coalesce(jsonb_agg(c ->> 'souvenir'), '[]') from jsonb_array_elements(t.cards) c where c ? 'souvenir' and (c ->> 'found')::boolean))
      from farm_trips t where t.owner = me))
$$;
revoke execute on function farm_trip_json(uuid) from public, anon, authenticated;

-- (the shelf: the souvenirs you've found, each the pet that found it and when)
create or replace function farm_shelf() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce((select jsonb_agg(jsonb_build_object('souvenir', y.souvenir, 'pet', y.pet, 'at', y.at) order by y.at)
    from farm_souvenirs_found y where y.owner = auth.uid()), '[]')
$$;
revoke execute on function farm_shelf() from public, anon;
grant execute on function farm_shelf() to authenticated;

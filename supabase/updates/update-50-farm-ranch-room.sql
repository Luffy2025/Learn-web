-- Sunrise: the Farm, stage 5a2: sheep, cows, pigs, alpacas and room (docs/design/GARDEN_FARM_PRD.md, "The contract:
-- stage 5", 5a2's part)
--
-- Four more kinds for the ranch: sheep (level 20: wool), cow (24: milk), pig (28: truffles it finds) and alpaca (32:
-- fleece), each turning the trough's grass into its goods at its own pace, as chickens and ducks do. And room: the
-- paddock holds 4 animals at first, 10 at most, room bought in order (a bigger shelter at level 18, a hay barn at 26, a
-- second shelter at 34: each 2 more places, a thing you see in the paddock; the paddock's size never changes); buying
-- room moves animals from the meadow into the new places at once (the oldest first), the ranch settled first.
-- Run it after update 49. Safe to run more than once. It copies no earlier function: running an earlier farm update
-- again (38 to 49) never undoes it.

-- (the numbers model's rows for update 50: node tools/farm-economy.mjs --sql50; don't edit by hand)
insert into farm_animal_kinds (kind, name, good, good_name, level, price, eats, every, sell, sort) values
  ('sheep', 'Sheep', 'goods.wool', 'Wool bundles', 20, 52000, 4, 10800, 2200, 3),
  ('cow', 'Cow', 'goods.milk', 'Milk bottles', 24, 66000, 5, 14400, 3700, 4),
  ('pig', 'Pig', 'goods.truffle', 'Truffles', 28, 83000, 5, 28800, 9200, 5),
  ('alpaca', 'Alpaca', 'goods.fleece', 'Fleece bundles', 32, 83000, 5, 21600, 6900, 6)
on conflict (kind) do update set name = excluded.name, good = excluded.good, good_name = excluded.good_name, level = excluded.level, price = excluded.price, eats = excluded.eats, every = excluded.every, sell = excluded.sell, sort = excluded.sort;
-- (end of the numbers model's rows for update 50)

-- ----- Room: the next step (in order, from its level, for farm gold); settled first (who eats changes); animals from
-- the meadow moved into the new places, the oldest first (named in the answer); a played day -----
create or replace function farm_buy_room(req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f farm_farms;
  a jsonb;
  step integer;
  lvl integer;
  cost bigint;
  nm text;
  free integer;
  moved jsonb := '[]';
  r record;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  if f.paddock is null then raise exception 'Get the paddock first: it''s in the Shop''s Ranch part.'; end if;
  step := f.paddock_room + 1;
  select x.level, x.price, x.name into lvl, cost, nm from (values (1, 18, 410000::bigint, 'A bigger shelter'), (2, 26, 440000::bigint, 'A hay barn'), (3, 34, 550000::bigint, 'A second shelter')) as x(n, level, price, name) where x.n = step;
  if not found then raise exception 'Your paddock has all the room it can: 10 places.'; end if;
  if f.level < lvl then raise exception '% comes at level %.', nm, lvl; end if;
  perform farm_ranch_settle(me);
  perform farm_pay(me, 'gold', -cost, nm, req);
  update farm_farms set paddock_room = step where owner = me;
  free := 4 + 2 * step - (select count(*) from farm_animals y where y.owner = me and y.place = 'paddock');
  for r in select x.id, x.name from farm_animals x where x.owner = me and x.place = 'meadow' order by x.bought_at, x.id limit greatest(free, 0) loop
    update farm_animals set place = 'paddock' where owner = me and id = r.id;
    moved := moved || to_jsonb(r.name);
  end loop;
  perform farm_mark_day(me); -- (a played day; never counted as an animal bought)
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('bought_room', jsonb_build_object('n', step, 'name', nm), 'moved_in', moved));
end $$;
revoke execute on function farm_buy_room(text) from public, anon;
grant execute on function farm_buy_room(text) to authenticated;

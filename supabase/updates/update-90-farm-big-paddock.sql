-- Sunrise: the farm's big paddock (the farm rework, stage 2c2; docs/design/GARDEN_FARM_REWORK_PRD.md, "Stage 2c2"). Your
-- farm remembers whether your paddock is the big one (9.6 x 7.6 m, where your island had room) so the farm window shows
-- the right picture, yours and a friend's. Nothing a player has changes (every paddock starts as today's size). Supabase's
-- GitHub link runs it when main gets it; by hand: after update 89. Safe to run more than once.

-- (updates 88 and 89 first; stopped before anything changes when 88's isn't there)
do $$
begin
  if not exists (select 1 from pg_proc where proname = 'farm_event_thing_waiting') then
    raise exception 'Run updates 88 and 89 first (supabase/updates/update-89-farm-tidy-up.sql is the last), then this one.';
  end if;
end $$;

-- ----- The big paddock (the farm rework, stage 2c2: docs/design/GARDEN_FARM_REWORK_PRD.md): whether your paddock is the
-- big one (9.6 x 7.6 m, where your island had room beside the field) or today's; the island holds the paddock itself,
-- this only tells the window (and a friend's) which picture to show -----
alter table farm_farms add column if not exists paddock_big boolean not null default false;

-- ----- The ranch as the page sees it: a copy of the latest farm_ranch_json, and `big` -----
create or replace function farm_ranch_json(owner_id uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select case when f.paddock is null then null else jsonb_build_object('paddock', f.paddock, 'trough', f.trough,
    'settled_at', extract(epoch from f.settled_at)::bigint, 'trough_out', case when f.trough_out is null then null else extract(epoch from f.trough_out)::bigint end,
    'room', 4 + 2 * f.paddock_room,
    -- (update 78: the coats unlocked for good (an event's premium side): to put on and take off)
    'coats', coalesce((select jsonb_agg(u.item order by u.item) from farm_event_unlocks u join farm_coats c on c.id = u.item where u.owner = f.owner), '[]'),
    'animals', coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'kind', a.kind, 'name', a.name, 'favourite', a.favourite,
      'grown_at', extract(epoch from a.grown_at)::bigint, 'place', a.place, 'progress', a.progress, 'goods', a.goods, 'look', a.look, 'coat', a.coat, -- (update 78: a coat put on it)
      -- (update 57: a waiting brush; who, only to the owner (a visitor never learns a third friend's name; blocked: "a
      -- friend"); the goods made after one)
      'brushed', a.brushed_by is not null,
      'brushed_by', case when a.brushed_by is null or auth.uid() is distinct from a.owner then null
        when is_blocked_between(a.owner, a.brushed_by) then 'A friend' else farm_name(a.brushed_by) end,
      'boosted', a.boosted,
      -- (stage 5c3: its cloud's times (whole seconds, as grown_at), its sender to the owner only ("A friend" when blocked),
      -- `mine` for its sender; a cloud since the last collect; a held animal's odd second)
      'mosquito_at', case when a.mosquito_at is null then null else floor(extract(epoch from a.mosquito_at))::bigint end,
      'mosquito_pulled', case when a.mosquito_pulled is null then null else floor(extract(epoch from a.mosquito_pulled))::bigint end,
      'mosquito_by', case when a.mosquito_by is null or auth.uid() is distinct from a.owner then null
        when is_blocked_between(a.owner, a.mosquito_by) then 'A friend' else farm_name(a.mosquito_by) end,
      'mosquito_mine', a.mosquito_by is not null and a.mosquito_by = auth.uid(),
      'clouded', a.clouded, 'half', a.half) order by a.favourite desc, a.id)
      from farm_animals a where a.owner = f.owner), '[]'),
    'decorations', coalesce((select jsonb_agg(d.decoration order by k.sort) from farm_decorations d join farm_decoration_kinds k on k.id = d.decoration where d.owner = f.owner), '[]'),
    'brushes', true,
    -- (update 90: the big paddock (9.6 x 7.6 m) where the island had room for it: the window shows its picture)
    'big', f.paddock_big) end -- (update 57: friends on the ranch are here)
  from farm_farms f where f.owner = owner_id
$$;
revoke execute on function farm_ranch_json(uuid) from public, anon, authenticated;

-- ----- Your paddock's size, set by the page when it puts the paddock down or grows it (only yours, with a paddock) -----
create or replace function farm_paddock_size(req text, big boolean) returns jsonb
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
  if f.paddock is null then raise exception 'Get the paddock first: it comes from the Shop''s Ranch tab.'; end if;
  update farm_farms set paddock_big = coalesce(big, false) where owner = me;
  return farm_answer(me, req, farm_json(me));
end $$;
revoke execute on function farm_paddock_size(text, boolean) from public, anon;
grant execute on function farm_paddock_size(text, boolean) to authenticated;

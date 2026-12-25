-- Sunrise: the admin panel (stage A: me, a player or everyone) and big messages (docs/design/GARDEN_FARM_PRD.md, "The
-- contract: stage A")
--
-- Sunrise's admin (the account named owner when this first runs, kept by its id) can give to one player or to every
-- player from the farm window's Admin panel: farm gold, gems, acorns, items, decorations, Build things and rare animals,
-- a level up (each level's rewards paid) and the merchant here now. Each is one gift that each farm opens the next time
-- it's opened (like mail: nothing in the admin's call touches another farm), within 30 days. Growing, moving time on,
-- sending the merchant away and lowering a level stay for your own farm. The admin can also send a big message (to
-- themselves, a player or everyone) that shows once, in a big window, when the player is free, within 7 days. Every use
-- of the panel is written in the admin's record (a year), with a list of what was sent and Take back.
-- Run it after update 58. Safe to run more than once. It copies 51's farm_get and 58's farm_tester: after running
-- update 51 or 58 again, run this one again. Put the stage's page on main first. In Supabase's SQL editor choose "Run
-- without RLS" if it asks. On a new project (no account named owner yet), add the admin by hand once the account is
-- made: SETUP-ONLINE.md says how.

-- (update 58 first; stopped before anything changes when it isn't there)
do $$
begin
  if not exists (select 1 from pg_proc where proname = 'farm_ripe_at') then
    raise exception 'Run update 58 first (supabase/updates/update-58-farm-tricks-reward.sql), then this one.';
  end if;
end $$;

-- ----- Sunrise's admins: the account named owner when this first ran, by id (never by name again: a mark says it's
-- done); made a farm tester too, in that once-only step. Internal. (Safety's admin, am_i_admin(), the first account,
-- is a separate thing) -----
create table if not exists sunrise_admins (
  user_id uuid primary key references profiles (id) on delete cascade,
  added_at timestamptz not null default now()
);
alter table sunrise_admins enable row level security;
revoke all on sunrise_admins from authenticated, anon;
create table if not exists sunrise_admins_added (
  once boolean primary key default true check (once),
  at timestamptz not null default now()
);
alter table sunrise_admins_added enable row level security;
revoke all on sunrise_admins_added from authenticated, anon;
do $$
begin
  if not exists (select 1 from sunrise_admins_added) then
    insert into sunrise_admins (user_id) select id from profiles where username = 'owner' on conflict do nothing;
    insert into farm_testers (user_id) select user_id from sunrise_admins on conflict do nothing;
    -- (a tester's main task 11 counted done, as update 53's: a tester's farm can't exchange)
    insert into farm_totals (owner, what, n) select user_id, 'exchange', 1 from sunrise_admins on conflict (owner, what) do nothing;
    insert into sunrise_admins_added (once) values (true);
  end if;
end $$;

-- (are you one of Sunrise's admins? yours only; false for everyone else)
create or replace function sunrise_is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and exists (select 1 from sunrise_admins where user_id = auth.uid())
$$;
revoke execute on function sunrise_is_admin() from public, anon;
grant execute on function sunrise_is_admin() to authenticated;

-- ----- The admin's record: every use of the panel (yours, a tester's, Me too), a year; read by no page directly -----
create table if not exists admin_log (
  id bigint generated always as identity primary key,
  by_user uuid references profiles (id) on delete set null,
  tool text not null check (char_length(tool) between 1 and 30),
  target text not null check (char_length(target) between 1 and 40), -- ('me', 'everyone' or a username)
  to_user uuid references profiles (id) on delete set null,
  what jsonb not null default '{}',
  request text,
  at timestamptz not null default now()
);
alter table admin_log enable row level security;
revoke all on admin_log from authenticated, anon;
create index if not exists admin_log_at on admin_log (at);
create or replace function admin_note(me uuid, tool text, target text, to_id uuid, what jsonb, req text) returns void
language plpgsql security definer set search_path = public as $$
begin
  insert into admin_log (by_user, tool, target, to_user, what, request) values (me, left(tool, 30), left(coalesce(target, 'me'), 40), to_id, coalesce(what, '{}'), req);
  delete from admin_log where at < now() - interval '1 year';
end $$;
revoke execute on function admin_note(uuid, text, text, uuid, jsonb, text) from public, anon, authenticated;

-- (the admin's name check: found, their display name, whether they have a farm yet; and how many accounts there are)
create or replace function sunrise_admin_who(name text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  p profiles;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  if not exists (select 1 from sunrise_admins where user_id = me) then raise exception 'That''s for Sunrise''s admin only.'; end if;
  if name is not null and btrim(name) <> '' then
    select * into p from profiles where username = lower(btrim(name));
  end if;
  return jsonb_build_object('found', p.id is not null, 'username', p.username, 'name', p.display_name,
    'farm', p.id is not null and exists (select 1 from farm_farms where owner = p.id), 'accounts', (select count(*) from profiles));
end $$;
revoke execute on function sunrise_admin_who(text) from public, anon;
grant execute on function sunrise_admin_who(text) to authenticated;

-- ----- A Build thing given by Sunrise: a third way to earn things (decision 0012) -----
alter table earned drop constraint if exists earned_source_check;
alter table earned add constraint earned_source_check check (source in ('farm_merchant', 'farm_testing', 'farm_gift')) not valid;
create or replace function earn_item(who uuid, item text, source text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if who is null or item is null or item !~ '^[a-z]+\.[a-zA-Z0-9_]{1,60}$' then raise exception 'That isn''t a thing to earn.'; end if;
  if source is null or source not in ('farm_merchant', 'farm_testing', 'farm_gift') then raise exception 'That isn''t a way to earn things.'; end if;
  insert into earned (user_id, item, source) values (who, earn_item.item, earn_item.source) on conflict do nothing;
end $$;
revoke execute on function earn_item(uuid, text, text) from public, anon, authenticated;

-- ----- Gifts from Sunrise: one row a gift (to one player, or none: everyone), each farm opening it once, within 30
-- days; an everyone gift only for the accounts made before it. Internal -----
create table if not exists sunrise_gifts (
  id bigint generated always as identity primary key,
  by_user uuid references profiles (id) on delete set null,
  to_user uuid references profiles (id) on delete cascade,
  what jsonb not null,
  words text not null check (char_length(words) between 1 and 120),
  at timestamptz not null,
  taken_back timestamptz
);
alter table sunrise_gifts enable row level security;
revoke all on sunrise_gifts from authenticated, anon;
create index if not exists sunrise_gifts_to on sunrise_gifts (to_user, at);
create table if not exists sunrise_gifts_opened (
  gift bigint not null references sunrise_gifts (id) on delete cascade,
  owner uuid not null references profiles (id) on delete cascade,
  at timestamptz not null,
  primary key (gift, owner)
);
alter table sunrise_gifts_opened enable row level security;
revoke all on sunrise_gifts_opened from authenticated, anon;

-- (a gift's words for its card: "10,000 farm gold", "12 potato seeds", "a garden bench", "level 20")
create or replace function sunrise_gift_words(what jsonb) returns text
language plpgsql stable security definer set search_path = public as $$
declare
  n bigint := coalesce((what ->> 'n')::bigint, 1);
  it text := what ->> 'item';
  bid text;
  nm text;
  num text := to_char(coalesce((what ->> 'n')::bigint, 1), 'FM999,999,999,999');
begin
  if what ? 'money' then
    return num || ' ' || case what ->> 'money' when 'gold' then 'farm gold' when 'gems' then case when n = 1 then 'gem' else 'gems' end else case when n = 1 then 'acorn' else 'acorns' end end;
  elsif what ? 'item' then
    bid := split_part(regexp_replace(it, '^seed\.', ''), '~', 1);
    nm := case
      when it = 'bean.golden' then case when n = 1 then 'golden bean' else 'golden beans' end
      when it = 'fertiliser' then case when n = 1 then 'bag of fertiliser' else 'bags of fertiliser' end
      when it = 'fertiliser.fast' then case when n = 1 then 'bag of fast fertiliser' else 'bags of fast fertiliser' end
      when it like 'goods.%' then (case when it like '%~giant' then 'giant ' else '' end) || lower((select k.good_name from farm_animal_kinds k where k.good = bid))
      when it like 'seed.%' then (case when it like '%~rare' then 'rare ' else '' end) || lower((select c.name from farm_crops c where c.id = bid)) || case when n = 1 then ' seed' else ' seeds' end
      else (case when it like '%~rare' then 'rare ' else '' end) || lower((select c.name from farm_crops c where c.id = bid))
    end;
    return case when it like 'seed.%' or it like 'bean.%' or it like 'fertiliser%' then num || ' ' || coalesce(nm, it) else num || ' × ' || coalesce(nm, it) end;
  elsif what ? 'deco' then
    return coalesce((select d.one from farm_decoration_kinds d where d.id = what ->> 'deco'), 'a decoration');
  elsif what ? 'ware' then
    return coalesce((select w.one from farm_ware_kinds w where w.id = what ->> 'ware'), 'a thing for Build');
  elsif what ? 'level' then
    return 'up to level ' || (what ->> 'level');
  elsif what ? 'merchant' then
    return 'the travelling merchant, here now';
  end if;
  return 'a gift';
end $$;
revoke execute on function sunrise_gift_words(jsonb) from public, anon, authenticated;

-- (opening your waiting gifts, each in a step of its own: one that can't be taken yet (no paddock; a full warehouse)
-- waits; anything else is passed by and noted in the record, never stopping the farm's opening; the card's words and
-- the levels reached)
create or replace function sunrise_gift_open(me uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  g sunrise_gifts;
  f farm_farms;
  made timestamptz := (select p.created_at from profiles p where p.id = me);
  opened jsonb := '[]';
  reached jsonb := '[]';
  got jsonb;
  lv integer;
  need numeric;
  gave boolean;
begin
  for g in select * from sunrise_gifts x where (x.to_user = me or (x.to_user is null and (made is null or made <= x.at)))
      and x.taken_back is null and x.at > farm_now() - interval '30 days'
      and not exists (select 1 from sunrise_gifts_opened o where o.gift = x.id and o.owner = me)
      order by x.at, x.id loop
    begin
      got := '[]';
      gave := true;
      if g.what ? 'money' then
        perform farm_pay(me, g.what ->> 'money', (g.what ->> 'n')::bigint, 'A gift from Sunrise', null);
      elsif g.what ? 'item' then
        perform farm_give(me, g.what ->> 'item', (g.what ->> 'n')::integer);
      elsif g.what ? 'deco' then
        select * into f from farm_farms where owner = me;
        if f.paddock is null then raise exception 'Get the paddock first: it''s in the Shop''s Ranch part.'; end if;
        gave := not exists (select 1 from farm_decorations d where d.owner = me and d.decoration = g.what ->> 'deco');
        insert into farm_decorations (owner, decoration, at) values (me, g.what ->> 'deco', farm_now()) on conflict do nothing;
      elsif g.what ? 'ware' then
        -- (one you have already (a thing, or a rare animal of that look): opened, no card)
        gave := not (farm_ware_had(me, g.what ->> 'ware') or exists (select 1 from farm_animals x where x.owner = me and x.look = g.what ->> 'ware'));
        perform farm_ware_give(me, g.what ->> 'ware', 'farm_gift');
      elsif g.what ? 'level' then
        -- (up only: the XP it takes, so each level's gold and gems are paid as in play)
        lv := (g.what ->> 'level')::integer;
        select * into f from farm_farms where owner = me;
        need := (select l.total from farm_levels l where l.level = lv) - f.xp;
        gave := need > 0;
        if need > 0 then got := farm_add_xp(me, need, null); end if;
      elsif g.what ? 'merchant' then
        select * into f from farm_farms where owner = me;
        if f.paddock is null then raise exception 'Get the paddock first: it''s in the Shop''s Ranch part.'; end if;
        perform farm_merchant_open(me);
        update farm_farms set merchant_from = farm_now(), merchant_until = farm_now() + interval '48 hours', merchant_clock = coalesce(merchant_clock, 0) + 1 where owner = me;
        perform farm_merchant_open(me);
      end if;
      insert into sunrise_gifts_opened (gift, owner, at) values (g.id, me, farm_now());
      if gave then opened := opened || jsonb_build_array(jsonb_build_object('id', g.id, 'words', g.words, 'ware', g.what ? 'ware')); end if;
      reached := reached || got;
    exception when others then
      -- (can't be taken yet (no paddock, a full warehouse), or the database busy (a deadlock, a lock, short of room):
      -- waits, opened when it can be; anything else is passed by, noted in the record)
      if sqlerrm like 'Your warehouse is full%' or sqlerrm like 'Get the paddock first%' or sqlstate like '40%' or sqlstate like '53%' or sqlstate like '55%' or sqlstate like '57%' then
        null;
      else
        insert into sunrise_gifts_opened (gift, owner, at) values (g.id, me, farm_now()) on conflict do nothing;
        perform admin_note(g.by_user, 'gift_failed', 'me', me, jsonb_build_object('gift', g.id, 'why', left(sqlerrm, 200)), null);
      end if;
    end;
  end loop;
  return jsonb_build_object('gifts', opened, 'levels', reached);
end $$;
revoke execute on function sunrise_gift_open(uuid) from public, anon, authenticated;

-- (a gift sent: the admin's farm_tester for a player or everyone; its words and its row)
create or replace function sunrise_gift_send(me uuid, to_id uuid, gw jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  w text := sunrise_gift_words(gw);
  gid bigint;
begin
  delete from sunrise_gifts where at < farm_now() - interval '60 days';
  insert into sunrise_gifts (by_user, to_user, what, words, at) values (me, to_id, gw, left(w, 120), farm_now()) returning id into gid;
  return jsonb_build_object('id', gid, 'words', w);
end $$;
revoke execute on function sunrise_gift_send(uuid, uuid, jsonb) from public, anon, authenticated;

-- ----- The panel: a copy of 58's farm_tester, for a player or everyone too (stage A), every use in the record -----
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
  tgt jsonb := case when jsonb_typeof(arg) = 'object' then arg -> 'target' end; -- (stage A: whose: me (none), a player, everyone)
  to_id uuid;
  tname text;
  gift_what jsonb;
  sent jsonb;
  cap bigint;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  if not exists (select 1 from farm_testers where user_id = me) then raise exception 'That''s for the farm''s testers only.'; end if;
  perform farm_pace_check(me);
  f := farm_lock(me);
  a := farm_answered(me, req);
  if a is not null then return a; end if;
  if arg is null or jsonb_typeof(arg) <> 'object' then raise exception 'The farm can''t do that.'; end if;
  insert into farm_totals (owner, what, n) values (me, 'exchange', 1) on conflict (owner, what) do nothing; -- (the caller's own only)
  if tgt is not null and tgt <> '"me"'::jsonb then
    -- (stage A: for a player or everyone: Sunrise's admin only; the adding tools only (give, level up, the merchant here),
    -- each one gift that each farm opens on its own next opening: nothing here touches another farm)
    if not exists (select 1 from sunrise_admins where user_id = me) then raise exception 'That''s for Sunrise''s admin only.'; end if;
    if tgt = '"everyone"'::jsonb then
      tname := 'everyone';
    elsif jsonb_typeof(tgt) = 'object' and jsonb_typeof(tgt -> 'user') = 'string' then
      select p.id, p.username into to_id, tname from profiles p where p.username = lower(btrim(tgt ->> 'user'));
      if to_id is null then raise exception 'There''s nobody called %.', left(btrim(tgt ->> 'user'), 20); end if;
    else
      raise exception 'The farm can''t do that.';
    end if;
    if tool = 'give' then
      num := case when jsonb_typeof(arg -> 'n') = 'number' then (arg ->> 'n')::numeric end;
      if arg ? 'deco' or arg ? 'ware' then num := 1; end if;
      cap := case when arg ? 'money' then 100000 else 1000 end;
      if num is null or num <> trunc(num) or num < 1 or num > cap then raise exception 'For others, choose 1 to %.', to_char(cap, 'FM999,999'); end if;
      if arg ? 'money' then
        if coalesce(arg ->> 'money', '') not in ('gold', 'gems', 'acorns') then raise exception 'The farm can''t do that.'; end if;
        gift_what := jsonb_build_object('money', arg ->> 'money', 'n', num::bigint);
      elsif arg ? 'item' then
        it := arg ->> 'item';
        if it is null or not (it in ('fertiliser', 'fertiliser.fast', 'bean.golden')
          or exists (select 1 from farm_crops c where it in ('seed.' || c.id, c.id, c.id || '~rare', 'seed.' || c.id || '~rare'))
          or exists (select 1 from farm_animal_kinds k where it in (k.good, k.good || '~giant'))) then
          raise exception 'There''s nothing like that.';
        end if;
        gift_what := jsonb_build_object('item', it, 'n', num::bigint);
      elsif arg ? 'ware' then
        if not exists (select 1 from farm_ware_kinds where id = arg ->> 'ware') then raise exception 'There''s nothing like that.'; end if;
        gift_what := jsonb_build_object('ware', arg ->> 'ware');
      elsif arg ? 'deco' then
        if not exists (select 1 from farm_decoration_kinds where id = arg ->> 'deco') then raise exception 'There''s nothing like that.'; end if;
        gift_what := jsonb_build_object('deco', arg ->> 'deco');
      else
        raise exception 'The farm can''t do that.';
      end if;
    elsif tool = 'level' then
      select max(level) into top from farm_levels;
      num := case when jsonb_typeof(arg -> 'n') = 'number' then (arg ->> 'n')::numeric end;
      if num is null or num <> trunc(num) or num < 1 or num > top then raise exception 'Choose a level from 1 to %.', top; end if;
      gift_what := jsonb_build_object('level', num::integer);
    elsif tool = 'merchant' and arg ->> 'to' = 'here' then
      gift_what := jsonb_build_object('merchant', 'here');
    else
      raise exception 'That''s for your own farm only.';
    end if;
    sent := sunrise_gift_send(me, to_id, gift_what) || jsonb_build_object('to', tname);
    perform admin_note(me, tool, tname, to_id, gift_what, req);
    return farm_answer(me, req, farm_json(me) || jsonb_build_object('tested', tool, 'hours', 0, 'grown', 0, 'sent', sent));
  end if;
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
  perform admin_note(me, tool, 'me', me, arg, req); -- (stage A: every use of the panel in the record)
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('tested', tool, 'hours', h, 'grown', grown));
end $$;
revoke execute on function farm_tester(text, jsonb, text) from public, anon;
grant execute on function farm_tester(text, jsonb, text) to authenticated;

-- ----- Opening your farm: a copy of 51's farm_get, opening gifts from Sunrise -----
create or replace function farm_get() returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  r record;
  rewards jsonb := '[]';
  opened jsonb; -- (stage A: gifts from Sunrise opened)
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
  return farm_json(me) || jsonb_build_object('invite_rewards', rewards, 'sunrise_gifts', opened -> 'gifts', 'sunrise_levels', opened -> 'levels');
end $$;
revoke execute on function farm_get() from public, anon;
grant execute on function farm_get() to authenticated;

-- ----- Big messages from Sunrise: to one person (yourself, to see it), or none: everyone (the accounts made before it);
-- each shown once, in a big window, within 7 days; read through row-level security (and so heard live) -----
create table if not exists big_messages (
  id bigint generated always as identity primary key,
  by_user uuid references profiles (id) on delete set null,
  to_user uuid references profiles (id) on delete cascade,
  words text not null check (char_length(words) between 1 and 300),
  at timestamptz not null default now(),
  taken_back timestamptz,
  request text not null check (request ~ '^[A-Za-z0-9_-]{8,64}$'),
  unique (by_user, request)
);
alter table big_messages enable row level security;
revoke all on big_messages from anon;
revoke insert, update, delete, truncate, references, trigger on big_messages from authenticated;
grant select on big_messages to authenticated;
create index if not exists big_messages_to on big_messages (to_user, at);
-- (one for you: to you, or to everyone and sent after your account was made; the last 7 days; not taken back)
create or replace function big_message_for(m_to uuid, m_at timestamptz, m_back timestamptz, who uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select who is not null and m_back is null and m_at > now() - interval '7 days'
    and (m_to = who or (m_to is null and m_at >= coalesce((select p.created_at from profiles p where p.id = who), '-infinity'::timestamptz)))
$$;
revoke execute on function big_message_for(uuid, timestamptz, timestamptz, uuid) from public, anon;
grant execute on function big_message_for(uuid, timestamptz, timestamptz, uuid) to authenticated;
drop policy if exists "big messages for you" on big_messages;
create policy "big messages for you" on big_messages for select to authenticated using (big_message_for(to_user, at, taken_back, auth.uid()));
create table if not exists big_message_reads (
  message bigint not null references big_messages (id) on delete cascade,
  user_id uuid not null references profiles (id) on delete cascade,
  at timestamptz not null default now(),
  primary key (message, user_id)
);
alter table big_message_reads enable row level security;
revoke all on big_message_reads from anon, authenticated;
-- (heard live: added to the live updates once; nothing to do where there are none)
do $$ begin
  alter publication supabase_realtime add table big_messages;
exception when duplicate_object or undefined_object then null;
end $$;

-- (a big message sent: Sunrise's admin only; to "me" (or none), {"user": name} or "everyone"; the words trimmed, control
-- and direction-flipping characters taken out, 1 to 300 letters, at most 8 line breaks; 5 a day to everyone; a request
-- answered once)
create or replace function big_message_send(target jsonb, words text, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  to_id uuid;
  tname text;
  w text;
  m big_messages;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  if not exists (select 1 from sunrise_admins where user_id = me) then raise exception 'That''s for Sunrise''s admin only.'; end if;
  if req is null or req !~ '^[A-Za-z0-9_-]{8,64}$' then raise exception 'That request isn''t right.'; end if;
  perform pg_advisory_xact_lock(hashtext('big_message_send:' || me::text));
  select * into m from big_messages x where x.by_user = me and x.request = req;
  if found then
    return jsonb_build_object('id', m.id, 'to', case when m.to_user is null then 'everyone' when m.to_user = me then 'me' else (select p.username from profiles p where p.id = m.to_user) end);
  end if;
  if target is null or target = '"me"'::jsonb then
    to_id := me;
    tname := 'me';
  elsif target = '"everyone"'::jsonb then
    tname := 'everyone';
  elsif jsonb_typeof(target) = 'object' and jsonb_typeof(target -> 'user') = 'string' then
    select p.id, p.username into to_id, tname from profiles p where p.username = lower(btrim(target ->> 'user'));
    if to_id is null then raise exception 'There''s nobody called %.', left(btrim(target ->> 'user'), 20); end if;
  else
    raise exception 'Choose who it''s for.';
  end if;
  w := regexp_replace(coalesce(words, ''), E'\r\n?|[\u2028\u2029]', E'\n', 'g');
  w := regexp_replace(w, '[\u0001-\u0009\u000B-\u001F\u007F-\u009F\u200B\u200C\u200E\u200F\u202A-\u202E\u2066-\u2069\uFEFF]', '', 'g');
  w := regexp_replace(w, '^[\s\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]+|[\s\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]+$', '', 'g');
  if w = '' then raise exception 'Write your message first.'; end if;
  if char_length(w) > 300 then raise exception 'A big message is at most 300 letters.'; end if;
  if char_length(w) - char_length(replace(w, E'\n', '')) > 8 then raise exception 'A big message has at most 8 line breaks.'; end if;
  if to_id is null and (select count(*) from big_messages x where x.to_user is null and x.at > now() - interval '1 day') >= 5 then
    raise exception 'That''s 5 big messages to everyone today: send the next tomorrow.';
  end if;
  delete from big_messages where at < now() - interval '7 days';
  insert into big_messages (by_user, to_user, words, request) values (me, to_id, w, req) returning * into m;
  perform admin_note(me, 'message', tname, to_id, jsonb_build_object('words', w), req);
  return jsonb_build_object('id', m.id, 'to', tname);
end $$;
revoke execute on function big_message_send(jsonb, text, text) from public, anon;
grant execute on function big_message_send(jsonb, text, text) to authenticated;

-- (your big messages not read yet, oldest first)
create or replace function big_messages_waiting() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'words', m.words, 'at', m.at) order by m.at, m.id), '[]'::jsonb)
  from big_messages m
  where big_message_for(m.to_user, m.at, m.taken_back, auth.uid())
    and not exists (select 1 from big_message_reads r where r.message = m.id and r.user_id = auth.uid())
$$;
revoke execute on function big_messages_waiting() from public, anon;
grant execute on function big_messages_waiting() to authenticated;

-- (one read: never shown to you again, on any device; only one that's for you)
create or replace function big_message_read(id bigint) returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  if exists (select 1 from big_messages m where m.id = big_message_read.id and big_message_for(m.to_user, m.at, m.taken_back, me)) then
    insert into big_message_reads (message, user_id) values (big_message_read.id, me) on conflict do nothing;
  end if;
end $$;
revoke execute on function big_message_read(bigint) from public, anon;
grant execute on function big_message_read(bigint) to authenticated;

-- ----- What you've sent: the last 20 gifts and big messages (when, to whom, what, how many opened or read), and taking
-- one back (it stops for everyone who hasn't opened or seen it yet) -----
create or replace function admin_sent() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  if not exists (select 1 from sunrise_admins where user_id = me) then raise exception 'That''s for Sunrise''s admin only.'; end if;
  return coalesce((select jsonb_agg(x.j order by x.at desc, x.id desc) from (
    select * from (
      select g.at, g.id, jsonb_build_object('kind', 'gift', 'id', g.id, 'at', g.at, 'words', g.words, 'back', g.taken_back is not null,
        'to', case when g.to_user is null then 'everyone' when g.to_user = me then 'me' else (select p.username from profiles p where p.id = g.to_user) end,
        'opened', (select count(*) from sunrise_gifts_opened o where o.gift = g.id)) as j
      from sunrise_gifts g where g.by_user = me
      union all
      select m.at, m.id, jsonb_build_object('kind', 'message', 'id', m.id, 'at', m.at, 'words', m.words, 'back', m.taken_back is not null,
        'to', case when m.to_user is null then 'everyone' when m.to_user = me then 'me' else (select p.username from profiles p where p.id = m.to_user) end,
        'opened', (select count(*) from big_message_reads r where r.message = m.id))
      from big_messages m where m.by_user = me
    ) y order by y.at desc, y.id desc limit 20
  ) x), '[]'::jsonb);
end $$;
revoke execute on function admin_sent() from public, anon;
grant execute on function admin_sent() to authenticated;

create or replace function admin_take_back(kind text, id bigint) returns jsonb
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  if not exists (select 1 from sunrise_admins where user_id = me) then raise exception 'That''s for Sunrise''s admin only.'; end if;
  if kind = 'gift' then
    update sunrise_gifts g set taken_back = coalesce(g.taken_back, now()) where g.id = admin_take_back.id and g.by_user = me;
  elsif kind = 'message' then
    update big_messages m set taken_back = coalesce(m.taken_back, now()) where m.id = admin_take_back.id and m.by_user = me;
  else
    raise exception 'There''s nothing like that.';
  end if;
  if not found then raise exception 'There''s nothing like that.'; end if;
  perform admin_note(me, 'take_back', 'me', null, jsonb_build_object('kind', kind, 'id', id), null);
  return admin_sent();
end $$;
revoke execute on function admin_take_back(text, bigint) from public, anon;
grant execute on function admin_take_back(text, bigint) to authenticated;

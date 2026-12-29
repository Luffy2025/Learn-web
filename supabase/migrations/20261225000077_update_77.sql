-- Sunrise: the Admin panel's money, as much as you like (the product owner, 29 December 2026: "there should be no limit to
-- how much currency you can give to myself or anyone", for the admin panel). Farm gold, gems and acorns given to your own
-- farm, a player or everyone: any whole number from 1, up to a thousand million million (what the farm's numbers hold
-- safely); things keep their limits (1,000,000 for yourself, 1,000 for others). A gift's words count numbers that big.
-- Supabase's GitHub link runs it when main gets it; by hand: after update 76. Safe to run more than once.

-- (update 76 first; stopped before anything changes when it isn't there)
do $$
begin
  if to_regclass('public.farm_events') is null then
    raise exception 'Run update 76 first (supabase/updates/update-76-farm-events.sql), then this one.';
  end if;
end $$;

-- ----- The testers' and the admin's tools: a copy of the latest farm_tester, money uncapped -----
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
      -- (update 77: money as much as you like (the product owner): up to a thousand million million, what the numbers hold)
      cap := case when arg ? 'money' then 1000000000000000 else 1000 end;
      if num is null or num <> trunc(num) or num < 1 or num > cap then raise exception '%', case when arg ? 'money' then 'Choose a whole number, 1 or more.' else 'For others, choose 1 to ' || to_char(cap, 'FM999,999') || '.' end; end if;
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
    if num is null or num <> trunc(num) or num < 1 or num > (case when arg ? 'money' then 1000000000000000 else 1000000 end) then raise exception '%', case when arg ? 'money' then 'Choose a whole number, 1 or more.' else 'Choose 1 to 1,000,000.' end; end if; -- (update 77: money as much as you like)
    n := num::bigint;
    if arg ? 'money' then
      if coalesce(arg ->> 'money', '') not in ('gold', 'gems', 'acorns') then raise exception 'The farm can''t do that.'; end if;
      perform farm_pay(me, arg ->> 'money', n, 'Testing', req);
    elsif arg ? 'item' then
      it := arg ->> 'item';
      if it is null or not (it in ('fertiliser', 'fertiliser.fast', 'bean.golden', 'trick.weed', 'trick.bug', 'trick.mosquito')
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
    update farm_animals set grown_at = grown_at - shift, bought_at = bought_at - shift, mosquito_at = mosquito_at - shift, mosquito_pulled = mosquito_pulled - shift where owner = me; -- (stage 5c3: a cloud's times too)
    update farm_farms set settled_at = settled_at - shift, trough_out = trough_out - shift,
      merchant_from = merchant_from - shift, merchant_until = merchant_until - shift where owner = me;
    update farm_settings set food_until = food_until - shift where owner = me and food_until is not null;
    -- (update 63: a trip's times too: its start, its back time, each postcard's time)
    update farm_trips set started = started - shift, back_at = back_at - shift,
      cards = (select coalesce(jsonb_agg(c || jsonb_build_object('at', (c ->> 'at')::bigint - floor(h * 3600)::bigint)), '[]') from jsonb_array_elements(cards) c)
      where owner = me;
  elsif tool = 'trip' then
    -- (update 63: your pet home now: its back time and every postcard's now (none moved later))
    update farm_trips set back_at = least(back_at, farm_now()),
      cards = (select coalesce(jsonb_agg(c || jsonb_build_object('at', least((c ->> 'at')::bigint, floor(extract(epoch from farm_now()))::bigint))), '[]') from jsonb_array_elements(cards) c)
      where owner = me and not home;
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

-- ----- A gift's words: a copy of the latest, its number however big -----
create or replace function sunrise_gift_words(what jsonb) returns text
language plpgsql stable security definer set search_path = public as $$
declare
  n bigint := coalesce((what ->> 'n')::bigint, 1);
  it text := what ->> 'item';
  bid text;
  nm text;
  num text := to_char(coalesce((what ->> 'n')::bigint, 1), 'FM999,999,999,999,999,999');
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


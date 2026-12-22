-- Update 41: Sunrise World, the Farm: inviting friends, a welcome back (docs/design/GARDEN_FARM_PRD.md, "The contract:
-- stage 3", part 3c)
--
-- Inviting a Sunrise friend who has no farm yet (R24): once each, at most 20 waiting; they see who invited them when they
-- open the farm (nothing else tells them); once they've played their farm on 3 days and you're real friends, a small
-- reward (2 bags of fertiliser and 10 gems, at most 5 in all), settled in your own call. Nothing asks you to invite, and
-- nothing pays for bringing someone back. A welcome back: away 14 days or more, once a month, 6 of the newest
-- once-a-day seed and a bag of fertiliser. Run it after update 40. Safe to run more than once.

-- ----- Invites: who invited whom (once a pair), and when its reward was given -----
create table if not exists farm_invites (
  inviter uuid not null references profiles (id) on delete cascade,
  invitee uuid not null references profiles (id) on delete cascade,
  at timestamptz not null,
  rewarded_at timestamptz,
  primary key (inviter, invitee),
  check (inviter <> invitee)
);
create index if not exists farm_invites_invitee on farm_invites (invitee);
alter table farm_invites enable row level security;
revoke all on farm_invites from authenticated, anon;

-- ----- Helpers (not called by the page) -----
-- (who invited you, by name: real Sunrise friends still, not blocked either way; in your farm's first week)
create or replace function farm_invited_by(me uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce((select jsonb_agg(farm_name(i.inviter) order by i.at)
    from farm_invites i join farm_farms f on f.owner = me
    where i.invitee = me and f.made_day >= farm_day() - 6 and are_friends(me, i.inviter) and not is_blocked_between(me, i.inviter)), '[]')
$$;
revoke execute on function farm_invited_by(uuid) from public, anon, authenticated;

-- (a welcome back offered when it's earned: 14 days or more since you last played (or since the farm was made, if it
-- hasn't been played since update 39); one a month (Sydney's). Recorded before the day's first action marks it played
-- (farm_mark_day), and by farm_get: so doing something first never takes it away)
create or replace function farm_offer_welcome(me uuid) returns void
language plpgsql security definer set search_path = public as $$
declare f farm_farms;
begin
  select * into f from farm_farms where owner = me;
  if found and coalesce(f.played_day, f.made_day) <= farm_day() - 14 then
    insert into farm_claims (owner, what, at) values (me, 'welcome-offer:' || to_char(farm_day(), 'YYYY-MM'), farm_now()) on conflict do nothing;
  end if;
end $$;
revoke execute on function farm_offer_welcome(uuid) from public, anon, authenticated;

-- (the month of a welcome back waiting: this month's offer, or last month's (offered on the 31st, claimed on the 1st),
-- not yet claimed; null: none)
create or replace function farm_welcome_month(me uuid) returns text
language sql stable security definer set search_path = public as $$
  select substring(o.what from 15) from farm_claims o
  where o.owner = me and o.what in ('welcome-offer:' || to_char(farm_day(), 'YYYY-MM'), 'welcome-offer:' || to_char(farm_day() - interval '1 month', 'YYYY-MM'))
    and not exists (select 1 from farm_claims c where c.owner = me and c.what = 'welcome:' || substring(o.what from 15))
  order by o.what desc limit 1
$$;
revoke execute on function farm_welcome_month(uuid) from public, anon, authenticated;
create or replace function farm_welcome_waiting(me uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select farm_welcome_month(me) is not null
$$;
revoke execute on function farm_welcome_waiting(uuid) from public, anon, authenticated;

-- (update 39's played day, and: a welcome back earned is offered first)
create or replace function farm_mark_day(me uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform farm_offer_welcome(me);
  update farm_farms set played_day = farm_day() where owner = me and played_day is distinct from farm_day();
  if found then perform farm_count(me, 'days', 1, null); end if;
end $$;
revoke execute on function farm_mark_day(uuid) from public, anon, authenticated;

-- ----- What the page calls -----

-- Your Sunrise friends without a farm (to invite: R24), each with whether you've invited them; not blocked either way;
-- none while you're restricted. (A call of its own: farm_friends keeps its shape for pages from before stage 3c)
create or replace function farm_invitable() returns jsonb
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  if is_restricted(me) then return '[]'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', x.other, 'name', farm_name(x.other),
      'invited', exists (select 1 from farm_invites i where i.inviter = me and i.invitee = x.other)) order by lower(farm_name(x.other)))
    from (select case when fr.requester = me then fr.addressee else fr.requester end as other
      from friendships fr where fr.status = 'accepted' and (fr.requester = me or fr.addressee = me)) x
    where not exists (select 1 from farm_farms f where f.owner = x.other) and not is_blocked_between(me, x.other)), '[]');
end $$;
revoke execute on function farm_invitable() from public, anon;
grant execute on function farm_invitable() to authenticated;

-- Invite a Sunrise friend to the farm (R24): you have a farm; they're a friend without one (not blocked either way, you
-- not restricted); once a pair; at most 20 waiting (not yet started). They see who invited them when they open the farm;
-- nothing else tells them. Your reward is settled in your own farm_get, once they've played on 3 days
create or replace function farm_invite(friend_id uuid, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  answered jsonb;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  if not exists (select 1 from farm_farms where owner = me) then raise exception 'Open your own farm first.'; end if;
  perform farm_lock(me);
  answered := farm_answered(me, req);
  if answered is not null then return answered; end if;
  if friend_id is null or friend_id = me or is_restricted(me) or not are_friends(me, friend_id) or is_blocked_between(me, friend_id) then
    raise exception 'That isn''t one of your friends.';
  end if;
  if exists (select 1 from farm_farms where owner = friend_id) then raise exception 'They''ve a farm already.'; end if;
  if exists (select 1 from farm_invites where inviter = me and invitee = friend_id) then raise exception 'You''ve invited them already.'; end if;
  if (select count(*) from farm_invites i where i.inviter = me and not exists (select 1 from farm_farms f where f.owner = i.invitee)) >= 20 then
    raise exception 'That''s 20 invites waiting: when some start a farm, invite more.';
  end if;
  insert into farm_invites (inviter, invitee, at) values (me, friend_id, farm_now());
  return farm_answer(me, req, jsonb_build_object('invited', friend_id));
end $$;
revoke execute on function farm_invite(uuid, text) from public, anon;
grant execute on function farm_invite(uuid, text) to authenticated;

-- ----- Update 39's and 40's farm, with stage 3c's changes -----

-- Your farm, now (update 39's, and: a friend's invite rewarded; a welcome back offered when it's earned)
create or replace function farm_get() returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  r record;
  rewards jsonb := '[]';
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
  -- days and friends' day counts 8, whoever opens a farm: a child who stops playing doesn't keep collecting who visited)
  delete from farm_ledger where owner = me and at < farm_now() - interval '90 days';
  delete from farm_requests where owner = me and at < farm_now() - interval '1 day';
  delete from farm_counts where owner = me and day < farm_day() - 8;
  delete from farm_log where at < farm_now() - interval '7 days';
  delete from farm_friend_day where day < farm_day() - 8;
  return farm_json(me) || jsonb_build_object('invite_rewards', rewards);
end $$;
revoke execute on function farm_get() from public, anon;
grant execute on function farm_get() to authenticated;

-- Your farm as the page sees it (update 40's, and: who invited you; a welcome back waiting)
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
    'picked', coalesce((select jsonb_object_agg(q.plot, q.picked) from farm_plots q where q.owner = me and q.picked > 0), '{}'),
    'invited_by', farm_invited_by(me),
    'welcome', farm_welcome_waiting(me),
    'counts', coalesce((select jsonb_object_agg(day, w) from (select day, jsonb_object_agg(what, n) w from farm_counts
      where owner = me and day >= today - 6 group by day) x), '{}'));
end $$;
revoke execute on function farm_json(uuid) from public, anon, authenticated;

-- Claiming (update 40's, and: the welcome back)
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
  mon text; -- (a welcome back's month)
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
  elsif what = 'welcome' then
    -- (update 41: the welcome back offered this month: 6 of the newest once-a-day seed open to you, a bag of fertiliser)
    mon := farm_welcome_month(me); -- (this month's, or last month's still waiting)
    if mon is null then raise exception 'There''s nothing like that to claim.'; end if;
    insert into farm_claims (owner, what, at) values (me, 'welcome:' || mon, farm_now());
    select * into c from farm_crops where for_sale and rhythm = 'day' and harvests = 1 and level <= f.level
      order by level desc, sort limit 1;
    perform farm_give(me, 'seed.' || c.id, 6);
    perform farm_give(me, 'fertiliser', 1);
  else
    raise exception 'There''s nothing like that to claim.';
  end if;
  return farm_answer(me, req, farm_json(me) || jsonb_build_object('levels', reached));
end $$;
revoke execute on function farm_claim(text, text) from public, anon;
grant execute on function farm_claim(text, text) to authenticated;

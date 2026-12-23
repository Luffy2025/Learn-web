-- Update 39: Sunrise World, the Farm: friends' farms (docs/design/GARDEN_FARM_PRD.md, "The contract: stage 3", part 3a)
--
-- Your Sunrise friends who have a farm, their farms to visit (as a friend sees them: never what's hidden: problems not yet
-- come, their wallet, warehouse or tasks), helping them (tending their crops' weeds, bugs and dry patches: you get the
-- tending XP, within the day's limit; their crop keeps its fruit), your farm's log (who visited and helped: kept 7 days)
-- and a Thank you for a friend's help (once a day each). Every friend action asks, here, each time: friends, not blocked
-- either way, you not restricted, and their home island open to friends (a child who chose "Nobody can visit" has a closed
-- farm too). It also starts counting, for stage 3b's "real friends" rule, the days each farm is played (a day with
-- something done on your own farm: opening it doesn't count) and when a friendship was accepted.
-- Run it after update 38. Safe to run more than once.

-- ----- When a friendship began: its acceptance (old rows: the day the request was sent) -----
alter table friendships add column if not exists accepted_at timestamptz;
update friendships set accepted_at = created_at where status = 'accepted' and accepted_at is null;
create or replace function friendship_accepted_at() returns trigger language plpgsql set search_path = public as $$
begin
  if new.status = 'accepted' and (tg_op = 'INSERT' or old.status <> 'accepted') then
    new.accepted_at := coalesce(new.accepted_at, now());
  end if;
  return new;
end $$;
drop trigger if exists friendship_accepted_at on friendships;
create trigger friendship_accepted_at before insert or update of status on friendships
  for each row execute function friendship_accepted_at();

-- ----- The days a farm is played (lifetime), and the last one -----
alter table farm_farms add column if not exists played_day date;
-- (`not valid`: running this again after update 42, whose rows have names of their own, still works; run 42 again then)
alter table farm_totals drop constraint if exists farm_totals_what_check;
alter table farm_totals add constraint farm_totals_what_check
  check (what ~ '^(plant|harvest|sell|tend|buy|exchange|feed|days|help|kind:(veg|fruit|flower)\.[a-z_]{1,30})$') not valid;
alter table farm_counts drop constraint if exists farm_counts_what_check;
alter table farm_counts add constraint farm_counts_what_check
  check (what in ('plant', 'harvest', 'sell', 'tend', 'buy', 'exchange', 'feed', 'help')) not valid;

-- ----- Your farm's log: who visited and helped (later: picked, played a trick, was caught), and thanks: kept 7 days -----
create table if not exists farm_log (
  id bigint generated always as identity primary key,
  owner uuid not null references profiles (id) on delete cascade, -- (whose farm)
  who uuid not null references profiles (id) on delete cascade, -- (the friend)
  what text not null check (what in ('visit', 'help', 'pick', 'trick', 'caught', 'thanks')),
  plot smallint check (plot between 0 and 23),
  crop text,
  n integer not null default 1 check (n >= 0),
  at timestamptz not null
);
create index if not exists farm_log_owner on farm_log (owner, at desc);
create index if not exists farm_log_at on farm_log (at); -- (everyone's old entries cleared: see farm_get)
-- (the day's counts of what you did on each friend's farm, for the limits: kept 8 days)
create table if not exists farm_friend_day (
  owner uuid not null references profiles (id) on delete cascade, -- (who did it)
  friend uuid not null references profiles (id) on delete cascade, -- (on whose farm)
  day date not null,
  what text not null check (what in ('visit', 'help_xp', 'thanks')),
  n integer not null default 0 check (n >= 0),
  primary key (owner, friend, day, what)
);
create index if not exists farm_friend_day_day on farm_friend_day (day);
alter table farm_log enable row level security;
alter table farm_friend_day enable row level security;
-- (read only through farm_log_read: no policy, nothing granted)
revoke all on farm_log from authenticated, anon;
revoke all on farm_friend_day from authenticated, anon;

-- ----- Helpers (not called by the page) -----
-- (whether a person's farm is open to friends: their home island (the first of their islands) isn't set to "Nobody
-- can visit"; no island yet: open, as a new island is)
create or replace function farm_open_to_friends(them uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select w.visitors = 'friends' from worlds w where w.owner = them order by w.created_at, w.id limit 1), true)
$$;
revoke execute on function farm_open_to_friends(uuid) from public, anon, authenticated;

-- (a farm you may visit and help: a friend's, not blocked either way, you not restricted, their farm open to friends;
-- raises if not)
create or replace function farm_friend_ok(me uuid, them uuid) returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  if them is null or them = me or not are_friends(me, them) or is_blocked_between(me, them) or is_restricted(me)
    or not farm_open_to_friends(them) then
    raise exception 'That farm isn''t open to you.';
  end if;
  if not exists (select 1 from farm_farms where owner = them) then raise exception 'They haven''t started a farm yet.'; end if;
end $$;
revoke execute on function farm_friend_ok(uuid, uuid) from public, anon, authenticated;

-- (a person's name, as Sunrise shows it)
create or replace function farm_name(p uuid) returns text language sql stable security definer set search_path = public as $$
  select coalesce(nullif(display_name, ''), username, 'A friend') from profiles where id = p
$$;
revoke execute on function farm_name(uuid) from public, anon, authenticated;

-- (the day you did something on a friend's farm, counted; n more)
create or replace function farm_friend_count(me uuid, them uuid, w text, n integer) returns void
language plpgsql security definer set search_path = public as $$
begin
  if n = 0 then return; end if;
  insert into farm_friend_day (owner, friend, day, what, n) values (me, them, farm_day(), w, n)
    on conflict (owner, friend, day, what) do update set n = farm_friend_day.n + excluded.n;
end $$;
revoke execute on function farm_friend_count(uuid, uuid, text, integer) from public, anon, authenticated;

-- (today's played day counted once: the lifetime count of days you've played your farm)
create or replace function farm_mark_day(me uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update farm_farms set played_day = farm_day() where owner = me and played_day is distinct from farm_day();
  if found then perform farm_count(me, 'days', 1, null); end if;
end $$;
revoke execute on function farm_mark_day(uuid) from public, anon, authenticated;

-- (update 38's count, and: something done on your own farm today (planting, tending, harvesting, feeding, buying,
-- selling, exchanging) makes today a played day; opening the farm, or helping a friend, doesn't)
create or replace function farm_count(me uuid, w text, n integer, d date) returns void
language plpgsql security definer set search_path = public as $$
begin
  if n = 0 then return; end if;
  if d is not null and d >= farm_day() - 7 then
    insert into farm_counts (owner, day, what, n) values (me, d, w, n)
      on conflict (owner, day, what) do update set n = farm_counts.n + excluded.n;
  end if;
  insert into farm_totals (owner, what, n) values (me, w, n)
    on conflict (owner, what) do update set n = farm_totals.n + excluded.n;
  if n > 0 and d = farm_day() and w in ('plant', 'tend', 'harvest', 'feed', 'buy', 'sell', 'exchange') then
    perform farm_mark_day(me);
  end if;
end $$;
revoke execute on function farm_count(uuid, text, integer, date) from public, anon, authenticated;

-- (whether a growing crop on a plot has a problem that has come and isn't fixed)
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
    if p.problems[i] <= prog + 1e-9 and (p.fixed & (1 << (i - 1))) = 0 then return true; end if;
  end loop;
  return false;
end $$;
revoke execute on function farm_needs_help(farm_plots, timestamptz) from public, anon, authenticated;

-- (a friend's farm as you see it: their level and plots (only problems that have come: farm_plot_json), their home
-- island (where World draws their field), and how much tending XP you've left today from friends' farms; never their
-- wallet, warehouse, tasks or ledger)
create or replace function farm_visit_json(me uuid, them uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  f farm_farms;
  at timestamptz := farm_now();
begin
  select * into f from farm_farms where owner = them;
  return jsonb_build_object(
    'now', at, 'day', farm_day(),
    'friend', jsonb_build_object('id', them, 'name', farm_name(them), 'level', f.level, 'plots', f.plots,
      'home', (select w.id from worlds w where w.owner = them order by w.created_at, w.id limit 1)),
    'plots', coalesce((select jsonb_agg(farm_plot_json(p, at) order by p.plot) from farm_plots p where p.owner = them), '[]'),
    'help_xp_left', greatest(0, 30 - coalesce((select sum(n) from farm_friend_day where owner = me and day = farm_day() and what = 'help_xp'), 0)),
    'thanked', exists (select 1 from farm_friend_day where owner = me and friend = them and day = farm_day() and what = 'thanks'));
end $$;
revoke execute on function farm_visit_json(uuid, uuid) from public, anon, authenticated;

-- ----- What the page calls -----

-- Your farm, now (update 38's, and: the log and the friends' counts kept only as long as they're needed). Made the first time: 6 plots, 6,000 farm gold, starter seeds (6 potato, 12 radish)
create or replace function farm_get() returns jsonb
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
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
  -- (keeping only what's needed: the ledger 90 days, answers a day, the day's counts 8 days; and everyone's farm logs 7
  -- days and friends' day counts 8, whoever opens a farm: a child who stops playing doesn't keep collecting who visited)
  delete from farm_ledger where owner = me and at < farm_now() - interval '90 days';
  delete from farm_requests where owner = me and at < farm_now() - interval '1 day';
  delete from farm_counts where owner = me and day < farm_day() - 8;
  delete from farm_log where at < farm_now() - interval '7 days';
  delete from farm_friend_day where day < farm_day() - 8;
  return farm_json(me);
end $$;
revoke execute on function farm_get() from public, anon;
grant execute on function farm_get() to authenticated;

-- Your friends who have a farm open to friends: name, level, and a sign when one of their growing crops needs tending
-- (a problem that has come); those first. Not when they last played (nobody's activity is shown: only what needs a
-- hand). Not blocked either way; while you're restricted, said. Read from your friendships (not every farm)
create or replace function farm_friends() returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  at timestamptz := farm_now();
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  if is_restricted(me) then raise exception 'You can''t visit friends'' farms right now.'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', x.owner, 'name', x.name, 'level', x.level, 'needs_help', x.needs)
      order by x.needs desc, lower(x.name))
    from (select f.owner, f.level, farm_name(f.owner) as name,
        exists (select 1 from farm_plots p where p.owner = f.owner and farm_needs_help(p, at)) as needs
      from friendships fr
      join farm_farms f on f.owner = case when fr.requester = me then fr.addressee else fr.requester end
      where fr.status = 'accepted' and (fr.requester = me or fr.addressee = me) and f.owner <> me
        and not is_blocked_between(me, f.owner) and farm_open_to_friends(f.owner)) x), '[]');
end $$;
revoke execute on function farm_friends() from public, anon;
grant execute on function farm_friends() to authenticated;

-- A friend's farm, as a friend sees it; your visit in their log (once a day)
create or replace function farm_visit(friend_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  perform farm_friend_ok(me, friend_id);
  -- (once a day: the day's key decides, so two windows opening at once log one visit)
  insert into farm_friend_day (owner, friend, day, what, n) values (me, friend_id, farm_day(), 'visit', 1) on conflict do nothing;
  if found then insert into farm_log (owner, who, what, at) values (friend_id, me, 'visit', farm_now()); end if;
  return farm_visit_json(me, friend_id);
end $$;
revoke execute on function farm_visit(uuid) from public, anon;
grant execute on function farm_visit(uuid) to authenticated;

-- A friend's farm, only looked at: what World draws on their home island while you walk there (nothing logged: a visit
-- is opening their farm's window)
create or replace function farm_look(friend_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  perform farm_friend_ok(me, friend_id);
  return farm_visit_json(me, friend_id);
end $$;
revoke execute on function farm_look(uuid) from public, anon;
grant execute on function farm_look(uuid) to authenticated;

-- Help a friend: their crops' problems that have come fixed (each plot once); 1 tending XP a problem for you, at most
-- 30 a day from friends' farms; one entry in their log. Their crop keeps its fruit. Counted as helping (not your own
-- farm's tending: your tasks are about your farm)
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
  fixed_all integer := 0;
  xp_left integer;
  give integer := 0;
  done jsonb := '[]';
  skipped jsonb := '[]';
  reached jsonb;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  perform farm_friend_ok(me, friend_id);
  if not exists (select 1 from farm_farms where owner = me) then raise exception 'Open your own farm first.'; end if;
  -- (the locks, always in this order: your pace row (farm_pace_check), then both farms in one statement, the lower id
  -- first, then the plots: two friends helping each other at once never wait on each other forever)
  perform 1 from farm_farms where owner in (me, friend_id) order by owner for update;
  answered := farm_answered(me, req);
  if answered is not null then return answered; end if;
  if plot_list is null or cardinality(plot_list) = 0 or cardinality(plot_list) > 24 then raise exception 'Choose 1 to 24 plots.'; end if;
  xp_left := greatest(0, 30 - coalesce((select sum(x.n) from farm_friend_day x where x.owner = me and x.day = today and x.what = 'help_xp'), 0));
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
    for i in 1 .. coalesce(array_length(p.problems, 1), 0) loop
      if p.problems[i] <= prog + 1e-9 and (p.fixed & (1 << (i - 1))) = 0 then
        p.fixed := p.fixed | (1 << (i - 1));
        n := n + 1;
      end if;
    end loop;
    if n = 0 then skipped := skipped || jsonb_build_array(jsonb_build_object('plot', pl, 'why', 'nothing to tend')); continue; end if;
    update farm_plots set fixed = p.fixed where owner = friend_id and plot = pl;
    fixed_all := fixed_all + n;
    done := done || jsonb_build_array(jsonb_build_object('plot', pl, 'fixed', n));
  end loop;
  if fixed_all > 0 then
    give := least(fixed_all, xp_left);
    perform farm_friend_count(me, friend_id, 'help_xp', give);
    perform farm_count(me, 'help', fixed_all, today);
    insert into farm_log (owner, who, what, n, at) values (friend_id, me, 'help', fixed_all, at);
  end if;
  reached := farm_add_xp(me, give, req);
  return farm_answer(me, req, farm_visit_json(me, friend_id) || jsonb_build_object('done', done, 'skipped', skipped,
    'xp', give, 'levels', reached, 'me', jsonb_build_object('level', (select level from farm_farms where owner = me),
      'xp', (select xp from farm_farms where owner = me))));
end $$;
revoke execute on function farm_help(uuid, integer[], text) from public, anon;
grant execute on function farm_help(uuid, integer[], text) to authenticated;

-- Your farm's log: the last 7 days, newest first, with names (a friend you've blocked since stays out)
create or replace function farm_log_read() returns jsonb
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  return coalesce((select jsonb_agg(jsonb_build_object('who', l.who, 'name', farm_name(l.who), 'what', l.what, 'plot', l.plot,
      'crop', l.crop, 'n', l.n, 'at', l.at,
      'can_thank', l.what = 'help' and are_friends(me, l.who) and not is_restricted(me)
        and not exists (select 1 from farm_friend_day d where d.owner = me and d.friend = l.who and d.day = farm_day() and d.what = 'thanks'))
      order by l.at desc)
    from farm_log l where l.owner = me and l.at > farm_now() - interval '7 days' and not is_blocked_between(me, l.who)), '[]');
end $$;
revoke execute on function farm_log_read() from public, anon;
grant execute on function farm_log_read() to authenticated;

-- Thank a friend for helping in the last 7 days (a visit alone isn't thanked: a thanks can't be a poke): in their log;
-- once a day for each friend
create or replace function farm_thank(friend_id uuid, req text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  answered jsonb;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  perform farm_pace_check(me);
  -- (a friend, not blocked, you not restricted: as can_thank says; their farm's being open is about visiting it)
  if friend_id is null or friend_id = me or not are_friends(me, friend_id) or is_blocked_between(me, friend_id) or is_restricted(me) then
    raise exception 'That farm isn''t open to you.';
  end if;
  perform 1 from farm_farms where owner = me for update;
  answered := farm_answered(me, req);
  if answered is not null then return answered; end if;
  if not exists (select 1 from farm_log where owner = me and who = friend_id and what = 'help' and at > farm_now() - interval '7 days') then
    raise exception 'They haven''t helped on your farm this week.';
  end if;
  if exists (select 1 from farm_friend_day where owner = me and friend = friend_id and day = farm_day() and what = 'thanks') then
    raise exception 'You''ve thanked them today: tomorrow again.';
  end if;
  perform farm_friend_count(me, friend_id, 'thanks', 1);
  insert into farm_log (owner, who, what, at) values (friend_id, me, 'thanks', farm_now());
  return farm_answer(me, req, jsonb_build_object('thanked', friend_id));
end $$;
revoke execute on function farm_thank(uuid, text) from public, anon;
grant execute on function farm_thank(uuid, text) to authenticated;

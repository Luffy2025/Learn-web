-- Update 30: Sunrise World, phase 1 (your own island)
--
-- A world: its name, theme and a few settings, and its ground and things
-- kept in pieces (chunks of 16 × 16 tiles), so a big world loads only the
-- pieces near you. Only you can see or change your worlds for now (visiting
-- comes in a later phase). Limits keep it small: up to 5 worlds, 64 pieces
-- each, about 64 KB a piece. (docs/WORLD-PLAN.md)
-- Run it after update 29. Safe to run more than once.

create table if not exists worlds (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references profiles (id) on delete cascade,
  name text not null default 'My island' check (char_length(name) between 1 and 40),
  theme text not null default 'meadow' check (theme in ('meadow', 'autumn', 'snow', 'tropical')),
  settings jsonb not null default '{}' check (octet_length(settings::text) < 8000),
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists worlds_owner on worlds (owner, updated_at desc);
alter table worlds enable row level security;

create table if not exists world_chunks (
  world uuid not null references worlds (id) on delete cascade,
  cx integer not null check (cx between -16 and 16),
  cz integer not null check (cz between -16 and 16),
  data jsonb not null check (octet_length(data::text) < 65000),
  updated_at timestamptz not null default now(),
  primary key (world, cx, cz)
);
alter table world_chunks enable row level security;

-- Is it your world? (visiting and building together come later: this is where they'll go)
create or replace function can_edit_world(w uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from worlds where id = w and owner = auth.uid());
$$;
revoke execute on function can_edit_world(uuid) from public, anon;
grant execute on function can_edit_world(uuid) to authenticated;

drop policy if exists "your worlds" on worlds;
create policy "your worlds" on worlds for select to authenticated using (owner = auth.uid());
drop policy if exists "make a world" on worlds;
create policy "make a world" on worlds for insert to authenticated
  with check (owner = auth.uid() and (select count(*) from worlds w where w.owner = auth.uid()) < 5);
drop policy if exists "change your world" on worlds;
create policy "change your world" on worlds for update to authenticated using (owner = auth.uid()) with check (owner = auth.uid());
drop policy if exists "delete your world" on worlds;
create policy "delete your world" on worlds for delete to authenticated using (owner = auth.uid());
-- (only these can change: not the owner or the id)
revoke update on worlds from authenticated, anon;
grant update (name, theme, settings) on worlds to authenticated;

drop policy if exists "your world's pieces" on world_chunks;
create policy "your world's pieces" on world_chunks for select to authenticated using (can_edit_world(world));
drop policy if exists "add pieces to your world" on world_chunks;
create policy "add pieces to your world" on world_chunks for insert to authenticated
  with check (can_edit_world(world) and (select count(*) from world_chunks c where c.world = world_chunks.world) < 64);
drop policy if exists "change your world's pieces" on world_chunks;
create policy "change your world's pieces" on world_chunks for update to authenticated using (can_edit_world(world)) with check (can_edit_world(world));
drop policy if exists "remove your world's pieces" on world_chunks;
create policy "remove your world's pieces" on world_chunks for delete to authenticated using (can_edit_world(world));
revoke update on world_chunks from authenticated, anon;
grant update (data) on world_chunks to authenticated;

-- Every change: a new time (careful saving uses it), and the world's time too
create or replace function world_touch() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.updated_at = now();
  return new;
end $$;
revoke execute on function world_touch() from public, anon, authenticated;
drop trigger if exists worlds_touch on worlds;
create trigger worlds_touch before update on worlds for each row execute function world_touch();
drop trigger if exists world_chunks_touch on world_chunks;
create trigger world_chunks_touch before update on world_chunks for each row execute function world_touch();

-- Its name goes through the rude-word filter
create or replace function clean_world_name() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.name := clean_words(new.name);
  return new;
end $$;
revoke execute on function clean_world_name() from public, anon, authenticated;
drop trigger if exists worlds_clean_name on worlds;
create trigger worlds_clean_name before insert or update of name on worlds for each row execute function clean_world_name();

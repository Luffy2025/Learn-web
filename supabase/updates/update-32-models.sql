-- Update 32: Sunrise World, phase 6: Model Maker (your own 3D things)
--
-- A model is a list of parts (boxes, balls, cylinders, cones, wedges,
-- drawn shapes; where, how big, turned, colour, material): numbers, never
-- code, and small. Only you can see or change your models for now
-- (visiting comes later). Up to 30 models each, 200 parts a model; the
-- name goes through the rude-word filter. (docs/WORLD-PLAN.md)
-- Run it after update 31. Safe to run more than once.

create table if not exists custom_models (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references profiles (id) on delete cascade,
  name text not null default 'My model' check (char_length(name) between 1 and 40),
  parts jsonb not null check (
    jsonb_typeof(parts) = 'object'
    and jsonb_typeof(parts -> 'parts') = 'array'
    and jsonb_array_length(parts -> 'parts') between 1 and 200
    and octet_length(parts::text) < 60000
  ),
  thumbnail text check (thumbnail is null or (thumbnail like 'data:image/%' and octet_length(thumbnail) < 100000)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists custom_models_owner on custom_models (owner, updated_at desc);
alter table custom_models enable row level security;

drop policy if exists "your models" on custom_models;
create policy "your models" on custom_models for select to authenticated using (owner = auth.uid());
drop policy if exists "make a model" on custom_models;
create policy "make a model" on custom_models for insert to authenticated
  with check (owner = auth.uid() and (select count(*) from custom_models m where m.owner = auth.uid()) < 30);
drop policy if exists "change your model" on custom_models;
create policy "change your model" on custom_models for update to authenticated using (owner = auth.uid()) with check (owner = auth.uid());
drop policy if exists "delete your model" on custom_models;
create policy "delete your model" on custom_models for delete to authenticated using (owner = auth.uid());
revoke update on custom_models from authenticated, anon;
grant update (name, parts, thumbnail) on custom_models to authenticated;

-- A new time on every change, and the name through the filter
create or replace function custom_model_touch() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.updated_at = now();
  new.name := clean_words(new.name);
  return new;
end $$;
revoke execute on function custom_model_touch() from public, anon, authenticated;
drop trigger if exists custom_models_touch on custom_models;
create trigger custom_models_touch before insert or update on custom_models for each row execute function custom_model_touch();

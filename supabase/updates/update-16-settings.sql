-- =====================================================================
-- Sunrise update 16: your settings follow your account
-- =====================================================================
-- Run this ONCE in Supabase: SQL Editor -> New query -> paste -> Run.
-- It does NOT delete anything. (It's already part of supabase/setup.sql,
-- so new projects don't need it.) Running it twice is safe.
--
-- Account -> Settings (colours, light or dark, the chat's look, the font,
-- pop-ups, sounds, animations) is kept here, so it's the same on every
-- device you log in on. Only you can see or change your own settings.
-- =====================================================================

create table if not exists user_settings (
  user_id uuid primary key default auth.uid() references profiles (id) on delete cascade,
  look jsonb not null default '{}'::jsonb
    check (jsonb_typeof(look) = 'object' and octet_length(look::text) < 4000),
  updated_at timestamptz not null default now()
);
alter table user_settings enable row level security;
drop policy if exists "see your own settings" on user_settings;
create policy "see your own settings" on user_settings
  for select to authenticated using (user_id = auth.uid());
drop policy if exists "add your own settings" on user_settings;
create policy "add your own settings" on user_settings
  for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "change your own settings" on user_settings;
create policy "change your own settings" on user_settings
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on user_settings from anon;
revoke delete on user_settings from authenticated;
grant select, insert, update on user_settings to authenticated;

-- "When" uses the server's clock (not the device's)
create or replace function tidy_user_settings() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.updated_at = now();
  return new;
end $$;
revoke execute on function tidy_user_settings() from public, anon, authenticated;
drop trigger if exists user_settings_tidy on user_settings;
create trigger user_settings_tidy
  before insert or update on user_settings
  for each row execute function tidy_user_settings();

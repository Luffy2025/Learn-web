-- =====================================================================
-- Sunrise update 22: picture frames and name colours
-- =====================================================================
-- Run this ONCE in Supabase: SQL Editor -> New query -> paste -> Run.
-- It does NOT delete anything. (It's already part of supabase/setup.sql,
-- so new projects don't need it.) Running it twice is safe.
-- It needs update 21 first.
--
-- - A frame round your profile picture (a coloured ring), and a colour
--   for your name (a gradient). Everyone sees them, wherever your picture
--   and name show. Pick them in Settings -> Your profile. Some are
--   rewards (unlocked with badges: Sunrise checks that).
-- =====================================================================

alter table profiles add column if not exists frame text not null default ''
  check (frame in ('', 'sunrise', 'rainbow', 'ocean', 'forest', 'candy', 'fire', 'gold', 'galaxy'));
alter table profiles add column if not exists name_style text not null default ''
  check (name_style in ('', 'sunrise', 'rainbow', 'ocean', 'forest', 'candy', 'fire', 'gold', 'galaxy'));
-- Everyone can see them (like your picture); you change your own
grant select (frame, name_style) on profiles to authenticated;
grant update (frame, name_style) on profiles to authenticated;

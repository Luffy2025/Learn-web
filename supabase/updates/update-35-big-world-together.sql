-- Update 35: Sunrise World, the two layers: everyone in the big world
--
-- The big world (8 × 8 km) is the same for everyone. Anyone logged in can
-- join its live channels, one for each square km ("world:big:<x>:<z>"),
-- to see the people near them move and wave (no typing: gestures only, and
-- the app hides anyone you've blocked). Your own land and friends' islands
-- keep their own channels, as before (update 33). Nothing is stored: the
-- channels only pass messages along.
-- Run it after update 34. Safe to run more than once.

drop policy if exists "the big world: everyone can listen" on realtime.messages;
create policy "the big world: everyone can listen" on realtime.messages for select to authenticated
  using (realtime.topic() ~ '^world:big:-?[0-9]{1,3}:-?[0-9]{1,3}$');
drop policy if exists "the big world: everyone can send" on realtime.messages;
create policy "the big world: everyone can send" on realtime.messages for insert to authenticated
  with check (realtime.topic() ~ '^world:big:-?[0-9]{1,3}:-?[0-9]{1,3}$');

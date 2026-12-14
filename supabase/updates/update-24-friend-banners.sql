-- =====================================================================
-- Sunrise update 24: your friends' banners behind their chats
-- =====================================================================
-- Run this ONCE in Supabase: SQL Editor -> New query -> paste -> Run.
-- It does NOT delete anything. (It's already part of supabase/setup.sql,
-- so new projects don't need it.) Running it twice is safe.
-- It needs update 23 first.
--
-- - Your friends' profile banners, so Sunrise can show each one faintly
--   behind your chat with them, their row in Friends, and the top of the
--   chat. Only your friends' (who can always see your profile), and not
--   if either of you blocked the other.
-- =====================================================================

create or replace function friend_banners() returns table (id uuid, banner text)
language sql stable security definer set search_path = public as $$
  select p.id, p.banner from profiles p
  where p.banner is not null
    and p.id in (select friend_ids(auth.uid()))
    and not is_blocked_between(auth.uid(), p.id);
$$;
revoke execute on function friend_banners() from public, anon;
grant execute on function friend_banners() to authenticated;

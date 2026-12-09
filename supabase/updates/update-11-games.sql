-- =====================================================================
-- Sunrise update 11: games
-- =====================================================================
-- Run this ONCE in Supabase: SQL Editor -> New query -> paste -> Run.
-- It does NOT delete anything. (It's already part of supabase/setup.sql,
-- so new projects don't need it.) Running it twice is safe.
-- =====================================================================

-- Draw & Guess is played in a private live channel for a chat,
-- "game:<chat id>", next to its typing channel "chat:<chat id>". Only
-- people in that chat can join, listen or send (the same rule as typing).
create or replace function chat_of_topic(topic text) returns uuid
language sql immutable set search_path = public as $$
  select case
    when topic ~ '^(chat|game):[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    then substring(topic from position(':' in topic) + 1)::uuid
  end;
$$;

-- Update 29: building a Maker game together
--
-- A game can be shared with friends to build together, the same way as a
-- drawing (share_drawing: they say yes in their notifications). This lets
-- the notification say it's a game ("wants to build … with you"), so
-- saying yes opens Maker instead of the drawing editor.
-- Run it after update 28. Safe to run more than once.

drop function if exists my_inbox();
create function my_inbox()
returns table (
  drawing_id uuid, title text, thumbnail text,
  from_id uuid, from_name text, from_username text, sent_at timestamptz, kind text
)
language sql stable security definer set search_path = public as $$
  select d.id, d.title, d.thumbnail, p.id, p.display_name, p.username, m.created_at, d.kind
  from drawing_members m
  join drawings d on d.id = m.drawing_id
  left join profiles p on p.id = m.invited_by
  where m.user_id = auth.uid() and m.status = 'pending'
  order by m.created_at desc;
$$;
revoke execute on function my_inbox() from public, anon;
grant execute on function my_inbox() to authenticated;

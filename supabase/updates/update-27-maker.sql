-- Update 27: Sunrise Maker (the first step)
--
-- A saved drawing gets a "kind": 'drawing' (everything until now) or
-- 'maker' (a game made in Maker, in Games → Make your own). Games are kept
-- like drawings (the same table, the same rules: only you, or people you
-- share with, can see them), but they're listed separately, and each kind
-- has its own limit of 20, so games don't use up your drawings.
-- Run it after update 26. Safe to run more than once.

alter table drawings add column if not exists kind text not null default 'drawing';
alter table drawings drop constraint if exists drawings_kind_check;
alter table drawings add constraint drawings_kind_check check (kind in ('drawing', 'maker'));
create index if not exists drawings_owner_kind on drawings (owner, kind, updated_at desc);

-- Up to 20 of each kind (drawings in the bin don't count)
create or replace function limit_drawings() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from drawings where owner = new.owner and kind = new.kind and deleted_at is null) >= 20 then
    if new.kind = 'maker' then
      raise exception 'You can have up to 20 games. Delete one to make a new one.';
    end if;
    raise exception 'You can have up to 20 drawings. Delete one to make a new one.';
  end if;
  return new;
end $$;
revoke execute on function limit_drawings() from public, anon, authenticated;

create or replace function restore_drawing(drawing uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  what text;
begin
  select kind into what from drawings where id = drawing and owner = auth.uid() and deleted_at is not null;
  if not found then
    raise exception 'That drawing isn''t in your Recently deleted.';
  end if;
  if (select count(*) from drawings where owner = auth.uid() and kind = what and deleted_at is null) >= 20 then
    raise exception 'You have 20 drawings already. Delete one to bring this one back.';
  end if;
  update drawings set deleted_at = null where id = drawing;
end $$;
revoke execute on function restore_drawing(uuid) from public, anon;
grant execute on function restore_drawing(uuid) to authenticated;

-- The kind is chosen when it's made, and can't change afterwards
revoke update (kind) on drawings from authenticated;

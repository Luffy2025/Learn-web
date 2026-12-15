-- Update 34: Sunrise World, the big world (16 × 16 km, and room to grow to 64 × 64)
--
-- The open land is worked out on each device from the world's seed, so the
-- server never stores the whole world: only the pieces (16 × 16 tiles) that
-- somebody changed. Pieces can now be anywhere in a 64 × 64 km world
-- (-2048 … 2047 each way), and a world keeps up to 400 changed pieces
-- (it was 64, all close to the middle). Each piece is still under 65 000
-- bytes, so a world's saved changes stay small.
-- Run it after update 33. Safe to run more than once.

alter table world_chunks drop constraint if exists world_chunks_cx_check;
alter table world_chunks drop constraint if exists world_chunks_cz_check;
alter table world_chunks add constraint world_chunks_cx_check check (cx between -2048 and 2047);
alter table world_chunks add constraint world_chunks_cz_check check (cz between -2048 and 2047);

drop policy if exists "add pieces to your world" on world_chunks;
create policy "add pieces to your world" on world_chunks for insert to authenticated
  with check (can_edit_world(world) and (select count(*) from world_chunks c where c.world = world_chunks.world) < 400);

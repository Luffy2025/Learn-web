-- Update 36: Sunrise World, Model Maker's Edit Mode (docs/design/CORE_MODEL_EDIT_MODE_PRD.md)
--
-- A model's edited parts (meshes: their points and faces, only numbers, written compactly) make a model bigger than
-- update 32's limit of 60,000 bytes. The biggest allowed (4,000 points and 8,000 triangles in its edited parts) is
-- about 112,000 bytes; the new limit is 250,000. Everything else stays: 200 parts, 30 models each, only yours.
-- Run it after update 35. Safe to run more than once.

do $$
declare c record;
begin
  -- (update 32's check had no name: find every check on custom_models that limits parts' size, and drop it)
  for c in
    select conname from pg_constraint
    where conrelid = 'custom_models'::regclass and contype = 'c'
      and pg_get_constraintdef(oid) like '%octet_length%parts%'
      and conname <> 'custom_models_parts_size'
  loop
    execute format('alter table custom_models drop constraint %I', c.conname);
  end loop;
end $$;

alter table custom_models drop constraint if exists custom_models_parts_size;
alter table custom_models add constraint custom_models_parts_size check (
  jsonb_typeof(parts) = 'object'
  and jsonb_typeof(parts -> 'parts') = 'array'
  and jsonb_array_length(parts -> 'parts') between 1 and 200
  and octet_length(parts::text) < 250000
);

-- Sunrise: the field's decorations, the other eight styles (docs/design/GARDEN_FARM_PRD.md, "The contract: stage 7b", 7b2)
--
-- Each spot's second and third styles (crushed shells and red brick; a wisteria arch and a lantern arch; copper caps with
-- weathervanes and little lanterns; lavender and tulips with daisies). It only adds rows: every older row stays as it is.
-- Supabase's GitHub link runs it when main gets the stage's page; by hand: after update 74. Safe to run more than once.

-- (update 74 first; stopped before anything changes when it isn't there)
do $$
begin
  if not exists (select 1 from pg_proc where proname = 'farm_field_deco_buy') then
    raise exception 'Run update 74 first (supabase/updates/update-74-farm-field-decos.sql), then this one.';
  end if;
end $$;

-- ----- The other eight styles: the numbers model's rows -----
-- (the numbers model's rows for update 75: node tools/farm-economy.mjs --sql75; don't edit by hand)
insert into farm_field_deco_kinds (id, spot, style, name, level, price, sort) values
  ('path_shell', 'path', 2, 'Crushed shell path', 35, 20000000, 5),
  ('arch_wisteria', 'arch', 2, 'Wisteria arch', 38, 22000000, 6),
  ('caps_copper', 'caps', 2, 'Copper caps with weathervanes', 40, 24000000, 7),
  ('border_lavender', 'border', 2, 'Lavender border', 42, 26000000, 8),
  ('path_brick', 'path', 3, 'Red brick path', 55, 120000000, 9),
  ('arch_lantern', 'arch', 3, 'Lantern arch', 58, 130000000, 10),
  ('caps_lantern', 'caps', 3, 'Little lantern caps', 60, 140000000, 11),
  ('border_tulip', 'border', 3, 'Tulip and daisy border', 62, 150000000, 12)
on conflict (id) do update set spot = excluded.spot, style = excluded.style, name = excluded.name, level = excluded.level, price = excluded.price, sort = excluded.sort;
-- (end of the numbers model's rows for update 75)

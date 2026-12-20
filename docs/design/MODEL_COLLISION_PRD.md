# PRD: collision built into every model (core track)

Set by the product owner (20 December 2026): "the model itself should have collision built in", the way game studios
do it. Today the game guesses each model's collision from its drawing (foot grids, trunk circles, a waterfall's water:
`physics/shapes.js`, `tools/collide.mjs`), so every new kind of model is a new special case and a new bug (a tree's crown,
a pergola's roof, the falls' water, the cliff's ledges).

## How studios do it (research: docs/COLLISION.md)

- Each model ships with its own **collision shapes, made by hand with the model**: a few boxes, cylinders and convex
  hulls hugging its solid parts, a little bigger than it (Unreal: `UCX_` meshes in the model file; Unity: primitive and
  compound colliders on the prefab). Walked-on things (a cliff, a bridge, steps) get a simple walk surface mesh.
- The game reads them as they are: **no guessing in code**.

## Requirements

- **R1 (Must) The format.** A model's collision is parts named `COL_` in its GLB, never drawn: `COL_box_*` (a box),
  `COL_cyl_*` (an upright cylinder), `COL_walk_*` (a surface you walk on), each with its real bottom and top, so you walk
  under an arch or a pergola's roof. Made in the model's Blender script with helpers in `tools/blender/sunrise_kit.py`
  (`collide_box`, `collide_cylinder`, `collide_walk`), exported with the model.
- **R2 (Must) Every Sunrise model has it.** All 51 model scripts get their collision (trees: the trunk; rocks: their
  body; the pergola: its posts and beams; the cliff: its walk surface and face; the waterfall: its column). Rebuilt.
  `npm run check` fails for a model without collision.
- **R3 (Must) Bought models** (KayKit city, furniture, characters): their collision written in the registry (`bumps`,
  with bottoms), checked the same way.
- **R4 (Must) The game and Node read it** (`physics/shapes.js`: boxes and cylinders with a bottom and a top; walk
  surfaces as today's surface grid from the `COL_walk` mesh only). The guessing (`footGrid`, `trunks.js`, the nature
  sizes, the box round a model) is removed.
- **R5 (Must) Checked the new way**: the walk map of every map (`npm run walk:all`) clean; the fit report shows each
  model's collision against its drawing (over 10 cm outside it or a solid part not covered: listed).
- **Not doing**: a physics library for walking (Rapier): not needed for the cause (the product owner, 20 December 2026).

## Stages

1. The format, the Blender helpers, the game and Node reading it; three models done by hand to prove it (the pergola,
   a tree, Lily Falls' cliff and column), the walk map and `steps80` the same or better.
2. Every Sunrise model (R2), a batch at a time (trees, rocks, garden, landmarks, kits made in Blender), each batch
   rebuilt and walk-mapped.
3. The bought models (R3); the guessing removed (R4); the fit report (R5).

## Not changing

How models look; the maps; the walk map, `npm run check`, `steps80` (they check the new collision).

## Log

- **20 December 2026, stages 1 and 2 (most of it)**:
  - The format and helpers (`tools/blender/sunrise_kit.py`): `collide_box`, `collide_cylinder`, `collide_parts` (a box
    round each part between a step and your head, touching ones joined), `collide_tree` (trunk to head height as
    drawn, near its core; crown above, the camera's), `collide_crown`, `collide_trunk`, `collide_water`, `collide_none` (`collide_walk` dropped in the final review: nothing read it);
    `tools/blender/add_collision.py` for downloaded models (their look checked unchanged).
  - Read by the game (`render/assets.js`, `kits.js`, `nature.js`, `view.js`) and Node (`tools/collide.mjs`,
    `tests/node/lib/world.mjs`) through `physics/shapes.js` (`collisionOf`, `placeCollision`, `natureShapes`):
    shapes with a bottom and a top (you walk under a roof), soft ones (leaves: the camera's), stacked ones never stood on.
  - Built in: every Blender model (41 scripts, about 190 models), the four downloaded trees; Lantern Cove's cliff in
    0.4 m slices (its ledges inside them: the invisible wall gone), its falls' water.
  - Build mode draws a selected thing's collision (pink: stops you; blue: the camera's).
  - `node tools/collide.mjs --report`: every model in 5 s; `npm run walk:all`: 15 of 16 maps clean in 4.4 minutes
    (the 16th: one spot by two trees on the mountains).
  - Found and fixed on the way: shapes bigger than a 16 m piece weren't found from far along them (the castle's base);
    walking uphill your head could rise into a low branch; a tree drawn smaller than it's built.
- **Still to do**: the bought models (KayKit city, furniture, characters: still the worked-out shape, checked by the
  report); the event island (walked on); removing the guessing code once nothing relies on it.
- **The guessing removed** (20 December 2026): foot grids, measured trunks, the outline box, the nature sizes, the old
  `slices` in the collision file (682 KB → 38 KB): a model without collision stops nothing. Nature with no name: physics
  picks the model the drawing picks (one shared spot random; the lists in `trunks.js`). The bought models: every one
  that isn't Sunrise's (KayKit, the potted plants), 86 of 97 with shapes (the rest under a step). 176 of 177 models in all.
- **Final review** (fresh reviewer): ready with changes, then fixed:
  - phones draw lighter trees and fewer rocks: the game now asks the drawing which model it drew at each spot
    (`nature.js drawnVariant`) and uses its pieces;
  - part boxes started at 0, not the model's own bottom (a picture frame's lower half), and stopped at your head (a
    building a wall only 1.75 m high from a bridge): now from the model's floor to the part's real top;
  - the kart was stopped by leaves and by roofs over it: now as walking;
  - `collide_walk` did nothing: removed; `city.bench` in Node as the game's code bench; leftovers taken out;
  - shapes filed under every piece within 0.5 m and looked up in your piece only, leaves not in the walking list (no
    work rebuilt each step);
  - found by the browser tests on the way: benches and chairs had stopped being seats (only things without collision
    got one): now anything you can sit on.
- **Still open**: the wall lantern (no collision); the KayKit city buildings fit loosely (one box each, about 60% "too
  big"); the camera doesn't use the leaves' shapes yet; one spot on the mountains by two trees.
- **After the review**: a piece never stood on (water, a trunk's or a bush's lower half) is now a wall from your feet
  up, not a step (a bush on a slope); `steps60`'s picture-quality check stands you on a spot you can stand on (it had
  put you inside a low thing at 2.2, 3.8, which now has its collision). Checked: `npm run check`; every map
  (`npm run walk:all`: 15 of 16 clean, 3 minutes); `steps60`, `steps61`, `steps79`, `steps80` in the browser (the game
  walks exactly as recorded).

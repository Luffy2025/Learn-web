# Collision in Sunrise World: how it's made and how it's checked

Set by the product owner (20 December 2026): **fast and accurate, both**. Collision is fixed **per asset** and checked
**per map, all at once**, never spot by spot. Read this before changing any model's collision, the walking rules
(`js/world/physics/`) or a map's layout.

How game studios do it (the research behind this page):
- **Each model ships with its own collision, made by hand with the model**: a few simple shapes (boxes, cylinders)
  hugging its solid parts, a little bigger than it, stacked by height where its shape changes (a tree: a thin trunk,
  a wide crown). Unreal: `UCX_` shapes in the model file; Unity: primitive and compound colliders on the prefab. The game
  reads them as they are. **Never guessed from how the model looks.**
  ([Unreal: collision for a static mesh](https://dev.epicgames.com/documentation/unreal-engine/add-a-collision-hull-to-a-static-mesh-using-the-auto-convex-collision-tool-in-unreal-engine),
  [Unity: colliders](https://docs.unity3d.com/Manual/mesh-colliders-introduction.html))
- **Collision channels**: some shapes are for the camera, not for walking (a tree's leaves: only its trunk stops you).
- A map is checked as a **walk map** (a navmesh, as Recast builds one): every small square you can stand on, which
  neighbours you can step to, and the edges between walkable and blocked; then one pass finds what's wrong
  (unreachable pockets, places you can drop into and never leave, little cut-off islands).
  ([Autodesk Navigation: small isolated areas](https://help.autodesk.com/cloudhelp/2016/ENU/Navigation-SDK-Help/files/GUID-88B61C2B-9F60-45FE-AF07-7A5B96A6094C.htm),
  [navmesh validated against geometry](https://arxiv.org/pdf/2605.21397))
- Bots walking about are used to find what the walk map can't (you pass through where it says you can't), and
  only where it matters: **at the edges**. ([Go-Explore reachability testing](https://www.microsoft.com/en-us/research/?p=936006),
  [stuck spots flagged by explorer bots](https://faculty.nps.edu/cjdarken/pubs/levelexploration.pdf))

## 1. Each model's collision: built into the model (the product owner, 20 December 2026)

Every model's collision is made **in its Blender script, with the model**, and exported in its GLB as parts named `COL_`
that are never drawn (`tools/blender/sunrise_kit.py`; the plan: [design/MODEL_COLLISION_PRD.md](design/MODEL_COLLISION_PRD.md)):

| Helper (in the model's script, before `finish`) | What it makes | Use it for |
|---|---|---|
| `k.collide_parts()` | from the model's own parts (as Unreal makes collision from a model's parts): a fitted box round each separate part between a step and your head, touching ones joined; parts over your head left out; a part standing in several places at your height (an arch's two legs joined over your head, a wall with a doorway) a box at each, so the opening stays open; leaves, flowers and ivy left out | most things: furniture, fences, lamps, houses, rocks, crops (the default) |
| `k.collide_tree()` | its trunk (round its bark, two stacked bands) from a step up to your head **as the game draws it** (nature.js's height), its crown above (the camera's) | every tree and pine |
| `k.collide_none()` | nothing, said (no warning) | flowers, grass, ferns, lily pads |
| `k.collide_box((w, d, h), at=(x, y, z_bottom), turn=0)` | an upright box with its own bottom and top | by hand, where the parts don't fit (the pergola's posts and roof, the cliff's slices) |
| `k.collide_cylinder(radius, h, at=(x, y, z_bottom))` | an upright cylinder | a trunk, a pole, a round rock, a column of water |
| `k.collide_crown(above)` | the leaves above `above` m, as stacked cylinders (`COL_crown_*`): **for the camera, never for walking** | a tree's crown |

Rules:
- **Several shapes, stacked by height**, never one box round the whole model: a pergola is four posts and a roof
  above your head; a tree is its trunk and its crown; a shape's bottom above your head never stops you (you walk under).
- **A little bigger than the model, never smaller** (5 cm, the product owner).
- A model without collision prints `SUNRISE-MODEL WARNING: … has no collision` when it's built: fix it before it's used.
- A model with no script of its own (downloaded): `blender --background --python tools/blender/add_collision.py -- FILE.glb tree PART`
  adds its collision with the same helpers and saves it back (its look unchanged: check its materials and triangles).
- Bought models (KayKit: their files untouched): `node tools/kaykit-collision.mjs` makes their collision with the same
  helper in Blender (`tools/blender/kaykit_collision.py`) and keeps it in the registry next to them (`"collision"`).
  Run it again after adding or changing a bought model.
- Flowers, ferns, reeds, grass: nothing (walked through).
- Nothing is worked out from a model's look any more (the guessing code is gone, 20 December 2026): a model without
  collision stops nothing, and the report lists it if any of its body is at your height.
- Nature with no name (a tree picked at random): physics picks the same model the drawing does (the same spot random
  and lists: `physics/shapes.js spotRandom`, `trunks.js` "pick:"), and uses its pieces.

**Checking it, every time a model is made or changed:**
1. Build it: `tools\blender\make-model.ps1 NAME`, then `node tools/collide.mjs` (the collision file and table).
2. **The report**: `node tools/collide.mjs --report` (5 seconds, every model): for each model, whether its collision is
   built in, how much of its body (0.1 to 1.7 m) no shape covers ("missed": you'd walk into it), how much of its shapes
   has nothing of it there ("too big": an unseen wall). Worst first. Fix by model, run it again.
3. **Look at it in the game**: Build mode, select the thing: its collision is drawn over it, **pink** what stops you,
   **blue** the camera's (leaves: kept for the camera, which doesn't use them yet). The product owner checks it this way.
4. The walk map of a map it's on (part 2), once.

**The map's own walls** (only where nothing else can do it): where a drop would leave you somewhere you can't walk out
of, the map gives unseen walls along the edge (`land.isle.walls`). (Lantern Cove's cliff top had one; it went when the
cliff got its own collision: no map sets any now, and the game still reads them if one ever needs them.)

**The asset check** (`node tools/collide.mjs --check`, in `npm run check`): the collision file and table are up to date
with every model and with the code that reads them.

## 2. Each map's walk map (all of it, in seconds)

`npm run walkmap -- MAP` (a big world a region at a time: `explore:town`) builds the map in Node (no graphics, the game's own `physics/` code) and makes its walk map:
every 25 cm square where you can stand (the mover's own `free()`), joined to each neighbour you can walk to (the mover's
own step, slope, water and shape rules). Then, in one pass:
- **traps**: places you can walk or drop into but never walk out of (a crack between a cliff and the ground);
- **islands**: small walkable areas you can't reach from the map's start (fine on a rooftop; wrong on the ground);
- **inside**: squares you can stand on inside a model;
- each listed with where it is and **what's there** (the model), so the fix goes to the model or the map, not a spot.

**Every map at once:** `npm run walk:all` walks every map whole (about 3½ minutes); `npm run check` walks a 30 m square
round each map's start on every change and compares each square's ground and collision shapes with a record (docs/TESTING.md,
"Every map at once").

## 3. Walking, only at the edges

Then the mover walks only where walking and the walk map could disagree: from the squares on the edge of walkable
ground, straight at what stops you, a few steps each. It must stop where the walk map says (never through, never
inside, never stuck). That's thousands of short walks, not a grid of long ones: seconds.

## 4. How the work is done

1. Whole map first: run the walk map and the fit report; read the list grouped by model.
2. Fix by model (its shape) or by rule (`physics/`), never by moving one thing out of one spot.
3. Run again: the list must be shorter, and `world-rules.mjs` (each rule on its own) must still pass.
4. A rule you change: add its case to `tests/node/world-rules.mjs` first, seen failing.
5. Time box: if one problem has taken an hour, stop, write down what's known, and ask.
6. Speed: the walk map of a map under 30 s; `npm run check` under a minute; no screenshots for collision, ever.
   The game is looked at once, at the end, by the product owner.

Never hide a problem by loosening a rule (letting you walk through rock to get out of a pocket): fix the pocket.

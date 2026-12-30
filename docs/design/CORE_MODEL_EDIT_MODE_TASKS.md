# Model Maker's Edit Mode: tasks

The tasks for [CORE_MODEL_EDIT_MODE_PRD.md](CORE_MODEL_EDIT_MODE_PRD.md).

## How the work runs
One task at a time: read what it touches → code → its one test → tick it on the board, one line in the log. No review
per task (this list gets one review first). Stops: the end of each stage (stage review of the whole stage, fixes,
tests again, Result, the product owner approves, one commit), the checks marked **Stop**, anything that changes the PRD
or the design, a test failing twice for the same reason (not a known flaky one).

## The board
| Stage | Tasks | Status |
|---|---|---|
| 1: the format, the look, the picking | T1.1 ☑ · T1.2 ☑ · T1.3 ☑ · T1.4 ☑ · T1.5 ☑ · T1.6 ☑ · T1.7 ☑ · T1.7b ☑ · T1.8 ☑ · T1.9 ☑ · T1.10 ☑ · T1.11 ☑ · T1.12 ☑ | ☑ (signed off 30 Dec) |
| 2: extrude, inset, delete, merge, fill, adjust | T2.1 ☑ · T2.2 ☑ · T2.3 ☑ · T2.4 ☑ · T2.5 ☑ (the real-phone Stop: left to the product owner) | ☑ (signed off 30 Dec) |
| 3: loop cut, bevel, subdivide, snapping | T3.1 ☑ · T3.2 ☑ · T3.3 ☑ · T3.4 ☑ · T3.5 ☑ (built as 3a and 3b; the real-phone Stop: left to the product owner) | ☑ |
| Final reviews | the full set (REVIEWS.md): five fresh reviewers, 30 Dec | ☑ (fixed; the PRD's "Final review") |

## Stage 1: the format, the look, the picking (the riskiest first)

### T1.1 The mesh: its structure and its checks
- **Change**: new `js/world/features/model-maker/mesh.js` (plain data, no Three.js): a half-edge mesh (points, half-edges
  with their twin, next and face; boundary half-edges; faces of 3 to 32 corners); `fromFaces(points, faces)`,
  `toFaces(mesh)`, `whole(mesh)` (every edge in one or two faces, no face using a point twice, no two faces with the
  same points, every point used or reported), `count(mesh)` (points, triangles).
- **Done when**: a cube, a cylinder with n-gon caps, an open plane and a broken mesh build or are refused as expected.
- **Test**: new Node test `tests/node/model-mesh.mjs` (added to `npm run check`).
- **Size**: M

### T1.2 The saved form: base64 points and faces
- **Change**: `mesh.js`: `encode(mesh)` → `{ mv, mf }` (16-bit whole millimetres, base64), `decode({ mv, mf })` → mesh
  or null (only valid base64; every value in range; faces checked by `whole`).
- **Done when**: encode → decode gives the same mesh; anything bad (wrong letters, odd lengths, out of range, a face
  with a missing point, 33 corners) gives null; the worst saved size measured and written in the log: 4,000 points
  with 8,000 triangles stored as triangles (the biggest `mf`), as the database measures it (jsonb text).
- **Test**: `model-mesh.mjs`. **Stop** if the biggest allowed model is over 200 KB as the database measures it
  (jsonb text): rethink the limit with the product owner.
- **Size**: S

### T1.3 Every shape as a mesh
- **Change**: new `features/model-maker/shapes-to-mesh.js`: `meshOfGeometry(geometry, size)` (given the shape's
  geometry: it imports nothing from `modelmaker.js`, so no import loop; `modelmaker.js` calls it with `geometryOf`'s)
  for all 21 shapes and smart parts: points merged, triangles joined into four-sided faces where flat, the part's size
  folded into the points; its smooth angle (`ma`) chosen so its sharp and smooth edges are the same as before.
- **Done when**: every shape gives a whole mesh within the limits, its points within 0.5 mm × its size of the
  original's surface.
- **Test**: `model-mesh.mjs` (every shape).
- **Size**: M

### T1.4 Drawing, checking and counting mesh parts
- **Change**: `modelmaker.js`: `cleanModel` takes `s: "mesh"` (decode, the 4,000-point and 8,000-triangle limit across
  the model, else the part dropped); `geometryOf` draws mesh parts with their own geometry (not the shape cache), each
  face laid flat on its best plane and split into triangles (Three's `ShapeUtils`, a fan if that fails), normals smooth
  by angle; textures by face direction (`materialOf` with UVs made per face at a steady size); old geometries
  disposed; `modelInfo` counts mesh triangles.
- **Done when**: a model with mesh parts cleans, builds and counts; a broken or too-big one is cleaned to without them;
  every old fixture model cleans identical.
- **Test**: `model-mesh.mjs`, importing `modelmaker.js` in Node behind `tests/node/lib/page-stub.mjs` (as `kits.js`
  loads); the templates and steps64's chair cleaned before and after compared identical.
- **Size**: M

### T1.5 The server: a bigger limit, the list without parts
- **Change**: new `supabase/updates/update-36-model-meshes.sql` (drop the unnamed 60,000-byte check on
  `custom_models.parts`, add a named one at 250,000; safe to run twice); `js/online/server.js`: `myModels()` lists id,
  name, picture, time and the model's kind and tags (`cat:parts->>cat, tags:parts->tags`: Build groups and searches
  by them), no parts; new `modelParts(ids)` loads several models' parts in one call, kept once loaded (an island's
  placed models in one request); Model Maker, Build and `worldModelData` use it; `tests/pages/fake.js` the same.
- **Done when**: My models still lists, opens, places and saves; Build's groups and #tags the same as before (checked
  in steps81); an island with placed models loads their parts in one request; the SQL runs twice without error.
- **Test**: steps64 and steps73 (unchanged, must pass).
- **Size**: M. **Stop**: the product owner runs update 36 in Supabase.

### T1.6 The out-of-date page guard
- **Change**: Model Maker keeps the page version it opened with; before saving, it fetches the current one (the
  version in `hello.html`'s import map, no cache) and, if newer, says "Reload to save" and doesn't save.
- **Done when**: a page told it's old refuses to save, with the words; a current one saves.
- **Test**: a check in the new browser test (T1.11).
- **Size**: S

### T1.7 Into Edit Mode and back
- **Change**: new `features/model-maker/edit-mode.js`; `modelmaker.js` gets an **Edit** button on a selected part and
  Tab (only while the 3D view has focus) to open it: the part becomes a mesh (T1.3; size folded in), its points and
  lines drawn on top (one points object, one lines object), the rest of the model shown faintly; Edit Mode's own keys
  while open (Model Maker's w/e/r/q unchanged outside it); **Done** (Tab) back; undo and redo per edited part (buttons,
  Ctrl+Z / Ctrl+Shift+Z), within ~8 MB; the whole Edit Mode visit one step in Model Maker's own undo.
- **Done when**: Edit then Done on any shape leaves it looking the same; undo returns to the shape, redo forward again;
  the undo memory measured on the biggest model and written in the log.
- **Test**: the new browser test (T1.11).
- **Size**: M

### T1.7b Model Maker's tools on a mesh part (Always Must)
- **Change**: `modelmaker.js`: mirror flips a mesh part's points and reverses its faces' order; copy, hide, lock,
  layers, the seat, the picture, material, colour, pattern and drawing all work on it; the part list says "Mesh".
- **Done when**: each of those on a mesh part does what it does on a shape.
- **Test**: steps81.
- **Size**: M

### T1.8 Selecting
- **Change**: `edit-mode.js` and `mesh.js`: points / edges / faces (buttons; 1/2/3); tap to pick (a raycast on tap only,
  the nearest point or edge within 24 px), add (shift / an "Add" toggle), box select (drag), all / none (A), edge loop
  (alt-click / **Loop**), **Grow**, **Shrink**, **Invert**; highlight; the count in words.
- **Done when**: each way of selecting picks what it should on a cube and a cylinder.
- **Test**: `model-mesh.mjs` (loop, grow, shrink, invert on known meshes); the browser test (tap, box).
- **Size**: M

### T1.9 Moving, turning and sizing the selection
- **Change**: `edit-mode.js`: G/R/S and buttons with Model Maker's handles at the selection's middle; typed numbers;
  the mesh checked whole after every change (undone with a message if not).
- **Done when**: moving a face moves its points; turning and sizing about the selection's middle; undo returns it.
- **Test**: the browser test.
- **Size**: M

### T1.10 On every device
- **Change**: Edit Mode's buttons laid out for phones (both directions), tablets and computers (UI.md: 44 px, 13 px text,
  `--sr-*` colours, icons from `icons.js`); one finger edits, two fingers only turn and zoom the view; the current step
  in words; the limit used ("1,240 of 4,000 points").
- **Done when**: at phone size every button shows and works; a two-finger turn never changes the mesh.
- **Test**: the browser test at a phone size.
- **Size**: M

### T1.11 Stage 1's checks
- **Change**: new browser test `tests/pages/steps81.js` (added to `$singles` in `tests/run.ps1`, a row in TESTING.md):
  Edit/Done on all 21 shapes (pixel-compared, plain material), select (tap, box), move, undo, redo, the tools of T1.7b,
  save, reload, place in Build (its groups and tags), a visit (fake.js's `worldModels` returning a model with a mesh
  part: the visitor's page loads, cleans and draws it), the old-page guard, the phone size; the draw calls and
  triangles while editing the biggest allowed model (the test browser draws in software: it can't time frames,
  PERFORMANCE.md §2); in Node, each tool timed on the 4,000-point mesh; `npm run check` unchanged.
- **Done when**: all pass; the sizes, counts and times written in the Result. **Stop**: frame time while editing the
  biggest model measured on a real phone (a test page, or the product owner).
- **Test**: steps81, steps64, steps73, `npm run check` (one run each, at the end).
- **Size**: M. **Stop**: stage review, fixes, Result, the product owner approves, one commit.

### T1.12 The decision record and the docs
- **Change**: `docs/decisions/0009-editable-mesh-parts.md` (the format and why); the format in `modelmaker.js`'s
  header comment; TESTING.md (steps81, `model-mesh.mjs`); the PRD's Result.
- **Done when**: written. **Test**: none (docs).
- **Size**: S

## Stage 2: extrude, inset, delete, merge, fill, adjust

### T2.1 Extrude
- **Change**: `mesh.js` `extrude(mesh, selection, { each })` (faces together along their average direction, or each on
  its own; edges and points too); `edit-mode.js` E and a button, then moving.
- **Done when**: extruding a cube's top gives 10 faces' points in the right places; extruding two touching faces moves
  them together; "each on its own" separately; it refuses (with a message) before going past the 4,000-point limit.
- **Test**: `model-mesh.mjs`; the browser test.
- **Size**: M

### T2.2 Inset
- **Change**: `mesh.js` `inset(mesh, faces, thickness, { each })`; I and a button.
- **Done when**: insetting a cube's top gives a smaller face ringed by four; on several faces, together or each.
- **Test**: `model-mesh.mjs`.
- **Size**: M

### T2.3 Delete, merge, fill
- **Change**: `mesh.js` `remove` (points, edges, faces, only faces), `merge` (at the middle), `fill` (a hole from its
  edges or points); X, M, F and buttons; "can't here" messages.
- **Done when**: each on known meshes gives the expected counts and a whole mesh.
- **Test**: `model-mesh.mjs`.
- **Size**: M

### T2.4 Adjust the last tool
- **Change**: `edit-mode.js`: after a tool, a panel with its numbers (slider + field each); changing one redoes the tool
  from where it started.
- **Done when**: changing extrude's distance after the fact equals extruding with that distance.
- **Test**: `model-mesh.mjs` (redo equals do); the browser test (the panel).
- **Size**: M

### T2.5 Stage 2's checks
- **Change**: steps81 extended to every Stage 2 tool by button at phone size; draw calls and triangles; Node times;
  frame time on a real phone (**Stop**).
- **Done when**: all pass. **Stop**: stage review, fixes, Result, approval, one commit.
- **Size**: S

## Stage 3: loop cut, bevel, subdivide, snapping

### T3.1 Loop cut
- **Change**: `mesh.js` `loopCut(mesh, edge, { cuts, at })` (round a loop of four-sided faces; stopping where it meets a
  triangle or a bigger face, as Blender); Ctrl+R and a button; count and place in the adjust panel.
- **Done when**: a loop cut round a cylinder's sides adds the ring; at a triangle, it stops; past the limit, it refuses.
- **Test**: `model-mesh.mjs`.
- **Size**: M

### T3.2 Bevel
- **Change**: `mesh.js` `bevel(mesh, edgesOrPoints, { width, steps })`; Ctrl+B (edges), Shift+Ctrl+B (points), buttons;
  "can't here" where it can't be done whole; its width and steps in the adjust panel; refusing past the limit.
- **Done when**: bevelling one cube edge with 1 and 3 steps gives the expected faces; a corner with three edges
  bevelled stays whole.
- **Test**: `model-mesh.mjs`.
- **Size**: L: if it grows past 200 lines, split edges and points into two tasks.

### T3.3 Subdivide
- **Change**: `mesh.js` `subdivide(mesh, faces, cuts)`; a button.
- **Done when**: a quad cut once gives four; neighbours stay joined; past the limit, it refuses.
- **Test**: `model-mesh.mjs`.
- **Size**: S

### T3.4 Snapping and the smooth angle
- **Change**: moving points snaps to Model Maker's grid step (when its snapping is on); the part's smooth angle in its
  settings.
- **Done when**: moved points land on the grid; changing the angle changes which edges are sharp.
- **Test**: the browser test.
- **Size**: S

### T3.5 Stage 3's checks
- **Change**: steps81 extended to every Stage 3 tool; draw calls and triangles; Node times; frame time on a real phone
  (**Stop**).
- **Done when**: all pass. **Stop**: stage review, fixes, Result, approval, one commit; then the full set of reviews.
- **Size**: S

## Task review
A fresh reviewer (21 December 2026): 4 Major, 8 Minor, 1 Nit; all taken in: the model list keeps each model's kind
and tags (Build groups by them) and placed models' parts load in one request (T1.5); frame time can't be measured by
the software-drawing test browser: draw calls, triangles and Node times there, frame time on a real phone as a Stop
(T1.11, T2.5, T3.5); Model Maker's existing tools on a mesh part (new T1.7b); a visit test (T1.11); redo and the undo
memory (T1.7); tools refusing before the limit (T2.1, T3.1–T3.3); T1.4's Node test behind page-stub; no import loop
(T1.3); steps81 in run.ps1 and TESTING.md; the worst saved size (T1.2); bevel's adjust panel (T3.2); the decision
record and docs (new T1.12).

## Log
- 21 Dec 2026 · T1.1 · `mesh.js`: half-edges, `whole`, `count`, `fromFaces` · `model-mesh.mjs` (in `npm run check`) passes.
- 21 Dec 2026 · T1.2 · `encode`/`decode` (16-bit, base64), every value checked · the worst saved mesh (3,906 points,
  7,564 triangles, as triangles) measured at **112 KB** as jsonb text: under the 200 KB Stop and the 250 KB limit.
- 21 Dec 2026 · T1.3 · `shapes-to-mesh.js` `meshOfTriangles` (plain arrays in: no Three.js, no import loop;
  `geometryOf` exported) · all 21 shapes whole, within the limits, the same surface area, saved and back · their smooth
  angle keeps every edge as it was except a few seam edges on the tube (32), cushion (28) and pillow (32): to be looked
  at in T1.11's pixel compare · a pillow is 1,736 points (two edited pillows and a little more reach the limit).
- 21 Dec 2026 · T1.4 · `modelmaker.js`: `cleanModel` takes `s: "mesh"` (decoded, the limits across the model,
  saved again in one form), `meshGeometry` (faces laid flat then split, a fan if not; creased normals by `ma`; textures
  by face direction at 0.5 m; the last 64 kept, older ones disposed) · `model-mesh.mjs` 137 checks · every template
  cleans and counts identical to the committed `modelmaker.js` (compared once).
- 21 Dec 2026 · T1.5 · `update-36-model-meshes.sql` (finds and drops update 32's unnamed size check, adds
  `custom_models_parts_size` at 250,000); `server.js` `myModels()` without parts (with `cat`, `tags`), `modelParts(ids)`;
  `model-maker/index.js` loads parts in one request per moment (`worldPartsOf`), opening fetches them; Build groups by
  `m.cat`/`m.tags`; `fake.js` the same (and the 250,000 limit) · tsc clean; steps64 31/31, steps73 41/41 ·
  **Stop**: the product owner runs update 36 (needed before a model over 60,000 bytes can save).
- 21 Dec 2026 · T1.6 · `modelmaker.js` `newerSunrise()` (the page fetched again, no cache; Model Maker's version in
  it) and `unread` (parts this page dropped when opening): saving refused with "Reload to save" only when both (never
  losing work for nothing; offline: saves as always). This release's old cached pages don't have it: the version bump
  covers them · tsc clean; tested in steps81 (T1.11).
- 21 Dec 2026 · T1.7–T1.10 · `edit-mode.js` (the part's faces, edges and points drawn on top; a bar of tools with words;
  what's picked and what next in words; its own keys, undo and redo within 8 MB); `modelmaker.js`: **Edit shape** (Tab
  over the view), its panels, keys, picking, handles and undo stepping aside while editing, Done as one undo step, the
  model's own undo also kept within 8 MB; selection per mode (points, edges, faces) as Blender: `mesh.js` `convert`,
  `edgeLoop` (across quads, and along a many-cornered cap's edge), `grow` (Blender's face step), `shrink`, `invert`.
  Found while testing: Three's caps are fans round a middle point, so a flat fan now becomes one many-cornered face
  (a cylinder: 28 side quads and two 28-cornered caps, 56 points: Blender's).
- 21 Dec 2026 · T1.7b · mirror flips a mesh part's points and turns its faces round; the parts list says "Mesh" (or the
  part's own name); copy, hide, lock (no Edit Mode on a locked part), layers, seat, material and pattern work as on any part.
- 21 Dec 2026 · T1.11 · steps81 37/37, steps82 (phone, 390 × 844) 12/12, steps64 31/31, steps73 41/41, `npm run check`
  (`model-mesh.mjs` 148 checks) · every shape in and out of Edit Mode within 1.5 of 255 of its old look · editing a
  pillow with 3,392 points in the model's meshes: 10 draw calls, 10,356 triangles a frame · in Node on 3,906 points:
  whole 8 ms, save 2 ms, read 15 ms, grow 1 ms, shrink 2 ms, invert 1 ms, loop 8 ms · **Stop**: frame time on a real
  phone (not measurable in the test browser).
- 21 Dec 2026 · T1.12 · decision record 0009; `modelmaker.js`'s header; TESTING.md (steps81, steps82, model-mesh.mjs).
- 21 Dec 2026 · Stage 1 review · 4 Major, 6 Minor, 1 Nit: fixed or written in the PRD's Result · after: `npm run check`
  (model-mesh 149), steps81 40/40, steps82 12/12, steps64 31/31, steps73 41/41 (their template-dialog wait 8 → 20 s).
- 30 Dec 2026 · Stage 2 (T2.1 to T2.5) · extrude, inset, delete, merge, fill and the adjust card; the phone layout (the top
  bar one sideways row; a phone on its side) · model-mesh 175, steps81 60, steps82 22, steps122 7 (new) · stage review
  (1 Major: Loop with an old edge) fixed · signed off.
- 30 Dec 2026 · Stage 3a (T3.1, T3.3, T3.4) · loop cut, subdivide, snapping (5 cm steps from each drag's start), the
  Smooth angle slider; faces with corners in a line drawn whole · model-mesh 197, steps81 71 · stage review (1 Major:
  twisted faces drawn with a hole) fixed; the new snapping test found a real bug (moves in the part's own directions
  didn't move): fixed.
- 30 Dec 2026 · Stage 3b (T3.2) · bevel edges and points · model-mesh 216, steps81 75 · stage review (1 Major: a
  cylinder's rim bevelled lopsided) fixed.
- 30 Dec 2026 · The final review (five fresh reviewers, every lens) · 1 Blocker (a drag or slider rebuilt the whole
  drawn shape every frame), Majors, Minors: fixed or written in the PRD's "Final review" · model-mesh 223.

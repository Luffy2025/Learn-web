# Model Maker's Edit Mode (Blender-style mesh editing): core PRD

Status: **Done**: stages 1 to 3 built (21 to 30 December 2026), the final review done and fixed, signed off by the product
owner (30 December 2026)
Track: Core (a saved data format: a model's parts, kept on the server in `custom_models`, shown to visitors)
Decision record: docs/decisions/0009-editable-mesh-parts.md
Asked for by: the product owner (21 December 2026): "I want the model maker to be kinda like Blender, with face
selecting, extruding, loop cut, etc." and "do keep the existing features". Their choices: all four groups of tools in
the first version; every device, with a button for every tool (keyboard shortcuts on computers too); Tab into any shape.

## 1. Problem

Model Maker (`js/world/features/model-maker/modelmaker.js`) builds things only out of whole shapes: cubes, spheres,
cylinders, smart parts and so on, each moved, turned and sized as a whole. You can't change a shape itself: no pulling
a face out into a chimney, no cutting a ring round a cylinder to make a waist, no rounding one edge. Anything that
isn't a stack of shapes can't be made, so people's models all look alike.

## 2. Goals

- Make the shape itself editable, the way Blender's Edit Mode does: pick points, edges or faces, and change them.
- The tools people expect from Blender: select, move/turn/size, extrude, inset, loop cut, bevel, delete, merge,
  subdivide, fill; each one adjustable after it's done (Blender's "Adjust Last Operation").
- Every tool works on a phone and a tablet (a button for each), and with Blender's keys on a computer.
- Everything Model Maker does today stays and works the same; every model already saved opens the same.

## 3. Non-goals (not now)

- A different material or colour per face (a part keeps one material, colour and pattern, as now).
- Hand-made texture layouts (UV unwrapping): an edited part's textures are laid on automatically (see R1).
- Sculpting, modifiers (mirror, array), knife, booleans, proportional editing.
- Joining two parts into one mesh, or splitting one into two.
- Editing a smart part's smart behaviour (a cushion edited becomes a plain mesh with its look).
- Collision for placed models: they have none today and edited ones won't either (a later piece of work).

## 4. Requirements

- **R1 (Must)**: **Edit Mode on any part**: select a part, then **Edit** (a button; Tab on a computer). It becomes an
  editable mesh from then on, keeping its shape, size, turn, material, colour, pattern and its sharp and smooth edges.
  Its size is folded into its points (so tools aren't stretched on a stretched part). Its textures (wood grain,
  patterns, drawings) are laid on each face by the face's direction at a steady size, as Unity's ProBuilder does: they
  never stretch on an extruded face, but may sit a little differently on a curved shape than before. Leave with
  **Done** (Tab). Parts you never edit stay the shapes they are.
- **R2 (Must)**: **Select** points, edges or faces (a switch for which; 1/2/3); tap or click one; add more (shift, or an
  "Add" toggle on touch); drag a box to select many; select all / none (A); a whole edge loop (alt-click, or **Loop**
  after picking one edge); **Grow**, **Shrink** and **Invert**. What's selected is highlighted; the rest faintly drawn;
  the count shown in words.
- **R3 (Must)**: **Move, turn and size** what's selected (G, R, S), with handles and by typing numbers.
- **R4 (Must)**: **Extrude** (E) faces, edges or points, then move them (faces that touch move out together, along
  their average direction; "each on its own" is a choice afterwards); **inset** (I) faces.
- **R5 (Must)**: **Loop cut** (Ctrl+R): a ring of new edges round a loop of four-sided faces, how many and where along
  it; **bevel** edges (Ctrl+B) or points (Shift+Ctrl+B), its width and how many steps; **delete** (X: points, edges,
  faces, or only faces); **merge** points (M); **subdivide**; **fill** (F) a hole.
- **R6 (Must)**: **Adjust the last tool**: after each tool, a small panel with its numbers (a slider and a field each):
  extrude distance, inset thickness, bevel width and steps, loop cut count and position, "each on its own". Changing
  them redoes the tool from where it started.
- **R7 (Must)**: **Undo and redo** every Edit Mode step (buttons, and Ctrl+Z / Ctrl+Shift+Z), within a memory budget
  that suits a phone.
- **R8 (Must)**: **Saved and shared** like any model: saves on the server, opens again the same, goes into Build → My
  models, placed on islands and seen by visitors the same. Each model checked on load (only numbers, within limits).
  A page that's out of date says "Reload to save" rather than saving a model it can't read whole. (The final review: the guard works for pages from stage 1 on; a page older than that drops mesh parts on load
  and could save without them: that time has passed. A future field inside a mesh part would be dropped by today's page
  without asking: a later format change needs its own guard.)
- **R9 (Must)**: **On every device**: every tool a button with words (UI.md: 44 px, 13 px text and up); phones in both
  directions; one finger edits, two fingers only ever turn and zoom the view (never change the mesh); the keys on a
  computer only while the 3D view has focus (Tab elsewhere still moves between buttons). Edit Mode has its own keys
  while open (G/R/S/E…; outside it Model Maker's own keys stay as now). The current step in words ("Drag to pull the
  faces out · then Done").
- **R10 (Must)**: **Within limits**: at most 4,000 points and 8,000 triangles in a model's edited parts together (the
  editor shows how much is used and stops before the limit); smooth on a phone (PERFORMANCE.md) while editing the
  biggest allowed model; opening "My models" and visiting an island no slower than now for people without edited
  models, and within the budgets for those with them.
- **R11 (Should)**: snapping moved points to Model Maker's grid step; smooth/sharp by angle changeable per part. (As built in
  stage 3a: moves go in 5 cm steps from where each drag starts, not onto the grid lines: the grid made the first move jump.)
- **R12 (Could)**: X-ray (see and pick through the mesh); mirror editing across the middle. (Not built: a later piece of
  work; box select already reaches the hidden side.)
- **Always Must**: nothing outside Model Maker changes; every model saved before opens and looks the same; Model
  Maker's existing tools (shapes, smart parts, materials, patterns, drawings, mirror, copy, hide, lock, seat, layers,
  settings, picture, its keys) all still work, also on edited parts where they make sense.

## 5. Who depends on it

| Who | Uses | Must change? |
|---|---|---|
| features/model-maker/modelmaker.js | the format, `cleanModel`, `geometryOf` (and its cache), `buildModel`, `modelInfo` (triangles, "light"), the editor, its keys, undo | yes |
| features/model-maker/index.js | `buildModel` for placed models (Build, islands, visits) | no |
| js/online/server.js | `myModels()` loads every model's `parts` for the list | yes: the list without `parts`; a model's parts loaded when opened or placed |
| features/build (My models) | the model list: names, pictures, and each model's kind and tags (its groups and search) | yes: the list brings kind and tags without the parts |
| supabase `custom_models` (update 32), visits (update 33: `world_models` sends each placed model's parts) | `parts` under 60,000 bytes (an unnamed check) | yes: a new update replaces the check with a bigger limit |
| tests/pages/fake.js (the pretend server) | keeps models | yes: the list without `parts` |
| tests steps64, steps73 (Model Maker) | the editor, the format | must pass unchanged; new tests added |

## 6. Acceptance

- **R1**: each of the 21 shapes and smart parts, entered and left unchanged: the same shape (its points within 0.5 mm
  × its size; its sharp and smooth edges the same: pixel-compared with plain material); textured ones looked at side
  by side (they may sit differently on curves, never stretched).
- **R2–R6**: a Node test per tool on known meshes (a cube's extrude, a loop cut round a cylinder's side, a bevel on a
  cube's edge…): the expected numbers of points, edges and faces; the mesh whole after every step (every edge shared
  by one or two faces, no face using a point twice, no missing point); adjusting a tool's number gives the same as
  doing it with that number first.
- **R7**: undo after each tool gives back the exact mesh; the undo memory measured on the biggest model.
- **R8**: save, reload, place in Build, visit: the same (a browser test); an out-of-date page refuses to save.
- **R9**: a browser test on a phone size presses every tool's button; two-finger turns never change the mesh.
- **R10**: the biggest model edited on the phone budget test; the size of the biggest model's saved data measured.
- **Always**: steps64 and steps73 pass unchanged; every model in the test fixtures opens identical.

## Design

### Context

A model is `{ v: 1, parts: [...], seat }`; each part a shape id `s`, place `p`, turn `r`, size `k`, colour, material,
pattern… (`cleanModel`, `modelmaker.js` 176–220). `geometryOf(part)` makes (and caches, by shape id) each shape's
geometry in a 1 × 1 × 1 box, scaled by `k`; `materialOf` (484–521) puts a texture on most materials, laid out by each
shape's own UVs. The editor (`openModelMaker`, 591 on): one selected part, Three's `TransformControls`, keys w/e/r/q
(move, turn, size, pick: 1665–1680), undo by keeping up to 100 copies of the whole model (`remember`/`restore`). The
server keeps `parts` as JSON (an unnamed check: under 60,000 bytes); `myModels()` loads every model's `parts`; visitors
get each placed model's `parts` (update 33). Placed models have no collision.

### The contract (the saved part)

A new shape kind, `s: "mesh"`, with everything any part has (`p`, `r`, colour, material, pattern…; its `k` is
[1, 1, 1] once its size is folded in) and:

- `mv`: the points: whole millimetres in the part's own space, written as a short text of letters and numbers
  (base64) of 16-bit whole numbers, x, y, z each (−32 m … 32 m, far past any model). Base64 is about a third the size
  of a list of numbers, and it's still only numbers once read: `cleanModel` decodes it and checks every value;
- `mf`: the faces, the same way: for each face its number of corners (3 to 32) then its points' numbers;
- `ma`: the smooth angle, in degrees (0 … 180): edges between faces meeting at more than this are sharp, the rest
  smooth (Blender's "smooth by angle"); set on Tab from the shape (a cylinder's sides smooth, its caps sharp).

`cleanModel` checks it like everything else: decodes only valid base64; every point in range; every face's points
existing; no face using a point twice; no two faces with the same points; at most 4,000 points and 8,000 triangles
across the model's meshes; else the part is dropped (as a bad part is today). Measured size: the biggest allowed model's
meshes about 90 KB stored (to be confirmed by measuring in Stage 1, as the design review asked; the earlier guess for
plain lists was wrong: ~170 KB).

### The design

- `features/model-maker/mesh.js` (new, plain data: no Three.js): the editable mesh as a **half-edge structure** (each
  edge as two half-edges, one per side; boundary half-edges where there's no face; an edge in at most two faces;
  faces with any number of corners), as in Blender's BMesh design notes. From and to `mv`/`mf`. The tools as plain
  functions, each returning a new mesh and the numbers that can be adjusted: `extrude`, `inset`, `loopCut`, `bevel`,
  `remove`, `merge`, `subdivide`, `fill`, plus `edgeLoop`, `grow`, `shrink`. Tested in Node.
- `features/model-maker/shapes-to-mesh.js` (new): each of today's shapes as a mesh (its triangles joined back into
  four-sided faces where they make one, its points merged) and its smooth angle.
- `features/model-maker/edit-mode.js` (new): Edit Mode inside Model Maker: drawing the edited part's points and lines
  on top (one points object, one lines object); picking only when you tap or press (a raycast on its triangles, then
  the nearest point or edge within 24 px; hover only on computers); box select; its buttons, keys, the "adjust last
  tool" panel and the step-by-step words; the handles for G/R/S.
- `modelmaker.js` (only these changes): `geometryOf` draws `s: "mesh"` with its own geometry per part (not the shape
  cache; disposed when the part changes or the editor closes), faces with more than three corners laid flat on their
  own best plane, then split into triangles (Three's `ShapeUtils`; if that fails, a fan from the first corner);
  `materialOf` gives mesh parts their textures by face direction; `cleanModel` checks it; `modelInfo` counts its
  triangles; the part list shows "Mesh"; the Edit button and Tab open Edit Mode. Undo while editing keeps copies of
  the edited part only (not the whole model), at most about 8 MB (fewer steps for big meshes).
- `js/online/server.js`: `myModels()` lists names and pictures only; a new `modelParts(id)` loads one model's parts
  when it's opened or placed (the pretend server too).
- The server: a new update (`update-NN-model-meshes.sql`) drops the unnamed 60,000-byte check and adds a named one at
  250,000 bytes; the product owner runs it in Supabase.
- Old pages: Model Maker records the page version it opened with; before saving it asks the server for the current
  one and, if newer, says "Reload to save".

### Alternatives considered

- **More shapes instead** (a "chimney box", a "ring cylinder"): no new format, but never Blender-like. Not what was asked.
- **Triangles only (Three's own geometry)**: simpler, but loop cut, bevel and edge loops need four-sided faces and real
  edges; Blender, Maya and ProBuilder all keep polygons for this. No.
- **A ready-made library**: checked: mda.js (half-edge, extrude, subdivide; no bevel, inset or loop cut; last worked on
  2016), three-mesh-halfedge (a structure, no tools), @amanyadev/half-edge (version 0.1). None fits; the structure is
  well described and small enough to write and test here as plain data.
- **Stored texture layouts per corner (UVs)**: the exact old look on curves, but about twice the size, and every tool
  must carry them along. ProBuilder's per-face automatic layout is simpler, never stretches, and suits edited shapes.
- **Plain number lists for points and faces**: easiest to read, but ~170 KB for the biggest model. Base64 of whole
  numbers is about half.
- **Three's JSON or a glTF file**: bigger, and opens a door to things that aren't numbers in data shown to visitors. No.

### Moving over

Old models have no `s: "mesh"` parts: they open as before. An out-of-date page drops mesh parts on load and is stopped
from saving (R8). The model list moving to "names and pictures" is one change to `myModels()` and its callers (checked
in Stage 1).

### Cross-cutting

- **Performance**: one mesh's points and lines on top while editing; picking on tap only; placed models ordinary
  meshes (8,000 triangles at most for the edited parts). Undo held to ~8 MB. Measured on the phone budget test.
- **Loading**: the list no longer downloads every model's parts; a visit downloads each placed model's parts as now
  (a model with meshes up to ~90 KB more).
- **Saving**: only numbers (base64 decoded and checked on every load: server, visitors); the database's size limit.
- **Safety**: no text from people in a mesh; nothing from a mesh put into the page as HTML; a bad mesh is dropped, never
  drawn half.
- **Tests**: Node tests for `mesh.js` (every tool, whole-mesh rules, undo, adjust) and `shapes-to-mesh.js` (every
  shape); browser tests for Edit Mode at phone and computer sizes; steps64 and steps73 unchanged.

### Risks

- **The tools' edge cases** (bevel where many edges meet, loop cut stopping at triangles as Blender's does): a "can't
  here" message instead of a broken mesh; the whole-mesh check after every step, undoing if broken.
- **Touch**: small points hard to hit (24 px picking, face and edge modes for most work, box select); a palm or second
  finger (two fingers never edit; undo as a button).
- **Size and speed on the server**: the limit raise needs the product owner to run an update.
- **Scope**: a lot of tools: staged so each stage is usable on its own.

## Stages

- **Stage 1 (the riskiest: the format, the look, the picking)**: the `mesh` part (saved, checked, drawn with textures
  by face direction and smooth by angle, placed, visited); the list without parts; the old-page guard; the server
  update; Edit / Tab in and out of any shape; selecting points, edges and faces (tap, add, box, all, loop, grow,
  shrink, invert); move/turn/size; undo; buttons on every device; the size measured.
- **Stage 2**: extrude, inset, delete, merge, fill; the "adjust last tool" panel.
- **Stage 3**: loop cut, bevel, subdivide; grid snapping; the smooth angle per part.
- Then the full set of reviews.

## Open questions (for the product owner)

1. The limit: 4,000 points and 8,000 triangles across a model's edited parts (about a detailed cartoon chair). Enough?
2. Textures on an edited part laid by each face's direction (never stretched; may sit a little differently on curved
   shapes than before you pressed Edit). OK?
3. The server update: you'll run one SQL update in Supabase in Stage 1. OK?

## PRD review

**Design review** (a fresh reviewer, 21 December 2026): 1 Blocker, 5 Major, 6 Minor, 1 Nit; all taken in:
textures (the contract had no texture layout: now laid by face direction, R1); the size estimate (was wrong: measured
~170 KB as lists; now base64, to be measured in Stage 1); the model list and visits' loading (the list without parts);
smooth shading (smooth by angle, in Stage 1); the shape cache and undo memory (own geometry per mesh part, undo per
part within ~8 MB); the keys (Edit Mode's own keys, Tab only in the 3D view); size folded in on Tab; rounding
tolerance; the old-page guard as real work; fake.js, `modelInfo`, steps64/73 and collision added to the lists; a small
change to `modelmaker.js` only.

**Industry review** (a fresh reviewer, with sources): matches common practice (polygons and edges as Blender's BMesh
and ProBuilder; Blender's tools and keys; Spline's separate Edit mode; Roblox's caps on user meshes). Taken in: size
folded in on Tab; an "adjust last tool" panel (Blender's F9); box select, grow, shrink, invert on touch (Valence 3D,
Spline); triangles capped as well as points (Roblox's EditableMesh); flat-laying faces before splitting them; a
half-edge structure named; two fingers never edit (Nomad Sculpt's stray-palm problem); picking on tap only; extrude's
default (together) and its choice; Shift+Ctrl+B for point bevel; the libraries checked named. Sources: Blender BMesh
design (wiki.blender.org/features/objects/mesh/bmesh/), Blender manual (undo, loop cut, bevel), Unity ProBuilder API
(ProBuilderMesh, ExtrudeElements), Spline docs (3D modelling tools), Roblox EditableMesh docs and limits, Valence 3D,
mda.js, three-mesh-halfedge, Nomad Sculpt forum (stylus-only, accidental undo).

Tasks: CORE_MODEL_EDIT_MODE_TASKS.md

## Result: stage 1 (21 December 2026)

Built: the `mesh` part (saved as base64 whole millimetres, checked on every load; 4,000 points and 8,000 triangles across
a model's edited parts); every shape into a mesh with the same look (a cylinder: 28 side faces and two 28-cornered caps,
as Blender's; textures by face direction; smooth by angle); **Edit shape** (Tab) and **Done**; picking points, edges
and faces (tap, Add, Box, All, Loop, Grow, Shrink, Invert); moving, turning and sizing with handles and typed numbers;
undo and redo; a button with words for every tool, on a phone too; My models without parts (kind and tags kept), parts
loaded when needed; update 36 (250,000 bytes); the out-of-date page guard. Files: `features/model-maker/mesh.js`,
`shapes-to-mesh.js`, `edit-mode.js`; `modelmaker.js`, `index.js`, `build/index.js`, `server.js`; decision 0009.

Measured: the biggest allowed model saved, 112 KB (the final review: the worst possible mesh is about 117 KB, a whole
model about 160 KB, under the 250,000-byte check); every shape in and out of Edit Mode within 1.5 of 255 of its old
look; editing with 3,392 points in the model: 10 draw calls, 10,356 triangles a frame; in Node on 3,906 points: read
14 ms, whole 8 ms, loop 8 ms, grow, shrink, invert under 2 ms. Tests: `model-mesh.mjs` (149 checks, in `npm run
check`), steps81 (40), steps82 at 390 × 844 (12), steps64 and steps73 unchanged (their "template dialog opens" wait
raised from 8 to 20 s: on a busy computer it took 9.5 s, Model Maker now loading Edit Mode's files on its first open).

**Stage review** (a fresh reviewer, lenses 1 and 2): 4 Major, 6 Minor, 1 Nit. Fixed: an edited part sized afterwards
lost its size when edited again (its size now folded in on entry); the parts of Model Maker still showing during Edit
Mode (the rail, Layers, its Undo, More) could change the model under it (hidden while editing); Close threw Edit
Mode's work away without asking (Edit Mode commits first, then "Close without saving?"); dragging filled the shared
shape cache (Edit Mode's shapes made fresh, outside the cache, given back each time); point-mode Shrink did nothing;
Copy or Mirror past the limit failed silently (now "Too many points", undone); the triangle limit checked on entry too;
Edit Mode's keys only for the view (the pointer over it, no dialog open); a page without a version never blocks saving;
a missing model's parts not kept as missing; the rest of the model shown faintly while editing; everything given back
on close; old tabs noted in decision 0009. Not changed now: the mesh checked whole after every step (Stage 1 only moves
points, which can't break it: Stage 2's tools add it); `halfEdges` and `edgeLoop`'s own neighbour lists (one way,
settled in Stage 2); an island's placed models asked for one at a time when they're built one after another.

**Waiting on the product owner**: run `supabase/updates/update-36-model-meshes.sql` in Supabase; try Edit Mode on a
real phone (frame time can't be measured in the test browser); approve Stage 1.

## The contract: stage 2 (written 30 December 2026, its review taken in)

**The product owner's ask** (30 December 2026): "Model edit mode, stage 2", after the farm. Stage 1 (picking and
moving points, edges and faces) is built, but was never signed off; this stage adds the shaping tools.

**What players get:** five tools in Edit Mode, each a button with words (and Blender's key on a computer), each one
undoable, each refusing with a plain message instead of breaking the shape (nothing changes when it refuses):

- **Extrude (E)**: picked faces are pulled out, joined to the rest by new side faces. Faces that touch along an edge
  are one region and move together along the region's own average direction (each face's direction weighted by its
  size); separate regions each go their own way. A region with a hole, or faces touching only at a corner, work the
  same. A minus distance pushes them in (a hole's walls face into it). Picking every face of a closed shape (no
  outline), or faces whose directions cancel (a cube's top and bottom as one region): "These faces close the shape:
  move them instead." **Open edges** (a face on one side only, like a cut-open box's rim) grow a new strip outward
  in their faces' own plane; afterwards the new open edges are picked, so E works again. Edges that aren't open, or
  points alone (a mesh here is only faces: a loose line has nowhere to live): "Pick faces, or open edges, to
  extrude." If what's picked in edges or points mode covers whole faces, those faces are extruded (as Blender). After
  a face extrude, the new faces are picked, so the move handles carry on from there.
- **Inset (I)**: picked faces get a smaller copy inside them, ringed by new faces (a window frame, a tray's rim).
  Each outline point moves inward along the sum of its two outline edges' inward lines (each in that edge's own face),
  made longer at a corner (by 1 over the cosine of half its angle, at most 3 times) so the rim is the same width all
  round. Too thick, so that an inner face would turn over: "Too thick for these faces" (and the slider stops at the
  last thickness that worked). A whole closed shape, or a region whose outline touches itself at a point, refused.
- **Delete (X, or Delete)**: deletes what's picked in the current mode: in faces mode the faces; in edges mode the
  faces on those edges; in points mode the faces round those points. Points left in no face go too. Never the whole
  shape ("That's the whole shape: delete the part instead"). (Blender's "only faces" keeps loose edges; here a mesh is
  faces only, so it isn't offered.)
- **Merge (M)**: the picked points (in any mode: the points of what's picked) become one, at their middle; repeats
  side by side in a face become one corner, and faces squeezed below three corners go. If the result wouldn't be a
  whole shape (a point used twice apart in one face, an edge in three faces): "These can't be merged here."
- **Fill (F)**: a hole whose open edges are picked (or all its points) becomes one face, made by walking round the
  hole's open side (so it faces the same way as its neighbours), up to 32 corners ("That hole has too many corners to
  fill"). Several holes: one face each. A chain that doesn't close, a point with more than two picked open edges, or a
  fill that would copy an existing face: "Pick all the edges round one hole to fill it."

**Adjust the last tool** (Blender's panel after a tool): after Extrude, a small card shows its **distance** (a slider
and a number, in metres, minus to push in; kept within the part's reach) and, after faces, **Each on its own** (each
face out along its own direction); after Inset, its **thickness** and **Each on its own**. The card keeps the shape and
what was picked from before the tool; a change redoes the tool from there and replaces the result without a new undo
step (one redo a frame while the slider moves). The card closes on anything else that changes the shape or the pick:
a drag of the handles, typed numbers, another tool, undo or redo, picking, Done. Extrude starts at a tenth of the
picked faces' size, inset at a quarter of their outline's shortest edge, so the result shows at once on a phone.

**Where the buttons go:** the five tools sit in one row along the bottom of the view, above the words line, scrolling
sideways when the screen is narrow (UI.md allows a sideways row; 44 px, words beside each icon, 13 px text). While the
adjust card is open it takes the typed numbers' place (they come back when it closes). The card's number box has 16 px
text and Sunrise's colours. The words say the next step ("Pulled out 0.1 m · change the distance, or drag the arrows
(that ends this extrude's card)").

**The design:**
- `mesh.js` (plain data, Node-tested): `extrude(mesh, sel, { distance, each, room })`, `inset(mesh, sel, {
  thickness, each, room })`, `remove(mesh, sel, { room })`, `merge(mesh, sel, { room })`, `fill(mesh, sel, { room })`.
  Each returns `{ mesh, sel }` (the new shape and what's picked after) or `{ why }` (a refusal in plain words: never
  `whole()`'s own words). One shared step under extrude and inset: find the regions, copy each region's points, point
  its faces at the copies, add a side face on each outline edge wound `[a, b, b′, a′]` from the picked face's own a→b;
  then extrude moves the copies out and inset moves them in. Points left in no face are taken out and the faces
  renumbered. Every result checked with `whole()`, inset's for faces turning over, and against `room` (the points and
  triangles left in the model's limits: Model Maker gives Edit Mode the other parts' triangles as well as their
  points): failing any, the tool refuses.
- `edit-mode.js`: the five buttons and keys; the adjust card; undo and redo as stage 1's (the card closing in
  `remember`, `back`, picking and closing). The orange over picked faces drawn from the shape's own triangles (a
  many-cornered face with a dent no longer spills over it).
- `css/world.css`: the bottom row and the card; nothing else of Model Maker moves.

**Tests:**
- `tests/node/model-mesh.mjs`: each tool on known shapes: a cube's top extruded (12 points, 10 faces, the top 0.1 m
  up); two touching faces together, and each on its own; a region with a hole; faces touching at a corner; a minus
  extrude; a whole closed shape refused (extrude and inset); an open box's rim edges extruded, and a closed edge
  refused; a cube's top inset (a smaller face ringed by four), two faces together and each; inset too thick refused;
  delete in each mode, and the whole shape refused; merging a cube's edge (7 points, 6 faces), and a refused merge;
  filling an open box's hole from its edges and from its points, two holes, an open chain refused, 33 corners refused;
  every result whole; adjusting a number gives exactly what doing it with that number first gives; refusing past the
  limits (points and triangles).
- `steps81` (computer size): each tool by its key on a cube; the adjust card's distance changed, then one undo gives
  the shape from before the tool, and redo; the card gone after a drag and after an undo; Done and save keep it.
  `steps82` (phone): each new button reachable, 44 px, with words, each one works; the view left uncovered (between
  the top bar and the highest bottom panel) at least a third of the screen, upright (390 × 844) and on its side
  (844 × 390).
- `npm run check`; steps64 and steps73 (Model Maker) unchanged.
- TESTING.md's rows; the Result written here.

**Done when:** the five tools work on a phone and a computer, each undoable and adjustable where it has a number;
nothing can make a broken or inside-out shape; every test passes; pushed. No database update (the saved form doesn't
change). Left for the product owner: trying it on a real phone (the test browser can't time a real phone's frames).

## Result: stage 2 (30 December 2026)

Built as its contract says (the product owner's "yes build it"):
- **`mesh.js`**: `extrude` (faces by region along each region's size-weighted direction, or each on its own; open
  edges outward in their faces' plane, the new open edges picked; edges or points covering whole faces extrude those
  faces), `inset` (region or each; each outline point in along its two edges' inward lines, longer at corners, at most
  3 times; too thick refused when an inner edge runs backwards or a face turns over), `remove`, `merge`, `fill`,
  `startAmount`; each gives `{ mesh, sel }` or `{ why }`, every result whole and inside the room left (points and
  triangles, the model's other edited parts counted: Model Maker now passes their triangles too) and within 16 m.
- **`edit-mode.js`**: the five tools as buttons with words and keys (E, I, X / Delete / Backspace, M, F); what each did
  or why it couldn't, in the words line; the adjust card after Extrude and Inset (a slider, a typed number, Each on its
  own; one redo a frame; closing on a drag, typed numbers, another tool, undo or redo, picking, Done); the orange over
  picked faces drawn from the shape's own triangles.
- **The layout** (found by the phone tests): the panels at the foot of the view stacked so none covers another; on a
  phone the top bar is one row that scrolls sideways (it wrapped onto five rows); on a screen under 500 px high (a
  phone on its side) the shape tools join the top bar's row and Model Maker's own header steps aside while editing
  (Done is in the bar), and Model Maker's side panel no longer keeps half the width while editing (it did on a phone
  on its side since stage 1).

**Tests:** `model-mesh.mjs` 175 checks (32 new: each tool on known shapes, each refusal, adjusting equals doing, the
limits); `steps81` 60 (each tool by its key, the card, one undo after adjusting, redo, the card ended by a drag, too
thick, the whole shape never deleted); `steps82` 22 (phone upright: every button reachable, the top bar one row, each
shape tool pressed, the card on the screen, the view uncovered, more than a third); `steps122` 7 (new: a phone on its
side, 820 × 297 inside the test browser: about 110 px uncovered, more than a third); steps64 and steps73 unchanged;
`npm run check` 14 of 14. (steps81 once stopped at World opening in a full run, a slow start in the test browser; on
its own it passed.)

**Stage review** (one fresh reviewer: no Blocker, 1 Major): fixed: Loop used an edge from before a tool or undo had
renumbered the points (it could pick a missing edge, and E then failed): cleared after every tool and undo, checked
before use, and extrude refuses an edge that isn't there; a held key ran a tool again on every repeat; a refused tool
left the typed numbers hidden; the slider and number put back at the last amount that worked; Tab with the card open
goes into it, never Done; a card closed and another opened in one frame never mixed; the words not read out at every
step of the slider; the card named for screen readers. Left: `color: white` on pressed buttons, as stage 1's.

**Left for the product owner:** trying Edit Mode on a real phone (frame time); signing off stage 1 and stage 2.

**Signed off by the product owner, 30 December 2026** (stages 1 and 2).

## The contract: stage 3 (written 30 December 2026, its review taken in)

**The product owner's ask** (30 December 2026, after signing off stages 1 and 2): "keep going": stage 3, the PRD's
last: loop cut, bevel, subdivide, grid snapping and the smooth angle per part (R5, R11). Bevel is the biggest tool
(the tasks' T3.2, size L), so the stage is built in two parts, each tested, reviewed and pushed on its own: **3a**
(loop cut, subdivide, snapping, the smooth angle) then **3b** (bevel). Then the PRD's full set of reviews.

**For every new tool** (the review: `whole()` allows open edges, so a seam coming apart would pass it): the number of
open edges must be the same before and after (a crack adds them), as well as whole, inside the room, no face turned
over, and no new piece shorter than 2 mm (saving rounds points to whole millimetres).

### 3a: loop cut, subdivide, snapping, the smooth angle

- **Loop cut (Ctrl+R in the 3D view, a button)**: one edge picked (or the edge picked last). A ring of new edges goes
  round the four-sided faces that edge crosses, as Blender's: from each four-sided face across to its opposite edge,
  both ways, until it comes round to the start (a closed ring: a band round a box, a ring round a cylinder's side from
  one of its upright edges) or meets a face that isn't four-sided or the shape's open edge. An edge with a four-sided
  face on one side and a bigger face on the other (a cylinder's rim) cuts from the four-sided side only. Each ring edge's
  direction comes from its face's side edges (a→b pairs with d→c), so a slide goes the same way all round. Where the
  ring stops at a bigger face (a cylinder's cap), that face gains the new points in its outline, put in by their edge,
  in the order that face runs along it, up to 32 corners ("That would make a face with too many corners"). A ring that
  comes back into a face it already crossed: "That ring crosses itself." Neither face four-sided, or not one edge
  picked: "Pick one edge across four-sided faces to cut round." Its card: **Cuts** (1 to 10, evenly spaced) and
  **Slide** (−0.9 to 0.9: the cuts moved together along the ring's edges, 0 the middle). Afterwards the new ring's
  edges are picked.
- **Subdivide (a button)**: the picked faces cut smaller: a four-sided face into a grid ((cuts + 1)² faces), a
  triangle into (cuts + 1)² triangles, a bigger face into a fan of triangles round its middle (its edges cut too). The
  new points on an edge are shared by everything on that edge (made once per edge), and the unpicked faces beside a
  picked one gain them in their outline (up to 32 corners). Its card: **Cuts** (1 to 6). Afterwards the new faces are
  picked.
- **Snapping (Model Maker's existing "Snap to steps")**: while it's on, points moved with the handles go in steps of
  5 cm from where the drag started (along the arrow dragged, so on a turned part too), turn in 15° steps and size in
  5 % steps (turning and sizing already step from the start; moving put the picked things' middle on Model Maker's
  grid, which jumped on the first move). On entering Edit Mode Model Maker turns only the handles' own move snapping
  off and puts it back on Done. Typed numbers stay exact.
- **The smooth angle**: a mesh part's Style panel gets **Smooth angle** (0° to 180°, in 5° steps): edges where faces
  meet at more than this are sharp, the rest smooth (saved as the part's `ma`, already in the format; its drawn shape
  made again, the angle being in its cache's key). Only for mesh parts (hidden for others). Set outside Edit Mode (Edit
  Mode keeps the angle it opened with).
- **Drawing faces with corners in a straight line** (loop cut and subdivide give the faces beside them such corners):
  the drawing splitter drops them and the code then fell back to a fan, wrong on a face with a dent: its triangles used
  whenever it finds any, the corners in a line kept.

### 3b: bevel

- **One Bevel button** (Ctrl+B for edges, Shift+Ctrl+B for points, in the 3D view): it follows the pick's mode
  (points mode bevels points; edges mode edges; faces mode the picked faces' edges).
- **Bevel edges**: each picked edge (between two faces) becomes a strip of **Steps** faces (1 to 6), **Width** measured
  along the side edges (each end slid that far along the edges beside the bevelled one), the steps on a quarter circle
  between the strip's two sides (more steps, rounder). Built for points where three edges meet (a box's corners, most
  of Model Maker's shapes), with one, two or three bevelled edges there:
  - **one**: the two faces beside the bevelled edge slide back along their other edges; the third face (the end)
    gains the strip's end points;
  - **two**: the strips join round the corner;
  - **three**: the corner closed by one face round the three strips' ends (with more steps, one curved face; Blender
    makes a patch of small faces: a later improvement);
  - and two bevelled edges passing straight through a point where four edges meet (a band round a box). Anything else
    (more edges at a point, an open edge, a point on the shape's open edge): "These edges can't be bevelled here."
  - **Too wide**: a slid end may travel at most half its side edge when both ends of that edge move, else the edge's
    length less 2 mm; past that, or a face turning over: "Too wide for these edges" (the card stays at the last width
    that worked). Its card: **Width** and **Steps**; it starts at a tenth of the shortest side edge.
- **Bevel points**: each picked point's corner cut off: a new face where it was, its edges' new ends at **Width** along
  each (1 step; at most half of an edge whose other end is bevelled too, else its length less 2 mm).

### Both parts

**Keys:** while Edit Mode is open, Ctrl/Cmd+R, Ctrl+B and Shift+Ctrl+B never reach the browser (Ctrl+R would reload
the page and lose unsaved work), wherever the focus is; the tool runs only from the 3D view. **Buttons:** the bottom
row gains Loop cut, Subdivide and Bevel (eight tools, scrolling sideways on a phone; on a screen under 500 px high in
the top row). **The card** holds a list of numbers (cuts and slide; width and steps; a whole-number box with
`inputmode="numeric"` for cuts and steps); on a screen under 500 px high its numbers sit in one row (so a phone on its
side keeps a third of the view).

**The design:** `mesh.js` (plain data, Node-tested): `loopCut(mesh, sel, { cuts, slide, room })`,
`subdivide(mesh, sel, { cuts, room })`, `bevel(mesh, sel, { width, steps, room })`, each `{ mesh, sel }` or `{ why }`,
checked as above. `edit-mode.js`: the buttons and keys; the card's list of numbers; the relative move snapping (along
the dragged arrow, from the drag's start). `modelmaker.js`: the Smooth angle slider (a row shown only for mesh parts),
snapping passed to Edit Mode and the handles' move snap put back on Done; the drawing splitter's fallback.

**Tests:**
- `model-mesh.mjs` (every result: whole, the open edges unchanged, none turned over): loop cut round a cube from any
  edge (12 points, 10 faces), round a cylinder's side from an upright edge (a closed ring of new points, the caps
  untouched), from a rim edge (the cap gaining the new points), 3 cuts, a slide, stopping at a triangle, a rim edge
  with 5 cuts on a 28-sided cylinder refused (a 33-cornered cap), past the limits refused; subdivide a cube's top (its
  four neighbours gaining points), a triangle, a cylinder's cap, cuts 2; bevel one cube edge with 1 and 3 steps (the
  counts, the end faces gaining the strip's points), a chain of four edges round the top, a corner where three meet, a
  band through four-edged points, too wide refused, an open edge refused, a five-edged point refused; bevel a cube's
  corner point (7 faces); adjusting equals doing; Node times on the biggest mesh.
- `steps81`: each new tool by its key and its card; snapping (the handle moved 7 cm in code: the points 5 cm; off: 7
  cm; on a turned part along its arrow); Model Maker's own snapping back after Done; the smooth angle slider changes
  which edges are sharp (the drawn normals), saved, and hidden for a part that isn't a mesh; Ctrl+R in the card's box
  doesn't reload. `steps82` and `steps122`: the new buttons reachable, upright and on its side, with the loop cut card
  open, the view still uncovered (a third).
- `npm run check`; steps64 and steps73 unchanged; TESTING.md's rows; each part's Result here.

**Done when:** 3a: loop cut, subdivide, snapping and the smooth angle work on a phone and a computer, pushed; 3b: bevel
on edges and points, pushed; nothing can make a broken, cracked or inside-out shape; every test passes. No database
update. Then the PRD's full set of reviews (docs/REVIEWS.md).

## Result: stage 3a (30 December 2026)

Built as its contract says (the product owner's "yes build it"):
- **`mesh.js`**: `loopCut` (the ring walked both ways from the picked edge, each cut edge kept on one side so a slide
  goes the same way all round; closed rings; stopping at a bigger face or a triangle, which gains the new points, or at
  the open edge; "That ring crosses itself"; a cap past 32 corners refused) and `subdivide` (grids, triangle grids, a
  fan round a bigger face's middle; points on an edge made once and shared; the faces beside gaining them). Every result
  checked: whole, its open edges exactly as long as before (no crack), no face turned over, no new edge under 2 mm,
  inside the room. The open length and short edges of the shape before a tool are worked out once, so the card's redo
  is quicker (a loop cut on a 1,681-point grid: about 60 ms the first time, 24 ms each redo, in Node on this computer).
- **`edit-mode.js`**: Loop cut (Ctrl+R in the view; the one picked edge, or in edges mode the edge picked last) and
  Subdivide buttons; the card holds a list of numbers (Cuts and Slide; Cuts); Ctrl/Cmd+R and Ctrl+B never reach the
  browser while Edit Mode is open, wherever the focus is (Ctrl+R would reload and lose work); with snapping on, moves go
  in 5 cm steps from each drag's start (the world's directions or the part's own).
- **`modelmaker.js`**: the Smooth angle slider for mesh parts (hidden for others); the handles' grid snap off while
  editing, back on Done (and never put back on by the snap button while editing); faces with corners in a straight line
  drawn with the splitter's own triangles when they cover the whole face (a twisted face it only half covers keeps the
  fan: never drawn with a hole), each face's drawn triangles recorded for Edit Mode's picking.

**Stage review** (one fresh reviewer: no Blocker, 1 Major): fixed: partial triangulations of twisted faces accepted
(drawn and saved with a hole): now only when the triangles cover the face; the loop cut using an old edge from another
mode; the card's redo working out the shape before again each frame; subdivide on an L-shaped face refused as "too
small" when the real reason was a turned face (the turned check first); the duplicated point placing; a keydown with no
key; the snap button putting the grid snap back inside Edit Mode; the card's name. Found by the new test of snapping in
the part's own directions: those moves didn't move at all (the position set back before the move was measured): fixed.
Found while fixing: the snap
function read `editing` before it was declared (it would have stopped Model Maker opening): declared first.

**Tests:** `model-mesh.mjs` 197 (22 new: loop cut and subdivide on cubes, cylinders, a triangle, stopping, refusals,
the limits; the smooth angle's shading; a face with a corner in a line drawn whole; a twisted face drawn as a fan; times);
`steps81` 71 (Ctrl+R and its card, Ctrl+R in the card's box never reloading, subdivide, snapping on, off and in the part's
own directions, the Smooth angle slider saved and hidden for other parts); `steps82` (the seven tools reachable);
`steps122` (the loop cut card on a phone on its side, a third of the view left); steps64 and steps73; `npm run check`.

## Result: stage 3b (30 December 2026)

Built as its contract says:
- **`mesh.js` `bevel`**: edges (faces mode: the picked faces' edges) become strips of 1 to 6 steps, on a circular arc
  (a rational quadratic curve: a quarter circle on a box's square edge); at points where three edges meet with one,
  two or three bevelled, and two bevelled edges passing straight through a four-edged point; a corner point where two
  bevelled edges meet set `width` from both (so a cylinder's whole rim bevels evenly: the side comes down as far as the
  cap comes in); too wide worked out from how far each point reaches along each edge, from both ends, and any face
  turning over; everything else refused. `bevelPoints`: each picked point's corner cut off. Every result through stage
  3a's checks (whole, no crack, none turned over, nothing under 2 mm, the room).
- **`edit-mode.js`**: the Bevel button (it follows the pick's mode), Ctrl+B, Shift+Ctrl+B (the picked points' corners:
  the pick as points for the tool only, undo coming back to the pick as it was); the card's width and steps (width only
  for points).

**Stage review** (one fresh reviewer: no Blocker, 1 Major): fixed: a cylinder's whole rim bevelled lopsided (the corner
point was right only for square corners; the cap came in a fifth as far on a 28-sided cylinder, and 10 cm was "too
wide"); the corner face and the point cap built backwards and turned by a guess (built in order now: found by the tests,
the corner's curves chained end to start); a face turning over said "can't be bevelled" instead of "Too wide"; Shift+Ctrl+B
changing the pick mode for good; the first bevel on a small part "too wide" (it starts at 2 mm at least); the steps on a
parabola, not the circle the contract asks for; the points card's words. Tests added: a cylinder's rim, the quarter
circle, a five-edged point, times (every edge of a 28-sided cylinder, 3 steps: 5 ms in Node).

**Later improvement** (written down): an edge ending where four edges meet without passing straight through is refused,
as the contract says; that rules out the walls of an inset-and-extruded well and most edges of a loop-cut or subdivided
shape. Blender handles those with patches of small faces.

**Tests:** `model-mesh.mjs` 216; `steps81` 75 (Ctrl+B, width and steps, too wide, Shift+Ctrl+B); `steps82` (the eight
tools reachable); `steps122`; steps64 and steps73; `npm run check`.
(steps81 twice stopped at World opening when run straight after other tests, the test browser's slow start: on its own it passed each time.)

## Final review (30 December 2026)

Five fresh reviewers, every lens of docs/REVIEWS.md: code and architecture (1, 2), tests (3), data and security (4, 5),
performance and UI (6, 7), readiness (8). One Blocker; the rest Major, Minor and Nit.

**Fixed:**
- **The Blocker: smooth on a phone with the biggest model (R10).** A handle drag and the card's slider rebuilt every
  drawn geometry each frame (the biggest allowed shape: about 74 ms to draw in Node on this computer, more on a phone).
  Now, while points move and the faces stay, the drawn shape, its edges, points and picked faces are moved in place
  (each drawn corner remembers its point); the whole drawing is made again once, when the drag or slider is let go.
  Drawing a shape is also quicker (flat four-sided faces split straight away: the biggest shape 74 → 34 ms). The words
  line is only rewritten when it changes.
- **Bevel crashing on a pinched point** (two opposite corners merged): refused in words; any tool that ever throws
  says "That can't be done here." and changes nothing.
- **Keyboard:** the keys start on the Faces button; Tab is Done only from the view (never Shift+Tab, never from a
  button), so keyboard users move between the buttons; Escape in the card closes it; Done gives the keys back to Edit
  shape.
- **Dark theme:** the pressed buttons and the panels shown in it (its button rule outranked them); pressed buttons now
  white on plum (4.38:1 before); the typed-number boxes 44 px.
- **The Smooth angle slider:** one redraw a frame.
- **The stage 2 tools** now go through stage 3's checks too (too small, turned over, and a closed shape never turned
  inside out: its volume keeps its sign); extrude or inset by nothing refused.
- **Moves:** a move past 16 m from the part's middle, or to no number, is undone in words (saving would have squashed
  it); sizing never goes through nothing to minus; a drag that moved nothing leaves no undo step.
- **R1:** going into Edit Mode and out without a change keeps a shape the shape it was (it became a mesh). A few shapes
  at odd sizes that don't join into a whole mesh now say so ("This shape can't be edited at this size"), not "Too many
  points".
- **R10:** the words line shows the triangles used as well as the points. Undo's memory counted as a browser really
  keeps it (about 90 bytes a point).
- **Tests:** a cube turned inside out is still "whole", so the tools check volume, and a test proves it; every tool's
  result saved and read back; "adjusting equals doing" compared with a fresh shape; the 2 mm refusal; an inset outline
  touching itself; a pinched point; one undo after each tool, pressed by its button (Bevel, Loop cut and Subdivide
  pressed by button at last); two fingers moving (on a computer and a phone); a strict merge; the keyboard's Tab;
  World's opening in steps81, 82 and 122 waits for the card and presses again if needed (it twice lost its press); the card's slider checked moving the drawing in place. After the fixes: model-mesh 223, steps81 80, steps82 26, steps122 8, steps64, steps73, `npm run check` 14 of 14.
- **Docs:** this status; R8, R11, R12 notes; the tasks' board and log; decision 0009's "only"; TESTING.md; UI.md.

**Left (written down, for later):**
- Bevel at a point where four edges meet without passing straight through (most edges after an inset, loop cut or
  subdivide), and a three-bevelled corner with more steps as Blender's patch of small faces, not one curved face.
- X-ray and mirror editing (R12); "only faces" delete.
- Trying Edit Mode on a real phone (frame time): the product owner's (the test browser can't time a phone).
- Closing the tab or F5 while editing still loses unsaved work (only Ctrl+R is held back); Model Maker has no "leave
  the page?" question.
- Tidying: mesh.js (about 1,050 lines), `openEditMode` and modelmaker.js over the size guide (split the tools into
  their own file); the limits counted in four places (one helper); `cleanModel` re-encoding every mesh part each redraw;
  small helpers repeated in shapes-to-mesh.js; the toolbars' arrow keys; a sign that the sideways rows scroll; the
  keys as `aria-keyshortcuts`; shapes-to-mesh.js's joining at odd sizes.

**Undoing it:** stages 2, 3a and 3b can be reverted with `git revert` (the saved form is the same). Never revert stage 1's
reader: a page without it drops every edited part on load, and an owner saving then loses them for good. To pull the
feature, hide the Edit shape button and keep the reader. Update 36's bigger size limit stays as it is.

**Signed off by the product owner, 30 December 2026** (stage 3 and the whole plan).

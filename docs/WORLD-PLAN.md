# Sunrise World: the plan

Status: **plan for approval. Nothing is built yet.** Written December 2026
from the "Sunrise World: Master Feature Development Prompt". This document
is the long-term memory for World: every session that works on it should
read it first and update its checklist (section 16) at the end.

The visual concept (a mockup, not the real 3D engine):
[world-concept.html](world-concept.html). Open it in a browser.

Related: [PROPOSAL.md](PROPOSAL.md) (the bigger direction),
[MAKER-PLAN.md](MAKER-PLAN.md) (Maker, which World reuses a lot).

---

## 0. The honest summary first

- **This is bigger than everything in Sunrise so far put together.** A 3D
  engine, a world builder, avatars with clothes, a 3D modelling tool, an
  economy, quests and multiplayer are each a project on their own. It is
  possible, in phases, but it will take many sessions, and some parts need
  things code alone can't produce (see the next point).
- **The art is the hardest part, not the code.** The brief asks for
  "Heartopia-level" stylised models with textures. I can write code that
  generates good-looking simple objects, but I can't hand-model a library
  of hundreds of professional characters, clothes and furniture. The
  realistic way to get that quality is **free, properly licensed (CC0)
  low-poly asset packs** made by professional artists, unified with one
  Sunrise palette and lighting (section 6). Clothing that works with
  animations needs a character made for it from the start.
- **Coins must only come from things the server can check.** Sunrise
  already works this way for points and levels. Some things (drawing
  lessons, Maker lessons) are only remembered on the device today, so they
  can't pay coins until that changes.
- **Visiting worlds with avatars is social media territory** for the
  under-16 rules (PROPOSAL.md section 10). Friends-only first; no public
  world browser until moderation and the legal advice are sorted.

## 1. What Sunrise is today (confirmed by reading the code)

| Area | What's there | Where |
|---|---|---|
| App shape | One page (`hello.html`), ~95 plain JavaScript files loaded in order (no build step, no framework), ~41,000 lines of JS, ~14,000 of CSS | `js/`, `css/` |
| Hosting | Cloudflare Pages (static files, free); Supabase free plan for accounts, database, files, live channels | `tools/build-site.sh`, `docs/SETUP-ONLINE.md` |
| Database | ~50 tables, ~180 database functions, row-level security on all of them, 29 updates | `supabase/setup.sql`, `supabase/updates/` |
| Files | Supabase Storage buckets (chat files, drawing files); a 200 MB space limit per person | update 12, update 13 |
| Live | Supabase Realtime: private channels per drawing (`Server.joinDrawing`: presence + broadcast), per game (`Server.joinGame`) | `js/online/server.js`, `live.js`, `games.js` |
| Drawing | Full editor: layers, items, animation frames, export, drawing together live, versions | `js/editor/` |
| Maker | 2D game maker: scenes, things, **blocks (When → Do) saved as data**, an engine in a **sandboxed iframe**, sharing with friends, remix, take-turns co-building | `js/maker/` |
| Rewards | Points and levels worked out **on the server** from server data (`update_my_level`); badges (`badges` table); rewards unlocked by badges/levels (`unlocks.js`) | update 23, `fun.js`, `unlocks.js` |
| Social | Friends, blocks, reports, safety blocks, word filter, Family view, profiles, chats, calls | many |
| Tests | Headless Edge test pages with pretend servers (`fake.js`, `fake2.js`), a database test harness (PGlite) | `tests/`, `docs/TESTING.md` |
| 3D | **None.** No 3D library, no 3D assets | |

**Assumptions** (not confirmed, to check before building): the target
phones are mid-range (2020 or newer) and support WebGL 2; the free
Supabase plan stays for now (it limits file storage to 1 GB in total).

## 2. What World can reuse

| World needs | Sunrise already has |
|---|---|
| Who you are, friends, blocks | accounts, `friend_ids()`, `are_friends()`, `is_blocked_between()` |
| Saving things you make, sharing, limits | the `drawings` table with a **kind** (update 27): a world and a custom model can be new kinds, getting sharing, the 20-limit, Recently deleted style rules, the space meter |
| Behaviours with no code | **Maker's blocks** (`blocks.js`, the block editor and their data format): the same "When → Do" blocks drive world objects (chest opens, portal teleports) |
| Running other people's content safely | Maker's sandboxed player; and the rule "data, never code" |
| Arcade machines | Maker games (own and friends' shared ones) run in the Maker player, inside the world |
| Paintings, posters | drawings and their pictures (files), stickers, photos |
| Trophies | badges |
| Coins from real activity | the pattern of `update_my_level` (server counts what you did) |
| Visiting together | Realtime channels (presence + broadcast) like `joinDrawing` / `joinGame` |
| Co-building | Maker's take-turns + careful saving (`together.js`) |
| Reports, filter, Family view | all of it |

## 3. Technology choice

| Option | For | Against | Verdict |
|---|---|---|---|
| **Three.js** | The most used web 3D library; small (about 170 KB zipped core); huge community; glTF loader, instancing, shadows; works with plain scripts | You build more yourself (no built-in physics or editor) | **Chosen** |
| Babylon.js | Very complete (physics, GUI, inspector) | About 4× bigger; heavier for phones; another style of code | Not now |
| React Three Fiber | Nice for React apps | Sunrise has no React or build step: it would mean a rewrite | No |
| WebGPU | The future | Not on enough phones yet | Later, through Three.js |
| A physics engine (Rapier, cannon-es) | Real physics | Big (Rapier is WebAssembly), not needed for walking on a grid | Not at first: simple collisions of our own, like Maker's engine |

How it fits Sunrise without a build step:

- Three.js (and its glTF loader) are **vendored** into `js/vendor/three/` (no CDN: it must work offline and on the school network), and loaded **only when World opens** with `import()` from a normal script, so nothing gets slower for people who never open World.
- Models are **glTF/GLB** (the standard), served as static files from Cloudflare (free, fast, cached by the offline helper).

## 4. Architecture

```
js/world/
  world.js        the World app: screens, modes, menus (Sunrise's normal UI)
  engine3d.js     Three.js scene: renderer, camera, light, sky, quality levels
  terrain.js      the ground: a grid of tiles, heights, paint (grass, sand, path, water)
  builder.js      Build mode: place, move, turn, delete, undo, the asset tray
  avatar.js       the avatar: loading, clothes, animations, walking, collisions
  controls.js     keyboard, mouse, touch joystick, camera
  assets.js       the asset registry (what exists, its file, price, size, licence)
  modelmaker.js   Model Maker: parts, templates, materials (phase 5)
  quests.js       quests and coins (the client side: shows progress; the server decides)
  visit.js        visiting friends' worlds, multiplayer (phase 8)
assets/world/     official models (.glb), textures, thumbnails, licences
```

- **The world is a grid of tiles** (like the best-known cosy building games): easy for children, compact to save, and fast. Objects snap to tiles and turn in quarter turns; "free placement" is an option for older users.
- **Chunks of 16 × 16 tiles.** A starter island is 3 × 3 chunks. A world loads the chunks near you, so big worlds stay fast.
- **Everything placed is data** (asset id, tile, height, turn, colour, links to Sunrise content). Never code.
- **Behaviours** use Maker's blocks and a world version of Maker's engine (same data, same safety: no user code ever runs).

## 5. Database and files

New tables (a sketch, refined in each phase):

| Table | What | Notes |
|---|---|---|
| `worlds` | id, owner, name, theme, privacy, settings, version | uses the kind idea: a world can also be a `drawings` row of kind `world` if that's simpler; decided in phase 1 |
| `world_chunks` | world, cx, cz, tiles (compact), objects (jsonb), version | loaded a few at a time; each capped in size |
| `world_members` | world, user, role (visit, build) | friends only; enforced by row-level security |
| `avatars` | user, body, colours, face, outfit (item ids) | one per person |
| `shop_items` | id, kind (furniture, clothing…), price, collection, active | **prices live on the server**, set by SQL, not in the app |
| `inventory` | user, item, count, got_at | only the server adds to it |
| `coin_ledger` | id, user, amount (+/-), reason, ref, at | **append-only**; the balance is the sum (cached in `coin_balances` and checked) |
| `quests` | id, kind, goal (what the server counts), reward, from/to | set by SQL; a quest = a check the server can run |
| `quest_claims` | user, quest, period | **unique** per period: no double rewards |
| `custom_models` | id, owner, name, parts (jsonb), thumbnail | small (parts are numbers, not meshes); capped (e.g. 200 parts) |
| `saved_outfits` | user, name, items | |

How money stays honest:

- `claim_quest(quest)` runs the quest's check on the server (for example "has a drawing"), and adds coins **once** (the unique claim row).
- `buy_item(item)` reads the price from `shop_items`, checks the balance, writes the ledger row and the inventory row **in one transaction**; the balance can't go below 0 (a check), and nobody can insert into the ledger directly.
- The app only ever *shows* coins; it can't create them.

Files: official models are **static files in the site** (no storage cost);
custom models are data in the database (small); textures from drawings
use the existing drawing files (referenced by id, not copied).

## 6. How the models will look good

The brief's benchmark is a cosy, detailed, textured low-poly style. Three
routes, in order of how much they'll be used:

1. **CC0 asset packs by professional artists** (to verify each licence when downloading): for example Kenney (furniture, nature, buildings), Quaternius (characters with animations, nature, houses) and KayKit by Kay Lousberg (furniture, characters with modular parts). CC0 means free to use, change and ship, with no attribution required (we'll credit them anyway in the registry and an About page).
2. **The Sunrise look on top**: one palette, one toon-ish material, soft shadows, a warm sun and sky, subtle outlines, and generated textures (wood grain, fabric patterns, stitching) drawn in code into small texture atlases. This is what makes mixed packs feel like one world, and like Sunrise.
3. **Procedural and template models** made in code (and by the Model Maker): good for simple shapes (signs, frames, shelves, fences, paintings).

Rules (the brief's): no plain primitives as final official items (placeholders are allowed but marked `placeholder: true` in the registry and never sold); every official item has a thumbnail, a licence line and a collision box.

The avatar and clothes: clothes that move with the body need a **modular character** (one skeleton, clothes made for it). The plan is to build the avatar from one CC0 modular pack so its clothes fit; anything else (hats, glasses, backpacks) attaches to a bone. If no pack has enough clothes, a 3D artist would be needed for more (a cost to decide later).

## 7. Performance

Budgets (to measure on a real mid-range phone and a school laptop):

| | Phone (Low/Medium) | Computer (High/Ultra) |
|---|---|---|
| Frame rate | 30 fps | 60 fps |
| Triangles on screen | 100,000 | 500,000 |
| Draw calls | 150 | 600 |
| Textures | 1024 px atlases, compressed (KTX2) | 2048 px |
| Shadows | one soft blob per thing | real shadows |
| First load of World | under 3 MB | |

How: instanced meshes (100 trees = 1 draw call), texture atlases, LOD for
distant things, chunk loading, merging static objects in a chunk, pausing
when the tab is hidden, and Low / Medium / High / Ultra settings (Low
looks the same style, just simpler).

## 8. Safety and moderation

- **Private by default.** Visiting: friends only (and a list you choose). No public world browser in this plan until moderation and the age rules are sorted.
- **Visitors can't change your world** unless you give them "build" (enforced by the database, not the app).
- **No user code**, ever: objects use blocks (data); custom models are numbers (parts), not uploaded files at first; when uploads come, only checked glTF (size, triangles, textures) with no scripts.
- **Words** (signs, names, dialogue) go through the rude-word filter.
- **Chat in worlds** = the existing chat (friends), not a new open chat.
- **Report a world** (and a custom model), block, and Family view controls (a parent can turn visits off).
- **Coins**: earned only; no real money, no loot boxes, no random rewards, no daily-login pressure.

## 9. The experience (see world-concept.html)

- **World** opens from the menu (a new place, or inside Dashboard; decided in phase 1). Your island fills the screen; Sunrise's look around it.
- **Top**: world name, coins, quests (a small badge with what's left).
- **Bottom centre**: the mode switcher: **Play** (walk as your avatar), **Build**, **Map**, **Avatar**, **Shop**. Model Maker opens from Build.
- **Play**: a joystick on phones (left), Jump/Interact (right); "Sit", "Open", "Play" appear near things you can use.
- **Build**: an asset tray along the bottom (categories, search, favourites, "owned" and "free"), a little bar on the picked thing (move, turn, copy, delete), undo/redo.
- **Shop**: a panel with a big turning 3D preview, the price, Buy (asks first), "Owned".
- **Avatar Studio**: the avatar turning in the middle, choices around it; the Wardrobe and saved outfits.
- **Map**: the island from above with named places and markers; tap one to go there.

## 10. The phases

The brief's phases, reordered: **coins and quests come after building**
(there must be something worth buying first), and **the avatar comes
before building** only in its simple form (walking is what makes it feel
like a world).

| Phase | What | Done when (acceptance) |
|---|---|---|
| **0. Groundwork** | Choose and vendor Three.js; pick and check the CC0 packs; the asset registry; the art direction (palette, materials, lighting) with a test scene | A test scene with 20 official items looks like the concept on a phone at 30 fps; every item has a licence line |
| **1. Your island** | `worlds` + `world_chunks`; the World screen; a starter island (grass, sand, water, trees, a house shell); camera (orbit on computer, pinch/drag on phones); autosave; quality levels | Open World on a phone and a computer; it's yours, saved, the same on both; it loads fast; Low/High look the same style |
| **2. Avatar and walking** | A modular avatar (free body, face, colours, 6 free outfits), walking, running, jumping, collisions with the ground and things, joystick and keys, sitting on chairs | Walk around your island on a phone with the joystick; can't walk through walls or into the sea; sit on a chair |
| **3. Building** | Build mode: the tray, place/move/turn/copy/delete, grid + free placement, undo/redo, ground paint, paths, simple terrain height, walls/floors/roofs from kits, the map with named places | Build a small garden and a room in 5 minutes as a 10-year-old would; everything saved; undo works |
| **4. Coins, quests, shop, wardrobe** | Server coins (ledger, claim, buy), 15 starter quests (only server-checkable things), the shop (furniture, clothes), inventory, wardrobe, saved outfits | Claim a quest twice: one reward. Buy with too few coins: refused by the server. Change the app's coin number: nothing changes |
| **5. Sunrise things inside** | Drawings as paintings and posters, stickers as signs, badges as trophies, Maker games in arcade machines, animations on TVs, photos in frames | Hang your drawing on your wall; play your Maker game in an arcade machine; deleted drawings show a blank frame |
| **6. Model Maker** | Parts (box, ball, cylinder, cone…), move/turn/size, colours, materials, mirror, templates (chair, table, lamp, sign), drawings as textures, extruding a drawn shape | Make a chair from the template and change it, place it, sit on it |
| **7. Living objects and adventures** | Behaviours with Maker's blocks (doors, chests, lamps, portals), characters with dialogue, simple quests of your own (no official coins) | A treasure hunt: a chest that opens when you've talked to the king |
| **8. Visiting and together** | Visit a friend's world (on your own first), then together (live avatars, up to 8), gestures; co-building (take turns, like Maker) | Two friends walk around one world and see each other move; a visitor can't change anything |
| **9. Bigger** | More land, themes, weather and seasons, day/night, pets, vehicles, optional simulations, more optimisation | Each feature with its own acceptance |

## 11. Phase 1 in detail

1. Vendor Three.js (one version, pinned) and its glTF loader into `js/vendor/three/`; a tiny loader that `import()`s it when World opens; check it works offline and in the build check.
2. `assets.js` and `assets/world/registry.json`: id, name, category, file, thumbnail, size, collision box, licence, author, price, free, placeholder.
3. The art direction test: palette, sun/sky, soft shadows, the toon material, generated wood/fabric/stone textures; 20 items from the chosen packs; screenshots on Low and High.
4. Database update: `worlds`, `world_chunks` (owner-only to start), with limits (chunks per world, bytes per chunk).
5. The World screen (its own screen, like Maker's editor): the island, the camera, the top bar (name, coins placeholder hidden until phase 4), the mode switcher (Play/Build show "coming in phase 2/3" only as a plan in the docs, **not** as dead buttons in the app).
6. Saving and loading: autosave, careful saving (Maker's `saveGame` pattern), recovery if it fails.
7. Tests: the world saves and loads; another person can't read it; the screen works at phone, tablet, computer and sideways sizes; Low quality on a slow device.

## 12. The biggest risks

| Risk | Why | What we do |
|---|---|---|
| Art quality | Code can't hand-make hundreds of polished models | CC0 packs + Sunrise styling; an artist later if needed (cost) |
| Clothes on avatars | Needs one modular rig | Choose the avatar pack for its clothes first |
| Phones | 3D is heavy | budgets, instancing, Low quality, test on a real phone every phase |
| Size of the project | Many sessions | phases, this document, tests each phase |
| Storage and bandwidth | Free plan: 1 GB files | official models as site files; custom models as small data |
| Safety and the law | Avatars + visits = social | friends-only, no public browser, legal advice (PROPOSAL.md section 10) |
| Coins becoming addictive | Rewards can turn into pressure | earned for creating and learning, no daily-login rewards, no streak loss |
| Three.js changes | It updates often | pin one version; upgrade on purpose |

## 13. Confirmed vs assumed

- **Confirmed** (read in the code): everything in sections 1 and 2; that there's no 3D library; that points/levels are server-calculated; that lesson progress is kept only on the device (`sunrise-maker-lessons` in localStorage; drawing lessons the same way).
- **Assumed** (to check): the CC0 packs' exact licences and content (checked when downloading, in phase 0); phone performance (measured in phase 0/1); that Supabase Realtime is enough for 8 avatars (measured in phase 8).

## 14. Questions for the product owner

**Answers (December 2026):**

- 2: **Yes, a grid** for building (free placement as an option).
- 3: **Yes, coins only from things the server can check** (lesson progress moves to the server so lessons can count).
- 4: World lives **inside the Dashboard** (no new menu button).
- 5: The product owner left it to the plan: **World next** (it reuses Maker, and its early phases don't depend on the rest of PROPOSAL.md).
- 1: **A: free ready-made CC0 models, styled the Sunrise way** (with models made in code for simple things; a paid artist only maybe, later).

The questions as they were asked:

1. Is **Three.js + CC0 asset packs, styled the Sunrise way** the right approach for the art, knowing a paid 3D artist may be needed later for more clothes and special items?
2. **A grid** for building (with free placement as an option): OK?
3. **Coins only from things the server can check** (and moving lesson progress to the server so lessons can count): OK?
4. Where does World live: **its own menu button** (the menu has 5 already), or **inside the Dashboard**?
5. Priority: World next, or the other things in PROPOSAL.md (Boards, Practice…) first?

## 15. How a session continues this work

1. Read this document (and MAKER-PLAN.md for the blocks and safety patterns).
2. Pick the next unticked item in section 16.
3. Build it with tests, screenshots on phone and computer, and the docs updated.
4. Tick it here, with the date.

## 16. Checklist

- [x] Plan approved (section 14 answered, December 2026)
- [x] Phase 0 (December 2026): Three.js vendored · packs chosen and licences recorded · registry · art direction test scene (see section 17)
- [x] Phase 1 (December 2026): worlds + chunks tables (update 30) · World screen (Dashboard → My World) · starter island with a cottage made in code · camera · saving · quality levels · tests (see section 18)
- [x] Phase 2 (December 2026): avatar · walking · collisions · joystick · sitting · free outfits (see section 19)
- [x] Phase 3 (December 2026): Build mode · tray · place/move/turn/copy/delete · undo · paint · paths · height · kits · map (see section 20)
- [x] Phase 4 (January 2027): coins (ledger, claim, buy) · quests · shop · inventory · wardrobe · outfits (see section 21)
- [x] Phase 5 (January 2027): paintings · signs · trophies · arcade (Maker) · TVs · photo frames (see section 22)
- [x] Phase 6 (January 2027): Model Maker · templates · materials · drawing textures · extrude (see section 23)
- [x] Phase 7 (January 2027): behaviours (Maker blocks) · characters · dialogue · own adventures (see section 24)
- [x] Phase 8 (January 2027): visiting · live together · gestures · co-building (see section 25; reports: the app's existing ones for now)
- [x] Phase 9 (January 2027): bigger worlds · themes · weather · day/night · pets · vehicles · optimisation (see section 26; simulations: later)

## 17. Phase 0: what was done, and what it found (December 2026)

**Done:**

- **Three.js 0.187.0** (MIT) in `js/vendor/three/`: `three.module.js` + `three.core.js`, and the glTF loader, orbit controls and their two helpers, changed only so they load from this folder (`from './three.module.js'` instead of `from 'three'`). About 2.2 MB as files (the site sends them compressed, about 450 KB), loaded only when World opens. `LICENSE.txt` beside them.
- **Official models: KayKit by Kay Lousberg, CC0** (licence files read and copied beside the models):
  - `assets/world/kaykit-furniture/`: Furniture Bits 1.0, 52 models (sofas, beds, chairs, tables, shelves, lamps, rugs, frames, cacti, pillows, books).
  - `assets/world/kaykit-city/`: City Builder Bits 1.0, 40 models (8 buildings, roads, street lights, benches, bushes, cars, bins).
  - Each set shares one colour picture (a 1024 px gradient atlas). Checked: the models only point to their own files.
  - Downloaded but **not** added yet: KayKit Adventurers (characters with animations: for phase 2).
- **The registry** `assets/world/registry.json`: 94 items, each with its category, file, pack, author and licence (prices come from the server in phase 4).
- **The look**, `js/world/engine3d.js`: sky dome (blue to peach), warm low sun with soft shadows, sky-and-ground light, fog, moving low-poly water, tile ground with sides and colour variation, Low/Medium/High quality levels.
- **Nature made in code**, `js/world/nature.js`: round trees (with fruit), pines, rocks, flowers, grass, a wooden dock with a wood texture drawn in code; all instanced (many copies drawn as one).
- **Loading models**, `js/world/assets.js`: loads each model once and copies it; **one shared material per set** (see below).
- **The test scene**, `tests/pages/world-art.html` (open it through a local web server: `python -m http.server`, then `/tests/pages/world-art.html`, `?q=low` for Low): an island with 23 official things and the nature.

**Measured** (one 1280 × 800 picture, in a test browser drawing without a graphics card, so no real frame rate):

| | Draw calls | Triangles | Textures |
|---|---|---|---|
| High (real shadows) | 90 | 39,000 | |
| Low | 47 | 13,000 | 4 |

Both are well inside the phone budget (150 calls, 100,000 triangles). **Still to measure: the frame rate on a real mid-range phone and a school laptop** (open the test page on them).

**Found:**

1. **Each model came with its own copy of its set's colour picture** (23 things = 20+ copies of the same texture): slow to load, and wasteful on phones. Fixed: the file cache is on, and every model in a set shares one material, so one texture per set.
2. **KayKit's buildings are modern town buildings** (brick, flat roofs): not cosy. The starter house should be a **cottage**: either made in code (route 3) or from another CC0 set with houses. To decide in phase 1.
3. **Kenney's nature set** (CC0) can't be downloaded automatically (his site asks a person to click through). Nature is made in code instead, and looks right. The product owner can download it in a browser later if wanted.
4. **High and Low look like the same world** (Low drops real shadows and some little things), as the plan wanted.
5. Not yet in the site build (`tools/build-site.sh` copies `css`, `js`, `icons`): `assets/` must be added when World appears in the app (phase 1).

## 18. Phase 1: what was done (December 2026)

- **Database: update 30** (`supabase/updates/update-30-world.sql`): `worlds` (name, theme, settings; up to 5 each; the name goes through the word filter) and `world_chunks` (16 × 16 tiles each, up to 64 a world, about 64 KB each). Only the owner can see or change them (`can_edit_world`: visiting and building together will widen it later). Every change gets a new time (`world_touch`), for careful saving.
- **A world's data** (a chunk): `{ v: 1, tiles: 256 letters (. sea, s sand, g grass, p path; row by row), objects: [{ a: asset id, x, z (tiles in the chunk), r: turn, w: width in tiles }] }`. Asset ids: the registry's (`city.bench`, `furniture.chair_A_wood`…), and made in code: `sunrise.cottage`, `sunrise.dock`, `nature.tree`, `nature.pine`, `nature.rock`. Grass tufts and flowers aren't saved: they're worked out from the tiles.
- **The World screen** (`js/world/world.js`, `css/world.css`, `#worldApp`): the Dashboard's **My World** card opens it, full screen with no menu; the island fills it, with a back button, the world's name (tap to rename), ⋮ (Picture quality: Low/Medium/High, kept on this device; Who made the models) and a hint (drag to look around, pinch or scroll to zoom). Where you were looking is kept on this device. Devices without 3D (no WebGL 2) get a clear message.
- **The starter island**: made the first time you open World and saved straight away (4 chunks, 32 × 32 tiles): a round island with sand and grass, a path from the cottage to a wooden dock, a **cottage made in code** (`js/world/cottage.js`: stone base, plaster walls, a tiled roof, chimney, door, windows with shutters and flower boxes, a lantern), a table and chairs, a bench, street lights, bushes, 13 trees, 8 pines, 9 rocks.
- **The 3D part** (`js/world/view.js`) is loaded with `import()` only when World opens; it builds the ground, nature (instanced), the cottage and the official models from the chunks.
- **Speed**: the cottage's many little pieces are merged by material (`mergeByMaterial`), and identical materials are shared: the island is drawn within the phone budget (150 draw calls) even on High.
- **Tests**: `steps59` (opening World from the Dashboard, the starter island saved once, the 3D view and its budget, renaming, Low quality, coming back to the same island, no 3D); the database: 9 more checks (only you can see or change your world, the limits, the name filter, new times). The test browsers now draw 3D in software (`--use-angle=swiftshader --enable-unsafe-swiftshader`), and the tests and the site build copy `assets/`.
- **Not yet** (next phases): walking as your avatar (phase 2), building (phase 3). There are no Play or Build buttons yet, on purpose (no buttons that don't work).

## 19. Phase 2: what was done (December 2026)

- **The people**: KayKit Adventurers 1.0 (Kay Lousberg, CC0), in `assets/world/kaykit-characters/` with its LICENSE.txt and in the registry's packs. The downloaded files were 3.5 MB each (76 moves, weapons), so Sunrise keeps **slim copies**: each person (about 250 KB) without the swords, shields, crossbows and moves, and one shared `moves.glb` (376 KB) with only the 12 moves World uses (all five share one skeleton): Idle, Walking_A, Running_A, Jump_Start/Idle/Land, Sit_Chair_Down/Idle/StandUp, Sit_Floor_Down/Idle/StandUp. Moves that never move a bone were taken out, and identical timings are shared. A player loads one person and the moves.
- **Your look** (`js/world/avatar.js`, the person button at the top): Explorer, Hooded explorer, Wizard, Knight, Viking; hat on or off (if they have one); cape on or off; the cape's colour (as it comes, or 6 Sunrise colours). It changes straight away, behind the dialog, and is saved with your island (`worlds.settings.avatar`, `{ c, hat, cape, colour }`; no new database update: `settings` was already the owner's to change). Free for everyone; the wardrobe and bought outfits are phase 4.
- **Walking** (`js/world/walk.js`): arrow keys or WASD (Shift: walk), Space: jump, E: sit; on touch screens a stick (bottom left: how far you push is how fast) and **Jump** and **Sit** buttons (bottom right, on every screen). Walking, running, jumping and landing each have their move; you turn smoothly to where you're going. The camera follows you (drag to look around you, pinch or scroll to zoom; no panning).
- **Bumping into things, without a physics engine** (the island is flat tiles): the sea stops you (at your middle and all round your edge), the dock doesn't (you can walk out to its end); every thing has a footprint from `view.js` (`bumps`: a turned box for models and the cottage's walls, a circle for trunks and rocks) and a height: you can't walk through it, but you slide along it, and you can jump onto something low (a rock, a table) and stand on it. If you're ever inside something (an old saved spot), you can always walk out.
- **Sitting**: chairs, stools, sofas, armchairs and the bench have a `sit` in the registry (how high the seat is, how far forward). Near one, **Sit** lights up ("Sit on the bench"); you slide onto it facing out, at the right height for your avatar (measured from the sitting move), and stand up where you were. Away from seats, Sit sits you on the ground. Moving, Jump or Sit again stands you up.
- **Where you were** (your spot and the camera) is kept on this device and used next time, and when the picture quality changes. If your avatar can't load, the island still shows (you can look around) with a message.
- **Tests**: `steps60` (55 checks: the start, the cottage and the sea stop you, the dock, jumping, sitting on the bench, a chair and the ground, the keys, typing your island's name doesn't walk you, the stick, your look and saving it, coming back where you were, a quality change, an avatar that can't load). The test's time goes on by hand (`worldWalk.tick`), so it's the same on a slow computer. `steps59` waits for your avatar. The test web server's queue is longer (many model files at once).
- **Still to check on a real phone**: frames per second with the avatar (the test browser draws in software). With you there, the island is still about 95 draw calls on High.

## 20. Phase 3: what was done (December 2026)

- **Build mode** (the hammer button at the top; it becomes **Play** to go back to walking): your avatar stands still, and a panel comes up at the bottom with three tools, Undo and Redo, and whether it's saved. The roofs go see-through while you build.
- **Things** (`js/world/build.js`): a tray with five kinds: **Nature** (tree, pine tree, bush, flowers, rock, hedge, cacti), **Build** (walls, a wall with a window, a doorway, roof slope, roof top, flat roof, stairs, fence, gate, the cottage, a dock), **Furniture** (KayKit furniture and lamps), **Decorations**, **Outdoors** (street lights, benches, cars…). The modern city buildings and roads aren't offered (`tray: false` in the registry). The models' names are made friendlier in the tray ("Chair A wood" → "Wood chair"). Each has a little picture, drawn once by a small 3D painter.
  - Pick one, then tap the ground: it goes there (again and again; tap it in the tray again to stop). With a mouse, a see-through copy follows the pointer first. Not on the sea (except the dock).
  - Tap a thing to pick it (a coral frame round it): drag it to move it; **Turn**, **Copy** (next to it), **Delete**, **Done**. Keys: R turn, Delete, Ctrl+Z / Ctrl+Y, Esc.
  - **Grid** (on): the middle of a tile, quarter turns; off (**Free**): anywhere, eighth turns. New things turn like the last one of their kind (fences keep going the same way).
- **Paint**: drag over the ground: grass, sand, path, **soil** (garden beds), **stone** (paving), **wood floor** (rooms), **water** (ponds, or more sea). Painting land on the sea makes the island bigger (inside its 4 chunks).
- **Height**: drag to raise (or lower) tiles a step (0.35; up to 4 steps). Things on them go up too. A step is too high to walk up: you jump, or put **Stairs** (two steps; walking up works because each step is low enough).
- **The building kit** (`js/world/kits.js`, made in code in the cottage's style): a wall stands on its tile's back edge, so turning it picks the side: four round a tile make a room. The doorway is wide enough to walk through. Roofs sit on top of the walls and turn see-through when you're under one (so you can still see yourself). Each piece is one tile.
- **Drawn in one go**: every thing of the same kind is one instanced draw (a hundred chairs cost about the same as one), so building stays within the phone budget.
- **Undo and Redo**: every change (placing, moving, turning, copying, deleting, a whole paint or height stroke) can be undone, up to 100 steps.
- **Saving**: a moment after each change, only the pieces (chunks) that changed are saved, each carefully (`saveChunk` with the time it was last saved): if another device changed that piece meanwhile, World says so and shows the newest island. It also saves when you leave, hide the app or change the picture quality. The chunk format got two optional things: `heights` (256 digits) and the new tile letters (d, k, f). No database update needed.
- **The map** (the map button): your island from above (tiles, things, you), and **named places**: tap a spot, **Name this place** (up to 20, 24 letters each), **Go here** (in Play: you go there; in Build: the camera looks there). Places are saved with your island (`worlds.settings.places`). (Only you see them now; when friends can visit, in phase 8, the names should go through the word filter.)
- **Fixed on the way**: some tile sides were drawn facing inwards, so thin blue gaps showed along the path and steps (now both sides are drawn).
- **Tests**: `steps61` (62 checks: everything above, walls stop you, the doorway doesn't, the step and the stairs, roofs, the map, coming back to it all, another device's change). It runs on Low quality (the test computer draws 3D without a graphics card). Note for tests: `fake.js` answers `askText` with the browser's `prompt()`, which waits forever in a headless browser, so a test must set `window.prompt` first.
- **Later**: putting things on top of others (a lamp on a table), bigger islands (more chunks), sizes, colours.

## 21. Phase 4: what was done (January 2027)

- **Database: update 31** (`supabase/updates/update-31-coins.sql`):
  - `coin_ledger`: every coin in (+, a quest) or out (−, buying). You can read only your own; **nobody can write it directly** (no insert, update or delete for anyone): only `claim_quest` and `buy_item` do. Your coins = the sum (`my_coins()`).
  - `quests` (set in SQL: 15) and `quest_claims` (one row per quest per period: `ever`, a day, or a week, so a reward can't be had twice). `quest_board()` works out your progress **on the server**, from real data: your island (made, named, 50 things, changed today), drawings (saved with a picture: made, drawn today, 3 this week), Maker games (made, shared), friends, messages, friends' games played. `claim_quest()` checks it again and pays once. Days and weeks start at midnight in `quest_zone()` (Sydney).
  - `shop_items` (set in SQL: 14 things for your island, 10 colours for your avatar; the app only shows the prices) and `inventory`. `buy_item()` reads the price, checks your coins (one purchase at a time per person) and writes the ledger and the inventory together. Buying a thing unlocks it: place as many as you like.
  - **It has to be yours**: a trigger on `world_chunks` and `worlds` refuses saving a shop thing or shop colour you haven't bought (only new ones: things placed before the shop existed stay).
  - Tests (PGlite): 33 more checks, including the plan's acceptance: claim twice → one reward; too few coins → refused by the server; nobody can write coins, prices, inventory or claims themselves.
- **The app** (`js/world/world.js`): the **coin button** under the top bar (your coins, and a dot with how many quests are ready). It opens the coins window: **Quests** (Today, This week, Once; a progress bar each; Get 20 when it's done; Got 20 after), **Shop** (for your island, with pictures; for your avatar; Buy asks first; Yours), **History** (coins in and out). The app's number is only a copy: changing it changes nothing (the server says no, and the app shows the real number again).
- **In Build**: shop things show a price and a lock until they're yours; tapping one opens the shop at it. Copy won't copy a shop thing that isn't yours (one placed before the shop existed). If the server ever refuses a save for that reason, World says so (Undo it, or buy it) instead of trying again and again.
- **Your look** (the wardrobe): Hat colour (new) and more cape colours, including a rainbow cape, from the shop (locked with a price; tap to buy). **Saved outfits**: save your look with a name (up to 10), wear it again with one tap (`worlds.settings.outfits`; checked by the same trigger).
- **Without update 31**: no coin button, and everything is free (World works as in phase 3).
- **Tests**: `steps62` (37 checks).
- **Later**: more quests and things (they're rows in SQL), a coin sound and a little celebration, quests about visiting friends (phase 8).

## 22. Phase 5: what was done (January 2027)

- **Build → Mine** (a new tray tab): eight things made in code (`js/world/linked.js`): a **painting** and a **poster** (they hang on a wall: put them on the tile in front of it, turned like the wall), an **easel**, a **photo frame** on a little table, a **sign**, a **trophy**, an **arcade machine** and a **TV**.
- Picking one asks **which**: one of your drawings (painting, poster, easel, photo frame, TV), your profile picture (photo frame), one of your stickers or some words (sign), a badge you've earned (trophy), one of your Maker games or a friend's shared game (arcade). Picked on the island, **Change** picks another (and Undo).
- **The island keeps only which one** (a `ref` on the object: `d:<drawing>`, `g:<your game>`, `f:<a friend's game>`, `s:<sticker>`, `w:<words>`, `b:<badge>`, `me`), never a copy of the picture. The pictures are fetched when World shows, so a changed drawing shows its newest look, and **a deleted drawing shows a blank frame** (not an error).
- **The TV plays an animation** (a drawing with frames, `animate.js`): its frames are put together from the drawing's layers (up to 24, at its own speed). A drawing without frames stays still.
- **The arcade machine**: walk up to it and a yellow **Play** button appears (or press F): the game opens in Maker's player; stop it and you're back on your island where you were (`makerAfterPlay` in `maker.js`). A friend's game played this way counts for the quests.
- Each thing shows its own picture, so these are drawn one by one (not in one go like the rest); there are only ever a few.
- **No database update**: refs are kept in the chunk JSON like everything else. (When friends can visit, phase 8: they'll need to be able to see the linked drawings and games, and words on signs should go through the word filter.)
- **Tests**: `steps63` (27 checks: the plan's acceptance: a drawing on your island, playing your Maker game in an arcade machine, a deleted drawing shows a blank frame; and the TV, signs, trophies, Change and Undo, coming back).

## 23. Phase 6: what was done (January 2027)

- **Database: update 32** (`supabase/updates/update-32-models.sql`): `custom_models` (name, parts as JSON, a picture). Only you can see or change your models (visiting widens it later). Up to 30 models each, 1 to 200 parts a model, about 60 KB; the name goes through the word filter; every change gets a new time. Tests (PGlite): 10 more checks.
- **Model Maker** (`js/world/features/model-maker/modelmaker.js`): Build → **My models** → Model Maker. Start from a template (**chair**, **table**, **lamp**, **sign**) or from nothing, or change one of yours. It covers the island (the island stops drawing meanwhile), with the model on a round tile of grass (drag to turn it, pinch to zoom, tap a part to pick it) and the parts panel:
  - **Add a part**: box, ball, cylinder, cone, wedge, or **Draw a shape** (draw round it in one go; it becomes a part you can make thick: extruded).
  - The picked part: **Copy**, **Mirror** (a copy on the other side), **Next part**, **Delete**; **Colour** (12, or any colour); **Material** (plain, wood, stone, metal, glass, shiny, or **one of your drawings** on it); sliders to **move** it, **size** it and **turn** it three ways.
  - **You can sit on it** (and how high): a chair from the template already is.
  - **Undo** and **Redo**; the name; **Save** (with a picture of it, for the tray); **Delete this model** (it goes from your island too, after asking).
- **A model is data, never code**: `{ v: 1, parts: [{ s, p, r, k, c, m, d, e }], seat }` (`cleanModel` checks everything it's given). On the island it's `custom.<id>`, built from its parts and drawn in one go like the official things; a seat works like the bench (Sit).
- After saving, a new model is ready to place with a tap; changing one updates every copy on your island. **Edit model** (on a placed one) opens it again.
- **Tests**: `steps64` (31 checks: the plan's acceptance, a chair from the template, changed, placed, sat on; Undo and Redo, a drawn shape, a drawing on a part, a slider, Edit model, coming back, Delete).
- **Later**: dragging parts in 3D (now: sliders), more templates, sharing models with friends (phase 8).

## 24. Phase 7: what was done (January 2027)

- **Build → Adventure** (a new tray tab): things that do things, made in code (`js/world/actors.js`): a **treasure chest** (its lid opens), a **door** (it stands in a wall, like a doorway; shut, it stops you), a **lamp** (on and off), a **portal**, and **people** (the 5 avatar people, standing about; they turn to face you when they talk). And **Treasure hunt (an example)**: a king and a treasure chest, with their rules, ready to play.
- **Rules**: any thing on the island (a tree too) can have a name and rules: picked in Build, **Rules** opens Maker's block editor with **World's own blocks** (`set: "world"`; Maker's editor got small hooks for that in `blocks.js`: its own kinds, choices, and blocks that never mix with a Maker game's):
  - When: you talk to / open / use / read / push this · you come near this · the island opens · this gets a message · every … seconds
  - Talk: say … · ask … (two answers) · start a quest … · quest done … · show … big
  - Do: open / close this · turn the light on / off · hide / show this · spin · hop · take me to … (another named thing) · play a sound
  - Notes: set / add to a note (a number to remember, like "key")
  - Control: wait · send a message · if · if-else · repeat
  - Checks: a note is / is more / is less than … · the answer was … · … is open
- **Play**: next to a thing with a "when you … this" rule, the button says **Talk** / **Open** / **Use** / **Read** / **Push** (or press F). Talking shows the words in a box at the bottom with who's talking and **Next** (or the two answers); you stand still meanwhile. Quests show top left (ticked when done, with a big "Quest done"). Notes and quests last while you're on the island; Build puts everything back as built.
- **Safe**: only blocks run (`js/world/adventure.js`), never code; each run stops after 3000 steps (it says so), repeats go up to 50, messages wait a moment (so they can't go round and round), and the same rule doesn't start again while it's still running.
- Names and rules are kept with the island (`n` and `b` on each thing in the chunk); no database update. (When friends visit, phase 8: their rules run for them; the words they say should go through the word filter.)
- **Tests**: `steps65` (33 checks: the plan's acceptance, a treasure hunt where the chest opens only once you've talked to the king; the rules editor; quests; a door that opens as you come near; a lamp; a rule that never stops is stopped; Build puts things back; coming back).

## 25. Phase 8: what was done (January 2027)

- **Database: update 33** (`supabase/updates/update-33-visits.sql`):
  - `worlds.visitors`: **friends** (the default) or **nobody**. `can_visit_world(w)`: you can change it, or you're the owner's friend (not blocked) and friends may visit. Friends can now read the island and its pieces; only the owner and builders can change pieces, only the owner its name, settings and who may visit.
  - `world_members`: **builders**, friends you let build (up to 8; only friends; you can stop being one). `can_edit_world` now includes them (while still friends).
  - `friend_worlds()`: friends' islands you can visit (and whether you can build there).
  - What's on an island, for visitors (only what's on it, only the owner's and builders' things, never deleted ones): `world_pictures`, `world_drawing` (a TV's animation), `world_models`, `world_game` (an arcade's game), `world_stickers`, `world_badges`.
  - `clean_texts(texts)`: words through the rude-word filter. A visitor's app sends every sign, name, character's words and place name through it before showing the island (the owner can't get round it: it's the visitor's app).
  - The live channel `world:<id>`: only people who can visit (two more policies on `realtime.messages`).
  - Tests (PGlite): 19 more checks (a friend can visit, not change; not a friend, blocked or "nobody": can't; builders can change pieces, not the name; only what's on the island shows; the channel; the filter).
- **Visiting** (`js/world/world.js`): ⋮ → **Visit a friend's island** (a list of your friends' islands) → you're there, as yourself (your own look), with whose island it is under its name. A visitor can walk about, sit, play its adventures and its arcade games, use its map: no Build, no renaming, no naming places, no coins or Your look. ⋮ → **Back to my island**.
- **Together** (`js/world/together.js`): everyone on an island (up to 8; the 9th is told it's full) sees everyone else: their avatar in their look, their name over their head, walking, running, jumping and sitting where they really are (sent a few times a second when they move, and every 2 seconds anyway; smoothed in between), and "Here: …" at the top right. **Gestures** (the smile button): 👋 Hi, 🎉 Yay, ✨ Magic, ❤️ Love it, 😂 Ha ha: a move (the moves file got Cheer, Interact and Spellcast) and the picture over your head; everyone sees it.
- **Building together**: your island's ⋮ → **Visitors and builders**: who can visit (friends or nobody) and which friends can build. Builders see Build on your island. **Turns**: whoever's in Build mode has the turn; the others' Build button waits ("Alex is building: you can build when they've finished"). When a change is saved, everyone else on the island gets the new island (careful saving still guards against two changes at once).
- **Tests**: `two66` (29 checks in two windows: the plan's acceptance, two friends see each other move and a visitor can't change anything; a gesture; the filtered sign; a builder, turns, a builder's tree arriving; "Nobody"). The single-window tests have a quiet channel (`fake.js`); `fake2.js` has islands, builders and the live channel shared between the two windows.
- **Later**: reporting something on a friend's island (the app's Report for now), chat on an island, visiting with more islands per person.

## 26. Phase 9: what was done (January 2027)

Each with its own check (`steps67`, 40 checks):

- **Bigger islands**: your island's ⋮ → **Make the island bigger**: a ring of sea round it (32 → 64 → 96 tiles across: 4, 16, then 36 pieces), to paint land on in Build. The scene's middle stays at tile 16, 16, so nothing moves; pieces can now be at minus numbers (`view.js`: tiles from `minI` to `maxI`). *Check*: 64 × 64, everything where it was, new land painted and saved in its piece at -1, 0; 96; no bigger.
- **Themes and seasons**: ⋮ → **Island look**: Meadow, Autumn (orange and red trees, golden grass), Snow (white ground and trees), Tropical (bright grass, pale sand, turquoise sea), or **Follow the seasons** (like Sydney: summer at Christmas: tropical; autumn March to May; snow June to August; spring meadow). Kept in `worlds.settings.theme` (visitors see it too). *Check*: autumn drawn again and saved; the seasons by month.
- **Time of day**: Day, Sunset, Night (a dark sky with stars; lamps light up by themselves) or **The real time** (day 7 to 5, sunset round 6 and 6, night; looked at every minute). *Check*: night, stars, the lamp lit; the real time; the hours.
- **Weather**: Sunny, Cloudy (clouds drift over), Rain, Snow (falling round you, wherever you go), or **It changes** (every ten minutes, the same for everyone). Not sunny: a greyer, dimmer day. *Check*: rain, snow, back to sunny.
- **Pets** (`js/world/pets.js`): Your look → **Pet**: a cat, a dog or a bunny (made in code) that trots after you, catches up if you're far, wags and sits when you sit. Saved with your look; people on the island with you see your pet (and you theirs). *Check*: a cat, saved, it follows you.
- **Vehicles**: Build → Adventure: a **boat** (it floats on the sea: place it by the dock) and a **go-kart**. Next to one: **Get in**; you steer like walking (a boat only on open sea, inside your island's area; a go-kart on land, about one and a half times as fast as running, and not through things); **Get out** puts you on land close by (a boat: near the shore or the dock). Where you leave it is saved (on your island; a visitor's ride doesn't change it). *Check*: in the boat, it sails and can't go onto land, out at the shore, saved; the go-kart, faster, stops at the cottage.
- **Faster** (for bigger islands): the ground is one piece per chunk, and a change builds only its own piece again (and the one next door for a tile on the edge); the sun and its shadows come with you; the sea near you moves, with a big still sea all round it; the sky follows the camera; a device that can't keep up (under 28 frames a second for 3 seconds) gets a slightly smaller picture until it can. *Check*: one piece for a middle tile, two for an edge tile; a 96-tile island within the phone budget.
- **Simulations** (things that grow or change by themselves): later.
- No database update (the island's look is in `worlds.settings`).

## 27. After phase 9: your home, a camera that follows you, a cosier look (January 2027)

Asked for after trying the island: "the camera follows where the character is looking", "my own room: go into my house and decorate, and only see the house when I'm in it", and softer, cosier textures. (The look is Sunrise's own: round and soft, not a copy of any other game.) Checked by `steps68` (27 checks).

- **The camera follows you** (`walk.js`): as you walk it swings gently round behind you, so you look where your avatar looks. Drag to look around: it waits a moment after you let go. ⋮ → **Camera: follows you / stays where you put it** (kept on this device). *Check*: walking sideways, the camera swings round; off, it stays; on again.
- **Your home** (`js/world/home.js`): walk into the cottage's door (or **Go in** next to it) and, after a moment of dark, you're in your own room: just the room, no island, sea or sky (a warm light, a dark background, the camera looking in from the front). The first time it's a cosy starter room (a wooden floor, cream wallpaper, a bed, a table and chairs, a rug, an armchair, a lamp, a shelf, a cabinet, a plant). Walk onto the **doormat** to go back out: you're in front of the cottage door. Leave World from inside and you come back inside.
  - It's saved as a chunk of its own (16, 16), far from the island; the island never shows it and your home never shows the island. "Where you were" is kept for each (the island and the home).
  - **Decorate** in Build: furniture, lights and your own things (no nature or outdoor things, no Height); Paint has floors (wood, tiles, **carpet**, or no floor) and **wallpaper** (cream, mint, rose, sky, honey, lilac; a wooden wainscot along the bottom). Walls go round the floor by themselves: tall at the back and the sides, low at the front so you can see in; no wall at the doormat.
  - Visitors can come in too (only builders can change it). People inside see the people inside; people outside see the people outside.
  - *Check*: walk into the door: inside, no island, the home saved at 16, 16, the starter things; Build at home (wallpapers; carpet, not grass); mint wallpaper and a carpet, saved; out over the doormat, in front of the cottage, the island again; Go in again: as you left it; leave World and come back: still at home.
- **A cosier look** (`nature.js`, `engine3d.js`): round, smooth tree crowns, bushes and rocks (soft shading, no facets); grass whose colour drifts softly across the island instead of tile squares; a strip of white foam where the land meets the sea; warmer, softer daylight; a brighter turquoise sea; floors in floorboard stripes.
- No database update (the home is one more chunk).

## 28. Walking while you build, seeing friends, more like the pictures (January 2027)

The product owner shared pictures of how Sunrise World should feel (soft, flowery, pastel: blossom trees, hydrangeas, cobbled paths, lanterns, fluffy clouds, a lavender and cream look). A first step towards them, and two fixes:

- **Walk about while you build** (`walk.js` `pause(on, walkAbout)`): in Build mode the arrow keys / WASD (and on touch screens the stick, just above the build panel) still move you, so you can go to where you want to put something. No jumping, sitting, riding or going in while you build; the camera doesn't swing round. *Check* (`steps61`): you walk about in Build, but can't jump.
- **Seeing friends**: someone on the island with you now shows straight away where they are (their spot goes with them when they join, not only once they move); if their look can't load, they show in the plain one; and if the live channel can't connect, it says so ("Couldn't connect to see who else is here…") and tries again every few seconds (before, nothing showed and nothing was said).
- **More like the pictures** (`nature.js`, `engine3d.js`): some trees in blossom (pink and lilac; in Tropical pink and orange), bushes in flower (round clusters like hydrangeas), cobbled paths (four irregular stones a tile), and on a sunny day a few big soft clouds out over the sea.
- **Later, from the pictures**: a lavender-and-cream look for World's buttons and panels (labelled buttons down the right: Build, Map, Avatar, Shop), a little round map in the corner, a quest list, a hotbar of things, lanterns, fences, flower beds and more blossom kinds; rooms in your home.

## 29. The lavender buttons, the little round map, and a lost-changes fix (January 2027)

- **Fix: "Your island was changed somewhere else", then an empty island.** The starter home had two shop things in it (the armchair with cushions and the standing lamp), so the server refused to save it ("buy it first"); the app quietly kept the room on the device only, so every change in it (walls…) couldn't be saved, looked like a change from another device, and showing "the newest" found no home: an empty screen. Now: the starter home has only free things; if a home can't be saved you don't go in (you're told why and stay on the island); and if the newest island has no home while you're inside, you're put back outside. The test server now checks shop things on new pieces too (as the real one does), so this is caught. *Check* (`steps68`): only free things in the starter room.
- **Lavender and cream** (new colours `--sr-lavender`, `--sr-lavender-soft`, `--sr-cream`, `--sr-plum`, the same in both themes): Build, Map, **Avatar** and a new **Shop** button (opens the coins window's Shop) are big rounded buttons with their names, down the right under ⋮ ("Here: …" under them). On a phone on its side they're a row of round buttons at the top. Every other floating control (back, ⋮, the name, the coins, Hi, Sit, Jump, the quest list) is cream with a lavender edge.
- **The little round map** (top left, under the coins): the island from above, north up, you in the middle as a lavender arrow pointing the way you face, friends as lavender dots; + and − (four steps: 8 to 30 tiles from the middle); tap it for the big map. Not inside your home. The quest list moves under it. *Check* (`steps68`): the buttons, Shop opens the shop, the little map, + as close as it goes, tap: the big map; none inside.

## 30. The quest list and the hotbar (January 2027)

Checked by `steps69` (17 checks).

- **The quest list** (top left, under the little map): a cream card, **Quests (n)** with a flag, that opens and closes (tap its title; kept on this device; on a phone it starts closed). In it: this island's quests (from its rules, as before), then up to three of your coin quests (the ones ready to collect first, then the closest to done), each with how far you've got ("2 / 5") or "Ready: get 25 coins"; tap one for the quests window. Not in Build mode; a visitor sees only the island's quests. *Check*: coin quests, three at most, ready first; closes (kept) and opens; tap: the quests window.
- **The hotbar** (bottom middle; on phones and tablets above the stick and buttons, scrolling sideways; not on a phone on its side): nine of your things with their pictures, numbered 1 to 9. Tap one, or press its number, and you're in Build mode with it picked: tap where it goes. It starts with handy things (a tree, flowers, a bush, a lamp, a bench, a fence, a hedge, a rock, a pine; at home: a table, a chair, a rug, a shelf, a bed, a lamp, a cactus, a picture frame, books) and fills with the things you last picked in Build (this device; your island and your home each have their own). A shop thing you haven't bought is faded and opens the shop. Not in Build mode (the tray is there) or for visitors who can't build. *Check*: 9 numbered things with pictures; 3: Build with a bush, put down; pick a table in the tray: first in the hotbar after; tap it: Build with the table.

## 31. Lanterns, fences and flower beds (January 2027)

All made in code, in the cosy look. Checked by `steps69` (now 26 checks).

- **Lanterns** (Build → Decorations; `actors.js`): a **garden lantern** (a cream post with a brass lantern on top: warm glass, a little roof and a ring) and a **little lantern** (a bigger one standing on the ground). They light up by themselves at night, like the lamp (`glowsAtNight`), and can have rules like any thing (light up, on and off).
- **Fences** (Build → Build; `kits.js`): the white picket fence now has pointed pickets; new: a **wooden fence** (round posts and rails, for a farm or a garden), a **stone railing** (cream, with round balusters, like a terrace) and a **rose arch** (white, covered in leaves and pink and white roses; as wide as a doorway, so you walk through it). Like walls, fences stand on a tile's back edge: turn them to go round a garden.
- **Flower beds** (Build → Nature): wooden planters with soil and a **tulip bed** (pink, red, yellow and white), a **lavender bed**, a **sunflower bed**, and **hydrangeas** (a round bush with big blue, lilac and pink flower balls). You can't walk through them.
- The hotbar starts with some of them (a garden lantern, the tulip and lavender beds, hydrangeas, the rose arch).
- *Check*: they're in the trays; all put down and saved; you walk through the rose arch, not through a flower bed; at night the lanterns light up, by day they're off.

## 32. A cosy bench, the beach step, running backwards (January 2027)

- **A cosy bench** (`kit.bench`, Build → Outdoors, made in code): cream legs, arms and back, honey wood slats, a lilac cushion, a pink pillow and a little sun on its back; a seat, like the old one. It takes the old city bench's place: the city bench isn't in the tray any more, and any city bench already on an island is shown as the cosy bench (same seat), so every island's bench looks cosy without changing anything saved. It's in the hotbar to start.
- **The beach**: you can step up 0.24 now (was 0.18), so you walk from the sand (0.2 lower) up onto the grass without jumping. A raised step (0.35) still needs a jump or stairs.
- **Running backwards**: pulling the stick back (or S) turns you round and you run towards the camera, as before; but the follow camera used to try to swing round behind you, which turned "back" round with it, so you spun round and round. Now the camera swings only when you're going away from it or sideways (less and less the more you head towards it), and stays put while you run back towards it.
- **Going in the cottage door**: the cottage's wall stops you a little way from the door, by a different amount depending on how fast the device draws; walking into the door now goes in from a little further off, so it always works (on a slow device it could miss before).
- *Checks*: `steps68` (running backwards: no spinning, the camera stays put; from the beach up onto the grass, no jump), `steps69` (the cosy bench in Outdoors, not the city bench; it's a seat, and so is the island's old bench).

## 33. Rooms in your home (January 2027)

Checked by `steps70` (26 checks).

- Your home has rooms: the **living room** (the way in, chunk 16, 16, as before) and up to three more, each a chunk of its own (17, 18, 19 on row 16), shown on its own like the home is: its own walls, wallpaper, floor and things. Each piece knows its room's name (`data.room`) and its doorways (`data.doors`: tile → the room it leads to).
- **Add a room** (in "My home", on the right under the buttons, when you're inside; the owner and builders): a **Bedroom** (lilac walls, carpet, a double bed…), a **Dining room** (honey walls, a table and four chairs…), a **Study** (mint walls, a desk, a bookshelf…), a **Playroom** (sky walls with stars, carpet, a low table and cushions…) or an **empty room**; only free things. A doorway opens in the living room (its right wall, then its left, then its back), and you're in the new room, by its doorway back.
- **Doorways**: a dark passage with a wooden frame (and wall above it). Walk into one and, after a moment of dark, you're in that room, just inside its doorway back. The doormat in the living room still goes out to the island.
- **My home** lists the rooms (yours highlighted): tap one to go there. ⋮ → **Remove this room** (not the living room; asks first): it goes with its things, and its doorway in the living room is closed up.
- Leave World from a room and you come back in that room. "Where you were" is kept for each room.
- People on your island see each other only in the same room (the live channel's `in` is now the room; 0 is the island; an old app's 1 counts as the living room).
- *Check*: My home and Add a room; a bedroom (lilac, a double bed, its own piece with a doorway back, a doorway in the living room's right wall, only free things); a cactus saved in the bedroom; through the doorways both ways (in by the right doorway, only that room's things); tap a room; a study (left wall), removed (piece gone, doorway closed, the bedroom still there); leave from the bedroom and come back there.

## 34. More from the pictures: the avatar screen, emotes, key labels, photos, a fountain, a gazebo, a windmill; phones on Low (January 2027)

Checked by `steps71` (24 checks).

- **Phones start on Low** picture quality (touch screens under 1024px wide, or a phone on its side), so they stay smooth; big tablets start on Medium, computers on High. ⋮ → Picture quality still changes it (kept on the device).
- **The avatar screen** (Avatar): a big lavender-and-cream window like the picture: on the left, **you in 3D on a lavender stand with a gold rim**, gently moving (turn it with the arrows or by dragging); on the right, tabs with pictures: **Who, Hat, Cape, Pet, Outfits**, the choices as big cards and colour swatches (shop colours with their locks, as before); **Randomize** (someone, a hat or not, a cape in a free colour) and **Done**. On a phone the stand is on top and the tabs under it. (No 3D on the device: just the choices.)
- **Emotes** (the smile button): a panel of six big emotes (👋 Hi, 🎉 Yay, ✨ Magic, ❤️ Love it, 😂 Ha ha, and new 🎵 La la); tap one; the button again or × closes it.
- **Key labels** (with a keyboard): next to you, little labels say what the keys do there: **E Sit on the bench** / **E Stand up**, **F Open** / **F Talk** / **F Go in**… (touch screens have the buttons).
- **Take a photo** (Photo, down the right, or **R**): a flash, then the island as you see it (no buttons in it): **Draw on it** (a new drawing, "Photo of …", saved to your drawings and opened to draw on), **Download**, or Not now.
- **A fountain** (round stone, water in its basin and falling from its bowl, a gold top), **a gazebo** (six white columns, a lavender dome, railings, flowers round its foot; walk in through the front, up onto its floor) and **a windmill** (cream, a lavender cap, four sails that always turn) in Build → Outdoors.

## 35. Proper sizes, sitting properly, home comfort (December 2026)

- **Sizes, next to you**: measured: you're 1.25 tall; a table was 0.9 (up to your chest) and a chair's back 1.04 (up to your head). Furniture is now three quarters of that (`FURNITURE_FIT` in `view.js`): a table comes to your waist, a chair fits you. Trees (2 tall), the cottage (3.8) and lamps stay as they are.
- **Sitting properly**: you sat with your hips in the chair's back. Where you sit is now a little in front of the seat's middle (`SEAT_FORWARD`), so you sit on the seat with the back behind you (chairs, sofas, benches).
- **Home comfort** ("My home", at the top): **Comfort Lv 1 to 10** with a bar. Points for every thing in your home (each room), more for different kinds, and for having in each room somewhere to sit, a table, a bed, a lamp or lantern, a plant, a rug, a picture and books or a shelf; for wallpaper, carpet and more rooms. Tap it: what would make it cosier. A new level: a banner. *Check* (`steps70`, now 29): a level and a bar, the tips, a bedroom makes it cosier.

# Part 2: from the pictures (December 2026)

The product owner sent 14 pictures of how Sunrise World should look and
work, and a written brief. This part adds those requirements to the
plan, a plan for each picture's screen, and the order to build them in.
Assets (where models come from, the catalogue, tools and money): see
[WORLD-ASSETS.md](WORLD-ASSETS.md).

## 36. The requirements (the product owner's brief, short)

- **Looks**: a beautiful, stylised, cosy 3D game like the pictures, not a basic 3D demo. Soft light and shadows, rounded detailed models, rich plants, detailed furniture, expressive avatars, smooth animations. Low-poly but not low quality. **Official things are real textured models** (GLB), not boxes and balls made in code (those only for placeholders and the user's Model Maker). See WORLD-ASSETS.
- **Assets**: CC0 packs first (KayKit, Quaternius, Kenney), Poly Pizza and Sketchfab only with a clear licence, Meshy AI models and Blender with the product owner's OK; nothing paid without OK; nothing ripped; a registry of every model (id, source, licence, category, picture, size, collisions, materials, what you can do with it), so models can be swapped.
- **A big world**: several connected areas (homes, a town centre, forest, mountains, beaches, rivers and lakes, farms, gardens, a castle, shops, secret places, more islands) with plenty of empty land to build on; loaded a piece at a time; you travel between them.
- **Playing**: third-person camera behind you; a minimap, where you are, coins, quests, a hotbar, Build, Map, Avatar Studio, Shop, friends, settings, prompts. WASD, mouse camera, Space, **Shift to run**, a use key, number keys; a joystick on phones. Go into buildings, use things, sit, explore.
- **Map editor**: the world from above, zoomable: select and move, terrain brush (raise, lower, flatten, smooth; size, strength, material, blending, grid), water, rivers and lakes, paths, landmarks, regions with names, markers, place plants, undo; terrain grass, soil, sand, rock, snow; a searchable object library; move, turn, size, copy, delete; save, play-test, publish (with privacy). The map is the real world.
- **Avatar Studio**: a big turnable 3D you; hair, face, eyes, skin, body, tops, bottoms, dresses, outfits, shoes, hats, accessories, backpacks; free clothes to start, more for coins or quests; default / owned / for sale / quest reward / wearing clearly shown; try before buying; a wardrobe that keeps them; saved outfits, colours; one skeleton so clothes don't poke through; styles for everyone.
- **Your house**: go in as yourself; rooms (living room, bedroom, kitchen, study, bathroom, games room, art studio, trophy room, your own); warm light, detailed furniture; sit on a sofa, rest on a bed, lamps on and off, TV animations, arcade games, books with stories, trophies, drawings in frames; walk between rooms.
- **Decorate mode**: a furniture catalogue with search and kinds, what you own, grid or free placing, turn, size, walls and floors, wallpaper, materials, copy, undo, preview, save; an outline round what's picked; green where it fits, red where it doesn't; your own models too.
- **Model Maker**: a real 3D editor (like Tinkercad, a simple Blender): a left toolbar, a shape and parts library, a big 3D view (perspective, front/back/side/top, orthographic, orbit, zoom, pan, grid, snap, axes, outlines, 3-axis handles, wireframe, full screen); shapes (cube, sphere, cylinder, cone, pyramid, torus, plane, wedge, capsule, tube, rounded box); move, rotate, scale, copy, delete, group, align, mirror, snap, undo, multi-select, hide, lock; later extrude, bevel, subdivide, cut, booleans; **smart parts** (seats, backs, legs, arms, cushions, pillows, table legs, doors, windows, roofs, arches, fences, wheels, flowers, handles, lampshades); materials (wood, fabric, metal, ceramic, glass, stone, plastic, paint) with colour, texture (your drawings too), pattern size, roughness, metal, see-through, glow; a layers list (name, group, hide, lock); statistics (triangles, parts, materials, size, warnings).
- **Behaviours** for your models, without code: sit (where and facing), sleep, light, open, play an animation, launch a game, open, teleport, read a story.
- **Preview and publish**: turnable, different light, next to an avatar, in a world; save, edit later, copy, place, share with friends; keep the parts so it can be changed.
- **Quests, coins, shops**: coins from quests (a first model, a house, a lesson, a garden…); spend on clothes, furniture, buildings, pets, vehicles, parts, materials, world space; shops with 3D previews; the server checks everything; no real money, no second currency, no gambling.
- **Sunrise's own things in the world**: drawings as paintings and textures, animations on TVs, games in arcades, badges as trophies, stories as books, your models, friends visiting.
- **In a browser, smooth**: optimised GLB, compressed textures, instancing, LOD, chunks, caching, simple collisions, quality settings, mobile care; budgets for phone, tablet and computer; a small beautiful area first, then bigger.

## 37. The pictures, screen by screen (what's there, what's next)

| Picture | What it shows | Already in Sunrise World | Still to do |
|---|---|---|---|
| 1. The whole world from above | a big island with a village, castle, forest, farm, river, beaches, mountains, more islands | one island that grows to 96 × 96; themes, seasons, weather, day and night | **a big world of areas** (stage 3); real nature models (stage 1); rivers and cliffs (terrain heights exist: 4 steps) |
| 2. The view from a balcony | you and your cat looking over the world | third-person view, pets, lanterns, flower beds | far views (a bigger world, LOD), soft glow, richer flowers (stage 1) |
| 3. Walking (the path) | minimap, quests, coins, hotbar, Build/Map/Avatar/Shop on the right, key hints | **all of these** (round map, quest list, coins, 9-slot hotbar, lavender side buttons, key labels) | Shift to run, mail and calendar icons, the Sunrise World logo; NPC shopkeepers and stalls (models) |
| 4. A picnic with friends | friends together, emotes panel, Sit / Talk / Take Photo prompts, a gazebo | friends on your island (up to 8), the emotes panel, prompts, Take a photo, a gazebo | eating and sharing a picnic, group photos, more emotes |
| 5. Build mode | a Build Catalog down the left, a numbered hotbar, Grid ON, ✓ ↻ ✗ next to the thing, arrows | Build mode with kinds, a tray, grid, turn, copy, delete, undo; walk while building; the hotbar | **the catalogue down the left, ✓ ↻ ✗ next to the thing, move arrows, green/red** (stage 3/4) |
| 6. Map Edit Mode | the world from above with regions, markers, terrain brush, object library, minimap, save/publish | Map (from above, named places, go there), paint and height tools in Build | **a real map editor** (stage 3): brushes with size and strength, water, regions, landmarks, an object library |
| 7. Avatar Customisation | a big 3D you, tabs (hair, face, eyes, skin, outfit, shoes, accessories, backpack), outfit cards with prices, colours | the avatar screen (3D you on a stand, tabs, Randomize, saved outfits, shop colours) | **real clothes, hair and faces** (the Quaternius base characters and outfits, stage 5), prices on cards, try before buying |
| 8. Your home | a detailed living room: sofa, TV, shelves, trophies, rooms list, Home Comfort, home quests | your home, 4 rooms, doorways, wallpaper, floors, Home Comfort, TVs and frames with your drawings, arcade machines | kitchen, bathroom and more room kinds (Restaurant Bits, Kenney furniture), home quests, warm lights in rooms |
| 9. Decorate Mode | a furniture catalogue with kinds and search, an outline, a placement grid, arrows, Confirm / Cancel, Save Layout | Build at home (furniture, floors, wallpaper) | the same as picture 5, a search box, layouts |
| 10 to 12. Model Maker | a real 3D editor: shapes, smart parts, materials and textures, properties, layers, stats, preview in the world | Model Maker (phase 6: parts, drawn shapes, templates, colours, your drawings, move/size/turn, copy, mirror, undo, seats) | **the big editor** (stage 6): 3-axis handles, views, smart parts, layers, stats, behaviours, preview beside an avatar |
| 13. On the website | a World tab in Sunrise's top bar | World opens from the Dashboard | (Sunrise's own menu decides this: unchanged) |

## 38. The stages (in order) and where we are

1. **Looks** (the foundation): real nature, buildings and animals from CC0 packs (WORLD-ASSETS), a polished starter area, lighting and materials, quality settings. *Started*: cosy colours and light, made-in-code stand-ins, phones on Low. **Next: the starter area with real models** (needs the catalogue OK'd).
2. **Avatar and playing**: done mostly (moving, camera, collisions, things to use, the HUD). To add: Shift to run, smoother sitting and lying down.
3. **Map and building a big world**: areas, a bigger world (a database update: more pieces per world), the map editor.
4. **Houses**: done mostly (rooms, decorating, comfort). To add: the left catalogue, ✓ ↻ ✗, green/red, more room kinds and furniture.
5. **Avatar Studio and the economy**: coins, quests and shop exist; real clothes, hair, faces and a wardrobe need the base characters pack.
6. **The Model Maker**: a big step up (3-axis handles, layers, smart parts, stats, behaviours).
7. **Together**: friends visiting exists; group things and sharing models later.

## 39. Honestly: limits

- The pictures are painted concept art. A browser game on a phone can't draw exactly that; it can get **the same style** (soft, rounded, pastel, lots of flowers, warm light) with good models and lighting. Screenshots from the real game are the measure.
- Some things in the pictures aren't in any free pack (plush toys, lots of cute clothes, a gazebo, a hot-air balloon). Those need Meshy (paid, with OK), Blender work, or a paid pack. Until then a made-in-code stand-in is shown and listed as one.
- Blender isn't installed here yet; FBX packs need it (or a converter).

## 40. Next step (asks the product owner first)

The first polished starter area (stage 1), as a vertical slice:

1. OK the catalogue (WORLD-ASSETS section 3) and say yes or no to Blender and to Meshy.
2. Download the OK'd CC0 packs into their own folder, check their licences and what's really in them (which animals), pick the pieces.
3. Swap the made-in-code trees, bushes, rocks, flowers and windmill for real ones, add animals that wander (sheep, chickens, ducks on water), keeping every id so saved islands don't change.
4. Screenshots on phone and computer, within the budgets; then on to the bigger world (stage 3).

## 41. Stage 1 begins: real animals (December 2026)

The product owner said yes to the free (CC0) packs and no to Meshy. First real models in: **animals**, checked by `steps72` (12 checks).

- **From Poly Pizza** (each model's own page says CC0 1.0), by Quaternius and Isa Lousberg (KayKit): a **sheep**, a **cow**, a **pig**, a **horse**, a **little bird** and a **duck**, in `assets/world/animals/` with `CREDITS.txt` (who made each, its page, CC0). Picked by their pictures for the soft, rounded look (Quaternius also has blocky "cube" animals: not our style; the first tries were those, and were swapped).
- **Smaller for phones**: only the moves we use are kept (Idle, Walk, Eat): the cow and horse went from about 1 MB to 390 KB; all six together are about 1.1 MB, loaded only when one's on your island.
- **`js/world/animals.js`**: each animal is the right size next to you (sheep 0.75, cow 1.15, horse 1.45, pig 0.6, bird 0.3, duck 0.32; you're 1.25), and **wanders gently round where you put it**: stands, eats, walks a little way, turns smoothly; land animals stay on land at their own height (up and down with small bumps), the duck stays on the water and bobs. Animals with a walk of their own use it; the sheep and pig hop (their Jump); the bird bounces and wobbles; without an eating move they bow their head. They don't get in your way. (Animated models are measured in their standing pose: before, they came out tiny.)
- **Build → Animals** (a new tab; not in your home). The duck goes on the sea, like the boat.
- *Check*: the Animals tab and its six, with pictures; put down and saved; the duck on the water; the sheep the right size, wandering, always on land; the duck always on the water; they don't stop you.

**Next in stage 1** (WORLD-ASSETS section 7): real trees, bushes, flowers and rocks; a real windmill and village houses (KayKit Medieval Hexagon); a kitchen (KayKit Restaurant Bits).

## 42. The big Model Maker (like the product owner's picture) (December 2026)

Checked by `steps73` (26 checks) and `steps64` (31, unchanged hooks).

- **The layout**: a top bar (back, the Model Maker logo and *Beta*, the model's name to edit, Undo, Redo, **Save**, **Publish to My World**, ⋯); down the left a **rail** (Build, Edit, Paint, Material, Texture, Behavior, Settings); a **library** (tabs **Primitives / Parts / Templates**, each shape with a little 3D picture, and **Smart Parts**); the big **3D view** with floating tools (pick, move, turn, size; grid; snap), camera buttons (pan, turn round, closer, further, see it all) and a **view cube** that turns with the camera (tap a side to look from there); the **right panel** (tabs **Style / Detail / Behavior**); a **bottom row**: **Layers / Parts**, **views** (front, side, top, wireframe), **Model info** and an **In-World Preview** (your model in a little garden next to someone your size, slowly turning). On phones and tablets: the view on top, the rail as a row, and the one panel you pick under it (Layers and Info are rail buttons there); a phone on its side: view and panel side by side.
- **Shapes**: cube, sphere, cylinder, cone, **torus, pyramid, plane**, wedge, **capsule, tube, rounded box**, a shape you draw. **Smart parts** (ready-made, nicely shaped): **chair seat** (rounded), **chair back** (posts, a curved top rail, spindles), **armrest** (curling down at the front), **turned leg**, **cushion** (puffy), **pillow** (plump, thin edges), **table top**, **lampshade**, **wheel**.
- **Handles**: drag the red, green and blue arrows to move a part, rings to turn it, boxes to size it (Three.js TransformControls, MIT, `js/vendor/three/`); snap to 0.05 and 15° (Snap on/off); one Undo for one drag. Keys: W move, E turn, R size, Q pick, Delete, Ctrl+Z / Ctrl+Y / Ctrl+D (copy).
- **Style**: material presets **wood** (light grain: the colour you pick is the wood's colour), **fabric**, **metal**, **ceramic**, **glass**, stone, plastic, shiny, plain, or one of your drawings; 16 colours and any colour; **textures** (gingham, flowers, lace, dots, stripes, drawn in code in the part's colour; + puts one of your drawings on it); sliders **Roughness**, **Metallic**, **Pattern scale**. **Detail**: the part's name, Copy, Mirror (left ↔ right names too), Onto the floor, Next part, Delete, Move / Size / Turn sliders. **Behavior**: Sit (and how high).
- **Layers / Parts**: every part, by name; tap to pick; the eye hides it while you work (it's still there in the world); the lock stops it being moved by accident (no handles).
- **Model info**: polygons, parts, materials, size in metres (a tile is about a metre), and **Optimised** (or "Heavy" over 20 000 triangles or 120 parts).
- **Templates**: a new **Café chair** (seat, gingham cushion, four turned legs, a spindle back, two armrests, a flowery pillow, a seat), and the chair, table, lamp, sign, nothing.
- **Publish to My World**: saves it, closes, and it's picked in Build: tap where it goes.
- **Saved models**: the same data as before, with optional extras (`n` name, `h` hidden, `l` locked, `t` pattern, `ts` pattern size, `ro` roughness, `me` metal); old models open as they were (the old dark wood is now light grain in the colour you chose).

## 43. A big world by default (December 2026)

- **New worlds start big** (96 × 96 tiles, 36 pieces; within the database's 64-piece limit, so no update needed): **your island in the middle, as it always was**, and round it, across a channel, **a mainland**: **mountains** in the north (terraces of grass, rock and snow, up to 9 steps high: the most the ground can now be raised), a thick **forest** in the east, a **lake** with ducks in the west, a **farm** (a field of soil rows, a fence, a windmill, sheep, a cow, a pig, a horse, little birds), meadows with trees, flowers and rocks, beaches, and lots of empty land to build on. The south is a bay of open sea (the dock and the boat). **Causeways** east and west cross the channel. It's worked out, not random: everyone's starts the same, then it's theirs.
- **Islands from before**: ⋮ → **Make the world bigger** grows the whole mainland round them in one go (their island stays just as it is; the causeways reach its beach).
- **Snow** is a new ground (`w`), and the ground can be raised up to 9 steps (was 4).
- **Still light**: on Low, simpler tree tops; animals, the windmill and lanterns far from you rest (not drawn or moved) until you're near. Budgets are checked at each quality (Low: a phone's 150 draw calls and 150 000 triangles; Medium: a tablet's; High: a computer's: WORLD-ASSETS section 6).
- *Checks*: `steps59` (36 pieces, within the budget), `steps67` (an old island grows the mainland: causeways, mountains, the farm, the lake, forests; land painted far out; as big as it gets; within the budget).
- **Next**: real mountain, tree and building models (stage 1), so the mountains look like mountains rather than terraces.

## 44. Real nature, and placing things like the pictures (December 2026)

- **Real trees, pines, bushes and rocks** (`nature.js`, `assets/world/nature/` with `CREDITS.txt`, all CC0 from Poly Pizza, picked by their pictures for the soft look): two round-crowned trees (Quaternius), a soft cone pine (Isa Lousberg), three bushes (two soft ones by Isa Lousberg, a flowering one by Quaternius), three rocks (Quaternius). Several of each, mixed (the same every time for the same spot); each the right size; **leaves in the island's colours** (some trees in pink or lilac blossom; autumn, snow and tropical too), leaves shaded soft and round. Pictures inside the models made smaller (256 px): the whole set is 836 KB (was 4.2 MB). Tried and left out: a tall dark pine (too spiky and dark for the look).
- **On Low** (phones): the trees stay the light ones made in code, for the triangle budget (the real trees are 1 800 to 2 400 triangles each, and a big world has hundreds); pines, bushes and rocks are real (they're light). Computers and tablets get the real trees. If the models can't load, the ones made in code are shown.
- **Placing, like the pictures** (`view.js` handles, `build.js`): the thing you've picked has a **soft lavender glow** round it, **red arrows** (drag: it slides left and right only), **blue arrows** (front and back only) and a **purple ring** (drag round it: it turns, in eighths, or twelfths without the grid); one Undo for each drag; the fat invisible parts make them easy to grab with a finger. You can still drag the thing itself.
- **Build mode on a computer** (1024px and up), like the pictures: the **catalogue down the left** (Things / Paint / Height, the kinds as chips, the things in a 3-across grid with their pictures, scrolling), the picked thing's tools **along the top** (Rules, Turn, Copy, Delete, Done), hints above the **hotbar**, which stays at the bottom while you build (tap one to pick it); the little map and the quests hide behind the catalogue. Picked buttons are lavender on every screen. Phones and tablets keep the panel at the bottom.
- *Checks*: `steps73` (now 32: the arrows slide one way only, the ring turns it, Undo, the computer layout), `steps69` (in Build on a computer: the hotbar stays).
- Tests: World can take longer to open (a big world, real models, a software renderer, two at once), so World tests wait up to 60 seconds for it and each test page has up to 120 seconds; the speed budgets are still checked.

## 45. Every world big, the Material panel, categories and tags (December 2026)

- **Every world is big now, by itself**: a world made before the big world (only its island, or an island with a ring of sea) gets the mainland round it when it opens (`worldMakeBig`: the missing pieces, and the causeways onto its beach), with "Your world is getting bigger…" while it happens. The island stays just as it was; after that it's the player's to change. If it can't (offline), it tries again next time. ⋮ → Make the world bigger is still there (for a world that's partly grown) and says when it's as big as it gets. *Check* (`steps67`): an island from before (4 pieces) opens as the big world (36).
- **The Map window is big** (up to 860px wide; the map as big as the screen allows, up to 760px), so the whole big world shows.
- **The Material panel** (Model Maker → Style), dark like the pictures: material balls (wood, fabric, metal, ceramic, glass, stone, plastic, **gold**, **marble**, **brick**, shiny, plain, a drawing); **Colour**: a **colour wheel** (drag round the ring for the colour, in the middle for light and strong), the colour as a **code** (#B79CFF; type one in), an **eyedropper** to pick a colour from the screen (where the browser has one), and the quick colours; **Texture**; **Detail**: Roughness, Metallic, Pattern scale and **Emission** (it glows in its own colour, even at night).
- **Model info** has the model's **Name**, a **Category** (Furniture, Decoration, Building, Nature, Lights, Toys, Other) and up to five **Tags** (type and press Enter; × takes one away), saved with the model (`cat`, `tags`: no database update). In Build → My models, your models are grouped by category (the tooltip shows the category and tags).
- **Preview in World**: arrows to see it in the garden by day, at sunset and at night (glowing parts shine).
- Not done from the picture: **Share** (sharing a model with friends needs the server to let friends see your models: a database update, for later).
- *Check* (`steps73`, now 41): gold, marble, brick; Emission; a colour code; the wheel; category; tags added and taken away; the preview's next garden; saved with its category and tags.

## 46. Leafy trees, more animals, the avatar screen like the picture (December 2026)

- **Leafy trees** (the product owner's picture: little leaves in bright clusters on a curving trunk): two Quaternius leaf-card trees (CC0, `leafy_a.glb`, `leafy_b.glb`; their leaf pictures kept at 512 px so the small leaves stay), mixed with the round trees **on computers (High)**. Their leaf pictures are made grey and bright in code so each tree takes its colour (green, blossom pink or lilac, autumn, snow) and a sunnier, yellower green; leaves drawn on both sides, so the crowns are full. **Medium** (tablets): the round trees. **Low** (phones): the light trees and pines made in code, for the triangle budget (bushes and rocks are real). Tried and left out: five "twisted" leaf-card trees (about 10 000 triangles each: too heavy to scatter by the hundred).
- **More animals** (CC0, Quaternius; slimmed to Idle, Walk, Eat): a **fox**, a **deer**, a **Shiba dog**, an **alpaca**, a **pug** (it hops), a **frog** (it jumps); in Build → Animals, and in the starting world deer and a fox in the forest and an alpaca at the farm (frogs only when placed: 4 900 triangles each). Left out: a ladybird (800 KB for one tiny bug). Credits in `assets/world/animals/CREDITS.txt`.
- **The avatar screen, like the picture**: a back arrow and the title in a banner; the stand with you on it, turn arrows, and an **Outfit preview** card (who, the cape and hat colours, the pet); tabs with pictures (**Character, Hat, Outfit, Pet, Wardrobe**); **All / Free / Shop** filters and **Sort** (Recommended, Price) for hats and capes; every choice a **card**: a picture (a little 3D portrait for each character, drawn on the stand's renderer), its name, a lavender **Default** badge or a **coin price**, a lock until it's yours and a tick on what you wear; the picked one **big on the right** with what it is; along the bottom **Randomize**, **Save Outfit**, a gold **Buy (price)** for a shop thing you're looking at, and Done.
- **What it can't do yet** (and why): the picture's Hair, Face, Eyes, Skin, Shoes, Accessories and Backpack need a **modular character**: bodies with hairstyles and clothes made of parts on one skeleton. The best free one is Quaternius's *Universal Base Characters* (20 hairstyles) with *Modular Character Outfits* and the *Universal Animation Library* (CC0, WORLD-ASSETS #12). They're on itch.io (a person has to click download): with them, those tabs can be real.
- *Checks*: `steps71` (now 30: badges, the detail, filters, a shop cape's price, Buy, Free hides it, Save Outfit), `steps72` (13: the six new animals in the tray), `steps67` (the Low budget with the new trees and animals).

## 47. The big world: 16 × 16 km, worked out from a seed (December 2026)

The product owner's brief "Massive Open World": a 16 × 16 km world to start (32 and 64 km later), procedural land from a seed, chunk streaming, only changes saved, LOD, instanced vegetation, spatial indexing, a render distance, precision, fast travel, expandable edges; a small polished region first, the system built for the full size. And a phone bug: moving while turning the camera made it glitch.

- **The phone camera bug** (`engine3d.js`): while a finger turns the camera, the camera listens to the whole page, so the finger on the move stick (or a tap on Jump) was read as turning the camera too: the view jumped between the two fingers, and letting go of the stick could let go of the camera. Now only fingers that started on the 3D picture count.
- **16 × 16 km** (`js/world/terrain.js`, new): a tile is about a metre, so 16 384 tiles each way, 1 024 × 1 024 pieces of 16 × 16. **Nothing like that is stored**: the land is worked out from the world's **seed** (from its id, the same on every device: only + − × ÷ and floor, no sin, so every browser gets exactly the same land; `settings.seed` can set another, `settings.km` 32 or 64 later). In the middle, as before: your island and the mainland (steps, the farm, the lake, the mountains). Round them, across a ring of sea, **three sand causeways** (east, west, north) lead to **the open land**: continents and other seas, rolling hills (gentle near home), **mountain ranges** with rock and snow (never near home), **rivers** winding to the sea, **lakes**, **forests** (deep green), **dry golden lands and deserts**, **cold pine lands**; trees, pines, bushes, flowers and rocks where they'd grow, and now and then sheep, cows, deer, foxes or an alpaca.
- **Smooth hills**: the open land isn't steps (you'd have to jump every 35 cm): each piece has its heights at its corners (`makeSmoothGround`), drawn with the same soft flat-shaded look and the grass tinted by where it is; you walk up and down it (too steep: find another way, or jump). Raise and lower work on it too (soft mounds, 18 steps up or down), and paint.
- **Streaming** (`view.js`): only the pieces near you are shown (Low 3 each way, Medium 4, High 5: 49 to 121 pieces); as you go, new ones come (a few milliseconds' worth each picture, nearest first, so no stutter) and the ones you've left are put away (their animals stopped). Changed pieces you haven't saved yet are kept until they are.
- **Far off**: one light mesh of the far-off land (a point every 16 tiles, out to 300 to 600 tiles: mountains on the horizon), with a hole where the proper pieces are, and the mist from past the near land to its edge. **Trees**: the real models on the pieces right round you (2 each way; phones 1), simple light ones further off (about 60 triangles a tree), little flowers only near; grass tufts only near. Everything of a kind is drawn in one go (instancing). Budgets are still met (High about 770 000 triangles, 350 draw calls with the far land in view).
- **Only changes are saved**: a new world saves only **your island** (4 pieces; it was 36). The first time you change a piece of the open land (or the mainland) it's **added** (`Server.addChunk`); after that it's saved carefully as before. A smooth piece keeps its tiles, your things, what grew there and any raised or lowered spots (`lift`); its heights come from the seed. A world keeps up to **400 changed pieces** (each under 65 KB). **Database: update 34** (`supabase/updates/update-34-big-world.sql`): pieces anywhere in a 64 × 64 km world (−2048 … 2047) and 400 per world (was ±16 and 64). Until it's run, changes far out can't be saved (the app says so).
- **Older worlds**: they open in the big world as they are; once, the causeways onto your beach and on over the sea are added where it's still sea (`settings.big = 2`). The mainland pieces they saved stay theirs. **Make the world bigger** is gone (it's big from the start).
- **Where things are, quickly** (spatial index): what can stop you is kept by piece, so walking only checks the pieces round you, not the thousands of trees in view.
- **Precision**: positions are worked out in double precision; the open land is drawn round each piece's own corner, so far from the middle the graphics card only sees small numbers (no wobble). At 16 km everything else is still accurate to about a millimetre; for 32 to 64 km, things will be drawn round their piece the same way.
- **Fast travel: the Map** has **Near you** (as before), **This area** (2 km round you) and **Whole world** (16 km: the land from far off, hills shaded, your places, Home and You). Tap anywhere and **Go here**: the land there is made ready, and you're there (the nearest spot you can stand on); **Go home** takes you back. Named places work anywhere in the world.
- **How far you see** (⋮): Near, Normal or Far (one piece less, as set, or two more; kept on the device). Changes at once.
- **For later**: vehicles, trains, boats and aircraft (fast travel and the boat are the start), compressed (KTX2) textures (our textures are small; it needs the Basis transcoder), real mountain and building models, towns, a new seed for a new world.
- *Checks*: `steps74` (new, 33: only your island saved, 16 km, the shown pieces and the far land, within the budget, the same seed the same land and another seed other land, smooth land, all kinds of land, the causeway east walkable, the map's zooms, fast travel ~1.5 km and the land at home put away, a lantern and a raised mound out there saved as one added piece and there when you come back, How far you see, walking checks only what's near, a stick finger never turns the camera), `steps59` (4 pieces), `steps67` (an old island in the big world: 4 pieces; painting far out adds one; no Make the world bigger), `steps61` (counts your island's things).

## 48. Tidier code, type checking, and the graphics add-ons (December 2026)

The product owner chose: keep plain JavaScript (no framework), tidy it up, add type checking, stay with Three.js and add graphics add-ons.

- **Tidier**: World's screen (`world.js`, 4 400 lines) is now eight files by topic, ordinary scripts loaded in order by `hello.html`: `world.js` (opening, the screen, the starter world), `world-look.js` (your look, photos), `world-build.js` (Play and Build, saving), `world-map.js` (the maps), `world-coins.js` (coins, quests, the hotbar), `world-things.js` (your things, models, rules), `world-together.js` (friends), `world-home.js` (the island's look, pets, your home, rooms, comfort). Nothing in them changed, only where it is.
- **Not Vite (yet)**: a bundler like Vite only works with modules, and Sunrise's main app is about 95 ordinary scripts sharing their names; using it would mean changing all of them (most of a rewrite). The World modules already load only when World opens. If loading speed becomes a problem, the next step is shrinking (minifying) each file when the website is built, not a bundler.
- **Type checking** (`npm run check`: TypeScript reading the JavaScript, `tsconfig.json`; TESTING.md): World's 18 modules check clean (112 problems at first: all ways of writing that the checker couldn't follow, not bugs; fixed with small notes). The screen's scripts and the rest of the app can be added a few files at a time.
- **Graphics add-ons** (all from Three.js 0.187's own add-ons, copied into `js/vendor/three/` and in the import map; no other library needed):
  - **Soft shadows where things meet** (ambient occlusion, `GTAOPass`, from the picture's depth so nothing is drawn twice), a **gentle glow** on things brighter than white (lamps, glowing parts; `UnrealBloomPass`) and the final colour (`OutputPass`), through `EffectComposer`. **Computers**: all of it. **Tablets**: the soft shadows at half size, no glow. **Phones**: none (the picture's drawn straight, as before). Devices drawing in software (no graphics card) skip them; `localStorage` `sunrise-world-effects` = `on` / `off` forces them (tests).
  - **Soft room light** (`RoomEnvironment`, a little): shiny things, gold, metal and glass look it (computers and tablets).
  - **Smooth hills**: the open land is shaded smoothly, its colours fading from tile to tile (grass into sand into forest), and across pieces with no seams.
  - **A fine grain** on all the ground (worked out on the graphics card, no pictures to download).
  - **Wind**: grass tufts, flowers and leaves (the real trees' and the code trees') sway, each a little differently.
  - Draw calls are now counted for the whole picture (effects and all): still within the budgets (a computer with everything on, by the cottage: about 280 draw calls, 770 000 triangles).
- **Honestly**: the effects make it softer and more solid, but the biggest step to "less low poly" is still **more detailed models and textures** (next: the free packs, compressed so they still load quickly).
- *Checks*: `steps74` (now 37: the wind runs; soft room light; effects off on the test computer; forced on, the passes are there and it's within the budget), `steps67` (looks for the lamp that's there after the island's drawn again for the season).

## 49. Two layers: your own land and the big world (December 2026)

The product owner chose a two-layer world (from another AI's suggestion, checked here first): a big shared world to explore and meet people in, and each person's own land to make their own. In the big world, **everyone near you can see you**. Clans and villages: later (below).

- **Your own land** (`terrain.js` `makePersonalLand`): **256 × 256 tiles** (16 × 16 pieces, about 250 m), yours to change as before: your island and the mainland round it in the middle (the farm, the lake, the mountains; the causeways), and **sea all round to the edge** to paint new land on (a changed piece is added to your world, as before). Your home and its rooms, Build, visiting friends and building together: as they were. No far-off land at home; empty sea pieces cost nothing to draw.
- **The big world** (`makeLand(…, { big: true })`): **8 × 8 km**, **the same for everyone** (one seed: `sunrise-big-world-1`), the land from part 47 (hills, mountains with rock and snow, forests, rivers, lakes, deserts, other seas, things growing, animals now and then), with **a town in the middle**: a round paved plaza with a fountain, four benches, lanterns, tulip beds, rose arches on the roads, and **roads** out north, south, east and west; a gazebo and a few sheep nearby. **To explore, not to change** (no Build; `readOnly`). The Map: Near you, This area (2 km), Whole world (8 km), Go here, **Go to the town**. Where you were is kept on the device for next time.
- **Travel**: **Explore** (down the right, a mountain) takes you to the big world; there it's **Home** (a house), back to your land, from anywhere. ⋮ → Back to my island works too.
- **Everyone near you** (`world-together.js`): the big world has **a live channel for each square km** (`world:big:<x>:<z>`); you join the one you're in and move to the next as you go, so nobody gets the whole world's comings and goings. Of the people in it, you see the ones **within about 60 tiles, the 20 nearest**, and **never anyone you've blocked**; names over heads and gestures (👋 🎉 ✨ ❤️ 😂) only, **no typing**. Top right: "Near you: Alex, Robin +3". **Database: update 35** (`update-35-big-world-together.sql`: anyone logged in can use the big world's channels; nothing stored).
- **Not yet** (for safety and for later): reporting someone from the world (blocking works now, from chat), hiding you from people who blocked you (only they know: needs the server), a limit on how many share a square km (Supabase's live channels have limits: a busy world may need a paid plan, or splitting a square km into groups).
- **Later: clans and villages** (the product owner's idea): friends form a clan or village with a name and a flag; a shared village plot in the big world they can build on together (the only editable part of the big world), its own spot on the map, a village board; maybe village quests. Needs: who can join and leave, who decides, what happens when someone leaves, moderation of names and builds.
- *Checks*: `steps74` (rewritten: your land and the big world, 43), `two75` (new, two windows: two people who aren't friends meet in the town and see each other; one travels far and they don't), `steps67` (your land is 256 tiles across).

## 50. Leafy trees, potted shrubs and a leaf pattern (December 2026)

The product owner's picture showed trees like smooth green blobs and pointed green cones in pots.

- **Why they looked like that**: the two "round" tree models have crowns of a few smooth balls with no leaves on them (and we'd smoothed them further); the pots were KayKit City's chunky low-poly "bush"; every leaf was one flat colour.
- **Leafy trees** (`nature.js`): on computers and tablets the trees are only the two leafy leaf-card trees (little leaves in clusters; the round blob trees are left out). They're about twice as heavy, so they're on the pieces near you (computers 2 each way, tablets 1); further off, the light trees. **Blossom trees**: their pink and lilac aren't mixed with the sunny yellow-green any more (that made them grey-white): a richer pink and lilac; green leaves keep the sunny tint.
- **A leaf pattern** (`engine3d.js` `leafy`, on the graphics card): leaves without a picture of their own (phones' trees made in code, pines, bushes, far-off trees) get clusters of little leaves, each a touch lighter or darker, with soft shade between them (not lines: the first try looked like dragon scales). Small changes to a material (grain, wind, leaves) can now be stacked on one material (`patch`).
- **Potted shrubs** (`pottedShrub`): `city.bush` (on every starter island, by the cottage) is now a round soft bush (Isa Lousberg's, the same maker as our other bushes) in a terracotta pot with a rim and soil, made in code; its name in Build: Potted shrub.
- **House plants** (Build → Decorations; CC0, Isa Lousberg, Poly Pizza): a **monstera**, a **succulent bowl**, a **pothos** (`assets/world/plants/`), for your home's rooms.
- Budgets still met (a computer by the cottage: about 240 draw calls, 900 000 triangles; a phone on Low: about 90 and 60 000).
- Tests: World now takes longer to open on the test computer (more detailed trees, drawn in software), so World tests wait up to 90 seconds for it, and each test page may take 180.
- *Checks*: `steps74` (45: the potted shrub, the house plants).

## 51. Only leafy trees (December 2026)

The product owner: "remove all these weird blob trees, replace them with the trees with leaves". The blobs were the light trees made in code: further off on computers and tablets, and all of them on phones.

- **Near you**: the leafy trees, everywhere. **Phones**: lighter copies of the same two trees (`leafy_a_lite.glb`, `leafy_b_lite.glb`, made by Sunrise: the trunk simplified with meshoptimizer to a fifth, two thirds of the leaf cards, 256 px pictures: about 1 250 and 1 750 triangles, not 3 200 and 5 600; about 370 and 470 KB).
- **Further off**: a picture of each leafy tree (made once when World opens, on its own renderer: the leaves and the trunk separately) on two cards crossed like an X, 8 triangles a tree; the leaves tinted each tree's colour like the real ones (blossom, autumn…), lit like the ground so they darken at night. From a distance they look like the real trees.
- **Far-off bushes**: the real bushes (the two lightest), not balls made in code.
- Budgets still met: a computer looking over the island about 300 draw calls, 910 000 triangles; a phone on Low about 100 and 95 000.
- *Check*: `steps74` (46: leafy near you, pictures further off, no blob trees).
- **Fix (after 51)**: where you were is kept on the device; from when your own land was 16 km, it could be far past your 256-tile land's edge. World then opened with the land loaded round that far spot and the camera there, but you by the cottage: only sea in the map and the little map. Now a spot past the edge is forgotten (you start by your cottage), and the camera only goes back to where it was if you do too. *Check*: `steps74` (49).
- **Fix (walking)**: you were stopped by thin air near a street lamp and round the fountain. Where a thing stops you was its whole box, so a lamp's arm over the path made a wall under it, and the round fountain stopped you at square corners. Now only the part of a model lower than your head stops you (the model measured in 24 slices, once), so you walk under a lamp's arm or a sunshade; the fountain stops you at its round edge. *Check*: `steps74` (52).

## 52. Painted ground, rocky slopes and a softer sky (February 2027)

The product owner showed a picture of a lush, painterly path through a meadow (soft dirt path, brushy grass, rock, warm haze) and asked for terrain like it. Step 1 of 2 (step 2: lots more plants growing low on the ground, and winding paths, once the Blender bushes are done).

- **Painted ground** (`js/world/paint.js`): three little pictures painted in code when World opens (the same on every device, nothing to download): **grass** (brushy blades in clumps, sunny and shadowed), **bare ground** (dirt with grit and pebbles) and **rock** (layers with lit edges, cracks, a little moss). They're laid across the land on the graphics card and shade the ground's own colours (so themes, biomes and seasons still show). Each point of the ground says how bare it is (grass 0, dirt, sand, soil and gravel 1, paving and floors 2: just the colour), and the edge between grass and bare ground is made uneven, so paths have soft, natural edges, not squares. Your island (the steps) has the painted grass and sand too.
- **The open land**: a deeper, richer green; paths are warm dirt; the town's plaza is pale gravel (stone tiles) and its roads dirt.
- **Rocky slopes**: the steeper slopes (the mountains' sides) show rock, on the side they face; big rocks (1.3 to 2.5 times the size) lie on steep ground in land worked out from the seed (the land near home and pieces you saved keep what they have).
- **The air**: a soft haze from about 12 m away (far things paler and warmer), then the fog as before; the **sky** has soft painted clouds that drift (lavender undersides; peach at sunset, dim at night, a sky full of grey cloud when it's cloudy or raining) and a warm glow round the sun. Phones: fewer layers of cloud. Where the picture is drawn without a graphics card (test computers), no clouds: too slow (localStorage `sunrise-world-clouds` = `on` shows them anyway).
- **Fix**: travelling (Map → Go here) to high ground (a hill top or mountain over about 9 m) didn't work: where you can be put was measured from sea level, not from the ground there.
- *Checks*: `steps74` (55: the painted ground on both kinds of land, rock on slopes, clouds; a stone plaza with dirt roads).

## 53. Lush ground and winding trails (February 2027)

Step 2 of the painterly look (section 52).

- **Lots more on the ground** (view.js, the little extras: decoration only, never saved, you walk through them): grass in **lush patches** (up to about 7 tufts a tile where it's lush, 1 where it's thin; less in deserts and the cold), **flowers in patches**, one kind to a patch and the kind changing across the land (the Blender daisies, tulips, lavender, hydrangeas); next to a path, sand or paving the grass and a flower or two **spill over the edge**. On the open land near you (computers and tablets): **small bushes** (the Blender ones) in the lushest places and along the paths, and **ferns** on the forest floor. Fewer further from you; flowers no longer throw shadows (hundreds of them).
- **An allowance**: the extras' triangles at most (phones 25 000, tablets 170 000, computers 380 000); over it, every kind is thinned out evenly.
- **Winding trails** (terrain.js, the big world only: your own land stays as you made it): dirt paths about 2 tiles wide across the grass, where a soft noise crosses its middle (like the lines on a map of hills: they wander, cross and meet, and never just stop); two sizes of them, never up steep slopes or high up. Trees and bushes don't grow on them. Not on the far-off land or the Map (too thin to see there).
- **Known (not new)**: in thick forests and woods of the big world, the leafy trees near you come to over a million triangles on computers (about 3 to 4 million with their shadows) and about 130 000 on phones: more than the budgets. Next: fewer real trees near you there, more of the pictures.
- *Checks*: `steps74` (57: trails, grass and flowers near you); `steps61` waits up to 20 s for "changed somewhere else".

## 54. The big world reworked: one land, mountain ranges and valleys (February 2027)

The product owner: "I want the lands to be connected together, not just on an island, almost like an adventure RPG kind of map, with unbalanced hills and mountains. The image I sent you is like a valley between two mountains. I just need the terrain as realistic as possible."

The big world's land (terrain.js, `bigShape`; your own land is unchanged):

- **One land**, joined up all the way across: no more continents split by seas. The sea is only round the world's edge (its last 400 m or so), so the world ends at a coast, not a wall.
- **The lie of the land**: low plains here, high uplands there, bent so nothing runs in straight lines.
- **Hills**: big in some places, gentle in others; knolls and hollows everywhere, so nowhere is quite flat. The low ground levels out into flat plains and valley floors.
- **Mountain ranges**: long chains winding across the land between its regions (two sizes of them). Each has a broad base with foothills and craggy ridges and peaks on top, with valleys between the ridges. They are up to about 270 m high, with bare rock above about 125 m, snow above about 165 m (lower where it's cold), and bare rock instead of sand on desert mountains. Gentle round the town; the ranges start about 300 m out.
- **Rivers** wind along the low ground, each in its own wide, gentle valley; **lakes** here and there.
- **How much of each**: about a quarter low plains and valleys (under 10 m), a quarter hills (10 to 30 m), a quarter uplands (30 to 120 m) and some mountains (over 120 m).
- **The town**: still flat, with meadows round it (no cold pine lands or deserts within about 1 km).
- **Smoother noise**: the hills and mountains use a smoother kind of noise (gradient noise), which gives slopes rather than squares. As before, the noise uses only + − × ÷, floor and square roots, so every device works out the same world.
- **The far-off land** reaches further (computers about 900 m, tablets 640 m, phones 380 m). On computers it is in 8 m squares instead of 16 m, so mountains aren't faceted. Its steep sides show rock, as they do up close.
- **The haze** builds up more slowly with distance, so mountains a few hundred metres away keep their colours and only the far ones fade. The fog starts further out in the big world.
- **Pieces saved in the big world** (none yet: it's look-only) would keep their tiles; the heights under them come from the new land.
- *Checks*: `steps74` (57). Its "live channel" check now works out the square km from where you are, not the spot you aimed at (up to 40 tiles apart).

## 55. Your own land reworked: 2 km round your island, and stones (February 2027)

The product owner, after section 54: "where are the stones, I only see hills; also I meant my island rework, not the world map". Decided: your island stays as it is, and the land round it is reworked; your land becomes 2 × 2 km; the big world keeps section 54.

- **Your land** (terrain.js, `makePersonalLand` → `makeLand` with `personal`, `homeShape`): 2 048 × 2 048 tiles (128 × 128 pieces), worked out from the world's own seed (`seedOf(world id)`: each world different, the same on every device; a friend's land when you visit them). Only pieces you change are saved, as before (the server allows pieces anywhere from update 34).
  - **Your island** (the 4 pieces, steps and all) is unchanged, in a **lagoon**, with a beach round it from about 21 to 30 tiles out; the **causeways** go on east and west over the lagoon at path height to the land.
  - **A valley** runs east and west through the middle, between **two mountain ranges** about 340 m north and south. They always have a broad base, with ridged peaks and passes on top, about 80 to 200 m high.
  - Further out: low plains and uplands, uneven hills, more ranges, a river in a wide valley, lakes, and the **sea** round the edge (the last 160 m).
  - Gentle near your island; an **open meadow** there (fewer trees within about 170 m), forests further out; meadows (no cold or dry lands) within about 300 to 700 m.
  - The old mainland (`worldMainland` in world.js) isn't made any more. It is kept only to fit **pieces saved before** onto the new land (`land.adopt`, in view.js when the saved pieces are read). A tile you changed is kept; the rest, and the heights, come from the new land. Things you put down are kept; things the old mainland made are swapped for the new land's. The piece is saved in the new form the next time you change it.
  - **Far-off land** at home too (it's big now). **Map** → "All your land" shows the 2 km.
- **Stones** (both worlds, `stones` in terrain.js, with their own random numbers so nothing else moves):
  - boulders in little groups (a big one with 1 to 4 small ones round it), more on slopes and high up, now and then in a meadow;
  - big rocky outcrops (about 3 to 5 times the size) on the steepest ground;
  - cliffs (very steep ground) are bare rock tiles.
- **Far-off land**: computers see about 640 m in 8 m squares (900 m was over the budget at home); its grass is the same deeper green as up close.
- **Budget at home** (computer): about 950 000 triangles with shadows. The meadow round your island has fewer trees; the leafy trees are still most of it.
- *Checks*:
  - `steps74` (60: 2 km; joined-on smooth land; the valley between two ranges; stones; a piece saved before fitted on; paint sand on the land and it's saved);
  - `steps67` (42: the mountains in the north with rock; the farm and ducks checks are gone).
  - Test pages may now run up to 240 s (`tests/run.ps1`): World at home draws more on the test computers.

## 56. Your island on the land, and a valley path (February 2027)

The product owner, with a second picture (a dirt path between rocky banks, thick with flowering bushes in white, red and yellow, tall grass clumps and thin-trunked trees): "why am I surrounded by water, I want land. Go online and look at some real nature places to build the map." From real places (scree and talus: the rocks that fall from a cliff pile up at its foot, the biggest lowest down; high meadows above the tree line have no trees; rocky valleys are lush where water runs):

- **No water round your island** (terrain.js, `onLand` in `adopt`; the map's look too): where your island's tiles are still the sea and the beach it was first made with, they're grass. What you changed stays, and nothing is saved until you change that piece. The dock it was made with is put away (there's no water for it); paint water to make a pond. The land round your island is level with its grass and rises gently from about 22 to 90 tiles out, all grass (no beach). Your island's grass is the same deeper green as the land (`deep` in makeGround).
- **The valley path**: a winding dirt path from your island's east and west sides along the valley, out to about 900 m each way.
- **Path edges like a garden walk** (view.js, the extras on the open land): more tall grass, flowers of several kinds mixed in little clumps, and many more small bushes; rocks by the edges here and there (terrain.js `stones`).
- **Fallen rocks**: at the foot of steep ground.
- **The tree line**: from about 80 m up (your land; the big world from about 80 too), fewer trees the higher you go, and none above about 120 m, only rocks.
- **Less water**: your land's low ground is never under water (flat meadow); lakes are fewer and smaller; the coast at the very edge is only about 70 m.
- *Checks*: `steps74` (60), `steps61` (painting sand on the island's grass; tapping water to say "things go on land"), `steps67`, `steps60` and `steps72` paint a pond south of the island (and put the dock back in it) for the boat, the dock walk and the duck.

## 57. A lane like the picture (February 2027)

The product owner sent the flowery-path picture again ("look at game nature places as reference, like this image"). What it has: the path sunk between banks, flowering bushes in clumps on the banks, tall grass, rocks, trees close by framing it, and a blue sky.

- **The valley path** (terrain.js, `valleyGap`): sunk about 0.3 m, with gentle banks about 1.9 m high, 1.5 to 7.5 tiles out. They're gentle enough to stay green; the rock is boulders on the banks, 1.6 to 3.2 tiles from the path (`stones`). They start from about 34 tiles from your island.
- **Trees** (`pathTrees`): about every 10 m, now one side and now the other, 3 to 5 tiles from the path. Other trees keep 7 tiles back, so the lane stays open.
- **By any dirt path out on the open land** (view.js, the extras):
  - flowering bushes (the Blender hydrangea and blossom bushes, in white, cream, red, coral and yellow, no shadows: there are hundreds) on the edges and up to 3 tiles out;
  - flowers mixed in little clumps;
  - tall, bright grass clumps.
- **The day sky**: a clear blue top (0x4f97ec) and a warm white horizon (no more peach); more cloud (cover 0.5).
- **Real leafy trees** (and bushes, rocks: everything with a picture further off) on computers only in the pieces right round you (`TREES`, 1), like tablets. Further off: their pictures. The grass and flowers still reach 2 pieces. About half the triangles: a computer on the lane about 690 000 with shadows (it was 1.2 to 1.4 million), so the "Known" forest problem in section 53 is fixed.
- New: [SUNRISE_NATURE_ART.md](SUNRISE_NATURE_ART.md), the product owner's art direction for all nature work (Painterly Storybook Nature). Next: its section 17, a small benchmark scene, before the style goes across the whole world.
- *Checks*: `steps74`, `steps67`, `steps61`, `steps60`, `steps73` pass.

## 58. Plan: the Painterly Storybook Nature benchmark (next)

From [SUNRISE_NATURE_ART.md](SUNRISE_NATURE_ART.md) section 17. Decided with the product owner: the benchmark is **its own place**; this session builds the scene, and the Blender session makes the models; today's lane, sky and trees stay as they are.

**The place**: about 128 × 128 m, opened from World's ⋮ menu ("Nature preview"), like Explore. You walk round it as yourself; your land and the big world are untouched. It holds:
- a winding dirt path;
- a gentle slope;
- a pond fed by a little stream, with a stone bridge over the stream;
- rock formations;
- the storybook cottage;
- trees, bushes and flowers in layers, laid out by hand to match the reference pictures (not scattered).

**This session (the scene)**:
1. The place itself: its land, shaped by hand (smooth heights, editable), and the layout.
2. **Ground that blends**: each corner of the ground holds how much grass, soil, sand, stone, moss and gravel it has (not one letter a tile), blended in the shader with painted textures, so edges are soft and never square.
3. **A natural paint brush**: size, strength, a soft edge, blending, previews of each material. Raise and lower keep it looking right.
4. **Water**: soft moving ripples, colour deeper in the middle, see-through shallows and a soft edge at the shore, lily pads and reeds.
5. **Ground cover in layers**: moss, short grass, tall grass by rocks and trees, wildflowers in clusters, ferns under trees, shorter grass on the path.
6. **Light**: warm sun, soft shadows and contact shadows, a soft sky, distance haze.
7. **A speed readout** (FPS, draw calls, triangles) and real browser screenshots, for computers and phones.

**The Blender session (the models)**: `tools/blender/models/<name>.py` → `assets/world/sunrise/<name>.glb`, as in [BLENDER.md](BLENDER.md). Each has variations, a lighter copy for phones or far away, painted textures, mostly matte, and is checked in the game.

| Model | How many | About (triangles) | Notes |
|---|---|---|---|
| Broadleaf trees | 3 variations | 3 000 to 6 000; light copy about 800 | Curved branching trunks with bark, leaf clusters (no balls), irregular outlines, a few greens; sway in the wind |
| Flowering trees | 2 (coral red, white) | 3 000 to 6 000 | Like picture 1's red-blossom trees |
| Large ancient tree | 1 | up to 10 000 | Like picture 3: a huge, buttressed trunk with moss |
| Flowering shrubs | 3 (white, red/coral, yellow) | 400 to 900 | Layered leaves with real flower heads, as in picture 1 |
| Rocks | about 6: small, medium, large, a flat slab, 2 outcrop/cliff pieces | 200 to 1 500 | Weathered edges, cracks, moss on top; the outcrops stack into banks |
| Stone bridge | 1 | 2 000 to 4 000 | An arch over a stream about 4 m wide |
| Storybook cottage | 1 | 8 000 to 15 000 | Like picture 2: timber frame, steep tiled roofs, flower boxes, a chimney; modular parts later |
| Ground plants | moss patch, small leafy plants, fallen leaves, wild grass | 20 to 200 | Thousands are drawn: keep them tiny |
| Water plants | lily pads (some flowering), reeds | 20 to 150 | For the pond |
| Rustic wooden fence | straight, corner, gate | 200 to 600 | Like picture 2 |

Until a model arrives, the scene uses today's models in its place.

## 59. Diagnosis: why World looks like a tech demo (December 2026)

For [SUNRISE_NATURE_RENDERING.md](SUNRISE_NATURE_RENDERING.md) section 1, compared with the reference pictures (`docs/art-references/nature/`, especially `0-before-river-trench.png`). Each cause, then what's done or planned. "Preview" means the Nature preview place only (section 60), until it's approved.

| Area | What it is now | Why it looks wrong | Change |
|---|---|---|---|
| **Lighting** (engine3d.js) | Sky light (hemisphere) 1.6 to 1.8, sun 2.2 to 2.4, ACES tone mapping, exposure about 1.05 | The sky light is nearly as strong as the sun: almost half the light comes from everywhere at once, so there are hardly any shaded sides; everything is flat and washed out | Preview: the sky light at 45%, the sun at 150% and warmer, exposure 92% (the "storybook" theme's `light`) |
| **Colours** (themes) | Meadow greens 0x93d873 and others: lime pastels, made brighter still by ACES | The ground is "excessively bright green" | Preview: natural forest and olive greens (`storybook` theme) |
| **Terrain material** (paint.js) | Vertex colours per tile and corner, times painted grass, dirt and rock pictures; rock on any slope over about 18 degrees, in horizontal layers | Rock stripes all over gentle banks and cliffs; colour changes by tiles | Done everywhere: weathered stone without layers, only on slopes over about 35 degrees. Next: ground that blends materials by amount at each corner (not one letter a tile), moss, and slope and height rules |
| **Grass** (nature.js `grass`, the Blender tufts) | 18 to 20-triangle tufts of a few stiff blades, scattered in thousands | "Scattered sharp spikes", high contrast against the ground | Next: softer, wider, bent tufts in several shapes (Blender), denser near you with the ground's own grass picture blending them in |
| **Trees** (the leafy leaf-card trees) | Two models, narrow canopies; real ones only in the pieces round you, pictures further off | Repetitive, too little mass; nothing sets the scale | Next (Blender session): broadleaf families with wide irregular canopies, five or more of each, large old trees |
| **Distribution** (terrain.js `things`, view.js extras) | So many tries a piece by biome; extras by noise patches | Looks evenly scattered; bushes lined up along paths | Done: path bushes in separate clumps. Next: forests with edges and clearings, undergrowth under trees, riverbank plants ([SUNRISE_NATURE_GENERATION.md](SUNRISE_NATURE_GENERATION.md)) |
| **Rivers and lakes** (terrain.js) | Channels cut 3 m deep within a couple of metres; lakes only below 10 m (a hard cut) | Trench walls; 11 m cliffs at some lakes | Done everywhere: a wide level floodplain and a shallow channel about 11 m across; lakes fade out with height. Steep water edges in a sample land: 392 to 717 down to 3 to 18 (those left are small, where the valley path meets a river) |
| **Water** (engine3d.js `makeWater`) | One flat light-blue plane with small waves | "Flat solid blue" | Done everywhere: depth from a map of the ground under the water near you: see-through turquoise shallows, deeper blue in the middle, soft shore foam, moving ripples of light. You can wade into water up to about a metre deep (walk.js, slower). Next: a sky reflection (Fresnel), flow in rivers, ripples where you walk, lily pads; a cheaper version for phones |
| **Sky** | A painted gradient with clouds in the shader, plus round white 3D puff clouds | The puffs look like balls | Preview: no puffs (the painted clouds stay) |
| **Distance** | Far-off land in 8 m squares, soft haze | Mountains look like empty green meshes | Next: colour and saturation fading with distance, darker forest patches, rock and snow from slope and height on the far land |
| **Rocks** | Three CC0 rock models | Plain, repeated | Next (Blender session): weathered families with moss, formations |

**What the current setup can't do well** (recommendations):
- **Light through trees**, soft ambient occlusion and reflections: possible with three.js post effects, but costly on phones. Use them on computers only (Graphics → High), with baked shading in the models for everyone.
- **Real erosion and drainage** for every piece as you walk: too slow done live. Work it out once for large areas in a background worker and keep it, as SUNRISE_NATURE_GENERATION.md section 10 says.
- **The test computers have no graphics card** (screenshots there run at 1 to 3 frames a second): real speed has to be measured on your own computer and phone. The preview shows frames a second, draw calls and triangles.

## 60. The Nature preview (benchmark, first version: December 2026)

World ⋮ → **Nature preview (try the new look)**. A place of its own (`worldGoBench` in world.js; `makeBenchLand` in terrain.js).

- **Where**: 256 × 256 tiles. The place itself is the middle 128, laid out by hand; round it are wooded hills, then the far-off land.
- **Not saved**: Build works (paint, raise and lower, put things down), but nothing is saved, and it's fresh each time. It has no live channel (just you) and no rooms; its cottage is to look at.
- **What's in it** (`benchShape`, `benchObjects`):
  - a gentle slope down to the south;
  - a winding dirt lane west to east, a little sunk between gentle banks;
  - a stream from the woods in the north in a shallow valley, under the bridge (for now: the lane at path height with stone railings), into a pond (shallow at the edges, about 1.7 m deep in the middle);
  - the cottage by the pond, its garden path, fence, flower beds and a picnic table;
  - tree groups (woods in the north, groups and single trees in the meadow, kept off the lane, an ancient tree by the stream);
  - rock formations (a big rock with smaller ones round it) on the lane's banks, along the stream and in the woods;
  - reeds round the pond, and ferns, logs and mushrooms in the woods.
- **Its look** (the `storybook` theme in engine3d.js, only here): natural forest and olive greens; sky light 45%, sun 150%, exposure 92%; no round puff clouds.
- **Speed readout**: frames a second, draw calls and triangles, once a second (`worldStats`). On the test computers (no graphics card): 160 to 225 draw calls, 510 000 to 570 000 triangles.
- **Brush** (everywhere: Build → Paint, and Raise/Lower; build.js):
  - Small (1 tile), Medium (3) or Big (5), Light or Full;
  - a soft edge: towards the brush's edge only some tiles are done, each tile with one fixed number for the stroke, so passing nearer does more; together with the ground shader's uneven edges, a painted path gets a natural edge;
  - the paint buttons show their painted textures.
- **Also, everywhere** (defects, not the new style):
  - the water's depth look, and wading;
  - rivers without trenches, and lakes without cliffs;
  - rock without stripes, only on steep ground;
  - path bushes in separate clumps.

**Still to do for the benchmark** (see section 59):
- the Blender models (broadleaf tree families, shrubs, rocks, the stone bridge, the storybook cottage; section 58);
- softer grass;
- ground that blends materials;
- a sky reflection on the water, and ripples where you walk;
- far-off colours;
- the five acceptance screenshots (a forest path, a meadow, a riverbank, a view from a hill, by the cottage), before and after.

Nothing spreads to the whole world until the product owner approves.

**Also set**: [SUNRISE_NATURE_RENDERING.md](SUNRISE_NATURE_RENDERING.md) (the visual overhaul) and [SUNRISE_NATURE_GENERATION.md](SUNRISE_NATURE_GENERATION.md) (rule-based generation in layers: data maps, drainage, biomes, placement rules, developer views, starting templates for your land; it isn't applied to saved worlds until keeping user changes is worked out). Its first step, after this benchmark: geography and water for one benchmark region, then biomes and vegetation, a screenshot after each layer.

## 61. Each model on its own, nothing changing round you, forests, and speed (December 2026)

The product owner: each different tree (and each model with variations) should be its own thing to put down; things round you change when new land loads; the trees are too far apart (a forest); it's laggy. The benchmark (section 60) is paused for this.

- **Each model on its own** (view.js `variantOf`, nature.js `natureVariants`):
  - Build → Nature lists every model by name, with its own picture: 12 trees (broadleaf, tall broadleaf, oak, birch, willow, cherry blossom, apple, maple, ancient, dead, two leafy), 2 pines, 4 bushes, 8 rocks, 5 flowers, 5 logs and 3 stumps;
  - the id says which model, e.g. `nature.tree@willow`. A model is known by its name (from its file), so a phone, with its lighter set of trees, shows the same tree or a similar one;
  - the mixed ones ("Mixed trees" and so on: any model, picked by where it is) are still there, and everything already placed is unchanged.
- **Nothing changes round you as land loads**:
  - A tree's (or bush's, rock's…) model and colour come from where it stands. Before, it came from its place in a list and a running sequence of random numbers, so trees round you changed when a new piece loaded, or when a tree changed from its far-off picture to the real model.
  - The ground plants' allowance is now given out a piece at a time, by distance (before: shared over everything loaded, so loading a piece thinned plants everywhere).
- **Forests** (terrain.js `forests`, your land and the big world): a forest map (soft noise; more in forest lands, less where it's dry; open meadow within about 30 to 90 m of your island and along your valley path). Inside a wood, a tree in almost every 3.4-tile cell, the oldest and biggest deep inside, smaller at the ragged edges; clearings where the map dips; a lone tree now and then in a meadow; pines where it's cold or high. The old even scatter of trees is gone in the new lands.
- **Real trees in a circle round you** (computers 24 tiles, tablets 20, phones 16); further off, their pictures (before: the whole 3 × 3 pieces).
- **Speed**:
  - Measured: making a piece of land takes about 1.2 ms; the far-off land about 70 ms when it's worked out again (every 100 m or so). So the lag is drawing the frames (the graphics card), which the test computers can't measure.
  - At High: up to twice the screen's pixels, the soft-shadow (ambient occlusion) and glow effects, and 2 048-pixel shadows.
  - Now, when it's under 28 frames a second for 3 seconds, it goes one step lighter: first the effects off, then fewer pixels (down to 80%), then no sun shadows.
  - ⋮ → **Show speed** shows frames a second, draw calls, triangles and how many steps lighter it went, in any world.
  - `shown.timings()`: how long each job round you takes.
- *Checks*: `steps74`, `steps61`, `steps76` (16) pass.

## 62. Smaller maps: your island 128 m, the shared world 1 km (December 2026)

The product owner's revised direction: Sunrise World is mainly a creative decorating, landscaping and social game, not a huge open-world adventure. Animal Crossing is the reference for your island's scale and freedom. Quality over size; no big empty land; the architecture stays able to grow; no saved world deleted or shrunk without a plan.

- **Your island** (terrain.js `islandShape`, `makePersonalLand`):
  - **Size:** 128 × 128 m (8 × 8 pieces, tiles -48 … 80, your house in the middle), with about 100 m of land across.
  - **Shape:** an uneven coast with beaches, the sea shelving down beyond; gentle hills and a higher hill to the west; a pond north of your house with a little river from it to the east coast (shallow: you can wade over).
  - **Growing things:** woods in clusters (a smaller forest map than the big world's), open meadow round your house to build on, stones.
  - **Each world** has its own (from its seed).
  - **Growing later:** room to grow to 256 × 256 (the `box` in `makePersonalLand`).
- **Worlds saved before**: nothing is deleted or cut off. The island's edges grow to take in every piece saved further out (in the bigger lands of sections 55 to 61). Land painted out there that's now in the sea stays dry: dry tiles never sit below the water (view.js).
- **The shared world** (`smallBigShape`; world.js `WORLD_BIG_KM` 1):
  - **Size:** 1 × 1 km.
  - **Shape:** the town in the middle with rolling meadows and woods round it; mountains along the north as a backdrop; hills rising to the east and west edges; a river from the mountains down to the sea along the south, with a beach; a lake in the west.
  - **The Map:** "This area" is 300 m.
  - **Growing later:** `bigShape` (the 8 km land) is kept for when it needs to grow.
- **Build → Build** now has the buildings category: the five village buildings (village house, cottage, townhouse, bakery, tower house; the old city buildings stay hidden). Build's pictures are drawn from the models each time, with the version stamp, so they're always the newest.
- *Checks*: `steps74` and `steps67` updated for the island and the 1 km world.

## 63. My Land redesign, Part 2: colour and light presets (December 2026)

Brief: [design/SUNRISE_MY_LAND_VISUAL_REDESIGN.md](design/SUNRISE_MY_LAND_VISUAL_REDESIGN.md). PRD, tasks, task review and result: [design/MY_LAND_PART2_PRD.md](design/MY_LAND_PART2_PRD.md).

- World ⋮ → **Colour and light**: Classic, A (soft natural daylight), B (warm storybook sunlight) or C (muted painterly afternoon). It's for your land only (not the shared world, the Nature preview or rooms), kept on this device while it's being tried out, and the world's own settings are unchanged.
- Each preset is a theme (`preset_a` … in engine3d.js) built on the brief's palette. It sets:
  - **colours:** grass, tufts, foliage, blossoms, flowers, water, path, stone, soil and sand (`ground`); `natural` turns off the saturation boost;
  - **light:** its own sun and sky light strengths and colours, the sky and haze colours, tone mapping (Neutral or AgX; ACES otherwise), exposure, and in C a lower afternoon sun;
  - **sky:** no round puff clouds;
  - **ground:** a gentler grass picture (`softGround`) and, in B and C, the storybook ground shading.
- The screenshot and test switch `sunrise-world-steady` keeps the game from stepping itself lighter.
- Next, after the product owner picks a preset: Part 1's models (grass tufts, trees, flowers, paving, cottage) and the benchmark garden.

## 64. My Land redesign, Part 1 stages 1 to 3: grass, paving, the cottage's colours (December 2026)

The product owner chose **B, warm storybook sunlight**. It's My Land's look wherever the land's theme is the default (Meadow): `worldLookNow` uses `preset_b`. ⋮ → Colour and light can still pick A, C or Classic (kept on the device). PRD, task review and results: [design/MY_LAND_PART1_PRD.md](design/MY_LAND_PART1_PRD.md).

- **Soft meadow grass** (`meadow.py`: `meadow_tuft`, `meadow_tuft_wide`, `meadow_tuft_tall`) in place of the dark spiky tufts, everywhere. On your land it's shorter by paths and longer by things.
- **Natural stone paving** on stepped path tiles (engine3d.js `makeGround`): rounded irregular stones in three layouts, in the theme's colours (`ground.pavers`, `ground.joint`).
- **Presets tint the cottage** (`theme.house`, applied in view.js to copies of its materials): a terracotta roof, cream frames, softer flower colours. Blossom colours lighter.
- *Checks*: steps76, steps74, steps61, steps67, steps60.
- **Code review fixes**:
  - Classic now brings back the cottage's own colours (the presets recolour a copy of the shared model, not the model itself);
  - ⋮ → Colour and light only shows where the theme is Meadow;
  - long grass only round rocks, trees, logs, stumps and fences on your land, and short grass only by paths and paving;
  - each paving stone in a tile has its own height (no flicker where they overlap), with better random numbers;
  - the ground's shading switches are reset indoors;
  - phones draw two kinds of grass, not three (the draw-call budget).

  Tests: steps76 checks the cottage's colours after Classic, and steps74 paints soil, which is never there by itself.

## 65. My Land redesign, Part 1 stage 4: garden trees (December 2026)

See [design/MY_LAND_PART1_PRD.md](design/MY_LAND_PART1_PRD.md) "Result: stage 4".

- New `garden_trees.py`: tree_garden_round, tree_garden_oval, tree_garden_spread and tree_garden_blossom, with _lite copies. Broad canopies, picked most often in `nature.tree`, each in Build on its own.
- Themes can set `blossomShare` (the presets: 0) and lighter pines. Your land's woods have fewer pines.
- **Code review fixes**:
  - A model's name now drops its folder (`../sunrise/`), so a tree picked in Build is that tree and the long grass by things shows. Before, the names never matched, and a random model was used.
  - Phones get the broadleaf at the same weight as computers. They load seven trees (the four garden trees, broadleaf, oak, birch), keeping within the draw-call budget.
  - Colour and light is for your own land only, not when visiting a friend; an unknown stored value counts as B everywhere.
  - Phones get six-sided paving stones.
  - The grass rules are worked out once a tile.

  New test: steps76 checks that Build's tree names match the loaded models.
- **Second code review fixes**:
  - Putting a rock, tree or fence down no longer moves the flowers round it (every random number is drawn every time).
  - Paving stones have 6 sides (phones 5): up to 24 triangles a tile.
  - The presets' tone mapping is by day only; sunset and night keep ACES, which their colours were made for.
  - The Colour and light dialog treats an unknown stored value as B.
  - steps76 runs at High, for its model-name check.
  - Known and accepted: lands saved before keep their old woods on the pieces that were saved, so new pieces next to them have fewer pines (a possible seam).
- **Phones' draw calls** (steps67's budget wobbled between about 136 and 161 with the random island). The biggest users, from its new breakdown: ground pieces about 39, trees 27, the cottage 16, plants 15. Now:
  - far-off trees on phones are pictures of two trees, not seven (about 10 fewer calls);
  - phones have three kinds of flower, not five.

  steps67's budget check now reports its draw calls by kind when it fails.

## 66. My Land redesign, Part 1 stage 5: flower beds (December 2026)

See [design/MY_LAND_PART1_PRD.md](design/MY_LAND_PART1_PRD.md) "Result: stage 5".

- New `garden_plants.py`: plant_lavender, plant_rose, plant_grass, plant_daisy, plant_groundcover and plant_foxglove. New kind `nature.plant` (each in Build → Nature).
- New kind `nature.border`: a whole flower bed in natural layers on soft soil, with three mixes (`@cottage`, `@lavender`, `@wild`). It's made in view.js `borders()` from `bedMixes`; the soil is `bedSoil()` in nature.js.
- `feel.plant.up`: the plants' normals point up, and `bothSidesLit` (engine3d.js) lights both sides of a card the same.
- Plants and beds are near-only (`nearOnly` in view.js), like flowers.
- **Code review fixes**:
  - Build's see-through preview of a bed points the way the bed will go (it was turned about 34° more).
  - The soil's shape and material are made once (moving a bed's preview made new ones every move); the preview's instance buffers are freed each move.
  - On a slope, each plant of a bed stands on the ground where it is, and the soil tips to lie along the ground.
  - A bed's footprint is a turned box the size of its soil, not a circle.
  - Phones: a tree, flower or rock put down by name that phones don't load shows as the nearest one they do (a cherry tree as the flowering garden tree), not a random one. Far-off trees on phones are pictures of the round or the oval garden tree, whichever is nearer their shape.
  - Far-off tree pictures get their little light of their own under presets B and C too, not only Storybook.
  - Colour and light: if the land can't be drawn again, a message says so.
  - Known and accepted: islands from before this batch have their unsaved grass and flowers in new places once (the fix that stops flowers moving when you put things down changed the order of the random numbers).

## 67. My Land redesign, Part 1 stage 6: the pond (December 2026)

See [design/MY_LAND_PART1_PRD.md](design/MY_LAND_PART1_PRD.md) "Stage 6".

- The water fades to clear at the shore (no hard cut along the ground's triangles); soft foam just off it.
- Your island's pond and river have grass banks (terrain.js `freshWet`, `islandInland`).
- New `pond.py`: pond_lilies, pond_lilies_flowering, pond_waterfall. New kinds `nature.lily` (on the water, rising and falling with it: engine3d.js `floating`) and `nature.waterfall` (its water flows: `flowing`).
- Waves are worked out in the world (`waveAt`), not on the moving water sheet.
- Your island's pond is dressed once (terrain.js `pondThings`): waterfall, rocks, reeds, lily pads.
- **Code review fixes**: the pond's own things never clear each other (the waterfall was at risk), things in the next piece make room too; lily pads bob exactly with the water (not by their size) and stay still on land; the water sheet follows you before its waves are worked out; lily pads keep off the deepest middle; no shadows from lily pads and moving water.

## 68. My Land redesign, Part 1 stage 7: the benchmark garden (December 2026)

See [design/MY_LAND_PART1_PRD.md](design/MY_LAND_PART1_PRD.md) "Stage 7".

- The Nature preview has Target A's garden round its cottage (terrain.js `benchGarden`, `gardenPaved`, `COURT`, `TERRACE`, `PATIO`): rose arch and fence, curving paved path, fountain courtyard, raised terrace with stone walls, pergola patio, beds, lanterns, garden trees, the dressed pond (`dressPond`, shared with your island). Ordinary things: Build can change them; nothing is saved there.
- The preview shows in look B (`worldBenchNow`).
- New `garden_build.py`: garden_pergola, garden_stone_wall (registry `garden.pergola`, `garden.stone_wall`).
- Stone paving on the smooth land where the land says (`land.paved`; engine3d.js `pavingOn`).
- **Code review fixes**: paving freed with its ground piece; the preview pond's waterfall on the garden side; the ramp level and walled; the pergola's braces; the fence along the lane; the lane's bed kept, the bridge railings never cleared; square wall ends; steps76's paving check by name, its quality reset in `finally`.

## 69. My Land redesign, Part 1 stage 8: cottage details and garden furniture (December 2026)

See [design/MY_LAND_PART1_PRD.md](design/MY_LAND_PART1_PRD.md) "Stage 8".

- New `garden_furniture.py`: garden_table, garden_chair, garden_bench, garden_rose_trellis, garden_planter (registry `garden.table`, `garden.chair`, `garden.bench`, `garden.rose_trellis`, `garden.planter`; Build → Outdoors).
- Warm window light at sunset and night for every "window_glass" (view.js `warmWindows`).
- The benchmark garden uses them: a dining set under the pergola, benches on the terrace, climbing roses on the cottage, lavender pots.
- **Code review fixes**: a name of its own for every new material (a pack's materials are shared by name); windows set as each house comes in, by day too, from a kept list; the climbing roses full height by the wall; seats on the cushions; steps76's window check exact and the look put back.

## 70. The example garden on your land (December 2026)

See [design/MY_LAND_PART1_PRD.md](design/MY_LAND_PART1_PRD.md) "The garden on your land".

- World ⋮ → Add the example garden (your own land): the benchmark garden round your cottage, as one Build step Undo takes away. New `js/world/garden.js` (the layout, from the cottage); `build.js` `layout`; `view.js` `thingsNear`, `hold`.
- Things you built are never moved: the garden goes round them. Trees, rocks and flowers in the way move aside.
- The rock waterfall is about 2 m tall, its foot at the water's edge.

## 71. Speed: lighter to draw (December 2026)

See [design/MY_LAND_PART1_PRD.md](design/MY_LAND_PART1_PRD.md) "Speed".

- The grass and flowers' budget counts each model's real triangles (`modelTriangles`); budgets 450 000 / 220 000 / 45 000.
- Lanterns: still parts joined by material. Build pieces: parts sharing a material joined (`partsOf`), culled when out of sight.
- A grower's varieties drawn as one layer (`refreshKind` by `baseOf`, `layerIds`); a dragged grower on its own little layer (`dragGrower`, `letGo`).
- The Nature preview's garden: 473 → 328 draw calls, 926 000 → 695 000 triangles on a computer; 155 draw calls on a phone.

## 72. Your island reshaped: more land, a little pond, a soft coast (December 2026)

See [design/MY_LAND_PART1_PRD.md](design/MY_LAND_PART1_PRD.md) "Your island: more land, a little pond, a soft coast".

- terrain.js `islandMaker`: your island's coast 55 ± 7 tiles out, one little pond, no river, no lakes (a meadow floor inland). In every piece saved before (smooth, old stepped, your house's square: `adopt`, `reshaped`, `onLand`), water where the land is dry now becomes land; old beach the land made too (`islandBefore`, `wasMade`). Pieces saved now carry `isle: 2` and are kept as they are.
- Round your house's square of steps (tiles 0 to 32) the land eases to its height (0.45): no step at its edge.
- Water tiles only below the surface (`WATER_LINE`, all lands). The shore: the bed is sand, the land's colours at the edge; the water clear exactly at the edge, soft on a smoothed depth; your whole island's depth, 2 samples a tile; waves 4 cm.

## 73. My Land's island maker (for review, December 2026)

The product owner's rules for making each person's island: [SUNRISE_MY_LAND_GENERATION_RULES.md](SUNRISE_MY_LAND_GENERATION_RULES.md) (the big world keeps [SUNRISE_NATURE_GENERATION.md](SUNRISE_NATURE_GENERATION.md)). What was built, the numbers, the pictures and where it differs from the rules: [design/MY_LAND_ISLAND_MAKER.md](design/MY_LAND_ISLAND_MAKER.md).

- `js/world/island.js` (new, in the import map): `ISLAND_RULES` (every number from the rules' section 2 in one place, with a version), `planIsland(seed, template, version)` (the gentle meadow island, version 1, in the rules' order: coast, hills, the places kept free, the pond, the maps, the woods, trees, then the smaller things), `checkIsland` (the rules' section 12: 15 checks), `fingerprint`, `islandLayer` (the report's maps). An island that fails a check is made again from the next seed (up to 4 times), then a known good one. Only + − × ÷, sqrt and floor go into where things are. A new version never changes an island made with an older one: `MAKERS` keeps each.
- `terrain.js`: `makeLand(…, { personal, isle })` and `makePersonalLand(…, isle)`: with a plan, the land's heights, tiles, woods/meadow/kept-free letters and what grows come from it; nothing saved before it to fit on (`adopt`: only your house's square's old sea, and not pieces saved since, `isle: 2`).
- `world.js` `worldLand`: a world with `settings.isle` (`{ t, v }`: template and version) or the preview gets the maker's island; others, the island as before. **No world has `settings.isle` yet**: making it the default for new people waits for the product owner's approval (the rules' section 14, step 7).
- `world-island.js` (new script): ⋮ → **New island preview (for review)** (like the Nature preview: just you, nothing saved, Build works); there ⋮ → **Island report** (`#worldIsleDialog`, medium: template, version, seed, which try; 15 checks ✓/✕ with their numbers; what grows; the map with 7 layers: ground, height, slope, water, woods, plants, kept free) and **Another island**.
- `view.js`: on a maker's island the paths have short grass and little planted by them, and no wild flowers on the clearings and paths (biome letter `o`); its own flower patches instead.
- Tests: `steps77`.

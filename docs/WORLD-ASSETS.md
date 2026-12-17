# Sunrise World: assets (strategy, catalogue, tools)

What Sunrise World's official 3D things are made from, where they come
from, and what needs the product owner's OK. Goes with
[WORLD-PLAN.md](WORLD-PLAN.md) part 2 (sections 36 to 40).

Researched 15 December 2026 from the official pages. Anything marked
**not confirmed** has to be checked in the download before it's used.

## 1. The rule

Official Sunrise things (trees, houses, furniture, animals, clothes,
avatars) are **real textured 3D models** (GLB / glTF 2.0), not shapes
made from boxes and balls in code. Shapes made in code are fine for:

- placeholders while a real model is found;
- the user's own Model Maker (that's the point of it);
- tiny details (a spark, a bubble, a glow).

What's made in code today and should become real models: the fences,
arches, flower beds, bench and gazebo (`kits.js`), the lanterns,
windmill, chest, door, portal, boat and go-kart (`actors.js`), the
pets (`pets.js`). Each has an id that
stays the same, so a real model can take its place without changing
saved islands (the registry says which file draws it).

Done (Sunrise's own models, made in Blender: see [BLENDER.md](BLENDER.md)):
the cottage, the fountain, the rose arch and flower beds, the landmarks (windmill, gazebo, market stall, clock tower, old stone arch, banner, stone bridge), the flowers, grass, bushes and pines, ten tree
families (broadleaf, tall broadleaf, oak, birch, willow, cherry blossom,
apple, maple, a huge old tree, a dead trunk; with the two CC0 leafy trees),
new ferns, mushrooms, fallen logs (mossy, hollow, a fallen branch, a log
pile), tree stumps (with roots, broken off) and reeds, eight rocks
(boulders, mossy ones, a slab, a cluster, pebbles, a crag, a cairn), village
houses (Build → Buildings: a house, a cottage, a townhouse, a bakery, a
tower house), and a cosy furniture
set (armchair, loveseat, café table and chair, bed, dresser, picnic table;
for indoors: bookshelf, coffee table, floor lamp, round rug, pouf, wardrobe,
bedside table, writing desk, kitchen counter, stove, bathtub).

## 2. Where models come from (in this order)

1. **CC0 packs** from makers whose style matches (soft, rounded,
   bright): KayKit, Quaternius, Kenney. Free, no credit needed, fine to
   change, fine to put on a website. Already used: KayKit Adventurers,
   City Builder Bits and Furniture Bits.
2. **Single models from Poly Pizza**, only ones marked CC0 on their own
   page (many there are CC-BY: credit needed; we avoid them, or credit
   them in the credits screen if one is really needed).
3. **Meshy (AI-generated models)**: only with the product owner's OK
   (it costs money: see section 5). One object at a time, then tidied
   up before it goes in.
4. **Blender**: to convert, tidy, re-colour, join and shrink models,
   and to make our own (Blender 5.2 is on this computer: two ways,
   **Model Scripts** and **Live Blender**, in [BLENDER.md](BLENDER.md)).

Never: models ripped from other games, paid assets without the
product owner's OK, anything whose licence isn't clear.

## 3. Proposed packs (the initial catalogue)

None of these is downloaded yet. Each needs the product owner's OK
first (they're free; it's about what goes into the app).

| # | Pack | Licence | What we'd use it for | Notes |
|---|---|---|---|---|
| 1 | [KayKit Forest Nature Pack](https://kaylousberg.itch.io/kaykit-forest) (free version) | CC0 | 100+ trees, bushes, rocks, grass: replaces `nature.js` | Same maker and look as what we use; glTF |
| 2 | [Quaternius Stylized Nature MegaKit](https://quaternius.com/packs/stylizednaturemegakit.html) (free part) | CC0 | flowers, plants, more trees and rocks, leaf colours (blossom) | glTF; only part of it is free |
| 3 | [Quaternius Ultimate Animated Animal Pack](https://quaternius.com/packs/ultimateanimatedanimals.html) | CC0 | animals that walk about (12, each with 12+ animations) | glTF; **which animals: not confirmed** |
| 4 | [Quaternius Farm Animal Pack](https://quaternius.com/packs/farmanimal.html) | CC0 | farm animals (cow, pig… 7) | **FBX only**: needs converting to GLB (Blender) |
| 5 | Poly Pizza sheep and chickens by Quaternius | CC0 (check each page) | sheep, chickens | single GLB models |
| 6 | a duck from Poly Pizza (e.g. "Ducky") | **check its page** | ducks on the pond and sea | only if CC0 |
| 7 | [KayKit Medieval Hexagon](https://kaylousberg.itch.io/kaykit-medieval-hexagon) (free version) | CC0 | a windmill, watermill, market, well, houses (4 colours) | replaces the code windmill; houses for a village |
| 8 | [Quaternius Medieval Village MegaKit](https://quaternius.com/packs/medievalvillagemegakit.html) (free part) | CC0 | walls, roofs, doors, windows, stairs, vines: a better cottage and Build pieces | glTF |
| 9 | [KayKit Restaurant Bits](https://kaylousberg.itch.io/restaurant-bits) (free version) | CC0 | a kitchen room: cooker, counters, food | 140+ |
| 10 | [Kenney Furniture Kit](https://kenney.nl/assets/furniture-kit) | CC0 | more furniture (bathroom, more beds, sofas) | formats not stated on the page |
| 11 | [Kenney Fantasy Town Kit](https://kenney.nl/assets/fantasy-town-kit) + [Castle Kit](https://kenney.nl/assets/castle-kit) | CC0 | the town square, a castle on the hill | |
| 12 | [Quaternius Universal Base Characters](https://quaternius.com/packs/universalbasecharacters.html) + Modular Character Outfits + Universal Animation Library | CC0 | the Avatar Studio: bodies, 20 hairstyles, outfits made of parts, one shared skeleton | partly free; the most important pack for clothes and hair |
| 13 | [Kenney Cube Pets](https://kenney.nl/assets/cube-pets) | CC0 | (maybe) pets | blocky: probably not our look |

**Paid "extra" versions** (only with the product owner's OK): KayKit
Forest Extra ($9.99: 200+, terrain, 8 colourways), Medieval Hexagon
Extra ($9.99: horses), Restaurant Extra ($7.95), the Quaternius Pro
MegaKits (price not confirmed).

**What isn't covered by free packs** (needs Meshy, Blender work, or a
paid pack): a gazebo, a fountain, a hot-air balloon, a rose arch, the
cosy bench with a sun on it, teddy bears and plush toys, a lot of
cute clothing (dresses, bows, straw hats with flowers), a sun-themed
Sunrise style for buildings.

## 4. How a model goes in (the pipeline)

1. Download the pack into its own folder (outside the app), read its
   licence file.
2. Pick the pieces we need (not whole packs: a phone shouldn't
   download 300 models it never shows).
3. Convert to GLB if needed; check its size, triangles and materials;
   shrink textures (at most 1024 px, KTX2 later); join tiny parts.
4. Put it in `assets/world/<pack>/`, and add it to
   `assets/world/registry.json`: id, name, category, file, pack, author,
   licence, size (`w`), seat (`sit`), what you can do with it, and the
   picture for the tray (made automatically).
5. A test that it loads, and a screenshot next to the avatar (so its
   size is right: see the sizes in WORLD-PLAN section 35).
6. Credits screen: the pack and author (even CC0: it's kind).

## 5. Tools, accounts and money (the product owner decides)

| Needs | Why | Cost | Status |
|---|---|---|---|
| Downloading CC0 packs from itch.io, quaternius.com, kenney.nl, poly.pizza | the models | free | **needs your OK** (catalogue above) |
| Blender (free, blender.org) on this computer | converting FBX → GLB, tidying, joining, making clothes fit | free | **installed** (5.2): see [BLENDER.md](BLENDER.md) |
| A converter for FBX (FBX2glTF, free) | if Blender isn't wanted | free | not installed |
| Meshy (meshy.ai) | AI models for things packs don't have (gazebo, plush toys, clothes) | the **API needs a Pro plan: about $32 a month** (1,000 credits; a textured model is about 30 credits). The free plan has no API, and its models are CC BY (credit Meshy) | **needs your OK and an API key**; nothing spent without it |
| Paid "extra" packs | more variety | $8 to $15 each | only if you say so |

## 6. Budgets (so it stays smooth)

| Device | Picture quality | Draw calls | Triangles on screen | Textures in memory | Download for one area | Frames a second |
|---|---|---|---|---|---|---|
| Phone | Low | 150 | 150 000 | 64 MB | 10 MB | 30+ |
| Tablet | Medium | 250 | 400 000 | 128 MB | 20 MB | 30+ (60 hoped) |
| Computer | High | 400 | 1 000 000 | 256 MB | 40 MB | 60 |

Ways: instancing (many of one model drawn as one), joining parts by
material, smaller textures on phones, far things simpler (LOD), loading
an area's models only when you're near it, caching (the service worker
keeps them).

## 7. What's in so far, and how to get the rest

| Done | Source | Notes |
|---|---|---|
| Animals: sheep, cow, pig, horse, little bird, duck, fox, deer, Shiba dog, alpaca, pug, frog | Poly Pizza, CC0 on each page (Quaternius, Isa Lousberg) | `assets/world/animals/` + `CREDITS.txt`; slimmed (only Idle, Walk, Eat) |
| House plants: a monstera, a succulent bowl, a pothos (Build → Decorations) | Poly Pizza, CC0 on each page (Isa Lousberg) | `assets/world/plants/` + `CREDITS.txt`; pictures 256 px; about 520 KB for the three |
| Nature: 2 leafy leaf-card trees (everywhere: phones get lighter copies, `leafy_*_lite.glb`; far off, pictures of them on crossed cards; the 2 round "blob" trees are no longer used), a pine, 3 bushes, 3 rocks | Poly Pizza, CC0 on each page (Quaternius, Isa Lousberg) | `assets/world/nature/` + `CREDITS.txt`; pictures inside shrunk to 256 px (the leafy trees' 512 px); leaves coloured by the island; on Low the trees stay made in code; in the big world, trees further off are light ones made in code (about 60 triangles) |

**Getting packs** (found while downloading):

- **Poly Pizza** single models download straight away (each page shows its licence and a GLB link). Good for single things.
- **KayKit** packs are also on GitHub (`github.com/KayKit-Game-Assets`), which downloads straight away: **Medieval Hexagon** (windmill, houses, trees), **Restaurant Bits** (kitchen), Halloween, Dungeon, Space Base, Skeletons, Prototype. **Forest Nature isn't on GitHub** (itch.io only, which needs a person to click download).
- **Quaternius** packs download from itch.io (needs a person to click download); many single Quaternius models are also on Poly Pizza.
- **Kenney** refuses automatic downloads (a person needs to click download on kenney.nl).
- If a pack is only on itch.io or kenney.nl, the product owner can click download and drop the zip in a folder for me to check and import.

**Style lesson**: one maker can have several styles (Quaternius has smooth low-poly animals and blocky "cube" ones). Pick by the pictures, every time, next to our cottage and avatar.

**Tools used**: a small script reads a GLB without running anything (parts, triangles, moves, size, outside links), and another keeps only the moves we need; downloads go in their own folder outside the app and are checked before anything is copied in. Blender isn't needed yet.

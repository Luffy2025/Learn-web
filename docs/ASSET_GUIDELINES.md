# Sunrise World: asset standards

The standard every 3D asset must meet: models, plants, props, buildings, ground surfaces and effects, whoever makes
them and however (a Blender Model Script, Live Blender, code). Set at the product owner's request (19 December 2026).
These sit with:

- the look: [SUNRISE_ART_STYLE_GUIDE.md](SUNRISE_ART_STYLE_GUIDE.md), [SUNRISE_NATURE_ART.md](SUNRISE_NATURE_ART.md);
- sizes: [SIZES.md](SIZES.md); device budgets: [PERFORMANCE.md](PERFORMANCE.md), [WORLD-ASSETS.md](WORLD-ASSETS.md);
- how to build in Blender: [BLENDER.md](BLENDER.md).

Where they disagree, ask the product owner.

## 1. Principles

1. **Judged in the game.** An asset is done when it looks right in the game, under the map's light, next to the
   avatar, compared side by side with its reference. Previews, triangle counts and passing checks are not enough.
2. **No downgrades.** A new asset must be at least as good as the best existing Sunrise asset of its kind, and as
   good as whatever it replaces, compared side by side in the game.
3. **Reference first.** Before making anything, study the reference and the best existing assets of the kind: what
   makes them read well (shape, layers, trim, materials, colour).
4. **One style.** Painterly, soft, matte, cosy (the art style guide). Nothing photographic, glossy, neon or plastic.

## 1b. The workflow (every asset, in this order)

The standard game-art pipeline; no stage skipped, and each one checked before the next.

1. **Reference.** Collect the reference pictures and the best existing Sunrise assets of the kind; write down what
   must be matched (shape, proportion, materials, colours).
2. **Blockout.** Simple shapes at the right size, put in the game next to the avatar and the things round it. Check
   scale and silhouette from the gameplay camera **before any detail**: most quality problems start here, and are
   cheap to fix only here.
3. **Forms, big to small.** Primary forms (the masses that read from far), then secondary (rims, trims, bands, limbs,
   frames), then tertiary (small surface detail, often only in the texture). Don't over-detail: in a stylised style,
   too much small detail becomes noise and stops the asset reading in motion.
4. **Shading normals.** Hard things: real bevels on edges that catch light (the game's camera is close enough to
   see them), with weighted normals so flat faces stay flat. Foliage: soft foliage normals (section 5).
5. **UVs and texel density.** One pixels-per-metre target for the whole project, checked with a checker texture:
   **256 px/m** for ordinary props and buildings, **512 px/m** for things the player sees close up (seats, doors,
   paths at the feet), lower for far scenery. No stretched or wildly different-sized pixels between parts.
6. **Ambient occlusion and gradients.** Darken creases and the undersides (a baked AO map or a vertex colour), and a
   soft top-lit gradient over big parts: light from above, as hand-painted styles assume. Never a hard shadow.
7. **Texture.** Base colour, then soft shapes of light and dark, then highlights on edges facing up and occlusion in
   creases; simplified and readable, painterly. Repeated surfaces (walls, planks, paving, rims) use tiling textures or
   trim sheets (strips of trim reused on many models) rather than one-off pictures.
8. **Into the game and reviewed** (section 10), then the lighter copies (phones, levels of detail).

## 2. Scale and placement

1. 1 unit = 1 metre. Sizes from [SIZES.md](SIZES.md), checked next to the avatar.
2. The pivot at the bottom middle, where it stands. It sits on the ground: nothing floating; rocks, roots and posts go
   a little into it.
3. The game's scale is for variety only (about ±25 %), never to correct a wrong-sized model.

## 3. Form

1. **A readable silhouette** from every angle the camera can take, including from above.
2. **No raw primitives** in finished work: no plain sphere, cylinder, cone or box left as a visible part. Round parts
   are spun from shaped profiles; straight parts have bevels and proportion.
3. **Three levels of detail in the design**: big masses that read from far off (two or three); medium shapes that
   read at gameplay distance (trim, bands, rims, limbs, frames); small detail up close (texture, carving, grain).
4. **Soft edges**: every edge bevelled or rounded; nothing knife-sharp.
5. **Proportions from the avatar**: seats about 0.45 m, tables about waist height, doors taller than the avatar.

## 4. Materials and textures

1. **Few materials** (about 2 to 4 a model): each one is another draw call wherever it's used. Parts sharing a
   material are joined.
2. **Variation in every material**: a painted texture, a second tone or a gradient. One flat colour reads as plastic.
3. **Matte**: no gloss on natural things; metal only as small accents.
4. **The game's material names** ([BLENDER.md](BLENDER.md)) used as meant: `leaves`, `…_own`, `…shade…`, `bark`,
   `glow`, `water…`, `stone`; no look-alike names.
5. **A material name means one material across its pack**: the game shares one material (and its pictures) between
   every model in the same pack with the same material name. Two models may share a name only if it is truly the
   same material and picture; otherwise give each its own name (e.g. `rose_leaves_own_arch`, `rose_leaves_own_table`).
6. **Textures**: painted in the style, no baked hard shadows; shared within a family (an atlas) where possible;
   256 to 512 px for small things, 1,024 px for a hero piece, half that on phones; cut-out edges (alpha test) for
   foliage, not blended transparency.

## 5. Foliage (trees, bushes, flowers, grass)

1. **Clusters, not single leaves**: leaf cards (a painted cluster each) grouped into clumps; clumps with gaps between.
2. **Soft foliage normals**: the cards lit as if they were the surface of their clump's rounded shape, so a clump
   shades as one soft mass.
3. **No visible cores or holes**: no solid shape showing through, no separate dark cards reading as holes; light on
   top to darker underneath as one smooth gradient.
4. **Structure that belongs**: trunks widen into the ground and fork into limbs; stems and roots are hidden or soft.
5. **Variety without randomness**: 3 to 5 shapes a species, related colours, varied turn and size.
6. **Sparse, low-contrast small plants**: anything that reads as dark specks at gameplay distance is worse than none.

## 6. Surfaces (ground, paving, paths, sand, water edges)

1. **Real sizes**: paving stones about 0.3 to 0.6 m; tiles, planks and bricks at their real sizes next to the avatar.
2. **Never overlapping, never flickering**: each piece its own shape with an even join (a few centimetres), all at
   one height (no two surfaces fighting at the same height).
3. **Variation without repetition**: several shapes and 4 to 6 related colours; no visible pattern or grid.
4. **Edges follow the design**: smooth lines and soft, low edges where one surface meets another; no stair-steps.
5. **Consistent with the rest**: the same surface looks the same everywhere it's used.

## 7. Movement and effects (water, fire, wind)

1. Use the game's existing effect materials (moving water, falling streams, foam, droplets, wind sway), shaped as the
   real thing: streams and sheets, not one solid shape.
2. Gentle: no flashing, no fast flicker, nothing that glitters when the camera moves.

## 8. Budgets

Device budgets: [PERFORMANCE.md](PERFORMANCE.md) and [WORLD-ASSETS.md](WORLD-ASSETS.md). Per asset, as a start:

| Asset | Triangles (full) | Phone copy | Materials |
|---|---:|---:|---:|
| Grass tuft, flower, small plant | 50–300 | the same | 1–2 |
| Bush, fern, rock | 200–1,000 | about half | 1–3 |
| Common tree | 1,500–4,000 | about half | 3–4 |
| Hero tree | 4,000–6,000 | about half | 3–4 |
| Furniture, prop | 500–3,000 | | 2–4 |
| Feature prop (a fountain, a statue) | 3,000–10,000 | | 3–5 |
| Small building | 3,000–15,000 | | 4–8 |

**Count the scene, not the model**: copies on screen × triangles and materials, measured with the game's counter at
the busiest view. Anything there are many of gets a lighter phone copy with the same silhouette.

## 9. Levels of detail (LOD)

1. **Levels**: LOD0 full; LOD1 about half; LOD2 about a quarter; an impostor (a picture) very far.
2. **Switch by size on screen**, not by a fixed distance (start: drop a level each time its height on screen halves
   from about 1,000 pixels; under about 100 pixels, the impostor), then tune by eye.
3. **No visible pop**: the same silhouette and colour at every level.
4. **Impostors work from every camera angle**, including from above.
5. **Skip levels when the budget allows**: if everything fits at full detail, draw full detail.
### How the game changes level: no pop, ever (the industry way)

Set by the product owner after things popped in as you walked (2026-12). Every engine does it the same way:
Unreal's foliage fades each copy between its start and end cull distance in the vertex shader
(PerInstanceFadeAmount) and blends levels with a dithered LOD transition; Unity's LOD Group cross-fades over a
transition width with screen-space dithering (LOD_FADE_CROSSFADE); Godot's visibility ranges have fade margins.
Without it "whole clusters disappear and reappear together": the pop this game had.

6. **Per thing, by its own distance from you, never per piece of land or per group.** Nothing may change because
   you crossed into the next 16 m piece; a list of what's near (a cluster, a piece) may only decide what is *sent*
   to be drawn, never what *shows*.
7. **Every picture, on the graphics card.** What shows is worked out in the shader each frame from where you are
   then (js/world/render/engine3d.js `growIn`), not by rebuilding lists on the computer every few metres. Lists
   are rebuilt now and then (js/world/render/view.js: trees, rocks and other placed nature every `TREES_STEP`, 8 m (5 on phones);
   grass, flowers, small bushes and ferns every `EXTRAS_STEP`, 3 m, cheap because each keeps its model,
   colour and place) and reach far enough ahead that whatever you can walk up to before the next rebuild is
   already there, at no size or hidden. Real trees change to their pictures 30 m off on a computer, 24 on a
   tablet, 16 on a phone (bigger trees further).
8. **Close and far versions cross-fade over a band** (`LOD_BAND`, 6 m): across it both are drawn and each pixel is
   one or the other by a fine screen pattern (dither), the close one giving way to the far one; past the band the
   hidden one collapses to nothing in the vertex shader (no cost but its corners). A thing with no far version
   (a fern, a placed flower) dithers out the same way. Where it changes grows with its size (a tree 1.6× as tall
   changes 1.6× as far off: size on screen, rule 2).
9. **Many small things (grass, flowers, small bushes, ferns) dissolve in, in the ground's colour: "blurred, then
   clear", never out of nothing.** How the engines do it: Unity's terrain grass fades each blade's alpha by its
   distance to the camera, to nothing at the detail distance (its WavingGrass shader), tinted to sit on the terrain;
   Unreal's landscape grass fades each copy between its start and end cull distance (PerInstanceFadeAmount) through
   a dithered opacity mask, on a landscape painted the grass's colour; Ghost of Tsushima tints its far grass to the
   field's mean colour. Here: each copy has its own fixed random number; the thickness falls smoothly with
   distance (all of it within 10 m, none at the edge of the land worked out); as the thickness passes a copy's
   number it first dissolves in (a dither) in the lawn's colour (`themes[…].grass[0]`), so it can't be seen arriving
   against the ground, then turns solid, then takes its own colour and detail. Growing from zero size, or appearing
   in its own colour, is a pop however slowly it's done.
9b. **The grass reaches past what the play camera shows, and past it the ground looks like grass** (set by the product
   owner, 2026-12, after "the further half has no grass at all"; how games do it: Ghost of Tsushima's near and far
   blades, the far ones fewer and spread out, the field a terrain texture past them, hills hiding the edge; Breath
   of the Wild's real blades near, flat stand-ins further, the ground tinted to the grass; Unreal's landscape turning
   the grass's colour further off). Two levels and the ground: the near tufts (90 triangles) all of them to 10 m,
   thinning to 30 % by `GRASS[1]` (16 m phone, 22 m tablet, 30 m computer); there they give way, the same tufts in
   the same places, to the far tuft (`meadow_tuft_far`, 15 triangles, 1.5× bigger), out to `GRASS[2]` (36, 45,
   60 m); and the lawn itself (js/world/render/paint.js `lawn`) takes on the tufted field's colour (measured: a field
   with its tufts is 0.91, 0.90, 0.88 of the bare lawn) and soft tuft-sized clumps from 10 m out, so the field reads
   as grass with or without them. Flowers, small bushes and ferns: to `GRASS[1]`.
10. **The budget counts what is sent**, the hidden ones too: keep the reach ahead small (it costs a little more
    than what shows), and check the counter at the busiest view.
11. **Checked by walking, not by standing**: walk 20 m or more in 1 m steps across pieces' edges and compare each
    picture with the last; the change must stay smooth, with no single step standing out (a pop), and look at the
    pictures each side of a piece's edge.


## 10. Review: before anything is called done

1. **In the game, at three distances**, each next to its reference: eye level beside it; gameplay distance (10 to
   20 m, behind and above the avatar); from above.
2. **Close-ups of every change**, the thing filling the frame, and looked over for: overlapping or doubled parts,
   flickering or darker patches, floating or sunk pieces, wrong size next to the avatar, obvious repetition, seams,
   raw primitives.
3. **Side by side with the existing asset** of its kind (and with what it replaces).
4. **In its real numbers** (as many as the map will have), with the counter within budget; the phone copy too.
5. **Shown to the product owner** with the reference, and with what still differs, before moving on.

Sources (industry practice): the workflow ([Polycount: game-ready prop pipeline](https://polycount.com/discussion/237029/breakdown-of-the-aaa-pipeline-for-game-ready-realistic-hero-props),
[The Rookies: hero prop for games](https://discover.therookies.co/2021/12/31/modeling-texturing-and-rendering-a-hero-prop-for-games/),
[stylised props and foliage pipeline](https://www.unboxfuture.com/2026/07/how-to-sculpt-bake-and-texture-stylized.html),
[hand painting stylised environments](https://www.exp-points.com/hand-painting-stylized-environments)); cosy stylised
environments ([80.lv: cozy fantasy cottage](https://80.lv/articles/bringing-a-cozy-2d-fantasy-cottage-concept-into-a-3d-world),
[80.lv: Hozy](https://80.lv/articles/breakdown-come-on-studio-on-creating-the-cozy-sandbox-game-hozy),
[80.lv: stylised textures](https://80.lv/articles/stylized-textures-creation)); texel density ([Foundry: texel
density](https://learn.foundry.com/modo/content/help/pages/uving/texel_density.html), [texel density
basics](https://rebusfarm.net/blog/texel-density-basics-every-artist-should-know)); bevels and trim sheets ([Roblox:
develop polished assets](https://create.roblox.com/docs/tutorials/curriculums/environmental-art/develop-polished-assets),
[Blender: weighted normal modifier](https://docs.blender.org/manual/en/latest/modeling/modifiers/normals/weighted_normal.html));
soft foliage normals ([Unreal forum: stylised
trees](https://forums.unrealengine.com/t/stylized-fluffy-tree-style/625736), [spherical normals for
trees](https://forums.unrealengine.com/t/spherical-normals-for-trees-blender/98732)); levels of detail ([Fortnite LOD
best practices](https://dev.epicgames.com/documentation/fortnite/level-of-detail-lod-best-practices-in-fortnite),
[Simplygon: reduction targets](https://simplygon.com/posts/b83478b7-a2a1-46a9-a0e1-cba3da7da307), [Unity: level of
detail](https://docs.unity3d.com/Manual/LevelOfDetail)); changing level without a pop ([Unreal: foliage cull distance and
per-instance fade](https://docs.unrealengine.com/4.26/en-US/API/Runtime/Foliage/UFoliageType/CullDistance/index.html),
[Unreal: foliage mode](https://dev.epicgames.com/documentation/en-us/unreal-engine/foliage-mode-in-unreal-engine),
[Unreal forum: whole clusters popping](https://forums.unrealengine.com/t/foliage-culling/278011),
[Unity: LOD transitions and cross-fade](https://docs.unity3d.com/Manual/lod/lod-transitions-lod-group.html),
[Godot: visibility ranges and fade margins](https://docs.godotengine.org/en/4.2/tutorials/3d/visibility_ranges.html),
[GDC: procedural grass in Ghost of Tsushima](https://gdcvault.com/play/1027214/contactUs),
[Unreal: landscape grass start and end cull distance](https://docs.unrealengine.com/4.26/en-US/API/Runtime/Landscape/FGrassVariety/StartCullDistance/index.html),
[Unreal forum: fading foliage with PerInstanceFadeAmount](https://forums.unrealengine.com/t/how-do-you-fade-foliage-out-when-culling-in-the-distance/14364),
[Unity: the terrain grass shader's distance fade](https://gin.g-node.org/FloppyDisk/asw-render-pipelines-universal/src/master/Shaders/Terrain/WavingGrassInput.hlsl),
[Unity grass: far terrain matched to the grass](https://cainrademan.github.io/Unity-Grass/),
[fading far grass into the ground's colour](https://github.com/tfelix/bestia-behemoth/pull/194)); web delivery ([three.js forum: draw calls, materials,
atlases](https://discourse.threejs.org/t/three-scene-optimization-texture-size-calculation-in-gpu-compression-merge-meshes-what-the-limits/23972)).

## Collision: built into every model

Every model has its own collision, made in its script with the model (docs/COLLISION.md has the rules and the
research). The game reads only that: **nothing is worked out from how a model looks**, so a model without collision
stops nothing.

Before `finish`, one line per model:

| Model | Line | What it makes |
|---|---|---|
| Most things (furniture, fences, lamps, houses, crops, rocks) | `k.collide_parts()` | a fitted box round each part between a step (0.25 m) and your head (1.7 m), touching ones joined; parts over your head left out (you walk under) |
| Trees and pines | `k.collide_tree()` | the trunk up to your head as the game draws it (`nature.js` says how tall), near its core; the crown above, the camera's (walking ignores leaves) |
| A waterfall | `k.collide_parts(skip=("water", "fall", "foam", "mist"))` then `k.collide_water()` | its stones as boxes; its falling water a wall at any height |
| Things you walk through or over (flowers, grass, lily pads, rugs) | `k.collide_none()` | nothing (said, so building it gives no warning) |
| A shape the parts don't give (a pergola's posts and roof, a cliff in slices) | `k.collide_box(...)`, `k.collide_cylinder(...)` | by hand, with its own bottom and top |

Rules: several shapes stacked by height, never one box round it all; a little bigger than the model (5 cm); a script
that makes several models starts each with `k.empty_scene()` (or its own export calls `k.clear_collision()` after it).
A script with its own export selects with `k.export_selection(o)` so the collision goes into the file.

Models we didn't make: a downloaded one, `blender --background --python tools/blender/add_collision.py -- FILE.glb tree PART`
(check its look is unchanged); bought ones (KayKit, the potted plants), `node tools/kaykit-collision.mjs` (kept in the
registry, their files untouched).

**Checking it**, every time a model is made or changed:
1. Build it, then `node tools/collide.mjs` (the collision file and table).
2. `node tools/collide.mjs --report`: the model must not be listed (nothing of its body at your height missed, no shape
   standing where it isn't).
3. In the game: Build mode, select it: its collision is drawn over it (pink: stops you; blue: the camera's).
4. `npm run walkmap -- MAP` on a map it's on: nothing new.

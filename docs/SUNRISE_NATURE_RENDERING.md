# Sunrise World — Environment Rendering and Visual Quality Overhaul

**Set by the product owner, 16 December 2026.** It goes with [SUNRISE_NATURE_ART.md](SUNRISE_NATURE_ART.md) (the art direction) and [SUNRISE_NATURE_GENERATION.md](SUNRISE_NATURE_GENERATION.md) (how the world is generated). The diagnosis and the progress are in [WORLD-PLAN.md](WORLD-PLAN.md), section 59 onwards.

**Reference pictures** (`docs/art-references/nature/`, not in git):

- `0-before-river-trench.png`: what was wrong (a steep river trench, striped cliffs, lime grass and spiky tufts);
- `5-…` to `9-…`: paths, streams and stone bridges, a cottage, forest light, a valley with a lake and a mountain;
- `10-water-wading.png`: walking in water (ripples where you move, splashes, shore foam).

## Objective

The current Sunrise World has better individual models, but it still doesn't reach the quality of the reference images. It looks like a procedural 3D tech demo, not a polished, artistic game environment.

- Don't add more gameplay features until the environment's visual foundation is better.
- Read the art style guide and the nature art direction.
- Compare the latest real gameplay screenshots with the reference images.
- Keep everything that works: existing functionality, user-created worlds, terrain editing, placing things, avatar controls, and the two maps.

## 1. Diagnose before implementing

Find the real causes of the poor visual quality by reviewing:

- Rendering engine configuration.
- Lighting.
- Shadows.
- Tone mapping and colour management.
- Terrain mesh generation.
- Terrain shaders and textures.
- Vegetation models.
- How vegetation is distributed.
- Vegetation scale and density.
- Water rendering.
- River and shoreline generation.
- Sky and cloud rendering.
- Camera configuration.
- Atmospheric fog.
- Asset materials.
- Distance-based rendering and LOD.

Don't assume more objects will fix it. Document the current implementation and the specific changes needed.

## 2. A controlled visual benchmark

Make a separate developer benchmark, about 100 × 150 m. It is a test area, not a smaller game world. Include:

- A winding dirt path.
- A dense woodland area.
- An open meadow.
- A gently sloping hillside.
- A small river.
- A natural stone bridge.
- Layered rocks and vegetation.
- A detailed storybook cottage.
- Several kinds of flowers and trees.

Compose it by hand before generating similar places procedurally. It sets the final quality target.

## 3. Terrain rendering

The terrain is too bright, visually noisy and unnatural. Build a proper terrain material system with:

- Several grass textures and natural grass colour variation.
- Soil and dirt, sand, stone and moss.
- Slope-based and height-based blending.
- Soft transitions between materials.
- Colour variation at large and small scales.

Also:

- Avoid obvious repetition and too much contrast.
- Use world-space or triplanar mapping so cliffs aren't stretched.
- Painting must give smooth, blended edges, not geometric patches.
- Keep editable height-based terrain.

## 4. Grass

The grass looks like scattered sharp spikes. Replace it with a natural stylised meadow. Grass should have:

- Soft tapered blades.
- Several blade shapes.
- Varied heights and widths.
- Natural bending.
- Gentle colour variation.
- Subtle wind.
- Dense local cover.
- Low contrast against the terrain.

Use:

- Grass meshes, textured ground cover and distance-based detail.
- Density maps and natural patterns, not identical clusters scattered evenly.
- GPU instancing, with less density further away.

## 5. Trees

The trees have narrow canopies, too much repetition and too little mass. Make or find better stylised broadleaf trees with:

- Wide, irregular canopies.
- Natural branching and curved trunks.
- Many overlapping foliage clusters, with varied leaf sizes.
- Natural colour variation.
- Recognisable silhouettes.
- Matte bark and leaves.
- Different ages, heights and shapes.

Rules:

- At least five variations of each important family.
- Not all tall and narrow.
- Large mature trees set the scale of the landscape.
- No flat billboard foliage near the camera unless it convinces from every angle in play.

## 6. Vegetation distribution

Replace uniform random scattering with biome-based placement, using masks for:

- Elevation and slope.
- Distance to water, paths and buildings.
- Forest density.
- Moisture.
- Biome.
- Sunlight.

Environment types:

- **Woodland**: dense groups of trees, shrubs, ferns, moss and shaded clearings.
- **Meadow**: continuous soft grass, occasional wildflowers, open spaces, fewer trees.
- **Riverbank**: reeds, wet soil, moss, smooth stones, water-loving plants.
- **Mountain**: rock formations, sparse vegetation, exposed stone.
- **Garden**: curated flowers, ornamental plants, paths and decorations.

Use irregular clusters and natural transitions. Not every species everywhere.

## 7. Flowers and bushes

Repeated round flower bushes look artificial. Use more silhouettes:

- Low ground-cover flowers.
- Tall flowering stems.
- Irregular shrubs.
- Small wildflower patches.
- Ferns.
- Climbing plants.
- Ornamental grasses.
- Hydrangeas.
- Single flowers.
- Mossy ground plants.

Mix heights and scales. **Don't surround every path with identical continuous rows of round bushes**; use asymmetrical, natural composition.

## 8. Rivers and shorelines

The rivers have vertical or trench-like walls, flat water and jagged shores. Natural rivers have:

- Curving channels and variable widths.
- Gently sloping banks where appropriate.
- Shallow edges and deeper middles.
- Sand, gravel or wet soil near the water.
- Natural rocks, reeds and riverbank plants.

Rules:

- Smooth bank profiles; no vertical cuts except on purpose (a gorge).
- Water boundaries accurate enough to avoid triangular artefacts.
- Editing the land updates the water boundaries, plants and collision.

## 9. Water rendering

No plain blue material. An efficient water shader with:

- Animated ripples.
- Depth-based colour.
- Shallow transparency, or a cheap stand-in.
- Soft sky reflections, with Fresnel.
- Subtle shore foam.
- Gentle flow in rivers.

Water must fit into the landscape. Provide a cheaper version for phones; no expensive real-time reflections everywhere.

**Also asked (16 December 2026): you can walk into the water.**

## 10. Rocks and cliffs

Replace plain geometric rocks and repetitive cliff textures. Make several families of weathered rocks with:

- Irregular shapes and softened edges.
- Natural colour variation and subtle detail.
- Moss.
- Layered formations.

Rules:

- **No repetitive horizontal lines across whole cliffs.**
- Blend rock into soil and grass.
- Put smaller rocks and plants round big formations.

## 11. Lighting

The scene is flat and washed out. Set up consistent outdoor lighting:

- A main directional sun.
- Soft environment light.
- Proper shadow strength, contact shadows and AO where supported.
- Correct colour space, exposure and tone mapping.
- Atmospheric fog.

The goal:

- Recognisable sunlit and shaded areas.
- Plants cast convincing shadows.
- No excessive ambient light that removes depth.
- No excessive bloom, oversaturation or unnecessary post-processing.

## 12. Sky and distant landscape

Replace spherical white cloud objects with a proper stylised sky:

- Natural gradients and soft cloud textures (or efficient procedural clouds).
- Atmospheric haze.
- Distant mountain silhouettes and gradual desaturation with distance.
- A consistent sun direction.

Separate the foreground, middle distance and background. Distant mountains shouldn't look like enormous empty green meshes.

## 13. Composition and scale

- **Foreground**: detailed plants, rocks, ground cover and nearby objects.
- **Middle distance**: tree groups, buildings, paths, bridges and landmarks.
- **Background**: forests, mountains, distant towns and scenery.

Also:

- Large landmarks invite exploration, and terrain features guide players.
- Open construction areas without an empty world.
- Consistent scale between avatars, plants, buildings, furniture and nature.

## 14. Blender pipeline

- Use the installed Blender: no final assets made only from primitives.
- Proper modelling, UVs, textures, baking and LODs.
- Save the .blend files and export game-ready GLBs; render important assets from several angles first.
- Where original assets can't reach the target, look for suitable free licensed packs. **Don't buy assets without permission.**

## 15. Performance

Use:

- Instancing and chunk loading.
- Texture atlases and compression.
- LODs and distance-based vegetation density.
- Frustum culling and simple collision.
- Adaptive shadows and adjustable quality.

Both maps keep the same identity. Optimise the cost rather than removing detail. Measure:

- Frame rate and frame time.
- Draw calls and triangles.
- Memory.

## 16. Visual acceptance

Not done just because the features exist: the result must look like the references. Provide browser screenshots of:

1. Walking a forest path.
2. Standing in an open meadow.
3. A natural riverbank.
4. A distant landscape from a hill.
5. Standing beside the storybook cottage.

Rules:

- Use the same camera positions and lighting for before and after.
- The benchmark is interactive.
- Confirm that terrain editing, walking and placing still work.
- **The product owner approves the benchmark before the new rendering and environment systems go across Sunrise World.**

## Final instruction

- Don't fix visual quality just by adding trees, flowers or decorations.
- Don't confuse texture complexity with artistic quality.
- Focus on the combined result: geometry, materials, lighting, terrain, vegetation distribution, atmosphere, scale and composition.
- If something can't be reached with the current technology, explain the limit and recommend an alternative.

The aim is a professionally composed, painterly, natural and immersive 3D game environment, not a nicer-looking procedural demo.

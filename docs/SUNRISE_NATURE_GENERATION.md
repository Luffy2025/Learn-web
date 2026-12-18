# Sunrise World — Nature-Based Procedural World Generation

**This file was for the old 1 km big world.** Since 18 December 2026 Explore goes to the product owner's map ([design/EXPLORE_WORLD_PRD.md](design/EXPLORE_WORLD_PRD.md), decision [0007](decisions/0007-the-explore-world.md)), which follows the My Land rules. Your own island (My Land) follows [SUNRISE_MY_LAND_GENERATION_RULES.md](SUNRISE_MY_LAND_GENERATION_RULES.md) instead.

**Set by the product owner, 16 December 2026.** It goes with [SUNRISE_NATURE_ART.md](SUNRISE_NATURE_ART.md) and [SUNRISE_NATURE_RENDERING.md](SUNRISE_NATURE_RENDERING.md). Progress is in [WORLD-PLAN.md](WORLD-PLAN.md).

## Objective

Redesign the procedural world generation to make beautiful, organic, believable natural environments. Today it is too random, repetitive and artificial.

Don't just add more trees, flowers, rocks or grass. Build rule-based generation inspired by natural geography, environmental relationships and artistic landscape composition, in the Painterly Storybook Nature direction, balanced with browser performance.

## 1. Layered generation

These layers each use the ones before:

1. Geography and landmass.
2. Terrain elevation.
3. Mountains, valleys and erosion.
4. Drainage, rivers, lakes and oceans.
5. Temperature and moisture.
6. Biome classification.
7. Terrain materials.
8. Trees and large vegetation.
9. Bushes and smaller vegetation.
10. Grass and ground cover.
11. Rocks and natural details.
12. Roads, paths and buildings.
13. Lighting and atmosphere.

Never generate environmental objects independently of the layers.

## 2. Data maps

Make reusable maps of:

- Elevation and slope.
- Moisture and temperature.
- Water coverage, distance to water and drainage.
- Biome.
- Vegetation density.
- Soil and terrain materials.
- Protected construction areas.
- User modifications.

They decide what materials and objects appear where.

## 3. Terrain

Use suitable combinations of:

- Simplex or Perlin noise and fractal noise.
- Domain warping.
- Ridged noise for mountains.
- Simplified hydraulic and thermal erosion.
- Watershed and drainage analysis.

Make natural mountains, valleys, plains, coastlines and rolling hills. Avoid:

- Repetitive noise hills.
- Excessive flatness.
- Vertical cuts.

Stay compatible with the landscape editor.

## 4. Water

Rivers follow plausible drainage and flow downhill. Generate:

- Connected streams and rivers, in river valleys.
- Lakes and natural shorelines.
- Variable widths and shallow banks.
- Waterfalls at suitable drops.
- Wetlands.

Rules:

- No trench rivers or jagged triangular shorelines.
- Smooth profiles and accurate boundaries.
- Compatible with terrain editing.

## 5. Biomes

Configurable biome definitions, to start:

- Temperate woodland.
- Open meadow.
- Dense forest.
- Mountain highlands.
- Riverbank.
- Wetland.
- Coastal.
- Flower garden.
- Snowy mountain.
- Dry grassland.

Each defines:

- Elevation, temperature and moisture ranges.
- Terrain materials.
- Tree species and vegetation density.
- Flower species and rock types.
- Colour variations.
- Ambient sounds and environmental effects.

Transitions between neighbours are gradual.

## 6. Vegetation placement

Not uniform. Use:

- Environmental masks and clustering.
- Minimum spacing.
- Slope, water proximity and biome rules.

The results:

- Forests with irregular edges and natural clearings.
- Different tree ages, heights, shapes and canopy sizes.
- Undergrowth under suitable trees.
- Moisture-lovers by water.
- Flowers in irregular patches.

Avoid:

- Rows of identical round bushes.
- Plants in paths, buildings, unsuitable steep slopes or deep water.

Placement is deterministic: the same seed gives the same result.

## 7. Artistic composition

Natural rules aren't enough. Also create:

- Interesting foreground details.
- Recognisable middle-distance landmarks.
- Layered background scenery.
- View corridors.
- Winding paths.
- Forest clearings.
- Beautiful viewpoints.
- Varied vegetation heights.
- Open construction spaces.

Use handcrafted landmarks and arrangements where generation alone can't reach the quality. It should feel designed, not randomly populated.

## 8. Two maps

- **The big world**: large and explorable (many biomes, towns, forests, mountains, rivers and adventure places), with generated terrain and handcrafted points of interest.
- **My Land**: smaller, in the spirit of Animal Crossing, for free customisation of terrain, buildings, vegetation and decorations. Provide **several beautiful procedural starting templates**.

Both use the same generation and artistic rules, without duplicating the systems.

## 9. Editing and persistence

Generated terrain stays editable where the user has permission. Store:

- World seed and generator version.
- Biome settings.
- Terrain modifications and material painting.
- Removed generated objects.
- User-placed objects and custom vegetation.
- Water changes.

Rules:

- Don't regrow deleted vegetation.
- Don't overwrite user changes when the generator is updated.
- Terrain changes update rendering, collision and the affected data.
- Don't repopulate edited areas without permission.

## 10. Performance

- Deterministic chunk-based generation and streaming.
- Detail only where needed.
- Background workers for heavy generation.
- Instancing, LOD, compressed textures, shared materials and distance-based density.
- Responsive.
- No visible chunk seams.
- No expensive erosion or hydrology every frame: precompute and cache large-scale data.

Test on computers and phones.

## 11. Developer tools

An internal view of:

- Height, moisture and temperature maps.
- Drainage.
- Biome boundaries.
- Vegetation density and object distribution.
- Slope.
- Chunk boundaries.
- Performance.

Configurable settings, not all hardcoded. Generation from a chosen seed, to reproduce problems.

## 12. First steps

1. Inspect the current generation; decide what to keep and what to improve.
2. Make one benchmark region with a forest, open meadow, winding river, hillside and natural path.
3. Geography and water first; then biomes, vegetation, materials and artistic details.
4. Browser screenshots after each major layer; show different seeds give different landscapes in the same style.
5. Keep all existing gameplay, editing and saving.
6. **Don't apply the new generation to existing saved worlds until migration and keeping user changes have been worked out.**

## Final quality requirement

Not a flat green surface with randomly scattered assets: an organic, peaceful, beautifully crafted natural environment. Use simplified rules of nature for believable relationships, and artistic rules for beauty. The aim isn't a scientifically perfect Earth: it's a convincing, attractive, editable storybook world that scales to very large maps inside a website.

# Sunrise World — Nature & Environmental Art Direction

**Status:** Set by the product owner, 16 December 2026. Do not change it without the product owner's approval.
**Style:** Painterly Storybook Nature.
**Extends:** [SUNRISE_ART_STYLE_GUIDE.md](SUNRISE_ART_STYLE_GUIDE.md). This document governs nature, terrain, landscapes and environmental architecture.
**Read this before implementing any nature, landscape, vegetation, terrain or environmental architecture feature.**

**Reference pictures** (in `docs/art-references/nature/`; kept out of git, because some are screenshots of other games and the site publishes this folder):

1. `1-flowery-path.png`: a dirt path between rocky banks, with layered flowering bushes, tall grass and trees framing it.
2. `2-storybook-cottage-pond.png`: a storybook cottage with fences, lavender and a lily pond (a screenshot of the game Tiny Glade).
3. `3-ancient-forest-stream.png`: huge ancient trees, a stream between mossy boulders, and flowers.
4. `4-meadow-mountains.png`: a flowery meadow, trees, a mossy rock, a fence, and misty mountains.

They show the quality and the visual language to aim for. Don't copy them.

---

## 1. Artistic vision

Create a high-quality stylised natural environment for Sunrise World based on the reference images.

The official environmental art style is **Painterly Storybook Nature**: a beautifully illustrated storybook brought to life in an interactive 3D world.

It combines these qualities:

- Hand-painted fantasy landscapes.
- Beautiful miniature environments.
- Organic natural shapes.
- Rich, layered vegetation.
- Soft atmospheric lighting.
- Carefully crafted environmental details.
- Natural and harmonious colours.
- High-quality stylised low-to-medium-poly geometry.

It is not photorealism, and it is not basic geometric low-poly. The aim is high artistic quality with good browser performance.

Keep the existing Sunrise chibi avatars and the decorative furniture style.

## 2. General environmental rules

Every landscape should feel natural, organic and intentionally designed.

Avoid:

- Perfectly flat, empty grasslands.
- Identical trees scattered evenly across the terrain.
- Trees made from cylinders and simple spheres.
- Balloon-like bushes.
- Randomly distributed flowers.
- Excessively bright green ground.
- Plain solid-colour materials.
- Excessive surface shininess.
- Harsh polygon edges.
- Repetitive environmental composition.
- Artificial-looking terrain transitions.

Instead, give environments natural variation, layered details, interesting silhouettes and visual depth.

Not every area needs to be dense. Keep open meadows and empty areas to build on, but they must still look attractive and natural.

## 3. Trees

Trees are one of the most important visual elements of Sunrise World. Create original, high-quality stylised tree models in Blender.

Each tree should have:

- A naturally shaped trunk.
- Curved, branching limbs.
- Subtle bark textures.
- An irregular silhouette.
- Multiple foliage clusters.
- Recognisable stylised leaves.
- Natural colour variation.
- Appropriate trunk-to-canopy proportions.
- Gentle variations in height and width.

Don't make canopies smooth spheres. Use stylised foliage meshes, textured leaf cards or carefully designed clusters of leaves.

Make several tree families, each with several variations so that forests don't look repetitive:

- Broadleaf trees.
- Oak trees.
- Pine trees.
- Willow trees.
- Birch trees.
- Flowering trees.
- Fruit trees.
- Small ornamental trees.
- Large ancient forest trees.

Support subtle wind animation without excessive rendering cost.

## 4. Grass and ground cover

Grass should look soft, natural and painterly. Use a mix of:

- Textured terrain materials.
- Small grass clusters.
- Taller grass around rocks and trees.
- Decorative wild grasses.
- Ferns.
- Moss.
- Small leafy plants.
- Fallen leaves.

Grass density and height should vary naturally; don't spread identical blades evenly across the whole world.

- Use GPU instancing for repeated vegetation.
- Grass becomes less detailed further away.
- Distant terrain keeps a convincing grassy look through textures and colour variation.

## 5. Flowers and bushes

Flowers and bushes provide much of the decorative charm.

Create models for:

- Hydrangeas.
- Roses.
- Daisies.
- Lavender.
- Tulips.
- Wildflowers.
- Flowering shrubs.
- Ferns.
- Climbing plants.
- Hanging plants.
- Decorative hedges.

Flowering plants should have recognisable leaves, stems and flower heads. Bushes should be layered foliage, not smooth green blobs.

Place flowers in natural groups, varied in size, height, orientation and colour.

Use these vegetation layers to build the rich composition in the reference images:

- Ground-level moss and small plants.
- Short grasses.
- Medium-height flowering plants.
- Bushes and shrubs.
- Small trees.
- Large canopy trees.

## 6. Rocks and cliffs

Make natural-looking stylised rocks with irregular geometry and subtle surface textures. They should have:

- Varied shapes.
- Rounded or weathered edges.
- Stylised stone colour variation.
- Subtle cracks and surface detail.
- Moss where appropriate.

Provide several sizes and families of rock.

Cliffs are layered rock formations, not plain vertical walls or oversized cubes. Let vegetation grow round and between rocks, and make rock formations sit naturally in the terrain.

## 7. Terrain design

Use smooth, editable, height-based terrain.

The natural world should include:

- Rolling hills.
- Valleys.
- Forest clearings.
- Meadows.
- Mountains.
- Small cliffs.
- Riverbanks.
- Beaches.
- Lakes.
- Waterfalls.
- Natural pathways.

Avoid perfectly flat terrain except where users make construction areas on purpose. Use several scales of elevation so hills don't repeat and the noise doesn't look artificial.

Transitions between these surfaces should be smooth:

- Grass.
- Soil.
- Sand.
- Stone.
- Moss.
- Gravel.
- Snow.

- Blend materials by elevation, slope and natural landscape conditions where appropriate.
- No sharp square boundaries between terrain textures.
- All terrain stays compatible with Sunrise's landscape editing tools.
- When users raise, lower, flatten or paint terrain, the artistic quality is kept automatically.

## 8. Natural terrain painting

Upgrade the terrain painting system to natural brush edges and blended materials. Provide:

- Adjustable brush size.
- Adjustable brush strength.
- Soft brush falloff.
- Material blending.
- Subtle texture variation.
- Smooth transitions.
- Terrain material previews.

For example, painting a dirt path through grass makes an organic path with gently blended edges, not visibly square or triangular patches. Users should be able to make attractive landscapes without professional environment-design skills.

## 9. Water and rivers

Water should be stylised, peaceful and attractive. Include:

- Soft animated ripples.
- Subtle reflections.
- Water colour variation.
- Shallow shoreline effects.
- Gentle transparency near edges.
- Decorative water plants.
- Lily pads and reeds.
- Natural riverbanks.

- Use soft transitions between land and water.
- Lakes and rivers must not look like flat, solid blue surfaces.
- Waterfalls and streams use efficient animated materials and effects; no realistic fluid simulation is needed.

## 10. Textures and materials

The material style is painterly, soft and natural. Use:

- Hand-painted or procedurally generated stylised textures.
- Subtle colour gradients.
- Surface colour variation.
- Gentle material details.
- Appropriate normal maps.
- Roughness maps where useful.
- Baked ambient occlusion where appropriate.

What each surface needs:

- Trees have recognisable bark.
- Rocks have stylised stone textures.
- The ground has subtle natural variation.
- Leaves have gentle colour differences.

Natural objects are mostly matte: no excessive gloss, strong metallic reflections or plastic-looking vegetation. Don't rely entirely on flat colours, or on realistic photographic textures.

## 11. Colour direction

Use a natural, harmonious palette.

**Primary colours:**

- Forest green.
- Olive green.
- Soft meadow green.
- Muted yellow-green.
- Earth brown.
- Warm beige.
- Natural stone grey.
- Soft blue.

**Accents:**

- Lavender.
- Floral pink.
- Cream.
- Warm yellow.
- Coral red.
- Soft white.

Let sunlight, shadows, altitude, seasons and biomes influence colours.

Avoid:

- Excessive saturation.
- Every tree in the same green.
- Every landscape dominated by pastels.

## 12. Lighting and atmosphere

Lighting supports the painterly storybook look. Use:

- Warm natural sunlight.
- Soft shadows.
- Gentle ambient light.
- Subtle contact shadows.
- Atmospheric distance fog.
- Soft sky gradients.
- Natural colour grading.

Create depth between foreground, middle distance and far landscape: distant mountains and forests become gradually softer and less saturated.

Avoid:

- Flat lighting.
- Harsh white highlights.
- Overly dark shadows.
- Excessive bloom.
- Strong artificial reflections.
- Heavy filters.
- Strong depth-of-field blur in normal play.

Optional cinematic camera settings are allowed for screenshots. The environment must look beautiful in actual play, not only in staged renders.

## 13. Landscape composition

Procedural generation follows environmental design rules. Don't simply scatter trees and flowers randomly over a flat map; use natural relationships between things:

- Moss grows round rocks and damp areas.
- Reeds grow near water.
- Wildflowers appear in clusters.
- Ferns grow beneath trees.
- Larger rocks appear on slopes and near cliffs.
- Trees form natural groups and forest clearings.
- Grass is shorter near well-used paths.
- Shrubs and flowers soften the edges of buildings.

Make natural transitions between forests, meadows, mountains and coasts. The world should feel crafted even when it is generated.

## 14. Environmental architecture

Buildings complement nature, in a handcrafted miniature storybook style (inspired by reference 2). They may have:

- Textured stone walls.
- Wooden beams.
- Detailed roof tiles.
- Rounded or irregular roof shapes.
- Decorative windows.
- Wooden doors.
- Flower boxes.
- Climbing plants.
- Small gardens.
- Natural stone pathways.
- Decorative fences and bridges.

Final cottages are not simple boxes with triangular roofs. Use modular construction parts, so users can make their own buildings in the same style.

## 15. Blender asset creation

Use the installed Blender (Python scripts where useful; see [BLENDER.md](BLENDER.md)) to create original Sunrise environmental assets.

For each official asset:

1. Create the geometry.
2. Refine its silhouette.
3. Add appropriate modelling detail.
4. Create stylised materials.
5. Generate or apply textures.
6. Optimise the geometry.
7. Generate variations.
8. Create simplified LOD models where needed.
9. Save the editable Blender source.
10. Export an optimised GLB.
11. Render preview images.
12. Test the asset in the actual Sunrise website.

Guidelines:

- Use bevels, curves, modifiers, mesh editing and Geometry Nodes where appropriate.
- Primitives are fine as starting points, but must not stay visibly primitive in finished official assets.
- Bake procedural Blender materials into glTF-compatible textures when needed.
- A Blender render won't look the same in the browser: check materials and lighting in the game itself.
- Keep an organised asset library: source files, generation scripts, textures, previews and exported models.

## 16. Browser performance

Sunrise World has two maps, both in this art direction:

- **The big world** (to explore) uses more aggressive distance-based optimisation.
- **Your own land** (smaller, for detailed customisation, in the spirit of Animal Crossing) can have more local detail.

Use:

- Chunk-based loading.
- GPU instancing.
- LOD models.
- Texture atlases.
- Compressed textures.
- Frustum culling.
- Distance-based vegetation density.
- Simplified collision geometry.
- Asset caching.
- Adaptive graphics settings.

Only nearby things need full detail. Don't reduce the whole world to crude geometry just for speed; keep the artistic identity on computers, tablets and phones.

Target 60 FPS on suitable computers and 30 FPS on representative phones, subject to real performance tests.

## 17. Initial environment benchmark

Before replacing the whole Sunrise World environment, make a small polished benchmark scene, visually inspired by the reference images. It contains:

- A natural winding dirt path.
- A gently sloping landscape.
- Several high-quality broadleaf trees.
- Layered bushes and flowering plants.
- Natural rock formations.
- Grass with varied density.
- A small river or pond.
- A stone bridge.
- A detailed storybook cottage.
- Soft natural sunlight.
- A controllable Sunrise avatar.

It is a real playable 3D place in Sunrise, not a static image: the product owner can walk round it, look at the models from all sides, edit the terrain and judge the graphics. Provide real browser gameplay screenshots and performance measurements.

**Don't apply the new environmental style across the whole world until the benchmark is approved.**

## 18. Permanent quality rules

The environment must always feel:

- Organic.
- Painterly.
- Natural.
- Peaceful.
- Beautifully crafted.
- Immersive.
- Visually rich.
- Consistent.
- Optimised.

Low-poly is an optimisation strategy, not the artistic identity. The identity is **Painterly Storybook Nature**.

Don't change this direction without the product owner's approval. Keep existing Sunrise World features working while improving how they look.

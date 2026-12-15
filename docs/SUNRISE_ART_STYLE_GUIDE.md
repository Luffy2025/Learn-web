# Sunrise World — Art Style Guide

**Status:** Selected visual direction · v1.0  
**Style:** Cosy Decorative Chibi 3D  
**Quality target:** High-quality stylised graphics, balanced with browser performance  
**Scope:** All official Sunrise World models, textures, environments, avatars, clothing, effects and world-related interfaces.

## 1. Primary visual reference

The selected reference is the garden picnic scene supplied by the project owner (15 December 2026): chibi avatars wearing detailed clothing, lush green shrubs and purple flowers, patterned teddy bears, a cream-and-gold picnic table, ornamental fountain, decorative balloon seat and tiled garden paths.

Save that reference in the repository as `docs/art-references/sunrise-primary.webp` (or update this path to its actual location). It is the primary artistic benchmark, not an asset to copy. Use original or appropriately licensed assets. The reference demonstrates the intended quality and visual language, not a requirement that every location be floral, pastel or crowded.

**Core direction:** A polished, cosy, decorative chibi 3D social-life world, with lush landscaped environments, expressive avatars, carefully crafted furniture, soft stylised materials and natural lighting. Not photorealistic, not crude low-poly, not voxel art.

The art direction takes priority over convenient placeholder geometry. Do not change the chosen style without the project owner's approval.

## 2. Non-negotiable visual rules

- Low-to-medium polygon geometry is a performance strategy, not a visual style excuse.
- Official models must have intentional silhouettes, believable proportions, appropriate materials and sufficient detail at actual gameplay camera distance.
- Avoid balloon-like shiny trees, bare solid-colour terrain, generic cubes with roofs, random colours, repeating identical props and empty featureless vistas.
- Use rounded or gently bevelled edges where appropriate; preserve angular shapes where they belong (rocks, roof tiles, architecture).
- Use a shared visual language across avatars, terrain, buildings, furniture and vegetation. Do not mix incompatible asset packs without adapting them.
- Keep user-created content flexible. Simple shapes are valid tools in Model Maker; the official asset catalogue must meet a higher visual standard.
- Preserve large areas for user construction, exploration and future expansion. Rich detail belongs where it adds value; not every metre needs decoration.

## 3. Colour direction

Suggested starting swatches (sRGB hex, not mandatory for every asset):

| Role | Colour | Hex |
|---|---|---|
| Deep foliage | Forest green | `#28594B` |
| Mid foliage | Leaf green | `#59965C` |
| Light foliage | Fresh green | `#91B96A` |
| Floral accent | Hydrangea lavender | `#A99ADE` |
| Floral accent | Dusty pink | `#E7A6B3` |
| Furniture base | Warm ivory | `#F3E8D6` |
| Ornament | Soft gold | `#C9A153` |
| Timber | Warm oak | `#A87950` |
| Path | Warm sand | `#D7C19D` |
| Water | Clear teal blue | `#6BB9CD` |

Use natural greens and warm neutrals as environmental foundations. Pastels and gold are accents, not a requirement for every object. Darker foliage gives depth and contrast. Support modern, medieval, coastal, woodland and other themes within the same artistic language. Avoid a universal pink/purple filter, neon colours without purpose, washed-out lighting and excessive saturation.

## 4. Geometry and official asset quality

Use original, properly textured, game-ready GLB/glTF models as the preferred runtime asset format, if compatible with the existing renderer. Procedural geometry is acceptable when the finished asset meets the same quality bar. Do not merely assemble obvious unmodified primitives and present them as final art.

Every official asset should have a consistent scale, sensible pivot, clean silhouette, suitable normals, materials, UVs where needed, simplified collision geometry where needed, thumbnail and licence metadata. Check models at close range and actual gameplay distance. Avoid visible z-fighting, floating pieces, broken normals, excessive seams, clipping and implausible proportions.

Prefer meaningful details: chair backs and cushions, roof eaves and trim, fountain rims, door frames and handles, shaped leaves, flower petals, cloth folds, seams and stitched patterns. Use texture detail rather than geometry for very small features where appropriate.

## 5. Materials and textures

Use a stylised physically based material workflow where supported by the existing engine. The finish should resemble crafted wood, cloth, painted ceramic, foliage and stone, not a uniform layer of shiny plastic.

Proposed initial material parameters (0–1, tune in the real renderer and lighting):

| Material | Roughness | Metallic | Visual treatment |
|---|---:|---:|---|
| Leaves / grass | 0.65–0.95 | 0 | Soft leaf colour variation, restrained highlights |
| Unpainted wood | 0.65–0.9 | 0 | Stylised grain, gentle edge variation |
| Cloth | 0.8–1.0 | 0 | Woven patterns, seams, soft folds |
| Painted furniture | 0.45–0.8 | 0 | Gentle highlights, subtle surface detail |
| Stone / paths | 0.75–1.0 | 0 | Soft colour variation, stylised joints |
| Glazed ceramic | 0.25–0.55 | 0 | Controlled soft highlights |
| Exposed gold / metal | 0.3–0.65 | 0.8–1.0 | Restrained, intentional reflections |

These are starting settings, not measured values from the reference. Glass and water require separate shaders or suitable material settings. Apply normal and ambient occlusion maps selectively. Do not add realistic dirt, scratches or noisy photographic textures to every surface. Prefer restrained hand-painted or clean illustrated textures, believable pattern scale and gentle shading. Use appropriate colour-space handling for colour vs data maps.

## 6. Terrain and world composition

Retain Sunrise's large-world goal: the planned initial world is 16 × 16 km, with expansion possible. This is an architectural target, not a requirement to hand-decorate or render the entire world at once.

Use rolling hills, readable slopes, forest edges, streams, beaches, rocky formations and distant landmarks. Introduce visible ground variation with blended grass, soil, sand and stone. Paths should look intentional, with smooth or appropriately shaped edges; terrain painting must not produce accidental-looking angular patches or seams. Preserve editable terrain and user-built areas.

Use composed detail clusters: a tree, shrubs, flowers, bench and lamp can form a believable garden corner. Leave breathing room, walking routes and construction plots. Use environmental landmarks to give the player orientation. Procedural generation should produce varied, coherent biomes rather than uniform random scattering. Never overwrite an existing user's terrain or layout to force a new composition.

## 7. Vegetation

- Trees: shaped trunks, branching structures and layered groups of leaves; coherent silhouettes with species variations. No shiny green spheres on sticks.
- Shrubs: rounded but visibly leafy volumes with varied silhouettes and tones. Use efficient leaf cards or clustered meshes where suitable.
- Flowers: recognisable petal and leaf shapes, distinct species and natural grouped beds. Avoid uniformly repeated tiny stems over the entire map.
- Grass: short tufts, subtle colour variation, selective density and gently animated wind where affordable. Reduce distant density.
- Rocks: natural stylised forms, varied sizes and warm or cool tones appropriate to the biome.

Create several variations for common species. Use deterministic placement and instancing to retain consistency and performance.

## 8. Buildings, furniture and decorative items

Buildings should have attractive proportions, layered roof forms, trim, windows, doors, eaves and foundations. Use wood, stone, plaster and painted surfaces with a coherent palette. Design modular components for construction. Interiors should use compatible room-scale furniture and readable walking spaces.

Furniture should be desirable as a quest or shop reward. Use curved edges, cushions, ornament, woven or printed cloth, and subtle gold accents where appropriate. Include diverse collections: neutral modern, woodland, cottage, coastal, fantasy and floral. The selected picnic scene is an example of ornate decor, not the only permitted collection.

Small props (food, books, toys, lanterns and tableware) should be recognisable and thoughtfully detailed without excessive polygons. Interactive assets require appropriate anchors, collision and interaction metadata.

## 9. Avatars and clothing

Use expressive chibi characters with large heads, compact bodies, readable eyes, gentle facial features, defined hair silhouettes and visible hands/feet. Suggested starting proportions: total standing height roughly 3–4 head heights, then refine with reference comparisons. Preserve a consistent scale relative to furniture and doors.

Provide varied appearances, hairstyles, skin tones, body options and clothing collections. Offer free default clothing and optional earned-coin outfits as specified by the existing feature plan. Use a compatible skeleton and clothing attachment system. Test clothing during walking, running, sitting and other supported animations. Avoid severe clipping, rigid movement and mismatched art styles. Use texture-based cloth patterns and small decorative details rather than excessive mesh complexity.

## 10. Lighting, atmosphere and camera

Use a bright, readable natural daylight baseline, gentle directional shadows, ambient fill and subtle contact shading where supported. The reference includes shaded deep green areas as well as brighter paths and props; avoid washing everything in uniform light. Warm afternoon and evening variants are optional. Use a sky gradient or lightweight sky environment, distant atmospheric depth and restrained fog. Avoid excessive bloom, harsh contrast, strong colour filters and distracting post-processing.

Keep third-person exploration camera and editing camera distinct. Exploration should show the avatar clearly with useful surroundings. Building and map editing require clear orbit, zoom and overhead views. Judge visual quality in the actual playable scene, not just close-up asset renders.

## 11. UI and Model Maker

Preserve the existing Sunrise design language and functionality. Use readable fonts, consistent icons, restrained rounded panels and clear selected, hovered, disabled and focused states. Keep world scenery visible. Support desktop, tablet and mobile controls. The UI does not need to copy the reference game's interface.

The dedicated Model Maker should have an uncluttered neutral grid viewport, shapes and smart parts library, object hierarchy, transform tools, materials, textures and model preview. Simple primitives are appropriate here. Provide curated reusable parts and materials so beginners can produce attractive objects that fit the official style. Do not force the editor to look like an in-world workshop.

## 12. Asset acquisition and review

1. Audit current assets and identify placeholders and inconsistent models.
2. Create a small approved asset set before importing hundreds of models: trees, shrubs, flowers, rocks, path, bench, lamp, cottage and avatar.
3. Source original models, suitable licensed packs, artist-created models or AI-generated 3D models. Review each asset; generation alone does not guarantee quality.
4. Check licensing, including browser delivery and use in user-generated worlds. Record attribution if required. Do not use ripped game assets or incur paid costs without approval.
5. Adapt scale, palette, materials and detail level. Optimise and export. Review models together in an actual world scene.
6. Maintain an asset registry with source, licence, version, dimensions, pivot, texture sizes, triangle counts, collision, LOD and interaction information. Preserve stable identifiers and migrate references when replacing existing models.

## 13. Performance and visual-quality tiers

The following are proposed initial engineering budgets, not guaranteed limits. Validate using the actual renderer, target hardware, browser, camera and scene. A scene can be slow even with few triangles if it has too many draw calls, transparent pixels, shadows or textures.

| Asset class | Suggested starting triangles, LOD0 | Suggested base texture resolution |
|---|---:|---|
| Small plant / prop | 100–1,000 | 256–512 px, preferably shared |
| Common tree | 1,000–5,000 | 512–1,024 px, shared where practical |
| Common furniture | 500–3,000 | 512–1,024 px |
| Feature furniture / decoration | 3,000–10,000 | 1,024 px; justify larger |
| Small building | 3,000–15,000 | Shared atlases or 1,024 px textures |
| Avatar including outfit | 10,000–30,000 | Shared 512–1,024 px atlases where practical |

Count the complete rendered asset, including its submeshes. Exceptions for hero objects require measured justification. Prefer texture compression, shared materials/atlases, instancing, batching where appropriate, LOD, culling, efficient transparency, chunk streaming, collision proxies and disposal of unused assets. Avoid duplicating identical mesh/texture data for each placed instance.

| Setting | Lower quality | Standard | High |
|---|---|---|---|
| Render scale | Adaptive reduced | Adaptive normal | Higher when affordable |
| Shadows | Limited or baked | Nearby dynamic | Softer / longer range |
| Vegetation | Reduced density | Normal | Richer nearby density |
| Textures | Lower mip / resolution | Normal | Higher when justified |
| View distance | Shorter with distant silhouettes | Balanced | Extended |
| Effects | Minimal | Subtle | Enhanced selectively |

All tiers must preserve the same artistic identity. Do not replace the standard style with primitive shapes on mobile. Initial proposed performance goals: 30 FPS or better on agreed representative mid-range mobile hardware and near 60 FPS on agreed desktop hardware, measured in an actual populated starter area. These are targets, not promises. Document device, browser, resolution, quality setting, frame timing, draw calls, visible triangles, loading times and observed memory behaviour. Test movement, chunk transitions, editing and repeated scene entry/exit. Adjust budgets based on measurements.

## 14. First implementation task: repair the existing prototype

Do not rebuild Sunrise World or replace the engine solely for aesthetics. Inspect the current project first. Preserve terrain painting, height editing, placement, movement, existing saved worlds and other working functionality.

Create a separate visual benchmark scene or development copy: a small landscaped garden/plaza with paths, varied trees, shrubs, flower clusters, a bench, lamp, textured furniture and a representative avatar. Use the selected reference as the benchmark for detail, silhouette, contrast and finish. Keep the existing world size and expansion architecture unchanged.

Recommended sequence:

1. Capture a before screenshot and baseline performance.
2. Audit rendering settings, materials, lighting and asset sources.
3. Replace the worst trees, bushes, flowers and ground materials with a coherent asset set.
4. Improve shadows, lighting and atmospheric depth.
5. Improve terrain transitions and composition without destroying user data.
6. Capture matched before/after screenshots in the actual browser, using comparable camera, lighting and settings.
7. Report performance, remaining placeholders, asset licences and any trade-offs. Obtain visual approval before expanding the style to the full asset library and other world regions.

## 15. Acceptance checklist

- [ ] World looks like polished stylised game art rather than a primitive prototype.
- [ ] Trees and shrubs have recognisable layered foliage, not glossy balloons.
- [ ] Materials are distinguishable and use controlled highlights.
- [ ] Ground has subtle variation and intentional, clean transitions.
- [ ] Furniture and buildings have designed shapes and appropriate texture details.
- [ ] Avatar and clothing fit the same style and scale as the world.
- [ ] Lighting has depth and maintains readable colours.
- [ ] Environment includes coherent detail clusters and sufficient open space.
- [ ] Lower graphics settings preserve the visual identity.
- [ ] Existing editor controls, save/load and placement behaviour still work.
- [ ] Existing user worlds are not silently regenerated or overwritten.
- [ ] Asset licences and performance results are documented.
- [ ] Screenshots are from working gameplay, not only concept images.
- [ ] Project owner approves the visual benchmark before broad rollout.

## 16. Permanent development rule

Read this guide before any Sunrise World visual work. Include a short art-style compliance check in implementation summaries. If a requested feature conflicts with this guide, explain the conflict and propose options rather than silently lowering quality or changing the visual direction. Update this guide only with project-owner approval.

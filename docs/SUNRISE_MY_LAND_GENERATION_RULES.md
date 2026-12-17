# Sunrise — My Land Procedural Generation Rules

**Purpose:** Permanent instructions for Claude Code when generating new personal lands.

## 1. Objective and scope

My Land is primarily a creative decorating and landscaping game, not a survival game or a wilderness exploration simulator. Generate a beautiful, coherent starting island that feels like a small handcrafted storybook landscape, with enough open space for the player to transform it into their own home, gardens or village.

Follow the existing Sunrise art and nature style guides and the approved My Land reference images. Nature should be painterly and organic, with muted colours and optimised stylised models. Preserve the separate shared Sunrise World map; these rules apply specifically to personal My Land generation.

A new island must be attractive before decoration, but must not look like a completed garden that leaves the player nothing to design. Do not confuse a fully decorated showcase island with the default starter island.

## 2. Scale and land allocation

Use the following proposed starting settings unless the project already has a newer approved configuration. Keep them configurable, not scattered as hardcoded constants. Do not resize existing saved islands.

| Setting | Starting target |
|---|---|
| Map dimensions | 128 × 128 m (Animal Crossing-inspired scale, not an exact conversion) |
| World scale | 1 unit = 1 metre |
| Above-water land | Approximately 60–75% of total map area |
| Readily buildable, connected terrain | At least 50% of above-water land, excluding protected spawn infrastructure |
| Woodland / natural vegetation zones | Approximately 20–30% of above-water land |
| Steep or rocky land | No more than approximately 10% of above-water land for the default gentle island |
| Starter home plot | At least 16 × 16 m of contiguous, gently sloping or level land |
| Additional building areas | At least two separate clearings, each approximately 12 × 12 m or larger |
| Main paths, where provided | Approximately 1.5–2.5 m wide |
| Default terrain relief | Mostly gentle; approximately 4–10 m from low inland ground to the highest ordinary hill |

The percentages are design targets, not a partition: woodland, slope and buildability are different masks and may overlap where appropriate. Compute buildable area using actual slope, water, collision and clearance checks, not visual appearance alone. Do not count isolated tiny patches as usable building space. Adjust the values after in-game testing and user approval.

## 3. Generation order — mandatory

Generate coherent environmental data before placing decorative objects. Each stage must use the results of the previous stages.

1. Choose a deterministic seed, generator version and island template.
2. Generate landmass, coastline, elevation and broad landscape features.
3. Reserve the spawn point, starter plot, additional construction areas and major travel corridors.
4. Generate lakes, streams or ponds where compatible with the terrain; calculate drainage and shorelines.
5. Calculate slope, moisture, distance to water, terrain material and vegetation suitability maps.
6. Create or revalidate paths, bridges and access routes, if present, and protect their footprints.
7. Assign blended ground materials and vegetation density masks.
8. Place large trees, rocks and landmarks using spacing, terrain and exclusion rules.
9. Add shrubs, flowers, grass, moss and smaller environmental details.
10. Apply the approved lighting, materials and rendering profile.
11. Validate the island before presenting it to the player. Repair or regenerate invalid areas deterministically.

Do not independently scatter trees, grass, rivers and buildings across a noise-generated heightmap. Do not generate vegetation before reserving construction areas and paths.

## 4. Terrain and coastline rules

- Prefer a coherent main island with a naturally rounded, irregular coastline. Small coves, beaches and headlands are welcome; avoid perfect circles, squares, repeated zigzags and disconnected fragments in the default template.
- Use broad, smooth hills and low valleys. Use noise at multiple scales only to support intentional landforms, not to make every metre uneven.
- Provide a mixture of open meadows, woodland edges, gentle slopes and shoreline areas. Do not create a completely flat field or an island dominated by steep mountains.
- Keep starter plots and construction clearings level or gently sloping. As a starting check, use a slope of 5° or less for readily buildable surfaces, with actual footprint and height-variation checks for buildings.
- Normal travel corridors should generally be below 20° where possible. Steeper terrain may exist but must not be the only route to an important location. Match collision and slope checks to the existing avatar controller.
- Blend cliffs, stone, grass and soil naturally. Do not expose stretched textures, jagged mesh triangles, visible terrain seams or unnatural vertical walls except intentional cliff features.
- Generate terrain at an editing resolution suitable for smooth landscape tools (0.5–1 m sampling is a proposed starting point); do not confuse terrain sampling with furniture snapping.
- Make all ordinary personal terrain editable by the owner, within technical and boundary constraints. Do not lock all starting features into permanent scenery.

## 5. Water and drainage rules

Water should complement decorating space, not consume or divide the entire island.

- A pond or small stream is optional. Use one coherent main water feature for the default template rather than many unrelated ponds or rivers. Ocean around the island is separate from inland water.
- Rivers and streams should follow plausible downhill drainage, joining another watercourse, a lake or the ocean where appropriate. Flat lake and ocean surfaces must maintain consistent water levels.
- Generate water and terrain together: gently sloping banks, shallow margins, deeper centres and continuous shorelines. Avoid carving a deep uniform trench through flat ground.
- Keep inland water away from reserved building plots and the spawn point. Ensure both sides of important waterways are reachable via land, bridges or another supported route.
- Use muted blue-green water with gentle ripples and depth variation. Place reeds, stones and water plants only at suitable depths and bank locations.
- A decorative waterfall may be included where a natural elevation change supports it, but it is not mandatory for every seed.
- No real-time fluid simulation is required. Use stable, efficient water representations compatible with the existing terrain editor.

## 6. Vegetation follows environmental rules

Use a combination of environmental suitability masks, irregular clustering and minimum spacing. Every generated object should have a reason to be in its location.

| Environment | Placement rule |
|---|---|
| Woodland | Groups of mature and younger trees with varied canopy sizes, natural gaps and suitable undergrowth |
| Woodland edge | Transition gradually to smaller trees, shrubs, ferns and meadow plants |
| Meadow | Mostly open grass, occasional trees, scattered irregular wildflower patches |
| Riverbank / pond | Reeds, moisture-loving plants, moss and stones at suitable water depths |
| Beach | Sand, sparse coastal grasses and occasional rocks; no dense ordinary forest in the water or on bare sand |
| Hill / exposed slope | Suitable trees on moderate slopes, exposed stone on steeper slopes |
| Paths and buildings | Short grass and restrained edge planting; no objects blocking access |
| Construction clearings | No large trees, rocks, water or dense obstacles inside reserved footprints |

### Tree placement

- Use approved, organic stylised tree models with irregular canopies, matte materials and varied branching.
- Group trees in woodland pockets instead of evenly covering the entire island.
- Use actual model footprint and canopy bounds to choose spacing. As initial artistic targets, mature trees may be approximately 4–8 m tall, with typical trunk spacing of 3–7 m depending on the species and canopy. Permit controlled canopy overlap but prevent trunk and collider overlap.
- Vary model variant, rotation, age and size within species-appropriate ranges. Avoid exaggerated random scaling or random colours.
- Leave natural clearings and attractive views. Keep paths, spawn and home areas unobstructed.

### Grass, shrubs and flowers

- Use soft, short grass and painterly ground textures for continuous meadow coverage. Do not cover the world with identical tall, dark spikes.
- Vary density naturally: maintained lawns and paths should be relatively clear; woodland edges and damp areas may have richer growth.
- Place flowers in small, irregular groups, with space between groups. Do not create continuous rows of identical round flower bushes or cover the island in decorations.
- Mix low ground cover, short grass, ferns, flowers, shrubs and taller trees. Do not use all species everywhere.
- Generated plants and rocks must sit correctly on the ground, not float, sink excessively or intersect structures.
- Use instancing and distance-based detail for repeated small vegetation; visual grass is not required to have individual physics colliders.

## 7. Terrain colours and materials

The approved style is Painterly Storybook Nature, combined with Cosy Decorative Chibi 3D characters and furniture. High-quality stylised graphics, balanced with browser performance.

Use the following illustrative material palette as a starting point. Test colours in the actual renderer under approved lighting; HEX values do not guarantee identical rendered colours.

| Material | Suggested base colour |
|---|---|
| Meadow grass | #899B64 |
| Sunlit grass | #A8B77C |
| Shaded grass | #65764D |
| Sage foliage | #9DAF8A |
| Olive foliage | #788451 |
| Forest green | #3D6045 |
| Tree bark | #70543D |
| Natural stone | #A8A294 |
| Earth and stone paths | #C6B9A3 |
| Sand | #D6C4A1 |
| Water | #648E91 |
| Dusty pink flowers | #D4A1A5 |
| Lavender flowers | #A39AC1 |

- Use subtle colour and texture variation across terrain, with smooth transitions between grass, dirt, sand and rock.
- Natural materials should be predominantly matte. Use texture details and appropriate shading rather than excessive gloss or uniformly flat colour.
- Terrain materials should retain their visual quality after raising, lowering or painting the ground.
- No neon lime grass, saturated cyan water, randomly coloured tree canopies, glossy plastic vegetation, harsh black grass spikes or flat washed-out lighting.
- Do not randomise the lighting and global colour palette for each seed. The Sunrise visual identity should be consistent across all ordinary island templates.

## 8. Composition, starter areas and accessibility

An island is a place to live and decorate, not just a collection of terrain features.

- Give each island a recognisable landscape composition: a central or accessible home area, open foreground or meadow, natural woodland pockets and an attractive shoreline or viewpoint.
- Preserve at least one unobstructed view from the home/spawn area toward a natural feature. Use trees and hills to frame views rather than obscure everything.
- Provide simple paths or clearly navigable terrain between key areas. Optional paths should be curved and follow the land, not a rigid road grid unless the template calls for it.
- Ensure the avatar spawns on safe, dry, level terrain with adequate headroom and no collisions. Validate a route to the starter plot, additional clearings and an accessible shore/viewpoint; support Return Home.
- A small cottage, basic path or arrival point may be provided if consistent with the existing starter experience. Keep these editable or removable where gameplay permits.
- Do not automatically fill every island with fountains, pergolas, museums, cafés, elaborate gardens or premium furniture. Those belong in showcase islands, optional templates or player creations. Respect inventory and item ownership.
- Do not force users to spend coins or grind resources simply to clear enough land for their first house.

## 9. Island templates and seed variation

Initially implement one reliable gentle meadow island template before expanding to other types.

Possible future templates: Woodland Retreat, Riverside Island, Coastal Garden and Blank Canvas. These are suggestions, not a requirement to implement all of them now.

Each template should define configurable ranges for land coverage, hill height, water features, forest density and clearings. All seeds must pass the same safety, access and buildability checks.

Different seeds should produce meaningfully different coastlines, hill positions, forest pockets and water locations. Do not merely change the rotation of trees or swap flower colours. All seeds should retain the approved artistic style and scale.

Provide a preview and optional regenerate action before the player confirms a new island. Once the player starts editing, regeneration must require explicit confirmation and must not silently erase the world.

## 10. Determinism, editing and saving

- Persist the world seed, generator version and generation settings. Use stable deterministic randomness based on seed and world coordinates, not load order or frame timing.
- Store large-scale terrain and hydrology consistently across the island before detailed vegetation placement, including across chunk borders if chunks are used.
- Give generated objects stable IDs. Save removed generated objects, terrain edits, paint changes, water edits and player-placed objects separately from the baseline generation.
- Reloading, travelling away and returning, changing graphics settings or loading neighbouring chunks must not resurrect deleted trees, duplicate objects or change the actual terrain.
- Terrain changes must update relevant meshes, collision and water boundaries. For generated objects affected by editing, apply predictable attachment/removal rules; do not silently destroy user-placed or purchased objects.
- Do not automatically repopulate player-cleared land. Any replanting or restoration should be an explicit editing action.
- Generator updates must not replace existing islands. Preserve old generator versions or implement a tested migration strategy.

## 11. Browser performance and asset rules

- Reuse the existing rendering engine, asset library and terrain tools where practical. Inspect the actual implementation first.
- Use approved GLB/glTF models, shared textures and materials, instanced vegetation, appropriate LODs and efficient collision shapes.
- Use spatial indexing for placement and collision checks. Generate expensive environmental data once, cache it and use background workers where appropriate.
- For a compact personal island, prefer the simplest architecture that meets measured performance targets. Do not introduce complex open-world streaming unnecessarily; retain compatible chunking if already useful.
- Suggested targets: approximately 60 FPS on suitable desktops and 30 FPS on representative mid-range mobile devices. Measure performance rather than assuming these targets are achieved.
- Preserve the same artistic identity at lower quality settings. Reduce distance, detail and density selectively instead of substituting neon terrain or visibly crude placeholder assets.
- Use Blender and approved licensed models where appropriate. Do not purchase assets or services without permission.

## 12. Automated generation quality gate

A generated island must pass these checks before being accepted. Use the configured numeric targets and actual collision/navigation data, not screenshot appearance alone.

| Check | Acceptance condition |
|---|---|
| Spawn | Safe, dry, level and unobstructed |
| Land coverage | Within the configured template range |
| Buildable land | Meets minimum usable-area target, with connected space and required clearings |
| Home plot | Reserved footprint is clear of water, steep slopes and obstacles |
| Access | Key locations reachable with supported avatar movement |
| Water | No invalid levels, major shoreline artifacts or unreachable required areas |
| Vegetation | Correct biome, slope, water and exclusion masks; no major overlaps |
| Boundaries | No holes, unintended seams or unsafe access beyond the playable map |
| Reproducibility | Same seed and generator version recreate the same baseline |
| Editing | Test terrain changes, removal and placement, then reload and verify persistence |
| Ownership | No premium or unowned decorations granted accidentally |
| Performance | Meets agreed benchmark on tested devices, or reports measured shortfall |

Use bounded deterministic retries or targeted repairs for invalid seeds. If generation still fails, use a validated fallback template and report the failure for debugging. Never silently display a broken island.

Automated checks cannot establish artistic quality on their own. Add a separate visual review.

## 13. Visual review and developer tools

Create a small generation debug panel or equivalent developer tool that can display the seed, template, generation version, land coverage, buildable percentage, clearings, vegetation counts and validation results. Provide optional overlays for elevation, slope, water, biome, vegetation density and reserved building areas.

Generate at least five different seeds for initial visual review and run automated validation on at least twenty seeds (proposed minimums, increase as needed). Show actual browser screenshots from consistent camera and lighting conditions:

- Full overhead island view.
- Normal avatar-height view from the starter area.
- Open construction clearing.
- Woodland edge or natural path.
- Shoreline or pond, where present.

Compare with the approved My Land visual references. Verify that the colours are calm, grass looks soft, land feels naturally composed and sufficient room remains for player decoration. Do not use cinematic renders as proof of actual gameplay quality.

## 14. Immediate task for Claude Code

1. Read this file, the existing Sunrise art/nature guides and the My Land visual redesign specification, if present.
2. Inspect the existing procedural generator, saved world data, terrain editor, asset registry and avatar controls. Identify which rules already exist, which are missing, and which proposed values need adjustment.
3. Add a central, versioned configuration for the personal island generation rules. Document any deviations from this specification and their reasons.
4. Implement or improve one gentle meadow starter template in a separate test environment or behind an appropriate development flag.
5. Add deterministic generation, validation and debug tools. Preserve existing saved worlds and the separate shared map.
6. Produce multiple actual playable island examples, screenshots, measured validation statistics and performance results.
7. Obtain my approval of the generated layout and visual style before making the new generator the default for new users. Do not alter existing worlds without a migration plan and approval.
8. Update the project documentation and CLAUDE.md so these rules remain in force whenever My Land generation changes.

**Final rule:** Nature decides where things belong. Art decides how they look. The player decides what the land becomes. Generate a beautiful canvas for decorating, not a finished decoration showcase or a random wilderness.

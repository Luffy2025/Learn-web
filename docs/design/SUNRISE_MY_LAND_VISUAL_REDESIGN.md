# Sunrise — My Land Visual Redesign

**Implementation brief for Claude Code**  
**Art direction:** Painterly Storybook Nature + Cosy Decorative Chibi 3D  
**Quality target:** High-quality stylised graphics, balanced with browser performance.

## Visual references — read first

Open and inspect the actual image files linked below using your image-reading tools. These are the primary references for this task. Do not rely only on their filenames or captions.

### Target A — Overhead garden and layout

![Target A: redesigned My Land overhead garden](images/target-overhead.png)

Study the curved stone paths, cottage, fountain courtyard, layered planting, raised seating terrace, pond, waterfall, natural fences and open meadow. The overall palette is muted, warm and harmonious.

### Target B — Ground-level gameplay

![Target B: redesigned My Land gameplay view](images/target-gameplay.png)

Study the ordinary gameplay camera, avatar scale, foliage silhouettes, softly textured materials, warm daylight, believable shadows and the way the path leads through the garden. Preserve the existing Sunrise interface and avatar identity.

These are AI-generated visual concepts, not screenshots of a working build. They establish the artistic target; exact geometry, lighting and density must be adapted to real-time browser performance. Do not use the concept images as flat backgrounds or substitute them for interactive 3D assets.

### Current implementation — before redesign

![Current gameplay: bright grass and harsh vegetation](images/current-gameplay.webp)

![Current overhead view: existing cottage and garden layout](images/current-overhead.webp)

The visible problems are overly saturated lime-green terrain, dark spiky grass, inconsistent foliage, washed-out lighting and a garden that feels disconnected from its surrounding landscape. Diagnose the actual code and assets before deciding what to change.

---

# Part 1 — Master implementation prompt

## Objective

Redesign the existing My Land environment using the attached concept images as the primary visual reference.

The current implementation looks too bright, artificial, repetitive and unfinished. I want a beautiful, natural, carefully landscaped personal world that feels like a polished decorating and social life-simulation game.

The target style is **Painterly Storybook Nature combined with Cosy Decorative Chibi 3D**. We are not targeting realism. We are targeting high-quality stylised graphics balanced with browser performance.

Do not rebuild the entire application. Improve the existing implementation while preserving all working features. Read the existing Sunrise art and nature style guides where available. Keep the two-map architecture and existing map dimensions and saved worlds intact during this visual task.

## 1. Overall visual direction

The environment should feel:

- Peaceful and relaxing.
- Warm and welcoming.
- Natural and organic.
- Beautifully landscaped.
- Slightly whimsical.
- Soft and elegant.
- Rich in detail without being visually overwhelming.
- Consistent in colour, materials and model quality.

The attached images represent the intended artistic direction and visual composition, not simply a collection of objects to reproduce.

## 2. Colour palette — very important

Replace the fluorescent green appearance with a muted, natural colour palette.

| Material | Suggested base colour |
|---|---|
| Meadow grass | `#899B64` |
| Sunlit grass | `#A8B77C` |
| Shaded grass | `#65764D` |
| Sage green | `#9DAF8A` |
| Olive foliage | `#788451` |
| Forest green | `#3D6045` |
| Tree bark | `#70543D` |
| Natural stone | `#A8A294` |
| Pathway stone | `#C6B9A3` |
| Warm cream | `#EEE4D2` |
| Terracotta roof | `#B67D61` |
| Dusty pink flowers | `#D4A1A5` |
| Lavender flowers | `#A39AC1` |
| Pond water | `#648E91` |
| Soft yellow | `#E3D9AC` |
| Warm gold | `#C5A16B` |

Treat these colours as starting material values and adjust them under the actual game lighting. Colours must feel harmonious across the entire environment.

Avoid neon greens, overly saturated flowers, bright blue water, pure white highlights and harsh black shadows.

Do not solve the colour problem solely by applying a global desaturation filter. Correct the underlying materials, lighting, exposure and colour management. Do not unnecessarily alter UI or avatar colours.

## 3. My Land composition

Use Target A as the reference for how a completed personal garden could be arranged.

Create a beautifully composed benchmark garden containing:

- A storybook cottage as the main architectural focal point.
- A curved natural stone entrance pathway.
- A wooden floral entrance arch.
- A central circular fountain courtyard.
- A small landscaped pond.
- A natural rock waterfall.
- A raised garden seating area.
- An outdoor dining pergola.
- Wooden garden fences.
- Stone retaining walls.
- Decorative garden lanterns.
- Mature broadleaf trees.
- Flowering trees.
- Mixed flower beds.
- Soft open grass areas.

The layout should feel organic rather than rigidly square. Use curves, gentle elevation changes, layered planting and natural transitions between different areas.

Do not randomly scatter all decorations across the landscape. Create distinct spaces with clear purposes and connect them naturally through pathways.

This completed garden is a visual benchmark and example of what users can create. Do not force every new personal land to contain all these decorations. Preserve open areas for user creativity.

## 4. Grass and terrain

Replace the existing tall, dark, sharp grass clusters. The grass should look like soft, continuous meadow coverage.

Use:

- Shorter, softer grass blades.
- Subtle differences in height.
- Natural colour variation.
- Small irregular clusters.
- Gentle wind movement.
- Fine ground-cover textures.
- Occasional wildflowers.
- Longer grass near rocks, fences and woodland edges.

Keep grass shorter around houses, paths, courtyards and maintained gardens. The terrain texture and grass models should blend naturally.

Avoid the appearance of hundreds of identical dark spikes scattered across a bright green surface.

Provide smooth transitions between grass, soil, stone, sand and water. Preserve all terrain editing capabilities.

## 5. Trees and vegetation

Create a coherent vegetation collection using the attached images as references.

Trees should have:

- Broad, irregular canopies.
- Natural branch structures.
- Carefully designed leaf clusters.
- Soft foliage colours.
- Textured trunks.
- Matte materials.
- Appropriate proportions relative to the avatar and buildings.

Provide a mixture of mature broadleaf trees, flowering trees and selected evergreen trees. Avoid excessively dark pine trees and randomly coloured tree canopies.

Flower beds should use layers of vegetation at different heights. Combine low ground-cover plants, lavender, daisies, roses, hydrangeas, ornamental grasses and small shrubs.

Do not use only large spherical flower bushes. Group plants into attractive, irregular arrangements. Follow nature-based placement rules and preserve clear paths and buildable areas.

## 6. Cottage and architectural style

The house should follow a handcrafted storybook cottage style.

Include:

- Warm cream exterior walls.
- Terracotta roof tiles.
- Natural wooden structural beams.
- Rounded or bevelled architectural edges.
- Detailed doors and windows.
- Muted sage-green shutters.
- Stone foundations.
- Flower boxes.
- Climbing roses.
- Warm window lighting.
- A detailed chimney.

Use actual architectural geometry and appropriate textures rather than plain boxes. Maintain a consistent design language across houses, fences, pergolas, bridges and garden furniture.

## 7. Pathways and courtyards

Replace simple flat pathway materials with attractive stylised natural stone paving.

Pathways should have:

- Irregular rounded stone shapes.
- Warm beige and grey colour variation.
- Visible but subtle joints.
- Natural curved edges.
- Appropriate surface detail.
- Smooth transitions into surrounding grass.

The fountain courtyard should form a recognisable circular or gently curved social space.

Avoid jagged terrain boundaries and exposed triangular mesh artifacts. Use reusable path and paving systems so users can create similar designs themselves.

## 8. Pond and water

The pond should be a natural garden feature rather than a flat blue surface.

Include:

- Soft animated ripples.
- Natural blue-green water.
- Depth-based colour variation.
- Subtle reflections.
- Shallow shoreline effects.
- Rounded rocks.
- Reeds.
- Lily pads.
- Water flowers.
- A small decorative waterfall.

Create smooth, naturally sloping banks. Avoid vertical trench-like walls and jagged shoreline geometry. Ensure plants do not appear floating above deep water.

Use efficient water shaders suitable for browser rendering. Realistic fluid simulation and costly real-time reflections are not required.

## 9. Lighting and atmosphere

The reference images use soft, warm natural sunlight and attractive environmental shadows.

Improve the lighting system to create a clear distinction between sunlit and shaded areas.

Use:

- Warm directional sunlight.
- Soft ambient illumination.
- Natural shadows beneath trees and objects.
- Contact shadows where appropriate.
- Subtle ambient occlusion.
- Controlled exposure.
- Correct colour management.
- Atmospheric distance fog.
- Soft sky gradients.
- Natural-looking clouds.

Avoid excessive ambient lighting that removes all depth. Avoid strong bloom, harsh reflections and overly dramatic cinematic effects during normal gameplay.

The environment must look attractive from ordinary gameplay camera positions, not only staged screenshots.

## 10. Model and material quality

Use Blender to create or refine original Sunrise assets. Use appropriately licensed free models when they meet the selected visual standard.

Official assets should contain:

- Carefully designed silhouettes.
- Appropriate modelling detail.
- Rounded edges where suitable.
- High-quality stylised textures.
- Correct material properties.
- Consistent scale.
- Optimised geometry.

Use primarily matte materials for vegetation, stone and wood. Cloth should look like cloth. Wood should look like wood. Stone should look like stone. Do not make every object look like coloured plastic.

Save editable Blender source files and export game-ready GLB models. Bake procedural materials when necessary. Validate exported materials and textures inside the actual website.

Do not use crude primitive geometry as final official assets. Do not purchase assets or consume paid generation credits without permission. Record the licence and source of third-party assets.

## 11. Gameplay and user creativity

Preserve the existing:

- Avatar movement.
- Rabbit companion.
- Camera controls.
- Landscape editing.
- Object placement.
- Inventory.
- Map.
- Building tools.
- Saving functionality.

All visual improvements must remain compatible with the decorating system. Users should be able to recreate environments like the reference images themselves using the available building tools, terrain tools, vegetation and decoration library.

The garden benchmark must not depend entirely on hardcoded scenery that users cannot modify. Do not overwrite existing user creations or saved landscapes.

## 12. Performance

Maintain high-quality stylised graphics balanced with performance.

Use appropriate techniques such as:

- Instanced vegetation.
- Shared materials.
- Texture atlases.
- Compressed textures.
- Level of Detail (LOD).
- Frustum culling.
- Distance-based vegetation density.
- Efficient shadow rendering.
- Simplified collision meshes.
- Adaptive graphics settings.

Do not sacrifice the entire artistic direction to improve performance. Measure performance using actual browser gameplay, recording hardware, graphics settings, FPS and frame time where possible.

## 13. Implementation process

First, inspect the current renderer, terrain system, materials, vegetation system and model library. Determine which systems actually cause the visible problems. Do not assume the rendering engine or technical architecture without inspecting the code.

Then implement the improvements in this order:

1. Correct lighting, colour management and exposure.
2. Replace the excessively bright terrain palette.
3. Improve grass rendering.
4. Improve vegetation models and materials.
5. Improve pathways and natural terrain transitions.
6. Improve water and shorelines.
7. Create the benchmark garden layout.
8. Improve architectural and decorative assets.
9. Test gameplay and editing.
10. Optimise performance.

Create one polished benchmark environment before applying the changes to every saved world. Treat Part 2 below as the immediate first task and obtain visual approval before proceeding with the wider redesign.

## 14. Visual acceptance

Provide actual browser gameplay screenshots from:

- An overhead garden view.
- The entrance pathway.
- The central fountain courtyard.
- The cottage entrance.
- The pond and waterfall.
- A shaded woodland area.
- An open meadow.

Compare these screenshots against the attached design references. For before/after tests use the same camera position and comparable scene settings.

Do not mark the redesign complete simply because the requested objects have been added. The final result must demonstrate coherent colours, attractive materials, natural vegetation, soft lighting and intentional environmental composition.

If a visual target cannot be achieved with the existing renderer or available models, explain the limitation and propose an appropriate solution. Do not silently reduce the quality requirements.

The objective is to create a beautiful, editable miniature world that users genuinely enjoy decorating and spending time in.

---

# Part 2 — Immediate first task: fix colours and lighting

Before changing any models or adding new decorations, fix the overall visual colour and lighting foundation of Sunrise My Land.

Compare the current gameplay screenshot with Target B.

The current environment is too bright, too green, too saturated and too flat.

I want:

- Muted olive and sage-green grass.
- Natural foliage colours.
- Warm beige pathways.
- Soft terracotta, cream and wood tones.
- Dusty pink and muted lavender flowers.
- Soft blue-green water.
- Warm natural sunlight.
- Visible but soft environmental shadows.
- Natural atmospheric depth.

Inspect the current material colours, shaders, lighting, tone mapping, exposure and texture colour-space configuration.

Correct these systems individually rather than applying an extreme global colour filter.

Do not change the map size, existing layout, terrain geometry, gameplay functionality or user-created objects during this task.

Create a controlled before-and-after comparison using the same camera position.

Give me three selectable visual presets:

- **A. Soft natural daylight.**
- **B. Warm storybook sunlight.**
- **C. Muted painterly afternoon.**

Let me visually approve the colour and lighting foundation before continuing with new assets or landscaping.

---

# Part 3 — Development priorities

| Stage | Improvement | Priority |
|---|---|---|
| 1 | Colour palette and tone mapping | Critical |
| 2 | Lighting and shadows | Critical |
| 3 | Grass and terrain textures | Critical |
| 4 | Vegetation consistency | High |
| 5 | Natural pathways | High |
| 6 | Water and shorelines | High |
| 7 | Cottage and furniture models | High |
| 8 | Garden composition | High |
| 9 | Performance optimisation | Essential |

## Final rule

The latest design images are the visual benchmark; the existing working game remains the technical foundation. High-quality stylised graphics and good performance must be balanced through real browser testing. Stop and obtain approval of the visual foundation before expanding the redesign across the world.

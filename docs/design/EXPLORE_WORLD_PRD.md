# The Explore world: the product owner's map

**Status:** being built, for review. The Explore world everyone visits now stays as it is until the product owner approves the new one.

The product owner's picture (20 February 2027, "this should be the layout of the place when you click the explore button"): a storybook island world with Sunrise Village in the middle and named places round it. The rules: [SUNRISE_MY_LAND_GENERATION_RULES.md](../SUNRISE_MY_LAND_GENERATION_RULES.md) (the product owner: they're for the Explore world too), with the art from [SUNRISE_NATURE_ART.md](../SUNRISE_NATURE_ART.md).

## Decisions (the product owner, 20 February 2027)

- **Size: 4096 × 3072 m** (4 × 3 km), as in the picture. North is up.
- **Land first, buildings next.** Stage 1: the whole landscape with the models Sunrise has. Stage 2: new Blender models (the castle, the barn and silo, market stalls, beach umbrellas, crystals, a stone bridge) put in their places.
- **Extras: yes**: the Sky Gardens (small floating islands), the rainbow over the waterfalls, the volcano islet.
- **Just the place.** No Map Edit Mode screen and no place names on the map for now.

## The layout (from the picture; the village's fountain is the middle)

| Place | Where | What's there |
|---|---|---|
| **Sunrise Village** | the middle | the fountain square (as now), houses along its streets, lanterns, blossom trees; roads out to every place, stone bridges over the rivers |
| **Frostpeak Mountains** | the north | high peaks with snow, rocky slopes, pine woods on their feet; a waterfall where the river starts |
| **Sunrise Castle District** | north-east | a high plateau with cliffs, reached by a road up its gentle south-west side; the castle's place kept (stage 2); waterfalls off its cliffs into a second river |
| **Verdant Forest** | west | thick woods on rolling hills, a clearing with a giant old tree (the treehouse, stage 2), deer and foxes |
| **Golden Fields Farm** | east | fields in rows, sunflowers, fences, cows and sheep, the windmill; the barn's place kept (stage 2) |
| **Silverfall Valley** | south-west | a high cliff with waterfalls into a valley, a lake, blossom and wisteria trees; the rainbow (stage 2) |
| **Blossom Beach** | south | a sandy beach, the dock and a boat; umbrellas (stage 2) |
| **Luminous Isle** | south-east, over the water | a small island, an arch, crystals (stage 2) |
| **The volcano islet** | far south-east | a small rocky cone in the sea |
| **Sky Gardens** | above the north-west | small floating islands with gazebos (stage 2) |
| **Rivers and a lake** | | one from the mountains past the village to the lake, then to the sea; one from the castle's cliffs to the south-east bay |

## Stage 1: the landscape (this stage)

1. `js/world/explore.js`: the layout, worked out a piece at a time near you (4 × 3 km is too big to work out all at once): heights, ground, what grows, where the village's houses go, the roads, rivers, bridges, waterfalls. The same for everyone (one seed; only + − × ÷, sqrt and floor).
2. The land's checks (the rules' section 12, on a 4 m grid): land and steep shares, every place reachable on foot from the village by road, roads gentle (20° or less) and never under water, nothing growing in the rivers, roads or houses.
3. World → ⋮ → **New Explore world preview (for review)**: walk round it, nothing saved; the Island report shows its checks and maps.
4. Tests and screenshots of every place; then the product owner decides.

## Stage 2: buildings and extras

The castle, the barn and silo, market stalls, beach umbrellas, crystals, a stone bridge, the giant treehouse tree, the Sky Gardens and the rainbow: Blender models (docs/BLENDER.md) put in the places kept for them.

## After approval

Explore takes you to the new world. The big world's "square km" live channels and the Map's Whole world zoom are fitted to its 4 × 3 km.

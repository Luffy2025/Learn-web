# The Explore world: the product owner's map

**Status:** stage 1 (a first landscape from the first picture) is built as a preview. The plan below follows the second picture. The Explore world everyone visits now stays as it is until the product owner approves the new one.

**The pictures:**
- **First** (20 February 2027): "this should be the layout of the place when you click the explore button".
- **Second** (18 December 2026): the **Sunrise World Map**, [images/explore-world-map.png](images/explore-world-map.png). It is the layout we build to now.

**The rules:** [SUNRISE_MY_LAND_GENERATION_RULES.md](../SUNRISE_MY_LAND_GENERATION_RULES.md) (the product owner says they apply to the Explore world too), the art in [SUNRISE_NATURE_ART.md](../SUNRISE_NATURE_ART.md), the sizes in [SIZES.md](../SIZES.md) (everything in proportion to the avatar) and the budgets in [PERFORMANCE.md](../PERFORMANCE.md).

## Decisions

- **Size:** 4096 × 3072 m with north up (20 February; kept on 18 December 2026).
- **Order:** land first, then buildings (20 February).
- **Extras:** the Sky Gardens (now Event Island), the rainbow and the volcano islet (20 February). The volcano islet stays (18 December 2026), out in the sea to the far south-east. *Open:* Luminous Isle isn't in the second picture.
- **The map screen:** later (18 December 2026). It is not part of this plan.
- **The second picture replaces the first one's layout** ("combine your plan with this one", 18 December 2026).

## How big studios build a world this size (the research, 18 December 2026)

1. **Paper map first.** Every region, road, river and landmark is placed and sized on paper, with walking times, before anything is built.
   - Big shapes hide what's behind them, so you want to go and look (Zelda: Breath of the Wild).
   - A few landmarks can be seen from anywhere so you never get lost: here the castle, the snowy peaks and the lighthouse.
2. **Block-out before art.** The real ground, water and roads come first, with plain blocks at each building's real size. The team walks it and fixes distances, slopes and sight lines while changes are cheap.
3. **Landmarks by hand, filler by rules.** The castle, the plaza, the lighthouse, the windmill and the tree house are placed by hand. Trees, flowers, fences and rocks follow painted "what grows here" maps (Horizon Zero Dawn, Far Cry 5).
4. **Only what's near you is loaded fully.** The world is cut into a grid of squares. Faraway squares show one cheap stand-in (Unreal's World Partition and its stand-ins, called HLODs).
5. **One region finished first.** Its look is approved, then the rest follows (our rule: the benchmark comes first).
6. **A budget per region**, measured on the weakest device the game supports.

The sources:
- [GDC: Horizon Zero Dawn's placement](https://gdcvault.com/play/1024120/contactUs)
- [GDC: Far Cry 5's world generation](https://gdcvault.com/play/1025557/Procedural-World-Generation-of-Far)
- [Unreal World Partition](https://dev.epicgames.com/documentation/unreal-engine/world-partition-in-unreal-engine)
- [How Nintendo solved Zelda's open world problem](https://gmtk.substack.com/p/how-nintendo-solved-zeldas-open-world)
- [Legibility in open world design](https://gamedeveloper.com/design/realism-and-legibility-in-open-world-level-design)

## The layout (the second picture; the Town Plaza's fountain is the middle)

| Region | Where | What's there |
|---|---|---|
| **Town Plaza** | the middle | a round paved square with the fountain, a clock tower, market stalls, banners and lamp posts; a flower arch with steps on its south side; roads out to every region |
| **Castle Kingdom** | the north | the castle on a high plateau with blossom trees, walls and stairs; waterfalls off its cliffs; an arched stone bridge |
| **Mountain Region** | north-east | rocky hills, a wooden watchtower, a stone bridge over the river, pine woods |
| **Snowy Peaks** | far north-east | snowy mountains, a frozen waterfall, ice crystals, snowy pines |
| **Event Island** | floating, north-west | a small island in the sky with a moon arch, glowing rings and a balloon (the Sky Gardens) |
| **Forest** | west | thick woods, a giant tree with a tree house, mushrooms, lanterns |
| **River & Lake** | centre-west | the lake with a gazebo on an island, a swan, lily pads and a small dock; the river runs through it with stone bridges and waterfalls |
| **Residential Village** | east | cottages with purple roofs, gardens, white fences, banners |
| **Flower Garden** | south-east of the plaza | a white gazebo, purple and pink trees, flower arches, fences |
| **Farm Fields** | south-west | the windmill, a red barn, wheat fields, a vegetable patch, sheep, a scarecrow, fences |
| **Beach & Harbor** | the south | sand, palms, umbrellas, loungers and surfboards; the lighthouse, a wooden pier, a sailboat; rocks in the sea |
| **Volcano islet** | far south-east, in the sea | a small rocky cone (kept from the first picture) |
| **Rivers** | | from the castle and the mountains, through the lake and over waterfalls to the sea between the farm and the beach |

All of it sits on cliffs above the sea, with grass on top and rocky edges.

## The stages

Each stage ends with one test and one review ([PROCESS.md](../PROCESS.md)). Nothing moves on without the product owner's OK.

| Stage | What's built | What the product owner sees |
|---|---|---|
| **1. Paper map** | The second picture's layout in `js/world/explore.js`: the regions, roads, rivers, lake and waterfalls. Each building's footprint is sized by SIZES.md. Checked in Node on a 4 m grid: everything reachable on foot from the plaza, roads at 20° or less and never under water, nothing growing on roads, water or houses, the walking times between regions. | One top-down picture of the map to approve |
| **2. Block-out** | The real ground and water, with plain blocks at each building's real size. Walk it from ⋮ → New Explore world preview. | Walking it and saying what to move |
| **3. Speed groundwork** | Loading by grid squares, a cheap stand-in for each faraway square, and plants drawn in batches per square. Done before the art so it never gets slow. | The ⋮ → Show speed numbers on a computer and a phone |
| **4. One region finished** | The Town Plaza at full quality: the fountain, clock tower, stalls and banners, as Blender models ([BLENDER.md](../BLENDER.md)). | Approving the look |
| **5. The other regions** | One at a time: Castle, Village, Farm, Forest and its tree house, Lake, Flower Garden, Mountains and Snowy Peaks, Beach & Harbor, Event Island. | One check per region |
| *Later* | The World Map screen from the picture: region names, the regions bar, the My Home Land card, travel to a region. Its own plan when the product owner asks. | |

**Kept from stage 1 (the first picture):** the preview menu item, the land plan hooks (`heightAt`, `kindAt`, `biomeAt`, `objectsIn`), the checks, the Island report and the fountain square, the houses, the windmill, the dock, the boat, the fences and the animals. The layout itself is redrawn.

## After approval

Explore takes you to the new world. The big world's "square km" live channels and the Map's Whole world zoom are fitted to its size.

# My Land's island maker: for review

**Status:** built and tested, **waiting for the product owner's approval**. Nobody's island has changed. New people still get the island as it was made before, until you say yes.

The rules it follows: [SUNRISE_MY_LAND_GENERATION_RULES.md](../SUNRISE_MY_LAND_GENERATION_RULES.md) (set by the product owner). The big shared world has its own rules: [SUNRISE_NATURE_GENERATION.md](../SUNRISE_NATURE_GENERATION.md). Technical notes: [WORLD-PLAN.md](../WORLD-PLAN.md) section 73.

## How to look at it

World → ⋮ → **New island preview (for review)**. It's like the Nature preview: just you, Build works, nothing is saved.

- ⋮ → **Island report**: the island's seed, its 15 checks (✓ or ✕) with their numbers, what grows there, and a map with 7 layers (ground, height, slope, water, woods, plants, what's kept free).
- **Another island** (in the report, or in ⋮): a new seed, a new island.

## What was there before (the rules' section 14, step 2)

| The rules ask for | Before | Now (the island maker) |
|---|---|---|
| Map 128 × 128 m, 1 tile = 1 m | yes | yes |
| Land 60–75 % of the map | about 58 % | 65–72 % (aims for 63–71 %) |
| At least half the land easy to build on | not measured | 51–61 %, measured: level (5° or less), dry, nothing in the way, patches of 36 m² or more, not counting your house's square |
| Woods 20–30 % of the land | scattered trees | 23–28 %, in pockets |
| Steep land 10 % or less | not measured | 5–9 % |
| Home plot 16 × 16 m | your house's square (32 × 32 m) | the same square |
| Two clearings of 12 × 12 m | none | two or three, level, kept free |
| Paths 1.5–2.5 m | none on your island | 2 m, curving, from your house to each clearing, the beach and the pond |
| Hills 4–10 m | gentle hills | 2 or 3 hills, 4.9–7.4 m from the low ground to the top |
| One main water feature | one little pond (after the last change) | one little pond, 5–7 m across, on low ground away from the clearings and paths; a waterfall only where a hill comes down to it |
| Generate in order | no | the rules' order (section 3) |
| Numbers in one place, with a version | no | `ISLAND_RULES` in `js/world/island.js` |
| Checks before an island is shown | no | 15 checks; an island that fails is made again from the next seed |
| Debug tool and overlays | no | the Island report |
| Same seed, same island | yes | yes, checked every time |

## The numbers (20 seeds, every check)

All 20 passed: 16 on the first try, 4 on the second. Over 60 seeds: 50 first try, 10 second try, none needed the fallback island.

| | Lowest | Highest | The rules |
|---|---|---|---|
| Land | 65 % | 72 % | 60–75 % |
| Easy to build on | 51 % | 61 % | at least 50 % |
| Woods | 23 % | 28 % | 20–30 % |
| Steep land | 5 % | 9 % | at most 10 % |
| Hills | 4.9 m | 7.4 m | 4–10 m |
| Clearings | 2 | 3 | at least 2 |
| Pond across | 4.9 m | 6.7 m | (one, small) |
| Trees | 105 | 141 | in pockets, 3.6–5.8 m apart |

Two of the rules' checks aren't run on every island, because they're about the game rather than one island: **editing** (paint the ground, take a tree away, put something down, open the world again: all still as you left it) and **speed**. The automatic test `steps77` does the editing check on a world made with the island maker; speed is below.

Making an island and checking it takes about 0.1 s on a computer (0.2 to 0.7 s when it has to try again).

## Pictures

Five islands from above (the same camera each time). From high up, the trees far from you are drawn as light "picture" trees to save drawing, which is why they look flat and dark there; walk up to them and they're the real trees.

| | |
|---|---|
| ![Island 1](images/isle-maker-top-1.jpg) | ![Island 2](images/isle-maker-top-2.jpg) |
| ![Island 3](images/isle-maker-top-3.jpg) | ![Island 4](images/isle-maker-top-4.jpg) |
| ![Island 5](images/isle-maker-top-5.jpg) | ![The Island report](images/isle-maker-report.jpg) |

At avatar height, island 2: from your house, a clearing, the edge of a wood; island 3: the pond.

| | |
|---|---|
| ![From your house](images/isle-maker-home.jpg) | ![A clearing](images/isle-maker-clearing.jpg) |
| ![A wood's edge](images/isle-maker-woods.jpg) | ![The pond](images/isle-maker-pond.jpg) |

## Where it differs from the rules, and why

1. **Your house's square stays as it is** (32 × 32 m, made by hand, with its cottage, its trees and the stone walk). It is bigger than the 16 × 16 m the rules ask for, and it's the starter experience people already know. The paths start from its east and west edges, where its own paths come out, and go round its corners, never across it.
2. **The debug tool is a window (the Island report), not a panel always on screen**, and its overlays are a flat map with 7 layers rather than colours painted on the 3D ground. It shows the same things and doesn't touch how the island is drawn.
3. **"You can get about" means 90 % of the land you can walk on**, besides every clearing, the beach and the pond (the rules ask for the key places; 90 % is my own extra check). The tops of the steepest hillsides don't count.
4. **Steep land is steeper than 20°; easy to build on is 5° or less**, measured on each 1 m tile. Paths are checked at 20° or less.
5. **No animals** are put on a new island (the rules don't ask for them).
6. **Colours:** the island uses My Land's look B (approved before) as it is. The rules' colour table is a starting point and the rules say to test colours in the game, so I didn't change the look.
7. **Wild flowers:** the grass drawing adds little flowers in patches. On an island from the maker it adds fewer, none on the clearings and paths, and the paths have short grass with little planted by them (the rules: "short grass and restrained edge planting"). The maker puts its own small flower patches in the meadows.
8. **Speed on phones isn't measured yet.** The test browser has no graphics card, so its frame rate means nothing. With the island maker's island, a computer draws about 270–290 things (draw calls) and 670 k triangles from above, and 160–200 draw calls at avatar height: about the same as your island now. It needs measuring on a real phone before it goes to everyone.
9. **Choosing your island before you start** (the rules' section 9: a preview and "make another" before a new person confirms) is ready to use (the preview is it), but it only becomes part of making a new world after your approval.

## What happens when you approve it

- New worlds are made with `settings.isle = { t: "meadow", v: 1 }` (the template and version are kept with the world, so a later version never changes it). A new person sees their island first and can ask for another before they start.
- Existing islands keep the island they have. Moving an existing island to the maker would need its own plan (and your approval): it would change land people have built on.
- Then: check the speed on a real phone and tablet (drawing, and making the island: if a phone takes too long to make it, it can be made in the background, a "web worker"), and adjust the numbers in `ISLAND_RULES` after you've played on a few.

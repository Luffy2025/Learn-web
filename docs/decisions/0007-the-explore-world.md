# 0007. The Explore world is the product owner's map, with My Land's generation rules

Status: Accepted (the product owner, 20 February 2027 and 18 December 2026; docs/design/EXPLORE_WORLD_PRD.md)

## Context
The big shared world (where Explore takes you) was a 1 × 1 km land worked
out from a seed, following docs/SUNRISE_NATURE_GENERATION.md. The product
owner drew the world they want (the Sunrise World Map) and said the My Land
generation rules are for it too ("same rules file").

## Decision
- Explore goes to the product owner's map: `maps/big-world.js` loads
  `land/explore.js` (4096 × 3072 m, laid out by hand from the picture, the
  same for everyone), its buildings Blender models (`tools/blender/models/`).
- Its land follows docs/SUNRISE_MY_LAND_GENERATION_RULES.md (its checks:
  `checkExplore`), with the art in docs/SUNRISE_NATURE_ART.md.
- docs/SUNRISE_NATURE_GENERATION.md no longer describes a map anyone visits;
  the old 1 km generator stays in `land/terrain.js` (`makeLand` with `big`
  and no `isle`): its fingerprint is kept, nothing loads it.
- Its live channels: one a square km, the squares centred on the Town
  Plaza's fountain.

## Consequences
- A change to how the Explore world is laid out goes in its PRD and
  `land/explore.js`, not the nature generation rules.
- The Explore preview map (`maps/explore-preview.js`) is now the same land as
  Explore; it stays for the report (⋮ → Island report) and its test.

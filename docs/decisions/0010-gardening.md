# 0010. Gardening: plants live on the server, apart from the island; the hotbar is the garden's

Status: Replaced by [0011](0011-the-farm.md) (the farm in 2D) for its hotbar and walk-up play, its per-island
plants and its daily sale limit; the rest (server tables written only by checked functions, growth worked out from
timestamps by the server's clock, the same sums in the page) still holds. Was accepted 21 December 2026.

## Context
The product owner asked for a gardening system: plant, water, harvest and sell, growing by the real clock while you're
away, plants that wilt but never die, friends who visit able to water and to take some fully grown fruit. An island is
saved as pieces only its owner and builders may write, a whole piece at a time; visitors write nothing; there was no
state that changes with time.

## Decision
- Plants, baskets, picks and once-only grants are their own server tables (update 37), written only by checked
  security-definer functions: each locks the plant, brings its growth up to date by the server's clock, checks who you
  are and the rules, and pays coins under update 31's per-person lock; a resent request does nothing twice.
- Growth is worked out when someone looks or acts (no ticking): watered growth only while a watering lasts (a day).
  The page has the same sums (`features/garden/grow.js`) to draw stages between answers, with the server's clock.
- The server checks fairness (who, where on the island, spacing, seeds, stages, caps); the page checks soil (the
  server can't see My Land's generated ground). Build refuses to change the ground under plants; plants on ground that
  changed some other way go back to the basket as seeds.
- On your island outside Build, the hotbar is the garden's (tools, seeds, harvests: the product owner's choice); props
  are placed from Build's tray, and Build's own hotbar shows them while building.
- The garden draws its plants as its own instanced layers in the island's scene, within a triangle budget (the
  nearest in full, then stand-ins, then none).

## Consequences
- Picking by visitors (stage 2) needs no change to how islands are saved.
- The island's saved pieces know nothing of plants: anything that moves the ground must ask the garden (Build does).
- Until update 37 is run on the server, the garden hides itself and everything is as before.

# Sizes: everything in proportion (Sunrise World)

Set by the product owner (December 2026): "a house smaller than a human makes no sense". Models come from different places (KayKit, free models, our own Blender scripts), each made at its own size; placing one at scale 1 isn't enough. Every model is checked against these sizes.

## The rules

1. **1 unit = 1 metre**, everywhere: Blender, the game, the layouts.
2. **The avatar is the reference.** Every model is checked next to the avatar, in Blender (BLENDER.md) and in the game, before it's used.
3. **Sizes come from the table below.** A thing put down by code (a layout, a garden, the Explore world, the island maker) uses a scale that gives it its size in the table, worked out from the model's real height, not guessed.
4. **The automatic size check** (`steps79`) measures every model the game can load and fails if one is out of its range. Run it after adding or changing a model, and after any layout that scales things.
5. **The scale (w) is only for variety**, within about ±25%, never to fix a model that's the wrong size. A wrong-sized model is fixed in its own file (the Blender script, or the registry's size).

## The size table (heights in metres; chibi style: people are short, so things are a little smaller than real life, never smaller than the avatar where real ones are bigger)

| Thing | Height | Notes |
|---|---|---|
| Avatar (the reference) | 1.2–1.6 | chibi proportions |
| Door | 1.9–2.4 | taller than the avatar |
| Cottage, village house | 5–9 | at least 3 × the avatar; a door that fits the avatar |
| Tower house, windmill | 8–14 | landmarks |
| Castle (stage 2) | 20–40 | a landmark seen from far off |
| Barn | 6–9 | |
| Market stall | 2.5–3.5 | |
| Fence | 0.8–1.2 | about waist height |
| Stone wall (garden) | 0.6–1.2 | |
| Bench, chair (seat) | 0.4–0.5 to the seat | |
| Table | 0.7–0.8 | |
| Lantern (standing) | 1.8–2.6 | |
| Pergola, arch | 2.4–3.2 | you walk under it |
| Gazebo | 3–4.5 | |
| Fountain | 1.2–2.5 | |
| Mature tree | 4–8 | the island maker's rules |
| Young tree | 3–4.5 | |
| Giant old tree | 10–16 | |
| Bush | 0.6–1.5 | |
| Flowers | 0.2–0.6 | |
| Reeds | 0.8–1.4 | |
| Rock (garden) | 0.3–1.2 | |
| Boulder | 1–2.5 | |
| Waterfall (garden pond) | 1.8–3 | taller than the avatar |
| Waterfall (cliff, Explore world) | as tall as the cliff | one model the cliff's height (stage 2), not small ones stacked |
| Dock | 0.4–0.8 above the water | |
| Boat | 1–2 | the avatar fits in it |
| Animals | sheep 0.7–0.9, cow 1.1–1.4, deer 1.1–1.4, fox 0.4–0.6, duck 0.3–0.5 | |

When a new kind of thing comes in, add its row here first.

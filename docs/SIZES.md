# Sizes: everything in proportion (Sunrise World)

Set by the product owner (December 2026): "a house smaller than a human makes no sense". Models come from different places (KayKit, free models, our own Blender scripts), each made at its own size; placing one at scale 1 isn't enough. Every model is checked against these sizes.

## The rules

1. **1 unit = 1 metre**, everywhere: Blender, the game, the layouts.
2. **The avatar is the reference.** Every model is checked next to the avatar, in Blender (BLENDER.md) and in the game, before it's used.
3. **Sizes come from the table below.** A thing put down by code (a layout, a garden, the Explore world, the island maker) uses a scale that gives it its size in the table, worked out from the model's real height, not guessed.
4. **The automatic size check** (`steps79`) measures every model the game can load and fails if one is out of its range. Run it after adding or changing a model, and after any layout that scales things.
5. **The scale (w) is only for variety**, within about ±25%, never to fix a model that's the wrong size. A wrong-sized model is fixed in its own file (the Blender script, or the registry's size).

6. **Heights are to the top of the thing itself:** a flag, a weathervane, a finial or a chimney on top doesn't count (the product owner, 18 December 2026).

## The size table (heights in metres; chibi style: people are short, so things are a little smaller than real life, never smaller than the avatar where real ones are bigger)

| Thing | Height | Notes |
|---|---|---|
| Avatar (the reference) | 1.2–1.6 | chibi proportions |
| Door | 1.9–2.4 | taller than the avatar |
| Cottage, village house | 5–9 | at least 3 × the avatar; a door that fits the avatar |
| Tower house, windmill | 8–14 | landmarks |
| Castle | 20–40 | a landmark seen from far off |
| Clock tower, lighthouse | 12–18 | landmarks (the Explore world) |
| Watchtower | 6–10 | |
| Banner (on its pole) | 3–4.5 | |
| Bunting | 2.6 m up or more at its lowest | you walk under it |
| Scarecrow | 1.7–2.0 | |
| Hay bale (round) | 1.2–1.6 across | |
| Wheat | 0.8–1.2 | |
| Fairy mushroom (storybook) | 0.8–2 | |
| Tree house deck | 4–7 m up | its hut: a door the avatar fits (1.85 m) |
| Floating island (Event Island) | 30–60 across, 40 m up | |
| Barn | 6–9 | |
| Market stall | 2.5–3.5 | |
| Kiosk (the harbour's) | 3–4 | a door 2 m high |
| Fence | 0.8–1.2 | about waist height |
| Stone wall (garden) | 0.6–1.2 | |
| Bench, chair (seat) | 0.4–0.5 to the seat | |
| Table | 0.7–0.8 | |
| Lantern (standing) | 1.8–2.6 | |
| Pergola, arch | 2.4–3.2 | you walk under it |
| Gazebo | 3–4.5 | |
| Garden pavilion | 5–8 | the Flower Garden's |
| Wisteria | 4–5.5 | |
| Crystals (cluster) | 1–4 | |
| Palm tree | 6–9 | |
| Beach umbrella | 2.2–2.6 | |
| Sun lounger | 0.4 to its seat, 1.9 long | |
| Sailboat | 5–7 long, its mast 6–8 | |
| Fountain | 1.2–2.5 | |
| Mature tree | 4–8 | the island maker's rules |
| Young tree | 3–4.5 | |
| Giant old tree | 10–16 | |
| Bush | 0.6–1.5 | |
| Flowers | 0.2–0.6 | |
| The farm's field | 0.27 (its beds' rims 0.22), 4.32 × 5.92 across | four farm beds, 2 × 3 plots each, 0.8 m paths: walkable (docs/design/GARDEN_FARM_PRD.md) |
| A farm plot | 0.8 × 0.8 | its crop fills it; the farm screen's plots are the same |
| A farm crop (ripe) | 0.25–0.4 (cress 0.13 and strawberries 0.2: low by nature); sunflowers 0.97; tomato on its frame 1.1; stage 4b's tall ones by nature: corn 1.15, sugar cane 1.14, runner beans on canes 1.1, grapes on a frame 1.07, peas on sticks 0.8, cucumbers on an A-frame 0.74, wheat 0.74, lilies 0.66; stage S's special plants: the honey bush 0.49, marigolds 0.32, the clover patch 0.17 (low by nature), the lantern tree 0.76 (its crown 0.69 across); stage 5b1's long grass 0.63 to its seed heads (grass 0.36); stage P's guard berry bush 0.36 (a low dome, 0.55 across); stage 5d's grade 4: rice 0.58, cotton 0.53, eggplant 0.47, lavender 0.46, pineapple 0.43, leeks 0.52 (tall by nature), the avocado tree 0.68 (its crown 0.58 across, no taller than the lantern tree), asparagus 0.26; stage 6b2's travel crops: sea kale 0.21 (a low wide rosette), cloudberries 0.28, bluebells 0.33, wasabi 0.35, prickly pears 0.43, cape gooseberries 0.5, flax 0.51, passion fruit on its frame 0.6; stage 6t's travel berry bush 0.22 (a round leafy bush, 0.4 across); stage 6d's grade 5: ginger 0.55 (tall by nature, its rhizome at the front), the peach tree 0.74 (crown 0.63 across), the pomegranate shrub 0.6, the fig tree 0.53 (low and wide, 0.61 across), the kiwi vine on its T-bar 0.6, the cherry tree 0.61, orchids 0.36, taro 0.47, the mango tree 0.7 (crown 0.58 across, no taller than the lantern tree) | 0.3–0.6 across (vines trailing to 0.7): one to a plot |
| The ranch's animals (stages 5a1, 5a2; stage 5b3b's rare looks: the same models, their own colouring; remade in the farm rework's stage 4a) | chicken 0.35 (to its comb), duck 0.27, pig 0.38, sheep 0.46, cow 0.52, alpaca 0.81 (its ears: the tallest, about half the avatar; at most 0.82, under the event lanterns); young ones 0.65 of that | chicken 0.29 long, duck 0.41, sheep 0.58, pig 0.58, alpaca 0.48, cow 0.75 (the biggest; each nose at most 0.47 m from its middle, for the paddock's decorations): small beside the avatar, ten in the paddock with room to wander |
| The ranch's bubbles over an animal (stage 5a2; stage 5c3's mosquito cloud) | 0.2 across, above its animal (a cloud beside its goods' bubble) | flat pictures facing you, never in the way: a tap target at least 44 px however far |
| The farm's things for Build (stage 5b3a: the merchant's wares) | the straw beehive on its stand 0.9, the farm sign 1.5, the hay cart 1.0 (1.7 long), the dovecote on its post 2.2, the stone well to its roof 2.1 (its wall 0.7), the garden wind pump 3.0 (a garden one: never a landmark windmill's 8 to 14) | the cart 1.7 × 1.0, the well 1.4 across, the others under 1.2 |
| The souvenir decorations for Build (stage 6b1: one from each trip place) | the little lighthouse 1.8 (about the avatar), the lantern post 2.2 (its lanterns 1.4 to 1.8), the garden windmill 2.4 (a garden one: never a landmark's 8 to 14), the brass telescope 1.45, the beach hammock's posts 1.3 (its cloth about 0.3 to 0.55), the mossy stone lantern 1.15, the wheelbarrow of bluebells 0.9, the wooden sled 0.25 | the hammock 2.5 × 0.6, the windmill 1.4 × 1.0, the barrow 1.4 long, the sled 1.3 long, the others under 1.3 |
| The trophies for Build (stage 7a: from the farm's achievements) | the bronze trophy 0.9 (its cup's rim at the avatar's hip), the silver 1.3, the gold 1.55 (its wheat's tips below the avatar's head) | the bronze 0.35 × 0.27, the silver 0.44 × 0.38, the gold 0.62 × 0.62 |
| The field's decorations (stage 7b1: fixed spots round the field) | the wooden arch 2.4 (its top over the back path; 2.1 m clear under it), the acorn caps 0.17 on the 0.27 posts, the marigold border 0.11, the gravel 0.02 | the arch 0.97 across the 0.8 m path, the border 0.25 wide all round |
| Lunar New Year's things (stage 7c1) | the red lantern post 1.98 (its lanterns from about 1.3 to 1.7: at the avatar's head), the mandarin tree 0.6 and plum blossom 0.55 (as the other young trees on a plot), the red lantern border under 0.15 (walked through) | the post 1.03 × 0.34, the border 0.25 wide all round |
| The year's animal lanterns (stage 7f) | about 0.8 to 1.2 tall (the rabbit's ears 1.16, the horse 1.23; the snake 0.66, coiled low), the dragon 1.99 long on its three posts: festival lanterns about waist to chest on the avatar | each on its own base, 0.7 to 1.4 across (the dragon 2.0 × 0.36) |
| Mid-Autumn's things (stage 7g2) | pomelos 0.63 and osmanthus 0.51 (as the mandarins and plum blossom on a plot), the rabbit lantern 1.09 (its moon ring at its head), the moon lantern post 1.98 (its lanterns from about 1.3 to 1.6), the osmanthus border 0.11 (walked through) | the rabbit lantern 0.72 across its cloud base, the post 1.06 × 0.34 |
| Mid-Autumn's premium side (stage 7g3) | the Moonlit pomelo tree 0.64 (its jade rabbit 0.25 at its foot), the Moon palace osmanthus 0.77 with its floating palace, the jade rabbit with its mortar 0.91, the rabbit caps 0.17 over a post, the paper moons on two short poles on the front fence right of the flower box (their bottoms about 0.87 up: over every animal, as the red lanterns) | the mortar rabbit 0.72 across its cloud base |
| Lunar New Year's premium side (stage 7c2a) | the lion dance lion 0.97 (its head at the avatar's hip), the red moon gate 2.54 (2.11 clear under its beam), the Lunar dragon fruit tree 0.63, moon cake blossom 0.68 with its full moon on top (both redesigned 29 December 2026: fantastical) | the lion 0.58 × 1.32, the gate 1.08 across the 0.8 m path; 7c2b's paddock lanterns 0.51 wide under the shelter's gable, 0.87 to 1.06 m up (over the alpaca's 0.82) |
| Grade 6's crops (stage 7d) | the coconut 0.67 (tall by nature, capped as the mango), papaya 0.7, macadamia 0.56, lychee 0.56, artichoke 0.49, lotus 0.48, bamboo shoots 0.52, peonies 0.42, tea 0.41 | crowns at most 0.65 across (the coconut's fronds 0.65) |
| Grade 7's crops (stage 7e) | coffee 0.61, cocoa 0.63, vanilla 0.6, olives 0.59, cherry blossom 0.58, moonflowers 0.58, starfruit 0.57, yam 0.47, ginseng 0.36, saffron 0.2 | crowns at most 0.46 across |
| The paddock (the ranch, stages 5a1, 5a2) | its fence about 0.8 (below the avatar's waist: the animals seen over it), the shelter's roof about 1.06, room's huts under 1 (inside its fence); its collision 1.7 (above a jump); stage 5b2's decorations in its small scale: the scarecrow 0.76, the bench's seat 0.2 (its back 0.39), the water tub 0.14, the flower box on the front rail to 0.98, the bunting from 0.75 to 0.9 along the front fence, the weathervane on the shelter's ridge 1.05 to 1.46 | 4.8 × 3.8: fits beside the field on the starter island with the big bed there too, either order (6 × 5 didn't) |
| Straw over a plot | 0.07, 0.8 across | an unbought plot |
| Reeds | 0.8–1.4 | |
| Rock (garden) | 0.3–1.2 | |
| Boulder | 1–2.5 | |
| Waterfall (garden pond) | 1.8–3 | taller than the avatar |
| Waterfall (cliff, Explore world) | as tall as the cliff | one model the cliff's height (stage 2), not small ones stacked |
| Dock | 0.4–0.8 above the water | |
| Boat | 1–2 | the avatar fits in it |
| Animals | sheep 0.7–0.9, cow 1.1–1.4, deer 1.1–1.4, fox 0.4–0.6, duck 0.3–0.5, swan 0.7–0.9 (to its head) | |

When a new kind of thing comes in, add its row here first.

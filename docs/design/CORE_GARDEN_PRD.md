# Gardening: core PRD

Status: Approved (21 December 2026: the product owner: prices and times yes; picking starts on; the caps OK, but no
limit on plants per island; the hotbar shows garden things in Garden mode)
Track: Core (new saved data on the server: plants, a basket; coins paid by a new path; for the first time visitors
change something on someone else's island; a small core change in `owned.js` and a general "look again" event)
Decision record: docs/decisions/0010-gardening.md (written once the design is approved)
**Next**: [GARDEN_FARM_PRD.md](GARDEN_FARM_PRD.md) (the farm in 2D, after the product owner's QQ Farm research) replaces
this PRD's stages 2 and 3 and changes stage 1 where it says so.
Asked for by: the product owner (21 December 2026): "make a gardening system". Their choices: plant and grow, water and
care, harvest and use, flowers and trees too; growing in real time (even while you're away); a plant left unwatered
wilts, then recovers when watered (it never dies); friends who visit can water, "and they can steal your fruits but
only if the fruits are fully grown".

## 1. Problem

My Land has crops and flowers only as decorations: they never grow, need nothing and give nothing. There's no reason to
come back to your island tomorrow, nothing to do on a friend's island, and coins come only from quests.

## 2. Goals

- A small, gentle garden on your own island: plant seeds, water them, watch them grow by the clock, pick what's grown.
- Something to come back for (it grew while you were away), without having to come back at set times.
- Something to do on a friend's island: water it; and, as a cheeky game, pick a little of their grown fruit.
- Harvests worth something (sold for coins, or kept), in a balanced economy that can't be farmed.
- Fair and safe: the server decides what's grown, who may pick what, and pays coins once; nothing can be cheated from
  the page or its clock.

## 3. Non-goals (not now)

- Plants dying, pests, seasons, weather affecting growth, fertiliser, cross-breeding.
- Trading or giving items between players (only picking grown fruit as a visitor).
- Cooking or crafting with harvests (a later feature can use the basket).
- Pushed reminders outside the app ("your plants are thirsty"): on purpose, to avoid pulling children back (UK
  Children's Code, standard 13).
- Gardening on the Explore world or previews (only on your own island).

## 4. Requirements

- **R1 (Must)**: **Seeds**: bought with coins in the Shop window's **Seeds** tab (cards: each seed's picture, how long it
  grows, what it's worth; Buy 1 or 5: the product owner, 21 December 2026); kept in your **basket** with how many you have;
  a starter pack once per person (3 carrot, 3 lettuce, 2 tulip).
- **R2 (Must)**: **Plant in a garden bed** (the product owner, 21 December 2026: "a spot for the player to grow their
  plants and harvest, like the garden bed"): every player gets **one free garden bed** (6 planting spots) by their
  house, once; more beds from Build (Outdoors); a planter has 1 spot. Pick a seed in the hotbar, stand by a bed, Plant:
  it goes neatly into the nearest free spot. Seeds go only into bed spots (the page checks). No limit on how many beds
  or plants (each needs a seed bought with coins). A new plant starts watered. Only the island's owner plants.
- **R3 (Must)**: **Grow by the clock**: each kind grows through stages (seed, sprout, young, grown; a tree: sapling,
  young tree, tree) by real time, while you're away too: minutes to hours for vegetables, 1 to 3 days for trees.
- **R4 (Must)**: **Water**: tap a plant with the watering can. A watering lasts **a day** for every kind (so nobody has
  to come back at set times); a plant not watered for longer wilts (droops, paler) and stops growing; watering brings it
  straight back. It never dies.
- **R5 (Must)**: **Harvest**: the owner taps a grown vegetable or fruit to pick it into their basket. Vegetables are
  then gone (replant); fruiting plants and fruit trees grow more fruit (counted like growing: by watered time). Flowers
  and grown trees stay as decorations.
- **R6 (Must)**: **Sell**: sell harvests from your basket for coins at the server's prices, up to a daily limit of sale
  coins per person.
- **R7 (Must)**: **Friends visiting** (friends allowed on your island, and your builders):
  - may water your plants;
  - may **pick** fruit (the words say "pick", never "steal") from a fruiting plant or tree that's fully grown, if you
    allow it (an owner setting: "Friends may pick my fruit", **on** to start with: the product owner's choice), and only after the first **hour** it's ripe (that hour is
    the owner's);
  - one pick per visitor per plant each time it fruits; the owner always keeps at least half its fruit; at most 5 picks
    a day on one island and 20 a day in all, per visitor; vegetables can't be picked;
  - picked fruit sells for half (and counts towards the daily sale limit).
  You see who picked what next time you're home ("Alex picked 1 apple from your garden": friends' names only).
- **R8 (Must)**: **Everyone sees the same garden**: the same stages for owner and visitors (drawn by the server's clock,
  not the device's); a visitor's watering or picking shows for everyone there within a few seconds.
- **R9 (Must)**: **Safe**: everything goes through server functions: they check who you are (owner, or a friend or
  builder allowed on the island), the plant's real stage by the server's clock, the limits and daily caps, the owner's
  setting; each locks the plant while it acts; coins and items once (a resent request can't pay or pick twice); at most
  a few calls a second per person.
- **R10 (Must)**: **Plants and the land stay together**: Build shows plants; it won't let you change the ground under a
  plant (or put a thing on it) without removing the plant first; if the island is made again, or a plant ends up on
  ground that isn't soil any more, its seed goes back into your basket (told in words).
- **R11 (Must)**: **Removing** a plant: the owner can dig one up; before it sprouts, its seed comes back.
- **R12 (Must)**: **The hotbar is the garden's** (the numbered slots at the bottom, on your island outside Build; the
  product owner's choice, 21 December 2026): the tools (watering can, trowel to dig up, basket) and your seeds and fruit
  (with how many); pick one, then tap the ground or a plant (as Animal Crossing's tools; no separate Garden mode).
  Props are placed from Build's tray (the props hotbar, and its jump into Build, go; on phones there was no props
  hotbar in Build anyway). Indoors (your home) the hotbar stays props. Phones held sideways get the garden slots too.
- **R12b (Must)**: **On every device**: the garden's buttons with words (44 px, 13 px text); a plant's stage readable at
  a glance, and a label on tap ("Tomato · growing · watered for 20 more hours").
- **R13 (Should)**: quests: "Water 5 thirsty plants", "Harvest 3 vegetables", "Water a friend's garden" (counted only
  for thirsty plants, once per plant a day).
- **R14 (Could)**: a garden diary; rare golden harvests.
- **Always Must**: islands, Build, visits, coins, the shop, quests and every map work as before; old saved islands open
  the same; within the budgets (PERFORMANCE.md) with 500 plants drawn (no limit on plants: drawing must scale).

## 5. Who depends on it

| Who | Uses | Must change? |
|---|---|---|
| supabase (update 37, new) | `garden_kinds`, `garden_plants`, `garden_basket`, `garden_picks`, `garden_claims`; functions | new |
| `coin_ledger` + update 31's `coins:` lock | coins paid and spent | no: the new functions add rows with the same lock |
| `worlds` (update 30/33) | `can_visit_world`, `can_edit_world`; a new setting "friends may pick" in `settings` | the setting only |
| js/online/server.js | the garden calls; the world channel's general "look again" message | yes (new calls; one general message) |
| js/world/core/owned.js | the coin balance after a sale or a seed purchase | yes: `setCoins(n)` (also used by `buy_item`'s answer) |
| js/world/core/events.js | a general "the island's data changed: look again" event (kind: "garden") | yes: a core request (small) |
| features/garden (new) | Garden mode, the basket, drawing plants (its own instanced layer: as `features/pets` adds to the scene) | new |
| features/build | refuses ground changes under plants; shows them | yes (asks garden via `game.ask("garden").plantsAt(...)`) |
| features/coins | the shop's Garden page (seeds) | small |
| maps/my-land.js | plants loaded with the island | no (garden loads them on entering My Land) |
| physics (walking) | grown trees stop you | a core request: a feature may add shapes to walking; until then, trees in Stage 3 |
| tests/pages/fake.js, fake2.js | pretend server | yes: the garden calls with the same rules, a pretend clock |

## 6. Acceptance

- R3–R5: a Node check of `grow.js` (stages by watered time; wilting after a day pauses growth; watering resumes;
  fruit coming back); the same sums in SQL read through against it.
- R1–R6, R10–R12: a browser test at home: the starter pack (once only), buy seeds, plant on soil (refused on grass),
  time moved on (the pretend clock), water, wilt, recover, harvest, sell (coins up by the server's price), the daily
  limit, dig one up, Build refusing to paint under a plant.
- R7–R8: a two-window test: a visitor waters (the owner sees it), can't pick a vegetable or ungrown fruit, can't pick in
  the owner's hour, picks once, can't twice or past the daily caps or the owner's half; with picking off, can't; the
  owner sees "Alex picked 1 apple".
- R9: the server's rules called directly with wrong inputs in both pretend servers (which copy the SQL's rules), a
  resent sale paid once; the SQL read through by the security review (lens 5).
- R12: the phone-size test presses every Garden button.
- Always: the existing World tests pass; draw calls and triangles with 150 plants within the Low budget.

## Design

### Context

Islands are saved as pieces (`world_chunks`, update 30): only the owner and builders may write them, a whole piece at
a time, and only a, x, z, r, w, ref, n, b are kept per thing. My Land's ground is mostly generated in the page from its
seed (`maps/my-land.js`), so the server can't see most soil. Coins are a ledger (`coin_ledger`) written only by
security-definer functions holding a per-person lock (`buy_item`, `claim_quest`). The inventory is one row per shop
thing, no counts. Visitors (friends; and builders, even when the island says "nobody") may read an island and call
read-only functions (update 33: `can_visit_world`); they write nothing. The live channel "world:<id>" carries move,
gesture, changed. There's no time-based state yet. The crops have one model each, no stages.

### The contract

**Tables** (update 37; RLS on; written only by the functions):

- `garden_kinds` (seeded): `id` ("veg.carrot", "fruit.tomato", "flower.tulip", "tree.apple"…), `name`, `kind`
  (veg / fruit / flower / tree), `stages` (seconds of watered growth to each stage), `yield` (fruit a crop gives),
  `regrow` (seconds of watered growth for more fruit, or null), `seed_price`, `sell_price`.
- `garden_plants`: `id`, `world` (→ worlds, on delete cascade), `owner`, `kind`, `x`, `z` (tiles), `planted_at`,
  `grown` (seconds of watered growth so far), `counted_at` (when `grown` was last brought up to date), `watered_at`,
  `fruit` (on it now), `fruit_since` (when it last fruited: picks and the owner's hour are per fruiting). Read by anyone
  who `can_visit_world`.
- `garden_basket`: `user_id` (→ on delete cascade), `item` ("seed.veg.carrot", "veg.carrot", "fruit.apple",
  "fruit.apple.picked"), `count` (≥ 0). Your own only.
- `garden_picks`: `plant` (→ cascade), `user_id`, `fruit_since`, `at`; unique (`plant`, `user_id`, `fruit_since`).
  Kept 30 days.
- `garden_claims`: `user_id`, `what` ("starter"), unique: once-only grants. `garden_requests`: `user_id`, `request`
  (an id the page sends with every sale, harvest or pick), unique: a resent request does nothing again.

**Growth** (the same sums in SQL and in `features/garden/grow.js`, Node-tested): bringing a plant up to date at time
`now`: `grown += overlap([counted_at, now], [watered_at, watered_at + 1 day])`, then `counted_at = now`. Its stage is
`grown` against its kind's `stages`. Fruit: when `grown` reaches the last stage it has `yield` fruit; after it's
harvested by the owner, `grown` goes back by `regrow` (fruit comes again after that much more watered time) and
`fruit_since` moves on. Wilted: `now > watered_at + 1 day`.

**Functions** (security definer; each one: `select … for update` the plant, bring it up to date, check, act;
coins and baskets under update 31's per-person `coins:` lock; basket changes as `insert … on conflict do update set
count = count + n` and `update … where count >= n`; each refuses more than 5 calls a second per person):
`garden_start()` (the starter pack, once), `garden_buy_seeds(kind, n)`, `garden_plant(world, kind, x, z)` (owner; a
seed used; inside the island; at least 0.6 m from other plants: the page checks soil), `garden_water(world,
plant)` (owner, friend or builder), `garden_harvest(world, plant, request)` (owner; grown), `garden_pick(world, plant,
request)` (a friend or builder; fruit or tree; fully grown; picking allowed; the owner's hour over; once per fruiting;
the owner keeps half; 5 a day here, 20 in all), `garden_remove(world, plant)` (owner; the seed back before it sprouts),
`garden_return(world, plants)` (owner: plants on ground that changed, back to seeds), `garden_sell(item, n, request)`
(basket → coins; picked fruit half; the daily limit), `garden_news(world)` (picks since you last looked, friends'
names only), `garden_now()` (the server's time). Every answer gives the server's `now()`.

**The page** keeps the difference between the server's clock and its own (from the answers), and draws stages with it.

### The design

- `features/garden/`: `grow.js` (plain data: the sums); `index.js` (Garden mode at home: the seed bar, the watering can,
  tap to plant / water / harvest / dig up; the basket and selling; the news; on a friend's island: water and pick);
  `draw.js` (its own instanced layers added to the island's scene, one per stage model in use, with each plant's
  wilting as a per-plant colour and tilt, and the sway in the shader: no per-frame work). Talks to Build only by
  `game.ask("garden")`, and to the channel only through the core's general event.
- Live updates: after an action, the page sends the core's general "look again" message (kind "garden", no data) on
  the island's channel; everyone there reloads the island's plants (at most once every 2 seconds). The message is only
  a hint: what's shown always comes from the server.
- Soil: the page checks the ground's kind (soil) or a raised bed's or planter's top before asking the server to plant.
- Build: before changing ground or placing a thing, asks garden whether there are plants there; if so, says "Dig up the
  plants here first" (or offers to).
- New models (Blender, collision built in): a seed mound, a sprout, a young vegetable (the grown model scaled down), a
  sapling, flowers' young stage, fruit on trees.
- Prices (the balance table, set in update 37's seed rows; the daily sale limit 150 coins): every kind earns less per
  hour of growing than a quest pays per hour of playing; a fruit tree's fruit pays back its sapling only after a week.

| Kind | Seed | Grows | Sells | Notes |
|---|---|---|---|---|
| Radish | 2 | 5 min | 3 | |
| Carrot | 3 | 30 min | 5 | starter |
| Lettuce | 3 | 1 h | 6 | starter |
| Tomato (fruit) | 8 | 4 h, then 2 h a crop | 2 each ×3 | pickable |
| Tulip (flower) | 4 | 2 h | — | stays |
| Apple tree | 40 | 3 days, then 1 day a crop | 3 each ×5 | pickable; stays |

### Alternatives considered

- **Plants as island things (in `world_chunks`)**: visitors can't write pieces; every watering would rewrite a whole
  piece (clashing with Build, reloading the island for everyone); growth would be trusted from the page. No.
- **Growth worked out in the page only**: anyone could make a plant "grown". No: the server's clock (unlike Animal
  Crossing, which trusts the console's clock, so players "time travel").
- **Seeds as shop things (`inventory`)**: no counts. A basket instead.
- **A server job ticking every plant**: costly and needless; worked out from times when someone looks or acts.
- **The server checking soil**: it can't see generated ground; planting on grass on your own island is a matter of
  looks, not fairness: the page checks it.
- **A "garden" message in the together feature**: features mustn't import each other (decision 0006); a general core
  event instead.

### Cross-cutting

- **Performance**: plants in instanced layers by stage model: at most about 30 draw calls whatever the number of plants
  (10 kinds × their stages; the Low budget: PERFORMANCE.md), no per-frame CPU work; far plants with fewer triangles;
  measured with 500. The plants of an island loaded in one request (a page of 1,000 at a time).
- **Safety**: all writes by checked functions with row locks; visitors only water and pick, capped; the owner's setting;
  once-only grants and requests; a rate limit; friends' names only.
- **Children**: no reminders; no set times (a watering lasts a day; the owner's first hour); never losing a plant;
  "pick", not "steal".
- **Deleting**: a world's plants and picks go with it; a person's basket, picks and claims with them.

### Risks

- **Picking upsetting children**: picking can be turned off, is capped, comes after the owner's hour, never empties a
  plant, and is shown kindly.
- **The land changing under plants**: Build refuses; changed ground sends seeds back.
- **Many new models; tree collision**: staged; trees last.

## Stages

- **Stage 1**: the server (update 37); `grow.js`; starter seeds, buying seeds, planting, watering, wilting, harvesting,
  selling, digging up; vegetables at home; drawn by stage; the basket; Build and the land.
- **Stage 2**: friends water and pick fruit (tomatoes); the owner's setting; the live "look again"; the news; the
  two-window test.
- **Stage 3**: flowers and trees (saplings, fruit trees; collision through a core request), their models; quests.

## Decided by the product owner (21 December 2026)

1. The prices and growing times in the table: yes.
2. "Friends may pick my fruit" starts **on** (the UK Children's Code would suggest off: the product owner's choice).
3. The caps (5 picks a day on one island, 20 in all; the owner's first hour; picked fruit at half): OK; **no limit on
   plants per island**.
4. One SQL update (37) to run in Supabase: OK.
5b. Seeds bought in the Shop's Seeds tab; one free garden bed with 6 spots by your house, and planting only in beds.
5. The hotbar on your island (outside Build) is the garden's: tools, seeds and fruit, not props (asked again after the
   task review: "Garden things always").

## PRD review

**Design review** (a fresh reviewer, 21 December 2026): 2 Blockers, 6 Major, 6 Minor, 2 Nits; taken in: the server
can't see generated soil (it checks fairness only; the page checks soil); plants and the land drifting apart (R10:
Build refuses, seeds back); the growth sum's race safety (row locks; unique picks; basket upserts; the coins lock);
fruit coming back defined (by watered time); builders and "nobody" (builders water and pick like friends; an owner
setting for picking); a once-only starter pack; quest farming (thirsty plants only); the live message as a general core
event, never data; `owned.setCoins`; the server's clock for drawing; draw calls counted; vegetables not pickable; the
deletes; removing plants (R11); a new plant starts watered.

**Industry review** (a fresh reviewer, with sources): matches common practice (lazy growth from timestamps with the
server's clock: Unity Cloud Code's server-time anti-cheat; plants that never die: FarmVille's withering was disliked;
capped picks: later farm games' daily steal limits; instancing). Taken in: "pick", not "steal" (China's Ministry of
Culture, 2009, and QQ/Renren renaming the action); no "appointment" pressure (QQ Farm's night alarms; the UK
Children's Code standard 13): a watering lasts a day and the owner gets the first ripe hour; daily caps per visitor; the
economy (a balance table, a daily sale limit, picked fruit at half: against second accounts); an owner setting for
picking; the page's clock kept in step; rate limits; request ids against paying twice; picks kept 30 days. Sources:
Unity Cloud Code server-time anti-cheat; FarmVille's VP on withering (AOL, 2010); TechCrunch and Marketplace (2009) on
"stealing vegetables"; Roco Kingdom World's steal limits; three.js InstancedMesh; Nookipedia on time travel; the ICO
Children's Code standard 13; writing on game economies' sources and sinks.

## Result: stage 1 (21 December 2026)

Built: update 37 (the garden's tables and checked functions; also copied into `supabase/setup.sql`, with update 36's
model limit); `features/garden/` (`grow.js` the sums, `draw.js` the plants by stage, `index.js` the hotbar's garden
slots, the garden button, planting, watering, harvesting, digging up, the basket, selling, buying seeds, plants on
changed ground); the hotbar is the garden's on your island outside Build; Build won't paint, place, drag or delete onto
plants; four new models (seed mound, sprout, radish, tulips); `owned.setCoins`. Decision 0010.

Measured: the server's rules run in a real Postgres (PGlite, `tests/sql/garden.mjs`): 46 checks; the growth sums in
Node: 18; steps83 (at home) 27, steps84 (phone upright) 9, steps85 (phone sideways, and before update 37) 11; steps61,
62, two66 unchanged; steps69 changed for the garden hotbar. 500 plants: 14 draw layers; the garden's triangles held to
its budget (70,000 on Low quality: a phone; 170,000 otherwise), the nearest in full, then stand-ins.

Different from the PRD: seeds are bought in the basket, not the coins Shop; the action is a button (no key yet); plants
are stored in the island's metres (the PRD said tiles); the plants come in one answer, not pages.

**Stage review** (a fresh reviewer, lenses 1, 2 and 5): no Blockers, 3 Major, 9 Minor, 4 Nits; security found sound
(every table locked down, every function checks who you are, row locks, the coins lock, caps). Fixed: leaving your
island while the garden loads could attach it to the next island (each opening now numbered: late answers dropped);
the land check deleted plants without asking (it asks now); the plants' triangle budget too big for a phone (smaller
on Low quality); a visitor's pick no longer disappears when the plant's dug up (the day's caps and the news keep it);
"off" for picking accepts false too; `garden_return` rate-limited; friendly error words; a harvest that worked never
reported as failed; dragging a thing onto plants refused; the hotbar's order; the basket closing with the garden; the
garden's words not clearing other features' words; update 37 copied into `setup.sql`. Left for stage 2: builders (the
garden loads only for the owner, so Build doesn't protect plants from a builder yet); the example-garden layout not
checked against plants; request ids reused on retries (nothing retries yet); plants in pages. Found, not ours: steps69's
"the rose arch: you walk through it" fails with or without the garden (it was already broken).

**Waiting on the product owner**: run update 37 (and 36) in Supabase; approve stage 1.

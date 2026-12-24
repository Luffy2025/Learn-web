# Things earned by play: core PRD

Status: Design approved (the product owner, 24 December 2026: "start 5b3", the plan and its design shown with both
reviews taken in); Building (the Farm's stage 5b3a)
Track: Core
Decision record: [docs/decisions/0012-things-earned-by-play.md](../decisions/0012-things-earned-by-play.md)
Asked for by: the Farm's stage 5b3a (a core request: [GARDEN_FARM_PRD.md](GARDEN_FARM_PRD.md), "5b3: its contract"); the
product owner (24 December 2026): the travelling merchant sells new farm things for Build, "locked, says where".

## 1. Problem
World's core knows two kinds of island thing: free ones (anything not in the Sunrise Shop) and ones the Shop sells for
Sunrise coins (`shop_items`, `inventory`; `core/owned.js`: `owns(id) = !item(id) || owned.has(id)`). The Farm's
travelling merchant is to sell new farm things for Build for acorns, which are earned only by play. Such a thing must be
locked in Build until a player has it, must never be sold for Sunrise coins, and must say where it comes from. Today
the only way to lock a thing is to put it in the Shop for coins, which is what the product owner's rule forbids
("never a stand-in for Sunrise coins"). Nothing else can lock a thing, so any feature that rewards play with a thing
(the farm now; events, trips and achievements later: GARDEN_FARM_PRD.md R31, R32) is held back.

## 2. Goals
- A third kind of thing: **earned by play**, locked in Build until you have it, never for Sunrise coins, gems or
  anything bought with money, directly or indirectly (a paid side of a pass included).
- Each says where it's earned ("From the travelling merchant on your farm"), and a tap on it shows you there.
- The core stays apart from any feature: it doesn't know what the farm is.

## 3. Non-goals
- No change to the Sunrise Shop, coins, quests or outfits.
- No server check on what's placed (as today: Build's locks are the page's; the server records who has what).
- No trading or giving earned things.

## 4. Requirements
- **R1 (Must) Marked in the registry**: an earned thing's registry entry says which feature it's earned from
  (`"earned": "garden"`) and in words where (`"from": "the travelling merchant on your farm"`).
- **R2 (Must) Yours from the server**: the things you've earned come from the server (a core table `earned`, read by you
  only, written only by a feature's server function through `earn_item`, whose sources are a fixed list of play
  sources), loaded **on their own** after your coins and things: a missing table (before the update) gives none
  quietly; any other failure keeps the last list; neither ever touches the coins, the Shop or its locks.
- **R3 (Must) Locked till earned**: `owns(id)` is false for an earned thing you haven't got (and while the registry or
  the list isn't known yet: never free by accident): Build's tray shows it locked, last, with a padlock and its `from`
  words on the tile and when chosen, its accessible name saying so ("Wind pump, locked: from the travelling merchant on
  your farm"; never colour or fading alone; its words 3:1 at least); Build's "Hide things to get" leaves them out; it
  can't be placed or copied ("From the travelling merchant on your farm: get it there first", as a Shop thing's words);
  it's never in the Shop, and no Shop row may be an earned thing (a Node check).
- **R4 (Must) Where to earn it**: a tap on a locked earned thing asks its feature to show where
  (`game.ask(earned).whereToEarn(id)`), which must say something true wherever you are (the farm: your own farm's window
  at the Merchant tab, saying what's true for that thing); a feature named in `earned` must have that method (a Node
  check); focus comes back to the tray.
- **R5 (Must) Earned now**: when a feature's server gives one, the feature asks the core to read them again
  (`game.owned.refreshEarned()`), which says `owned:changed` (Build's tray unlocks it).
- **Always Must**: nothing the player can see changes unless a requirement says so; old saved worlds open (a placed
  earned thing in an old world stays where it is); within the budgets; every feature keeps working; before the update is
  on the server, earned things are locked ("not ready" never makes one free).

## 5. Who depends on it

| Who | Uses | Must change? |
|---|---|---|
| `core/owned.js` | `owns`, `item`, `load`, `problem` | yes: earned things (their own Set and problem), `earnedFrom(id)`, `refreshEarned()` |
| `core/game.js` | `createOwned(state, server)` | yes: the module loader (for the registry) and events passed in |
| `core/events.js`, WORLD-ARCHITECTURE's events table | `owned:changed` | yes: the core says it too |
| `features/build/index.js` | `owns`, `item` (lines 85, 300, 324, 788, 816) | yes: a locked earned thing's words, tap, order, the hide toggle |
| `features/build/build.js` | the Copy refusal (line 118: "That's from the shop") | yes: an earned thing's words |
| `features/coins/index.js` | `owns`, `item`, `load`, `setCoins`, `owned.problem` | no (earned things are never in `shop`; their failures never set `problem`) |
| `features/look/index.js` | `owns`, `item` (outfits) | no |
| `features/garden/` | `setCoins`; new: `refreshEarned`, its `whereToEarn` | yes (the farm's stage 5b3) |
| `js/online/server.js` | `myInventory`, `shopItems` | yes: `myEarned()` |
| tests: steps61 (Build), steps62 (coins), steps69 (the hotbar), `tests/node/world-core.mjs` | the tray's locks | steps61, 62, 69 run again; a Node check of `owns` |
| `supabase/setup.sql`, UI.md, WORLD-ARCHITECTURE (`owned`, `garden`, the requests' rules) | | yes |

## 6. Acceptance
- R1, R3: a Node check of `owns` (free, shop, earned and had, earned and not had, before the update); steps61 run again.
- R2: the SQL test (`earned` read by its owner only; `earn_item` internal; anon refused).
- R4: the Node check (every `earned` feature in the registry has `whereToEarn`); the farm's steps101 (a tap opens the
  Merchant tab).
- R5: steps101 (bought at the merchant: unlocked in Build without reloading).
- Always: `npm run check`; steps61, 62, 69 and the farm's pages.

## Design

### Context
`core/owned.js` keeps `state.owned = { coins, owned: Set, shop, board }` from four server calls; `owns(id)` is
`!item(id) || owned.has(id)`. `render/assets.js` loads `assets/world/registry.json` (`registry.byId`); the core (level 4)
may import render (level 3). Build locks a tray item when `item(id) && !owns(id)` and sends a tap on it to the coins
Shop. The events catalogue has `owned:changed` (coins and the garden say it; Build listens).

### The contract
- Registry: `"earned": "<feature name>"`, `"from": "<where, in words>"` on the thing's entry (both or neither).
- `game.owned.owns(id)`: free things true; Shop things when bought; **earned things when earned**.
- `game.owned.earnedFrom(id)` → `{ feature, words }` (an earned thing) or null: the core the one reader of the marks.
- `game.owned.refreshEarned()` → reads the earned list again; says `owned:changed` when it changed (the core is given
  World's events).
- A feature's request `whereToEarn(id)`: shows where it's earned (the farm: its window at the Merchant tab).
- Server: `earned (user_id references profiles on delete cascade, item, source, got_at)`, `primary key (user_id,
  item)`, read by its owner, writes revoked (as `inventory`); `earn_item(who uuid, item text, source text)` (security
  definer, revoked from everyone: called only by a feature's server function, which checks the price; `on conflict do
  nothing`; the item's and source's form checked; the source one of a fixed list of play sources, never a paid one);
  `Server.myEarned()` → `[item]`.

### The design
- `owned.js` is given the page's module loader (`game.app.module("render/assets.js")`, as Build reaches the registry:
  never a static import, which would pull Three.js into the core and its Node checks) and World's events. `load()` reads
  the four as now, then **on its own** the registry's earned entries (a Set of their ids and marks) and
  `server.myEarned()` (a missing table: none, quietly; another failure: the last list kept; its own problem, never
  `owned.problem`). `owns(id) = (!item(id) || owned.has(id)) && (!earnable(id) || earned.has(id))`, where `earnable(id)`
  is also true while the registry isn't read yet for an id it can't vouch for (Build draws its tray from the same
  registry, so nothing earned is shown before).
- Build: a locked earned thing shows its padlock and `from` words on the tile and when chosen, its accessible name
  saying it's locked and where from; locked things last; "Hide things to get" (a device choice: `game.device`); a tap
  asks `game.ask(earnedFrom(id).feature).whereToEarn(id)`, never the coins Shop; the Copy refusal names where. The
  hotbar's lock is drawn with the tray's (its key ignores locks today: harmless, as the tray redraws on
  `owned:changed`).
- The farm (its stage 5b3): `farm_merchant_buy` gives a thing through `earn_item`; the page calls
  `game.owned.refreshEarned()` after the answer.

### Alternatives considered
- **Earned things in `shop_items`** (a kind with no price): one table, but the coin Shop's table would hold things never
  for coins; `buy_item`, the Shop's list and its history would each have to leave them out, and a missed filter sells a
  play reward for coins: the rule this exists for.
- **The farm locks them itself** (Build asks the garden): Build would depend on one feature; the next feature with a
  reward would need its own hook in Build.
- **A server catalogue of earned things**: the registry already lists every thing Build shows; a second list could
  disagree. The farm's own table says what the merchant sells and prices it (its update); the registry says which
  things are locked and where they come from.
- **Hidden until earned** (the product owner chose "locked, says where").

### Moving over
Nothing to move, and no old way to remove: no thing is earned today. Before the update is on the server, `myEarned()` is empty and earned things
are locked, so nothing becomes free.

### Cross-cutting
No per-frame work (`owns` is asked when the tray draws). Saved worlds: unchanged (a thing's id). Safety: `earned` is
written only by `earn_item`, which nobody may call directly; the price is checked by the feature's own server function
under its lock. Tests: a Node check of `owns` and the registry's `earned` features; the SQL test; steps61, 62, 69 again.

### Risks
- A feature forgets `whereToEarn`: the Node check fails. A registry entry with `earned` and no `from`: the same check.
- The earned list fails to load: the things stay locked (never free); the next load tries again.

## Stages
One stage, built with the farm's stage 5b3 (its first part), the core part first.

## Result: stage 1 (with the Farm's stage 5b3a, 24 December 2026)
Built as designed (after the stage review: the marks read at once, beside the coins' calls, so `earnedReady` never waits
on them): `owned.js`'s earned marks and list (read on their own; a missing table none, another failure the last list), `earnedFrom`, `earnedReady`, `refreshEarned` (`owned:changed`); Build's locked tiles (last, a padlock and "To get",
the spoken name, "Hide things to get", the tap asking the feature's `whereToEarn`, focus back), the hotbar's lock, `canUse`
guarding picking and placing; update 55's `earned` and `earn_item`. The farm's six things are the first earned things.
Tests: World core 98, the SQL test, steps101, steps61 and 62 again (steps69's rose arch check fails as it did before this
stage: an older problem, left for its own task).

## PRD review
With the farm's 5b3 contract (24 December 2026): a design review (1 Blocker, 5 Major, 7 Minor, 3 Nits) and an industry
review (0 Blockers, 3 Major, 6 Minor, 2 Nits), both by fresh reviewers. Taken in: the earned list loaded on its own,
never hiding the coins or freeing Shop things (design B1); the registry through the page's module loader (M1); the
tap's words true everywhere, on your own farm (design M2, industry M2); the dependents (m1); `earnedFrom`'s feature
(m2); no Shop row an earned thing (m3); `earn_item` and `earned` as `inventory` (m4); never for gems or money, the
sources a fixed list (industry M1); the lock's words visible and spoken, 3:1, focus back (industry m8); locked things
last and "Hide things to get" (industry m9); WORLD-ARCHITECTURE's requests line for a feature named by data (design n3).
Noted: an earned entry's `free: true` is its licence (design n1).

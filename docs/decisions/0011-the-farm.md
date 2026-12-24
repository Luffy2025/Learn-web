# 0011. The Farm: played in a 2D farm screen; one farm per person on the server; farm gold, earned gems and a limited exchange into Sunrise coins

Status: Accepted (the product owner, 22 December 2026; docs/design/GARDEN_FARM_PRD.md, version 2). Replaces
[0010](0010-gardening.md)'s hotbar and walk-up play, its per-island plants and its daily sale limit. (Written first on
21 December for the PRD's version 1 and rewritten for version 2 before either was committed or built.)

## Context
Stage 1 (decision 0010) made a garden played in 3D: walk to a bed, hold a tool from the hotbar, act on the nearest
plant. The product owner found it fiddly, asked for "a 2D interface like QQ Farm for the gameplay; our 3D vegetable
field is just for show", then for all of QQ Classic Farm's systems (land tiers, mutations, a ranch, pets' trips,
friends who pick and play tricks, events), a special coin ready for real purchases later (gems) and the farm's own
everyday money (farm gold). A model of a year of twelve kinds of player (`tools/farm-economy.mjs`, in `npm run check`)
set the numbers; two PRD reviews (design, industry) changed them.

## Decision
- **One farm per person** (`farm_farms`, by owner; update 38 replaces update 37's garden tables, as stage 1 never
  shipped). Plots are stored by **(owner, plot)** (0 to 23, a row for each plot bought), not by island and metres.
- **Playing happens in the farm screen** (`features/garden/farm.js` and `panels.js`: a `<dialog>` of plain buttons, the
  field a grid; from stage 2c the grid drawn slantwise over a picture of the field rendered from its 3D model, its plots
  the soil's diamonds (one CSS transform), the crops standing on them: GARDEN_FARM_PRD.md R1a), opened from World's Garden button on your home island; World's 3D pauses under it. The screen takes a
  context (the server's farm calls, the farm state), not World's `game`, so Sunrise's main menu can open it later.
  Stage 1's garden hotbar, walk-up button and target ring go; the hotbar is props again.
- **The 3D field is one island thing** (`garden.farm_field`, four farm beds of 6 plots (0.8 m) in a 2 × 2 block, marked
  `ref: "f"`), placed by the garden feature by the cottage (trees, rocks and flowers in its way moving aside); Build moves it but won't delete or copy it (`isFarmBed` checks the mark).
- **Money**: **farm gold** (bigint) for everything in the farm; **gems** earned in play now, bought with real money
  only later (a parent turns it on), and **nothing bought with gems contains or changes a chance**; both in a wallet of
  rows by money with an insert-only ledger (where each change came from). Farm gold changes into **Sunrise coins**
  (`coin_ledger`, under update 31's `coins:` lock) at 1,000 a coin, up to a room that fills by the hour and saves up 7
  days.
- **The server decides everything** by its own clock when someone looks or acts: growth, problems (chosen when a crop
  starts, hidden until they come), the care loss (settled at ripening), luck (rolled when it happens). One lock order
  a person (the pace row, then the farm's row, then the rest); each request's answer kept a day; at most 5 calls a second.
- **Nothing lost by being away for a week**: the exchange's room, the day's gift and the daily tasks save up 7 days;
  ripe crops wait for ever; nothing dies; friends may pick a ripe crop (as soon as it's ripe: the product owner; planned: past its label's time and a quarter). The farm's
  day is Sunrise's quest day (midnight Sydney). No notifications outside World.
- **The numbers live in `tools/farm-economy.mjs`**; `grow.js` and update 38's rows copy them, with Node checks that they
  match.

## Consequences
- Easier: playing on phones and with keys and screen readers; a long progression; fair to every way of playing
  (checked); one farm state that the screen and the 3D both draw; purchases can be added later without changing the
  ledger.
- Harder: a second kind of screen to keep in step with World's look (one sprite sheet made in Blender from the same
  models); two copies of the rules (the SQL and `grow.js`, checked against each other); farm gold piles up once the farm
  is big, so each later stage brings its sinks (priced by the model).
- Friends reading another person's farm (visiting it in 2D or seeing its plants in 3D) comes in stage 3. Stage 3a (update
  39) does it through checked functions only (friends, not blocked either way, not restricted, the friend's home island
  open to friends), showing a friend only what's theirs to see (never problems not yet come, money, the warehouse,
  tasks); helping writes to a friend's plots (marking problems fixed) with both farms locked, lower id first. It also
  adds a column to a table all of Sunrise shares: `friendships.accepted_at` (set by a trigger; Sunrise's own friend
  code doesn't change). Stage 3b (update 40) lets real friends pick a share of each other's crops and play tricks where
  allowed (a value moving between children, capped by count and by worth a day, the owner always keeping 70%), with a
  guard dogs; it redefines update 38's `farm_act`, `farm_claim` and `farm_json` and 39's friend
  functions once. Tricks aren't a setting (the product owner): every real friend may play them, as every real friend
  may pick, and nothing turns them off (the product owner: "it is game feature no one can turn it off": no rest switch,
  no "no more tricks from"); a guard dog is the farm's defence, and Sunrise's Block ends the friendship. Stage 3c
  (update 41): invites and a welcome back; and the farm window outside World (the Dashboard's Farm card): its own part
  (`context.js`) made from Sunrise's services, with a layer rule keeping it free of World and its 3D.

## Later: the travelling merchant by the clock (stage M, 24 December 2026)
The product owner moved the travelling merchant from "2 of every 3 days you open your farm" (stage 5b1) to random times
by the clock: two days a visit, 12 to 72 hours apart, the gap from a hash of the farm and the visit (the same however
often it's worked out), never a countdown or "last chance", everything it sells coming round again. Testers (the
accounts named test1 and owner when update 53 first ran, by id) have a panel to change their own farm; their farms can't
change farm gold into Sunrise coins. (GARDEN_FARM_PRD.md, "Stage M".)

# The Farm: the garden as a game (core PRD)

Status: Approved (21 December 2026: the product owner approved it as recommended, with all four extras)
Track: Core (new saved data on the server: your farm, levels, the market's room, helping and picking between friends;
a new kind of screen; coins paid by a changed path)
Builds on: [CORE_GARDEN_PRD.md](CORE_GARDEN_PRD.md) (approved; stage 1 built, not yet committed). This PRD **replaces
its stages 2 and 3** and changes stage 1 where it says so. Decision record: docs/decisions/0011-the-farm.md (once the
design's approved).
Asked for by: the product owner (21 December 2026): "QQ Farm is a famous Chinese farm game: explore their features to
improve our garden"; "work out how often players should come back, coins, crops and seed values, interaction between
players, and so on: dive deep. We need a full plan." And: "use a 2D interface like QQ Farm does for the gameplay; our
3D vegetable field is just for show."

The economy is worked out in [`tools/garden-economy.mjs`](../../tools/garden-economy.mjs): 150 days of nine kinds of
player, with real-life wobble (visits up to 1½ hours early or late, days missed); 166 checks of the rules below.

## 1. Problem

Stage 1 made a garden you tend by walking up to a bed in 3D. Trying it, the product owner found, and the research
confirms:

- **Playing in 3D is fiddly**: walking to the right spot, aiming the tool (the product owner couldn't tell which plant
  the trowel would dig up), slow on phones (the whole island drawn to water six plants).
- **Nothing to grow towards**: every seed open at once, beds unlimited and free from Build, no levels, no land to earn.
- **Nothing between friends yet** (stage 2 wasn't built), and what was planned was only "water, pick".
- **The coins aren't balanced**: the garden could pay up to 150 coins a day, about four times all of Sunrise's quests
  (about 35 a day from daily quests, 8 from weekly); the shop's 24 things cost 25 to 150. Nothing was modelled.
- **No rhythm**: nothing to come back for beyond "it grew", nothing to stop a keen child checking every few minutes,
  and nothing protecting a child who can only come every few days.

## 2. Goals

- **A farm you play in a 2D screen** (as QQ Farm and Hay Day): every plot in sight, tap a plot to do the obvious thing,
  drag across plots, "Water all" and "Harvest all". Quick on phones. The 3D garden by your house shows the same plants
  growing, for you and your visitors ("just for show").
- **Something to grow towards for months**: levels unlocking 18 crops up to level 28 (about 3 months of daily play),
  land bought plot by plot, richer soil.
- **Fair to every way of playing**, checked by the model: once a day, twice, every hour, every other day, every third
  day: about the same coins (all about 60 a day after two months); checking every hour isn't worth more coins.
- **Nothing lost by being away**: the market's room saves up for 3 days, the day's gift for 3, a watering lasts 3
  days, ripe crops wait for ever, nothing dies, rots or breaks.
- **Friends matter, kindly**: visit a friend's farm in two taps; help it (water, clear weeds and bugs: their crop gets
  a bonus fruit); pick a little of what's ripe (never taking more than 1 fruit from a crop); see who helped; say thanks.
- **Coins balanced**: the garden pays about 20 a day in the first week (under what quests pay), about 60 a day at
  most; land and soil pay for themselves within 90 days; nothing farmable with second accounts.
- **Safe for children** (children use Sunrise): no reminders, nothing at night, no streaks, nothing random to buy,
  no pressure from friends' numbers, kind words.

## 3. Non-goals

- **Real money.** Nothing in the farm is bought with money (QQ Farm's fertiliser was its first paid item; not here).
- **Harming a friend's farm.** QQ Farm let friends put weeds and bugs on your farm; ours come by themselves, and
  friends only clear them. No guard animals (QQ Farm's dog): picking is small enough not to need guarding.
- **Pulling children back**: no push reminders, notifications or emails, no "poke a friend: your crops are ripe" (QQ
  Farm 2026), no inviting friends to unlock things, no streaks or weekly calendars to keep up, no time-limited events
  (UK Children's Code standard 5; Ofcom/5Rights 2025).
- **Random rewards bought with coins** (loot boxes); betting on prices (Animal Crossing's turnips).
- **Giving or trading coins** between players (Grow a Garden's real-money black market, Bloomberg 2025).
- **QQ Farm's look**: its art, layout, names (red, black and gold land; the dog), characters. We take only mechanics
  common to the genre (plots, crops by time, levels, land, helping, picking) and make them in Sunrise's own painterly
  storybook style, with our own names and our own models.
- Animals, cooking, crafting; seasons and weather; fruit trees (later, with their own PRD).

## 4. Requirements

### The farm screen (2D)

- **R1 (Must) The farm screen**: a large window (a sheet on phones) showing **your farm**:
  - the field: your plots in beds of 6 (2 × 3), up to 3 beds; plots not bought yet shown "for sale" with their price
    and level;
  - each plot: its plant as a picture (seed, sprout, young, ripe: pictures made from our own 3D models, so the 2D and
    3D match), what it needs (thirsty, a weed, a bug, ripe) shown by **shape and an icon** (never colour alone), and
    when it'll be ready ("ready at 18:40", on the viewer's own clock);
  - the top: your farm level and XP bar, your coins, **the market's room** ("room for 23 more coins: it fills up over
    time");
  - the tools (for when you want to choose): watering can, seeds (which kind), trowel (dig up); and buttons **Water
    all**, **Harvest all**, **Basket** (sell), **Shop** (seeds, land, soil), **Orders** (if R16);
  - **friends**: your friends' farms, with icons only for "needs help" (thirsty plants, weeds or bugs): tap to visit.
  - Sizes as UI.md (three sizes; phones get the friends in a strip that slides up); every target 44 px or more (UI.md,
    Apple's guidelines; WCAG 2.5.8 asks 24); Lucide icons, never emoji; light and dark.

  Sketches (layout only; the look is Sunrise's painterly storybook style):

  ```
  Computer (large window)                                  Phone, upright (a sheet)
  +---------------------------------------------------+    +----------------------------+
  | Farm level 6 [=====---] 210/335   Coins 184       |    | Lv 6 [====--]   Coins 184  |
  | Market: room for 23 more coins (fills over time)  |    | Market room: 23 coins      |
  +----------------------------------------+----------+    +----------------------------+
  |  Bed 1            Bed 2                | Friends  |    | Bed 1                      |
  |  [tom][tom]       [car][car]           | Mia   ~  |    | [tom][tom]  ripe, 4 fruit  |
  |  [let][ + ]       [pot][pot]           | Alex  ^  |    | [let][ + ]  ready 18:40    |
  |  [cab][cab]       [for sale: 40, Lv 6] | Sam      |    | [cab][cab]  thirsty        |
  |                                        |          |    | Bed 2 (scrolls)            |
  |  Bed 3: for sale from level 11         |          |    +----------------------------+
  +----------------------------------------+----------+    | [Water all] [Harvest all]  |
  | [Water all] [Harvest all]  Can Seeds Trowel       |    | Can Seeds Trowel           |
  | [Basket] [Shop] [Orders]                          |    | Basket Shop Orders Friends |
  +---------------------------------------------------+    +----------------------------+
  Tablet: as the computer, the friends in a narrower column.   (~ thirsty, ^ weeds: Lucide icons, never colour alone)
  ```

- **R2 (Must) Playing in it**:
  - **tap a plot and it does the obvious thing**: an empty plot asks which seed (the last one first); a thirsty plant
    is watered; a weed or bug is cleared; a ripe crop is harvested; a growing one says how it's doing (as Hay Day:
    no tool to pick first; mode slips are a known usability problem, NN/g);
  - the tools are there for doing one thing to many: pick one, then tap or **drag** across plots (QQ Farm 2026 and Hay
    Day drag to sow and harvest); **Water all** / **Harvest all** with one tap (WCAG 2.5.1 and 2.5.7: every drag has a
    tap way);
  - keys on computers: arrows or Tab between plots, Enter to act, W water all, H harvest all (and they don't reach
    World's walking while the farm is open);
  - what you did shows at once (the server's answer follows; taps sent together, within the 5-calls-a-second limit);
  - news ("Room's full for now", a level up, a friend's help) read out to screen readers (a live region, WCAG 4.1.3);
    animations off when the device asks for less motion; dragging doesn't scroll or close the phone sheet.
- **R3 (Must) Where it opens**: the **Garden** button in World on your home island (and on a friend's island: their
  farm); walking up to a garden bed in 3D shows it. While it's open, World's 3D drawing pauses (`game.shown.pause`,
  as Model Maker does). (Also from Sunrise's main menu without World: question 1.)
- **R4 (Must) The 3D garden mirrors it**: your farm's beds are raised garden beds on your **home island** (the island
  you get first) by your house: the first is stage 1's free bed; buying the 7th and 13th plot puts the next bed beside
  it, on clear level land; a bed missing (the island made again, moved by a builder) is put back next time you're
  there. Plants are drawn by stage with stage 1's animations; plots not bought show as covered soil. Beds can be moved
  in Build (their plants go with them) but not deleted or copied; the raised bed leaves Build's tray (a bed that isn't
  your farm's would confuse). Visitors see the same.

### Crops, growing and the market

- **R5 (Must) The crops**: 18 kinds, unlocked by level (8 in stage 2, the other 10 in stage 4: the table is "The
  numbers"). Each is labelled by **when you'll be back** ("back in an hour", "morning to after school", "overnight",
  "once a day", "every other day", "a few days away") and grows a little quicker than that ("once a day" is 20 hours),
  so a child who comes back early still finds it ripe; for that rhythm, it's the best crop (checked). Radishes (3
  minutes) only come as a gift: a first crop, not a money crop.
- **R6 (Must) Growing** (as stage 1, changed): by real time on the server's clock, while you're away; **a watering lasts
  3 days** (every crop is ripe before then, so watering at planting is enough); a plant not watered for longer is
  thirsty and pauses; watering brings it straight back; nothing ever dies; **a ripe crop waits for ever**.
- **R7 (Must) Weeds and bugs, only good news** (question 3): now and then (about 3 crops in 10) a weed or a bug comes to
  a growing crop; it never slows anything; tapping it away (you, or a friend) gives that crop **one more fruit**. So
  tending your farm, or a friend's, is rewarded, and being away costs nothing.
- **R8 (Must) The market**: sell from your basket.
  - **The market's room**: the profit it will pay. It fills up hour by hour: a day's worth is (8 coins + 1.4 for each
    plot + 0.5 for each plot of richer soil) × your rank (1 to level 7, 1.15 from 8, 1.3 from 16, 1.45 from 24): 16 a
    day with 6 plots at the start, about 60 at most. It **saves up to 3 days**, so a child who comes every third day
    isn't behind.
  - **Seeds come back**: a sale first pays back what you paid for seeds (your "seed credit": coins you spent on seeds;
    gifted seeds carry none), then the profit while there's room. Past the room, your produce waits in your basket
    (up to 500 things) for the room to fill again, or sells for your seed credit only (no profit, never a loss: no
    "seed trap", where a keen child keeps buying seeds they can't sell).
  - The words: "Room for 23 more coins" (a bar); when it's empty: "The market's full for now: it fills up again over
    time. Your basket keeps everything." (a kind place to stop).
- **R9 (Must) Levels and XP**: XP from each harvest (1, and 3 for each hour it grew) and from helping friends (R13).
  Level L to L+1 takes 18 × L^1.85 XP. Levels unlock crops, plots, soil and the market's rank; each level up gives a few
  free seeds of the newest crop. Shown on the farm screen (separate from Sunrise's own profile level).
- **R10 (Must) Land and soil**: 6 plots to start (the free bed); plots 7 to 18 bought one at a time in the farm's Shop,
  each 15% dearer, each from a level (25 coins at level 2 … 115 at level 21; 730 in all). Richer soil a bed at a time
  (+1 fruit every crop on its 6 plots): 150 (level 12), 225 (16), 300 (20). Each plot and bed of soil raises the
  market's room, so each pays for itself within 90 days (checked).
- **R11 (Must) The day's gift**: the first time you open your farm each day (the day starting at 5 in the morning,
  Sunrise's quest day), a few seeds: **fixed and shown in advance** (the week's gifts on a little calendar: no surprise
  boxes). Missed days save up to 3 gifts. Gifted seeds carry no seed credit.
- **R12 (Should) Garden things in the Shop**: at least 10 garden decorations for your island (from the models we have:
  rose arch, trellis, planters, fences, lanterns, a bench: 50 to 400 coins), so the garden's coins have something to buy
  after the land (a sink that keeps working, as Daniel Cook advises).

### Friends

- **R13 (Must) Visiting a friend's farm** (from the friends list in the farm screen, or their island in World): mutual
  friends only (and their builders); a farm is visitable as its owner's home island is (`can_visit_world`). You can:
  - **help**: water a thirsty plant, clear a weed or a bug (their crop gets its extra fruit): your first 5 helps on each
    friend's farm a day give you XP (30 helps a day in all); no coins for helping; the owner sees "Mia watered 3 plants
    and cleared a weed" with a **Thank** button (fixed words; Mia sees "Sam says thank you");
  - **pick a little** (stage 1's R7, changed): from a ripe crop, **1 fruit, once per friend per crop**; the owner loses
    at most 1 fruit from a crop however many friends pick (the others' fruit is a gift from the game, not taken), so
    there's no race to be first; a crop can be picked only once its owner has had a fair chance: they've opened their
    farm since it ripened, or it's been ripe 2 daytime hours (7 to 9 in the evening, Sunrise's day) (so nobody gains by
    being up at night); at most 5 picks a day on one farm and 20 in all; picked fruit carries no seed credit (its value
    is profit, inside the picker's room); the words are "pick", never "steal"; the owner sees "Alex picked 1 tomato"
    (no alerts).
  - The owner's setting "Friends may pick" (stage 1's, on to start with: the product owner's choice); Family view's
    rules can turn it off (null: the child chooses; off: locked off).
- **R14 (Must) Safe between friends**: helping XP and picking work only between mutual friends of at least 7 days
  whose farms have each been tended on at least 5 different days (against second accounts: Pokémon GO's friendship
  days); caps per farm and per day; no coins or items given; the log leaves out people who aren't friends any more or
  are blocked; everything by the server's checked functions (as stage 1's R9). No device fingerprinting (ICO standard
  8).
- **R15 (Must) Who needs help, without pressure**: the friends list shows who needs help (icons); it never shows
  counts about others ("3 friends helped you"), who hasn't helped, or who has something to pick (ICO standard 5: peer
  pressure).

### Extras (all four chosen by the product owner)

- **R16 (Should) Orders**: a board of up to 3 requests from island characters of our own ("The baker would like 6
  carrots"): XP and a seed packet, and the produce sells at half as much again (inside the market's room); a new one
  every 4 hours, up to 3 waiting; skip one any time.
- **R17 (Should, stage 4) Fertiliser**: bought with coins (5), makes one plant skip an hour, once per stage, at most 10 a day
  (QQ Farm's limits; never with money).
- **R18 (Should, stage 4) The friends' crate**: once a week, friends fill a crate together; everyone who helped gets a garden
  decoration; no ranking.

### Always

- **R19 (Must) Children**: everything in the non-goals; kind words ("thirsty", "full for now", "pick"); every price
  shown; the model's fairness checks pass (so checking often can't pay more); nothing changes or happens at night.
- **R20 (Must) Every device**: phones upright and on their side, tablets, computers; keyboard; screen readers (each plot
  a button saying what's on it: "Plot 4: tomato, ripe, 4 fruit").
- **Always Must**: islands, Build, visits, the shop, quests and every map as before; within the budgets
  (PERFORMANCE.md).

## 5. Who depends on it

| Who | Uses | Must change? |
|---|---|---|
| supabase (update 38, new) | the farm's tables and functions (below) | new: **replaces update 37's garden tables** (only test data in them: stage 1 never shipped) |
| update 37 | the garden's first tables and functions | dropped by update 38 (the product owner's test garden goes: question 6) |
| `coin_ledger`, update 31's `coins:` lock, `quest_zone()` | coins paid and spent; the day | no (same lock; the farm's day is the quests' day, from 5 am) |
| `friendships`, `worlds` (`can_visit_world`), `profiles` | who may visit and help; the home island | read only |
| `family_rules` / `set_family_rules` (update 23) | a parent turning picking off | one new rule |
| `shop_items` (update 31) | garden decorations (R12) | new rows |
| js/online/server.js | the farm's calls | yes |
| features/garden | the farm screen (new), the 3D mirror, stage 1's hotbar and button | yes (most of the work) |
| features/build | asks garden which beds are the farm's (`game.ask("garden")`, as `plantsAt`); the raised bed off the tray | small |
| features/coins | the Shop's Seeds tab opens the farm's Shop | small |
| render/view.js | `shown.pause(on)` (exists) | no |
| tests/pages/fake.js | the pretend server's farm calls | yes |
| tools/garden-economy.mjs | the numbers (new; in `npm run check`) | new |
| assets: the farm's pictures; potato and pumpkin models | a sprite sheet made in Blender; two crop models | new |

## 6. Acceptance

- **The numbers** (R5, R8-R11, R19): `node tools/garden-economy.mjs --check` (166 checks: every kind of player fair to
  the others in every week; at most 65 coins a day; week 1 between 10 and 40; nobody runs out of coins; each crop the
  best for its label's rhythm, with slack; levels on time; unlocks lasting past day 60; land and soil paying back in 90
  days; the same for stage 2's crops alone), in `npm run check`; a Node check that update 38's crop rows match it.
- R1-R2, R5-R11: a browser test of the farm screen at home: tap to plant, water, clear a weed (+1 fruit), harvest; drag;
  Water all, Harvest all; the pretend clock; selling with seed credit and the room (and past it); the room saving up;
  buying a plot (the 3D bed appearing); a level up (a new seed); the day's gift once, saved up; keys.
- R3-R4: the 3D garden shows what the farm screen planted, in the right bed and spot; a missing bed comes back; 3D
  paused under the farm screen.
- R13-R15: a two-window test: a friend visits, helps (XP, the extra fruit, the log, Thank), picks (only after the
  owner's fair chance, once, never more than 1 fruit from the owner, the caps), can't with picking off or Family view
  off; a friendship too new gets no rewards.
- R14: the server's rules in a real Postgres (PGlite, as `tests/sql/garden.mjs`): wrong inputs, resent requests, the
  seed credit, the room, the caps.
- R20: the phone-size tests (upright, sideways) press every farm button; the labels read right.
- Always: the existing World tests; budgets.

## The numbers

Worked out in `tools/garden-economy.mjs` (run it to see them; change a number and the checks say what breaks). The
rules behind them, and how the model got there (three versions failed first):

1. **Nothing lost by being away**: the market's room fills hour by hour and saves up to 3 days. (A daily limit that
   resets each morning paid children for logging in every day: the industry review's blocker; World of Warcraft's
   rested bonus and Honkai: Star Rail's reserve save it up instead.)
2. **The label is the promise**: each crop grows in about 80% of the time its label says, and is the best crop for
   that rhythm. Whole coins make short crops a little better per hour; the room evens that out.
3. **Seeds always come back** (the seed credit). A version with prices falling through the day made keen players go
   broke buying seeds; one that kept unsold produce for tomorrow piled it up for everyone.
4. **Purchases raise the room**, so land and soil are worth buying (a version where they didn't made richer soil
   worth nothing once the limit was reached).
5. **Weeds give, never take**; a watering lasts 3 days (versions where weeds slowed crops, or waterings lasted exactly
   a day, made children who came a little late lose whole days).

**The crops** (coins; profit for the whole crop, all its harvests; XP each harvest; stage: 2 = the models we have plus
a potato and a pumpkin, 4 = new models):

| Crop | Level | Grows in | Crops | Fruit | Seed | Sells | Profit | XP | Stage | Label |
|---|---|---|---|---|---|---|---|---|---|---|
| Radish | 1 | 3 min | 1 | 2 | (gift) | 1 | 1 | 1 | 2 | your first crop |
| Carrot | 1 | 45 min | 1 | 3 | 2 | 1 | 1 | 3 | 2 | back in an hour |
| Tulips | 2 | 1½ h | 1 | 3 | 2 | 1 | 1 | 6 | 2 | back in a couple of hours |
| Lettuce | 1 | 7 h | 1 | 4 | 3 | 1 | 1 | 22 | 2 | morning to after school |
| Cabbage | 3 | 10 h | 1 | 5 | 3 | 1 | 2 | 31 | 2 | overnight |
| Potato | 2 | 20 h | 1 | 6 | 2 | 1 | 4 | 61 | 2 | once a day |
| Tomato | 3 | 40 h each | 3 | 4 | 13 | 3 | 23 | 121 | 2 | every other day, three crops |
| Pumpkin | 4 | 60 h | 1 | 6 | 6 | 3 | 12 | 181 | 2 | a few days away |
| Onion | 9 | 10 h | 1 | 5 | 3 | 1 | 2 | 31 | 4 | overnight |
| Corn | 11 | 20 h | 1 | 6 | 2 | 1 | 4 | 61 | 4 | once a day |
| Melon | 13 | 40 h | 1 | 5 | 6 | 3 | 9 | 121 | 4 | every other day |
| Sunflowers | 15 | 7 h | 1 | 4 | 2 | 1 | 2 | 22 | 4 | morning to after school |
| Strawberries | 17 | 20 h each | 4 | 5 | 20 | 2 | 20 | 61 | 4 | once a day, four crops |
| Beans | 19 | 10 h each | 2 | 6 | 7 | 1 | 5 | 31 | 4 | overnight, two crops |
| Roses | 21 | 40 h | 1 | 6 | 8 | 3 | 10 | 121 | 4 | every other day |
| Blueberries | 23 | 20 h each | 3 | 6 | 3 | 1 | 15 | 61 | 4 | once a day, three crops |
| Watermelon | 25 | 60 h | 1 | 6 | 13 | 5 | 17 | 181 | 4 | a few days away |
| Lilies | 28 | 20 h | 1 | 6 | 6 | 2 | 6 | 61 | 4 | once a day |

**Land**: plot 7: 25 coins (level 2), 8: 30 (3), 9: 35 (4), 10: 40 (6), 11: 45 (7), 12: 50 (9), 13: 60 (11),
14: 65 (13), 15: 75 (15), 16: 90 (17), 17: 100 (19), 18: 115 (21): 730 in all. Richer soil: 150 (level 12), 225 (16),
300 (20).
**Levels** (XP in all): level 2: 18, 3: 83, 5: 454, 10: 3,853, 15: 12,877, 20: 29,974, 28: 79,872.
**The market's room a day**: 16 with 6 plots at the start; 29 with 12 plots at level 10; 51 with 18 plots at level
20; 61 with everything; saved up to 3 days.

**Nine kinds of player, 150 days** (coins of profit a day: what the market paid beyond the seeds; with the wobble):

| Player | Week 1 | Week 2 | Weeks 3-4 | Weeks 5-8 | Weeks 9-13 | Level 10 on day | Last crop (level 28) on day |
|---|---|---|---|---|---|---|---|
| Every hour, 7 to 21 | 23 | 24 | 41 | 55 | 61 | 7 | 73 |
| Three times a day | 20 | 23 | 37 | 54 | 61 | 8 | 82 |
| Twice (breakfast, after school) | 19 | 23 | 33 | 56 | 59 | 10 | 83 |
| Once a day (after school) | 20 | 27 | 36 | 52 | 61 | 10 | 86 |
| Once a day, missing 1 day in 5 | 19 | 27 | 33 | 53 | 60 | 11 | 95 |
| Every other day | 14 | 21 | 33 | 50 | 61 | 13 | 89 |
| Every third day | 7 | 17 | 28 | 48 | 60 | 16 | 91 |
| Weekends only (3 times a day) | 9 | 9 | 10 | 13 | 20 | 26 | (after 150) |
| Once a day, 2 hours the first day | 21 | 28 | 37 | 52 | 61 | 9 | 86 |

What it shows: whoever you are, the garden pays about 20 a day in the first week (under the quests' 43) and about 60
once your farm is built up (two months); checking every hour isn't worth more coins, only levels a little sooner (level
28 on day 73 instead of 86); a long first day isn't worth more later; coming every other or every third day is nearly
as good; weekends only is about a third (2 days in 7, with 3 days of room saved). Stage 2's crops alone: the same
checks pass.

**Where the coins go**: seeds come back (not a sink); land (730) and soil (675) over the first two months; then garden
decorations (R12) and the island Shop. *Risk*: after two months, up to 60 a day flows into the shop: question 4.

## Design

### Context

Stage 1 (built, not yet committed): update 37's tables and checked functions (run on Supabase with the product
owner's test garden only); `features/garden` (`grow.js` sums, `draw.js` instanced plants with animations and the
target ring, `index.js` the hotbar's garden slots and the garden button); plants stored by island and metres, placed in
a bed's 6 spots (`spots()`). Coins: `coin_ledger`, update 31's lock, `quest_zone()` (Sydney). Friends: `friendships`,
`friend_worlds()`. A person may have up to 5 islands (update 30). `shown.pause(on)` exists (Model Maker uses it).

### The contract

**Data** (update 38, replacing update 37's garden tables; RLS on; written only by checked functions):

- `garden_farms` (one per person, by `owner`): `level`, `xp`, `plots` (6 to the most, the most kept as data),
  `rich_beds`, `room` and `room_at` (the market's room and when it was last brought up to date), `seed_credit`,
  `gift_day`, `gifts` (saved, up to 3), `picking` (on/off), `tended_days` (count of different days tended, for R14).
- `garden_plants` (by `owner`, `plot`; unique): `kind`, `planted_at`, `grown`, `counted_at`, `watered_at`, `fruit`,
  `ripe_since`, `harvests_left`, `pest` (null, weed, bug) and `pest_at` (growth seconds when it comes), `bonus` (extra
  fruit from clearing), `owner_seen_ripe` (the owner opened their farm since it ripened). No x/z: the page places
  plants in the bed things (bed = plot ÷ 6, spot = plot mod 6: in the page only).
- `garden_kinds`: + `level`, `rank`, `label`, `stage`, `harvests`, `xp_harvest`, `xp_hour`; the 18 rows of "The
  numbers" (stage 4's marked not for sale until their models exist).
- `garden_basket` (as update 37: per person, counts), `garden_picks` (picker, owner, plot, ripe_since; unique),
  `garden_help` (helper, owner, day, count), `garden_log` (owner, who, what, kind, n, at, thanked; 30 days),
  `garden_orders` (if R16), `garden_requests` and `garden_pace` (as update 37).

**Functions** (security definer; row locks; update 31's coins lock; request ids; the rate limit; as update 37): 
`garden_farm(owner)` (a farm and its plants as the viewer may see them, the server's `now`, the room, the gift if due),
`garden_act(owner, plots[], what, kind, request)` (plant, water, clear, harvest, dig: one call for a tap, a drag or a
"do all"; the owner, or a friend for water and clear), `garden_pick(owner, plot, request)`, `garden_sell(items,
request)` (seed credit, then the room), `garden_buy_plot(request)`, `garden_richer(bed, request)`,
`garden_friends()` (your friends' farms and what each needs: thirsty, weeds), `garden_log()` and
`garden_thank(entry)`, `garden_set_picking(on)`, `garden_orders()` / `garden_fill(order, request)` (if R16). Every
answer gives the server's `now`.

**Live**: a friend's farm open in 2D reloads after each action of yours and every 20 seconds while it's open (no world
channel outside World; cheap: one small call); in World, stage 1's general "look again" hint.

### The design

- **features/garden/farm.js** (new): the farm screen (a `<dialog>`, large; a sheet on phones, with `noSheetPull` on
  the field), plain DOM: the field is a grid of buttons (one per plot: picture, state icons, "ready at"), so taps, keys
  and screen readers come free; pointer events for dragging (`touch-action: none` on the field). It calls the server;
  the answer updates the screen and the 3D garden.
- **The pictures**: a sprite sheet (each crop's 4 stages, at twice the size shown, so sharp on phones) rendered in
  Blender from our crop models by a script, kept with the other assets; it works outside World too (question 1).
- **The 3D mirror** (stage 1's `draw.js`, kept): plants placed by plot; the beds are island things the garden keeps
  (it tells Build which ones, through `game.ask("garden")`); a missing bed is put back.
- **Stage 1's 3D tools** (the garden hotbar, the Plant/Water button, the ring) go; the Garden button opens the farm
  (question 2).
- **Time**: the page keeps its clock in step with the server's (stage 1); the farm's day is Sunrise's quest day,
  starting at 5 am (no per-person time zones: one less thing to cheat); "ready at" shown on the viewer's own clock.

### Alternatives considered

- **Keep playing in 3D** (stage 1): fiddly to aim, slow on phones; the product owner asked for 2D.
- **A canvas for the 2D field**: prettier effects, but every plot needs its own focus, labels and hit tests; DOM
  buttons are accessible for free and 18 plots are few.
- **Pictures made in the browser from the 3D models** (stage 1's `picture()`): needs World open, a second WebGL
  renderer, and 72 pictures the first time on a phone. A sprite sheet made once in Blender instead.
- **A daily limit reset each morning** (this PRD's first draft; stage 1's 150): pays for logging in every day: the
  room saves up instead.
- **A garden-only currency** exchanged for coins: fine-grained prices, but a second money for children to understand;
  whole coins with the room evening things out instead.
- **Per-person time zones**: fair to children abroad, but an exploit (changing zone for an extra day) and two "days"
  in Sunrise; the quests' day instead.
- **QQ Farm's ways** (short crops far better per hour, stealing up to 40%, guard dogs with food, friends planting
  weeds, paid fertiliser, a race to pick first): they made people set alarms at night; not for children.
- **Unlimited land** (stage 1, the product owner's "no limit"): past 18 plots more land adds little; 18 makes a clear
  goal. The product owner decides (question 5).

### Moving over

Stage 1 never shipped: update 38 drops update 37's garden tables and functions and makes the farm's (the product
owner's test garden goes: question 6). Stage 1's code changes in place: `grow.js` gains the farm's sums (the room, the
seed credit, weeds), `draw.js` places plants by plot, `index.js`'s hotbar and button go. Build's `plantsAt` checks stay
(by bed).

### Cross-cutting

- **Performance**: the farm screen is a few dozen buttons and one sprite sheet; 3D paused while it's open. The 3D
  mirror as stage 1 (instanced, a triangle budget; at most 18 plants).
- **Safety**: as stage 1 (checked functions, row locks, request ids, rate limits), plus: rewards only between mutual
  friends of 7 days with farms tended on 5 days; caps per farm, per pair and per day; Family view.
- **Children**: the non-goals and R19; the model's checks keep "checking often" from paying.
- **Saving**: everything on the server; in the island's pieces only the beds.

### Risks

- **Coins after two months** (60 a day into the shop): garden decorations (R12) and more shop things (question 4).
- **Picking upsets someone**: 1 fruit at most from a crop, after the owner's fair chance, logged, can be turned off.
- **New models**: stage 2 needs 2 (potato, pumpkin) and the sprite sheet; stage 4 needs 10.
- **Rounding**: whole coins make short crops pay 1-2 coins; the labels and the room keep it fair (checked), but prices
  look small. A later change could sell in bunches.

## Stages

- **Stage 1 (done)**: stage 1 of CORE_GARDEN_PRD (the 3D garden).
- **Stage 2: your farm in 2D**: update 38; the farm screen (field, tap, drag, Water all, Harvest all, basket, Shop with
  land and soil, the room, the gift, weeds and bugs, levels); the sprite sheet; the potato and pumpkin models; the 3D
  mirror by plot; stage 1's 3D tools removed; `tools/garden-economy.mjs` in `npm run check`.
- **Stage 3: friends**: visiting farms in 2D, helping, picking a little, the log and Thank, the friends list, the
  anti-abuse rules, Family view's rule, live reloads, the two-window test.
- **Stage 4: more to grow**: the 10 new crop models; garden decorations in the Shop; orders, fertiliser, the friends'
  crate; garden quests; the farm from Sunrise's main menu if not done in stage 3.

## Questions for the product owner

1. **Where the farm screen opens**: in World (the Garden button) only, or also from Sunrise's main menu (tend your farm
   without loading the 3D island: quicker on phones)? *Recommended: World in stage 2; the main menu once the farm works
   (stage 3).*
2. **Stage 1's 3D tools** (the garden hotbar, the Plant/Water button, the ring): remove them, the 3D garden just for
   show, the hotbar back to props? *Recommended: remove.*
3. **Which extras**: weeds and bugs (R7, only good news), orders (R16), fertiliser (R17), the friends' crate (R18)?
   *Recommended: weeds and bugs, and orders; the others later.*
4. **Coins**: the garden paying about 20 a day at first and up to about 60 a day after two months (quests pay about
   43): OK? And garden decorations in the Shop (R12)? *Recommended: yes, and yes.*
5. **Land**: 18 plots (3 beds) at most, bought one at a time, instead of unlimited beds from Build? *Recommended: 18.*
6. **Picking**: 1 fruit per friend per crop, the owner never losing more than 1 from a crop, after the owner's fair
   chance (stage 1 said: after an hour, the owner keeps half): OK, and still on to start with? And update 38 replacing
   update 37 (your test garden goes)? *Recommended: yes; on, with Family view able to turn it off; yes.*

## Decided by the product owner (21 December 2026)

1. The farm screen opens from World's Garden button in stage 2; from Sunrise's main menu later (stage 3 or 4).
2. Stage 1's 3D tools (the garden hotbar, the Plant/Water button, the ring) are removed; the 3D garden is for show and
   the hotbar goes back to props.
3. All four extras: weeds and bugs (stage 2), orders, fertiliser and the friends' crate (stage 4).
4. The coins as modelled (about 20 a day at first, about 60 at most), with garden decorations in the Shop.
5. 18 plots (3 beds) at most.
6. Picking as written (1 fruit per friend per crop, the owner losing at most 1; on to start with; Family view can turn
   it off); update 38 replaces update 37 (the test garden goes).

## Where the numbers come from

- **QQ Farm / Happy Farm**: 6 plots to start, more by level and coins; XP ≈ hours grown + a little per harvest; at
  most 40% stolen, once per friend per plot; helping XP capped (300 a day); fertiliser once per stage; "偷" (steal)
  renamed "摘" (pick) in 2009 at the Ministry of Culture's demand; night alarms and office bans; the 2026 relaunch's
  seeds at 4, 8, 12 and 24 hours with the same coins an hour, drag to sow, "poke" reminders and a guard dog for
  sharing with 3 friends (both left out). Sources: Qudong (2009) https://www.qudong.com/article/52670.html;
  Baidu Zhidao https://zhidao.baidu.com/question/139288174.html; Sina Games (2010)
  http://games.sina.com.cn/x/n/2010-04-15/1109391485.shtml; 17173 (2026)
  https://news.17173.com/content/02062026/175756795.shtml; Huxiu https://www.huxiu.com/article/409599.html;
  Marketplace (2009) https://www.marketplace.org/2009/12/18/get-your-hands-my-carrots;
  TechCrunch (2009) https://techcrunch.com/2009/12/16/chinese-government-police-social-games;
  Wikipedia https://en.wikipedia.org/wiki/Happy_Farm.
- **Hay Day**: "nothing bad happens" https://supercell.com/en/news/nothing-bad-happens-in-hay-day/; crops that never
  die, drag to plant and harvest https://www.gamezebo.com/walkthroughs/hay-day-walkthrough/; levels to 35 and beyond
  https://www.gameskinny.com/tips/hay-day-guide-the-levelling-system/.
- **FarmVille**: appointments chosen by the player; withering disliked
  http://www.pocketgamer.biz/how-f2p-designers-should-balance-wither-and-daily-rewards/; the economics
  https://adamnash.blog/2009/08/23/the-personal-economics-of-farmville-part-2/.
- **World of Warcraft's rested bonus** https://warcraft.wiki.gg/wiki/Rested and **Honkai: Star Rail's reserve**
  https://www.rpgsite.net/news/14699-honkai-star-rail-update-13-will-revamp-the-games-energy-system: what you don't
  use saves up (our room).
- **Animal Crossing**: the day at 5 am https://primagames.com/tips/when-does-new-day-start-animal-crossing-new-horizons;
  turnips (a gamble; left out) https://mcpower.github.io/turnips/info.
- **Stardew Valley**: unwatered crops don't grow but don't die https://www.stardewvalleywiki.com/Crop.
- **Pokémon GO's friendship days** (rewards grow with days of friendship)
  https://bulbapedia.bulbagarden.net/wiki/Friends_(GO).
- **Economies**: Daniel Cook, "Value chains" https://lostgarden.com/2021/12/12/value-chains/; Neopets' inflation and
  NeoCharge https://www.alexirpan.com/2018/11/10/neopets-economy.html; Grow a Garden's real-money black market
  https://www.bloomberg.com/news/articles/2025-05-30/roblox-s-hit-farm-game-spurs-underground-digital-fruit-economy.
- **Children**: the UK Children's Code, standard 5
  https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/age-appropriate-design-a-code-of-practice-for-online-services/5-detrimental-use-of-data/;
  Ofcom's research via 5Rights (2025) https://5rightsfoundation.com/new-research-reveals-how-children-face-financial-harm-online/;
  5Rights, Disrupted Childhood https://5rightsfoundation.com/uploads/Disrupted-Childhood-2023-v2.pdf.
- **Usability and access**: NN/g on modes https://www.nngroup.com/articles/modes/; WCAG 2.5.7
  https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements and 2.5.1
  https://www.w3.org/WAI/WCAG22/Understanding/pointer-gestures; Game Accessibility Guidelines
  https://gameaccessibilityguidelines.com/basic/.

## PRD review

**Design review** (a fresh reviewer, 21 December 2026; ran the model, and a copy with wobbly visit times): 2 Blockers,
9 Major, 12 Minor, 4 Nits. Taken in: weeds and bugs no longer slow crops (they give a fruit); crops have slack before
their labels and the model's visits wobble and miss days (a 24-hour crop with a 24-hour watering lost whole days); the
seed credit (gifted seeds paid coins before); update 38 replaces update 37 (stage 1 never shipped); the farm is the
person's, shown on their home island; richer soil and land raise the room; the labels checked as promises; picking
with no race; stage 2's crop set modelled (a potato and a pumpkin added to it); every income in the model, checks
counted; a sprite sheet, not pictures made in the browser; the quests' day, not time zones; `shown.pause` exists (no
core request); the Shop in one place; watering's role (a watering lasts 3 days); Build asks the garden; missing beds
come back; the most plots as data; Family view's rule; `garden_friends`, the log, live reloads, a daily cap on
helping XP; the guard pet dropped; flowers now sold and fruit trees later (said); taps sent together, `noSheetPull`,
keys kept from World; cross-references and wording.

**Industry review** (a fresh reviewer, with sources, 21 December 2026): 1 Blocker, 6 Major, 8 Minor, 4 Nits. Taken
in: the daily reset paid for logging in every day (the room saves up 3 days instead, as WoW's rested bonus and Honkai:
Star Rail's reserve; the gift saves up too; the garden week and welcome back dropped); purchases must pay (they raise
the room; each pays back within 90 days); seeds aren't a sink (said; land, soil and garden decorations are; the coins
at their most down from 100 to about 60 a day); picking a race at dawn (the owner's fair chance; no "something to
pick" icon); weeds and short waterings punishing absence (fixed, and in the model); stronger rules against second
accounts (7 days of friendship, 5 days tended; no coins for helping); unlocks spread to level 28 (about 3 months);
a fixed gift, shown in advance; the guard pet and "poke" reminders left out; tap does the obvious thing (no tool
modes); WCAG 2.5.1 and 4.1.3, reduced motion, `touch-action`; sources with links, Grow a Garden; no counts about
others; time zones dropped; the basket's limit.

Tasks: GARDEN_FARM_TASKS.md (after approval)

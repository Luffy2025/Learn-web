# The Farm: a full farm game in Sunrise (core PRD)

Status: **Version 2, reviewed (22 December 2026)**: the product owner's answers (the numbers model rebuilt, the word
**pick**, the stage order); the numbers worked out by `tools/farm-economy.mjs`; the design review and the industry
review's findings taken in ("PRD review" below). Stages 2a and 2b built and committed (543454b, efe87a9). Stage 2c (the
slanted field, R1a) planned, reviewed, built and reviewed (22 December 2026: "Stage 2c's PRD reviews" and "Result:
stage 2c" below); for the product owner (the product owner: "yes commit 2b and keep going, no need to stop").
Track: Core (new saved data on the server; a new kind of screen; new currencies; Sunrise coins paid by a new path)
Builds on: [CORE_GARDEN_PRD.md](CORE_GARDEN_PRD.md) (stage 1, the 3D garden: built, committed 3d3ca42). Decision record:
[0011](../decisions/0011-the-farm.md).
Asked for by: the product owner, 21 December 2026: "QQ Farm is a famous Chinese farm game: explore their features to
improve our garden"; "dive deep: we need a full plan"; "use a 2D interface like QQ Farm for the gameplay; our 3D field
is just for show"; then, with a guide to QQ Classic Farm: "yes, all A-O should go into the plan; bring 1 to 7 as well;
we don't have real money yet: use a game coin instead; this game coin is unique and could later be connected to real
purchase".

**One thing kept out**: QQ Classic Farm's own names, characters, art and look (item 7). Every mechanic is in; each gets
our own name and Sunrise's painterly storybook style (another company's game can't be copied, even renamed).

## 1. Problem

Sunrise's garden (stage 1) is a small 3D garden: walk to a bed, plant, water, harvest, sell. The product owner wants a
full farm game like QQ Classic Farm: a 2D farm screen to play in, many crops and levels, land to expand and upgrade,
lucky mutations, a ranch with animals, pets that guard and go travelling, friends who help, pick and play tricks,
tasks, events, collections and decorations, and money systems ready for real purchases later. Children play Sunrise
(Australia): it must be fair to every way of playing, never punish being away much, never sell chance, and never
pull children back with notifications.

## 2. Goals

- **A farm game played in a 2D screen**, quick on phones; the 3D garden by your house shows the same plants.
- **Long progression**: 66 crops over 100 levels, 24 plots, five land tiers, a ranch, collections: a child who plays
  once a day reaches level 51 in a year, 69 in two, 83 in three (the numbers model).
- **Three kinds of money**: farm gold (everyday), gems (special: earned now, buyable later), and Sunrise's own coins
  (a limited exchange from farm gold); plus earned materials (golden beans, acorns, grass, event tokens).
- **Friends matter**: visit, help, pick a share of ripe crops, tricks (between real friends), guard dogs.
- **Fair to every way of playing** (checked by the model): once a day earns at least 0.85 × twice a day; every hour at
  most 1.3 × twice a day (1.35 once land tiers come); every other day, every third day and weekends only have crops
  that fit them.
- **Purchase-ready, child-safe**: nothing bought with gems contains or changes a chance; real money only later, through
  a parent; prices always shown; nothing lost by being away for a week; no notifications.
- **Fair and safe**: the server decides everything (growth, luck, picks, money); nothing can be cheated from the page.

## 3. Non-goals

- **Real money now.** Gems are earned by playing. Buying gems with money is a later PRD (with a parent's approval).
- **Anything bought with gems that contains or changes a chance** (random packs; rare seeds that can turn golden;
  mutation helpers; guard dogs' catches). Luck (mutations, golden crops, giant goods, trip finds) happens only in
  ordinary play. (Australia: games with in-game purchases linked to chance are rated M since September 2024.)
- **Gems buying farm gold or Sunrise coins**; **farm gold buying gems**; **giving or trading money between players**.
- **Notifications**: the farm sends nothing outside Sunrise World (no push, email or badge); its log shows what
  happened when you open the farm.
- **QQ Classic Farm's names, characters, art and look.**
- Gambling-like mechanics (betting on prices); streaks (rewards for coming back on days in a row); rewards for
  bringing a friend back.

## 4. Requirements

The letters are the product owner's list (A to O: QQ Classic Farm's systems) and the numbers 1 to 6 (what version 1
left out). The figures are the numbers model's ("The numbers" below).

### 4.1 The farm screen (2D) and the 3D garden

- **R1 (Must) The farm screen**: a large window (a sheet on phones): the field (24 plots, 4 wide and 6 deep, in four
  beds of 6; plots for sale with their price and level), each plot's crop as a picture made from our own 3D models (its
  stage, what it needs in words as well as a picture, "ready at 18:40" and "in 2 h 10 min" as text), the top bar (farm
  level and XP, farm gold (big numbers short, "2.7M", read in full to screen readers), gems), the tools, **Tend all**
  and **Harvest all**, the warehouse, the Shop, tasks, the day's gift, the friends list (stage 3). Tap a plot and it
  does the obvious thing; drag a tool or a seed across plots, or tap the tool then tap each plot (WCAG 2.5.7). The field
  is one grid: one Tab stop, arrow keys between plots, Enter to act. What happened (a harvest's total, a level up, a
  refusal) is said in a polite live region, focus kept (WCAG 4.1.3). Every device (UI.md: three sizes, 44 px, Lucide
  icons, light and dark); reduced motion respected.
- **R1a (Must, stage 2c) The slanted field** (the product owner, 22 December 2026, with a picture of QQ Farm's farm
  screen: "I kinda want the garden to look like this"; asked which part: the farm window, and of the picture's parts
  the slanted field: plots in a diamond grid seen from above at an angle, with tilled soil rows): the farm window's
  field drawn as it stands by your cottage, from one fixed view (the field's front-right corner nearest you), seen from
  above at a slant: its plots diamonds of tilled soil, its four timber beds and the paths between them on a patch of
  grass, each plant standing on its plot, drawn bigger than life so a ripe crop fills its plot (the product owner: "make the
  crops bigger"), front plots in front of back ones. In Sunrise's own art (from our 3D models),
  not QQ Farm's. **This changes R1 for the field**, with the product owner's choices: a plot is pressed where you see it
  (a crop's picture, front to back, where it's solid; else the soil under your finger; a drag by the soil); on a phone a plot is about 54 × 36 px, under UI.md's 44 px (the product owner:
  "Diamonds, smaller plots": an exception written in UI.md, the plots meeting WCAG 2.5.8 AA by their spacing) with
  safeguards: a tap acts when your finger lifts (WCAG 2.5.2), the plot you're on is outlined and named, digging always
  asks first, a dragged tool takes a plot only near its middle. On each plot, what can be read at a glance: its crop's
  picture by stage, its time left short ("2h", "12m") or Ripe, one badge (its first need, an icon), straw with a price
  tag for sale, a padlock when locked; its words in full (its crop, stage, every need, "ready at 18:40 (in 2 h 10
  min)", a plot for sale's price and level) in its spoken name and in a line under the field for the plot you're on
  (focused, pointed at or held); with none, the line says what's next ("Carrots, plot 3: ripe in 12 min"). Everything
  else R1 asks stays: one grid (one Tab stop; the arrow keys along its rows and columns, which run slantwise on the
  screen: said in its label), tap does the obvious thing, a tool dragged across plots or tap-then-tap, the live region,
  three sizes, light and dark, reduced motion. Not asked for, so not in it: a scene round the field (a farmhouse, a
  pond, trees), new crop art, round picture buttons.
- **R2 (Must) Where it opens**: World's Garden button on your home island (your first island); a friend's farm from
  theirs (stage 3); Sunrise's main menu (stage 3: the screen is built to need only the server and the farm, not World).
  World's 3D pauses under it.
- **R3 (Must) The 3D garden mirrors it**: your farm's field by your house (one island thing, `garden.farm_field`: four
  farm beds of 6 plots (0.8 m plots, 0.8 m paths) in a 2 × 2 block, marked in the island's saved data `ref: "f"`), plants drawn by stage;
  unbought plots under straw; later big crops across their plots, a guard dog and ranch animals (when there's room);
  visitors see it (stage 3).

### 4.2 Money (the product owner's choices: gems and farm gold)

- **R4 (Must) Farm gold**: the farm's everyday money, in big numbers like QQ Classic Farm's (a crop sells for tens to
  hundreds of thousands): from selling crops and ranch goods, daily tasks, level ups, the day's gift; spent on seeds,
  land, land tiers (the farm's big sink), guard dogs and dog food, animals and feed, decorations. A new farm has 6,000
  and starter seeds; the 1-minute radish's seed is free (no child is ever stuck). Kept in 64-bit numbers.
- **R5 (Must) Gems** (the special coin; purchase-ready): **earned now** from level ups (5; 30 on every tenth level),
  main tasks (10 each), the day's gift (10, one day a week), an invited friend's thank-you (10, at most 5: stage 3c), achievements' stars (3, 5 and 10 a star, 432 in all: stage 7a), later pet trips and the free side of event passes: once a
  day earns about 225 in the first month, 370 by day 60, 1,300 a year. **Spent on** (stage 4 on), each priced and none
  containing or changing a chance: fast fertiliser (5; as many as you have since stage L), gift packs with fixed contents (150), a
  monthly card (300: its daily part saves up, so missing days loses nothing), the event pass's premium side (300),
  exclusive decorations (200) (stage 6: no gem travel supplies: anything gems bought for a trip would change what it finds). **Rules**: what gems buy is exactly what it says; gems never buy
  farm gold or coins; prices always shown. **Ready for later**: the ledger records where gems came from (earned now;
  bought later, kept apart); **later** (its own PRD): gems bought with real money, off until a parent turns it on in
  Family view, with a monthly limit and the price in dollars shown. **For that PRD to check again** (stage L, 23 December
  2026): fast fertiliser has no daily cap now, so saved gems can speed many crops at once; at its best use (on a week's
  giant) a gem is worth about 2,100 farm gold against about 770 on an ordinary crop (the model's printout); luck's finds
  come sooner with fast fertiliser (stage 4c). Stage 5b1: nothing bought with gems gives, grows or speeds grass, bales,
  goods, giant goods or acorns (fast fertiliser refuses both grasses; no gem pack holds grass, bales or acorns; an event's
  acorns only on its free side): check it stays so once gems are sold.
- **R6 (Must) Golden beans**: by play only: golden crops (R14) and fixed rewards (1 a week from level 40: main tasks,
  collections, events); needed for the top two land tiers (1 and 2 a plot); kept after events end. Over three years of
  once a day they never hold the tiers back (checked).
- **R7 (Must) Acorns**: from giant goods (R27: stage 5b); spent at the travelling merchant (R29); never bought.
- **R8 (Must) Sunrise coins from the farm**: 1 Sunrise coin for 1,000 farm gold, up to a room that fills hour by hour
  (20 coins a day at level 1, + 1 every two levels, 60 at most from level 80) and **saves up to 7 days** (so a child
  who comes at weekends loses nothing, and nobody is paid for logging in every day). Once a day changes about 24 a day
  in the first week, 42 by the end of a year; with quests (about 43 a day) a farmer gets about 67 to 85 Sunrise coins
  a day (the product owner's choice: "about 20 at first, at most about 60" from the farm; the Shop's things cost 25 to
  150).

### 4.3 Crops and care

- **R9 (Must) Many crops and levels** (D): 66 crops over levels 1 to 100, in seven grades (levels 1 to 10, then 15
  levels a grade); each grade has a crop for every rhythm, labelled by when you'll be back: "back in a minute", 2, 5
  and 10 minutes (grade 1 only: a child's first visits), "back in an hour", "a couple of hours", "morning to after
  school", "overnight", "once a day", "every other day", "a few days away", "once a week" (for a child who comes at
  weekends); in each grade the long ones unlock first. A crop grows in about 7/8 of its label's time (once a day: 21
  hours: a child who comes up to 3 hours early still finds it ripe) and is priced on its label's hours, so a child who
  comes back when the label says earns the same an hour with any crop of a grade (the weekly crop a little less, so it
  isn't the best for a daily child); a child who comes twice a day does as well with the once-a-day crops (the model's
  twice-a-day child plants them). Each grade earns 30% more an hour than grade 1. Only special and precious plants crop
  more than once (stage S: each "once a day", 3 to 6 crops a day apart; ordinary crops crop once). Seeds bought with farm gold in the Shop (Buy 1, Buy 5) into a seed bag; a seed
  costs a tenth of what its crop sells for.
- **R10 (Must) Growth stages** (N): 5 stages a crop (seed, sprout, young, growing, ripe: at 10%, 30%, 60% and 100% of
  its time), each drawn.
- **R11 (Must) Care, and what poor care costs** (item 6): each crop over half an hour gets 1 problem (2 for crops over
  3 hours: dry, weeds or bugs) in the first half of its growing; each still there when the crop ripens takes **5%** of
  its fruit (rounded to whole fruit); friends' tricks (stage 3, between real friends) add at most 3 a crop: at most 25% in
  all, never more. Tending fixes them while the crop grows (XP: 1 each, up to 30 a day); a ripe crop's problems are
  settled. A child who looks in half-way loses nothing; one who only comes at harvest loses about 10% (friends can tend
  for them: stage 3). Ripe crops wait for ever; nothing ever dies.
- **R12 (Must) Crop kinds** (E): ordinary; rare (earned in play, never for gold or gems; for acorns at the travelling
  merchant (stage 5b1); can turn golden); precious;
  masterwork (big crops over 2 × 2, 3 × 3 or 4 × 4 plots on special farmland); golden (mutations); event crops; travel
  crops (from pet trips).
- **R13 (Must) Fertiliser** (M): **ordinary**: skips the rest of the crop's stage, up to 4 hours, once a stage; only as
  rewards (3 bags in the day's gift twice a week; tasks), never sold (it only helps a child who's there when a stage
  ends: sold, it made checking every hour pay twice as much); **fast** (gems: 4 hours; at most 3 a day; stage 4);
  **special** (events: mutation helpers; never for gems).
- **R14 (Must) Mutations** (A): at harvest, by chance × the soil's luck: four kinds of our own (Plump: sells ×2, 3%;
  Glowing: sells ×3, 1%; Bountiful: ×2 fruit, 3%; Abundant: ×3 fruit, 1%); golden crops from rare seeds (1 in 100),
  whose golden fruit gives golden beans (2 a crop); super mutations later. Chances shown in the encyclopedia, in words
  ("about 1 in 33") and numbers. Never bought.
- **R15 (Must) The crop encyclopedia and collections** (J): every crop you've grown, its stages, the mutations you've
  found; collection sets with rewards (some golden beans); a display of your rarest finds.

### 4.4 Land

- **R16 (Must) 24 plots** (C): 6 to start; the 7th to the 24th from levels 3 to 44, for 14,000 to 380,000 farm gold
  (each pays for itself within 30 days of its own crops).
- **R17 (Must) Land tiers** (B): each plot upgraded in order through five tiers above ordinary soil: Rich soil (level
  20; crop ×2), Dark loam (35; ×3, XP +5%), Golden soil (50; ×4, 97% growing time, XP +10%, luck ×1.05), Blue crystal
  soil (70; ×4.5, 94%, +20%, ×1.15; 1 golden bean), Purple crystal soil (90; ×5, 90%, +30%, ×1.25; 2 golden beans);
  0.75 to 6.5 million farm gold a plot, each dearer than the last, paid back in 40 to 320 days (the farm's big gold
  sink, something to save for after the plots). QQ Classic Farm's growing time to 80% is left out: faster growing only
  helps a child who checks often.
- **R18 (Must) Special farmland** (E): plots joined into 2 × 2, 3 × 3 and 4 × 4 farmland for masterwork crops (the
  field is 4 × 6, so all three fit).

### 4.5 Levels, tasks, achievements

- **R19 (Must) XP** (I): from harvesting (exactly 3 an hour of the crop's label at grade 1, +40% a grade, kept to a
  hundredth: a 1-minute radish gives 0.05, so minute crops can't be ground for levels), tending your own farm (1 a
  problem, up to 30 a day), daily tasks, helping friends (stage 3, a daily limit; never for tricks); level ups (from any
  XP) give farm gold (6 hours of a plot's profit) and gems. Once a day reaches level 10 in about 9 days, 20 in 43, 40 in
  211.
- **R20 (Must) Tasks and achievements** (H): **main tasks** (one at a time, the way through the game: about 60, 10 gems
  each plus farm gold, seeds or fertiliser; stage 2a's first 20, listed in the tasks file (T2a.1) and modelled), **daily tasks** (3 a day: harvest some crops, plant some seeds
  (seeds dug back up don't count), sell some things, the numbers by the day; each worth an hour of 6 plots' profit and
  XP; each day's tasks wait 7 days and count what you've done since that day began, so a visit after a week away does
  the week's tasks), **achievements** (stage 7 in full), with farm gold, gems, seeds and decorations as rewards. Every
  task can be done in one visit, whatever your rhythm.
- **R20a (Must) The day's gift**: one a day, shown a week ahead (seeds (6 of the newest once-a-day crop open to you: the potato in stage 2a), fertiliser
  (3 bags), farm gold, seeds, fertiliser, farm gold, 10 gems); saved up to 7 days. The farm's day starts at midnight
  Sydney (the quests' day: `quest_zone()`).

### 4.6 Friends (items 2, 3, 4, 6)

- **R21 (Must) Visiting and picking** (6; the product owner's word: **pick**): friends visit your farm (2D, and 3D on
  your island); a friend can pick a tenth of a ripe crop (at least 1; every plant: replaced by stage P), once per friend per plot per crop; the owner
  always keeps at least 70%; as soon as the crop is ripe (the product owner, 22 December 2026: "As soon as it's ripe";
  planned: only once it had waited its label's time and a quarter, so a child coming back on time lost none). You see
  who picked what. With 5 active friends picking whenever they can, each crop not harvested the moment it ripens loses
  up to 30%: a once-a-day child earns about 70 to 77% of one without, missing 1 day in 5 about half (the numbers
  model).
- **R22 (Must) Helping and tricks** (2): friends tend your crops (XP, a daily limit). Tricks (weeds and bugs on growing
  crops) from real friends (the product owner, 22 December 2026: "it is game feature no one can turn it off": not a
  setting, as picking isn't; it was off until allowed, for all friends or one by one): a weed and a bug, once each a
  crop from each friend (the product owner, 22 December 2026: "Both on one plant"), at most 3 a crop (per plant, not
  per day: the product owner); stage 5c2 (the product owner, 24 December 2026): XP and some farm gold for putting one down
  and for pulling one (in time or late); not pulled within a quarter of the crop's time, it slows the crop to half speed
  (at most ¾ of its time) instead of a loss at harvest. **Seen, not just said** (the product owner: "now it is all text"): each
  weed a little weed at the crop's foot and each bug a little ladybird on it, in the window and the 3D field (their own
  models, `farm_weed` and `farm_bug`); a pick rises from its plot ("+2", the crop's picture) with a card over the field,
  and the plot then says **Picked** ("there is no anything told you if you picked or not"); a trick, a help and a guard
  dog's spotting each have their card. A guard dog is the farm's defence; Sunrise's Block ends a
  friendship (and with it picking and tricks).
- **R22a (removed)**: a rest switch (the product owner, 22 December 2026: "remove the switch as well! it is game
  feature no one can turn it off!"; it was: nobody picks or plays tricks on your farm while it's on).
- **R23 (Must) Guard dogs** (3): a dog guards your farm (one at a time): a chance to catch a friend picking (three dogs:
  10%, 30%, 50%): the pick stays with you and they drop a tenth of its worth to you; a dog needs food (farm gold) to
  guard; the first dog from a main task, the better ones for farm gold (150,000 and 600,000), never for gems. Beside the dog, guard berries
  (stage P) stop picking on one crop for sure, an hour a berry.
- **R24 (Must) Inviting friends** (4): invite your Sunrise friends to the farm; a small reward once the friend has
  played on 3 days (at most 5 in all); a friend coming back after a while gets a small welcome gift themselves; no
  reminders to invite, nothing for bringing someone back.
- **R25 (Must) The log and thanks**: who visited, helped, picked, played tricks or was caught (kept 7 days); a Thank
  button.

### 4.7 Ranch (F) and the merchant (L)

- **R26 (Must) The ranch**: unlocked at a farm level; animals of our own models (chickens, ducks, cows, sheep, pigs,
  horses, deer, peacocks, raccoons… about 28 in time); bought young, fed grass (grown on the farm, or bought), they
  grow and give goods (eggs, milk, wool…) to sell, then can be sold grown; buildings (nests, sheds, feeders) upgraded
  for more animals and better prices. (Its numbers are added to the model in stage 5.)
- **R27 (Must) Giant goods** (the product owner, stage 5b: never a giant animal, never sold): now and then a collected good comes out giant (odds shown, a sure one per kind, never for gems; friends' care later), giving acorns.
- **R28 (Must) Friends on the ranch** (stage 5c, the product owner's answers): real friends brush your animals (a good
  made after a brush 1 in 25 giant), feed your trough with their grass and wave off mosquitoes, for helping XP and a share
  made new (never taken from you); mosquitoes a trick as weeds and bugs are (stage 5c2's rules: bought with farm gold,
  real friends only, one cloud per animal between its collects; XP and gold for sending one and for waving one off; not
  waved off within a quarter of its goods time, it eats and lays at half pace for at most ¾ of it).
- **R29 (Must) The travelling merchant**: swaps acorns (and farm and ranch goods) for rare seeds, decorations, rare animals and island things (stage 5b); from stage M it comes at random times by the clock (two days a visit, 12 to 72 hours apart: the product owner's choice), never with a countdown or a "last chance", everything it sells coming round again.

### 4.8 Pets (G)

- **R30 (Must) Pet trips**: your pet (Sunrise's pets) goes travelling with supplies; it comes back with postcards,
  souvenirs, special seeds (travel crops) and decorations; travel together with a friend's pet; swap spare postcards
  with friends. (Its numbers in stage 6.)

### 4.9 Events, decorations (items 5, K)

- **R31 (Must) Events** (5): events for a set time (seasonal farming, holidays, a shop to run): event crops, event
  tokens to exchange, an event pass with a free side (needs play on at most half the event's days) and a premium side
  (gems; nothing with a chance); when an event ends its tokens turn into farm gold or decorations and the pass's
  rewards earned stay to claim; golden beans keep. (Its numbers in stage 7.)
- **R32 (Must) Decorating your farm** (K): farmhouse, fences, signs, paths, doghouse, flowerpots, warehouse, scenery
  for the farm screen, pet outfits, frames: from the Shop (farm gold (an open-ended gold sink) or gems), events,
  achievements and trips; shown in 2D and, where they're island things, in 3D.

### 4.10 Always

- **R33 (Must) Safe, fair, purchase-ready**: every action through the server's checked functions (who you are, one
  lock per person, request ids so a resent action happens once and gets the same answer, at most 5 calls a second,
  daily limits); luck rolled by the server when it happens; nothing hidden (when problems come, luck) readable from the
  page; the money rules (R5); one ledger for the farm's money (each change with its reason; never changed); daily
  limits on every friend action; anything of value passed between people (picks, catches, invite rewards) only
  between real friends (friends for a day, both farms played on a day: the product owner, 22 December 2026; planned as 7 days and 5); picking
  and tricks limited per plant, not per day (the product owner: each friend once a crop, a crop picked 3 times at most);
  no device fingerprints (data minimisation: ICO standard 8).
- **R34 (Must) What it means for children, shown**: the table in section 7, each item with its limits and why it's in
  the child's best interests (Australia's Children's Online Privacy Code, from 10 December 2027).
- **Always Must**: islands, Build, visits, the Sunrise Shop, quests and every map as before; old saved islands open;
  within the budgets (PERFORMANCE.md); phones.

## 5. Who depends on it

Searched in the code (22 December 2026). Core requests: none (the farm is a World feature; the screen takes what it
needs from the feature).

| Who | Uses | Must change? |
|---|---|---|
| `features/garden` (stage 1) | update 37's calls, the garden hotbar, walk-up play, the seed shop, the basket, the ring | yes: becomes the farm (stage 1's play removed) |
| `features/build` (`index.js`, `build.js`) | `game.ask("garden")`: `hotbar`, `holdSlot`, `plantsAt`; `BEDS` (no moving or deleting a bed with plants) | yes: the hotbar is props again; `plantsAt`'s rules go (plants are by plot); the farm field can be moved, not deleted or copied |
| `features/coins` | the Seeds tab (`fillSeedShop`, `available`) | yes: the tab goes (the farm has its own Shop; the task review) |
| `js/online/server.js` | update 37's garden calls | yes: the farm's calls |
| `tests/pages/fake.js` | `FAKE_GARDEN` | yes: the pretend farm |
| `supabase/setup.sql` | update 37 appended | yes: update 38 appended; its drops |
| tests steps61, 62, 69, 83, 84, 85; `tests/node/garden.mjs`; `tests/sql/garden.mjs`; `tests/node/world-screen.json` | the garden's buttons, hotbar, tray, Seeds tab | yes |
| `css/world.css`, `hello.html` | the garden hotbar's styles; the import map; the version | yes |
| `land/garden.js` (the example garden), `land/lantern-farm.js` (Lantern Cove's beds) | raised beds without the mark | no |
| The farm's pictures (stage 2c): `farm.js` (the field, the seed picker), `panels.js` (the Shop's and warehouse's crops), `tests/node/garden.mjs`, steps83 | `farm_sprites.json`'s `cells` and `cols` (2c adds the camera, each cell's metres and foot point, and the field's picture) | the field yes; the Shop and warehouse no (their pictures turn to the new angle) |
| Sunrise's friends (stage 3): `friendships` (in the realtime publication; read by `my_friends`, server.js, fake.js), `blocks`, `restrictions`, update 33's `worlds.visitors` | update 39 adds `friendships.accepted_at` (a trigger sets it) and reads the rest through `are_friends`, `is_blocked_between`, `is_restricted`; update 40 reads them the same way (no trigger: tricks aren't a setting) | no: the new column and trigger are the server's; nothing of Sunrise's friend code changes (the realtime messages carry one more field); unfriending and blocking still work as the person (tested) |
| `world.js` (the Dashboard) | stage 3c adds a Farm card after My World's, opening `features/garden/outside.js` on a tap (its own services: `Server`, `iconElement`, `askYesNo`, `friendlyError`, `openReport`, the assets' address) | yes: one card; nothing of World loads with it |
| World's services (`world.js`'s app object) | stage 3b passes Sunrise's Report window (`openReport`) as it passes `askYesNo` | yes: one more service; the farm's log and friends reach Report and Block through the farm's context |

## 6. Acceptance

Each stage's tasks say exactly how; for every Must:

- **The numbers** (every figure here): `node tools/farm-economy.mjs --check` in `npm run check` (995 checks over the
  whole game, stages 2a, 2b and 3, and three years of once a day); Node checks that `grow.js` and update 38's rows copy
  the model.
- **The server** (every function): a real-Postgres test (PGlite) running update 37 then 38: the rules, wrong inputs,
  a resent request answered once, the rate and daily limits, money never below zero, the ledger's sum equal to the
  wallet, hidden rolls not readable.
- **The screen**: a browser test at home (computer), phones upright and sideways, keys and screen-reader labels, the
  live region; for friends (stage 3) one page with the pretend server playing both friends (steps86: the two-window
  pages' pretend server has no farm), and the product owner's own try with a friend as the real two-people check.
- **The 3D mirror** (stage 2b): the plants on the right plot by stage; Build's rules for the field; the triangles and
  draw calls within the Low budget.
- **Friends** (stage 3, R21 to R25, R33): the model's stage 3 checks; a real-Postgres test of update 39 as two people
  (friends, not friends, blocked, restricted; each limit at its edge; the real-friends rule; the dog's
  chance with a fixed roll; a pick never below the owner's 70%; nothing hidden readable by a friend: problems not yet
  come, the wallet, the warehouse; two people acting on one farm: one after the other (PGlite is one connection), the lock
  order read through in the stage review); a browser test on one page (steps86: one visits the other: helps, picks,
  tricks, thanks, both logs) and the farm from the Dashboard (3c). The SQL test runs twice: as the updates come, and with
  39 and 40 straight after 38 (every stage 2 and 3a check against 40's versions of the functions).
- **The slanted field** (stage 2c, R1a): a Node check that the camera in the JSON and `spotOf` put every plot inside the
  field's picture where the render measured it, and the pictures' sizes; browser tests that `elementFromPoint` at every
  plot's soil middle is that plot (an empty field, and the tallest crop on every plot, at a phone's size); front plants
  over back ones; the focus outline shown on a back plot behind a tall crop; a tap acting on lift, a drag along a row
  taking only that row, digging asking first; the line under the field naming the plot you're on (not a live region)
  and what's next with none; a phone upright (every plot at least 50 × 34 px, 24 px circles round their middles apart:
  WCAG 2.5.8; every other button 44 px; nothing wider than the screen), sideways (the whole field and the line on screen
  without scrolling), dark mode, and the picture failing to load (plain soil diamonds).

## 7. Children (the product owner's choices, with what each means)

| Item | What it means for a child | The limits kept (in the child's best interests) |
|---|---|---|
| 1. A special coin (gems) | Later, real money: a child could want to spend | No real money now; later off until a parent turns it on, with a monthly limit and dollar prices; nothing with a chance for gems |
| 2. Weeds and bugs on friends' farms | Can feel mean, or be used to pick on someone; now rewarded (stage 5c2), so a pull to trick often | Real friends only (the product owner: a game feature, not a setting); at most 3 a crop; nothing lost at harvest: a trick not pulled within a quarter of the crop's time slows it to half speed (at most ¾ of its time in all), and it can always be pulled (a reward either way); the rewards by the crop's own worth, together less than the trick costs (trading tricks always costs gold); no countdown, no notification, no "hurry" words; the log shows who, with Block and Report; blocked people can't visit |
| 3. Guard dogs that catch friends | Losing a little gold to a friend's dog can upset | A tenth of the pick's worth; the catch shown kindly; dogs never sold for gems |
| 4. Rewards for inviting friends | Pressure to bring friends in (UK Children's Code, standard 13) | Sunrise friends only; small; once they've played on 3 days and you're real friends; at most 5, 20 waiting; listed below your farm friends with no count; the inviter never sees the friend's progress; no reminders; nothing for bringing someone back |
| 5. Events with deadlines | Fear of missing out | Free side needs play on at most half the days; tokens and earned rewards don't vanish when it ends; no notifications |
| 6. Crops lost to poor care, and picked | Loss when away | Care: 5% a problem, at most 25%; picking: as soon as ripe (the product owner), every plant (stage P: the product owner's "no exception"), the owner keeps at least 70%, the picker gets only what the owner loses; crops growing when stage P came keep the old rule till harvested; guard berries stop it; nothing saved up lost within a week |
| 7. Mosquitoes on friends' animals (stage 5c3) | Can feel mean; slows an animal you care for | As row 2: real friends only; one cloud per animal between its collects, whoever sends it; not waved off within a quarter of its goods time, it eats and lays at half pace (nothing lost) for at most ¾ of it, and it can always be waved off (a reward either way); friends can wave it off; the animal never looks sad; the log shows who, with Block and Report |
| 8. Brushing and feeding friends' animals (stage 5c) | A pull to help, or to ask for help | Real friends only; never taken from the owner; nothing asks you to come back or to help ("brush again tomorrow" never said); shares never expire; Feed all asks first |
| 9. Guard berries (stage P) | A pull to come back when a guard ends, or to watch for a friend's | Grown for farm gold, never gems or money; friends see only "Guarded", never when it ends; the owner sees the end on their own clock, with no countdown, no colour change and no notification; never sold, so never a way to make gold |
| 10. Messages and gifts from Sunrise (stage A) | An official voice can push, or be faked; a private line from an adult to one player | Sunrise's admin only (by account id; test1 never); plain words, no links, no picture or sound, never asks for details ("Sunrise never asks for your password." under every one); shown when the player is free, never mid-game or mid-call, once each, waiting 7 days; no hurry or come-back words (said beside the box); at most 5 to everyone a day; every message and gift kept in the admin's record a year; gifts only add (nothing taken, no level lowered, no clock moved on a player's farm) |
| 11. Pet trips (stage 6a1; souvenirs stage 6b1; travel crops 6b2; swaps 6c1; travel food 6t; trips together 6c2) | A pull to come back when the pet's due home; missing your pet while it's away; wanting the next souvenir or seeds; a friend waiting on your answer to a swap; the merchant holding the key to trips (its seed, one a visit) | Home by itself at its back time, however late you come, nothing lost; its words only ("back tomorrow about 7:00 am"), no countdown, no notification; what it finds is steady (a postcard every 10 hours away; before 6t never a repeat till all are found, then a place's souvenirs in a fixed order, about one a week of once-a-day trips, then seed packets, each place's in turn), never by chance whether something comes, never for gems or money; a set's gems fixed; before 6t snacks a small share of a day's farm; the shelf never counts down what's left; swaps (6c1) with real friends only, one for one, no daily cap (your spares are the limit), nothing bought; an offer simply lapses after 3 days (no countdown, no notification, a lapse says nothing), a no says only "kept their cards this time" and that pair can't be offered again; offers can be turned off from one friend, who isn't told; travel food (6t, update 68): no snacks; a trip takes travel berries (a berry for each 2 hours away) from the merchant's seed (one a visit, a missed visit's waits for the next: never a rush; nothing bought with money); each trip one random open place and everything from it (the product owner's rule: the steady finds above became chance in which postcard, a copy a spare for swapping; a find still every 10 hours); gold back steady by hours; a rare seed by chance, its chance said beside the length ("About 1 in 5 day trips…"), rolled at Go, never bought, at most 200 hours without one; nothing by mail, everything at home listed once; trips together (6c2, update 71): an invite only to a real friend, one a trip; joining free and only in the first part of a trip (no rush: it simply passes, a Not this time says nothing to the inviter); the inviter's 1.5 × and the joiner's half kept small (what travelling together adds at most 1.5% of a farm's gold, the model's); a postcard of both, every one kept, never counted toward a set, no gems |
| 12. Achievements (stage 7a) | A pull to keep going for the next star, or to grind | Counted for life, never streaks or days played; nothing lost by being away and no time limits; nothing a one-minute crop pumps (harvests count only crops of half an hour or more: the numbers model's check that the grinder reaches no star sooner than 0.6 × once a day); never picking or tricks; every one shown with its progress; nothing bought; no trophy needs friends (the 20 without them give 60 stars, the gold trophy 48) |
| 13. Decorating your field (stage 7b) | A pull to spend, or to show off to friends | Farm gold only (never gems or money); bought once and kept for good; tried before bought; nothing timed or by chance; no words a player writes; land first (the numbers model's buyer, the tiers' days checked) |

## The numbers

Worked out, not guessed, by the numbers model `tools/farm-economy.mjs` (a planning tool: it plays a year for 12 kinds
of player, from every hour to weekends only, with visits up to 1½ hours early or late and days missed, and three years
of once a day; `--stage 2` plays stage 2a, `--stage 2.5` stage 2b). Its 995 checks pass (22 December 2026). The
server's rows and the page's sums copy its tables.

**Grade 1's crops** (stages 2a and 2b; profit is a crop's sales less its seed):

| Crop | Stage | Level | Grows | Label | Fruit | Seed | Sells (each) | Profit | XP |
|---|---|---|---|---|---|---|---|---|---|
| Radish | 2a | 1 | 1 min | back in a minute | 2 | free | 6 | 12 | 0.05 |
| Potato | 2a (new model) | 1 | 21 h | once a day | 20 | 1,600 | 800 | 14,400 | 72 |
| Cress | 2b (new) | 2 | 2 min | back in 2 minutes | 3 | 2 | 7 | 19 | 0.1 |
| Carrot | 2a | 2 | 52 min | back in an hour | 8 | 66 | 83 | 598 | 3 |
| Sunflowers | 2a (new) | 3 | 1.8 days | every other day | 24 | 3,100 | 1,300 | 28,100 | 144 |
| Spring onions | 2b (new) | 3 | 5 min | back in 5 minutes | 4 | 6 | 14 | 50 | 0.25 |
| Cabbage | 2a | 4 | 2.6 days | a few days away | 28 | 4,800 | 1,700 | 42,800 | 216 |
| Lettuce | 2a | 4 | 10 min | back in 10 minutes | 5 | 11 | 22 | 99 | 0.5 |
| Pumpkin | 2a (new) | 5 | 6.3 days | once a week | 36 | 9,400 | 2,600 | 84,200 | 504 |
| Tomato | 2a | 5 | 10.5 h | overnight | 16 | 800 | 500 | 7,200 | 36 |
| Strawberries | 2b (new) | 6 | 7.5 h | morning to after school | 14 | 560 | 400 | 5,040 | 25.5 |
| Tulips | 2a | 7 | 1.8 h | back in a couple of hours | 10 | 130 | 130 | 1,170 | 6 |

The other 54 (grades 2 to 7, levels 11 to 100) are in the model, a batch with each later stage (stage 4: grades 2 and
3; stage 5: grade 4; stage 6: grade 5; stage 7: grades 6 and 7).

**Land**: the 7th to the 24th plots at levels 3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23, 25, 28, 31, 34, 37, 40, 44 for
14,000, 36,000, 58,000, 79,000, 100,000, 120,000, 140,000, 170,000, 190,000, 210,000, 230,000, 250,000, 270,000,
300,000, 320,000, 340,000, 360,000, 380,000. Tiers a plot: 750,000; 1,800,000; 3,300,000; 4,100,000 + 1 golden bean;
6,500,000 + 2.

**Levels**: XP from level L to L+1 = 12 × L^2.2 (rounded to two digits): 5,047 in all to level 10, 50,147 to 20,
482,547 to 40, 9.3 million to 100.

**What each way of playing gets** (the whole game; farm gold a day in weeks 5 to 8 → weeks 27 to 52; "5 friends":
friends who visit, tend and pick):

| Player | Gold a day | Level in a year | Level 20 on day | Care lost | Picked | Gems by day 60 | Sunrise coins a day | Gold held (days of income: day 56, 91, 364) |
|---|---|---|---|---|---|---|---|---|
| Every hour (7 to 21, uses its fertiliser) | 616k → 2.8M | 53 | 38 | 0.1% | 0 | 385 | 25 → 43 | 11, 35, 155 |
| Twice a day | 463k → 2.3M | 51 | 42 | 1.8% | 0 | 370 | 24 → 42 | 7, 32, 135 |
| Once a day | 415k → 2.1M | 51 | 43 | 10% | 0 | 370 | 24 → 42 | 5, 29, 128 |
| Once a day, missing 1 day in 5 (5 friends) | 287k → 1.5M | 47 | 50 | 2.5% | 5.4% | 340 | 24 → 40 | 1, 24, 181 |
| Every other day (5 friends) | 403k → 2.2M | 51 | 45 | 2.6% | 0 | 355 | 23 → 42 | 4, 30, 124 |
| Every third day | 311k → 2.0M | 50 | 49 | 9.8% | 0 | 355 | 23 → 41 | 1, 24, 115 |
| Weekends only | 213k → 1.3M | 46 | 62 | 0.2% | 0 | 285 | 13 → 39 | 20, 16, 106 |
| An hour of radishes a day, then a daily crop | 423k → 2.2M | 51 | 42 | 9.8% | 0 | 370 | 25 → 42 | 6, 30, 135 |
| Once a day, tricks allowed (5 friends) | 453k → 2.3M | 51 | 43 | 3.1% | 0 | 370 | 24 → 42 | 7, 31, 133 |

**The checks** (the model fails `npm run check` if one breaks): every hour ≤ 1.3 × twice a day (1.35 with land tiers);
once a day ≥ 0.85 × twice; missing 1 day in 5 ≥ 0.7 × once (0.6 with tiers: they're bought later); every other day ≥
0.8 ×; every third day ≥ 0.7 ×; weekends only between 0.5 × (from its fourth weekend: weeks 5 to 13 taken together, then each window; the product
owner, 23 December 2026: one plot bought on a Saturday or a Sunday swung a single window between 0.43 and 0.51) and 1.1 ×; a 2-hour first day at
most 1.1 × later; an hour of radishes a day at most 1.3 × once a day and level 20 no sooner than 0.6 × its time; nobody
runs out of farm gold; every hour loses at most 0.5% to care, twice a day at most 3%, once a day at most 12%, never
tending at most half, allowing tricks at most 5% more; picking loses nothing when back by the label, at most 15%
missing 1 day in 5; level pace (5 by day 2, 10 between days 5 and 14, 20 between 25 and 60, 40 between 120 and 300, at
most 60 in a year; 69 after day 600 and 82 after day 900); all 24 plots in a year; each plot paid back within 30 days;
each tier dearer than the last and paid back within a year; gold held at most 45 days of income in weeks 5 to 13 (with
tiers); three years of once a day put Blue crystal soil on every plot (golden beans by play); gems (the premium pass by
day 60 once a day, half of it every third day; at most 3,000 a year; no gem item with a chance); Sunrise coins (at
most 60 a day; about 20 in week 1; every third day ≥ 0.9 × and weekends ≥ 0.8 × once a day's); every crop the best
for its label within its grade (within 15%), its seed at most 12% of its crop, its stage its grade's.

**Farm gold piles up once the farm is big** (held: about a month of income by week 13, four months by a year): it's a
score past the early game, like QQ Classic Farm's. Its sinks come stage by stage, each priced by the model: plots
(2a), land tiers (stage 4: the big one), guard dogs and dog food (3), animals, feed and buildings (5), decorations
(7: open-ended); stage 7 adds the check "gold held at most 60 days of income all year".

## Design

### Context

Stage 1 (committed 3d3ca42): `features/garden` (`grow.js` growth sums, `draw.js` instanced plants with grow and
wiggle animations and a target ring, `index.js` the garden hotbar, walk-up planting, the seed shop and basket), update
37 (`garden_*` tables and checked functions; run on Supabase with the product owner's test garden). Sunrise: coins
(`coin_ledger`, update 31's `coins:` lock, quests, the Shop), friends, Family view (update 23), pets
(`features/pets`), islands (up to 5 a person; the first is home), `quest_zone()` (Australia/Sydney: the quests' day),
`shown.pause(on)` (World's drawing paused under a window).

### The contract: stage 2 (2a and 2b; each later stage writes its own before its tasks)

**The server: update 38** (`supabase/updates/update-38-farm.sql`; replaces update 37's garden: its tables and
functions dropped (stage 1 never shipped; the product owner's test garden goes)). Every table has RLS on and no direct
writes; the functions below are `security definer` with `search_path` set and `execute` for `authenticated` only.

| Table | What | Read directly by |
|---|---|---|
| `farm_crops` | the crops (id, name, level, rhythm, grow and regrow seconds, crops, fruit, sell, seed, XP (2 decimals), stage, sort): the model's rows | everyone |
| `farm_levels` | each level: XP to the next, its level-up gold and gems, the daily task's gold and XP, the exchange's room a day: the model's rows (so SQL never redoes the model's rounding) | everyone |
| `farm_land` | the 7th to 24th plots: level, price | everyone |
| `farm_main_tasks` | the main tasks in order: what, how many, rewards | everyone |
| `farm_farms` | one per person: level, total XP (2 decimals), plots bought, the exchange's room and its time, made at; **its row is the person's lock**: every write takes the person's pace row, then this row, then the rest (the exchange then takes update 31's `coins:` lock): always in that order | the owner |
| `farm_plots` | (owner, plot 0 to 23), a row for each plot bought (crop null when empty; later its tier and farmland): crop, which crop of the plant, this crop's start, fertiliser's skip (seconds) and stages fed, problems (when each comes, as a share of the growing; its kind) and which are fixed | **nobody** (only through `farm_get`: problems not yet come stay hidden) |
| `farm_items` | (owner, item): the seed bag (`seed.veg.potato`), produce (`veg.potato`), `fertiliser` | the owner |
| `farm_wallet` | (owner, money): the balance (bigint, never below zero): `gold`, `gems` (earned; bought gems later a money of their own), later `beans`, `acorns`, event tokens | the owner |
| `farm_ledger` | every change: owner, money, change (bigint), reason, request, time; insert-only; kept 90 days (the wallet is the balance) | the owner |
| `farm_counts` | (owner, day, what): the day's harvested, planted (less those dug back, from the day they were planted), sold, tended (daily tasks; kept 8 days) | the owner |
| `farm_totals` | (owner, what): lifetime counts for the main tasks: planted, harvested, sold, tended, bought, exchanged, fed, and one row a crop grown (`kind:veg.potato`) | the owner |
| `farm_claims` | once-only things: the day's gifts, daily tasks, main tasks | the owner |
| `farm_requests` | (owner, request): the answer sent, so a resent request gets the same answer; kept a day | nobody |
| `farm_pace` | calls a second | nobody |

| Function | What |
|---|---|
| `farm_now()` | the server's time: **the only clock** the farm's functions read (and `farm_day()`, the farm's day as a date, from it), so the tests can move it |
| `farm_get()` | your farm, brought up to date (made the first time: 6 plots, 6,000 gold, starter seeds): level, XP, wallet, items, plots (stage, ripe time, the problems that have come), the room, the gifts and daily tasks waiting (7 days) with their progress, the main task |
| `farm_act(plots, what, crop, request)` | on up to 24 of your plots (each once): `plant` (from the seed bag), `tend`, `harvest` (produce into the warehouse, the care loss, XP), `dig` (the seed back before it sprouts), `feed` (ordinary fertiliser); does what it can and says which plots it skipped and why (e.g. not ripe yet by the server's clock); level ups and their rewards |
| `farm_buy(crop, n, request)` | seeds open at your level, for farm gold |
| `farm_sell(items, request)` | produce for farm gold |
| `farm_buy_plot(request)` | the next plot: its level and price |
| `farm_exchange(n, request)` | n Sunrise coins for n × 1,000 farm gold, within the room (update 31's lock and `coin_ledger`) |
| `farm_claim(what, request)` | `gift:<day>` and `task:<day>:<n>` (the day as a date, `2026-12-22`; within the last 7 days; a task done by what you've done since its day began), `main` (the main task done, by the lifetime totals) |
| (reading) | the four public tables (crops, levels, land, main tasks) read once when the farm opens (`farmRows`); `grow.js` holds no tables, only the rules' numbers |

**The page**: `features/garden/` becomes the farm (the feature keeps its name: Build and coins ask for `"garden"`):

| File | What |
|---|---|
| `grow.js` | the farm's sums (plain data, no page; Node-tested): stages, ripe time, problems come, the care loss, fertiliser, levels, the room, the gifts and tasks waiting; its numbers **copied** from the model (layer rules forbid importing `tools/`) with a Node check that they match the model and update 38's rows |
| `index.js` | the feature: the one farm state (from `farm_get` and every call's answer), the Garden button, the screen's context, the 3D mirror (2b), `isFarmBed` (a pure check of an island thing's `ref`) |
| `farm.js` | the farm screen: the window, the field (a grid), tapping, tools (tap then tap, or drag), Tend all and Harvest all, keys, the live region. **Takes a context** (the server's farm calls, the farm state, saying things, icons), never World's `game`, so stage 3 can open it from Sunrise's main menu |
| `panels.js` | the warehouse, the Shop (seeds, plots), the exchange, tasks, the day's gift, level ups (the same context) |
| `draw.js` | the 3D plants (stage 1's, kept for 2b) |

`js/online/server.js` gets `farmGet`, `farmAct`, `farmBuy`, `farmSell`, `farmBuyPlot`, `farmExchange`, `farmClaim`,
`farmNow` (update 37's garden calls go); `tests/pages/fake.js` (a classic script) a pretend farm using `grow.js`'s
sums through a dynamic `import()`.

**The pictures**: a sprite sheet (`assets/world/sunrise/farm_sprites.png` and `.json`), rendered by
`tools/blender/farm_sprites.py` from the crops' own 3D models: the seed mound, the sprout and the ripe model (young and
growing are the ripe picture drawn smaller), so 2D and 3D always match.

**The 3D field** (2b; the product owner's choices after the task review): one island thing, `garden.farm_field` (a new
model: four farm beds in the raised bed's timber look, each 2 plots across and 3 deep, plots about 0.8 m, walkable
0.8 m paths between: 4.32 × 5.92 m as built), marked `ref: "f"`; placed whole by the cottage on level land the first time,
trees, rocks and flowers in its way moving aside (as ⋮ → Add the example garden); none anywhere: the farm window says
to make room in Build; unbought plots under straw; put back if it's gone. Build moves and turns it (the plants follow:
they're by plot), and won't delete or copy it. Stage 1's unmarked raised beds stay ordinary island things. Visitors see
the field (its plants from stage 3).

### The contract: stage 3 (friends: R21 to R25, R33; written 22 December 2026, before its tasks)

What Sunrise has (searched): `friendships` (requester, addressee, `pending` or `accepted`, sent at; **no date it was
accepted**), `blocks`, `are_friends(a, b)`, `is_blocked_between(a, b)`, `is_restricted(p)` (after 5 reports); World's
visits (update 33: `can_visit_world`, friends or nobody, blocks; a visitor's World is `session: "visiting"` on
`myLand`, `game.world.owner` the friend); no read of anyone's farm but your own (every farm function is `auth.uid()`'s).
Every friend action below asks `are_friends(me, them) and not is_blocked_between(me, them) and not is_restricted(me)`
on the server, each time, and that their farm is open to friends: their home island (their first) isn't set to "Nobody
can visit" (update 33's `worlds.visitors`; the design review's M3, the industry review's F5).

**In three parts**, each whole and tested before the next (the product owner tries each):
- **3a: friends' farms**: the Friends place in the farm window (your Sunrise friends who have a farm: their level, and
  a sign if something of theirs needs tending or can be picked by you); opening a friend's farm in the same window
  (visiting: their field as they see it, minus what's hidden: problems not yet come, their wallet, their warehouse);
  **helping** (tending their crops' weeds, bugs and dry patches: you get the tending XP, within the day's limit; their
  crop keeps its fruit); **the log** (who visited, helped, and later picked, tricked, was caught: kept 7 days) and a
  **Thank you** for each friend's help (once a day each; for help, not for a bare visit: a thanks is never a poke); on a
  friend's home island in World (`session: "visiting"`, the island their farm's field is on), their field shows their
  plants (read without logging a visit: opening their farm's window is the visit) and the Garden button opens their
  farm; the 3D always draws the island owner's farm, never yours on their field. 3a also starts the counts 3b's "real
  friends" rule needs (`friendships.accepted_at`, the days played), so they've been counting by the time 3b comes.
- **3b: picking, tricks, guard dogs** (R21, R22, R23, R33): **picking** a ripe crop's tenth (at
  least 1) once per friend per plot per crop, as soon as it's ripe (the product owner; planned: past its label's time
  and a quarter), the owner always
  keeping 70%; only between **real friends** (friends for a day: `friendships.accepted_at`, new, its old rows given
  their sent date; and both farms played on a day: `farm_totals` `days`, new; the product owner, 22 December 2026:
  "make it 1 day friends and 1 day played", planned as 7 days and 5); each friend once a crop, a crop picked 3
  times at most (per plant, not per day: the product owner; planned 40 picks a day and 12 from one farm); **tricks** (a weed or bug on a growing crop) between
  real friends (not a setting: the product owner: "a game feature no one can turn off"), a weed and a bug once each a
  crop from each friend (`farm_tricked` keyed by its kind too), at most 3 a crop, no XP (per plant, not per day); (no rest switch: R22a removed; no cap on the day's picked worth:
  the product owner);
  **guard dogs** (one guarding at a time; a fed dog catches a picker 10%, 30% or 50% of the time: the pick stays, the
  picker gives the owner a tenth of its worth in farm gold, said kindly; the first dog from main task 21 ("Have 15
  plots"), the others 150,000 and 600,000 farm gold, never gems; food: a day's guarding a tenth of an hour of a plot's
  profit, bought ahead up to 28 days: the industry review's F20).
- **3c: inviting, a welcome back, the farm from the main menu** (R24, R2): **Invite** beside a friend without a farm
  (once each; at most 5 rewards: a reward once they've played on 3 days: 2 fertiliser and 10 gems; nothing asks you to
  invite, nothing for bringing someone back); the invited friend sees who invited them when they open the farm; **a
  welcome back** (away 14 days or more: 6 of the newest once-a-day seed and 1 fertiliser, once a month); **the farm from
  Sunrise's main menu**: a Farm card on the Dashboard (beside My World's) opens the same window outside World (its
  context without World's `game`: no 3D, nothing paused).

**The server: update 39** (`supabase/updates/update-39-farm-friends.sql`; after 38; also in `setup.sql`), the same
rules as 38 (RLS on, no direct writes, `security definer`, `search_path` set, `execute` for `authenticated` only, the
locks always in one order: your pace row (`farm_pace_check`), then **both** farm rows in one `select … order by owner for
update` whenever a call reads a friend's farm to decide or writes any of its rows, then the plot rows: two friends
acting on each other's farms at once never deadlock (the design review's M1)):

| Table | What | Read directly by |
|---|---|---|
| `friendships.accepted_at` (a new column) | when the request was accepted (a trigger sets it; old rows: their sent date) | as `friendships` |
| `farm_log` | (owner, at, who, what (`visit`, `help`, `pick`, `trick`, `caught`, `thanks`), plot, crop, n): kept 7 days | nobody (the owner through `farm_log_read()`) |
| `farm_friend_day` | (owner, friend, day, what, n): the day's counts per friend (helping XP, picks, tricks, visits, thanks) for the limits; kept 8 days | nobody |
| `farm_picks` | (owner, plot, started, friend, n): who picked which crop (once each), keyed by the crop's start (`cycle` goes back to 0 at each planting: the design review's B1); cleared when the plot is harvested or dug | nobody |
| `farm_settings` | (owner): the dog guarding, its food until (picking and tricks aren't settings: the product owner) | nobody (the owner through `farm_json`) |
| `farm_dogs` | (owner, dog): the dogs you have (1, 2, 3) | the owner |
| `farm_invites` | (inviter, invitee, at, rewarded at): once per pair; kept forever (the product owner, 22 December 2026: "keep them forever") | nobody (through `farm_invitable`) |
| `farm_farms.played_day`, `farm_totals` `days` (3a) | the days you've played your farm (lifetime: "played on a day"): a day with something done on your own farm (planting, tending, harvesting, feeding, buying, selling, exchanging); opening it, or World drawing it, isn't (the design review's m2) | as `farm_totals` |

| Function | Part | What |
|---|---|---|
| `farm_friends()` | 3a | your friends who have a farm open to friends (and, 3c, who don't, to invite): name, level, signs (needs help; 3b: something you can pick), those needing help first; **not** when they last played (nobody's activity shown: the industry review's F7) |
| `farm_invitable()` | 3c | your friends without a farm (not blocked; none while restricted), each with whether you've invited them (a call of its own: `farm_friends` keeps its shape) |
| `farm_visit(friend)` | 3a | their farm as a friend sees it: level, plots (stage, ripe time, the problems that have come; 3b: whether you can pick it, when), their home island's id (where World draws it), 3b: whether a dog guards now (not until when) (not their wallet, warehouse, tasks or ledger); a `visit` in their log once a day (the day's key decides) |
| `farm_look(friend)` | 3a | the same, nothing logged: what World draws on their home island while you walk there |
| `farm_help(friend, plots, request)` | 3a | fixes the problems that have come on those plots; your tending XP (1 a problem, at most 30 a day from friends' farms); a `help` in their log |
| `farm_log_read()` | 3a | your log (7 days): who, what, when |
| `farm_thank(friend, request)` | 3a | a `thanks` in their log, for help in the last 7 days, once a day for each friend; no reward, no count |
| `farm_pick(friend, plots, request)` | 3b | the rules above; the produce into your warehouse; the dog's chance (rolled by the server); the owner's log |
| `farm_trick(friend, plot, kind, request)` | 3b | a weed or bug on a growing crop where allowed; the owner's log |
| `farm_set(what, value, request)` | 3b | the dog guarding (or none): the only setting (picking and tricks aren't settings: the product owner) |
| `farm_dog(what, n, request)` | 3b | buy a dog (farm gold) or its food (days) |
| `farm_invite(friend, request)` | 3c | an invite (once per pair; at most 20 waiting); the reward settled only in the inviter's own `farm_get`, once the friend has played on 3 days and you're real friends (at most 5) |
| `farm_get()` | 3c | also: who invited you, and the welcome back (with `farm_claim('welcome')`) |

**The page**: the window keeps the friend's farm it shows (`farm.js`'s `seeing`, read through the context's calls, so
3c's Dashboard window has it too) and `index.js` keeps the one its 3D draws on their island (`friend`, from
`farm_look`; the window's answers for that friend passed on to it); `farm.js`
draws a friend's field the same way (their plots, your actions: Help (tend), Pick, Trick, as the tools; no Shop,
warehouse or Sunrise coins), its top bar saying whose farm it is with a Back to your farm; `panels.js` gains the
Friends place, the log (with Thank you) and the settings (tricks, rest, dog); in World, on a friend's home island (the
one with their field: `farm_look`'s home id), the garden feature reads `farm_look(owner)` to draw their field's plants
(3a: nothing logged; read again every 2 minutes; the 3D draws only the island owner's farm); the Dashboard's Farm card (3c) opens the window
with a context made from Sunrise's own calls. `grow.js` gains the friend rules' sums (pickable at, a pick's share, the
limits) with Node checks that they match the model and update 39.

**The numbers model** gains stage 3's numbers and checks: helping XP and its daily limit, the pick caps (40 a day, 12
from one farm), the dog food price (a tenth of an hour of a plot's profit a day), the invite reward, the welcome back,
main task 21; the existing checks (once a day loses nothing to picking; missing 1 day in 5 loses at most 15%; allowing
tricks costs at most 5% more care) still pass with the caps.

**For the product owner to confirm** (defaults chosen, so the work can go on): the Farm card on the Dashboard (not a
new menu button; no counts or badges on it: the design review's m13, the industry review's F18); an invite shows to the
friend only inside the farm (no message or notification, as R24 asks for no pressure); existing friendships count from
the day the request was sent.

**The stage 3 plan's reviews (22 December 2026)**: a design review (1 Blocker, 5 Major, 15 Minor, 11 Nits) and an
industry review (6 Major, 8 Minor, 6 Nits). Taken in:
- **In 3a (done)**: a closed island closes the farm (M3, F5); the lock order (M1, F13); a played day is something done
  on your own farm (m2, F9: "played", the contract's word, is the rule); thanks only for help (m7, F19: no reward, no
  count); World's 3D reads without logging and draws only the island owner's farm, on their home island only (m10);
  the log read only through `farm_log_read` (nit 2); a visit once a day by its key (nit 3); the refusals in
  server.js's own words (nit 5); `accepted_at` and the days count in 3a (nit 7); no last played day (F7, m15); helping
  counts as `help`, not your own tasks' `tend` (nit 10); helping XP in the numbers model (a pool of 30 a day of its
  own: level 20 two days sooner at the limit every day; checked). PGlite is one connection (m12): the two-people
  orderings run one after another, the lock order is read through in the stage review, and the product owner's own try
  is the real two-people check.
- **For 3b, written into its plan now**: picks keyed by the crop's start (B1); **changes to update 38** listed in 3b's
  tasks (M2): `farm_act`'s harvest takes off what was picked and clears the picks, tricks added at the end of
  `problems`/`kinds` (never sorted in: `fixed` is by position), `farm_claim('main')` for the dog of main task 21,
  `farm_json` shows the owner what was picked; **one pick sum** (M5): base = the fruit after care, a pick = max(1,
  floor(base ÷ 10)), allowed while base − picked − pick ≥ ceil(0.7 × base), the same in SQL, `grow.js` and the model
  (checked by Node); `pickableAt` = max(label + 1 hour, 1.25 × label), from each crop's own start, fertiliser not
  moving it (m1); **pickers' gains in the model** (M4, F3): a picking player, picks at the caps, checked to add at most
  10% of a once-a-day child's income, and the 1.3 × twice a day check kept with it; tricks: "all friends" means real
  friends, a friend's permission cleared when the friendship ends (m4, F6, F11), removing a trick earns no XP for anyone
  (m5, F4), tricks only in a crop's first half (m6); the dog: a caught pick counts toward the caps and once-per-crop,
  the fine at most what the picker holds (never below zero), a friend sees only "a dog guards now" (m8, F15); each log
  entry and friend row gets "No more tricks from them", Block and Report (F6); the visited-island draw calls (m11: up
  to 8 people on an island with every crop kind planted: measured, the crops' soil merged if it's over Low's 150);
  §5 and decision 0011 updated (m14); `farm_requests` keeps its answer by request id only (F14: a reused id returns the
  first call's answer; only a crafted page can do it, to itself: kept).
- **For 3c**: invite rewards under the real-friends rule or paid at acceptance (m3, F8: never show the inviter the
  friend's progress); settled only in the inviter's own calls; invites added to R5's gem sources; the Dashboard card's
  module named and checked by the layer check (m13).

**The product owner's answers** (22 December 2026, to the reviews' points that change the game's design):
1. **Picking stays on** for every real friend, as planned (F1: a "who can pick" setting not wanted).
2. **No rest switch** (F2, m9; R22a removed: first changed to "on until turned off", then removed after 3b was built:
   "it is game feature no one can turn it off").
3. **A cap on the day's picked worth** by the picker's own level, beside the counts (F12): set in the numbers model.
4. **Bare visits stay in the log** (F7: R25's "who visited").
5. **No farm in Family view** (F10; the product owner, asked with 3c's plan): a parent's Family view doesn't show or
change the farm's friend settings.
6. **Tricks aren't a setting** (after 3b was built): every real friend may play them, as every real friend may pick;
no "no more tricks from" list either. **Real friends: friends a day, both farms played on a day** (planned a week and
5 days).
7. **Picking as soon as a crop is ripe** (after 3b was built: "As soon as it's ripe"; planned: past its label's time
and a quarter). With friends picking at once, a child who doesn't harvest the moment a crop ripens can lose up to 30%
of it (the numbers model's checks set to that: the owner always keeps 70%).
8. **Per plant, not per day** (after 3b was built: "the idea of trick and pick is not daily it is per plant"): each
friend picks a crop once and plays a trick on it once; a crop is picked 3 times at most and takes 3 tricks at most; no
day's limits (40 picks a day, 12 from one farm, a day's picked worth by level, 3 tricks a day on a farm, 10 a day) and
no cap on what one person receives a day (R33's, the reviews' F12).
Not yet asked (a default till then): **dog food** (F20) can be bought up to 28 days ahead (a
child away a few weeks stays guarded).

### The contract: stage 4 (luck and land: R9 (grades 2 and 3), R12 to R18; written 23 December 2026, before its tasks)

What Sunrise has (searched): `farm_plots` (crop, cycle, started, skip, fed, problems, kinds, fixed; 3b's tricks and
picked), `farm_items` (`seed.<crop>`, `<crop>` produce, `fertiliser`), `farm_wallet` (gold, gems), `farm_act`
(plant, tend, harvest, dig, feed: update 40's), `farm_buy` (seeds), `farm_sell`, `farm_buy_plot`, `farm_roll()` (update
40: the server's one dice, a test can fix it), `farm_counts` (the day's counts), `farm_base`/`farm_pick_of` (the fruit
a pick is taken from); the model (`tools/farm-economy.mjs`) already plays land tiers and luck (`TIERS`, `tierPrice`,
`MUTATIONS`, `GOLDEN`, `GOLDEN_BEANS`, `RARE_SEEDS_A_WEEK`, `BEANS_A_WEEK`, `GEM_ITEMS`) and grades 2 and 3's 18 crops
(levels 11 to 40). Every new rule is the model's number, the server's, `grow.js`'s and the pretend server's the same
(Node checks).

**In four parts**, each whole and tested before the next (the product owner, 23 December 2026: "Soil, luck, then
crops"; the product owner tries each):
- **4a: soil, luck, fast fertiliser** (R13, R14, R17): **land tiers**: each plot's soil upgraded one tier at a time,
  Ordinary → Rich soil (level 20; ×2 crop) → Dark loam (35; ×3, XP +5%) → Golden soil (50; ×4, 97% growing time, XP +10%,
  luck ×1.05) → Blue crystal soil (70; ×4.5, 94%, +20%, ×1.15; 1 golden bean) → Purple crystal soil (90; ×5, 90%, +30%,
  ×1.25; 2 golden beans), for 750,000; 1,800,000; 3,300,000; 4,100,000; 6,500,000 farm gold a plot (the model's
  `tierPrice`); **in order**: the Shop's Better soil offers the next plot (the lowest tier first, then the lowest plot
  number: every plot reaches Rich soil before any gets Dark loam, as QQ Classic Farm's land), one tap, its price and what
  it gives said before you pay (a yes/no, as a plot's; in plain words, the luck as odds: "about 1 harvest in 12 becomes
  about 1 in 11", never "×1.05"); "the next plot" is among the plots you've bought (a plot bought later, ordinary, is
  then first in line); a crop's ×fruit and XP by its plot's soil at harvest (**one sum**: the fruit after care
  is `farm_base`'s, the harvest's and the picks' alike: round(fruit × the soil's crop) first, then the care's 5%s, then
  what friends picked; the XP × the soil kept to a hundredth: the same in SQL, `grow.js` and the model, a Node check over
  every crop, soil and problem count), its growing time by the soil **at each crop's start** (a regrowing plant's next
  crop too, as the model; kept on the plot as that soil's number, `start_tier`: upgrading never moves a growing crop's
  time; fertiliser's skips by the same time); each soil drawn as its own colour, in the window (a soil layer of its own
  between the field's picture and the plants: tinted diamonds under the crops, never washing over them; its name in the
  plot's words) and in 3D (a thin tinted layer 1 to 2 cm over each upgraded plot's soil, its colour per plot, drawn with
  a depth offset so it never flickers; nothing drawn while every plot is ordinary; one instanced layer, at most 1 draw
  call more). The offer shows the plot it's for (highlighted on the field), why that one ("every plot gets Rich soil
  before any gets Dark loam"), how far along ("Rich soil: 4 of 18 plots"), and that a crop already growing there keeps its
  time but gets the soil's fruit at harvest. **Luck** (R14): at harvest, one roll a crop (the server's `farm_roll()`): Plump (3%), Glowing (1%), Bountiful (3%),
  Abundant (1%), each chance × the soil's luck; Bountiful and Abundant give ×2 and ×3 the kept fruit; **Plump and Glowing
  fruit are their own items** (the product owner: "Own items in warehouse": `veg.potato~plump`, `~glowing`) in the
  warehouse, with a glow on their picture, selling for ×2 and ×3 (counting for "sell" tasks as any fruit); a lucky
  harvest says so with a card like a pick's ("Lucky! Plump potatoes: they sell for twice as much"), with its odds in
  words a child reads ("About 1 harvest in 12 is lucky: Plump 3 in 100, Glowing 1 in 100…; one roll a crop"); the lucky
  fruit marked by stars too (Plump ★, Glowing ★★: not only a glow, which calm motion keeps still), its name and what it
  does in plain words (Bountiful: "Double harvest!", Abundant: "Triple harvest!"); Harvest all's (or any one answer's) lucky crops in one card,
  calm (no reels, no "so close"), said in the live region too; picks are never lucky (luck is rolled at the owner's
  harvest); every find recorded from the start (`farm_found`: the crop book's (4c) memory).
  **Only crops of half an hour or more roll for luck** (as problems: a minute crop's harvest never does, so luck and
  4c's collections never pay for tapping every minute: the industry review's M4). **Chances and money**: no gem item is
  random or changes a chance per harvest; the soil's luck (Golden soil and up) is bought with farm gold, earned only
  and never sold for gems; what gems speed up (fast fertiliser, at most 3 a day) rolls as any harvest. When gems are
  sold for money (not now), that PRD checks this again against the rules for chance in paid games (Australia's
  classification since September 2024, PEGI/ESRB's "random items", Belgium's 2018 ruling, China's 2017 notice).
  **Fast fertiliser** (R13; the product owner: "Takes 4 hours off"): `fertiliser.fast`, 5 gems a bag in the Shop's
  Gems part (the Shop's first gem item: the gem Shop), takes 4 hours off a growing crop at once, any stage (all that's
  left if less), not limited to once a stage, at most 3 used a day, on your own crops only; ordinary fertiliser
  unchanged; **its own tool** (Fast fertiliser, shown when you have a bag), **one plot at a time, never by dragging**,
  each use a yes/no saying what it does ("Ripe at 3:40 pm instead of 7:40 pm: friends can pick from then", "2 left
  today"); refused with under half an hour left (it would save only minutes); **the problems in the time it skips are
  fixed with it** (no XP: a bag of gems never costs fruit to problems that came and went unseen: R11's "looks in
  half-way loses nothing"); Buy 5 (25 gems) a yes/no; digging up a crop says a fast bag used on it is lost; nothing anywhere offers a speed-up for gems (no "5 gems" on
  a plot's time, no nudge: the UK Children's Code's standard 13); no task asks for gems spent (the "Use fertiliser" task
  counts ordinary bags too).
- **4b: grades 2 and 3's crops** (R9): the model's 18 crops for levels 11 to 40 (corn, roses, watermelon, squash, onion,
  blueberries, beans, peas, grapes (crops 4 times, a day apart), garlic, lilies, melon, sugar cane, peppers, raspberries,
  cucumber, wheat, sweet potato), each its own model in Blender (ripe, with its young and growing from it, as grade 1's),
  its picture in the sprite sheet, its row on the server, in the Shop from its level; within the triangle budget (the
  field in full at most about 75,000: PERFORMANCE.md) and the sizes (SIZES.md).
- **4c: rare seeds, golden crops, the crop book** (R12, R14, R15; the product owner: "Rare seed of a crop"): a **rare
  seed** is a seed of a crop you know (`seed.rare.<crop>`), earned in play about one a week (the day's gift and main
  tasks: never sold, never for gems); it grows that crop with a shimmer, sells for more (×2 for its fruit), and turns
  **golden** 1 in 100 at harvest: golden fruit gives 2 **golden beans** (`bean.golden`, for Blue and Purple crystal soil;
  also 1 a week as fixed rewards from level 40: main tasks, collections); **the crop book** (a new place: every crop
  you've grown with its stages, the luck you've found on it (from 4a's `farm_found`), each chance in words and numbers,
  "about 1 in 33"); **collections** (sets of finds with rewards, some golden beans) and a shelf of your rarest finds.
- **4d: precious and masterwork crops, special farmland** (R12, R18): plots joined into 2 × 2, 3 × 3 and 4 × 4
  farmland (the field's 4 × 6 holds all three) for masterwork crops (one big crop over the joined plots); precious
  crops. Their design (which crops, how farmland is joined and unjoined, what precious means) is the product owner's
  to answer before 4d's plan: asked then.

**The items' names** (settled once, for 4a to 4d: the server's check changed once, the page listing only items it
knows and skipping any other): produce `<crop>[~rare][~plump|~glowing]` (4a: `~plump`, `~glowing`; 4c: `~rare`; their
prices multiply: rare ×2, Plump ×2, Glowing ×3); seeds `seed.<crop>[~rare]`; `fertiliser`, `fertiliser.fast`;
`bean.golden`. The warehouse's "Sell all" sells every kind of fruit (the crop book keeps the finds: selling never loses
one).

**Changes to updates 38 to 41** (as 3b's list; one task each): `farm_items.item`'s check (the names above);
`farm_counts.what`, `farm_totals.what` and `farm_main_tasks.what`'s lists (`soil`, `feed_fast`); `farm_plot_json` (the
plot's `tier` and `start_tier`: your page's and a friend's ripe times right); `farm_base` (`stable`: it reads the
soil's rows); the harvest in `farm_act` calling `farm_base` (one sum: update 40's harvest has its own copy); fertiliser's
seconds × the start soil's time; `farm_buy`'s `buy` count only for seeds (gem items counted as `buy_gems`: "Buy 5
seeds" never done with fast fertiliser).

**Running it**: update 42 after 41 (running an earlier update again: every later one again after it). The live site
(`main`) has an older page: once update 42 is on the database, a lucky fruit in someone's warehouse would trip its
warehouse, so `main` gets 4a's page when update 42 is run there (the preview first).

**The server: update 42** (4a; `supabase/updates/update-42-farm-soil-luck.sql`; after 41; also in `setup.sql`; the same
rules as 38 to 41: RLS on, no direct writes, `security definer`, `search_path` set, `execute` for `authenticated` only,
the lock order of 39):

| Table or column | What | Read directly by |
|---|---|---|
| `farm_tiers` | (tier, name, level, crop, time, xp, luck, beans, price): the model's rows | everyone (as `farm_crops`) |
| `farm_plots.tier` | 0 to 5 | through `farm_json`, `farm_visit` |
| `farm_plots.start_tier` | the soil at this crop's start (its growing time's share: 1, 0.97, 0.94, 0.9) | as the plot |
| `farm_mutations` | (kind, name, chance, price, qty): the model's four | everyone |
| `farm_found` | (owner, crop, what (`plump`, `glowing`, `bountiful`, `abundant`; 4c: `rare`, `golden`), first at, n) | nobody (4c's book reads it through its own call) |

| Function | What |
|---|---|
| `farm_soil(request)` | upgrades the next plot (the order above): level, farm gold (and golden beans) checked; its price paid; a `soil` count |
| `farm_act` (changed) | harvest through `farm_base` (× the soil), XP × the soil, the luck roll (crops of half an hour or more; Plump and Glowing fruit as their items), `farm_found`, the answer's `luck`; every crop's start: `start_tier` from the soil then; feed: seconds × that soil's time; new `feed_fast` (one plot: 4 hours off, the problems skipped over fixed, at most 3 a day, not with under half an hour left) |
| `farm_progress`, `farm_base` (changed) | the start soil's time; the soil's ×fruit, rounded first (`stable`) |
| `farm_buy` (changed) | also `fertiliser.fast` for gems (5 each; Buy 1, Buy 5) |
| `farm_sell` (changed) | `<crop>~plump` and `~glowing` at ×2 and ×3 |
| `farm_plot_json` (changed) | the plot's `tier` and `start_tier` (so `farm_json` and `farm_visit_json` keep their 41 and 40 versions: the rows are read directly, the next offer worked out by `grow.js`) |

**The page**: `grow.js` gains the tiers, luck and fast fertiliser's sums (a Node check against the model and update
42's rows); `farm.js` draws each plot's soil and its words, the lucky harvest's card, the fertiliser choice; `panels.js`'s
Shop gains Better soil (the next plot, its price, a yes/no) and Gems (fast fertiliser), the warehouse the Plump and
Glowing fruit (their glow, their price); `index.js` and `draw.js` the soil layer in 3D. The pretend server mirrors update
42.

**The numbers model** gains fast fertiliser (every one of its players also played spending all their gems on it, every
hour with ordinary fertiliser on top. It helps only a child who comes back before the crop would have ripened: once a
day gains nothing, three times a day about a tenth (12% in its second week), every hour about 2%; a weekends-only child
catches up in its first weeks (×1.9 in week 2, from very little). Checked: at most 15% more for anyone, a weekends-only
child never past once a day, every hour at most 1.35 × twice a day, both with it (planned 10%: the model's 12% for three
times a day in week 2 set it; stage L took the 3 a day away: see its Result); a once-a-day child fertilising in the
morning loses its crop's ripe hours to pickers: its loss shown, not hidden) and keeps its tier and luck checks; luck only on crops of half an hour or more; the tiers' order
(lowest first) played as the server does.

**For the product owner to confirm** (defaults chosen, so the work can go on): soil upgraded in that order (the next plot
offered, not chosen); Rich soil from level 20 (a child playing once a day reaches it in about 43 days: the product
owner can't try it on a new farm without the test kit); a lucky harvest shows a card, not a sound; the gem Shop in 4a has
only fast fertiliser (the model's other gem items come with their stages: gift packs and decorations in 7, travel
supplies in 6).

**4d, the product owner's answers** (23 December 2026): masterwork crops grow on **their own big bed** ("Own big bed"):
special farmland beside the field, bought later, holding one masterwork crop at a time (2 × 2, 3 × 3 or 4 × 4 in size);
the 24 plots and their soil stay as they are. **Precious crops are bought with golden beans** (their seeds cost golden
beans, earned only, never gems; worth a lot; in the crop book). Both planned in 4d's plan.

**The numbers model first** (the design review's m7): the soil's order changed to the server's (the lowest tier first)
and the payback and 45-days-of-gold checks run again before the tiers' prices are copied; the tiers' prices assume
grade 2's crops from level 20 (about day 40 once a day): 4b comes before anyone could reach it.

**For 4c, from the industry review**: golden crops are rare (1 rare seed a week, 1 in 100: half of children wait about
69 weeks for their first): no collection or achievement needs one, or a disclosed promise ("at least one golden in every
30 rare harvests"), decided in 4c's plan.

**Sources for stage 4**: Stardew Valley's crop quality (stars on the item, its own stacks); Hay Day's speed-ups and
random drops (what a speed-up nudge looks like: avoided); QQ Classic Farm's land (every plot to one soil before the
next); Grow a Garden's visible mutations, and its random packs bought with paid currency (what not to do); Australia's
classification of chance linked to purchases (September 2024); PEGI and ESRB's "in-game purchases (includes random
items)"; the UK Age Appropriate Design Code (standards 4, 5 and 13).

**The stage 4 plan's reviews (23 December 2026)**: a design review (0 Blockers, 5 Major, 8 Minor, 3 Nits) and an
industry review (0 Blockers, 4 Major, 7 Minor, 2 Nits). Taken in above: the changes to updates 38 to 41 listed (M1);
one fruit sum, rounded first (M2); the growing time at each crop's start, kept as a soil number, fertiliser by it (M3,
nit 1); the items' names settled once (M4); fast fertiliser its own tool, one plot at a time, a yes/no with its ready
time, the problems it skips fixed, refused near ripe (M5, industry M3); the odds shown in 4a in words (industry M2, m3);
the rule on chances and money said truly, and to be checked again before gems are ever sold (industry M1); no luck for
minute crops (industry M4); stars on lucky fruit, one calm card, the live region (minors); the soil layer under the
plants and its 3D layer offset (m1, m2); the offer's plot shown, why, how far along (m4); the model's order first (m7);
4d asked now (m8). Kept: lucky fruit in Sell all (the crop book keeps the finds); a card, no sound yet.

### The contract: stage 4c (rare seeds, golden crops, the crop book, collections: R12, R14, R15; written 23 December 2026)

What's there (4a and 4b): the items' names settled (`seed.<crop>~rare`, `<crop>~rare[~plump|~glowing]` selling ×2 (×4,
×6 with luck), `bean.golden`); `farm_found` (`rare` and `golden` already allowed); `farm_luck_roll()`; the day's gift
(`farm_gift_of`, the gems day once a week); `farm_claim` (41's); `farm_totals`' `kind:<crop>`; 30 crops on sale. The
numbers model has `RARE_SEEDS_A_WEEK` (1), `GOLDEN` (1 in 100), `GOLDEN_BEANS` (2), `BEANS_A_WEEK` (1 from level 40).

**The product owner's answers** (23 December 2026): **golden with a shown guarantee** (1 in 100, and "your 20th rare
harvest without a golden one is always golden", said in the game; one rare seed a week: it can't be ground or bought);
**golden decided when the crop ripens** (the plant turns golden on the field and in 3D, friends see it); **friends
can't pick a rare crop** (replaced by stage P: they can; the weekly rare seed is the child's own treat); **the rare seed and the golden bean wait 4
weeks** in the gift (the other gifts 7 days).

- **Rare seeds**: a seed of a crop you know. **One a week, in the day's gift**: each gems day also brings a **rare seed
  gift** of its own (`rare:<day>`), waiting 4 weeks (the gems day's gift itself waits 7; opening it opens the rare seed
  too); only gems days from update 44's day on (none back-dated). Its crop, by turn: the crops of a day or longer that
  crop once (`rhythm` once a day to once a week; potato first), in (level, sort) order, those open at your level **when
  you open it**, the gift day's week number (`farm_day_number(d) / 7`) round them (`farm_rare_crop(d, level)`: no
  dice); the gift shows its crop for your level now. Never sold, never for
  gems, never in the Shop. A claimed rare seed never goes. Shown in the gift a week ahead: "Rare corn seed: about 1 in
  100 turns golden, and every 20th rare harvest without one always does".
- **A rare crop**: planted from a rare seed (the window holds it as {crop, rare}, the call sends `veg.potato~rare`; the
  seed picker lists rare seeds apart, never first by "last seed"); the plot remembers it (`farm_plots.rare`, cleared at
  the harvest or dig); a rare seed dug before it sprouts comes back rare; digging a growing rare crop asks first ("your
  rare potato will be lost"). It grows as the crop does with a still shimmer (in the window a soft glow and ✨ on its
  mark; in 3D a slightly brighter, cool tint on the plant's instance: not gold, not the wilted colour; the plot's words
  say "rare"). **Friends can't pick it** (its mark says so to them; replaced by stage P: they can, its `~rare` fruit). Its fruit is rare fruit (`~rare`, ×2; luck rolls on
  it as on any crop of half an hour or more).
- **Golden**: **rolled when the rare seed is planted, hidden, shown when the crop ripens** (the product owner, 23
  December 2026: "Yes, roll at planting": the server can't change a crop while only showing the farm; as problems are,
  chosen at the start and hidden till they come); its own dice, `farm_golden_roll()`; flat 1 in 100, not the soil's luck;
  **every 20th rare crop without a golden is golden**: a count per farm moved where golden is decided (at planting: two
  rare crops growing at once keep the promise), shown in the Crop book ("golden for sure in N more"); once ripe, a golden
  crop shows gold on the field and in 3D (its instance's colour) for you and friends; its harvest gives its rare fruit and **2 golden beans**, in the harvest's one calm luck card (no
  "so close" when it isn't). `farm_found` `rare` and `golden`; a keepsake on the Book's shelf (the crop and the day).
- **Golden beans** (`bean.golden`): from golden crops and, from level 40, **one a week** in the gems day's gift (waiting
  4 weeks). The warehouse lists them with what they're for ("for Blue and Purple crystal soil"); never sold (not in Sell
  all). 4d's precious crops will spend them too: 4d checks the beans' pace again.
- **The crop book** (the seventh place, **Crop book**): a grid of crop tiles (3 across on a phone), in level order; a
  tile: the crop's picture (dim and "From level N" until grown), its name; tapping a grown one opens its page: its
  label, how many harvested, its stages (the field's pictures, scaled as on the field: not new pictures), and **only the
  luck found on it** (no empty slots, no "complete" mark). A **"How luck works"** panel says every chance once (each
  luck's "N in 100", golden's 1 in 100 and the 20th-harvest promise). The shelf of keepsakes (golden crops, Glowing
  finds) at its top. Progress counts only crops grown. Read by a call of its own (`farm_finds()`).
- **Collections** (in the Crop book, "4 of 6", each claimed once, its reward said first): First crops (radish, potato,
  carrot, cress, sunflowers: 3 bags of fertiliser), Kitchen garden (cabbage, lettuce, tomato, spring onions, onions,
  garlic: 20 gems), Berries (strawberries, blueberries, raspberries, grapes: 1 golden bean), Flowers (tulips, sunflowers,
  roses, lilies: 20 gems), Big fruit (pumpkin, watermelon, squash, melon: 1 golden bean), Fields (corn, wheat, sugar
  cane: 3 bags), Lucky finds (the four lucks each found once, on any crop: 1 golden bean), A rare harvest (a rare crop
  harvested: 10 gems). **None needs a golden crop**; "grown" means harvested once. `needs`: crop ids, or `find:plump`,
  `find:glowing`, `find:bountiful`, `find:abundant`, `find:rare` (one form, read the same by `grow.js` and the server:
  a Node check). A harvest that completes one says so on its card ("Kitchen garden complete: claim it in the Crop
  book"); no badge or dot on the place (no nudge).

**The server: update 44** (after 43; also in `setup.sql`): `farm_collections` (the model's rows, read by everyone);
`farm_plots.rare`, `golden`; `farm_farms.rare_since_golden` (the 20th-harvest count); `farm_golden_roll()`; copied
with changes: `farm_act` (42's: plant `~rare` (refused for a crop that crops more than once), golden rolled then and
the count moved; harvest: rare fruit, 2 beans when golden, `farm_found`, the answer's `rare`, `golden`, `beans` and the
collections it completed; dig: a rare seed back before it sprouts), `farm_plot_json` (42's: `rare`, `golden` once
ripe), `farm_plot_pickable` and `farm_pick` (40's: not a rare crop, a reason of its own), `farm_json` (41's: the rare
seed gifts waiting, `rare_from`), `farm_claim` (41's: `rare:<day>` (4 weeks), the gems gift opening it too, from level
40 a golden bean with it; `collection:N`, its answer with the finds); `farm_rare_crop(d, level)`; `farm_finds()` (your
finds, harvests by crop, the count, collections claimed). `farm_farms.rare_from` (update 44's day for farms already
there: no back-dated rare seeds). **Re-run rule**: running 38 to 43 again undoes 44's copies
(run 44 again after). **Running it**: update 44 is held with 42 and 43 until the live site gets 4c's page (they share
the database: an older page shows rare seeds wrongly).

**The page**: `grow.js` (collections, the week's rare crop, golden's words, a collection's progress); the window (the
Crop book; rare seeds in the picker; the shimmer and the golden plant; the warehouse's rare fruit and golden beans; the
luck card with rare and golden; a completed collection said); `index.js`/`draw.js` (the rare and golden instance
colours; rare and wilted together: the product of the two); the pretend server as update 44.

**The numbers model**: the rare seed and the level-40 bean played as gifts claimed (waiting 4 weeks); golden with the
20th-harvest promise; the collections' rewards (gems at most 3,000 a year; Blue crystal soil on every plot within three
years of once a day, with the headroom 4d's precious crops will spend shown); the rare fruit's ×2 (at most 2% more
income: checked).

**Chances and money** (stage 4's rule, said for 4c): no gem item is random; rare seeds and golden beans are never sold;
fast fertiliser (gems) adds harvests, so luck's finds (and the Lucky finds collection) come sooner with it: added to the
list the money PRD checks again.

**Defaults for the product owner to confirm**: rare seeds by turn from the weekly gift (not chosen); the Crop book as a
seventh place; collection rewards are farm things (a sign or decoration per collection when stage 7's decorations come).

**Sources for 4c**: Stardew Valley (collections and the museum: each item counted once, rewards given once, golden
walnuts); Animal Crossing (Critterpedia, Blathers' notes, the museum's keepsakes); Pokémon's dex (shinies apart from the
count); QQ Classic Farm (golden crops shown on the field); Grow a Garden's mutation index (what not to do: a grind of
empty slots); the UK Children's Code (standard 5: reward loops); China's 2017 notice and the platforms' rules (odds
shown where the draw happens).

**The 4c plan's reviews (23 December 2026)**: a design review (0 Blockers, 5 Major) and an industry review (0
Blockers, 3 Major). Taken in above: the rare seed's life on the plot (dig, the plot's mark, no regrowing rare crops);
the week's crop (day-or-longer crops, the gift's day, by turn); the Book's pictures (the field's, scaled) and layout
(tiles, a page per crop, only luck found, one "How luck works"); the rare tint (cool and bright, not gold, not wilted);
the rollout (44 held with 42 and 43); golden's guarantee and its moment (the product owner); picks (the product owner);
4 weeks' wait (the product owner); odds where the draw happens; a completed collection said; `needs`' form; the model's
gift beans; beans' use said; the re-run list; sources.

### The contract: stage H (planting from the hotbar; written 23 December 2026)

**The product owner's ask** (23 December 2026): "make it that your hot bar is where the 3D version of the plant is":
**plant from the hotbar in 3D**: your seeds in World's hotbar (1 to 9), each slot the 3D plant it grows; pick one and tap
a plot on your field to plant it there, without opening the farm window. **Their answers**: the hotbar **turns into
your seeds near your field** (walk away: your things again; no switch to find); tapping the 3D field **only plants**
(harvesting and tending stay in the window); **the camera stays theirs** (it never moves by itself: the safeguards
below make the small plots work).

- **When the bar is your seeds**: on your home island (`onHome`), playing (not Build), outdoors, your farm read, its
  field on the island, the farm window shut, and you **within 1.5 m of the field's edge (or on it) for half a second**
  (walking past doesn't swap it); your things again **past 3 m**. Never swapped while a finger or the pointer is down
  on the bar, nor within half a second of a tap on it. Never on a friend's island, in a preview, indoors or while you
  build (Build's hotbar is its things, as now). Only while the bar is shown: on a phone held sideways it's hidden (as
  now), and then its keys don't hold seeds either (the window is the way there). The check uses the field the 3D
  already keeps (`three.field`), never a search of the island.
- **The slots**, **in an order set when the bar turns into seeds** (coming near, or the window closing) and kept till
  it turns back: the seed you last chose first (the window's `lastSeed`: it moves when you choose seeds, in the
  window's picker or a slot here), then the Shop's order; **rare seeds last**, each with the sparkles icon (as the
  window's picker). While it's your seeds **only the counts change**: a seed you run out of **stays in its place**,
  dimmed with 0 (tapping it opens the window's Shop), and nothing moves under a finger. Seeds of a crop above your level
  (a gift's): **locked** (dimmed with the padlock, "Corn seeds: from level 12"; a tap says so and holds nothing). Each
  slot: **the ripe crop's own 3D model**, drawn as Build draws its things (its picture of the model, made once), **the
  seeds' count** in its corner, its key number. More than 9 kinds: slots 1 to 8, and a 9th, **More seeds** (the ellipsis
  icon), opening the window's seed picker. No seeds at all: one slot, **Buy seeds** (the store icon), opening the
  window's Shop. For screen readers the bar is "Seeds to plant" and a slot "Radish seeds: 12 (key 1)", "Rare corn seeds:
  1 (key 9)". The swap is a quick fade (none with calm motion), the bar scrolled back to its start; keyboard focus stays
  on the slot it was on (slots are changed in place when only counts or pressed change).
- **The bar's line**: a slim line just above the bar, the bar's own (it lets taps through and is a polite live region;
  **never the message card in the middle**, `#worldNote`, which would cover the field). Not holding: "Your seeds: pick
  one, then tap your field". Holding: "Tap a plot to plant radish (12)". What happened, for about 3 seconds, then the
  holding words again. Short enough for a 360 px phone on one line.
- **Holding**: tap a slot (or press its key) to hold those seeds: the slot shows pressed (`aria-pressed`, a thick
  outline). While you hold them **each empty plot of yours shows a soft outline** on the field in 3D, drawn over
  everything (so one behind a tall crop shows too), its own layer a little above the soil's tint. Put down by: the slot
  again, Escape, another slot (holding that instead), walking away, Build, the window opening, leaving the island.
- **A tap on the field**: only pointers that went down on the 3D view count (a thumb on the stick doesn't), the mouse's
  main button, one pointer on the view; let go within 8 px and 0.7 s of where it went down (Build's numbers; a drag still
  turns the camera, a pinch still zooms: the farm never stops the camera's events). **Pressing lights the plot under it**
  (a brighter outline; with a mouse, the plot under the pointer lights as it moves); **letting go on the same plot plants
  it** (as the window). Which plot: from where it went down, **the first thing under it** (the nearer of the garden's
  crops and the island's things the ray hits): one of the field's crops is its plot (not empty); any other thing in front
  (a tree's leaves, the cottage) is nothing; the field itself is the point on its soil (the view's ray to the soil's height, not the ground under the field: `shown.pointAt(nx, ny, y)`, new beside
  `pointOn`, in **the scene's metres as `footOf` gives** (not tiles)), turned and sized back into the field's own metres,
  then the plot there (`G.plotAt`, which the window already uses: a plot holding the point first, else a near miss of
  up to 15 cm onto a path counts as the nearest plot; never outside the field). Holding nothing, a tap does what it does now (nothing).
- **Planting**: an empty plot of yours: planted with the window's call (`farm_act` plant). **Taps within 0.3 s go in one
  call** (one request id, as the window gathers them: the server allows 5 calls a second); a plot on its way is never
  sent twice; seeds are counted with those on their way. While on its way its outline stays lit; **on the answer the
  mound grows in** (draw.js's own animation) and the count goes down; "Planted 2 × radish (10 left)" (the window's form). The Garden button
  waits for plantings on their way (under a second) before opening the window, so the window never shows a plot empty
  that's being planted. Leaving the island meanwhile: taps still being gathered are sent at once, the answer's words
  dropped. Refused: the server's words, as the
  window says them, and the farm read again (as the window does).
- **Why not**, on the plot and in the line (3D plots have no numbers): the plot's outline flashes coral once (none with
  calm motion), and "That plot has a crop: harvest it in the Garden", "That plot isn't yours yet: buy it in the Garden",
  "No radish seeds left: buy more in the Garden", "Corn seeds are from level 12". A tap just off the field (within 1 m):
  "Tap the soil inside your field", the outlines pulse once. Farther away: nothing (an ordinary tap on the island).
- **The window stays the full way to plant**, and the keyboard, screen-reader and big-target way: the 3D plots are
  small on a phone (about 65 × 28 px at the usual distance, smaller zoomed out), so UI.md's plots exception covers them
  with the safeguards above (lit on press, planted on lift on the same plot, the near miss) and the window as the
  equivalent with big targets (WCAG 2.5.8). One farm state: what you plant in 3D shows in the window and the other way
  round.
- **Where it goes** (WORLD-ARCHITECTURE.md): the hotbar stays Build's. The garden **asks Build to show a set of its
  own** while you're by your field: `game.ask("build").hotbarOf(set | null)` (a request: one feature, at once; decision
  0006): `{ label, says, items: [{ key, name, model | icon, count, mark, locked, pressed }], use(n) }`. Build draws the
  set's slots (the pictures from `model`, its own way) and its line, its keys 1 to 9 call `use(n)` (only while the bar
  is shown), and it shows its own things in Build, with `null`, and after its own close (it drops a lent set then). The
  garden is the first to lend it a set: a second feature wanting the hotbar makes it the core's (the core track). The
  garden's tap listener is on the 3D view **only while you hold seeds** (taken away when you put them down, and at
  `close`); `shown.pointAt` is the view's (`render/`); `shown.hitAt` (the first island thing under a point, and how far) too; finding which crop is first
  under a point is the garden's own layers' (`draw.js`).
- **Costs** (PERFORMANCE.md): the near check twice a second (a few sums, nothing made); the outlines one layer (24 at
  most, one draw call, only while holding); each slot's picture made once (Build's pictures); a tap's ray only on a tap (with a mouse, the lit plot worked out at most once a frame).
- **Tests**: Node (`plotAt` with the near miss: every plot's middle and corners, the paths beyond 15 cm none); steps90
  (new): by the field the bar is your seeds (counts, pictures, the order, the rare one last with its mark, a locked one,
  the bar's name and line), away your things, the 1.5 m and 3 m edges from each side, walking past without stopping
  keeps your things, the door's spot as you come out of the cottage on the test island (said, so the product owner sees
  whether coming out swaps it); a key holds (pressed, the outlines on empty plots only); a tap at an empty plot's place
  on the screen plants it (the pretend server), the count down, the line; 6 quick taps all planted, no "Slow down"; the
  order the same after planting, an emptied slot at 0 in its place; a tap on a tall crop and on a tree in front plants
  nothing; a planted plot and an unbought one say why; a drag and a two-finger touch plant nothing; Escape puts down;
  the window opened mid-planting shows it planted; leaving the island mid-planting says nothing; More seeds and Buy
  seeds; a friend's field, Build, indoors: your things. steps91 (new): the same at a phone's size (390 × 844). steps69
  (Build's hotbar) and steps83 unchanged.

**Defaults for the product owner to confirm**: 1.5 m in (half a second), 3 m out; More seeds and Buy seeds as slots;
the empty plots' outlines while you hold seeds. **Later, if wanted** (the reviews): a drag that starts on an outlined
plot plants along its path (Hay Day); Plant on the yellow action button beside an empty plot (Animal Crossing: also a
keyboard way in 3D); the avatar's planting gesture and the seed bag in their hand. **Known**: the farm has no tutorial
step yet (UI.md: the whole farm's, for its release to `main`).

**Sources for H**: Stardew Valley (the toolbar is your bag's top row; seeds held; the tile under the cursor shown, on
mobile the placement tile; a tap that "glows but nothing happens" is what players complain of); Minecraft (9 slots, keys
1 to 9, the count in the slot's corner, slots that never move by themselves); Roblox's Grow a Garden (seeds as tools in
the hotbar, "Carrot Seed x5", tap again to put away); Animal Crossing (hold it, then use it where you stand); Hay Day and
Township (a drag that starts on a field sows, any other moves the camera: later); Norman's mode errors and Nielsen's
visibility of system status (the bar swapping by itself: the line says it, never under a finger); NN/g on children
(every tap answered); WCAG 2.1.1, 2.5.1, 2.5.8 and 4.1.2.

**H's plan reviews (23 December 2026)**: a design review (0 Blockers, 5 Major, 9 Minor, 1 Nit) and an industry review
(0 Blockers, 5 Major, 6 Minor, 2 Nits). Taken in above: the message card covered the field (the bar's own line); the
server's 5 calls a second (taps gathered as the window does); a tap through a tall crop or a tree (the first thing under
it); slots moving under a finger (the order set once, emptied slots stay); seeds above your level (locked); nothing
marked the plot you'd plant (lit on press, the mouse's hover); the plots' size (the product owner: the camera stays
theirs; the safeguards and the window as the equivalent); one record of plantings on their way (the Garden button waits;
a refusal reads the farm again; leaving drops the words); the mound on the answer; what "one finger" means; `plotAt`
reused, `pointAt` in scene metres; the band 1.5/3 m with half a second and the door's spot measured; the hidden bar's
keys; the cached field in `tick`; Build dropping a lent set at its close; focus kept; words without plot numbers; a
near miss and a tap just off the field answered; the icons (ellipsis, store); more tests. Later: dragging to plant,
the action button, the gesture.

### The contract: stage 4d and 4e (precious crops; the big bed and giant crops: R12, R18; written 23 December 2026)

**The product owner's answers** (23 December 2026, three rounds): masterwork crops grow on **their own big bed** beside
the field, one at a time; the 24 plots and their soil stay as they are. **Precious crops: 3 magical crops** of their
own (new models, beautiful, worth a lot), **their seeds bought with golden beans** (earned only, never gems), named
**Dusk melon, Glass roses, Wishing berries**. **Masterwork crops: giant crops**, giant versions of crops you know: a
**giant pumpkin (2 × 2)**, a **giant watermelon (3 × 3)**, a **giant sunflower (4 × 4)**. **The big bed: bought with farm
gold from level 30**, beside your field in 3D and, in the farm window, a second field you switch to (Field / Big bed).
**Giant seeds: in the Shop for farm gold**. **A ripe giant can be harvested by tapping it in 3D** too (the 24 plots stay
plant-only in 3D).

**In two parts**, each whole and tested before the next, the product owner trying each: **4d: precious crops** (with the
groundwork both need), then **4e: the big bed and giant crops**.

**The groundwork (in 4d)**
- **`farm_crops.special`** (`precious`, `giant` or none; `kind` stays veg, fruit or flower: the pictures' fallback
  and the model's `KIND` read it; special rows are `for_sale = false`, so every list that filters on it leaves them
  out by itself, old pages too; what shows them reads `special`), **`beans`** (a precious seed's price in golden beans), **`base`** (a giant's base crop)
  and **`size`** (a giant's 2, 3 or 4). Every list of crops says what it does with them: the Shop's Seeds (ordinary only;
  precious in its Precious part, giants in its Giant part), the window's seed picker on the field and the hotbar (stage
  H: ordinary and precious; never giant), the big bed's picker (giants only), the Crop book (every crop; precious and
  giants in their own rows), the level-up list ("Now open: …" names a precious or giant crop as such), the day's gift,
  the welcome back and main tasks (ordinary seeds only), **the weekly rare seed** (ordinary only: `farm_rare_crop`,
  `grow.js`'s and the model's `rareCropOf` leave special crops out, so nobody's rotation changes: a Node check over a year
  of days and levels; update 45 replaces `farm_rare_crop`).
- **Nothing special is ever lost to others or by surprise**: precious and giant crops are **safe from friends' picks
  and tricks** (picks: replaced by stage P) (refused by the server with their own reasons, "precious", "giant": their marks say "only its owner picks
  it"; friends can still help tend them); a precious or giant seed **dug before it sprouts comes back**; after that
  digging asks first, naming what's lost ("Your Dusk melon will be lost (1 golden bean)"; "Your giant pumpkin will be
  lost").
- **The Shops are fixed**: no rotation, timers, sales or "limited"; no notification, feed post or count of who grew
  what (the UK Children's Code, standard 13: no nudges; standard 5: no sticky reward loops).

**4d: precious crops**
- **Dusk melon** (`fruit.dusk_melon`: a pale melon with silver crescent stripes, glowing softly at dusk; from level 40,
  every 3 days, 1 golden bean a seed), **Glass roses** (`flower.glass_rose`: roses whose opaque petals are painted with
  glassy highlights and an outline, never see-through: phones and the sprites; from level 50, every other day, 1 bean),
  **Wishing berries** (`fruit.wishing_berry`: a vine of silver-white star-shaped berries with a star shimmer, never gold
  (gold means a golden crop); from level 60, once a day, 3 crops, its vine between crops as grapes', 2 beans).
  Storybook, not real plants (SUNRISE_NATURE_ART.md; never another game's names or look).
- **Seeds**: `seed.<crop>`, only for golden beans, in the Shop's **Precious** part (each with its picture, level, what it
  grows into and its price; locked below its level, "From level N"); buying asks first, honestly: "Spend 2 golden beans
  on Wishing berry seeds? You'll have 3 left. Golden beans also make Blue and Purple crystal soil, from level 70." The
  warehouse's beans say "for Blue and Purple crystal soil, and precious seeds".
- **Growing** as any crop (stages, care, luck as long crops, fertiliser and fast fertiliser), on the 24 plots, in the
  window and 3D; planted from the hotbar too, **listed last beside the rare seeds** (never first by "last chosen", so a
  quick run of taps never spends beans by surprise), marked with the star icon (not the gem: they never cost gems).
- **Worth a lot, and more than gold**: a precious crop's sale is its rhythm's and level's (the model's `priced()`) plus
  **3 days of a plot's gold at its level for each bean** (`rateOf(level)`: a bonus, so a bean always beats an ordinary
  crop in the same days); XP as its rhythm and grade. **Its first harvest is a keepsake on the Crop book's shelf**
  (`farm_found` `precious`), something gold can't buy; the **Precious collection** (all three harvested: 2 golden beans
  back).
- **The beans' pace** (4c's promise kept, honestly): the model plays a child who saves (Blue and Purple crystal soil
  never held back by beans) **and a child who spends every bean as soon as it can**, printing that child's wait for the
  beans at levels 70 and 90 (shown, not hidden; the purchase question says what beans are also for).

**4e: the big bed and giant crops**
- **The big bed** (`garden.farm_bigbed`, an island thing marked `ref: "b"`; WORLD-ARCHITECTURE.md's marks and the
  garden's row): a raised timber bed of 4 × 4 plots' size (about 3.4 m square), **bought in the Shop for farm gold from
  level 30**, offered with the three giants' pictures and levels (what you're saving for); asked first. **Room first**:
  the offer checks there's room beside your field (land/farm-field.js's search anchored on the field, the field counted
  as staying) and never sells a bed that can't be put down ("Make room beside your field in Build first"). Put down
  there like the field (the island's own trees, rocks and flowers moved aside; in play only; put back if it's gone; only
  one marked); in Build it moves and turns but is never copied or deleted (`isFarmBed` covers both). **You don't walk
  onto it** (its collision covers the bed, built in its script: COLLISION.md), so nobody walks through a giant.
- **The big bed's plot is plot 100** on the server (`farm_buy_bigbed` makes its row): the checks that say plots are 0
  to 23 (`farm_plots`, `farm_picks`, `farm_tricked`, `farm_log`) allow 100 too; **soil never goes there** (`farm_soil` and
  `grow.js`'s next soil count plots under 24: "of 24 plots"); every word names it "the big bed", never "plot 101".
- **Giant crops** (`special: giant`, each with its `base`): **giant pumpkin** (2 × 2, from level 30), **giant
  watermelon** (3 × 3, from level 36), **giant sunflower** (4 × 4, from level 45: each reachable within a year of once a
  day); **each takes a week** (the model's weekly rhythm: never quicker than its base crop); seeds `seed.veg.giant_pumpkin`,
  `seed.fruit.giant_watermelon`, `seed.flower.giant_sunflower` in the Shop's **Giant** part (shown once you have the big
  bed), for farm gold, **one held at a time of each**; **one giant at a time**, on the big bed only (refused on the 24
  plots; nothing else on the big bed); a smaller giant sits in the bed's middle.
- **Their gold** (one rule set, the model's, Node-checked): a giant's harvest sells for **at least 3 times its seed**; its
  profit a week at its level is about **one day of a once-a-day child's whole farm** (so the big bed adds at most about
  15% to a big farm's gold, and a giant is never the best gold an hour for a child who plays every hour); **the big bed
  costs about 60 days of the giant pumpkin's profit a day** (paying back within 60 days of once a day, seeds counted).
- **Growing**: stages as any crop, care as any crop (weeds and bugs placed across the bed, scaled to it), fertiliser and
  fast fertiliser work (fast fertiliser on the farm's showpiece: added to the money PRD's list to check again, as luck);
  no luck roll on the giant itself; no soil on the big bed. **It grows a little every day**: its model's size follows its
  progress within each stage (one instance's scale, no cost), and the line says its size ("1.8 m tall, ripe Saturday").
- **Harvest**: in the window, or **by tapping the ripe giant in 3D** (only a ripe one, only your own; a tap on an unripe
  one says when it's ripe in the hotbar's line or a short note; it never plants anything). It gives **its base crop's
  fruit** (the giant pumpkin as 4 plots of pumpkins and a fifth again: 4 × 36 + 36 = 180, the model's numbers), counted
  as a harvest of its own kind (`kind:veg.giant_pumpkin`; it doesn't count for "Big fruit", which needs the ordinary
  crops), a **keepsake on the shelf** (`farm_found` `giant`, the check widened), and **a moment**: in 3D the giant
  bursts into a pile of its fruit on the bed (a still pile with calm motion), said in the live region; the window's card
  ("A giant pumpkin! 180 pumpkins") offers **See it** (closing the window: the camera stays yours) and reminds you that
  Photo works.
- **Friends**: on your island they see the big bed and its giant (`farm_visit_json` and the 3D); in their window, **Field
  / Big bed** too, help only (tricks and picks refused there with words; picks: replaced by stage P, Pick there too); the window's Help all includes it.
- **The window**: **Field / Big bed** (two 44 px buttons with `aria-pressed` and plain status: "Big bed: ripe"); the Big
  bed is **its own view**, drawn slantwise and filling the width (its picture from its model, its own camera), the
  giants drawn at their real size (no 1.7×) in **their own sprite sheet**; its words in the line under it; the same tools
  (Seeds holds giant seeds there; Tend all, Harvest all and Fertiliser include it).
- **3D**: the big bed beside the field with its giant (one model each, in full, within the triangle budget; SIZES.md: a
  giant sunflower about 4 m tall); a speed test (steps67, 74 or 76's way) counts their draw calls. The hotbar's taps
  never plant on it (stage H: "The big bed's giant grows in the Garden").

**The server** (each part its own update, after 44; also in `setup.sql`; held with 42 to 44 until `main` gets the farm
page; the re-run rule: an earlier update run again, every later one again): **update 45 (4d)**: `farm_crops.special`,
`beans`, `base`, `size`, the three precious rows; `farm_rare_crop` (ordinary only); `farm_buy` (precious seeds for
beans); `farm_act` (dig: a precious or giant seed back before it sprouts); `farm_plot_pickable`/`farm_pick` and the
tricks (refused on precious and giant crops); `farm_found` (`precious`, `giant`); the Precious collection's row.
**Update 46 (4e)**: the three giant rows; the plot checks allowing 100; `farm_farms.bigbed` (bought day);
`farm_buy_bigbed(request)` (level, gold, one only; makes plot 100); `farm_act` (plot 100: giant crops only, a giant only
there; the harvest's base fruit and keepsake); `farm_buy` (giant seeds, one held of each); `farm_soil` (plots under 24);
`farm_plot_json`, `farm_json`, `farm_visit_json` (the big bed). Every copy listed in its task.

**The numbers model first** (4d's and 4e's first tasks): the precious crops' sales (the bean bonus), the saving and the
spending child's beans; the giants (seeds, yields, the week), the big bed's price and payback; Node checks against
`grow.js`, the updates' rows and the pretend server.

**Models** (BLENDER.md; ASSET_GUIDELINES.md; collision in each model's script: COLLISION.md): the three precious crops
and Wishing berries' vine (`farm_crops_4.py`), the three giants, their fruit piles and the big bed (`farm_giant.py`), each
tried in the game close up and **the first of each part shown to the product owner** before the rest (as 4b's). Their
sprite cells (`farm_sprites.py`; the giants' own sheet).

**Tests**: the SQL test (45, 46: rows, buying for beans and gold, the rare rotation unchanged, digs, picks and tricks
refused, plot 100's checks, soil never there, friends' view); Node (rows, `grow.js`, the model, the rotation); steps92
(4d: the Precious Shop and its question, buying, growing, safe from picks and tricks, dug before sprouting comes back,
the keepsake and collection; the hotbar with a precious seed last); steps93 (4e: the offer and room, buying the big bed,
put down in 3D and back if gone, Field / Big bed, a giant planted, tended, its size words, harvested in the window and by
a tap in 3D, the pile, the keepsake; a friend's view; Build can't delete it; draw calls).

**Defaults for the product owner to confirm**: the levels (precious 40, 50, 60; giants 30, 36, 45) and bean prices (1,
1, 2); the bean bonus (3 days a bean); the Precious collection's 2 beans back; a giant a week; one giant seed held of
each; the big bed's price rule (60 days of the pumpkin's profit); no soil on the big bed; a "Giant grower" sign for
growing all three giants later, with stage 7's decorations.

**Sources for 4d and 4e**: Stardew Valley (giant crops: a surprise, many of the base crop at harvest; Ancient Fruit as a
precious long crop; Qi gems buying what nothing else can); Animal Crossing (star fragments never lost to others);
Hay Day and Township (a special plot bought with coins as a gold sink; visitors only help); Disney Dreamlight Valley
(moonstones; its rotating premium shop: what not to do) and Grow a Garden (continuous growth and weight shown; its
timed restocks of rare seeds: what not to do); real giant-pumpkin contests (the size said); the UK Children's Code
(standards 5 and 13).

**The 4d/4e plan's reviews (23 December 2026)**: a design review (1 Blocker, 6 Major, 5 Minor) and an industry review (0
Blockers, 5 Major, 6 Minor, 4 Nits). Taken in above: plot 100 against the checks that said 0 to 23, and soil never there
(B1); the weekly rare seed leaving special crops out (M2); `special`, `beans`, `base`, `size` and every list's rule (M3);
the giant's harvest as base fruit, its kind, `farm_found` (M4); one gold rule set, a week each, the example's numbers
(M5, industry M3, m6); the beans as a bonus, the spending child played, the honest question, the keepsake (M6, industry
M2); friends' view and help, tricks refused (M7, industry M4, M1); digging rules (industry M1); the giant growing daily,
its size said, the 3D moment and See it, harvest by a tap in 3D (industry M5: the product owner); the bed beside the
field with room checked first, put back, one marked (m8); the Big bed's own view and sprite sheet (m9); no walking onto
the bed, hotbar taps never plant there, weeds scaled, draw calls tested (m10); the star mark and the order in the
hotbar, one giant seed held, the vine, the warehouse's words (m11, industry m7, m8, n2); the fixed Shops and no nudges
(industry m9); fast fertiliser on giants listed (industry m10); what you're saving for shown (industry m11); the names
(the product owner: not another game's); the levels within a year (industry m6); the Code's standards cited right.

### The contract: stage L (no daily limits: as many as you have; written 23 December 2026)

**The product owner's ask and answers** (23 December 2026): "make it that all things doesn't need days to place more
instead is how much you have like the fertilizer, worms, weed": **every daily limit in the farm goes**, each thing
limited by **how many you have**; **weeds and bugs become things you buy in the Shop** (with farm gold); **changing farm
gold into Sunrise coins keeps its daily room** (it protects Sunrise's own coins); **the ranch's goods come from the grass
you feed** (stage 5's contract). Gifts that give something each day (the day's gift, daily tasks, the gems day's rare
seed, the weekly golden bean) stay: they give, they don't limit.

- **Fast fertiliser**: no "3 a day": use as many bags as you have (one crop at a time, asked first, as before; not on a
  crop with under half an hour left; the big bed's giant too, as now). Its tool shows how many you have ("Fast fertiliser
  (4)"); "2 left today" goes. The money PRD's list gains a note: with no cap, a child's saved gems can speed many crops at
  once (to check again before gems can ever be bought).
- **Weeds and bugs (tricks)**:
  - The Shop's **Tricks** part sells a weed (`trick.weed`) and a bug (`trick.bug`) for farm gold (Buy 1, Buy 5), **priced
    by your level as dog food is** (about half an hour of one plot's gold: the levels' rows gain `trick`). It shows once
    you have a real friend (friends a day, both played: the rule tricks have now); before that it says when it opens. Its
    words: "A joke on a friend: they'll see it was you, and they lose a little of that crop if they don't pull it."
  - Putting one on a real friend's young crop **uses one from your bag**. The tools show how many you have ("Put a weed
    (4)"); with none the tool says only "You have no weeds" (no pop-up to buy).
  - What protects the friend's crop stays as built: at most 3 tricks on one crop, one weed and one bug from you on a crop,
    only in its first half, never on precious or giant crops. **New**: only on crops of half an hour or more (as natural
    problems: a trick on a 2-minute radish is gone before anyone sees it).
  - Tricks are **never a setting** (the product owner, stage 3b): Block is how a child stops a friend's tricks. The farm's
    log groups a friend's tricks on one line ("Sam: 6 weeds, 6 bugs") with **Block** beside it (Sunrise's own block), and
    Report where Sunrise has it.
  - **A trick gives nobody XP** (as now: pulling one gives none), so bought tricks can't become XP between two friends;
    tricks never count for tasks, get no "Now open", aren't listed in the warehouse (their counts are on the tools and in
    the Shop) and are never sold (`farm_sell` refuses them).
- **XP**: no daily cap on tending's XP (30) or helping's (30): 1 XP for each natural problem fixed, on your farm or a
  friend's. A quick try of the model (23 December): tending's XP without the cap moves every hour's level 40 from day 191
  to day 187, and once a day's not at all (its crops are ripe before it's back).
- **What stays**: the coins exchange's daily room; (stage 5c) brushing a friend's animal once a day (a brush costs
  nothing, so there's no amount to limit it by); the gifts that give each day (the day's gift, daily tasks, the week's
  rare seed, the golden beans); a friend's thank-you once a day; the real-friend rule (friends a day, both played); dog
  food bought up to 28 days ahead; picking's per-crop rules.
- **Every place a daily limit lives** (each changed in its task): `grow.js` (`TEND_XP_DAY`, `HELP_XP_DAY`,
  `FAST.perDay` and their words); the model (`FAST`, `GEM_ITEMS`' "at most 3 a day", `RULES`, the helper); the page
  (`farm.js` refusing a 4th bag itself, "N more left today", "no more helping XP today"; `panels.js`' "3 a day"); fake.js;
  update 47's functions; the tests that check them (the SQL test's `help_xp_left` and "three today", Node's caps,
  steps88's "2 more today").
- **The model first** (TL.1):
  - **Tending XP for every player** (1 for each natural problem fixed, no cap) and **helpers**: "every hour, helps 10
    friends" and "once a day, helps 20 friends" (each friend a once-a-day farm at their level, its problems shared by its
    helpers). Checks kept: every hour reaches level 20 in at least 0.6 × twice a day's time; a helper reaches level 20 in at
    least 0.75 × once a day's time; a helper's gold at most 1.15 × once a day's. If helping is too quick, each problem
    fixed on a friend's farm gives a share of an XP (in hundredths, as crops' XP; worked out by the model, never a daily
    cap), said in the Result.
  - **Fast fertiliser without a cap**: the all-gems player spends as it goes; new, a saver who keeps 30 days of gems and
    spends them at once on its giant and precious crops. Checks: at most 15% more for anyone (weeks 1 to 4 taken
    together: a burst lands in one week), every hour with it at most 1.35 × twice a day with it; the gold a gem buys at its
    best use printed (for the money PRD).
  - **Tricks**: each level's price printed beside what a trick takes from the friend at most (5% of one crop).

**The server: update 47** (after 46; also in `setup.sql`; held with 42 to 46 and run with them; the re-run rule; it
starts from 46's functions): the items check gains `trick.weed`, `trick.bug` (update 42's three checks made `not valid`
first, so 42 can run again while tricks are held); `farm_levels.trick`; `farm_log.kind` (a trick's weeds or bugs, for
the grouped line); `farm_json`'s `tricks_open`; `farm_buy` (tricks for farm gold, between real friends only, no task
count); `farm_trick` (uses one from your bag, last of its checks: "You have no weeds" / "You have no bugs"; refuses crops
under half an hour; its answer with your items); `farm_act`'s `feed_fast` (no daily count; `left_today` gone) and tend (no daily
XP cap); `farm_help` (no daily XP cap); `farm_visit_json`'s `help_xp_left` gone; `farm_sell` refuses tricks (its pattern
already does: tested). Every copy listed in its task.

**Before update 47** (the preview shares one database with the live site): the page follows what the server sends (the
Tricks part only when the levels have `trick`; a trick tool with no count when the server doesn't send one; no word about
helping XP either way); fake.js's `FB.farmLimitsOn` plays the old server, and steps94 checks both.

**Tests**: the SQL test (a fourth and a tenth fast bag on one day used; tricks bought, used from the bag, refused with
none and on a crop under half an hour, the crop's 3 kept, no XP for pulling one, never sold; tending and helping past 30
XP in a day); Node (the model's checks; `grow.js` against the rows); **steps94** (the Tricks part, buying, the count on
the tools, a trick used from the bag, "You have no weeds", the log's grouped line with Block; fast fertiliser past 3 in a
day; before update 47). (Stage L takes steps94, stage S steps95, the ranch steps96 and 97.)

**Defaults for the product owner to confirm**: a trick's price (about half an hour of one plot's gold at your level);
tricks only on crops of half an hour or more; no review queue for a friend who tricks one child again and again (Block
covers it; asked again when Sunrise's moderation is planned).

**Stage L's plan reviews (23 December 2026)**: a design review (6 Major, 4 Minor, 1 Nit, with stage 5's changes) and an
industry review (4 Major, 6 Minor, 1 Nit). Taken in above: tricks give no XP, as built (design M1, industry m2); no
"tricks allowed" setting, and rare crops stay trickable as built (design M2, industry M1); tending and helping XP modelled
without caps, never quietly capped (design M3, industry m4); fast fertiliser's saver and gold a gem (design M4, industry
m5); griefing: the grouped log line with Block, the Shop's honest words, sold only between real friends (industry M2,
m1); tricks priced by level, no tasks, no "Now open" (industry m1); half an hour or more (industry m3); every place a
limit lives and what stays (design m9); the numbering and the old-server fallback (design m10); `help_xp_left`'s home
(design nit). Stage 5's findings are in its contract.

### The contract: stage S (the Shop's tabs, the Rare tab and special plants; written 23 December 2026)

**How it came about** (the product owner, 23 December 2026): "when i harvest thing like tomato and potato why do i lose
the whole plant". A first plan (stage R: eight fruiting crops harvested 3 times) was reviewed, then replaced by the
product owner's answer: **"these type of plants should be expensive and not common. only one at different stage, early
game, like first month, or reach certain levels. how to get? expensive or complete challenge. ... the rare ones should
be special in some ways not just earn more when you sell."** Asked: special by **all four ways** (helps the plots next
to it, gives gifts, looks magical, friends get a gift); **"grapes can be the early one, everyone can get, with weaker
power, like auto regrow, sells more"**; a five-plant draft approved. Then, showing another farm game's Shop ("see how
they do it much better than our design"): **the Shop gets four tabs, Seeds, Pets, Items and Rare, seeds as a grid of
cards** (grade, name, picture, price; locked ones greyed with a padlock and their level), and **special plants and rare
seeds come from the Rare tab, each special plant there only once its challenge is done**. Ordinary Shop crops are
harvested once (tomato, strawberry and the rest, as now). In Sunrise's own look and names, never the other game's.

**The product owner's answers to the second reviews** (23 December 2026): special plants **"once unlocked, it can be
always on sale, or only during the activate period, case by case"** (always on sale for now; an event may sell one only
while it runs, in stage 7); **"rare seed never on discount"**; **"we can have plant of the day, do a special offer only
for regular seeds"**; the Seeds tab shows **your open crops and the next 4 locked**; guard dogs **all in Pets**. The
weekly rare seed (the shimmering kind) stays a free gift, never sold (selling it would let farm gold buy golden beans:
both reviews' Blocker).

**In parts**, each whole and tested, the product owner trying each: **S1 the Shop's tabs and cards** (no server
change); **S2 the Rare tab, special plants' system, grapes and the honey bush, friends' gifts, the plant of the day**
(update 48); **S3 marigolds, the clover patch and the lantern tree**.

**S1: the Shop's tabs and cards** (UI.md first)
- **Four tabs** across the Shop's top (44 px, the pressed one lavender), each a part of the Shop place (never a second
  window): **Seeds**, **Pets** (guard dogs: buying them, which one guards, their food: all moved here from the Friends
  place, which keeps a line "Your guard dog: in the Shop's Pets"), **Items** (the next plot, better soil, fast fertiliser
  for gems, weeds and bugs, the big bed and giant seeds; grass and decorations later), **Rare** (precious seeds for
  golden beans now; special plants in S2). A tab shows only once the server has what it sells (Pets from update 40, Rare
  once there's something in it). Opening the Shop from the places row shows the tab last chosen; every link into the Shop
  opens its own tab (`openPanel("shop", tab)`): a plot for sale → Items; the seed picker's and the hotbar's Buy seeds →
  Seeds; an emptied precious or special slot → Rare. A phone on its side keeps the tabs in view.
- **Seed cards**: the Crop book's tile grid (`auto-fill`, about 96 px each: 3 across at 375 px, 4 from 600 px), each card
  a button: the crop's picture from the sheet, its name, its grade, its time ("overnight"), its price short ("800K"; in
  full on its buy card and in its name), "You have 3"; **your open crops, then the next 4 locked** (the picture dimmed,
  a padlock and "Level 31" in full contrast; a tap says "From level 31"), then a line "50 more crops to come". Tapping an
  open card shows its buy card in place (what it gives: sells for, XP, its time; Buy 1, Buy 5, Buy 10 as your gold
  allows; Back to the cards), focus kept on the button pressed. Keys: arrows across and down the grid as laid out, Home
  and End (one keyboard pattern with the Crop book's); each card's spoken name says it all ("Tomato, grade 1, overnight,
  800 farm gold, you have 3").
- **Everything kept as it works now**: each part's words and questions; before each update the tabs show what the
  server has, as each part does now.

**S2: the Rare tab, special plants and the plant of the day**
- **The Rare tab**: precious seeds (golden beans, as now); **the special plants you've unlocked, always on sale** at
  their price (never discounted); **the special plants still to unlock**, greyed, each with its level, its challenge and
  its progress ("Harvest 60 crops from level 20: 41 of 60"). Some special plant may later be sold only while an event
  runs (stage 7, case by case). No paid refresh, no countdowns, no dots.
- **The plant of the day** (the Seeds tab's top): one ordinary crop open to you at half price for the farm's day, by a
  fixed turn (never random; never a rare, precious or special seed); as many as you like that day; said plainly ("Plant
  of the day: carrots, half price"), no countdown or badge.
- **The special plants** (names our own; challenges and numbers the model's, so every way of playing finishes each in
  normal play within about a month of its level):

| Plant | From level | Challenge (counted from that level) | Its power on the plots next to it | Harvests |
|---|---|---|---|---|
| Grapes | 10 | harvest 20 crops | none: its grapes sell for more, and it keeps regrowing | 4 |
| Honey bush | 20 | harvest 60 crops | 10% more fruit (said on the harvest: "+2 from the honey bush"); bees about it; its honey sells | 6 |
| Marigolds | 35 | grow 6 kinds of crop | 20% more XP at the harvest (weeds and bugs still come, with their XP); its flowers sell | 6 |
| Clover patch | 50 | 5 lucky harvests | luckier (× 1.5); its clover sells | 6 |
| Lantern tree | 65 | harvest 200 crops (was 300: the model's, S2) | none: each harvest also gives seeds (a listed gift, never a chance); glows at night | 6 |

- **One planted at a time** of each (spare seeds may be held), so powers never stack. Each harvest a day apart (21 hours:
  the "once a day" rhythm), then the plant is **done** (the plot empty); planting another takes another seed.
- **Priced to pay back**: a special plant's seed costs much more than an ordinary seed, and less than its harvests and
  power bring over its life for every way of playing, against what that plot would earn with an ordinary crop (the
  model's). **Its seed never comes back when dug up** (asked first, naming the harvests left), so a power can't be moved
  about by planting and digging.
- **"Next to it"**: the bought plots sharing a side with it in its bed (2 or 3; never across a path; never the big bed);
  shown on the field when you hold its seed or tap it ("Helps the 3 plots beside it": outlined in its colour; in 3D
  too). **A crop planted next to it while it stands there gets its power** (its seed planted counts; in one call the
  special plant first), worked out at that crop's start (as the soil's tier); a crop planted before it doesn't; the
  plot's words name the power ("Honey bush: 10% more fruit"); a plot next to two special plants has both.
- **Safe**: friends never pick it (replaced by stage P: they can) or play tricks on it ("Special plants are only their owner's"); no fast fertiliser on
  it; ordinary fertiliser works; no luck roll on its own harvest.
- **Friends' gift**: each real friend visiting can take one small gift **from each of your special plants, once in its
  life** (one a friend a plant (S2's model: one a crop was too much); never a daily reset): seeds of their grade's day crop, given by the game (you lose nothing); your
  log says so; the plant shows a small gift sign during a visit only (never in the Friends list).
- **The look**: each special plant its own model (honey bush with bees, marigolds' warm glow, the clover's sparkles, the
  lantern tree's glow at night; grapes as now), without its fruit between harvests; a magical edge on its card and plot;
  in the window's sheet and in 3D within the field's budget (one shared effects layer, never a light each; draw calls
  counted); calm motion stills bees and sparkles.
- **Elsewhere**: the Crop book's Special plants row and a keepsake for each first harvest; the hotbar lists special seeds
  last with a mark; grapes leave the Seeds tab (no player holds grapes yet: updates 42 to 47 have run nowhere); Mango and
  Coffee (grades 6 and 7, not on sale yet) crop once; the precious Wishing berries keep their 3 crops (bought with golden
  beans: already rare); R9 says only special and precious plants crop again.

**What S2's numbers model and task review changed** (24 December 2026; said to the product owner with S2's Result):
**"pays back for every way of playing"** can't hold with "at most about 15% more" (an every-third-day player's plot earns
72 hours a harvest with a day3 crop: a special plant would need three times the premium, and five of them break the
cap), so it is read as every crop's label is: **for a player coming once a day or more, a special plant beats its plot's
ordinary crop (its plot earns about 1.5 ×); for everyone its sales are at least twice its seed (never a loss); slower
players are told "Best if you come once a day"** (the model's slower players plant one only when it pays for them, and
mostly don't). **Friends' gifts one a friend a plant** (its whole life), not one a crop (with every friend's plants
standing, one a crop paid a player helping 20 friends 1.19 to 1.28 × once a day; one a plant 1.09 to 1.15), a seed of
your grade's day crop. **The lantern tree's challenge: 200 harvests** (300 took an every-third-day player 38 days and a
weekends-only one 42; 200 takes under a month). **Update 48 holds all five plants' server rules** (so S3 needs no
update of its own and the ranch keeps 49 and 50); S2's page shows grapes and the honey bush, S3 the other three with
their models. Special plants never help each other.

**The numbers model first** (S2): the special plants' rows, their seed prices, harvests and goods, their powers' worth,
the challenges' targets, the plant of the day, the friends' gifts (a player helping 20 friends takes gifts from
theirs): checked: each special seed pays back within its life for every way of playing; a player with all five at most
about 15% more than without; every hour at most 1.35 × twice a day with them; no player less than 0.95 × without (weeks
1 to 4 together, then each window); gems and beans unchanged; each challenge done by every way of playing (with or
without friends) within about a month of its level; the plant of the day worth at most about 3% to anyone.

**The server: update 48** (S2; after 47; also in `setup.sql`; held with 42 to 47 and run with them; the re-run rule;
the ranch is 49 and 50): the special plants' rows (`special: 'plant'`, power, harvests, challenge and target), grapes'
row, Mango's and Coffee's; `farm_plant_of_day(day, level)` (as the gift's week); `farm_buy` (a special plant: level and
challenge done; the plant of the day's half price); `farm_act` (one planted at a time; a special seed never refunded;
powers given at a neighbour's start while it stands; no fast fertiliser on it; its harvests); `farm_trick` and picks
refusing it with its words; `farm_take_gift(friend, plot)` (a real friend, one a crop); the plot's JSON with its powers;
`farm_json` with the challenges' progress and the plant of the day; `farm_visit_json` with the gifts you can take.

**Tests**: S1: steps83 (its rows, Buy, focus, the next 4 locked), steps86 (the guard dogs in Pets), steps88 (corn's
card), steps90 (which tab opens), steps84 and steps85 (every tab at a phone's size, upright and on its side); S2 and S3:
the model's checks; Node (rows, the plant of the day by day, "next to it"); the SQL test (a challenge opening a plant,
always on sale, one planted, a seed never refunded, a power given at a neighbour's start, a friend's gift once a crop,
picks and tricks refused, no fast fertiliser, the plant of the day's price); steps95 (S2) and its S3 checks.

**Defaults for the product owner to confirm**: the five, levels, challenges, powers and harvests; the plant of the day
at half price; the friends' gift one a friend a crop, seeds only. **The marigolds' power** (the product owner, 23
December 2026: "no weeds or bugs ... is useless, weeds and bugs when you clean them you get xp"): **20% more XP** for the
crops beside them, so the three powers differ: fruit, XP and luck.

**Changes from the approved draft, from stage S's reviews** (round 1: a design review, 1 Blocker, 6 Major; an industry
review, 1 Blocker, 4 Major. Round 2: a design review, 2 Blockers, 4 Major, 6 Minor, 2 Nits; an industry review, 1
Blocker, 2 Major, 5 Minor, 1 Nit): the lantern tree gives seeds, never gems or a golden bean, and rare seeds stay a gift
(gold must never buy gems or beans: the Blockers); a seed priced to pay back within its plant's life; the honey bush
gives 10% more fruit, not faster growing (faster only helps those who come often); the friends' gift one a friend a
crop, seeds only (no daily reset, no fertiliser); special plants always on sale once unlocked, no daily offers (the
product owner's answer to round 2's Majors: daily offers pay daily logins); challenges every way of playing finishes,
counted from the plant's level; a special seed never refunded when dug, so powers can't be moved about (round 1's design
M1; round 2's m4 on timing); safe from picks and tricks, no fast fertiliser; grapes keep 4 harvests; marigolds give 20% more
XP, not fewer weeds and bugs (the product owner: pulling them gives XP); Mango and Coffee crop once; every Shop part and link given its tab, guard dogs to Pets, the
next 4 locked cards (round 2's design M2, M3, the product owner); the tests named (M4); the buy card in place, the grid
the Crop book's, contrast kept on locked cards, short prices, "You have 3", the harvest naming its power's gain (the
Minors).

### The contract: stage 5 (the ranch: R26 to R29, grade 4's crops; written 23 December 2026)

**The product owner's answers** (23 December 2026, two rounds): the ranch is **a paddock beside the field** (your
animals in it in 3D, and the ranch in the farm window); **animals stay and keep giving** (never sold); **new animals of
our own: cute real animals** (chickens, ducks, sheep, cows, pigs, alpacas made cute: round bodies, big heads, short legs,
the farm's painterly colours; they bob, waddle and hop, never a realistic walk); **grass is a crop**; **goods from the grass you feed** (the product owner, stage L: "how much you have, not days": each
animal turns grass into goods at its own pace, as much as it's fed, kept till collected: grass is the only limit, so once a
day, every hour and weekends all get about the same; earlier "a day's goods, kept a week", replaced); **a meadow to
swap with** (extra animals live happily in a meadow: no goods, no feeding; swap who's in the paddock any time); **pet
them, and pick names** (a tap pets; names from a list, never typed; one favourite).

**In parts**, each whole and tested before the next, the product owner trying each: **5a1: the paddock, grass, chickens
and ducks** (the ranch working end to end on two kinds); **5a2: sheep, cows, pigs, alpacas and room**; **5b: giant
goods, acorns and the travelling merchant** (R27, R29); **5c: friends on the ranch** (R28); **5d: grade 4's crops** (R9:
levels 41 to 55). 5b to 5d each get their own contract, with the product owner's answers, before their tasks (noted for
them now: R27's "sold for acorns" can't be an animal (never sold): a giant **good** by earned luck, its odds shown, never
for gems; the merchant's stock changes **by days of play**, never a clock (stage M: by the clock at random, the product owner's later choice), each thing back within a stated cycle, no
countdowns; friends only help animals (feed, pet, clean), any share a thank-you on top, never taken from the owner).

**The ranch's rules (5a1 and 5a2)**
- **The paddock** (`garden.farm_paddock`, an island thing marked `ref: "r"`): a fenced paddock (open rails about 0.8 m,
  so a chick shows through) on earth and straw with a trough and a shelter, about 6 × 5 m, **from level 15**, bought in the
  Shop for farm gold; put down beside the field as the big bed is (the field's search anchored on the field; the field and
  big bed stay; room checked before it's sold; put back if gone; one marked; Build moves and turns it, never copies or
  deletes it: `isFarmBed`); **one solid collision box over it to fence height** (nobody walks in among the animals: they're
  seen and tapped over the fence); whoever stands where it goes is moved out first (and the big bed's placing does the
  same); Build's own tray animals in its way move aside. Its final size from the start: room upgrades are things you see
  inside it, never a bigger paddock.
- **Animals** (`farm_animal_kinds`, the model's rows): **chicken** (level 15: eggs) and **duck** (17: duck eggs) in 5a1;
  **sheep** (20: wool), **cow** (24: milk), **pig** (28: truffles it finds), **alpaca** (32: fleece) in 5a2; each bought
  **young** for farm gold, **grown in 3 days** whether fed or not (drawn smaller), never sold, never sick, never lost.
- **Names**: each animal gets a name **chosen from a list** (a few suggestions, "New names" for more; never typed: friends
  will see them in 5c), changed any time; **one favourite** (listed first; it comes to the fence when you stand by it). Its
  name in its button and the live region ("Clover laid 3 eggs").
- **Goods from grass**: each **grown animal in the paddock** turns grass into its goods **at its own pace** (each kind's
  seconds a good and how fast it eats, the model's: a chicken an egg about every hour, a cow milk every few hours…)
  **while there's grass in the trough**, its goods **kept till collected** (in its nest or bucket); collected any time
  (Collect all in the window, or a tap on the animal in 3D). No day counts anywhere: grass is the only limit.
- **The trough**: a store of grass (`farm_farms.trough`); **Feed** puts grass from the warehouse into it (all you have, or
  some); a grass harvest offers "Put it in the trough" at once; the paddock's grown animals eat from it together till
  it's empty; young animals and the meadow's don't eat. The trough's hay is drawn at its level in 3D and in the window.
  A new paddock starts with some grass in its trough.
- **The trough's sums** (one way, the same in `grow.js`, the SQL and fake.js; checking often never gains or loses a good):
  - Grass is eaten **continuously**: each grown animal in the paddock at its kind's rate, while the trough has grass.
  - Stored as whole numbers: the trough in small units (60,000 to a grass, so each kind eats a whole number of them a
    second), each animal's progress toward its next good in seconds, and `settled_at`.
  - A settle runs from `settled_at` to now **in pieces**, each ending where something changes: a young animal grows up
    (no write happens then, so the settle cuts there itself) or the trough empties (at the last whole second it can feed
    everyone eating; what's left, less than a second's eating, stays). Within a piece each eating animal's progress grows
    by its seconds and the trough falls by their rates × the seconds; goods are progress ÷ the seconds a good, rounded
    down, the rest kept toward the next.
  - **Settled before every write** that changes who eats or how much there is (Feed, buying, swapping, room, collecting)
    and by `farm_get`; never by a read alone (a friend's visit). So a time the trough stood empty gives nothing, even when
    Feed comes later; the window says what happened ("The trough ran out on Tuesday: 9 eggs while the grass lasted").
  - Tests: settling at random cut points gives exactly what one settle gives (`grow.js`, the SQL and fake.js).
- **Never a sad animal** (stage 5c's one exception, the product owner's: a friend's mosquitoes slow an animal for a while;
  it still never looks sad): an empty trough changes nothing you see: animals graze, nap in the shelter and play as always,
  never at an empty trough; no "hungry" word or icon anywhere; the window says only "Trough empty: grow grass to fill it"
  (and "Grass for 3 days"); filling it gives a small happy moment (hearts; still with calm motion).
- **Petting**: a tap on an animal with nothing to collect pets it: hearts, a little hop and its sound (the product owner,
  23 December 2026: **a soft cluck or quack made in the browser, on by default, with an "Animal sounds" switch of its
  own in World's settings**; a collect makes its sound too; none ever plays to call you back); no gold, XP, counter or
  decay. A visiting friend's tap pets too.
- **The meadow**: the paddock holds **4 animals at first, 10 at most** (room bought in the Shop: a bigger shelter +2
  (level 18), a hay barn +2 (26), a second shelter +2 (34): things you see in the paddock); animals beyond the room live in
  the **meadow** (shown in the window: no goods, no eating, happy; "In the meadow", never "sent away"); **swap** who's in
  the paddock any time; buying an animal with the paddock full puts it in the meadow (said first).
- **Grass** (`veg.grass`, `special: feed`): a **once-a-day crop that grows back** (3 cuts, as grapes; no luck roll), so one
  or two plots feed a full paddock; **its seeds in the Shop once you have the paddock** (the product owner, 23 December
  2026: nobody buys food for animals they don't have); its harvest goes to the warehouse and from there to the trough; **never sold** (not in
  Sell all; `farm_sell` refuses it), safe from friends' picks (replaced by stage P: a picker with a paddock can) and tricks; a bale of grass in the Shop (farm gold) goes
  straight into the trough, **priced above what its goods sell for** with any animal (a help for a child who forgot,
  never a way to turn gold into more gold: the model checks it). Its own model (a tuft of long grass).
- **Goods** (`goods.<name>`: egg, duck_egg, wool, milk, truffle, fleece): items the warehouse lists and sells (counting for
  "sell" tasks), their first of each kind in the Crop book's Ranch row; `itemOf` and the server's items check gain them;
  every list says what it does with goods and grass (the warehouse's pictures, Sell all, the Crop book, "Now open"
  naming animals, tasks, the hotbar (grass seeds plant from it as any; goods never), the rare rotation (never grass)).
- **The window**: **three views, Field / Big bed / Ranch** (each shown once yours; short statuses so they fit 375 px). The
  Ranch: the paddock's picture at its top, then **a card per animal** (its picture, name, the favourite's star, "3 eggs
  ready" or "Grown in 2 days"; Collect, Pet; 44 px), the trough ("Grass for about 3 days"; Feed), Collect all, the meadow's
  list with Swap; the Shop's **Ranch** part (the paddock, animals open at your level with their goods, room); a phone on its
  side laid out too.
- **3D** (`features/garden/ranch.js`, as `bigbed.js`): the paddock with its animals moving gently about it (one
  instanced layer per kind, one material each; rigid bob, waddle or hop by kind; turning at the fence; resting in the
  shelter; a fixed bounding sphere the paddock's size so taps and culling never miss a moving animal); an animal with goods
  waiting **carries a small bubble as it moves** (its good's picture, one atlas layer, the tap target at least 44 px, no
  pulse: goods build up all day, so animals never stop to wait); the favourite comes to the fence when you stand by it;
  a tap on your own animal collects (or pets); with calm motion animals stay in place, idle. **At most about 14
  draw calls** for the ranch; steps96 counts them. The hotbar never plants on the paddock (as the big bed).
- **No nudges**: no counts on the Dashboard's Farm card, no badges, no notifications, no "come back" (Children's Code 5,
  13).

**The server: update 49 (5a1) and 50 (5a2)** (after 48, stage R's; also in `setup.sql`; held with 42 to 48 until
`main` gets the farm page; the re-run rule: 49 starts from the latest copies (47's `farm_json`, `farm_visit_json`,
`farm_act`, `farm_trick`; 42's `farm_sell` and `farm_count`; 41's `farm_get`)):
`farm_animal_kinds` (kind, name, young name, level, price, good, its seconds a good, how fast it eats (the trough's units
a second), good's price, part); `farm_animals` (owner, n, kind, name, favourite, bought, in_paddock, goods, progress
(seconds toward its next good); 5b's giant goods need no column: rolled at collecting); `farm_farms.paddock_room`, `trough` (bigint, 60,000 to
a grass), `settled_at`; `farm_crops.special` allowing `feed`; the items
check gaining `goods.<name>`; `farm_counts`/`farm_totals` gaining `collect`, `trough`, `animal`, `kind:` allowing goods;
functions `farm_buy_paddock`, `farm_buy_animal`, `farm_name_animal` (from the list, checked), `farm_swap_animal`,
`farm_trough` (grass into the trough; never called feed: that's fertiliser's), `farm_collect`, `farm_buy_room`; the settle
(`farm_ranch_settle`, the pieces above) in `farm_get` and first in every ranch write; `farm_json`/`farm_visit_json` with the animals, trough and goods; `farm_sell` (goods; never grass). Which ranch
actions count as a played day is said in the task.

**The numbers model first**: grass's row (a day, 3 cuts); each animal's price, its goods and their price;
the paddock and room prices; each kind's seconds a good and how fast it eats (no day counts); played by every kind of
player with the ranch, each feeding all the grass it grows when it comes: its income at most about **25% of the
field's** for each; **the same goods for every way of playing, given the same grass** (every hour at most 1.3 × once a
day, weekends close to once a day: a weekend child fills the trough for the week); a **bale-only player** (no grass
grown, every bale bought) never ahead of not having a ranch (a bale's goods sell for less than the bale, with every kind);
an animal paying back within about 2 weeks of being fed; grass's plot-days counted against the field; the levels reached
in the first months of once a day; Node checks against `grow.js`, the updates' rows and the pretend server.

**Models** (`farm_ranch.py`; checked close up by me, the product owner's "you can check if image ok"): the paddock (fence
with its collision box, earth and straw, trough, shelter; the room upgrades' parts), the cute animals (one material each,
young drawn smaller; 5a1: chicken and duck), the goods' pictures, the grass tuft; their sprite cells and the paddock's
slanted picture.

**Tests**: the SQL test (rows; the paddock, animals, names, swap, grass into the trough and its settle (feed, buy one half-way,
collect, 5 days away: goods while the grass lasted, then none), never while the trough's empty, collecting, selling,
grass never sold; settling at random cut points the same as one settle); Node (rows, `grow.js`'s ranch sums: grown,
goods from the trough, how long it lasts, random cut points; the field, paddock and big bed all fit beside each other on
new islands, bought in either order); steps96 for 5a1 and steps97 for 5a2 (the paddock bought and put down; animals
bought, named, grown, fed; goods kept and collected in the window and by a tap; petting; the meadow and swap; before
update 49 nothing new; draw calls; a phone's size).

**Defaults for the product owner to confirm**: the paddock from level 15; the animals' levels, goods and paces; 3 days to
grow; how fast each kind eats; a bale's price; 4 animals at first, 10 at most; the ranch about a quarter of the field's income; no gems
anywhere in the ranch.

**Sources for 5**: QQ Classic Farm's ranch (what the PRD asked for, never its names or look); Stardew Valley (the coop and
barn, hay from a silo every day, products waiting till collected, names when bought, petting: never its friendship decay);
Hay Day (products, animals never lost); My Singing Monsters (goods building up to a limit); Adopt Me (neglect only pauses);
Neopets and Tamagotchi (what not to do: hungry, sad pets and the guilt; Turkle, *Alone Together*); Pokémon's boxes (who's
out, swapped any time); Animal Crossing (cute, round); the UK Children's Code (standards 5 and 13).

**Stage 5's plan reviews (23 December 2026)**: a design review (1 Blocker, 7 Major, 8 Minor) and an industry review (1
Blocker, 4 Major, 5 Minor, 2 Nits). Taken in above: goods that reward checking often (both Blockers: the product owner's
"a day's goods, kept a week"); the trough fair to every rhythm, its sums in whole seconds and settled only on writes, young
and meadow animals not eating (M2, industry M2); never a sad animal (industry M3); petting and names (industry M4: the
product owner); choices that can't be undone (both: the product owner's meadow); the server's names and checks (counts,
`kind:`, never "feed"), goods in `itemOf` and every list (M3, M4); grass a day crop that grows back, never sold, its own
special (M5, industry m6); the 3D system (instanced, one material, fixed bounds, a bubble atlas, a draw-call budget: M6);
the collision box, moving people out, tray animals (M7, m12); the paddock's fixed size and visible upgrades (M8, industry
m7); the window's three views and cards (m10); taps and the hotbar (m11, industry m8); no nudges (industry m9); fit for
5b to 5d (m14, industry's outline notes); the split into 5a1 and 5a2 (16). **Again with stage L** (the same two
reviews as L's): goods from grass at each kind's pace, the trough's sums in pieces (continuous eating, whole units,
growing up and emptying as cuts, settled before every write, random cuts tested: design M5); no day counts left in the
server and the model (design M6, industry M4); bales priced above their goods and a bale-only player (design m7,
industry M3); animals with goods keep moving (design m8); the hay drawn, "Put it in the trough" and "while the grass
lasted" (industry m6); the numbering after 47 (design m10).

### The contract: stage 5b (giant goods, acorns and the travelling merchant: R7, R27, R29; written 24 December 2026)

**The product owner's answers** (24 December 2026, two rounds): **"giant" is a giant good**, never an animal (animals are
never sold): now and then a collected good comes out giant, **earned by play, its odds shown, never for gems**; **acorns
come from giant goods** (only by play, never bought); **the travelling merchant sells rare seeds, rare animals, paddock
decorations and island things for Build**, its stock changing **by days you play** (never a clock; stage M later: at random times by the clock, the product owner's choice), each thing back
within a stated cycle, no countdowns. After the plan's reviews: **a slow grass**, so a ranch (and so acorns and the
merchant) pays for every way of playing; the merchant's things cost **acorns plus some goods** (R29's "swaps farm and
ranch goods and acorns"; a rare seed acorns only); the merchant is **in the farm window only** (no cart in 3D).

**In parts**, each whole and tested, the product owner trying each: **5b1: long grass, giant goods, acorns, the merchant
with rare seeds** (update 51: the economy and the played-day rule first); **5b2: paddock decorations** (update 52);
**5b3: rare animals and island things for Build**: a contract of its own before its tasks (it changes the core: Build's
catalogue reads `game.owned`, the Sunrise Shop's; a core request, and never a stand-in for Sunrise coins).

**Long grass** (5b1)
- `veg.long_grass` (`special: feed`, as grass): **a week's crop, cut 3 times**, a week's grass a cut (84: the model's;
  built as a week's, not 3 days: a 3-day crop gave a weekend player one cut a week), so a player who comes at weekends or
  every third day runs a paddock too (every third day about 9 grass a day a plot against a daily player's 12). Its seeds once you have the paddock; never sold, never lucky, never tricked
  or picked (picked: replaced by stage P, by a picker with a paddock); its own model (a taller, seeded tuft) and its cut. **Every feed puts both grasses in the trough** (a long
  grass is a grass in the trough: the same units).
- The model plays **every rhythm with a ranch** and checks ranch gold and acorns against the same floors as the field's
  (weekends at least 0.5 × once a day, every hour at most 1.3 ×).

**Giant goods** (5b1)
- **When**: rolled by the server **when a good is collected** (one roll a good, whenever it's collected: checking often
  or rarely gives the same; never seen early; the page never works it out): **each good 1 in 50**, and **sure when 74 of
  that kind haven't been** (the 74th of a kind without one always is: a count per kind, so a sure giant can't be steered
  onto a dearer kind): on average about 1 in 39, said that way ("Each good 1 in 50. On average about 1 in 39: the 74th
  of a kind without one always is."), in the collect's card and "How luck works" (4c's one place for every chance). The Ranch view says
  each kind's count plainly ("Chickens: a giant egg for sure within 12 more"), as golden crops' count is said. A
  function of its own for the roll (`farm_giant_roll()`, replaced in the SQL test). Friends' care raising the odds is
  5c's: the odds shown will always include it, and a player without friends never falls below them.
- **What**: its own item (`goods.egg~giant`: "Giant egg") in the warehouse, selling for **2 ×** its good (the model: giants
  add at most about 5% to the goods' gold); **acorns at once** by its kind (a cheap good's few, a dear good's more: about
  the same acorns a grass for every kind, the model's); its first of each kind a keepsake on the Crop book's shelf
  (`farm_found` crop `goods.egg`, what `giant_good`: never 'giant', the giant crops'). Said plainly ("A giant egg! +2
  acorns"); several in one Collect all: one card naming them all; a 3D tap: the live region, and a short gold pop over the
  animal (the bubble layer's own slot, after the collect's answer). Counted as its good for the Crop book and tasks.
- **Never bought**: nothing bought with gems gives, grows or speeds grass, bales, goods, giant goods or acorns: **fast
  fertiliser refuses both grasses** (as special plants: the server and the page); a gem gift pack never holds grass,
  bales or acorns; an event's acorns only on its free side (stage 7). Bales are farm gold, dearer than their goods (5a1):
  the model checks a bale-only player gets at most about a grower's acorns a year, for every rhythm (1.2 ×: a full trough always, at a gold loss). Added to R5's list for the money PRD.

**Acorns** (5b1)
- A money of their own in the farm's wallet (`farm_wallet` and `farm_ledger` gaining `acorns`; never below zero; the
  ledger says where each came from); in the top bar once you've had any (0 shown then); only from giant goods (and stage
  7's free event rewards); spent only at the merchant; never turned into gold, gems or Sunrise coins; a friend's visit
  never shows yours.

**The travelling merchant** (5b1)
- **When**: by **the days you open your farm** (from when you have the paddock; counted by the server when the farm opens,
  so the merchant never appears or goes mid-visit, and an away day opened and closed still moves it on; the task review
  (5b1)): day p (from 1): visit v = ⌊(p − 1) / 3⌋, **here when (p − 1) mod 3 < 2** (2 of every 3 days you open it). A
  long gap counts as one; twice a day counts once. **Each visit's stock is fixed when it starts** (the next visit's chosen
  then too), so a level-up mid-visit never changes it and "what it will bring" is exactly the next visit's.
- **Where**: the Shop's last tab, **Merchant**, shown once you have the paddock: while it's here its stock; while it's
  away "Away today: back the next day you play" and **what it will bring** (the turn shown a visit ahead, as the day's
  gift is: never a countdown, badge, dot or "last chance"). A line in the Ranch view while it's here ("The merchant is
  here: in the Shop's Merchant tab"), for phones where the tab row scrolls. No cart in 3D.
- **Stock (5b1)**: **a rare seed** (4c's shimmering kind: the visit's crop by a fixed turn over your open crops, as the
  weekly gift's), for acorns only, **as many as your acorns allow while it's here, one held at a time** (the weekly gift's
  counts): limited by what you have, never by days (stage L). Both days of a visit show the same stock. 5b2 adds
  decorations (acorns plus goods), 5b3 rare animals and island things.
- **4c's rule changes** (the product owner's choice): rare seeds are **never for gold or gems; for acorns at the merchant**
  (R12's words, 4c's, "How luck works"). The model re-checks: rare fruit at most about 2% more income (4c's), golden beans
  and the land tiers' pace for every rhythm (against 4c's), the gold acorns lead to inside the ranch's 1.25 cap.
- Asked first before spending acorns ("Buy rare carrot seeds for 6 acorns?").

**The server: update 51 (5b1)** (after 50; also in `setup.sql`; every copy named in the tasks with the re-run order):
long grass's row; the items check gaining `~giant`; `farm_wallet`/`farm_ledger` money gaining `acorns`; `farm_found`'s
what gaining `giant_good`; `farm_giant_counts` (owner, kind, since); `farm_giant_roll()`; `farm_farms`' merchant
columns and `farm_merchant_open(me)` (in copies of 49's `farm_get` and `farm_buy_paddock`); a copy of 49's `farm_collect`
(the roll, the sure count, acorns, the keepsake); copies of 49's `farm_sell` (giant goods at 2 ×) and `farm_trough` (both
grasses); a copy of 49's `farm_act` (fast fertiliser refusing feed); the merchant's days and fixed stock (above);
`farm_merchant_json(me)` (here or away, this visit's and the next's stock; internal); `farm_merchant_buy(thing, req)`
(only what's in this visit's stock, at the server's price, refused while it's away, acorns, one rare seed held, a
resent request once); `farm_json` gaining `acorns`, `merchant` and each kind's count; `farm_visit_json` never.

**The numbers model first**: long grass's row; giant odds and the sure count; each kind's acorns a giant (acorns a grass
about the same); every rhythm with a ranch (ranch gold and acorns at the field's floors); the steering player gains
nothing (per-kind counts); bale-only acorns at most a grower's; giants at most about 5% of the goods' gold; rare seeds
bought at the merchant: rare fruit within 4c's 2%, golden beans and tiers within 4c's pace; the merchant's prices (a
rare seed within about a week of acorns once a day).

**Tests**: the SQL test (the roll by `farm_giant_roll()` fixed: the threshold and the 74th exactly, per kind; acorns and
the ledger summing to the wallet; giant goods sold; both grasses fed; fast fertiliser refused on grass; the played day:
open on a new day, then act, then buy, the visit the same throughout; twice a day; a long gap; the merchant's turn; a
buy refused when it's away or not in stock; one rare seed held; a resent request once; a friend's visit shows no acorns
or merchant); Node (the model's rows in update 51; the visit rule the same in `grow.js` and the SQL); steps98 (before
update 51 nothing new; long grass planted, cut and fed; a giant good's card, its acorns and the top bar; the Merchant tab
away and here, the next visit's stock, a rare seed bought, asked first; the Ranch view's line and counts); steps84/85
(the Merchant tab on a phone).

**Defaults for the product owner to confirm** (shown at 5b1's try): long grass a week's crop, 84 a cut; 1 in 50 and
the 74th; 2 × a good's price; acorns per kind (1, 2, 3, 5, 10, 8); the merchant 2 of every 3 days you open your farm; a
rare seed 90 acorns (about two weeks of a daily player's: "about a week" sold too many); bales' acorns at most about
1.2 × a grower's (a full trough always, at a gold loss).

**5b2 (paddock decorations): its contract** (written after 5b1, 24 December 2026, within the outline its reviews
passed; update 52):
- **Six decorations, looks only**, opening at the animals' levels and bought once for **acorns plus eggs or duck eggs**
  (the goods every ranch has from its start: the task review found the model's ranches never keep sheep or pigs, so
  their goods would shut a decoration away; the model's): a flower box on the front rail (level 15: 60 acorns and 12
  eggs), a water tub for the ducks by the right fence (17: 75 and 12 duck eggs), a bench in the front-left corner (20: 90
  and 18 eggs), bunting along the front fence left of the gate (24: 105 and 18 duck eggs), a scarecrow at the back (28:
  120 and 24 eggs), a weathervane on the shelter's roof (32: 150 and 24 duck eggs). The goods are ordinary ones from your
  warehouse (a giant good stays yours, to sell at 2 ×); never gems, gold or Sunrise coins. In the paddock's own small
  scale (its huts under 1 m: the scarecrow about 0.75, the bench's seat about 0.2), never a person's.
- **The merchant's turn**: each visit brings, besides its rare seed, **one decoration you haven't got**, open to your
  level, the next after the last visit's in the fixed order above (round again from the first); fixed when the visit
  starts, the next visit's chosen then too (5b1's rule: "what it brings" is what it brings), so each one you haven't
  got **comes back within as many visits as you have decorations left to get, open or not** (a level-up opens one into
  the turn: counting the unopened keeps the words true; said in the Merchant tab: "Each decoration comes round in turn:
  back within 3 visits."). Bought there, asked first ("Buy the bench for 90 acorns and 8 wool bundles?",
  what you'll have left); none left: the tab says you have them all. A level-up mid-visit never changes this visit's or
  the next's.
- **In 3D: merged with the room into one mesh** (one draw call: the ranch stays at 14 at its peak, 15 with the hearts
  for a second): each decoration made in the room's own picture and material (its colours added to the room's: the rooms
  built again, the same look), solid shapes (the room's material is opaque), at its fixed spot in the paddock's metres,
  at most 250 triangles; the room's model and the ones you have merged (the same attributes, indexed) when either
  changes, drawn as one model with the hay at the paddock's own origin and scale (the room too); the merged shape let go
  once the next is drawn, the shared material never. **Each spot kept clear** by a Node check from their built boxes
  (`collide.json`), for every room step: inside the paddock; clear of the huts, the trough, the rest spots, the gate's
  gap and each other; a decoration on the ground is a keep-out box for the animals (its box and 0.3 m: a cow's nose is
  0.47 m ahead of it), the rest spots still reached with all six; one on the fence or above them out of every animal's
  reach (where its middle can walk and its own length) or over its head; in proportion with the cute animals
  (SIZES.md).
- **In the window**: each one you have laid over the paddock's picture after the room's, from the same camera, in a fixed
  order back to front, each spot one no hut hides from the camera (checked in the pictures' script: each rendered with
  and without every room held out, the same); listed in the Ranch view ("Decorations: a flower box and a bench."; never
  empty slots);
  shown to friends (their Ranch view and their island's 3D).
- **The server** (update 52): `farm_decoration_kinds` (the model's rows: id, name, level, acorns, good, goods, sort; read
  by everyone signed in); `farm_decorations` (owner, decoration, at; internal); `farm_farms.merchant_deco`,
  `merchant_deco_next`; copies of 51's `farm_merchant_open`, `farm_merchant_json` (the visit's decoration and the next's: their
  names, acorns and goods, in fields of their own (`deco`, `deco_next`: a page from before 5b2 reads every stock item as
  a rare seed); `decos_left`: all you haven't got, open or not) and `farm_merchant_buy` (a decoration: once; your level; the ordinary goods taken from the
  warehouse; refusals "You have the bench already.", "You need 8 wool bundles for that:
  you have 5."); 49's `farm_ranch_json` copied with the decorations you have (so a friend's view shows them); a farm already in a visit
  given that visit's decoration and the next when 52 runs (never a visit with none shown); run again after a re-run of
  49 or 51.
- **Defaults for the product owner to confirm** (shown at 5b2's try): the six and their spots; their levels (the
  animals'); the acorns (60 to 150) and eggs or duck eggs (12 to 24); one a visit in turn; the model's buyer saving its
  acorns for a decoration before a rare seed.

**5b3 (the merchant's wares: farm things for Build and rare looks): its contract** (written after 5b2, 24 December 2026;
the product owner's answers: "rare looks of the six", "new farm things", Build shows them "locked, says where"; its
two reviews taken in: below):
- **In two parts**, each whole and tried, after stage M: **5b3a: the core's earned things and six farm things for
  Build** (a core request on the core track: [CORE_EARNED_THINGS_PRD.md](CORE_EARNED_THINGS_PRD.md), decision 0012;
  update 55), then **5b3b: the rare looks** (update 56). The core first (the riskiest).
- **The merchant's wares** (never called "finds" or "rare": they're bought, never rolled; the industry review's m4):
  each visit also brings one ware you haven't got, open to your level, in a fixed turn by 5b2's rule (the first after
  the last visit's; fixed when the visit starts, with the next's), in fields of their own (`ware`, `ware_next`,
  `wares_left`: never in the lists an older page reads); bought there, asked first. **The whole turn shown**: every ware
  you haven't got in its order, a locked one with its level; **ask for one to come next** (once a visit: the next visit
  brings it, shown so; the industry review's m6: never a wait because it came round when you were short).
- **Six farm things for Build** (5b3a): a garden wind pump, a straw beehive on its stand, a hay cart, a stone well with
  its roof, a farm sign and a dovecote on a post (not a pumpkin pile: `garden.pile_pumpkins` is one already; no other
  game's names (the industry review's m5)); new models of Sunrise's own (Model Scripts, docs/BLENDER.md), storybook
  nature's look (SUNRISE_NATURE_ART.md), each a prop's budget (ASSET_GUIDELINES.md: 500 to 3,000 triangles, 2 to 4
  materials), its collision built in (COLLISION.md: the report and `npm run walkmap`), its picture in the farm's sprite
  sheet (the window also opens outside World), in proportion (SIZES.md rows for all six, the product owner's yes at the
  try: the wind pump a garden one about 3 m (not a landmark windmill's 8 to 14), the well's roof about 2 m (never under
  the avatar), the cart 1.7 long, the beehive 0.9, the sign 1.5, the dovecote 2.2). Each bought once for acorns plus
  eggs or duck eggs, then placed in Build as often as you like, as a Shop thing is.
- **In Build** (the core's): locked till you have it, last in the tray (with "Hide things to get": the industry
  review's m9), a padlock and its words on the tile and when chosen ("From the travelling merchant on your farm"; its
  accessible name "Wind pump, locked: from the travelling merchant on your farm"; the lock never by colour or fading
  alone, its words 3:1 at least); a tap opens **your own farm** (anywhere: the window as the Dashboard opens it) at the
  Merchant tab, which says what's true for that ware: before the paddock "The travelling merchant comes once you have the
  paddock (level 15)."; a ware above your level its level; else where it is in the turn; focus back on the tray when the
  window closes. Never for Sunrise coins or gems, or anything bought with money, directly or indirectly (decision 0012).
- **Rare looks** (5b3b): one of each kind (a speckled hen, a blue duck, a black sheep, a ginger cow, a spotted pig, a
  chocolate alpaca: never "golden", the farm's word for luck): a new animal of that kind with its own colouring and **the
  same goods at the same pace** as its kind (industry m3), bought once each for acorns plus its kind's own farm-gold price
  (never cheaper than an ordinary one), young at first; outside the 30 animals' cap (so a full ranch can still have all
  six: at most 36; the industry review's M3); in 3D the same layer as its kind (its picture's second half, stacked above
  the first with a gutter, chosen by an instanced attribute on a clone of the kind's material: no draw call more; the
  design review's m5); its own picture in the window ("Daisy, a speckled hen"); friends see it. 5b3a's page shows only
  the ware kinds it knows, so 55's looks never confuse it.
- **The numbers** (the model's): each ware 2 to 5 weeks of a daily player's acorns; the model plays both buyers (a
  decoration, then a ware, before a rare seed; and rare seeds first), both within 4c's 2% and the tiers' checks; floors:
  once a day has every decoration and at least half the wares within the year, every way of playing every decoration
  and a third of the wares within two years (`days: 730`); rare seeds still at most 26 a year; a rare look's goods its
  kind's.
- **The server**: update 55 (5b3a): the core's `earned` and `earn_item` (decision 0012: its sources a fixed list of play
  sources, checked); `farm_ware_kinds` (the model's rows: id, `item` (the registry's id, for things), kind (`thing` or
  `look`: the check allows both from the start), name, one, level, acorns, good and goods (empty for a look), sort; read
  by signed-in players), `farm_wares` (owner, ware: internal), `farm_farms.merchant_ware`, `merchant_ware_next`,
  `merchant_ware_asked`; copies of 53's `farm_merchant_open`, `farm_merchant_json` and `farm_merchant_buy`
  (`ware:<id>`: a thing given through `earn_item`), and `farm_merchant_ask(ware, req)`; a farm mid-visit given its ware;
  run again after a re-run of 51, 52, 53 or 54. Update 56 (5b3b): the looks' rows, `farm_animals.look`, the buy giving a
  young animal (named as a bought one), copies of 55's merchant functions and **52's** `farm_ranch_json` (its decorations
  kept) with each animal's look; run again after 49 to 55.
- **Checks across the two lists**: every `item` in `farm_ware_kinds` is a registry entry with `"earned": "garden"`, and
  every such entry is a ware (a Node check both ways); no `shop_items` row is an earned thing.
- **Defaults for the product owner to confirm** (at each part's try): the six things and six looks; their sizes (the wind
  pump's and the well's above all), levels and prices; the looks priced with their kind's farm gold too; asking for a
  ware to come next.
- **Its reviews (24 December 2026)**: a design review (1 Blocker, 5 Major, 7 Minor, 3 Nits) and an industry review (0
  Blockers, 3 Major, 6 Minor, 2 Nits). Taken in here and in the core PRD: the earned list loaded on its own, never
  making Shop things free or hiding the coins (design B1); the registry reached through the page's module loader (M1);
  `whereToEarn` true in every case, your own farm, the lock's words visible and spoken (design M2, industry M2, m8); 52's
  `farm_ranch_json` copied (M3); the ware kinds an older page knows (M4); the sizes, budgets and pictures (M5); the
  dependents listed (m1); `earnedFrom` with the feature (m2); the two lists checked both ways (m3); `earn_item` safe to
  run twice, `earned` as `inventory` (m4); the looks' picture halves and material (m5); both buyers modelled (m6); never
  for gems or money (industry M1); the looks outside the cap (industry M3); "wares", never "finds" (m4); no "golden" or
  other games' names (m5); the whole turn and asking for one next (m6); floors for every way of playing (m7); locked
  things last and "Hide things to get" (m9). Noted: the hotbar's lock is drawn with the tray's (design m7); an earned
  thing's `free: true` is its licence, not its price (n1); before 55 a tile names the merchant that can't sell it yet:
  accepted (n2); stage M's clock ends opening the farm just to move the merchant on (industry n10).

**Stage M (the merchant at random times; the testers' panel): its contract** (the product owner, 24 December 2026:
"make the merchant spawn at random time but definitely not right after another"; "it could be hours or days"; an admin
panel for test1 and owner "next to the crop book" to set your level, give things to yourself and spawn the merchant;
the answers: "these two accounts, fixed" (both exist now); "set my level, give myself things, bring the merchant now,
grow crops and animals now"; testers "can't exchange"). Built before 5b3 (its updates now 54 and 55). Update 53.
- **The merchant by the clock, at random** (this replaces 5b1's "2 of every 3 days you open your farm" and R29's "never a
  clock": the product owner's choice; decision 0011's note): it comes when you get the paddock; each visit lasts **two
  days** (48 hours from when it came: anyone who plays once each day, at any hour, sees every visit); when it has gone,
  the next comes **12 to 72 hours later** (never straight after: a morning-and-evening player never sees it go and come
  back; on average about 42), the gap drawn evenly from a hash of the farm and the visit's number
  (`farm_merchant_gap(owner, visit)`: the same each time it's worked out, nothing rolled again, set by the SQL test), so
  a read and a write always agree and a long absence is plain sums (the visits that came and went while you were away
  are passed over, never sold to you later). **Visits you see** are counted (`merchant_seen`): the rare seed by them (so
  "its next visit brings" is what your next visit brings, a missed visit or not) and the decorations' turn by them; each
  visit's stock fixed when it's first looked at, the next's then too. The answer sends the visit's end (`until`) for the
  page to read the farm again then (never shown: no countdown); a buy is honoured for 10 minutes after it goes. Words:
  "Here now. Each visit lasts two days." / "Away for now: it comes back at a random time, usually within about 3 days,
  never straight after a visit. Everything it sells comes round again." Never a countdown, badge, notice or "last
  chance", and never a way to bring it or keep it with gems or money (the panel's tools are for testers only).
- **The testers' panel**: a place beside the Crop book (its picture `sliders-horizontal` and its word "Testing", as
  every place on a short screen), shown only to the farm's testers: **the accounts named test1 and owner when update 53
  first runs**, kept by their account ids (`farm_testers`, row-level security on, no grants; added by name that once
  only, a mark saying so: a later run never adds anyone, so a name freed by a deleted account never makes a tester; one
  deleted leaves with its account). One server function, `farm_tester(what, arg, req)`, refuses everyone else ("That's
  for the farm's testers only."), its inputs checked (a level 1 to the top; amounts at most 1,000,000; real items; the
  pace check; a request answered once), money given in the ledger as "Testing" (the other tools leave no trace):
  - **Set your level** (up or down: that level's XP; no level's gold or gems paid, no level-up card).
  - **Give yourself** farm gold, gems, acorns or golden beans, or any seed, crop, good or decoration (5b3's Build things
    too, through `earn_item`, once they're there).
  - **The merchant**: here now (a new visit from now) or away now (gone; the next at its gap from now).
  - **Move time on**: 1, 6 or 24 hours, or "until every crop is ripe" (at most a week): your farm's own times moved back
    by that much (plots' starts, the animals' and the trough's, the merchant's), so everything happens as it would have
    (problems, care, luck, giants, acorns, the trough's grass): never faked ripeness.
  Plain buttons and number fields (UI.md: 44 px, labels, no emoji); never in a friend's view; the same in the window
  outside World (the Dashboard's).
- **Testers never make Sunrise coins**: a tester's farm can't change farm gold into Sunrise coins ("Testers' farms
  can't change gold into Sunrise coins."). Friends may still pick and help on a tester's farm as on any farm (its crops
  are ordinary crops).
- **An older page on the same database** (main's 5b1 page reads the merchant's `day` by 3 and says "2 of every 3 days"):
  the answer's `day` is sent so it reads "Here today." while it's here; **stage M's page goes to main before update 53 is
  run** (SETUP-ONLINE says so), so no player sees the old words for long.
- **The server** (update 53): `farm_farms.merchant_from`, `merchant_until`, `merchant_seen`; `farm_merchant_gap(owner,
  visit)`; copies of 52's `farm_merchant_open` (the clock), `farm_merchant_json` (`here`, `until`, `day` for an older
  page; the stock by visits seen) and `farm_merchant_buy` (the 10 minutes; "…hasn't that now"); `farm_testers`, its mark,
  `farm_is_tester()`, `farm_tester(what, arg, req)`; a copy of 38's `farm_exchange` (testers refused); every farm with the
  paddock given a visit from now (its stock kept); run again after a re-run of 38, 51 or 52 (never 52 after 53 alone:
  it would bring the days back); setup.sql.
- **Tests**: the model by the clock, with a player who comes once a day at a random hour (its checks as before: rare
  seeds at most 26, every decoration within the year, the ranch's windows); the SQL test (a visit two days, the gap 12 to
  72 hours, a long absence, the stock fixed when first seen and the next shown the next brought, an older page's `day`;
  the panel refused to a player (not O: its username is `owner`), a deleted-and-retaken name never a tester, each tool,
  the exchange refused to a tester; the 51 and 52 sections' day checks only before 53); fake.js, `tests/node/garden.mjs`,
  steps84, 85, 98 and 99 moved to the clock; steps100 (the panel only for a tester, each tool, the merchant's words).
- **Grow every plant now** (update 54, the product owner after the try: "add a grow all plant in my garden thing"): a
  Testing tool that ripens every crop on your field and big bed at once, each plot's own start moved back by what it had
  left (friends' picks and tricks with it), nothing else moved (animals, the trough, the merchant, the days); 5b3's
  updates become 55 and 56.
- **Its review (24 December 2026)**: both lenses (1 Blocker, 8 Major, 7 Minor, 2 Nits), all taken in above: testers added
  by name once only (B1); visits of two days (M1); the gap a hash, the clock written down (M2); the rare seed by visits
  seen (M3); the end sent for a re-read, the 10 minutes, the words (M4); an older page's `day`, main first (M5); the
  server's list and the re-run order (M6); every test to move (M7); no Sunrise coins for testers (M8: the product owner);
  friends on a tester's farm (m1); time moved on, never faked (m2); the level both ways (m3); the inputs checked (m4); the
  place's picture and word (m5); the gap from 12 hours, its average, the words (m6); R29 and 5b's words rewritten (m7);
  "now" (n1); 5b3's things through the panel (n2).

**Sources for 5b**: Stardew Valley's [travelling cart](https://stardewvalleywiki.com/Traveling_Cart) (by in-game days)
and [large eggs](https://stardewvalleywiki.com/Large_egg); Animal Crossing's [Daisy Mae](https://nookipedia.com/wiki/Daisy_Mae)
(a real clock: what not to do); Warframe's [Void Trader](https://www.warframe.com/en/news/meet-the-void-trader-baro-kiteer)
(a countdown: what not to do); Genshin Impact's [wishes](https://genshin-impact.fandom.com/wiki/Wish) (a base and a
guarantee-inclusive rate shown); Korea's [probability disclosure](https://www.shinkim.com/eng/media/newsletter/3206);
the FTC on [HoYoverse](https://www.ftc.gov/business-guidance/blog/2025/01/level-tips-businesses-ftcs-settlement-genshin-impact-developer-hoyoverse);
Australia's [gambling-like content FAQ](https://www.classification.gov.au/sites/default/files/documents/game-guidelines-for-gambling-like-content-faq.pdf)
(indirectly bought chances); the EU Digital Fairness Act proposal ([Morrison Foerster](https://www.mofo.com/resources/insights/261217-game-changer-eu-digital-fairness-act));
the KIDS Act proposal ([PocketGamer.biz](https://www.pocketgamer.biz/daily-log-in-bonuses-and-activity-streaks-under-threat-in-eu-kids-act/));
the CPC network's [guidance](https://www.reedsmith.com/articles/qas-on-the-eu-consumer-protection-authorities-joint-guidance-paper/)
(currencies earned only by play); Zagal, Björk and Lewis, [dark patterns in games](https://research.chalmers.se/en/publication/177148).

**The plan's reviews (24 December 2026)**: a design review (1 Blocker, 10 Major, 9 Minor, 3 Nits) and an industry review
(0 Blockers, 4 Major, 6 Minor, 3 Nits). Taken in above: today counted on opening, so the merchant never changes mid-visit
(the Blocker); the sure count per kind (design M1, industry M4); 1 in 50 and the 74th, shown with their average (industry
M4); giants at 2 × to meet the 5% (design M2); the giant pop after the answer, never a bubble before (design M3, industry
n1); every route from gems closed: fast fertiliser refusing grass, packs and events (design M4, industry M3); 4c's rule
change said and modelled, the rare seed limited by acorns and one held, never by visits (design M5, industry M2); long
grass for every rhythm (design M6, industry M1: the product owner); goods in the prices (design M7: the product owner);
no cart in 3D (design M8: the product owner); the decorations merged with the room (design M9); 5b3 its own contract with
a core request (design M10); the visit's formula and words, the turn shown a visit ahead, the tab always there (design
m1, m2, m5, industry m1); the server's full list (m3); the decorations' Node check (m4); giant goods on the page (m6);
the tests (m7); 5b split in three (m8); R7, R27, R29 and the non-goals rewritten (m9); no empty slots (industry m2);
rare animals' rule for 5b3 (industry m3: the same goods a grass as their level); bales and acorns (industry m4); friends'
odds for 5c (industry m5); sources (industry m6); asked before spending (industry n3).

### The contract: stage 5c (friends on the ranch: R28; written 24 December 2026)

**The product owner's answers** (24 December 2026, two rounds): a visiting friend can **brush an animal** (a care act,
once per friend per animal per day; nothing ever looks dirty) and **feed your trough** with their own grass (petting
stays; no collecting for you); a helper gets **a small share of goods made new, never taken from yours, and helping XP**;
**mosquitoes are a ranch trick that slows an animal's goods until it's swatted** (this changes stage 5's "never a sad
animal" for this one case: the animal still looks happy, only it slows down); **a brush raises that animal's chance of a
giant good, shown plainly** (5b1's promise: without friends you never fall below today's odds). After the plan's
reviews: **a clouded animal eats at half pace too** (it only slows down: no grass lost, the same for every way of
playing); **a visiting friend can swat a cloud off as help** (R28's "remove pests").

**In two parts**, each whole and tried: **5c1: brushing and feeding** (update 57); **5c2: mosquitoes** (update 58: it
changes the ranch's settle, so on its own; its page on main first, then 58, as stage M).

**Who can** (stage 3's checks on the server each time, and their order of locks: your pace row, then both farm rows in
owner order): brushing, feeding and sending mosquitoes are between **real friends** only (friends a day, both played:
R33, "anything of value passed between people"; a brush raises the owner's odds, feeding gives grass); swatting a
friend's cloud is help, as pulling a friend's weed is (friends, not blocked, not restricted, their farm open to friends).

**Brushing** (5c1)
- On a real friend's farm the Ranch view's card for each **grown animal in their paddock** has **Brush** (44 px) beside
  Pet. **Once per friend per animal per day** (the product owner's; the one daily limit on the ranch, named in stage L's
  "What stays": a brush costs nothing, so there's no amount to limit it by), and an animal holds **one waiting brush at a
  time** ("Clover's brushed already: the next egg it makes has the better chance").
- **What it does**: the **next good the animal makes after the brush** (worked out by the settle: the brush is used by
  that good, never by a collect, so collecting often or rarely gives the same) has a giant chance of **1 in 25** instead
  of 1 in 50, rolled when it's collected (one roll, the server's, as now; any giant restarts that kind's count of 74, as
  now). Said plainly: the owner's card "Brushed by Sam: the next egg it makes has a 1 in 25 chance of coming out giant",
  then "1 egg with a 1 in 25 chance, ready to collect"; wherever the odds are, "Each good 1 in 50; a good made after a
  friend's brush 1 in 25. Without brushes, on average about 1 in 39: the 74th of a kind without one always is." Nobody
  falls below the friendless odds.
- **The brushing friend gets**: helping XP (a share of an XP each brush, in hundredths: the model's, never a daily cap)
  and **a share of goods made new**: every 20 brushes of one kind (on any friends' farms) give you one of its goods ("3
  more chicken brushes for an egg of your own"; the model's: every 10 gave a helper with 20 friends 1.24 × once a day's
  gold), counted per kind, **never expiring**; nothing ever says "brush again
  tomorrow".

**Feeding** (5c1)
- On a real friend's farm the Ranch view's trough has **Feed 5** and **Feed all** with **your** grass (both grasses, as
  your own feed), never more than you have; **Feed all asks first** ("Put all 24 of your grass in Alex's trough? Your own
  trough has grass for about 2 days."); their ranch settled first (a write that changes how much there is).
- **The feeding friend gets**: helping XP (the model's share each grass) and a share: **every 10 grass you put in
  friends' troughs gives you a thank-you egg**, made new (always an egg, the cheapest good: never steered onto a dear
  kind; the counter never expires).
- Nothing is ever taken from the owner. **Two friends swapping their grass** gain only the eggs and the XP (each grass
  can be fed once): the model plays them (both with their dearest kinds) and holds them to the helpers' 1.15 ×.

**Mosquitoes** (now stage 5c3, by "The contract: stages 5c2 and 5c3" below: its times and rewards replace these where they
differ; a trick, as stage L's weeds and bugs)
- `trick.mosquito` in the Shop's Tricks part (farm gold, priced by your level as a weed is; shown once you have a real
  friend; never for gems); on a real friend's card **Put mosquitoes (3)** (44 px; with none, "You have no mosquitoes",
  no pop-up to buy), on a **grown animal in their paddock**, using one from your bag.
- **The cap, whoever sends them** (the industry review's Blocker): **one cloud per animal between its collects**: once a
  cloud has come, no other until the owner next collects that animal's goods, however many friends try ("Clover's had
  mosquitoes since it was last collected"); a weekend player's animal gets one cloud a weekend at most. The model plays
  a once-a-day player with 5 real friends tricking at every chance: the ranch keeps at least 85% of its goods (crops'
  15%), and every level's trick price is printed beside the most one takes.
- **What it does**: while the cloud is on, that animal **eats and gives goods at half pace** (the product owner's: it
  only slows down, no grass lost); it flies off when **swatted** (a wave of the hand: the owner's tap on the animal in 3D
  waves them off before it collects or pets; **Wave them off** on its card), when a visiting friend waves them off (help:
  XP for the helper, nothing for the sender), when the animal goes to the meadow, or on its own after **6 hours**. No XP
  for sending or for the owner's swat (stage L: tricks give nobody XP), no tasks, never sold.
- **The settle** (one rule: `grow.js`'s `ranchSettle`, which fake.js and the model use, and the SQL's
  `farm_ranch_settle`, its signature unchanged so nothing that calls it is copied): a piece also ends when a cloud flies
  off; a clouded animal counts its seconds in pairs (`(half + seconds) div 2` toward its next good, and its kind's units
  eaten for each pair), the odd second kept (`farm_animals.half`), so settling at any cut points still gives exactly one
  settle's; the trough empties at the last whole second it can feed everyone eating, slowed ones counted by their pairs.
  **Sending a cloud and waving one off are writes that settle first** (under the both-farms lock), so a cloud sent long
  after the last settle never slows the time before it.
- **Seen**: a little cloud over the animal in 3D (a slot in the bubble atlas, a second instance in the bubble layer
  beside its goods' bubble: no draw call more; still with calm motion), on its card ("Mosquitoes from Sam: eating and
  laying at half pace till they're waved off, gone within 6 hours"; "a friend" if the owner has blocked them); the animal
  itself never looks sad or sick; no "sad" or "hungry" word. The log groups them ("Sam: 2 mosquitoes") with Block and
  Report, as crop tricks are. Its Shop words: "A joke on a friend: their animal eats and lays at half pace for up to 6
  hours unless it's waved off. They'll see it was you."

**The owner sees** (both parts): the log ("Sam brushed Clover and Daisy", "Sam put 10 grass in your trough", "Sam waved
mosquitoes off Clover": `farm_log` `what = 'help'` with `kind` brush, feed or wave, so **Thank you** works as for crop help,
once a day each friend); the brushed and clouded animals on their cards; a friend's help never asks anything of you.

**The numbers** (the model first in each part): the helpers ("every hour, helps 10 friends", "once a day, helps 20
friends") brush and feed too: a helper still reaches level 20 in at least 0.75 × once a day's time and earns at most 1.15 ×
its gold; two friends swapping grass the same; the worst case for brushing (an every-hour collector with enough friends to
brush every good): giant goods' gold at most 8% of the goods' (5b1: 5%), and 4c's caps checked again with its acorns
(rare fruit at most 2%, the golden beans' pace), the merchant's wares a little sooner; every floor kept for a player
with no friends; the mosquito player above.

**The server**: update 57 (5c1): `farm_animals.brushed_by` (a waiting brush), `boosted` (goods made after a brush, not
yet collected); `farm_brushes` (who brushed which animal on which day: a farm's older days cleared as its animals are brushed;
internal; as many a day from one friend on a farm as its paddock holds);
`farm_shares` (a helper's brushes per kind and grass toward their shares: internal); `farm_brush(friend, animal, req)`,
`farm_feed_friend(friend, n, req)`; copies of `farm_ranch_settle` (a waiting brush used by the next good made),
`farm_collect` (its boosted goods rolled at 1 in 25, `boosted` back to 0), `farm_ranch_json` (each animal's waiting
brush and boosted goods), `farm_visit_json` (whether you brushed each animal today) and the `farm_log.kind` check (brush,
feed); run again after the updates it copies. Update 58 (5c2): `trick.mosquito` in `farm_items`' item check, `farm_buy`'s
tricks and their ledger words, the testers' give list, `farm_log.kind` (mosquitoes, wave); `farm_animals.mosquito_by`,
`mosquito_until`, `clouded` (a cloud since the last collect), `half`; `farm_mosquito(friend, animal, req)`,
`farm_wave(owner, animal, req)` (yours or a friend's); copies of `farm_ranch_settle`, `farm_collect` (`clouded` cleared),
`farm_swap_animal` (to the meadow: the cloud goes) and `farm_ranch_json` (each cloud's end, its sender's name, `half`).

**Before the updates** (the live site and the preview share one database): the page shows Brush and Feed only when the
server sends their fields, mosquitoes only when the levels' rows have them; fake.js's `FB.farmBrushOff` and
`FB.farmMosquitoOff` play the older servers, and steps103 and steps104 check both. **Moving over**: both parts' pages go on main first, then their updates (stage M's order): before 5c1's page an
older page calls a friend's brush or feed "helped with your crops" (5c1's task review); an older page's own settle would
overstate a clouded animal's goods (5c2).

**Tests**: Node (the settle with clouds and brushes at random cut points; the words; the model's rows); the SQL test (who
can; once a day and one waiting brush; the brush used by the next good made, not a collect; 1 in 25; the shares and
their counters; Feed all; nothing taken from the owner; one cloud between collects whoever sends; half pace eating and
laying; 6 hours; a cloud sent long after the last settle; waving off by the owner and by a friend; the meadow; Thank you
for ranch help; Block); steps103 (5c1) and steps104 (5c2), one on a phone's size.

**Defaults for the product owner to confirm** (at each part's try): 1 in 25 for a good made after a brush; a share every
20 brushes of a kind; a thank-you egg every 10 grass; half pace and 6 hours for mosquitoes, one between collects; a
mosquito priced as a weed.

**The plan's reviews (24 December 2026)**: a design review (0 Blockers, 6 Major, 8 Minor, 5 Nits) and an industry review
(1 Blocker, 4 Major, 3 Minor, 2 Nits). Taken in above: one cloud per animal between collects whoever sends it, with the
model's worst case (industry B1, design M5); eating at half pace too (industry M1: the product owner); the brush used by
the next good made, never a collect (industry M2, design M2); the mosquito and wave writes settle first (design M3); the
cap's own column (design M4); grass swapped between two friends modelled, the share a fixed egg (design M1, industry m2);
Thank you through `what = 'help'` (design M6); §7's rows and R28's words (industry M3); brushing and feeding between real
friends, Feed all asked first (industry M4, design m); friends waving clouds off (industry m1, design m: the product
owner); the odds' words, the count's restart (industry m3, design n); the server lists completed, the settle's callers
left alone, `farm_visit_json` for "brushed today" (design m); the older servers and the older page, 5c2's page first
(design m); Put mosquitoes and its words, a second bubble instance (design m); brushing's daily limit named in stage L
(design m); the worst-case brushing and 4c's caps (design m); counters never expire, no "come back" words, a wave of the
hand, the meadow (industry n1, n2); a blocked sender unnamed, `farm_brushes` kept 8 days (design n).

**Sources for 5c**: FarmVille's neighbour limits ([Gamezebo](https://www.gamezebo.com/walkthroughs/farmville-walkthrough/));
Pokémon GO's trading barriers ([Niantic](https://pokemongo.com/en/post/jundevupdate-trading)); Clash of Clans' shields
after a raid ([Pocket Gamer](https://www.pocketgamer.com/clash-of-clans/the-clash-of-clans-community-ultimate-guide-to-shields));
eSafety's [Safety by Design principles](https://www.esafety.gov.au/about-us/safety-by-design/principles-and-background);
Stardew Valley's petting decay, players' reports ([forum](https://forums.stardewvalley.net/threads/do-friendship-points-decrease-when-you-dont-pet-animals-like-sheep-chicken.31517/latest):
what not to do); Game Developer, [the reciprocity effect in social games](https://gamedeveloper.com/design/game-design-and-the-reciprocity-effect-in-social-games).

### The contract: stages 5c2 and 5c3 (tricks that reward both: weeds, bugs and mosquitoes; written 24 December 2026)

**The product owner's ask and answers** (24 December 2026, after 5c1, three rounds): "when you put down a sabotage it
gives you exp and rewards, and if the person who is getting sabotaged cleared the sabotage in time they will get exp and
rewards, but if not cleared in time then they would experience a penalty ... the effect does not last forever, maybe like
3/4 of the growth time of the plant"; "the clear out time could be 1/4 of the growth time of the plant"; the sender and
the owner each get **XP and some farm gold**; **a crop with a trick that took hold grows slower** (no loss at harvest any
more); **mosquitoes the same way**, timed by the animal's goods time. After the plan's reviews (the design review's
Blocker: a once-a-day player rarely pulls one in time, and a slowed crop then misses its next visit, a day of that plot):
**"keep it as designed"** (the clock from when it's put down: the product owner accepts that loss); **a trick that's taken
hold can still be pulled: the slowdown stops, and you still get the reward**. Then (25 December 2026, shown the model's
numbers: a once-a-day player loses about 39% of their income when friends trick now and then): "if you play less time
your progress is less"; "weeds and bugs is not punishment! it is bonus for people play this game more time": the timer
from when it's put down, **whoever pulls it gets the reward** (a friend helping too: the model's size, a tenth of the
owner's). This replaces stage L's "a trick gives nobody XP" and the 5c contract's mosquitoes (above) where they differ.

**In two parts**, each whole and tried: **5c2: weeds and bugs that reward both** (update 58: it changes every crop's
progress, so on its own); **5c3: mosquitoes, the same way** (update 61, after the admin panel's 59 and stage P's 60: the ranch's settle). Each part's page on main
first, then its update.

**What stays** (stage 3b and L): tricks between real friends only, bought in the Shop's Tricks part for farm gold (priced
by your level), used from your bag; never a setting (Block is how to stop a friend's tricks); on crops at most 3 a crop,
one weed and one bug from you on a crop, only in its first half, only on crops of half an hour or more, never on precious,
giant or special crops; the log's grouped line with Block and Report; never sold, never for gems, no tasks. Mosquitoes as
the 5c contract: one cloud per animal between its collects, whoever sends it.

**The times** (G: a crop's growing time on its soil, or an animal's seconds a good):
- **In time**: pulled within **G ÷ 4** of being put down (a potato (21 h): 5¼ hours; a 2-hour crop: 30 minutes; a
  chicken's mosquitoes: 15 minutes; a pig's: 2 hours).
- **Taken hold**: not pulled by then, it slows the crop to **half speed** (an animal: eats and lays at half pace) from then
  till it's pulled or till **G** after it was put down (its three quarters), whichever is first; it can still be pulled
  late (the product owner). A crop's held time in all is **at most 3 × G ÷ 4** (holds at once count once; one after
  another never stretch it further: the design review's M1). Nothing is lost at harvest for a trick any more (natural
  problems keep their 5%).

**The rewards** (each made new: never taken from the friend; the model's sizes, within these rules):
- **The owner, pulling it** (in time or late: the product owner): a share of the tricked crop's own XP and worth (so a
  30-minute crop's trick is worth a 30-minute crop's share, never a day's: the industry review's M2), as XP and farm
  gold.
- **The sender, putting it down**: the same share of the crop's XP, and farm gold: a share of a trick's price at **the
  lower of the two levels** (a trick bought cheap at a low level, or an alt's, never makes gold).
- **Together always less than the trick's price** at either level, so trading tricks always costs gold; the XP never a
  cheaper way to level than playing (level 20 and level 40). **Never for your own trick**: a helper can't pull their own
  (stage L's "bought tricks can't become XP"). **Whoever pulls it** (the product owner): a visiting friend pulling one
  gets a tenth of the owner's reward (the model's: the whole gave a helper with 10 friends 1.26 × every hour's gold);
  the owner then gets none.

**One sum** (`grow.js`'s `progressAt` and `ripeAt`, the SQL's `farm_progress` and a new `farm_ripe_at`, fake.js and the
model): a crop's progress is (the seconds since it started + its fast fertiliser − **half its held seconds**, at most
3 × G ÷ 4) ÷ its growing time; its ripe time that sum's inverse (step by step over the holds: "ready at", fast
fertiliser's words, the next-up line, the testers' tools all use it). Each trick's place, times and price kept with it
(`farm_tricked`'s `n` (its problem's index), `pulled_at` and `pay`: a new crop has new rows, so nothing is reset; a trick
put down before update 58 has none: no hold, no reward, no loss). Tested at random times and cut points, the inverse too.
Tricks only once a crop has sprouted (the stage review's Blocker: digging a crop up before then gives its seed back, so
plant, trick, pull, dig and plant again would have farmed XP).

**The page and the server out of step** (the design review's M4): the plot's JSON sends a trick in `problems` only while
it can be pulled, and its holds in a field of their own (`holds`), so an older page never draws a trick that's gone; the
new page reads `holds` only when the server sends them (fake.js's `FB.farmTrickRewardsOff`; steps104 checks both); the
old words kept for an older server ("they lose a little of that crop"). This part's page on main first, then 58.

**Seen and said** (no countdown, no notification, no "hurry"): on the plot, its words ("A weed from Sam: pulling it by
4:30 pm keeps this crop growing at full speed. Pulling it gives you XP and farm gold."; taken hold: "Sam's weed is slowing
this crop to half speed: pull it to stop that."); the tool's words when you put one down ("+3 XP and 120 farm gold. Sam
has till 4:30 pm to pull it before it slows the crop."); a visitor sees "a friend's weed"; the owner sees who; the Shop's
words: "A joke on a friend: if they don't pull it within a quarter of the crop's growing time, it slows the crop for a
while. You both get a little for it. They'll see it was you." Mosquitoes the same on the animal's card and in 3D (5c3).

**The numbers** (the model first): every way of playing with 5 friends tricking at every chance, the worst-timed (put
down just after the owner leaves, one after another): its income and the share pulled in time printed (the product
owner accepts the once-a-day loss: no floor; every hour's against twice a day's printed); exploits held to the helpers'
1.15 × gold and 0.75 × time to level 20 and 40: two friends trading tricks, a main fed by 4 alts, a trickster with 20
friends, a sender and a helper together, two friends on 30-minute crops all day; each level's trick price beside both
rewards and the most a crop is slowed; mosquitoes (5c3) the every-hour collector clouded at every chance too.

**The server**: update 58 (5c2): `farm_tricked`'s `n`, `pulled_at` and `pay`; copies of `farm_progress` (the holds) and a
new `farm_ripe_at`; `farm_trick` (the sender's rewards; ledger "A trick's thanks"); `farm_act`'s tend and `farm_help` (pulling
a trick: the owner's reward, ledger "A trick pulled"; a helper never their own; late pulls stop the hold); `farm_base` (no
loss for a trick); `farm_plot_json` (`problems` pullable only, `holds`, each trick's sender to the owner only, "a friend"
when blocked); `farm_needs_help` and `farm_friends` (the same test); the resets of `problems` (`farm_act`, `farm_start`);
`farm_tester` (its time and grow tools by the holds); the Shop's words. Update 61 (5c3; 59 is the admin panel's, 60 stage P's): the 5c contract's mosquito list
with these times and rewards, the settle cut at each cloud's deadline too, waving off late allowed.

**Tests**: Node (the sum and its inverse at random times and cut points; the words); the SQL test (the rewards, in time,
late, never your own, a helper's; the holds capped at ¾G; the half speed exactly `grow.js`'s; no harvest loss for a trick;
a trick from before 58; trading tricks loses gold; an older page's `problems`); steps104 (5c2) and steps107 (5c3; steps105 is the admin panel's, steps106 stage P's).

**Defaults for the product owner to confirm** (at each part's try): a quarter to pull, three quarters at most slowed; half
speed; the rewards' sizes; no review queue for a friend who tricks someone again and again (stage L's default, asked
again now tricks pay: the industry review's M3).

**The plan's reviews (24 December 2026)**: a design review (1 Blocker, 4 Major, 7 Minor, 3 Nits) and an industry review
(0 Blockers, 3 Major, 3 Minor, 1 Nit). Taken in: the once-a-day loss put to the product owner ("keep it as designed")
(design B1, industry M1); late pulls (industry m3: the product owner); one crop's holds at most ¾G (design M1, industry
m1); `ripeAt`'s inverse and the testers' tools (design M2); rewards by the crop and the lower level, never your own, the
exploit players modelled (design M3, industry M2, m2); the page and server out of step (design M4); the holds' times
stored, the server list completed (design m1, m2); help keeps the owner's reward (design m3); the sender's name to the
owner only (design m4); mosquitoes' deadline cut and the every-hour collector (design m5); §7, R22, R28 and the numbers
table rewritten (industry M3, design m6); no urgent words (design m7); the potato's 5¼ hours (industry n1). Noted: fast
fertiliser shortens a hold too (the money PRD's list); `farm_progress`'s cost measured (design nits).

**Sources for 5c2**: Clash of Clans' [friendly challenges](https://clashfordummies.com/2016/05/25/clash-of-clans-friendly-challenges-overview)
and [friendly wars](https://technology.inquirer.net/53708/new-clash-of-clans-update-introduces-friendly-wars-feature) (no
rewards between chosen opponents); a [2009 QQ Farm guide](https://www.winzheng.com/archive/essay/20090916-1889) (helping XP
capped; tricks only cut the crop); the EU's [DSA guidelines for minors](https://eur-lex.europa.eu/eli/C/2025/5519/oj)
(summary: [CMS](https://cms.law/en/fra/news-information/protecting-minors-in-the-digital-space)); Zagal, Björk and Lewis
(playing by appointment), cited for 5b.

### The contract: stage A (the admin panel: me, a player or everyone; big messages; written 25 December 2026)

**The product owner's ask** (25 December 2026, with a drawing: "Admin panel", then three boxes in a row: **Me**,
**Username: [a box]**, **Everyone**, the chosen one outlined green): "add this to the top of the admin panel; the green
outline means that option is selected; Me should be selected by default; if there is a username typed inside the box
then the user will receive the things I give, set and do; and Everyone is global stuff. Then make it that I can send
messages globally: a big message will show up showing what I said; this applies to the Me, username, everyone thing."
Built before stage P: its update is 59 (stage P's 60, 5c3's 61).

**Who** (the default, said so to the product owner): the panel (stage M's) stays for test1 and owner, for their own
farm, as now. **Giving to a player or to everyone, and big messages, are for Sunrise's admins only**: `sunrise_admins`,
the account named **owner** when update 59 first runs, kept by its id (stage M's way: a once-only mark, never added by
name again; update 59 makes it a tester too if it isn't). test1's password is known to many, so test1 keeps Me only;
the server refuses everyone else ("That's for Sunrise's admin only."). A name of Sunrise's own (not the farm's): big
messages are for the whole of Sunrise. Safety's admin (`am_i_admin`, the first account: reports and alerts) is a
separate thing and stays as it is. A fresh project has no owner account when 59 first runs: SETUP-ONLINE says how to
add the admin by id by hand.

**The panel**
- Its place is renamed **Admin** (its picture as now) and its heading **Admin panel** (the drawing's words), for test1
  too.
- At its top, for an admin, a row of three **radio buttons drawn as boxes**: **Me** | **Username:** with a labelled text
  box right after it | **Everyone**. The chosen one has a green outline (3 px, at least 3:1 against the panel) and a
  filled dot, so it never rests on colour alone; the focus ring looks different from the outline. Me is chosen when the
  panel opens. Typing in the box, or going into it, chooses Username; tapping Me or Everyone chooses it (the name stays).
  The choice, the name and a message being written **stay while the window is open**, through every action and redraw
  (back to Me only when the Admin place is opened again).
- A line under the row (read out when it changes) always says who gets what you do: "For you." / "For alex (Alex
  Smith)." (an admin's name check, a moment after typing stops: "There's nobody called alex."; "Type a username.") /
  "For every player." Nothing goes to Username until the name is real.
- **What goes to a player or to everyone** (the tools that only add):
  - **Give**: farm gold, gems, acorns, golden beans, fertiliser, seeds, crops, goods, decorations, Build things and rare
    animals (to a player or everyone at most 100,000 of money (update 77, the product owner: as much as you like, to a thousand million million a gift, the admin's only from update 82) and 1,000 of a thing: a slip of a finger never floods
    every farm; for you as now).
  - **Level up**: to a chosen level, by giving the XP it takes, so every level's gold and gems are paid as in play;
    nobody goes down (a farm at or above it gets nothing).
  - **The merchant here now**.
  - **A big message** (below).
- **For your own farm only** (hidden when it isn't Me, a line saying why: "Growing, moving time on, sending the merchant
  away and lowering a level are for your own farm: on a player's farm they could cost them fruit or progress."): set
  your level up or down, grow every plant, move time on, send the merchant away.
- **Asked first** when it isn't Me, saying exactly what will happen, Cancel first: "Give 10,000 farm gold to every
  player (about 412 accounts)? You can take it back until they open it." / "Give alex (Alex Smith) a garden bench?".
  Me never asks. The answer names who: "Sent to alex: 10,000 farm gold. They get it when they next open their farm."
- **Gifts come like mail** (the industry's way): a gift to a player or to everyone is one row (`sunrise_gifts`); each
  farm takes it the next time it's opened (`farm_get`), once, so a gift to everyone is one quick call however many
  players there are, never locks anyone's farm, and reaches players who haven't opened the farm yet. A gift to everyone
  goes to the accounts made before it was sent. A gift a farm can't take yet waits (a decoration or the merchant with
  no paddock; a full warehouse), up to **30 days**, then it's gone. Opening it shows a card in the farm window: **"A
  gift from Sunrise: 10,000 farm gold."** (Close). Money from a gift shows in the farm's history as "A gift from
  Sunrise" (yours, given to yourself, still "Testing"); a Build thing's source is `farm_gift`. Everyone includes the
  admins' and testers' own farms (as "A gift from Sunrise"). Only your own farm is a tester's (can't change gold into
  Sunrise coins; main task 11 marked for the caller only): a player given gold can change it, the admin's choice.
- **What you've sent**: a list at the panel's foot (the last 20 gifts and messages: when, to whom, what, how many have
  opened or read it), each with **Take back** (it stops for everyone who hasn't opened or seen it yet).
- **A record of everything**: every use of the panel (yours and test1's, Me too) goes in `admin_log` (who, the tool, to
  whom, what, the request, when), kept a year, never changed or deleted by the panel, read only by the admins.

**Big messages**
- In the panel: **A big message** (a labelled box, at most 300 letters, "12 of 300" beside it, under it "Keep it kind
  and calm: no hurry, no links, never ask anyone for details.") and **Send**; it goes to the chosen one (Me: to
  yourself, to see it; a player; everyone), asked first when it isn't Me. At most 5 to everyone a day.
- **On the player's screen**: a big window over everything (a real `<dialog>`, so World stops its keys): **"A message
  from Sunrise"**, the words large (their lines kept, scrolling if long, fine at 200% zoom), a small fixed line "Sunrise
  never asks for your password.", and one **Close** (44 px; focus on it). Every way of closing it (Close, Escape, a
  phone's pull-down) counts as read, and it never shows to that person again, on any device. Several waiting: one after
  another, oldest first ("1 of 3").
- **When**: it comes within seconds while they're on, else when they next sign in or come back to the page. It **waits
  until they're free**: never during a call, a running game, the welcome or tutorial card, or while another window is
  open; it shows at the next calm moment (a screen change, the game's end, the window closed). Signing out closes it and
  forgets the queue (nobody else on that device sees it).
- A message waits **7 days** (the chat's days); a message to everyone goes to the accounts made before it was sent.
- Plain words only (shown as text, never as code); the server trims them, refuses only spaces, keeps at most 8 line
  breaks and takes out control and direction-flipping characters. No picture, sound, notification outside Sunrise or
  reply.

**The server**: update 59 (stops with a message when 58 isn't there):
- `sunrise_admins` (row-level security on, no grants) and its once-only mark; `sunrise_is_admin()`; the owner added to
  `farm_testers` if missing; `sunrise_admin_who(name)` (the admin's name check: found, their display name, a farm yet).
- A copy of 58's `farm_tester`, same three inputs (an older page's named call still works): the target is
  **`arg.target`** ("me" or missing: as now; `{"user": name}`; "everyone"; `arg.to` stays the merchant's and the time
  tool's own word); for a player or everyone only the four adding tools, the admin only, the caps; each makes a
  `sunrise_gifts` row (the request answered once), never touching another farm in the call. Every call written to
  `admin_log`.
- `sunrise_gifts` (by, `to_user` or none for everyone, what, `at`, `taken_back`) and `sunrise_gifts_opened` (per farm, once);
  a copy of the latest `farm_get` opening waiting gifts first (each in its own safe step: one that can't be taken yet
  waits, never failing the farm's opening), the answer's `sunrise_gifts` for the card (never `gifts`: the day's gifts); level up through `farm_add_xp`.
- `big_messages` (`to_user` or none, `words`, `at`, `taken_back`, a unique request; SELECT granted to `authenticated`,
  its policy `to authenticated`: yours or everyone's, the last 7 days, made after your account for everyone's, not
  taken back), added to the live updates (safe to run twice); `big_message_reads` (yours only);
  `big_message_send(target, words, req)` (admins only; the words' rules; 5 a day to everyone; no farm needed);
  `big_messages_waiting()` (yours not read, oldest first); `big_message_read(id)` (only one you can see);
  `admin_sent()` (the list) and `admin_take_back(kind, id)`.
- **Moving over**: the page goes on main first, then the product owner runs 59. Until 59 is there the panel shows no row,
  no message box and no list (`sunrise_is_admin` missing, as `farm_is_tester` before 53), and no big message is asked
  for (its check stops after the first "missing"). After running 58 again, run 59 again; 5c3's update copies 59's
  `farm_tester`.

**The page**: the row, the box and the list in `tester-window.js` (the farm window's own module), the choice kept in
the window's state; the gift card in the farm window (`farm.js`); the big window in `js/online/bigmessage.js` (the whole
of Sunrise, never World's): **its own live channel** (as calls have: if the server has no big messages yet, chat and
everything else still work), its own check (the first read, every 30 seconds while the page shows, when it comes back
into view), started at sign-in and stopped at sign-out (`accounts.js`); `hello.html`'s `?v=` moved.

**Tests**: the SQL test (admins only, test1 refused for others; `arg.target` beside an older page's `arg.to`; the gift
rows: opened once, accounts made before only, a gift waiting for a paddock and a full warehouse, gone after 30 days,
taken back; level up pays every level, never down; the caps; main task 11 for the caller only; the log; big messages
read by the right people only, once each, gone after 7 days, the words' rules, 5 a day, a retry answered once; before
59); Node (the row's and the tools' words); a page test (steps105: the row, Me by default, typing chooses Username, the
choice kept after an action, the outline and dot, the asking, the adding tools only, a gift opened on a player's farm
with its card, a message to yourself shown once and closed by Escape, one waiting at sign-in, held while another window
is open, gone at sign-out, test1 without the row, before 59), and the panel on a phone (steps84's phone check); fake.js
plays the server (none waiting by default, so no other test sees a big window; the new channel); steps100 and the Node
test's "Testing" words renamed; `q_steps105.html` and `run.ps1`.

**Children and young players** (§7 row 10): messages and gifts from Sunrise.

**Defaults for the product owner to confirm** (at the try): the account named owner is the admin; test1 keeps Me only;
growing, time, sending the merchant away and lowering a level are for your own farm only; the caps for others (100,000
money, 1,000 of a thing); asked first unless it's Me; gifts like mail, waiting 30 days; level up pays each level; a
big message waits 7 days, shown when the player is free; its heading "A message from Sunrise", 300 letters, 5 to
everyone a day; Take back.

**The plan's reviews (25 December 2026)**: a design review (1 Blocker, 3 Major, 12 Minor, 5 Nits) and an industry review
(2 Blockers, 7 Major, 5 Minor, 4 Nits). Taken in: big messages on their own channel and check, cleared at sign-out
(design B1, m9; industry m4); `arg.target`, the signature kept (design M1); the choice kept through redraws (design M2);
gifts like mail, one quick call, nobody's farm locked, one farm's trouble never stopping the rest (design M3, m3;
industry M2, M3); the record and the list with Take back (industry B1, m2); only the adding tools for others (industry
B2); level up through XP, never down (industry M1); held while a player is busy (industry M5); 7 days, accounts made
before (industry M6); §7 row 10 (industry M7); the name check (design m1); each tool's words for others (design m2);
task 11 the caller's only (design m4); the admin a tester too (design m5); the tables' rights and the words' rules
(design m6, industry m3); a real dialog, every close counted (design m7); real radios, the dot, the live line (design
m8); a Sunrise-wide name beside safety's admin (design m10); setup and re-run notes (design m11); the tests listed
(design m12); exact asking, Cancel first, caps (industry m1, m5); Close, not OK (industry n1); everyone includes your
own farm (industry n3); `farm_gift` as a Build thing's source, the count by characters (design nits). Noted, not done:
two-factor sign-in (Sunrise has none yet; the record, the caps, the asking and Take back stand in for it: industry M4,
n2); typing "everyone" to confirm (Take back covers a slip: industry m1); the DSA has nothing more for a service this
size (industry n4).

**Sources for A**: [OWASP logging](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html) (record
every admin action); [AccelByte's audit log](https://docs.accelbyte.io/gaming-services/services/utilities/guide-audit-log);
[Supabase timeouts](https://supabase.com/docs/guides/database/postgres/timeouts) (8 seconds a call) and
[Postgres Changes](https://supabase.com/docs/guides/realtime/postgres-changes); compensation by mail, opened once, for
accounts made before ([Genshin Impact](https://sportskeeda.com/esports/genshin-impact-3-1-maintenance-duration-server-downtime-free-primogems));
[PlayFab Title News](https://learn.microsoft.com/en-us/gaming/playfab/features/engagement/news/quickstart);
[NN/g on confirmations](https://www.nngroup.com/articles/confirmation-dialog/);
[WCAG 2.2.4 Interruptions](https://www.w3.org/WAI/WCAG22/Understanding/interruptions.html) and the
[W3C alert dialog](https://www.w3.org/WAI/ARIA/apg/patterns/alertdialog/);
[Steam's warning on fake admins](https://help.steampowered.com/faqs/view/6639-EB3C-EC79-FF60);
[NSPCC on online communities](https://learning.nspcc.org.uk/online-safety/social-media-online-communities-safeguarding).

### The contract: stage P (picking every plant, and guard berries; written 25 December 2026)

**The product owner's ask** (25 December 2026): "any plants should be able to be picked by a friend. no exception!";
"we can [have a] rare seed that produce[s] protect[ing] fruit, that you can apply to one plant you want to protect, each
fruit maybe add 1 hour protection. you can apply to any plant any amount as long as you have this fruit. i let you work
out this new plant['s] price, hours and productivity that makes sense"; protection "stop[s] picking only" (weeds and
bugs are a bonus, never stopped). Built before 5c3 (mosquitoes): its update is 60 (after the admin panel's 59), 5c3's 61. It replaces the older
lines that kept crops from friends: R21's and R23's words, stage 4c's "friends can't pick a rare crop", 4d's and 4e's
"safe from friends' picks", the big bed's "help only", special plants' and grass's "safe" (each marked "replaced by
stage P"); their tricks rules stay.

**Picking every plant**
- A friend may pick from **every ripe crop**: rare and golden crops, precious crops, giant crops in the big bed, special
  plants' crops, grass and guard berries, as any other (stage 3b's rules unchanged: real friends; a tenth, at least 1;
  once per friend per crop; at most 3 picks a crop; the owner always keeps at least 70%; a guard dog may spot the
  picker, fined by the crop's own `sell`). **What the picker gets is what the owner loses**, never more, never made
  new: a rare crop's `~rare` fruit; a giant's own fruit (below); a special plant's or a precious crop's own fruit; guard berries (`fruit.guard_berry`). What stays the owner's:
  golden beans and keepsakes (at harvest), the lantern tree's seeds, special plants' gifts (made new, as now).
- **A giant's fruit is its own fruit** (the product owner, 25 December 2026: "make the big fruit a separate fruit"): a
  giant pumpkin's harvest gives **giant pumpkin** (its crop's own id and name, `veg.giant_pumpkin`), not pumpkins; the
  same for the giant watermelon and sunflower. As many as before, each sold at its base fruit's price (the giant's worth
  unchanged); kept apart in the warehouse, its base's picture with the gold ring (as giant goods: a giant is too big
  for a plot's picture); nothing asks for pumpkins by name (no orders; a giant never filled Big fruit). A friend picking a giant gets the same fruit. Pumpkins already harvested from giants stay pumpkins.
- **Grass** goes to the picker's warehouse; a picker without a paddock (below level 15) can't pick it ("Grass is for
  animals: you'll need a paddock"; Pick all passes it by, saying so).
- **The big bed**: a friend's Big bed view gets Pick as the field has; Pick all and `farm_pick` take plot 100 too.
- **Crops already growing when update 60 runs** keep the old rule until their next harvest (`farm_plots.own_only`, set
  by the update on every rare, precious, giant, special plant and grass crop then growing; cleared at its harvest, dig
  or replanting): nothing a player planted thinking it safe is picked by surprise.
- The words that said "only its owner picks it" go; the window marks such crops Pick as any other (the 3D has no pick
  marks: nothing new there). Weeds and bugs stay as they are: not on precious, giant, special plant or grass crops.

**Guard berries** (a plant of our own: never another game's)
- `fruit.guard_berry` (a fruit's name, as every crop: the server's checks on crop and item names stay as they are;
  `farm_sell` passes guard berries by in a sale of several and refuses them alone, so an older page's Sell all still
  sells the rest): a low bush with glossy dark leaves and **silver-white berries** (its own model, the farm's look and
  budgets; never like the blueberries or wishing berries), from **level 8**, its seeds
  in the Shop's Seeds for farm gold (never gems or money), a once-a-day crop that crops **3 times** (as grass does); its
  fruit **guard berries**, kept in the warehouse, never sold (nothing to gain by growing them but protection); picked by
  friends as any crop (the product owner: no exception). Its `special` is `guard`: never lucky (no Plump berries), no
  fast fertiliser (gems never buy protection: "Guard berries grow at their own pace"), never the plant of the day or
  the day's gift; weeds and bugs may go on it as on any ordinary crop. Its numbers the model's: 20 berries a crop (a potato's), its seed 4,800 farm gold (as any level-8 crop of its rhythm).
- **Protecting a plant**: with guard berries in the warehouse, a **Guard** tool shows (hidden when you have none).
  Tap your crop: "How many hours?" with − and + (1 to the berries you have; it starts at your last choice, first 4) and
  Guard; then you keep holding the guard berries, as seeds: tap more crops to guard each the same (tap only, never a
  drag, so none are put on by mistake). **Each berry is an hour** friends can't pick it, counted from when it's ripe;
  one put on a ripe crop counts from now; as many as you like on any crop of yours, growing or ripe; they stay with that
  crop (harvested, dug or replanted: gone; a regrowing plant's next crop starts unguarded). Refused, with the reason
  and nothing spent, on a crop nobody can pick (picked 3 times already; too small to pick, as radishes and cress; its
  owner-only time from before 60).
- **The words**: to the owner on the plot and its label ("Guarded: friends can't pick it for 3 hours once it's ripe";
  ripe: "Guarded till 4:30 pm", on the owner's own clock); to a visiting friend only "Guarded" (never the end time, as
  a dog's never says when it sleeps: nobody waits for the minute it ends); a guarded crop is never marked Pick. No
  countdown, no colour change as the end nears, no notification.
- **Guard dogs and berries** work side by side: the dog still has its chance on unguarded crops; the berries stop
  picking on one crop for sure.
- **The numbers** (the model first): every kind's share taken by friends printed (rare, precious, giant, special,
  grass, guard); a new **once-a-day player with 5 friends picking at every chance**, with and without guard berries
  (one bush, two): what picking costs them and what the berries save; how many plots one bush guards a day; the best
  case printed (berries on giants and precious crops); never a way to make gold (the berries never sell). **The older
  checks** run again with picking: kept as they are for a farm nobody picks; with the most picking (30% of every crop):
  a giant at least 2× its seed (3× unpicked), the big bed paid back within 100 days (about 92; 52 unpicked), a bean still beats an
  ordinary crop, rare fruit still at most 2% of income.

**The server**: update 60: the crop's row (the model's); `farm_plots.guard` (numeric hours: putting n berries sets
`guard = greatest(guard, hours since ripe) + n`, so the guard ends at `farm_ripe_at + guard` hours, one sum in
`grow.js` and the SQL, checked by the Node test) and `farm_plots.own_only`; copies of `farm_plot_pickable` (every crop;
not a guarded one, an own-only one or grass for a picker with no paddock), `farm_pick` (what the owner loses; plot 100;
the giant's own fruit), `farm_act`'s harvest (a giant's own fruit, not its base), `farm_plot_json` (`guard` and its end to the owner; `pick.guarded` yes or no to a friend, `own_only`), `farm_visit_json`
(the same), `farm_act` (the guard and `own_only` cleared at planting, the regrow, the last harvest and digging; luck and
fertiliser refused on `guard`), `farm_sell` (guard berries passed by in a sale of several, refused alone), `farm_plant_of_day` and the day's gift (never
`guard`), `farm_trick` (on guard berries as on an ordinary crop), and a new `farm_guard(plot, n, req)` (the owner's farm
only, locked as `farm_act`). The page goes on main first, then the product owner runs 60; until 60 is there the page
keeps the old rules and no Guard tool (`FB.farmPickAllOff`, which keeps the older tests as they are).

**Tests**: Node (the guard's end: put on growing, on ripe, topped up; the words to owner and friend); the SQL test
(every kind picked, the picker given what the owner lost; plot 100; grass and the paddock; a guarded crop not, till its
hours end; refused guards spend nothing; the four resets; `own_only` crops kept; berries never sold, lucky or
fertilised; before 60: the older checks unchanged); a page test (steps106: picking a giant and a rare crop on a
friend's farm; the Guard tool, its chooser and holding; the owner's and the friend's words; before 60).

**Defaults for the product owner to confirm** (at the try): guard berries from level 8, 3 crops of 20 berries, the
seed's price (the model's); an hour a berry, counted from ripe; never sold; friends may pick them too; a picker needs a
paddock for grass; crops growing when 60 runs keep the old rule till harvested; weeds and bugs unchanged (not on
precious, giant, special plant or grass crops).

**The plan's reviews (25 December 2026)**: a design review (1 Blocker, 4 Major, 8 Minor, 3 Nits) and an industry review
(0 Blockers, 3 Major, 3 Minor, 2 Nits). Taken in: guard berries picked as any crop, the product owner's "no exception"
(design B1, industry n1); the picker gets what the owner loses: `~rare`, a giant's fruit (its own, the product owner's later choice), the right
"stays the owner's" list (design M1, industry m2); the guard as hours from ripe, one sum, the four resets (design M2); `fruit.guard_berry`'s name (the task review: `guard.berry` broke five name checks),
`special = 'guard'` and every list it touches, the page first (design M3); the older checks with picking and a
once-a-day player with friends (design M4); friends see only "Guarded" (industry M1); crops growing at 60 keep the old
rule (industry M2); §7's rows 6 and 9 (industry M3); the big bed's Pick, guards refused where nothing can be picked,
tap only, the − and + chooser, grass and the paddock, tricks unchanged, the older lines marked, the older tests kept by
`FB.farmPickAllOff`, no 3D marks, dogs beside berries (design minors); the tool and its remembered choice (industry m1);
sources (industry m3); the owner's clock (industry n2); the nits (grass crops 3 times; 5c3's update 61 and steps107).

**Sources for P**: Tencent's [QQ Farm](https://www.winzheng.com/archive/essay/20090916-1889) (picking any ripe crop, a
share kept; dogs), Supercell's Clash of Clans shield (protection bought by the hour, the end shown to its owner only),
FarmVille and Hay Day (no picking: what a player grows stays theirs), the UK ICO's Children's Code (standard 13: no
nudges) and the EU's [DSA guidelines for minors](https://eur-lex.europa.eu/eli/C/2025/5519/oj) (no countdowns to come
back for).


### The contract: stage 5d (grade 4's crops: R9, levels 41 to 55; written 25 December 2026)

**The product owner's ask** (25 December 2026): "merge to main and keep going", after stage 5c3. Stage 5's contract
names this part: **5d: grade 4's crops** (R9: levels 41 to 55), with its own contract before its tasks. It does what
stage 4b did for grades 2 and 3, for the numbers model's eight grade 4 crops.

**The crops** (the numbers model's rows; prices come from the grade, so the two levels moved (below) change nothing
else):

| Crop | Level | Rhythm | Growing | Fruit | Sells | Seed |
| --- | --- | --- | --- | --- | --- | --- |
| Rice | 41 | once a day | 21 h | 20 | 1,500 | 3,000 |
| Cotton | 42 | every other day | 42 h | 24 | 2,500 | 6,000 |
| Pineapple | 43 | a few days away | 63 h | 28 | 3,300 | 9,200 |
| Avocado | 44 | once a week | 6¼ days | 36 | 5,000 | 18,000 |
| Eggplant | 45 | overnight | 10½ h | 16 | 950 | 1,500 |
| Lavender | 47 | morning to after school | 7½ h | 14 | 770 | 1,100 |
| Leeks | **48** (was 50) | back in a couple of hours | 1¾ h | 10 | 250 | 250 |
| Asparagus | **52** (was 53) | back in an hour | 52 min | 8 | 160 | 130 |

(The industry review: level 50 had four unlocks at once (leeks, the clover patch, glass roses, golden soil) and 46 to 55
many gaps; leeks to 48 and asparagus to 52 spread them. What carries a once-a-day player through levels 46 to 55 is
stage 6's pet trips; a crop's mastery in the Crop book is an idea for later.)

**Each its own model** (`tools/blender/models/farm_crops_7.py`, a Model Script with `crop_kit.py`'s helpers, as
`farm_crops_2.py` to `_6.py`): the ripe plant only, its foot on the shared mound (stage 4b's "One shared mound"), the
young and growing crops it smaller (the farm's SIZE); **one material and one mesh each** (`..._own`); each crop's
reference first in the script (what makes it read as itself from above at the farm's slant, and its look-alikes on the
field named); the previews checked close up and **side by side with its look-alikes, at the farm's slant and at a
plot's picture size** (about 54 × 36 px), before it's done (ASSET_GUIDELINES.md), then in the game beside the other
crops with the avatar. The looks (the industry review's, from the looks players know):
- **Rice** (about 0.55 m): a clump of long green blade leaves, pale cream grain heads hanging over its edge; on the
  mound like every crop, no water (as Stardew's rice in plain soil). Mostly green: gold stays wheat's.
- **Cotton** (about 0.5 m): brown woody stems, a few yellowing leaves, big white puffs in brown star-shaped husks on top.
  (Not the guard berries: brown and white, puffs bigger than any berry, few leaves.)
- **Pineapple** (about 0.45 m): a rosette of long spiky blue-green leaves, one golden pineapple standing in the middle
  with its own crown. (Not the sugar cane: low, one fruit.)
- **Avocado** (about 0.7 m: no taller than the lantern tree; its crown at most 0.65 m across, inside its plot): a
  young tree, a slim brown trunk, a rounded crown of long glossy leaves; the avocados on the crown's outer side, facing
  the camera, about 1.5 × a real one's share of the tree, near-black purple (a ripe Hass) with a highlight, so a ripe
  tree never reads as a bare one. Harvested once, as every ordinary crop (the lantern tree's card says its 6 crops).
- **Eggplant** (about 0.5 m): a bushy plant, large soft grey-green leaves, glossy deep purple fruit with green caps
  hanging out past the leaves' edge, a small violet flower. (Not the peppers: big purple fruit, soft leaves.)
- **Lavender** (about 0.45 m): a rounded bush of grey-green needle leaves and many upright purple flower spikes.
- **Leeks** (about 0.55 m): one or two big leeks, a long upright white-to-pale-green stem about half its height, a wide
  flat fan of broad dark blue-green leaves. (Not the spring onions, garlic or onions: one or two, tall white stems, a
  flat fan.)
- **Asparagus** (about 0.26 m): a thick clump of 7 to 9 green spears of different heights with purple-tinged tips, no
  fronds (they'd read as carrot tops). (Not the cress or the shared sprout: a tall tight clump of spears.)

**Sizes and costs** (SIZES.md, PERFORMANCE.md): the heights above, in proportion to the avatar (SIZES.md's ripe crops
row: rice, cotton, pineapple, eggplant, leeks and the avocado listed as tall by nature, as 4b's were); at most about
2,000 triangles each (4b's: 552 to 1,952); the field in full under its 80,000 check; steps83 plants **22 kinds** (24
plots with the seed mound and the sprout): all 8 of grade 4, every grade 1 crop (the many-part ones: the tomato's frame,
the carrots') and two tall ones, on Low (the phone's: no shadows), and keeps its "35 more draw calls" and triangle
checks, grade 4 in its mound check; the phone's whole view counted
again in the game (within 150). **The sprite sheet** 8 cells more stays under its tested 400 KB (now 78 cells, 358 KB):
if they push it over, the cells' size or colours are tuned, never the limit; the old cells looked at for banding after
the sheet is made again.

**On sale** (the server and the page): `ON_SALE` 5 in the model; grade 4's rows **after the guard berries** (their
`sort` 45 to 52), so every older row and sort stays as it is (re-running 45 to 61 later changes nothing); **update 62**
(after 61: it stops with a message when 61 isn't there) only adds rows: the 8 crops (`--sql62`) and the two
collections. Nothing else changes on the server: every list reads `for_sale` and the level (the Shop with the next 4
locked seeds, rare seeds, the plant of the day's turn (rice joins it at 41), the day's gift's seeds (rice at 41), luck,
picking, tricks, guarding). The registry, `MODELS`, the sheet's cells, `collide.json` (`collide_none`: walked over,
as every crop), setup.sql, `tests/pages/farm-rows.json`, BLENDER.md's model table. The page goes on main first, then 62.

**Two collections** (stage 4c's, each claimed once; "grown" means harvested once): **Warm fields** (rice, cotton,
pineapple, avocado: 20 gems) and **Market stall** (eggplant, lavender, leeks, asparagus: 1 golden bean: the later,
harder set gets the bean, which matters more late on). Kept by hand in a few places (the design review's M1): the
model's `COLLECTIONS_45` (9: update 45 keeps its one row), `--sql62` from the tenth; grow.js's copy (a Node check keeps
them equal); **the page hides a collection until every crop it needs is in the server's rows** (as the ninth was before
45), so before 62 nothing new shows; the tests' counts of 9 made 11.

**The numbers** (the model first): every way of playing with grade 4 on sale within the model's checks (the weekends
0.5 × once a day, levels' times, the exchange); Warm fields' 20 gems in the year's gems; Market stall's bean, once, not
in the simulated year (asparagus at 52 comes after a year for most players); printed for the Result.

**Tests**: Node (62's rows the model's word for word; update 45's row still its one; every crop's picture, model,
registry entry and file, its own material, one mesh; the collections' two copies equal); the SQL test (62 only adds
rows: every older row unchanged; rice in the Shop's list at 41, not at 40; leeks at 48; collections 10 and 11
claimed; the run that doesn't run every update first leaves stage 5 rows out; 62's guard); steps83 (the 24 costliest
kinds: its draw-call and triangle checks; the Shop's next 4 at level 40 showing rice); steps88 (level 41's rice in the
seed card and the Shop); steps89 (the two collections in the Crop book; before 62 not there); the farm's pages 83 to
107 and steps61, 62, 69 once at the end.

**Defaults for the product owner** (said with the plan): rice on the mound, no water; the avocado a small young tree;
leeks at 48 and asparagus at 52; the two collections and their rewards; cotton kept among the flowers (its id
`flower.cotton`: a flowering plant, its bolls after its flowers). The models' looks checked by me close up (not
stopped for).

**The plan's reviews** (25 December 2026): a design review (0 Blockers, 3 Major, 2 Minor, 4 Nits) and an industry review
(0 Blockers, 5 Major, 4 Minor, 2 Nits), all taken in: the collections kept by hand (design M1); the sheet's tested 400
KB (design M2); steps83 planting grade 4 (design M3); grade 4's rows after the guard berries, so nothing else moves
(design m1); setup.sql, farm-rows.json, the SQL test's stage filter, SIZES.md, BLENDER.md (design m2); the next 4, the
plant of the day's words, 63 hours (design nits); leeks beside garlic and onions, rice green, the avocados and
eggplants seen from above, cotton beside the guard berries, the levels spread (industry M1 to M5); the avocado no
bigger than the lantern tree, asparagus without fronds, "Warm fields", the bean for the harder set (industry m1 to m4);
cotton's kind said (industry nit).

### The contract: stage 6 (pet trips: R30, R12's travel crops, R5's gems from trips, grade 5's crops; written 25 December 2026)

**The product owner's answers** (25 December 2026, asked before this plan): **your own pet goes** (the cat, dog or bunny
in Your look), **gone from your side while it's away** (a note says where it's gone); **made-up storybook places** of
Sunrise's own, each postcard a painted picture in our style; **a bag packed from your farm** (crops and ranch goods
from the warehouse); **you send it off** (you pack the bag and press Go; the bag decides how long it's away; it waits at
home once it's back, so coming late loses nothing).

**In parts**, each whole and tried before the next: **6a1: trips and the album, with two places** (update 63: the
server, the bag, the pet away everywhere, the album; the pictures' way proved on two places); **6a2: the other places**
(their pictures and rows); **6b: souvenirs and travel crops**; **6c: with friends** (travelling together; spare
postcards: swapped or sent as a copy, asked of the product owner then, as R30 says "swap"); **6d: grade 5's crops**
(R9: levels 56 to 70, as 5d did grade 4). 6b to 6d each get their details (and questions) before their tasks.

**Which pet, and away everywhere** (the design review's B1, M1)
- The pet that goes is **your farm's home island's** (the first island, as update 39 finds it: its look's pet), read
  by the server and kept with the trip and with each postcard it finds (changing Your look later never redraws one).
  With none, Trips says so with a button to Your look. From **level 10**; one trip at a time.
- **While it's away, no pet follows you anywhere**: the pets feature reads the trip itself when each map opens (a
  small `farm_trip_now()`: away or not, back when), not through the farm (which runs only on your home island);
  Together sends no pet while it's away; Your look's pet choice says "Away on a trip: back tomorrow about 7 am" and
  can't be changed till then. A send or a homecoming tells World (a new core event, in its events table).
- **Away ends at the back time**: the pet follows you again from then (a player who only plays World has it back); what
  it found waits for the farm's card. Words with a day when it's not today ("back tomorrow about 7 am"); no
  countdown, no notification, no "hurry". Pets have no names: "Your cat's back from Pebble Bay!" (industry m6).

**The bag** (industry M1, M5; the design review's M3)
- **Three lengths, the farm's own rhythms**: "back in a couple of hours" (2 h), "overnight" (about 10 h), "once a day"
  (about 20 h: a once-a-day player coming back early still finds it home). Shown by its words, not a sum of hours.
- **A bag's worth, not a count**: each length needs snacks worth a set amount of farm gold (by their `sell`; the
  model's: a "once a day" bag about 3 to 5% of a day's farm at your level), packed from your warehouse: ordinary crops
  and ranch goods, plain only (never lucky, rare, golden, giant, precious, special plants' or the guard's things, and
  never grass); the Trips place fills it for you from what you hold most of (never a crop a collection still needs),
  each line with − and + (44 px, the number read out: UI.md); Go is asked first, saying what's used up. What's packed
  is used up, taken last on the server (a refusal spends nothing); never by a daily count (limits by amount).
- **Better snacks bring nothing more** (packing never becomes a tax): every bag of a length finds the same. No gems for
  trips: R5's "travel supplies (20)" and the model's gem item go.

**What it finds** (industry M2, M3; the design review's M2, M4)
- **Postcards by the hours away**: one for about every 10 hours away (the model's), so a short trip counts its share
  toward the next and every way of playing finds about as many a day. A postcard whose time comes while it's away comes
  **to the mailbox** (found when you next open the farm: a long trip's first, or more after short trips; no
  notification), the rest when it's home.
- **The place**: rolled when it's sent (its postcards' order with it): the pet's choice among the open places with
  postcards left; **shown while it's away** (the product owner's "a note says where it's gone": "Away on a trip to
  Pebble Bay"); its postcards never in the farm's answer till found (R33). **Never a duplicate till every open postcard is found**
  (steady progress, not a lucky draw); after that, spares (kept as counts, for 6c). Fewer left in a place than a trip
  brings: the rest from another open place.
- **Gems, fixed, never by chance**: a place's set complete gives its gems (ledger "A place's postcards"), within a raised
  year's total the model sets and checks (a once-a-day player already earns about 1,305 a year).
- `farm_trip_home` from two devices: the second "already home", no card twice.

**The places and pictures** (industry M4, the design review's B2, m4)
- Eight storybook places (each its level: two at level 10, then 15, 20, 25, 30, 40 and 50), about six postcards each
  (the model's, checked so a once-a-day player never goes more than about a week of trips without something new once
  6b's souvenirs come; in 6a alone, spares between openings). 6a1 has the two at level 10.
- **Each place a Blender scene** (a Model Script: simple models of our own and the World's, Sunrise's soft painterly
  look), its postcards its views; **the pets re-made in Blender from `pet-model.js`'s own shapes and colours** (a Node
  check compares the numbers), and every postcard rendered **three times, once with each pet**, posed in the scene
  (behind what's in front of it; some with a snack from the bag), so the pet belongs in the picture, never a sticker.
  Small pictures (about 360 × 240, at most about 20 KB each; a budget for all of them, loaded only when shown; the
  service worker's keeping counted), checked close up before done (ASSET_GUIDELINES.md).

**The farm window**: a new place **Trips** (its own `trips-window.js`, in the layer check's farm window; its icon and
place in the list in UI.md): the pet (its picture), the bag, Go, the trip's words; and **the album** (tiles as the Crop
book's: found ones their picture and place, the place's name and "Not found yet" on blank ones, each with words naming
the place and your pet). The album has its own read (as `farm_finds`), not in every answer. Hidden until the server
sends `trip` (an older server: nothing new); the Dashboard's window the same.

**The server** (update 63, after 62: it stops with a message without it): the places and postcards (the model's rows),
a trip per farm (its pet, bag's worth, start, back time, place and postcards rolled), the postcards found (counts);
`farm_trip_send(length, bag, req)`, `farm_trip_home(req)`, `farm_trip_now()`, the album's read; the trip in the farm's
answer; copies of `farm_json` and of 61's `farm_tester` (its time tool moving a trip's times); the gems' ledger reason.

**The numbers** (the model first): each length's worth by level, postcards an hour away, the gems a set, every way of
playing (finds a day, the gaps between something new, the album's length), the gold not earned for snacks (small
beside a day's farm), the year's gems.

**Tests**: Node (the rows the model's; the pets' Blender numbers `pet-model.js`'s; every postcard's three pictures and
their sizes); the SQL test (send, refusals spend nothing, the bag's allowed items, the worth, away, mid-trip and home
cards, home once from two devices, no duplicates till all, spares counted, a set's gems once, the time tool, 63's
guard, an older page's answer); the pretend server's `FB.farmTripsOff`; a new steps page (Trips, the bag's − and +,
Go asked first, away words with their day, the card, the album, a phone's size) and the pet gone in World and from
Together (steps67's and Together's checks); the farm's pages once at the end.

**R34** (section 7): a row for trips (the pull of a back time; finds steady, not by chance; gems fixed).

**Defaults for the product owner** (said with the plan): trips from level 10; three lengths (a couple of hours,
overnight, once a day); a bag's worth about 3 to 5% of a day's farm; a postcard about every 10 hours away; no
duplicates till all; eight places, about six cards each; gems only for a finished place; no names ("your cat").

**The plan's reviews (25 December 2026)**: a design review (2 Blockers, 5 Major, 6 Minor, 3 Nits) and an industry review
(0 Blockers, 5 Major, 5 Minor, 2 Nits), all taken in: away everywhere, read by the pets feature itself, Together and
Your look (design B1); the pets painted into each postcard in Blender, three times (design B2, industry M4); the home
island's pet, no names (design M1, industry m6); gems fixed and the year's total raised, no gem supplies (design M2,
industry M2); the bag by worth, its allowed items, better snacks nothing more (design M3, industry M5); rolls kept from
the answer, spares counted, home once, the album's own read (design M4); tests and accessibility (design M5); the
farm's rhythms for lengths (industry M1); postcards by hours away, places' pacing and 6c's question (industry M2, M3);
Trips its own place and file, moving over, R34's row, the pictures' budget, day words, 6a split in two (design m1 to
m6); the pet back at its back time, Your look locked, each postcard's pet kept, a mid-trip card (industry m7 to m10);
the places' levels listed, the album its own place's tab (nits).

### The contract: stage 6b (souvenirs and travel crops: R30, R12's travel crops; written 25 December 2026)

**The product owner's answers** (25 December 2026, asked before this plan): **keepsakes and one decoration** (each
place has a few small painted keepsakes for a shelf in the album, and one bigger thing to put on your island in Build);
**one travel crop from each place** (8 new crops); **after a place's postcards** (a place's six postcards first; after
that, trips bring its souvenirs and seeds instead of spare postcards, "so there's always something new while you wait
for the next place to open"); **seeds only from trips** (each packet your pet brings plants once; to grow more, send
your pet again).

**Why it's needed** (the model's, 6a2): a once-a-day player finds every open postcard within days of each place's level,
then waits up to 126 days (levels 30 to 40) for the next new one, and their pet brings about 660 spare postcards a year.
Souvenirs shorten those waits; seeds make every other trip useful.

**In two parts**, each whole and tried before the next: **6b1: souvenirs** (update 65: the keepsakes, the decorations,
the shelf; spares between them, as now); **6b2: travel crops** (update 66: the 8 crops, their seeds instead of most spares).

**What a trip finds** (one find each time the hours away in all pass a 10, as now; all rolled when it's sent and kept in
the trip's `cards`, each entry with its kind (a postcard, a souvenir or seeds), hidden till found (R33); whether
something comes is never by chance, only which of the open postcards):
- **The trip's place**, chosen first: an open place with postcards left (the pet's choice among them, as 6a); else the
  place finished first (lowest level) that still has souvenirs; else the open place whose seeds you've had fewest of
  (6b2; in 6b1 the pet's choice, as now). So the card's "back from Snowcap Village" and what it brings agree.
- **Each find, in turn:**
  1. **A postcard** not found yet (the trip's place's first, then another open place's): as 6a.
  2. **A souvenir, when one is due**: a place's **first** souvenir at the first find after its sixth postcard (the
     win and its reward together); after that **one every 14 finds** with nothing new between (about a week of a
     once-a-day player's trips: 6a's promise). From one place at a time (the place finished first), its three keepsakes
     before its decoration.
  3. Otherwise **6b1: a spare postcard** (as now); **6b2: a seed packet** (from the finished place whose seeds you've had fewest of,
     by level on a tie), and still a spare postcard every 4th time (the model's; the product owner's "swap", below: 6c's swaps need spares).
- **The count** (`farm_totals` 'trip_quiet' and 'trip_plain', in its `what` check): 'trip_quiet' the find number (the
  trip hours' slot) of the last new thing, set slot by slot as the roll goes (never at find time), only by a first-found
  postcard or a souvenir (spares and seed packets never); 'trip_plain' the plain finds counted (every 4th a spare in
  6b2); "found" includes what's rolled earlier in the same trip. When update 65 runs 'trip_quiet' is empty: a player
  whose places are already finished gets the first place in line's first souvenir on their next find, the others in
  turn (meant: the reward for what they've done). The exact rule is written once in the tasks ("The finds' rule").
- **Home and mail**: postcards and seed packets whose time comes while it's away come by mail (as 6a); **a souvenir is
  kept till the pet's home** (its time unchanged), so the homecoming brings it: "Your cat's back from Snowcap Village!
  It brought a snow globe."

**6b1: souvenirs** (update 65)
- **Each place: three keepsakes and one decoration** (32 in all; the ids, names and lines the model's rows, settled
  before 65 runs: a decoration's id stays in `earned` for good):
  Pebble Bay: a jar of sea glass, a painted pebble, a ship in a bottle; *a little lighthouse*.
  Snowcap Village: a snow globe, knitted mittens, a carved wooden bird; *a wooden sled*.
  Bluebell Valley: pressed bluebells in a frame, a honey pot, a woven basket; *a wheelbarrow of bluebells*.
  Lantern Market: a paper lantern, a folding fan, a little bamboo steamer; *a lantern post*.
  Mossy Bridge: a moss garden in a jar, a carved frog, a leaf boat; *a mossy stone lantern*.
  Windmill Hill: painted clogs, a round cheese, a sack of flour; *a garden windmill*.
  Coral Cove: a conch shell, a shell necklace, a coconut cup; *a beach hammock*.
  Starry Dunes: a jar of stars, a brass compass, a bottle of coloured sand; *a brass telescope*.
- **Keepsakes**: each a small painted picture made in Blender (`tools/blender/souvenirs.py` with the postcard kit: the
  same light and look), 240 × 240 (built: the shelf shows them about 96 px, so 240 keeps them sharp on a 3× phone, as
  the pets' pictures were made at 240 for the same reason), see-through round it, at most 8 KB each (about 175 KB for
  all 24 with the decorations' 8; loaded only when shown); checked close up before done.
- **Decorations**: island things earned by play, decision 0012's path: the registry mark `"earned": "garden"` with its
  `from` words ("your pet's trips to Pebble Bay": built so, as Build says "locked: from …" and "From …: get it there
  first" round them); `farm_souvenirs.item` names it (as
  `farm_ware_kinds.item` does) and `whereToEarn` knows one by its id (every souvenir thing is `garden.trip_…`: a rule, a
  Node check keeps it; the rows may not be read yet when Build asks), not the merchant's "doesn't bring that yet",
  opening Trips' album at its place; the server's `earn_item` with a new play source **`farm_trip`** (decision 0012's
  list gets it, as stage A added `farm_gift`); the page calls `hooks.earned()` after any answer that brings one (a
  homecoming, a send that lands an overdue trip, the tester's "home now"). In Build under Outdoors, then Garden, beside
  the merchant's things (where the product owner now looks). Each a Model Script (`tools/blender/models/`), in
  proportion to the avatar (SIZES.md's new row: the lighthouse about 1.8 m, the hammock about 2.6 m wide, the rest
  between knee and shoulder height), collision built in (COLLISION.md: `collide.json`, `npm run walkmap`), within
  ASSET_GUIDELINES.md's costs (each about 1,500 triangles at most; 2 to 4 materials as the merchant's things, the field's
  own and the island's `glow` shared; no far version: small props within the budget, its section 9's rule 5), seen in Build
  and in the game close up before done. Placed as many times as you like once earned (as the merchant's).
- **The shelf**: the album's place sections show their three keepsakes and the decoration after the six postcards
  (found ones their picture, name and line; the rest "Not found yet: your cat will bring it home one day"); the
  decoration's tile says where it is ("On your island: Build, Outdoors, Garden"). No gems for souvenirs (the places'
  sets keep theirs). Friends seeing your shelf: 6c's (with travelling together).
- **The server** (update 65, after 64: it stops with a message without it): `farm_souvenirs` (the model's rows: id,
  place, kind, item, name, line, sort) and `farm_souvenirs_found` (who, which, the pet, when: no counts, souvenirs never
  repeat; no read policy); copies of 63's `farm_trip_roll` (the same inputs and outputs, so 63's send and the testers'
  tools still call it), `farm_trip_find`, `farm_trip_land`, `farm_trip_json`, `farm_get`'s mail; a new read
  `farm_shelf()`; `earned`'s source check and `earn_item` with `farm_trip`.
- **Older pages keep working** (the live site and the preview share one database, and the update runs when main is
  pushed): every answer an older page reads keeps its shape: `farm_album` stays the list of postcards; the trip's
  `out.found`, `landed.cards` and `trip_mail.cards` hold postcards only, souvenirs and seeds beside them in new fields.
  **A new page on an older server**: the shelf hidden until the trip's answer says 65 is there; the pretend server's
  `FB.farmShelfOff` for it.

**6b2: travel crops** (update 66)
- **One crop from each place**, real plants that suit it, none the farm already has (or plans: grades 5 to 7, the
  special and precious plants): Pebble Bay **sea kale** (it grows on pebble beaches), Snowcap Village **cloudberries**,
  Bluebell Valley **bluebells**, Lantern Market **cape gooseberries** (orange berries in paper lanterns), Mossy Bridge
  **wasabi** (it grows in cool streams), Windmill Hill **flax** (blue flowers), Coral Cove **passion fruit** (on a small
  frame), Starry Dunes **prickly pears**. Each a crop model as grade 4's were (Blender, in proportion, at most about
  2,000 triangles, its own material, a cell, `collide_none`), checked close up. `farm_places.crop` links each place to
  its crop.
- **Scarce and worth it at any level** (as other games' crops from elsewhere are: worth more than your own): a packet
  is **one or two seeds** (the model's: one fixed number), each plants once, held in the warehouse with your seeds, planted from the seed
  card as a precious seed is ("2 sea kale seeds from your pet's trips"); a travel crop grows in a day and **sells for
  more than the best day crop open to you at your level** (the model's: about 1.5 to 2 times it, the same for all
  eight; kept as rows per level, `farm_travel_prices`, as the bags are: the server sells by them, the page shows them), so a level 10
  place's crop is still worth a plot at level 50. The model checks the gold with trips stays within about 5% of no trips
  and the seeds' worth against a plot's day at each level.
- **Where they're not**: never in the Shop, the Rare tab, the plant of the day, gifts, rare seeds or the level-up
  card's new seeds; their fruit never in a bag (`special` 'travel': a bag takes plain crops only). Otherwise grown as
  any crop: luck, tending, friends' picking (every crop can be picked, no exception), tricks and guards. Update 66
  copies every server function that refuses a `special` it doesn't know (a search lists them in the tasks: at least
  update 61's `farm_trick`, update 60's `farm_act` plant check) and the page's (`farm.js`'s level-up list), each with a
  test (a weed on a travel crop).
- **A collection, "Travellers' garden"** (all 8 grown): a golden bean (as Market stall's), claimed once; hidden till 66's
  rows are there.
- **The second sprite sheet**: the first has 86 cells, just under its tested 400 KB; the 8 crops (and 6d's grade 5 after
  them) go in a second sheet as the bubble sheet is done (its JSON names its file; each cell its metres, feet and box;
  the tap test reads each sheet's see-through-ness), its own budget (300 KB), loaded only when a travel crop is shown.
  An older page draws a travel crop as a coloured round (its `paint()` finds no cell): fine, said here. A tab left open
  across the update also names travel crops among a level-up's new seeds and may plant a held one by a quick tap (its
  lists know no 'travel'): harmless, gone with the next page load.
- **The server** (update 66, after 65): the crops' rows (`for_sale` false, `seed` 0), `farm_places.crop`, the
  price rows, the collection; the seeds you've had of each place (`farm_totals` 'seeds:<place>'); copies of 65's roll
  (seed packets), find and land (seeds held; mailed in the answer's `seeds`), the sell (a travel crop's price by your
  level), and the functions above (the task list names each). No new
  send: 63's `farm_trip_send` keeps working for every page.
- **A new page on an older server**: travel crops hidden without 66's rows; `FB.farmTravelOff`.

**Choosing where your pet goes: not in 6b.** Asked about in the design review: with travel crops worth the same by your
level, the pet's choice (fewest seeds first) gives every crop in turn, so a "Where to?" isn't needed; it can come later
if the product owner wants it.

**Spare postcards and 6c** (the reviews: R30's "swap spare postcards"): 6c's question was asked of the product owner
with this plan (send a friend a copy, or swap spares). **The product owner's answer (25 December 2026): "Swap".** So
spares keep coming in 6b2: every 4th find that isn't a postcard or a souvenir is a spare (a postcard you have, the
trip's place's first; counted as now), the rest seed packets. 6c's swapping uses them.

**The farm window**: the album's shelf (6b1); the homecoming card with a souvenir's picture, the mail with a seed
packet (6b2); a phone's size (UI.md), the words read out.

**The numbers** (the model first): the souvenirs' pace (14 finds), each place's four within about six weeks of its
first souvenir for once a day (places wait their turn in line: the gap from a place's sixth postcard printed), all 32 within the year, the longest wait for something new while souvenirs are left
(about 8 days for once a day) and the longest wait in all (now 126 days: printed, it falls but doesn't vanish, since a
place has only four); the packet's size, the travel crops' worth by level, each crop's first packet within about two
weeks of its place's postcards, the gold with and without trips; printed for the Result.

**Tests**: Node (65's and 66's rows the model's; every keepsake's picture, every decoration's model, registry entry,
collision and file; the travel crops' models and the second sheet's cells and size; the travel price the model's and
the page's); the SQL test (the order: postcards; a place's first souvenir at the next find; then every 14 finds; one
place at a time, keepsakes before the decoration; then spares (65) or seeds with every 4th a spare (66); the trip's
place and its finds agree;
'trip_quiet' empty when 65 runs; a souvenir kept for the homecoming, never mailed; a decoration earned once in `earned`
with `farm_trip`; the older answers' shapes (`farm_album`, `out.found`, `landed.cards`, `trip_mail.cards` postcards
only); 63's `farm_trip_send` after 66 brings seeds; travel seeds held, planted once, never bought; a weed on a travel
crop; a friend picks one; its price at two levels; the collection; 65's and 66's guards); steps108 (the shelf, the card
with a souvenir, a new page on an older server: no shelf); the decoration unlocked in Build and `whereToEarn` (steps101's
way); steps83 (a travel crop from the second sheet); the farm's pages once at the end.

**R34** (section 7): trips' row adds souvenirs and seeds (steady, by hours away, never by chance whether something
comes; nothing bought).

**Defaults for the product owner** (said with the plan): the 32 souvenirs and 8 crops named above; a souvenir right after
a place's postcards, then about one a week; the decoration last of its place's four; souvenirs come home with the pet;
no gems for souvenirs; packets of one or two seeds; travel crops worth more than your best day crop at any level; no
"Where to?"; the collection's golden bean; decorations in Build beside the merchant's.

**The plan's reviews (25 December 2026)**: a design review (0 Blockers, 4 Major, 7 Minor, 3 Nits) and an industry review
(0 Blockers, 2 Major, 3 Minor, 2 Nits), all taken in: the `special` 'travel' functions to copy and a test (design M1);
every find kept in the trip's `cards` with its kind, the roll's inputs unchanged, no new send (design M2); older pages'
answers and a new page on an older server (design M3); the year's checks per place (design M4); the quiet count defined
(design m5); the trip's place chosen to match its finds (design m6); `farm_souvenirs.item`, `whereToEarn`,
`hooks.earned()`, decision 0012's sources (design m7); the second sheet as the bubble sheet (design m8); "Where to?"
dropped (design m9); spares and 6c asked now (design m10, industry m5); the tests named (design m11); no counts, the
fruit not the seeds kept from bags, ids settled first (design nits); about a week, not ten days (industry M1: Pokémon
GO's buddies bring a souvenir about weekly, sportskeeda.com/pokemon/pokemon-go-souvenirs-how-get; Pokémon Sleep's
weekly cycle); travel crops scarce and worth more by your level (industry M2: Animal Crossing's other islands' fruit
sells for 5 times your own, gamerant.com/animal-crossing-new-horizons-non-native-fruits-guide; Stardew Valley's rare
seeds and ancient fruit, stardewvalleywiki.com/Rare_Seed); the first souvenir with the win, one place at a time
(industry m3); souvenirs home with the pet, as Travel Frog's local specialties (industry m4,
en.wikipedia.org/wiki/Travel_Frog); certain words on blank tiles (industry nit); the shelf for friends in 6c (industry
nit). Not taken: a "Place it" button on the decoration's card (industry m3): the words say where, and opening Build
from the farm's window would be a new core ask, not needed for this.

### The contract: stage 6c (pet trips with friends: R30's "travel together with a friend's pet; swap spare postcards with friends"; written 26 December 2026)

**The product owner's answers** (25 and 26 December 2026): spare postcards are **swapped** ("Swap": 6b2 keeps a spare
every 4th plain find for it); a trip together brings **a together postcard** (besides the usual finds, each of you gets a
postcard of both pets at that place: one a place to collect, painted for every pair of pets); **invite, then they join**
(when you send your pet you can invite one real friend; if they send theirs before it's home, it joins yours: same
place, home at the same time; nobody waits for the other to be online); **offer a swap, they accept** (one of your spares
for one of theirs; they say yes or no; real friends only; no daily limit: your spares are the limit); and, asked after
the design review (spares only come once every open postcard is found, so a swap brings something new only from a place
you haven't reached): **any place** (a friend further along can swap you a postcard from a place above your level).

**In two parts**, each whole and tried before the next: **6c1: swaps** (update 67; no pictures); **6c2: trips together**
(update 68: the invite, joining, the together postcards and their 48 pictures). Each on main when finished and tested
(the product owner, 26 December 2026: work on main).

**Who, at every step** (spares read, offer, yes, take back, invite, join): real friends (`farm_real_friends`: friends a
day, both farms played on a day), neither blocking the other, neither restricted, the friend's farm open to friends
(`farm_friend_ok`); checked again when the step happens, not only when it was offered. A name shows only while you're
still real friends and nobody's blocked: otherwise "a friend" (a deleted account too: the rows keep `null`, never
deleted with it: `on delete set null`). Answered, lapsed and taken-back offers and old invites are deleted after 7 days,
as the farm's log is (keep as little as possible: ICO standard 8).

**Two-person steps can't race**: a swap's yes, a take-back and a join lock both farms in owner order (as `farm_pick`
does), then the swap or invite row, then check everything again (still open, not lapsed, both still have the copies,
still real friends, not blocked); two friends saying yes to each other's offers at once both finish.

**6c1: swaps** (update 67)
- **A spare** is a postcard you've found more than once (`farm_postcards_found.n` ≥ 2): its extra copies (never a
  together postcard or a souvenir).
- **From any place**: you may get a postcard from a place above your level. The album then shows that locked place's
  found postcards as a peek ("Starry Dunes: opens at level 50", its found tiles under the line); your pet's trips there
  later skip it (trips roll only postcards you haven't found); its set's 10 gems come once you've reached the place with
  its set complete (paid when a find or a swap completes an open set, and when the farm opens after a level that opens a
  completed one).
- **Choosing**: the album's Swaps lists your real friends with a farm who have spares; a friend's spares show (only
  those, never their album), each marked "new for you" when you don't have it, and your spares marked "new for Mia"
  (yes or no only), the new ones first; offering one Mia already has is allowed with a gentle word ("Mia has this one
  already"). Offer is asked first ("Offer your Snowcap Village 3 for Mia's Starry Dunes 5?").
- **Offers**: one open offer from you to each friend; a card can be in as many open offers as you have spare copies of
  it; an offer lasts 3 days, then lapses by itself (worked out when read: nothing ticks); nothing is taken while it's
  open; the offerer can take it back. After a no, that same pair of cards can't be offered to that friend again (a rule
  on the pair, not a daily limit); the offerer reads "Mia kept their cards this time" (a lapse says nothing). A player
  can turn off offers from one friend (a default for the product owner).
- **Answering**: the friend's Swaps shows "Sam offers Snowcap Village 3 for your Starry Dunes 5" with View: both cards'
  pictures, then Swap or No. Swap gives each one copy of the other's in one step: a postcard new to you counts as found
  (its picture the giver's pet's, "from Sam"); a set it completes gives its gems as any find (ledger "A place's
  postcards", its own request id `swap:<id>`). A yes that finds a copy already gone: "Starry Dunes 5 already went to
  another friend", and every other open offer of a copy that's no longer there shows the same (state `gone`); nothing
  moves.
- **Hearing back, without hurry**: no countdown, no notification; the Trips place shows a small count of offers that can
  still happen (read out); the offerer's Swaps says "Mia swapped: Starry Dunes 5 is yours" (and any gems).
- **A card your current trip already rolled** may come by a swap first: found by the trip it's a spare (accepted: no
  re-roll).
- **The server** (update 67, after 66: it stops with a message without it): `farm_swaps` (id, from, to, give, take, made,
  state: open, swapped, declined, back, lapsed, gone; answered at; no read policy; `on delete set null` for both people,
  a row of nobody deleted); `farm_swap_blocks` (owner, friend: offers off); `farm_postcards_found.given_by`; reads
  `farm_swap_friends()` (real friends with spares, each one count), `farm_swap_spares(friend)` (their spares with "new for
  you", yours with "new for them"), `farm_swaps()` (yours made and received, open and the last 7 days' answered); steps
  `farm_swap_offer(friend, give, take, req)`, `farm_swap_answer(id, yes, req)`, `farm_swap_back(id, req)`,
  `farm_swap_off(friend, off, req)`; copies of 63's `farm_album` (each entry `given_by`'s name or "a friend"), 66's
  `farm_trip_json` (`swaps_waiting`: the count; `swaps`: true, the sign 67 is there) and of `farm_trip_find` (a set's
  gems only once its place is open) and `farm_get` (completed open sets paid). Older pages: every answer keeps its shape
  (`farm_album` a list of postcards, one key more).

**6c2: trips together** (update 68)
- **Inviting**: only on overnight and once-a-day trips (a short trip leaves no time to join). At Go you may choose one
  friend from a short list: real friends at trip level whose pet is home. With a friend chosen, the trip's place is
  picked among places open to both of you; your finds are rolled as now for that place (below). The invite waits till
  your pet's home (trips are at most 20 hours).
- **Joining**: the friend's Trips place lists waiting invites ("Sam's cat invites your dog on a trip to Pebble Bay: back
  about 7 pm"), each with Join (pack a bag) and Not this time (cleared, nothing said to Sam). Joining needs at least 2
  whole hours left; the bag is worth the hours left (whole hours, rounded down: the day bag's worth at the joiner's level
  × hours ÷ 20, rounded up); their pet goes to the same place, home at Sam's pet's back time; their overdue trip lands
  first; `trip_hours` adds the hours counted. Joining one invite clears the others. Sam's Trips says "Mia's dog joined"
  (never "didn't join").
- **A trip to a given place finds only that place's things** (both the inviter's and the joiner's, the finds' rule with
  the place fixed): its postcards not found yet; then its souvenirs when due (if it's finished); then its seeds (every
  4th a spare of it). So the card's place and what it brought always agree.
- **The together postcard**: each of you gets it at your own homecoming (whoever lands first): its picture that place's
  together view with both pets (as each was when the trip went). One a place counts (8 to collect), shown as a seventh
  tile after the place's six postcards (before the shelf): "Your cat and Mia's dog at Pebble Bay"; every one is kept (one
  a place a friend: rows only, the pictures are by pair of pets), the tile showing the newest, a tap listing all ("Been
  to Pebble Bay with Mia, Sam"); never a spare, never swapped, never counted toward the place's set, no gems (company is
  the reward). Not found yet: "Travel with a friend's pet to find it".
- **Away together in World**: as any trip (no pet follows you while it's away); nothing else in World changes.
- **The pictures**: each place's scene (`tools/blender/places/<place>.py`) gets a together view with room for two pets,
  rendered for the 6 pairs (cat and cat, cat and dog, cat and bunny, dog and dog, dog and bunny, bunny and bunny): 48
  pictures, about 360 × 240, at most 20 KB each (about 0.7 MB in all, under 1 MB), loaded only when shown; the pets from
  `pet-shapes.js`'s numbers (as 6a1's); checked close up.
- **The server** (update 68, after 67): `farm_trip_invites` (inviter, invitee, trip started, back time, place, joined at;
  no read policy); `farm_trips.with_friend` and `with_pet` (written on both trips at join, under both locks; a joined
  trip's `length` the nearest of night or day by its hours, so older pages' words still work); `farm_together_found`
  (owner, place, friend (`on delete set null`), my pet, their pet, at); a roll for a given place beside 66's (whose inputs
  stay as they are); a new `farm_trip_go(len, bag, invite_friend, req)` beside `farm_trip_send` (63's, which older pages
  keep calling: it invites nobody); `farm_trip_join(invite, bag, req)`, `farm_trip_decline(invite, req)`; copies of 66's
  `farm_trip_land` (`landed.together`) and 67's `farm_trip_json` (invites waiting for you, your trip's friend);
  `farm_together()` (the album's seventh tiles).

**6c2 rewritten for travel food** (27 December 2026: stage 6t replaced the bag with travel berries and the finds' rule;
the product owner's answers: "friend free to join, but must join before 30% of total travel time. you get 1.5 times
gold + same chance of rare, friend get half of gold and half chance of rare seed"; "Free to join"). Where these differ
from the bullets above, these stand. **Update 71** (after 70).
- **Inviting**: on overnight and once-a-day trips, one real friend at trip level whose pet is home (the list as above).
  Your trip is rolled exactly as a trip alone (a random open place and everything from it: 6t's rule), so an invite
  never changes your own finds. The invite goes only if that place is open to your friend (its level ≤ theirs); if it
  isn't, your pet goes alone and Go's answer says so ("Pebble Bay isn't open to Mia yet: your cat went on its own").
- **Joining is free** (no berries) and only in the first 30% of the trip's time (an overnight trip: its first 3 hours; a
  once-a-day trip: its first 6). The joiner's pet goes to the same place, home at the inviter's back time; its finds
  are that place's, by 6t's rule with the place fixed, for the hours it's away (counted in `trip_hours`).
- **What each gets**: the inviter: 1.5 × the trip's gold once a friend has joined (the trip's own rare-seed chance, as
  alone); the joiner: half the gold a trip of that length brings at the joiner's own level, and half the rare-seed chance
  (the roll's chance halved; half the hours toward the sure one). Both: the together postcard at their homecoming.
- **Defaults for the product owner**: the place first, then the invite (an invite never changes your finds); a joiner's
  gold by their own level (a friend far ahead can't hand out more than you'd earn); joining's window 30% (yours).

**A new page on an older server**: no swaps before 67 (`trip.swaps` absent), no invites or together tiles before 68;
the pretend server's `FB.farmSwapsOff`, `FB.farmTogetherOff`, and two pretend players in one steps page.

**Not in 6c**: friends seeing your shelf (6b's note): left for later, written down here as not done.

**The numbers** (the model first): spares a year for each way of playing (once a day: about 158); for a once-a-day
player and a friend ten levels ahead, how many swaps bring a new card, and when the places' gems come (never more in
all: each place's 10 once); a joiner's bag by hours (worth grows straight with hours: joining late gains nothing).

**Tests**: Node (67's and 68's rows and words; every together picture, 48, within its budget; the seventh tile never
counted toward a set); the SQL test (an offer: who may (unfriended, blocked, restricted, closed: refused, also between
offer and yes), copies at offer and at yes, one open offer a pair, a card in no more offers than its copies, a crossed
yes (both finish, no deadlock), a yes against a take-back, one spare offered to two friends who both say yes (one
swaps, the other `gone`), a no then the same pair refused, a lapse then a new offer, offers off from a friend, a card
from a place above your level (shown, its gems only once open), an account deleted keeping the other's rows, the tables
unreadable straight, old rows deleted after 7 days; an invite: overnight and day only, real friends, one a trip, the
place open to both, joining with at least 2 hours left, the bag by hours, same place and back time, the joiner's finds
only that place's, the together postcard for both whoever lands first, two friends' together postcards both kept, an
older page's send inviting nobody; 67's and 68's guards); steps108 (two pretend players: a swap offered, viewed, swapped;
the waiting count; an invite, Not this time, joining, the together tile and its list; a phone's size; before 67 and 68
nothing new); the farm's pages once at the end.

**R34** (section 7): trips' row adds swaps and trips together (real friends only, no daily caps, nothing bought, no
hurry: an offer or invite simply lapses; no pressure after a no).

**Defaults for the product owner** (said with the plan): an offer lasts 3 days, an invite till the inviter's pet is
home; one open offer to each friend; after a no the same pair can't be offered again; offers can be turned off from one
friend; only a friend's spares are seen; a postcard from a place above your level shows as a peek and its gems come once
you reach it; invites only on overnight and once-a-day trips; the together postcard a seventh tile a place, every one
kept, no gems; the joiner's bag by the hours left.

**The plan's reviews (26 December 2026)**: a design review (0 Blockers, 6 Major, 9 Minor, 4 Nits) and an industry review
(0 Blockers, 4 Major, 4 Minor, 1 Nit), all taken in: swaps bring something new only from a place you haven't reached
(asked: "any place") (design M1, industry M1); the invite's place picked among places open to both once a friend's chosen
(design M2, industry M1); a given place's finds only its own (design M3); both farms locked in owner order (design M4);
the joined trip's rows, its length, invites on long trips only, the hours (design M5, industry m4); names only while
friends, `on delete set null`, old rows deleted (design M6, industry M4); every together postcard kept (industry M2, as
Pokémon GO's Postcard Book keeps friends' postcards: niantic.helpshift.com/hc/faq/3196-what-is-the-postcard-book);
`gone` offers (industry M3, as Steam's other offers of the same items expire: store.steampowered.com/news/11395); every
step's checks, copies per card, lapses, the live sign, the reads, hearing back, a rolled card, the shelf for friends
dropped, offers off, the album's order (design minors); View then Swap, "new for you" marks (industry m1, m2: as TCG
Pocket's trades: pocketgamer.com/pokemon-trading-card-game-pocket/trading-feature-revamp), no pressure after a no
(industry m3); the count only of live offers (industry nit); the day's wording, the size budget, `given_by`, 63's send
(design nits).

### The contract: stage 6t (travel food: trips without a bag; written 26 December 2026)

**Why** (the product owner, 26 December 2026, on seeing "Snacks worth 7,700 farm gold for this bag: you've packed
26,000": more snacks than needed, all used up, for nothing more): "if pack more does nothing... why we give this pack
option???? trips should just cost fixed amout, just go, there is no need to choose pack at all"; then "we should have
sepcial seed for travel food, you only can travel if you have enough travel food. maybe you can only get merchant, one
seed per cherchant. it should be not too easy to get. so the travel not only get posecard and also some someg gold, some
rare seed by chance. it would be more fun". **Their answers** (asked the same day): a once-a-day player sends a day trip
**about every other day**; **a starter gift at level 10** (trips open at 10, the merchant comes only with the paddock at
15); **average gold**, and a rare seed on **about 1 day trip in 5**; trips together (6c2): **a friend joins free, only in
the first 30% of the trip's time; the inviter's trip 1.5 × gold, the same rare chance; the joiner half the gold and half
the chance**. **After the reviews** (the same day): no starter gift ("you don't have to offer this at the beginning, this
can be the feature as you progress": your pet travels once the merchant brings its first seed); friends pick travel
berries as any crop ("Pick as any crop").

**When**: after 6c1, before F1, F2 and 6c2 (6c2's joining is built on it: below). Update 68; 6c2's becomes 71.

**Travel berries** (the travel food; the name a default)
- **The crop**: `fruit.travel_berry`, `special` 'trip', `for_sale` false; a once-a-day crop (grade 1's day time);
  **always 20 berries a harvest** (a fixed number: never more for soil, luck, a fast fertiliser or a neighbour's power
  (one rule in `farm_base`'s copy and grow.js's `baseOf`); never lucky (as guard berries: no plump or glowing berries);
  fewer when it's cared for poorly, as any crop); tended, weeded and bugged as any crop; never sold (passed by in Sell
  all, refused alone), never a snack, never in the Shop, the Rare tab, a gift or a collection; its own model (a Model
  Script, as the travel crops'), a cell in the second sprite sheet, its seed's and berries' pictures (an older page draws
  it as a coloured round).
- **Picked by friends** as any crop (the product owner: "Pick as any crop"; stage P's every plant): a pick takes its
  share, the picker's berries travel as theirs; guard berries protect them.
- **Its seed, only from the travelling merchant, one each visit**: a step of its own, `farm_merchant_berry(req)`
  (`farm_lock`, then `farm_answered`; the merchant here (or within its 10 minutes' grace, as `farm_merchant_buy`); a
  claim `berry:<visit>`: "You've had this visit's seed" on a second device); its price in farm gold the day bag's worth at
  your level (`farm_trip_bags`' day row: a little friction, never the limit); **a visit's seed not bought waits: at most
  one carried to the next visit** (two that visit: never a rush to catch the merchant); shown in the merchant's window as
  its own line (a key of its own in a copy of `farm_merchant_json_at`, `berry`: {price, had, waiting}, never in `stock`
  (older pages draw every `stock` entry as a rare seed for acorns)).
- **Its row**: level 10 (trips' level: a picker without the paddock may travel on picked berries), `sell` the grade-1 day
  crop's (a guard dog's fine and a pulled trick's gold read it; never sold), `seed` 0, harvests 1, grade 1's day time and
  XP; the honey bush and clover never reach it (no boosts at its start, as a special plant's).
- **A trip's cost: a berry for each 2 hours away** (1 for a couple of hours, 5 overnight, 10 for a day: no length a worse
  deal than another), taken at Go; no bag, no packing, nothing else used. Go asks first ("Send your cat off? It takes 10
  travel berries, and it's away about a day."). Short: Go waits and says where berries come from (before the paddock:
  "The travelling merchant brings travel berry seeds once you have the paddock (from level 15, the Shop's Ranch part)").
- **No starter gift: a feature you reach as you progress** (the product owner). Trips' place still opens at level 10
  (its album and Swaps); your pet's trip waits for travel berries, said kindly, never a nag: before the paddock "Your
  pet travels on travel berries, grown from the travelling merchant's seed. The merchant comes once you have the paddock
  (from level 15, the Shop's Ranch part)."; with the paddock and none yet, "The travelling merchant brings a travel berry
  seed each visit: plant it, and its berries take your pet travelling." A farm that travelled with snacks before keeps
  its album, souvenirs and swaps; its next trip needs berries (the change said once, on a card: "Trips need travel
  berries now, not snacks: the travelling merchant brings their seed").

**What a trip brings, besides its finds**
- **Farm gold** by the hours away: the old bag's worth (`TRIP.share` of a day's farm at your level × hours ÷ 20: what the
  snacks cost before now comes back; ledger "Your pet's trip"); a trip sent before 68 brings none (its snacks were
  spent; said nowhere).
- **A rare seed by chance**: a trip's chance its hours ÷ 100 (20%, about 1 in 5, for a day; 10% overnight; 2% short);
  rolled when it's sent, hidden, found at home (never by mail); its kind the rare seed gift's at your level on the day
  it was sent (`farm_rare_crop(send day, level)`); **never more than 200 trip-hours without one** (the next trip past it
  brings one); its chance said where the length is chosen ("About 1 in 5 day trips brings a rare seed"); a rare seed
  held already: the new one adds to it (held seeds as any).
- **What a trip finds: the product owner's new rule** (26 December 2026, from the farm's audit: "Each trip goes to a
  completely random place among the unlocked ones, and everything the pet brings comes from that place. Until all 6 of
  its postcards are found, each find is a random one of its 6 postcards: a copy you already have becomes a spare for
  swapping. Once all 6 are found, each visit brings that place's next souvenir until all 4 are home. After that, its
  seeds or a spare postcard."; asked: "one souvenir + the rest seeds"). A find is still every 10 hours away; **the trip's
  place**: any place open to you, at random (finished or not); **each find**: while the place's six aren't all found
  (counting this trip's), a random one of its six (one you have: a spare); once they are, the trip's first find is the
  place's next souvenir (by sort: its keepsakes, then its thing; one a trip) while any are left, and its other finds are
  plain finds (every 4th a spare of that place, the rest a packet of its seeds); a place's set (all six) gives its gems as
  before. So "Back from Pebble Bay" brings only Pebble Bay's things. This replaces 6b's finds' rule: no line of finished
  places, no quiet wait (`TRIP.quiet`, `trip_quiet`), no seeds from another place.
- **Everything at home, listed once** (the product owner: "list what pet bring back, as simple as that!"; asked: "all at
  home, listed once"): nothing comes by mail while the pet's away (the farm's opening no longer finds a trip's postcards
  or packets early: `trip_mail` gone); the homecoming card lists what it brought, once.

**A farm mid-way when 68 runs**: a trip already out was rolled by the old rule (its finds kept; its mailed finds already
found); every later trip by the new one; places finished before keep their souvenirs found; a farm that had the paddock
before 68 may find a seed waiting at its first visit after.

**Older pages and older servers**: an older page's `farm_trip_send(len, bag, req)` still works: the bag ignored (nothing
in it taken), the berries taken instead, refused in words when short (its card doesn't say the gold or the seed: both
given). This page on a server before 68 (no `trip.food`): the bag as before (`fillBag`, `bagWorth` and `packable` kept
for it); `FB.farmTripFoodOff`; Go calls `farm_trip_go` once 68's there, else `farm_trip_send`.

**The page**: Trips' home: the three lengths (each its berries), "You have 37 travel berries", the rare seed's chance, Go;
the homecoming card "+1,200 farm gold" and "and a rare seed!" (its picture); the merchant's window: the travel berry
seed ("one each visit"; "waiting from last visit"); the seed picker and hotbar: its held seeds (a map mark, as travel
seeds); the change's card (once); the warehouse: berries with no Sell button.

**The server** (update 68, after 67): the crop's row and `farm_crops_special_check` with 'trip'; copies of `farm_base`
(fixed 20, never lucky), `farm_act` (planted from the held seed), `farm_sell` (refused), `farm_trick` (allowed), the
merchant's json and the new `farm_merchant_berry`; `farm_trip_food(len)`; a copy of 63's `farm_trip_send` (the bag
ignored, berries taken); `farm_trip_go(len, invite_friend, req)` (6c2's step: here a friend refused, "Trips together come
soon"; the page sends null); the roll's gold and rare seed kept with the trip (hidden); copies of 67's `farm_trip_find`
and `farm_trip_json` (`food`: true, the sign; the berries held) and 66's `farm_trip_land` (`landed.gold`, `landed.rare`);
the roll by the new finds' rule (a copy of 66's `farm_trip_roll`) and 67's `farm_get` without the mail (the change's card: a claim `trip_food_news`); setup.sql. Update 71 (6c2, after F1 and F2) copies what it
changes again.

**6c2 with travel food** (the product owner's answers; 6c2's own text and tasks rewritten before its code): **joining is
free** (no bag, no berries), **only in the trip's first 30%** (a day trip's first 6 hours, an overnight's first 3; an
invite simply goes after that, said to nobody); the inviter's trip brings **1.5 × its gold** (written at the join, under
both locks, only when someone joins), its rare chance as any trip's; the joiner's trip brings **half the gold** of a trip
of its hours at the joiner's level and **half the rare chance** (rolled at the join); the joiner's finds by the hours it
joined; both get the together postcard. Friends who play hours apart rarely overlap in a 30% window: printed by the model.

**The numbers** (the model first; stage 6's runs with the ranch on, the merchant's visits seen): travel berries a year
for each way of playing (one seed each visit seen, a missed one waiting, 20 a harvest, care losses, friends' picks:
5 friends picking at every chance, and a picker with 5 and 20 friends growing them) and the trips they pay for (day trips
about every other day for a once-a-day player from the paddock on); the day each way of playing's first trip comes (the
first berry harvest); a player who never buys the paddock (no trips: said in the window, never a nag); the gold from trips (at most about 3% of the
farm's gold; the gold check 0.97 to 1.05 × against the same run without trips, the ranch on); rare seeds from trips (about
0.7 a week on top of the gems day's gift; rare fruit at most 2% of the gold; golden beans from all sources printed); the
album and souvenirs by the new finds' rule (each place's sixth postcard's day and its souvenirs' days; spares a year;
6b2's first packets within two weeks rerun); for 6c2: a pair who always travel together and every trip joined (rare seeds,
souvenirs' pace and the inviter's extra gold, at most about 1.5% of the farm's: too small to be worth a second account).
The checks that change: `once.n > 200` (about 180 trips), "snacks ≤ 5%" (the seeds' cost instead).

**Tests**: Node (the crop's row; 20 a harvest whatever the soil, luck or fertiliser; the berries by length; the gift; the
chance's words true to the rule); the SQL test (a trip refused without berries, taken at Go, never a bag's things; berries
on rich soil beside a honey bush: 20, never lucky; a friend's pick (as decided); Sell all passes them by; a weed on them;
the merchant's seed: one each visit, two devices, within the grace, a missed visit's waiting, the next visit, the testers'
merchant tool, its price; the change's card once; gold at home by hours (its ledger); a rare seed
by its chance (the dice fixed by the test) and at 200 hours without one, never by mail; a trip out across 68; an older
page's send: the bag ignored; `farm_trip_go` refusing a friend; the new finds' rule (a trip's finds all its place's, a copy a spare, one souvenir a trip once the six are found, then seeds and spares); no mail; 68's guard); steps108 (no bag: the
lengths with berries, Go, the card with gold and a rare seed; before 68 the bag as before); steps98 (the merchant's
seed); steps83 (the bush in 3D and the field); the farm's pages once at the end.

**R34** (section 7): trips' row: no snacks; travel berries from the merchant's seed (one a visit, a missed one waits,
never bought with money); the merchant now holds the key to trips (a pull to come while it's here: softened by the
waiting seed); a rare seed by chance (its chance said, rolled at Go, never bought, at most 200 hours without); gold steady
by hours; the inviter's extra gold small, nothing said when nobody joins.

**Defaults for the product owner** (said with the plan): the name travel berries; a berry for each 2 hours (1, 5, 10);
no gift, trips once the merchant's seed has grown (the product owner's); friends pick them as any crop (theirs);
20 a harvest; the seed's price the day bag's worth; a missed visit's seed waits (one: the visit before by the clock, seen or not); gold back the old bag's worth; a
rare seed's chance hours ÷ 100, never more than 200 hours without one; one souvenir a trip at a finished place.

**The tasks' review (26 December 2026)** (0 Blockers, 3 Major, 7 Minor, 6 Nits), taken in: the waiting seed is the visit
before by the clock, seen or not, bought first (M1); the harvest's other sums (no boosts at its start, never lucky, its
`lost` from its own fruit) (M2); the change's card only for a farm that travelled before 68 (M3); its row written out
(m1); the picker's side in the model (m2); the files named (m3); the fake's old pace for a server before 68 (m4); 6c2
renumbered (m5); a trip's rare seed and the merchant's one-held rule (F1 removes it) (m6); the tests added (m7); the
nits. Then the product owner's new finds' rule and "everything at home" (above), from the farm's audit.

**The plan's reviews (26 December 2026)**: a design review (1 Blocker, 6 Major, 7 Minor, 2 Nits) and an industry review
(0 Blockers, 3 Major, 4 Minor, 2 Nits), all taken in: soil, luck and powers would multiply the berries: a fixed 20, never
lucky (design B1); the model with the ranch on (design M1); the gift against the first harvest (design M2, industry M2: asked: no
gift, trips a feature reached as you progress); rare seeds' pace said truly, golden beans printed (design M3); friends' picks (design M4,
industry m4: asked: as any crop, modelled both sides); every place a new `special` touches (design M5); the merchant's own step and key (design M6); a berry
for each 2 hours, no length a worse deal (industry M1, design m7, as one Nook Miles Ticket a trip:
nookipedia.com/wiki/Item:Nook_Miles_Ticket_(New_Horizons)); trips together in the numbers, alt accounts in Risks
(industry M3, design m5); a missed visit's seed waits (industry m1, against Stardew's Traveling Cart's one-day stock:
stardewvalleywiki.com/Rare_Seed); never 200 hours without a rare seed (industry m2, as gacha games' guarantees); R34's row
(industry m3, design m6); the page on an older server, a trip out across 68, the gift's path, 6c2's rewrite (design m1 to
m4); the words before the paddock, the chance's rule (industry nits); `farm_trip_go`'s null, the seed's price only
friction (design nits).

### The contract: stages F1 and F2 (the farm's audit: its changes; written 26 December 2026, rewritten after its reviews)

**Why**: the product owner asked another session to check the farm for "useless things or logic holes... anything that
is stupid"; read-only checks found the items below (each confirmed in the code), and the product owner decided item by
item (26 December 2026), then a second list. Asked here after the plan's reviews: "Nobody" **removed as decided** (the
industry review's safety point put to the product owner, who kept it: to keep one friend away you unfriend or block);
a full paddock: **"Let an animal go"**; the bale **47,000**; animals already in the meadow **stay and wait**; Sell all
**crops only, asked first**; spare postcards **sold and swapped**. Two other items went into 6t (update 68): what a trip
finds (a random place, everything from it) and the homecoming card ("list what pet bring back, as simple as that!").

**In two parts**, each its own update, tested and on main before the next: **F1** (update 69): visits, rare seeds and the
golden promise (together: unlimited rare seeds need the stack-proof promise), Sell all, spares sold, the guard dog's
words, the Admin's gift warnings. **F2** (update 70): animals (only what fits, "Let an animal go", their numbers), the
bale (beside the animals' numbers), tricks (bugs cost fruit; whoever clears one first gets the full reward), grapes'
power. 6c2 then (update 71).

**F1 (update 69)**
1. **Islands always open to friends** (the product owner: remove "Nobody"; told it changes World visits too). Why: a
   closed island was a one-way shield (`farm_friend_ok` checks only that *their* farm is open: a closed player picked,
   tricked and helped everyone, nobody could touch theirs; `farm_friends` hid closed farms). Every island set to
   "nobody" becomes "friends" when the update runs; its owner is told once on their own island ("Your island is open to
   your friends now. To keep someone off it, unfriend or block them.": a row of its own, `world_reopened`, only its owner's,
   taken once by `world_reopened_take()` from `features/together`); a trigger refuses 'nobody' in kind words for an older page ("Sunrise
   doesn't close islands any more"); the Visitors window keeps who can build, its "Who can visit" a sentence; World's
   words that say "closed to visitors" go; `farm_open_to_friends` and the visit rules commented as always open. Tests
   that set 'nobody' (the SQL test, steps66, the fakes) change.
2. **Rare seeds** (the product owner: "Remove the one-rare-seed rule at the merchant. Also make the Admin panel list only
   rare seeds that can be planted, and turn any stuck ones into normal seeds."): the merchant sells a rare seed whatever
   you hold (server and page words: no "one held at a time", no "plant it first"); the Admin panel lists only crops whose
   rare seed can be planted (a once-only crop, not special: the planting rule's), the server refusing the others for you
   and for a player; every held rare seed that can't be planted becomes that many ordinary seeds of its crop when the
   update runs (counts written directly, never through `farm_give`, which can refuse when the warehouse is full; a
   special crop's (precious, giant, travel) its ordinary seed: intended), and one in a gift opened later turned when it's
   opened (`sunrise_gift_open`'s copy).
3. **(The bale moved to F2**, beside the animals' numbers: see F2.)
4. **Sell all produce: crops only, asked first** ("Sell 34 crops for 12,300 farm gold?"); goods sold kind by kind (those
   kept for the merchant's wares stay); travel berries never; an older page's Sell all still sells goods (the server
   can't tell: accepted).
5. **Spare postcards sold** (asked: "sell and swap"): in the album, a spare (a copy beyond the first) sold for a little
   farm gold (`farm_trip_bags`' short row's worth at your level), asked first ("Sell your spare Starry Dunes 5 for 300
   farm gold? You keep one."; and when a real friend hasn't found it, "Sam hasn't found this one: you could swap it."),
   never the last copy, never a copy in your own live offers (the album's entries say how many are offered); offers *to*
   you that ask for a card you sell are written `gone` once you've no spare left ("already went"); ledger "A spare
   postcard"; a step `farm_spare_sell(card, n, req)`.
6. **The guard dog's words**: "Friends can pick a little of your crops once they're ripe" (they can, at once).
7. **The golden promise counts rare harvests** (the product owner): the planting's sure roll reads the Crop book's number,
   and can't be stacked: a rare crop planted is sure golden when `rare_harvests_since` + the rare crops growing now + 1
   ≥ 20 and no golden one is growing (two planted together at 19 harvests: one golden); `farm_act`'s copy (68's).
8. **The Admin's gifts warn first** (the product owner: "Tell me when I send it"): sending a player something they can't
   take yet says so before it's sent, truly ("Sam has no paddock yet: it waits till they buy one (up to 30 days). Send
   it?") (a rare animal, a merchant visit, a decoration); a gift to everyone says how many can't take it yet; the player
   lookup says whether they have the paddock and their level (a gift for levels below theirs said too).

**F2 (update 70)**
1. **Animals only as many as fit** (the product owner: "only can buy paddock's room can hold"): buying (the Shop's Ranch
   part and the merchant's looks) only while the paddock has room ("Your paddock's full: let an animal go or buy more
   room"); Buy asked first (its price and where it goes); animals given (gifts, the testers', a look as a reward) still go
   to the meadow, never lost; animals already in the meadow stay and wait (moving in when room's bought, or swapped in).
   **"Let an animal go"** (asked: so a full paddock never blocks later kinds): in the Ranch view, asked first ("Let
   Daisy the cow go? She leaves your farm for good."), her goods collected first, a place freed; never the last
   animal's goods lost; a step `farm_let_go(animal, req)`.
2. **The animals' numbers** (the product owner): every newer kind earns more than the one before, a day and a grass
   (today a sheep below a chicken, an alpaca equal to a pig, ducks and cows less a grass): the model sets each kind again;
   animals owned keep working, only their numbers change (rows; every ranch settled at the old numbers first, a cloud's
   timing with them); the ranch's checks (the paddock's payback, the ranch at most about 25% of the field) kept.
2b. **The bale** (the product owner: "make it cheaper"; asked 47,000 before its numbers were checked with giants): never a
   way to make gold (the model counting giant and brushed goods: today 47,000 already makes gold for pigs and alpacas),
   its price set with the new animals' numbers (asked again if it can't be below 59,000 and safe); `farm_trough`'s copy,
   grow.js's `RANCH.bale`, the words.
3. **Tricks** (the product owner: "weed slow, bugs lose production"; "anyone help the plant or anima get same reward.
   you or your friend only one of you can do it. they all allow to do it"): a weed slows the crop once its window's past
   till it's pulled (as now); **a bug eats fruit instead**: once its window's past, while it isn't pulled, it eats its
   share of the crop's fruit by the time it's left (up to 10% of the harvest, the model's), stopping when pulled (a late
   pull still saves the rest), recorded on the plot; the eaten fruit is gone (never the sender's); one bug a crop (as
   now: all bugs on one crop together at most 10%); counted after care, before friends' picks (the owner's floor of 70%
   then from what's left); bugs placed before 70 (a column on `farm_tricked`) keep slowing; bugs leave the slowing sums
   (server, grow.js, the fake: one sum); the card says "a bug ate 2". **Whoever clears a trick first gets the full
   reward** (the owner or any friend; a mosquito the same; never your own trick): only the first; the reward lowered for
   everyone so a helper stays within 1.15 × and alts tricking each other for a main to clear gain nothing (the model's
   abuse checks), always under its price; the Shop's "You both get a little" and every
   "nothing lost" sentence rewritten (R22, section 7, the Shop, 5c2's words for older servers), words saying a *friend's*
   weed slows (a crop's own weeds and bugs cost 5% as before). Travel berries too.
4. **Grapes' power** (the product owner): a power of its own, `sell`: a crop planted beside grapes pays 10% of its
   harvest's sale price in farm gold at harvest (its own ledger line; never on special or travel crops; never added to the
   honey bush's fruit); the words rewritten to say so; the model checks the honey bush stays worth more.

**Not changed** (the product owner): guard berries and dog food usable with no friends; fertiliser on nearly ripe crops;
the trough's Feed step; feeding a friend's trough paying more than your own; collections claimed by hand; daily tasks.
**Words already untrue, fixed with these**: Build's souvenirs' "once that place's postcards are all found" (6t's rule).

**The numbers** (the model first): the bale (47,000: below the chicken's 12 grass's goods); a spare's price (all a year's
spares sold at most about 1% of the gold); the animals' rows (each newer kind more a day and a grass, the ranch at most
about 25% of the field, bales never gold); a bug's share (its cost to the owner about a weed's); a trick's reward to the
first who clears it (never more than its price); grapes' 10% (a special plant's premium as the others').

**Tests**: Node (rows, words); the SQL test (F1: islands moved, the trigger, the farm open to friends; the merchant's rare
seed with one held; the Admin refusing an unplantable rare seed; a stuck one turned, and one in a later gift; the bale's
price; a spare sold (price, last copy, a copy offered, offers to you gone); the golden promise by harvests; F2: buying
refused when full, a look too, gifts to the meadow; let go (goods collected, a place freed); the animals' rows; a bug past
its window eating by time, stopped when pulled, the owner's floor; the first to clear a trick rewarded, the second not;
grapes' 10%; 69's and 70's guards); the steps pages (the Visitors window; Sell all asked; the album's Sell; Buy asked and
refused when full; Let go; the Shop's tricks' words); the farm's pages once at the end of each.

**R34** (section 7): visits (islands always open to friends; to keep one away, unfriend or block); the ranch (buying what
fits, letting one go asked first); tricks (bugs cost fruit while unpulled, a late pull saves the rest; the first who helps
is rewarded); the album (spares sold or swapped).

**Defaults for the product owner**: the islands' message once; a spare a short trip's bag's worth; a bug up to 10% of the
harvest by time; grapes' 10%.

**The plan's first reviews (26 December 2026)**: a design review (2 Blockers, 5 Major, 6 Minor, 2 Nits) and an industry
review (1 Blocker, 1 Major, 4 Minor, 2 Nits): the full paddock (asked: let go), the bale (asked: 47,000), the islands'
safety (asked: removed as decided), the islands' message by a flag and a kind trigger, stuck rare seeds through gifts,
given animals to the meadow, bugs specified (by time, after care, the floor, older tricks, travel berries, every
sentence), selling a spare against offers, the tests and words that break, Sell all on older pages, split in two, the
copies 68's, Sell all keeping what the merchant wants named (industry m1: wares take goods, not crops: crops only is safe),
"Sam hasn't found this one" (industry m2), the full paddock's refusal offering room (industry m3), the bale per kind
printed (industry m4), the always-open checks commented, plainer words (nits). This rewrite is reviewed again for what's
new (items 16 to 23c) before its tasks.

**The rewrite's review (26 December 2026)** (design and industry together: 1 Blocker, 4 Major, 5 Minor, 4 Nits), to take
in before the tasks: the golden promise by harvests can't be stacked (sure only when `rare_harvests_since` + the rare
crops growing + 1 ≥ 20 and no golden one is growing; two planted together at 19: one golden), shipped in F1 with the
merchant's rare seeds unlimited (B1); the first clearer's full reward lowered for everyone so a helper stays within 1.15 ×
(the 5c2 and 5c3 abuse checks, alts tricking each other with a main clearing), never your own trick, always under its
price (M1); bugs: up to 3 a crop today (one of each a friend, 3 tricks): all bugs on a crop together at most 10%, said
how it sits with the care cap (M2); **the bale moves to F2** beside the animals' numbers, the model counting giant and
brushed goods (47,000 already makes gold for pigs and alpacas: 46,000 of goods a bale, about 47,200 with giants): its
price asked again with F2's numbers (M3); grapes' power a way of its own (`sell`: 10% of the harvest's sale paid in gold
at harvest, its own ledger line; never with the honey bush's fruit summed) (M4); the bug's sum by time exact, older bugs
by a column, bugs out of the slowing, the column reset everywhere a crop resets, "a bug ate 2" (m1); letting a look go
(the merchant offers it again), ids not reused, the favourite, meadow animals too (m2); ranches settled at the old numbers
before the new (m3); the Admin's words true (a paddock gift waits up to 30 days), gifts to everyone, the level used (m4);
the islands' flag only the owner's, cleared by a server step (m5); the spare's price from `farm_trip_bags`' short row,
grapes' words rewritten, "where it goes" dropped, the guard dog's sentence again in F2 (nits).

### The contract: stage 6d (grade 5's crops: R9, levels 56 to 70; written 27 December 2026)

**The product owner's ask** (27 December 2026): after trips together, "6d: grade 5 crops". Stage 6's contract names this
part: **6d: grade 5's crops** (R9: levels 56 to 70), as 5d did grade 4: the numbers model's nine grade 5 crops, each its
own model and picture, on sale by their levels.

**The crops** (the numbers model's rows; prices come from the grade, so the levels moved (below) change nothing else):

| Crop | Level | Rhythm | Growing | Fruit | Sells | Seed |
| --- | --- | --- | --- | --- | --- | --- |
| Ginger | 56 | once a day | 21 h | 20 | 1,800 | 3,600 |
| Peaches | 57 | every other day | 42 h | 24 | 2,900 | 7,000 |
| Pomegranate | 58 | a few days away | 63 h | 28 | 3,800 | 11,000 |
| Figs | 59 | once a week | 6¼ days | 36 | 5,800 | 21,000 |
| Kiwi fruit | **61** (was 60) | overnight | 10½ h | 16 | 1,100 | 1,800 |
| Cherries | 62 | morning to after school | 7½ h | 14 | 890 | 1,200 |
| Orchids | **64** (was 65) | back in a couple of hours | 1¾ h | 10 | 290 | 290 |
| Taro | 68 | back in an hour | 52 min | 8 | 180 | 140 |
| Mango | **69** (was 70) | once a day | 21 h | 20 | 1,800 | 3,600 |

(As 5d spread 50's unlocks: 60 had kiwi with the wishing berries, 65 orchids with the lantern tree, 70 mango with blue
crystal soil; each moved one level into a gap. Mango is the grade's second once-a-day crop, a choice for the plant of
the day and the day's gift at the end of the grade, the same numbers as ginger's.)

**Each its own model** (`tools/blender/models/farm_crops_9.py`, a Model Script with `crop_kit.py`'s helpers, as
`farm_crops_2.py` to `_8.py`): the ripe plant only, its foot on the shared mound, the young and growing crops it smaller;
**one material and one mesh each** (`..._own`); each crop's reference first in the script (what makes it read as itself
from above at the farm's slant, and its look-alikes on the field named); the previews checked close up and side by side
with its look-alikes, at the farm's slant and at a plot's picture size (about 54 × 36 px), then in the game beside the
other crops with the avatar. Five are young fruit trees, so **each tree its own outline** (peach an open vase, cherries
a round lollipop, pomegranate a many-stemmed shrub, fig low and wide, mango an umbrella), each crown at most 0.65 m
across (inside its plot, as the avocado's), and its fruit on the crown's front and outer side, never under it (hidden at
the farm's 42° slant); fruit drawn larger than life where a real one would be under 2 px (cherries, the pomegranate's
crown about 2 ×):
- **Ginger** (about 0.55 m): a few separate reed-like canes with narrow leaves in ladder rows, a pale knobbly tan rhizome
  above the mound's surface at the front. (Not the sugar cane, corn, rice or flax: few canes, ladder leaves, the rhizome.)
- **Peaches** (about 0.7 m): an open vase of thin branches showing, long narrow light-green leaves, round peaches with a
  pink-red blush on yellow-orange. (Not the avocado: open, light, blush-pink fruit.)
- **Pomegranate** (about 0.6 m): a shrub of several stems (no single trunk), small glossy dark leaves, big red
  pomegranates with a large crown, a few red-orange flowers. (Red fruit with crowns, dark small leaves.)
- **Figs** (about 0.55 m): a low, wide, open tree, few branches, a few huge bright-green lobed (hand-shaped) leaves,
  violet-green pear-shaped figs. (Not the avocado's near-black fruit: the big lobed leaves, violet-green figs.)
- **Kiwi fruit** (about 0.6 m): a vine on one post with a T-bar (not the passion fruit's two posts and a bar), its round
  leaves along the bar, big brown fuzzy kiwis in a row along the bar's front arm, one cut in half (green flesh, a ring of
  black seeds), as the cape gooseberry's open husk. (Not the passion fruit, beans or peas.)
- **Cherries** (about 0.6 m): a round lollipop crown of mid-green leaves on a bare trunk, big bright red cherries in
  pairs on stems at the crown's front edge. (Not the pomegranate: a round crown on one trunk, paired fruit.)
- **Orchids** (about 0.4 m): a few broad flat leaves at the base, two arching sprays of magenta-pink moth orchid flowers.
  (Not the tulips, lilies, roses, cotton or bluebells: arching sprays, magenta, broad base leaves.)
- **Taro** (about 0.5 m): a clump of three or four very big arrowhead-shaped "elephant ear" leaves, drooping, on tall
  purple-black stalks. (Not wasabi's small round leaves, nor the cabbage or lettuce: huge arrowheads held up on stalks.)
- **Mango** (about 0.75 m: no taller than the lantern tree): a broad umbrella crown of long dark leaves with bronze-pink
  tufts of new leaves, big green-yellow mangoes with a red cheek in bunches at the crown's front edge. (Not the avocado,
  the lantern tree or the peaches: the umbrella, the bronze tufts, green-yellow fruit.)

**Sizes and costs** (SIZES.md, PERFORMANCE.md): the heights above, in proportion to the avatar (SIZES.md's ripe crops
row: the five trees, the kiwi's frame and ginger listed as tall by nature, as 4b's and 5d's were); at most about 2,000
triangles each (Node's check); the field in full under its 80,000 check; steps83 plants its 22 costliest kinds (by real
triangles and parts: grade 5's nine among them, with the mound and the sprout) on Low and keeps its draw-call and
triangle checks, grade 5 in its shared-mound check. **The pictures go on the second sprite sheet**
(`farm_sprites_2.png`, 66 KB: the travel crops' and travel berries', 9 cells, 18 with grade 5), under its tested 300 KB;
the first left as it is (406 KB, at its limit); the page's cell lookup already reads any id on the second sheet; making
the sheet again re-picks its colours, so the nine travel cells are looked at again too.

**On sale**: `ON_SALE` 6 in the model; grade 5's rows `sort` 53 to 61 (after grade 4's 45 to 52; the 400s kept for
later grades), so every older row and sort stays as it is; **the travel crops' prices stay as update 66 made them** (the
model's `travelPrice` pinned to grade 4, as the server's: at levels 56 and up a travel crop still pays about 1.33 × ginger,
above the best day crop, as 6b2's rule wants), so nothing else changes; **update 72** (after 71: it stops with a message without it) only adds rows:
the nine crops (`--sql72`) and two collections. Nothing else changes on the server: every list reads `for_sale` and the
level (the Shop's next 4 locked seeds, rare seeds, the plant of the day's turn (ginger joins it at 56, mango at 69), the
day's gift's seeds, luck, picking, tricks, guarding, the merchant's rare seed). The registry, `MODELS`, the sheet's
cells, `collide.json` (`collide_none`: walked over, as every crop), setup.sql, `tests/pages/farm-rows.json`, BLENDER.md's
model table. The page goes on main with 72 (Supabase's link runs it).

**Two collections** (stage 4c's, each claimed once): **Orchard** (peaches, pomegranate, figs, cherries: 20 gems) and
**Sunny garden** (ginger, kiwi fruit, orchids, taro, mango: 1 golden bean: the later, larger set gets the bean; the
model's gems with every collection's stay within its 3,000 a year). Kept
as 5d's: the model's collections, `--sql72` the thirteenth and fourteenth; grow.js's copy (a Node check keeps them
equal); the page hides a collection until every crop it needs is in the server's rows (before 72 nothing new shows).

**The numbers** (the model first): every way of playing with grade 5 on sale within the model's checks (the weekends
0.5 × once a day, levels' times, the exchange, gold held); Orchard's gems in the year's gems where reached; printed for
the Result.

**Tests**: Node (72's rows the model's word for word; every older update's rows unchanged; every crop's picture, model,
registry entry and file, its own material, one mesh; the collections' two copies equal); the SQL test (72 only adds
rows: every older row unchanged; ginger in the Shop's list at 56, not at 55; kiwi at 61, orchids at 64, mango at 69;
collections 13 and 14 claimed; the run that doesn't run every update first leaves grade 5 out till its section; 72's
guard); steps83 (the 24 costliest kinds: draw calls and triangles; the Shop's next 4 at level 55 showing ginger);
steps88 (level 56's ginger in the seed card and the Shop); steps89 (the two collections; before 72 not there); the
pages each change touches, one at a time.

**Defaults for the product owner** (said with the plan): kiwi at 61, orchids at 64, mango at 69; the travel crops'
prices unchanged; the two collections (Orchard, Sunny garden) and their rewards. The models' looks checked by me close
up (not stopped for).

**The plan's review** (27 December 2026: one reviewer, design and industry): 0 Blockers, 3 Major, 6 Minor, 3 Nits, all
taken in: the travel crops' prices pinned (they'd have moved with `ON_SALE` in the model but not on the server) (M1);
the SQL test's ordered run with a `ran72` flag, grade 5 filtered till then, the plant of the day's and the rare seed's
lists and the collection counts by it (M2, 5d's M1 again); the kiwi apart from 6b2's passion fruit (M3); each look-alike
named and each tree its own outline, crowns within 0.65 m, fruit on the front, big enough to see (m1, m2); sorts 53 to
61 (m3); steps83's 22 kinds (m4); the Node checks it named, the second sheet's count and limit (m5); `--check`'s stage
6, only 66's printer sliced (m6); "Sunny garden", the triangle check's number, ginger's rhizome above the mound (nits).

### The contract: stage 7a (achievements: R20's "achievements in full", R32's trophies; written 27 December 2026)

**The product owner's ask** (27 December 2026): "plan stage 7 achievements". Stage 7 (events, achievements, decorating,
grades 6 and 7) comes in parts, each its own plan and the product owner's choice of order; **7a is achievements**.
Main tasks lead a new player one step at a time and collections ask for sets of crops; **achievements are the long
goals across the whole farm**, counted for life, each with three stars, as farm games do (Hay Day: each achievement in
three levels, a small gem reward each, claimed at the farmhouse).

**24 achievements, 3 stars each (72 stars)**, in six groups of four. Counted **since the farm began** from what the
server already keeps (so a player who's played a while has stars waiting the first time), with two new counts kept by
triggers (helping friends' animals, and trips together: below). The targets are a draft: the numbers model plays every
way of playing and may move them (any move said in the Result); **once live a target is never raised** (only lowered),
so a star claimed stays earned. Never a golden crop (4c's rule: no collection or achievement needs one), never days
played (nobody is paid for logging in every day: R8), never picking from friends or playing tricks on them, and
**nothing a minute crop can pump** (R19's rule for XP: the free 1-minute radish on 24 plots is about 1,400 harvests an
hour, so nothing counts plantings, harvests of crops under half an hour, things sold or button presses).

| Group | Achievement | What's counted | ★ | ★★ | ★★★ | Opens at level |
| --- | --- | --- | --- | --- | --- | --- |
| Fields | Harvester | crops of half an hour or more harvested | 100 | 1,000 | 10,000 | 1 |
| Fields | Busy farmer | daily tasks done (they wait a week, so a weekly player does as many) | 20 | 300 | 1,500 | 1 |
| Fields | Well fed | bags of fertiliser used (bags come only as rewards) | 10 | 100 | 500 | 1 |
| Fields | Many kinds | kinds of crop grown | 10 | 25 | 45 | 1 |
| Growing | Landholder | plots | 12 | 18 | 24 | 1 |
| Growing | Good soil | the soil's steps on your plots (Rich soil 1, Dark loam 2, …: the plots' tiers added up) | 5 | 24 | 96 | 20 |
| Growing | Farmer | your level | 10 | 30 | 60 | 1 |
| Growing | Special plants | special plants' challenges done (of 5) | 1 | 2 | 5 | 10 |
| Luck | Lucky | plump, glowing, bountiful and abundant finds (luck only comes on crops of half an hour or more) | 10 | 100 | 1,000 | 1 |
| Luck | Rare grower | rare crops harvested | 1 | 10 | 100 | 1 |
| Luck | Collector | collections finished | 2 | 6 | 12 | 1 |
| Luck | Giant grower | giant crops harvested from the big bed | 1 | 10 | 60 | 30 |
| Ranch | Rancher | goods collected | 200 | 3,000 | 50,000 | 15 |
| Ranch | Haymaker | grass and long grass harvested (21 hours and more: never pumped) | 10 | 100 | 1,000 | 15 |
| Ranch | Many goods | kinds of goods collected (of 6) | 2 | 4 | 6 | 15 |
| Ranch | Merchant's friend | the merchant's decorations and things for Build you have (of 12) | 1 | 6 | 12 | 15 |
| Trips | Wanderer | hours your pet's been away | 100 | 1,200 | 7,500 | 10 |
| Trips | Postcard album | postcards found | 8 | 24 | 40 | 10 |
| Trips | Souvenir shelf | souvenirs found | 1 | 12 | 32 | 10 |
| Trips | Seen it all | places with every postcard found | 1 | 4 | 8 | 10 |
| Friends | Helping hand | weeds, bugs and dry patches fixed on friends' crops | 20 | 200 | 1,000 | 1 |
| Friends | Animal helper | friends' animals brushed or freed of mosquitoes (each 1), and grass you gave their trough (each grass 1) | 10 | 100 | 500 | 1 |
| Friends | Postcard swapper | postcards swapped with friends | 1 | 10 | 30 | 10 |
| Friends | Travel buddies | trips together (yours or a friend's) | 1 | 10 | 30 | 10 |

(The final list, the model's (7a's build): two of the plan's were changed by what the model showed, and some targets
moved (the Result says which and why).)

(Names our own. "Opens": where that part of the farm opens (special plants at 10, the paddock and the merchant at 15,
trips at 10, the soil's first step at 20, the big bed at 30); one not open yet says "Opens at level 15" and shows no
progress (its count can't move before then anyway). Postcard album's top star is 40, so it isn't Seen it all's 8
places over again. Helping hand counts what the server's `help` count counts; tricks pulled for a friend aren't in it,
as now. Played-for counts (Sower: seeds planted; Market trader: things sold; Full trough: trough fills) were in the
first draft and taken out: a minute crop or a 1-grass press pumps them.)

**Where each count comes from** (all on the server; nothing from the page): `farm_totals`' feed, collect, trip_hours
and help; the daily tasks claimed (`farm_claims`' task keys); grass and long grass harvested (their `kind:` rows); the **harvests of crops of half an hour or more** as `farm_totals`' per-crop `kind:` rows joined to
`farm_crops`' growing time (no function copied); the kinds as the main tasks count them; `farm_farms`' plots and level;
the plots' tiers added up; `farm_challenges` done; `farm_found`'s n summed for the four lucks, and for rare;
`farm_claims`' collections (by their exact keys); the `kind:` rows of the three giant crops; the `kind:goods.` rows;
`earned` rows whose item is one of the merchant's things (from any source: a thing a tester was given first still
counts); `farm_postcards_found`, `farm_souvenirs_found`, and places whose postcards are all found; `farm_swaps` swapped
(either side). **Two new counts, kept by triggers** (no function copied; a trigger survives later copies of the
functions), each writing straight to `farm_totals` (never `farm_count`, whose day table has no such row):
`ranch_help`, after a help row of kind brush or wave is put in the log (+1 for the friend who did it) or of kind feed
(+ its grass); and `together`, after a row is put in `farm_together_found` (+1 for its owner: every trip together's
landing puts one for each of the two, while the table itself keeps only the newest of each place and friend, so it
can't be counted). Each filled in once from the rows there now (the log's last week; every together row), in the same
run as its trigger, `on conflict do nothing`, so it's safe twice. 73 goes on main before 31 December, so the first
brushes (24 December) are still in the log.

**A fix while 73 is open** (the review's M3, a bug from 6c2): `farm_together_found`'s unique index treats a deleted
friend's empty spaces as equal (`nulls not distinct`), so when two friends who went to the same place with you both
delete their accounts, the second deletion fails; the index is made again with ordinary nulls (each deleted friend's row
its own), with a SQL test of the two deleting.

**Rewards**: each star its gems and farm gold: ★ 3 gems, ★★ 5, ★★★ 10 (18 an achievement, 432 in all, about Hay Day's
whole set), and the level's daily-task gold (an hour of 6 plots' profit) × 1, 2 or 3, at the level when it's claimed
(as a daily task's; the model prints the most anyone gains by waiting to claim). One **Claim** on an achievement takes
every star reached and not yet claimed, each its own ledger line ("Achievement: Harvester ★★"). **Three trophies for
Build** (R32's decorations from achievements; decision 0012's earned things, a fifth way to earn: `farm_achievement`):
a **bronze trophy** at 10 stars claimed, a **silver** at 30, a **gold** at 48 (the 20 achievements without friends give
60, so a player can leave out friends and one other part and still have every trophy); each placed in Build as often as
you like, as the merchant's things are. No seeds (R20 lists seeds among achievements' rewards: gems, gold and the
trophies instead, as farm games do). R5's list of where gems come from gains achievements (and its yearly numbers the
model's new ones).

**The numbers** (the model first): its players count each achievement's things as they play (all but the friends'
four, set by hand and said so); printed for each way of playing: the day each star is reached; the targets set so once
a day reaches a first star within about 2 weeks of having that part (the paddock or the big bed bought, the first trip),
★★ within about 4 months, ★★★ a long goal (at least half a year after having the part: the model's check; most a year or
more, the ones that run out sooner (24 plots, the merchant's twelve) within the year); **the grinder** (R19's "an hour of radishes a day") reaches
no star sooner than 0.6 × once a day's day (a check); the bronze trophy within the first month (weekends only: within
about 2 months), the silver within the year, the gold printed (about a year and a half for once a day); every way of playing's gems with
achievements still within the year's 3,000 (its check); the gold within the held-gold check.

**The screen**: the **Tasks** place gets two tabs, **Today** (as it is now: the main task, the day's gift, daily tasks)
and **Achievements** (the Shop's and Trips' pills), each tab with its count of things to claim, so a star ready isn't
hidden under Today. Achievements: "23 of 72 stars" and the three trophies (picture, name, "at 10 stars", got or not in
words, never by colour alone); then the six groups, each achievement a row: its name, what the next star asks ("Harvest
1,000 crops of half an hour or more"), its stars drawn filled or empty with words for screen readers ("2 of 3 stars"),
the progress ("640 / 1,000"; all done: "All 3 stars"), the next star's reward, and **Claim** when a star's ready, each
button named for its row ("Claim Harvester, 2 stars": WCAG 2.4.6); one not open yet: "Opens at level 15". The Tasks
place's dot counts achievements with a star ready, as it counts tasks (inside the farm only). A claim's words:
"Harvester, 2 stars: +8 gems and 36,000 farm gold."; a trophy too: "You've earned the bronze trophy: it's in Build now."
(the feature's `earned()` hook told at once, so Build unlocks it without a reload). In Build a trophy not earned yet is
locked, its words "From achievements on your farm"; a tap opens your farm at Tasks' Achievements (`tasks:achievements`,
a `setTasksTab` as the Trips place has), saying "Silver trophy: at 30 stars (you have 23)." A server before 73: no
Achievements tab.

**The trophies** (a Model Script, storybook nature's look (SUNRISE_NATURE_ART.md), a prop's budget: 500 to 3,000
triangles, 2 to 4 materials, collision built in (COLLISION.md); SIZES.md rows; their pictures on the farm's second
sprite sheet, 21 cells): **bronze** (about 0.9 m) a small two-handled cup on a short wooden post; **silver** (about 1.3
m) a lidded cup with a sprout on top on a stone plinth; **gold** (about 1.5 m, below the avatar's head) a big cup with a
wheat sheaf and a ribbon rosette on a two-step plinth. Each its own outline, so they read apart by shape, not only by
colour.

**The server** (update 73, after 72: it stops with a message without it): `farm_achievements` (the model's rows: n,
group, name, what, the three targets, opens, sort; read by signed-in players); `farm_ach_have(me)` (every count above,
one object, each read by owner; the claims by their 72 exact keys, `what = any(...)`); a copy of 63's `farm_json` (the
latest) adding `achievements` (the counts and the stars claimed), so the dot is right after every action;
`farm_ach_claim(n, req)` (the pace check, your lock, the request answered once, every star reached and unclaimed paid
and recorded in `farm_claims` as `ach:<n>:<star>`, a trophy given through `earn_item` when the stars claimed reach 10,
30 or 48; nothing ready says so kindly); `farm_totals`' check (the latest list with `ranch_help` and `together`); the
two triggers and their one-time counts; `farm_together_found`'s index made again (above); `earned`'s source check and
`earn_item` with `farm_achievement`; the trophies' registry entries `"earned": "garden"`. Safe to run twice. The page
goes on main with 73 (Supabase's link runs it).

**R34** (section 7): achievements' row: counted for life, never streaks or days played, nothing a minute crop pumps,
nothing lost by being away, no time limits, every one shown with its progress, nothing bought, no trophy needs friends.

**Tests**: the model's checks (the grinder's too); Node (the rows the model's; `starsOf`; the stars' sum; the trophies'
models, registry entries and pictures; the second sheet's cells 21 (its check said 18); the earned list both ways:
every `"earned": "garden"` entry a ware, a souvenir thing or a trophy); the SQL test both ways (each count moved by its
act; a radish's harvest not counted, a potato's counted; a claim pays every star reached once, a second claim nothing,
the same request the same answer; the trophies at 10, 30 and 48; both triggers (the friend's brush, feed and wave
counted for the friend, never the owner; every trip together counted for both, past the table's one row a place and
friend) and their one-time counts safe twice; two friends who went to the same place deleting their accounts; 73's
guard); a new page test, steps112 with its `q_steps112.html` (the tabs and their counts, the rows, a claim and its
words, the buttons' names, the dot, a row not open yet, a trophy, Build's locked trophy and its tap; before 73 no tab;
the phone); the pages the Tasks change touches (steps83, 84, 85, 89), one at a time.

**Defaults for the product owner** (said with the plan): the 24 and their names; the stars' targets (the model's); 3, 5
and 10 gems and the gold; the trophies at 10, 30 and 48 stars and their looks; counted since the farm began.

**The plan's review** (27 December 2026: one reviewer, design and industry; the model run, 1,594 checks): 0 Blockers, 3
Major, 7 Minor, 5 Nits, all taken in: trips together counted by a trigger (the table keeps one row a place and friend,
so it could never pass 8) (M1); nothing a minute crop pumps (Sower and Market trader out, Harvester only crops of half
an hour or more, the grinder's check) (M2); the together index's deleted friends (M3, 6c2's bug); the merchant's things
from any source (m1); Full trough out, feeding counted by its grass (m2); Helping hand's words (m3); the clock from
having the part (m4); `tasks:achievements` in farm.js (m5); R5's list, no seeds said (m6); targets never raised (m7);
Postcard album's 40 (n1); Good soil 96 by the tiers (n2); the `earned()` hook (n3); the page file and the sheet's check
(n4); each Claim named (n5); gold at 48, weekends' bronze, counts on the tabs (the review's answers).

### The contract: stage 7b (decorating your field: R32; written 28 December 2026, its review taken in 29 December)

**The product owner's answers** (28 December 2026): after achievements, "Decorating your farm"; decorations at **fixed
spots round the field**, each its own place, shown in the farm window and in 3D, as the paddock's are (you choose which
to have, not where); **farm gold only** (never gems, never Sunrise coins: R5's "exclusive decorations" for gems are not
these).

**What can go round the field**: the field is 4.32 × 5.92 m with no margin: four beds (solid boxes 0.27 m high: jumpable,
as with crops) and 0.8 m paths you walk on. Things the farm draws itself stop nobody (only things placed on the island
collide: `physics/shapes.js`), so a fence, a doghouse or a farmhouse would need the core first (left out; Build already
has a rustic fence and a gate to put round a field). So each decoration is **on a bed's post** (inside its solid box),
**flat on a path**, **overhead** (2.1 m and up over a path), or **a low flower border** just outside the frame (walked
through, as the island's own flower borders are: `shapes.js`). Each model's script marks every part's kind, and a Node
check reads every vertex from the glb (never one box a model: an arch's box covers the path under it).

**Four spots, three styles each** (each style bought once, **in any order** once its level is reached: they're
alternatives, not upgrades; you choose which shows on each spot, or none; the ones you have stay yours). None of them
is a Build thing already (Build has a rose arch, stepping stones, a planter, a stone lantern and a farm sign):

| Spot | Where | Style 1 | Style 2 | Style 3 |
| --- | --- | --- | --- | --- |
| Path | pieces flat on the paths (the cross of 0.8 m paths), each set on the ground under it | gravel (level 15) | crushed shells (35) | red brick in rows (55: herringbone would need too many triangles) |
| Arch | over the back path's entrance (at the front it would hide two plots in the window), posts on the two back beds' inner corner posts, top 2.4 m | a wooden arch (18) | a wisteria arch (38) | a lantern arch, glowing at night (58) |
| Post caps | on the field's four outer corner posts (0.1 m square: the caps fit them) | carved acorn caps (20) | copper caps with tiny weathervanes (40) | little lanterns, glowing at night (60) |
| Border | a low flower border, 0.25 m, just outside the frame (in the picture's grass edge) | marigolds (22) | lavender (42) | tulips and daisies (62) |

**Prices** (the numbers model's: a style costs so many days of a once-a-day player's farm gold at its level: style 1
about 5 days, style 2 about 20, style 3 about 60: about 2 to 3 million, 15 to 25 million and 100 to 150 million; all
twelve about 600 million). A long gold sink, though not endless (once a day has them all in about two and a half years;
later parts can add more styles). **The model**: a buyer who buys a style only when no plot and no land tier open at its level (its golden beans had) is
left to buy (the tiers stay first, as QQ Farm's players are told: land before looks); checks: each tier's day moves at
most 7 days with the buyer on; the gold held at days 182 and 364 lower with it than without (the sink works); once a
day has every style 1 within its first year.

**In parts**: **7b1** the four spots with their first style each and everything they need (the rows, the server, the
Field tab, the window, 3D, friends seeing them, the model's buyer); **7b2** the other eight styles, with the glowing ones'
second material (the paddock's merge draws a second material apart: `ranch.js`; 7b2 gives the glow its own small
layer). This contract is both; 7b1 first.

**In the farm window** (the field's picture, its camera): each decoration drawn as **pieces with their feet**, as the
plants are (each piece rendered alone from the field's camera, cropped to its box, its foot's place in the JSON:
`field_decos` with `metres`, `feet`, `boxes`), so each piece stands in the plants' own order by its foot; the arch as one
piece (every plant in its columns is behind both posts); the post caps one piece a post; the border one piece a side;
the path pieces under every plant. **Weeds, bugs and every plot's marks drawn above all decorations**, and a check in
the pictures' script that no piece's solid pixels cover a plot's foot or its weed and bug points. Pieces at true size (the
crops are drawn 1.7 × in the window; the arch and the posts can't be, as they're fixed to the field).

**The Shop's Field tab** (the Shop's pills; the paddock's decorations stay in the Merchant tab, as now): a card a spot,
each style with its picture, name, price or "From level 38", "Yours"; **Buy** (asked first: "Buy the wisteria arch for
18,000,000 farm gold?", what you'll have left); **Try it** (shown on your field's picture in the window till you choose
again or close: never bought by trying); and the spot's choice as **radio buttons** (UI.md's "Choosing one of a few":
None and the styles you have, a live line "The arch shows the wooden arch."). Friends see your field's decorations
(their view of your farm, and your island in 3D); others visiting your island see what they see of your crops.

**In 3D**: drawn by the garden feature on the field (fixed spots in the field's metres, moved and turned with it, as the
plants: `placeOn`), **merged into one mesh with one material** (`field_deco_own`, a small picture of their colours, as the
paddock's room: one draw call); the path's pieces each set at the ground's height under it (the field clears the grass
there but doesn't flatten it: up to 0.1 m), with a small polygon offset so nothing flickers; each style at most 600
triangles (four caps or four border sides counted together), `collide_none`; in proportion (SIZES.md: the arch 2.4 m (its
row: arches 2.4 to 3.2), the caps about 0.15, the border about 0.25).

**The server** (update 74 for 7b1, 75 for 7b2): `farm_field_deco_kinds` (the model's rows: id, spot, style, name, level,
price, sort; read by signed-in players); `farm_field_decos` (owner references profiles `on delete cascade`, deco, at:
internal); `farm_farms.field_shown` (jsonb: spot → the style shown); `farm_field_deco_buy(deco, req)` (pace, lock,
answered; your level; farm gold through the ledger, "Decoration: wooden arch"; shown at once on its spot) and
`farm_field_deco_show(spot, deco, req)` (one you have, or none); a copy of 73's `farm_json` with `field_decos` ({ have,
shown }); a copy of 60's `farm_visit_json` with what's shown. Safe to run twice.

**R34** (section 7): decorating's row: farm gold only (never gems or money); bought once, kept for good; nothing timed,
nothing by chance; no words a player writes; tried before bought.

**Tests**: the model's checks (the buyer after the tiers, the tiers' days, the gold held lower); Node (the rows the
model's; every vertex of every piece on a post, flat on a path, overhead or in the border strip; triangles, one
material; the pieces' feet and boxes); the pictures' script's own check (no piece over a plot's foot, weed or bug); the
SQL test both ways (a buy at its level with the gold, once, its ledger line; show and none, one you haven't got refused;
a friend's view; a deleted account's rows gone; 74's guard; safe twice); a new page test (steps113: the Field tab, Try
it, buy, the radio choice, None, the pieces over the field with a weed above them, a friend's view; before 74 no tab;
the phone); steps83 (the field in 3D with all four shown: one draw call more, within its limits) and the pages the Shop
change touches, one at a time.

**Defaults for the product owner** (said with the plan): the four spots and twelve styles; the levels; the prices (5, 20
and 60 days); any order; Try it; 7b1 first.

**The plan's review** (29 December 2026: one reviewer, design and industry): 1 Blocker, 5 Major, 8 Minor, 4 Nits, all
taken in: weeds and bugs drawn above the decorations, with a check, and the sign (over plot 16) dropped (B1); pots
don't fit the 0.1 m posts: caps that fit, and a low flower border outside the frame (M1); pieces with their feet, as the
plants, not one layer a spot (M2); the path's pieces at the ground's height, a polygon offset (M3); the check by every
vertex (M4); the buyer after the tiers, the tiers' days and the gold held checked (M5); any order (m1); 7b2's glow its own
task (m2); radio buttons (m3); Try it (m4); "Field", the paddock's in Merchant (m5); nothing Build has (m6); the arch 2.4
m (m7); `on delete cascade` and its test (m8); jumpable beds, 60's `farm_visit_json`, R5's words, other visitors (nits).

### The contract: stage 7c (events: R31; written 29 December 2026, its review taken in)

**The product owner's answers** (29 December 2026): after decorating, "plan events next"; events on **a fixed calendar**
(written in advance, the same for everyone, shown ahead; the Admin panel can start one early for testing); the first
**Lunar New Year**; **the free side first** (the premium side, 300 gems, nothing by chance, in a later part).

**The calendar** (rows, the numbers model's): an event has a name, its farm days (Sydney's), its two crops, its token
and its stall. The first: **Lunar New Year, 6 to 20 February 2027** (New Year's day to the Lantern Festival: 15 days).
**It comes back every year** (its dates written for each year), and the screen says so: nothing it gives is gone for good.
Shown from 14 days before ("Lunar New Year: 6 to 20 February"), never a countdown, never a notice outside the farm (R31,
section 7's row 5). From level 5 (below it: "Lunar New Year: from level 5"). The name always "Lunar New Year" (it's kept
by many peoples: never "Chinese New Year"), no imitation lettering; its banner a goat for 2027 with red lanterns and plum
blossom.

**Its crops**: **mandarins** (a little tree, "once a day") and **plum blossom** ("back in a couple of hours"), each its
own model and picture (the second sprite sheet), rows of their own: `special = 'event'`, `for_sale = false` and an
`event` (so no list of crops on sale ever shows them: the day's gift, the plant of the day, rare seeds, the newest day
crop); **planted only while their event is on** (a copy of the latest `farm_act`), their seeds bought only then (a copy of
`farm_buy`), **priced by your grade** (as the travel crops: their sale at least 0.9 × your best crop of the same rhythm,
from level 5 to 60: a check), so taking part never costs a player gold. **Each harvest of an event crop gives red
lanterns** (the token, always "red lanterns": the farm has a lantern tree and lantern decorations already): the numbers
model sets how many a crop so that the **every-hour player earns at most 2.5 × once a day's red lanterns on the same
farm**, and **the smallest farm that can join (level 5: 8 plots), once a day on half the days, reaches the last step**
(the check, on a small and a big farm; the trick-playing and weekends-only players' steps printed: the weekends-only
player has 5 of the 15 days). Picks take a plant's share as ever; the red lanterns are fixed for each harvest, never by
luck. **Nothing bought with gems gives, grows or speeds red lanterns** (fast fertiliser refuses event crops; the premium
side, when it comes, never gives red lanterns or event seeds), as R5's rule for acorns: they buy acorns, a rare seed and
an earned thing.

**The pass, free side** (R31): 10 steps by **red lanterns earned in all**, each a fixed reward (nothing by chance): seeds
of your newest once-a-day crop, bags of fertiliser, farm gold, 10 gems twice, acorns (R7: an event's free side), 30 gems,
and at the last step **a field decoration from Lunar New Year**: a border of red paper lanterns (the field's Border spot,
its fourth style: never sold for farm gold, shown in the Field tab once you have it). Claimed one by one or all at once;
**a step reached stays yours to claim after the event ends**.

**The stall** (while the event's on): red lanterns for fertiliser, mandarin seeds, acorns, a rare seed, and a red lantern
post for Build (an earned thing: decision 0012's sixth source, `farm_event`; bought once, then "Yours"); the rest as often
as you like (limits by amount: what you have).

**When it ends**: your red lanterns left turn into farm gold (each a quarter of a mandarin's sale at your level: the stage
review, as a whole one made saving them pay more than the crops); its seeds still in your bag turn into farm gold at the
price you paid (never more than today's; never taken away for nothing); crops still growing stay, their harvests
paying farm gold for their red lanterns (never counted toward steps); all said once when you next open the farm, each
its ledger line. The stall and the seeds go till next year.

**The screen**: an **Event** place in the farm window while an event's on or coming (and after, while a step waits): its
name, dates and "Back every year", its crops, your red lanterns (earned in all, held), the ten steps (reached, claimed,
the next one's red lanterns), Claim, the stall (Buy, asked first), the end's words.

**The server** (update 76): `farm_events` (id, name, first day, last day, year, token, sort), `farm_event_steps`,
`farm_event_wares` (the model's rows, read by signed-in players); the two crops' rows (`special = 'event'`, `event`);
`farm_event_on(me, event)` (the calendar, or a tester's own override: one helper used by every step below);
`farm_totals`' check widened for `event:<id>` (earned), the wallet's and ledger's money checks for `red_lanterns` (held,
spent, as acorns are); copies of the latest `farm_act` (planting while it's on; fast fertiliser refused; a harvest's red
lanterns in its `done`, one ledger line a call) and `farm_buy` (its seeds while it's on, priced by your grade);
`farm_event_claim(event, step, req)`, `farm_event_buy(event, ware, req)`; the end's change at the first read after it
(`farm_get`, once); `farm_event_json(me)` in a copy of 74's `farm_json`; `farm_field_deco_kinds` widened (a fourth style,
an `event` column; `farm_field_deco_buy` refuses event styles); the testers' override ("Start it now", "End it now",
"Reset": their own farm only, so their early run never spoils the real one); `earned`'s sixth source.

**R5, R6, R7 and R34**: R5's rule written for events (nothing bought with gems gives, grows or speeds red lanterns); no
golden bean in the pass (R6: fixed beans from level 40 only); R7's acorns from an event's free side and stall; section 7's
row 5: the free side by half the days on the smallest farm; nothing lost (steps stay to claim, red lanterns and seeds
become farm gold, the event back every year); no countdown, no notice outside the farm; nothing by chance; nothing
bought with gems touches red lanterns.

**Tests**: the model's checks (above; gems and beans in the year's totals); Node (rows the model's; the models; the
sheets: the second's cell count, its size; the banner within its budget); the SQL test both ways (seeds and planting only
while it's on; never in the gift's, the plant of the day's or rare seeds' lists; fast fertiliser refused; a harvest's red
lanterns; a step claimed once, after the end too; the stall, the post once; the end's change once; the border never for
sale; the tester's start, end and reset; 76's guard; safe twice); a new page test (steps114: before 76 nothing; coming;
on: crops, red lanterns, a step, the stall; ended: the change said, a step still to claim; under level 5; the phone); the
pages the Shop's seeds and the field's decorations touch.

**Defaults for the product owner** (said with the plan): the dates (6 to 20 February, back every year), the two crops,
the red lanterns a crop (the model's), the ten steps and their rewards, the stall and its prices, the change at the end,
the event's own border and post.

**The plan's review** (29 December 2026: one reviewer): 2 Blockers, 5 Major, 6 Minor, 3 Nits, all taken in: nothing
bought with gems touches red lanterns (B1); event crops their own rows, planted and bought only while it's on, `farm_act`
and `farm_buy` copied (no trigger) (B2); the numbers on the smallest farm, every hour at most 2.5 × (M1); priced by your
grade (M2); the border a fourth style, never sold (M3); the testers' start, end and reset (M4); back every year, the
weekends-only player printed, from level 5 (M5); the checks and sources named, the end's rules, the post once, no bean,
section 7's row, the tests (minors); "red lanterns", a json helper, "Lunar New Year" and a goat (nits).

### The contract: stage 7c2 (the premium side: R31, R5; written 29 December 2026, its review taken in)

**The product owner's answers** (29 December 2026): after 7c1, "plan 7c2 the premium side"; it gives **Build things,
field styles, paddock decorations, an animal look, and special limited plants** ("like dragon something, moon cake
blossom, and more"); **five premium steps, six things**; **the same set every year** (missed things come back; someone
who has them all isn't offered the buy); and the plants **"can be sold for farm gold or red lanterns"** (a change to
R5, 7c1's rule and decision 0012, written in decision 0013 for the product owner to accept with the plan).

**The premium side**: 300 gems (R5's price), bought once an event (each year's its own: `farm_claims
'event_premium:<id>'`), only while it's on and from its level; **only earned gems** (the ledger keeps bought gems apart
once they come; for that PRD to check again). The buy's ledger line is counted as gems spent (`buy_gems`), never a task's
`buy`. It adds a second reward to steps 2, 4, 6, 8 and 10 of the same ten steps, reached by the same red lanterns
earned in all: **gems never buy a step, red lanterns or a free-side reward** (QQ Classic Farm's paid side sells extra
levels at 22 diamonds each; we don't: a level bought would buy the free side's gems and acorns). Bought after steps are
reached, their premium rewards are claimable at once (retroactive, as battle passes do); **each side of a step claimed
on its own** (`event:<id>:<step>` and `event:<id>:<step>:p`), so buying after claiming the free side loses nothing;
claimable after the end as the free side (the Event place stays while a premium reward waits). Nothing by chance. Not
offered, and refused, to someone who has all six; someone with some sees what they'd get ("You'll get 4 new things: you
have the other 2"), as studios show what a pass gives now. A tester's Reset gives the 300 gems back through the ledger
and takes the buy away; the things stay (as the post).

**The six things** (each its own model, made in Blender, checked close up; the same set every year; "has" for each in
brackets):
- **Step 2: the dragon fruit tree** (its plant unlocked: kept for good, by kind, so next year's event needn't buy it
  again) and **step 4: moon cake blossom** (the same): the special limited plants (below), early so they're grown while
  the event's on.
- **Step 6: the red moon gate**: the field's Arch spot's fourth style, a round red gate hung with knots and tassels (its
  own look, never the lantern arch sold for farm gold); never sold, in the Field tab once yours (had: in
  `farm_field_decos`).
- **Step 8: red paper lanterns for the paddock**: a paddock decoration (stage 5b2's), on the shelter; never sold by the
  merchant (`event`); waits, never failing the claim, until you have the paddock ("ready once you have the paddock").
- **Step 10: a lion dance lion** for Build (an earned thing: decision 0012's new source `farm_event_premium`, had: in
  `earned`), and **the New Year coat**: a red-and-gold coat with a gold collar band **for a sheep you already have**
  (a look you put on one of your sheep in the ranch, and take off again; never a new animal: nothing more to collect,
  within the paddock's room); unlocked at once (put on once you have a sheep: built, the stage review); had: unlocked.

**The special limited plants** (event crops of their own, `premium`: never in a list on sale or the merchant's): the
premium step **unlocks** the plant for good; its seeds are then bought with **farm gold** in the Event place, at its
level's price, only while the event's on (as mandarins), planted only then. The dragon fruit tree crops once a day and
moon cake blossom in a couple of hours; each **sells and gives red lanterns exactly as the free crop of its rhythm**
(mandarins, plum blossom: the same sale, seed, fruit and red lanterns a harvest, a check), so **gems buy a look, never
more gold or red lanterns a plot** (the numbers model plays them from the day each unlocks: the premium player's red
lanterns, steps and gold the same as the free player's on the same farm). Fast fertiliser refuses them as every event
crop; at the end their seeds turn into farm gold as the others. For achievements they count as their free twin (never
2 more kinds toward the stars: gems never buy a star).

**The screen**: each step's row shows both sides ("Step 6 · 120 red lanterns · 27,000 farm gold · Premium: the red moon
gate"), a premium reward not bought with its picture and the word "Premium" (never greyed into a nag); one line under
the steps says what the premium side is and its price; **Get the premium side** (300 gems: asked first, what you'll get,
what you'll have left, "Gems never buy steps: the same red lanterns reach them"); short of gems: "You have 180 gems; it's
300." (no route to buy, no nag); bought: Claim for each premium reward reached; had already: "Yours already"; waiting:
"Ready once you have the paddock". The plants unlocked show with the event's crops (their buy as mandarins'); the gate
in the Field tab; the lanterns in the paddock's decorations; the coat in the ranch (a sheep's look: On, Off); the lion
in Build. No countdown, no notice outside the farm. Words, 44 px buttons and focus as UI.md.

**The server**: `farm_event_premium_steps` (kind, step, what: crop, field, deco, thing, look; item); event crops gain
`premium`; `farm_event_unlocks` (owner, item: plants and the coat, for good); the farm's `event` gains `premium`,
`premium_claimed`, `premium_waiting`, `unlocked`, `premium_new` (how many you'd get); `farm_event_premium_buy(event, req)`
(on, its level, 300 earned gems, once an event, not with all six, **refused for players until all its rows are there**);
copies of `farm_event_claim` (each side its own key; a premium reward that waits stays unclaimed, never failing the
claim), `farm_event_json`, `farm_buy` (a premium crop only once unlocked), `farm_json`, the testers' tool (Reset gives
the gems back); `farm_ach_have` (premium crops as their twin; event decorations out of "Merchant's friend"); the
merchant's picks and asks leave out event rows; a sheep's coat put on and off (`farm_animal_look`). **Update 78
(7c2a)**: the third look first, then the buy, the claim, the plants, the gate, the lion, the coat. **Update 79 (7c2b)**:
the lanterns for the paddock (the last row: the buy opens to players with it). Both before 6 February 2027.

**R5, R31 and decision 0012 as they change** (decision 0013): R5's "gems never buy farm gold" keeps one exception: an
event's premium plants, whose seeds are bought with farm gold and which crop only as its free crops; 7c1's "nothing
bought with gems gives red lanterns" the same (never more, never sooner: fast fertiliser refused); 0012's "never for
gems (a paid side of a pass included)" gives way for the premium side's things, paid with earned gems only. Golden
beans, acorns, goods and steps never. **For later gem packs**: no pack's fertiliser may touch an event's crops (as R5's
rule for grass).

**Tests**: the model (the premium plants the free crops' numbers, played from their unlock day; the premium player's red
lanterns, steps and gold the same; 300 gems by day 60 once a day); Node (rows, models, sheets, the third look's
pictures, every older look unchanged); the SQL test both ways (earned gems only; once an event; only while on; not with
all six; fewer than 300 gems; retroactive claims; premium after the free side's claimed; ended with only premium left;
a paddock or sheep missing: the claim still works; the unlock and the seeds; fast fertiliser refused; achievements and
the merchant unchanged; the ledger line as `buy_gems`; Reset's gems back; never a step or a red lantern bought); page
tests (steps115 for 7c2a, steps116 for 7c2b); steps102 (the ranch's 3D, the looks), steps114, steps113.

**The plan's review** (29 December 2026: one reviewer): 1 Blocker, 7 Major, 7 Minor, 1 Nit, all taken in: the coat on a
sheep you have, never an extra animal (B1); 0012 amended openly (M1); each side claimed on its own (M2); unlocks for
good, the buy per event, "has" for each (M3); the plants on steps 2 and 4 (M4); achievements and the merchant kept clear
(M5); the third look first, the buy closed to players until every row's there (M6); the third look sized L, the collar a
painted band (M7); Reset, gem packs, the gate's own look, the tests, the sources, the storage, short of gems (minors);
step 6's 120 (nit).

### The contract: stages 7d and 7e (grades 6 and 7's crops: R9, levels 71 to 100; written 29 December 2026, its review taken in)

**The product owner's ask** (29 December 2026): after the premium side, "plan grades 6 and 7 crops"; grade 6's
**dragon fruit becomes papaya** (the premium side has a dragon fruit tree) and grade 7's **truffle becomes olives** (the
pigs make truffles). As 6d did grade 5: the numbers model's crops, each its own model and picture, on sale by their
levels; two stages: **7d grade 6** (levels 71 to 85, update 80) and **7e grade 7** (86 to 100, update 81). (A default
for the product owner: the model's most active player is level 54 after a year, so these grades are for the long run;
built now as asked.)

**The crops** (the numbers model's rows: prices from the grade; R9's rhythms, the long ones first):

| Grade 6 | Level | Rhythm | | Grade 7 | Level | Rhythm |
| --- | --- | --- | --- | --- | --- | --- |
| Coconut | 71 | once a day | | Coffee | 86 | once a day |
| Peonies | 72 | every other day | | Vanilla | 87 | every other day |
| **Papaya** (was dragon fruit) | 73 | a few days away | | Ginseng | 88 | a few days away |
| Macadamia | 74 | once a week | | Yam | 89 | once a week |
| Lychee | 75 | overnight | | Cocoa | **91** (was 90: Purple crystal soil's) | overnight |
| Tea | 77 | morning to after school | | Cherry blossom | 92 | morning to after school |
| Bamboo shoots | 80 | back in a couple of hours | | Saffron | 95 | back in a couple of hours |
| Artichoke | 83 | back in an hour | | Starfruit | 97 | back in an hour |
| Lotus | 85 | overnight | | **Olives** (was truffle) | 99 | a few days away |
| | | | | Moonflowers | 100 | once a day |

(Lotus is grade 6's second overnight crop, olives and moonflowers grade 7's second few-days and once-a-day: a choice for
the plant of the day and the day's gift at a grade's end, as mango is grade 5's.) The rows' stage `7d` and `7e` (the
event crops' `7` kept theirs: no filter by stage ever takes one for the other); their sorts after grade 5's (62 to 70,
71 to 80: clear of the travel crops' 400s and the event crops' 700s).

**Each its own model** (`farm_crops_10.py` for grade 6, `farm_crops_11.py` for grade 7: Model Scripts with
`crop_kit.py`'s helpers, as `farm_crops_9.py`): the ripe plant only, its foot on the shared mound; one material and one
mesh each (`..._own`), at most about 2,000 triangles; each crop's reference first in its script; the previews checked
close up beside its look-alikes, then on the field beside the other crops. The trees each their own outline, crowns at
most 0.65 m across, fruit where the farm's 42° slant sees it (on the crown's front and outer side; cocoa's pods on the
trunk's front, coconuts at the crown's front under the fronds' tips), larger than life where a real one would be under
2 px. Heights in proportion to the avatar (SIZES.md's ripe crops row; coconut tall by nature, capped at 0.75 m as mango):
- **Coconut** (0.75 m): a curved, ringed palm trunk, a top of long feathery fronds arching out, a cluster of round green
  coconuts at the front of the crown. (Not the papaya's straight trunk and split leaves, nor the dragon fruit tree.)
- **Peonies** (0.45 m): a round bush of deep-cut leaves with huge ruffled pink and cream flowers, a few round buds. (Not
  the roses: bigger, rounder, ruffled flowers, no thorny canes.)
- **Papaya** (0.7 m): a straight slim pale trunk, a few huge deeply split leaves on long stalks at the top, a ring of
  green-orange papayas clustered at the trunk's top. (Not the coconut's fronds, the fig's lobes or the taro's arrowheads.)
- **Macadamia** (0.6 m): a dense tree of long holly-edged dark leaves, round green husked nuts in hanging strings, a few
  split showing the brown nut. (Not the mandarins' orange balls or the avocado's dark fruit.)
- **Lychee** (0.6 m): a broad dome of glossy pointed leaves, bunches of bumpy rose-red lychees hanging at its front, one
  peeled white. (Not the cherries' pairs on a lollipop, nor the pomegranate's crowned fruit.)
- **Tea** (0.4 m): a clipped, flat-topped bush of small glossy dark leaves with bright pale new tips across its top. (Not
  the other bushes: flat-topped, the pale tips.)
- **Bamboo shoots** (0.5 m): a few tall thin green canes with narrow leaf sprays, and fat brown-sheathed shoots coming up
  from the mound at the front. (Not the asparagus's spears or the sugar cane: the canes' leaf sprays and the fat shoots.)
- **Artichoke** (0.5 m): a fountain of big silvery jagged leaves, two or three green globe heads on stout stems, one
  opening purple. (Not the cabbage: the silver jagged leaves, the globes on stems.)
- **Lotus** (0.45 m): a small round glazed water bowl on the mound, big round green pads on it and over its rim, one pink
  lotus flower and a seed pod on tall stems. (Not the lilies or orchids: the bowl, the pads.)
- **Coffee** (0.65 m): an upright shrub of long glossy dark leaves in pairs, red and green coffee cherries in clusters
  along its branches' front. (Not the pomegranate's crowned fruit, the mandarins or the tea's flat top.)
- **Vanilla** (0.6 m): a green vine climbing a wooden post, thick oval leaves, long dark green vanilla pods hanging in
  bunches, a few pale yellow flowers. (Not the beans, kiwi, passion fruit or the moonflowers' cane frame: one post, the
  pods.)
- **Ginseng** (0.35 m): low, a whorl of five-fingered leaves on a stem, a tight bunch of bright red berries on top, a
  pale forked root showing at the front of the mound. (Not the strawberries or wasabi: the whorl, the red bunch, the
  root.)
- **Yam** (0.45 m): a twining vine on a short wooden tripod, heart-shaped leaves, a big rough brown yam showing at the
  mound's front. (Not the sweet potato, taro or potato: the tripod, the big tuber.)
- **Cocoa** (0.65 m): a small tree with long drooping leaves, big ribbed yellow-orange cocoa pods growing straight from
  its trunk's front. (Not the papaya: pods on the trunk, a leafy crown.)
- **Cherry blossom** (0.6 m): a little tree on a dark trunk, its crown dense pale-pink pompoms of blossom, a few petals
  on the mound. (Not the plum blossom's bare twigs, nor the cherries' red fruit.)
- **Saffron** (0.25 m): a low clump of grassy leaves with lilac crocus cups, each showing three red threads. (Not the
  lavender's spikes.)
- **Starfruit** (0.6 m): a tree of small paired leaves with yellow five-ridged starfruit hanging at its front, one cut to a
  star. (Not the mango, mandarins, macadamia or moon cake blossom: the star shape.)
- **Olives** (0.6 m): a gnarled twisted trunk, a loose crown of narrow silvery-grey leaves, dark purple and green olives
  along the branches. (Not the macadamia's dark leaves or the avocado: silver-grey, gnarled.)
- **Moonflowers** (0.6 m): a vine up a little three-cane frame, heart-shaped leaves, big white trumpet flowers open on its
  front. (Not the beans, peas or vanilla: the cane frame, the white trumpets; not the moon cake blossom's gold discs.)

**The pictures** on the second sprite sheet (25 cells, 149 KB, one palette of 256 colours; 34 with grade 6), under its
300 KB; making it again re-picks the colours, so its travel, grade 5 and event cells are looked at again; **grade 7 on a
third sheet** if the second would pass about 270 KB or its colours band. The first sheet left as it is (398 KB).

**Collections** (the Crop book, as 6d's: 20 gems and a golden bean each; `grow.js`'s copy too): grade 6 **Tropics**
(coconut, papaya, macadamia, lychee) and **Garden pond** (peonies, tea, bamboo shoots, artichoke, lotus); grade 7 **Spice
market** (coffee, vanilla, ginseng, cocoa, saffron) and **Last harvest** (yam, cherry blossom, starfruit, olives,
moonflowers).

**On sale and prices**: `ON_SALE` 7 in 7d (grade 6), 8 in 7e (grade 7); every older row and sort as it is; the travel
crops keep theirs (pinned to grade 4: still above the best day crop). **The events' crops are priced by your grade, as
7c's contract promised (at least 0.9 × your best crop of the same rhythm)**: updates 80 and 81 also write
`farm_event_prices` for levels 71 to 100 (all four event crops, the premium twins equal), and the model's check runs to
level 100. Each update only adds rows (and those prices); 80 stops without 79, 81 without 80 (a row of 80's:
`fruit.coconut`); safe twice.

**Tests**: the model (each crop the best for its label within its grade, its seed at most 12% of its crop, level pace,
the gem check with the collections, the event crops to level 100); Node (rows, models: triangles, one material, the
sheets' cells and size); the SQL test both ways (the rows, `ran80 ? 7 : ran72 ? 6 : 5` where grades are counted, the
collections, the event prices); the pages: steps83 (its 22 costliest kinds picked by their real triangles and parts, the
new models in its shared-mound list), steps88, steps89 (the collections: before 80 not there), steps95.

**The plan's review** (29 December 2026: one reviewer): 0 Blockers, 3 Major, 6 Minor, 1 Nit, all taken in: the stages
`7d`/`7e` (M1); the event crops priced by grade to level 100 (M2); each crop its height, outline and look-alikes (M3);
the lotus bowl and cocoa's and coconuts' fruit decided; the collections' rewards and grow.js; steps89, steps83's picks,
the SQL counts; a third sheet if needed; 81's guard; 7e's own tasks; the timing said; the collections' names.

### The contract: stage 7f (the year's animal: a banner a year and a lantern for Build; written 29 December 2026, its review taken in; the product owner's go the same day)

**The product owner's ask** (29 December 2026): "plan the yearly event banners" (the full review: the banner is chosen
by the event's kind, so 2028 shows 2027's goat). Asked three things, their answers: **how many**: all 12 now (the
animals come round every 12 years, so 12 cover every year; not "the next 2 years only" or "one banner with no animal");
**the words**: say the year's animal under the banner (not "picture only"); **more than the banner**: "both" (the
banner and a thing for Build, not "banner only").

**The year's animal:** rat, ox, tiger, rabbit, dragon, snake, horse, goat, monkey, rooster, dog, pig: the year's place
in the twelve (2020 the rat, so 2027 the goat, 2028 the monkey, 2036 the dragon). The Chinese calendar's animals by their
English names (a default the product owner is told: Vietnam's has the cat and the buffalo for the rabbit and the ox,
Japan's the boar for the pig; 7c1's banner showed the ranch's sheep for the goat, now a goat). On the calendar's rows:
`farm_events.animal` (Lunar New Year's rows only; filled in by the database from the year whenever a row's added or
changed, so it can't be wrong and a later year gets its own) and
`farm_events.thing` (the year's Build thing, `garden.event_zodiac_<animal>`); the numbers model's rows; a Node check of
every row.

**One model an animal, used twice: a festival lantern** (`tools/blender/models/zodiac_lanterns.py`, one Model Script
for all 12, their base, frame and paper shared): the year's animal as the big paper lanterns put up for Lunar New Year:
a stylised figure of red, gold and cream paper on a light frame, glowing softly (its material only, never a light), on a
low wooden base. Each told apart by its outline (the ox's horns, the tiger's stripes, the rabbit's ears, the dragon long
on three posts, the snake in an S, the horse mid-trot, the goat's curled horns and beard, the monkey sitting with its
tail curled, the rooster's comb and tail, the dog sitting, the pig round, the rat with its long tail). In proportion to
the avatar (a SIZES.md row): about 0.9 to 1.1 m tall (the dragon about 1.6 m long, the snake low); at most 3,000
triangles and 4 materials (red and cream paper, gold, the base's dark wood); plain colours, no picture, at most 100 KB a
file (a Node check each: the Build tray loads every one to draw its tile; built, 58 to 97 KB, lighter than the lion); collision built in (base and body as boxes; `collide --report` and the walk map).
References first in the script. Checked in two batches of six close up, then all 12 side by side at the tray's 56 px
(each must be told apart), then one in Build beside the red lantern post.

- **In Build** (`garden.event_zodiac_<animal>`, earned on the farm, as the red lantern post): "Monkey lantern", "from
  Lunar New Year in the year of the monkey on your farm"; locked till earned. Tapped while locked: your farm's window
  (the Event place while it's on or coming) saying "The monkey lantern: from step 10 of Lunar New Year in the year of
  the monkey (next in 2028)." (the next year worked out from the animal, so it's right past the calendar's last row).
- **On the event's last step:** step 10 (200 red lanterns) gives the year's lantern (`farm_events.thing`) with its red
  lantern border (the border only the first time: from 2028 step 10 would otherwise give nothing to a farm that has it).
  The claim's answer lists what was had, as the premium side's does: "the red lantern border for your field and the
  monkey lantern for Build", with "(yours already)" after one you have; the page reads your Build things again after.
  Claimed after the end as now (2027's step 10 claimed in 2028 gives the goat). No new step, no new money; gems never
  buy a lantern.
- **A missed year's lantern** (the review: 7c1 says nothing an event gives is gone for good; **the product owner's
  answer, 29 December 2026: sold at the stall**): while the event's on, its stall sells each earlier year's lantern you
  don't have (the calendar's years before this one), once each, for 150 red lanterns (as the post); a row each, the
  newest first. (Not "back in 12 years".)

**The banners** (`tools/blender/event_banner.py`, one run makes all 12): the same scene as now (a soft green bank, the
mandarin trees and plum blossom, the two red lantern posts and the lanterns on a line, a warm evening sky, no lettering)
with the year's lantern big in the middle; `assets/world/sunrise/event_lunar_<animal>.webp`, 720 x 240, at most 40 KB
each (a Node check for all 12), loaded only in the Event place, one at a time. The old `event_lunar.webp` stays: a page
before update 83 shows it, and a picture that fails to load falls back to it.

**The words:** under the event's name: "2028 is the year of the monkey." while it's on or over; while it's coming
before the year starts, "The year of the monkey starts on 26 January."

**The testers:** "Start it now" picks the year (the calendar's years, the next one first), so the product owner can see
every year's banner, line and lantern on their own farm. Reset keeps things (the lantern too, as the post and the lion:
then "yours already"); Start over takes the lantern with the farm's other earned things.

**The server** (update 83, after 82; Supabase's GitHub link runs it, before 6 February 2027): the two columns and the
rows; `farm_event_json` says the animal; `farm_event_claim`'s last step also gives the year's thing (source
`farm_event`, once), its answer listing what was had; `farm_tester_event_year(event, req)` (its own function: `farm_tester_event` as it was). Decision 0012's `farm_event`
source: "a thing from an event's stall or its steps". A page before 83: the old banner, no line, no lantern (as now).
Testers who claimed 2027's step 10 before 83 get the goat after a Reset.

**Tests:** the model (12 animals, every row's animal by its year, the things); Node (the words both ways, the registry's
12 things and their "from" words, collision entries, 12 model files at most 50 KB (100 KB as built: the 7f Result), 12 WebP banners at most 40 KB); SQL
(83 runs twice; the columns, the check refusing a wrong animal; step 10 gives the lantern once, the border the first
time only, then the lantern alone in a later year, "had" listed; 2027's step 10 claimed in 2028 gives the goat; a
tester's chosen year; Reset keeps the lantern; Start over takes it; achievements and the merchant's count unchanged;
guard); pages (a 2027 and a 2028 event: the banner and the line, "starts on" while coming; the old banner when a picture
fails; step 10's words both ways; claimed: the lantern in Build, unlocked; a locked lantern tapped in Build opens the
Event place, never the merchant; the tester's year picker; every button 44 px; a phone's size); the test copies of the
registry, collision file and rows; the Garden tray opened on a phone, timed.

**Sizes and speed:** 12 models at most 100 KB each (58 to 97 KB), loaded by the Build tray as its other things; 12 banners about
40 KB each, one loaded at a time; nothing more on the field or the island.

**Done when:** each year's Event place shows its own animal's banner and line; step 10 gives that year's lantern; the 12
lanterns are in Build (locked till earned); testers can try any year; every test passes; pushed, update 83 run live.

### The contract: stage 7g (Mid-Autumn, the second event: written 29 December 2026, its review taken in)

**The product owner's ask** (29 December 2026), after signing stage 7 off: "a second farm event": **Mid-Autumn**, copying
**all** of Lunar New Year's shape. Their answers: the token **moon lanterns**; its crops **pomelos and osmanthus**; its
fantasy premium plants the **Moonlit pomelo tree** and the **Moon palace osmanthus** (the rule: "fantasy is the key for
these limited and special seeds"); its yearly keepsake **a rabbit lantern, a new colour each year**.

**When:** 15 days with the festival's full moon in the middle (7 days before to 7 after), from level 5, 14 days' notice,
as Lunar New Year: 2027 (15 September, so 8 to 22 September) to 2036 (4 October), the calendar's rows (the model's
three-years-ahead check covers both kinds). Mid-Autumn's full moon days: 2027-09-15, 2028-10-03, 2029-09-22, 2030-09-12,
2031-10-01, 2032-09-19, 2033-09-08, 2034-09-27, 2035-09-16, 2036-10-04.

**Three stages** (one plan; each pushed when it's tested and reviewed):

- **7g1: events of more than one kind** (no change a player sees). Today "red lanterns", the mandarin (the end's
  change into farm gold), the 6 premium rows and 300 gems are written into the server, the page's words, the numbers
  model and the pretend server. A row for each kind of event (`farm_event_kinds`: its name, its token's money and
  words (one, many), the crop its token's farm gold follows, its premium side's rows and price) and every place read
  from it:
  - the server: `farm_act` (a harvest's tokens, a late harvest's gold by the crop's own kind), `farm_event_settle`,
    `farm_event_json`, `farm_event_buy`, `farm_event_premium_buy`, `farm_tester_event` (Reset zeroes the kind's money,
    gives back what was paid), the yearly keepsake trigger, the wallet's and ledger's money checks (`moon_lanterns`);
  - the page: event-window.js's token words, rules and premium line; farm.js's harvest and fast-fertiliser words;
    grow.js's end words, year line, keepsake words, `premiumWords` (any Build thing, "an alpaca"); the tester window;
  - the model (each kind's steps, stall, premium side, token gold; its checks per kind; two premium sides a year, 600
    gems, in the gem check; no two events' windows, with their notice, ever overlap) and the pretend server;
  - the `lanterns` columns keep their name, meaning "the event's token"; decisions 0012 and 0013 say "the event's
    token"; the stall's earlier-keepsake row becomes `what = 'yearly'` (any kind's) (as built: `zodiac` kept, for any kind; the 7g1 Result).
  - **Two kinds in one Event place** (the review): an event of another kind that's on or coming comes first; an ended
    one with a step to claim shows as a line under it ("Lunar New Year: a step still to claim", Open); its dot too (as built: Claim, not Open; the 7g1 Result).
  - **Two endings at once** (a player away from February to October): each kind's change said on its own.
  - **Build's locked things** say their own kind's stall and token, never the event that's on.
  - **A tester starting another kind** ends and settles the one on first (as built: resets it; the 7g1 Result), so nothing leaks into the real dates; Reset
    picks the kind on.
  - Tests: every existing test unchanged, and a pretend second kind (its money, settle, words, priority).
- **7g2: Mid-Autumn's free side** (update after 7g1's): the calendar's ten rows; the two crops (**pomelos**, once a
  day, 4 moon lanterns a harvest, as the mandarins; **osmanthus**, back in a couple of hours, 1 a harvest, as the plum
  blossom: each its own model, priced by grade as the event crops are); the same ten steps (step 10 an **osmanthus
  border** for the field the first time, and the year's rabbit lantern); the stall (as Lunar New Year's: fertiliser,
  acorns, a rare seed, 5 pomelo seeds, **a moon lantern post for Build** once, and each earlier year's rabbit lantern
  you haven't, 150 moon lanterns each); the end's change into farm gold (pomelos' price); its banner; its words.
  - **The yearly rabbit lantern** (step 10): the jade rabbit (the moon's rabbit) as a festival lantern for Build, in
    the lanterns' style (stage 7f), a new colour each year: **twelve colours** (the review: six would repeat inside the
    calendar, 2033 jade again, so step 10 would give a returning player nothing new): jade, silver, gold, rose, sky
    blue, violet, coral, teal, amber, indigo, ruby, lilac (pearl and mint at first: too like silver and jade at
    the tray's size), then round again (2027 jade, as the animals' twelve); one
    model script, twelve colourings (`garden.event_rabbit_<colour>`, at most 100 KB each, the Build tray timed on a
    phone), filled in on each Mid-Autumn row by the database from its year (its own `colour` column; `thing` its
    keepsake); this year's never offered at the stall, each once.
  - **The osmanthus border:** the border's fifth style (the field's styles widened to five; the Field tab shows five).
  - **The banner** a year's colour: a dusk sky with a huge full moon, the moon lantern posts, pomelo trees and
    osmanthus, the year's rabbit lantern in the middle (`event_midautumn_<colour>.webp`, twelve).
  - **Its line:** "Mid-Autumn is on 15 September. This year's rabbit lantern is jade." (Mid-Autumn is spring in
    Australia: the festival keeps its name.)
- **7g3: Mid-Autumn's premium side** (300 earned gems once an event, the same rules as Lunar New Year's): six things on
  steps 2 to 10:
  - the **Moonlit pomelo tree** (the pomelos' twin: the same numbers): a silver tree hung with glowing pale-blue
    pomelos like little moons, a jade rabbit at its foot;
  - the **Moon palace osmanthus** (the osmanthus' twin): a glowing golden osmanthus on a silver-white tree, a small moon
    palace floating over it;
  - **jade rabbit post caps** for the field (the caps spot);
  - a **jade rabbit with its mortar** for Build (the moon's rabbit pounding the elixir, on a cloud base);
  - the **moonlight coat** for an alpaca (silver with stars, on and off in the ranch; "ready once you have an alpaca",
    level 32);
  - **a string of paper moons** for the paddock (the review: not more "lanterns"; its own spot, on the ground or the
    shelter, its collision checked; waiting for the paddock, never the merchant's).

**Fantasy first:** every Mid-Autumn plant and thing is checked against "does this look like an ordinary crop?" before
it's shown (the product owner's rule): the two free crops look like themselves (pomelos, osmanthus), the premium twins
and keepsakes look magical.

**Pictures and sizes:** the crop pictures go on a third sheet (the second's near its 270 KB line); the alpaca's coat
slot and file size checked; a SIZES.md row for every new plant and thing (the moon palace over the osmanthus counts in
its height); glow from the material only.

**Tests:** as 7c1, 7c2 and 7f did for Lunar New Year, for Mid-Autumn too (SQL, the model's 2.5× and smallest-farm checks
per kind, Node, a page test a stage); 7g1's own: every existing test unchanged; the review's cases (another kind coming
while a step's waiting, a tester switching kinds, 2033's colour, the fifth border style, Build's words per kind).

**Done when:** Mid-Autumn comes on its days with its crops, moon lanterns, steps, stall, yearly rabbit lantern, banner
and premium side; Lunar New Year exactly as before; every test passes; pushed, the updates run live.

### The contract: stage 7h (the tidy-up: written 30 December 2026, its review taken in)

**The product owner's ask** (30 December 2026, after signing off 7f and 7g): "Farm tidy-up", the four leftovers of the
final review offered: the server's "a alpaca", unused code, old picture files still on the site, and one shared
picture for each lantern. No new features; nothing a player has changes.

**1. The server's words (update 89).**
- The moonlight coat put on the wrong animal said "The moonlight coat is for a alpaca." (`farm_animal_coat`): "an"
  before a, e, i, o, u.
- Running short of an event's money said "Not enough moon_lanterns." (`farm_pay`, in a race the page greys out): the
  event's own word (`farm_event_kinds.token_many`: "Not enough moon lanterns."; "farm gold" as before).
- The page shows a server message only if it's on its list (`friendlyError`, js/online/server.js), so these two and
  "The % comes from the premium side's steps." go on it (players saw "Something went wrong"); the test fake says the
  same.

**2. Unused server code (update 89).** `farm_event_lantern_gold` has no callers in any function's latest version
(the latest `farm_event_settle` uses `farm_event_token_gold`): dropped. `farm_act` still adds up `lan_all` and
`late_gold` and never reads them: the latest `farm_act` copied with those four lines taken out, nothing else changed.
A SQL check: the function is gone, a red lantern harvest and a late one pay exactly as before (the existing checks,
unchanged).

**3. Old picture files.** Eleven old picture sheets are still in `assets/world/sunrise/` (the field decorations'
14, 42, 50, 51; the second crop sheet's first `farm_sprites_2.png` and its 18, 21, 23, 25, 34, 44: about 1.8 MB), named
nowhere. Deleted. The two just replaced (`farm_field_decos_59.png`, `farm_sprites_2_46.png`) are kept: a page already
open loads its sheet by the name it read when it opened (`farm_sprites.py` keeps them on purpose). From now on
`farm_sprites.py` deletes sheets older than the one it replaces. A Node check: each family's sheets in the folder are at most the one
`farm_sprites.json` names and the one before it.

**4. The lanterns: one painted material instead of four flat colours.** The 28 event things (12 zodiac lanterns, 12
rabbit lanterns, the lion, the jade rabbit with its mortar, the two posts) each have 4 or 5 flat-colour materials.
Flat colour reads as plastic (ASSET_GUIDELINES 4.2): that's the main reason. Draws go down too: the game draws each
kind placed as one layer per part, so a kind of lantern costs 4 draws (and its shadows) however many are placed, 1
after.
- **One material, two small pictures**, per family (the zodiac lanterns share one; the rabbit lanterns share one; the
  lion and lantern post one; the moon post its own; as built, the mortar rabbit the rabbits'): a **colour picture** of soft mottled bands (red
  paper, cream paper, gold, dark wood; the rabbits' 12 colours, cream, gold) and a **glow picture** of flat bands (each
  paper band its glow colour times today's strength, worked out in linear colour and saved as sRGB so it matches;
  gold and wood black). Each part's UVs sit in its colour's band (made for every part: the kit's tubes have none).
  A plain one-sided material (not `shaded_material`, whose vertex shading these parts don't have). New material names
  (never today's `zodiac_red_paper` and the rest), so the game shares the two pictures between every lantern of a
  family.
- **Sizes:** bands only change top to bottom, so the pictures are tiny (as built 4 × 256 px, no see-through: about 1 KB, the glow
  one under 1 KB); each model stays under the 100 KB limit its tests check (the dragon is 99 KB now: if one goes over,
  fewer of its curves, never a higher limit).
- **Everything drawn from these models re-made:** the tray pictures (`tray_pictures.py`, each at most 8 KB) and the
  26 event banners (`event_banner.py`, at most 40 KB). The collision file re-run (`node tools/collide.mjs`: it checks
  each file's contents; the shapes don't change). The farm window's sheets don't show these, so they stay.
- **Looked at** side by side with today's (the tray pictures, a banner and a close render), by me: the same colours,
  the paper glowing as before, paper and gold reading less flat.
- A Node check: each of the 28 has one material, its two pictures and their sizes.
- Docs: the scripts' "plain colours" notes, BLENDER.md's rows, the final review's dead-code note.

**Left as is:** the lion at 3,424 triangles is inside a feature prop's budget (3,000 to 10,000), and over the props'
100 KB (it never had that limit: 147 KB before, 124 now; its check allows 130); the field
decorations each carrying the same picture (it's only downloaded for what's placed, and the game shares it once
loaded). (The game not freeing a swapped material's glow picture, `assets.js`: fixed after all, one line.)

**Tests:** SQL (both message words, the dropped function, the harvests as before: the whole file in order and with
every update first); Node (the lanterns' one material and sizes, the banners, the sheets, the page's message list);
pages steps101 (the tray), steps114 (a lantern placed in 3D), steps121 (Mid-Autumn's premium things); `npm run check`.

**Done when:** the three messages show and say it right; the unused code and the old sheets are gone; each lantern is
one material and looks as good or better; every test passes; pushed, update 89 runs live.

### The design

- **The server decides everything**, by the server's clock, worked out when someone looks or acts (no ticking):
  growth from the crop's start and the fertiliser's skip; problems chosen when a crop starts (hidden until they come);
  the care loss settled at ripening; luck rolled when it happens (stage 4); money only through the ledger and wallet;
  one lock a person; every request's answer kept a day; at most 5 calls a second.
- **One farm per person** (not per island): plots numbered 0 to 23 (the 7th plot is plot 6); plot n is in bed n ÷ 6,
  spot n mod 6 (2 across, 3 deep); the beds 2 × 2: the field 4 wide, 6 deep.
- **The farm screen** is plain DOM (accessible), drawn from the one farm state; taps within 0.3 s go together in one
  call; what you did shows at once and the server's answer puts it right.
- **The slanted field (stage 2c)**: one fixed camera, one sun and one scale for every picture, as studios do who draw
  2D from 3D models: orthographic, turned 45° to the field (its plots diamonds), looking down about 42° (steeper than the
  2:1 view most games use, about 30°, so plots are taller; tuned in the pictures). `tools/blender/farm_sprites.py`
  renders the field from its model, its soil tilled in the picture (a painted picture of furrows, about five a plot,
  on the soil for the render only: the 3D field isn't changed, as it wasn't asked for), on a patch of grass at most
  0.3 m round it, painted soft and uneven in the default island's (Meadow's) grass greens (#93D873, #80CC66, #A6E283:
  SUNRISE_NATURE_ART.md's soft painterly ground; one patch, as the farm window is its own screen), see-through round
  it, about 1100 px wide (sharp on a phone at 3×), its own file and budget (WebP with transparency or a palette PNG,
  whichever is smaller without banding; at most 250 KB; the crops' sheet stays under 400 KB). The camera (its angles,
  the field's middle in the picture, the picture's metres across) is written once in `grow.js` (`FIELD_VIEW`) and the
  page works out every plot's place from `spotOf` and `FIELD` with it (`slantAt`, and back again, `fieldAt`): never 24
  copies of the plots; the script writes the camera it used and the four corner plots' middles measured from the
  model's soil in the render to the JSON, and a Node check compares them (so the field works even if the JSON can't
  load). The crops are rendered again from the same camera and sun,
  each cell still filled by its crop (the Shop and warehouse use them too: their pictures turn to the new angle), with
  its metres across and its foot point (its pivot), so the field draws each plant on its plot, 1.7 times its real size
  (the product owner: "make the crops bigger"; the tallest less, none much over 1.6 m), grown from its foot (young and
  growing smaller from there, not from the cell's middle); straw (`plot_cover`) a cell too.
  **Three layers** over the picture: the plants (upright pictures placed by their pivots, front ones over back ones by
  their foot's height on the screen; `pointer-events: none`, hidden from screen readers); the plots (2a's own grid
  DOM, rows of gridcells with their buttons, given one CSS transform, the camera's map of the ground (`matrix(...)`): each
  button an exact diamond on its soil, none overlapping, so the browser's own hit test (and `elementFromPoint` while
  dragging) picks the soil you touch, and a pointer's tap first asks the crops' pictures, front to back, where they're
  solid (the sprite sheet's see-through-ness, read once), as isometric games pick: a crop drawn bigger than life covers the
  soil behind it, and tapping it acts on its own plot; transparent, with their focus outline (two tones: cream and
  lavender, WCAG 1.4.11), the outline of the plot you're on and Ripe's
  glow as diamonds, above the plants so a tall crop never hides them (outlines, not only shadows: forced-colours mode));
  and on top, upright and not pressable, each plot's short time or Ripe, its badge, the price tag and padlock. No
  `display: contents`, nothing on the rows that makes a stacking context. If the field's picture or the JSON can't load, the plots
  show plain soil diamonds (still usable). A phone held upright: the field fills the width, edge to edge over the
  sheet's side padding (a plot about 54 × 36 px at 390 px, 52 × 35 at 375, 50 × 34 at 360; each plot's 24 px circle
  inside its own diamond, WCAG 2.5.8); held sideways (short screens): the field sized to the height, with the places, tools and the line
  beside it, all on screen without scrolling; a computer: up to about 640 px wide. A dragged tool takes a plot only
  when the pointer is in the inner part of its diamond (worked out from the camera), so a drag along a row never picks
  up its neighbours; a single tap acts on the finger's lift, on the plot it went down on.
### Alternatives considered

- **Sunrise coins for everything** (version 1): mutations ×3 and land ×5 would flood the Sunrise Shop, or a limit
  would swallow them. Farm gold, with a limited exchange, instead (the product owner's choice).
- **A daily limit on the exchange that resets each morning**: pays children for logging in every day (version 1's
  model); 3 days of saving still left a weekend child with 60% (the industry review): 7 days.
- **Care losses that grow while you're away, or crops that die** (QQ Classic Farm, FarmVille): instead problems come in
  the first half, 5% each, settled at ripening; nothing dies.
- **Picking any time after ripening** (QQ Classic Farm): a once-a-day child loses to friends who check every hour.
  Instead: only past the label's time and a quarter.
- **Fertiliser and faster land for sale** (QQ Classic Farm): both only help a child who's there when things change (the
  model: every hour earned 2 × twice a day). Fertiliser as counted rewards; land to 90%.
- **Rare seeds, mutation helpers and guard dogs for gems** (QQ Classic Farm): paid chance (the industry review). Earned
  in play, or for farm gold.
- **Plants that crop again on short rhythms** (version 2's first numbers): their crops don't land on real visits (the
  design review). Only "once a day" plants crop again (stage S: only special and precious ones).
- **XP at least 1 a harvest**: a 1-minute radish gave 20 × the XP of its label; exact XP instead.
- **Four separate beds** (version 1): a 3 × 3 or 4 × 4 crop can't fit, and moving beds later means changing every
  island. One field piece.
- **A per-island garden** (stage 1): five islands, five gardens. One farm per person, shown on the home island.
- **Drawing the 2D farm in a canvas or WebGL**: harder for screen readers and keys.
- **Everything turned with the grid** (one transform on the plots, their pictures and words in them): the plants and
  words would lie flat and skewed; plants stand upright in their own layer instead, and only the plots' hit layer is
  turned. **Each plot's button the shape of its diamond and the column above it** (`clip-path`, first written): a
  front plot's column covers the soil of the plot behind it, so a tap on a back plot's soil acted on the front one (the
  design and industry reviews); `clip-path` also cut off the focus outline (WCAG 2.4.7), and WebKit still lets clipped
  corners stop scrolling (bug 214367). **Drawn diamonds in CSS** (gradients): flat-looking beside the painterly crops;
  rendering the field from its own model keeps the 2D and 3D alike. **The soil alone** (first chosen): enough while the
  crops were drawn at their real size, mostly short; drawn bigger (the product owner's wish), they cover the plots behind
  them, so a tap now asks the crops' pictures first (the stage review); the browser's own hit test still finds the soil
  and keeps the DOM grid's keyboard and screen reader.
- **The 2:1 view most games use (about 30°; true isometric is 35.3°)**: plots about 28 px tall on a phone; a steeper
  look keeps the slant and taller plots. **Diamonds zoomed on phones** (as Hay Day: two fingers to slide, one for the
  tools) and **a straight-on slant** (plots about 74 × 55 px: the 44 px rule kept, but flatter and taller than a
  phone): offered; the product owner chose the diamonds at their size, with the safeguards in R1a.
- **Real money now**: not until a parent-approval PRD; gems are ready for it.

### Moving over

Stage 2a replaces stage 1's garden in one go (it never shipped): update 38 drops update 37's tables (the product
owner's test garden goes: said in the Result); the page's garden feature is moved onto the farm and stage 1's play
(hotbar, walk-up, seed shop, basket, ring, Build's plant checks) removed in the same task. In 2a the farm is played in
2D only; 2b brings the 3D field. Lantern Cove's beds and the example garden's beds aren't marked and stay ordinary.

### Cross-cutting

- **Performance**: the farm screen is DOM (no frame cost); World's 3D pauses under it. The 3D field (2b): one model
  and at most 24 instanced plants (the Low budget: triangles and draw calls checked). The sprite sheet under 400 KB.
- **Saved data**: islands keep their shape (the field is an ordinary piece with a `ref`; WORLD-ARCHITECTURE's saved
  data lists the `ref` marks and their owners); old saved islands open.
- **Safety**: the server checks everything (inputs, ownership, levels, prices, limits); nothing hidden readable; no
  text from people in the farm (names from Sunrise's profiles, shown as text); the ledger for every change.
- **Tests**: the model's checks; Node checks of `grow.js` and that it matches the model and the SQL; PGlite for update
  38; browser tests (computer, phones); Build's and the coins window's tests.

### Risks

- **Size**: a large game: built in stages, each whole; stage 2 split in two (2a, 2b).
- **The economy**: many multipliers: the model first, its checks in `npm run check`; each later stage adds its system
  (and its gold sinks) to the model before its tasks.
- **Two copies of the rules** (the SQL and `grow.js`): the Node check that their numbers match, and the pretend server
  using `grow.js` so the browser tests follow the same rules.
- **Children** (section 7): the product owner's choices, with limits; the rules for children online are changing
  (Australia's Children's Online Privacy Code from December 2027; the EU's proposals): Australia is the market now.

## Stages

- **Stage 1 (done)**: the 3D garden (CORE_GARDEN_PRD).
- **Stage 2a: the farm in 2D**: update 38; farm gold and the gem wallet (earned); 9 of grade 1's crops (3 new models:
  potato, sunflowers, pumpkin); the 5 growth stages and their pictures; care and what poor care costs; ordinary
  fertiliser (as rewards); 24 plots; levels and XP; main and daily tasks; the day's gift; the warehouse and Shop; the
  exchange to Sunrise coins; stage 1's 3D play removed.
- **Stage 2b: the field in 3D**: the farm field model and straw; the plants by plot and stage on your island; Build's
  rules; the other 3 crops (cress, spring onions, strawberries: new models).
- **Stage 2c: the slanted field** (R1a): the farm window's field drawn at a slant from our 3D models; the crop
  pictures from the same camera; the plot's words in a line under the field.
- **Stage 3: friends** (in three parts; "The contract: stage 3"): **3a** friends' farms (visiting in 2D and 3D, helping,
  the log, thanks); **3b** picking, tricks (between real friends), guard dogs and dog food; **3c** inviting
  friends, a welcome back, the farm from Sunrise's main menu.
- **Stage 4: luck and land**: mutations, golden crops and golden beans, rare, precious and masterwork crops, special
  farmland, land tiers, the encyclopedia and collections, grades 2 and 3's crops; the gem Shop.
- **Stage H: planting from the hotbar** (the product owner's ask, 23 December 2026; before 4d): by your field the
  hotbar is your seeds, each the 3D plant; hold one, tap a plot in 3D to plant ("The contract: stage H").
- **Stage L: no daily limits** (the product owner's ask, 23 December 2026; before 5): fast fertiliser, tricks and XP
  limited by how much you have, never by days; weeds and bugs bought in the Shop ("The contract: stage L").
- **Stage S: the Shop's tabs and special plants** (the product owner, 23 December 2026; before 5): a Shop of four tabs
  with seed cards; special plants unlocked by challenges and sold in the Rare tab, each with a power; the plant of the
  day ("The contract: stage S").
- **Stage 5: the ranch**: animals, grass, goods, buildings, giant animals and acorns, friends on the ranch, the
  travelling merchant; grade 4's crops.
- **Stage 6: pet trips**: trips, postcards, souvenirs, travel crops, travelling with friends, swapping postcards;
  grade 5's crops.
- **Stage 7: events and decorating**: events with tokens and the event pass, achievements in full, decorating the
  farm; grades 6 and 7's crops (whether to make their models then: the product owner's call, as few children reach
  level 86 within three years).

## Questions for the product owner (answered 22 December 2026)

1. The numbers model: **rebuild it** (done: `tools/farm-economy.mjs`).
2. The word for stealing: **pick** (as China's sites renamed "stealing vegetables" in 2009).
3. The order of the stages: **as written** (stage 2 then split in two by the design review: 2a, 2b).

## PRD review

Two fresh reviewers, 22 December 2026, each with the PRD, the model and the standards (REVIEWS.md); the author checked
each finding, and the model and the PRD were changed as below.

**Design review** (1 Blocker, 6 Major, 18 Minor, 6 Nits): checked the stage 2 contract against the code it changes,
the architecture and the decisions, and the model by simulating more players.
- Blocker: **ordinary fertiliser** bought with gold made checking every hour pay 2 × twice a day → rewards only,
  counted, modelled (every hour uses every bag).
- Major: **the XP floor** (a 1-minute radish 20 × its label's XP; the model's grinder didn't really grind; a float
  bug missed 1 in 8 minute harvests) → exact XP to a hundredth, a deliberate grinder, the float bug fixed. **Labels
  and real visits** (3-crop plants on 9- and 15-hour gaps earned less than the potato) → only "once a day" plants crop
  again; R9 says a twice-a-day child does as well with the once-a-day crops. **Tasks undefined** → R20's daily tasks
  (harvest, plant less dug, sell; 7 days; counted since their day), the main tasks' table, claims only within 7 days.
  **32-bit gold** → bigint. **The field's shape** blocked 3 × 3 and 4 × 4 crops → one 4 × 6 field piece. **The main
  menu** → the screen takes a context, not World's `game`.
- Minor, taken in: `farm_act` does what it can and says what it skipped (24 plots at most, each once); a row for every
  bought plot; whole-fruit rounding; the non-crop numbers as literal rows; one lock a person; level ups from any XP;
  Build's plant checks go, `isFarmBed` by `ref`, the field put back, stage 1's beds ordinary, visitors in 2; decision
  0011 rewritten for version 2 (it was never committed); WORLD-ARCHITECTURE's `ref` marks; the wallet as rows by
  money; the ledger kept 90 days; the PRD's figures re-synced (5,047 XP to level 10; R17's XP and luck; Ginger's
  stage); the table's friends marked; draw calls in the 3D acceptance; `--check` now 1 s; stage 2 split (2a, 2b);
  fake.js's dynamic import; the gift's seeds defined; `noSheetPull` on the field (UI.md). Nits: tier prices now rise;
  R11's "never more than half" now "at most 25%"; plots numbered 0 to 23 (the 7th is plot 6) said; young and growing
  pictures scaled from the ripe one; "Core requests: none"; the radish's free seed kept in the seed bag (the same
  steps as every seed).

**Industry review** (1 Blocker, 7 Major, 7 Minor, 2 Nits; searched, sources below):
- Blocker: **gems bought chance** (rare seeds turning golden, guard dogs' catches) against the PRD's own rule →
  nothing bought with gems contains or changes a chance; rare seeds, mutation helpers and dogs earned or for farm gold;
  a model check.
- Major: **farm gold piles up** → land tiers priced as the big sink (bought over months), the held-gold check, the
  sinks stage by stage, stage 7's open-ended decorations (the pile past the early game is written down, like QQ
  Classic Farm's). **Golden beans** didn't match R14 → by play only (golden crops; 1 a week from level 40), the top
  tiers 1 and 2 a plot, a three-year check. **Losing things for being away** → 7 days of saving; event tokens and
  earned pass rewards don't vanish; the free side needs at most half the days; the rest switch. **Notifications** →
  none outside World. **Tricks** → off until allowed, no XP, limits in numbers, in the model. **Not ready for real
  money** → gems' source in the ledger; later: off until a parent allows, dollar prices. **Australia's Children's
  Online Privacy Code** → best interests in section 7, the log kept 7 days.
- Minor, taken in: requests answered the same when resent (kept a day), the ledger insert-only, its sum checked;
  hidden rolls unreadable; accessibility (tap then tap, the live region, the grid, words with pictures, text times,
  short numbers read in full, reduced motion); invites to Sunrise friends only, after 3 days' play, at most 5, nothing
  for bringing someone back; value between people only between real friends, a daily cap, no fingerprints; the levels
  after two and three years; sources with links. Nits: "pick"'s history; chances in words.

### Stage 2c's PRD reviews (22 December 2026)

**The design review** (a fresh reviewer): 2 Blockers, 5 Major, 9 Minor, 2 Nits. **The industry review** (a fresh
reviewer; searched: studios' isometric art and picking, touch targets for children, accessible grids, the browser's
hit testing): 2 Blockers (the same two), 1 Major, 8 Minor, 3 Nits. Taken in:
- Blockers: **the column hit shapes picked the plot in front** (a tap on a back plot's soil acted on the front one) →
  the soil you touch: the plots' layer is 2a's grid under one transform (exact diamonds, none overlapping), the plants
  in their own layer that can't be pressed. **The 44 px rule can't be met by diamonds on a phone** (a 54 × 36 px plot
  holds a 21 px square; children need bigger, NN/g) → put to the product owner with two pictures: diamonds at their
  size with safeguards (chosen), zoomed diamonds, or a straight-on slant; written in R1a, the exception in UI.md.
- Major: the focus outline and Ripe's glow cut off by `clip-path`, or hidden behind tall crops → outlines on the
  transformed plots, above the plants, not only shadows. R1's words on each plot lost without saying so → R1a changes
  R1 openly: a short time or Ripe, one badge, the price tag on the plot; the rest in the name and the line, and the line
  says what's next. The phone held sideways undesigned → the field sized to the height, the rest beside it. No
  acceptance → section 6's slanted field line.
- Minor, taken in: the line not live, fed by focus, pointing and holding (as the tips do); the arrow keys along the
  grid's rows and columns, said in its label, one fixed view; cells still filled by their crops, with their metres and
  foot points, scaled from the foot; straw a cell; one sun and contact shadows; the Shop's pictures turning said; the
  field's picture its own file, size and budget, WebP or palette PNG, a fallback; the grass painted by the nature art
  rules; dark mode's button colour overridden; a drag taking a plot only near its middle; the camera stored once, the
  places worked out from `spotOf`; a tap acting on lift (WCAG 2.5.2); no `display: contents`, no stacking contexts on
  the rows; draw order by the foot's height; decision 0011, UI.md, section 5 and the Status line updated with the
  tasks; panning's alternative reworded (games do pan with two fingers).
- Nits: "the 2:1 view most games use (about 30°)", true isometric 35.3°; one camera, one sun, one scale; the numbers
  given at 375 and 390 px.

## Result: stage 2a

**Built** (22 December 2026; the board and log: [GARDEN_FARM_TASKS.md](GARDEN_FARM_TASKS.md)):
- **The numbers** (`tools/farm-economy.mjs`): the model, its 995 checks in `npm run check`, and what the server and page
  copy (crop, level, land and main-task rows; the rules' numbers).
- **The server: update 38** (`supabase/updates/update-38-farm.sql`, about 960 lines; in `setup.sql` in place of update
  37's garden): the tables and functions of the contract above. Tested in real Postgres (`tests/sql/garden.mjs`, 98
  checks, as `authenticated` so row-level security applies).
- **The page**: the garden feature is now the farm (`index.js`: the one farm state, the Garden button on your home
  island, the screen's context); the farm screen (`farm.js`: the window, the top bar, the field as a keyboard grid,
  tapping, the seed picker, taps sent together, the tools by tap-then-tap or drag, Tend all, Harvest all, the live
  region, the level-up card) and its panels (`panels.js`: the warehouse, the Shop, Sunrise coins, Tasks with the day's
  gift); `css/farm.css`; seven Lucide icons; the server's farm calls and the pretend server's farm.
- **Pictures**: three new crop models (potato, sunflowers, pumpkin) and the farm's sprite sheet made from the crops'
  models (`tools/blender/farm_sprites.py`).
- **Stage 1's 3D play removed**: its hotbar (the hotbar is props again), walk-up planting, seed shop and basket, Build's
  plant rules, the coins window's Seeds tab, the target ring.

**Tested**: `npm run check`; `node tests/sql/garden.mjs` (98); steps83 (the farm on a computer), steps84 (a phone
upright), steps85 (sideways), steps61 (Build), steps62 (the coins window), steps69 (the props hotbar: the known
rose-arch failure aside). One batch of pictures (computer, phone upright, sideways).

**Differs from the plan**: ripe plots show only "Ripe" (their problems are settled; the harvest says what was lost);
feeding in the seed stage moves a crop into the sprout stage, where it can be fed again ("once a stage", as R13 says);
the field pans only while a tool is held (so a phone on its side can still scroll the window).

**The stage review** (a fresh reviewer, 22 December 2026; lenses 1, 2, 4 and 5; ran `npm run check` and the SQL test,
and probed update 38 under Supabase's default grants: only the seven calls and `farm_now` can be called; crafted inputs
refused): no Blockers, 3 Major, 11 Minor, nits. What was done:
- Major, fixed: **a double tap in a panel spent twice** (Buy 5 bought 10; Change changed twice; Buy it could buy the
  next plot too) → one call at a time, the panel's buttons waiting (steps83: a double tap buys once). **Focus lost after
  most actions** (choosing a seed, a tool, a panel's button) → focus kept (back to the plot, the tool, the same button;
  steps83 checks two). **The window redrew itself every 15 seconds** (a panel reset, a number being typed lost) → the
  timers draw only the field and the top bar, never a panel.
- Minor, fixed: plots left "busy" after closing mid-call (state cleared on a new window; nothing sent once closed);
  an older answer replacing a newer one (dropped by its time); the farm's kind refusals shown as "Something went
  wrong: …" (they're passed through as said); `farm_get` now paced too; the gift's seeds defined (6 of the newest
  once-a-day crop: the potato in 2a) and modelled; the model's exchange room starting empty as the server's; main task
  15's words ("Fix 20 weeds, bugs or dry patches": it counts problems); the Garden button's spoken name is "Garden"
  (WCAG 2.5.3); text contrast on the plots (cream on soil about 6.9:1) and the Tasks dot (plum); the full gold and
  gems as hidden words for screen readers; a failed island look-up asked again.
- Nits, fixed: crafted calls get kind words (a day that doesn't exist, a huge number, a warehouse past a million);
  fertiliser with under a second left keeps its bag ("nearly ripe"; rounded as `grow.js`); claim keys by `to_char`;
  TRUNCATE and the like revoked; dead code removed; "Coming:" in words; T and H only on the field; Escape closes the
  seed picker first; seeds above your level shown waiting; comments and docs made true (7 days; the lock order: the
  pace row, then the farm's row; the event table).
- Not changed, and why: the pace limit counts only calls that succeed (a refused call rolls back with its count:
  Postgres can't keep a count from a refused call; nothing can be gained, and Supabase limits calls too); a request id
  reused for another function gets the first answer (only a crafted page could, and only to itself); the room's rate
  follows your level from your last exchange (the SQL and the pretend server agree). **Risks for stage 2b**, written
  down: the farm state lives only while the window's open (the 3D field will need it on the island); `farm.js` is one
  window at a time (stage 3's friends' farms need one each); the home island is the first of `myWorlds()`, which can
  include a friend's island World can visit (World itself makes the same choice; 2b checks it before putting the field
  there).

After the fixes: `npm run check`; `tests/sql/garden.mjs` 104; steps83 82/82, steps84 13/13, steps85 14/14, steps62
38/38; the pictures again (computer, phone upright, sideways).

**For the product owner**: run update 38 in Supabase (SQL Editor: `supabase/updates/update-38-farm.sql`; it replaces
update 37's garden, so your test garden goes), then open World → Garden on your home island. The main tasks' words and
rewards (GARDEN_FARM_TASKS.md) are a draft for you to change.

## Result: stage 2b

**Built** (22 December 2026; the board and log: [GARDEN_FARM_TASKS.md](GARDEN_FARM_TASKS.md), stage 2b):
- **The field in 3D**: `garden.farm_field` (`tools/blender/models/farm_field.py`): four timber farm beds of 2 × 3 plots
  (0.8 m) with walkable 0.8 m paths, 4.32 × 5.92 m, 2,816 triangles, each bed's frame a solid collision box; straw
  (`garden.plot_cover`) on plots not bought. The plots' places (`grow.js` `spotOf`) are the farm screen's, plot for plot.
- **Put down for you** (`js/world/land/farm-field.js`: where; the garden feature: when): beside the cottage on level
  ground (within 0.1 m), turned square with it, its door and path clear, the island's own nature in its way (and trees
  whose leaves would hang over it) moved aside; the place with fewest things to move wins among the nearest. In play
  only; on your home island when you have a farm and it has no field (a new farm; gone since), and when you're back
  to playing from Build; saved with the island; none anywhere: the farm window says to make room in Build.
- **The plants**: each plot's crop drawn by its stage (the seed mound, the sprout, the crop at 55% and 80%, ripe in
  full), growing in with a spring, wiggling when tended; they follow the field when it's moved or turned.
- **Build**: the field moves and turns (its plants with it, Undo too) but is never copied or deleted (its Copy and
  Delete buttons hide; the key and any call refused, said why); the hint names it ("Farm field").
- **The server**: update 38 gains `farm_mine()` (your farm, or nothing: makes none) and puts stage 2b's crops on sale;
  `myWorlds()` asks for your own islands only.
- **Three new crops**: cress, spring onions, strawberries (models in `garden_growing.py`, in the Shop at levels 2, 3
  and 6); the farm's sprite sheet now a palette PNG (14 pictures, 75 KB; it was 340 KB with 11).
- **The island's grass and flowers** don't grow under a thing marked `"covers"` in the registry (the field): before,
  the meadow's daisies stood in its soil.

**Tested**: `npm run check` (the place found on the starter island and three new players' meadow islands, beside the
cottage each time); `node tests/sql/garden.mjs` (108); steps83 (123: the field put down, level, saved; the plants on
the right plots, turned and moved with it; no room; put back after Build and on the next visit; never twice when it's
on a far piece not shown; you moved out of its way; Build's rules; the budget; stage 1's raised bed; the farm away on
the server), steps84, steps85, steps61, steps62. One batch of pictures (the field beside the avatar at 4.5, 10 and
24 m): it found a tree's leaves over the front bed and daisies in the soil, both fixed.

**The budget** (steps83, Low, seen close, against the same view with the field hidden): every kind at every stage, 31
more draw calls (35 allowed) and 47k more triangles; the heaviest crop on all 24 plots (ripe tomatoes on their frames),
8 more draw calls and 74k more triangles (80k allowed); the whole view 146 and 123 draw calls (150), 183k and 210k
triangles (300k).

**Differs from the plan**: level within 0.1 m (the tasks said 0.35: a corner would have stood 0.35 m off the ground);
the sides of the cottage first (the nearest place was behind it on the meadow islands, out of sight); trees whose
leaves would reach the beds move aside too; the 3D looks at the stages every 10 seconds (not each minute), drawn again
only when something changed.

**The stage review** (a fresh reviewer, 22 December 2026; lenses 1, 2 and 6; it timed the place search in Node): no
Blockers, 3 Major, 8 Minor, nits. What was done:
- Major, fixed: **opening the island could replace the farm window's state** (the window stuck on "Loading…", or an
  older answer over a newer one) → the window's state is kept. **A field on a far piece the view doesn't show (a big
  island shows the pieces round you) looked gone**, so a second one could be put down → the pieces as saved or changed
  are asked too, and nothing's put down till the island round the cottage is all shown (steps83 checks it). **The place
  search was one long job** (785 ms to 1.3 s with no room, again on each try) → done once for every tile and only for
  the things near enough, the fewest-moved place weighed, and run a few milliseconds a frame (about 140 ms in all with
  no room, on a computer).
- Minor, fixed: dragging the field rebuilt all its plants each frame → they're moved together as drawn, and drawn
  properly once it's still; the field could land on you → you're moved onto the path by your door (steps83), and a
  person put down (Adventures) is in its way like any thing that stays; another marked field (two devices at once)
  loses its mark; a search left from an earlier visit could block the next; a failed look-up of your islands hid the
  Garden button (what was known now stays); steps83's worst case wasn't the worst (it measured the lightest crops, and
  before the new crops' models had loaded: both worst cases now measured, after drawing); untrue comments and docs.
- Nits, fixed: the soil 1 cm under where the plants stand (the model's soil now at 0.18 m); a turned field let a few
  grass tufts in at its corners; a guard read in the wrong order.
- Not changed, and why: **nature planted from Build's Nature tray moves aside too** (removed, no Undo), as Build's
  example garden does (your choice: "move nature aside, like the example garden"); it tries the place with fewest
  things to move. Telling planted trees from the island's own would need a new mark on every tree: **for you to say**
  if you'd like it. `farm_mine` checks for a farm before pacing (a cheap look; nothing to gain); `isFarmBed` keeps
  its name (Build's question).

**Risks for stage 3**: friends' farms and builder friends: a friend's save without the field is healed by putting it
back, which moves nature aside again; `farm` and the field are one each per page (friends' farms need their own). The
draw calls are close to the phone's 150 with every kind planted (the island itself is about 115): merging the crops'
soil into one layer would help if more is added. The crop models are about 3.6 MB in all if every kind is planted
(each carries its own leaf picture; loaded once; no budget is set for it in PERFORMANCE.md).

**For the product owner**: run update 38 again in Supabase (SQL Editor: `supabase/updates/update-38-farm.sql`; safe to
run again: it adds `farm_mine` and puts cress, spring onions and strawberries on sale), then open World on your home
island: the field appears beside your cottage the first time (tap Garden if you haven't a farm yet).

## Result: stage 2c

**Built** (22 December 2026; the board and log: [GARDEN_FARM_TASKS.md](GARDEN_FARM_TASKS.md), stage 2c):
- **The slanted field** in the farm window (R1a): a picture of the field rendered from its 3D model with one camera
  (turned 45°, looking down 42°: `grow.js` `FIELD_VIEW`), its soil tilled and on a patch of grass (the picture only: the
  3D field unchanged); the plots 2a's grid turned onto the soil by one CSS transform (exact diamonds, placed from
  `spotOf`); the crops standing on their plots, front over back, drawn bigger than life (the product owner: "make the
  crops bigger": 1.7×, the tallest less); on each plot a short time or Ripe, a need's badge, a price tag, a padlock; the
  plot you're on outlined and named in a line under the field (or what's next). Picking by what you see (a crop's
  picture, then the soil); a drag by the soil's middle part; a held tool acts on the lift; digging always asks.
- **Phones**: upright, the field edge to edge (a plot about 54 × 36 px, UI.md's one exception, holding WCAG's 24 px
  circle); on its side, the field beside the rest, all on the screen (down to a 667 px wide phone).
- **The pictures**: the sprite sheet from the same camera (15 cells, 92 KB, each with its metres and foot point); the
  field's picture as WebP (65 KB). One stage 2a fault fixed on the way: `hidden` didn't hide the field and tools.

**Tested**: `npm run check` (Node: the camera the same in the JSON and `grow.js`, the four corners where the render
measured them, a round trip for every plot, the plots' sizes at 360 to 390 px, the short words); steps83 (151),
steps84 (18), steps85 (18). Pictures: a computer (light and dark), a tablet, a phone upright (a true 390 px frame), on
its side; compared with the product owner's picture: the diamond plots, the slant, the tilled soil, the crops standing
on them, front over back.

**Differs from the plan**: the crops drawn bigger than life (the product owner's wish after the first pictures); so a
tap picks the crop you see first (the plan had the soil alone); the field's picture WebP (smaller than the palette
PNG); a short screen's tools just their pictures when the column is narrow.

**The stage review** (a fresh reviewer, 22 December 2026; lenses 1, 2, 6 and 7): no Blockers, 5 Major, 13 Minor, 9
Nits. What was done:
- Major, fixed: **a tap showed nothing till the server answered** → a waiting plot's dashed outline and paler crop at
  once. **The dig question lost its words, and OK had the focus** → its words, "Dig up" and "Keep it", the danger look.
  **The focus ring was faint on the soil** (about 1.6:1 to 3.3:1) → two tones, cream outside and lavender inside
  (steps83 checks it). **A small phone on its side broke the layout** (the column beside the field 115 to 230 px) → the
  field's width capped by the window, the places and tools slim, pictures only when narrow (steps85 at 667 px). **Bigger
  crops covered the plots behind them**, so a tap on a crop acted on the plot behind → picking by what you see (steps83:
  on a tomato, its plot; through a gap in it, the soil's).
- Minor, fixed: the controls above the field drawn over a tall back crop; the field clipped at its sides (no sideways
  scrolling); plain soil till the picture comes; the line back to the focused plot when the mouse leaves; untrue
  comments and docs (the rows' and columns' directions, the picture's name, "at its real size"); dead CSS; hover only
  where there is hovering, a plum outline on straw; the field isolated (its layers never over the ✕); a right click or
  a second finger does nothing. Nits fixed: "60s" and "60m" now "1m" and "1h"; the flag renamed; the WebP saved as it
  is; the cells' size and the camera from `grow.js` only; a touch's plot named a moment after the lift (no flicker).
- Not changed, and why: the marks' small text (11 px, 10 on phones) is written into UI.md's exception: **for the product
  owner to confirm**; a mark's edge over a neighbour's soil presses that neighbour (marks can't be pressed; it's the soil
  you see there); container units need Safari 16, Chrome 105 or Firefox 110 (World already needs browsers that new); the
  tests can't make a trusted lift (the reviewer read that path through); below 312 px wide (a folding phone's cover) a
  plot's circle is 21.5 px; a tomato's picture is soft drawn 2.5× on a sharp screen (a bigger sheet later if needed).

**For the product owner**: no database update. Open World → Garden: the field is slanted. Confirm the marks' small
text (UI.md), or ask for bigger marks.

## Result: stage 3a

**Built** (22 December 2026; the board: [GARDEN_FARM_TASKS.md](GARDEN_FARM_TASKS.md), stage 3a):
- **Update 39** (`supabase/updates/update-39-farm-friends.sql`; also in `setup.sql`): `friendships.accepted_at` (a
  trigger; old ones dated by their request), the days each farm is played (a day with something done on it), your
  farm's log (7 days, read only through `farm_log_read`), the day's counts per friend (8 days); `farm_friends`,
  `farm_visit`, `farm_look`, `farm_help`, `farm_log_read`, `farm_thank`. Every one checks, each time: friends, not
  blocked either way, you not restricted, their home island open to friends. Nothing hidden reaches a friend (problems
  not yet come, their wallet, warehouse, tasks, gifts, ledger). Helping fixes the problems that have come on their
  growing crops (each plot once), 1 XP each for you up to 30 a day from friends' farms (a pool of its own), one entry in
  their log, their crop keeping its fruit; both farms locked lower id first.
- **The farm window**: a Friends place (your friends with a farm, their level, "Needs a hand" first; your farm's log
  with a Thank you beside help); visiting a friend's farm in the same window (whose farm in the title, their name and
  level, none of their money; Back to my farm; Help all; a tap on a crop that needs a hand helps it); before update 39,
  said kindly.
- **World**: on a friend's home island their field shows their plants (read without logging a visit; read again every
  2 minutes), the Garden button opens their farm (that's the visit), and the 3D draws only the island owner's farm.
- **The numbers**: helping at the limit every day reaches level 20 on day 40.7 instead of 42.7 (the model's new
  player; checked: at least 0.75 × once a day's time, at most 1.15 × its gold).

**Tested** (after the stage review's fixes): `tests/sql/garden.mjs` (update 39 in Postgres: 145 checks with update 38's: who can see and do what
(strangers, blocked, restricted, pending, a closed island, anon), nothing hidden, once a day, the XP limit, resent
requests, the log's 7 days, thanks only for help, played days); `npm run check` (the limit the same in the model,
`grow.js` and update 39; setup.sql holds update 39; the farm economy's 1010, the garden's 74); steps86 (new, 46: the
Friends place, visiting, helping, the keys there, the log, thanks, a closed island, restricted, before update 39, a
friend's island in World); steps83 152, steps84 18, steps85 18 (your own farm unchanged).

**For the product owner**: run **update 39** (`supabase/updates/update-39-farm-friends.sql`) after 38, then try it with
a friend: Garden → Friends → Visit, help a crop, Back to my farm; their log shows it; on their home island in World
their field shows their plants. Then say if the helping question above is to change.

**Differs from the plan** (the plan's reviews, above): a closed island closes the farm; no last played day; thanks only
for help; World reads with `farm_look` (no visit logged) and only on the friend's home island; helping counts as
helping, not your own tasks' tending; the friend's farm in the window kept by `farm.js` (`seeing`), the 3D's by
`index.js` (`friend`); the planned two-window test (`two86`) is steps86 on one page with the pretend server playing both
friends (the two-window pages' pretend server has no farm; the two-people orderings are in the SQL test).

**The stage review** (a fresh reviewer, 22 December 2026; lenses 1, 2, 4 and 5): no Blockers, 1 Major, 8 Minor, 6
Nits; nothing wrong in who can see or do what, the locks or the data. What was done:
- Major, fixed: **T and H on a friend's farm acted on your own farm** (at the friend's plot numbers) → on a friend's
  farm T is Help all and H does nothing (steps86 checks your farm is untouched).
- Minor, fixed: a Thank you the server then refused (a restricted child; a helper whose island is closed) → the button
  and the server ask the same (friends, not blocked, you not restricted; thanks don't need the helper's farm open:
  that's about visiting it); a late Visit answer taking over a window closed or moved on → dropped; the minute's
  refresh dropping a help's answer → it waits while a help is on its way, and goes by the friend, not the object; taps
  while a help is on its way were lost → marked and helped next; `farm_friends` read every farm in Sunrise → it starts
  from your friendships; the log kept past 7 days when its owner stops playing → everyone's old entries cleared
  whoever opens a farm (indexed); the contract's words for where the friend's farm is kept, and the planned two86.
- Nits, fixed: your own tending wiggled the friend's 3D crops; a dropped policy nothing made; stale comments; the
  trigger's search path; a restricted child told the truth ("You can't visit friends' farms right now", not "none of
  your friends has a farm"); Garden on a friend's island goes straight to their farm (the window says it's loading,
  never your farm with its tools first).
- Not changed, and why: Garden on a friend's island makes your own farm if you haven't one (you'll need it to help:
  helping gives your farm XP); `LOG_WORDS`' pick, trick and caught and the log's plot and crop are 3b's (the contract's
  table).
- **For the product owner** (the reviewer's design point): helping has a limit on the helper's XP, not on what's fixed:
  eager friends can fix every problem on a child's farm as it comes, so that child tends less themselves (their own
  tending XP, and main tasks 4 "Tend a crop" and 15). Keep it (helping is kind; the owner still harvests everything), or
  give the owner the first hour: a problem can be fixed by friends only once it's been there an hour.

## Result: stage 3b

**Built** (22 December 2026; the board: [GARDEN_FARM_TASKS.md](GARDEN_FARM_TASKS.md), stage 3b; the product owner: "no
need to stop just keep build"):
- **The numbers** (`tools/farm-economy.mjs`): one pick sum (a tenth of the fruit after care, at least 1, the owner keeping
  70% rounded up), the same in update 40, `grow.js` and the pretend server (Node compares them for every crop size to
  400); picking as soon as a crop is ripe (the product owner: the planned pick time, its label's time and a quarter,
  removed after it was built); limits per plant, not per day (the product owner; the planned day's picked worth by
  level (6% of a day of every plot open at that level), chosen so picking at the cap added at most 10% to a once-a-day
  child, and every hour
  picking stays within 1.35 × twice a day picking; dog food (a tenth of an hour of a plot a day); main task 21 ("Have 15
  plots": the first dog); a resting child loses nothing to picking. 1,242 checks.
- **Update 40** (`supabase/updates/update-40-farm-picking.sql`; also in `setup.sql`): the new numbers' columns and rows
  (update 38's rows unchanged); `farm_settings`, `farm_dogs`, `farm_picks` (keyed by the crop's start); `farm_pick`,
  `farm_trick`, `farm_set`, `farm_dog`; update 38's `farm_act` (no XP for a friend's trick; a harvest less what was
  picked; a plot's tricks and picks go with its crop), `farm_claim` (main task 21's dog) and `farm_json` (your settings,
  dogs, what was picked) copied with only those changes; update 39's `farm_friends` (a "something to pick" sign),
  `farm_help` (no XP for a trick) and `farm_visit_json` (per plot whether you can pick and from when; resting; a dog
  guarding now, never till when; never other pickers or the lists). The dog's roll `farm_roll()`
  on the server only (the tests put their own in its place).
- **The window**: on a friend's farm, ripe crops you may pick marked Pick (tap, or Pick all), from when said if too
  early; the Weeds and Bugs tricks (held) between real friends; "A dog guards this farm" shown before you act;
  spotted by a dog said kindly. The Friends place: "Something to pick" (no count); More on every friend and log entry
  (Block, Report: Sunrise's own); your guard dogs (their food, or none guarding: the only setting; picking and tricks
  aren't settings, the product owner). Your dog in the top bar while it guards, in plain words. Before update 40: none of it shows.

**Tested** (after the stage review's fixes and the product owner's changes): `tests/sql/garden.mjs` (212 checks, run twice: as the updates come, and with 39 and 40 straight after 38 so
every stage 2 and 3a check meets 40's versions): who can pick (stranger, blocked, restricted, half-day friend, no day
played: not), not before it's ripe, once per crop, the 70%, the fruit after care, the three
caps at their edges, the orderings (pick then harvest, harvest then pick, two pickers, picking each other's), no rest
switch or no-tricks list (refused), tricks (real friends only, first half only,
3 a crop, 3 a day on a farm, 10 a day, a trick left costs 5%, removing one gives no XP, no bits carried to the next
crop), unfriending, declining and `block_user` run as the person (they work; the lists cleared), dogs (prices, order,
food to 28 days, the fine capped by what the picker has, a caught pick still counted, the harvest unaffected, main task
21), nothing of the new tables readable, anon refused; `npm run check` (the numbers the same in the model, `grow.js`
and update 40; setup.sql holds 40; the model's 1,242, the garden's 83); steps86 74, steps84 20 (the phone: the Friends
place with every More open, the settings, a dog, a friend's farm's tools), steps83 152, steps85 18.

**For the product owner**: run **update 40** (`supabase/updates/update-40-farm-picking.sql`) after 39. Picking and
tricks work between real friends: friends a day, both farms played (something done on your own farm) on a day since
update 39. Try it with a friend: a ripe crop shows Pick on their farm.

**Differs from the plan**: the dog is in the window only (no 3D dog: R3's later); "no tricks from" survives unfriending
(a child's no doesn't lapse); **tricks aren't a setting** (the product owner, after it was built: every real friend
may, as for picking, and nothing turns picking or tricks off: no rest switch, no "no more tricks from" (the product
owner: "it is game feature no one can turn it off"); the plan had them off until a child
allowed them, as both stage 3 reviews advised); real friends are friends a day who've both played (the product owner:
planned a week and 5 days); the visited island's draw budget measured with one visitor and
the friend's field (steps86), not 8 people with every crop kind.

**The stage review** (a fresh reviewer, 22 December 2026; lenses 1, 2, 4, 5, 6, 7): no Blockers, 3 Major, 16 Minor, 6
Nits; the server sound (the copies of 38's and 39's functions differ only as meant; no deadlock; the 70% always kept;
the caps race-safe; nothing hidden reaches a friend). What was done:
- Major, fixed: **the Pick mark and the "Something to pick" sign ignored the day's worth cap** (a level-1 child saw
  Pick on a pumpkin it could never pick) → they count what you may still pick today, and a pick worth more than your
  level's whole day says "too big a pick for your level yet" (the SQL test checks both); **your settings vanished when
  the friends list couldn't load** (a restricted child lost the rest switch) → the friends, the log and the settings
  each drawn on their own; **the pressed switches' contrast** (2.4:1) → the farm's own pressed look.
- Minor, fixed: helping said "no more helping XP today" when a trick gave none ("friends' tricks give no XP"); a pick
  time said only a clock time ("in 1 day 3 h"); the rest switch's day after said before you press it; Pick all and the
  tricks hidden while your own rest switch is on or just off (and said); dog food offered only as much as can be bought;
  your dog in the top bar only while it guards (no standing nudge), and Home (none guarding) offered; every button's
  spoken name starts with its words (WCAG 2.5.3); focus back on the Friends place after Block; a crop without a pick
  time never pickable the moment it's ripe (a fallback); your harvest says what friends picked; a double tap plays one
  trick; picking's busy marks its own. Nits fixed: kinder words ("spotted you picking"); the dogs' names in one place;
  the helpers' search path; a dog with no food date reads false.
- Not changed, and why: Block goes straight to the server (Sunrise's friends and chats lists follow by its realtime
  refresh, not at once); Report's title says "Someone" for a person Sunrise's chat hasn't loaded; **fines a child
  receives have no daily cap** (each is at most a tenth of a pick within the picker's own cap: for the product owner);
  the worst case for a visited island's draws (8 people, every crop kind) still unmeasured; the reviewer's point 11
  (a chosen friend hidden) went with the chosen list (tricks aren't a setting now). After the review the product owner
  removed the rest switch and "No more tricks from them" too ("it is game feature no one can turn it off"): the fixes
  above for them went with them.

## Result: stage 3c

**Built** (22 December 2026; the board: [GARDEN_FARM_TASKS.md](GARDEN_FARM_TASKS.md), stage 3c):
- **Update 41** (`supabase/updates/update-41-farm-invites.sql`; also in `setup.sql`): `farm_invites`; `farm_invitable`,
  `farm_invite`; update 39's `farm_get` (an invite's reward settled in the inviter's own call: the friend has played on
  3 days, real friends, not blocked, at most 5) and update 40's `farm_json` (who invited you, your farm's first week; a
  welcome back waiting) and `farm_claim` (the welcome back) copied with only those changes; update 39's `farm_mark_day`
  (a welcome back earned is offered before the day's first action marks it played).
- **The window**: friends without a farm below your farm friends (no count) with Invite ("Invited: they'll see it when
  they open the farm"; never their progress); "Sam invited you to the farm" in a farm's first week; the thank-you said
  once ("Thanks for inviting Nina: 2 bags of fertiliser and 10 gems"); the welcome back as a small card with Claim (its
  words never name the days away).
- **The Farm card**: on the Dashboard after My World's (no counts or badges); it opens the same window outside World
  (`outside.js`, loaded on a tap; made fresh each time); the window's own part (`context.js`) made from Sunrise's
  services, World's hooks in `index.js`; a layer rule keeps the window's modules importing only each other.

**Tested**: `tests/sql/garden.mjs` (233, both runs: invites (strangers, blocked, restricted, no farm of your own, twice,
the 21st waiting, resent), the reward (3 days played, only in the inviter's call, at most 5, never after a block), who
invited you, the welcome back (after 14 days, an action first, last month's offer on the 1st, once a month, a
never-played farm)); `npm run check` (the layer rule's self-checks; 41's numbers the model's); steps86 (3c's part),
steps87 (the Farm card: no World or Three.js loaded, a double tap one window, focus back on the card), steps84 (the
welcome card, Invite and the window from the Dashboard on a phone), steps83 and 85.

**The stage review** (a fresh reviewer, 22 December 2026; lenses 1, 2, 4, 5, 7): no Blockers, 3 Major, 7 Minor, 6
Nits. What was done:
- Major, fixed: **a level up took over the welcome back card** (both shared a class) → its own class; **the Dashboard's
  window showed the last child's farm after a sign-out** (a shared tablet) → made fresh each time; **running update 40
  again after 41 undoes 41's versions** → said in update 40's heading and SETUP-ONLINE: run 41 again after 40.
- Minor, fixed: a welcome back offered on a month's last day and claimed the next (last month's offer waits); a first
  action before the farm was read lost the offer (offered in `farm_mark_day`); the thank-you said again from an older
  reading; focus after Claim and Invite; the PRD's untrue lines (`farm_invites` read by nobody, `farm_invitable`, the
  reward in the inviter's own call, R5's gems, §7's limits, §5's card). Nits fixed: an unused import; the card's
  opening folded into one function, its errors caught.
- Not changed, and why: a thank-you can still go unsaid if the window closes before the farm's read (the reward is
  given; it's said next time only if read again: kept simple); the Dashboard and World build their services in two
  places (the farm needs five of World's; a later one would have to be added to both). How long `farm_invites` is kept:
  forever (the product owner, 22 December 2026: "keep them forever").

**The pictures change** (22 and 23 December 2026, after the product owner's "now it is all text": weeds and bugs drawn
on the crops, picks and tricks shown on the field; R22) had its own code review (a fresh reviewer, lenses 1 and 2): no
Blockers, 1 Major, 6 Minor, 5 Nits. Fixed: **a guard dog's catch showed the plot as Picked** (a caught pick is a pick of
nothing: now Spotted, with its own reason when tapped); the re-run of updates 40 and 41 written in SETUP-ONLINE and
PROJECT; `farm_tricked`'s kind checked on databases that ran the first update 40 too; bugs put on the plant from the
model, not guessed (in the window by each picture's visible box, measured when the sprite sheet is made; in 3D by a ray
down onto the plant's triangles); the weeds' and bugs' spots in one place (`grow.js`), five of each; UI.md; nits: a new
window pops nothing, the cards cleared when another farm is shown, a refusal's card without the weed's or bug's picture,
the 3D ladybird at its own size. Also fixed: a SQL check that depended on the time of day the test ran. Kept: an old
trick row counts as a weed (only crops growing when the update is run; their bug tricks may be played once more).

## Result: stage 4a

**Built** (23 December 2026; the board: [GARDEN_FARM_TASKS.md](GARDEN_FARM_TASKS.md), stage 4a):
- **The numbers** (`tools/farm-economy.mjs`): the soil's order as the server's; one fruit sum (round(fruit × soil), then
  care, then picks, then luck); luck from half an hour; every player also played spending all its gems on fast
  fertiliser (checked: at most 15% more, a weekends-only child never past once a day, every hour at most 1.35 × twice a
  day, both with it); `--check` plays stage 4 too (1,772 checks); update 42's rows (`--sql42`).
- **Update 42** (`supabase/updates/update-42-farm-soil-luck.sql`; also in `setup.sql`): `farm_tiers`, `farm_mutations`,
  `farm_plots.tier`, `start_tier`, `fast`, `farm_found`; the items' and counts' names; `farm_luck_roll()` (luck's own
  dice); `farm_soil`; `farm_progress`, `farm_start`, `farm_plot_json`, `farm_base`, `farm_act` (soil, luck, `feed_fast`),
  `farm_buy` (fast fertiliser for gems, counted `buy_gems`), `farm_sell` (lucky fruit), `farm_count` (played days).
  Update 39's two checks made `not valid` (39 can run again after 42).
- **The window**: the soil layer under the plants, the plot's words; the Shop's Better soil (asked first; then the
  field shows the plot's new soil with a card) and Gems; the Fast fertiliser tool (one crop, asked first with the new
  ripe time, never by dragging); the lucky harvest's card with its odds, its picture rising with stars; the warehouse's
  lucky fruit (stars, glow, price; unknown items skipped). **The 3D**: one tinted layer over the upgraded plots (one draw
  call; none while every plot is ordinary), yours and a friend's.
- **Tests**: the SQL test (285 both ways), `tests/node/garden.mjs` (106), steps88 (new, 35), steps83 157, steps84 24
  (the Shop with Better soil and Gems fits a phone), steps86 92 (a friend's soil, in the window and in 3D); steps85 and
  87 unchanged.
- **Kept from the plan, done differently**: the offer's plot isn't highlighted on the field while the Shop shows (the
  Shop takes the field's place): the offer names the plot and shows its soil's colour, and after Get it the field shows
  the plot's new soil with a card; fast fertiliser's check is 15% (planned 10%: three times a day gains 12% in its
  second week; with no cap since stage L, 22% in week 2 alone: Result L).

**The stage review** (a fresh reviewer, 23 December 2026; lenses 1 and 2): no Blockers, 1 Major, 7 Minor, 4 Nits.
Fixed: **a refused Better soil still showed the plot's new soil** (the Shop's call now gives its answer back: the card
only on success, for the plot the server chose); the odds in words (a soil's luck that would read the same says "a
little more often"; the lucky card by the harvested plot's soil, with each luck's "N in 100"); fast fertiliser's
refusals in words, its day by the farm's clock, a bag checked before asking, the farm read again after an error; each
soil's colour on the plain diamonds when the field's picture isn't there; the missing checks (the Shop on a phone, one
3D layer, a friend's 3D soil, a friend's view by the start soil, the finds unreadable after they exist); the 3D soil
rebuilt only when it changes; wording; an unused helper. Kept: `farm_count`'s played days count gem buys too (buying is
playing, as buying seeds is).

## Result: stage 4b

**Built** (23 December 2026; the board: [GARDEN_FARM_TASKS.md](GARDEN_FARM_TASKS.md), stage 4b):
- **One shared mound** (the product owner's answer): `garden.farm_mound`; `draw.js` draws a crop's own soil part as one
  shared mound layer under it (sized to the crop's own mound; at its own size under the new crops): a field of 22
  different crops, the seed mound and the sprout within the 35 more draw calls (steps83).
- **A plant that crops again** (the product owner: "Vine stays, grapes regrow"): its next crop never below young (drawn
  as the plant, not a seed mound), "crop 2 of 4" in the plot's words, "3 more crops to come" said at harvest, digging it
  says no seed comes back.
- **The 18 models** (`models/farm_crops_2.py`, `farm_crops_3.py`; their helpers in `tools/blender/crop_kit.py`): each
  reference's features and look-alikes listed in its script first; the first three (corn, watermelon, grapes on their
  frame) shown to the product owner ("Looks good, carry on"), then the other 15; previews looked at close up and
  reworked (fuller roses, blueberries, beans, peas, raspberries and sweet potato; corn, sugar cane and the vines kept
  to their plots); 552 to 1,952 triangles, each its own material.
- **On sale**: the sprite sheet's 35 cells (198 KB; the new crops pictured on the shared mound); the registry; `MODELS`;
  the model's `ON_SALE` 4; update 43 (the 18 rows); the Shop shows the open seeds and the next 3. The numbers model
  learned to keep a round of seeds before buying land or soil (with grades 2 and 3 on sale, a weekends-only player
  bought a plot just before replanting and left plots empty a week: the 0.5 × once a day check broke); 1,772 checks.
- **Tests**: the SQL test 290 both ways (update 43's rows; corn at 11; grapes crop 4 times on the soil then; the gift's
  seeds by level); Node 110 (43's rows, every crop's picture, model, registry entry and file, each material its own);
  steps83 158 (the shared mound's draw calls; the Shop's next 3), steps84 24, steps86 92, steps88 41 (a plant that
  crops again; level 11's corn in the card and the Shop). steps83's "the field's picture can't load" check is flaky (it
  failed once in a run, passed the next; it did before this stage too).
- **The look in the game** (T4b.7): all 18 ripe on the 3D field beside grade 1's, the avatar by it, seen from above:
  every crop drawn on its mound, each reading as itself; wheat thin from afar (kept for now).
- **Not yet**: a friend picking a plant's second crop and Harvest all on one in the browser tests (picks are keyed by
  the crop's start: the same path as any crop); a Shop at level 40 on a phone.

**The stage review** (a fresh reviewer, 23 December 2026; lenses 1 and 2): no Blockers, 1 Major, 7 Minor, 9 Nits.
Fixed: **grapes between their crops shrank to young and grew back with their bunches on** (the vine doesn't stay):
now `crop_grapes_vine` (the frame, vine and leaves, no bunches) full size until the next crop's ripe, in 3D and the
window (its picture in the sheet; a crop with none keeps its own, full size); fertiliser on a next crop by its growing,
as the server's (`feedSkip`); the shared mound tested (every crop on one, not the seed spot); the mound by the crop's
stage (4 and later), not a list; the garden pack's material names checked (other packs' clashes from before, `leaves_own`
and the cosy furniture's `book_0` to `book_7`, are a separate fix); the harvest's words in one line, the last crop said;
the dig question only for plants that crop again; tidying. **Also found by the in-game check**: the whole phone view
reached 159 draw calls with 22 different crops: only plants 30 cm or taller cast a shadow now (the low ones' shadows on
the dark soil hardly show), and it's within the 150. **Kept, and why**: the model's seed reserve (with grades 2 and 3
on sale, a weekends-only child who spends everything on land just before replanting falls to 0.47 × once a day in
weeks 5 to 8; a child keeping a round of seeds gets 0.51: the game doesn't teach this yet, a Shop hint is for later);
`crop_kit.py` a copy of `garden_growing.py`'s helpers (sharing it means rebuilding grade 1's 12 models: not now); roses
1,608 triangles (a bush of blooms, within its budget of 1,800). The PRD's whole-game table's Picked column predates
3b's "as soon as it's ripe" (the model now: up to 30%): to be measured again with stage 4's numbers.

## Result: stage 4c

**Built** (23 December 2026; the board: [GARDEN_FARM_TASKS.md](GARDEN_FARM_TASKS.md), stage 4c):
- **The numbers**: the collections, the week's rare crop by turn, golden's promise, the rare seed as a weekly gift (its
  ×2: 0.6% of a once-a-day child's income), the collections' gems in the year's 3,000; the weekends rule over weeks 5 to
  13 together (the product owner); 1,769 checks.
- **Update 44** (`supabase/updates/update-44-farm-rare.sql`; also in `setup.sql`): `farm_collections`; `farm_plots.rare`,
  `golden`; `farm_farms.rare_since_golden`, `rare_from`; `farm_golden_roll`, `farm_rare_crop`, `farm_open_rare`,
  `farm_collection_done`, `farm_ready_collections`, `farm_finds`; copies of 42's `farm_plot_json` and `farm_act`, 40's
  `farm_plot_pickable` and `farm_pick`, 41's `farm_json` and `farm_claim`.
- **The window**: the rare seed gift (with its odds; opened with its gems gift; 4 weeks), rare seeds in the picker (after
  the others), the shimmer and golden (window and 3D: instance colours), the dig question, a friend's rare crop not
  pickable, the warehouse's rare fruit and golden beans, the golden card, a completed collection said; the Crop book.
- **Tests**: the SQL test 319 both ways; Node 121; steps89 (new) 25; steps83 159, steps84 25 (the Crop book on a phone;
  the line saying what happened kept two lines high on phones: a shorter message had moved the sheet), steps85 18,
  steps86 94 (a friend's rare crop), steps87 15, steps88 43.
- **Kept, and why**: the farm's places wrap to three rows on a narrow phone now (seven of them; the places are in
  words there): to look at with the product owner's try.

**The stage review** (a fresh reviewer, 23 December 2026; lenses 1 and 2): no Blockers, 4 Major, 6 Minor, 4 Nits.
Fixed: **the crop book gave away the hidden golden roll, and digging re-rolled it** (a rare seed dug before it sprouts
now keeps its roll for the next one planted, `rare_held`; the book counts rare harvests, `rare_harvests_since`, never the
roll's own count); **running 44 again could stamp later farms' rare seed start** (backfilled only when the column is
first added); **the rare seed wasn't shown a week ahead** (now in "Coming", with its odds); **✨ used as text** (UI.md:
no emoji: the sparkles icon, hidden from screen readers, beside the word "rare"); a golden harvest no longer hides its
luck; your own golden crop shows on the island once ripe (the farm read once); the Crop book keeps focus and drops a
stale read; golden's words ("rare crop", rolled when planted); the planting and holding words say rare; a made-up
collection number refused kindly; tests (a dug seed's roll kept, after sprouting no seed, a friend sees golden, the
book's count, a re-run after a later farm). Tests now: the SQL test 325 both ways, Node 121, steps89 26.

## Result: stage H

**Built** (23 December 2026): by your field the hotbar is your seeds, each slot the ripe crop's own 3D model with its
count (`plant3d.js`; Build's hotbar takes a set lent by request, `hotbarOf`); hold one, tap a plot on the 3D field to
plant it, with the window's own call. As the contract says: 1.5 m in after half a second, 3 m out; the order set once
(the seeds you chose last first, rare last with the sparkles icon, locked ones, an emptied one at 0 opening the Shop,
More seeds and Buy seeds); the bar's own line above it; the empty plots' outlines (one layer, drawn over everything);
which plot a tap means (the first thing under it: `cropUnder` and the view's `hitAt`, the nearer winning, then the
view's `pointAt` on the soil and `plotAt` with a 15 cm near miss); lit on press and under the mouse, planted on lift on
the same plot; quick taps in one call; the words without plot numbers; the window waits for plantings (a second at
most). No server change.

**Tests**: `npm run check` (Garden 126: `plotAt`'s near miss); steps90 (79, a computer) and steps91 (15, a phone: the
test browser goes no narrower than 476 px, still the phone layout); steps86 (a friend's field: no seeds); steps83 to 89
pass. steps69 passes but for "the rose arch: you walk through it", which fails on 4c's commit too (a collision matter
of its own, not this stage's). The door's spot on the test island is measured and said (steps90).

**The stage review** (a fresh reviewer, 23 December 2026): 0 Blockers, 1 Major, 6 Minor, 3 Nits, all fixed: a crop
just planted or moved on a stage could be missed by a tap (its layer's bounds were worked out at its small growing-in
size: now from every plant at full size); the Garden button's wait a second at most, and no window if you left or went
into Build meanwhile (and the seeds come back if it fails); Build's own things back with the same fade, scroll and
focus; `aria-pressed` only on seeds you can hold; a finger let go anywhere never leaves a new set waiting (and 3 seconds
at most); seeds put down when the bar hides (a phone on its side, talking); the mouse's lit plot worked out from a
plane first (no rays far off the field), nothing redrawn when it's the same, nothing lit when the mouse leaves; the
words recorded as the window's ("Planted 2 × radish (10 left)"); Build not drawn twice entering Build.

**For the product owner** (TH.6): confirm 1.5 m and 3 m, More seeds and Buy seeds, the outlines; plant on a real phone.

## Result: stage 4d

**Built** (23 December 2026): the groundwork (the crops' `special`, `beans`, `base`, `size`, `one`; special rows not for
sale, so every list filtering on it leaves them out, old pages too) and the three precious crops: **Dusk melon** (a
lilac melon with silver crescents that glow at night: its own glow picture; the product owner saw it first and said
carry on), **Glass roses** (opaque petals painted like glass, with an outline) and **Wishing berries** (silver star
berries on a willow arch, cropping 3 times, its vine between crops), `farm_crops_4.py`, each within its budget (725,
1,760, 1,174 and 552 triangles), their sprite cells. The Shop's Precious part (locked below its level; the honest
question with the beans left and what else beans are for); planted from the picker and the hotbar (both list precious
seeds after the ordinary ones, with a star); safe from friends' picks and tricks (help welcome); dug once sprouted asks
first naming the beans; the harvest's card says when its first harvest goes on the Crop book's shelf; the Crop book's
Precious row and keepsakes; collection 9 (2 beans back). **Update 45** (held with 42 to 44). The numbers model keeps
precious crops in a list of its own (no ordinary check moved); each sells as its rhythm and level plus 3 days of a plot's
gold for each bean, spread over its fruit, so soil and luck multiply the bonus as they do any crop's fruit; a child who
buys a precious seed each week still gets Blue crystal soil on all 24 plots within three years of once a day (1 bean
left, against 116 for a child who saves).

**Tests**: `npm run check` (economy 1,783; Garden 135); the SQL test both ways (348: the rows, buying for beans, a resent
request once, planting, digging before and after it sprouts, picks and tricks refused and help welcome, the keepsake
once, collection 9, the day's seeds gift at levels 40 to 100 claimed as ordinary seeds, the rare rotation unchanged, 40
to 44 run again after 45, 45 run after every re-run in the second run); steps92 (new: 27) and steps83 to 91 pass.

**The stage review** (a fresh reviewer, 23 December 2026): 0 Blockers, 0 Major, 5 Minor, 6 Nits. Fixed: "Wishing berries
seeds" in the hotbar, the holding words and the Seeds button (now "Wishing berry seeds"); the gift checked through the
server's own claim; digging after it sprouts tested; 45 after the last two re-runs in the second run; the picker's star and
one ranking for the picker and the hotbar (`seedRank`); the dig question's names; the keepsake said in the harvest's
answer and card; the server's "You can buy … from level N" passed through; a refused pick's reason the crop's own kind
(ready for 4e's giants). Kept: the model's spender buys at most one precious seed a week (the printout says so).

## Result: stage 4e

**Built** (23 December 2026; the product owner: "Go on to 4e now", and "you stop too much at the end you can check if
image ok": the models checked close up, not stopped for): the big bed (`farm_giant.py`: a raised timber bed 3.36 m square in
the field's wood and soil, 1,144 triangles, its collision one box from the ground to head height) and three giants
(pumpkin 1,572, watermelon 1,386, a 4.65 m sunflower 1,802 triangles) and their fruit piles; their slanted pictures for
the window (`farm_sprites.py`: the bed and each giant from one camera, laid over each other). The numbers: a giant's
profit a week about a day of a once-a-day child's farm at its level (a giant pumpkin: 253 pumpkins from a 210,000 seed),
its harvest at least 3 × its seed; **the big bed 3,300,000 farm gold** (its giants counted at harvest, it pays back within
60 days; it adds at most about 15% to the second half-year's gold of once a day: checked). **Update 46** (held with 42 to
45). The Shop's Big bed (offered with the giants it grows, only with room beside the field; looking for room said;
outside World, buy it from the Garden), its Giant seeds (one held); put down beside the field (the field's search anchored
on the field; put back if gone; the farm's in Build); Field / Big bed; the bed's own view (its giant over it, smaller while
it grows; one button; its words "1.2 m across, ripe Saturday"); giants only on the bed's picker, never the field's or the
hotbar; Tend all, Harvest all and Help all with the bed (25 plots); the harvest's card ("A giant pumpkin! 253 × pumpkin"),
See it, the pile in 3D, the keepsake; a tap on your own ripe giant harvests it; the Crop book's Giants row; level cards.

**Tests**: `npm run check` (economy 1,806; Garden 148, with room for the bed beside the field on the starter island and new
islands); the SQL test both ways (373: the bed bought once (level, gold, a resent request), plot 100, giant seeds (one held,
only with the bed), giants only on 100 and 100 only giants, a week, the base fruit with no luck roll, the keepsake, 25 plots
at once, soil never on the bed, a friend's view, pick and trick refused, help welcome, 40 to 45 run again after 46);
steps93 (new: 37) and steps83 to 92 pass (steps69's rose arch fails as before this stage).

**The stage review** (a fresh reviewer, 23 December 2026): 0 Blockers, 6 Major, 11 Minor, 3 Nits, fixed: the bed's switch
and view hidden under a panel (Shop, Friends) and while loading; the room looked for again after Build and an open Shop
drawn again when it's known (never stuck at "Looking for room"); the field's Tab stop never moved to the bed, focus back on
the bed's button; a friend's refused pick of a giant says why, "Sam's big bed"; steps93's missing checks (the Shop
drawn again, dug asks first, put back when gone, a friend's help and refused pick); the bed's view kept fresh; no
grow-in for a giant's daily 2% step; its pile only on your own island; fingers counted for its tap; its entry looked for
every 30 frames, not each; World's line's timer cleared on leaving; a giant's harvest shows the bed's view (See it there),
its XP said, See it forgotten once planted again; the bed's empty picker says "No giant seeds"; "ripe today/tomorrow" by
calendar days ("next Wednesday" a week on); no rising words over a field plot for the bed; the model's payback counted at
harvest (the bed's price 3,800,000 → 3,300,000) and the 15% checked against play. Not tested in a browser (said): jumping
at the bed (its collision is head high: walking checked), the draw-call count (the bed's group: a few layers).

## Result: stage L

**Built (23 December 2026)**: TL.1 to TL.6 (the product owner's try, TL.7, waits with 4a to 4e's: updates 42 to 47 run
with `main`).

- **What it does**: every daily limit in the farm is gone: things are limited by how many you have. Fast fertiliser: as
  many bags as you have (asked first with the bags left after it). Tending and helping a friend: 1 XP for each natural
  problem fixed, no 30 a day. Weeds and bugs for tricks are bought in the Shop's new Tricks part with farm gold, priced
  by level as dog food is (300 at level 10, 480 at 30, 660 at 60: half an hour of one plot's gold; a trick takes at most
  5% of one crop, 720 to 1,584), only once you have a real friend ("Tricks open once you've been friends a day with
  someone who plays their farm"), with its honest words; used from your bag (the tools: "Put a weed × 4"; with none, "You
  have no weeds"; the last one used lets the tool go); never on crops that grow under half an hour (said on the page,
  no call); never XP, never a task's count, never sold, never in the warehouse. Your log puts a friend's tricks on one
  day on one line ("Sam played tricks on your crops: 6 weeds, 6 bugs") with Block on the line (Report under More); one
  trick keeps its own words ("played a trick on your potato: a weed"). Changing farm gold into Sunrise coins keeps its
  daily room; the gifts that give each day stay.
- **Update 47** (`update-47-farm-no-limits.sql`, in `setup.sql`): the items check gains `trick.weed` and `trick.bug`;
  `farm_levels.trick` (the model's `--sql47`); `farm_log.kind`; `farm_any_real_friend`; copies of 46's `farm_buy`,
  `farm_act`, `farm_trick`, `farm_help`, 44's `farm_json` (`tricks_open`), 40's `farm_visit_json` (no `help_xp_left`),
  39's `farm_log_read` (`kind`). **Update 42's three checks are now `not valid`** (42 is held, run nowhere): without it
  42 run again fails once anyone holds a weed. The page knows 47 is there by `trick` in the levels; before it, it says
  what the old server does (3 a day, no Tricks part, the tools without counts).
- **The numbers** (`tools/farm-economy.mjs`, 1811 checks): tending's XP for every player with no cap moves every hour's
  level 40 from day 191 to day 187 (19,578 XP a year from tending), once a day's not at all. Two helpers replace "helps
  at the day's limit": once a day helping 20 friends reaches level 20 on day 38.7 (once a day 42.6: 0.91 ×), gold 1.04
  × over weeks 1 to 4 and at most 1.08 × after; every hour helping 10 reaches level 20 on day 32.5 (twice a day 41.3:
  0.79 ×), gold 1.08 × over weeks 1 to 4 and at most 1.12 × after, so 1 XP a problem stays (no share needed).
  **Said plainly** (the stage review): two week-2 results sit inside the weeks 1 to 4 checks: every hour helping 10
  earns 1.23 × every hour in week 2 alone (levels come quickly and a plot is bought days sooner; 1.04 in weeks 3 to 4),
  and the all-gems "three times a day" player with fast fertiliser 0.82 / 1.22 / 1.02 in weeks 1, 2 and 3 to 4 (a burst
  of early gems; 1.03 over the four weeks; with the cap it was 12% in week 2). The saver (30 days of gems at once) spends
  only on its giant: the best use (a gem there is about 2,100 farm gold, about 770 on an ordinary crop; speeding a
  precious crop adds no beans' bonus, its seed still costs beans), 1,295 gems a year for 3.1 million farm gold, at most
  1.01 × without; the players who come once a day or less use no fast bags (it only helps a child back before the crop
  ripens), so for them the saver is the check. The money PRD's note is in R5.
- **Tests**: Node (152: the trick prices, `TRICK_FROM`, update 47's literals and no cap in it); the SQL test both ways
  (389: tricks bought only with a real friend, no "buy" counted, from the bag, refused with none and on a radish, no XP
  for pulling one, never sold ("You can't sell that"), the log's kind; tending and helping past 30 XP in a day; 10 fast
  bags in a day; 40 to 46 run again with tricks held, then 47; the old checks run against 39's and 42's own functions
  where those were just run again); steps94 (new), steps84 (the Tricks part and a trick line at a phone's size), steps86
  (Sam given bags), steps88 (the old server's 3 a day under `FB.farmLimitsOn`); the pretend server plays the old limits
  under `FB.farmLimitsOn` and under every older-server switch. The farm's pages (83 to 94) all pass; steps93 failed once
  in three runs (the big bed's room check found no room beside the field: passing alone, 37 of 37; stage 4e's, likely
  the avatar standing where the bed goes: T5a1.7 moves whoever stands there out first, the big bed's placing too).
- **The stage review** (a fresh reviewer, 23 December 2026; lenses 1 and 2): 0 Blockers, 1 Major, 6 Minor, 4 Nits, all
  fixed: steps94's lettuce young before the visit (M1); the week-2 numbers said above and the 4a lines corrected (m2);
  the saver's and the once-a-day players' gaps said above (m3); the SQL test's re-run of 40 to 45 after 39 now runs 46
  and 47 too, its help check by version (m4); the pretend server's older-server switches imply the old limits (m5); Block
  once on a trick line (on the line; More keeps Report) and a phone check with a trick line (m6); the dead trick words
  gone (m7); update 47's doubled `revoke` lines, the sell refusal's words, no helping-XP words after 47 checked, the half
  hour said on the page (nits).

## Result: stage S1

**Built (23 December 2026)**: TS1.1 to TS1.6 (the product owner's try, TS1.7, next: no database update, so it can go to
the preview at once).

- **What it does**: the farm's Shop has four tabs (Seeds, Pets, Items, Rare: 44 px pills, the pressed one a darker
  lavender for 5.4:1 contrast, staying in view as the part scrolls, with room for the window's close button; a tab shows
  once the server has what it sells). **Seeds**: a grid of crop cards (as many columns as fit, 96 px or more each: 3 on a
  375 px phone), each the crop's picture, name, grade, time and price ("800 gold"; short from 10,000), "You have 3"; your
  open crops, then the next 4 locked (greyed picture, padlock, "Level 31" and its price at full contrast; a tap says from
  which level), then "N more crops to come"; tapping a card shows its buy card in place (what it gives; Buy 1, 5, 10;
  Back, or Escape). **Pets**: the guard dogs, moved from the Friends place (which keeps "Your guard dogs: in the Shop's
  Pets" and Open Pets). **Items**: land, better soil, fast fertiliser, the big bed and giant seeds, tricks. **Rare**:
  precious seeds (special plants come in S2). Every link opens its tab: a plot for sale Items, the seed picker's and the
  hotbar's Buy seeds Seeds, the big bed's picker Items, an emptied precious slot Rare, an emptied rare (gift) slot the
  warehouse. The seed cards and the Crop book's tiles share one keyboard pattern (one Tab stop, arrows by the layout's
  columns, Home and End; past an edge focus stays); the Crop book's tiles not grown yet are focusable and say why. Focus
  is kept when the window or a part is drawn again (a buy, a tab, 3D starting under the window).
- **No server change**; `grow.js` gains `gradeOf` (a Node check against the model).
- **Tests**: `npm run check` (Garden 153); the farm's pages, all passing on the final code: steps83 167 (the cards,
  locked ones, arrows, Home and End, a buy card, focus), steps84 33 and steps85 23 (every tab at a phone's size, upright
  and on its side; the tabs in view when scrolled; columns as wide as fit: Edge's narrowest window is 476 px, so the test
  sees 4 across, the rule's 3 at 375 px worked out), steps86 98 (the dogs in Pets), steps87 15, steps88 43 (Items, corn's
  card), steps89 28 (the Crop book's arrows), steps90 80 (the hotbar's Buy seeds opens Seeds, focus kept), steps91 15,
  steps92 27 (Rare), steps93 37, steps94 32 (Items). Not tested in a browser: an emptied precious slot opening Rare (its
  code path read in the review).
- **The stage review** (a fresh reviewer, 23 December 2026; lenses 1 and 2): 1 Blocker, 0 Major, 7 Minor, 4 Nits, all
  fixed: a test helper calling itself (B1); focus after a buy on the same kind of button (m1); locked cards' price shown
  (m2); arrows at the edges and with modifier keys (m3); the tab row clear of the close button, the pressed tab kept in
  view (m4); the pressed pills' contrast (m5); test gaps (m6: Home, End, the edges, every tab expected, the scroll
  asserted); the docs and comments that were untrue (m7); the nits (the grid's CSS once, Escape on a buy card, a free
  seed's name).

## Result: stage S2

**Built (24 December 2026)**: TS2.1 to TS2.10 (the product owner's try, TS2.11, once updates 42 to 48 are run with the
release).

- **What it does**: special plants. **Grapes** (from level 10, after harvesting 20 crops counted from level 10; their
  fruit sells for more; 4 crops) and the **honey bush** (from level 20, after 60 crops; 6 crops; the crops you plant on
  the bought plots beside it in its bed while it stands give 10% more fruit, said at their harvest: "+2 from the honey
  bush"). Each is in the Shop's Rare tab (a card with a magical edge: locked ones say their level, challenge and how far
  along; an open one's buy card says its power, "Once a day: 6 crops, each a day apart, then it's done. Best if you come
  once a day.", that its seed never comes back), always on sale for farm gold (never discounted), one of each planted at
  a time (a second: "one of each special plant at a time"), planting one asks first naming the plots it will help (they
  outline meanwhile), harvested a day apart (no luck roll on its own harvest; its first harvest a keepsake), then done;
  digging one asks, naming the crops lost ("its 2 crops to come are lost"); no fast fertiliser on it. On the field: a
  green-and-gold glow, the flower on its mark, "Helps the 3 plots beside it"; on it (or holding its seed over an empty
  plot, in the window or by the field in 3D) the plots it helps are outlined in lavender. Friends never pick it or play
  tricks on it; a real friend visiting sees a gift sign on it and takes one gift from each special plant in its life (a
  seed of their grade's day crop, given by the game), and your log says so. **The plant of the day**: one ordinary crop
  open to you at half price (rounded up) for the farm's day, a plain line at the top of the Seeds tab, its card "half
  price". The Crop book's Special plants row; level 10's and 20's cards name the challenges; special seeds last on the
  picker and the hotbar with the flower; an emptied special slot opens Rare. In 3D the honey bush (its own model, 2,817
  triangles; the bush alone between its crops, 2,322) has three bees flying round it when ripe (one instanced layer, none
  at Low quality or from 30 m off, still with calm motion).
- **The server: update 48** holds all of stage S (all five plants' rows and rules, so S3 needs no update and the ranch
  keeps 49 and 50): `farm_challenges` and `farm_gifts` (row level security on, no policy, grants revoked), the crops'
  `power`, `power_n`, `challenge`, `target`, the plots' `boosts` (set at every crop's start, a regrowing crop's next crop
  too), `farm_plant_of_day`, `farm_take_gift`; copies of 42's `farm_start`, 44's `farm_plot_json`, 47's `farm_json`,
  `farm_visit_json`, `farm_buy`, `farm_act`, `farm_trick`. Update 45's two checks became `not valid` so 45 runs again
  after 48. Held with 42 to 47.
- **The numbers** (the model's; said to the product owner): **a special plant pays most to players who come once a day
  or more** (its plot earns about 1.5 × an ordinary crop's; for everyone its sales are at least twice its seed): "pays
  back for every way of playing" couldn't hold with "at most 15% more", so it reads as every crop's label does, and the
  card says "Best if you come once a day". **It pays best in its own grade and the next** (checked: it still beats an
  ordinary crop 10 levels on; later, like any crop, newer ones pay more: grapes bought at level 30 earn about 0.9 × an
  ordinary crop). **Friends' gifts one a friend a plant**, not one a crop (one a crop paid a player helping 20 friends
  1.19 to 1.28 × once a day). **The lantern tree's challenge 200 harvests** (300 took slower players 38 to 42 days). With
  special plants once a day earns 1 to 3% more; nobody less than 0.97 ×; every challenge done within 30 days of its level
  for every player (three years, so clover and the lantern tree too); the plant of the day saves at most 3%. The helpers'
  1.15 is checked over weeks 1 to 4 and 5 to 13 together, then each window (the every-hour helper reaches the honey bush
  5 days sooner: 1.16 in weeks 5 to 8 alone with no gifts at all, 1.12 over weeks 5 to 13).
- **Tests**: `npm run check` (Farm economy 2,007, Garden 168); the SQL test 434 both ways (rows, the plant of the day
  against the model for a year × 11 levels, challenges from their level, buying, one at a time, the big bed refused, no
  luck, the keepsake, dug: no seed, fast fertiliser refused, powers from a crop's start (two plants, a crop planted before
  none, a regrowing crop's next crop worked out again), the clover's luck, the lantern tree's seeds, picks and tricks
  refused, help, gifts once a friend a plant (a stranger, yourself, a restricted or blocked player, a friend of under a
  day, plot 100 and an ordinary crop refused), re-runs); the farm's pages: steps83 to 94 all passing on S2's code
  (167, 33, 23, 98, 15, 43, 28, 80, 15, 27, 37, 32), steps95 59 (new); after the review's fixes steps83, 92 and 95 run again, passing (steps83 stalled once at its 12th check and passed on its next run).
- **The stage review** (a fresh reviewer, 24 December 2026): 0 Blockers, 2 Major, 6 Minor, nits. Fixed: the dig
  question's count on a ripe plant (M1); a check that each plant still pays 10 levels on, and the Result says when it
  stops paying best (M2); bees cleared with the field (m3); "You've taken this plant's gift already" in the friendly
  words (m4); planting a special seed asks first with its plots outlined (m6); locked cards show the challenge at every
  level (m7); the plant of the day shown only on the day it was read for (m8); the nits (words, a plain loop each frame,
  the bees following the ground's height, the visit's greeting mentioning gifts, harvests on the cards). Answered: the
  helpers' grouped windows (m5: timing, said above); in 3D a tap on a standing special plant doesn't outline (a tap
  there does nothing today; holding its seed does, and the window shows it).

## Result: stage S3

**Built (24 December 2026)**: TS3.1 to TS3.5 (the product owner's try, TS3.6, with update 48: no update of its own).

- **What it does**: the last three special plants, each its own model (checked close up by day and night; reworked once
  each for marigolds (first a row of orange balls on bare stems) and the clover (first tall stems with pointed leaves)):
  **marigolds** (from level 35, after growing 6 kinds of crop; ruffled orange pompoms in a clump of fern-cut leaves,
  0.32 m; crops beside them give 20% more XP, their harvest says the gain: "+14.4 XP from the marigolds", rising from the
  plot), **the clover patch** (from level 50, after 5 lucky harvests; a low carpet of round trefoils, a few gold-edged
  four-leaf ones, pink-white heads, 0.17 m; crops beside it are lucky 1.5 times as often: a lucky harvest says "Luckier
  beside the clover patch" and its card's odds count the × 1.5; five sparkles twinkle over it in 3D) and **the lantern
  tree** (from level 65, after 200 harvests; a little tree, 0.76 m, its crown 0.69 m across, papery orange lanterns that
  glow softly, four times as much at night (its material's own glow raised at night, as World's warm windows: no light,
  no draw call); each harvest also gives 3 seeds of your grade's day crop, said, and planting it says so). A special
  plant's first crop shows the plant alone, smaller, until it's ripe (no glowing lanterns on a young tree). Goods by their
  own names (Honey, Clover, Lantern fruit). The Rare tab shows all five.
- **3D**: the sparkles are one instanced layer of their own (+1 draw call while a clover patch is ripe; the PRD's "one
  shared effects layer" is one per effect: bees and sparkles, each one draw call), unlit, twinkling at 0.5 to 0.9 a
  second (WCAG 2.3.1: under 3), steady with calm motion, none at Low quality or from 30 m off, cleared with the field.
- **Tests**: `npm run check` (Farm economy 2,007, Garden 173: special plants' models, pictures and bare models checked
  like every crop's; marigolds' XP sum against update 48's and the pretend server's; the clover's odds exact; the day's
  crop by level); steps95 (S2 and S3 together: the five cards, marigolds' "+14.4 XP" with the harvest's 86.4, a roll
  lucky only beside the clover (+40 potatoes) and its card's exact odds, the lantern tree's seeds in the warehouse and
  its planting question, the cards at 35, 50 and 65, the five Crop book tiles with their pictures, each drawn in 3D, a
  young tree bare in 3D and in the window, the sparkles (none at Low, one layer, steady with calm motion), the glow at
  night and back by day, the budget with all five ripe): 79; the farm's pages 83 to 95 all passing on the final code (167, 33, 23, 98, 15, 43, 28, 80, 15, 27, 37, 32, 79). World's
  performance pages (steps67, 74, 76) aren't needed: the field's budget is steps83's and steps95's.
- **The stage review** (a fresh reviewer, 24 December 2026): 0 Blockers, 1 Major, 6 Minor, nits; every sum checked
  against update 48 exactly. Fixed: the clover's odds were rounded up (14 in 100 shown against 12): now to a tenth
  ("4.5 in 100", M1); the lanterns follow the time of day at once (m1); the shared material's glow put back when leaving
  (m2); checks that couldn't fail made real (m3, m4); the lantern tree's seeds named by their crop, never "your grade's"
  (m5); a plot's rises one after another, never on top of each other (m6); the nits (the odds card's words, the sparkles
  just over the clover, the script's sizes, guards, `low` once a draw). Answered: no stronger glow at sunset (at night
  only, as the plan says).

## Result: stage 5a1

**Built (24 December 2026)**: T5a1.1 to T5a1.13 (the product owner's try, T5a1.14, with update 49 run after 42 to 48).

- **What it does**: from level 15 the Shop's new **Ranch** tab sells the paddock (720,000 farm gold, with 30 grass in its
  trough), only once World has found room beside your field ("Buy it from the Garden on your island" on the Dashboard's
  window); it's put down beside the field as the big bed is (`ref: "r"`; Build moves and turns it, never copies or
  deletes it; put back if gone; whoever stands there is moved out first, and now the big bed's placing does the same;
  Build's tray animals under it have their homes moved clear, never removed; one collision box over it to 1.7 m). Then
  **chickens** (level 15, 54,000: 24 eggs a day while there's grass, 750 each) and **ducks** (17, 62,000: 18 duck eggs
  a day, 1,200 each), bought young (grown in 3 days), each named from the list of 40 (the first on it not yet yours;
  changed from four at a time and More names, never typed), the first one the favourite (changeable); 4 in the paddock,
  more in the meadow (said when bought; Swap any time). **Grass** (`veg.grass`: a once-a-day crop cut 3 times, 12 a cut;
  its seeds in the Ranch tab once you have the paddock, never sold, never lucky, never a keepsake, never tricked) goes to
  the warehouse; a grass harvest offers Put it in the trough at once; Feed puts it all in (or 5) from the Ranch view, or
  all from the warehouse; a bale (12 grass, 59,000) is dearer than its goods with either animal. The goods build up while there's
  grass (one settle, the same in `grow.js`, update 49 and the pretend server), kept till collected: in the Ranch view
  (Collect, Collect all) or by a tap on the animal in 3D. The Ranch view (Field / Big bed / Ranch): the paddock's picture
  with its hay full, half or gone, the trough's words ("Grass for about a day.", "Trough empty: grow grass to fill it.",
  "The trough ran out on Tuesday: 9 ready from while the grass lasted."), a card for each animal (its picture, name, the
  favourite's star, "2 eggs ready" or "Grown in 2 days"; Collect, Pet, Name, Favourite), the meadow with Swap; a friend's
  only Pet. The warehouse sells goods (and Sell all), shows grass apart (never sold); the Crop book's Ranch row (grass,
  each kind's goods collected) and each kind's first goods kept on its shelf (update 49's `farm_found` 'goods'); the
  level-up card names what opens ("New in the Shop's Ranch tab: the paddock, grass seeds and chickens."). Never
  "hungry" or "starving" anywhere (a Node check over the code, update 49 and the pretend server).
- **3D**: the paddock (2,808 triangles, 5 materials), its hay at the trough's level, the herd (one instanced layer per
  kind and one per kind of goods: each model one material), chickens bobbing and ducks waddling about, resting by the
  shelter, the favourite to the fence when you're by; one with goods carries its egg over it; a tap collects (a cluck or
  quack made in the browser, "Animal sounds" in ⋮) or pets (hearts, a hop); filling the trough brings hearts; with calm
  motion they stand still and the hearts show without rising. About 11 draw calls (steps96: at most 14).
- **Changed from the plan** (each for the reason given): the paddock is **4.8 × 3.8 m**, not about 6 × 5: 6 × 5 fitted on
  the starter island only 15 m off the field, and 5 × 4 not with the big bed down first; 4.8 × 3.8 fits in either order
  (a Node check on all four islands). Goods waiting show as a little model of the good over the animal (one layer per
  kind of goods), not a bubble atlas: the same one draw call each, the egg itself easier to read; so the tap target is
  the animal itself (about 0.3 m), not a 44 px bubble: every layer's bounding sphere is the paddock's, so a tap where an
  animal is always finds it, however far it has wandered. The live region says "Collected: 3 eggs from Clover." rather
  than "Clover laid 3 eggs" (what you did, and where they went). The main tasks' "kinds of crop" count crops only (update
  49 copies 38's `farm_main_progress`): an animal's goods are counted for the Crop book, never as a kind of crop.
- **The numbers** (`tools/farm-economy.mjs`, 2,218 checks): played by every kind of player, the ranch keeps each window of
  the year between 0.95 and 1.25 × not having it; bales alone never ahead (at most 1.01 ×); every hour at most 1.3 × once
  a day for the same grass, weekends at least 0.8 × once a day; each animal paying back within 14 days, the paddock
  within 31. **Grass is a once-a-day crop**: players who come every third day or only at weekends don't run a ranch in
  the model (it doesn't pay them): the product owner may want to know.
- **Tests**: `npm run check` (Farm economy 2,218; Garden 187: the paddock beside the field on all four islands with the
  big bed before or after, the settle the same at 1,000 random cut points, update 49's rows and numbers, never
  "hungry"; the pretend server settling with `grow.js`'s own sum); the SQL test with updates 38 to 49 both ways (474 each: the settle against `grow.js` over 50 random states,
  buying, naming, swapping, the trough, collecting and its keepsake once, selling, bales, a friend's visit never settling,
  grass never lucky or a keepsake, eggs never a kind of crop); `npm run walkmap -- island` (0 traps, 0 islands, 0 wrong
  walks); steps96 (70: everything above in the browser, focus kept through the timer's redraw, a tap after an animal
  wandered); steps84 and 85 (the Ranch view on a phone upright and on its side); the farm's pages 83 to 96 all passing
  (167, 34, 25, 98, 15, 43, 28, 80, 15, 27, 37, 32, 79, 70), 83, 84, 85, 93 and 96 run again after the review's fixes.
- **The stage review** (a fresh reviewer, 24 December 2026): 0 Blockers, 2 Major, 12 Minor, 7 Nits; the settle, the
  copied functions, security (RLS, grants, every call's checks), a friend's visit and Build all checked and found sound.
  Fixed: taps missing an animal once it had wandered (three keeps the first bounding sphere it works out): each layer's
  sphere is the paddock's, kept round it, and culling is back on (M1); focus lost when the window's timer redrew the
  Ranch view: kept on the same button, and a young one's time now changes at most hourly (M2); a friend's pick on grass
  said "feed" (m3); the 3D hay from the unsettled trough, and one rule for "empty" in the words, the picture and the hay
  (m4); a paddock with no room now says so, as the big bed (m5); "Animal sounds" in ⋮ only with a paddock (m6); the
  shelter's corner and "in front" were the wrong way round (m7); moving you out tries every side, and waits rather than
  putting it down round you (the big bed too) (m8); Feed 5 beside Feed all (m9); the new muted words at 6.2:1 in both
  themes (m10); eggs counting as kinds of crop (m11); tests added (m12); the board and these words (m13); no new layers
  each frame while Build drags it (m14); the nits (one egg, a double tap, the hearts' leftovers, a header, "(0 grass)",
  "a player who stops playing", the sound after the browser pauses it). Answered: a friend's tap in 3D petting only isn't
  in the browser test (it needs a visit to a friend's island; the code decides by `onHome()` alone, read by the
  reviewer).

## Result: stage 5a2

**Built (24 December 2026)**: T5a2.1 to T5a2.9 (the product owner's try, T5a2.10, with update 50 run after 49).

- **The product owner's answers** (24 December 2026, in the task review): the four kinds **small and cute** like the
  chicken and duck (a cow about 0.5 m, an alpaca 0.82 m to its ears; ten fit in the paddock; toy-like beside Build's
  life-size tray animals), and the goods ready shown as **bubbles** (5a1's little egg models go: their GLBs stay for the
  pictures).
- **What it does**: four more kinds (update 50's rows, the model's): **sheep** (level 20: wool bundles, 8 a day while
  there's grass), **cow** (24: milk bottles, 6 a day), **pig** (28: truffles, 3 a day) and **alpaca** (32: fleece
  bundles, 4 a day), each its own model (one baked material), its own way of moving (sheep bounce, cows sway, pigs trot,
  alpacas nod) and its own soft sound made in the browser. **Room** in the Ranch tab: a bigger shelter (level 18,
  410,000), a hay barn (26, 440,000) and a second shelter (34, 550,000), each 2 more places (4 at first, 10 at most),
  bought in order and asked first; each a thing you see in the paddock (its size never changes: one model a step,
  drawn with the hay); animals waiting in the meadow move in at once, the oldest first, said by name. The Ranch view
  lays the room over the paddock's picture (rendered with the paddock held out, so the front rails still cross in front);
  a meadow animal's card has one Swap in opening "Who goes to the meadow?". The animals wander clear of the trough and
  the huts and rest in the shelters. Words by one rule (`grow.js`): "1 milk bottle", "3 wool bundles", "your sheep",
  "Buy an alpaca"; room and kinds named in the level-up cards.
- **3D**: the goods as **one bubble layer** for every kind (an instanced quad facing you, its atlas slot by an instanced
  attribute: `farm_bubbles.webp`, six slots in the kinds' order, a Node check); at each kind's own height; a tap finds an
  animal by a ray (its body or its bubble), else the nearest bubble within 22 px of where it's drawn (a 44 px target
  however far off), never over your field's plots (they're the hotbar's). **Draw calls**: the ranch with all six kinds,
  full room and ten bubbles measured **14** (steps97: the paddock 5, the hay 1, the room 1, six kinds 6, the bubbles 1;
  the hearts 1 more for a second after a pet); 5a1's ranch now 9.
- **Changed from the plan**: the task review found a player who fills every place with the best kind beat the 25% cap
  (1.31 to 1.75 × in weeks 5 to 13): every kind now eats at most 5 units a second, so ten animals' grass is at most 6
  plots (a good's worth a grass is set by its kind's level alone, so update 49's bale and paddock still hold: the bale
  kept at 59,000 by name); the model plays that player (at most 1.20 ×). Room is bought by the model only when two more
  animals would pay it back within a month at the player's rhythm (every other day: never). The models are in a script
  of their own (`farm_ranch2.py`), so 5a1's models weren't rebuilt.
- **The numbers** (`tools/farm-economy.mjs`, 2,279 checks): every player's ranch between 0.95 and 1.25 × not having
  it in each window, the swapping player at most 1.25 ×, bales never ahead; each room step paying back within a month;
  everyone who comes at least once a day gets all the room and four kinds within the year.
- **Tests**: `npm run check` (Farm economy 2,279; Garden 191: room and the kinds the model's, update 50's rows and room
  steps word for word, every kind's cells and a bubble slot each, the words for all six); the SQL test with updates 38 to
  50 both ways (491 each: room in order, refused below its level, without gold, past 10 places and without a paddock,
  the meadow moved in the oldest first, the settle before it, a resent request once, never counted as an animal bought,
  signed-in players only, every kind's goods sold at its price); steps97 (37: each bubble's slot the sheet's, before
  update 50 too); steps96 (70, Swap in's chooser); steps84 and
  85 (the Ranch view with six kinds, the meadow and the chooser open; the Shop's Room row); the farm's pages 83 to 97 all
  passing (167, 35, 26, 98, 15, 43, 28, 80, 15, 27, 37, 32, 79, 70, 37), 84, 85, 90, 91, 93, 96 and 97 run again after the
  review's fixes.
- **The stage review** (a fresh reviewer, 24 December 2026): 1 Blocker, 0 Major, 8 Minor, 6 Nits; update 50's order,
  the settle, the resent request, the grants, the pretend server, the shader patch against three's chunks and the draw
  calls all checked and found sound. Fixed: the bubbles were cut by how many kinds the rows have (two before update 50:
  every bubble a squashed strip; four kinds' invisible after it on an open page): now by the sheet's own slots, the
  material made again if the sheet changes and let go when the 3D stops (B1, m4); the model's room counting the meadow's
  animals and never moving them in (the cap still holds: at most 1.16 ×) (m1); the 22 px fallback also kept off the
  field's edge and the big bed (m2); level-up cards naming room only with a paddock (m3); the 3D settle leaving out kinds
  the page doesn't know (m5); walks clear of the trough and the huts, the favourite only where it can stand (m6); the
  chooser naming each animal's kind ("Daisy (cow)") (m7); tests for every kind's goods sold, the atlas's slot order, each
  bubble's slot and the Room row on a phone (m8); the nits (spoken names holding their visible words: "Buy it: …",
  "Buy 1 alpaca …"; the bubbles' own colours; hearts at a young one's height; one rule for the room's steps; resting
  inside the second shelter). Answered: update 49's "a alpaca" in a refusal the page never lets happen (a locked row has
  no button) is left.

## Result: stage 5b1

**Built (24 December 2026)**: T5b1.1 to T5b1.9 (the product owner's try, T5b1.10, with update 51 run after 50).

- **What it does**: **long grass** (`veg.long_grass`, from level 15 with the paddock: a week's crop cut 3 times, 84 grass a
  cut, its seeds 37,000; never sold, lucky, picked or tricked), so every way of playing runs a ranch in the model (every
  third day and weekends too, full room by the year's end); both grasses on one warehouse line, fed together (grass
  first). **Giant goods**: each good collected is giant 1 in 50, and the 74th of a kind without one always is (a count
  per kind, kept by the server; on average about 1 in 39: said that way in the collect's words, "How luck works" and each
  kind's count in the Ranch view); a giant sells for 2 × its good and gives its kind's acorns at once (chicken 1, duck 2,
  sheep 3, cow 5, pig 10, alpaca 8: about the same acorns a grass for every kind); its first of each kind a keepsake; in
  3D a gold star burst over the animal a moment after a tap brings one (the bubble layer's own slot: no draw call more).
  **Acorns** in the farm's wallet and ledger, in the top bar (an acorn icon of Sunrise's own) once you've had any.
  **Fast fertiliser refuses both grasses**. **The travelling merchant**: by the days you open your farm (from the
  paddock: counted when it opens, so an away day opened and closed moves it on), here on 2 of every 3; each visit's rare
  seed fixed when it starts (the next visit's chosen then too, so "what it brings" is what it brings); the Shop's
  Merchant tab ("Here today and the next day you play.", "Away today: back the next day you play.", the next visit's
  stock), its rare seed (4c's kind, by the same turn) for **90 acorns**, asked first, one held at a time; a line in the
  Ranch view while it's here.
- **The numbers** (2,361 checks): a player of every rhythm earns about 1,800 to 2,300 acorns a year; buys about 20 to 25
  rare seeds a year from the merchant (half the weekly gift's at most), adding 0 to 4 golden beans a year (at most 6);
  giants add about 2.5 to 2.7% to the goods' gold (at most 5%); rare fruit 0.4 to 1.2% of income (4c's 2%); a bale-only
  player's acorns at most 1.17 × a grower's, for every rhythm (a full trough always, at a gold loss); the ranch within
  0.95 to 1.25 × every window for every player, the swapping one too.
- **Changed from the plan**: long grass is **a week's crop** (each cut a week's grass), not 3 days: a 3-day crop gave a
  weekend player one cut a week, and a ranch didn't pay them (the model); a week's grass serves weekends and every third
  day, and is the same as grass for a daily player. A rare seed is **90 acorns** (about two weeks of a daily player's),
  not "about a week": at 15 the merchant sold about 140 a year and golden beans came 1.5 to 3 × as fast. The task review
  moved the merchant from played days to **the days you open your farm** (opening an away day without acting would have
  kept it away), and fixed each visit's stock when it starts (a level-up mid-visit changed it).
- **Tests**: `npm run check` (Farm economy 2,361; Garden 198: update 51's rows and literals, the visit's rule and the
  merchant's crop the model's, the words, every cell and the atlas's 7 slots); the SQL test with 38 to 51 (523: long grass's row, acorns by kind, the merchant's days (opening, once a day, a long gap, an away day opened and
  closed), 2 of every 3, its crop over 30 visits × 3 levels, a visit's stock fixed through a level-up, giants (the sure
  74th per kind, both sides of the boundary, the roll always), acorns and the ledger, the keepsake once, giant goods at
  2 ×, both grasses fed, fast fertiliser refused on grass, buying (once for a resent request, one held, not in stock,
  away, without acorns), signed-in players only, a friend's view without merchant, acorns or counts, no paddock no
  merchant, a trick that goes through after 51: up to now only 47's tests reached a trick's end); steps98 (29); steps84 and 85 (the Merchant tab and the acorns on a phone); the farm's pages 83 to 98
  (2 at once: 15 of 16; steps83's Build hint missed once under the load and passed alone, 167 of 167; earlier, steps95's
  measured draws once came out at 5 and 35 on the re-run: an older timing weakness, not 5b1's).
- **The stage review**: no Blockers, 3 Majors, 10 Minors and some nits, all taken in: the next visit's rare seed when a
  visit starts after midnight (the server and the pretend server: what the window said it brings is what it brought);
  the bale cap checked for every rhythm, not once a day's alone; the PRD and the tasks brought in line with what was built
  (the merchant's open days in place of played days, the names, the defaults); the paddock's buy counting the merchant's
  first day; the page reloading after a refused buy; "Here today." on a visit's last day; one calm card naming the
  giants; fast fertiliser refused on grass before asking; more model and SQL checks; the pretend server undoing a refused
  buy; the buy button's spoken name ("Buy 1 rare X seed").

## Result: stage 5b2

**Built (24 December 2026)**: T5b2.1 to T5b2.8 (the product owner's try, T5b2.9, with update 52 run after 51).

- **What it does**: **six decorations for the paddock**, looks only, each opening at an animal's level and bought once
  from the travelling merchant for acorns and eggs or duck eggs (ordinary ones: a giant good is never taken): a flower
  box on the front rail (level 15: 60 acorns and 12 eggs), a water tub for the ducks (17: 75 and 12 duck eggs), a bench
  (20: 90 and 18 eggs), bunting along the front fence (24: 105 and 18 duck eggs), a scarecrow (28: 120 and 24 eggs) and a
  weathervane on the shelter's ridge (32: 150 and 24 duck eggs). **The merchant's turn**: each visit brings one you
  haven't got, open to your level, the first after the last visit's, fixed when the visit starts with the next visit's
  (a level-up mid-visit changes neither), so each comes back within as many visits as you have left to get (said so in
  the Merchant tab). **In 3D** the room's model and the decorations you have are merged into one shape with one material
  (the room's picture gained their colours): the ranch's peak is still 14 draw calls with all six, the full room, six
  kinds and ten bubbles (588 triangles more); the room and decorations now drawn at the paddock's own origin and scale;
  the ones on the ground (the tub, bench and scarecrow) are kept out of by the animals. **In the window**: each one had
  laid over the Ranch view's picture (rendered from the same camera; no hut hides any of them: checked as the pictures
  are made) and listed ("Decorations: a flower box and a bench."); its card in the Merchant tab with its own picture,
  its price, what you have, Buy asked first; friends see them.
- **The numbers** (2,398 checks): every player has all six within the year (the last about day 135 to 175); saving for
  them first, the merchant's rare seeds fall from about 23 a year to about 17; each decoration 1 to 4 weeks of a daily
  player's acorns; the turn checked over 400 random runs of level-ups and buys.
- **Changed from the plan**: the goods are eggs and duck eggs for all six, not each animal's own: the task review found
  the model's ranches never keep sheep or pigs, so wool or truffles would shut a decoration away. The flower box moved
  4 cm out over the rail: the spots' check found an alpaca's head could just reach it; the ones on the fence or above
  are checked against each animal's reach and height rather than one height. The merchant's decoration comes in fields
  of its own (the stage review: a page from before 5b2 on the same database).
- **Tests**: `npm run check` (Farm economy 2,398; Garden 208: the turn grow.js's and the model's, the words, update 52's
  rows in it and setup.sql, every decoration's built box clear for every room step (inside the paddock; off the huts,
  trough, rests, gate and each other; the ground ones kept out of with the rests still reached; the rest beyond every
  animal's reach), at most 250 triangles each, never in Build's tray); the SQL test with 38 to 52 both ways (541 each:
  the rows, the turn the same in SQL, grow.js and the model over 60 random cases, a visit's decoration and next fixed
  through a level-up and past midnight, a farm mid-visit given its own when 52 runs, buying once for a resent request,
  refused without acorns or eggs with nothing taken and giant eggs never, a friend's view, grants); steps99 (24); the
  farm's pages 83 to 99 (2 at once: 15 of 17: steps97's room check read the hay's old signature (now the merged room's
  own state), steps83 missed one check under the load and passed alone (167 of 167), steps96's measure read 13 draws
  under the load and 9 alone; after the review's fixes steps84, 85 and 96 to 99 again, one at a time: all pass).
- **The stage review**: no Blockers, 1 Major, 9 Minors, 3 Nits. Taken in: the decoration in fields of its own in the
  merchant's answer (`deco`, `deco_next`), never in its stock and next lists: the live site's 5b1 page reads every item
  there as a rare seed and would have broken once 52 ran on the shared database (M1); the hay drawn at the paddock's own
  origin and scale too (m1); an animal heading into a keep-out that has just come (a decoration bought, the models'
  boxes loaded) chooses again, and may walk out of one it stands in (m2); "You have the bench already." reached (checked
  before the stock) (m3); the contract's reach rule written as built (m4); the pretend server gives a farm mid-visit its
  decoration, as 52 does (m5); the decoration's card on a phone checked (steps84, 85) (m6); the card always says what
  you have of each (m7); the old merged shapes let go only after a drawing without them (m8). Left as they are: friends'
  decorations in their island's 3D aren't checked in a browser test (the same drawing as your own: the shown farm's
  ranch) (m6); each decoration's file carries the room's picture again, about 75 KB each, as the rooms' do (m9). Nits:
  the list's order checked exactly; the Merchant tab's header; the model check's words.

## Result: stage M

**Built (24 December 2026)**: TM.1 to TM.7 (the product owner's try, TM.8: stage M's page on main first, then update 53).

- **What it does**: **the travelling merchant by the clock**: it comes when you get the paddock; each visit lasts two
  days; the next comes 12 to 72 hours after it goes (from a hash of the farm and the visit: the same however often it's
  worked out; never shown); a visit that came and went while you were away is passed over; each visit's stock fixed when
  it's first looked at, by the visits you've seen (so what "its next visit brings" says is what your next visit brings);
  a buy honoured for 10 minutes after it goes; the Merchant tab's words "Here now. Each visit lasts two days." / "Away for
  now: it comes back at a random time, usually within about 3 days, never straight after a visit. Everything it sells
  comes round again."; the Shop drawn again when it comes or goes while it's open (the window's minute). **The testers'
  panel**: the Testing place right after the Crop book, only for the accounts named test1 and owner when update 53 first
  runs (by id, never by name again): set your level, give yourself farm gold, gems, acorns or any item or decoration,
  bring the merchant or send it away, move your farm's time on (an hour, 6 hours, a day, or until every crop is ripe:
  its own times moved back together, friends' picks and tricks with their crops); testers' farms can't change gold into
  Sunrise coins (their main task 11 counted done).
- **The numbers** (2,415 checks): the merchant comes about 85 to 95 times a year; a daily player sees every visit, a
  player who comes once a day at any hour too, every third day about 70, weekends about 42; rare seeds 13 to 19 a year
  (9 for the any-hour player, who earns fewer acorns), every decoration by day 130 to 210.
- **Changed from the plan**: the window's existing minute's re-read serves for "read the farm again when it goes" (one
  timer, as the task review asked: no second one); the any-hour player is the merchant's check alone (with the farm's
  other numbers it found fast fertiliser and bales worth more to it than the checks allow: those belong to their own
  stages); the parameter is `tool`, not `what` (a column's name).
- **Tests**: `npm run check` (Farm economy 2,415; Garden 214: the clock's rule and words against the model, update 53's
  literals and setup.sql, the Testing place); the SQL test with 38 to 53 both ways (571; 541 with every older check against
  53's functions, 51's and 52's day checks left to their own updates): a visit two days, the gap from the hash 12 to 72,
  a long absence, the stock by visits seen, the next shown the next brought, 5 minutes' grace and 15 refused, an older
  page's `day`; the testers by id, the tables internal, a player refused, each tool, a picked crop still picked after
  time moves, the exchange refused to a tester, a deleted test1's name taken again never a tester; steps100 (15);
  steps98 (31: the clock's words), steps84 (38: a tester on a phone, in the Dashboard's window), steps85, steps99; the
  farm's pages 83 to 100 one at a time: 18 of 18 (and steps98 and 100 again after the review's fixes).
- **The stage review** (after the product owner's "push it and I'll run 53"): no Blockers, 1 Major, 3 Minors, 9 Nits.
  Taken in: the 10 minutes' grace kept when the farm's read again in them (the window's minute had moved the clock on:
  M1; update 53 changed, run again); "until every crop is ripe" with every crop ripe moving nothing (m1); every time
  "move time on" shifts checked (m3); `merchantHere` by the answer's `here` and `until` (n1); the ledger's words (n2);
  a fresh project's testers in SETUP-ONLINE (n3); the doubled word (n4); the model's next rare seed chosen when a visit's
  seen, as the SQL's (n5); main task 11 in the pretend server too (n6); the Shop drawn again only on its Merchant tab
  (n7); the Merchant tab's header (n8); numbers written as 5,000 (n9). **Accepted, for the product owner**: friends may
  still pick a tester's crops (m2): what they sell turns into Sunrise coins only within each friend's own exchange room,
  as any farm's crops do; say if testers' farms should refuse picks.

## Result: stage 5b3a

**Built (24 December 2026)**: T5b3a.1 to T5b3a.10 (the product owner's try, T5b3a.11, with update 55 run after 54).

- **What it does**: **things earned by play** in World's core (decision 0012, CORE_EARNED_THINGS_PRD.md): a registry entry
  marked `earned`/`from` is locked in Build until the server's `earned` says you have it (read on its own: never touching
  the coins or the Shop); in the tray a locked one is last, with a padlock and "To get" (its spoken name "Straw beehive,
  locked: from the travelling merchant on your farm"), "Hide things to get" leaves them out, a tap opens your own farm at
  the Merchant tab (before the paddock: "The travelling merchant comes once you have the paddock (level 15)."), focus back
  on the tile after; nothing locked can be picked or put down. **The merchant's wares**: six farm things for Build (a
  straw beehive (0.9 m), a farm sign (1.5), a hay cart (1.7 long), a dovecote (2.2), a stone well (2.1), a garden wind pump
  (3.0); 422 to 1,264 triangles, 3 or 4 materials shared with the paddock's, collision built in), one a visit in turn by
  stage M's clock, bought once for acorns and eggs or duck eggs (100 to 200 acorns, 15 to 25 eggs, from levels 16 to 34),
  the whole turn shown and one asked for next once a visit; bought: in Build at once (the core told), placed as often as
  you like; testers can give themselves one.
- **The numbers** (2,451 checks): every player has all six within the year (the last around day 250 to 300), with every
  decoration; saving for them the merchant's rare seeds come about 4 to 9 a year (a buyer who takes rare seeds first: 14
  to 22, no wares); within 4c's 2% and every other check.
- **Tests**: `npm run check` (World core 98: `owns` before and after the marks, a failing list, the registry's marks;
  Farm economy 2,451; Garden 221: the wares' rows and turn, the words, the registry both ways, each model's size and
  budget); the SQL test with 38 to 55 both ways (592; 562): `earned` yours only and written only through `earn_item`
  (twice safe, a source off its list refused), the turn the same as `grow.js`'s, a ware fixed when seen, asked for (not
  this visit's, once a visit), bought (without eggs refused, once for a resent request, in `earned`), a tester's give out of
  the turn; steps101 (23); steps61, 62 and the farm's pages 83 to 101 one at a time (20 of 22: steps99 counted the Merchant
  tab's lists, now one more (fixed); steps69's rose arch check fails as it did before this stage, an older problem left for
  its own task); after the review's fixes steps61, 99 and 101 again: all pass.
- **The stage review**: no Blockers, 2 Majors, 8 Minors, 6 Nits. Taken in: the earned marks read at once (beside the
  coins' calls), Build waiting only for them, so nothing earned shows or goes down free while the list loads (M1); a
  "Hide things to get" button beside the groups (M2); focus back on the tile after a buy (m3); the tapped thing's own words
  in the farm (m4); the chip's words 13 px (m5); a padlock on a locked hotbar slot (m6); "asked this visit" never stale at a
  visit's change (m7); the hay cart's handles collide (m8); the SQL checks for asking in a visit not looked at yet, the
  54 guard, the mid-visit fill and anon (m9); steps101's button and the tap's words (m10). Nits: the materials' wording; the
  fill only for farms it's with now; the events' and the architecture's words. Noted: the dovecote at 422 triangles (under
  a prop's 500: a small thing); the model doesn't play asking; a map's opening says `owned:changed` twice (the core's and
  the coins'); steps101 doesn't put a thing down on a phone (steps61's Build covers placing).

## Result: stage 5b3b

**Built (24 December 2026)**: T5b3b.1 to T5b3b.8 (the product owner's try, T5b3b.9, with update 56 run after 55).

- **What it does**: six **rare looks** join the merchant's wares, in its turn after the six farm things: a speckled hen
  (level 16), a blue duck (18), a black sheep (22), a ginger cow (26), a spotted pig (30), a chocolate alpaca (34). Each is
  bought once for its acorns (100 to 200) and its kind's own farm-gold price (never cheaper than an ordinary one), no
  goods: a young animal of that kind with its own colouring (the paddock if there's room, else the meadow; named as a
  bought one), the same goods at the same pace, beyond the ranch's 30 animals (36 at most). Asked for next like a thing;
  bought again: "You have the speckled hen already."; a tester can give one (twice: one); friends see it. In the window:
  the Merchant tab's card (its picture, "a rare chicken: its own colouring, the same goods as any chicken · beyond your
  30 animals · once", asked first saying where it goes, then "Daisy the speckled hen is yours, in the paddock: grown in 3
  days."), the turn ("Speckled hen (a rare chicken)"), the Ranch view's card ("Speckled hen · rare", its own picture).
  5b3a's page (on main) shows only things.
- **The pictures and 3D**: each animal's picture is two halves (256 × 512, `tools/blender/animal_pics.py`): its own
  colouring below, its rare look's above, a gutter between, its UVs in the lower half; no file more (the farm sheet's
  look cells are rendered by moving the UVs). The ordinary cells checked the same as before by the sprite script (their
  shape exact, their colours within 1 to 2%). In 3D a look is an instanced `look` on its kind's layer (its own geometry
  sharing the model's buffers, a clone of its material keeping the engine's own changes): no draw call more (14 with a
  look of each kind). Each animal's file about 50 KB more (its picture's second half).
- **The numbers** (2,458 checks): a daily player has 5 or 6 looks and 5 or 6 things in the year (each way of playing 3 to
  6 looks); the ranch's windows, the rare seeds and every other check as before.
- **Fixed on the way**: the Merchant tab's turn said every ware "Comes round within N visits" (it read a field the turn's
  entries haven't): now "Here now" and "Its next visit brings it" where they are (5b3a's).
- **Tests**: `npm run check` (World core 99; Farm economy 2,458; Garden 229: the looks' rows, turn, words and pictures,
  update 55's and 56's rows in their files and setup.sql); the SQL test with 38 to 56 both ways (617; 587): the turn with
  the looks the same as `grow.js`'s, a look bought (its acorns and the kind's gold, no goods, once for a resent request, a
  young animal of its kind in the meadow with 30 there), outside the 30 (31 refused, the 30th bought with a look), its own
  refusal words, asked for, given twice by a tester (one), never without the paddock, one of each a farm, a friend's view,
  update 56's guard run without 55, a farm mid-visit given a look; steps102 (34, on a phone's size: the Merchant tab, the
  turn's words, the buy, the cards, a friend's ginger cow, 36 cards inside the window with 44 px buttons, 3D: each kind's
  layer with its looks, a black sheep 8 to a sheep's 120 from above, 14 draw calls); steps61, 62 and the farm's pages 83 to
  102 one at a time (22 of 23: steps69's rose arch fails as before, an older problem); after the review's fixes steps101
  and 102 again (pass; steps96 twice, each time one different chance miss: a tap's timing, then a giant egg's words).
  Noted: the SQL test's "28 days on: gone" (update 44's gems gift) fails late in the evening, Sydney time, at the last
  commit too (its shifted clock past the farm's midnight): an older problem, left for its own task.
- **The stage review**: no Blockers, no Majors, 4 Minors, 5 Nits, all taken in: update 55's and 56's rows checked in
  their files and setup.sql (m1); `grow.js`'s cap and words used by the pretend server, a helper the game never used gone
  (m2); a friend's look checked in steps102 (m3); the look material keeping the engine's list of its changes (m4); the SQL
  test running 56's guard without 55 and failing when there's no farm without the paddock (n5); the model's seeds rule in
  one place (n6); `look` written only by the server, said (n7); the ranch settled once in the buy (n8); the board and this
  Result after the run (n9).

## Result: stage 5c1

**Built (24 December 2026)**: T5c1.1 to T5c1.6 (the product owner's try, T5c1.7: this page on main first, then update 57).

- **What it does**: friends on the ranch, between real friends (friends a day, both played). On a friend's Ranch view
  **Brush** each grown animal in their paddock, once a day each (the product owner's), one waiting at a time: the **next
  good it makes** after the brush (worked out by the settle, so collecting often or rarely gives the same) is rolled at
  **1 in 25** for giant when it's collected (1 in 50 without; the count of 74 as before), said plainly on the owner's card
  ("Brushed by Alex: the next egg it makes has a 1 in 25 chance of coming out giant", then "1 egg with a 1 in 25 chance,
  ready to collect") and in "How luck works" (the average the friendless one). **Feed 5** and **Feed all** put your own
  grass in their trough (all asked first, with your own trough's time). The helper gets helping XP (0.25 a brush, 0.1 a
  grass) and a share made new, never taken from the owner: one of a kind's goods every 20 brushes of it, a thank-you egg
  every 10 grass (counters that never expire). A visitor never learns who brushed; the owner does ("A friend" when
  they've blocked them). The owner's log groups a friend's brushes on one line and their grass, as help, with Thank you.
- **The numbers** (2,506 checks): a share every 10 brushes gave a helper with 20 friends 1.24 × once a day's gold, so
  every 20 (valued at the open kinds' average): within 1.15 × and level 20 at least 0.75 × once a day's time; every good
  brushed (the worst case): giant goods 4.0 to 4.4% of the goods' gold (2.5 to 2.7% without: the cap 8%), acorns about
  1.6 ×, the merchant's rare seeds 5 to 15 a year (at most 26), rare fruit within 2%; two friends swapping all their
  grass: within 1.15 ×; 10 grass in your own paddock always worth more than the thank-you egg, every kind.
- **Tests**: `npm run check` (Farm economy 2,507; Garden 235: the brush rule at random cut points, the words, update
  57's numbers the model's); the SQL test with 38 to 57 both ways (646; 616): who can (half-a-day friends, strangers,
  restricted, a young or meadow animal, no paddock), once a day, one waiting, as many a day as the paddock holds, a collect
  never using a brush, 1 in 25 for the good made after one, the shares and eggs, Feed (grass first, never more than you
  have), nothing taken from the owner, a visitor never told who, "A friend" when blocked, Thank you, the settle with brushes
  exactly `grow.js`'s, 57's guard run without 56; steps103 (26, on a phone's size); steps61, 62 and the farm's pages 83 to
  103 one at a time (20 of 24: steps69's rose arch as before; steps98's 5b1 words now with update 57 off (fixed);
  steps102's colour check too strict late at night, World's own darker sky (fixed); steps83 once 7 draws over the phone's
  budget, then within it again); after the fixes steps83, 98, 101, 102 and 103 again: all pass.
- **The stage review**: no Blockers, no Majors, 6 Minors, 6 Nits, all taken in: as many brushes a day from one friend on
  a farm as its paddock holds (swapping from the meadow never brushes more) (m1); "Brushed by a friend" (m2); the SQL
  checks that could never fail made real (a collect with eggs laid before the brush; the owner's gold) (m3, m4); the
  swapping pair against once a day with its ranch, its level 20 checked (m5); a friend's farm read again never older than
  a brush's or a feed's answer (m6). Nits: the view's `sig` with your grass on a friend's view; update 57's numbers tied
  to the model; the PRD's words on `farm_brushes`; Feed all with your own trough empty; two animals of one name both
  named in the log; steps103 checking a visitor never sees who.

## Result: stage 5c2

**Built (25 December 2026)**: T5c2.1 to T5c2.6 (the product owner's try, T5c2.7: this page on main first, then update 58).

- **What it does**: weeds and bugs that reward both, between real friends. Putting one on a friend's sprouted crop (in
  its first half) gives you a little XP (0.5% of the crop's) and farm gold (30% of a trick's price at the lower of the two
  levels, kept when it's put down); pulling one off your own crop, in time or late, gives you XP (5% of the crop's) and
  farm gold (10% of the crop's worth, at most 30% of that price); a friend pulling it for you gets a tenth of that (never
  their own). Not pulled within a quarter of the crop's growing time, it slows that crop to half speed till it's pulled or
  its time is up (a crop slowed at most three quarters of its time); nothing is lost at harvest for a trick any more. The
  plot says it ("A weed from Alex: pulling it by 4:30 pm keeps this crop growing at full speed…", "…is slowing this crop to
  half speed: pull it to stop that…"), the tool says your thanks and their time, the tend and the help say the reward.
- **The numbers** (2,536 checks): two friends trading tricks, a main fed by 4 alts, a trickster with 20 friends and two
  friends trading on short crops all within the helpers' 1.15 × and level 20 and 40 at least 0.75 × its time; a pair
  always loses gold trading tricks; the sender's XP share 0.5% and a helper's a tenth (1% and a third broke the 0.75 ×
  and 1.15 ×); every way of playing with 5 friends tricking at every chance printed (a once-a-day player about 0.3 × its
  income, an every-hour player about 1.1 ×: the product owner's "if you play less time your progress is less").
- **Tests**: `npm run check` (Farm economy 2,536; Garden 246: the sum and its inverse at random times, the words, update
  58's numbers the model's); the SQL test with 38 to 58 both ways (675; 645): the sender's reward and the kept price, a
  trick's index after natural problems, the owner's plot words, a visitor never told who, in time, held at half speed,
  pulled late, the hold stopping, the SQL sum and ripe time exactly `grow.js`'s at random times, a helper's tenth (never
  their own), the friends list never for your own trick, "A friend" when blocked, a trick past its time gone, no loss at
  harvest, a trick from before 58 (no hold, no reward), the testers' time and grow, never makes gold, 58's guard, tricks
  only once sprouted; steps104 (19); steps61, 62 and the farm's pages 83 to 104 one at a time (24 of 25: steps69's rose
  arch as before); after the review's fixes steps84, 86 (its potato sprouted now), 92, 94 (pinned before 58), 95 and 104
  again: all pass.
- **The stage review**: 1 Blocker, 1 Major, 4 Minors and Nits, taken in: tricks only once a crop has sprouted (B1); your
  own trick never "needs help" (the friends list's `farm_needs_help_for`, a copy of `farm_friends`, the page) (M2); a crop
  with no trick skips the holds' query (m3); the helper's gold in its answer, a level-up from a trick's XP, the help's
  XP said once (m5); the tests made real (m6); "a friend" when blocked, "slowing" only while it holds, the device's clock
  and locale, the copies' sources (nits). Noted, accepted: a bag bought before level 11 and used after level 40 can make a
  pair a little gold (about 14% of its price: tiny beside that level's income); fertiliser's "sooner" in growing time
  under a hold.

## Result: stage A

**Built (25 December 2026)**: TA.1a to TA.7 (the product owner's try, TA.8: this page on main first, then update 58 if
not yet, then update 59).

- **What it does**: the farm window's Testing place is now **Admin** (the Admin panel). For Sunrise's admin (the account
  named owner, `sunrise_admins`) a row at its top: **Me** | **Username: [box]** | **Everyone**, three radios drawn as
  boxes, the chosen one outlined green with its dot, Me first, typing a name choosing Username (checked a moment after:
  "For pia (Pia)."), the choice kept while the window is open. For a player or everyone only what adds: give (money at
  most 100,000, a thing at most 1,000; never weeds or bugs for tricks), level up (each level's gold and gems, never
  down) and the merchant here, each asked first ("Give 2,000 farm gold to pia (Pia)?"), each one gift that each farm
  opens on its own next opening (30 days; an everyone gift for accounts made before it), with a card "A gift from
  Sunrise: 2,000 farm gold." (none for a gift that gave nothing), money in the history as "A gift from Sunrise". Grow,
  time, sending the merchant away and lowering a level stay for your own farm. A **big message** (300 letters, 8 line
  breaks) to yourself, a player or everyone (5 a day): a big window "A message from Sunrise", the words, "Sunrise never
  asks for your password.", Close; shown once (every close counts as read, on any device), when the player is free
  (never over another window, a call, a game, the tour), within 7 days, asked again just before showing (a taken-back
  one never shows). "What you've sent" (the last 20) with Take back. Every use of the panel in `admin_log` (a year).
  test1 keeps Me only.
- **Found on the way**: the product owner's farm wouldn't open after update 58 ("column t.kind does not exist"): the
  database's `farm_tricked` came from an early copy of update 40, before its `kind` column. `fix-58a-farm-tricked-kind.sql`
  added it and listed nothing else missing (run 25 December 2026); update 58 now carries the same lines. The farm window
  now says the server's own words when something inside it is missing, "not ready" only when its own function isn't there.
- **Tests**: `npm run check` (Farm economy 2,536; Garden 253: the row's words, the limits update 59's, `sunrise_gifts`
  never `gifts`); the SQL test with 38 to 59 both ways (750; 720): admins only, test1 and players refused, an older
  page's `arg.to`, a gift row a send, a retry once, opened once by the right farms (a player, everyone, a farm made later,
  never an account made after), every kind (gold, gems, acorns, items, seeds, a Build thing as `farm_gift`, a decoration,
  a rare animal, the merchant, level up paying each level, never down), waiting for a paddock and for room, 30 days, Take
  back, the caps, task 11 the caller's only, the record, big messages read by the right people only, once, 7 days, the
  words' rules (spaces of every kind, line separators, controls out, an emoji's joiner kept), 5 a day, row-level security,
  59's guard; steps105 (32), steps84 (the admin's panel on a phone), steps100, steps87; the farm's pages 83 to 105 with
  steps26, 49, 59, 61, 62 and two17: all pass one at a time but steps69's rose arch (as before) and `steps`' first check
  (the test page couldn't load supabase-js from the internet: its "Couldn't load" words).
- **The stage review** (1 Blocker, 2 Major, 4 Minor, 9 Nits), all taken in: `?v=` moved (B1); a queued big message asked
  again before showing (M1); no dark outline on the cream window (M2); gift cards kept till shown, after the window's
  minute reading too (m1); a busy database leaves a gift waiting (m2); the "1 of 3" reset at sign-out (m3); a failed name
  check tried again (m4); no card for a gift that gave nothing, "1 gem", "1 rare potato seed", "Give pia (Pia) a flower
  box?", the card hidden on a friend's farm and focus after Close, the words' rules, the live channel's own id, the setup
  snippet's exchange total, the plan's table names. Noted: every column of `big_messages` readable by its readers
  (profiles are public anyway).

## Result: stage P

**Built (25 December 2026)**: TP.1 to TP.7 (the product owner's try, TP.8: this page on main first, then update 60,
after 59).

- **What it does**: a real friend picks from every ripe crop: rare crops (their rare fruit), precious crops, giants in
  the big bed (their own fruit), special plants, grass (with a paddock: else passed by, said) and guard berries, by stage
  3b's rules (a tenth, at most 3 friends, the owner keeps 70%); Pick all takes the big bed too. A giant's harvest is its
  own fruit ("A giant pumpkin! 253 giant pumpkins", at a pumpkin's price; its base's picture with the gold ring). Crops
  growing when 60 runs keep the old rule till harvested. **Guard berries**: a bush from level 8 (the Shop's Seeds, 4,800
  farm gold), 3 crops of 20 berries (its own model: a low dark dome with pearl-white berries), never sold, never lucky,
  no fast fertiliser; the Guard tool (shown with berries) puts them on one crop: "how many hours?" with − and +, each an
  hour from ripe (from now on a ripe crop), still held for the next; the owner's plot says for how long or till when; a
  friend sees only "Guarded: no picking.". Weeds and bugs as before (on guard berries too).
- **The numbers** (2,558 checks): a once-a-day player with 5 friends picking at every chance keeps 0.69 × what nobody
  picking gives (0.70 × before: the extra kinds cost a little); one guard berry bush 0.78 ×, two 0.84 × (the best), three
  0.80 ×, four 0.73 ×: worth growing, never better than nobody picking. Picked the most, a giant still sells for at least
  2 × its seed and the big bed pays back in about 92 days (52 unpicked; the bar 100 days, set after the model's 92). **For
  the product owner**: with grass picked too, a grower with friends picking gets less grass, so buying bales now gives
  more acorns than growing for them (about 1.3 to 1.9 × a picked grower's; the old bar 1.2 ×): bales still always cost
  more gold than they give, and guard berries can guard grass; the check now compares bales with a grower nobody picks.
- **Tests**: `npm run check` (Farm economy 2,558; Garden 265: the guard's sums and words, GUARD the model's, update 60's
  row and resets); the SQL test with 38 to 60 both ways (781; 747): the old rule kept for crops growing when 60 ran (once
  only), every kind picked and what it gave (rare fruit, the precious crop's, the special plant's, grass, guard berries,
  giant pumpkins), grass and the paddock, a fourth friend refused, 25 plots with the giant, the guard on a growing and a
  ripe crop, topped up, its end grow.js's, a friend never told it, the refusals spending nothing, the four resets, guard
  berries bought, dug (seed back), cropped 3 times (60), never lucky or fast, never sold alone, passed by in a sale, a
  weed on them, giant pumpkins sold at 2,600, 60's guard; steps106 (21); the farm's pages 83 to 106 (all pass; steps86,
  92, 93 and 95 pinned to before 60), steps61 and 62 (alone), steps69 (its rose arch, as before).
- **The stage review** (0 Blockers, 2 Major, 7 Minor, 8 Nits): the Shop's precious and special plant words after 60 (M1);
  the bales check's shift said here for the product owner (M2); grass passed by said in Pick all (m1); the big bed view's
  Pick and guard words (m2); focus after Guard (m3); "an hour" (m4); the giant in the 25-plot pick checked (m5); the task
  text (m6); the model's words (m7); a giant pick's picture, the dig words, the Guard card gone with the tool (nits).
  Noted: a dog on a giant and a guard over a trick's hold not tested apart (their sums are the tested ones).

**After the build (25 December 2026), the product owner**: seeing that berries never go bad, so a player could fill
their plots with bushes for a few days and guard every crop for weeks: "One bush at a time"; then "move the guard
berries to the rare seed place, make it that you only can buy one guard berry seed a day, also make it that when
harvest you get 4 guard berries". So: guard berry seeds in the Shop's **Rare** tab (no longer Seeds), **one seed a day**
(today's by the ledger, the farm's day), **4 berries a crop** (12 a seed); then "no limit to how much guard berries you
can place on your garden bed": as many bushes as seeds (one bush at a time dropped: the seed a day limits them). The model: one bush now guards about a crop a day; for a once-a-day player with 5
friends picking at every chance it costs a little overall (0.67 × against 0.69 × with none: the plot's crop is worth
more than ordinary crops' saved picks), so guard berries are for the giants and precious crops. Update 60 changed before
it was run (the SQL test 784 and 750; Farm economy 2,551; steps106 23).

## Result: stage 5c3

**Built (25 December 2026)**: T5c3.1 to T5c3.7 (the product owner's try, T5c3.8: this page on main first, then update 61,
after 59 and 60).

- **What it does**: mosquitoes that reward both, between real friends, as weeds and bugs do. On a real friend's Ranch
  view, a grown paddock animal's card has **Put mosquitoes (3)** (your count; the Shop's Tricks part sells them, priced
  as a weed): you get a little XP and farm gold (a chicken's 0.02 XP and 144 farm gold at level 30), and "Alex has till
  4:30 pm to wave them off before Clover slows down.". The owner's card says who sent them, with a little cloud picture:
  waved off within a quarter of the animal's goods time (a chicken's 15 minutes, a pig's 2 hours) it never slows; after
  that it eats and makes goods at **half pace** till it's waved off or its time is up ("Sam's mosquitoes are slowing Bess
  to half pace: wave them off to stop that (you still get XP and farm gold)."). Waving them off, in time or late, gives
  the owner XP and farm gold (a chicken's 0.21 XP and 75 farm gold, a pig's 2.16 XP and 144); a friend can wave them off
  for you as help (a tenth; never their own; you then get none). One cloud an animal between its collects, never two at
  once. In 3D a small cloud floats beside the goods' bubble; on your own farm a tap waves them off first. The log's line
  with Block and Report. The animal never looks sad.
- **The numbers** (2,569 checks; each kind's own XP: a chicken 4.2, a duck 5.6, a sheep 12.6, a cow 16.8, an alpaca
  32.4, a pig 43.2): with 5 friends clouding every animal at every chance, just after each collect, a once-a-day player's
  goods are unchanged (1.00 ×: every cloud's time is up before the next collect, and its animals sit full anyway), twice
  a day 0.92 × (all its gold 0.98 ×), every hour 0.86 × (all its gold 0.99 ×: the rewards nearly make it up). The
  owner's and sender's rewards are always under a mosquito's price at either level, so two friends trading clouds always
  lose gold (once a day: 4.6 million spent, 1.4 million back), and every way stays within the helpers' 1.15 × gold and
  level 20 and 40 at no less than 0.75 × the time.
- **Found in the stage review, for every trick**: a trick bought cheap at a low level and sent later at a high one could
  bring back more than it cost (a mosquito bought at level 14 for 300 and sent between two level-100 farms: 504 back).
  Now each bag keeps the lowest price paid a unit (`farm_items.paid`, set when you buy), and a trick's rewards are never
  more than it: mosquitoes, and weeds and bugs too (update 61 copies 60's `farm_trick`). Tricks given or bought before 61
  have no price kept: as before.
- **Tests**: `npm run check` (Farm economy 2,577: the model now counts tricks' and clouds' gold in the exploits' 1.15 ×
  (5c2's still within: a main fed by 4 alts 1.12 ×, two friends trading tricks 1.08 ×); a trickster clouding 20 friends'
  animals 0.87 × once a day, a sender and a helper together 1.00 ×; Garden 269: MOSQUITO the model's, the settle with
  clouds at 200 random cut points, a chicken's half-pace sums, update 61's rows, the bubble sheet's cloud slot); the SQL
  test with 38 to 61 both ways (820; 786): the settle with clouds exactly grow.js's for 50 random states and cut points,
  buying, who can send (friends half a day, no bag, a young or meadow animal, one on now, one between collects: each
  refused, nothing spent), a retry once, who sees who sent it, in time, held at half pace and waved off late, gone past
  its time, a friend's wave (a tenth, never their own, Thank you), the meadow, Block ("A friend"; a blocked friend can't
  send or wave), a cloud sent 5 hours after the last settle, the price paid kept (mosquitoes and a weed), the time tool,
  61's guard; steps107 (25: before 61, sending, the phone's sizes, in time, late with the cloud's picture, the log's line
  with Block and Report, a friend's wave, one between collects, the Shop, the cloud drawn in 3D and a tap waving it off);
  the farm's pages 83 to 107, steps61 and 62: all pass (steps69's rose arch as before); after the review's fixes
  steps84, 94, 96 to 98 and 102 to 104 again: all pass.
- **The stage review** (0 Blockers, 3 Major, 4 Minor, 2 Nits), all taken in: "played tricks on your crops" kept unless
  mosquitoes are among them (M1); the model's 1.15 × checks counting tricks' and clouds' gold (M2); the trickster and
  the sender-and-helper plays (M3); the tests made real (the sender's XP, the rewards from the server's answers, Block,
  a late send, a friend's wave, Block and Report on the log's line, the cloud as drawn, the 3D tap) (m1); the price paid
  kept (m2); the docs (m3); the cloud's picture drawn in `farm_sprites.py`, said (m4); a gone cloud's columns kept till
  the next (its state "gone"), the 3D words' full stop (nits).

## Result: stage 5d

**Built (25 December 2026)**: T5d.1 to T5d.7 (the product owner's try, T5d.8: this page on main first, then update 62,
after 59 to 61).

- **What it does**: eight crops for levels 41 to 55, each its own model and picture, in the Shop from its level: rice
  (41), cotton (42), pineapple (43), avocado (44), eggplant (45), lavender (47), leeks (48, was 50) and asparagus (52,
  was 53). Two collections: Warm fields (rice, cotton, pineapple, avocado: 20 gems) and Market stall (eggplant,
  lavender, leeks, asparagus: a golden bean), shown only once the server has their crops. Rare seeds, the plant of the
  day's turn and the day's gift's seeds take them from their levels (rice is the day's gift's seed from 41).
- **The models** (`models/farm_crops_7.py`): each reference and its look-alikes in its script first; previews checked
  close up beside the look-alikes, then reworked (rice's leaves gathered in and its heads fuller; cotton made a bush of
  big puffs; the pineapple's rosette denser, its fruit bigger; the avocado's crown fuller and within 0.6 m, its fruit
  on the outside; the leeks taller; asparagus thicker); at a plot's picture size every pair told apart (rice and wheat,
  cotton and guard berries, leeks and spring onions, garlic and onions, asparagus and the sprout); in the game on the
  3D field beside the older crops, in proportion. 304 to 1,674 triangles, one material and one mesh each. Heights:
  rice 0.58, cotton 0.53, eggplant 0.47, lavender 0.46, pineapple 0.43, leeks 0.52, the avocado 0.68, asparagus 0.26.
- **The pictures**: 86 cells; the sheet first came out 570 bytes over its tested 400 KB, so its palette is 250
  colours, not 255 (397 KB; the old cells looked at side by side: no banding).
- **The numbers** (3,086 checks: `--check` now also runs the game as it ships, grades 1 to 4): a year of every way of
  playing is the same as before (nobody passes level 55 in a year: the once-a-day player reaches level 41 about day
  224); grade 4's prices are its grade's, so moving leeks and asparagus changed nothing else.
- **Tests**: `npm run check` (Farm economy 3,086; Garden 272: update 62's rows the model's and in setup.sql, every
  older sort unchanged (grade 4's 45 to 52), the collections' two copies equal and hidden by the rows (8, 9, 11),
  every crop's model, registry entry, file and own material, grade 4's one mesh and part each; the collision file 253
  models); the SQL test with 38 to 62 both ways (835; 801): till 62's section the rows without grade 4 (the week's
  rare seed, the plant of the day, the merchant's seeds by the server's own rows), then 62 adds 8 rows word for word
  and changes none, rice refused at 40 and sold at 41, leeks from 48 and asparagus from 52, the rare seed and the
  plant of the day the model's with grade 4, Market stall claimed once for its bean, 62's guard; steps83 (169: the
  field of 22 kinds with all 8 of grade 4: 33 more draw calls of its 35, 28k triangles), steps88 (46: rice among the
  next 4 at level 40, named at 41, sold), steps89 (30: the Crop book counts from the rows, the two collections, none
  before 62); the farm's pages 83 to 107, steps61 and 62: all pass (steps69's rose arch, as before); after the review's
  fix, steps89 and 92 again: pass. One look in the game: all 8 ripe on the 3D field beside the older crops, from above.
- **The stage review** (0 Blockers, 0 Major, 2 Minor, 3 Nits), all taken in: the pretend server's rare seed card from
  the server's crops (m1); grade 4's one mesh checked (m2); the plan's heights the built ones (cotton about 0.5 m,
  lavender 0.45, the avocado 0.7); steps83's words (Low: no shadows); Market stall's bean not in the simulated year,
  said (nits).

## Result: stage 6a1

**Built (25 December 2026)**: T6a1.1 to T6a1.9 (the product owner's try, T6a1.10: this page on main first, then
update 63, after 59 to 62).

- **What it does**: from level 10, the farm window's new place **Trips**: your farm's home island's pet (the cat, dog
  or bunny in Your look; with none, Trips says where to choose one) goes travelling. Choose how long (back in a couple
  of hours, overnight, once a day: boxes as the Admin panel's); the bag fills itself with snacks from what you hold
  most of (plain crops and ranch goods; never lucky, rare, giant, precious, grass or the guard's), each line with − and
  +; Go is asked first ("It takes 11 × Potato (used up), and it's back once a day."). While it's away no pet follows you
  anywhere in World, the others there see none, and Your look keeps it ("Away on a trip: back tomorrow about 7:00 am.
  Your pet stays the same till it's home."); the farm says "Away on a trip to Pebble Bay: back tomorrow about 7:00 am"
  (no countdown, no notification). It's home by itself at its back time; opening the farm shows a card ("Your cat's
  back from Pebble Bay! It brought 2 postcards."), with "See the album". A postcard for every 10 hours away in all (a
  long trip's first comes while it's still away: its own card); never a repeat till every open postcard is found, then
  spares (counted); a place's six found: 10 gems, once. The album: each place's six, found ones their picture with the
  pet that found it and its line, the rest "Not found yet". Two places so far: Pebble Bay and Snowcap Village (6a2
  adds the other six).
- **The pictures**: each place a Blender scene (`tools/blender/places/`), each of its six views rendered three times,
  once with each pet painted in (the pets re-made in Blender from the game's own numbers: `pet-shapes.js`, which the
  game's pet now builds from too); looked at close up and reworked (the shell, the lighthouse's framing, the huts' pet
  facing you, the sled's slope, the inn's fire and roofs, the mountains' pink); 36 postcards and the 3 pets' pictures,
  about 200 KB in all (each under 8 KB).
- **The numbers** (3,140 checks; trips their own run in the model, as special plants and mosquitoes are): once a day
  sends a "once a day" trip each visit (20 hours away a day), twice a day the same, every hour short trips by day and
  overnight (24 hours): within 1.2 ×; the snacks about 2.5% of a player's gold, never more than 5%; the gold and the
  level times within 3% of no trips; the gems only the places' (80 with all eight). With all eight places a once-a-day
  player's album is done about day 341; the longest wait for a new postcard is between places' levels (about 126 days
  before level 40): 6b's souvenirs are for those gaps. With 6a1's two places, a once-a-day player finds all 12 in about
  a week of trips from level 10, then spares till 6a2.
- **Tests**: `npm run check` (Farm economy 3,140; Garden 280: update 63's rows the model's and in setup.sql, `TRIP`
  the model's, the bag's rules and fill, the words with their day (World's the farm's), the pets for Blender every
  number pet-shapes.js's, every postcard's three pictures and each pet's; World core 99 with the new event); the SQL test
  with 38 to 63 both ways (861; 827): level 10, a pet (the first island's, only a cat, dog or bunny), the bag's items
  (plain crops and ranch goods; lucky, rare, giant, the guard's, seeds and grass refused, nothing spent), its worth,
  more than you hold refused, a retry once, away refused, the tables unreadable straight (no read policy), the mid-trip
  postcard, home only after its back time and once (another device: already home), no duplicate till all twelve,
  both sets' gems once, spares counted, sent again past its back time (home first), the testers' time tool and "home
  now", the album, 63's guard; steps108 (15: before 63, no pet, the lengths, the bag's − and +, Go asked first, away
  words with their day (the farm's clock pinned to 10 am), the mid-trip card, home, the album); steps67 (50: a trip
  already out found by the pets feature's own read, home by its own timer; away: no pet, Together's look without it,
  Your look kept (Randomize too), home at its back time); the farm's pages 83 to 108 with steps61, 62, 67 and 69, after the
  review's fixes: all pass but steps69's rose arch (as before). steps67's budget check had slipped over its line in some
  runs: the test had made a farm for its player (the farm's field then drawn on its island): it now pretends the trip's
  answer instead; three runs in a row clean. A race found on the way: a read begun before newer news could undo it (the
  pets feature now drops such a read).
- **The database updates by themselves** (the product owner: "manually update sqls ... not so good"): Supabase's GitHub
  link turned on (its Deploy to production, branch main); `supabase/migrations/` holds every update from 59 on, word for
  word (`tools/migrations.mjs`, a Node check); 59 to 62 went to main to try it (Supabase's check on the push passed); 63
  goes with this page.
- **The stage review** (1 Blocker, 3 Major, 7 Minor, 3 Nits), all taken in: Your look's new ask was called `open`, which
  the core calls on every map, so the look window opened by itself: now `openLook` (B1); Your look offered only on your
  home island (else where it is) (M1); the place shown while it's away (the product owner's "a note says where it's
  gone"), the postcards still hidden till found: the plan says so now (M2); focus back on the chosen length, each change
  said in the farm's words line, the tabs their own focus keys, − down to none keeps its line (M3); a failed welcome home
  reads the farm again once and waits a minute (m1); mid-trip postcards kept till the window says them (World's field
  reads too), a place's gems said (m2); every postcard due while it's away to the mailbox, said (m3); Go's words
  ("it's away about a day") (m4); the album's failure said once, with Try again (m5); the tests made real (the pets
  feature's own read, Randomize, World's words against the farm's, the pets' whole numbers, ranch goods and every
  refused kind, the found table unreadable, the clock pinned) (m6); the model's sets in order noted (m7); the tester's
  words, the fake's oldest island, whole hours (nits). Noted: the pet shows for a moment on the first map after a page
  loads, till its read answers; no two-window page (Together's look without the pet checked in steps67).

## Result: stage 6a2

**Built (25 December 2026)**: T6a2.1 to T6a2.5 (the product owner's try, T6a2.6: main gets this page; Supabase's
GitHub link runs 63, then 64, by itself).

- **What it does**: six more places for your pet's trips, each opening at its level, each six postcards with its own
  lines: Bluebell Valley (15: bluebells, a footbridge, a butterfly on the nose, the flowery hill, bees, stepping stones),
  Lantern Market (20, an evening place: lanterns over the square, a stall of sweet buns, a paper fish, the drum, lanterns
  on the river, a lantern its size), Mossy Bridge (25: the rope bridge, giant leaves, a waterfall, frogs on a log, a
  parrot, mushrooms), Windmill Hill (30: three windmills, tulip rows, a wooden cart, little clogs, a canal picnic, the
  sails close), Coral Cove (40: palms, a rock pool, a hammock, coconuts, a turtle, the orange sunset) and Starry Dunes
  (50, a night place: the stars, a dune, a glowing tent, a shooting star, the oasis, the moon). 48 postcards in all,
  each painted three times (once with each pet): 144 pictures, about 1 MB (each under 15 KB). The album shows a place
  above your level as one line ("Bluebell Valley: opens at level 15"), not six blank tiles (the task review's M2).
- **The pictures** (each close up before done): reworked the footbridge (a humped bridge with rails, not a raft), the
  butterfly (a small blue one in a V on the nose, not glasses or a lollipop), the lanterns (deep colours, glowing in
  every market view), the buns on the counter, the river's glare, the clogs, the windmill's close view, the palms
  (curving trunks, long fronds), the hammock and the night views' framing; the kit gained lamps, a fill light and stars
  for the evening and night places.
- **Tests**: `npm run check` (Garden 282: update 64's rows the model's, only added, in setup.sql after 63's; every
  postcard's three pictures, all within 1.2 MB; Supabase's six migrations); the SQL test with 38 to 64 both ways (866;
  832): 64's rows, eight places and 48 postcards, a level-14 trip never to Bluebell Valley, a level-15 one there with
  every postcard new from it, 64's guard; steps108 (the album at level 12: the two open places' tiles, the six others
  one line each) and steps67.
- **The stage review** (0 Blockers, 2 Major, 4 Minor, 2 Nits), all taken in: the page's version (already moved as the
  review read it) (M1); "Rolling down a big dune": its slope tilted the wrong way (its underside hid the sky): now
  rising away, its trail on it, and the same mistake found and mended in Bluebell Valley's flowery hill and Snowcap's
  sled hill (6a1) (M2); the rope bridge over a rocky stream, its ropes seen (m1); the tests count 48 and the album's 2
  open and 6 shut places, so a missing part fails (m2); Blender's cache folder for the places ignored (m3); PROJECT's
  6a1 line (update 63 runs by itself) (m4); the sizes said (each under 15 KB); the river over the paving's lines (nits).

## Result: stage 6b1

**Built (25 December 2026)**: T6b1.1 to T6b1.10 (no stop: 6b2 follows; main when the product owner says, then
Supabase's GitHub link runs 65 by itself).

- **What it does**: once a place's six postcards are all found, your pet brings that place's souvenirs: three keepsakes
  for a new shelf in the album (under each place's postcards), then its decoration for your island, unlocked in Build
  under Outdoors, Garden (decision 0012's `farm_trip`): Pebble Bay's little lighthouse, Snowcap Village's wooden sled,
  Bluebell Valley's wheelbarrow of bluebells, Lantern Market's lantern post, Mossy Bridge's mossy stone lantern, Windmill
  Hill's garden windmill, Coral Cove's beach hammock, Starry Dunes' brass telescope. The first right after the last
  postcards, then one every 14 finds with nothing new between (about a week of once-a-day trips), one place at a time;
  a souvenir always comes home with the pet ("It brought a snow globe and a postcard.", its picture on the card), never
  by mail. Build's locked decoration says "from your pet's trips to Pebble Bay"; tapped, the album at that place's shelf.
- **The numbers** (the model, once a day): all 32 found within the year; something new at least every 7 days while
  souvenirs are left; a place's four within six weeks of its first (30 and 37 days for the first two, waiting on new
  places' postcards); the longest wait for anything new now 104 days (was 126: between Coral Cove's last souvenir and
  level 50); every way of playing: a find every 10 hours away.
- **The models and pictures** (each close up): the eight decorations (272 to 1,376 triangles, 2 to 4 materials, the
  island's `glow` in the lighthouse's lamp, the stone lantern and the paper lanterns at night; collision built in: the
  lanterns and the windmill's sails at head height); reworked the lantern post (its middle lantern hid behind the post:
  four lanterns either side now) and the bluebells (arrows: now nodding bells on arching stems). The 32 shelf pictures
  (240 × 240, 3 to 8 KB, about 175 KB): the keepsakes made small in Blender (a see-through glass for the jars and the
  bottles), the decorations from their models (their collision hidden); reworked the mittens, the basket's handle, the
  ship in its bottle, the steamer's slats, the jars' glass, the stars, the cheese's wedge, the flour sack and the conch.
- **Also, from the product owner's report**: the Trips tabs readable (the Shop's look: the old rule set no word colour,
  so the dark theme's light words sat on light purple); the pet's picture bigger on a soft purple round; your farm drawn
  on your island even when the island's first read of it fails (tried again after 2, 5 and 15 seconds within the same
  visit; a friend's island too; steps109).
- **Tests**: `npm run check` (Farm economy 3,150; Garden 288: 65's rows the model's and in setup.sql after 64's, its
  quiet finds the model's, every souvenir's picture, the eight things' registry entries, words, collision, sizes,
  triangles and materials, the shelf's words, Build's where words; the migrations); the SQL test with 38 to 65 both ways
  (880; 846): a trip rolled by 63 landing under 65, places finished before 65 (one first souvenir, the trip to Pebble
  Bay), never mailed, the shelf's read, the album still postcards only, 14 finds to the next, the keepsakes then the
  lighthouse earned once with `farm_trip`, Snowcap's first on the very next find, "home now", 65's guard; steps108 (25:
  the shelf, the sea glass brought, its card and picture, a failed shelf read with Try again, before 65 no shelf),
  steps101 (30: fourteen locked, the lighthouse's words and tap before and after 65, brought home: unlocked without
  reloading), steps109 (4); the farm's pages 83 to 109 with steps61, 62, 67 and 69: all pass but steps69's rose arch (as
  before); steps61 missed one check under the load and passed alone (71); steps83's phone budget read 156 once (150) and
  144 and 147 in two runs after (a new player's island isn't the same each time; an earlier stage saw the same).
- **The stage review** (0 Blockers, 2 Major, 4 Minor, 3 Nits), all taken in: a failed shelf read said with Try again,
  never every souvenir shown as not found (M1); the plan says what was built and why (240 pictures for 3× phones, 2 to 4
  materials, the `from` words Build reads round) (M2); Build read again after any homecoming with souvenirs and after one
  welcomed elsewhere (m3); 65's find leaves any later kind of find alone (m4); BLENDER.md's row for `souvenirs.py` (m5);
  the album's place forgotten with the rest (m6); `w.open`'s words, the `garden.trip_` rule said, the sizes checked
  against SIZES.md's plan (nits).

## Result: stage 6b2

**Built (26 December 2026)**: T6b2.1 to T6b2.10 (the product owner's try, T6b2.11: "merge to main", then Supabase's
GitHub link runs 65 and 66 by itself).

- **What it does**: one crop from each trip place, its seeds only from trips: sea kale (Pebble Bay), cloudberries
  (Snowcap Village), bluebells (Bluebell Valley), cape gooseberries (Lantern Market), wasabi (Mossy Bridge), flax
  (Windmill Hill), passion fruit (Coral Cove), prickly pears (Starry Dunes). Once a place's postcards are found, a
  trip's plain finds bring a packet of one seed from the finished place whose seeds you've had fewest of (so each crop
  comes in turn and a newly finished place's soon), every 4th still a spare postcard (the product owner's "swap"); by
  mail too ("A packet of sea kale seeds came from your pet's trip: it's with your seeds."); the card "It brought a
  packet of sea kale seeds and a postcard.". Held as seeds, planted from the seed picker or the hotbar (their map mark,
  after the ordinary seeds, never the remembered "last seed"; an empty one opens Trips); a travel crop grows in a day and
  sells at the same price for all eight, by your level (1.6 × the best day crop's plot open at it: 1,300 a fruit at level
  10, 2,400 from 50; kept as rows per level, `farm_travel_prices`), so a level-10 place's crop is still worth its plot at
  level 50; picked, tricked and lucky as any crop; never in the Shop, the Rare tab, gifts, rare seeds, a bag or the
  level-up card. The Crop book's Travel crops row ("From trips") and the twelfth collection, Travellers' garden (a golden
  bean).
- **The numbers** (the model): once a day, about 475 packets a year, each place's first within two weeks of its sixth
  postcard; travel crops about 10% of its gold; every way of playing within 0.97 to 1.05 × its gold without trips (a
  player who comes every other day or less keeps a seed till it pays: a day crop earns less than their two-day crop);
  spares still come (every 4th plain find); all 32 souvenirs by day 420 (the year's run ends as Starry Dunes' come). When
  6d puts grade 5's day crops on sale, the price rows rise with them (an update of rows).
- **The models and pictures** (each close up): the eight crops (274 to 1,196 triangles, one material each, on the farm's
  shared mound); reworked the sea kale (its flower dome lower and fuller), the cape gooseberries (bushier, bigger papery
  husks) and the flax (twice the stems, bigger flowers: it vanished at a plot's size). Their pictures in a second sprite
  sheet (`farm_sprites_2.png`, 56 KB of its 300), rendered on their own (`farm_sprites.py -- sheet2`): the first sheet
  byte for byte the same; the page reads each sheet's see-through-ness when a plant using it is drawn (ready for the
  first tap), and fetches the second only when a travel crop shows.
- **Tests**: `npm run check` (Farm economy 3,186; Garden 293: 66's rows the model's and in setup.sql after 65's, its
  packet and spares the model's, the price by level from the rows at every level, the words, never in the level-up
  list, each crop's model, registry, collision and second-sheet cell, the sheet within 300 KB); the SQL test with 38 to
  66 both ways (892; 858): a trip rolled under 65 landing under 66, eight plain finds (every 4th a spare, packets from
  Pebble Bay and Snowcap in turn, never counted as new), a packet by mail, never bought or bagged, two held seeds planted,
  a real friend's weed on one and a pick, harvested and sold at level 12's and 50's prices, the twelfth collection, an
  older page's card postcards only, 66's guard; steps83 (174: the sea kale in 3D, its picture from the second sheet, the
  mouse on it over another plot naming its own), steps89 (32: the Travel crops row, the collection, before 66 neither),
  steps108 (29: the packets on the card, held, before 66 spares); the farm's pages 83 to 109 with steps61, 62, 67 and 69:
  all pass but steps69's rose arch (as before), steps61's and steps83's one check each under the load (each passed
  alone: as at 6b1).
- **The stage review** (0 Blockers, 1 Major, 6 Minor, 4 Nits), all taken in: update 66's prices fixed to grades 1 to 4
  on sale, so its rows never change when 6d puts grade 5 on sale (that update upserts them again) (M1); the seed place's
  "finished" as the line's (postcards rolled earlier in the trip count), server and pretend server alike (m2); a run of
  the first sheet keeps the second (m3); the SQL test's mail check strict (a mailed packet held at once, never given
  twice), 13 plain finds then a souvenir, a lucky travel crop at twice the price (m4); the gold's lower bound already
  checked ("trips cost little": 0.97 ×) (m5); the Trips window says packets come by mail (m6); the docs (m7); an open
  older tab's lists said, the count's order commented, `hasTravel` the one sign, the sheet read's cost said (nits).

## Result: stage 6c1

**Built (26 December 2026)**: T6c1.1 to T6c1.7 (on main once tested: Supabase's GitHub link runs update 67).

- **What it does**: spare postcards (found more than once) swapped one for one with real friends, from any place. In
  Trips, a Swaps tab: offers to you first (each read, then View: both cards side by side, "You get" and "You give", a
  card you don't have marked "new for you"; Swap or No; "Turn off offers from Sam", asked first, they aren't told); your
  offers (Take back while waiting; answered ones' words: "Mia swapped: Starry Dunes 5 is yours", "Mia kept their cards
  this time", "Starry Dunes 5 already went to another friend", a lapse); your real friends with spares ("Mia: 3 spares
  (2 new for you)"), opening to her spares and yours as tiles to choose (pressed, ticked; yours marked "new for Mia" or
  "Mia has this one already"), Offer asked first ("Offer your Snowcap Village 3 for Mia's Starry Dunes 5?"). An offer
  lasts 3 days, then lapses by itself; one to each friend at a time; a card in no more offers than its spare copies;
  after a no that pair can't be offered again. A postcard from a place above your level shows in the album as a peek
  under its locked line ("1 of 6 found, from friends"; all six: "its 10 gems come at level 50"), its gems paid when you
  reach it (said on the level-up card: "Starry Dunes' postcards were all found already: 10 gems!"); a given card says
  "from Mia" ("from a friend" once you're not friends or the account's gone). A dot on the Trips place ("Trips: 1 swap
  offer") opens it at Swaps; nothing else calls you.
- **The server** (update 67): `farm_swaps`, `farm_swap_nos` (the pairs said no to), `farm_swap_blocks` (offers off), no
  read policy; `farm_postcards_found.given` and `given_by`; the who-check `farm_swap_ok` at every step and list and
  again under the locks (a yes and a take-back lock both farms in owner order, then the row; an offer and offers off lock
  your own farm first); a swap that leaves a card without a spare writes every other offer of it `gone` (and which card
  went); a place's gems by `farm_place_gems` (a find, a swap, a level-up, opening the farm), only once it's open; old
  offers deleted after 7 days, everyone's.
- **The numbers** (the model): spares a year: once a day 158, every hour 194, weekends only 41; a once-a-day player and a
  friend 34 days ahead (level 20 when the first reaches 10): 28 swaps in a year, each a new postcard (from places above
  the first's level), each place's set no later and its gems once (Windmill Hill's six all from swaps: paid the day it
  opens).
- **Tests**: `npm run check` (Farm economy 3,189; Garden 302: 67 in setup.sql after 66's, the offer's days the model's,
  the two-person steps' lock order, the steps signed-in only and no read policy, the words); the SQL test with 38 to 67
  both ways (945; 911): who may (a friend of 12 hours, unfriended, blocked, restricted, a closed farm, also between offer
  and yes), copies at offer and at yes, one offer a pair, the same request once, two crossed offers both swapping, a
  take-back (and again by the same request), Sam and Gil both asking for Mia's one spare (one swaps, the other gone,
  which card), a spare in your offer swapped to another (the first's yes refused), gone staying gone, a yes finding the
  copy gone (nothing moves), a swap completing an open set (its gems by `swap:<id>`), a no then the same pair refused, a
  lapse by the clock, offers off and on, a place above your level (its gems at level 50 by the level-up, and by the
  testers' level tool), an account deleted ("a friend"), the tables unreadable straight, old rows deleted, the helpers
  not anyone's to run, 67's guard; steps110 (29: the whole Swaps tab on a phone, focus kept after each step), steps108
  (29); the farm's pages 83 to 110 with steps61, 62, 67, 69 and 101: all pass but steps69's rose arch (as before); four at once
  the World pages timed out opening World, so they ran again two at a time (all passing but steps61's two, steps96's one
  and steps97's and 99's draw calls) and those alone (steps61 71, steps96 70, steps97 37, steps99 24: all passing).
- **The stage review** (0 Blockers, 1 Major, 5 Minor, 6 Nits), all taken in: after each step the old lists stay while
  they're read again, focus on the step's row or section (M1); which card went, on the row and in the answer (m1); a swap
  completing a set and a yes finding a copy gone, tested (m2); the unreadable check with rows in the tables (m3); the
  lists read again after a refusal too (m4); the name's rule written as the code has it (m5); a retried take-back, rows
  of two deleted accounts, "They have", a friend's spares read for that friend only, Offer's "Choose one of each" seen,
  the model's check that couldn't fail dropped (nits).

## Result: stage 6t

**Built (26 December 2026)**: T6t.1 to T6t.9 (on main once tested: Supabase's GitHub link runs update 68).

- **What it does**: no snack bag. A trip takes travel berries, a berry for each 2 hours away (1 for a couple of hours, 5
  overnight, 10 for a day); Trips shows each length's berries, the berries you hold and the rare seed's chance ("About 1
  in 5 day trips brings a rare seed."), Go asked first; short, Go waits and says where berries come from (before the
  paddock: the merchant comes with it). Travel berries grow from a seed only the travelling merchant sells, one each
  visit, a day bag's worth of farm gold, a missed visit's waiting for the next (the merchant's window: "One waiting.",
  then "You've had this visit's seed."); a seed grows 20 whatever the soil, luck, the honey bush or the clover (no powers
  at its start, never lucky); friends pick them as any crop; never sold (the warehouse says what they're for). A trip
  brings back its old bag's worth in gold and sometimes a rare seed (its hours ÷ 100, sure once 200 hours pass without
  one), at home. The product owner's new finds: each trip one random open place and everything from it (a random one of
  its six postcards till all are found, a copy a spare for swapping; then one souvenir a visit; then its seeds or a spare).
  Nothing by mail: the homecoming card lists everything once (gold, the rare seed with its picture). A farm that
  travelled with snacks before is told once ("Trips need travel berries now, not snacks…").
- **The numbers** (the model, the ranch on): once a day, the first trip on day 23 (the paddock brings the merchant), about
  10 hours away a day after (every other day's worth: 127 day trips, 57 overnight, 100 short), 93 seeds and 1,674 berries
  a year, trips' gold 1.2% of the farm's, 33 rare seeds (0.44% of the gold); every way of playing's gold 0.967 to 1.028 ×
  the same farm without trips (the floor 0.96: a player who comes every third day leaves the bush on its plot between
  visits); a player picking from 20 friends' bushes travels daily (trips' gold 2.5%: one trip at a time caps it). By the
  random rule the longest wait for something new is 30 to 58 days once every open place is finished (printed).
- **The bush** (checked close up): a round leafy bush with hanging magenta bunches, 1,264 triangles, one material; its
  picture in the second sprite sheet (64 KB of its 300).
- **Tests**: `npm run check`'s parts (Farm economy 3,278; Garden 310); the SQL test with 38 to 68 both ways (975 of 976;
  941 of 942: stage 4c's "28 days on: gone" fails close to Sydney's midnight, and fails the same at the last commit run
  then: not this stage's); steps108 (37), steps98 (34), steps83 (176), steps110 (29); the farm's pages: 29 of 32 (steps61's
  and steps69's known ones; steps67 run alone after).
- **The stage review** (0 Blockers, 1 Major, 5 Minor, 6 Nits), all taken in: the Trips screen's words never a bag or
  snacks (M1); the change's card on its own, never wiped by a homecoming card (m1); the World hotbar's map mark, an empty
  berry seed opening the merchant, never the last seed (m2); the merchant says the gold you have when short (m3); the fake
  using grow.js's one sum, page checks for the change's card and the warehouse line (m4); plain finds at a place with
  souvenirs left as the product owner's answer said ("its seeds or a spare") (m5); "And a rare carrot seed!", "One this
  visit" / "One waiting from last visit", the revoke, UI.md, R34's row, the fake's order (nits).

## Result: stage F1

**Built (27 December 2026)**: TF1.1 to TF1.7 (on main once tested: Supabase's GitHub link runs update 69).

- **What it does**: islands always open to friends (Nobody gone; closed ones opened, their owners told once, Nobody refused
  kindly); rare seeds unlimited at the merchant, never one that can't be planted (held ones and gifts' turned ordinary);
  the golden promise by rare harvests, never stacked; Sell all crops only, asked first; spare postcards sold (a short
  trip's bag's worth, never the last copy or one offered; offers to you for it gone); the guard dog's true words; the
  Admin's gift warnings (a paddock gift waits up to 30 days) and only plantable rare seeds listed. A dug rare seed keeps its
  own roll (golden ones and plain ones counted), so digging and planting again never fishes for a golden crop.
- **Tests**: the SQL test both ways (991; 956), Node (313), the model (3278), tsc clean; the pages one at a time: steps105
  (33), steps108 (39), steps110 (33), steps96 (70), steps98 (36), two66 (30). All pass.
- **Not done**: "Sam hasn't found this one: you could swap it" on a spare's Sell (it needs friends' albums read: left);
  the model's check of the spares' gold share (a year's spares sold, a short bag each: well under 1% by the model's
  spares).
- **The task review** (0 Blockers, 3 Major, 5 Minor, 3 Nits) and **the stage review** (0 Blockers, 1 Major, 5 Minor,
  1 Nit), all taken in but the swap hint above: the Major (digging and planting a rare seed again re-rolled golden: each
  dug one's roll now kept, counted; 68's one kept roll moved over); the gift turned ordinary gets its words again; Sell's
  label names the card and price, and "Your spares are in your offers." is said, not only on hover; the Admin's paddock
  warning for anyone found without one, and Level up says when a player is already there; the island message not red;
  page checks for a second rare seed and a spare kept in an offer.

## Result: stage F2

**Built (27 December 2026)**: TF2.1 to TF2.5 (on main once tested: Supabase's GitHub link runs update 70).

- **What it does**: each newer animal earns more than the one before, a day and a grass (each kind at least 3% more a
  grass before rounding; the sheep eats 5), every ranch settled at the old numbers first; a bale 50,000 (59,000 before:
  the lowest that never turns gold into more gold); buying an animal, or a look from the merchant, only with room in the
  paddock (asked first), gifts and the testers' still to the meadow; Let go (asked first: its goods collected first, a
  full warehouse refuses, its brushes gone, the favourite the oldest left); a friend's bug eats up to a tenth of a crop's
  fruit while it's left (all bugs on a crop together at most a tenth), stopping when pulled, before friends' picks; weeds
  and bugs from before 70 still slow; whoever clears a weed, a bug or mosquitoes first gets the whole reward (lowered for
  everyone: a helper's gold as before, so every way of playing stays within its limits); grapes' power: the crops beside
  them pay 10% more in farm gold (one ledger line a harvest; never on special or travel crops).
- **The numbers** (the model): chicken 18,000 a day (3,125 a grass), duck 23,400 (3,250), sheep 24,000 (3,333), cow 24,600
  (3,417), pig 27,600 (3,833), alpaca 28,400 (3,944); rooms as update 50's (410,000, 440,000, 550,000); a trick's
  reward: 0.2% of the crop's XP and 1% of its worth (at most 3% of the trick's price), the same for whoever clears it.
- **Tests**: the model (3287), Node (318), tsc clean, the SQL test both ways (1012; 978); the pages one at a time: steps95
  (80), steps96 (77), steps97 (37), steps104 (25), steps107 (25), and the other ranch pages the pretend server's change
  reached, on their own rules (steps98 36, steps99 24, steps101 30, steps102 34, steps103 26). All pass.
- **Found by the tests**: weeds took the new column's default too, which would have stopped them slowing crops; the column
  is read on bugs alone now.
- **The task review** (0 Blockers, 4 Major, 5 Minor, 1 Nit), all taken in (the friend's pull, the bug's share in the
  harvest's sum, rooms frozen, the old updates' checks); **the stage review** (0 Blockers, 2 Major, 3 Minor, 6 Nits), all
  taken in: the migration locks the farms while it settles every ranch (an action already running finishes first, so
  nobody's bale is settled over); the plots grapes help shown and outlined as the honey bush's; a bug's share rounded the
  same on the server and the page (a half up); the header names the copies' real updates; an older server's bale price
  shown till 70 runs; Let go's words (a meadow animal, a rare look, the goods from the answer), "Friends' bugs ate 7",
  "its owner or another friend".

## Result: stage 6c2

**Built (27 December 2026)**: T6c2.1 to T6c2.8, rewritten for travel food (on main once tested: Supabase's GitHub link
runs update 71).

- **What it does**: at Go, on an overnight or once-a-day trip, one real friend whose pet is home may be invited; your
  trip is rolled exactly as alone, and the invite goes if that place is open to them (else your pet goes alone, said).
  They join for free in the trip's first 30% (Not this time hides it, saying nothing to you): their pet goes to the same
  place, home with yours, its finds that place's for the whole hours away. You get 1.5 × the trip's gold (written at the
  join, so it stays); they get half a once-a-day trip's gold at their level for the hours away, and half the rare
  chance. Each of you gets a postcard of both pets at that place at your own homecoming: the album's seventh tile (the
  newest, Who with listing every friend), and the homecoming card's picture.
- **The numbers** (the model): a main with an alt joining every trip adds 0.57% of its farm's gold; two friends taking
  turns travel about twice as much (joining is free) and add 1.15%; both within 6t's limits (trips' gold at most 3%, rare
  fruit at most 2%) and the 1.5% check. At level 20 a joiner gets 3,300 for 6 hours, 11,000 for 20.
- **The pictures**: 48 (8 places × 6 pairs), each place's roomiest view with the friend's pet beside yours across the
  camera's view and the camera centred on the pair; about 7 KB each, 320 KB in all; each place seen close up.
- **Tests**: the model (3293), Node (325), tsc clean, the SQL test both ways (1032; 997); the pages one at a time:
  steps111 (18, new: three pretend friends), steps108 (39), steps110 (33), steps67 (52). All pass. (The SQL test after the
  review: 1040; 1005.)
- **The plan review** (0 Blockers, 6 Major, 7 Minor, 3 Nits), all taken in; **the stage review** (0 Blockers, 2 Major,
  9 Minor, 5 Nits), all taken in: Go with a friend took the farm's lock before its pace row (the other way round from
  every step: a deadlock with the window's read): fixed; the tests it named written (the window's edge, your own pet
  away, the joiner's finds only that place's, half the hours toward the sure seed, two friends' postcards at one place,
  a trip alone after, a join clearing your other invites, the testers' time tool, the seventh tile never counted);
  Go's answer read after its invite; "invited" only while joining's possible; the free-join words before the paddock;
  a failed read hides the tiles; "back tomorrow about 9 am", "about 600 farm gold"; a refused Go forgets its choice; the
  Trips place's mark counts invites with swap offers; the pictures again (both pets turned to the camera, whole, the
  camera on the pair); the unique index; an invite checked before any lock; the tile's picture not read twice.
- **Built differently**: old invites are deleted at the inviter's homecoming and new trip, at a join (the joiner's) and
  at Not this time (the reader's), not in a copy of `farm_get`: one row an inviter, so nothing piles up.
- **Defaults for the product owner**: the place first, then the invite (an invite never changes your finds); a joiner's
  gold by their own level; joining's window 30%.

## Result: stage 6d

**Built (27 December 2026)**: T6d.1 to T6d.7 (on main once tested: Supabase's GitHub link runs update 72).

- **What it does**: nine grade 5 crops on sale from their levels (ginger 56, peaches 57, pomegranate 58, figs 59, kiwi
  fruit 61, cherries 62, orchids 64, taro 68, mango 69), each its own model (`models/farm_crops_9.py`: 260 to 1,930
  triangles, one material each, crowns within 0.65 m) and picture (the second sprite sheet, 18 cells, 116 KB of 300,
  its file named by its cells, `farm_sprites_2_18.png`, the older one left for a page holding the older layout);
  two collections, Orchard (20 gems) and Sunny garden (a golden bean); the travel crops' prices unchanged; update 72
  only adds rows.
- **The looks** (checked close up at the field's slant and at a plot's picture size, beside each other and the avocado):
  ginger's canes and pale rhizome; the peach an open vase with blush fruit; the pomegranate a many-stemmed shrub with big
  crowned red fruit; the fig low and wide with big bright lobed leaves and violet figs; the kiwi on one post and a
  T-bar, a row of brown kiwis and a green cut half (not the passion fruit's frame); the cherry a round crown with red
  pairs; magenta orchid sprays; taro's huge arrowhead leaves on purple-black stalks; the mango an umbrella with bronze
  tufts and green-yellow fruit with a red cheek.
- **Tests**: the model (3293: grade 5 counted once), Node (326), tsc, `npm run check`, the SQL test both ways (1050;
  1015); the pages one at a time: steps83 (176: the 22 costliest kinds on the 3D field within its draw-call and triangle
  limits), steps88 (49), steps89 (34), steps95 (80), steps98 (36), steps84 (39), steps85 (27). All pass.
- **The plan's review** (0 Blockers, 3 Major, 6 Minor, 3 Nits), all taken in; **the stage review** (0 Blockers, 2 Major,
  4 Minor, nits), all taken in: the figs out past their leaves, bigger and violet, on a warm brown trunk (they were
  hidden under a blue-grey "pipe"); the mangoes green-yellow with a small red cheek (they'd turned orange, like the
  lantern tree's); the cherries' crown filled on top (a ring from above); Node's check that 72 holds only the model's
  rows; Orchard and Sunny garden claimed in the SQL test and the plant of the day compared with grade 5; the second
  sheet's file named by its cells; the kiwi's budget 2,000, the fig 0.53 m tall, the model's checks not run twice.

## Result: stage 7a

**Built (28 December 2026)**: T7a.1 to T7a.7 (on main once tested: Supabase's GitHub link runs update 73).

- **What it does**: the Tasks place's Achievements tab: 24 achievements of three stars in six groups, counted since the
  farm began from what the server keeps (the contract's final table); each star 3, 5 or 10 gems and the level's
  daily-task gold × the star, one Claim taking every star reached; three trophies for Build (bronze at 10 stars, silver
  at 30, gold at 48: `models/farm_trophies.py`, 932, 1,324 and 2,850 triangles, 0.9, 1.3 and 1.55 m, their pictures on
  the second sprite sheet, now 21 cells, `farm_sprites_2_21.png`, 121 KB); update 73 with two counts kept by triggers
  and 6c2's together index fixed.
- **What the model changed** (two achievements and some targets, said here for the product owner): Caretaker (weeds and
  bugs fixed on your own farm) became **Busy farmer** (daily tasks done): weeds and bugs come while a crop grows, so a
  once-a-day player, whose crop is ripe when they're back, never tends one (it would only have paid checking often);
  daily tasks wait a week, so a weekly player does as many. Animal keeper (animals bought) became **Haymaker** (grass
  harvested): the model's paddock never grows past a few animals, so its later stars weren't reachable, and grass takes
  21 hours or more, so it's never pumped. Merchant's friend counts the six paddock decorations too (its first star about
  a month after the paddock, not five). Targets moved to the model's pace: Farmer 10/30/60 (level 20 took 42 days),
  Souvenir shelf 1/12/32, Wanderer 100/1,200/7,500, Special plants 1/2/5; long goals raised so they stay long: Rancher
  50,000, Giant grower 60, Haymaker 1,000, Rare grower 100.
- **The numbers** (the model, every part played): once a day reaches each first star within 30 days of having its part
  (most within two weeks), each second within about 4 months, the bronze trophy on day 27, the silver on day 116, the
  gold on day 582; weekends only the bronze on day 54; the hour of radishes a day no star sooner than 0.6 × once a day;
  achievements' gems in the first year about 150 to 220, every way of playing within 3,000.
- **Tests**: the model (3,397), Node (336), tsc, `npm run check`, the SQL test both ways (1,068; 1,032); the pages one
  at a time: steps112 (23, new: the tabs, a claim, the bronze trophy), steps101 (33: seventeen locked tiles, the
  trophy's tap before and after 73), steps83 (176), steps84 (39), steps85 (27), steps89 (34). All pass.
- **The plan's review** (0 Blockers, 3 Major, 7 Minor, 5 Nits), all taken in; **the stage review** (0 Blockers, 3
  Major, 3 Minor, 4 Nits): Postcard swapper counts different postcards received (two friends swapping the same two back
  and forth counted each time) (M1); 73's lock, triggers and first counts in one block, as update 70's (M2); the two
  changed achievements told to the product owner, who kept them (28 December 2026: "Keep them, push") (M3); an achievement not open at your level isn't claimed (server,
  page and pretend server) (m1); a new farm window opens Tasks at Today (m2); the PRD's long-goal words matched to the
  model's check (half a year) (m3); the claim's words with the page's number format, the constants nobody's to call,
  the fake's comment (nits). Left: after a claim the focus goes to the Achievements tab (the row's button is gone).
  Also fixed: an older SQL check (the welcome back) that failed near a month's end, as the test's clock crossed it.

## Result: stage 7b1

**Built (29 December 2026)**: T7b1.1 to T7b1.8 (on main once tested: Supabase's GitHub link runs update 74).

- **What it does**: the Shop's Field tab: four fixed spots round the field, each spot's first style bought once with farm
  gold (a gravel path 2,000,000; a wooden arch 2,500,000; carved acorn caps 3,000,000; a marigold border 3,500,000), in
  any order once its level's reached; Try it first; choose what each spot shows, or none; in the window as pieces by
  their feet, in 3D as one shape (one draw call more: steps83), friends seeing them; update 74.
- **Changed while building**: the arch went to the back path's entrance (the pictures' script found that at the front it
  hid two plots in the window); the border's budget 1,000 triangles (a border all round); steps83 keeps the island's
  wandering animals out of its measured shot (whether one walked into view moved the count by up to 20 draws a run).
- **The numbers** (the model, the buyer after the land): once a day buys the four first styles by day 75, all twelve by
  day 562 (about a year and a half); every tier's day at most 3 days later; the gold held at day 364 lower (276 million
  against 381 without).
- **Tests**: the model (3,424), Node (342: every vertex where nobody walks), tsc, `npm run check`, the SQL test both ways
  (1,080; 1,044); the pages one at a time: steps113 (18, new), steps83 (178), steps88 (49), steps95 (80), steps112 (23),
  steps109 (4). All pass.
- **The stage review** (1 Blocker, 2 Major, 4 Minor, 4 Nits), all taken in: a decoration's model that didn't load no
  longer tried again at once in a loop (failed ones wait for the next look; a model that didn't load is forgotten by the
  page's model cache, so the next try really asks; the shape drawn from the ones that came; only ids the page knows) (B1);
  the old merged shapes let go once the next is drawn and when the 3D goes (M1); weeds and bugs over a piece drawn above
  it, checked in steps113 (M2); the shape sized with the field (m1); the Field tab's pictures their own shape (m2); the far
  sides' border behind every plant, the near sides' by their nearest end (m3); one choice at a time (m4); the shape's own
  copy of the material (n1); the pictures' camera fitted to the width (n2); no live line made anew each redraw (n3); the
  held gold checked for once a day always, the buyer's beans said (n4).

## Result: stage 7b2

**Built (29 December 2026)** (on main once tested: Supabase's GitHub link runs update 75).

- **What it does**: each spot's second and third styles (crushed shell and red brick paths; a wisteria arch and a lantern
  arch; copper caps with weathervanes and little lanterns; lavender and tulip-and-daisy borders), bought in any order at
  their levels; update 75 only adds rows. The lanterns' glass merged on its own (a second material, `field_deco_glow`,
  brighter at night as the lantern tree's): the lantern styles add one draw call more (steps83: 2 in all).
- **Changed while building**: the brick path in rows, not herringbone (too many triangles); each colour band kept 2 pixels
  inside its stripe (a neighbour's colour bled into the bricks' mortar); the vertex check found three parts over a path
  or past the field's edge (the wisteria's post trails, the lantern arch's post caps, the weathervanes' arrows: now on the
  post's outer side, smaller, pointing into the field); steps83's decoration measures keep the wandering animals out too.
- **Tests**: Node (343), `npm run check`, the SQL test both ways (1,083; 1,047); the pages one at a time: steps113 (21),
  steps83 (180), steps88 (49), steps95 (80). All pass.
- **The stage review** (0 Blockers, 1 Medium, 3 Low), taken in: the lantern arch's post lanterns hung on brackets beside
  the posts (they'd been inside them, hidden); the rebuilt models' material and picture renamed (`field_deco_own2`), so a
  page still holding 7b1's never mixes the two; the 3D only asks for styles this page has models for (`FIELD_DECO_IDS`).
  Kept: 7b1's 14-piece sheet, for pages from before. Noted: once a day buys each style the day its level opens.

## Result: stage 7c1

**Built (29 December 2026)** (on main once tested: Supabase's GitHub link runs update 76).

- **What it does**: Lunar New Year on a fixed calendar (6 to 20 February 2027; 26 January to 9 February 2028 written too),
  from level 5. The farm window's Event place (named for the event, from two weeks before; after it while a step waits):
  its banner, dates and "Back every year"; its two crops (mandarins, once a day, 4 red lanterns a crop; plum blossom,
  back in a couple of hours, 1), their seeds bought there with farm gold at your level's price, planted only while it's
  on; red lanterns earned in all and held; ten steps (Claim, Claim all), claimable after the end; the stall (3 bags for
  20 red lanterns, 40 acorns for 60, a rare seed for 120, the red lantern post for Build for 150, once, 5 mandarin seeds
  for 25: dearer than the 4 a harvest gives); at the end, red
  lanterns left (a quarter of a mandarin's sale each) and its seeds (at the price paid) turned into farm gold, said once in
  a card, every event settled since added up; a crop still growing pays its red lanterns in
  farm gold. The last step's red lantern border shows in the Field tab only once it's yours. The testers' Start it now,
  End it now and Reset (their own farm's dates only).
- **Changed while building**: `farm_event_buy(ware, req)` takes the event that's on (no event argument);
  the helper is `farm_event_current`; the border's lanterns squat (under the border strip's 0.15 m, walked through) and
  every 0.7 m (its first build was over its triangles); the banner's goat is the ranch's sheep (2027 is the year of the
  goat, or sheep); the post's glass its own material name (`event_glow`: "glow" was taken in the garden pack); the
  decorations' material renamed again (`field_deco_own3`: its picture has two bands more); the decorations' window sheet
  240 KB at most (13 decorations: 222 KB); the Shop's tabs wrap on a phone (six since 7b1's Field tab: the last was out
  of sight, steps84); one SQL check read the ranch a second late on a slow run (it reads the room's own answer now).
- **Tests**: the model (3,588), Node (352), `npm run check`, the SQL test both ways (1,103; 1,067); the pages one at a
  time: steps114 (40, new), steps113 (21), steps84 (39), steps85 (27), steps86 (98), steps88 (49), steps83 (180),
  steps100 (17), steps101 (33), steps102 (34), steps105 (33). All pass.
- **The numbers** (`node tools/farm-economy.mjs`): on level 5's 8 plots, once a day earns 448 red lanterns, every hour 952
  (2.1 ×), every other day 224 (the last step), every third day and weekends only 96 to 128 (steps 5 and 6); on 24 plots
  every way of playing reaches the last step. The pass's 50 gems and 40 acorns are in each year's gems (within 3,000);
  the end's farm gold at most a quarter of what the event's crops sold for.
- **The stage review** (0 Blockers, 3 Major, 6 Minor, 4 Nits), all taken in: the level-up card never lists the event's
  crops; the numbers model plays the event for each way of playing (above); seeds given back at the price paid (update
  61's `paid`), never more (a level up before the end paid more back); the end's card adds up every event settled (a
  player back during next year's: last year's red lanterns and seeds carry into it, all paid at its end, together); a step waiting comes before the next year's "coming"; a tester's
  start after an end pays its next end; Reset through the ledger; the SQL test's before-it's-on check runs whatever the
  date, with 76's privileges and another player's dates checked; a friend's weeds and bugs on an event's crops as on any
  (`farm_trick` copied: it said "Precious crops"); the stall's mandarin seeds, as planned; "+1 red lantern"; no "Next
  step" after the end; the border's price so high a page from before shows its Buy greyed. Noted: during next year's event
  last year's unclaimed steps aren't shown (the server still takes them).

## Result: the Admin panel's money (update 77)

**Built (29 December 2026)**, the product owner's ask ("there should be no limit to how much currency you can give to
myself or anyone", for the Admin panel): farm gold, gems and acorns for yourself, a player or everyone, any whole number
from 1 up to a thousand million million (what the farm's numbers hold safely); things keep their limits. On main; live.

## Result: stage 7c2a

**Built (29 December 2026)** (on main once tested: Supabase's GitHub link runs update 78).

- **What it does**: Lunar New Year's premium side (decision 0013): 300 gems, once an event, while it's on; a second
  reward on steps 2, 4, 6 and 10 (step 8's, the paddock's lanterns, comes with 7c2b; players can buy it only then, the
  testers now), each step's premium side claimed on its own: the dragon fruit tree and moon cake blossom (unlocked for
  good; seeds for farm gold, each its free twin's numbers), the red moon gate for the field, a lion dance lion for
  Build, the New Year coat for a sheep you have (On, Off on its card in the ranch). The animals' pictures four slots
  high (own, coat, the merchant's look half-way up as before, a spare), the game's shift a quarter a slot.
- **Changed while building**: the coat is the animal's own `coat` (a look would have taken it off the paddock's count);
  the coat's collar band dropped (a look recolours its bands: red wool with gold dots and gold hooves instead); the
  unlocked coats in the ranch's part of the farm (the event's goes when no event shows); the dragon a coiling body with
  its head out (first a chain of rounds, like dice); moon cake blossom's crown filled. The moon gate's posts read a
  little pale at the window's size (the decorations' shared bands: white beside red); the beam and ring read red.
- **Tests**: the model (3,701), Node (358), `npm run check`, the SQL test both ways (1,125; 1,089); the pages one at a
  time: steps115 (20, new), steps114 (40), steps113 (21), steps102 (34: the black sheep still black in 3D), steps101
  (33), steps86 (98), steps85 (27), steps84 (39). All pass.
- **The stage review** (0 Blockers, 2 Major, 3 Minor, 1 Nit), taken in: `?v=` bumped with the four-slot animals (an old
  cached model never meets the new shift); the buy counted as gems spent (`buy_gems`); a premium reward waiting for the
  paddock (7c2b's) never a Claim, a dot or an "ended" that can't be claimed (`premium_waiting`, "Ready once you have the
  paddock"); the premium line's words after the event and before it's ready; the SQL test's ended-with-only-premium,
  buy-when-over, `buy_gems` and "Merchant's friend" cases. Kept: the coat unlocks at once (it goes on once you have a
  sheep; nothing to wait for); a page from before 78 lists the premium plants with a Buy the server refuses (until it
  reloads).

## Result: stage 7c2b

**Built (29 December 2026)** (on main once tested: Supabase's GitHub link runs update 79).

- **What it does**: the premium side's last row: step 8's red paper lanterns for the paddock (three little lanterns on a
  cord under the shelter's front gable, over every animal), a paddock decoration of the event's own: never the
  merchant's, never "Merchant's friend"; waiting without the paddock ("Ready once you have the paddock": no Claim, no
  dot), claimed once you have it. With it every premium row's there: players can buy the premium side (6 things).
- **Changed while building**: the lanterns made more compact and a little higher (the paddock check: their bottoms over
  the alpaca's head); the main sheet's run keeps the field decorations' part of the map (it kept only the second
  sheet's: a run of it had dropped them till their own run).
- **Tests**: the model, Node, `npm run check`, the SQL test both ways (1,134; 1,097); steps116 (new), steps115, steps114,
  steps102 (the paddock's 3D), steps101, steps99 (the merchant). All pass.
- **The stage review** (0 Blockers, 1 Major, 1 Minor), taken in: the merchant's "decorations left" never counts the
  event's lanterns (`farm_merchant_json_at` copied into 79: "You have every decoration for your paddock" stays true,
  each turn's visits right), a SQL check for it. Kept: a tester or the admin may give the lanterns as any decoration.

## Result: stage 7d

**Built (29 December 2026)** (on main once tested: Supabase's GitHub link runs update 80).

- **What it does**: grade 6's nine crops on sale from their levels (71 to 85: coconut, peonies, papaya (for dragon fruit),
  macadamia, lychee, tea, bamboo shoots, artichoke, lotus), each its own model and picture; Crop book collections 15
  Tropics (20 gems) and 16 Garden pond (a golden bean), as 6d's two; the event crops priced by grade 6 from level 71
  (at least 0.9 × your best crop of the same rhythm; the premium twins the same). Grade 7's rows are in the model (stage
  `7e`, cocoa at 91, olives for truffle), on sale with 7e.
- **Changed while building**: the collections' rewards as 6d's (the first 20 gems, the second a golden bean: the plan's
  summary said both each); the crowns of macadamia, lychee and tea given a dark leafy body (first see-through); the
  coconut's fronds arching down; the lotus's pads bigger; steps83 plants grade 6's five costliest in place of five old
  kinds (its field budgets: 29 draws, 31k triangles more, within 35 and 80k).
- **Tests**: the model (3,861), Node (359), `npm run check`, the SQL test both ways (1,139; 1,102); the pages: steps83 (180),
  steps88 (49), steps89 (36), steps95 (80). All pass.
- **The stage review** (0 Blockers, 0 Major, 2 Minor, 3 Nits), taken in: steps89 shows Tropics and Garden pond with grade
  6 and neither before update 80; the tasks say the pretend server serves the model's event prices either way (no page
  test reads them above level 70); the update's file name; the model's stale comments.

## Result: stage 7e

**Built (29 December 2026)** (on main once tested: Supabase's GitHub link runs update 81).

- **What it does**: grade 7's ten crops on sale from their levels (86 to 100: coffee, vanilla, ginseng, yam, cocoa at 91,
  cherry blossom, saffron, starfruit, olives (for truffle), moonflowers), each its own model and picture (the second
  sheet: 44 cells, 257 KB, under the 270 KB line, so no third sheet); Crop book collections 17 Spice market (20 gems) and
  18 Last harvest (a golden bean); the event crops priced by grade 7 from level 86. With it R9's 66 crops are all on sale.
- **Changed while building**: the starfruit's ridges made deeper (first they read as lemons); the vanilla's leaves
  doubled; steps83's field check keeps its 22 kinds (grade 7's models in its shared-mound list).
- **Tests**: the model, Node (359), `npm run check`, the SQL test both ways (1,144; 1,107); the pages: steps83 (180), steps88 (49),
  steps89 (38), steps95 (80). All pass.
- **The stage review** (0 Blockers, 0 Major, 0 Minor, 4 Nits), taken in: a check of plum blossom's price at level 95
  (when saffron opens); the pretend server's comment; this line. Noted: grade 6's pictures re-rendered a few pixels apart
  (the same to the eye).

## Result: the Admin panel's Start over (update 82)

The product owner (29 December 2026): "make it that there is a reset button where you get reset to level 1 with nothing
in the admin thing".

- **What it does:** the Admin panel has a "Start over" heading and button (testers, their own farm only). It asks first
  ("Start your farm over at level 1?", the list of what goes, "Start over" or "Keep my farm"). Then the farm is made new as
  a first visit makes it: level 1, a new farm's 6,000 gold and its potato and radish seeds, nothing else.
- **What goes:** every farm table with an `owner` (found by name when it runs, so later tables are covered without a
  change), the player's open swap offers and trip invites, their shares toward friends' goods, and the things their farm
  earned for Build (`earned` rows from a farm source). **What stays:** whom they've blocked from swaps, what they did on
  friends' farms today (no second day's picking), the gifts they've opened (never opened again), other players' farms.
- **Also, by design (the stage review):** a friend's open swap offer or trip invite to them goes from the friend's list
  without a "gone" mark; a friend who invited them and isn't rewarded yet waits for 3 more days of their play (the days
  count starts again); the paddock and big bed placed on the island stay there as things (bare till bought again).
- **For later tables:** start over clears every `farm_` table with an `owner` column. A new table whose `owner` is the
  one who acted on a friend's farm (like `farm_friend_day`) goes in `farm_start_over`'s kept list in its update.
- **Safe:** `farm_start_over` can't be called from the page (internal); the same press sent twice gives one answer and
  one farm; a player who isn't a tester is refused.
- **With it, from the full review below:** Lunar New Year on the calendar to 2036 (a model check now keeps it at least
  three years ahead); a claim's name up to 60 letters; the uncapped money the admin's only (other testers 1,000,000 a gift,
  the box and the message saying the real limit).
- **Tests:** SQL 1,158 in order and 1,121 with every update first; Node 359; the model 4,070; page tests steps117 (new,
  13), steps83 (181), 100, 101 (35), 105, 112 to 116; `npm run check`.

## Result: stage 7f (the year's animal, update 83)

- **The twelve lanterns** (`tools/blender/models/zodiac_lanterns.py`): one script, one style: red and cream paper
  glowing softly (the material only), gold ribs and trim, a dark wooden base with a gold band; each animal by its outline
  (checked close up in two batches of six, day and night, then all twelve at the tray's 56 px: each told apart; then
  beside the red lantern post: about waist to chest on the avatar). 948 to 2,018 triangles, 4 materials, 58 to 97 KB a
  file (the plan's 50 KB was too tight for these shapes with plain colours; still lighter than the lion's 150 KB). Fixed
  on looking: the rabbit's hidden ear, the snake (a caterpillar at first, now coiled with its head raised), the goat's
  horns (a gold ring at first) and saddle (a red collar and bell instead), the pig's missing head, the monkey's arms, the
  base (all gold at first), gold ribs added so they read as lanterns, not clay.
- **The twelve banners** (`event_banner.py`): the first banner's scene with the year's lantern under the lantern posts,
  11 to 13 KB each; the lanterns moved back after the first try cut off their bases.
- **Update 83:** each Lunar New Year row's animal and lantern (filled in by the database from its year); the event's answer says
  them, whether the lantern's had, and the earlier years' lanterns left; step 10 gives the year's lantern (and says
  "had" for the border or lantern); the stall's earlier lanterns (`zodiac:<event>`); Start it now with a year is its own
  function, `farm_tester_event_year` (a 3-argument `farm_tester_event` would clash if update 76 were ever run again).
- **The page:** the year's banner (falling back to the first one), the line, step 10's words, the stall's lanterns, the
  claim's words joined with "and", the Admin panel's Year, a locked lantern's words in Build (the stall for a year gone
  by, the next year of its animal).
- **The stage review** (no blocker): fixed: a locked lantern's "next in" named a year whose event was over (the horse
  in December 2026 said 2026; now this year counts as gone by once its Lunar New Year's over, and the stall is named);
  each Lunar New Year row's animal and lantern are now filled in by the database itself from its year (a refusing check
  first, but a calendar row put back without them was refused, so the database fills them in instead); the line worked
  out once. Left, written down: a page from before this push shows the stall's plain "An earlier year's lantern" row with a
  Buy that's refused (only while an event's on, so only testers before 6 February; pages reload long before); testers
  who claimed 2027's step 10 before update 83 get the goat after a Reset.
- **Note:** the calendar runs to 2036, so the snake (2037) and horse (2038) lanterns are in Build but can't be earned
  until their years are added (the model's check asks for those rows by 2034).
- **Tests:** SQL 1,172 in order and 1,135 with every update first; Node 365; the model 4,071; pages steps118 (new, 16),
  steps101 (37), 113, 114 (40), 115, 116, 117; `npm run check`.

## Result: the Lunar dragon fruit tree and moon cake blossom redesigned (update 84)

The product owner (29 December 2026): "Make the dragon fruit tree call lunar dragon fruit tree and also redesign it to
fit the theme like change the leaves red purple … and also redesign the moon cake blossom because it looks way too
normal, fantasy is the key for these limited and special seeds" (a rule for every event's special plants from now on).

- **The Lunar dragon fruit tree** (`farm_crops_event.py`): a twisted plum-dark trunk; crimson-to-purple stems arching out
  with flame-shaped crimson and purple leaves; glowing pink fruit with gold scales; a gold dragon coiling up the trunk;
  a gold pearl on top. Its name in the numbers model, the registry and the server (update 84: only its name; 78's file
  keeps its own).
- **Moon cake blossom:** a slim silver trunk; a crown of midnight-blue leaves speckled with stars; golden moon-cake
  blooms; a pale full moon on top (a gold crescent first: it read as a banana). 0.68 m with its moon.
- Their plot pictures re-rendered (the second sheet); the version stamp moved on so phones fetch them.
- **Tests:** SQL 1,174 in order; the model, Node, pages steps115 and 116.

## Result: stage 7g1 (events of more than one kind, update 85)

No change a player sees: Lunar New Year exactly as before (every test unchanged).
- **The server:** `farm_event_kinds` (Lunar New Year's row: red lanterns, the mandarins, 6 rows, 300 gems) read by
  `farm_act` (a harvest's tokens in their kind's money, a line a kind; a late harvest's gold by the crop's own kind),
  `farm_event_settle` (each kind's ending on its own: the newest first, another's in `more`), `farm_event_json` (its
  kind's token words and premium price; another kind on or coming comes first; an ended one of another kind with a
  step to claim as `waiting_other`), `farm_event_buy`, `farm_event_premium_buy`, `farm_tester_event` and
  `farm_tester_event_year` (through `farm_event_reset`: another event being tried reset first); `moon_lanterns` a
  money; `farm_event_token_gold` and `farm_event_token_title`.
- **The page:** every "red lanterns" read from the event (or its kind's row); the other kind's step as its own line
  with Claim, counted in the dot; each ending in its own sentence; Build's words by the thing's own kind; the tester's
  Reset words.
- **The model:** each kind its own row (`EVENT_KINDS`), its token's gold by its own crop, its checks per kind; no two
  events' days (with their notice) overlap. The pretend server alike.
- **The stage review** (no blocker): fixed: a year picked by a tester resets only another kind's event being tried (the
  same kind's other year kept, as before); among waiting steps the coming event's own kind first; a kind's token its
  own (`money` unique); the premium question's "red lanterns" its kind's token; an ending's "one" word from the
  server. **Moved, written down:** to 7g2 the yearly keepsake trigger for Mid-Autumn's colours, the year line by kind;
  to 7g3 `premiumWords` for any Build thing and "an alpaca", the claim's "The lion's in Build now." by thing, two
  premium sides a year (600 gems) in the model's gem check. The stall's earlier-keepsake row keeps its code name
  `zodiac` (meaning "the yearly keepsake", any kind's). A tester trying another kind resets the one they were trying
  (not end and settle: nothing of a try is ever paid out).
- **Tests:** SQL 1,183 in order and 1,146 with every update first (a pretend second kind: its money, stall, price, two
  endings, the priority, a tester switching); the model 4,073; Node 365; pages steps114 to 118 unchanged, steps119
  (new, 10: a pretend second kind on the page).

## Result: stage 7g2 (Mid-Autumn, the free side, update 86)

- **Its models:** pomelos (a loose crown, a few huge pale yellow-green pomelos) and osmanthus (a dense dark crown flecked
  with gold flower clusters), each its own model and plot picture (the second sheet, 46 cells, 272 KB of 300); twelve
  rabbit lanterns (one script: a jade rabbit sitting up on a round cloud base, a pale moon ring behind its head, its
  paper in the year's colour; jade, silver, gold, rose, sky, violet, coral, teal, amber, indigo, ruby, lilac: pearl and
  mint at first, too like silver and jade at the tray's size; 2,120 triangles, 4 materials, 92 KB each); the moon
  lantern post (pale round moon lanterns on a silver crossbar, 46 KB); the osmanthus border (a clipped hedge flecked
  with gold, the border's fifth style; flecks made bigger and fewer to read and fit its 1,000 triangles); twelve
  banners (a dusk sky, a big golden full moon, the moon lantern posts, pomelos and osmanthus, the year's rabbit
  lantern; 12 KB each).
- **Update 86:** Mid-Autumn's kind, calendar (each year's colour and lantern filled in by the database, as the
  animals), crops and prices, steps, stall and border; the field's styles widened to five; the event's answer says the
  colour; the stall never sells this year's own keepsake. The old update printers pinned to Lunar New Year's rows (so
  every past update's rows are still the model's).
- **The page:** the banner by colour (`event_midautumn.webp` the first), its line, the rabbit lanterns' words in the
  stall, step 10 and Build (`keepsakeOf`), the post's words by kind, the Admin panel's year list with both events.
- **The stage review** (no blocker, no major): every past update's rows still the model's (all 39 printers checked); the
  crop pictures on the second sheet, not a third (the plan's): its limit is 300 KB, at 272 with Mid-Autumn's two and
  about 285 with 7g3's twins, so no new sheet (and its page code) was needed; "Mid-Autumn was on …" once it's over;
  the pretend server's Mid-Autumn kind and prices hidden before 86; SETUP-ONLINE: an older update run again is followed
  by every update after it. Moved to 7g3 (its update): a tester's own event first when the real other kind is on. The
  scripts already hold 7g3's pieces (the premium plants, the mortar rabbit, the rabbit caps, the paper moons, the
  alpaca's coat): their models and pictures come with 7g3. A risk written down: `farm_event_prices` is read in one go
  (Supabase's 1,000-row limit): 800 rows with 7g3; a third event needs the read in pages.
- **Tests:** SQL 1,192 in order and 1,155 with every update first; the model 4,523 (Mid-Autumn's checks per kind); Node
  368; pages steps120 (new, 15), steps113 to 119.

## Result: stage 7g3 (Mid-Autumn's premium side, update 87)

- **Its pieces** (fantasy first, the product owner's rule): the Moonlit pomelo tree (a silver tree, pale silvery-blue
  leaves starred white, glowing pale-blue pomelos like little moons, a jade rabbit sitting at its foot: brought forward
  with tall ears after the first try hid it behind the trunk) and the Moon palace osmanthus (a silver-white tree glowing
  with gold flowers, a little moon palace floating over it: its red-roofed hall made bigger, in front of the moon); the
  jade rabbit caps (the caps' fourth style; 456 triangles after the first 720); a jade rabbit with its mortar for Build
  (standing on its cloud base, a gold pestle in a gold mortar, its moon ring behind; 1,996 triangles, 87 KB); the
  moonlight coat (the alpaca's picture's second slot: silver-blue fleece starred white, silver hooves; its picture on the
  second sheet, the first being full); the paper moons (three pale-gold moons on a cord between two short poles on the
  front fence, right of the flower box, their bottoms about 0.87 m up, over every animal: first on the rail itself, where
  the flower box sits, then on the left fence, which counts as outside and too low).
- **Update 87:** only rows (the twins and their prices, the coat, the paper moons, the caps, the six premium rows), and
  `farm_event_current` putting a tester's own event first (7g2's review).
- **The page:** `premiumWords` for any premium side (`PREMIUM_THINGS`; "the moonlight coat for an alpaca"); "It's in
  Build now." for any thing; the twins' models, the caps, the paper moons; the model's two premium sides a year (600
  gems) within a once-a-day player's year; update 78's printer pinned to its own coat.
- **Pictures:** the second sheet 49 cells (286 KB of 300); the field pieces' sheet 63 pieces, 243 KB (its limit 240 to
  260: 16 decorations now).
- **The stage review** (no blocker): fixed: the claimed coat's words by its own animal ("It goes on an alpaca: alpacas
  come at level 32." or "Put the coat on one of your alpacas in the ranch.": they said sheep); the thing named ("The
  jade rabbit with its mortar is in Build now."); the ranch's coat words in lower case ("Put on the moonlight coat"); the
  paper moons' place and height written right; the pretend server's tester-first order and a SQL check of it. Left:
  the server's wrong-animal message says "a alpaca" (only a hand-made call reaches it); the field pieces' sheet decodes
  to about 15 MB on a phone (written down for a shared texture later).
- **Tests:** SQL with update 87 (a player buys it and claims it: the plants and coat unlocked, the caps, the mortar
  rabbit; the paper moons waiting; the twin's seeds at its free twin's price); the model 4,721; Node; pages steps121
  (new), steps114 to 120.

## Final review: stage 7 (updates 73 to 82)

Five fresh reviewers (docs/REVIEWS.md): code and architecture (lenses 1, 2), tests (3), data and security (4, 5),
performance and UI (6, 7), readiness (8). No Blocker. What they found and what was done:

**Fixed (in update 82 and its page changes):**
- A model that failed to load was never fetched again (the failure was kept): now forgotten, so the next ask tries again.
- A locked Lunar New Year thing tapped in Build opened the merchant: now the Event place when it's on or coming, and its
  words say where it comes from ("From step 10 of the event's premium side. Lunar New Year comes back every year.").
- "Back every year" had rows only for 2027 and 2028: now to 2036, with a model check that fails when fewer than three
  years are left.
- Testers who aren't the admin could give themselves the uncapped amount: back to 1,000,000; the box says "1 to
  1,000,000,000,000,000" for the admin, and the server's message says the same limit.
- A claim's name could be too long for an event id of 30 letters: up to 60 now.
- The farm's muted words were faint on its cream window in the dark theme (2.2:1): the window keeps its own muted colour
  (5.5:1 on cream, and better in the light theme too).
- After a Claim, focus jumped to the panel's top: it goes to the button now at the claimed one's place (the next Claim).
- steps114's testers part ran on the real date (it would fail from 23 January 2027): a fixed date now.
- steps83 counted the view with the island's animals hidden: it now also counts it with them shown (105 draws at the
  heaviest crop; the busiest view, every kind at every stage, 126 of 150).
- Docs: SETUP-ONLINE (updates 76 to 82, "59 to 82 in order is safe"), TESTING (steps111 to 117, "updates 38 to 82"),
  PROJECT (newest), UI.md (the waiting paddock lanterns, Start over, "6 more things"), stage A's money limit; the Event
  place's "the same days every year" (wrong for Lunar New Year) now "come back every year".

**Left, written down for what comes next:**
- **One banner per year:** the banner is chosen by the event's kind, so 2028 shows 2027's goat. Needs a picture each year
  (or one without the year's animal) before January 2028.
- **Earned and bought gems:** "earned gems only" (decision 0013) has nothing behind it yet, because no gems can be bought.
  Before any gem packs, bought gems need a money of their own (the ledger is cleared after 90 days, so it can't tell them
  apart). Added to what the gem packs' plan must settle.
- **The premium side's numbers** (6 rows to be ready, 300 gems) are written for Lunar New Year; a second kind of event
  puts them on its row.
- **Sizes:** each animal's picture grew with its four slots (about 250 KB a model); the lion is 3,412 triangles and 5
  materials (the prop budget 3,000 and 4); each field decoration carries its own copy of the same 65 KB picture. Worth a
  shared texture and a lighter lion later; none is over the phone's whole-view budget.
- **Last year's unclaimed steps** (premium ones too) are hidden while next year's event is on, and shown again after it;
  nothing is lost.
- **Tests not yet written:** the real calendar for an ordinary player on the server (on at midnight Sydney time on its
  first day, off after its last), a repeated request for the event's buy and claims, "not offered with all six" with six
  rows, a friend picking an event crop.
- **Undoing stage 7:** reverting the page is a `git revert`; the server's changes stay (claims, unlocks, trophies, gems
  paid, settled events), so undoing any of it is a new forward update, never deleting a migration.
- **Live:** each push's "Supabase Preview" check passed for updates 73 to 81 (checked after each push, and the live
  functions answered); 82 is checked the same way after its push.

**Signed off by the product owner, 29 December 2026** (stage 7 finished; next: a second farm event).

## Final review: stages 7f and 7g (updates 83 to 88)

Five fresh reviewers, 29 December 2026 (docs/REVIEWS.md, every lens): code and architecture (1, 2), tests (3), data and
security (4, 5), performance and UI (6, 7), readiness (8). No Blocker; three Majors, all fixed (the tray's with the product owner's go).

**Fixed (update 88, `update-88-event-stall-fixes.sql`, and the page):**
- **Stall seeds paid back at the Shop's price** (since update 76, copied to Mid-Autumn): 25 tokens kept were worth 5,000
  farm gold at the end, spent on 5 stall seeds and kept, 8,000. The stall's seeds now cost their tokens' worth in farm
  gold (`farm_items.paid`), so the end gives back no more. A SQL check works the price out itself (a quarter of a
  pomelo's sale), not with the server's own function.
- **An earlier year's lantern sold while still yours free** (its last step reached, not claimed, hidden while next
  year's event is on): never offered or sold now ("It's yours free: claim the last step of Mid-Autumn 2027, after this
  event.").
- **Another kind's Claim button** under 44 px: now 44 px (a page check); its line counts the steps waiting ("2 steps
  still to claim").
- **No real harvest of a second kind's crop on the server** (Major, tests): a pomelo harvest in SQL (4 moon lanterns
  each in their own money, its total, its ledger line, fast fertiliser refused), a late one and the end's change in
  farm gold at a pomelo's quarter, a tester's Mid-Autumn reset clearing its moon lanterns.
- **Words:** "in an amber year" / "in an indigo year" (were "a amber", in the page and the registry); a tester's
  Mid-Autumn said the festival's day was their start day + 7 ("on 5 January"): the calendar's own day now; a locked
  lantern tapped in Build while an ended event of its kind shows said "next in 2028" for a year already over: the stall
  or the next year now; fast fertiliser on an event crop says its own token ("their moon lanterns come at their own
  pace", never "tokens"); a tester's two kinds harvested together, each token's sum.
- **The pictures:** the pomelos' and the Moonlit pomelo's crowns read as see-through rings: full crowns now; the Moonlit
  pomelos clear moon-blue (they read as white balls); the moon palace's hall bigger, two red-and-gold roofs (it read as
  a red box). Second sheet 289 KB of 300.
- **Data:** an event kind's money can never be gold, gems or acorns (a check: its end turns it all into gold).
- **Tests added:** Node: the cycles by value (2033 coral, 2037 ruby, 2039 jade again, every year its own colour), the
  amber words, the tester's festival day, the ended-event lantern, the mortar rabbit's registry, collision and size;
  SQL: the above, 2037's ruby filled in by the database, update 88's guard and privileges; steps101's locked count (45:
  7g's 14 were never added to it), steps114's seeds back at their tokens' worth, steps119's count and 44 px.
- **Docs:** SETUP-ONLINE (update 88, "59 to 88"), TESTING (the farm's row to steps121, "38 to 88"), UI.md (the count),
  PROJECT.md's date; the 7f and 7g contracts point to what was built where it changed (100 KB models, `zodiac` kept,
  Claim not Open, a tester's switch resets).

**The Build tray, timed on a phone** (7f's and 7g's contracts; Major, the product owner's go): the tray drew every
Outdoors thing's picture one after another by loading its whole model, the event things last: 28 of them, about 2.1 MB
(about 1 MB more each event). The test browser draws with a software graphics card (about 5 s a picture: 18 of 74 in
95 s), so it can't stand in for a phone's timing. Fixed the way that makes the time not matter: the 28 event things'
tray pictures made once in Blender (`tools/blender/tray_pictures.py`: the tray's own view, 128 px WebP, 2 to 3 KB each,
about 75 KB in all), named in the registry (`thumb`) and shown at once; their models load only when placed. Checked:
Node (all 28, WebP, at most 8 KB), steps101 (the tray shows them at once), steps61.

**Left, written down (what each means for players):**
- **Ruby (2037) and lilac (2038) rabbit lanterns, the snake (2037) and horse (2038)** sit locked in Build ("next in
  2037") until those years' calendar rows are added (the model's check fails from 2034 as the reminder).
- **A third event** means changing these by hand: the trigger filling each year's keepsake (only two kinds), the page's
  `keepsakeOf`, `lanternWhere`'s fallback days, `yearLine`, `RABBIT_COLOURS` in three places, the field's styles 1 to 5,
  `farm_event_prices` read in one go (800 of 1,000 rows), and the "three years ahead" check, which looks at the latest
  year of any kind (a third kind with later rows would hide Lunar New Year running out).
- **Seeds given free by a step** come back at the Shop's price at the end (as since update 76): a few a year, kept as is.
- **The lanterns' 4 flat-colour materials** (4 draw calls each; ASSET_GUIDELINES' palette texture): a placed lantern
  costs 4 draws of the phone's 150. Worth one palette texture each later.
- **Picture memory:** the field pieces' sheet decodes to about 15 MB, the farm window about 45 MB of pictures on a
  phone; sheet 2 has 11 KB left (the next event's crops need a third sheet); the coat alone in a new row (about 0.9 MB).
- **Tester only:** a mixed harvest's sentence; Reset gives back the premium gems and keeps the things.
- **Dead code:** `farm_act` still adds up `lan_all` and `late_gold` (nothing reads them); `farm_event_lantern_gold`
  has no callers. (Removed in stage 7h, update 89.)
- **Out of order by hand:** running update 83 after 86 empties Mid-Autumn's `thing` until 86 runs again (SETUP-ONLINE
  says to run every later update after an older one).
- **Small:** the server's wrong-animal message says "a alpaca" (only a hand-made call); "Not enough moon_lanterns."
  only in a race (the page greys Buy out); Build lists the zodiac "Rabbit lantern" beside Mid-Autumn's "Jade rabbit
  lantern"; old sheet files (`farm_sprites_2_44/46.png`, `farm_field_decos_59.png`) still served.

**Undoing it:** the page is a `git revert` of its commits; the server's changes stay (`farm_event_kinds`, the moon
lanterns money, the `animal`/`colour`/`thing` columns and their trigger, the field's five styles, the rows, update 88's
helpers and check, and everything players earned), undone only by a new forward update, never by deleting a migration.
A plain revert would also delete the Mid-Autumn banners and the lantern models while the server still gives
`garden.event_rabbit_*`: revert the page code only, keeping the assets.

**Live:** updates 83 to 87's "Supabase Preview" checks passed after each push (and the live models answered); 88 is
checked the same way after its push.

**Tests:** SQL 1,210 in order and 1,173 with every update first; the model 4,721; Node 373; pages steps61, steps101,
steps114 to 121; `npm run check` 14 of 14.

**Signed off by the product owner, 30 December 2026** (stages 7f and 7g finished, with the tray pictures).

## Result: stage 7h (the tidy-up, update 89)

Built as its contract says (30 December 2026, the product owner's "yes build it"):
- **Words:** "Not enough moon lanterns." (`farm_pay`: an event's money by `farm_event_kinds.token_many`, any other
  money's underscores as spaces) and "The moonlight coat is for an alpaca." (`farm_animal_coat`); both, and "The %
  comes from the premium side's steps.", now on the page's list (`friendlyError`), so players see them, not
  "Something went wrong".
- **Unused code:** `farm_event_lantern_gold` dropped; the latest `farm_act` (85's) copied without `lan_all` and
  `late_gold`.
- **Old sheets:** 11 deleted (about 1.8 MB); `farm_field_decos_59.png` and `farm_sprites_2_46.png` kept (the ones just
  replaced); `farm_sprites.py`'s `tidy_sheets` deletes older ones from now on. (The plain `event_midautumn.webp` was a
  copy of the jade banner: copied again from the new one.)
- **The 28 event things:** one material each, `k.painted_bands` (sunrise_kit.py): four families
  (`zodiac_lantern_paint`, `ma_rabbit_lantern_paint` with the mortar rabbit, `ma_post_paint`, `event_things_paint`),
  each a colour picture (4 × 256 px, each part shaded darker at its foot to lighter at its top, faint paper ribs: about
  1 KB) and a glow picture (about 0.3 KB). As built, the colour bands are a soft shade per part rather than mottled:
  4 px wide bands read the same and keep the pictures tiny. Every file smaller than before (the dragon 99 to 89 KB, a
  rabbit 95 to 82 KB, the lion 147 to 124 KB). Triangles and collision unchanged (the collision file's shapes
  identical: only its fingerprints changed). The 28 tray pictures and the 25 banners made again; looked at side by
  side with the old ones: the same colours, the paper glowing as before, each part softly shaded.
- **Also:** `assets.js` frees a swapped material's glow picture as well as its colour picture.
- **The stage review** (one fresh reviewer: no Blocker, no Major): the parts made last read their height before their
  world position was worked out (`painted_bands` now updates it first: the models built again); the page's message list
  checked by Node (the words shown, a raw error still hidden); the test fake reads the money's word as the server does;
  the contract's numbers as built. Left: far off, the smaller copies of a picture blend a band's edge into the next
  (a 3 px gap each side; not seen in the tray or banners).

**Tests:** SQL 1,216 in order and 1,179 with every update first (update 89's section: the five money words, "an
alpaca" and "a sheep", the dropped function, `farm_act`'s source, privileges, the guard); Node 376 (with the page's message list) (each event thing's
one painted material and its pictures' sizes, the sheets); the numbers model 4,721; pages steps101 (38), steps114
(40), steps121 (10); `npm run check` 14 of 14; tsc clean.

**Undoing it:** the page and models are a `git revert`; update 89's functions stay until a new forward update puts
the old ones back (nothing a player has depends on them).

**Signed off by the product owner, 30 December 2026.**

## Where it comes from

- The product owner's two guides to QQ Classic Farm (the 2026 mini-game: systems, numbers, monetisation), 21 December
  2026; version 1's research (git 3d3ca42: Hay Day, World of Warcraft's rested bonus, Honkai: Star Rail's reserve,
  Stardew Valley, Neopets, Grow a Garden).
- Economy: Daniel Cook, [Value chains](https://lostgarden.com/2021/12/12/value-chains/); PocketGamer.biz, [wither and
  daily rewards](https://www.pocketgamer.biz/how-f2p-designers-should-balance-wither-and-daily-rewards).
- QQ Farm and Happy Farm: [GamesBeat](https://gamesbeat.com/china-qq-farm-happy-farm-games/); Marketplace, [the 2009
  rename to "pick"](https://www.marketplace.org/2009/12/18/get-your-hands-my-carrots); [TechCrunch on the 2009
  rules](https://techcrunch.com/2009/12/16/chinese-government-police-social-games).
- Friends: Animal Crossing's [visitors](https://www.gamesradar.com/your-friends-cant-destroy-your-animal-crossing-new-horizons-island);
  Grow a Garden 2's [protections](https://progameguides.com/roblox/how-to-steal-and-defend-in-grow-a-garden-2-pvp-base-protection-tips/);
  Ikariam's [vacation mode](https://ikariam.fandom.com/wiki/Vacation); second accounts in social games ([AOL,
  2010](https://www.aol.com/2010/07/19/are-social-gamers-messing-up-facebooks-user-stats/)).
- Children and money: Australian Classification, [gambling content in games (2024)](https://www.classification.gov.au/about-us/media-and-news/news/new-classifications-for-gambling-content-video-games);
  OAIC, [Children's Online Privacy Code](https://www.oaic.gov.au/privacy/privacy-registers/privacy-codes/childrens-online-privacy-code);
  eSafety, [Safety by Design](https://www.esafety.gov.au/industry/safety-by-design); ICO Children's Code, [standard
  5](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/age-appropriate-design-a-code-of-practice-for-online-services/5-detrimental-use-of-data/),
  [standard 13](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/age-appropriate-design-a-code-of-practice-for-online-services/13-nudge-techniques/)
  and [tips for games designers](https://ico.org.uk/for-organisations/childrens-code-hub/top-tips-for-games-designers-how-to-comply-with-the-children-s-code);
  the European Commission's [DSA guidelines for minors](https://digital-strategy.ec.europa.eu/en/library/commission-publishes-guidelines-protection-minors);
  the Digital Fairness Act proposal ([Game Developer](https://www.gamedeveloper.com/business/european-union-proposes-digital-fairness-act-which-could-have-major-effects-on-game-development));
  the KIDS Act proposal ([PocketGamer.biz](https://www.pocketgamer.biz/daily-log-in-bonuses-and-activity-streaks-under-threat-in-eu-kids-act/));
  the CPC Network's [principles on in-game currencies](https://esportslegal.news/wp-content/uploads/2025/03/Key-principles-on-in-game-virtual-currencies.pdf);
  the FTC on [Genshin Impact](https://ftc.gov/business-guidance/blog/2025/01/level-tips-businesses-ftcs-settlement-genshin-impact-developer-hoyoverse)
  and [Fortnite](https://www.npr.org/2022/12/19/1144119348/fortnite-epic-games-ftc-child-privacy-dark-patterns-deceptive-design);
  Apple's [App Review Guidelines 1.3](https://developer.apple.com/app-store/review/guidelines/); China's [odds
  disclosure](https://www.engadget.com/2016/12/12/china-forces-game-producers-to-reveal-loot-box-odds/); Petrovskaya
  and Zendle, [Predatory Monetisation?](https://link.springer.com/article/10.1007/s10551-021-04970-6); Halo Infinite's
  [passes that never expire](https://www.pcgamer.com/halo-infinite-wont-feature-loot-boxes-and-its-battle-passes-last-forever).
- The server: Stripe, [idempotent requests](https://docs.stripe.com/api/idempotent_requests); Modern Treasury,
  [immutable ledgers](https://www.moderntreasury.com/journal/enforcing-immutability-in-your-double-entry-ledger);
  Gambetta, [client-server game architecture](https://www.gabrielgambetta.com/client-server-game-architecture.html).
- Accessibility: WCAG 2.2 [2.5.7 Dragging](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements) and [4.1.3
  Status messages](https://www.w3.org/WAI/WCAG22/Understanding/status-messages); WAI-ARIA's [grid
  pattern](https://www.w3.org/WAI/ARIA/apg/patterns/grid/); the [Game Accessibility
  Guidelines](https://gameaccessibilityguidelines.com/basic/).

## History

- **Version 1** (approved 21 December 2026, then replaced): the farm in 2D with Sunrise coins, a market "room" saving
  up 3 days, 18 crops to level 28, 18 plots, picking 1 fruit, weeds that only help, no ranch, no pets' trips, no
  events, children's limits; reviewed twice (design, industry) and its tasks once; its started code removed at the
  product owner's request. Kept from it: the 2D farm screen and 3D mirror, seeds bought in the Shop into a seed bag,
  the quests' day (midnight Sydney), the room idea (now for the Sunrise coin exchange), the farm's mark in the island.
- **Version 2** (21 December 2026): everything from QQ Classic Farm's guide (A to O), items 1 to 6 back, gems and farm
  gold. 22 December: the product owner's answers (the model, "pick", the stage order); the numbers worked out; the two
  PRD reviews taken in (what they changed: "PRD review" above).

**The task review** (22 December 2026) changed four things here: the coins window's Seeds tab goes (the farm has its
own Shop); lifetime totals (`farm_totals`) for the main tasks; one read of the farm's tables (`farmRows`); `farm_now()`
the only clock (days as dates).

Tasks: [GARDEN_FARM_TASKS.md](GARDEN_FARM_TASKS.md) (stage 2a's).

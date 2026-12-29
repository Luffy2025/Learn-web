# The Farm: tasks

The tasks for [GARDEN_FARM_PRD.md](GARDEN_FARM_PRD.md) (version 2, reviewed 22 December 2026) and decision
[0011](../decisions/0011-the-farm.md). Stage 1 is [CORE_GARDEN_PRD.md](CORE_GARDEN_PRD.md)'s (built, committed
3d3ca42); this file starts at stage 2a. (Version 1's tasks, replaced: "History" at the end.)

## How the work runs

One task at a time: read what it touches → code → its test → tick it on the board, one line in the log. No review per
task (this list got one review first). The product owner asked to go through without stopping (22 December 2026:
"review the plan, write the tasks, review the tasks, then code: no need to stop"; "ok keep going"); the stops left:
the end of stage 2a (the stage review of the whole stage, fixes, tests again, the Result; the product owner runs
update 38 and approves; one commit, when asked), anything that changes the PRD or the design (said in the log), a test
failing twice for the same reason (not a known flaky one). World browser tests one at a time (`tests\run.ps1 -names X
-parallel 1`). Never JS `String.replace` with a replacement holding `$$` on SQL (it becomes `$`): split/join.

## The board

| Stage | Tasks | Status |
|---|---|---|
| 2a The farm in 2D | T2a.1 ☑ · T2a.2 ☑ · T2a.3 ☑ · T2a.4 ☑ · T2a.5 ☑ · T2a.6 ☑ · T2a.7 ☑ · T2a.8 ☑ · T2a.9 ☑ · T2a.10 ☑ · T2a.11 ☑ · T2a.12 ☑ · T2a.13 ☑ · T2a.14 ☑ · T2a.15 ☑ | ☑ (built and reviewed: for the product owner) |
| 2b The field in 3D | T2b.1 ☑ · T2b.2 ☑ · T2b.3 ☑ · T2b.4 ☑ · T2b.5 ☑ · T2b.6 ☑ · T2b.7 ☑ · T2b.8 ☑ · T2b.9 ☑ | ☑ (built and reviewed: for the product owner) |
| 2c The slanted field | T2c.1 ☑ · T2c.2 ☑ · T2c.3 ☑ · T2c.4 ☑ · T2c.5 ☑ · T2c.6 ☑ | ☑ (built and reviewed: for the product owner) |
| 3a Friends' farms | T3a.1 ☑ · T3a.2 ☑ · T3a.3 ☑ · T3a.4 ☑ · T3a.5 ☑ · T3a.6 ☑ · T3a.7 ☑ · T3a.8 ☑ | ☐ (built: the stage review, then the product owner's try) |
| 3b Picking, tricks, rest, dogs | T3b.1 ☑ · T3b.2 ☑ · T3b.3 ☑ · T3b.4 ☑ · T3b.5 ☑ · T3b.6 ☑ · T3b.7 ☑ · T3b.8 ☑ · T3b.9 ☑ · T3b.10 ☑ · T3b.11 ☑ | ☑ (built and reviewed: for the product owner) |
| 3c Invites, welcome back, the Farm card | T3c.1 ☑ · T3c.2 ☑ · T3c.3 ☑ · T3c.4 ☑ · T3c.5 ☑ · T3c.6 ☑ · T3c.7 ☑ · T3c.8 ☑ | ☑ (built and reviewed: for the product owner) |
| 4a Soil, luck, fast fertiliser | T4a.1 ☑ · T4a.2 ☑ · T4a.3 ☑ · T4a.4 ☑ · T4a.5 ☑ · T4a.6 ☑ · T4a.7 ☑ · T4a.8 ☑ · T4a.9 ☑ · T4a.10 ☐ | ☑ (built and reviewed: the product owner's go for update 42 and `main`) |
| 4b Grades 2 and 3's crops | T4b.1 ☑ · T4b.2 ☑ · T4b.3 ☑ · T4b.4 ☑ · T4b.5 ☑ · T4b.6 ☑ · T4b.7 ☑ | ☑ (built and reviewed: the product owner's try; update 43 with 42) |
| 4c Rare seeds, golden crops, the crop book | T4c.1 ☑ · T4c.2 ☑ · T4c.3 ☑ · T4c.4a ☑ · T4c.4b ☑ · T4c.5 ☑ · T4c.6 ☑ · T4c.7 ☑ · T4c.8 ☑ · T4c.9 ☑ · T4c.10 ☐ | ☑ (built and reviewed: the product owner's try; update 44 with 42 and 43) |
| H Planting from the hotbar | TH.1 ☑ · TH.2 ☑ · TH.3 ☑ · TH.4a ☑ · TH.4b ☑ · TH.4c ☑ · TH.5 ☑ · TH.6 ☐ | ☑ (built and reviewed: the product owner's try) |
| 4d Precious crops (and the groundwork) | T4d.1 ☑ · T4d.2 ☑ · T4d.3 ☑ · T4d.4 ☑ · T4d.5 ☑ · T4d.6 ☑ · T4d.7a ☑ · T4d.7b ☑ · T4d.7c ☑ · T4d.8 ☑ · T4d.9 ☑ · T4d.10 ☐ | ☑ (built and reviewed: the product owner's try; update 45 with 42 to 44) |
| 4e The big bed and giant crops | T4e.1 ☑ · T4e.2 ☑ · T4e.3 ☑ · T4e.4 ☑ · T4e.5 ☑ · T4e.6 ☑ · T4e.7 ☑ · T4e.8 ☑ · T4e.9 ☑ · T4e.10 ☑ · T4e.11a ☑ · T4e.11b ☑ · T4e.11c ☑ · T4e.12 ☑ · T4e.13 ☑ · T4e.14 ☐ | ☑ (built and reviewed: the product owner's try of 4d and 4e; update 46 with 42 to 45) |
| L No daily limits | TL.1 ☑ · TL.2 ☑ · TL.3 ☑ · TL.4 ☑ · TL.5 ☑ · TL.6 ☑ · TL.7 ☐ | ☑ (built and reviewed: the product owner's try; update 47 with 42 to 46) |
| S1 The Shop's tabs and cards | TS1.1 ☑ · TS1.2 ☑ · TS1.3 ☑ · TS1.4 ☑ · TS1.5 ☑ · TS1.6 ☑ · TS1.7 ☐ | ☑ (built and reviewed: the product owner's try; no update) |
| S2 The Rare tab, special plants, the plant of the day | TS2.1a ☑ · TS2.1b ☑ · TS2.2 ☑ · TS2.3 ☑ · TS2.4 ☑ · TS2.5a ☑ · TS2.5b ☑ · TS2.5c ☑ · TS2.6 ☑ · TS2.7a ☑ · TS2.7b1 ☑ · TS2.7b2 ☑ · TS2.7c ☑ · TS2.8 ☑ · TS2.9 ☑ · TS2.10 ☑ · TS2.11 ☐ | ☑ (built and reviewed: the product owner's try with updates 42 to 48) |
| S3 Marigolds, the clover patch, the lantern tree | TS3.1 ☑ · TS3.2 ☑ · TS3.3 ☑ · TS3.4 ☑ · TS3.5 ☑ · TS3.6 ☐ | ☑ (built and reviewed: the product owner's try with update 48) |
| 5a1 The paddock, grass, chickens and ducks | T5a1.1 ☑ · T5a1.2 ☑ · T5a1.3 ☑ · T5a1.4 ☑ · T5a1.5 ☑ · T5a1.6 ☑ · T5a1.7 ☑ · T5a1.8 ☑ · T5a1.9 ☑ · T5a1.10 ☑ · T5a1.11a ☑ · T5a1.11b ☑ · T5a1.11c ☑ · T5a1.12 ☑ · T5a1.13 ☑ · T5a1.14 ☐ | ☑ (built and reviewed: the product owner's try with updates 42 to 49) |
| 5a2 Sheep, cows, pigs, alpacas and room | T5a2.1 ☑ · T5a2.2 ☑ · T5a2.3 ☑ · T5a2.4 ☑ · T5a2.5 ☑ · T5a2.6 ☑ · T5a2.7 ☑ · T5a2.8 ☑ · T5a2.9 ☑ · T5a2.10 ☐ | ☑ (built and reviewed: the product owner's try with update 50) |
| 5b1 Long grass, giant goods, acorns, the merchant's rare seeds | T5b1.1 ☑ · T5b1.2 ☑ · T5b1.3 ☑ · T5b1.4 ☑ · T5b1.5 ☑ · T5b1.6 ☑ · T5b1.7 ☑ · T5b1.8 ☑ · T5b1.9 ☑ · T5b1.10 ☐ | ☑ (built and reviewed: the product owner's try with update 51) |
| 5b2 Paddock decorations | T5b2.1 ☑ · T5b2.2 ☑ · T5b2.3a ☑ · T5b2.3b ☑ · T5b2.4a ☑ · T5b2.4b ☑ · T5b2.5a ☑ · T5b2.5b ☑ · T5b2.6 ☑ · T5b2.7 ☑ · T5b2.8 ☑ · T5b2.9 ☐ | ☑ (built and reviewed: the product owner's try with update 52) |
| M The merchant at random times, the testers' panel | TM.1 ☑ · TM.2 ☑ · TM.3 ☑ · TM.4a ☑ · TM.4b ☑ · TM.5 ☑ · TM.6a ☑ · TM.6b ☑ · TM.7 ☑ · TM.8 ☐ | ☑ (built and reviewed: main first, then update 53) |
| 5b3a The core's earned things, six farm things for Build | T5b3a.1 ☑ · T5b3a.2 ☑ · T5b3a.3 ☑ · T5b3a.4 ☑ · T5b3a.5 ☑ · T5b3a.6 ☑ · T5b3a.7 ☑ · T5b3a.8 ☑ · T5b3a.9 ☑ · T5b3a.10 ☑ · T5b3a.11 ☐ | ☑ (built and reviewed: the product owner's try with update 55) |
| 5b3b The rare looks | T5b3b.1 ☑ · T5b3b.2 ☑ · T5b3b.3 ☑ · T5b3b.4 ☑ · T5b3b.5 ☑ · T5b3b.6 ☑ · T5b3b.7 ☑ · T5b3b.8 ☑ · T5b3b.9 ☐ | ☑ (built and reviewed: the product owner's try with update 56) |
| 5c1 Brushing and feeding (friends on the ranch) | T5c1.1 ☑ · T5c1.2 ☑ · T5c1.3 ☑ · T5c1.4 ☑ · T5c1.5 ☑ · T5c1.6 ☑ · T5c1.7 ☑ | ☑ (built, reviewed, on main; update 57 run) |
| 5c2 Weeds and bugs that reward both | T5c2.1 ☑ · T5c2.2 ☑ · T5c2.3a ☑ · T5c2.3b ☑ · T5c2.4 ☑ · T5c2.5 ☑ · T5c2.6 ☑ · T5c2.7 ☐ | ☑ (built and reviewed: this page on main first, then update 58) |
| A The admin panel (Me, a player, everyone) and big messages | TA.1a ☑ · TA.1b ☑ · TA.2 ☑ · TA.3 ☑ · TA.4 ☑ · TA.5 ☑ · TA.6 ☑ · TA.7 ☑ · TA.8 ☐ | ☑ (built and reviewed: this page on main first, then update 58 if not yet, then 59) |
| P Picking every plant, guard berries | TP.1 ☑ · TP.2 ☑ · TP.3 ☑ · TP.4a ☑ · TP.4b ☑ · TP.5 ☑ · TP.6a ☑ · TP.6b ☑ · TP.7 ☑ · TP.8 ☐ | ☑ (built and reviewed: this page on main first, then update 60 after 59) |
| 5c3 Mosquitoes, the same way (update 61) | T5c3.1 ☑ · T5c3.2 ☑ · T5c3.3a ☑ · T5c3.3b ☑ · T5c3.4 ☑ · T5c3.5 ☑ · T5c3.6a ☑ · T5c3.6b ☑ · T5c3.7 ☑ · T5c3.8 ☐ | ☑ (built and reviewed: this page on main first, then update 61 after 59 and 60) |
| 5d Grade 4's crops (update 62) | T5d.1 ☑ · T5d.2 ☑ · T5d.3a ☑ · T5d.3b ☑ · T5d.4 ☑ · T5d.5 ☑ · T5d.6 ☑ · T5d.7 ☑ · T5d.8 ☐ | ☑ (built and reviewed: this page on main first, then update 62 after 59 to 61) |
| 6a1 Pet trips and the album, two places (update 63) | T6a1.1 ☑ · T6a1.2 ☑ · T6a1.3a ☑ · T6a1.3b ☑ · T6a1.4 ☑ · T6a1.5 ☑ · T6a1.6 ☑ · T6a1.7a ☑ · T6a1.7b ☑ · T6a1.8 ☑ · T6a1.9 ☑ · T6a1.10 ☐ | ☑ (built and reviewed: this page on main first, then update 63 after 59 to 62) |
| 6a2 The other six places (update 64) | T6a2.1 ☑ · T6a2.2a ☑ · T6a2.2b ☑ · T6a2.3 ☑ · T6a2.4 ☑ · T6a2.5 ☑ · T6a2.6 ☐ | ☑ (built: main runs 63 then 64 by itself) |
| 6b1 Souvenirs (update 65) | T6b1.1 ☑ · T6b1.2 ☑ · T6b1.3a ☑ · T6b1.3b ☑ · T6b1.4 ☑ · T6b1.5 ☑ · T6b1.6a ☑ · T6b1.6b ☑ · T6b1.7 ☑ · T6b1.8 ☑ · T6b1.9 ☑ · T6b1.10 ☑ | ☑ (built and reviewed: main when the product owner says; Supabase's link runs 65) |
| 6b2 Travel crops (update 66) | T6b2.1 ☑ · T6b2.2 ☑ · T6b2.3 ☑ · T6b2.4 ☑ · T6b2.5a ☑ · T6b2.5b ☑ · T6b2.6 ☑ · T6b2.7 ☑ · T6b2.8 ☑ · T6b2.9 ☑ · T6b2.10 ☑ · T6b2.11 ☐ | ☑ (built and reviewed: "merge to main" runs 65 and 66 by Supabase's link) |
| 6c1 Swapping spare postcards (update 67) | T6c1.1 ☑ · T6c1.2 ☑ · T6c1.3a ☑ · T6c1.3b ☑ · T6c1.3c ☑ · T6c1.4 ☑ · T6c1.5a ☑ · T6c1.5b ☑ · T6c1.6 ☑ · T6c1.7 ☑ | ☑ (built and reviewed: on main, Supabase's link runs 67) |
| 6t Travel food (update 68) | T6t.1 ☑ · T6t.2 ☑ · T6t.3 ☑ · T6t.4a ☑ · T6t.4b ☑ · T6t.5 ☑ · T6t.6 ☑ · T6t.7 ☑ · T6t.8 ☑ · T6t.9 ☑ | ☑ (built and reviewed: on main, Supabase's link runs 68) |
| F1 The audit's fixes, part 1 (update 69) | TF1.1 ☑ · TF1.2 ☑ · TF1.3 ☑ · TF1.4 ☑ · TF1.5 ☑ · TF1.6 ☑ · TF1.7 ☑ | ☑ (27 Dec 2026: update 69) |
| F2 The audit's fixes, part 2 (update 70) | TF2.1 ☑ · TF2.2 ☑ · TF2.3 ☑ · TF2.4 ☑ · TF2.5 ☑ | ☑ (27 Dec 2026: update 70) |
| 6c2 Trips together (update 71, after F1 and F2; rewritten for travel food before its code) | T6c2.1 ☑ · T6c2.2 ☑ · T6c2.3a ☑ · T6c2.3b ☑ · T6c2.4a ☑ · T6c2.4b ☑ · T6c2.5 ☑ · T6c2.6 ☑ · T6c2.7 ☑ · T6c2.8 ☑ | ☑ (27 Dec 2026: update 71) |
| 6d Grade 5's crops (update 72) | T6d.1 ☑ · T6d.2 ☑ · T6d.3a ☑ · T6d.3b ☑ · T6d.4 ☑ · T6d.5 ☑ · T6d.6 ☑ · T6d.7 ☑ | ☑ (27 Dec 2026: update 72) |
| 7a Achievements and trophies (update 73) | T7a.1 ☑ · T7a.2 ☑ · T7a.3 ☑ · T7a.4 ☑ · T7a.5 ☑ · T7a.6 ☑ · T7a.7 ☑ | ☑ (28 Dec 2026: update 73) |
| 7b1 Decorating your field: four spots, their first styles (update 74) | T7b1.1 ☑ · T7b1.2 ☑ · T7b1.3 ☑ · T7b1.4 ☑ · T7b1.5 ☑ · T7b1.6 ☑ · T7b1.7 ☑ · T7b1.8 ☑ | ☑ (29 Dec 2026: update 74) |
| 7b2 The field's other eight decorations (update 75) | the models, the pieces, the glow, update 75, the tests (as 7b1's tasks, rows added) | ☑ (29 Dec 2026: update 75) |
| 7c1 Events: the calendar, Lunar New Year, the free side (update 76) | T7c1.1 ☑ · T7c1.2 ☑ · T7c1.3 ☑ · T7c1.4 ☑ · T7c1.5 ☑ · T7c1.6 ☑ · T7c1.7 ☑ · T7c1.8 ☑ | ☑ (29 Dec 2026: update 76) |
| A2 The Admin panel's money as much as you like (update 77: the product owner's ask, 29 December 2026) | as asked | ☑ (29 Dec 2026: update 77) |
| 7c2a The premium side: the third look, the buy, the plants, the gate, the lion, the coat (update 78) | T7c2a.1 ☑ · T7c2a.2 ☑ · T7c2a.3 ☑ · T7c2a.4 ☑ · T7c2a.5 ☑ · T7c2a.6 ☑ · T7c2a.7 ☑ · T7c2a.8 ☑ | ☑ (29 Dec 2026: update 78) |
| 7c2b The premium side: the paddock's lanterns (update 79) | T7c2b.1 ☑ · T7c2b.2 ☑ | ☑ (29 Dec 2026: update 79) |
| 7d Grade 6's crops (update 80) | T7d.1 ☑ · T7d.2 ☑ · T7d.3 ☑ · T7d.4 ☑ · T7d.5 ☑ · T7d.6 ☑ | ☑ (29 Dec 2026: update 80) |
| 7e Grade 7's crops (update 81) | T7e.1 ☑ · T7e.2 ☑ · T7e.3 ☑ · T7e.4 ☑ · T7e.5 ☑ · T7e.6 ☑ | ☑ (29 Dec 2026: update 81) |

## Stage 2a: the farm in 2D

Order: the numbers and sums first (everything stands on them); the server next (the riskiest: money, saved data,
hidden rolls), in three parts; the page's calls and the pretend server; the garden feature moved onto the farm with
stage 1's play removed (so nothing sits on a half-removed garden); the farm screen, each part adding its checks to the
browser test (and its pretend-server calls) as it goes; the models and pictures; the phone tests and the rest; the
docs and the stage review.

**The field's layout** (R1): 4 plots wide and 6 deep, in four beds of 6 (2 across, 3 deep) in a 2 × 2 block: plot p
is in bed b = p ÷ 6 (at column 2 × (b mod 2), row 3 × (b ÷ 2)), spot s = p mod 6 (column s mod 2, row s ÷ 2). The 7th
plot is plot 6; plots are bought in order.

**Days and time**: the farm's functions read the time only through `farm_now()` (and `farm_day()`, the farm's day in
Sydney as a date, from it); days are written as dates (`2026-12-22`) everywhere (SQL, `grow.js`, the page); the SQL
test replaces `farm_now()` to move the clock; the pretend server has `FB.farmShift`.

**Where the page gets the tables**: `farmRows()` reads the four public tables (crops, levels, land, main tasks) once
when the farm opens; `grow.js` holds only the rules' numbers (stages, problems, fertiliser, saving days, the exchange,
the gift week, the start), never a table; the pretend server reads the model's `--json` copy
(`tests/pages/farm-rows.json`).

**The main tasks** (stage 2a's 20; each 10 gems, plus what's listed; counted by the lifetime totals, `farm_totals`):

| # | Words | What | How many | Plus |
|---|---|---|---|---|
| 1 | Plant your first seed | plant | 1 | 6 potato seeds |
| 2 | Harvest a crop | harvest | 1 | 2,000 gold |
| 3 | Sell 10 things | sell | 10 | 2,000 gold |
| 4 | Tend a crop (fix a weed, bug or dry patch) | tend | 1 | 3 bags of fertiliser |
| 5 | Buy 5 seeds in the Shop | buy | 5 | 3,000 gold |
| 6 | Reach level 3 | level | 3 | 5,000 gold |
| 7 | Buy your 7th plot | plots | 7 | 6 sunflower seeds |
| 8 | Harvest 20 crops | harvest | 20 | 5,000 gold |
| 9 | Grow 3 kinds of crop | kinds | 3 | 3 cabbage seeds |
| 10 | Use fertiliser | feed | 1 | 3 bags of fertiliser |
| 11 | Change farm gold into a Sunrise coin | exchange | 1 | 5,000 gold |
| 12 | Reach level 5 | level | 5 | 3 pumpkin seeds |
| 13 | Sell 200 things | sell | 200 | 10,000 gold |
| 14 | Have 9 plots | plots | 9 | 10,000 gold |
| 15 | Fix 20 weeds, bugs or dry patches | tend | 20 | 3 bags of fertiliser |
| 16 | Harvest 100 crops | harvest | 100 | 20,000 gold |
| 17 | Grow 6 kinds of crop | kinds | 6 | 6 tomato seeds |
| 18 | Reach level 8 | level | 8 | 20,000 gold |
| 19 | Have 12 plots | plots | 12 | 30,000 gold |
| 20 | Reach level 10 | level | 10 | 6 tulip seeds |

(A draft by the author from the PRD: the product owner can change the words or rewards; the numbers are in the model.)

### T2a.1 The numbers model in the checks, and what the server and page copy
- **Change**: `tools/farm-economy.mjs` gains, as data and exports: the **daily tasks** (3 a day by the farm's day number
  d (days since 2026-01-01): harvest [4, 6, 6][d mod 3] crops, plant [4, 6, 6][(d + 1) mod 3] seeds, sell [10, 15,
  20][(d + 2) mod 3] things), the **main tasks** (the 20 above), modelled (their gold, seeds and fertiliser paid when
  each is reached, as well as their gems); the **level rows** (1 to 100: XP to the next level and in all, level-up gold
  and gems, a daily task's gold and XP, the exchange's room a day), the **land rows**, grade 1's crop rows with
  `for_sale` (2a's 9), the start, the stages, the problem rules (loss 5% a problem, at most 25%), the fertiliser skip,
  the gift week (seeds: 6 of the newest crop open to you; bags: 3; gems: 10), the saving (7 days), the exchange.
  `--sql` prints update 38's literal rows (`insert … values`); `--json` everything for the Node checks and the pretend
  server. `package.json`'s `check` runs `node tools/farm-economy.mjs --check`.
- **Done when**: `npm run check` runs the model's checks (995 or more, about a second), still passing with the main
  tasks' rewards; `--sql` and `--json` print.
- **Test**: `npm run check`.
- **Size**: M

### T2a.2 The farm's sums (`grow.js`)
- **Change**: `js/world/features/garden/grow.js` gains the farm's sums (plain data, no page; the rules' numbers
  **copied** from the model), named apart from stage 1's (which stay until T2a.7 removes their users, so `tsc` keeps
  passing): `farmDay(ms)` (the farm's day, Sydney, as a date, by `Intl` parts), `progressAt(plot, crop, now)` and
  `stageAt` (`FARM_STAGES`: seed, sprout, young, growing, ripe at 10/30/60/100%), `ripeAt`, `problemsCome(plot, crop,
  now)`, `careKept(fruit, left)` (whole fruit), `feedSkip(plot, crop, now)` (the rest of the stage, at most 4 hours,
  once a stage), `levelOf(xp, levels)` (the levels rows passed in), `roomNow(room, at, perDay, now)` (7 days at most),
  `waiting(madeDay, today, claimed)` (the gifts and daily tasks of the last 7 days not yet claimed), `tasksOf(day)`,
  `taskDone(task, counts)` (the counts since its day), `cellOf(plot)` (the field's column and row), `short(n)` ("2.7M")
  and `full(n)` ("2,700,000"), `readyIn(ms)` ("in 2 h 10 min").
- **Done when**: `tests/node/garden.mjs` rewritten: each sum (stages, ripe, problems hidden then come, care rounding,
  fertiliser limits, levels across a boundary, the room filling and capped at 7 days, gifts and tasks waiting 7 days,
  tasks counted since their day, the field's cells, short and full numbers, "in 2 h 10 min", Sydney's midnight
  (daylight saving too)) **and** every number in `grow.js` checked against the model's `--json`.
- **Test**: `node tests/node/garden.mjs` (in `npm run check`).
- **Size**: M

### T2a.3 Update 38, part 1: the tables and `farm_get` (**risky: early**)
- **Change**: `supabase/updates/update-38-farm.sql`: drops update 37's garden functions and tables; makes the PRD's
  tables (`farm_crops`, `farm_levels`, `farm_land`, `farm_main_tasks` with the model's `--sql` rows, word for word;
  `farm_farms`, `farm_plots` (no select policy), `farm_items`, `farm_wallet`, `farm_ledger` (insert-only),
  `farm_counts`, `farm_totals`, `farm_claims`, `farm_requests`, `farm_pace`); every owner column `references profiles
  (id) on delete cascade`; RLS on, no direct writes; `farm_now()`, `farm_day()`; the helpers `farm_lock(me)` (the
  farm's row, `for update`: every write takes it first), `farm_pay(me, money, change, reason, request)` (wallet and
  ledger together; never below zero), `farm_give(me, item, n)`, `farm_json(me)` (the farm as the page sees it: plots
  brought up to date, only the problems that have come); `farm_get()` (your farm; made the first time with `insert … on
  conflict do nothing` then the lock: 6 plot rows, 6,000 gold (ledger "start"), the starter seeds; ledger rows past 90
  days, answers past a day and counts past 8 days cleared). `supabase/setup.sql`: update 37's section replaced by
  update 38's (split/join, never replace), its "start fresh" drops updated.
- **Done when**: `tests/sql/garden.mjs` (PGlite) sets up Supabase's grants for `authenticated` (schema usage; table
  privileges as Supabase gives them) and reads as `set role authenticated` with a `test.uid`; runs update 37 **then** 38
  (stand-ins for `quest_zone`, `auth.uid()` and update 31's coins); checks: a new farm (6 plots, 6,000 gold, the
  starter seeds; called twice: one farm); you can read your own wallet row (so a pass isn't a permission error); you
  can't read `farm_plots` or `farm_requests`, nor another person's wallet or ledger; `farm_get` shows no problem before
  it comes; deleting the profile deletes the farm. `tests/node/garden.mjs`: the model's `--sql` rows appear word for
  word in `update-38-farm.sql`.
- **Test**: `node tests/sql/garden.mjs` (with `npm i --no-save @electric-sql/pglite@0.2`); `npm run check`.
- **Size**: L by content (the tables and their first function only make sense together), kept to the tables and
  `farm_get`.

### T2a.4 Update 38, part 2: `farm_act` (plant, tend, harvest, dig, feed)
- **Change**: in update 38: the helpers `farm_count(me, what, n, day)` (the day's counts and the lifetime totals),
  `farm_pace_check`, `farm_answered(me, request)` / `farm_answer(me, request, answer)` (the answer kept a day);
  `farm_act(plots, what, crop, request)`: up to 24 of your plots, each once (repeats dropped); `plant` (a seed from the
  bag; the crop for sale and open at your level; problems chosen by the server's random and hidden), `tend` (problems
  that have come on crops still growing; XP 1 each up to 30 a day), `harvest` (ripe by `farm_now()`: the produce into
  the warehouse less the care loss in whole fruit, XP to a hundredth, the counts and `kind:` total; a plant that crops
  again starts its next crop), `dig` (before it sprouts: the seed back; the planted count taken back from the day it
  was planted), `feed` (a bag: the rest of the stage, at most 4 hours, once a stage); level ups from any XP (gold and
  gems through `farm_pay`, reasons "level 7"); does what it can and answers `{ farm, skipped: [{ plot, why }] }`; the
  answer kept for the request.
- **Done when**: `tests/sql/garden.mjs` adds: planting from the bag (none left, a plot not bought, above 23 or
  negative, an unknown crop, above your level: skipped with why); growing by a moved `farm_now()`; problems coming then
  tended (before ripe fixes; after ripe doesn't); harvesting with and without the loss (carrot: 8 fruit, 1 problem left
  → 8; 2 left → 7); a 3-crop plant (a test row) cropping again; digging (seed back only before the sprout; the count
  back); feeding (needs a bag; once a stage; at most 4 hours); a harvest-all where one isn't ripe (the rest done, that
  one skipped); a level up paying gold and gems; tending's daily XP limit; a resent request answered the same, done
  once; the rate limit; the ledger's sum equal to the wallet.
- **Test**: `node tests/sql/garden.mjs`.
- **Size**: M

### T2a.5 Update 38, part 3: the Shop, selling, land, the exchange, the gifts and tasks
- **Change**: in update 38: `farm_buy(crop, n, request)` (seeds for sale and open at your level; 1 to 99),
  `farm_sell(items, request)` (produce you have, for its price; the counts), `farm_buy_plot(request)` (the next plot:
  its level and price; a new plot row), `farm_exchange(n, request)` (within the room: farm gold through `farm_pay`, then
  update 31's `coins:` lock and `coin_ledger` +n, reason "From your farm"; answers your new Sunrise coins too),
  `farm_claim(what, request)` (`gift:<date>` and `task:<date>:<n>` only within the last 7 days and not before the farm
  was made; a task done by the counts since its day; `main` when the main task's total is reached; rewards through
  `farm_pay` and `farm_give`); `farm_json` adds the room, the gifts and tasks waiting with their progress, the main
  task.
- **Done when**: `tests/sql/garden.mjs` adds: buying seeds (gold down; not for sale, above your level, too poor, n out
  of range: refused); selling (gold up; more than you have, unknown or negative: refused); plots bought in order (level
  and gold checked; not past 24); the exchange (within the room, the room filling with the clock and capped at 7 days;
  Sunrise coins in `coin_ledger`; past the room or too poor: refused); the gift once a day, one from 8 days ago refused,
  one from before the farm refused; a daily task claimed after doing it two days later (counted since its day), not
  before it's done, not twice; the main task in order (counts since the farm began); a resent claim paid once; the
  ledger's sum equal to the wallet.
- **Test**: `node tests/sql/garden.mjs`; `npm run check`.
- **Size**: M

### T2a.6 The page's server calls and the pretend server's farm (rows, get, act)
- **Change**: `js/online/server.js`: update 37's garden calls (`gardenKinds`, `gardenPlants`, `gardenBasket`,
  `gardenStart`, `gardenClaimBed`, `gardenBuySeeds`, `gardenPlant`, `gardenWater`, `gardenHarvest`, `gardenPick`,
  `gardenRemove`, `gardenReturn`, `gardenSell`, `gardenNews`) replaced by `farmRows`, `farmGet`, `farmAct`, `farmBuy`,
  `farmSell`, `farmBuyPlot`, `farmExchange`, `farmClaim`, `farmNow`. `tests/pages/fake.js`: `FAKE_GARDEN` replaced by
  `FAKE_FARM` with `farmRows`, `farmGet` and `farmAct` (as the SQL: the same answers, refusals and skips), using
  `grow.js`'s sums by a dynamic `import()` (fake.js is a classic script) and `tests/pages/farm-rows.json` (the model's
  `--json`, checked equal by `tests/node/garden.mjs`); `FB.farmShift` (the pretend clock), `FB.farmOff` (update 38 not
  run), `FB.coinsBroken`. (The other calls' pretend versions come with the screen parts that use them: T2a.11, T2a.12.)
- **Done when**: the calls are there; the pretend farm answers in the SQL's shapes (T2a.7 to T2a.10's tests use it).
- **Test**: `node tests/node/garden.mjs`; T2a.7's steps83.
- **Size**: M

### T2a.7 The garden feature on the farm; stage 1's 3D play out
- **Change**: `features/garden/index.js` holds **the one farm state** (`farmRows` and `farmGet` when the farm opens;
  every call's answer replaces it) and builds the screen's **context** (the farm calls, the state, `say`,
  `iconElement`, the server's clock, `coinsChanged(n)` → `game.owned.setCoins` and `owned:changed`); stage 1's play
  removed: `TOOLS`, `REACH`, `SPOT_REACH`, `GROWN`, `STAGE_MODEL`, `YOUNG`, `SPOTS`, `SOIL`, `RING`, `BED`, `plan`,
  `nearest`, `freeSpot`, `onSpot`, `taken`, `about`, `showButton`'s verbs, `act`, `showRing`, `plant`/`water`/
  `harvest`/`dig`, `reloadPlants`, `landCheck`, `starterBed`, `fillSeedShop`, `openSeedShop`, `openBasket`, `used`,
  `nameOf`, `asPlant`, `heard`'s plant use, `draw`, `spots`, `soilAt`, `topAt`, `shownAt`, the 60-second timer, the
  `tick` and `mode` hooks' garden work, `open()`'s `gardenKinds`/`gardenPlants`/`gardenStart`, `hotbar` and its exports
  (`hotbar`, `holdSlot`, `held`), `reload`, `plantsAt`, `available`; `grow.js`'s stage-1 exports; `draw.js` kept for 2b
  (its ring removed, its header saying so). The **Garden button**: on your home island in play (not in Build, not
  indoors, not a friend's island), opening the farm screen (`farm.js`: a first window with its ✕, filled in by T2a.8);
  with update 38 not run it opens and says kindly "The farm isn't ready on the server yet". `features/build/index.js`:
  `worldGardenSlots`, `worldGardenHotbar` and their hand-offs in `worldHotbarShow`/`worldHotbarUse`, `worldPlantsAt`
  and the `picture` export (only the seed shop used it) removed (the hotbar is props again); `build.js`: the rules that
  stop moving or deleting a bed with plants removed (`plantsAt`, `BEDS`' plant checks), the "dig them up first"
  messages gone. `features/coins`: the Seeds tab goes. `css/world.css`: the garden hotbar and basket styles
  (`.worldHotbar.garden*`, `.worldSlot[aria-pressed="true"]`, `.worldSlotCount`, `.worldSlot.seed img`,
  `.worldGardenBasket`, `.worldGardenItem*`, `.worldSeed*`) removed. `hello.html`: the import map's `farm.js`; the
  version bumped. `node tests/node/world-screen.mjs --update` (the Garden button's new rules; said in the log).
- **Done when**: `npm run check` and `tsc` pass; the hotbar is props again; the Garden button opens the (empty) farm
  window; nothing of stage 1's play is left (`grep -E "tool\.trowel|worldGardenSlots|fillSeedShop|worldSeedGrid|
  gardenReturn|gardenClaimBed|showRing|plantsAt|holdSlot|drawGarden|gardenPlants|worldSlotCount|picture:"` finds
  nothing in js/ and css/).
- **Test**: `npm run check`; steps69 (the props hotbar: back to its pre-garden version, `git show 9227ca0:tests/pages/
  steps69.js`); steps62 (adds: no Seeds tab); `tests/pages/steps83.js` rewritten, starting (computer, at home): the
  Garden button opens the farm window with its ✕; with `FB.farmOff` it says the farm isn't ready.
- **Size**: M (mostly removal)

### T2a.8 The farm screen: the window, the top bar, the field, keys, labels
- **Change**: `features/garden/farm.js` (takes the context, never `game`): the `<dialog id="worldFarm">` (large:
  `#worldFarm` in `css/dialogs.css`'s large list; a sheet on phones; its own ✕ (`.dialogX`, as `js/ask.js` makes them:
  ask.js only finds windows in `hello.html`); closing it, closing World or leaving the island unpauses World's 3D
  (`shown.pause`)); the top bar (farm level and its XP bar, farm gold short ("2.7M", read in full), gems); the field: a
  grid (`role="grid"`, one Tab stop, arrow keys between plots) of 24 plot cells in four beds, each with its picture (a
  coloured placeholder until T2a.13), what it needs (a Lucide icon **and** a word: `droplet` Dry, `leaf` Weeds, `bug`
  Bugs, `sparkles` Ripe; `js/icons.js` gains `bug`, `leaf`), "ready at 18:40" (the viewer's clock) and "in 2 h 10 min",
  and its label for screen readers ("Plot 4: potato, growing, ready at 18:40, in 2 h 10 min, weeds"); plots for sale
  show their price and level. `css/farm.css` (new, linked in `hello.html`): the three sizes, light and dark, 44 px;
  `noSheetPull` on the field.
- **Done when**: the farm opens with your field drawn and labelled; keys move between plots.
- **Test**: steps83 adds: 3D paused while the farm is open, unpaused on closing; the first farm (6 plots, 6,000 gold,
  the starter seeds in the state); the plots' labels; plots for sale with price and level; arrow keys move between
  plots.
- **Size**: M

### T2a.9 The farm screen: tapping, the seed picker, the live region
- **Change**: in `farm.js`: **tap does the obvious thing** (Enter too): empty: the seed picker from your seed bag (the
  last seed first; "Buy seeds" when the bag's empty, wired to the Shop in T2a.11); a problem: tend; ripe: harvest;
  growing: how it's doing; what you did shows at once, taps within 0.3 s go together in one `farmAct`, the answer puts
  the field right and says what was skipped; a polite live region says what happened (a harvest's total, a level up,
  a refusal) with focus kept.
- **Done when**: you can plant, tend and harvest by tapping and by keys; what happened is said.
- **Test**: steps83 adds: tap to plant (the seed bag down); the pretend clock; problems coming, tended; tap to harvest
  (the state's warehouse and XP up); 6 quick taps sent together (one call); Enter acts; the live region's words.
- **Size**: M

### T2a.10 The farm screen: tools, Tend all and Harvest all, fertiliser
- **Change**: in `farm.js`: the tools (seeds, trowel, fertiliser): **tap the tool, then tap plots** (WCAG 2.5.7), or
  drag it across plots (pointer events; `touch-action: none` on the field); **Tend all** and **Harvest all** (one call
  each); digging up with the trowel (asks first if it's growing: "Dig up the potato? Its seed comes back only before it
  sprouts."); feeding a growing crop (bags shown; "fed" once a stage); keys T and H for Tend all and Harvest all (World
  doesn't walk while a window's open: `walk.js`); reduced motion respected.
- **Done when**: tap-then-tap and dragging plant and dig many; the "all" buttons work; feeding works.
- **Test**: steps83 adds: tap-then-tap seeds across 3 plots; a drag across 3; Tend all; Harvest all (one not ripe:
  skipped, said); dig before and after sprouting; feed; T and H. `steps84` (phone upright): its first check, a drag
  across plots in the sheet doesn't scroll or close it.
- **Size**: M

### T2a.11 The farm screen: the warehouse, the Shop, land, the exchange
- **Change**: `features/garden/panels.js` (the same context; its line in the import map now): the **warehouse** (your
  seed bag, produce and fertiliser with their pictures; Sell one kind, Sell all produce; prices shown), the **Shop**
  (seeds for sale and open at your level with their labels ("once a day"), grow times and prices, Buy 1 / Buy 5 into the
  seed bag; the next plot with its level and price; Buy it), the **exchange** ("You can change up to 23 Sunrise coins
  now (1 for 1,000 farm gold)", a number to change, Change; the room fills over time and saves a week; the coin
  button's count through `coinsChanged`). The seed picker's "Buy seeds" opens the Shop. `fake.js`: `farmBuy`,
  `farmSell`, `farmBuyPlot`, `farmExchange` (as the SQL).
- **Done when**: selling, buying seeds and plots and changing gold into Sunrise coins all work and say what happened;
  refusals said kindly.
- **Test**: steps83 adds: sell (gold up); buy seeds (gold down, the seed bag); buy the 7th plot (level and gold); change
  5 Sunrise coins (the coin button's count up); past the room refused.
- **Size**: M

### T2a.12 The farm screen: tasks, the day's gift, level ups
- **Change**: in `panels.js`: **Tasks** (the main task with its progress and reward, Claim; the daily tasks of the last
  7 days still waiting, with progress, Claim each; "Tasks wait a week"), the **day's gift** (the week ahead shown; gifts
  waiting, Open), a **level up** (its gold and gems and the new crops, said in the live region and a small card), gems
  in the top bar (earned; "Gems: for later"). A coral dot on the Tasks button when something can be claimed (inside the
  farm only). `fake.js`: `farmClaim` (as the SQL).
- **Done when**: claiming the main task, a daily task, the gift, and a level up all work and say what happened.
- **Test**: steps83 adds: the gift opened (once); a daily task done then claimed; one from 2 days ago claimed after the
  clock moves; the main task claimed in order; a level up's card and gems.
- **Size**: M

### T2a.13 The potato, sunflower and pumpkin models, and the farm's pictures
- **Change**: `tools/blender/models/garden_growing.py` gains `crop_potato` (a leafy potato plant, a few potatoes at the
  soil), `crop_sunflower` (one tall sunflower, big leaves) and `crop_pumpkin` (a pumpkin on its vine with leaves), in
  the painterly storybook style (SUNRISE_NATURE_ART.md), origin at the soil, sized to a plot (SIZES.md: a plot is about
  0.5 m), `k.collide_none`, LOD as ASSET_GUIDELINES.md; `assets/world/registry.json` (tray false); `node tools/
  collide.mjs --report`. `tools/blender/farm_sprites.py`: renders the seed mound and the sprout (one cell each) and each
  of grade 1's crops ripe (stage 2b's three when their models come) from one camera (three-quarter view, soft light,
  transparent) at 192 px a cell into `assets/world/sunrise/farm_sprites.png` and `farm_sprites.json`; `farm.js` uses it
  (young and growing: the ripe picture at 55% and 80%, by CSS); the placeholders go.
- **Done when**: the glbs and the sheet made by the scripts; collide.json up to date; one close look at each new model
  in Blender beside the radish and cabbage (ASSET_GUIDELINES.md) and at the sheet beside its models; a Node check
  (`tests/node/garden.mjs`): every crop for sale has its cell; the PNG under 400 KB.
- **Test**: `npm run check` (with `node tools/collide.mjs --check`); the look batch.
- **Size**: M (models excluded)

### T2a.14 Phones, and the rest of the tests
- **Change**: `tests/pages/steps84.js` (phone upright: the farm as a sheet, every button 44 px and on the screen,
  nothing wider than the screen, the panels fit, the drag check from T2a.10) and `steps85.js` (phone sideways: the
  same; update 38 not run: the farm says so kindly; coins broken: the exchange says so) rewritten; steps61 run (Build
  without the garden's hand-offs); `docs/TESTING.md`'s rows (steps83 to 85, the garden row: `tests/sql/garden.mjs` after
  changing update 38, the model's checks).
- **Done when**: steps83, 84, 85, 61, 62, 69 pass one at a time (69's known rose-arch failure aside); `npm run check`.
- **Test**: those.
- **Size**: M

### T2a.15 The docs, then the stage review
- **Change**: `docs/WORLD-ARCHITECTURE.md`'s garden row (the farm, its files, update 38, decision 0011); `docs/UI.md`'s
  World paragraph (the Garden button and the farm window); `docs/PROJECT.md`'s file list (`css/farm.css`, the farm's
  files); `docs/SETUP-ONLINE.md`'s list of updates (36 to 38; 38 replaces 37); the PRD's "Result: stage 2a";
  `docs/design/CORE_GARDEN_TASKS.md` and `CORE_GARDEN_PRD.md` pointing here; a last `grep` for stage 1's leftovers
  (T2a.7's list; "update 37" in docs as current).
- **Done when**: the docs say what was built; then the stage review (a fresh reviewer: lenses 1 and 2, with security
  and data for update 38), its fixes, the tests for what the stage changed once more, the Result. The product owner
  runs update 38 in Supabase (it replaces update 37: their test garden goes) and tries the farm; one commit when they
  ask (no co-author line; never `CORE_SKY_AND_TIME_PRD.md`).
- **Size**: S

## Stage 2b: the field in 3D

(The product owner, 22 December 2026: "yes commit and keep going to 2b": stage 2a committed as 543454b. After the task
review, the product owner chose: **a smaller field** (new farm beds in the raised bed's timber style, plots about
0.8 m, walkable 0.8 m paths: 4.32 × 5.92 m as built; the crops fill their plots) and, when it's first placed, **trees,
rocks and flowers in its way move aside** (as World's ⋮ → Add the example garden does); you can move it in Build.)

Order: a pre-existing fault first (it decides which island is home); the field's model (the plants stand on it); the
server's read of a farm without making one; the plants in 3D (the riskiest: shared state, following the field); placing
the field; Build's rules; the three new crops; the budget, the look in the game and the tests; the docs and the stage
review. Each task adds its checks to steps83 as it goes; the stops: the end of the stage (the product owner runs
update 38 again (it's safe to run twice: it adds `farm_mine` and the three crops for sale) and tries it; one commit
when asked).

**The field** (`garden.farm_field`): four farm beds in a 2 × 2 block, 0.8 m paths between them; each bed 2 plots
across and 3 deep, a plot about 0.8 × 0.8 m inside a low timber frame; plot p in bed b = p ÷ 6 (left or right by b mod
2, back or front by b ÷ 2), spot s = p mod 6 (2 across, 3 deep): the 2D field's layout plot for plot (`cellOf`), its
places in the field's metres by `spotOf(plot)` (grow.js). One island thing (`a: "garden.farm_field"` and `ref: "f"`:
both, so no other thing can be made undeletable by a mark).

### T2b.1 Your own islands only
- **Change**: `js/online/server.js` `myWorlds()` reads only your islands (`owner` = you): with update 33's "friends'
  worlds" policy it also returned friends' islands you may visit, so a friend's older island could be taken as yours
  (World opens `worlds[0]`; the farm's home is the first). For the Result: a child whose first island was a friend's
  now gets their own.
- **Done when**: the query filters by owner (read through); `tsc` clean. (The pretend server already filters by owner,
  so no browser test can see it.)
- **Test**: `npx tsc -p tsconfig.json`.
- **Size**: S

### T2b.2 The farm field and the straw
- **Change**: `tools/blender/models/farm_field.py`: `farm_field` (four farm beds as above, in the raised bed's timber
  look (cove_beds.py's honey planks, corner posts, the soil a little under the rim), its collision made by hand
  (`k.collide_box`: each bed's frame solid, the 0.8 m paths walkable: the avatar needs 0.52 m)) and `plot_cover` (golden
  straw over one plot, about 0.8 × 0.8 m, a few cm thick, no collision); `assets/world/registry.json` ("Farm field",
  "Straw", tray false); `node tools/collide.mjs`. `grow.js` `spotOf(plot)` (a plot's centre in the field's metres) and
  `FIELD` (its size, its soil's height), with a Node check that `spotOf`'s order matches `cellOf` and every spot is
  inside the field. `docs/SIZES.md`: rows for the field, a plot, a crop, the straw.
- **Done when**: both made and looked at close up; collision up to date; the Node check.
- **Test**: `npm run check`.
- **Size**: M (models excluded)

### T2b.3 Reading your farm without making one
- **Change**: update 38 gains `farm_mine()` (your farm as `farm_get` answers it, or null with none: it makes nothing, so
  visiting World starts no farm; paced; `execute` for `authenticated` only); `server.js` `farmMine`; `fake.js` (null
  with no farm; with `FB.farmOff` it fails as the missing function would). setup.sql again.
- **Done when**: `tests/sql/garden.mjs` adds: `farm_mine()` null before the first `farm_get`, the farm after; `anon`
  can't call it.
- **Test**: `node tests/sql/garden.mjs`; `npm run check`.
- **Size**: S

### T2b.4 The plants in 3D (**risky: early**)
- **Change**: `features/garden/index.js`: on your home island, `farmMine()` when it opens (no farm, or update 38 not
  there: nothing in 3D, nothing said); **one farm state for the island** (kept when the window closes; the window and
  the 3D share it; every call's answer updates both; drawn again every minute from `started` (no server call), the
  server read again when the window opens); the field found (the first `garden.farm_field` marked `ref: "f"`; any
  other loses the mark); the plants drawn by plot and stage with `draw.js` (seed: the mound; sprout: the sprout; young
  and growing: the crop's model at 55% and 80%; ripe: the crop's model), **all 24 in full** (no stand-ins: a ripe crop
  never drawn as a sprout), on the field's soil at `spotOf` turned with the field (`footOf`); straw on unbought plots;
  the wiggle when tended; **following the field** (each frame, the one field's x, z, turn and height compared: drawn
  again when it moved: Build's drag, Undo, raising the ground); `isFarmBed(entry)`; hello.html's version bumped.
- **Done when**: what the farm window does shows on the right plot in 3D; the plants follow a moved field.
- **Test**: steps83 adds (a field put down by the test): plants on the right plots by stage (plot 1 back left, plot 7
  in the right-hand back bed, plot 24 front right: places worked out by hand, also after a quarter turn); straw on the
  unbought plots; the field moved: the plants follow. Then steps83, 84, 85 run again (2a's checks on the shared state).
- **Size**: M (at the limit)

### T2b.5 Placing the field
- **Change**: `js/world/land/farm-field.js` (plain data, Node-tested): `fieldSpot(island)` (the island's tiles, heights,
  things, cottage, door and the field's size in one): places round the cottage (beside it first, then in front away from
  its door's path, behind it last; turned square with it; then further out, to 24 m), every tile under the field land
  (not water, not a path) and level (within 0.1 m: the frame sits on the ground at its middle; 0.35 m, as first
  written, would have left a corner 0.35 m off the ground), no footprint of a thing that isn't nature (`thingsNear`), clear of the cottage's
  door and path; it gives the place and the nature things to move aside. The garden feature, in play only (never in
  Build), when you have a farm and no field: those things removed, the field added (with its size, `w`), saved; put
  back the same way when it's gone; none anywhere: the farm window says so ("Make room in Build").
- **Done when**: a Node check (`tests/node/world-land.mjs` or garden.mjs) finds a place on the starter island
  (`starterIsland()`), level and clear; steps83: a new farm's field by the cottage, saved with the island; a deleted
  field back on the next visit.
- **Test**: `npm run check`; steps83.
- **Size**: M

### T2b.6 Build's rules for the field
- **Change**: `features/build/build.js`: delete and copy refused for the farm's field (`ui.isFarm(e)`, from Build's
  index.js: `game.ask("garden").isFarmBed(e)`): "This is your farm's field: it stays. You can move it."; moving and
  turning allowed (the plants follow: T2b.4); Build's hint names it from the registry ("Farm field"). `docs/
  WORLD-ARCHITECTURE.md`'s saved data: the `ref` marks and their owners (`f`: the garden).
- **Done when**: Build won't delete or copy the field (button and key); moving it moves its plants; Undo puts both back.
- **Test**: steps83 adds those; steps61 (Build as before).
- **Size**: S

### T2b.7 The cress, spring onion and strawberry models, on sale
- **Change**: `garden_growing.py` gains `crop_cress`, `crop_spring_onion`, `crop_strawberry` (in the style of the others,
  sized to a 0.8 m plot, `k.collide_none`); registry (tray false); collide; their cells in the sprite sheet, the sheet
  made smaller (a palette PNG) to stay under 400 KB; the numbers model: stage 2b's crops `for_sale`; update 38's rows,
  `farm-rows.json`, setup.sql again; `tests/sql/garden.mjs`'s "not for sale yet" checks use a test row (cress is for
  sale now).
- **Done when**: the models made and looked at close up; the sheet has every crop for sale and is under 400 KB; the
  three in the Shop at their levels.
- **Test**: `npm run check`; `node tests/sql/garden.mjs`.
- **Size**: M (models excluded)

### T2b.8 The budget, the look in the game, the tests
- **Change**: steps83 adds: the field's worst case (24 plots, every kind, every stage) against the same island without
  it, on Low: at most 80,000 more triangles and 35 more draw calls (the field's own allowance, within PERFORMANCE.md's
  phone budget); an island saved with stage 1's raised bed keeps it (an ordinary bed, deletable) and the field goes
  round it; `FB.farmOff`: World opens, no field, nothing said. The in-game look (ASSET_GUIDELINES.md §10): the field and
  its crops beside the avatar at three distances, one batch of pictures. `docs/TESTING.md`'s steps83 row.
- **Done when**: steps83, 84, 85, 61, 62 pass one at a time; `npm run check`; the pictures looked at.
- **Test**: those.
- **Size**: M

### T2b.9 The docs, then the stage review
- **Change**: WORLD-ARCHITECTURE's garden row (the 3D field); UI.md (the field by your house); PROJECT.md's newest;
  the PRD's "Result: stage 2b".
- **Done when**: the docs say what was built; the stage review (a fresh reviewer: lenses 1 and 2, with 6 performance),
  its fixes, the tests for what changed once more, the Result. **Stop**: the product owner runs update 38 again and tries
  it; one commit when asked.
- **Size**: S

## Stage 2c: the slanted field

(The product owner, 22 December 2026, with a picture of QQ Farm's farm screen: "I kinda want the garden to look like
this"; asked: the farm window, and of the picture's parts the slanted field (plots in a diamond grid seen from above at
an angle, with tilled soil rows). Then: "yes commit 2b and keep going, no need to stop": stage 2b committed as efe87a9.
After the two PRD reviews, asked about phones: "Diamonds, smaller plots" (about 54 × 36 px, an exception to UI.md's
44 px, with safeguards). The PRD: R1a, "The slanted field (stage 2c)", section 6. Sunrise's own art, from our 3D
models, never QQ Farm's.)

Order: the camera and its maths first (the riskiest: every place the page works out comes from them), checked in Node
before any art; then the field's three layers in the window (with the tests that assume 2a's flat grid rewritten in the
same task); tapping, dragging, keys and the line; phones, tablets, sideways and dark; the art (the tilled soil and the
grass); the tests and the look; the docs and the stage review. A scratch try (a 42° camera) measured a plot at about
54 × 36 px on a phone. The stops: none in the stage (the product owner: "no need to stop"); the look shown to the
product owner at its end beside their picture (ASSET_GUIDELINES §10.5); one commit when asked.

**The camera's maths** (one source, `grow.js`): `FIELD_VIEW` (turned 45° with the field's front-right corner nearest
you; looking down `el`; the picture's metres across and high; the field's middle in it, as shares). `slantAt(x, z, y)`:
a point on the field (its metres, as `spotOf`; y up) to the picture (shares of its width and height). `fieldAt(u, v)`:
a point on the picture back to the soil (x, z). On the screen a row of plots runs down to the right, a column down to
the left; plot 1 at the top corner, plot 24 at the bottom. The plots' layer: 2a's grid laid out in the field's metres
(plots touching in a bed; 0.96 m between beds: the path and two planks; columns 0.8, 0.8, 0.96, 0.8, 0.8 m, rows 0.8 ×
3, 0.96, 0.8 × 3), sized in shares of the field (`aspect-ratio` and percentages, so it follows every resize and a
window reopened before it's shown), centred on the field's middle and turned by one unitless `matrix(cos45,
sin45·sin el, −cos45, sin45·sin el, 0, 0)`: no measuring, no mirroring.

### T2c.1 The camera: its maths, a plain render, the checks (**risky: early**)
- **Change**: `grow.js`: `FIELD_VIEW`, `slantAt`, `fieldAt`, and the field's words as sums (`shortTime`: "2h", "12m",
  "45s"; `nextUp`: what's next, or "Nothing planted yet"). `tools/blender/farm_sprites.py`: one orthographic camera
  (45°, the front-right corner nearest, looking down about 42°), one sun; a plain render of the field from its model
  (`farm_field_slant`, about 1100 px wide, see-through round it, at most 0.3 m of room round the field); the four
  corner plots' middles (plots 1, 8, 17 and 24) measured from the model's soil top (0.18 m) and the camera it used
  written to the JSON (`field`), beside `cells` (still numbers) and new `metres` and `feet` maps (each cell's metres
  across and its foot point); every crop, the mound, the sprout and straw from the same camera and sun, each cell still
  filled by it. The sheet kept as a palette PNG.
- **Done when**: a Node check (`tests/node/garden.mjs`): the JSON's camera equals `FIELD_VIEW`; `slantAt` puts the four
  corner plots where the render measured them (within half a percent); `fieldAt(slantAt(p))` is p (a round trip) for
  every plot's middle; the plots in order (columns down to the right, rows down to the left); a plot at 360, 375 and 390
  px wide (edge to edge) holds a 24 px circle (50 × 34 px or more); every cell has its metres and foot; `shortTime` and
  `nextUp` by hand-worked cases; the sheet under 400 KB, the field's picture at most 250 KB. The pictures looked at close
  up (a quick composite: a crop of each kind on the plain field at its size).
- **Test**: `npm run check`.
- **Size**: M

### T2c.2 The field's three layers in the window
- **Change**: `index.js`: `loadSprites` keeps the new maps and the field's picture; the screen's context passes them
  (`ctx.field()`), the camera from `grow.js` when the JSON can't load. `farm.js` `drawField` and `css/farm.css`: the
  field's picture (one element, kept between redraws); the plants' layer (upright pictures by their foot points at their
  real size (bigger than life after the product owner's "make the crops bigger": 1.7×, the tallest less), young and
  growing scaled from the foot, front over back by their foot's height (`z-index`), a soft round
  shadow under each, `aria-hidden`, `pointer-events: none`, never clipped (a ripe tomato on plot 1 reaches past the
  picture's top)); the plots' layer (2a's grid DOM laid out in the field's metres and turned, as above: each button an
  exact diamond on its soil, transparent; `min-width: 0; min-height: 0`, no padding or border, overriding dialogs.css's
  and screens.css's 44 px and 2a's own heights; its focus outline, the outline of the plot you're on and Ripe's glow as
  diamonds, above the plants; outlines, not only shadows); the top layer (upright, `aria-hidden`, not pressable): the
  short time or Ripe, one badge (the first need), a price tag on straw for sale, a padlock when locked. Redrawn layer by
  layer, the plots kept by number (a button never replaced between a finger's down and up). No `display: contents`;
  nothing on the rows that makes a stacking context. No picture or no JSON: plain soil diamonds. Dark mode's button
  colour overridden. The field's label says how the arrows go. A stage 2a fault: `hidden` didn't hide the field or the
  tools (`display: flex` won): `[hidden] { display: none }` for both. hello.html's version.
- **Done when**: steps83 (its checks that assume the flat grid rewritten: the picture and the need inside the plot's
  button (now the plots' layer and the top layer), the spoken name's time): `elementFromPoint` at every plot's soil
  middle is that plot, with an empty field and with the tallest crop on every plot, at two window widths; each plant at
  its plot (its foot within a pixel of `slantAt`); the plants' `z-index` by their foot's height and the plots' layer
  above the plants; the focus outline on plot 1 behind a ripe tomato on plot 3 (its outline drawn, the layer above);
  the short time, Ripe, a badge, the price tag on plot 7 and the padlock on plot 8; the field's label; a broken picture
  and JSON leave plain soil diamonds you can tap; with a panel open the field and tools aren't shown
  (`getClientRects()`). steps84 and steps85: the plots left out of their 44 px check here (T2c.4 checks them properly).
- **Test**: steps83, steps84, steps85.
- **Size**: L (it's the heart of the stage: one task, as its layers only work together)

### T2c.3 Tapping, dragging, keys and the line
- **Change**: a plain tap still acts on `click` (Enter and screen readers too; never twice); a held tool: the plot the
  finger went down on is outlined and named under the field at once, and acted on when the finger lifts there, or when
  a drag reaches another plot's inner part (then both); lifted off the field or moved away before that: nothing (WCAG
  2.5.2); a drag takes a plot only in the inner part of its diamond (by `fieldAt`); digging asks first for any plot
  with something planted; the arrow keys as 2a (along the grid's rows and columns); the line under the field, not a
  live region: the plot in focus, pointed at or held (its crop, stage, every need, "ready at 18:40 (in 2 h 10 min)", a
  plot for sale's price and level), with none `nextUp`.
- **Done when**: steps83: a held tool's first plot outlined and named before anything happens, acted on at lift, and
  not when lifted off the field; a drag that strays into the next row's outer part doesn't take it, and one that
  reaches a plot's inner part does; digging a seed asks; the arrow keys; the line for a focused plot, a pointed-at one,
  and what's next; `.farmSaid` (the live region) unchanged.
- **Test**: steps83.
- **Size**: M

### T2c.4 Phones, tablets, sideways and dark
- **Change**: `css/farm.css`: a phone held upright (the field edge to edge over the sheet's side padding; every other
  button 44 px); a tablet (768 px) and a computer (the field up to about 640 px); short screens (held sideways: the
  field sized to the height, the places, tools and the line beside it, all on screen without scrolling; the seed picker,
  the level-up card and the "no room" note there too); the dark theme. `docs/UI.md`: the farm field's plots as the one
  exception to 44 px (the product owner's choice, with its safeguards), and the farm window's paragraph.
- **Done when**: steps84 (upright at 390 and 360 px: `elementFromPoint` at every plot's middle is that plot; each
  plot's 24 px circle inside its own diamond (WCAG 2.5.8); every other button 44 px and on the screen; nothing wider
  than it; dark mode's plots transparent); steps85 (sideways: the plots' hit test; the whole field and the line on
  screen without scrolling, with the seed picker open too); a tablet width in steps84 (the field and its buttons).
- **Test**: steps84, steps85.
- **Size**: M

### T2c.5 The art: the tilled soil and the grass
- **Change**: `farm_sprites.py`: the field's soil tilled in its picture (a painted picture of furrows, about five a
  plot, for the render only: the 3D field unchanged); the patch of grass under it (Meadow's greens, soft and uneven, a
  few taller tufts at its edge, at most 0.3 m round the field); soft contact shadows on the grass; WebP or palette PNG
  (the smaller without banding).
- **Done when**: the field's picture looked at close up beside the product owner's picture (the tilled diamond plots,
  the slant, the grass); still at most 250 KB; T2c.1's checks still pass (the camera unchanged).
- **Test**: `npm run check`.
- **Size**: S

### T2c.6 The tests, the look, the docs, then the stage review
- **Change**: TESTING.md's rows; one batch of pictures (a computer, a tablet, a phone upright, sideways; light and
  dark), each compared side by side with the product owner's picture's slanted field (its features listed first: the
  diamond plots, the slant, the tilled soil, the plants standing on their plots, front over back); PROJECT.md's newest;
  BLENDER.md's `farm_sprites.py` line; decision 0011 (the field a slanted grid); the PRD's "Result: stage 2c".
- **Done when**: steps83, 84, 85 one at a time; `npm run check`; the pictures looked at close up; the stage review (a
  fresh reviewer: lenses 1 and 2, with 6 performance and 7 UI and accessibility), its fixes, the tests for what changed
  once more, the Result; the look shown to the product owner beside their picture. **Stop**: one commit when asked.
- **Size**: M

## Stage 3a: friends' farms

(The product owner, 22 December 2026: "yes commit and keep going to stage 3": stage 2c committed as 77ccaba (and its
pictures' version fix, b7eded6). The PRD: "The contract: stage 3", part 3a. 3b's and 3c's tasks are written when 3a is
done and tried.)

Order: the server first (the riskiest: who may read whose farm), with its own test as two people; the page's calls and
the pretend server; the Friends place and the log; visiting a friend's farm in the window; their field on their island
in World; the numbers; the tests; the docs and the stage review. Update 39 also starts counting the days each farm is
played and when friendships were accepted (3b's real-friends rule needs them), so 3b has the data on its first day.

### T3a.1 Update 39: friends' farms (**risky: early**)
- **Change**: `supabase/updates/update-39-farm-friends.sql` (and `setup.sql`): `friendships.accepted_at` (a trigger on
  accepting; old rows their sent date); `farm_totals` `days` counted by every farm call (once a day); `farm_log`,
  `farm_friend_day`; `farm_friends()`, `farm_visit(friend)`, `farm_help(friend, plots, request)`, `farm_log_read()`,
  `farm_thank(friend, request)`, each asking friends, not blocked, not restricted on the server; paced; locks in
  update 38's order (the pace row, your farm, then the friend's: the lower id first).
- **Done when**: `tests/sql/garden.mjs` as two (and three) people: friends see each other's farms, strangers, blocked and
  restricted people don't; `farm_visit` never shows a problem not yet come, the wallet, the warehouse or the tasks;
  helping fixes only come problems, gives 1 XP each up to 30 a day from friends' farms, logs it; thanks once a day each;
  the log kept 7 days; a resent request answered once; `accepted_at` set on accepting and given to old rows; days
  counted once a day.
- **Test**: `node tests/sql/garden.mjs`.
- **Size**: L

### T3a.2 The page's calls and the pretend server
- **Change**: `js/online/server.js`: `farmFriends`, `farmVisit`, `farmHelp`, `farmLog`, `farmThank`; `tests/pages/fake.js`:
  the pretend farm's friends (several farms in `FB.farms`, friendships and blocks from `FB`), with `grow.js`'s sums.
- **Done when**: the pretend server answers as update 39 for the cases the SQL test checks (a Node check where it can).
- **Test**: `npm run check`.
- **Size**: M

### T3a.3 The Friends place and the log
- **Change**: `panels.js`: a Friends place (your friends with a farm: name, level, a sign when something needs help;
  none yet: says so), the log (who, what, when; Thank you once a day each); the places row gains them (on a short screen
  just their pictures, as the rest).
- **Done when**: steps83: the Friends place lists the pretend friends with their signs; the log shows a friend's help;
  Thank you once, then waits till tomorrow.
- **Test**: steps83.
- **Size**: M

### T3a.4 Visiting a friend's farm in the window
- **Change**: `index.js`: a friend's farm state beside yours; `farm.js`: their field drawn the same way (their plots, the
  problems that have come), the top bar "Alex's farm" with Back to my farm; tapping a plot that needs tending helps (the
  tools: just Help); no Shop, warehouse or Sunrise coins while visiting; what happened said politely.
- **Done when**: steps83: open a friend's farm from the Friends place; their field; help a weed; their log has it; your
  XP counted; back to your farm.
- **Test**: steps83, steps84 (the phone).
- **Size**: M

### T3a.5 A friend's island in World
- **Change**: the garden feature on `session: "visiting"` (`myLand`, `game.world.owner`): their field's plants from
  `farm_visit(owner)` (drawn as on your own island), the Garden button opening their farm in the window.
- **Done when**: a two-window test (`two86`: Sam and Alex, friends; Alex visits Sam's island: Sam's field with its
  plants; Garden opens Sam's farm; Alex helps; Sam's log says so and Sam thanks Alex). (Built as steps86 instead: one
  page, the pretend server playing both friends; the two-window pages' pretend server has no farm.)
- **Test**: steps86.
- **Size**: M

### T3a.6 The numbers
- **Change**: `tools/farm-economy.mjs`: helping XP and its daily limit; stage 3's other numbers (the pick caps, the dog
  food, the invite reward, the welcome back, main task 21) and checks; `grow.js` copies the friend rules' numbers with
  a Node check.
- **Done when**: `npm run check` (the model's checks for every stage pass with the caps).
- **Size**: S

### T3a.7 The tests and the look
- **Change**: TESTING.md's rows (two86; steps83's friends); one batch of pictures (the Friends place, a friend's farm,
  the log; computer and phone).
- **Done when**: steps83, 84, 85, two86 one at a time; `npm run check`; `node tests/sql/garden.mjs`.
- **Size**: S

### T3a.8 The docs, then the stage review
- **Change**: WORLD-ARCHITECTURE's garden row, UI.md, PROJECT.md, SETUP-ONLINE.md (update 39), the PRD's "Result: stage
  3a".
- **Done when**: the stage review (a fresh reviewer: lenses 1, 2, 4 data and 5 security), its fixes, the tests once
  more, the Result. **Stop**: the product owner runs update 39 and tries it with a friend; one commit when asked.
- **Size**: S

## Stage 3b: picking, tricks, the rest switch, guard dogs

(The product owner, 22 December 2026: "keep going", after 3a was built; their answers to the stage 3 reviews: picking
stays on for every real friend; the rest switch on until turned off, and a resting child doesn't pick or trick others;
a cap on the day's picked worth by the picker's level; bare visits stay in the log. The PRD: "The contract: stage 3",
part 3b, and "The stage 3 plan's reviews", its 3b list. This list's own review: "3b's task review", below.)

**Stop before coding**: 3a's fixes are in update 39 (done), and the product owner says go on this list (it redefines
update 39's functions in update 40).

Order: the numbers first (they set update 40's rows); update 40 in four parts: its skeleton (the new columns and rows,
the settings, update 38's and 39's functions redefined once, with 2a's and 3a's tests unchanged), then picking, tricks
and dogs, each with its SQL test; the page's calls and the pretend server; the window (Pick and Trick on a friend's
farm; your settings and the log's safety tools); the dog in the window; a visited island's budget; the tests; the docs
and the stage review. **Update 40** (`update-40-farm-picking.sql`): update 39 may be on the product owner's database by
then, so 3b is a new update. Names: `owner` is always whose farm it is; who acted is `friend` (in `farm_picks`) or the
row's `owner` in `farm_friend_day` (who did it, as 3a's), said in the SQL's comments.

**Rules this list settles** (the review's open points, as defaults; the product owner can change them at the stop):
- A pick gives the picker no XP, counts for no task, isn't a played day; the produce goes into the picker's warehouse;
  the answer carries the picker's items and gold.
- A pick that would take the day's picked worth past your cap is refused (said: "That's all you can pick today").
- The dog is rolled per plot picked; a caught pick is kept as `n = 0` (it counts toward the caps and once per crop; the
  harvest takes nothing off); the fine is floor(worth ÷ 10), at most the picker's gold.
- **The rest switch** (R22a as the product owner set it): turning it on works at once; turning it off, your picking
  and tricks open 24 hours later (`rest_off_at`): no flicking it off to pick and on again (the review's M5).
- The dog is in the farm window only in 3b (a Lucide icon, its name, "guarding" or "not guarding: no food"); a dog in
  3D by the field is R3's "later" (asked at the stop).

### T3b.1 The numbers: picking's sum, its caps, what pickers gain
- **Change**: `tools/farm-economy.mjs`: one pick sum (base = the crop's fruit after care; a pick = max(1, floor(base ÷
  10)); allowed while base − picked − pick ≥ ceil(0.7 × base)); `pickableAt` = max(label + 1 h, 1.25 × label) from each
  crop's own start (fertiliser doesn't move it); **every player with friends picks** (at its own level's cap, from
  friends who miss days: so the rhythms' ratios hold); the day's picked-worth cap by level (a share of that level's
  daily income: picking adds at most 10% to a once-a-day child's income) and the counts (40 a day, 12 from one farm);
  the dog food price by level (a day: a tenth of an hour of a plot's profit; bought up to 28 days ahead); main task 21
  ("Have 15 plots": the first dog); a resting player neither loses to picks nor picks. `rowsSql()` emits update 38's
  section unchanged and update 40's own (main task 21, each crop's `pick_after` seconds, each level's `pick_worth` and
  `dog_food`); `tests/pages/farm-rows.json` made again; `grow.js` copies the sum and the numbers (`pickOf`,
  `pickableAt`, the caps).
- **Done when**: `npm run check`: the model's checks for every stage (once a day loses nothing to picking; missing 1 day
  in 5 at most 15%; every hour ≤ 1.35 × twice a day with picking (the review measured 2.6% of room in weeks 5 to 8: the
  cap is set from it); a picker gains at most 10%); Node: `grow.js` against the model; update 38's rows section
  unchanged; update 40's literal numbers (0.1, 0.7, 1.25, 1 hour, 40, 12, 28) and rows the model's.
- **Size**: M

### T3b.2 Update 40's skeleton: the columns, rows, settings and redefinitions (**risky: early**)
- **Change**: `alter table … add column if not exists`: `farm_crops.pick_after`, `farm_levels.pick_worth`,
  `dog_food`, `farm_main_tasks.dog`, `farm_plots.tricks` (a bitmask by position: which problems are tricks) and
  `picked` (the crop's picked total, kept on the plot: a picker's deleted account doesn't give picks back); update 40's
  rows (main task 21; the new columns' values); `farm_friend_day`'s `what` widened (`pick`, `pick_worth`, `trick`);
  `farm_settings` (owner: tricks `none` / `all` (real friends) / `chosen`, the chosen list, a "no tricks from" list
  checked in every mode, the rest switch and `rest_off_at`, the dog guarding, its food until), `farm_set(what, value,
  request)` (tricks mode, add or remove a chosen friend, no tricks from a friend, rest on or off; refuses a non-friend);
  a trigger on `friendships` delete (unfriend, decline, cancel, `block_user`) taking that friend off both people's lists:
  **`security definer`, `search_path` set, never raises** (Sunrise's own friend code mustn't break). Redefined once, with
  all of 3b's changes: `farm_start` and `farm_act` (every plot reset clears `tricks` and `picked`; tending gives no XP for
  a trick; the harvest gives the fruit after care less `picked`; a dig or the last harvest clears the plot's picks),
  `farm_json` (the owner sees what was picked: owner only), update 39's `farm_help` (no XP or help count for a trick),
  `farm_friends` (+ `can_pick`, by `farm_pick`'s own rule), `farm_visit_json` (per plot: whether **you** can pick it and
  from when; whether they're resting; whether a dog guards now: never other pickers, the lists, or the dog's food till).
- **Done when**: `tests/sql/garden.mjs`: update 40 runs twice; every 2a and 3a check still passes (21 main tasks after
  update 40); a trick's bit doesn't carry to the plot's next crop; unfriending, declining a pending request and
  `block_user` (added to the test's stand-ins) each run **as `authenticated`**, succeed and clear the lists; `farm_set`
  refuses a non-friend; a friend's `farm_visit` and `farm_look` hold no other picker, list or food date.
- **Test**: `node tests/sql/garden.mjs`.
- **Size**: M

### T3b.3 Update 40: picking
- **Change**: `farm_picks` (owner, plot, started, friend, n): keyed by the crop's start; `farm_pick(friend, plots,
  request)`: real friends only (friends a day by `accepted_at`, both farms played on a day: the product owner's change; planned 7 and 5), past `pickableAt`, once
  per friend per crop, the 70% kept, the caps (40 a day, 12 from one farm, the day's worth), neither of you resting (nor
  your rest off for less than 24 hours); the produce into your warehouse; the owner's log (`pick`: plot, crop, n); locks:
  your pace row, both farms in one `order by owner`, then the plots.
- **Done when**: the SQL test, as several people: a stranger, someone blocked, restricted, pending, a friend of 6 days,
  a farm played on 4 days can't pick; before `pickableAt` refused (fertiliser doesn't bring it forward); once per crop
  (a regrow a new crop; a replanted plot a new one); the 70% (a carrot's 8: two picks of 1, then refused); the pick from
  the fruit after care (a crop with a problem left); the caps (the 41st, the 13th from one farm, the worth cap's edge);
  the orderings one after another (pick then harvest: the owner gets the rest; harvest then pick: nothing to pick; two
  pickers on one plot; A and B picking each other's); the log; a resent request answered once; resting (either one,
  and 24 hours after turning it off) refused; `farm_friends`' `can_pick`.
- **Test**: `node tests/sql/garden.mjs`.
- **Size**: M

### T3b.4 Update 40: tricks
- **Change**: `farm_trick(friend, plot, kind, request)`: only where the owner allows you (`all`: real friends; `chosen`:
  the list) and you're not on their "no tricks from" list; neither resting; a growing crop in its first half; at most 3 a
  crop, 3 a day on one farm from one friend, 10 a day in all; added at the end of the plot's `problems`/`kinds` (never
  sorted in: `fixed` is by position) with its bit in `tricks`; the owner's log (`trick`: plot, kind).
- **Done when**: the SQL test: refused by default; allowed for all (a friend of 6 days still refused), then chosen;
  "no tricks from" works with all and chosen; refused on a ripe crop or past half-way; the 4th on a crop, the 4th a day
  from one friend, the 11th a day refused; the trick costs 5% if left; removing it gives no XP (your own tending,
  `farm_help`); unfriending clears it (re-friending doesn't bring it back).
- **Test**: `node tests/sql/garden.mjs`.
- **Size**: M

### T3b.5 Update 40: guard dogs
- **Change**: `farm_dogs` (owner, dog); `farm_dog(what, n, request)`: buy dog 2 or 3 (150,000, 600,000 farm gold; not
  twice; dog 2 before 3), food for n days (up to 28 ahead; none without a dog); which dog guards (`farm_set`); main task
  21 gives the first dog (`farm_claim('main')` redefined); `farm_pick` rolls each plot's chance on the server through
  `farm_roll()` (like `farm_now()`: the test redefines it; execute revoked from everyone): 10%, 30%, 50% while fed;
  caught: kept as `n = 0`, the fine (floor(worth ÷ 10), at most the picker's gold) paid to the owner, said kindly; the
  owner's log (`caught`).
- **Done when**: the SQL test: dogs bought (not twice, not too poor, in order), food up to 28 days, no food without a
  dog; a dog with no food doesn't guard; with the roll forced a caught pick pays the fine (capped by a poor picker's
  gold), counts toward the caps and once per crop, and the harvest takes nothing off for it; main task 21 gives the
  first dog.
- **Test**: `node tests/sql/garden.mjs`.
- **Size**: M

### T3b.6 The page's calls and the pretend server
- **Change**: `server.js`: `farmPick`, `farmTrick`, `farmSet`, `farmDog`, the new refusals' words; `fake.js`: the same
  as update 40 for the cases the SQL test checks (with `grow.js`'s sums): its friendships get `accepted_at`, its farms
  played days (steps86 sets up real friends), the dog's roll forced by a flag; before update 40 (a flag, as
  `FB.farmOff`): Pick, Trick and the settings hidden, said kindly where asked.
- **Done when**: steps86's 3b checks below, against it; `npm run check`.
- **Size**: M

### T3b.7 On a friend's farm: Pick and Trick
- **Change**: `farm.js` (crop picking named apart from the seed picker's `pick`): visiting, the tools are Help all,
  Pick all (their ripe crops you may pick now) and, only where they allow you, Trick (a held tool: weeds or bugs);
  tapping a ripe crop you can pick picks it; a plot's mark says from when it can be picked; "A dog guards this farm" in
  the top bar before you pick; a resting friend's farm says so (only Help); caught by a dog, said kindly; the Friends
  place's sign "Something to pick" (plain: no count).
- **Done when**: steps86: a ripe crop past its time picked (your warehouse, their log); too early said; once per crop;
  tricks only once allowed; a dog guarding said before; caught (forced) said kindly; a resting friend: no Pick or
  Trick; before update 40: as 3a. steps84: the phone (44 px, nothing wider than the screen).
- **Test**: steps86, steps84.
- **Size**: M

### T3b.8 Your settings and the log's safety tools
- **Change**: `panels.js`: in the Friends place a Settings part: tricks (nobody / all real friends / chosen friends: a
  list with switches), the rest switch (what it does, both ways), your dogs (which guards, food till, buy food or a dog;
  plain words, no sad picture); the log's picks, tricks and catches; on every log entry and friend row: "No more tricks
  from them", Block and Report, through the context (`ctx.block(person)`, `ctx.report(person)`: `index.js` gives them
  from Sunrise's own `Server.blockUser` and `openReport`; the Dashboard's context in 3c the same).
- **Done when**: steps86: each setting changed and kept; the rest switch on and off (picking opens 24 hours later); a
  dog bought and fed; "No more tricks from them" with all and chosen; Block and Report open Sunrise's own.
- **Test**: steps86, steps84.
- **Size**: M

### T3b.9 The dog in the window; a visited island's budget
- **Change**: the guarding dog in the farm window's top bar (a Lucide icon, its name, "guarding" or "not guarding: no
  food"); the visited island's draw calls measured with every crop kind planted and people there (the PRD's m11): over
  Low's 150, the crops' soil merged.
- **Done when**: steps86 (the dog in the window); steps83's budget check on a friend's island too.
- **Size**: S

### T3b.10 The tests and the look
- **Change**: `setup.sql` gets update 40 (a Node check, as 39's); TESTING.md's rows (steps86's 3b checks); `hello.html`'s
  version; one batch of pictures (picking, a trick, the settings, the dog; computer and phone).
- **Done when**: steps83, 84, 85, 86 one at a time; `npm run check`; `node tests/sql/garden.mjs`.
- **Size**: S

### T3b.11 The docs, then the stage review
- **Change**: WORLD-ARCHITECTURE's garden row, UI.md, PROJECT.md, SETUP-ONLINE.md (update 40), decision 0011, the PRD
  (its stale lines: `farm_thank` "or picking", `farm_set` "a week", §5's friendships row now with the delete trigger;
  the two-window test as steps86 plus the product owner's try), the PRD's "Result: stage 3b".
- **Done when**: the stage review (a fresh reviewer: lenses 1, 2, 4 data, 5 security, 6 performance, 7 UI), its fixes,
  the tests once more, the Result. **Stop**: the product owner runs update 40 and tries it with a friend; one commit when
  asked.
- **Size**: S

### 3b's task review

**A fresh reviewer** (22 December 2026; read the tasks, the PRD, updates 38 and 39, the model (ran it), the tests): 0
Blockers, 8 Major, 12 Minor, 5 Nits. Taken in (above): the new numbers' home (update 40's columns and own rows
section; update 38's rows unchanged; 21 main tasks after 40) (M1); every player with friends picks, the cap set from
the measured room (M2); picks shown to the owner only, never in a friend's view (M3); the tricks bit reset on every
plot reset, and the XP paths, all in one redefinition (M4); the rest switch's 24 hours after turning it off (M5, a
default for the product owner); the delete trigger `security definer` and tested as `authenticated` (M6);
`farm_friends`' `can_pick` (M7); a "no tricks from" list in every mode (M8); the settings first, so picking and tricks
are written once (m1); the PRD's stale lines in T3b.11 (m2); the picking rules settled above (m3); `farm_roll()` (m4);
the orderings and hidden things in T3b.3's checks (m5); T3b.2 split (m6); the pretend server's real friends and its
"before update 40" (m7); the dog in the window only, the 3D dog asked (m8); neutral words, the dog shown before a pick
(m9); the safety tools on every entry and row, through the context (m10); a stop before coding (m11); lens 7, the
phone, setup.sql, the version (m12); nits: crop picking named apart, `owner`'s meaning said, `picked` on the plot,
`farm_set`'s and `farm_dog`'s refusals, a plain sign.

## Stage 3c: inviting, a welcome back, the farm from the main menu

(The product owner, 22 December 2026: "keep going", while 3b was in its stage review; "No farm in Family view" (the
reviews' F10: left out). The PRD: "The contract: stage 3", part 3c, R24, R2, and the stage 3 reviews' 3c list (m3,
m13, F8, F9, F18). This list's own review: "3c's task review", below.)

**Rules this list settles** (defaults, said at the stop): an invite's reward (2 fertiliser and 10 gems, at most 5 in
all) comes once the invited friend has played their farm on 3 days and you're **real friends** (update 40's
`farm_real_friends`: the product owner's rule, in one place), still friends and not blocked either way when it's
settled; the inviter never sees the friend's progress (F8), and Invite says nothing about a reward; friends without a
farm are listed below the farm friends, with no count (R24: no reminders); a friend whose island is closed can still be
invited (the invite only shows inside the farm); the welcome back's words never name the days away or what was missed.

Order: the numbers (they set update 41's literals); update 41 in three parts (its skeleton and update 40's functions
redefined with only 3c's changes, the old tests unchanged; invites; the welcome back), each with its SQL test; the
farm's context moved out of `index.js` (the risky page part), then the Farm card outside World; the calls and the
pretend server; the window's parts; the tests; the docs and the stage review. **Update 41**
(`update-41-farm-invites.sql`): run after update 40.

### T3c.1 The numbers
- **Change**: `tools/farm-economy.mjs`: the invite reward (5 at most: 50 gems, 10 bags) and the welcome back (6 of the
  newest once-a-day seed and 1 fertiliser, after 14 days away, once a month) in the gems and income checks; the rules'
  numbers (2, 10, 5, 20, 3, 14, 6, 1) in `RULES`; `grow.js` copies them; Node checks update 41's literals against them.
- **Done when**: `npm run check` (the welcome back worth under a day's income; gems still special with invites).
- **Size**: S

### T3c.2 Update 41's skeleton: the tables, and update 40's functions redefined (**risky: early**)
- **Change**: `farm_invites` (inviter, invitee, at, rewarded_at; once per pair; nothing granted: read through the
  functions); `farm_get` (update 39's, as 40 left it) redefined to settle invite rewards (the inviter's own call only)
  and to record a welcome back's offer when it's earned (before any action that day: `farm_claims`
  `welcome-offer:YYYY-MM`), returning both in its own answer; `farm_json` (update 40's) shows the offer (unclaimed) and
  who invited you (your farm's first week; real friends, not blocked); `farm_claim` (update 40's) gains `welcome`. Each
  copied from update 40's version with only these changes (as 3b did). The SQL test's second run applies 41 straight
  after 38 and again after each re-run of 39 and 40; the Node check: `setup.sql` holds 41.
- **Done when**: `tests/sql/garden.mjs` both ways: every 2a, 3a and 3b check passes against 41's versions (main task
  21's dog, the settings and picks in `farm_json` still there).
- **Size**: M

### T3c.3 Update 41: invites
- **Change**: `farm_invitable()` (a new call: `farm_friends` keeps its shape, so a page from before 3c still works):
  your friends without a farm (not blocked either way; you not restricted), each with whether you've invited them;
  `farm_invite(friend, request)`: you have a farm; they're a friend without one; once per pair; at most 20 open (not yet
  started); paced, a request id, your farm locked; the reward settled in your `farm_get` (above). Several inviters: the
  invitee sees each name.
- **Done when**: the SQL test: inviting a stranger, someone blocked, a friend with a farm, the same friend twice, the
  21st open, while restricted, without a farm of your own: refused; a resent request once; the reward only after 3 days
  played and real friends, only in the inviter's `farm_get`, at most 5, never after a block or unfriending; the invitee
  sees who invited them (not a blocked one); nothing of `farm_invites` readable; anon refused.
- **Size**: M

### T3c.4 Update 41: the welcome back
- **Change**: away 14 days or more (`coalesce(played_day, made_day)`: a farm not played since update 39 counts from
  when it was made), not a new farm, none this month (Sydney's): `farm_get` records the offer; `farm_claim('welcome')`
  gives 6 of the newest once-a-day seed open to you and 1 fertiliser, once.
- **Done when**: the SQL test: offered after 14 days away (and a never-played farm made 14 days ago); harvest first,
  then Claim: still works; once a month (a month's edge); not for a new farm; claimed twice: refused.
- **Size**: S

### T3c.5 The farm's context out of `index.js` (**risky**)
- **Change**: `features/garden/context.js`: the window's context made from Sunrise's services (`Server`, `iconElement`,
  `askYesNo`, `friendlyError`, `openReport`, where the pictures are) and hooks World fills (after an answer: the 3D;
  a tend's wiggle; the friend's 3D; the coins after an exchange; un-pausing on close), each doing nothing outside World;
  the loading (rows, the farm, the pictures, "not ready" said kindly) moved with it; `index.js` uses it. A layer rule:
  the window's modules (`context.js`, `farm.js`, `panels.js`, `grow.js`, and `outside.js` below) import only each
  other: never `index.js`, `draw.js`, `core/`, `render/` or the vendor (with its self-checks that fail).
- **Done when**: steps83 and steps86 unchanged (World's farm through the moved context: the coins after an exchange,
  World paused and going again, the friend's field); `npm run check` (the layer rule and its self-checks).
- **Size**: M

### T3c.6 The Farm card on the Dashboard
- **Change**: `features/garden/outside.js` opens the same window from the Dashboard (your farm; a friend's visited in
  the window; no 3D; nothing of World made); `world.js` (kept small: one function, as My World's card) adds a Farm
  card beside My World's when signed in (a CSS picture like `.worldCardPicture`, "Farm", a line; no counts or badges),
  loading `outside.js` only on a tap, through World's module loader, with one services object shared with World's; the
  import map gains the new modules.
- **Done when**: a new browser test (`steps87`): the card opens the window without World (no `three.module.js` loaded,
  World's game never started); planting, a panel, the exchange (coins said), a friend's farm, Block and Report there;
  before update 38 said kindly; a double tap opens one window; closing it puts focus back on the card; no number or
  badge on the card; steps59 (opening World) unchanged.
- **Size**: M

### T3c.7 The calls, the pretend server, the window's parts
- **Change**: `server.js`: `farmInvitable`, `farmInvite`; the refusals' words; `fake.js` as update 41 (invites, the
  settling, the welcome back's offer, a "before update 41" flag); `panels.js`: below the farm friends, your friends
  without a farm with Invite (once; then "Invited: they'll see it when they open the farm"; never their progress, no
  count); an invite reward said once ("Thanks for inviting Sam: 2 bags of fertiliser and 10 gems"); `farm.js`: "Alex
  invited you to the farm" (your farm's first week); the welcome back as a small card (like the level up's) with Claim;
  before update 41: none of it shows.
- **Done when**: steps86's 3c part: Invite once, the words, no progress shown; the reward said once; the invitee's
  line; the welcome back claimed once; before update 41 nothing; steps84: the Invite row and the welcome card on a
  phone (44 px, nothing wider), and the window from the Dashboard at 360 px.
- **Size**: M

### T3c.8 The tests, the docs, then the stage review
- **Change**: TESTING.md (steps87; steps86's 3c part); `run.ps1` (steps87); `hello.html`'s version; WORLD-ARCHITECTURE
  (the garden row; the window's modules outside World and their layer rule), UI.md (the Farm card, Invite, the welcome
  back), PROJECT.md, SETUP-ONLINE.md (update 41), decision 0011, the PRD (R5's gem sources with invites; §5's rows for
  `world.js`'s card; §7's row for invites' limits; the contract's "checked when either opens the farm" now the
  inviter's own; the Result).
- **Done when**: steps83, 84, 85, 86, 87 and steps59 one at a time; `npm run check`; `node tests/sql/garden.mjs` both
  ways; the stage review (lenses 1, 2, 4, 5, 7), its fixes, the tests once more. **Stop**: the product owner runs update
  41 and tries it; one commit when asked.
- **Size**: S

### 3c's task review

**A fresh reviewer** (22 December 2026): 0 Blockers, 8 Major, 14 Minor, 5 Nits. Taken in (above): the welcome back's
offer recorded when earned, so a first harvest doesn't take it away (M1); `farm_friends` keeps its shape (a new
`farm_invitable`), and a "before update 41" path (M2); the redefinitions from update 40's versions, the second SQL run
applying 41 after each re-run, the server split in three (M3); Family view out (the product owner: M4, M8); the reward
under update 40's real-friends rule (M5); a blocked or former friend: no line, no reward (M6); a layer rule the
window's modules can fail, and steps87 checking no Three.js loads (M7); `coalesce(played_day, made_day)`; rewards said
in `farm_get`'s answer, not `farm_json`; the details (what's open, several inviters, the inviter's farm, grants, the
request id, the lock); the context's hooks listed and the loading moved too; the numbers first and the context's move
before the window's parts; T3c.5 split; the words pinned; phones; steps87's checks; steps59; the PRD's §5 and §7;
the card's picture; update 41 after 40. Nits: "Thanks for inviting Sam"; closed islands invitable; `world.js` small.

## Stage 4a: soil, luck, fast fertiliser

The plan: the PRD's "The contract: stage 4" (4a). One stage review at the end (lenses 1 and 2). **Update 42 redefines
only what it must** (`farm_progress`, `farm_start`, `farm_plot_json`, `farm_buy`, `farm_sell` from 38; `farm_base`,
`farm_act` from 40), never `farm_json` (41's): running 41 again never undoes 42; running 40 again undoes 42's
`farm_act` and `farm_base` (SETUP-ONLINE: after an earlier update, every later one again). **Luck has its own dice**
(`farm_luck_roll()`, `FB.farmLuck`): the dog's `farm_roll()` and the tests that fix it stay as they are; the SQL test
and the pretend server roll no luck unless a test asks. **The page knows the soils and luck from `grow.js`** (the
server's `farm_tiers` and `farm_mutations` rows checked the same by Node, not read by the page: nothing new to read
before update 42); a plot's `tier` in the farm's answer says update 42 is there.
**Stops for the product owner**: the four "to confirm" defaults (said with the result); the try of 4a (the test kit's
level 20, or the product owner's own farm raised on the preview: asked then); **running update 42 and `main`** (T4a.10).

### T4a.1 The numbers
- **Change**: `tools/farm-economy.mjs`: the soil's order as the server's (the lowest tier first, then the lowest plot:
  that plot or none), the payback and gold-held checks run again; one fruit sum (round(fruit × soil) first, then care,
  then luck's ×fruit); luck only on crops of half an hour or more; fast fertiliser played (every player also played
  spending all its gems on it: 5 gems a bag, 4 hours, at most 3 a day; every hour with ordinary fertiliser on top) and
  checked (at most 10% more income each; every hour at most 1.35 × twice a day with it); `--check` plays stage 4 too;
  `rowsSql42()` (the tiers' and luck's rows); `--json` gains them (`tests/pages/farm-rows.json` made again); the beans
  comment.
- **Done when**: `npm run check`'s model passes with the new checks; the rows printed.
- **Size**: M

### T4a.2 The sums in `grow.js`
- **Change**: `TIERS` (name, level, crop, time, xp, luck, beans, price), `MUTATIONS`, `FAST` (4 hours, 3 a day, 5 gems,
  not with under half an hour left), `nextSoil(plots, level, gold, beans)` (the next plot and tier, how far along, or
  why not), `luckOf(roll, tier, crop)` (which, if any; none under half an hour), the odds in words ("about 1 in N", N
  rounded down: ordinary "1 in 12", Golden soil "1 in 11"), `baseOf` (round(fruit × soil), then care) and the XP by soil
  (to a hundredth); `progressAt`/`ripeAt`/`feedSkip` with a plot's `start_tier`; `fastSkip` (4 hours or what's left,
  and the problems it passes); `itemOf(name)` (the items' names: crop, rare, luck; unknown: null).
- **Done when**: `tests/node/garden.mjs`: every number against the model; `nextSoil`'s order; `luckOf` at each edge
  (× the soil's luck; none for a minute crop); the odds' words; `baseOf` over every crop × soil × problem count against
  the model; `itemOf` on every name and a wrong one.
- **Size**: M

### T4a.3 Update 42's skeleton (**risky**: early, as T3b.2 was)
- **Change**: `supabase/updates/update-42-farm-soil-luck.sql`: `farm_tiers` and `farm_mutations` (numbers as
  `numeric`; the model's rows; read by everyone), `farm_plots.tier`, `start_tier`, `fast` (a fast bag used on this crop;
  each reset at a crop's start), `farm_found` (nobody reads it: 4c's book); the changed checks: `farm_items.item` (the
  PRD's names), `farm_counts.what` and `farm_totals.what` (`soil`, `feed_fast`, `buy_gems`; `farm_main_tasks.what`
  unchanged: no task asks for gems); update 39's own two checks made `not valid` (in 39 and `setup.sql`: running 39 again
  after 42 still works); `farm_luck_roll()`; `farm_plot_json` (`tier`, `start_tier`, `fast`); 39's played-day list gains
  `soil` and `feed_fast`. In `setup.sql` after 41.
- **Done when**: Node: 42's rows are the model's; `setup.sql` holds 42. The SQL test (both ways): the new names stored,
  a wrong one refused; yours and a friend's view carry the soil; running 39 again after 42 works.
- **Size**: M

### T4a.4 Update 42: the soil
- **Change**: `farm_soil(request)` (the next plot by the order; level, farm gold and golden beans checked; paid; a
  `soil` count; a resent request once); `farm_progress` (× the start soil's time); `farm_start` (`start_tier` from the
  soil then, at every crop's start: a regrowing crop's next crop too); `farm_base` (`stable`; round(fruit × soil) first);
  `farm_act` (update 40's copied: the harvest through `farm_base`; XP × the soil; feed's seconds × the start soil's time).
- **Done when**: the SQL test: the order, the level, the gold, the beans for tier 4, the top tier refused, a resent
  request once; a harvest × the soil (fruit, XP; picks from the bigger crop and the owner paid the rest: one sum);
  `farm_base` and the XP equal `grow.js`'s for every crop × soil × problem count; `start_tier` kept when the soil changes
  mid-growth, set again at a regrowing crop's next start; a faster start soil on every path (your view, a friend's,
  pick, trick, help, harvest, feed, dig).
- **Size**: M

### T4a.5 Update 42: luck
- **Change**: `farm_act`'s harvest: one `farm_luck_roll()` a crop of half an hour or more, × the soil's luck; Plump and
  Glowing fruit as `<crop>~plump`/`~glowing`; Bountiful and Abundant ×2 and ×3 the kept fruit (after care and picks);
  `farm_found`; the answer's `luck`; `farm_sell` (`~plump` ×2, `~glowing` ×3, counted as fruit sold).
- **Done when**: the SQL test: each luck by a fixed roll and none, the soil's luck moving the edges, none on a minute
  crop; the items and `farm_found`; Bountiful on the fruit after picks; a pick never lucky; selling at ×2 and ×3, counted
  for "sell" tasks; the tests before 42's luck pass unchanged.
- **Size**: M

### T4a.6 Update 42: fast fertiliser
- **Change**: `farm_buy` (`fertiliser.fast` for 5 gems each, 1 to 99, counted `buy_gems`, not `buy`); `farm_act`'s
  `feed_fast` (one plot only): 4 hours off (rounded as `feed`), any stage, the problems in the skipped time fixed (no XP,
  no `tend` count), `fast` marked, at most 3 a day (`feed_fast`; not `feed`: no task asks for gems), refused on a ripe
  crop or with under half an hour left.
- **Done when**: the SQL test: bought for gems (not enough gems refused); "Buy 5 seeds" not done by it; 4 hours off,
  all that's left, the skipped problems fixed with no XP, a 4th in a day refused, two plots refused, a ripe crop and
  under half an hour refused; anon refused.
- **Size**: M

### T4a.7 The pretend server and the calls
- **Change**: `tests/pages/fake.js` as update 42 (the soil, `start_tier`, luck with `FB.farmLuck` (none unless set),
  the items, fast fertiliser, `farmSoil`; `FB.farmSoilOff`: as before 42); `js/online/server.js`: `farmSoil`, the
  refusals' words.
- **Done when**: steps83 to 87 pass unchanged on it.
- **Size**: M

### T4a.8 The window: soil, luck, fast fertiliser
- **Change**: **soil**: a soil layer under the plants (each plot's tier colour), its name in the plot's words; the
  Shop's Better soil (the next plot highlighted, its tier, why that one, how far along, what it gives in plain words and
  odds, that a growing crop keeps its time; its price; a yes/no; why not: its level, the gold, beans); nothing of it
  before update 42. **Luck**: the warehouse's Plump and Glowing fruit (stars, a glow, their price; unknown items
  skipped); a lucky harvest's card (one for an answer's lucky crops: each luck's plain name, what it does, the odds),
  said in the live region, its picture rising from the plot. **Fast fertiliser**: the Shop's Gems (Buy 1; Buy 5 a
  yes/no); a Fast fertiliser tool (shown with a bag; one plot, never by dragging; a yes/no with the new ripe time,
  "friends can pick from then" and the bags left today); the trowel's question for a fast-fed crop.
- **Done when**: steps88 (new; in `run.ps1`'s lists and TESTING.md): before update 42 nothing new; Better soil before
  level 20 (says when), at level 20 (bought: the plot's colour and words), the order and how far along; a lucky harvest
  (fixed roll): the card, the live region, the warehouse's Plump fruit with its stars, sold at ×2; fast fertiliser
  bought (Buy 5's yes/no) and used (its yes/no, 4 hours off), a drag never uses it, the 4th refused; the rising picture
  with calm motion; no horizontal overflow on a phone; 44 px targets. steps86: a friend's farm shows their soil.
- **Size**: L (three parts, each its own part of steps88)

### T4a.9 The soil in 3D, the docs, the stage review
- **Change**: `index.js`/`draw.js`: a thin tinted layer 1 to 2 cm over each upgraded plot's soil (one instanced
  layer, its colour per plot, a depth offset; none while every plot is ordinary), on your farm and a friend's; UI.md,
  PROJECT.md, SETUP-ONLINE.md (update 42; the re-run rule), TESTING.md, the PRD's Result 4a; a fresh reviewer (lenses 1
  and 2) and its fixes.
- **Done when**: steps83's 3D part (an upgraded plot's layer, its colour; draw calls at most 1 more) and steps86's (a
  friend's); the review's findings fixed or answered; `npm run check`, the SQL test both ways, steps83 to 88 pass.
- **Size**: M

### T4a.10 Running update 42 (a stop: the product owner's go)
- **Change**: none in code. The preview and the live site share one database, and `main`'s page is 3a's: once update
  42 runs, a lucky fruit would show wrongly in `main`'s warehouse. So update 42 is run and `main` given the farm's page
  (3b, 3c, 4a) in the same sitting, at the product owner's go (or first a small guard on `main` that skips unknown
  items: the product owner's choice).
- **Done when**: the product owner has chosen and it's done.
- **Size**: S

### 4a's task review (23 December 2026)
A fresh reviewer: 0 Blockers, 4 Major, 10 Minor, 6 Nits. Taken in: update 42's skeleton early and update 42 split in
three (soil, luck, fast fertiliser) (M1, M2); luck's own dice (M3); running 42 and `main` a stop (M4); update 39's
checks `not valid` (m5); a plot's `fast` mark (m6); the odds rounded down (m7); `numeric` rows and the full grid check
(m8); `farm-rows.json` (m9); `farm_main_tasks` unchanged, fast fertiliser not a `feed` (m10); the missing checks
(m11); steps88 in `run.ps1`, before 42, the soils from `grow.js` only (m12); the stops (m13); the window's task in
three parts, `grow.js` M (m14); nits: `farm_finds()` left for 4c, 39's played-day list, the board's row, the yes/no's
words, a friend's soil in steps86, calm motion.

## Stage 4b: grades 2 and 3's crops

The plan: the PRD's "The contract: stage 4" (4b): the model's 18 crops for levels 11 to 40, each its own model, its
picture, its row, in the Shop from its level. **The product owner's answers** (23 December 2026): **one shared mound**
("One shared mound": every crop's soil mound drawn by one shared layer, each crop's model only its plant: a field of 24
different crops stays within the phone's draw calls; the 12 crops there are drawn the same way, looking the same);
**grapes' vine stays between its crops** ("Vine stays, grapes regrow": drawn as young, the grapes growing back on it).
Every new crop: its plant only (no mound), its foot at the soil (z = 0), one material of its own with a unique name (a
Node check: each `_own` name one model's), at most about 1,500 triangles (a crop on a frame or canes: the tomato's
3,100), its size by SIZES.md (rows added for the tall ones: corn, sugar cane, beans and peas on canes, grapes on a frame,
about 1 to 1.2 m), its reference's features listed in its script first, the look-alikes told apart (onion, garlic and
spring onion; melon, watermelon, squash, pumpkin and cucumber; sweet potato and potato; the berries; lilies, tulips
and roses). **On sale only when their pictures and models are there** (one task, after them). **Stops**: the product
owner sees the first three models (corn, grapes on their frame, watermelon) before the other 15; tries 4b (the test
kit's level 11, or their farm raised on the preview: asked then); runs update 43 with 42 when `main` gets the page.

### T4b.1 One shared mound (**risky**: every crop's drawing)
- **Change**: `farm_mound` (a plain soft mound with a few crumbs, about 0.34 m across: `garden_growing.py`, the
  registry); `draw.js`: a crop's own soil part (`garden_soil_own`) not drawn, one `farm_mound` instance under every crop
  (not under the seed mound, the sprout or straw): one layer for the field; `farm_sprites.py`: a crop without its own
  mound pictured on `farm_mound`.
- **Done when**: steps83's 3D part: every crop for sale and the mound and sprout on 24 plots: the draw calls each kind's
  plant once plus one mound layer, within the allowance; the 12 crops look the same (a screenshot beside the old, close
  up); `npm run check`.
- **Size**: M

### T4b.2 A crop that crops again (**risky**: every path)
- **Change**: a plant's next crop drawn from young (`grow.js` stage: never below young when its cycle is over 0;
  `index.js`, the window, `fake.js` the same); the plot's words ("grapes, crop 2 of 4"); the harvest's words ("3 more
  crops to come"); digging it up says no seed comes back.
- **Done when**: Node: the stages of a next crop; steps83 (a test crop made to crop again: tapped, Harvest all, dug:
  its look, words and question); steps86 (a friend picks its second crop).
- **Size**: M

### T4b.3 The first three models (**risky**: the look; a stop: the product owner sees them)
- **Change**: `tools/blender/models/farm_crops_2.py` (its own helpers copied from `garden_growing.py`, which builds on
  import): corn, grapes on a frame, watermelon; each reference's features listed first; previews close up beside grade
  1's; one look in the game (the window's field and the 3D field, next to the avatar).
- **Done when**: built (`make-model.ps1`); triangles, size, foot, material names checked; the product owner has seen
  them (and their changes made).
- **Size**: M (the models' making not counted)

### T4b.4 and T4b.5 The other fifteen (**risky**: the look)
- **Change**: T4b.4: roses, squash, onion, blueberries, beans, peas (in `farm_crops_2.py`); garlic, lilies (in
  `farm_crops_3.py`); T4b.5: melon, sugar cane, peppers, raspberries, cucumber, wheat, sweet potato (`farm_crops_3.py`).
  As T4b.3: references first, the look-alikes side by side at the window's picture size, one look in the game each batch.
- **Done when**: as T4b.3 (shown with the result, not stopped for).
- **Size**: M each (the models' making not counted)

### T4b.6 Pictures, registry, 3D, on sale, update 43
- **Change**: `farm_sprites.py`'s cells (35 cells, under 400 KB); the registry's 18 (`garden.crop_…`, no collision);
  `index.js`'s `MODELS`; a Node check that every crop for sale has its picture, its `MODELS` entry, its registry entry
  and its model file; `tools/farm-economy.mjs` grades 2 and 3 on sale (`ON_SALE` 4; `rowsJson` with them,
  `farm-rows.json` made again; update 38's rows unchanged), `rowsSql43()`; `supabase/updates/update-43-farm-crops-2.sql`
  (the 18 rows, nothing else) and `setup.sql`; the Shop with 30 crops (what's open, then the next 3 locked, not all).
- **Done when**: Node: 43's rows word for word, setup.sql holds it, the pictures and models for every crop for sale; the
  SQL test (both ways): corn refused at level 10, bought at 11; grapes crop 4 times (each next crop on its plot's soil);
  the day's gift's and the welcome back's seeds by level (corn from 11, garlic from 26); the pretend server the same;
  steps83 (the level up to 11 says "New seeds in the Shop: Corn"; the tallest crop's tap); steps84 (the Shop with 30
  crops fits a phone); the version bumped.
- **Size**: M

### T4b.7 In the game, the docs, the stage review
- **Change**: a look in the game: the window's field and the 3D field with all 18 ripe beside grade 1's, next to the
  avatar; fixes; UI.md, PROJECT.md, SETUP-ONLINE.md (update 43: run with 42 when `main` gets the page), TESTING.md,
  SIZES.md, the board, the PRD's Result 4b; a fresh reviewer (lenses 1 and 2).
- **Done when**: the review's findings fixed or answered; `npm run check`, the SQL test both ways, steps83 to 88 pass.
- **Size**: M

### 4b's task review (23 December 2026)
A fresh reviewer (on the draft): 1 Blocker, 4 Major, 7 Minor, 3 Nits. Taken in: the draw calls of a field of different
crops (the Blocker: the product owner chose one shared mound: T4b.1, first); on sale only with the pictures and models,
update 43 with them, its stop (M1); a crop that crops again on every path (M2: the product owner: the vine stays); the
look judged early (the first three shown), references first, look-alikes side by side (M3); unique material names and
their check (M4); `rowsJson` with 4, update 38's rows unchanged (m1); SIZES.md's tall crops and the frame's budget (m2);
the Shop's 30 crops (m3); the gift's and welcome back's seeds by level tested (m4); the version (m5); the batches named,
sized M with the making not counted, helpers copied (m6); the tallest crop's tap, the models' Node check, the docs (m7);
nits: the triangle budget's two numbers (75,000 planned, 80,000 checked: kept), the rows' stage "4", `giftSeeds`.

## Stage 4c: rare seeds, golden crops, the crop book, collections

The plan: the PRD's "The contract: stage 4c" (with the product owner's answers: golden's shown guarantee, decided when
ripe; rare crops not pickable; the rare seed and bean wait 4 weeks). Luck's dice stay apart (`farm_golden_roll()`: no
golden unless a test asks). One stage review at the end. **Stops**: the product owner's try; running 44 with 42 and 43
when `main` gets the page (T4c.10).

### T4c.1 The numbers
- **Change**: `tools/farm-economy.mjs`: `COLLECTIONS` (name, needs, reward), `rareCropOf(day, level)` (by turn), golden
  with the 20th-harvest promise, the rare seed and the level-40 bean as gifts claimed (waiting 4 weeks), rare fruit ×2;
  checks (gems at most 3,000 a year with the collections; Blue crystal soil everywhere within three years once a day,
  its beans' headroom printed; a week's rare seed at most 2% more income); `rowsSql44()`; `--json` with them.
- **Done when**: `npm run check`'s model passes; the rows printed.
- **Size**: M

### T4c.2 The sums in `grow.js`
- **Change**: `COLLECTIONS`, `GOLDEN` (1 in 100, the 20th), `rareCropOf(day, level, crops)`, `collectionDone(c, finds,
  harvested)`, golden's words.
- **Done when**: Node: all against the model; `rareCropOf` over a year of days and levels the same as the model's.
- **Size**: S

### T4c.3 Update 44's skeleton (**risky**: every copy listed here once)
- **Change**: `supabase/updates/update-44-farm-rare.sql`: `farm_collections` (rows), `farm_plots.rare`, `golden`,
  `farm_farms.rare_since_golden`, `rare_from`, `farm_golden_roll()`, `farm_rare_crop(d, level)`, `farm_finds()`; the
  copies (42's `farm_plot_json`, `farm_act`; 40's `farm_plot_pickable`, `farm_pick`; 41's `farm_json`, `farm_claim`)
  made in T4c.4 and T4c.5; `setup.sql`.
- **Done when**: Node: 44's rows word for word, setup.sql holds it; the SQL test (both ways): the rows, the columns,
  `farm_rare_crop` against `grow.js` over a year × every level, `farm_finds()` yours only, anon refused; 40, 41 and 42
  run again after 44, then 44 again.
- **Size**: M

### T4c.4a Update 44: rare crops (plant, dig, harvest, picks) (**risky**: `farm_act` again)
- **Change**: plant `<crop>~rare` (a rare seed; refused for a crop that crops more than once), the plot's `rare`; dig:
  a rare seed back before it sprouts; harvest: rare fruit (luck on it), `farm_found` `rare`, the answer's `rare` and the
  collections it completed; `farm_plot_pickable` and `farm_pick`: a rare crop not pickable ("rare").
- **Done when**: the SQL test: planting rare, refused for grapes; the fruit `~rare` (×2, and Plump ×4 on sale); dig
  before sprouting gives the rare seed back, after not; a friend's direct `farm_pick` refused ("rare"); a harvest
  completing a collection says so.
- **Size**: M

### T4c.4b Update 44: golden
- **Change**: at planting a rare crop, golden rolled (`farm_golden_roll()` under 1 in 100, or the count at 19) and the
  count moved there (0 when golden); `farm_plot_json` shows `golden` once ripe; harvest: 2 golden beans, `farm_found`
  `golden`, the answer's `golden` and `beans`.
- **Done when**: the SQL test: golden by a fixed roll; 19 without, then sure; two rare crops growing at once keep the
  promise; hidden before ripe, seen by a friend once ripe; the beans.
- **Size**: S

### T4c.5 Update 44: the rare seed gift, the bean, collections
- **Change**: `farm_json` (41's): `rare_gifts` (gems days from `rare_from`, the last 28 days, not opened); `farm_claim`
  (41's): `rare:<day>` (28 days; the crop by `farm_rare_crop` at your level; from level 40 a golden bean), the gems gift
  opening it too; `collection:N` (needs met; once; the reward; the answer with the finds).
- **Done when**: the SQL test: day 7 (the gems gone, the rare seed still there), day 27 and 28 (gone); opened with the
  gems gift: not again; none before update 44's day; the crop by turn and at the level now; the bean from 40; each
  collection once when done, refused before; a resent request once.
- **Size**: M

### T4c.6 The pretend server and the calls
- **Change**: `fake.js` as update 44 (`FB.farmGolden`, `FB.farmRareOff`: as before 44; using `G.rareCropOf` and
  `G.COLLECTIONS`); `server.js`: `farmFinds`, the refusals' words.
- **Done when**: steps83 to 88 pass unchanged; Node: fake.js uses `G.rareCropOf` and `G.COLLECTIONS`.
- **Size**: M

### T4c.7 The window: rare seeds, the shimmer, golden, the warehouse, the cards
- **Change**: the gift's rare seed shown a week ahead with its odds; rare seeds in the picker (apart, held as {crop,
  rare}); the plot's shimmer and words; a golden plant once ripe; the dig question for a rare crop; a friend's rare crop
  marked not pickable; the warehouse's rare fruit and golden beans (what they're for; not in Sell all); the luck card
  with rare and golden; a completed collection said.
- **Done when**: steps89 (new; in `run.ps1` and TESTING.md): each of these; before update 44 nothing new.
- **Size**: M

### T4c.8 The Crop book
- **Change**: `panels.js`: the Crop book place (tiles, a crop's page, "How luck works", the keepsakes' shelf, the
  collections with their claims); the seventh place in the nav.
- **Done when**: steps89: the tiles (grown and not), a page with only its luck found, the guarantee's count, a
  collection claimed; steps84: the nav's 7 places and the Crop book fit a phone (360 px, sideways).
- **Size**: M

### T4c.9 The tints in 3D, the docs, the stage review (**risky**: the tints' look, tried early, close up)
- **Change**: `index.js`/`draw.js`: rare (cool, bright) and golden (gold) instance colours, with wilted as their
  product; UI.md, PROJECT.md, SETUP-ONLINE.md (update 44; held with 42 and 43), TESTING.md, the PRD's Result 4c; a
  fresh reviewer.
- **Done when**: steps89's 3D part; the review's findings fixed or answered; everything passes.
- **Size**: M

### T4c.10 Running updates 42 to 44 (a stop: the product owner's go, with `main`)
- **Change**: none in code: updates 42, 43 and 44 run, and `main` given the farm's page, in one sitting.
- **Done when**: the product owner has done it (or chosen otherwise).
- **Size**: S

### 4c's task review (23 December 2026)
A fresh reviewer: 1 Blocker, 7 Major, 9 Minor, 3 Nits. Taken in: golden rolled at planting, shown once ripe (B1: the
product owner: "Yes, roll at planting"); `farm_pick` copied (M1); the count where golden's decided (M2); the rare seed's
crop at your level when opened (M3); the rare seed gift's own key, 28 days, `rare_from`, the gems gift opening it (M4);
every copy listed in T4c.3, 40 to 42 run again after 44 (M5); the harvest's answer names what it completed (M6); T4c.1
and T4c.2 were coded before this review (M7: kept, checked against it), and the weekends rule (the product owner: weeks
5 to 13 together); T4c.4 split, T4c.9 risky, T4c.10 written, steps89's registration, `farm_rare_crop`'s check, the
fake's Node check (minors); nits: the dig question names golden beans lost; the money list.

## Stage H: planting from the hotbar (the PRD's "The contract: stage H")

steps90 (a computer) is started in TH.1 and grows with each task; steps91 (a phone, 390 × 844) comes in TH.5. The
pretend server answers at once and has no pace: steps90 wraps `Server.farmAct` to count calls and request ids and, where
a check says so, to answer 800 ms late. The test browser draws about a frame a second: the near check adds up `tick`'s
`dt`, and steps90 calls `worldGame.tick(0.1, …)` between the avatar's steps. Made-up pointers can't take the camera's
pointer capture: steps90 checks the garden never blocks the camera's events, not that the camera turned.

### TH.1 Where a tap lands
- **Change**: `grow.js`: `plotAt(x, z, slack)` (the window's, unchanged without `slack`; with it: a plot that holds the
  point first, else the nearest plot within `slack` metres, never outside the field's rectangle); `render/view.js`:
  `shown.pointAt(nx, ny, y)` beside `pointOn` (the ray to the level `y`: `{ x, z }` in the scene's metres, as `footOf`
  gives, or null) and `shown.hitAt(nx, ny)` (the first island thing the ray hits: `{ entry, distance }`, or null);
  `draw.js`: `cropUnder(nx, ny)` (the first of the garden's plants under a screen point: `{ plot, distance }`; weeds
  and bugs count as their plot's), from the view's camera. steps90 started (your home island, the farm, the camera set
  as steps83 sets it, a plot's place on the screen worked out).
- **Done when**: Node: `plotAt` without `slack` as before (its checks unchanged); with 0.15: 1 cm inside every
  plot's corners that plot; a point in a plot 10 cm from its neighbour that plot; 0.1 m into a middle path the nearest
  plot, 0.2 m null; 0.09 m past the rim null. steps90: a plot's middle to the screen and back by `pointAt` within 2 cm;
  `hitAt` on the field's soil gives the field, on a tree's leaves the tree; `cropUnder` on a tall crop's top gives its
  plot, nearer than the field.
- **Size**: M

### TH.2 Build's hotbar shows a lent set (**risky**: Build's own hotbar unchanged: steps69)
- **Change**: `features/build/index.js`: `hotbarOf(set | null)` in its export, and a `close` that drops a lent set;
  `worldHotbarShow` in play draws the set: the bar's label, each slot's picture from `model` (`pictureOf`) or its
  `icon`, the count, the `mark` icon, `locked` (dim, padlock), `aria-pressed`, the slot's name, and the set's `says` in a
  slim line (its own, polite, letting taps through) placed right after `#worldHotbar`, so the rules that hide the bar
  (talking, Build on phones, a phone on its side) hide it too. The same label and the same items' keys in order is the
  same set: changed in place (counts, pressed, locked, the line; focus kept); a new set waits while a pointer is down on
  the bar and for 0.5 s after a tap on it, then a quick fade (none with calm motion), the scroll back to its start. A
  click and the keys 1 to 9 call `set.use(n)`, only while the bar is shown. Its own things in Build mode or with `null`.
  `css/world.css`: the count, mark, locked and pressed slot, the line.
- **Done when**: steps69 passes unchanged; steps90: a set drawn (label, pictures, counts, the mark, a locked slot,
  pressed, the names "Radish seeds: 12 (key 1)", "Rare corn seeds: 1 (key 9)", "Corn seeds: from level 12", the line);
  a count changed keeps focus on its slot; a new set waits while a pointer is down on the bar and 0.5 s after a tap; the
  keys do nothing while the bar is hidden (by a style); the line hides with the bar; `null`: your things back.
- **Size**: M

### TH.3 By your field, the bar is your seeds
- **Change**: `garden/index.js`: the near check in `tick` (twice a second, from `three.field`, adding up `dt`: in within
  1.5 m after half a second, out past 3 m; only `onHome`, playing, the farm ready, the window shut); the set: your seeds
  in an order set when it's made (the last chosen first, the Shop's order, rare last with the sparkles mark), then only
  counts change (an emptied one stays at 0: its tap opens the Shop), locked ones above your level (a tap says why, holds
  nothing), More seeds as the 9th past 9 kinds, Buy seeds when none; lent and taken back (`hotbarOf`), its counts after
  each answer, made again when the window closes, taken back at `close`; `openScreen(place)`. `farm.js`: the last seed
  shared (`lastSeedOf()`, `chooseSeed(crop)`), and `openFarm` gives the context `openPicker` beside `openPanel`.
  `context.js`: `w.open(visit, place)` (`"shop"`, or `"seeds"`: the picker) and `w.act(plots, what, crop)` (the
  context's act, with its own request id).
- **Done when**: steps90: by the field your seeds (counts, pictures, the order, rare last with its mark, a locked one,
  the bar's name and line); away your things; the 1.5 m and 3 m edges from each side; walking past (0.1 s ticks
  between steps) keeps your things; the door's spot measured and said; More seeds opens the picker, Buy seeds and an
  emptied slot the Shop; a locked slot's tap says why and holds nothing; closing the window makes the order again, the
  seed chosen there first; a friend's field, Build, indoors: your things.
- **Size**: M

### TH.4a Holding seeds and the outlines
- **Change**: `garden/index.js`: hold and put down (the slot again, Escape, another slot, walking away, Build, the
  window opening, leaving); the listeners on the 3D view added while holding, taken away when put down and at `close`.
  `draw.js`: the outlines layer (empty plots of yours; drawn over everything, a little above the soil's tint; lit, a
  coral flash, a pulse; none of the flash and pulse with calm motion; one draw call; only while holding).
- **Done when**: steps90: a key holds (pressed, the line, outlines on the empty plots only, one layer); each way of
  putting down takes the outlines and the listeners away; with calm motion (`matchMedia` stubbed) no flash or pulse;
  holding nothing, a tap does nothing.
- **Size**: M

### TH.4b Which plot a tap means (**risky**: a tap against the camera's drag and pinch, on a phone)
- **Change**: `garden/index.js`: pointers that went down on the 3D view, the main button, one pointer; let go within
  8 px and 0.7 s; nothing stopped or prevented. From where it went down: `cropUnder` and `hitAt`, the nearer wins (a
  crop: its plot; the field: `pointAt` at the soil's height, the field's own metres, `plotAt` with 0.15; any other
  thing: nothing); lit on press; under a mouse, the plot lit as it moves (worked out at most once a frame); planted on
  lift only on the same plot.
- **Done when**: steps90: lit on press; let go on another plot: nothing planted; a tap 0.1 m onto a path plants that
  plot; a tap on a tall crop, and on a tree's leaves over an empty plot, plants nothing; a drag and a two-finger touch
  plant nothing; the camera's events never blocked (a later window listener still sees them, not `defaultPrevented`,
  the camera's controls still on).
- **Size**: M

### TH.4c Planting
- **Change**: `garden/index.js`: taps within 0.3 s in one `w.act` call (one request id); a plot on its way never sent
  twice; seeds counted with those on their way; lit till the answer; the words in the bar's line (planted, has a crop,
  not yours yet, none left, the level, the server's; a tap within 1 m off the field: "Tap the soil inside your field"
  and the outlines pulse); a refusal reads the farm again; leaving: taps still gathering sent at once, the answer's words
  dropped; the Garden button waits for plantings on their way.
- **Done when**: steps90 (`Server.farmAct` wrapped): a tap plants (the count down, the line, its mound drawn); 6 quick
  taps make at most 2 calls, each plot sent once, all 6 planted; 2 seeds left and 3 quick taps: the third says none
  left and isn't sent; the order the same after, an emptied slot at 0 in its place; a planted plot and an unbought one
  say why; a refusal reads the farm again; the window opened mid-planting (an 800 ms answer) shows it planted; leaving
  mid-planting says nothing, and the taps were sent.
- **Size**: M

### TH.5 steps91, the docs, the stage review
- **Change**: `tests/pages/steps91.js` (390 × 844: by the field the bar and its line fit and scroll, a held slot in
  view, a tap on a plot plants; in `run.ps1`'s singles and its phone sizes, TESTING.md); steps90 in `run.ps1` and
  TESTING.md; WORLD-ARCHITECTURE.md (the garden's and Build's lines in the features table; the request `hotbarOf` under
  talking between parts); UI.md (the hotbar's seeds and its line; the plots exception names the 3D field's plots and
  their safeguards); the PRD's Result H; hello.html's `?v=`; a fresh reviewer.
- **Done when**: `npm run check`; steps69, 83 to 91 pass; the review's findings fixed or answered.
- **Size**: M

### TH.6 The product owner's try (a stop)
- **Change**: none in code: the product owner confirms the defaults (1.5 m in, 3 m out; More seeds and Buy seeds; the
  outlines) and plants on a real phone (a headless test can't feel a finger); then one commit, when asked.
- **Done when**: the product owner has tried it (or chosen otherwise).
- **Size**: S

### H's task review (23 December 2026)
A fresh reviewer: 0 Blockers, 6 Major, 8 Minor, 1 Nit. Taken in: TH.4 (L) split in three (M1); the first thing under
a tap by `hitAt` and `cropUnder` with distances, the nearer winning (`pick` chooses by footprint: a tree's leaves over
the field would have given the field; M2); `plotAt`'s near miss: a plot holding the point first, then the nearest (the
plots in a bed touch; M3); the phone-size run as its own page, steps91 (one window size per page; M4); `farmAct`
wrapped to count calls and answer late (the pretend server has no pace; M5); the Done when lines now catch every
requirement (M6); the window's picker and `w.act` exposed, the near check adding `dt`, the camera's events checked as
not blocked, steps90 from TH.1, the line placed after the bar, gathered taps sent on leaving, hover once a frame, the
product owner's stop (minors); the same set defined, weeds and bugs as their plot (nits).

## Stage 4d: precious crops (the PRD's "The contract: stage 4d and 4e"; the groundwork both parts need)

The model first, then the models (the product owner sees Dusk melon early), then the sums, the server, the page. **The
stops**: T4d.2 (the product owner sees Dusk melon before the other two are made), T4d.10 (the product owner's try, with
updates 42 to 45). Tests run once at the end of the stage (WORKING_FAST), each new test's helpers checked against the
page's globals first (steps90's lesson). **Precious rows are `for_sale = false`**: every list that filters on `for_sale`
(the Shop's Seeds, the gifts, the welcome back, the weekly rare seed, the Crop book's grades, the level-up list, the old
pages) leaves them out by itself; what shows them reads `special`. **Before update 45** the page knows by `"special" in
rows.crops[0]` (as 4a's `"tier" in plots[0]`); `FB.farmPreciousOff` makes the pretend server's rows as before 45.

### T4d.1 The numbers model: precious crops and the beans
- **Change**: `tools/farm-economy.mjs`: a **`PRECIOUS` list of its own** (never in `LIST`/`CROPS`, so no ordinary check,
  rival, play choice or row changes): Dusk melon (40, every 3 days, 1 bean), Glass roses (50, every other day, 1),
  Wishing berries (60, once a day, 3 crops, 2), each `priced()` at its level and rhythm plus `3 × 24 × rateOf(level)`
  farm gold a bean, spread over its fruit and harvests, `seed: 0` (bought with beans), `special: "precious"`, `one` (its
  singular for words: "Wishing berry"); `cropRows()` adds them after every ordinary crop (sorts 31 to 33, stage `"4d"`,
  `for_sale: false`, with the new columns `special`, `beans`, `base`, `size`: none for ordinary rows); **`COLLECTIONS_44
  = 8`** (`rowsSql44()` unchanged) and collection 9, Precious (the three harvested: 2 beans); `rowsSql45()` (the three
  rows and collection 9); `--json` and `tests/pages/farm-rows.json` made again; a **player who spends beans on precious
  seeds first** (each as soon as its level and beans allow, then soil with what's left), beside the one who saves.
- **Done when**: `npm run check`'s model passes unchanged for ordinary crops; new checks: a precious crop's gold a day
  beats every ordinary crop of its rhythm and grade; the saver's crystal soil never held back by beans; the spender's
  days from level 70 (and 90) to its first Blue (and Purple) crystal soil printed; `rareCropOf` unchanged (it reads
  `CROPS`).
- **Size**: M

### T4d.2 The models: Dusk melon, Glass roses, Wishing berries (**risky**: the look; **a stop**: Dusk melon first)
- **Change**: `tools/blender/models/farm_crops_4.py` (`crop_kit.py`'s helpers; no collision, said in its script, as
  the other crops): Dusk melon ripe (young and growing are it smaller), **shown to the product owner** (a picture in the
  game, close up); then Glass roses (opaque petals, painted glassy highlights and an outline) and Wishing berries
  (silver-white star berries) with its vine between crops; their sprite cells (`farm_sprites.py`); the registry;
  `index.js`'s `MODELS` and `BETWEEN`.
- **Done when**: the product owner has seen Dusk melon (and said go on); `node tools/collide.mjs --check` and the model
  checks pass; each seen in the game close up (SUNRISE_NATURE_ART.md, SIZES.md); the field's triangles within budget
  (steps83's count).
- **Size**: M

### T4d.3 The sums in `grow.js`
- **Change**: the rows' `special`, `beans`, `one`; `preciousOf(rows)` (the three, in order); collection 9 in
  `COLLECTIONS`; `seedName(crop)` ("Wishing berry seeds"); `plant3d.js`'s `makeOrder` putting precious seeds last beside
  rare ones (never first by "last chosen"; past 9 kinds they may be under More seeds: accepted).
- **Done when**: Node: `tests/pages/farm-rows.json` is the model's; `preciousOf` and collection 9 match the model; the
  ordinary lists' filters (`for_sale`) leave the three out; `rareCropOf` the same as before over a year × every level.
- **Size**: S

### T4d.4 Update 45's skeleton (**risky**: every copy listed here once)
- **Change**: `supabase/updates/update-45-farm-precious.sql`: `farm_crops.special` (checked: precious or giant),
  `beans`, `base`, `size`, `one`; the three rows (`for_sale` false) and collection 9's row; `farm_found`'s check (`alter
  table farm_found drop constraint farm_found_what_check, add …`: `precious`, `giant`); **copied unchanged here, changed
  in T4d.5**: `farm_buy` (42's), `farm_act` (44's), `farm_plot_pickable` and `farm_pick` (44's), `farm_trick` (40's);
  `farm_rare_crop` and `farm_claim` need no copy (they read `for_sale`; no precious crop is a one-crop day crop);
  `setup.sql`.
- **Done when**: Node: 45's rows word for word, setup.sql holds it; the SQL test (both ways; **45 run at ALL mode's start
  and after every place it runs 40 to 44 again**, a `run45()`): the rows and columns, 44's crops and collections checks
  filtered to what's run; `farm_rare_crop` the same as before for every day of a year × every level; 40 to 44 run again
  after 45, then 45 again.
- **Size**: M

### T4d.5 Update 45: buying with beans, planting, picks and tricks, the keepsake
- **Change**: `farm_buy`: a precious seed for its golden beans (level and beans checked, never gold or gems, a request
  id); ordinary seeds as before; `farm_act`: planting a precious seed on the 24 plots (accepted by `special`, not
  `for_sale`); harvest: `farm_found` `precious` the first time, collection 9 among what it completes;
  `farm_plot_pickable`/`farm_pick` and `farm_trick`: refused on a precious crop ("precious"); helping still allowed.
- **Done when**: the SQL test: bought for beans (the beans gone, the seed there), refused below its level, without
  beans, and for gold; planted, grown; dug before sprouting the seed back (44's rule, a test only), after lost; a
  friend's pick and trick refused ("precious"), help allowed; the first harvest's keepsake once; collection 9 claimed
  once for 2 beans; the day's gift and the welcome back at levels 40, 50, 60 and 100 give ordinary seeds; a resent
  request once.
- **Size**: M

### T4d.6 The pretend server and the calls
- **Change**: `fake.js` as update 45 (`FB.farmPreciousOff`: the rows and columns as before 45); `server.js`: the
  refusals' words ("Precious crops are only their owner's", "Not enough golden beans").
- **Done when**: steps83 to 91 pass unchanged; Node: fake.js uses the rows' `special` and `G.preciousOf`.
- **Size**: S

### T4d.7a The window: the Shop's Precious part and the warehouse
- **Change**: `panels.js`: the Shop's **Precious** part (picture, level, what it grows into, its bean price; locked
  below its level, "From level N"; buying asks first: "Spend 2 golden beans on Wishing berry seeds? You'll have 3 left.
  Golden beans also make Blue and Purple crystal soil, from level 70."); the warehouse's beans words ("…and precious
  seeds"); none of it before update 45.
- **Done when**: steps92 (new; in `run.ps1` and TESTING.md): the Precious part (three, prices, one locked); its question
  word for word; bought (beans down, seeds up); the warehouse's words; before update 45 nothing new; steps84's phone
  sizes still fit.
- **Size**: M

### T4d.7b The window and the hotbar: planting, marks, digging, words
- **Change**: `farm.js`: precious seeds in the seed picker; a precious plot's mark and words ("precious: only its owner
  picks it"; a friend's view too); the dig question naming the beans lost after it sprouts; the level-up card's "Now
  open" naming "Dusk melon (precious)" at 40; the hotbar (T4d.3's order) with the star mark.
- **Done when**: steps92: planted from the picker and from the hotbar (last, the star); its mark; a friend's pick and
  trick refused with words, a friend's help works; dug before sprouting comes back, after asks naming the beans; level
  40's card names it.
- **Size**: M

### T4d.7c The Crop book: the precious row, the keepsake, collection 9
- **Change**: `panels.js`'s Crop book: a Precious row of tiles (dim and "From level N" until grown), each page as the
  others; the first harvest's keepsake on the shelf; collection 9 (progress, claim).
- **Done when**: steps92: the row; after a harvest, the keepsake on the shelf; collection 9 claimed once for 2 beans.
- **Size**: S

### T4d.8 3D
- **Change**: the three crops drawn on the field by stage (T4d.2's models in `MODELS`, Wishing berries' vine in
  `BETWEEN`); no new layer kinds.
- **Done when**: steps92's 3D part: each precious crop drawn when ripe (its model), the vine between crops.
- **Size**: S

### T4d.9 The docs and the stage review
- **Change**: UI.md, PROJECT.md, SETUP-ONLINE.md (update 45: held with 42 to 44), TESTING.md, WORLD-ARCHITECTURE.md's
  garden row, the PRD's Result 4d; hello.html's `?v=`; one test run of the farm's pages; a fresh reviewer.
- **Done when**: `npm run check`; the SQL test both ways; steps83 to 92 pass; the review's findings fixed or answered.
- **Size**: M

### T4d.10 The product owner's try (a stop)
- **Change**: none in code: 4d pushed to the preview when asked; the product owner tries it once updates 42 to 45 are
  run (held together until `main` gets the farm page: T4a.10's stop).
- **Done when**: the product owner has tried it; then 4e's tasks.
- **Size**: S

### 4d's task review (23 December 2026)
A fresh reviewer: 0 Blockers, 6 Major, 4 Minor, 4 Nits. Taken in: precious crops in a `PRECIOUS` list of their own,
never in `CROPS` (its checks, rivals and play untouched), `COLLECTIONS_44` keeping update 44's rows (M1); `for_sale =
false`, so every old filter leaves them out, and what shows them reads `special` (M2); update 45 in the SQL test's ALL
mode at every re-run (M3); the window's task split in three (M4); the models moved up, Dusk melon a stop (M5); the
missing Done when lines (level 40's card, the warehouse's words, the Crop book's row, a friend's help, the gifts at
levels 40 to 100) (m6); the copies named exactly (`farm_buy` 42's, the `farm_found` constraint by name) (m7); the dig
rule already 44's (a test only) (m8); the spending player's rule (seeds first) and what's printed (m9); before update 45
detected by the rows (m10); nits: precious seeds past 9 kinds under More seeds (accepted), no collision on crops, where
the beans' words live, "Wishing berry seeds".

## Stage 4e: the big bed and giant crops (the PRD's "The contract: stage 4d and 4e", 4e's part)

The product owner (23 December 2026): "Go on to 4e now" (4d and 4e tried together once updates 42 to 46 are run). The
model first, then the models (**a stop**: the big bed and the giant pumpkin shown before the other giants), the sums,
the server, the page. Tests once at the end of the stage (WORKING_FAST); each new test's names checked against the
page's globals first.

### T4e.1 The numbers model: giants and the big bed
- **Change**: `tools/farm-economy.mjs`: a `GIANTS` list of its own (never in `CROPS`): giant pumpkin (2 × 2, level 30),
  giant watermelon (3 × 3, 36), giant sunflower (4 × 4, 45), each a week (the weekly rhythm), `special: "giant"`, its
  `base` and `size`; its harvest's fruit (of its base crop) set so its **profit a week is about one day of a
  once-a-day child's whole farm at its level** (the model's day's gold at that level), its seed **at most a third of
  its harvest's sale**; `BIGBED` (level 30; its price **60 days of the giant pumpkin's profit a day**); `cropRows()`
  adding the giants after the precious rows (`for_sale` false); `rowsSql46()`; the player who grows a giant a week from
  the big bed's level (the big bed bought when its gold allows, seeds kept).
- **Done when**: `npm run check`'s model passes; checks: each giant's sale ≥ 3 × its seed; its profit a week within
  ±20% of a day's gold at its level; the big bed adds at most about 15% to a once-a-day child's gold a week once bought,
  and pays back within 60 days; a giant is never the best gold an hour for a child who plays every hour; ordinary
  numbers unchanged; the printout names the giants' fruit, seeds and the big bed's price.
- **Size**: M

### T4e.2 The models: the big bed, the giants, their piles (**risky**: the look and the triangles; **a stop**: the big bed
and the giant pumpkin shown first)
- **Change**: `tools/blender/models/farm_giant.py` (`crop_kit.py`'s helpers): the big bed (a raised timber bed 4 × 4
  plots' size, about 3.4 m square, the field's timber and soil; **its collision built in**: a box over the whole bed, so
  nobody walks onto it: COLLISION.md); the giant pumpkin (about 1.5 m across), **shown to the product owner** with the
  bed; then the giant watermelon (about 2.3 m long) and the giant sunflower (about 4 m tall: SIZES.md); a pile of each
  base fruit for the harvest's moment (pumpkins, watermelons, sunflower heads); the registry; collide.json.
- **Done when**: the product owner has seen the big bed and the giant pumpkin (and said go on); each seen in the game
  close up; `node tools/collide.mjs --check` passes; each giant in full at most about 6,000 triangles, the bed 2,000.
- **Size**: L → done as M by the stop (the rest after the go)

### T4e.3 The pictures: the big bed slantwise, the giants' own sheet
- **Change**: `tools/blender/farm_sprites.py`: the big bed's slanted picture (its own camera, `BIGBED_VIEW`, filling the
  window's width) and a giants' sheet (each giant's stages at its real size on the bed: no 1.7×); `grow.js`'s
  `BIGBED_VIEW`.
- **Done when**: Node: the sheet's JSON and `grow.js` agree (as the field's); the pictures written.
- **Size**: M

### T4e.4 The sums in `grow.js`
- **Change**: `giantsOf(rows)`, `BIGBED` (plot 100, its level), `giantWords(plot, crop, now)` (its size in metres and when
  it's ripe: "1.8 m tall, ripe Saturday"), the next soil counting plots under 24 (`nextSoil`), the lists' rule for giants
  (the big bed's picker giants only; never the field's picker or the hotbar).
- **Done when**: Node: the giants' rows the model's (farm-rows.json); `nextSoil` never offers plot 100; `giantWords`
  over a week; the field's picker and hotbar lists leave giants out.
- **Size**: S

### T4e.5 Update 46's skeleton (**risky**: every copy listed here once)
- **Change**: `supabase/updates/update-46-farm-giants.sql`: the giant rows; the plot checks allowing 100 (`farm_plots`,
  `farm_picks`, `farm_tricked`, `farm_log`: `plot between 0 and 23 or plot = 100`, by their constraints' names);
  `farm_farms.bigbed` (the day bought); **copied unchanged here, changed in T4e.6 and T4e.7**: `farm_buy` (45's),
  `farm_act` (45's), `farm_soil` (42's), `farm_plot_pickable`, `farm_pick` (45's), `farm_trick` (45's), `farm_help`
  (its latest), `farm_json` (44's), `farm_visit_json` (its latest); `setup.sql`.
- **Done when**: Node: 46's rows word for word, setup.sql holds it; the SQL test (both ways; 46 at the second run's start
  and after every re-run): the rows, the checks, 40 to 45 run again after 46, then 46 again.
- **Size**: M

### T4e.6 Update 46: the big bed and giants (buy, plant, grow, harvest, soil)
- **Change**: `farm_buy_bigbed(request)` (level 30, the gold, one only; makes plot 100's row); `farm_buy`: giant seeds
  for gold, one held of each (refused with one in the bag), only with the big bed; `farm_act`: plot 100 takes giants only,
  giants only plot 100 (with words); its harvest gives its base crop's fruit (`fruit` of the base item), its XP, no luck
  roll, `farm_found` `giant` (the keepsake flag in the answer), counted as `kind:<giant>`; a giant seed dug before it
  sprouts comes back; `farm_soil`: plots under 24 only.
- **Done when**: the SQL test: the big bed bought once (level, gold), plot 100 there; giant seeds bought (one held),
  refused without the big bed; a giant only on 100, nothing else on 100; grown a week, harvested: the base fruit, the
  keepsake once, `kind:veg.giant_pumpkin` counted, "Big fruit" not completed by it; dug before sprouting the seed back;
  soil never offered for 100; a resent request once.
- **Size**: M

### T4e.7 Update 46: friends and the big bed
- **Change**: `farm_visit_json` and `farm_json` (the big bed: `bigbed`, plot 100 in `plots`); `farm_plot_pickable`,
  `farm_pick` (reason "giant"), `farm_trick` (refused on 100 and on giants); `farm_help` (plot 100 helped).
- **Done when**: the SQL test: a friend sees the big bed and its giant; their pick and trick refused ("giant"); their
  help on it welcome.
- **Size**: S

### T4e.8 The pretend server and the calls
- **Change**: `fake.js` as update 46 (`FB.farmGiantsOff`: as before 46); `server.js`: `farmBuyBigBed`, the refusals'
  words; `context.js`'s `buyBigBed`.
- **Done when**: steps83 to 92 pass unchanged; Node: fake.js uses the rows' `special` and `G.giantsOf`.
- **Size**: S

### T4e.9 3D: the big bed beside the field (**risky**: placement and Build)
- **Change**: `index.js`: the big bed put down beside the field once bought (`land/farm-field.js`'s search anchored on
  the field: the field stays, the door clear; the island's own nature moved aside; in play only; put back if gone; one
  marked `ref: "b"`); Build: moved and turned, never copied or deleted (`isFarmBed` for both); room checked before it's
  offered (`bigBedRoom()`); WORLD-ARCHITECTURE.md's marks.
- **Done when**: steps93: bought → put down beside the field, saved; no room → not offered ("Make room beside your field
  in Build first"); Build can move it, not delete it; gone → put back; `npm run walkmap` and the collision report fine.
- **Size**: M

### T4e.10 3D: the giant growing, tapped, its moment
- **Change**: `index.js`/`draw.js`: plot 100's giant on the big bed by stage, its size following its progress within a
  stage (one instance's scale); weeds and bugs across the bed; `plant3d.js`: a tap on your own ripe giant harvests it
  (an unripe one says when it's ripe; the hotbar never plants there); the moment: the giant swaps for its fruit pile
  (still with calm motion), said in the live region; draw calls counted (a speed test's way).
- **Done when**: steps93: the giant drawn by stage and growing within one; a tap on it unripe says when, ripe harvests it
  (the pile shown, said); the hotbar's tap on the bed plants nothing; the field and bed within the draw-call budget.
- **Size**: M

### T4e.11 The window: the Shop's big bed and giants; Field / Big bed
- **Change**: `panels.js`: the Shop's **Big bed** offer (from level 30: the three giants' pictures and levels, its price,
  asked first; not offered without room) and **Giant** part once bought (seed price in gold, Buy 1, one held); `farm.js`:
  **Field / Big bed** (two 44 px buttons, `aria-pressed`, plain status "Big bed: ripe"), the Big bed view (its picture,
  its giant, its words "1.8 m tall, ripe Saturday"), the tools on it (Seeds holds giants there, Tend all and Harvest all
  include it, the trowel asks first), the harvest card ("A giant pumpkin! 180 pumpkins", See it, the keepsake).
- **Done when**: steps93: the offer and its question; the Giant part (one held); Field / Big bed; planted, tended,
  harvested in the window (the card, See it closes the window); before update 46 nothing new; steps84's phone sizes.
- **Size**: M

### T4e.12 The Crop book and friends' views
- **Change**: the Crop book's Giants row and keepsakes; a friend's window: Field / Big bed, help only (tricks and picks
  refused with words); a friend's island: the big bed and giant drawn.
- **Done when**: steps93: the Giants row and keepsake; a friend's Big bed view (help works, a pick refused with words);
  the giant on their island in 3D.
- **Size**: M

### T4e.13 The docs, the stage review, the product owner's try (a stop)
- **Change**: UI.md, PROJECT.md, SETUP-ONLINE.md (update 46: held with 42 to 45), TESTING.md, WORLD-ARCHITECTURE.md, the
  PRD's Result 4e; hello.html's `?v=`; one test run of the farm's pages (83 to 93); a fresh reviewer; then the product
  owner's try of 4d and 4e (with updates 42 to 46).
- **Done when**: everything passes; the review's findings fixed or answered; the product owner has tried it.
- **Size**: M

### 4e's task review (23 December 2026)
A fresh reviewer: 0 Blockers, 7 Major, 11 Minor, 4 Nits. Taken in (each task's change and Done when read with these):
- **Plot lists up to 25** (24 and the big bed) in `farm_act`, `farm_help` and the pretend server (T4e.6 to T4e.8): Harvest
  all, Tend all and Help all over 24 plots and the big bed work (M1).
- **The room check outside World** (T4e.9, T4e.11): a hook through `context.js`, `room()`, null on the Dashboard's
  window: there the bed isn't sold ("Buy it from the Garden on your island") and See it isn't offered (M2).
- **The bed's collision from the ground to 1.7 m** (T4e.2): a jump (about 0.9 m) never lands on it; steps93 walks and jumps
  at it from all four sides (M3).
- **The bed follows Build on its own** (T4e.9, T4e.10): its giant drawn in its own group (`three.bed`), so moving the
  field moves only the field's plants and moving the bed only its giant (M4).
- **"The big bed", never "Plot 101"** (T4e.4: `G.plotName(n)`; T4e.11): no word, label or live-region text says 101 (M5).
- **T4e.11 split** in three: 11a the Shop (the offer and the Giant part), 11b Field / Big bed and its view (keys, labels),
  11c the tools on the bed and the harvest card (M6).
- **The moment from any harvest** (T4e.10): the pile comes from `hooks.answered` for a harvest of plot 100 (the window's or
  a tap's) and stays till you leave the island; with calm motion it simply appears (M7).
- Minors: T4e.10 **risky**, its tap listened for in play near your bed (Build's tap rule), a friend's giant does nothing,
  with seeds held the bar says "The big bed's giant grows in the Garden"; the giant's size stepped (2% steps) so a 10 s
  check doesn't redraw everything; the model's day's gold `plotsAt(L) × 24 × rateOf(L)`, ±10%, level 45 within a year
  (checked); `BIGBED` in `grow.js`, its price Node-checked against update 46; Done when lines added: fertiliser on the bed,
  the dig question, level-up cards naming giants (30, 36, 45), Help all with the bed, a friend's trick refused in the
  window, giant seeds never in the hotbar (steps93), the Crop book before update 46, `farm_trick`'s words for giants; the
  giants' sheet loaded and painted (T4e.3); `giantWords`' metres from each giant's model (tall for the sunflower, long for
  the watermelon, across for the pumpkin); no room when it's put down said (and put down after Build), "gone" looked for in
  every piece of the island; T4e.2's piles at most 2,000 triangles, the bed `tray: false`; Build's words for the bed (it
  says "farm's field" now); a Node check that the starter island has room for the bed beside its field (T4e.4);
  `farm_plot_json` needs no copy (plot 100's row is as any); fast fertiliser on giants on the money PRD's list (T4e.13).
- Nits: the card's Photo reminder; a smaller giant in the bed's middle; steps93 in `run.ps1` and TESTING.md; the review
  and the product owner's try apart (T4e.13 the review, T4e.14 the try).
- The product owner, 23 December 2026: "you stop too much at the end you can check if image ok": T4e.2's stop is my own
  close check of each model's pictures (done: the bed, the three giants and their piles, each fixed where it was off).

## Stage L: no daily limits, as many as you have (the PRD's "The contract: stage L")

The model first, the sums, the server (the riskiest), the pretend server, the page; tests once at the end (TL.6:
WORKING_FAST). Until TL.5, the old names (`TEND_XP_DAY`, `HELP_XP_DAY`, `FAST.perDay`) stay in `grow.js` so the page and
the pretend server still build; TL.5 removes them with their last readers.

### TL.1 The numbers model
- **Change**: `tools/farm-economy.mjs`:
  - `FAST` without `perDay`; `GEM_ITEMS`' fast fertiliser without "at most 3 a day"; `RULES` without `TEND_XP_DAY` and
    `HELP_XP_DAY` (`TEND_XP: 1`, `HELP_XP: 1` instead).
  - Tending XP in `play()` for every player: 1 for each natural problem fixed (tricks give none), no cap.
  - The helpers "once a day, helps 20 friends" and "every hour, helps 10 friends" replace "helps friends (the day's
    limit)": each friend a once-a-day farm at the helper's level (`plotsAt(L)` plots, 2 problems a crop), its problems
    shared by its helpers (once a day: a fifth; every hour: four fifths). A scratch try (23 December): once a day with 20
    reaches level 20 in 0.91 × once a day's time, gold 1.07 ×; every hour with 10: 0.79 × twice a day's time, gold 1.11 ×
    every hour's. So 1 XP a problem stays; if the real model disagrees, `HELP_XP` becomes a share and TL.3 makes the
    XP columns numeric (`farm_help`'s `give`, `farm_friend_day.n`).
  - Fast fertiliser: the all-gems player with no cap; a saver (30 days of gems, spent at once on its giant and precious
    crops); the 15% check over weeks 1 to 4 taken together, then each window; the gold a gem buys at its best use printed.
  - `trickPrice(L)` (about half an hour of one plot's gold, as `dogFood`), in the levels' rows (`trick`), printed beside
    5% of a crop; `rowsSql47()` and `--sql47` (the levels' `trick` column), in the usage lines.
- **Done when**: `node tools/farm-economy.mjs --check` passes; the helpers' numbers printed; `farm-rows.json` regenerated.
- **Size**: M

### TL.2 The sums
- **Change**: `grow.js`: `trickPrice` read from the levels' rows; `TRICK_FROM` (1800 s: tricks only on crops whose
  growing, `c.grow`, is half an hour or more, as `problemsFor`); `itemOf` knowing `trick.weed`, `trick.bug` (kind `trick`,
  names "weed", "bug"). `tests/node/garden.mjs`: the trick prices against the rows; `TRICK_FROM`.
- **Done when**: Node passes.
- **Size**: S

### TL.3 Update 47 (**risky**: every copy listed here once)
- **Change**: `supabase/updates/update-47-farm-no-limits.sql` (the scratch generator, from these latest copies):
  - **Update 42's three checks made `not valid`** (42 is held, run nowhere yet: said in its header): without it, 42 run
    again fails once anyone holds a weed (update 39's note). 47's items check adds `trick\.(weed|bug)`, `not valid` too;
    its header says to run 47 after any re-run of 42 to 46.
  - `farm_levels.trick` (the model's `--sql47`); `farm_log.kind` (null before 47; `'weeds'`/`'bugs'` for a trick).
  - `farm_buy` (46's): tricks for farm gold, 1 to 99, only with a real friend ("Tricks open once you've been friends a day
    with someone who plays their farm"); **no count** (never "buy": the main task "Buy 5 seeds").
  - `farm_act` (46's): `feed_fast` without `fast_used` and `left_today`; tend without the 30's cap.
  - `farm_help` (46's): no cap. `farm_visit_json` (40's): no `help_xp_left`. `farm_json` (44's): `tricks_open` (a
    real friend exists).
  - `farm_trick` (46's): the checks in this order: a real friend, a crop there, not precious or giant, its first half,
    once each from you, 3 a crop, **its growing half an hour or more**, then **one from your bag** ("You have no weeds" /
    "You have no bugs"); writes the log's `kind`; its answer adds `me: {items}` (as `farm_pick`'s).
  - `farm_log_read` (39's): returns `kind`.
  - `farm_sell` unchanged (its pattern refuses `trick.%`: tested); `setup.sql` synced (38 to 47).
- **Done when**: the SQL test, both ways (47 after every re-run):
  - a fourth and a tenth fast bag in a day used; tending and helping past 30 XP in a day;
  - tricks bought (refused with no real friend; no main-task progress), used from the bag (the answer's items one
    fewer), refused with none and on a crop under half an hour, the crop's 3 kept, pulling one gives no XP, never sold;
    the log's kind;
  - the old checks changed and said: tending's cap (302 to 305), `help_xp_left` (718), `left_today` and "three today"
    (1094, 1099); Alex, Gil and Quin given bags before their tricks (690 to 726); the precious and giant refusals (1400,
    1499) still first;
  - Node: 47's literals against the model.
- **Size**: L

### TL.4 The pretend server and the calls
- **Change**: `fake.js` as update 47; **`FB.farmLimitsOn`** plays the old server: its own 30, 30 and 3 (not `grow.js`'s),
  no tricks sold, no bag needed, `rowsNow()` drops `trick` from the levels (as `farmPreciousOff`), no `kind` in the log,
  no `tricks_open`; `context.js`: `trick` merges `a.me.items` (as `pick`); `server.js`'s friendly words gain "Tricks open".
- **Done when**: `tsc` passes and the diff is read against update 47 (the page tests run once, in TL.6).
- **Size**: M

### TL.5 The page
- **Change**:
  - `farm.js`: its own 4th-bag refusal gone (`G.FAST.perDay`'s readers); "more left today" only when the server sends
    `left_today`; `FAST_WHY["three today"]` kept (the old server still says it); the helping line's "(friends' tricks
    give no XP)" only when `help_xp_left` is absent or above 0, "no more helping XP today" only when it's 0; the trick
    tools show their counts as the fast tool does (" × 4"), and with none a tap says "You have no weeds"; the comments
    at 658 and 804 fixed.
  - `panels.js`: the bags' and Shop's "3 a day" words only when the server's rows say so (none after 47); the Shop's
    **Tricks** part (a weed and a bug, the price, Buy 1, Buy 5, the count held; its words; before `tricks_open`, when it
    opens; none before 47); the log in `friends()`: a friend's tricks on one day grouped on one line ("Sam: 6 weeds, 6
    bugs · Today"; old entries without `kind` as "tricks"), Block beside it on the line (`safety()`'s `ctx.block`).
  - `grow.js`: `TEND_XP_DAY`, `HELP_XP_DAY`, `FAST.perDay` removed with their last readers.
- **Done when**: `tsc` and `npm run check` pass; steps94 (TL.6) covers each.
- **Size**: M

### TL.6 steps94, the one test run, the docs, the stage review
- **Change**: `tests/pages/steps94.js`: the Tricks part and its words; before a real friend; buying 1 and 5; the counts on
  the tools (× 4 becomes × 3 after a trick); "You have no weeds"; the log's grouped line and its Block; fast fertiliser 4
  times in a day; no XP-left words; under `FB.farmLimitsOn` the old words (3 a day, "more left today", no Tricks part);
  a phone's size; in `run.ps1`. The old checks changed and said: steps86 277 to 288 (tricks with bags), steps88 129,
  144 to 145 and 156 (the fast bag's limit, now under `FB.farmLimitsOn`). UI.md, PROJECT.md, SETUP-ONLINE.md (update 47
  held with 42 to 46; 42's checks now `not valid`), TESTING.md, the money PRD's note, the PRD's Result L; hello.html's
  `?v=`; **one test run** of the farm's pages (83 to 94); a fresh reviewer.
- **Done when**: everything passes; the review's findings fixed or answered.
- **Size**: M

### TL.7 The product owner's try (a stop, with 4a to 4e's: updates 42 to 47 run with `main`)
- **Done when**: tried.
- **Size**: S

### Stage L's task review (23 December 2026)
A fresh reviewer: 0 Blockers, 5 Major, 4 Minor, 3 Nits. Taken in above: the log's `kind` and Block on the grouped line
(M1); the trick's answer with your items (M2); `tricks_open` in `farm_json` (M3); the SQL test's old checks listed, the
tricksters' bags, `farm_trick`'s order, update 42's checks `not valid` (M4); the old names kept till TL.5, TL.4 checked by
`tsc`, `FB.farmLimitsOn`'s own numbers and `trick` dropped from its rows, steps86's checks (M5); no count for tricks
(m6); the old server's words kept (m7); numeric XP only if `HELP_XP` is a share (m8); "Tricks open" in the friendly
words (m9); " × N" counts, `rowsSql47`, the half hour by `c.grow` (nits).

## Stage S1: the Shop's tabs and cards (the PRD's "The contract: stage S", S1's part)

(Stage R, fruiting plants harvested 3 times, was planned and reviewed on 23 December 2026, then replaced by the
product owner's special plants: its tasks were never started.)

The product owner's go (23 December 2026): "yes go ahead and keep going". No server change: the page only. UI.md first;
the order: the tabs and where each part lives, then the seed cards, then keys and looks, then the tests (one run at the
end: WORKING_FAST).

### TS1.1 The tabs and their links
- **Change**: `panels.js`'s `shop()` becomes four tabs (Seeds, Pets, Items, Rare: 44 px buttons in a row, `aria-pressed`,
  the pressed one lavender, as the Field / Big bed switch), each drawing its part in place; a tab shows only once the
  server has what it sells (Pets once update 40's settings are there; Rare once precious seeds are, and later special
  plants); the tab last chosen kept while the window's open; `farm.js`'s `showPanel(name, tab)` and
  `ctx.openPanel("shop", tab)`: a plot for sale opens Items, the seed picker's Buy seeds and the hotbar's Buy seeds or an
  emptied slot open Seeds (an emptied precious slot Rare); `context.js`'s `w.open(visit, place)` passes the tab;
  `keyOf` and `run()` keep focus on a tab's button after a buy.
- **Done when**: `tsc`; the steps checks written (run in TS1.6).
- **Size**: M

### TS1.2 Every part in its tab
- **Change**: **Items**: the next plot (Land), better soil, Gems (fast fertiliser), Tricks, the big bed and giant seeds,
  each part as it is now (its words, questions and checks); **Rare**: the Precious part; **Pets**: the guard dogs, all of
  `settingsPart` moved from the Friends place (buying, Guard, Home, food), the Friends place keeping a line "Your guard
  dogs: in the Shop's Pets" with a button to it; the Pets part's opening words as the Friends place's about dogs.
- **Done when**: `tsc`; the steps checks written.
- **Size**: M

### TS1.3 The seed cards
- **Change**: the Seeds tab: **the plant of the day's place left for S2**; the cards in a grid (the Crop book's tiles
  made one shared grid: `auto-fill, minmax(96px, 1fr)`: 3 across at 375 px, 4 from 600 px): each card a button: the
  crop's picture, its name, "Grade N", its time label, its price short (`G.short`: "800K"), "You have 3" when you do;
  **your open crops, then the next 4 locked** (the picture dimmed, a padlock icon, "Level 31" in full contrast; its
  price shown; a tap says "Tomato: from level 5." in the live region), then "N more crops to come"; tapping an open card
  shows its **buy card** in place (its picture and name, "sells for 500 each, 16 a crop", its XP, its time; Buy 1, Buy
  5, Buy 10, each disabled past your gold; Back to the cards), focus on its first Buy, Back returning focus to its card;
  each card's spoken name says it all ("Tomato, grade 1, overnight, 800 farm gold, you have 3"; "Peppers, locked: from
  level 30").
- **Done when**: `tsc`; the steps checks written.
- **Size**: M

### TS1.4 Keys for both grids
- **Change**: one helper (`gridKeys(container)`) for the seed cards and the Crop book's tiles: one Tab stop (roving
  `tabindex`), arrows across and down as laid out (the columns read from the grid's layout), Home and End; focus kept
  on the same card after a redraw.
- **Done when**: `tsc`; the steps checks written (arrows move by the columns at 375 px and on a computer).
- **Size**: S

### TS1.5 The look (`css/farm.css`)
- **Change**: the tab row (wrapping never: scrolling sideways on narrow screens, the pressed tab kept in view), the
  cards (cream, lavender edge on focus and hover, two-tone focus outline), locked cards (picture `grayscale` and
  dimmed, text at full contrast), the buy card; a phone on its side keeps the tabs in view above the part; dark theme
  as the farm's.
- **Done when**: the steps checks written (UI.md's 44 px and nothing wider than the screen at 375 px, upright and on its
  side; contrast of the locked card's words).
- **Size**: S

### TS1.6 The tests, the docs, the one run, the stage review
- **Change**: steps83 (its Shop rows become cards: buying from a buy card, focus after it, the next 4 locked and "more to
  come"; UI.md's old "the next 3" rule changed), steps84 and steps85 (every tab at a phone's size, upright and on its
  side), steps86 (the guard dogs in Pets; the Friends place's line), steps88 (corn's card; the Gems part in Items),
  steps90 and steps91 (the hotbar's Buy seeds opens Seeds), steps92 (Precious in Rare), steps93 (the big bed and giant
  seeds in Items), steps94 (Tricks in Items), and whatever else opens the Shop (searched: `place("shop")`,
  `farmBuy`, `heads()`); a new check: a plot for sale opens Items, the Crop book's tiles take arrows; UI.md (the Shop),
  PROJECT.md, TESTING.md, the PRD's Result S1; hello.html's `?v=`; **one test run** of the farm's pages (83 to 94); a
  fresh reviewer.
- **Done when**: everything passes; the review's findings fixed or answered.
- **Size**: L

### TS1.7 The product owner's try (a stop: S1 needs no update, so it can go to the preview at once)
- **Done when**: tried.
- **Size**: S

### S1's task review (23 December 2026)
A fresh reviewer: 0 Blockers, 4 Major, 8 Minor, 5 Nits. Taken in (each task read with these):
- **The order**: TS1.4 (keys) first, on the Crop book as it is, then the tabs and cards; TS1.6 split: the tests, then
  the docs, the run and the review (m12).
- **TS1.4**: the Crop book's tiles not yet grown `aria-disabled` (focusable; a tap says "Corn: from level 11, not grown
  yet"), never `disabled`; the roving Tab stop moved on `focusin`; Home and End to the grid's first and last (M1, m11).
- **TS1.1**: the big bed's seed picker opens Items, an emptied precious slot Rare, an emptied rare (shimmering) slot
  the warehouse (Seeds never sells them); the fast tool's "in the Shop's Gems" says Items; the tab passed as
  `"shop:items"` through `openScreen` → `w.open` → `showPanel(name, tab)`; **focus kept on every redraw**: `drawNav`
  and `drawPanel` note the focused element's key (`keyOf` with `[data-tab]`, `[data-place]`) and focus it again; a tab
  click focuses its tab; `run()`'s fallback: the pressed button, else the nearest enabled one in the same part (on the
  buy card Buy 1, then Back), else the pressed tab; the remembered tab and the open buy card live with the panel state
  (cleared on a new window; the buy card on a tab change or a link naming a tab); the tab row named "Shop" (M2, M3, m5,
  m6, m7, nits).
- **TS1.2**: the Friends line in both places `friends()` draws the dogs, only when `d.settings` is there (m9).
- **TS1.3**: `gradeOf` copied into `grow.js` with a Node check against the model; "N more crops to come" counts the
  for-sale crops beyond the 4 shown (none when 0); the Seeds tab keeps its "Seeds" heading; prices short only from
  10,000 (`G.short`), in full below; after Buy 5 the buy card stays open, "You have" updated, focus on Buy 5 (m6, m8,
  nits).
- **TS1.5**: on a phone on its side (844 × 390) the tab row stays in view (sticky, opaque) when the part scrolls; the
  columns read from the layout (no fixed "4 from 600 px") (m10, nit).
- **TS1.6**: the "before update N" checks rewritten as which tabs and parts show (before 40: no Pets tab, no Friends
  line; before 42: Items only Land; before 45: no Rare tab; before 46 and 47: no Big bed, then no Tricks in Items:
  steps86:233, steps88, steps92:51, steps93:49, steps94:77); steps89:109 and steps92:139 (tiles `aria-disabled`);
  steps84:118/125 (dogs in Pets); a check that an emptied precious slot opens Rare; after the hotbar's Buy seeds and
  after `again()`, focus on the pressed tab (M4, M1, m9, m7, M3).

## Stage S2: the Rare tab, special plants, the plant of the day (the PRD's "The contract: stage S", S2's part)

The product owner's go (23 December 2026): "yes go ahead and keep going"; 24 December: "you stop too much, keep going".
**One update for the whole of stage S**: update 48 holds all five special plants' rows and rules (challenges, powers,
the lantern tree's seeds), so S3 needs no update of its own and the ranch keeps 49 and 50; **S2's page shows grapes
and the honey bush** (a page list, `SPECIAL_SHOWN`, which S3 widens once the other three have their models). The model
first, then the honey bush's model, the sums, the server, the pretend server, the page, 3D; tests once at the end
(WORKING_FAST), each new test's names checked against the page's globals first. **Before update 48** the page knows by
`"power" in rows.crops[0]` (as 4d's `"special"`); `FB.farmSpecialOff` makes the pretend server's rows and answers as
before 48. Special plants are `for_sale = false` with `special = 'plant'`: every list filtering on `for_sale` (Seeds,
gifts, the welcome back, the weekly rare seed, the level-up list) leaves them out by itself; what shows them reads
`special`. **Special plants never help each other** (powers go to ordinary and precious crops; giants are on the big bed):
no power on a power.

### TS2.1a and TS2.1b The numbers model: special plants and their rows (a); the players, the plant of the day, friends' gifts and the checks (b)
- **Change**: `tools/farm-economy.mjs`:
  - **A `SPECIAL` list of its own** (never in `CROPS`): `[id, name, one, level, harvests, power, power_n, challenge,
    target]`: Grapes (`fruit.grape`, 10, 4, none, harvest 20), Honey bush (`flower.honey_bush`, 20, 6, fruit 0.1,
    harvest 60), Marigolds (`flower.marigold`, 35, 6, xp 0.2, kinds 6), Clover patch (`flower.clover`, 50, 6, luck 1.5,
    lucky 5), Lantern tree (`fruit.lantern_tree`, 65, 6, seeds N, harvest 300); each the "day" rhythm (21 hours, its next
    crop 21 hours on), its goods' price and its seed's priced by the model (`SPECIAL_PREMIUM`, `SPECIAL_SEED_DAYS`: its
    seed much dearer than an ordinary seed; its life's sales beat its plot's ordinary crop for a player of its rhythm).
  - **Grapes leave `CROPS`**; update 43's rows stay word for word (`rowsSql43()` keeps the old grape line: a frozen
    `GRAPES_43`, as `COLLECTIONS_44`); every ordinary row keeps its `sort` (sorts from the list's own place, grapes' slot
    left empty); Mango and Coffee crop once (harvests 1).
  - **The players** (`opts.special`): each special plant, once its level and challenge allow, planted when it pays for
    the player's rhythm (its life's sales and power against its plot's best crop over the same span: as every crop is
    chosen), one of each at a time, on the empty plot with the most bought neighbours (`neighbours(i, n)`: the same plots
    as `grow.js`'s: a side shared in its bed); its harvests without luck; the crops its neighbours start while it stands
    get its power (fruit ×1.1, XP ×1.2, luck ×1.5); the lantern tree's harvest gives `LANTERN_SEEDS` of the player's
    grade's day crop (at their price); the challenges counted from each plant's level (harvests; kinds harvested; lucky
    harvests); a player going for "6 kinds" plants one plot of a new kind each visit till it's done.
  - **The plant of the day** (`plantOfDay(dayNumber, level)`): the ordinary for-sale crops with a seed price, open at
    that level, by level then list order, the day's number round them; half price; every player's seeds that day at half
    price when their crop is it.
  - **Friends' gifts**: the helpers ("helps 20 friends", "helps 10") take one gift from each crop of each friend's
    special plants (the worst case: every friend at the helper's level with every plant open to it planted):
    `GIFT_SPECIAL` seeds of the helper's grade's day crop, at their price.
  - **Rows**: every row gains `power`, `power_n`, `challenge`, `target` (none for others); `cropRows()` adds the five
    after the giants (stage `"S2"`, `for_sale` false, `special: "plant"`); `rowsSql48()` (the five rows, the grape row
    replaced); `--sql48`; `--json` and `tests/pages/farm-rows.json` made again; the table printed.
- **Done when**: `npm run check` passes, with new checks: for the once-a-day player each special plant (sales and power)
  beats its plot's ordinary crop over its life; for every player its sales at least its seed (never a loss of gold);
  once a day with special plants at most 1.15 × without (weeks 1 to 4 together, then each window); every hour with them
  at most 1.35 × twice a day with them; no player under 0.95 × without; gems and golden beans the same with and without;
  each challenge done within 30 days of its level by every player who reaches it 30 days before the year's end (with
  and without friends); the plant of the day worth at most 3% to every player; the helpers with gifts still within their
  checks (1.15). **The PRD's "pays back for every way of playing"** is read as every crop's label is: a "once a day"
  plant pays most to players coming once a day or more, never a loss of gold to anyone (said in the Result if the model
  needs it).
- **Size**: L

### TS2.2 The honey bush's model (**risky**: the look; checked by me, close up, SUNRISE_NATURE_ART.md)
- **Change**: `tools/blender/models/` (a script beside `farm_crops_4.py`, `crop_kit.py`'s helpers; no collision, said in
  its script, as the other crops): the honey bush growing, ripe (its golden honey blossoms) and between crops (the
  bush without them); its sprite cells (`farm_sprites.py`: ripe and `:vine`, as grapes); the registry; `index.js`'s
  `MODELS` and `BETWEEN`. Grapes as they are.
- **Done when**: `node tools/collide.mjs --check` and the model checks pass; seen in the game close up beside grapes
  and a potato (SIZES.md: a bush about knee high); the field's triangles within budget (steps83's count).
- **Size**: M

### TS2.3 The sums in `grow.js`
- **Change**: `hasSpecial(rows)` (`"power" in rows.crops[0]`), `specialOf(rows)` (the five in order, only those in
  `SPECIAL_SHOWN`), `neighboursOf(plot, owned)` (the bought plots sharing a side in its bed; never plot 100),
  `plantOfDay(dayNumber, level, crops)` (the model's), `boostWords(crop)` ("Honey bush: 10% more fruit"),
  `challengeWords(crop, progress)` ("Harvest 60 crops from level 20: 41 of 60"), `GOODS` (the warehouse's word for a
  special plant's goods: "Honey"), `seedRank` (special seeds after rare ones: last), `HONEY` extra
  (`honeyExtra(kept, n)`: the server's sum).
- **Done when**: Node: `farm-rows.json` is the model's; `neighboursOf` for every plot (2 or 3, the model's the same);
  `plantOfDay` the model's for every day of a year × every level; the ordinary lists (`for_sale`) leave the five out;
  `rareCropOf` and the gift's seeds the same as before over a year × every level.
- **Size**: S

### TS2.4 Update 48's skeleton (**risky**: every copy listed here once)
- **Change**: `supabase/updates/update-48-farm-special.sql`: `farm_crops`: `power`, `power_n`, `challenge`, `target`,
  the `special` check widened to `plant`; `farm_plots.boosts text[]` (the special plants helping its crop, set at its
  start); `farm_found`'s check (`plant`); `farm_log`'s `what` (`gift`) if checked; new tables `farm_challenges` (owner,
  crop, n, kinds, done_at) and `farm_gifts` (owner, plot, started, friend, at: one a friend a crop), row level security
  as the others; the five rows (the grape row replaced; `rowsSql48()`); **copied unchanged here, changed in TS2.5**:
  `farm_start` (42's), `farm_plot_json` (44's), `farm_json` (47's), `farm_visit_json` (47's), `farm_buy` (47's),
  `farm_act` (47's), `farm_trick` (47's); `farm_pick` and `farm_plot_pickable` need no copy (they refuse any `special`;
  `farm_pick`'s reason is the kind: `plant`); `setup.sql`.
- **Done when**: Node: 48's rows word for word, setup.sql holds it; the SQL test (both ways; **48 run at ALL mode's start
  and after every place it runs 38 to 47 again**, a `run48()`): the rows and columns; every earlier section's checks
  still pass with 48 in; 38 to 47 run again after 48, then 48 again.
- **Size**: M

### TS2.5a, TS2.5b, TS2.5c Update 48: challenges, buying and the plant of the day (a); planting, powers, harvests, digging (b); gifts and the JSON (c)
- **Change**: `farm_challenge_step` (each harvest at or past a plant's level: harvests, the kind, a lucky one; done at
  its target; counted from the level, or from update 48 for a player past it already); `farm_plant_of_day(day, level)`;
  `farm_buy`: a special plant's seed for its farm gold (its level and challenge done; never at a discount), the plant of
  the day's seeds at half price (rounded up); `farm_act`: planting a special seed (one of each planted at a time,
  never on the big bed; spare seeds held), `boosts` at every crop's start from the special plants beside it then (not on
  special plants or giants), its harvests (no luck roll; its keepsake the first time; the lantern tree's seeds), a
  boosted crop's harvest (honey: `round(kept × 0.1)` more fruit before luck; marigolds: XP × 1.2; clover: the luck
  chances × 1.5 with the soil's), digging it (its seed never back), fast fertiliser refused on it; `farm_trick`'s words
  ("Special plants are only their owner's: no tricks on them."); `farm_take_gift(friend, plot, req)` (a real friend, a
  standing special plant, one a friend a crop: `GIFT_SPECIAL` seeds of your grade's day crop, given by the game; its
  owner's log says so); `farm_json` with `special` (each plant's progress, open or not) and `plant_of_day`;
  `farm_visit_json` with each special plant's `gift` (`can`, `taken`); the harvest's answer with `boost` (the extra
  fruit, the plant's name).
- **Done when**: the SQL test: a challenge counted from its level and opening its plant; bought for gold, refused below
  its level, before its challenge, at the plant of the day's half price; one planted at a time (a second refused, held
  seeds kept); planted on the big bed refused; a neighbour planted after it boosted, before it not, a plot by two plants
  both; the harvest's extra fruit; its own harvest never lucky; dug: the seed gone; fast fertiliser refused, ordinary
  fertiliser works; a friend's pick and trick refused with the words, a friend's help works; a gift once a friend a crop
  (the next crop again), never to a non-real friend or on an ordinary crop; the keepsake once; the plant of the day's price;
  marigolds', clover's and the lantern tree's powers (the server is whole in 48); a resent request once.
- **Size**: L

### TS2.6 The pretend server and the calls
- **Change**: `fake.js` as update 48 (`FB.farmSpecialOff`: rows and answers as before 48; `FAKE_FARM` helpers to set a
  challenge's count and to plant beside a special plant); `server.js`: `farmTakeGift` and the refusals' friendly words
  ("Special plants are only their owner's", "One honey bush at a time: harvest it first", "Finish its challenge first",
  "No fast fertiliser on special plants").
- **Done when**: steps83 to 94 pass unchanged (grapes' places in them changed to another crop where they used it);
  Node: fake.js uses `G.neighboursOf`, `G.plantOfDay`, `G.honeyExtra`.
- **Size**: M

### TS2.7a The window: the Rare tab and the plant of the day
- **Change**: `panels.js`: the Rare tab's **Special plants** part after Precious: each open plant a card (its picture,
  name, "From level N", what it does, its harvests, its price; a magical edge) with its buy card (Buy 1, as your gold
  allows; "You have 1"); each still locked greyed with its level, its challenge and progress (`challengeWords`); the Rare
  tab shows once precious or special plants are there; the Seeds tab's top line "Plant of the day: carrots, half price"
  (none before update 48), its card's and buy card's price the half; nothing new before update 48.
- **Done when**: steps95 (new; in `run.ps1` and TESTING.md): the part (grapes open, the honey bush locked with its
  progress, words word for word); bought (gold down, "You have 1"); the plant of the day's line and price, bought at it;
  before update 48 nothing new; steps84's phone sizes still fit.
- **Size**: M

### TS2.7b1 and TS2.7b2 The field and the hotbar (b1); a friend's visit, the gift, the log (b2)
- **Change**: `farm.js`: a special plant's plot (its magical edge; "crop 2 of 6"; its words "special: only its owner
  picks it"); holding its seed or tapping it outlines the plots it helps ("Helps the 3 plots beside it"); a boosted
  crop's words ("Honey bush: 10% more fruit"); the harvest's words ("+2 from the honey bush"); planting a second refused
  with its words; the dig question naming the harvests left and the seed lost; fast fertiliser refused with words; the
  level-up card at 10 and 20 naming the plant's challenge; a friend's visit: the gift sign on their special plants while
  you can take one, a tap takes it (after helping, as a tap does), the toast naming the seeds; picks and tricks refused
  with words; your log's gift line; `plant3d.js`: special seeds last on the hotbar with their mark, an emptied special
  slot opens Rare.
- **Done when**: steps95: planted from the picker and the hotbar (last, marked); a second refused; the outline (count
  and words); a neighbour planted after it shows the boost and harvests the extra; its harvests 1 to 4, then the plot
  empty; dug asks and loses the seed; fast refused; a friend's gift taken once (the sign gone), the log's line; picks and
  tricks refused with words.
- **Size**: L

### TS2.7c The Crop book
- **Change**: a Special plants row of tiles (dim and "From level N" until grown; its page: its challenge, power,
  harvests), the first harvest's keepsake on the shelf.
- **Done when**: steps95: the row; after a harvest the keepsake on the shelf.
- **Size**: S

### TS2.8 3D
- **Change**: the honey bush drawn on the field by stage (`MODELS`, `BETWEEN`); bees about a ripe honey bush (one shared
  instanced layer for every bee on the field, never a light each; still with calm motion); the helped plots' outline in
  3D while you hold its seed (one shared mesh); draw calls counted (PERFORMANCE.md).
- **Done when**: steps95's 3D part: the honey bush drawn when ripe and between crops; the bees' layer one draw call;
  calm motion stills it; the outline shown and gone; steps83's triangle and draw-call counts within budget.
- **Size**: M

### TS2.9 The tests
- **Change**: Node (`tests/node/garden.mjs`: 48's rows, the sums); the SQL test (TS2.4, TS2.5); steps95 (TS2.7 and 2.8;
  its helpers checked against the page's globals first); the old pages using grapes as an ordinary crop (searched:
  `fruit.grape`, `Grapes`) moved to another crop; steps84 and 85 (the Rare tab at a phone's size, upright and on its side).
- **Done when**: written; run in TS2.10.
- **Size**: M

### TS2.10 The docs, the one run, the stage review
- **Change**: UI.md (the Rare tab's special plants, the plant of the day, the field's outline, the gift sign),
  PROJECT.md, SETUP-ONLINE.md (update 48: held with 42 to 47), TESTING.md, WORLD-ARCHITECTURE.md's garden row if it
  changes, the PRD (R9: only special and precious plants crop again; the Result S2); hello.html's `?v=`; **one test run**
  (`npm run check`, the SQL test both ways, the farm's pages 83 to 95); a fresh reviewer.
- **Done when**: everything passes; the review's findings fixed or answered; committed and pushed to the preview.
- **Size**: M

### TS2.11 The product owner's try (with updates 42 to 48, at the release)
- **Done when**: tried.
- **Size**: S

### S2's task review (24 December 2026)
A fresh reviewer: 0 Blockers, 7 Major, 10 Minor, 4 Nits (it also ran the model). Taken in (each task read with these):
- **TS2.1 (M1): "pays back for every way of playing"** can't hold with "at most 15% more" (an every-third-day player's
  plot earns 72 hours a harvest with a day3 crop: a special plant would need 3 × the premium, and 5 of them break the
  cap). Read as every crop's label is (the PRD's "The numbers": a crop pays most to players of its rhythm): **for a
  player coming once a day or more, a special plant beats its plot's ordinary crop; for everyone its sales are at least
  twice its seed (never a loss); the slower players' model plants one only when it pays for them** (it doesn't, mostly);
  its card says "Best if you come once a day". A correction to the PRD by the numbers, said in the Result and to the
  product owner (no stop: the product owner, 24 December: "you stop too much, keep going"; the only reading that keeps
  the PRD's other rules).
- **TS2.1 (M2): friends' gifts one a friend a crop break the helpers' 1.15** (the model with every friend's open plants
  standing: once a day helping 20 at 1.19 to 1.28 ×). **One a friend a plant (its whole life)** passes (1.09 to 1.15);
  the PRD's default changed, said in the Result (it was "for the product owner to confirm"). Gems and golden beans with
  and without: a tolerance (gems within 2%, beans within 4: levels' timing and luck's wobble), never equal.
- **TS2.1 (M3)**: the challenge checks also on three-year runs (once a day, every hour, every third day, weekends only)
  so clover's and the lantern tree's are proven; marigolds' XP isn't counted as gold (each plant beats its plot on its
  own profit alone).
- **TS2.1 (M4)**: every row's sort frozen (precious from 31, giants from 34, the five special plants from 37; grapes'
  place in the list left empty): `rowsSql43` to `rowsSql47` byte for byte as before (Node, lines 88 and 90).
- **TS2.4 (M5)**: update 45's two checks (`farm_crops_special_check`, `farm_found_what_check`) made `not valid` (45 has
  run nowhere), so 45 runs again after 48; 48 adds its own the same way; `farm_log_what_check` (39's, inline) widened
  with `gift` (the "if checked" dropped).
- **TS2.6 and TS2.9 (M6): the plant of the day never makes an old test depend on the date**: the SQL test checks the
  real `farm_plant_of_day` against the model for a year × levels, then replaces it as `farm_luck_roll` (none, or a crop
  a check names), again after every run of 48; `fake.js` gives none unless `FB.farmPlantOfDay` is set (a crop id, or
  `"real"`); steps95 sets it.
- **TS2.2 and TS2.8 (M7)**: the honey bush's budget (at most 3,500 triangles, as grapes' 3,100; its light stand-in as the
  others'); bees a small fixed count, moved without making anything each frame, none at Low quality or far away; steps95
  plants the worst case (honey bushes ripe with bees, grapes, the outline shown) and checks steps83's draw calls (+35)
  and triangles (80,000).
- **Minors**: `farm_take_gift`: `farm_friend_ok` (blocked, restricted, closed, yourself) then `farm_real_friends`, the
  two farms locked as `farm_trick` does; `farm_gifts` keyed (owner, plot, started, friend) so a race gives one; plots 0
  to 23; RLS on with no policy, `revoke all`, execute for `authenticated` only, the helpers revoked; gift rows deleted
  with picks and tricks on harvest and dig; no XP, no count; one `farm_gift_ok` for the visit's `can` and the take; SQL
  checks for a blocked friend, a restricted player, your own plant, plot 100. `FB.farmSpecialOff` serves the frozen 43
  grape row (`--json` exports it) and drops the four new columns; TS2.6's Done when is `tsc` and Node (the old pages in
  TS2.9's run). TS2.9 names steps88:187 to 191 (the vine: Wishing berries now: no ordinary crop crops again) and the SQL
  test's 1141 to 1155, 1169, 1204 to 1207. TS2.5: `skipped.why` keys `one at a time`, `special` (fast fertiliser) with
  their words in TS2.7b1; a special seed bought 1 to 99; a regrowing crop's boosts worked out again at each next crop (the
  model's too); `farm_plot_json` with `boosts`; Done when lines for `farm_json`'s `special` and `plant_of_day`, the
  visit's `gift`; Node checks 48's literals against the model. TS2.3: `halfPrice` (rounded up) and Node checks of
  `honeyExtra`, `boostWords`, `challengeWords`. TS2.7a: locked special cards greyed with words at 4.5:1 (checked as
  TS1.5), in `gridKeys`, the plant of the day in each card's spoken name, the warehouse's "Honey" (`GOODS`). TS2.7b: the
  gift sign `icons.js`'s `gift` (never emoji) and in the plot's name; the outline 3:1 on the soil, with words; Done when
  for the level-up card at 10 and 20 and an emptied special slot opening Rare; a plain drawing (its picture's fallback)
  for a special plant not shown yet (S3's, seen on a friend's field). Sizes: TS2.1, TS2.5, TS2.7b split. Collection 3
  (Berries) keeps grapes (from level 10 after 20 harvests: said in the Result).
- **Nits**: Mango and Coffee crop once in the model only (not in the database yet: stages 6 and 7); "Helps the plot beside
  it" for one; the plant of the day by its seeds' name ("Plant of the day: Carrot seeds, half price"); the board's 5a1
  row says "after stage S".

## Stage S3: marigolds, the clover patch, the lantern tree (the PRD's "The contract: stage S", S3's part)

The product owner (24 December 2026): "keep going". **No update**: update 48 has the three plants' rows and rules
(challenges: 6 kinds from 35, 5 lucky harvests from 50, 200 harvests from 65; powers: 20% more XP, luck × 1.5, 3
seeds of your grade's day crop with each harvest), and the pretend server answers them. S3 is their look and words.
The models first (checked by me, close up), then the page, 3D, the tests (one run at the end), the docs.

### TS3.1 The three models (**risky**: the look; checked close up, SUNRISE_NATURE_ART.md, SIZES.md)
- **Change**: `tools/blender/models/farm_crops_5.py` gains: **marigolds** (a low clump, about 0.35 m: ferny leaves, a
  dozen round ruffled orange-and-gold blooms with a warm glow at dusk; between crops the leaves and green buds),
  **the clover patch** (a low mound of trefoil leaves, about 0.2 m, white-pink clover heads, a few four-leaf ones
  marked by a faint gold edge; between crops leaves only), **the lantern tree** (a little tree, about 0.9 m: a slim
  trunk, a round crown of heart-shaped leaves, papery orange lantern fruit hanging (each a five-ribbed husk) that glow
  softly at night; between crops the tree alone); each at most 3,500 triangles, no collision, one material each;
  their sprite cells (ripe and `:vine`); the registry; `node tools/collide.mjs`; `index.js`'s `MODELS` and `BETWEEN`.
- **Done when**: each previewed by day and night and looked at close up (reads as itself beside its look-alikes:
  marigolds not the sunflowers, the clover not the cress, the lantern tree not the dusk melon's glow); the model checks
  and `node tools/collide.mjs --check` pass.
- **Size**: M

### TS3.2 The page shows all five
- **Change**: `grow.js`'s `SPECIAL_SHOWN` all five; `GOODS` (the lantern tree's "Lantern fruit"); the harvest's words
  for each power (marigolds: "+20% XP from the marigolds" already said; the clover: a lucky harvest beside it says
  "luckier beside the clover patch"); the window's sprite names.
- **Done when**: `tsc`; Node's `SPECIAL_SHOWN` check names five.
- **Size**: S

### TS3.3 3D: the clover's sparkles, the glows
- **Change**: `draw.js`: a sparkles layer like the bees' (one instanced layer for every ripe clover patch: a few small
  gold-white points twinkling; still with calm motion; none at Low or far away); marigolds' and the lantern tree's glow
  are their materials' own (no light each, PERFORMANCE.md).
- **Done when**: steps95's S3 part (below).
- **Size**: S

### TS3.4 The tests
- **Change**: steps95's S3 part: the Rare tab's five cards (marigolds' challenge "Grow 6 kinds of crop from level 35",
  the clover's "Have 5 lucky harvests from level 50"); marigolds beside a crop: its words and its harvest's XP said; the
  clover beside a crop: a lucky harvest's words; the lantern tree's harvest: "gave 3 … seeds too"; each drawn in 3D ripe
  and between crops; the sparkles' layer (one, none at Low, still with calm motion); the field's budget with all five.
- **Done when**: written; run in TS3.5.
- **Size**: S

### TS3.5 The docs, the one run, the stage review
- **Change**: UI.md, PROJECT.md, TESTING.md, the PRD's Result S3; hello.html's `?v=`; one run (`npm run check`, the
  farm's pages 83 to 95); a fresh reviewer.
- **Done when**: everything passes; the findings fixed or answered; committed and pushed to the preview.
- **Size**: M

### TS3.6 The product owner's try (with update 48)
- **Done when**: tried.
- **Size**: S

### S3's task review (24 December 2026)
A fresh reviewer: 0 Blockers, 4 Major, 8 Minor, nits; the server checked whole (update 48 and fake.js have all S3
needs). Taken in:
- **TS3.2 (M1)**: marigolds' harvest names its gain ("+1.2 XP from the marigolds", rising like the honey's "+2"):
  `xpExtra` in `grow.js` (the server's sum), a Node check. The clover's lucky card's odds with its × 1.5
  (`luckWords(tier, more)`); "lucky harvests 1.5 times as often"; `GOODS` "Clover", "Lantern fruit", and `goodsName` in
  the harvest's line; the lantern tree's planting question says its seeds; `SPECIAL_SHOWN` kept, with why (a row with no
  model stays hidden).
- **TS3.4 (M2)**: Node's model, registry, own-material and sprite checks widened to special plants, every `BETWEEN`
  entry and a `:vine` cell for each crop that crops again.
- **TS3.3 (M3)**: the lantern tree's glow at night as World's warm windows (view.js's `glowsAtNight`): stronger at night,
  its own by day; no light, no draw call; steps95 checks night above day; a night look in the game.
- **TS3.4 (M4)**: the budget's "without" clears the sparkles too; the worst case all five special plants ripe at Medium;
  S2's checks flipped (five cards, five tiles).
- **Minors**: the sparkles one layer of their own (+1 draw call: said in the Result), unlit, twinkling under 3 a second,
  steady with calm motion, none at Low or far, cleared with the field, dropped on remove, test getters; World's own,
  never in the model. TS3.1 checked in the game at three distances beside the avatar and the honey bush, the lantern
  tree at night; crowns at most 0.65 m across; the honey bush among the look-alikes. Tests: the clover's roll lucky only
  with × 1.5, the lantern tree's seeds in the warehouse, the level-up cards at 35, 50 and 65, the Crop book's five tiles
  with pictures. SIZES.md's farm-crop row; steps67, 74 and 76 (World's performance pages) not needed (the field's budget
  is steps83's and steps95's), said in the Result.
- **Nits**: a special plant's first crop drawn as its bare model while young and growing (no glowing lanterns on a young
  tree), in the window and in 3D.

## Stage 5a1: the paddock, grass, chickens and ducks (the PRD's "The contract: stage 5", 5a1's part)

After stages L and S (stage R was replaced by S: update 49 starts from the latest copies, 48's). The product owner (24 December 2026): "keep going". The model first (it sets every price and pace), then the
sums with the placement check (2b's Blocker was placement), then update 49's skeleton and the SQL settle (the riskiest
sum, checked against `grow.js`'s), then 49's other functions, the models and pictures, the pretend server, 3D, the
window, the lists. **One settle in JavaScript** (`grow.js`'s `ranchSettle`, imported by the model, fake.js and the Node
and SQL tests) **and one in SQL**. Tests once at the end (WORKING_FAST): each task's Done when says what it adds to the
end's run; Node and the SQL test may run as each server task is done (they're quick). Each new test's names checked
against the page's globals first.

**The settle's whole-number rules** (T5a1.1, T5a1.2, T5a1.4): time in whole seconds: `settled_at` moves on by the
whole seconds settled (never to "now", which has microseconds on the server and milliseconds on the page); a young
animal's grown time is its bought time + 3 days, a whole second; the trough in 60,000ths of a grass; each kind eats a
whole number of them a second, at least 1; progress in whole seconds; goods rounded down, the rest kept.
`farm_farms.trough_out` keeps when the trough last ran out (set by the settle, cleared by Feed) for "The trough ran out
on Tuesday".

### T5a1.1 The numbers model: grass, the paddock, chickens and ducks (5a2's four in the model only)
- **Change**: `tools/farm-economy.mjs`: grass (`veg.grass`, `special: "feed"`, a day, 3 cuts, its level and seed price,
  never in `CROPS` nor sold; its plot-days against the field); `ANIMALS` (all six, so prices fit together: level, price,
  good, seconds a good, eats a second (whole, ≥ 1), the good's price), `PADDOCK` (level 15, price, room 4, the new
  paddock's grass), `BALE` (above its goods' sale with every kind); the model imports `grow.js`'s `ranchSettle` (as
  `tools/collide.mjs` imports World modules) once T5a1.2 has it; `play()`'s ranch (`opts.ranch`: the paddock bought at
  15 when its gold allows, animals as they open and room allows, grass on as many plots as feed them, all its grass fed
  when it comes) and a bale-only player; `rowsSql49()` (5a1's two kinds, grass, the names list) and `--sql49`; `--json`
  with 5a1's two kinds only; earlier updates' rows unchanged (checked).
- **Done when**: `--check` passes with the new checks (the ranch at most about 25% of the field's gold for every player;
  every hour at most 1.3 × once a day and weekends at least 0.8 × with the ranch, given the grass each grows; the
  bale-only player never ahead of no ranch; an animal pays back within about 2 weeks of being fed; levels in range).
- **Size**: M

### T5a1.2 The sums in `grow.js`, and room for the paddock
- **Change**: `RANCH` (the paddock's level, room, units), `ranchSettle(state, now)` (the pieces: continuous eating, cut
  at growing up and at emptying, the whole-number rules above; `trough_out` kept), `animalsOf(rows)`, `hasRanch(rows)`,
  `grownAt`, `troughWords` ("Grass for about 3 days", "Trough empty: grow grass to fill it"), `itemOf` knowing
  `goods.<name>` (kind `goods`) and grass (kind `feed`: never "produce", so Sell all never sends it); the names list read
  from the rows. `tests/node/garden.mjs`: `ranchSettle` against itself at random cut points (fractional-millisecond cuts
  too) for a thousand random states; **the field, the big bed and the paddock fit beside each other on the starter and
  meadow islands, put down in either order** (beside the big bed's check).
- **Done when**: Node passes.
- **Size**: M

### T5a1.3 Update 49's skeleton and the SQL settle (**risky**: every copy listed here once)
- **Change**: `supabase/updates/update-49-farm-ranch.sql` (the scratch generator): `farm_animal_kinds` (the model's rows:
  chicken and duck), `farm_ranch_names` (the list), `farm_animals` (at most 30 a farm), `farm_farms.paddock` (when
  bought), `paddock_room` (the column only: room is 5a2's), `trough`, `trough_out`, `settled_at`; grass's row and
  `farm_crops.special` allowing `feed`; the items check gaining `goods\.[a-z_]{1,30}` (`not valid`, as 47's);
  `farm_counts`/`farm_totals` gaining `collect`, `trough`, `animal` and `kind:goods.<name>` (`not valid`); RLS and
  grants as every farm table; `farm_ranch_settle(owner)` under `farm_lock`, in a copy of 41's `farm_get`; the header:
  run 49 after any re-run of 42 to 48; `setup.sql`.
- **Done when**: the SQL test runs 49 both ways (after every re-run); the rows against the model's `--sql49`; **the SQL
  settle gives exactly `grow.js`'s for 50 random states and cut points** (the test imports `grow.js`).
- **Size**: M

### T5a1.4 Update 49: buying, naming, swapping
- **Change**: `farm_buy_paddock` (level 15, gold, once; never from a page that can't check room: the page decides, the
  server only sells), `farm_buy_animal` (level, gold, the paddock or the meadow when full: said in the answer),
  `farm_name_animal` (only a name from `farm_ranch_names`; one favourite), `farm_swap_animal`; each settles first; a
  resent request answered once.
- **Done when**: the SQL test: refused below 15, without gold, twice; animals bought (the meadow when full), named (a name
  not on the list refused), the favourite moved, swapped; a resent request once.
- **Size**: M

### T5a1.5 Update 49: the trough, collecting, selling, and the old functions
- **Change**: `farm_trough` (grass from the warehouse, all or some; a bale from the Shop; settles first, clears
  `trough_out`), `farm_collect` (one or all; counts `collect` and `kind:goods.<name>` for the Crop book's Ranch row);
  copies with changes of 42's `farm_sell` (goods; never grass), 42's `farm_count` (Feed and Collect count as a played day),
  47's `farm_act` (grass never rolls luck; planting grass on the big bed refused as any non-giant), 47's `farm_trick` and
  the picks (grass: "Grass is for your animals: no tricks on it", a pick refused with words the page has), 47's
  `farm_json` and `farm_visit_json` (the paddock, animals, trough, `trough_out`, goods; settled values with
  `settled_at` so the page works out what's built up since); **every check of `special`** listed and decided for `feed`.
- **Done when**: the SQL test: Feed, buy one half-way, collect, 5 days away (goods while the grass lasted, then none,
  `trough_out` set), a young one growing up mid-way; never while the trough's empty; goods sold, grass refused; a
  friend's visit never settles; grass never lucky, never a keepsake.
- **Size**: M

### T5a1.6 The models: the paddock, chicken, duck, grass, goods (**risky**: the look and the triangles)
- **Change**: `tools/blender/models/farm_ranch.py` (`crop_kit.py`'s helpers; ASSET_GUIDELINES, SIZES): the paddock
  about 6 × 5 m (open rails about 0.8 m, earth and straw, a trough with its hay as its own part at three levels, a
  shelter; its materials few, so about 14 draw calls still holds with 5a2's four kinds); **its collision built in: one
  box over it from the ground to 1.7 m** (a jump, about 0.9 m, never lands on it: 4e's M3), `tray: false`; a cute
  chicken and a cute duck (round bodies, big heads, short legs, the farm's painterly colours; one material each; young
  the same model smaller), at most about 800 triangles each; the grass tuft's stages; an egg, a duck egg and hearts; the
  registry, collide.json, SIZES.md's rows (chicken, duck, paddock).
- **Done when**: each seen close up in Blender and in the game by me (the product owner's "you can check if image ok"),
  beside the farm's crops for colour; `node tools/collide.mjs --check`, `npm run walkmap`; the triangles within budget.
- **Size**: L

### T5a1.7 The pictures: the paddock slantwise, grass and goods, the bubble atlas
- **Change**: `tools/blender/farm_sprites.py`: grass's stage cells and the goods' cells in the sheet; the paddock's
  slanted picture (its own camera, as the big bed's); the bubble atlas (six slots: 5a2's four kept empty); `grow.js`'s
  view; grass in `index.js`'s `MODELS` and `plant3d.js`'s `modelOf`.
- **Done when**: Node: the sheet's JSON and `grow.js` agree; the pictures written and checked close up by me.
- **Size**: M

### T5a1.8 The pretend server and the calls
- **Change**: `fake.js` as update 49 with `G.ranchSettle` (`FB.farmRanchOff`: before 49, also implied by every older
  switch, as `limitsOn`; it drops grass and the kinds from the rows); `server.js`: the kinds and names read in a call of
  their own that gives `[]` when the table isn't there (never a fifth query in `farmRows`, which throws on any error),
  the ranch's calls and friendly words; `context.js`'s calls; `G.hasRanch(rows)`; the window and 3D work out goods from
  `settled_at` with `G.ranchSettle` (some answers don't settle).
- **Done when**: `tsc`; the diff read against update 49; a Node check that fake.js uses `G.ranchSettle` (the page tests
  run once, in T5a1.13).
- **Size**: M

### T5a1.9 3D: the paddock beside the field (**risky**: placement and Build)
- **Change**: `features/garden/ranch.js` (as `bigbed.js`): `garden.farm_paddock` (`ref: "r"`) put down by
  `land/farm-field.js`'s `findFieldSpot` anchored on the field (the field and big bed stay; room checked before it's
  sold, the `bedRoom` way; never sold from the Dashboard's window: "Buy it from the Garden on your island"); whoever
  stands where it goes moved out first (the big bed's placing too: steps93's room check failed once in three runs during
  stage L, likely the avatar there); Build's tray animals' homes (`roam`) moved clear with `change`, never removed (the
  big bed's aside deletes: not for animals); Build moves and turns it, never copies or deletes it (`isFarmBed`; Build's
  words `FARM_STAYS` say "farm's", not "field"); put back if gone; the hay drawn at the trough's level.
- **Done when**: steps96's checks written (run in T5a1.13): bought, put down beside the field with the big bed there or
  not, either order; someone standing there moved out (the big bed's too); a tray animal's home moved, not removed; Build
  moves it; walking and jumping at it from four sides at ground level.
- **Size**: M

### T5a1.10 3D: the animals (**risky**: draw calls and taps)
- **Change**: `ranch.js`: one instanced layer per kind (one material), young smaller; rigid bob (chicken) and waddle
  (duck), turning at the fence, resting in the shelter, a fixed bounding sphere the paddock's size; an animal with goods
  carries a small bubble as it moves (the atlas); a tap on your own animal collects or pets (hearts and a hop; a soft
  cluck or quack made in the browser (WebAudio, no files), on by default, with an "Animal sounds" switch of its own in
  World's settings, saved on the device: the product owner's choice); the favourite to the fence when you stand by; calm motion: animals idle in place; a
  friend's tap only pets; the hotbar never plants on the paddock (`onRanch`, as `onBed`).
- **Done when**: steps96's checks written: the ranch's draw calls at most about 14; a tap collects, then pets; calm motion
  still; a friend's tap pets only; nothing moves when the island isn't shown.
- **Size**: M

### T5a1.11a The window: the Shop's Ranch part
- **Change**: a module of its own (`features/garden/ranch-window.js`: `farm.js` is 1,600 lines): the paddock (from 15,
  its room checked, the Dashboard's words), the chicken and duck open at your level with their goods, a bale (its words:
  for a child who forgot, not a way to make gold), grass seeds (only once you have the paddock: the
  product owner's choice).
- **Done when**: steps96's checks written.
- **Size**: M

### T5a1.11b The window: Field / Big bed / Ranch, the animal cards
- **Change**: three views (each once yours; short statuses at 375 px); the Ranch view: the paddock's picture with its hay,
  a card per animal (picture, name, the favourite's star, "3 eggs ready" or "Grown in 2 days", Collect, Pet; 44 px),
  Collect all, names chosen from the list ("New names"), the live region ("Clover laid 3 eggs"); never "hungry".
- **Done when**: steps96's checks written (keys, screen-reader names).
- **Size**: M

### T5a1.11c The window: the trough, the meadow, a phone on its side
- **Change**: the trough's words and Feed (all or some), "Put it in the trough" after a grass harvest, "The trough ran
  out on Tuesday: 9 eggs while the grass lasted" (`trough_out`), the fill moment (hearts; calm motion still); the
  meadow's list and Swap; the sideways layout.
- **Done when**: steps96's checks written; steps84 and steps85 (a phone upright and on its side) gain the Ranch view.
- **Size**: M

### T5a1.12 Every list: goods and grass
- **Change**: the warehouse (goods with pictures; grass shown, never sold), Sell all (goods, never grass), the Crop
  book's Ranch row and first-of-each keepsakes, "Now open" naming animals and the paddock, tasks' counts (`collect`,
  `animal`, "sell" counting goods), the hotbar (grass plants from it; goods never), the rare rotation (never grass); no
  counts on the Dashboard's Farm card (no nudges).
- **Done when**: steps96's checks written; Node for `itemOf`.
- **Size**: M

### T5a1.13 steps96, the one test run, the docs, the stage review
- **Change**: `tests/pages/steps96.js` (T5a1.9 to T5a1.12's checks; before update 49 nothing new; a resent request; no
  "hungry" anywhere), in `run.ps1`; UI.md, PROJECT.md, SETUP-ONLINE.md (update 49 held with 42 to 48), TESTING.md,
  WORLD-ARCHITECTURE.md (the `ref: "r"` mark), the PRD's Result 5a1; hello.html's `?v=`; **one test run** of the farm's
  pages (83 to 96); a fresh reviewer.
- **Done when**: everything passes; the review's findings fixed or answered.
- **Size**: M

### T5a1.14 The product owner's try (a stop, with updates 42 to 49 run with `main`; the names list and the defaults shown)
- **Done when**: tried; the names list and the contract's defaults confirmed.
- **Size**: S

### Stage 5a1's task review (23 December 2026)
A fresh reviewer: 0 Blockers, 8 Major, 9 Minor, 3 Nits. Taken in above: the server tasks split and the SQL settle early,
checked against `grow.js`'s, the window split in three (M1); the whole-number rules (M2); `trough_out` (M3); the full
copy list (`farm_sell` 42's, `farm_get`, `farm_count`, `farm_act`, `farm_trick`, `kind:goods`) (M4); every `special`
check decided for grass, grass its own item kind (M5); the kinds read in a call that can fail softly, `hasRanch`,
`FB.farmRanchOff` from every older switch, goods worked out from `settled_at` (M6); the collision to 1.7 m and the jump
test, not sold from the Dashboard, walkmap, Build's words, `tray: false`, tray animals moved not removed (M7); the
placement check in Node first (M8). Minors: page tests in the one run; steps84 and 85 for phone sizes; the sound and
grass seeds asked of the product owner (soft sounds with their own switch; grass seeds once you have the paddock); few paddock materials for 14 draw calls, the atlas and hearts in T5a1.6 and
T5a1.7; grass in `MODELS` and `modelOf`; T5a1.1's details; the names list in the rows, checked, shown to the product
owner; the Done-when gaps; room moved to 5a2 (the column kept), 49's checks `not valid`, at most 30 animals. Nits: steps96 (steps95 is stage S's),
the Ranch window its own module, SIZES.md's rows.

## Stage 5a2: sheep, cows, pigs, alpacas and room (the PRD's "The contract: stage 5", 5a2's part)

After 5a1 (built, reviewed and on the preview; the product owner ran updates 48 and 49: "keep going", 24 December
2026). The model first (the four kinds' prices and paces are already in it; room is new), then `grow.js`, update 50, the
models and pictures, the pretend server, 3D, the window. **The draw-call budget decides the 3D** (the contract: about
14 for the ranch): with six kinds an InstancedMesh per kind of goods (5a1's way) no longer fits, so the goods become the
contract's **bubble atlas** (one layer for every kind: a cream bubble with the good's picture, from the sprite pass) and
each room level is **one baked model** drawn like the hay (one draw call); worst case the paddock 5 + hay 1 + room 1 +
six kinds 6 + bubbles 1 = 14, and the hearts' 1 for a second after a pet. Tests once at the end (WORKING_FAST).

**Room**: the paddock holds 4 at first, **10 at most**, room bought in the Ranch tab in order, each a thing you see in
the paddock (never a bigger paddock: its size is fixed): **a bigger shelter** (+2, level 18), **a hay barn** (+2, 26),
**a second shelter** (+2, 34); `farm_farms.paddock_room` (0 to 3; 49 made the column). Buying room moves animals from the
meadow into the new places at once (the oldest first; said), the settle run first (who eats changes).

### T5a2.1 The numbers model: room, and all six kinds played
- **Change**: `tools/farm-economy.mjs`: `ROOMS` (the three steps: level, +2, price about `PADDOCK_DAYS` days of 2 of the
  best animal open at its level's gain); `play()`'s ranch with every kind (`ranchKinds` 6) and room bought when it pays
  (as the paddock's `ranchPays`); `animalRows(6)`; `rowsSql50()` (the four kinds' rows) and `--sql50`; `--json`'s ranch
  gaining `rooms`; 49's rows unchanged (checked).
- **Done when**: `--check` passes with the ranch's checks (each window 0.95 to 1.25 × without it, bale-only at most 1.01,
  every hour at most 1.3 × once a day, weekends at least 0.8 ×) on all six kinds and room; each room step paying back
  within 31 days; each kind within 14 days; bales dearer than any kind's goods.
- **Size**: M

### T5a2.2 `grow.js`: room
- **Change**: `RANCH.rooms` (the three steps: name, level, price, +2: the model's, a Node check), `roomOf(n)` (the paddock's
  places: 4 + 2 × n), `nextRoom(n)`; nothing in the settle changes (the meadow already eats nothing).
- **Done when**: Node: the rooms against the model's; the settle's random cut points unchanged.
- **Size**: S

### T5a2.3 Update 50: the four kinds and room (**risky**: a copy)
- **Change**: `supabase/updates/update-50-farm-ranch-room.sql` (generated, as 49): the four kinds' rows (the model's
  `--sql50`); `farm_buy_room(req)` (the paddock first; the next step's level and price; at most 3; settled first; animals
  from the meadow moved in, the oldest first, up to the new places; counted as a played day (`animal`); a resent request
  answered once); the header: run 50 after any re-run of 38 to 49; `setup.sql`.
- **Done when**: the SQL test both ways: the rows; room refused below its level, without gold, past 3, without the
  paddock; bought in order; meadow animals moved in (the oldest first) and the settle run first (an animal moved in eats
  only from then); a resent request once; goods of every kind sold at their kind's price.
- **Size**: M

### T5a2.4 The models: sheep, cow, pig, alpaca, their goods, the room (**risky**: the look and the triangles)
- **Change**: `tools/blender/models/farm_ranch2.py` (a script of its own: 5a1's models not rebuilt): a cute sheep (a round woolly body), cow (patches, little horns),
  pig (round, pink, a snout) and alpaca (a fluffy neck, a tuft), each one baked material, at most about 800 triangles,
  in proportion with the chicken and duck (SIZES.md: small beside the avatar, a cow the biggest); wool, milk, a truffle
  and fleece (for the pictures and bubbles); `farm_paddock_room1` to `room3` (each holding every part up to it: the
  bigger shelter, then the hay barn, then a second shelter; one baked material; inside the paddock's collision box: no
  collision of their own); the registry, collide.json, SIZES.md's rows.
- **Done when**: each seen close up by me beside the chicken and duck, and in the paddock with ten animals; triangles
  within budget; `node tools/collide.mjs --check`.
- **Size**: L

### T5a2.5 The pictures: cells, the bubble atlas, the room in the window
- **Change**: `tools/blender/farm_sprites.py`: cells for the four animals and four goods; **the bubble atlas**
  (`farm_bubbles.png`: six slots, each a cream bubble with a plum edge and the good's picture; its slots in the JSON);
  the room's pictures over the paddock's (`farm_paddock_room1..3.webp`, the same camera, see-through: laid over the hay's
  picture in the window).
- **Done when**: Node: the sheet's JSON and `grow.js` agree (every kind's animal and goods cell, a bubble slot for each);
  the pictures checked close up by me.
- **Size**: M

### T5a2.6 The pretend server and the calls
- **Change**: `fake.js` as update 50 (`FB.farmRanch2Off`: before 50, the rows' four kinds left out and no room; implied
  by `farmRanchOff`); `server.js`'s `farmBuyRoom` and its friendly words; `context.js`'s `buyRoom`.
- **Done when**: `tsc`; the diff read against update 50.
- **Size**: S

### T5a2.7 3D: six kinds, the bubbles, the room (**risky**: draw calls and taps)
- **Change**: `ranch.js`: the four kinds' models; the goods as **one bubble layer** (an instanced quad facing the camera,
  each its atlas slot by an instanced attribute; replacing 5a1's goods models; still with calm motion); **taps found on
  the screen** (an animal or its bubble within 22 px of where it's drawn, so the target is at least 44 px however small it
  is far off; nearest first); the room's model drawn at the paddock's place (as the hay); the herd still one layer a kind.
- **Done when**: steps97's checks written: six kinds drawn, the ranch's draw calls at most 14 with all six and full room
  (hearts aside); a tap on a far-off chicken's bubble collects; calm motion still.
- **Size**: M

### T5a2.8 The window: the four kinds, room, every list
- **Change**: `ranch-window.js`: the Ranch tab's four kinds by level (the next one locked), **Room** (the next step: its
  name, "+2 places", level and price, Buy it asked first; the bought ones listed as there); the Ranch view's picture with
  the room laid over; "In the paddock: 6 of 8"; `farm.js`'s level-up card naming room and kinds at 18, 20, 24, 26, 28, 32
  and 34; the warehouse, Sell all and the Crop book's Ranch row for every kind (already by the rows: checked).
- **Done when**: steps97's checks written; steps84 and 85 still fit with six kinds.
- **Size**: M

### T5a2.9 steps97, the one test run, the docs, the stage review
- **Change**: `tests/pages/steps97.js` (before update 50 nothing new; the kinds by level; room in order, the meadow moved
  in; 3D's six kinds, bubbles, room and draw calls; the window), in `run.ps1`; UI.md, PROJECT.md, SETUP-ONLINE.md
  (update 50), TESTING.md, SIZES.md, the PRD's Result 5a2; hello.html's `?v=`; one test run of 83 to 97; the SQL test
  both ways; a fresh reviewer; then committed and pushed to the preview.
- **Done when**: everything passes; the review's findings fixed or answered.
- **Size**: M

### T5a2.10 The product owner's try (a stop, with update 50)
- **Done when**: tried.
- **Size**: S

### Stage 5a2's task review (24 December 2026)
A fresh reviewer: 0 Blockers, 5 Major, 10 Minor, 6 Nits. The product owner's answers (24 December 2026): the four kinds
**small and cute** (as the chicken and duck: a cow about 0.5 m, an alpaca 0.82 m to its ears; ten fit in the paddock,
toy-like beside Build's life-size tray animals) and the goods as **bubbles** (the contract's: one layer, at least
44 px; 5a1's little egg models go: their GLBs stay for the pictures). Taken in: a player who swaps the best kind into
every place broke the 25% cap (M1): every kind now eats at most 5 units a second (10 animals' grass at most 6 plots:
the cap holds however they're chosen; a good's worth a grass is set by its kind's level, so the bale and the paddock,
fixed by update 49, still hold), and `--check` plays that player; sizes asked (M2); the room's floor plan (the bigger
shelter beside the old one, the hay barn back left, the second shelter front right, the trough and gate clear) and
places the animals keep out of, each shelter a resting spot (M3); a sound and a way of moving for each kind (M4); 3D
next, its draw calls measured and logged (M5). Minors: update 50 copies nothing (said), anon refused, the room's prices
checked against the model (m1); room marks a played day without counting as an animal bought (m2); Room shown only
with update 50's kinds in the rows (m3); plurals by a rule for all six ("sheep"), goods' names all plurals ending in
"s" (a Node check) (m4); the pretend server's places by `G.roomOf` (m5); Swap in opening a chooser, not a button per
animal (m6); a ray hit wins, the 22 px fallback only for bubbles, never over the field's plots (m7); bubbles and
hearts at each kind's height (m8); the room pictures with the paddock held out (m9); T5a2.4 done in two passes, the
defaults shown at the try (m10). Nits: `farmBuyRoom` in the redraw list; the paddock's places called "places" in the
page; draw calls counted at Low (shadows on High: PERFORMANCE.md's rule).

## Stage 5b1: long grass, giant goods, acorns and the merchant's rare seeds (the PRD's "The contract: stage 5b", 5b1)

After 5a2 (on the preview; update 50 run). The product owner (24 December 2026): "yes build 5b1, keep going". The model
first (every number), then `grow.js`'s rules (the played day, the visit, the roll's words), update 51 in two tasks, the
long grass's model and the pictures, the pretend server, 3D, the window. Tests once at the end (WORKING_FAST).

**The merchant's days** (the contract's Blocker; the task review's M2, M3): a counter of the days you **open** your farm
from when you have the paddock (`farm_farms.merchant_days`, `merchant_day`: written by `farm_get`, never by a read of a
friend's), so opening and closing on an away day still moves it on (a played day for tasks and invites stays "by
doing": 3a's); p = merchant_days (+ 1 if today isn't counted yet, for a page open across midnight). The merchant is
**here when (p − 1) mod 3 < 2**, visit v = ⌊(p − 1) / 3⌋. **Each visit's rare seed is fixed when the visit starts**
(`merchant_visit`, `merchant_crop`, `merchant_next`: the next visit's crop chosen then too), so a level-up mid-visit
never changes it and "what it will bring" is exactly the next visit's. One rule in `grow.js` (`merchantVisit`), the SQL
and fake.js.

### T5b1.1 The numbers model: long grass, giants, acorns, the merchant's rare seed
- **Change**: `tools/farm-economy.mjs`: `LONG_GRASS` (`veg.long_grass`, feed, 3 days, 3 cuts, its cut's grass about 3
  days of grass); `GIANT` (1 in 50, sure at 74 per kind; `GIANT_GOOD` in grow.js); each kind's acorns a giant (about the same acorns a grass for
  every kind); `play()`: long grass for players it suits (by rhythm, as grass), giants rolled per good with per-kind
  counts (expected values: a good's chance of being giant with the sure count), acorns, giant goods sold at 2 ×; the
  merchant by played days (here 2 of every 3), its rare seed (the visit's crop) bought as acorns allow, one held at a
  time, planted as the weekly gift's; `rowsSql51()` (long grass, the kinds' acorns) and `--sql51`; `--json`'s ranch
  gaining `giant`, `merchant`.
- **Done when**: `--check` passes with: every rhythm runs a ranch (weekends and every third day too: ranch gold and
  acorns at least 0.5 × once a day's, every hour at most 1.3 ×); giants at most about 5% of the goods' gold; a
  steering player (collecting the dearest kind at its count) no better than any other (per-kind counts); bale-only acorns
  at most a grower's; rare fruit within 4c's 2%; golden beans a year and the land tiers' pace within 4c's for every
  rhythm; the ranch's 1.25 cap with giants and the merchant; a rare seed within about a week of a once-a-day player's
  acorns; 49's and 50's rows unchanged.
- **Size**: M

### T5b1.2 `grow.js`: the played day, the visit, giants' words
- **Change**: `GIANT_GOOD` (the model's), `merchantDay(days, countedOn, today)`, `merchantVisit(p)` ({ here, visit, next }),
  `merchantSeed(visit, level, crops)` (the visit's rare seed crop: a fixed turn over your open crops, as `rareCropOf`),
  `giantGoodWords()` ("Each good 1 in 50. On average about 1 in 39: …"), `giantGoodSureIn(since)`; `itemOf` knowing
  `goods.<x>~giant` (kind `goods`, `giant: true`).
- **Done when**: Node: the rules against the model's; `itemOf`; the visit's rule for 100 played days.
- **Size**: S

### T5b1.3 Update 51's skeleton: rows, checks, the played day, the roll (**risky**: every copy listed)
- **Change**: `supabase/updates/update-51-farm-giants-merchant.sql` (generated): long grass's row; `farm_animal_kinds`
  gaining `acorns` (the model's); the items check gaining `~giant`; `farm_wallet`/`farm_ledger` money gaining `acorns`;
  `farm_found`'s what gaining `giant_good`; `farm_giant_counts` (owner, kind, since); `farm_giant_roll()` (random(): the
  SQL test replaces it); `farm_played_day(me)`; the header (after 50; run again after any re-run of 38 to 50; its copies
  named); `setup.sql`.
- **Done when**: the SQL test runs 51 both ways; the rows against `--sql51`; `farm_played_day` (a new day before and
  after the first action: the same).
- **Size**: M

### T5b1.4 Update 51: collecting, selling, feeding (a), the merchant (b)
- **Change**: copies with changes of 49's `farm_collect` (each good rolled: giant by the roll or the kind's count; the
  count reset; acorns by kind to the wallet (ledger "A giant egg"); the giant item; the first a keepsake; `collected`
  gaining each giant), 49's `farm_sell` (giant goods at 2 ×), 49's `farm_trough` (both grasses: all you have, or n), 48's
  `farm_act` via 49's copy (fast fertiliser refuses `feed`), `farm_merchant_json(me)` (internal: here or away, this
  visit's and the next's stock with prices), `farm_merchant_buy(thing, req)` (only this visit's stock, at its price,
  refused while away, one rare seed held (the weekly gift's counts), acorns; a played day), `farm_json` (acorns,
  `merchant`, each kind's `giant_since`); `farm_visit_json` unchanged (never yours).
- **Done when**: the SQL test: giants by the fixed roll (the threshold, the 74th exactly, per kind); acorns and the
  ledger summing; the keepsake once; giant goods sold at 2 ×; both grasses fed; fast fertiliser refused on grass; the
  merchant: here or away by the rule (open, act, buy: the same visit), twice a day, a long gap, its stock's turn, a buy
  refused away or not in stock, one rare seed held, a resent request once; a friend's visit shows no acorns or merchant.
- **Size**: M + M (two parts: (a) giants, acorns, both grasses, fast fertiliser; (b) the merchant's days, its stock fixed
  a visit, buying)

### T5b1.5 The models and pictures: long grass, giant goods, the giant pop
- **Change**: `tools/blender/models/farm_ranch2.py`: `crop_long_grass` (a taller, seeded tuft) and its `_cut`; the
  registry, collide.json; `farm_sprites.py`: long grass's cells, the bubble atlas gaining a 7th slot (the giant pop: a gold
  star burst); giant goods drawn in the window from their good's cell with a gold ring (no cell of their own); `index.js`'s
  `MODELS`/`BETWEEN`.
- **Done when**: seen close up by me beside grass; Node: the sheet and `grow.js` agree.
- **Size**: M

### T5b1.6 The pretend server and the calls
- **Change**: `fake.js` as update 51 (`FB.farmAcornsOff`: before 51 (implied by every older switch; the rows without `acorns`); `FB.farmGiantRoll`:
  the roll fixed for tests), `server.js` (`farmMerchantBuy`, the friendly words), `context.js` (`merchantBuy`).
- **Done when**: `tsc`; the diff read against update 51.
- **Size**: M

### T5b1.7 3D: long grass, the giant pop
- **Change**: `plant3d.js`/`draw.js` (long grass as any crop: its model and cut); `ranch.js`: after a collect's answer
  with giants, a short gold pop over the animal (the bubble layer's giant slot; still with calm motion), the live region's
  words; the draw calls unchanged.
- **Done when**: steps98's checks written.
- **Size**: S

### T5b1.8 The window: acorns, giant goods, the merchant, long grass
- **Change**: the top bar's acorns (once you've had any); the collect's card for giants (one card for several; the odds
  as the contract says) and "How luck works"; the Ranch view's per-kind counts and "The merchant is here" line; the
  warehouse (giant goods: their good's picture with a gold ring, sold at 2 ×, in Sell all); the Crop book's shelf (first
  giant of each kind); the Ranch tab's long grass seeds; **the Shop's Merchant tab** (once you have the paddock: away
  ("Away today: back the next day you play", what it will bring) or here (the rare seed's card: its price in acorns, Buy
  asked first, one held)); Feed counting both grasses; fast fertiliser's words for grass.
- **Every place that assumed one grass** (the task review's M1): `itemOf` (long grass a feed), the warehouse's grass line
  and its "Put it in the trough", `troughCard`, the Ranch tab's seeds (both grasses), Feed, the pretend trough, steps96's
  "never the grass" and Sell all with long grass held.
- **Done when**: steps98's checks written; steps84 and 85 with the Merchant tab and the top bar's acorns at 360 px.
- **Size**: M + M (two parts: (a) acorns, giants, the counts, the lists, long grass, Feed; (b) the Merchant tab)

### T5b1.9 steps98, the one test run, the docs, the stage review
- **Change**: `tests/pages/steps98.js` (before update 51 nothing new; everything above), in `run.ps1`; UI.md,
  PROJECT.md, SETUP-ONLINE.md (update 51), TESTING.md, SIZES.md, the PRD's Result 5b1; hello.html's `?v=`; one run of 83
  to 98; the SQL test both ways; a fresh reviewer; committed and pushed to the preview.
- **Done when**: everything passes; the review's findings fixed or answered.
- **Size**: M

### T5b1.10 The product owner's try (a stop, with update 51; the defaults shown)
- **Done when**: tried.
- **Size**: S

### Stage 5b1's task review (24 December 2026)
A fresh reviewer: 0 Blockers, 6 Major, 14 Minor, 5 Nits. Taken in: every place that assumed one grass, listed (M1); the
merchant's own counter of days you open the farm, from the paddock, so an away day opened and closed still moves it on
(M2, m10, m12); each visit's rare seed fixed when it starts, the next visit's chosen then (M3); the sure giant the 74th
of a kind without one, said that way ("every 74th of a kind without one always is"), both sides tested (M4); names apart
from 4e's giant crops (`GIANT_GOOD`, `giantGoodWords`, `hasGiantGoods`, `FB.farmAcornsOff`) (M5); T5b1.4 and T5b1.8 in
two parts each (M6). Minors: one held means any rare seed in the warehouse, the weekly gift's too (m1); the giant
counts in `farm_json` only, a friend's view without them (m2); update 51's literals checked against the model, the
merchant's crop over many visits and levels (m3); `farm-rows.json` (m4); before 51 the rows' `acorns`, and 51 without a
paddock (m5); the top bar at 360 px, a nut icon (m6); measurable Done-whens (m7: the merchant's beans at most 6 a year;
the peak draw calls); both grasses fed grass first (m8); R12's, R5's and "How luck works"' words (m9); giants counted as
their goods (m11); anon refused, internals revoked (m13); no paddock, no merchant (m14). Nits: the parameter's name
(n1); "38 to 49" (n2); `GIANT_GOOD` (n3); the average worked out (n5).

## Stage 5b2: paddock decorations (the PRD's "The contract: stage 5b", 5b2's contract)

After 5b1 (main and the preview; update 51 run). The product owner (24 December 2026): "ok ran 51, keep going". The
model first (prices and the turn), then the risky merge tried early with one decoration (T5b2.4a, T5b2.6), `grow.js`'s
turn, update 52 in two parts, the rest of the models and their window pictures, the spots' check, the pretend server,
the window. Tests once at the end (WORKING_FAST).

**The turn** (one rule in `grow.js`, the SQL and fake.js; the same arguments everywhere: `(open, had, after, other)`):
the decorations open to your level (`level <= yours`) that you haven't got, in their `sort`; a visit's decoration is
the first of them after the previous visit's (round again from the first; none before: the first); fixed when the
visit starts (`merchant_deco`), the next visit's then too (`merchant_deco_next`: the first after this one, other than
it; none other: this one). On a new visit the decoration is the last visit's next if you still haven't got it, else the
turn's after the last visit's. Shown: this visit's and the next's while you haven't got them. **Back within** as many
visits as you have decorations left to get, open or not (the task review's M2: a level-up opens one into the turn).

### T5b2.1 The numbers model: the six, their prices, buying them
- **Change**: `tools/farm-economy.mjs`: `DECORATIONS` (id, name, level, acorns, good: `goods.egg` or `goods.duck_egg`,
  goods), `decoTurn(open, had, after, other)`; `play()`: on a merchant day the visit's decoration bought first when its
  acorns and ordinary goods allow (the goods' gold not earned); **no rare seed while a decoration open to you is still
  to get** (the buyer saves for it: the task review's M1); `opts.noDecos`; the return's `decos`, `decoAcorns`,
  `decoGold`; `rowsSql52()`, `--sql52`; `--json`'s ranch gains `decorations`. Checks: each decoration 1 to 4 weeks of a
  daily player's acorns; once a day has all six within the year; every player buys within the year every one open to its level by day 300; the merchant's rare seeds still at most 26 a year; the turn: every open one you haven't got back within as many
  visits as are left (random buys and level-ups over many runs).
- **Done when**: the model passes; `farm-rows.json` again.
- **Size**: M

### T5b2.2 `grow.js`: the turn and the words
- **Change**: `decoTurn` (the model's), `decorationsOf(rows)`, `decoWords(d, kinds)` ("60 acorns and 12 eggs"),
  `decoRoundWords(left)`.
- **Done when**: Node: the turn the model's over random sequences; the words.
- **Size**: S

### T5b2.3a Update 52's skeleton (**risky**: copies of 51's merchant functions)
- **Change**: `supabase/updates/update-52-farm-decorations.sql` (its header: run it again after a re-run of 49 or 51):
  `farm_decoration_kinds` (rows from `rowsSql52`, RLS: read by signed-in players), `farm_decorations` (RLS on, all
  revoked), `farm_farms.merchant_deco`, `merchant_deco_next`, `farm_deco_after(me, after, other)`; copies of
  `farm_merchant_open` (the visit's decoration and next) and `farm_merchant_json` (both in `stock`/`next` with name,
  acorns, good, goods; `decos_left`); farms already in a visit given its decoration and next (m3); runs twice; setup.sql.
- **Done when**: the SQL test's rows, the turn over many visits against `grow.js`, fixed through a level-up, the next
  shown the next brought, a farm mid-visit.
- **Size**: M

### T5b2.3b Update 52: buying, the ranch's view
- **Change**: a copy of `farm_merchant_buy` (`deco:<id>`: once, your level, acorns then ordinary goods, the friendly
  refusals); a copy of 49's `farm_ranch_json` (`decorations`: yours in order).
- **Done when**: the SQL test: buying (once for a resent request, again refused, without acorns, without goods: nothing
  taken, a giant good never taken); a friend's view shows them; internals revoked; 38 to 52 both ways.
- **Size**: M

### T5b2.4a One decoration and the room's new picture (early: the merge's try)
- **Change**: `farm_ranch2.py`: the room's picture gains the decorations' colours (the rooms built again: the same look,
  checked); the flower box (`farm_paddock_deco_flower_box`) in `room_own` with the identical picture, solid shapes, at
  most 250 triangles (a check in the script), collide_none; registry (`"tray": false`), `collide.json`.
- **Done when**: T5b2.6's merge drawn with it.
- **Size**: S

### T5b2.4b The other five and the window's pictures
- **Change**: the water tub, bench, bunting (left of the gate, never across it), scarecrow (between the hay barn and
  the lean-to), weathervane (on the shelter's ridge, over 1.06 m), each at most 250 triangles; `farm_sprites.py`: each
  one's picture over the paddock's (the paddock and hay held out), checked the same with every room held out (no hut
  hides it: m7), `paddock.decos`; SIZES.md's row.
- **Done when**: `npm run check` (collide, registry); each looked at up close beside the animals, and in the window.
- **Size**: M

### T5b2.5a The spots' check
- **Change**: `js/world/features/garden/paddock-places.js` (new, no imports: `KEEP_OUT(room, decos, boxes)`, `RESTS`,
  `DECOS` (id, model, ground or high); the boxes from each model's own (never repeated by hand: n1); ranch.js imports it;
  the import map); Node: from `collide.json`, for every room step, each decoration inside the paddock and clear of the
  huts, trough, rest spots, gate gap and each other; a ground one's box and 0.3 m kept out, the rest spots still reached
  from the middle with all six; a high one over 0.85 m; in the paddock's frame (its origin and scale).
- **Done when**: the Node check.
- **Size**: S

### T5b2.5b The pretend server and the calls
- **Change**: `fake.js` as update 52 (`FB.farmDecosOff`, implied by the older switches; the turn; buying),
  `server.js` (`farmRanchRows` reads the decorations' kinds on their own, empty before 52, never blanking the ranch:
  m5; the friendly words), `context.js` (the buy goes through `merchantBuy`).
- **Done when**: `tsc`; the fake read against update 52.
- **Size**: S

### T5b2.6 3D: the decorations merged with the room
- **Change**: `draw.js`: a plant may bring its own `template` (made, never loaded); `ranch.js`: the room's model and the
  decorations you (or the friend shown) have merged into one template when either changes (positions, normals, uvs and
  colours; indexed; a part that doesn't match drawn on its own, said in the console), a new id for each (draw.js keeps
  boxes by id), at the paddock's own origin and scale (the room too: m1), the hay's budget room for all (M4), the hay's
  `sig` with them (m6); the ground ones kept out of the animals' walks; the old merged shape let go once the new is
  drawn, the shared material never.
- **Done when**: steps99 measures the peak draw calls with all six (14, as before).
- **Size**: M

### T5b2.7 The window: the Merchant tab, the Ranch view
- **Change**: `ranch-window.js`: the Merchant tab's decoration (its picture, name, price in acorns and goods, what you have
  of each; asked first; the turn's words; all had: said); the Ranch view's pictures (each one's laid over, in order),
  "Decorations: …" (never empty slots: n3), its `sig` with them (m6); a friend's too. `css/farm.css` as needed.
- **Done when**: steps99's checks written.
- **Size**: M

### T5b2.8 steps99, the one test run, the docs, the stage review
- **Change**: `tests/pages/steps99.js` (buy one; refused without goods; the turn's next; all six drawn in 3D and the
  window; a friend's; the draw calls; a phone); hello.html's `?v=` (the room's new picture: never an old one's cached);
  the farm's pages 83 to 99; `npm run check`; the SQL test; UI.md, PROJECT.md, SETUP-ONLINE.md (update 52), TESTING.md,
  SIZES.md; the PRD's Result 5b2; a stage review and its fixes.
- **Done when**: all pass; committed and pushed to the preview.
- **Size**: M

### T5b2.9 The product owner's try (a stop, with update 52; the defaults shown)
- **Done when**: tried.
- **Size**: S

### Stage 5b2's task review (24 December 2026)
A fresh reviewer (read the code, ran the model, looked into the rooms' files): 0 Blockers, 4 Major, 9 Minor, 4 Nits.
Taken in: the model's ranches never keep sheep or pigs, so the goods are eggs and duck eggs, and the buyer saves its
acorns for a decoration before a rare seed (M1); "back within" counts every one left, open or not (M2); a ground
decoration a keep-out box with 0.3 m (a cow's nose 0.47 m ahead), a high one over 0.85 m (M3); the merge's rules:
the hay's triangle budget, the same attributes indexed (never `mergeByMaterial`, which drops the colours), the identical
picture and material, the page's version, letting go, a new id each, tried early (M4). Minors: the paddock's own origin
and scale (m1); the sizes in the paddock's small scale and each spot's limits (m2); a farm mid-visit at 52 (m3); the
re-run note (m4); the rows read on their own (m5); the redraw signatures (m6); no hut hiding a decoration in the
window's pictures (m7); `tray: false` (m8); T5b2.3 in two (m9). Nits: the boxes from the models alone (n1); the same
arguments (n2); "Decorations:" (n3); the spots' check apart (n4).

### Stage 5b2's stage review (24 December 2026)
A fresh reviewer (read the diff, ran the model, the Node check and tsc): 0 Blockers, 1 Major, 9 Minor, 3 Nits, all
recorded in the PRD's Result 5b2 with what was taken in. The Major: the merchant's decoration moved out of its stock
and next lists into `deco` and `deco_next`, so the live site's page from before 5b2 keeps working once update 52 runs.

## Stage M: the merchant at random times, the testers' panel (the PRD's "Stage M": its contract)

After 5b2 (on the preview; update 52 run). The product owner (24 December 2026): random visits ("it could be hours or
days", never straight after), a testers' panel for test1 and owner beside the Crop book (both exist; testers can't
exchange); "keep going after you do this". Before 5b3 (its updates now 54 and 55). Update 53. Tests once at the end.

**The clock rule** (one rule in `grow.js`, the SQL, fake.js and the model): a visit is here from `from` for 48 hours
(`until`); the next `from` is `until` plus `gap(owner, visit)`, 12 to 72 hours, even, from a hash (the same whenever
it's worked out); worked out when the farm's read or acted on: a farm opened long after passes over the visits that
came and went (plain sums, a bounded loop), never selling them later. `visit` counts every visit; `seen` the visits
looked at: a visit seen for the first time fixes its stock (the rare seed by `seen`, the decorations' turn by the last
seen) and the next's. A buy honoured for 10 minutes after `until`.

### TM.1 The numbers model: the clock merchant
- **Change**: `tools/farm-economy.mjs`: `MERCHANT` { stay 48, gapMin 12, gapMax 72 } (hours) and the gap's hash (its
  own: the model's farms have no ids, so its wobble); the merchant's code moved out of the once-a-day block to every
  session; a player who comes once a day at a random hour (a field of its own, not `visits`); in `play()` the merchant
  by each session's time (`times[v]`): with
  the paddock, then by the rule; the stock by visits seen; buying as before. A player who comes once a day at a random
  hour. Checks: the gap 12 to 72 and a visit 48; that player sees every visit; as before: rare seeds at most 26 a year,
  every decoration within the year for every player who opens it by day 300, the ranch's and acorns' windows.
- **Done when**: the model passes.
- **Size**: M

### TM.2 `grow.js`: the clock's rule and words
- **Change**: `MERCHANT`'s stay and gap; `merchantHere(m, nowMs)` (from the answer's `from`/`until`); `merchantWords`
  (here, away); the old `merchantDay` kept for fake.js before 53 only.
- **Done when**: Node: the rule, the words.
- **Size**: S

### TM.3 Update 53: the clock merchant (**risky**: copies of 52's merchant functions)
- **Change**: `supabase/updates/update-53-farm-merchant-clock-testers.sql` (its header: run after 52; again after a re-run
  of 38, 51 or 52): `farm_farms.merchant_from`, `merchant_until`, `merchant_seen`; `farm_merchant_gap(owner, visit)`;
  copies of 52's `farm_merchant_open`, `farm_merchant_json` (`here`, `until`; `day` 2 while here, 3 away (an older page's
  "Here today."); the old lists kept) and `farm_merchant_buy` (the 10 minutes; "The merchant is away now: it comes back at
  a random time."; "The merchant hasn't that now."); every farm with the paddock and no
  `merchant_from` yet given a visit from now (its stock kept; `merchant_seen` from its visit); one helper,
  `farm_merchant_clock(from, until, visit, owner, now)`, used by open, json and buy (the loop bounded: past it, the visit
  due now worked out by sums); the gap `immutable`, from md5; a visit seen only in an action's answer not counted as
  seen (accepted); the answer's `here` and `until` (never the next `from`); setup.sql.
- **Done when**: the SQL test: a visit two days, the gap 12 to 72, a long absence, the stock fixed when first seen, the
  next shown the next brought, the 10 minutes, an older page's `day`; run twice, a farm's from, until and seen unchanged.
- **Size**: M

### TM.4a Update 53: the testers, level, give, the merchant, the exchange (**risky**: security)
- **Change**: `farm_testers` (user_id, cascade) and `farm_testers_added` (the once-only mark): both RLS on, all revoked;
  the accounts named test1 and owner added that once; `farm_is_tester()` (security definer, no argument);
  `farm_tester(what, arg, req)` (security definer; revoked from public and anon): `level` (a whole number 1 to the top,
  its XP), `give` (`money` gold, gems, acorns or beans; or `item`: `seed.<crop>`, `<crop>`, `<crop>~rare`,
  `goods.<good>`, `goods.<good>~giant`, `fertiliser`, `fertiliser.fast`, `bean.golden`, `trick.weed`, `trick.bug`,
  checked against the rows; or `deco`; `n` a whole number 1 to 1,000,000), `merchant` (`here`, `away`); `what` and `arg`
  checked, refused in the game's words; the pace check; a request answered once; "Testing" in the ledger; a copy of 38's
  `farm_exchange` refusing a tester; main task 11 (the first exchange) counted done for a tester.
- **Done when**: the SQL test: refused to a player (F) and anon; `has_table_privilege` false for both tables; a deleted
  test1 whose name is taken again (53 run again) never a tester; each tool; the exchange refused to a tester, a player's
  still works.
- **Size**: M

### TM.4b Update 53: move time on (**risky**: data)
- **Change**: `farm_tester('time', …)`: 1, 6 or 24 hours, or `ripe` (by `farm_progress`: soil, skip, regrow; at most 7
  days); moves back together: `farm_plots.started` (the big bed's plot 100 too), `farm_picks.started`,
  `farm_tricked.started`, `farm_animals.grown_at` and `bought_at`, `farm_farms.settled_at` and `trough_out`,
  `merchant_from` and `merchant_until`, `farm_settings.food_until`. Stays on the real date (said in the panel): the day's
  gift, the daily tasks and counts, the week's rare seed, played days, `planted_day`, `room_at`.
- **Done when**: the SQL test: a crop ripe after `ripe`; a picked crop stays picked and a trick stays done; the trough
  and goods as the hours say; the merchant's visit moved.
- **Size**: M

### TM.5 The pretend server and the calls (M: the clock, the gap and every tool)
- **Change**: `fake.js` as update 53 (`FB.farmClockOff` before it (implied by the older switches); `FB.merchantGap(visit)`
  for tests; testers: the pretend users named test1 and owner); `server.js` (`farmIsTester`, `farmTester`, the friendly
  words); `context.js` (`isTester` (missing before 53: quietly not a tester), `tester(what, arg)`, the re-read at `until`: one timer,
  only while either window is open, cleared on close); the page with 52's answer (no `until`) still right.
- **Done when**: `tsc`; each tool's answer shape the SQL's; the clock rule `grow.js`'s (a Node check).
- **Size**: M

### TM.6a The window: the merchant's words
- **Change**: `ranch-window.js`: the Merchant tab's and the Ranch view's words by the clock (with 52's answer: as before).
- **Done when**: steps98's checks (with and without `FB.farmClockOff`).
- **Size**: S

### TM.6b The window: the Testing place
- **Change**: `tester-window.js` (new, one
  of the window's own modules: the layer check's list, the import map): the Testing place beside the Crop book, only for
  a tester (its picture and word): set your level; give yourself money, an item (chosen from a list) or a decoration;
  the merchant here or away; move time on (what stays on the real date said); each said when done; the Sunrise coins
  place says why a tester can't exchange; the `sliders-horizontal` icon added to `js/icons.js`. `css/farm.css`; UI.md.
- **Done when**: steps100's checks written (the Dashboard's window too); steps84 and 85 with a tester (eight places: 44
  px, on the screen).
- **Size**: M

### TM.7 The tests moved to the clock, steps100, the one run, the docs, the stage review
- **Change**: the SQL test: a `test1` profile among its users; under `ran53` O's exchange checks with a non-tester, the
  51 and 52 sections' `at(p)` setting `from`/`until`, after47 setting the test's gap after each run of 53; the 51 and 52
  day checks only before 53; `tests/node/garden.mjs` (its `MERCHANT.every` checks), `farm-rows.json`; steps84, 85, 98,
  99 (the merchant made here by `from`/`until`); `tests/pages/steps100.js` (in `run.ps1`'s list); the farm's pages 83 to 100;
  `npm run check`; the SQL test both ways; UI.md, PROJECT.md, SETUP-ONLINE.md (update 53 after main has stage M's page),
  TESTING.md; the PRD's Result; a stage review.
- **Done when**: all pass; committed and pushed to the preview.
- **Size**: M

### TM.8 The product owner's try (a stop: main first, then update 53)
- **Done when**: tried.
- **Size**: S

### Stage M's task review (24 December 2026)
A fresh reviewer (read the code the tasks change): 0 Blockers, 6 Major, 8 Minor, 1 Nit, all taken in above: every column
"move time on" moves, picks and tricks with their crops, what stays on the real date (M1); both testers' tables locked
down, the functions' grants (M2); the SQL test made able to pass (a test1 profile, O's exchange under 53, `at(p)`, the
gap after each run) (M3); the back-fill only for farms without a visit (M4); stage M's page against 52's answer (M5);
TM.4 and TM.6 in two each, TM.5 an M, the risky ones flagged (M6). Minors: one clock helper, the gap from md5, its
bound, `seen`'s start (m7); `here` and `until` only (m8); the model's merchant every session, its random-hour player,
the rows' block, the Node checks (m9); main task 11 counted done for a tester (m10: decided here, testers only); the
icon, eight places on a phone, steps100's list, the Dashboard's window (m11); what can be given (m12); the re-read's one
timer (m13); measurable Done-whens (m14). Nit: the gap's hash readable from the code: fine (n15).

## Stage 5b3a: the core's earned things, six farm things for Build (the PRD's 5b3 contract; CORE_EARNED_THINGS_PRD.md)

After stage M (main and the preview; updates 53 and 54). The product owner (24 December 2026): "start 5b3" (the plan,
the core PRD and its design shown with both reviews taken in: the core track's yes; decision 0012 accepted). The core
first, then the farm's wares. Update 55. Tests once at the end, with every feature's test that uses the core's `owned`
(steps61, 62, 69).

**The wares' turn** (one rule in `grow.js`, the SQL, fake.js and the model: 5b2's `decoTurn` on the wares): the wares
open to your level you haven't got (a thing: had when it's in the core's `earned`), in their `sort`; a visit's ware fixed
when it's first seen (stage M), the next's then too. **Asking for one next** (`merchant_ware_asked`): any open ware you
haven't got other than this visit's (buy that one here), here or away, once a visit (keyed on the visit last seen); the
next visit brings it instead of the turn's next (also in a visit not looked at yet); the turn goes on after it.

### T5b3a.1 The core: earned things (**risky**: the core track)
- **Change**: `core/owned.js`: given World's events and the page's module loader (`render/assets.js` through
  `game.app.module`, with `game.parts.assetsBase`: never a static import); `load()` reads the four as now, then on its
  own the registry's earned marks (a Set of marked ids) and `server.myEarned()` (a missing table: none, quietly; another
  failure: the last list kept; its own problem, never `owned.problem`), and says `owned:changed` itself; **only a
  registry-marked id is ever locked by it** (Shop rows, outfits and ids outside the registry unchanged; before the marks
  load, a marked id isn't known to be marked: Build waits for them, below); `owns(id)`; `earnedFrom(id)` → `{ feature,
  words }`; `earnedReady` (a promise); `refreshEarned()` → `owned:changed`. `core/game.js` passes them; `core/settings.js`
  DEVICE_KEYS gains "Hide things to get"; `core/events.js` and WORLD-ARCHITECTURE's tables (`owned:changed` from the
  core; a feature named by data for `whereToEarn`).
- **Done when**: Node (`tests/node/world-core.mjs`): `owns` for free, Shop, earned had and not had, before the marks
  load (a bought Shop thing, an outfit and a free thing unchanged), before the update; `myEarned` throwing leaves the
  coins, Shop and locks as they were.
- **Size**: M

### T5b3a.2 Build: locked earned things
- **Change**: `features/build/index.js`: the tray and hotbar drawn once `earnedReady`; a locked earned thing last in the
  tray, a padlock and its `from` words on the tile and when chosen, its accessible name ("Wind pump, locked: from the
  travelling merchant on your farm"), its words 3:1; "Hide things to get" (earned locks only: Shop things stay) through
  `game.device`; a tap asks `game.ask(feature).whereToEarn(id)` (never the coins Shop), focus back on the tile after; the
  hotbar redrawn on `owned:changed` (its key with each slot's lock); `build.js`'s `canUse` guard in `pickTray` and
  placing (any path refused), its Copy refusal naming where; `features/garden/index.js` gains `whereToEarn` (for now:
  your own farm's window at the Shop, T5b3a.9 the rest).
- **Done when**: Node: every registry entry with `earned` has `from`, its feature a `whereToEarn`; steps61 and 69 pass
  again (steps101 checks the rest).
- **Size**: M

### T5b3a.3 The numbers model: the wares
- **Change**: `tools/farm-economy.mjs`: `WARES` (id, item (the registry's id), name, one, level, acorns, good, goods,
  sort: the six things); the merchant's step: a decoration, then a ware (the asked one if any), then rare seeds; a
  second buyer (`opts.seedsFirst`); checks: each ware 2 to 5 weeks of a daily player's acorns; once a day every
  decoration and at least half the wares within the year; every way of playing every decoration and a third of the
  wares within two years (`days: 730`); both buyers within 4c's 2% and the tiers' checks; rare seeds at most 26 a year;
  `rowsSql55`; `--json` (`ranch.wares`); `farm-rows.json`.
- **Done when**: the model passes.
- **Size**: M

### T5b3a.4 `grow.js`: the wares' turn and words
- **Change**: `waresOf(rows)` (only the kinds this page knows: `thing`), `wareTurn` (the model's), the words for where a
  ware is ("Here now", "Its next visit brings it", "Comes round within 4 visits", "From level 24", "The travelling
  merchant comes once you have the paddock (level 15).").
- **Done when**: Node: the turn the model's over random sequences; the words.
- **Size**: S

### T5b3a.5 Update 55a: the core's `earned`, the wares' tables and turn (**risky**: security; copies of 53's open and json)
- **Change**: `supabase/updates/update-55-earned-farm-wares.sql` (its header: run after 54; again after a re-run of 51 to
  54; it stops with a message when 54 isn't there: `farm_tester`'s source has `'grow'`): `earned` (user_id references
  profiles on delete cascade, item, source, got_at, `primary key (user_id, item)`; RLS: read your own; writes revoked)
  and `earn_item(who, item, source)` (security definer, revoked from everyone; `on conflict do nothing`; item and source
  checked; the source one of `farm_merchant`, `farm_testing`); `farm_ware_kinds` (the model's rows: id, item, kind
  (`thing` or `look`), name, one, level, acorns, good, goods (empty for a look), sort; read by signed-in players);
  `farm_farms.merchant_ware`, `merchant_ware_next`, `merchant_ware_asked`, `merchant_ware_asked_visit`; `farm_ware_had(me,
  ware)` (a thing: in `earned`) and `farm_ware_after` (the turn); copies of 53's `farm_merchant_open_at` and
  `farm_merchant_json_at` (`ware`, `ware_next`, `wares_left`, `wares_turn`: every ware left in order with its level; the
  older lists untouched); a farm mid-visit given its ware.
- **Done when**: the SQL test: `earned` yours only, `earn_item` uncallable, a source off the list refused, twice safe;
  the rows the model's; the turn the same as `grow.js`'s; a ware fixed when seen; an older page's lists unchanged.
- **Size**: M

### T5b3a.6 Update 55b: buying, asking, the testers' give
- **Change**: a copy of 53's `farm_merchant_buy` (`ware:<id>`: its acorns and ordinary goods, given through one helper
  with the tester's give, once); `farm_merchant_ask(ware, req)`; a copy of 54's `farm_tester` (`give` a ware: through the
  helper, source `farm_testing`); setup.sql.
- **Done when**: the SQL test: asked for: the next brings it (and a visit not looked at yet), once a visit, not this
  visit's; bought (once, a resent request, without acorns or goods: nothing taken), in `earned`; a ware a tester gave out
  of the turn and its buy refused.
- **Size**: M

### T5b3a.7 The six farm things
- **Change**: `tools/blender/models/farm_things.py` (new): the garden wind pump (about 3 m), the straw beehive on its
  stand (0.9), the hay cart (1.7 long), the stone well with its roof (about 2 m), the farm sign (1.5), the dovecote on a
  post (2.2): storybook nature's look, each a prop's budget (500 to 3,000 triangles, 2 to 4 materials), its
  collision built in (COLLISION.md); `registry.json` (category `outdoors`, `"earned": "garden"`, `"from": "the
  travelling merchant on your farm"`, in the tray); `collide.json`; `farm_sprites.py`: each one's cell (the Merchant tab's
  picture); SIZES.md rows.
- **Done when**: `node tools/collide.mjs --report`, `npm run walkmap`, `npm run check`; each model's box within 10% of its
  SIZES.md row, its triangles and materials within budget (a Node check); the two lists the same both ways (every
  `farm_ware_kinds` item a registry entry marked `earned: "garden"`, every such entry a ware); each looked at up close
  beside the avatar, in the tray and in the Merchant tab.
- **Size**: M

### T5b3a.8 The pretend server and the calls
- **Change**: `fake.js` as update 55 (`FB.farmWaresOff`, implied by the older switches; `FB.earned`; the wares, the ask,
  the buy and the tester's give through one helper; `myEarned`); `server.js` (`myEarned`, `farmMerchantAsk`, `farmRows`
  reading `farm_ware_kinds` on its own (none before 55), the friendly words); `context.js` (`merchantAsk`; one `earned()`
  hook called after a ware's bought or a tester's given; `index.js` wires it to `game.owned.refreshEarned()`).
- **Done when**: `tsc`; steps101 checks each answer's fields (`ware`, `ware_next`, `wares_turn`, `wares_left`).
- **Size**: M

### T5b3a.9 The window and `whereToEarn`
- **Change**: `ranch-window.js`: the Merchant tab's ware (its picture, name, price, what you have; asked first; "It's in
  Build now."), the whole turn's list (each ware left in order, a locked one with its level), "Ask for it next" (once a
  visit); `features/garden/index.js` `whereToEarn(id)`: your own farm's window (`w.open(null, "shop:merchant")` with
  World's hooks, never a friend's, in Build mode and on any map) at the Merchant tab, or where it isn't there yet (no
  paddock, no farm yet, before 55) a line saying so; the `closed` hook returns focus to the tile; `tester-window.js` gives
  a ware.
- **Done when**: steps101's checks written.
- **Size**: M

### T5b3a.10 steps101, the one test run, the docs, the stage review
- **Change**: `tests/pages/steps101.js` (before 55 every ware locked; a locked tile's words and name; tapped: the farm at
  the Merchant tab with the right words (no paddock; above your level; in the turn); asked for next; bought: unlocked in
  Build and on the hotbar without reloading, placed; hidden by the toggle; a tester gives one; a phone); steps61, 62, 69
  and the farm's pages 83 to 101; `npm run check`; the SQL test both ways; UI.md, PROJECT.md, SETUP-ONLINE.md (update
  55), TESTING.md, SIZES.md, WORLD-ARCHITECTURE.md; the PRD's and the core PRD's Results; a stage review.
- **Done when**: all pass; committed and pushed to the preview.
- **Size**: M

### T5b3a.11 The product owner's try (a stop, with update 55; the defaults shown)
- **Done when**: tried.
- **Size**: S

### Stage 5b3a's task review (24 December 2026)
A fresh reviewer (read the code each task changes, updates 53 and 54): 0 Blockers, 9 Major, 4 Minor, 2 Nits, all taken in
above: the core track's yes recorded now (the product owner's "start 5b3"), decision 0012 accepted (M1); the hotbar
redrawn on `owned:changed` (M2); only registry-marked ids locked, Build waiting for the marks (M3); `whereToEarn`'s own
way to your farm, every case said (M4); one `earned()` hook after a buy or a tester's give (M5); a thing had when it's in
`earned`, one helper for the buy and the give (M6); `grow.js`'s task (M7); the page's known kinds, the two lists checked
both ways, the tester's give (M8); 55 in two (M9). Minors: the core first, each task's Done-when its own (m10); the ask's
rule written (m11); the core's details (the events, `assetsBase`, DEVICE_KEYS, `outdoors`) (m12); measurable Done-whens
(m13). Nits: the docs' details (n14); `canUse` guarding every path (n15).

## Stage 5b3b: the rare looks (the PRD's 5b3 contract, its second part)

After 5b3a (main and the preview; update 55). The product owner (24 December 2026): "ran 55, merge to main and keep
going". Update 56. Tests once at the end.

**A rare look** (one rule in `grow.js`, the SQL, fake.js and the model): a ware of kind `look` (its `item` the animal's
kind: `animal.chicken`…), had when you have an animal with that look; in the wares' turn with the things (5b3a's rule);
bought once for its acorns plus its kind's own farm-gold price (never cheaper than an ordinary one): a young animal of
that kind with that look (named as a bought one; the paddock if there's room, else the meadow), outside the 30 animals'
cap (at most 36); the same goods at the same pace as its kind. 5b3a's page (on main) shows only things, never a look.

### T5b3b.1 The numbers model: the looks
- **Change**: `WARES` gains the six looks (a speckled hen 16, a blue duck 18, a black sheep 22, a ginger cow 26, a
  spotted pig 30, a chocolate alpaca 34; acorns 2 to 5 weeks of a daily player's; their kind's price in gold); bought as a
  ware (a young animal of its kind, its goods its kind's), held as an animal; checks: the ranch's windows (0.95 to 1.25 ×),
  rare seeds at most 26, the floors (every decoration, half the wares within the year for once a day; a third in two
  years for every way of playing), the looks' goods their kinds'; `rowsSql56`; `farm-rows.json`.
- **Done when**: the model passes.
- **Size**: M

### T5b3b.2 `grow.js`: looks
- **Change**: `waresOf` knows `look` too (this page's kinds); `lookOf(rows, animal)`; the words ("Daisy, a speckled hen";
  a look's price "120 acorns and 410,000 farm gold").
- **Done when**: Node: the words; the turn with looks the model's.
- **Size**: S

### T5b3b.3 The animals' rare pictures (**risky**: every animal's model built again)
- **Change**: `farm_ranch.py` (chicken, duck) and `farm_ranch2.py` (sheep, cow, pig, alpaca): each kind's picture two
  halves stacked (its own below, the rare look's above, a gutter between: never side by side, the cow's spots wrap round),
  its UVs in the lower half; `animal_<kind>_rare.glb` (the same shape in the upper half) for the window's pictures only;
  `farm_sprites.py`: a cell for each look (`animal.<kind>~<look>`).
- **Done when**: each ordinary animal's cell the same as before, pixel for pixel within a little (a check in the script);
  each look looked at up close beside its kind.
- **Size**: M

### T5b3b.4 Update 56 (**risky**: copies of 55's ware functions and 52's `farm_ranch_json`)
- **Change**: `supabase/updates/update-56-farm-rare-looks.sql` (stops with a message when 55 isn't there; run again after
  49 to 55): `farm_animals.look`; the looks' rows; copies of 55's `farm_ware_had` (a look: an animal with it),
  `farm_ware_give` (a look: a young animal, outside the cap), `farm_ware_after` (looks in the turn), `farm_merchant_ask`
  and `farm_merchant_buy` (a look: its acorns and its kind's gold, no goods), and 52's `farm_ranch_json` (each animal's
  `look`); setup.sql.
- **Done when**: the SQL test: the rows the model's; a look in the turn; bought: a young animal of its kind with its look,
  outside the cap, its price taken; a tester gives one; the friend's view shows it; 5b3a's lists unchanged for things.
- **Size**: M

### T5b3b.5 The pretend server and the calls
- **Change**: `fake.js` as update 56 (`FB.farmLooksOff`; looks bought and given; the ranch's `look`).
- **Done when**: `tsc`; steps102 checks the answers' fields.
- **Size**: S

### T5b3b.6 3D: a look on its kind's layer
- **Change**: `ranch.js`: each kind's layer a clone of its material, its picture's upper half chosen by an instanced
  attribute (`look`, fixed length, set in place), let go when the 3D stops; no draw call more.
- **Done when**: steps102 measures the ranch's draw calls with a look of each kind (14, as before).
- **Size**: M

### T5b3b.7 The window: looks
- **Change**: `ranch-window.js`: the Merchant tab's look (its picture, acorns and gold, what you have; asked first), in
  the turn's list; the Ranch view's animal card with its look's picture and words ("Daisy, a speckled hen"); a friend's
  too; `tester-window.js` gives a look.
- **Done when**: steps102's checks written.
- **Size**: S

### T5b3b.8 steps102, the one test run, the docs, the stage review
- **Change**: `tests/pages/steps102.js`; the farm's pages 83 to 102; `npm run check`; the SQL test both ways; UI.md,
  PROJECT.md, SETUP-ONLINE.md (update 56), TESTING.md, SIZES.md; the PRD's Result; a stage review.
- **Done when**: all pass; committed and pushed to the preview.
- **Size**: M

### T5b3b.9 The product owner's try (a stop, with update 56; the defaults shown)
- **Done when**: tried.
- **Size**: S

### Stage 5b3b's task review (24 December 2026)
A fresh reviewer (read the code each task changes): 0 Blockers, 2 Major, 6 Minor, 3 Nits, all taken in: the 30 animals'
cap counting ordinary animals only, in a copy of 49's `farm_buy_animal`, fake.js and the model (29 ordinary and 6 looks
can still buy the 30th; 30 ordinary can still buy a look) (M1); a look given twice gives one animal, none without the
paddock, a unique index on (owner, look) and `look` referencing `farm_ware_kinds` (M2). Minors: 5b3a's checks and
`rowsSql55` kept to things, the looks checked apart (item `animal.<kind>`, no goods, level at least its kind's, sort 7 to
12; `farm_animals.look` holds the ware's id) (m3); the model's look buy (acorns and its kind's gold, seeds kept; the paddock
if there's room, else the meadow; outside the 30) (m4); the 3D: each layer its own geometry sharing the template's
attributes plus `look`, a cache key, the shared picture never let go, glTF's flipped V, the look in the herd's `sig`, the
attribute made with the layer (m5); the pictures: a new helper for the six animals only (never `bands()`, which the goods
and the room share), 256 × 512, the rare cells rendered by moving the UVs in Blender (no extra files), the page's version
(m6); T5b3b.6 straight after .3 (m7); the buy's answer with the `animal`, fake.js's switches and turn, steps101 with
looks off (m8). Nits: a look's own words ("you have the speckled hen already"), not "it's in Build" (n9); a look counts as
an animal bought (n10); T5b3b.7 an M, every place an animal is named or pictured, 36 cards on a phone (n11).

## Stage 5c1: brushing and feeding (the PRD's 5c contract, its first part)

After 5b3b (main and the preview; update 56). The product owner (24 December 2026): the plan's answers (two rounds) and
"yes go ahead and keep going". Update 57. Tests once at the end.

**One rule** (`grow.js`, the SQL, fake.js and the model): a **waiting brush** (`brushed_by`) is used by the next good
the animal makes (the settle: in the first piece where it makes a good, `boosted` gains 1 and the brush goes); a collect
rolls that animal's first `boosted` goods at 1 in 25, the rest at 1 in 50 (the sure count as now), and sets `boosted` to
0. Brushing and feeding are writes that settle the owner's ranch first.

### T5c1.1 The numbers model: brushes and feeding
- **Change**: `BRUSH` (chance 1/25, a share every 10 brushes of a kind, a thank-you egg every 10 grass, XP each brush and
  each grass in hundredths); the settle's brush rule through `grow.js`; `opts.brushed` (every good made after a brush:
  the worst case); the helpers brush every grown animal of each friend's paddock once a day (each friend's ranch at the
  helper's level) and get their XP and shares; a pair swapping their grass (`opts.swapGrass`: each grass fed comes back,
  with eggs and XP). Checks: brushed every way of playing: giant goods at most 8% of the goods' gold, rare fruit at most
  2%, the merchant's seeds at most 26 and beans at most 6; the helpers: level 20 in at least 0.75 × once a day's time,
  gold at most 1.15 ×; the swapping pair at most 1.15 × once a day's gold; friendless players unchanged (the old
  checks).
- **Done when**: the model passes; the numbers printed for the Result.
- **Size**: M

### T5c1.2 `grow.js`: brushes in the settle, the words
- **Change**: `ranchSettle` keeps `brushed_by` and `boosted` (a waiting brush used by the next good made); `BRUSH` (the
  model's, a Node check); the words: the giant odds with brushes ("Each good 1 in 50; a good laid after a friend's brush 1
  in 25. Without brushes, on average about 1 in 39: the 74th of a kind without one always is."), a card's ("Brushed by
  Sam: the next egg it lays has a 1 in 25 chance of coming out giant"; "1 egg with a 1 in 25 chance, ready to collect"),
  the shares' ("3 more chicken brushes for an egg of your own"; "4 more grass for a thank-you egg").
- **Done when**: Node: settling at random cut points with brushes gives one settle's; the words.
- **Size**: S

### T5c1.3 Update 57 (**risky**: copies of the settle and the collect)
- **Size note**: L (the task review).
- **Change**: `supabase/updates/update-57-farm-ranch-friends.sql` (stops with a message when 56 isn't there):
  `farm_animals.brushed_by`, `boosted`; `farm_brushes` (owner, animal, who, day: kept 8 days, cleared in `farm_get`);
  `farm_shares` (helper, what: a kind or `grass`, n); `farm_brush(friend, animal, req)` (real friends; their farm open to
  friends; a grown animal in their paddock; once a day from you; one waiting; settled first; XP and the share; logged
  `help`/`brush`), `farm_feed_friend(friend, n, req)` (real friends; your grass, both kinds; their ranch settled first;
  XP and eggs; logged `help`/`feed`); copies of `farm_ranch_settle`, `farm_collect`, `farm_ranch_json` (each animal's
  `brushed_by` name and `boosted`), `farm_visit_json` (the ranch's `brushed_today` by you, your shares), the
  `farm_log.kind` check (brush, feed) and `farm_log_read` (the kinds); setup.sql.
- **Done when**: the SQL test: who can (not a friend, not real, blocked, closed); once a day; one waiting; the brush used
  by the next good made, never by a collect; 1 in 25 (the roll replaced); shares and eggs; Feed (both grasses, never more
  than you have); nothing taken from the owner; Thank you for ranch help; an older page's reads unchanged.
- **Size**: M

### T5c1.4 The pretend server and the calls
- **Change**: `server.js`: `farmBrush`, `farmFeedFriend`; fake.js as update 57 (`FB.farmBrushOff` before it).
- **Done when**: `tsc`; steps103 checks the answers.
- **Size**: S

### T5c1.5 The window
- **Change**: a real friend's Ranch view: **Brush** on each grown paddock animal's card (said when done, its share;
  disabled with its words once today or while one waits), **Feed 5** and **Feed all** on their trough (Feed all asked
  first, with your own trough's time); your own cards: "Brushed by Sam…" and boosted goods; the log's lines (brush, feed)
  with Thank you; "How luck works" and the Ranch's giant counts say the brushed odds; nothing shown before update 57.
- **Done when**: steps103's checks written.
- **Size**: M

### T5c1.6 steps103, the one test run, the docs, the stage review
- **Change**: `tests/pages/steps103.js` (two users, real friends; brushing and feeding from the friend's view, the
  owner's cards, the log and Thank you, the giant odds, before update 57; a phone's size for the friend's cards); the
  farm's pages 83 to 103 and 61, 62, 69; `npm run check`; the SQL test both ways; UI.md, PROJECT.md, SETUP-ONLINE.md,
  TESTING.md; the PRD's Result; a stage review.
- **Done when**: all pass; committed and pushed to the preview.
- **Size**: M

### T5c1.7 The product owner's try (a stop, with update 57; the defaults shown)
- **Change**: stage M's order: 5c1's page on main first (it shows nothing without 57's fields: steps103's before-57
  check), then the product owner runs update 57 (main's older page would call a friend's brush or feed "helped with your
  crops").
- **Done when**: tried.
- **Size**: S

### Stage 5c1's task review (24 December 2026)
A fresh reviewer (read the code each task changes): 0 Blockers, 4 Major, 5 Minor, 4 Nits, all taken in: main's page first,
then 57 (M1); `context.js`' `brush` and `feedFriend`, the answers' `me` with your level, XP and items (M2); a visitor never
told who brushed (only `brushed`; the owner the name, "A friend" when blocked) (M3); the helpers' checks on the ranch runs
(their own runs against `rr`), the helpers' feeding as the swapping pair's (M4). Minors: who can, as `farm_help` (pace,
`farm_friend_ok`, real friends, `farm_answered`, the locks), restricted and no-paddock refusals tested (m5); a farm's
older brush rows cleared in `farm_brush` (no copy of `farm_get`), the re-run rule (m6); a brush's animal named in the
log's `crop`, a friend's brushes grouped on one line, no copy of `farm_log_read` (it already sends `kind`) (m7); the SQL
settle against `grow.js` with brushes (m8); one "57 is here" signal (`G.hasBrushes`), the odds' words everywhere, the
view's `sig` (m9). Nits: the refusals' and Feed all's words; shares only given (`farm_give`: no roll, no keepsake, no
count); T5c1.3 an L; T5c1.1 and T5c1.2 were begun before this review (their code adjusted to it).

## Stage 5c2: weeds and bugs that reward both (the PRD's "stages 5c2 and 5c3" contract, its first part)

After 5c1 (main and the preview; update 57 run). The product owner (24 December 2026): the ask and three rounds of
answers ("keep it as designed"; late pulls with the reward), then "ran 57, keep going". Update 58. Tests once at the end.

**One rule** (`grow.js`, the SQL, fake.js and the model): a trick put down at T on a crop of growing time G is **in
time** till T + G/4; not pulled by then it **holds** from T + G/4 till it's pulled or T + G; a crop's progress is (seconds
since it started + skip − half its held seconds (the holds joined, at most 3G/4 in all)) ÷ G; its ripe time that sum's
inverse. Pulling one (the owner, in time or late; a friend as help, never their own) gives the owner a share of the
crop's XP and worth; putting one down gives the sender the same share of XP and gold at the lower level's trick price;
the two always under the price.

### T5c2.1 The numbers model: tricks that reward both
- **Change**: `TRICK` (the quarter, the half speed, the cap at 3/4, the shares, the owner's gold capped by the stored
  lower-level price); every crop × every (sender, owner) level pair and a bag bought at a low level used later: never
  makes gold (the formulas printed); the trick players as the contract says
  (every way of playing with 5 friends tricking at every chance, worst-timed: income and the share pulled in time
  printed; the exploits (two friends trading tricks, a main fed by 4 alts, a trickster with 20 friends, a sender and a
  helper together, two friends on 30-minute crops) at most 1.15 × once a day's gold, level 20 and 40 at no less than
  0.75 × its time); every level's price beside both rewards and the most a crop is slowed; the old "5% if left" trick sum
  gone, the tricks' times in the first half.
- **Done when**: the model passes; the numbers printed for the Result.
- **Size**: M

### T5c2.2 `grow.js`: the one sum and its inverse, the words
- **Change**: `holdsOf(plot, crop, now)` (each trick's in-time end and hold, joined, capped), `progressAt` and `ripeAt`
  by the holds (`ripeAt` stepping over them; `holdsOf` parses the plot's own `tricks` times); `TRICK` (the model's, a
  Node check); `hasTrickRewards(rows)` (the levels' `trick_back`); a trick's words (in time, taken hold, the sender's, a
  visitor's, a ripe crop's can't be pulled), the Shop's words; every reader of a crop's ripe time through `ripeAt` (the
  field's "ready at", the next-up line, fast fertiliser's words: its half-hour rule and its skip stay in growing seconds,
  as the server's).
- **Done when**: Node: progress at random times equals the step-by-step sum; `ripeAt` its exact inverse; the words.
- **Size**: M

### T5c2.3a Update 58, the sum (**risky**: every crop's progress)
- **Change**: `supabase/updates/update-58-farm-tricks-reward.sql` (stops with a message when 57 isn't there):
  `farm_plots.trick_at`, `pulled_at` (`timestamptz[]`), `trick_by` (`uuid[]`) and `trick_pay` (`bigint[]`: the lower of
  the two levels' trick prices when it was put down), each set **by the problem's index** (null for a natural problem);
  `farm_levels.trick_back` (a sender's gold at each level: the page's "58 is here" signal); `farm_progress` (the holds)
  and `farm_ripe_at`; `farm_base` (no loss for a trick); `farm_plot_json` (`problems`: only tricks that can still be
  pulled; `tricks`: each trick's times, its sender to the owner only ("a friend" when blocked), `mine` for its sender);
  the resets with `problems` (`farm_act`'s four, `farm_start`); `farm_tester` (time moves every trick time with
  `started`; grow moves all a plot's times back by `farm_ripe_at` − now); setup.sql.
- **Done when**: the SQL test: a trick on a crop that already has 2 natural problems (its index); the holds capped at
  3G/4; the SQL sum and `farm_ripe_at` exactly `grow.js`'s at random cut points; no harvest loss for a trick; a trick from
  before 58 (no times): no hold; time +6 h on a trick in time → it holds; grow on a tricked crop → ripe; an older page's
  `problems`; 58's guard.
- **Size**: M

### T5c2.3b Update 58, the rewards
- **Change**: copies of `farm_trick` (the sender's rewards: XP a share of the crop's, gold a share of `trick_pay`; the
  times by index), `farm_act`'s tend (pulling a trick in time or late: the owner's reward; a trick past T + G is gone, a
  ripe crop's can't be pulled; a trick from before 58 pulled with no reward; each pull's XP and gold in `done`; not counted
  for the tend task), `farm_help` (the owner's reward and a log line saying so, the helper's XP, never their own),
  `farm_needs_help` and `farm_friends` (never your own: the viewer passed in); ledger "A trick's thanks", "A trick
  pulled"; the Shop's words.
- **Done when**: the SQL test: the rewards (in time, late, a helper's (the owner's too), never your own, none for a trick
  from before 58 or one gone); a level-1 sender on a top-level owner's longest crop (never makes gold); trading tricks
  loses gold.
- **Size**: M

### T5c2.4 The pretend server and the calls
- **Change**: fake.js as update 58 (`FB.farmTrickRewardsOff` before it: the old rules and words; its testers' tools as
  the SQL's); the answers' rewards through `context.js` (your XP, gold and items); steps94 pinned to before 58 (its
  helper pulling their own weed).
- **Done when**: `tsc`; steps104 checks the answers.
- **Size**: M

### T5c2.5 The window and the field
- **Change**: a trick's words on its plot (its sender, "pull it by…", taken hold, the half speed), the tool's words when
  you put one down, a pull's ("+3 XP and 140 farm gold"), a helper's pull told to the owner (the log), the Shop's; the old
  "tricks give no XP" words changed (farm.js, panels.js); the field's ready-at, short times and stages by the holds (the
  window and the 3D garden); before update 58 the old words.
- **Done when**: steps104's checks written.
- **Size**: M

### T5c2.6 steps104, the one test run, the docs, the stage review
- **Change**: `tests/pages/steps104.js` (two real friends: a trick put down (the sender's reward), pulled in time (the
  owner's), left to hold (half speed, later ripe), pulled late (the hold stops, the reward), a helper's pull; before
  update 58); the farm's pages 83 to 104 and 61, 62, 69; `npm run check`; the SQL test both ways; UI.md, PROJECT.md,
  SETUP-ONLINE.md, TESTING.md; the PRD's Result; a stage review.
- **Done when**: all pass; committed and pushed to the preview.
- **Size**: M

### T5c2.7 The product owner's try (a stop: this page on main first, then update 58; the defaults shown)
- **Done when**: tried.
- **Size**: S

### Stage 5c2's task review (24 December 2026)
A fresh reviewer (read the code each task changes): 0 Blockers, 4 Major, 7 Minor, 4 Nits, all taken in: each trick's
times, sender and price set by its problem's index (M1); fast fertiliser's rule and skip kept in growing seconds, only
its words by `ripeAt` (M2); the testers' time and grow tools by the holds (M3); the owner's gold capped by the stored
lower-level price, every level pair and a cheap bag checked (M4). Minors: `farm_friends` and `farm_needs_help` with the
viewer (m1); a trick past T + G gone, one from before 58 pulled with no reward (m2); steps94 pinned to before 58 (m3);
the old words and a helper's pull told to the owner (m4); `hasTrickRewards` from the levels' `trick_back` (m5); the
plot's `tricks` shape, `holdsOf` parsing it (m6); T5c2.3 in two (m7). Nits: each pull's reward in `done`; pulled tricks
not counted for the tend task; a ripe crop's trick can't be pulled, said.

## Stage A: the admin panel (me, a player or everyone) and big messages (the PRD's "stage A" contract)

After 5c2 (main; update 58 waiting for the product owner: 58 first, then 59). The product owner (25 December 2026): the
drawing and the ask, then the reviewed plan: "yes go ahead and keep going". Update 59. Tests once at the end.

**One rule**: only Sunrise's admins (`sunrise_admins`: the account named owner) act for others; for others only the
adding tools (give, level up, the merchant here, a big message), each one row (`sunrise_gifts`, `big_messages`) that each
person takes once, on their own next opening; nothing in the call touches another farm; every use of the panel in
`admin_log`.

### TA.1a Update 59: the admins, the record, sending gifts
- **Change**: `supabase/updates/update-59-admin-panel-messages.sql` (stops with a message when 58 isn't there; its
  header: it copies 51's `farm_get` and 58's `farm_tester`, run it again after either): `sunrise_admins` and its
  once-only mark (the account named owner, made a tester (with its `exchange` total, as 53) only inside that once-only
  step), `sunrise_is_admin()`, `sunrise_admin_who(name)` (found, display name, a farm yet; and the count of accounts for
  "about N"); `admin_log` (row-level security on, no grants; cleared after a year); `sunrise_gifts` (row-level security
  on, no grants; an index by `to_user` and `at`) and `sunrise_gifts_opened` (by gift and owner); a copy of 58's
  `farm_tester` (same inputs; `arg.target` beside `arg.to`; for others only give (money, golden beans, fertiliser,
  seeds and rare seeds, crops, goods, decorations, Build things, rare animals: never trick weeds or bugs), level up and
  the merchant here; the caps; a gift row; the request answered once; task 11 the caller's only; every call logged);
  `earned`'s source check and a copy of `earn_item` with `farm_gift` (decision 0012's list too); setup.sql.
- **Done when**: the SQL test: admins only (test1 refused for others); an older page's `arg.to`; the caps; a gift row
  per send; task 11; the log; before 59.
- **Size**: M

### TA.1b Update 59: opening gifts (**risky**: every farm's opening)
- **Change**: `sunrise_gift_open(me)` (each waiting gift in its own safe step: only the known "can't yet" refusals (no
  paddock, a full warehouse) leave it waiting, anything else logged and passed by; 30 days; an everyone gift only for
  accounts made before it; money as "A gift from Sunrise"; level up through `farm_add_xp`, the levels reached returned;
  a Build thing as `farm_gift`); a copy of the latest `farm_get` (51's) calling it after the lock, its answer's
  **`sunrise_gifts`** (never `gifts`: that's the day's gifts) and `levels`.
- **Done when**: the SQL test: one gift of every kind opened (gold, gems, acorns, an item, a decoration, a Build thing,
  a rare animal, level up, the merchant), once, by the right farms only; waiting for a paddock and for room; gone after
  30 days; level up pays every level, never down; the day's `gifts` untouched.
- **Size**: M

### TA.2 Update 59: big messages, the sent list, take back
- **Change**: `big_messages` (SELECT to `authenticated`, insert, update and delete revoked; the policy `to
  authenticated`: yours or everyone's, 7 days, made after your account for everyone's, not taken back; a unique
  request; an index by `to_user` and `at`) and `big_message_reads` (yours); added to `supabase_realtime` (the guard
  catching `duplicate_object` and `undefined_object`); `big_message_send(target, words, req)` (the target as
  `arg.target`; admins only; trimmed, not only spaces, at most 300 characters and 8 line breaks, control and direction
  characters taken out; 5 a day to everyone; logged), `big_messages_waiting()`, `big_message_read(id)` (one you can
  see); then, after both tables, `admin_sent()` (the last 20 gifts and messages, how many opened or read) and
  `admin_take_back(kind, id)`.
- **Done when**: the SQL test: read by the right people only, once each; 7 days; an everyone message not for an account
  made after it; the words' rules; 5 a day; a retry answered once; taken back (gift and message). The test's stand-ins:
  `profiles.created_at`; `ran59` at the end of `after47`; who 59 made admin noted, then O taken out of the admins and
  testers for the older checks (as after 53).
- **Size**: M

### TA.3 The pretend servers and the calls
- **Change**: `Server` calls (`sunriseIsAdmin`, `adminWho`, `adminSent`, `adminTakeBack`, `bigMessageSend`,
  `bigMessagesWaiting`, `bigMessageRead`, `listenBigMessages` on its own channel); `context.js` gives the window
  `isAdmin`, `adminWho`, `adminSent`, `adminTakeBack`, `bigMessageSend` and the tester call with a target; fake.js as
  update 59 (`FB.adminOff` before it, implied by the older farm switches: those calls missing; owner an admin; gifts
  opened at `farm_get` as `sunrise_gifts`; none waiting by default; the channel faked); fake2.js the calls too (none
  waiting); `bigmessage.js` stops quietly on any failure at its start.
- **Done when**: `tsc`; steps105 checks the answers.
- **Size**: S

### TA.4 The panel
- **Change**: `tester-window.js`: the place's word **Admin** and heading **Admin panel**; the row (three radios drawn as
  boxes, the name box after Username, the green outline and dot, the live line, the name check after typing stops,
  its answer put in the line in place (never a redraw while typing), a stale answer dropped); the choice, name and
  draft kept in the module's state through redraws, reset by farm.js's `openFarm` (beside `forgetShop`) and
  `showPanel("testing")`; for others only the adding tools, "Level up", each tool's words ("Give alex", "Give every
  player"), the line on the tools kept for your own farm; the asking (`askYesNo` with `danger`: focus on Cancel,
  exactly what happens, "about N accounts"); the big message box (count, the kind-and-calm line, Send; a message to
  yourself: "It shows when you close this window."); "What you've sent" with Take back; before 59 as now. The
  panel's styles (UI.md: 44 px, 4.5:1, 3:1 for the outline).
- **Done when**: steps105's panel checks written; the panel fits a phone (steps84, its user named owner).
- **Size**: M

### TA.5 The gift card
- **Change**: `context.js`: the opened `sunrise_gifts` taken from every `farm_get` answer (`w.open` and `w.call`, as the
  invite rewards' `thanked`), kept on `w.farm` until the window shows the card ("A gift from Sunrise: 10,000 farm
  gold." Close; several in one card); a Build thing: `hooks.earned()`; levels reached: farm.js's `levelUp`; the
  warehouse and levels redrawn.
- **Done when**: steps105's gift checks written.
- **Size**: S

### TA.6 The big window (`js/online/bigmessage.js`)
- **Change**: a `<dialog>` (showModal; heading, the words, the password line, Close; aria labelled and described; every
  close counted as read); its own channel and check (the first read, every 30 seconds while the page is visible, back
  into view; stopped after "missing"); a queue, oldest first, one id once (live and checked), "1 of 3", a taken-back
  one dropped before showing; **busy** as breaks.js counts it (`dialog[open]`, `call`, `inGameWithFriends()`), a game
  played alone (`gameNow` with the games screen showing), the tour and the tutorial (`tourNow`, `tutorialRun`,
  `#tutorialOffer`); a calm moment noticed by a short check while the queue isn't empty; started and stopped from
  chat.js's `startChat` and `stopChat` (all three sign-outs), an answer after sign-out dropped, sign-out closing it and
  emptying the queue; its styles; `hello.html`'s script and `?v=`.
- **Done when**: steps105's message checks written.
- **Size**: M

### TA.7 steps105, the one test run, the docs, the stage review
- **Change**: `tests/pages/steps105.js` (the Dashboard's farm window for the panel and gifts, World for one look) and
  `run.ps1`'s singles; the Node test (the row's and the tools' words); steps100's and the Node test's "Testing" words;
  the farm's pages 83 to 105 and 61, 62, 69, and `steps` (sign in and out), `steps26` (the tutorial card), `steps49`
  (the break), `two17` (a call) and one games test; `npm run check`; the SQL test both ways; UI.md (the big window, the
  row), PROJECT.md, SETUP-ONLINE.md (58 then 59; adding the admin by hand), TESTING.md, decision 0012; the PRD's Result;
  a stage review.
- **Done when**: all pass; committed and pushed to the preview.
- **Size**: M

### TA.8 The product owner's try (a stop: this page on main first, then update 58 if not yet, then 59; the defaults shown)
- **Done when**: tried.
- **Size**: S

### Stage A's task review (25 December 2026)
A fresh reviewer (read the code each task changes): 1 Blocker, 4 Major, 7 Minor, 8 Nits, all taken in: `sunrise_gifts`,
not `gifts` (the day's gifts) (B1); `farm_gift` as a source, every kind of gift opened in the test, only known refusals
waiting (M1); gifts kept until the window shows them, the Build list and the level-up card (M2); the SQL test's
stand-ins and O kept ordinary (M3); fake2.js and the wider test run (M4). Minors: busy and calm named in code, duplicates
and taken-back ones dropped (m1); started and stopped from chat.js (m2); where the kept state resets, the name check in
place (m3); the window's calls in context.js, the accounts' count (m4); TA.1 in two, risky, the sent list once (m5);
indexes, rights, the year's clean-up, the header note, the exchange total (m6); decision 0012 and the Node test (m7).
Nits: the allowed items; `q_steps105.html` made by run.ps1; "while the page is visible"; `askYesNo` with `danger`;
steps84's user named owner; `FB.adminOff` implied; the Dashboard's window; 58 then 59, the Me message after the window.

## Stage P: picking every plant, and guard berries (the PRD's "stage P" contract)

After stage A (the admin panel; update 59). The product owner (25 December 2026): "any plants should be able to be
picked by a friend. no exception!", guard berries ("each fruit maybe add 1 hour protection… i let you work out this new
plant price hours and productivity"), protection "stops picking only", then "make the big fruit a separate fruit, yes".
Update 60. Tests once at the end.

**One rule** (`grow.js`, the SQL, fake.js and the model): a friend may pick any ripe crop unless it is guarded or kept
from before 60 (`own_only`); the picker gets what the owner loses; a giant's harvest is its own fruit (the giant crop's
id) at its base's price; n berries on a crop set `guard = max(guard, hours since ripe) + n`, the guard ending at the
crop's ripe time + `guard` hours; the guard and `own_only` go at the crop's harvest, dig, replanting and a regrowing
plant's next crop.

### TP.1 The numbers model: every plant picked, giants' own fruit, guard berries
- **Change**: the rare, giant and precious blocks (worked out outside the plot loop) each get a picked share; "picking
  at every chance" is the full 30% on every crop not harvested the moment it ripens, the most-picking checks force 30%;
  grass for a picker with a paddock, special plants, guard berries; a giant's own fruit (its row's `sell`, the base's:
  its gold unchanged; nothing to change for tasks: none asks for pumpkins, a giant never filled Big fruit); the guard
  berry row (`fruit.guard_berry`, kind fruit, `special: guard`, level 8, a day's crop cropped 3 times, 20 a crop,
  its seed's price; the special plants' boosts apply as to any crop) and `GUARD`; a once-a-day player with 5 friends
  picking at every chance, with no bush, one and two (what picking costs, what the berries save, plots guarded a day,
  the best case on giants and precious crops); the older checks (4c rare at most 2%, 4d a bean beats an ordinary crop,
  4e a giant 3× its seed and the big bed's 60 days) kept unpicked and added at the most picking (2×, 100 days); each
  kind's share taken printed; `--sql60` (the new row) and `--json` (`tests/pages/farm-rows.json` made again; the Node
  "rows word for word" check).
- **Done when**: the model passes; the numbers printed for the Result.
- **Size**: M

### TP.2 `grow.js`: the guard, the pick rule, the words
- **Change**: `GUARD` (the model's, a Node check); `guardEnd(plot, crop)` and `guardAfter(plot, crop, n, now)` (the sum
  above); `hasPickAll(rows)` (the guard berry's row: the page's "60 is here"); guard berries in `itemOf` never produce
  (never in Sell all, their own warehouse line); a giant's own fruit's words and plural ("253 giant pumpkins"); a pick's
  words for a giant and a rare crop; the guard's words (owner growing, owner ripe on their clock, a friend's "Guarded";
  refused: picked 3 times or friends have taken all they can, too small (from the crop's fruit at its soil), kept from
  before 60); `FAST_WHY`'s `guard` ("Guard berries grow at their own pace").
- **Done when**: Node: the guard's end on growing, ripe and topped-up crops; the words.
- **Size**: M

### TP.3 The pictures: the guard berry bush (a giant's own fruit: its base's picture with the gold ring)
- **Change**: `tools/blender/models/farm_crops_6.py` (a Model Script, BLENDER.md's row): `crop_guard_berry` (a low bush,
  glossy dark leaves, silver-white berries, knee high as SIZES.md, its line there; the docstring naming blueberries and
  wishing berries as look-alikes to stay apart from) and `crop_guard_berry_bare` (between its crops); `k.collide_none()`
  as every farm crop; no LODs, as every crop; at most 3,500 triangles (`k.finish`); a material name of its own (the Node
  check); the registry; index.js's two maps; `farm_sprites.py`'s `CELLS`: `fruit.guard_berry`, `fruit.guard_berry:vine`
  (the sheet under 400 KB); a giant's own fruit keeps its base's picture with the gold ring giant goods have (a giant is
  too big for a plot's cell); `node tools/collide.mjs --report`; checked myself, close up beside the blueberries.
- **Done when**: the report and budgets pass; the bush looks of a piece with the farm.
- **Size**: M

### TP.4a Update 60, picking every plant and the guard berry's row (**risky**: every visit's pick test)
- **Change**: `supabase/updates/update-60-farm-pick-all-guard.sql` (stops with a message when 59 isn't there):
  `farm_crops_special_check` with `guard` (dropped and added again, `not valid`); the crop's row (the model's);
  `farm_plots.guard` (numeric hours) and `own_only` (added in a `do` block only when the column isn't there, setting it
  that once on every rare, precious, giant, special plant and grass crop then planted, growing or ripe: a second run
  marks nothing); copies of `farm_plot_pickable` (every crop; not guarded (`guard > 0` checked before `farm_ripe_at`),
  not own-only, not grass for a picker with no paddock), `farm_pick` (1 to 25 plots; what the owner loses: `~rare`, a
  giant's own fruit; `done[].item` named; the dog's fine by the plain `sell`, as now), `farm_plot_json` (the guard and
  its end to the owner; `pick.guarded` to a friend; `own_only`), `farm_visit_json`, `farm_sell` (guard berries passed
  by in a sale of several, refused alone), `farm_trick` (on guard berries as on an ordinary crop); setup.sql. No copy
  needed: `farm_buy`, the plant of the day, the day's gift, `farm_tester` (59's: the guard counts from ripe).
- **Done when**: the SQL test: every kind picked and what it gave (grass, a guard berry, a `~rare`, a giant's own); plot
  100 in Pick all; grass and the paddock; own-only kept till harvested, a second run marking nothing; the owner keeps
  70%; a dog on a giant; Sell all with guard berries; before 60: the older checks unchanged.
- **Size**: M

### TP.4b Update 60, the guard and the harvest
- **Change**: `farm_guard(plot, n, req)` (the owner only; the sum; refused with reasons and nothing spent); one copy of
  `farm_act`: a giant's harvest its own fruit (`got_item`), the guard and `own_only` cleared in each of its four
  `update farm_plots set …` lists (planting, the regrow, the last harvest, dig), no luck and no fast fertiliser on
  `guard`.
- **Done when**: the SQL test: guard berries bought, planted, harvested 3 times (20 each), dug before sprouting
  (its seed back); a giant's harvest its own fruit, sold at the base's price; the guard on a growing and a ripe crop,
  topped up, its end exactly `grow.js`'s; a guarded crop not picked till its end; the four resets; refused guards spend
  nothing; never lucky or fertilised.
- **Size**: M

### TP.5 The pretend server, the calls, the older tests
- **Change**: fake.js as update 60 (`FB.farmPickAllOff` before it: the old refusals (:541, :1247), giants giving their
  base (:856), 24 plots, `rowsNow()` without the guard row; implied by the older pins); `Server.farmGuard`,
  `context.js`'s `guard`; the older checks pinned to before 60 or branched on `ran60`: steps86 (:303), steps92
  (:127), steps93 (:102, :151, :169, :206), steps95 (:239), the SQL test (:1338, :1519, :1600, :1618, :1853), Node
  (:582 kept for before 60); the older tests a new level-8 crop moves (steps83's locked cards, the level-8 card, the
  crop book) put right in the one run.
- **Done when**: `tsc`; steps106 checks the answers.
- **Size**: M

### TP.6a The window: Pick everywhere, the giants' fruit
- **Change**: Pick on every kind in a friend's field and Big bed view (Pick all with plot 100; grass passed by without
  a paddock, said); `PICK_WHY`'s `guarded`, own-only and no-paddock reasons; the labels that said "only its owner picks
  it" (farm.js :302, panels.js :520, :584) after 60; a giant's harvest words and toast (farm.js :1134), the 3D tap's
  (bigbed.js :227), the Shop's "about N giant pumpkins" (panels.js :465, :488); the 3D pile after a giant harvest stays
  as it is (said at the try); before 60 the old words.
- **Done when**: steps106's pick checks written.
- **Size**: M

### TP.6b The window: the Guard tool and the berries' words
- **Change**: the **Guard** tool (shown only with berries; fast fertiliser's one-crop pattern, never dragged; in the Big
  bed view too): tap a crop, the "How many hours?" chooser (− and +, your last choice, first 4), Guard, then holding
  the berries for more crops; refusals said, nothing spent; the owner's and the friend's words; the warehouse's line
  for guard berries (what they're for); the Seeds card's words (never "sells for 0"); the dig asking says the berries on
  it go; the buy words of precious seeds ("friends may pick a little; guard berries keep them off").
- **Done when**: steps106's guard checks written.
- **Size**: M

### TP.7 steps106, the one test run, the docs, the stage review
- **Change**: `tests/pages/steps106.js` and `q_steps106.html`, `run.ps1` (a friend picks a giant (its own fruit) and a
  rare crop; the Guard tool, its chooser and holding; the words to owner and friend; a guarded crop not picked; before
  60); the farm's pages 83 to 106 and 61, 62, 69; `npm run check`; the SQL test both ways; UI.md, PROJECT.md,
  SETUP-ONLINE.md, TESTING.md; the PRD's Result; a stage review.
- **Done when**: all pass; committed and pushed to the preview.
- **Size**: M

### TP.8 The product owner's try (a stop: this page on main first, then update 60; the defaults shown)
- **Done when**: tried.
- **Size**: S

### Stage P's task review (25 December 2026)
A fresh reviewer (read the code each task changes): 1 Blocker, 6 Major, 13 Minor, 8 Nits, all taken in: `fruit.guard_berry`,
not `guard.berry` (that broke the crop, item and count name checks), `farm_sell` passing it by (B1); Pick all's 25 plots
(M1); `own_only` set once (M2); every older test listed, TP.5 an M (M3); the giants' own cells, every giant word (M4);
picking in the model's rare, giant and precious blocks (M5); TP.6 in two (M6). Minors: no `farm_tester` copy; the copies
not needed named; one `farm_act` copy, its four lists; the row in TP.4a; `--sql60`, `--json` and fake.js's rows; `own_only`
and `done[].item` in the JSON; `FAST_WHY` and the dig words; the warehouse and Seeds words; the look-alikes; the Model
Script's rules; the older tests a level-8 crop moves; kinds counted one way (a fruit's name: both count it); the
refusals' reasons. Nits: no orders to change; the plural; `pick.guarded`; the dog's plain fine; the boosts apply; TP.4a
risky; the 3D pile said at the try.

## Stage 5c3: mosquitoes, the same way (the PRD's "stages 5c2 and 5c3" contract, its second part; the 5c contract's mosquitoes)

After stage P (main; updates 59 and 60 waiting for the product owner). The product owner (25 December 2026): "merge to
main and keep going" (5c3 planned and reviewed with 5c2: "mosquitoes will work the same way"). Update 61. Tests once at
the end.

**One rule** (`grow.js`'s `ranchSettle`, the SQL's `farm_ranch_settle`, fake.js and the model): a cloud of mosquitoes put
on a friend's grown paddock animal at T, its kind's seconds a good G: **in time** till T + G/4; not waved off by then it
**holds** from T + G/4 till it's waved off or T + G: the animal eats and makes goods at **half pace** (its seconds counted
in pairs, the odd one kept in `half` (kept when a hold ends: the next hold's first pair); its kind's units eaten for each
pair); a settle that starts with the trough out (`trough_out` set) eats nothing till it's fed (the rule "once it's empty
nobody eats again till it's fed", now enforced: a hold beginning while it's out never lets another animal eat). **One
cloud an animal between its collects**, whoever sends it, and never while one is on (not waved, before T + G): "Clover has
mosquitoes already"; `clouded` cleared only for the animals whose goods a collect takes. Waving it off (the owner, in time
or late; a friend as help, never their own) gives the owner a share of the animal's own XP and worth: its kind's **XP**
(`farm_animal_kinds.xp`, the model's: its grade's XP an hour × G in hours; a chicken 4.2, a pig 43.2) and one good's sell;
TRICK's shares: XP 0.05 ×, gold min(0.1 × sell, 0.3 × the lower level's trick price); the sender 0.005 × the XP and 0.3 ×
the price; a helper a tenth of the owner's (ledger "A trick pulled for a friend"; not the help task's count). Sending and
waving settle the farm first. A mosquito priced as a weed.

### T5c3.1 The numbers model: mosquitoes that reward both
- **Change**: `MOSQUITO` (TRICK's window, speed, shares); each kind's `xp` (above) in `ANIMALS` and `animalRows`; the
  model's ranch settle with clouds (grow.js's); the mosquito players: every way of playing with 5 friends clouding at
  every chance, worst-timed (just after the owner leaves); the every-hour collector clouded at every chance; the exploits
  (two friends trading clouds, a main fed by 4 alts (a chicken's G is an hour), a sender and a helper together, a
  trickster with 20 friends) at most 1.15 × gold and level 20 and 40 at no less than 0.75 × its time; each level's
  price beside both rewards; the goods kept printed (no floor: the product owner's); `--5c3`, `--sql61` (the kinds' `xp`)
  and `--json` (`tests/pages/farm-rows.json`; the Node "kinds word for word" check).
- **Done when**: the model passes; the numbers printed for the Result.
- **Size**: M

### T5c3.2 `grow.js`: the settle with clouds, the words
- **Change**: `ranchSettle` cut at each cloud's in-time end and its hold's end; a held animal's seconds in pairs (`half`
  carried); the trough's empty second by one formula (full-pace eaters' rate × dt + held eaters' rate × their pairs in
  dt; the largest dt that fits, from tr ÷ (full + held ÷ 2), then a step of ±2), the trough out at the start: nobody
  eats; `MOSQUITO` (the model's, a Node check); `TRICK_ITEMS.mosquitoes` and `itemOf` (`trick.mosquito`); a cloud's state
  (in time, holding, gone, waved); its words on the animal's card by its kind's good word (the owner's: "Mosquitoes from
  Sam: waving them off by 4:30 pm keeps Clover eating and making milk at full pace. Waving them off gives you XP and farm
  gold."; holding: "Sam's mosquitoes are slowing Clover to half pace: wave them off to stop that (you still get XP and
  farm gold)."; a visitor's "a friend's mosquitoes"; the sender's), the Shop's words; `hasMosquitoes(rows)` (the kinds
  carry `xp`, as `hasGiantGoods` reads `acorns`). `troughLasts` and the hay ignore holds (they say a little less time
  than the grass lasts: said).
- **Done when**: Node: the settle with clouds at random cut points equals one settle's (an odd `half`; the trough
  running out before a hold and during one); the words.
- **Size**: M

### T5c3.3a Update 61, the clouds and the settle (**risky**: every ranch's settle)
- **Change**: `supabase/updates/update-61-farm-mosquitoes.sql` (stops with a message when 60 isn't there; its header:
  run it again after 49, 57 or 59): `farm_animal_kinds.xp` (the model's rows); `farm_animals.mosquito_by`,
  `mosquito_at`, `mosquito_pulled`, `mosquito_pay`, `clouded`, `half`; copies of 57's `farm_ranch_settle` (the holds at
  half pace, cut at their ends; the trough-out rule; signature unchanged), 57's `farm_collect` (`clouded` cleared for the
  animals it takes; a gone cloud's columns kept till the next cloud: its state reads "gone"), 49's `farm_swap_animal` (to the meadow: the cloud goes), 57's
  `farm_ranch_json` (each cloud's `at`, `pulled` and `until` as whole seconds like `grown_at`, `half`, `clouded`, its
  sender to the owner only, "a friend" when blocked, `mine`); setup.sql. (`farm_visit_json` needs no copy: it reads
  `farm_ranch_json`.)
- **Done when**: the SQL test: a cloud's half pace exactly grow.js's at random cut points; eating halved; the trough out
  mid-hold; one cloud between collects, never two at once; the meadow; a cloud past T + G gone; before 61.
- **Size**: L

### T5c3.3b Update 61, sending, waving, buying
- **Change**: `trick.mosquito` in `farm_items`' item check; `farm_log.kind` (mosquitoes, wave); `farm_mosquito(friend,
  animal, req)` (real friends; not blocked; a grown animal in their paddock; one between collects; none on now; from your
  bag, taken last (a refusal spends nothing); settle first under both farms' lock; the sender's reward at the lower
  level's price, ledger "A trick's thanks"; the log; its answer `me` and `reward` as `farm_trick`'s); `farm_wave(owner,
  animal, req)` (yours: the owner's reward, in time or late, ledger "A trick pulled"; a friend's: help (as `farm_help`'s
  who-can), a tenth, never their own, the log's `what = 'help'`, kind wave (Thank you as crop help), ledger "A trick
  pulled for a friend"; settle first; the answer as `farm_help`'s); a copy of 49's `farm_buy` (60's: mosquitoes in the
  Tricks part, priced as a weed, ledger "Mosquitoes"); a copy of 59's `farm_tester` (the time tool moving cloud times; the
  Me give list with mosquitoes; others' list without tricks, as now). No "needs help" mark for a clouded animal in the
  friends list (as 5c1: helping is offered on the visit).
- **Done when**: the SQL test: the rewards (in time, late, a helper's, never your own), trading clouds loses gold, the
  log and Thank you, Block; who can send (not a real friend, blocked, a young or meadow animal, one on now: each refused,
  nothing spent); a cloud sent long after the last settle; the time tool moving a held cloud.
- **Size**: M

### T5c3.4 The pretend server and the calls
- **Change**: fake.js as update 61 (`FB.farmMosquitoOff` before it, implied by the older switches; `kindsNow` without
  `xp` before it; the ranch JSON's cloud fields; collect, swap, buy, the tester's time tool, the log); `Server.farmMosquito`,
  `farmWave`; `context.js`'s `mosquito`, `wave` (their answers' `me` and `reward` taken).
- **Done when**: `tsc`; steps107 checks the answers.
- **Size**: M

### T5c3.5 The window
- **Change**: a friend's grown paddock animal's card: **Put mosquitoes** (real friends; your count, 44 px; with none "You
  have no mosquitoes"; refused words); yours: its cloud's words and **Wave them off**; a friend's clouded animal: **Wave
  them off** as help (for any friend whose farm is open); the Shop's Tricks part (mosquitoes); the log's grouped lines
  with Block and Report (an older page's words for a wave and a cloud said in the Result); the ranch view's redraw key
  with each cloud's state; the tester window's give list; before 61 the old (none).
- **Done when**: steps107's checks written; every button 44 px at a phone's 360 px.
- **Size**: M

### T5c3.6a The cloud's picture
- **Change**: a small mosquito cloud (drawn in `farm_sprites.py` itself, as the giant's pop is: a few dark specks with pale wings in a soft grey puff) as a
  new slot in the bubble atlas (`farm_sprites.py`'s bubbles, appended: the old slots kept); its picture on a clouded
  animal's card; BLENDER.md and SIZES.md.
- **Done when**: the atlas under its size; it reads as mosquitoes, close up, beside the goods' bubble.
- **Size**: S

### T5c3.6b The cloud in 3D, and waving it off there
- **Change**: `ranch.js`: the bubble mesh with 2 × n instances (an instance id mapped back to its animal: `bubbleNear`
  and the hit test), the cloud's instance over a clouded animal (from the settle each second, as `goodsNow`; calm
  motion); on your own farm a tap on a clouded animal waves them off first (the next tap collects or pets); no draw call
  more (PERFORMANCE.md).
- **Done when**: steps107's 3D check (the ranch's stats: the cloud's instance; the tap's wave).
- **Size**: M

### T5c3.7 steps107, the one test run, the docs, the stage review
- **Change**: `tests/pages/steps107.js` (two real friends: a cloud put on (the sender's reward), waved off in time (the
  owner's), left to hold (half pace said), waved off late, a helper's wave; one between collects; before 61; a phone's
  size; the 3D tap) and `run.ps1`; the farm's pages 83 to 107 and 61, 62, 69; `npm run check`; the SQL test both ways;
  UI.md, PROJECT.md, SETUP-ONLINE.md (61 after 59 and 60), TESTING.md, BLENDER.md, SIZES.md; `hello.html`'s `?v=`; the
  PRD's Result; a stage review.
- **Done when**: all pass; committed and pushed to the preview.
- **Size**: M

### T5c3.8 The product owner's try (a stop: this page on main first, then update 61 after 59 and 60; the defaults shown)
- **Done when**: tried.
- **Size**: S

### Stage 5c3's task review (25 December 2026)
A fresh reviewer (read the code each task changes): 0 Blockers, 4 Major, 12 Minor, 9 Nits, all taken in: the trough-out
rule enforced, so half pace keeps "the same at any cut point" (M1); never two clouds at once, `clouded` cleared only for
the animals collected (M2); the kinds' `xp` and the page's "61 is here" (M3); waving off by a tap in 3D, the bubbles'
instances (M4). Minors: the trough's empty second by one formula (m1); words by each kind's good (m2); `trick.mosquito` in
`TRICK_ITEMS`, `itemOf` and the tester window (m3); the ranch JSON's fields named (m4); the redraw key (m5); each copy's
source named, `farm_visit_json` not copied (m6); T5c3.3 and T5c3.6 in two (m7); the SQL test's who-can, late send and
time tool (m8); the alts and sender-and-helper exploits (m9); a phone's size and the 3D check (m10); no "needs help" mark
(m11); the answers' `me` and `reward` (m12). Nits: "× G in hours"; the helper's ledger words, not the help count; `half`
kept; `troughLasts` said; the card's picture; `?v=`, BLENDER.md, SIZES.md; the page's gating; an older page's log words;
the mosquito taken last.

## Stage 5d: grade 4's crops (the PRD's "The contract: stage 5d")

After stage 5c3 (main; updates 59 to 61 waiting for the product owner). The product owner (25 December 2026): "yes go
ahead and keep going" to the plan. Eight crops for levels 41 to 55 (rice, cotton, pineapple, avocado, eggplant,
lavender, leeks at 48, asparagus at 52), each its own model and picture, on sale by update 62, and two collections
(Warm fields: 20 gems; Market stall: a golden bean). Tests once at the end. No stop for the models' looks (checked by
me, close up, beside their look-alikes).

### T5d.1 The numbers model
- **Change**: `tools/farm-economy.mjs`: `ON_SALE` 5; leeks' level 48, asparagus' 52 (`LIST`); `cropRows` puts the
  stage 5 crops after the guard berries (sort 45 to 52: every older row's sort unchanged); `COLLECTIONS` 10 (Warm
  fields: rice, cotton, pineapple, avocado; 20 gems) and 11 (Market stall: eggplant, lavender, leeks, asparagus; 1
  golden bean); `COLLECTIONS_45` 9 (`rowsSql45`: its one row, `slice(8, 9)`); `rowsSql62` and `--sql62` (the 8 crops'
  rows and the two collections); `--json` (`tests/pages/farm-rows.json`).
- **Done when**: `--check` passes (the weekends 0.5 ×, levels' times, the exchange); the numbers printed for the
  Result.
- **Size**: S

### T5d.2 The page and the pretend server
- **Change**: `grow.js`'s `COLLECTIONS` copy (the two); a collection shown only when every crop it needs is in the
  server's rows (as the ninth before 45); `index.js`'s `MODELS` (the 8); `fake.js` reads `farm-rows.json` (grade 4 on
  sale; `FB.farmGrade4Off`: the rows before 62, for the "before" checks and the older steps that count crops).
- **Done when**: `tsc`; Node's collections check (two copies equal).
- **Size**: S

### T5d.3a The first four models (**risky**: the look)
- **Change**: `tools/blender/models/farm_crops_7.py` (`crop_kit.py`'s helpers): rice, cotton, pineapple, avocado; each
  reference's features and look-alikes first (the PRD's looks); one material and one mesh each; built
  (`make-model.ps1`); previews close up, side by side with their look-alikes (wheat; guard berries; sugar cane; the
  lantern tree) at the farm's slant and at a plot's picture size; reworked until each reads as itself.
- **Done when**: triangles (at most about 2,000), heights (the PRD's), foot at z = 0, the avocado's crown at most 0.65 m
  across, material names checked; the registry entries.
- **Size**: M (the making not counted)

### T5d.3b The other four models
- **Change**: the same for eggplant, lavender, leeks, asparagus (look-alikes: peppers; tulips and lilies; spring
  onions, garlic and onions; cress, the sprout and carrot tops); `collide.json` (`node tools/collide.mjs`: every crop
  `collide_none`); BLENDER.md's table, SIZES.md's ripe crops row.
- **Done when**: as T5d.3a; `node tools/collide.mjs --check`.
- **Size**: M

### T5d.4 The pictures
- **Change**: `tools/blender/farm_sprites.py`'s `CELLS` (the 8, on the shared mound); the sheet made again.
- **Done when**: the sheet under its tested 400 KB (else the cells' size or colours tuned, never the limit); the old
  cells looked at for banding; each new cell close up.
- **Size**: S

### T5d.5 Update 62
- **Change**: `supabase/updates/update-62-farm-crops-4.sql` (stops with a message when 61 isn't there; only adds rows:
  the 8 crops and collections 10 and 11, the model's rows word for word; safe twice); setup.sql.
- **Done when**: the SQL test (62's rows; every older row unchanged; rice in the Shop's list at 41, not 40; leeks at 48;
  the collections claimed; the run that doesn't run every update first leaves stage 5 out; 62's guard), both ways.
- **Size**: S

### T5d.6 The tests
- **Change**: Node (62's rows the model's; 45's row still its one; every crop's picture, model, registry entry and file,
  its own material, one mesh; the counts of 9 collections made 11); steps83 (the 24 costliest kinds: all 8 of grade 4,
  the many-part and tall ones; its "35 more draw calls" and triangle checks; grade 4 in the mound check; the Shop's next
  4 at level 40 showing rice); steps88 (level 41's rice in the seed card and the Shop); steps89 (the two collections in
  the Crop book; before 62 not there).
- **Done when**: written; run with the rest in T5d.7.
- **Size**: M

### T5d.7 The look in the game, the one test run, the docs, the stage review
- **Change**: all 8 ripe on the 3D field beside the other crops, the avatar by them, from above (and the phone's whole
  view: its draw calls within 150); the farm's pages 83 to 107 and steps61, 62, 69; `npm run check`; the SQL test both
  ways; PROJECT.md, SETUP-ONLINE.md (62 after 61), TESTING.md; `hello.html`'s `?v=`; the PRD's Result; a stage review.
- **Done when**: all pass; committed and pushed to the preview.
- **Size**: M

### T5d.8 The product owner's try (a stop: this page on main first, then update 62 after 59 to 61)
- **Done when**: tried.
- **Size**: S

### Stage 5d's task review (25 December 2026)
A fresh reviewer (read the code each task changes): 0 Blockers, 1 Major, 4 Minor, 3 Nits, all taken in: the SQL test's
first run compares against the rows without grade 4 till update 62's section (the week's rare seed, the plant of the
day, the merchant's and the lantern tree's seeds by the server's own rows; 62 in the "every update first" run; the
collections' count 9 or 11) (M1); `--check` runs stage 5 too (the game as it ships: grades 1 to 4) (m1); fake.js's
`liveCrops()` (the crops the server has now) wherever a list is made or a seed chosen, and `grade4Off` implied by every
older switch (m2); Node: the sorts (older unchanged, grade 4's 45 to 52), setup.sql holding 62, the hiding rule (8, 9,
11) (m3); steps89's count from the page's rows, steps83's tomato from the rows (m4). Nits: nothing pushed till the
models and pictures are in; rice refused at 40 and sold at 41 by `farm_buy`; the board.

## Stage 6a1: pet trips and the album, with two places (the PRD's "The contract: stage 6")

The product owner (25 December 2026): four answers (your own pet goes, gone from your side; made-up storybook places;
a bag packed from your farm; you send it off), then "yes go ahead and keep going" to the plan. Update 63. Tests once at
the end. No stop for the pictures' look (checked by me, close up).

### T6a1.1 The numbers model
- **Change**: `tools/farm-economy.mjs`: `TRIP` (from level 10; the lengths: 2, 10 and 20 hours with their words; a
  length's worth by level (a "once a day" bag about 3 to 5% of a day's farm); a postcard every 10 hours away (the
  first of a long trip at its middle); a place's set gems); `PLACES` (eight, their levels: two at 10, then 15, 20, 25,
  30, 40, 50; six postcards each; their names) and the postcards' rows; R5's gem travel supplies gone from
  `GEM_ITEMS`; `play()` with trips (each way of playing sends the length its visits fit: once a day "once a day",
  twice a day "overnight", every hour "a couple of hours" in the day and "overnight" at night; the snacks' gold not
  earned; the postcards found, the sets' gems); the checks: postcards a day within a band for every way of playing,
  the snacks at most 5% of a day's farm, the year's gems within its raised total, how long the album takes; `rowsSql63`,
  `--sql63`, `--json` (the rows and `TRIP` for the page).
- **Done when**: `--check` passes; the numbers printed for the Result.
- **Size**: M

### T6a1.2 `grow.js`: the trip's rules and words
- **Change**: `TRIP` (the model's: a Node check); `hasTrips(rows)` (the rows carry the places); `bagItems(items,
  crops, kinds)` (what may be packed: ordinary crops and ranch goods, plain; never lucky, rare, golden, giant,
  precious, special plants', the guard's or grass; never a crop a collection still needs); `fillBag(worth, held)` (from
  what you hold most of, by `sell`, to the worth); `tripWords(trip, nowMs)` ("Away on a trip: back about 6 pm", "back
  tomorrow about 7 am", "Home from Pebble Bay"); the card's words ("Your cat's back from Pebble Bay!"); a postcard's
  picture name (`place, n, pet`).
- **Done when**: Node: the bag's rules, the fill, the words with their day, `TRIP` the model's.
- **Size**: S

### T6a1.3a Update 63: the places, the trips, sending and coming home (**risky**: what's used up)
- **Change**: `supabase/updates/update-63-farm-trips.sql` (stops with a message when 62 isn't there): `farm_places`
  and `farm_postcards` (the model's rows, read by anyone signed in); `farm_trips` (one a farm: pet, length, worth,
  started, back_at, place, the postcards rolled with their times, home); `farm_postcards_found` (owner, card, count,
  the pet that found it, first at); `farm_home_pet(owner)` (the first island's look's pet, as update 39 finds the
  island); `farm_trip_send(length, bag, req)` (from level 10; a pet; not away; the bag's items allowed and held, its
  worth at least the length's; settle first; the place and postcards rolled (no duplicate till every open one is
  found, then spares; the rest from another place when one runs out); what's packed taken last: a refusal spends
  nothing; the ledger); `farm_trip_home(req)` (once back: its postcards found, a set's gems (ledger "A place's
  postcards"), the card's words; a second call "already home"); the mid-trip postcard (found when the farm opens after
  its time); `farm_trip_now()` (away or not, back when: for World); `farm_album()` (the places, the postcards found,
  counts, pets); the trip in `farm_json` (a copy of its newest: never the rolled place or postcards before they're
  found); setup.sql.
- **Done when**: the SQL test (below, T6a1.9).
- **Size**: L

### T6a1.3b Update 63: the testers
- **Change**: a copy of 61's `farm_tester` (its time tool moving a trip's times; a "trip home now" for testers).
- **Done when**: the SQL test's time tool check.
- **Size**: S

### T6a1.4 The pretend server and the calls
- **Change**: `fake.js` as update 63 (`FB.farmTripsOff` before it, implied by the older switches: `rowsNow` without the
  places; the home island's pet from the fake worlds' settings); `Server.farmTripSend`, `farmTripHome`, `farmTripNow`,
  `farmAlbum` (`js/online/server.js`); `context.js`'s `tripSend`, `tripHome`, `album`; the farm's answer's `trip`.
- **Done when**: `tsc`; the steps page's answers.
- **Size**: M

### T6a1.5 World: the pet away everywhere
- **Change**: a core event `trip:changed` (`core/events.js`'s catalogue); the pets feature asks the server
  (`farmTripNow`) when each map opens and on `trip:changed`, and offers `away()` (an ask); no pet out while it's away,
  back at its back time (a timer to then, checked again on the next map); Together asks `pets.away()` and sends no pet
  (its look's `pet` null) while away, joining again on a change; Your look's pet choice: "Away on a trip: back …",
  its buttons off; the garden feature emits `trip:changed` after a send or a homecoming (its `answered` hook);
  WORLD-ARCHITECTURE.md's events table.
- **Done when**: `npm run check` (the layers); steps67's pet check and Together's (two pages) see no pet while away.
- **Size**: M

### T6a1.6 The Trips place
- **Change**: `js/world/features/garden/trips-window.js` (the layer check's `FARM_WINDOW`); `farm.js`'s `PLACES`
  (Trips, its icon), hidden until the answer has `trip`; the place: your pet's picture (the album's last, or its
  kind's), no pet: a button to Your look; the three lengths (radios as boxes: UI.md's "choosing one of a few"), the bag
  filled for you (each line − and +, 44 px, its number read out), Go asked first saying what's used up; away: its
  words (no countdown); back: the card (its postcards, a set's gems), focus kept; the album (a tab: tiles as the Crop
  book's, found ones their picture, blank ones "Not found yet" with the place's name, each with words naming the place
  and your pet; a place's set said); `css/farm.css`; UI.md.
- **Done when**: the steps page's checks; every button 44 px at a phone's 360 px.
- **Size**: L

### T6a1.7a The pets in Blender
- **Change**: `tools/blender/pets_kit.py`: the cat, dog and bunny re-made from `pet-model.js`'s own shapes and colours
  (its numbers read from a small JSON written from `pet-model.js` by a Node tool, so the two never drift; a Node check),
  posable (standing, sitting, looking); a preview of each beside the game's (a test page's picture).
- **Done when**: each pet close up beside the game's: the same shapes and colours.
- **Size**: M

### T6a1.7b The first two places' postcards
- **Change**: `tools/blender/models/trip_place_1.py` and `_2.py` (the two level-10 places: scenes of our own simple
  models and the World's, Sunrise's soft painterly look), six views each, each rendered three times with each pet posed
  in it (behind what's in front; some with a snack); `tools/blender/postcards.py` (renders and saves them small:
  `assets/world/sunrise/postcards/…webp`, about 360 × 240, at most about 20 KB each; a JSON of the cards); BLENDER.md.
- **Done when**: 36 pictures within their budget; each close up: the place reads as itself, the pet belongs in it.
- **Size**: L (the making not counted)

### T6a1.8 The tests
- **Change**: Node (63's rows the model's and setup.sql's; `TRIP`; the pets' numbers; every postcard's three pictures
  and their sizes); the SQL test's 63 section (send: level, pet, away, the bag's allowed items and worth, refusals
  spend nothing; away; the mid-trip postcard; home: once, from two devices; no duplicates till all, spares counted, the
  rest from another place; a set's gems once; the time tool; an older page's answer; 63's guard); `steps108.js` (a
  phone's size: before 63 nothing; Trips: the lengths, the bag's − and +, Go asked first, the away words with their
  day, the card, the album's tiles and words); steps67 and a Together page (no pet while away); `run.ps1`.
- **Done when**: written; run with the rest in T6a1.9.
- **Size**: M

### T6a1.9 The one test run, the docs, the stage review
- **Change**: the farm's pages 83 to 108, steps61, 62, 67, 69 and Together's; `npm run check`; the SQL test both ways;
  PROJECT.md, SETUP-ONLINE.md (63 after 62), TESTING.md, UI.md, BLENDER.md, WORLD-ARCHITECTURE.md; R34's row;
  `hello.html`'s `?v=`; the PRD's Result; the board; a stage review.
- **Done when**: all pass; committed and pushed to the preview.
- **Size**: M

### T6a1.10 The product owner's try (a stop: this page on main first, then update 63 after 59 to 62)
- **Done when**: tried.
- **Size**: S

### Stage 6a1's task review (25 December 2026)
A fresh reviewer (read the code each task changes): 0 Blockers, 5 Major, 7 Minor, 2 Nits, all taken in:
- **M1**: the places, postcards and bags read on their own (`[]` before 63, as the decorations and wares), in
  `Server.farmRows` and the fake's; Trips shown by the rows (`hasTrips`).
- **M2**: a copy of 59's `farm_get` (the mid-trip postcard found when the farm opens; 51's `farm_json` is `stable`).
- **M3**: sending first brings a trip past its back time home (its card in the answer); an SQL check.
- **M4**: `trip:changed` carries `{ away, back }`; the garden emits it whenever the answer's `trip` changes (the time
  tool too); pets emits it only when its own read or timer flips; its listener uses the event's data (no server read,
  no loop); Together joins again only when `away` flips; pets keeps what it knew when a read fails, starts afresh for
  a new user, clears its timer on close.
- **M5**: `fake2.js` gets `farmTripNow` and a way to set a trip; the two-window page (`two30`) in `run.ps1`'s twos.
- Minors: world-core's event count, the event's typedef, the features table's rows for pets, together and look (m1);
  the pet kept while away through outfits and Randomize, `look:changed` checked (m2); `away()` returns its words (a
  Node check: the same as `tripWords`) (m3); Look's `open()` ask and a context hook, plain words on the Dashboard (m4);
  panels.js's `PANELS`, tester-window.js, hello.html's import map, the answers holding the whole farm (m5); a picture of
  each pet kind (`pets/<kind>.webp`), the postcards' addresses with `VERSION`, the place scenes outside `models/` (m6);
  `farm_trips` with row-level security and no read policy (checked as `authenticated`), `farm_home_pet` only cat, dog
  or bunny (m7); `ran63` in `after47`, the closing line, the delete-cascade check, steps108 in the singles and phones.
- Nits: the length rule written as the model's (the one keeping the pet away most till the visit it's back for); the
  band per day played (every third day and weekends measured, not banded); R5's "travel supplies" gone.
- Noted: `pet-model.js` loads in Node, but the shapes now live in `pet-shapes.js` (no 3D), read by both.

## Stage 6a2: the other six places (the PRD's "The contract: stage 6", 6a2)

After 6a1 (its two places, Pebble Bay and Snowcap Village, and the trips' whole way). The six others, each its level:
Bluebell Valley (15), Lantern Market (20), Mossy Bridge (25), Windmill Hill (30), Coral Cove (40), Starry Dunes (50),
each six postcards with its pet's lines, painted as 6a1's (a Blender scene a place, each view three times, once with
each pet). Update 64. Tests once at the end.

### T6a2.1 The numbers model
- **Change**: `PLACES`' six with their lines (each view's words); `TRIP_PARTS` with 6a2; `rowsSql64` and `--sql64` (the six
  places and their postcards: rows added, none changed); `--json`.
- **Done when**: `--check` passes; update 63's rows unchanged (its Node check).
- **Size**: S

### T6a2.2a The first three places' scenes
- **Change**: `tools/blender/places/bluebell_valley.py`, `lantern_market.py`, `mossy_bridge.py` (each its docstring: the six
  views and their lines, what makes each read as itself); `postcards.py`'s list; rendered (each view three times).
- **Done when**: each close up: the place reads as itself, the pet in the scene, the line matching the picture; each
  under 20 KB.
- **Size**: L (the making not counted)

### T6a2.2b The other three places' scenes
- **Change**: `windmill_hill.py`, `coral_cove.py`, `starry_dunes.py` (the night one lit by its moon and lanterns: still
  readable), as T6a2.2a.
- **Done when**: as T6a2.2a.
- **Size**: L

### T6a2.3 Update 64
- **Change**: `supabase/updates/update-64-farm-places.sql` (stops with a message when 63 isn't there; the six places and
  their postcards, the model's rows; safe twice); setup.sql.
- **Done when**: the SQL test (64's rows; a place opens at its level: a level-14 farm's trips never roll Bluebell
  Valley, a level-15 one's can; 64's guard), both ways.
- **Size**: S

### T6a2.4 The tests
- **Change**: Node (64's rows the model's and setup.sql's; every postcard's three pictures, the 48); steps108's album count
  from the rows; the SQL section; the pretend server's rows (`farm-rows.json`).
- **Done when**: written; run with the rest in T6a2.5.
- **Size**: S

### T6a2.5 The one test run, the docs, the stage review
- **Change**: the farm's pages 83 to 108 and steps61, 62, 67, 69; `npm run check`; the SQL test both ways; PROJECT.md,
  SETUP-ONLINE.md (64 after 63), TESTING.md, BLENDER.md; `hello.html`'s `?v=`; the PRD's Result; the board; a stage review.
- **Done when**: all pass; committed and pushed to the preview.
- **Size**: M

### T6a2.6 The product owner's try (a stop: main gets this page; Supabase's link runs 63, then 64, by itself: the push's
Supabase check)
- **Done when**: tried.
- **Size**: S

### Stage 6a2's task review (25 December 2026)
A fresh reviewer: 0 Blockers, 2 Major, 5 Minor, 4 Nits, all taken in: update 64's migration file
(`node tools/migrations.mjs`) written last, after the pictures, so 64 never reaches the database before them; the try's
words (main runs 63 then 64); SETUP-ONLINE's "59 to 64" (M1); the album shows a place above your level as one line
("Bluebell Valley: opens at level 15"), no blank tiles, checked in steps108 at level 12 (M2). Minors: `TRIP_PARTS` and
`rowsSql64` (6a2's places, then postcards; no bags), the lines already in (m1); 64's guard on a function of 63's
(`farm_trip_roll`), tested in a rolled-back transaction (m2); "opens at its level" already true: tested for certain with
the 63 section's player (all 12 found: at level 14 spares only, at 15 every card Bluebell Valley's); `ran64` in
`after47`; the closing line (m3); `postcard_kit.py`'s `lamp()` and `stars()` and a fill light for the evening places
(m4); a total budget for all the postcards (about 1.2 MB) and the count from the rows (m5). Nits: render only the new
places; 64 checked as 62 (no update or delete); steps108's count from the rows; TESTING's "38 to 64"; the run: steps108,
steps67 and `npm run check` (only rows and pictures change), plus the farm's pages once.

## Stage 6b1: souvenirs (the PRD's "The contract: stage 6b", 6b1)

The product owner (25 December 2026): four answers (keepsakes and one decoration; one travel crop a place; after a
place's postcards; seeds only from trips), then "yes go ahead, Swap, keep going" to the plan. Update 65. Tests once at
the end. No stop for the pictures' or models' look (checked by me, close up). No stop after 6b1's push: 6b2 follows.

**The finds' rule** (written once here; the model, the SQL roll and `fake.js` follow it word for word; **replaced by stage 6t's (update 68): a random open place, everything from it**: see "Stage 6t"). A trip's finds
are its slots: each time the hours away in all pass a 10, slot k = that count. Rolled when it's sent, in slot order:
- **The line**: finished places (all six postcards found, or rolled earlier in this trip) that still have souvenirs,
  by level, then sort.
- **Each slot**: (1) a postcard not found yet (the trip's place's first, then another open place's): it sets
  `trip_quiet` = k. Else (2) **a souvenir is due** when the line isn't empty and either the first place in line has none
  found yet (its first comes at once) or k − `trip_quiet` ≥ `TRIP.quiet` (14); it's that place's next by sort (its
  keepsakes, then its thing), and sets `trip_quiet` = k. Else (3) **a plain find**: `trip_plain` += 1; 6b1: a spare
  postcard; 6b2: a spare when `trip_plain` is a multiple of 4, else a seed packet (below). Spares and packets never set
  `trip_quiet`.
- **The trip's place** (chosen first): an open place with postcards left (the pet's choice among them, as 6a); else the
  first place in line; else (6b2) the finished place whose seeds you've had fewest of (by level on a tie); 6b1: the pet's
  choice of an open place, as now.
- **When update 65 runs** `trip_quiet` is empty: a player with places already finished gets the first place in line's
  first souvenir at their next slot, and the others in turn after it (one place at a time).
- **6b2's packets**: from the finished place whose seeds you've had fewest of (`seeds:<place>` counts), by level on a
  tie (not always the trip's place, so a newly finished place's crop comes soon); `TRIP.packet` seeds, one fixed number.

### T6b1.1 The numbers model: souvenirs and the finds' rule
- **Change**: `tools/farm-economy.mjs`: `SOUVENIRS` (32 rows: id, place, kind `keepsake` or `thing`, item (a thing's
  registry id, `garden.trip_<name>`), name, one ("a snow globe"), line, sort; settled here: a thing's id lives in
  `earned` for good); `TRIP.quiet` (14); `play()`'s trips by the finds' rule above (the line, the slots, the place);
  checks: `found + spares + souvenirs === floor(hours / 10)` (the old check widened), each place's four within about
  six weeks of its first souvenir (once a day: a new place's postcards come first), the longest wait for something new while the line isn't empty at most
  about 8 days (once a day), all 32 found within the year (once a day); printed: each place's sixth postcard to its
  first souvenir, the longest wait in all; `rowsSql65`, `--sql65` (the souvenirs' rows), `--json` (with them).
- **Done when**: `--check` passes; update 63's and 64's rows unchanged (their Node checks); the numbers printed.
- **Size**: M

### T6b1.2 `grow.js`: the souvenirs' words and pictures
- **Change**: `hasShelf(rows)` (the rows carry souvenirs: the one sign that 65 is there); `souvenirsOf(rows, place)` (by
  sort); `souvenirPicture(id)` (`souvenirs/<id>.webp`); the homecoming card's words with souvenirs ("It brought a snow
  globe." / "… and a paper lantern."); the shelf's words (found: its name and line; not found: "Not found yet: your cat
  will bring it home one day"; a thing: "On your island: Build, Outdoors, Garden"); `souvenirWhere(rows, item, level)`
  (Build's words for a locked souvenir: "Your pet brings it home from Pebble Bay", a place above your level "from level
  30", no 65 "comes with pet trips"; as `wareWhere`); `TRIP.quiet` the model's (a Node check).
- **Done when**: Node: the words, the order by sort, `souvenirWhere`'s three cases, `TRIP` the model's.
- **Size**: S

### T6b1.3a Update 65: the tables and the roll (**risky**: the roll every trip uses)
- **Change**: `supabase/updates/update-65-farm-souvenirs.sql` (stops with a message when 64 isn't there; safe twice):
  `farm_souvenirs` (the model's rows: read by anyone signed in, as `farm_postcards`); `farm_souvenirs_found` (owner,
  souvenir, pet, at: no counts; row-level security, no read policy); `farm_totals`' `what` check with `trip_quiet` and
  `trip_plain`; a copy of 63's `farm_trip_roll` by the finds' rule (the same inputs and outputs, so 63's
  `farm_trip_send` calls it unchanged; a `cards` entry is `{card, at, found}` as now (a postcard or a spare: older code
  counts it as now) or `{souvenir, at, found}`); setup.sql.
- **Done when**: the SQL test's order checks (T6b1.9).
- **Size**: M

### T6b1.3b Update 65: finding, coming home, the shelf, earning
- **Change**: copies of 63's `farm_trip_find` (souvenirs found; a thing earned with `farm_trip`; souvenir entries
  skipped when it's mail: found only at home; its answer's `cards` postcards only, `souvenirs` beside, so `farm_get`'s
  `trip_mail` (063:730) needs no copy), `farm_trip_land` (`cards` only entries with a `card`; `souvenirs` beside) and
  `farm_trip_json` (`out.found` only entries with a `card`; `out.souvenirs`); a new read `farm_shelf()` (your souvenirs
  found: id, pet, at); `earned`'s source check and a copy of `earn_item` with `farm_trip`; setup.sql; the migration copy
  (`node tools/migrations.mjs`) written last, after the pictures and models (T6b1.5, T6b1.6).
- **Done when**: the SQL test (T6b1.9).
- **Size**: M

### T6b1.4 The tester's tools still right
- **Change**: none expected: 63's time tool shifts every `cards` entry's `at` (souvenir entries too: 063:901-903) and its
  "trip" tool only moves times (063:905-909: no roll, no landing), so "home now" is that tool and then `farm_trip_home`
  (souvenirs found and earned there). A copy only if a test shows one's needed.
- **Done when**: the SQL test's time tool, and "home now" then `farm_trip_home` with a souvenir due.
- **Size**: S

### T6b1.5 The eight decorations (**risky**: the look, sizes, triangles, collision)
- **Change**: `tools/blender/models/trip_souvenirs.py` (one Model Script, as `farm_things.py`: the little lighthouse, the
  wooden sled, the wheelbarrow of bluebells, the lantern post, the mossy stone lantern, the garden windmill, the beach
  hammock, the brass telescope; each in proportion to the avatar, collision built in, its far version, at most about
  1,500 triangles, 2 to 4 materials (built: as the merchant's things)); `assets/world/sunrise/trip_*.glb`; `registry.json` (category outdoors, the
  Sunrise garden pack, `"earned": "garden"`, `from` "your pet's trips to Pebble Bay"); `collide.json`
  (`node tools/collide.mjs`); SIZES.md's row; BLENDER.md's table.
- **Done when**: `node tools/collide.mjs --report` and `npm run walkmap` clean; each seen close up in Build and in the
  game beside the avatar (SUNRISE_NATURE_ART.md's look); their costs in the asset check.
- **Size**: L (the making not counted)

### T6b1.6a and T6b1.6b The keepsakes' pictures (a: the first four places'; b: the other four's)
- **Change**: `tools/blender/souvenirs.py` (the postcard kit's light and look: each keepsake modelled small and
  rendered alone, and each decoration's picture from its model; `-- <place>` renders one place),
  `assets/world/sunrise/souvenirs/<id>.webp` (built 240 × 240, see-through round it, at most 8 KB each; about 175 KB
  for all 32: sharp at the shelf's 96 px on a 3× phone); BLENDER.md.
- **Done when**: each place's four within their budget; each close up: it reads as itself at the shelf's size.
- **Size**: M each (the making not counted)

### T6b1.7 The pretend server and the calls
- **Change**: `fake.js` as update 65 (`FB.farmShelfOff`, implied by the older switches; the finds' rule; a decoration
  earned into the fake's earned list); `Server.farmShelf` (`js/online/server.js`); `context.js`'s `shelf()`;
  `Server.farmRows`' `souvenirs` (read on its own: `[]` before 65, as the places); `tests/pages/farm-rows.json`.
- **Done when**: `tsc`; the steps page's answers.
- **Size**: M

### T6b1.8 The window and the decorations' way into Build
- **Change**: `trips-window.js`: the album's place sections with the shelf (three keepsake tiles, the decoration's
  tile, after the six postcards), read by `farm_shelf` when the album opens, shown when `hasShelf(rows)`; every open
  place's section its `data-place` (only locked ones have it now: 254), so the album can open at a place; `farm.js`'s
  homecoming card with each souvenir's picture and words, focus kept; `index.js`'s `whereToEarn`: a souvenir's item
  (found in the rows' souvenirs) before the merchant's (210 opens `shop:merchant` first): Trips' album at its place, with
  `souvenirWhere`'s words; `hooks.earned()` after an answer whose `landed.souvenirs` holds a thing (a homecoming, or a
  send that lands an overdue trip); `css/farm.css`; UI.md; decision 0012's sources line (`farm_trip`).
- **Done when**: the steps pages' checks; every tile and button 44 px at a phone's 360 px.
- **Size**: M

### T6b1.9 The tests
- **Change**: Node (65's rows the model's and setup.sql's; every souvenir's picture and size; every decoration's model,
  registry entry, `from` words and collision box; `TRIP.quiet`; garden.mjs:766's "every earned garden thing is a
  merchant's" widened to the souvenirs' items too); the SQL test's 65 section (the finds' rule: postcards first, the
  first in line's first at once, then every 14 slots, one place at a time, keepsakes before the thing, spares between;
  places finished before 65: one first souvenir on the next slot, the rest in turn; the trip's place the first in line
  once postcards are done; a souvenir due mid-trip not mailed, found at home; a thing earned once in `earned` with
  `farm_trip`; `farm_album`, `out.found`, `landed.cards`, `trip_mail.cards` postcards only; a trip rolled by 63 that lands
  under 65; the time tool, and "home now" then `farm_trip_home`; 65's guard, in a rolled-back transaction); steps108 (the
  shelf's tiles and words, the card with a souvenir, `FB.farmShelfOff`: no shelf); steps101 (its count of six locked
  things widened: 66; a decoration locked in Build with its `from` words, `whereToEarn` opening the album at its place,
  unlocked once earned); `run.ps1`.
- **Done when**: written; run with the rest in T6b1.10.
- **Size**: M

### T6b1.10 The one test run, the docs, the stage review
- **Change**: the farm's pages 83 to 108, steps61, 62, 67, 69 and 101; `npm run check`; the SQL test both ways;
  PROJECT.md, SETUP-ONLINE.md (65 after 64), TESTING.md, UI.md, BLENDER.md, SIZES.md, R34's row; `hello.html`'s `?v=`;
  the PRD's Result; the board; a stage review (one fresh reviewer, lenses 1 and 2).
- **Done when**: all pass; committed and pushed to the preview (not main: the product owner says when).
- **Size**: M

## Stage 6b2: travel crops (the PRD's "The contract: stage 6b", 6b2)

After 6b1. Update 66. Tests once at the end. The finds' rule is 6b1's (above), with its 6b2 parts.

### T6b2.1 The numbers model: travel crops, their price, seeds and spares
- **Change**: `TRAVEL` (8 crops, every column of a crop row: ids `veg.sea_kale`, `fruit.cloudberry`, `flower.bluebell`,
  `fruit.cape_gooseberry`, `veg.wasabi`, `flower.flax`, `fruit.passion_fruit`, `fruit.prickly_pear` (the prefix the
  `kind:` totals and the sell check need); name, one, kind, level (its place's), rhythm "day", grow, regrow, harvests 1,
  fruit, xp (its grade's day crop's), `sell` (a base: the price at its own level, since `farm_pick`'s guard-dog fine
  (setup.sql:16323) and a pulled trick's reward (16694) read the row's `sell`), seed 0, `special` 'travel', `for_sale`
  false, its place); **the price by level**: `travelPriceRows()` (level 1 to 100: a travel crop's one fruit's price at
  that level = k × the best day crop's plot (the highest `sell × fruit` of the day crops for sale open at that level) ÷
  the travel crop's `fruit`; k the model's, about 1.5 to 2; the same for all eight), kept as rows as `farm_trip_bags` is;
  `TRIP.packet` (one fixed number: 1 or 2) and `TRIP.spareEvery` (4); `play()` by the finds' rule (packets from the
  finished place with fewest; travel seeds planted on the next visit in place of a day crop, sold at that day's level's
  price); the collection "Travellers' garden" (a golden bean); checks: the gold with trips within 0.97 to 1.05 ×
  without, each crop's first packet within about two weeks of its place's sixth postcard (once a day), a travel plot worth
  more than the best day crop's at every level from 10, `found + spares + souvenirs + packets === floor(hours / 10)`;
  printed: the seeds a year; `rowsSql66`, `--sql66` (the 8 crops, the prices, the places' crops, the collection),
  `--json`.
- **Done when**: `--check` passes; every older row unchanged (their Node checks).
- **Size**: M

### T6b2.2 `grow.js`: the travel crops' sums and words
- **Change**: `travelPrice(rows, level)` (from the price rows); the seed card's held travel seeds ("2 sea kale seeds from
  your pet's trips"); the card's and mail's seed words ("… and a packet of sea kale seeds"); `bagItems` still refuses
  them (special); the level-up card's new seeds moved here from farm.js:1608 (`newSeedsAt`, skipping `special` 'travel',
  so a Node check tests it); `seedRank` (198) and farm.js's `lastSeed` (1016) never pick a travel seed for a quick tap.
- **Done when**: Node: the price rows the model's at every level, the words, the bag, level-up and quick-tap lists.
- **Size**: S

### T6b2.3 The eight crop models (**risky**: the look)
- **Change**: `tools/blender/models/farm_crops_8.py` (as `farm_crops_7.py`: sea kale, cloudberries, bluebells, cape
  gooseberries, wasabi, flax, passion fruit on a small frame, prickly pears; each in proportion (SIZES.md's ripe crops
  row), at most about 2,000 triangles, its own material, one mesh, its stages as the others'); the registry, `MODELS`,
  `collide.json` (`collide_none`); BLENDER.md's table.
- **Done when**: each close up beside the avatar and the other crops; the Node model checks.
- **Size**: L (the making not counted)

### T6b2.4 The second sprite sheet (**risky**: the field's drawing and taps)
- **Change**: `farm_sprites.py`: a second sheet `farm_sprites_2.png` for stage 6's crops (and 6d's after), done as the
  bubble sheet is (the JSON names its file; each cell its metres, feet and box), the first sheet unchanged cell for
  cell (its own check); its budget 300 KB; `context.js` loads the second only when a travel crop is shown; the page's
  `paint()` and the tap test's see-through-ness per sheet; an older page's coloured round (said in the PRD).
- **Done when**: Node (the first sheet's cells unchanged, the second's names and size); steps83's tap on a travel crop.
- **Size**: M

### T6b2.5a Update 66: the rows, the prices and the roll (**risky**: the roll)
- **Change**: `supabase/updates/update-66-farm-travel-crops.sql` (stops with a message when 65 isn't there; safe twice):
  `farm_crops_special_check` (setup.sql:16215) with 'travel'; the 8 crops' rows; `farm_travel_prices` (the model's rows,
  read by anyone signed in); `farm_places.crop`; the collection's row; `farm_totals`' `what` check with `seeds:<place>`;
  copies of 65's roll (packets `{seeds: crop, n, at, found}` from the finished place with fewest, every 4th plain find a
  spare `{card}`) and find and land (packets into `farm_items` as held seeds; mailed as postcards are, in the answer's
  `seeds`, so `trip_mail.seeds` comes by itself; `landed.seeds`); setup.sql.
- **Done when**: the SQL test's finds and packets (T6b2.9).
- **Size**: M

### T6b2.5b Update 66: planting, selling, tricks
- **Change**: copies of update 60's `farm_act` (its plant list (setup.sql:16640): a held seed of a `special` 'travel'
  crop, used up, as a precious seed is planted), 60's `farm_sell` (16416: a travel crop at `farm_travel_prices`' price for
  your level) and 61's `farm_trick` (17598: a travel crop can be tricked); already fine, not copied: `farm_buy` (not for
  sale), `farm_snack_worth` (special), `farm_rare_crop`, the plant of the day and gift seeds (for sale only), `farm_pick`
  (`own_only` false at planting), luck, digging; setup.sql; the migration copy written last, after the models and sheet.
- **Done when**: the SQL test (T6b2.9).
- **Size**: M

### T6b2.6 The pretend server and the calls
- **Change**: `fake.js` as update 66 (`FB.farmTravelOff`; the finds' rule's packets and spares; seeds held, planted
  (fake.js:1018's plant check), sold by level, tricked); `Server.farmRows`' `travelPrices` (on its own: `[]` before 66);
  the rows.
- **Done when**: `tsc`; the steps pages' answers.
- **Size**: S

### T6b2.7 The window: seeds, prices, the Crop book
- **Change**: the seed card and the hotbar show held travel seeds (planted as precious seeds are); the prices shown by
  your level (panels.js:128, 331, 619); the homecoming card and the mail with a seed packet (context.js:70 keeps mail
  with seeds too, not only postcards); the Crop book's groups (panels.js:1197) with travel crops and "Travellers'
  garden" (hidden till 66's rows); never in the Shop's tabs; UI.md.
- **Done when**: the steps pages' checks; a phone's size.
- **Size**: M

### T6b2.8 3D: the field draws them
- **Change**: the travel crops in the field's 3D (their models by the registry, as every crop); nothing else.
- **Done when**: steps83's draw calls and triangles with a travel crop planted.
- **Size**: S

### T6b2.9 The tests
- **Change**: Node (66's rows the model's and setup.sql's; the crops' models; the second sheet; the price rows); the SQL
  test's 66 section (packets after souvenirs, every 4th plain find a spare, 13 packets in a row then a souvenir (packets
  never set `trip_quiet`); from the finished place with fewest; 63's `farm_trip_send` after 66 brings packets; a trip
  rolled under 65 that lands under 66; packets mailed; a held seed planted once, never bought, never bagged; a weed on a
  travel crop; a friend picks one; its price at two levels and the rows at every level; the collection; an older page's
  answers (no packets in `cards`); 66's guard); steps108 (a seed packet on the card); steps89 (the seed card, the Crop
  book's collection); steps83 (a travel crop from the second sheet, tapped); `FB.farmTravelOff`; `run.ps1`.
- **Done when**: written; run with the rest in T6b2.10.
- **Size**: M

### T6b2.10 The one test run, the docs, the stage review
- **Change**: the farm's pages 83 to 108 and steps61, 62, 67, 69; `npm run check`; the SQL test both ways; PROJECT.md,
  SETUP-ONLINE.md (66 after 65), TESTING.md, UI.md, BLENDER.md, SIZES.md, R34's row; `hello.html`'s `?v=`; the PRD's
  Result; the board; a stage review.
- **Done when**: all pass; committed and pushed to the preview.
- **Size**: M

### T6b2.11 The product owner's try (a stop: "merge to main" runs 65 and 66 by Supabase's link)
- **Done when**: tried.
- **Size**: S

### Stage 6b's task review (25 December 2026)
A fresh reviewer (read the code each task changes, ran the model): 0 Blockers, 4 Major, 8 Minor, 4 Nits, all taken in:
- **M1**: the finds' rule written once (above), followed by the model, the SQL and the fake; the check "four within about
  four weeks of its first souvenir" (a once-a-day player finishes Pebble Bay and Snowcap by day 13, so five weeks from
  the sixth postcard couldn't pass for a place in line), the real gap printed; places finished before 65: one first
  souvenir, the rest in turn.
- **M2**: packets from the finished place whose seeds you've had fewest of, not the trip's place.
- **M3**: only a first-found postcard or a souvenir sets `trip_quiet`; `trip_plain` counts the plain finds (every 4th a
  spare); the packet one fixed number.
- **M4**: the search done: `farm_crops_special_check`, `farm_act`'s plant list, 60's `farm_sell`, 61's `farm_trick`,
  fake.js's plant and trick, farm.js's level-up list and `lastSeed`, `seedRank`, context.js's mail, panels.js's prices and
  Crop book groups; what's already fine listed; every column of the travel crops (the `veg.`/`fruit.`/`flower.` ids, a
  base `sell` the guard-dog fine and a trick's reward read).
- Minors: garden.mjs:766 and steps101's six widened (m1); no `farm_get` copies, land and json keep only entries with a
  card (m2); the tester's "trip" tool only moves times: "home now" is it then `farm_trip_home` (m3); the price kept as rows
  per level, as the bags are (m4); the level-up filter moved into grow.js (m5); T6b1.3, T6b2.5 and T6b1.6 split (m6); a
  trip across each update, an older page after 66 (m7); `whereToEarn` finds a souvenir by the rows first,
  `souvenirWhere`, every open place's `data-place` (m8).
- Nits: no Build pictures in the main sheet; `hasShelf(rows)` the one sign; steps89 named; the count check widened;
  R34's row in T6b2.10; the tester tools don't call the roll.

## Stage 6c1: swapping spare postcards (the PRD's "The contract: stage 6c", 6c1)

The product owner (26 December 2026): "yes go ahead and keep going" to the plan; work on main (each part pushed to main
when finished and tested: Supabase's link runs its update). Update 67. Tests once at the end. No stop after 6c1: 6c2
follows.

**The swap rules** (written once here; the SQL, the fake and the words follow them):
- **Who**: `farm_swap_ok(me, them)` (true or false, never an error, so lists and counts can use it): them not null and
  not me, friends (`are_friends`), real friends (`farm_real_friends`), not blocked either way, neither restricted, both
  farms made and open to friends. Each step raises its own words when it's false. Checked at every step and every list
  (the friends list, their spares, the offers read, the waiting count), and again under the locks.
- **A name**: `farm_friend_name(me, them)`: their name while you're still friends and nobody's blocked (the contract's
  words; a restricted friend or a closed farm is still named); otherwise "a friend" (a deleted account: `null`, "a
  friend").
- **A spare**: a postcard row with `n` ≥ 2; its spare copies `n` − 1. A card is offered while your live offers giving it
  number fewer than its spare copies.
- **An offer's state**: written `open`, `swapped`, `declined`, `lapsed` (offers turned off; or read as lapsed: open and
  made 3 days ago or more (`SWAP.days`), worked out when read, so the test moves the SQL test's own clock, never the
  tester's time tool), `gone` (written under the locks when a swap leaves its card without a spare, below). A **live**
  offer: `open`, not lapsed, and `farm_swap_ok` between the two. Taken back: the row deleted at once (no state: offer and
  take-back again and again keeps no rows).
- **One live offer from you to each friend**. After a no, the same pair (you, them, give, take) can't be offered again:
  kept in `farm_swap_nos` (the pair only; gone with either account, `on delete cascade`), never deleted by time.
- **Offers off from a friend**: `farm_swap_blocks` (owner, friend): their new offers refused (words: "Mia isn't taking
  swaps right now"), their open offers to you written `lapsed` (nothing said to them); you vanish from their Swaps list;
  they stay on yours, marked, with the switch to turn offers back on. Each offer you receive has "Turn off offers from
  Sam" too.
- **Locks**: an offer takes `farm_lock(me)` before `farm_answered` (as `farm_trip_send`: two taps at once can't both
  pass the counts). A yes, a no and a take-back lock both farms in owner order (`perform 1 from farm_farms where owner in
  (me, them) order by owner for update`, as `farm_pick`), never `farm_lock(me)` first, then the offer's row `for update`.
- **A yes**: checked again under the locks: still `open` and not lapsed, `farm_swap_ok`, the giver's `n` ≥ 2 of `give`
  and the taker's `n` ≥ 2 of `take` (else the row `gone`, the answer says which card went, nothing moves); then each
  side's `n` − 1 and + 1 on the other's (a new row: `n` 1, `pet` the giver's row's pet, `first_at` now, `given` true,
  `given_by` the giver); the row `swapped`, `answered_at` now; then, for each of the two cards on each side left with no
  spare (`n` < 2), every other open offer giving it or asking for it written `gone` (so a later find can't bring an old
  offer back to life); then `farm_place_gems` for both, request id `swap:<id>`, each side's gems kept on the row
  (`gems_from`, `gems_to`) for the words.
- **A place's gems** (`farm_place_gems(me, req)`): every place open to you (level ≤ yours) whose six are all found and
  not claimed yet (`farm_claims` 'place:<id>'): claimed, its gems paid ("A place's postcards"). Called by a find, a
  swap, a level-up (`farm_add_xp`'s copy) and `farm_get` (the tester's level tool). A set completed at a place above
  your level waits.
- **Old rows**: offers swapped, declined, lapsed or gone answered more than 7 days ago, and open ones made more than 10
  days ago (lapsed 7 days), deleted in `farm_get`, everyone's (as `farm_log`), by indexes on `answered_at` and `made`.

### T6c1.1 The numbers model: spares and swaps
- **Change**: `tools/farm-economy.mjs`: `SWAP` (days 3, keep 7); `play()` logs each spare (its day and place: a finished
  place, fewest first); `swapPair(a, ahead)` (once a day, and a friend `ahead` days further along (printed: about ten
  levels at level 10), from the once-a-day run's levels and spare log: on each day both have spares, the friend's spare of
  a card you lack (any place) for one of yours, the friend saying yes about half the time (a kind friend)); printed:
  spares a year for each way of playing, swaps in the year, new cards from them, each place's gems day with and without
  swaps; checks: each place's gems once (never more in all: 8 × 10), never before its level, the album done no later
  with swaps.
- **Done when**: `--check` passes; every older row unchanged.
- **Size**: M

### T6c1.2 `grow.js`: the swaps' words
- **Change**: `hasSwaps(data)` (`data.trip.swaps === true`: the one sign 67 is there); `SWAP` the model's (a Node
  check); `spareCopies(album)` (card → `n` − 1, only those ≥ 1); `cardName(rows, id)` ("Starry Dunes 5");
  `offerWords(rows, give, take, name)` ("Offer your Snowcap Village 3 for Mia's Starry Dunes 5?"); the offers' words
  ("Sam offers Snowcap Village 3 for your Starry Dunes 5", "You offered Mia …", "Mia swapped: Starry Dunes 5 is yours"
  with any gems, "Mia kept their cards this time", "Starry Dunes 5 already went to another friend", "Mia has this one
  already", "new for you", "new for Mia"); the album's "from Sam" / "from a friend"; the peek's words for a place above
  your level with found postcards ("Starry Dunes: opens at level 50", and its set complete: "All 6 found: its 10 gems
  come at level 50"); a level-up's set ("Starry Dunes' postcards were all found already: 10 gems!").
- **Done when**: Node: each word, `spareCopies`, `SWAP` the model's.
- **Size**: S

### T6c1.3a Update 67: the tables, the gems, the finds (**risky**: the finds' gems)
- **Change**: `supabase/updates/update-67-farm-swaps.sql` (stops with a message when 66 isn't there; safe twice):
  `farm_swaps` (id bigint identity, `from_id` and `to_id` uuid references profiles `on delete set null`, give and take
  (`farm_postcards` ids, `on delete cascade`), made, state (check: open, swapped, declined, lapsed, gone), answered_at,
  gems_from, gems_to; row-level security, no read policy; indexes on to_id, from_id, answered_at, made);
  `farm_swap_nos` (offerer, friend, give, take: primary key the four; `on delete cascade` all); `farm_swap_blocks`
  (owner, friend: `on delete cascade` both; no read policy); `farm_postcards_found.given` (boolean, default false) and
  `given_by` (uuid references profiles `on delete set null`); `farm_swap_ok`, `farm_friend_name`, `farm_place_gems`
  (each `revoke execute … from public, anon, authenticated`); a copy of 66's `farm_trip_find` (its gems by
  `farm_place_gems`: an open place's set as before; a swapped set above your level waits); a copy of `farm_add_xp`
  (after its levels, `farm_place_gems`; each reached level's entry `places` (the sets it opened, with their gems) beside,
  so an older page reads the rest as now); a copy of 63's `farm_get` (the old swap rows deleted; `farm_place_gems` after
  the mail); setup.sql.
- **Done when**: the SQL test (T6c1.6).
- **Size**: M

### T6c1.3b Update 67: the reads
- **Change**: `farm_swap_friends()` (real friends `farm_swap_ok` with you who have spares and haven't turned off offers
  from you: id, name, level, spares (a count), new_for_you (how many of theirs you don't have); and friends you've turned
  off, marked `off`, so the switch can turn them back on); `farm_swap_spares(friend)` (`farm_swap_ok` first; theirs:
  card, copies, pet (the pet that found their copy: the picture), new (you don't have it); yours: card, copies, pet, new
  (they don't have it), in_offers); `farm_swaps()` (yours made and received: live ones, and the last 7 days' answered:
  id, mine (you made it), name (`farm_friend_name`), friend id, give, take, each card's pet on its side, made, state as
  read (open turned `lapsed` past 3 days or when no longer `farm_swap_ok`), answered_at, your gems); copies of 63's
  `farm_album` (each entry `given`, and `given_by`'s `farm_friend_name`) and 66's `farm_trip_json` (`swaps`: true;
  `swaps_waiting`: live offers to you from friends you haven't turned off, a count); setup.sql.
- **Done when**: the SQL test (T6c1.6).
- **Size**: M

### T6c1.3c Update 67: the steps (**risky**: two people's farms)
- **Change**: `farm_swap_offer(friend, give, take, req)` (the rules: `farm_lock(me)` then `farm_answered`; who; your
  spare and theirs; not the same card; one live offer to them; a card in no more live offers than its copies; not a pair
  said no to; not off; nothing taken); `farm_swap_answer(id, yes, req)` (the receiver only; the locks; a yes as the
  rules; a no: still open checked, `declined`, the pair in `farm_swap_nos`); `farm_swap_back(id, req)` (the offerer
  only, still open: the row deleted, under the same locks, so a yes and a take-back can't both happen);
  `farm_swap_off(friend, off, req)`; each through `farm_pace_check` and `farm_answered`/`farm_answer`, answering
  `farm_json(me) || {…}` (as every farm step: `w.call` takes answers with `plots`); grants to `authenticated` only;
  setup.sql; the migration copy (`node tools/migrations.mjs`).
- **Done when**: the SQL test (T6c1.6).
- **Size**: M

### T6c1.4 The pretend server and the calls
- **Change**: `fake.js` as update 67 (`FB.farmSwapsOff`, implied by `farmTravelOff`; the swap rules over `FB.farms`,
  each player's album by id; old rows; offers off); `Server.farmSwapFriends`, `farmSwapSpares`, `farmSwaps`,
  `farmSwapOffer`, `farmSwapAnswer`, `farmSwapBack`, `farmSwapOff` (`js/online/server.js`); `context.js`'s calls (the
  steps through `w.call` with a request id, as `tripSend`; the reads through `server()`, as `album`).
- **Done when**: `tsc`; the steps page's answers.
- **Size**: M

### T6c1.5a The window: the Swaps tab
- **Change**: `trips-window.js`: a third tab "Swaps" (shown when `hasSwaps`; `setTripsTab` knows "swaps"): offers to
  you first (each: "Sam offers …", View: both cards' pictures (each side's pet's), then Swap or No; "Turn off offers
  from Sam"), then your offers (live: Take back; answered: their words), then your friends with spares (each a button:
  their spares with "new for you" first, then yours with "new for Mia"; choose one of each, Offer asked first
  (`askYesNo`); "Mia has this one already" beside a card they have; a friend you've turned off: marked, the switch);
  read when the tab opens (`farm_swaps`, `farm_swap_friends`), each failure said with Try again; `css/farm.css`; UI.md.
- **Done when**: the steps pages' checks; every button 44 px at a phone's 360 px; focus kept on redraws.
- **Size**: M

### T6c1.5b The window: the peek, the dot, the level-up
- **Change**: the album: a place above your level with found postcards shows them under its locked line (the peek), its
  gems' words; a card given by a friend: "from Sam" (or "from a friend") under it; `farm.js`: the Trips place's dot with
  `swaps_waiting` (as Tasks' dot: "Trips: 1 swap offer"), the dot opening Trips at Swaps; the level-up card's `places`.
- **Done when**: the steps pages' checks.
- **Size**: S

### T6c1.6 The tests
- **Change**: Node (`SWAP`, the words, `spareCopies`; 67's file: its guard, a text check that its two-person steps take
  the owner-order lock before any `farm_lock(me)`); the SQL test's 67 section (every helper taking a `uuid`
  (`farm_swap_ok`, `farm_friend_name`, `farm_place_gems`) not runnable by `authenticated` (`has_function_privilege`, as
  the older helpers' checks); the three tables unreadable straight (`set role authenticated`); an offer: who may
  (unfriended, blocked, restricted, closed, not real friends: refused, and between offer and yes: the yes refused);
  copies at offer and at yes; one live offer a pair; a card in no more live offers than its copies; two offers between
  the same two said yes one after the other (both swap: PGlite has one connection, so this shows the order, not a
  deadlock; the lock order is the Node text check's); a yes after a take-back (refused: the offer's gone); Sam and Gil
  both ask for Mia's one spare: Mia swaps with Sam, Gil's reads `gone`; your spare in your offer to Mia and asked for by
  Sam: you swap with Sam, Mia's yes refused "already went"; a gone offer stays gone after a new copy's found; a no then
  the same pair refused, another pair allowed; a lapse (the test's clock 3 days on) then a new offer; offers off:
  refused, open ones lapsed, the friend still on your list, back on again; a card from a place above your level (in the
  album, not rolled by trips, its set's gems only at that level by `farm_add_xp` (its `places`), and by `farm_get` after
  the tester's level tool); an account deleted: the other's rows kept, the name "a friend", the album "from a friend";
  old rows deleted after 7 days; the finds' gems as before for an open place; 67's guard); `tests/pages/steps110.js` (two
  pretend players: Sam offers, Mia's Trips dot, View, Swap, the album's "from Sam" and the peek; a No and "kept their
  cards"; Take back; offers off and on; `FB.farmSwapsOff`: no Swaps tab; a phone's size); `run.ps1`.
- **Done when**: written; run with the rest in T6c1.7.
- **Size**: M

### T6c1.7 The one test run, the docs, the stage review, main
- **Change**: the farm's pages 83 to 110, steps61, 62, 67, 69 and 101; `npm run check`; the SQL test both ways;
  PROJECT.md, SETUP-ONLINE.md (67 after 66), TESTING.md, UI.md, R34's row; `hello.html`'s `?v=`; the PRD's Result; the
  board; a stage review (one fresh reviewer); pushed to main; 67 checked live (its functions answer 42501, not
  PGRST202).
- **Done when**: all pass; on main; 67 live.
- **Size**: M

## Stage 6t: travel food (the PRD's "The contract: stage 6t")

The product owner (26 December 2026): "Yes, build it" to the final plan (no bag; travel berries from the merchant's
seed, one each visit, a missed one waiting; 20 a harvest; a berry for each 2 hours away; friends pick them; no starter
gift; gold back and a rare seed by chance); then, from the farm's audit, the new finds' rule and "everything at home,
listed once" (asked: one souvenir a trip; nothing by mail). Update 68. Tests once at the end. On main when tested.

**The rules** (written once here; the model, the SQL and the fake follow them):
- **Travel berries**: `fruit.travel_berry`, `special` 'trip', `for_sale` false, level 10, `sell` the grade-1 day crop's
  (a guard dog's fine and a pulled trick's gold read it; never sold), seed 0, harvests 1, grade 1's day grow and XP,
  `fruit` 20. **Its harvest: 20 less its care loss, nothing else**: `farm_base`'s copy (no soil factor for 'trip'); no
  boosts at its start (48's `farm_start` copied: a 'trip' crop takes none, as a special plant), so no honey bush extra
  and no clover luck; never lucky (the luck list at harvest with 'trip'); its `lost` from its own fruit; picked by
  friends as any crop; never sold (Sell all passes it by, alone refused); planted from a held seed; never in the Shop,
  the Rare tab, gifts, collections, the level-up card (`newSeedsAt`) or a quick tap's last seed (`seedRank`, `lastSeed`).
  No fast fertiliser multiplies fruit (`feed_fast` only skips time): nothing to change there.
- **The merchant's seed**: `farm_merchant_berry(req)`: `farm_pace_check`, `farm_lock(me)`, `farm_answered`; the paddock;
  the merchant here (or its 10 minutes' grace, as `farm_merchant_buy`); `farm_mark_day`; the visit v by the merchant's
  clock: **a waiting seed** is visit v − 1's (v − 1 ≥ 0, no claim `berry:<v − 1>`: seen or not, so a missed visit's seed
  waits), bought first; else this visit's (no claim `berry:<v>`); else "You've had this visit's seed"; claimed with
  `on conflict do nothing`; its price the day bag's worth at your level (`farm_trip_bags`, 'day'), ledger "The merchant:
  a travel berry seed"; given `seed.fruit.travel_berry`. The merchant's json (a copy of 53's `farm_merchant_json_at`):
  `berry`: {price, had (this visit's bought), waiting (last visit's still there)}, never in `stock` or `next`.
- **A trip's cost**: `farm_trip_food(len)`: hours ÷ 2 (1, 5, 10) `fruit.travel_berry`, taken at Go after every check
  (a refusal spends nothing); short: "Your pet needs 10 travel berries for that trip: you have 4."
- **The finds** (the product owner's rule; `farm_trip_roll`'s copy, the same inputs and outputs): the trip's place, any
  place open to you, at random; each slot (each 10 hours away in all, as now): while its six aren't all found (this trip's
  rolls counted) a random one of its six (`{card}`; one you have becomes a spare when found); once they are, the trip's
  first such slot its next souvenir by sort (`{souvenir}`, one a trip) while any are left; every other slot a plain find
  (`trip_plain` + 1: every 4th a spare of that place, the rest a packet of its seeds `{seeds, n}`, its `seeds:<place>`
  count kept). `trip_quiet` no longer read.
- **At home, listed once**: `farm_get`'s copy finds nothing early (no `farm_trip_find(…, mail)`, no `trip_mail`); the
  trip's finds all found at its landing (66's `farm_trip_find` unchanged, called by the landing only).
- **What a trip brings besides** (rolled at Go, kept on the trip, hidden): `farm_trips.gold` (`farm_trip_bags.worth` for
  its length at your level) and `farm_trips.rare` (a crop or null: chance hours ÷ 100 by `farm_trip_rare_roll()` (the
  test's dice, as `farm_luck_roll`), sure once 'trip_rare_hours' + this trip's hours reach 200 (then reset); the crop
  `farm_rare_crop(send day, level)`); at landing: gold paid (ledger "Your pet's trip"), `seed.<crop>~rare` given;
  `landed.gold`, `landed.rare`. A trip sent before 68: `gold` 0, `rare` null. A trip's rare seed is given even with a
  rare seed held (the merchant's "plant it first" still refuses buying one till F1 removes it: its words say so).
- **Steps**: one body for both: `farm_trip_go(len, invite_friend, req)` (a friend refused: "Trips together come soon";
  the page sends null) and 63's `farm_trip_send(len, bag, req)` copied (the bag never read, any shape) call
  `farm_trip_go_as(me, len, req)`.
- **The change's card**: at a farm's first `farm_get` after 68 the claim `trip_food_news` is taken whatever it holds;
  `trip_news` true only if it had a `farm_trips` row then (it travelled with snacks): "Trips need travel berries now, not
  snacks: the travelling merchant brings their seed." (an older page's `farm_get` takes the claim without showing it).
- **Already fine, not copied**: `farm_pick` (picks every plant), `farm_snack_worth` (no bags now; kept), `farm_rare_crop`,
  `farm_buy` (not for sale), `farm_trip_find` (66's, called at landing only), the second sprite sheet (by cell).

### T6t.1 The numbers model: travel berries, the new finds, gold and rare seeds
- **Change**: `TRIP.berryHours` (2), `TRIP.harvest` (20), `TRIP.rareEvery` (100), `TRIP.rareSure` (200); `TRAVEL_BERRY`
  (the crop's row, every column) and `--sql68`; `play()`'s trips (opts.food) with the ranch on: berries held; each merchant
  visit by the clock gives a seed if bought (a missed one waits, at most two at a visit); the seed planted (a plot for a
  day: its day crop's profit given up), 20 berries less care loss and friends' picks (`opts.pickers`); a trip sent when
  berries pay for the length that keeps it away the most (as now); **the new finds** (a random open place; a random one of
  its six till all found; one souvenir a trip after; then seeds, every 4th plain find a spare); gold back `tripWorth`;
  a rare seed (hours ÷ 100, sure at 200) and its harvest's gold; no snacks; a picker with 5 and 20 friends growing
  berries (their trips, gold, rare seeds). Checks: once a day's day trips about every other day from its first berries
  (0.4 to 0.6 of days); each way of playing's gold within 0.97 to 1.05 × the same run (ranch on) without trips; trips'
  gold at most about 3% (pickers too); rare fruit at most 2%; finds never by chance in number (a find every 10 hours);
  printed: berries a year, trips, the first trip's day, rare seeds a year, golden beans from all sources, each place's
  sixth postcard's day and its four souvenirs' days, spares a year, the longest wait for something new; the older trip
  checks rewritten for the new rule (souvenirs' pace, packets, `once.n`, snacks); 6c1's swap pair from the new logs.
- **Done when**: `--check` passes; every older row unchanged (their Node checks).
- **Size**: L

### T6t.2 `grow.js`: the travel food's sums and words
- **Change**: `hasFood(data)` (`data.trip.food === true`); `TRIP` the model's; `foodOf(len)`; `baseOf`, `lost` for a
  'trip' crop; the words (fixed strings checked: "You have 37 travel berries", "It takes 10 travel berries, and it's
  away about a day.", "Your pet needs 10 travel berries for that trip: you have 4.", "About 1 in 5 day trips brings a
  rare seed" / 1 in 10 overnight / 1 in 50 a couple of hours, before the paddock and after, the card's "+1,200 farm
  gold" and "and a rare seed!", the merchant's "A travel berry seed: one each visit" and "one waiting from last visit",
  the change's card); `newSeedsAt`, `seedRank` skip it; `TRIP.quiet` kept only for a server before 68 (the fake's).
- **Done when**: Node: each word, `baseOf` 20 on golden soil, never lucky.
- **Size**: S

### T6t.3 The travel berry bush (built: `tools/blender/models/travel_berry.py`, 1,264 triangles, checked close up)
- **Change**: the registry (`garden.crop_travel_berry`), `MODELS`, `collide.json` (`node tools/collide.mjs`); its cell in
  the second sprite sheet (`farm_sprites.py -- sheet2`; the first sheet unchanged); BLENDER.md, SIZES.md.
- **Done when**: the sheet within 300 KB; the Node model checks.
- **Size**: S

### T6t.4a Update 68: the crop, its harvest, the merchant's seed (**risky**: the harvest's sum)
- **Change**: `supabase/updates/update-68-farm-travel-food.sql` (stops with a message when 67 isn't there; safe twice):
  `farm_crops_special_check` with 'trip'; the crop's row; copies of 58's `farm_base`, 48's `farm_start` (no boosts for
  'trip'), 66's `farm_act` (planted from its held seed; never lucky; `lost` from its own fruit), 66's `farm_sell`
  (refused alone, passed by in Sell all), 66's `farm_trick` (allowed); `farm_merchant_berry`; a copy of the merchant's
  json (`berry`); setup.sql.
- **Done when**: the SQL test (T6t.8).
- **Size**: M

### T6t.4b Update 68: the trips (**risky**: every trip)
- **Change**: `farm_trips.gold`, `rare`; `farm_trip_food`, `farm_trip_rare_roll`; `farm_totals`' `what` check with
  `trip_rare_hours`; the roll by the new finds (66's `farm_trip_roll` copied); `farm_trip_go_as`, `farm_trip_go`, 63's
  `farm_trip_send` copied; 66's `farm_trip_land` copied (gold paid, the rare seed given, `landed.gold`, `landed.rare`);
  67's `farm_trip_json` copied (`food`: true; `berries`: held); 67's `farm_get` copied (no mail; the change's card);
  every new helper revoked from `authenticated`; setup.sql; the migration copy, written last.
- **Done when**: the SQL test (T6t.8).
- **Size**: M

### T6t.5 The pretend server and the calls
- **Change**: `fake.js` as update 68 (`FB.farmTripFoodOff`, implied by `farmSwapsOff`; the rules; `FB.farmRareRoll`; the
  old finds' rule and mail kept for a server before 68, its pace 14); `Server.farmTripGo`, `farmMerchantBerry`;
  `context.js` (`tripGo` once 68's there, else `tripSend` with the bag; `merchantBerry`); `tests/pages/farm-rows.json`.
- **Done when**: `tsc`; the steps pages' answers.
- **Size**: M

### T6t.6 The window: Trips without a bag, the merchant's seed, the card
- **Change**: `trips-window.js`: with `hasFood`, home: the three lengths (each its berries), "You have N travel berries",
  the chance, Go (asked first; short: waits, says why and where berries come from, before the paddock and after); no bag;
  no "come already" words (nothing by mail); before 68 the bag and mail as now; the homecoming card's gold and rare seed
  (`farm.js`'s `showTripCard`: the seed's picture); `ranch-window.js`'s merchant: the seed's line (price, Buy asked first,
  "one each visit", "one waiting from last visit", bought: "You've had this visit's seed"); `panels.js`'s warehouse: berries
  with no Sell button; `farm.js`'s seed picker and hotbar: its held seed (a map mark), never `lastSeed`; the change's card
  (once); `css/farm.css`; UI.md.
- **Done when**: the steps pages' checks; 44 px at 360 px; focus kept.
- **Size**: M

### T6t.7 3D: the bush in the field
- **Change**: the field draws it by the registry (as every crop); its picture from the second sheet.
- **Done when**: steps83's draw calls and triangles with it planted.
- **Size**: S

### T6t.8 The tests
- **Change**: Node (68's crop row the model's and setup.sql's; `foodOf`, the words as fixed strings, `baseOf` 20 on golden
  soil; the bush's model, registry, collision, sheet cell; 68's lock order and grants); the SQL test's 68 section (a trip
  refused without berries, berries taken at Go, the bag never read (an older page's send with potatoes: none taken); 20
  berries on golden soil beside a honey bush (`extra` 0, `lost` 0, `boosts` []), never lucky, fewer when poorly cared
  for; a friend's pick; Sell all passes them by, alone refused; a weed on them; the merchant's seed: one each visit, again
  refused, two devices, within the grace, a missed visit (the testers' tool from "here" and from "away") waiting and bought
  first, its price; the new finds (a trip's finds all its place's, a random one of six with a copy a spare, one souvenir a
  trip once the six are found, then seeds and every 4th a spare; a place's gems once); nothing by mail (`farm_get` finds
  nothing early; all at landing); gold at home by length (its ledger) and in a Go that lands an overdue trip; a rare seed
  by the dice, sure at 200 hours, its crop at your level, given with one held; a trip out across 68 (its old finds, no
  gold, no seed); `farm_trip_go` refusing a friend; the change's card once, only for a farm that travelled before; a
  picker without the paddock travelling on picked berries; the helpers not `authenticated`'s; 68's guard); steps108 (no
  bag: lengths with berries, short then enough, Go asked, the card with gold and a rare seed, nothing early; before 68 the
  bag and mail as before), steps98 (the merchant's seed), steps83 (the bush in 3D); `run.ps1`.
- **Done when**: written; run with the rest in T6t.9.
- **Size**: M

### T6t.9 The one test run, the docs, the stage review, main
- **Change**: the farm's pages 83 to 110, steps61, 62, 67, 69 and 101 (World pages two at a time); `npm run check`; the
  SQL test both ways; PROJECT.md, SETUP-ONLINE.md (68 after 67), TESTING.md, UI.md, BLENDER.md, SIZES.md, R34's row; the
  finds' rule (T6b1's) marked replaced; `?v=`; the PRD's Result; the board (6c2 renumbered 71, after F1 and F2); a stage
  review; pushed to main; 68 checked live.
- **Done when**: all pass; on main; 68 live.
- **Size**: M

### Stage 6t's task review (26 December 2026)
A fresh reviewer (read the code each task changes, ran the model with the ranch on): 0 Blockers, 3 Major, 7 Minor, 6
Nits, all taken in: the waiting seed by the clock, seen or not, bought first (M1); the harvest's other sums named (no
boosts, the luck list, `lost`; no fast fertiliser to change) (M2); the change's card only for a farm that travelled
before 68, its claim taken at the first opening (M3); the crop's row written out (level 10, `sell` for the fine and a
trick's gold) (m1); the picker's side (m2); the warehouse, `showTripCard`, `lastSeed`, `merchantBerry` (m3); the fake's
old pace (m4); 6c2 renumbered (m5); a trip's rare seed with one held (m6); the tests (m7); one body for both sends, the
merchant's `farm_mark_day` and question, the helpers named, "already fine, not copied" (nits). Then the product owner's
new finds' rule and "everything at home" (asked the same day), written into the rules.

## Stage F1: the farm audit's fixes, part 1 (the PRD's "The contract: stages F1 and F2")

The product owner (27 December 2026): "Yes, build F1 then F2". Update 69. Tests: only the pages each change touches,
World pages one at a time, once at the end (docs/WORKING_FAST.md); the stage review alongside.

### TF1.1 Islands always open to friends (update 69, the together feature)
- **Change**: update 69: `update worlds set visitors = 'friends' where visitors = 'nobody'`, each such owner noted in
  `world_reopened` (owner: no read policy) first; a trigger on `worlds` refusing 'nobody' in kind words ("Sunrise doesn't
  close islands any more: your friends can always visit."); `world_reopened_take()` (security definer: true once for
  you, the row deleted); `farm_open_to_friends` commented always open. Page: `features/together/index.js`: the Visitors
  window's "Who can visit" a sentence ("Your friends can visit your island. To keep someone away, unfriend or block
  them."), its builders kept; "closed to visitors" words gone (317, 348); on your own island, `Server.worldReopened()`
  once a visit: said once if true. `js/online/server.js`; fakes (`fake.js`, `fake2.js`: no 'nobody').
- **Done when**: the SQL test; steps66 (no Nobody button; a reopened island's message once).

### TF1.2 Rare seeds: unlimited at the merchant, only plantable ones given, stuck ones turned
- **Change**: a copy of 56's `farm_merchant_buy` without "You have a rare seed already"; `ranch-window.js`'s words and
  Buy without "one held at a time"/"plant it first"; `farm_rare_plantable(crop)` (once-only and not special: the planting
  rule's); `farm_tester`'s give (59's latest copy) and `sunrise_gift_send` refusing an unplantable rare seed ("Rare grape
  seeds can't be planted: give a once-only crop's"); `tester-window.js` listing only plantable ones; the update turning
  every held unplantable rare seed into that many ordinary seeds of its crop (counts written directly); a copy of
  `sunrise_gift_open` turning one in a gift opened later.
- **Done when**: the SQL test; steps98 (the merchant's rare seed with one held), steps105 (the Admin list).

### TF1.3 The golden promise by harvests, never stacked
- **Change**: a copy of 68's `farm_act`: a rare crop planted is sure golden when `rare_harvests_since` + the rare crops
  growing now + 1 ≥ 20 and no golden one is growing; grow.js's words unchanged (the Crop book already says harvests).
- **Done when**: the SQL test (19 harvests, two planted together: one golden).

### TF1.4 Sell all: crops only, asked first
- **Change**: `panels.js`' Sell all: crops only (never goods, grass, guard or travel berries), asked first ("Sell 34
  crops for 12,300 farm gold?"); goods by their own rows.
- **Done when**: steps83's Sell all check (asked, goods kept).

### TF1.5 Spare postcards sold
- **Change**: update 69: `farm_spare_sell(card, n, req)` (`farm_lock`; your copies − 1 − your live offers of it ≥ n;
  price `farm_trip_bags`' short worth at your level × n; ledger "A spare postcard"; offers to you asking for it written
  `gone` (`went`) once you've no spare left); a copy of 67's `farm_album` (each entry `offered`: your live offers giving
  it). Page: the album's tile for a spare: Sell (asked first: "Sell your spare Starry Dunes 5 for 300 farm gold? You keep
  one."), never the last copy; grow.js's words; the fake.
- **Done when**: the SQL test; steps110 (a spare sold, one in an offer kept).

### TF1.6 The guard dog's words and the Admin's gift warnings
- **Change**: `panels.js` (1113): "Friends can pick a little of your crops once they're ripe"; the Admin's player lookup
  (59's `admin_who` copy) with `paddock` and `level`; `tester-window.js` saying before a gift what can't be taken yet,
  truly ("Sam has no paddock yet: it waits till they buy one (up to 30 days)."; for everyone: how many can't yet).
- **Done when**: steps105's checks.

### TF1.7 The tests, docs, review, main
- **Change**: Node (69's file: guard, grants, no read policy); the SQL test's 69 section (each change above; 69's guard);
  the pages above, once; `npm run check`; docs (PROJECT, SETUP-ONLINE 69 after 68, TESTING, UI, R34); `?v=`; the
  Result; the board; a stage review; main; 69 checked live.
- **Done when**: all pass; on main.

## Stage F2: the farm audit's fixes, part 2 (the PRD's "The contract: stages F1 and F2")

After F1. Update 70. Tests: only the pages each change touches, World pages one at a time, once at the end; the stage
review alongside.

### TF2.1 The numbers model: animals, the bale, tricks, grapes
- **Change**: `tools/farm-economy.mjs`: each kind a step more than the one before (a day and a grass: a kind's own premium
  step on its goods' worth, its goods a day and `every` kept (so `progress` never passes `every`, and the cloud windows
  and `xp` stay put); the sheep eats 5 (4 before: its own step needs it; every ranch settled first covers the trough)),
  every rule of the ranch kept (at most about 25% of the field, the paddock's payback); the rooms' prices frozen at 50's
  (410k, 440k, 550k: no room step changes); the frozen 49 and 50 numbers kept for `--sql49`/`--sql50` (the old updates'
  checks); the bale's price the lowest that never makes gold with the best kind (giant goods'
  average and brushed goods counted), rounded up nicely; bugs: all bugs on a crop together at most 10% of its fruit, eaten
  by the time unpulled after their window (`TRICK.bugShare` 0.1); the first to clear a trick (owner or friend) gets the
  full reward: the reward lowered for everyone (`TRICK.worth`, `ownerPay`, the mosquito's) so a helper with 10 friends
  stays within 1.15 × and alts tricking each other for a main gain nothing (the checks), always under its price; grapes'
  `sell` power 0.1, taken on the fruit kept (before the honey bush's extra and luck's ×2/×3) (the honey bush still worth
  more); `--sql70` (the animals' rows, the bale, grapes' row).
- **Done when**: `--check` passes; printed: each kind a day and a grass, the bale, a helper's and a main's gold.

### TF2.2 Update 70: animals and the bale (**risky**: every ranch)
- **Change**: `supabase/updates/update-70-farm-audit-2.sql` (stops when 69 isn't there; safe twice): every ranch settled
  at the old numbers first (`farm_ranch_settle` for each farm with a paddock), then the kinds' rows; the bale's price in a
  copy of `farm_trough`; `farm_buy_animal` and the merchant's look refusing when the paddock's full ("Your paddock's full:
  let an animal go or buy more room"): the look's refusal in a copy of 69's `farm_merchant_buy`, in the look's branch
  before `farm_ware_give`, never in `farm_ware_give` itself (56's: the testers' give and gifts share it and still reach
  the meadow); `farm_let_go(animal, req)`: its goods collected first by `farm_collect`'s own loop (giant rolls, acorns,
  counts), refused when the warehouse can't take them (never lost); a look let go offered again by the merchant; its
  `farm_brushes` rows deleted (ids are max + 1, so the next animal may take its id: no brush or mark carried over); the
  favourite moves to the oldest animal left; setup.sql.
- **Done when**: the SQL test.

### TF2.3 Update 70: tricks and grapes (**risky**: every harvest)
- **Change**: `farm_tricked.eats` added `not null default false` (every live bug keeps slowing), then its default set
  true (68's `farm_trick` lists its columns, so bugs placed from 70 eat); `farm_holds` (and `farm_ripe_at`) keep weeds and
  bugs with `not eats`. The eaten share in a copy of 68's `farm_base` (what picks and the harvest both read: the owner's
  70% floor holds): for each eating bug, the seconds from `at + 0.25g` to the earliest of `pulled_at`, `at + g` and
  `farm_ripe_at` (without bugs), over 0.75g, × 10%; all bugs on a crop together at most 10%; grow.js the same sum. The
  harvest (69's `farm_act` copied, its golden rule kept): "a bug ate 2" in the answer. The first to clear a trick (owner
  or friend, never your own) the full reward: 69's `farm_act` tend, 61's `farm_wave` and 58's `farm_help` (a friend's
  pull, its tenth gone; its "never your own" kept); grapes' `sell` power (the `power` check, `farm_boosts`, paid at harvest:
  its own ledger line, never on special or travel crops); setup.sql; the migration copy.
- **Done when**: the SQL test.

### TF2.4 The pretend server, the page, the words
- **Change**: `fake.js` as update 70 (`FB.farmF2Off`); grow.js (the bug's sum and `holdsOf` without new bugs; the trick
  reward words: "Whoever clears it first gets the reward"; grapes' words; the full paddock's and Let go's words);
  `ranch-window.js`: Buy asked first, refused when full (with Buy room), Let go (asked first) in the Ranch view;
  `farm.js`: the harvest card's "a bug ate 2"; panels.js's Shop tricks words and the guard dog's tricks sentence; UI.md.
- **Done when**: `tsc`; the pages' checks.

### TF2.5 The tests, docs, review, main
- **Change**: Node (70's rows and words; 49's and 50's checks against the frozen numbers); the older SQL sections the new
  numbers change: 49's bale, 58's tricks (the tenth, the 0.1/0.3 shares, bugs slowing: before 70 only) and 61's (the
  tenth); the SQL test's 70 section (the settle then new rows; buying refused when full,
  a look too, gifts to the meadow; let go; the bale never gold; a bug eating by time, stopped when pulled, the floor; the
  first clearer rewarded, the second not, never your own; grapes' 10%; older bugs still slowing; 70's guard); the pages:
  steps96, steps97 (the ranch), steps104 (tricks), steps107 (mosquitoes), steps95 (special plants), one at a time; docs;
  `?v=`; the Result; a stage review; main; 70 live.
- **Done when**: all pass; on main.

## Stage 6c2: trips together (the PRD's "The contract: stage 6c", 6c2, and "6c2 rewritten for travel food")

After F2. **Update 71** (`supabase/updates/update-71-farm-trips-together.sql`, after 70: it stops with a message without
it). Rewritten for travel food after its plan review (27 December 2026). Tests: only the pages each change touches, World
pages one at a time, once at the end.

**The rules** (written once here):
- **Inviting** (`farm_trip_go(len, invite_friend, req)`, 68's three arguments; 68's `farm_trip_go_as(me, len, req)`
  redefined in place with an invite argument's work done by the caller, so 68's `farm_trip_send` keeps calling it): only
  overnight and once-a-day trips; the friend: `farm_swap_ok` with you, level ≥ trip level, a pet home (no trip, home, or
  past its back time). Checked before anything's spent; a friend who fails a check refuses Go ("Mia's pet is away now")
  so nothing's lost. Your trip is rolled exactly as alone (68's `farm_trip_roll`: never changed by an invite). If the
  place's level ≤ the friend's level the invite is made (`farm_trip_invites`: inviter (the key, one a trip), invitee,
  made; `on delete cascade` both; no read policy; an index on invitee), else the pet goes alone. Go's answer:
  `invite: { state: 'sent' | 'not_open', place, name }`.
- **The window**: an invite can be joined while now − the inviter's `started` ≤ 0.3 × (`back_at` − `started`), read on
  the inviter's locked trip (an overnight trip: 3 hours; a once-a-day: 6). The invites list uses the same rule.
- **Joining** (`farm_trip_join(inviter, req)`, free: no berries): both farms locked in owner order (never
  `farm_lock(me)` first), then `farm_answered(me, req)` (a repeat answers as before), then the invite and both trips
  `for update`; checked: the invite's yours, not declined, the inviter's trip out, not joined, within the window,
  `farm_swap_ok`, your level ≥ 10 and ≥ the place's level, a pet, your pet not away; your overdue trip lands first.
  Hours = floor((the inviter's `back_at` − now) in hours). Your trip: `started` now, `back_at` the inviter's, `length` the
  inviter's, the place theirs, cards by `farm_trip_roll_at(me, lvl, hours, started, place)` (68's roll with the place
  given: a random one of its six while any aren't found (a copy a spare), one souvenir a trip, then plain finds),
  `gold` = round(0.5 × the once-a-day bag's worth at your level × hours ÷ 20), `rare`: `farm_trip_rare_roll()` < 0.5 ×
  hours ÷ 100, or sure when `trip_rare_hours` + floor(hours ÷ 2) ≥ 200 (kind `farm_rare_crop(farm_day(), your level)`;
  the count reset only when a kind exists, else + floor(hours ÷ 2)); `trip_hours` + hours; `with_friend` the inviter,
  `with_pet` their pet. Theirs: `gold` = round(gold × 1.5) (written now: a joiner who deletes their account later
  doesn't take it away), `with_friend` you, `with_pet` your pet. Your other invites deleted (only yours: one owner's
  rows, so no deadlock). Answer: `joined: { place, place_name, back_at, gold }`.
- **Coming home** (68's `farm_trip_land` copied): a trip with `with_pet` set (the together sign; `with_friend` may be
  null after a deletion: "a friend") adds the together postcard: `farm_together_found` (id, owner `on delete cascade`,
  place, friend `on delete set null`, my_pet, their_pet, at; unique (owner, place, friend): one a place a friend, the
  newest kept; no read policy); `landed.together` ({place, name, pet, their_pet}); then `with_friend`, `with_pet`
  cleared and the inviter's invite deleted. `farm_trip_go` writes them null on a new trip.
- **Not this time** (`farm_trip_decline(inviter, req)`): hidden from you; nothing said to them.
- **Lists** (68's `farm_trip_json` copied): `together: true` (the sign); `invites` only ones you can join now (the
  window, not declined, still out and not joined, `farm_swap_ok`, your pet home, the place open to you): inviter id,
  name, pet, place, back_at, join_by; `out.with` {name, pet} once joined, `out.invited` {name} while waiting.
  `farm_trip_friends()` (Go's list). `farm_together()` (the album's seventh tiles).
- **Old rows**: in 68's `farm_get` copy, the reader's own old invites deleted (theirs only: no deadlock with a join).
- **Before the paddock**: players of levels 10 to 14 travel too; joining is the same.

### T6c2.1 The numbers model: trips together
- **Change**: `TRIP.joinShare` 0.3, `TRIP.inviterGold` 1.5, `TRIP.joinerGold` 0.5, `TRIP.joinerRare` 0.5; `play()`'s
  option `together`: a pair alternating every trip (one invites, the other joins, swapping), and a main with one alt
  joining every trip (the main always the inviter). Checks (6t's kept on both: trips' gold ≤ 3% of the farm, rare fruit
  ≤ 2%, a find every 10 hours counting joined hours): what travelling together adds (the inviter's extra half, the
  joiner's gold) ≤ 1.5% of the farm's gold, for the alt and for the pair (free joining keeps a pair's pets away about
  twice as much: within 6t's limits); the joined trips left out of "no trip before the paddock".
  Printed: each run's trips' gold, rare seeds and golden beans a year.
- **Done when**: `--check` passes.
- **Size**: S

### T6c2.2 `grow.js`: the trips together's words
- **Change**: `hasTogether(data)` (`data.trip.together === true`); the invite's words ("Sam's cat invites your dog on a
  trip to Pebble Bay: join by 1:30 pm, back about 7 pm"), joining's ("Free: your dog comes home with Sam's cat about 7
  pm, with about 600 farm gold and a small chance of a rare seed"), Go's with a friend ("Mia's dog can join if Pebble Bay
  is open to them"), the away words ("Your cat's at Pebble Bay with Mia's dog"), "Mia's dog joined", "Pebble Bay isn't
  open to Mia yet: your cat went on its own", the homecoming's ("… and a postcard of you both!"), the tile's ("Your cat
  and Mia's dog at Pebble Bay", "Been to Pebble Bay with Mia, Sam", "Travel with a friend's pet to find it"); the
  joiner's gold as the server's; `togetherPicture(place, a, b)` (`together/<place>_<a>_<b>.webp`, the pets in a fixed
  order); the pre-paddock trips' words mention joining.
- **Done when**: Node: each word, the gold sum, the picture's name for every pair both ways round.
- **Size**: S

### T6c2.3a and T6c2.3b The together pictures (a: the first four places'; b: the other four's) (**risky**: the look)
- **Change**: each place's scene (`tools/blender/places/<place>.py`) a `build_together(a, b)` (a view with room for two
  pets, side by side or near, in the place's look; the pets by `pets_kit.py`, the game's own shapes and colours from
  `pet-shapes.js`'s numbers, as 6a1's); `postcards.py -- together [place]` renders the 6 pairs:
  `assets/world/sunrise/together/<place>_<a>_<b>.webp` (360 × 240, at most 20 KB each); BLENDER.md.
- **Done when**: each place's six within budget; each seen close up (both pets clear, the place's look).
- **Size**: M each (the making not counted)

### T6c2.4a Update 71: the tables and the roll at a place (**risky**: the roll)
- **Change**: the update file (its guard on 70; safe twice): `farm_trip_invites`; `farm_trips.with_friend` (`on delete
  set null`), `with_pet`; `farm_together_found`; `farm_trip_roll_at` (68's roll with the place given); every helper
  revoked from `authenticated`; setup.sql.
- **Done when**: the SQL test (T6c2.7).
- **Size**: M

### T6c2.4b Update 71: going, joining, coming home
- **Change**: as the rules: 68's `farm_trip_go` and `farm_trip_go_as` copied (the invite; `with_friend`, `with_pet`
  null); `farm_trip_join`, `farm_trip_decline`, `farm_trip_friends`, `farm_together`; copies of 68's `farm_trip_land`,
  `farm_trip_json` and `farm_get`; each step answering `farm_json(me) || {…}`; setup.sql; the migration copy, written last,
  after the pictures.
- **Done when**: the SQL test (T6c2.7).
- **Size**: L

### T6c2.5 The pretend server and the calls
- **Change**: `fake.js` as update 71 (`FB.farmTogetherOff`, implied by `farmF2Off`; the rules; the roll at a place);
  `Server.farmTripJoin`, `farmTripDecline`, `farmTripFriends`, `farmTogether`; `context.js`: Go sends the friend only when
  `hasTogether` (68's `farmTripGo` there already).
- **Done when**: `tsc`; the steps page's answers.
- **Size**: M

### T6c2.6 The window: inviting, joining, the seventh tile
- **Change**: `trips-window.js`: at home, on overnight or once-a-day, "Invite a friend's pet" (a short list from
  `farm_trip_friends`, none chosen at first; read when chosen; a failure said); Go's question with the friend ("if
  Pebble Bay is open to them"); Go's answer when it didn't go; the invites waiting for you, each Join (free: the gold,
  the chance, back at, join by) and Not this time; away: with whom, "Mia's dog joined"; the album: each place's seventh
  tile after its six postcards (the newest together picture, a tap listing who with), not found: "Travel with a friend's
  pet to find it"; `farm.js`'s homecoming card with the together postcard's picture and words; `css/farm.css`; UI.md.
- **Done when**: the steps page's checks; 44 px at 360 px; focus kept.
- **Size**: L

### T6c2.7 The tests
- **Change**: Node (the words, the gold sum, every together picture: 48, each at most 20 KB, about 0.7 MB in all; the
  seventh tile never counted toward a set; 71's join's lock order, as 67's two-person steps); the SQL test's 71 section
  (every helper not `authenticated`'s; the three tables unreadable straight; Go with a friend: overnight and day only,
  real friends, the friend's pet home (refused before anything's spent), the place rolled as alone, `not_open` going
  alone; joining: inside the 30% (its edge both sides), refused after, refused while your pet's away, free (the joiner's
  berries untouched), the same place, back time and length, the hours floored; the inviter's gold 1.5 × and the joiner's
  half of their day bag's for the hours; the joiner's rare seed with the dice fixed (half the chance; half the hours
  toward 200); the joiner's finds only that place's; the together postcard for both whoever lands first, and kept after
  the joiner's account is deleted ("a friend"); two friends' together postcards at one place both kept; then a solo trip:
  no together postcard, no `out.with`; an older page's `farm_trip_send` inviting nobody; Not this time; joining clears
  the joiner's other invites; an unfriend between invite and join refused; a repeated join request answered once; the
  tester's time tool with an invite (no stale times); old invites deleted; 71's guard); `tests/pages/steps111.js` (two
  pretend players: an invite, Not this time, a second invite, Join, away together, home: the card and the seventh tile
  and its list; a phone's size; `FB.farmTogetherOff`: nothing new); `run.ps1`.
- **Done when**: written; run with the rest in T6c2.8.
- **Size**: M

### T6c2.8 The test run, the docs, the stage review, main
- **Change**: the pages these changes touch (steps108, steps110, steps111, steps67), one at a time; `npm run check`; the
  SQL test both ways; PROJECT.md, SETUP-ONLINE.md (71 after 70), TESTING.md, UI.md, BLENDER.md, R34's row; `?v=`; the
  PRD's Result; the board; a stage review; pushed to main; 71 checked live.
- **Done when**: all pass; on main; 71 live.
- **Size**: M

### Stage 6c2's plan review, rewritten for travel food (27 December 2026)
One reviewer: 0 Blockers, 6 Major, 7 Minor, 3 Nits, all taken in above: 68's bodies copied (M1); the joiner's gold, length
and stored gold (M2); whole hours (M3); the 1.5 × written at the join and `with_pet` the together sign (M4); the model's
runs that can catch a pair and an alt (M5); the old bag rules rewritten in place (M6); the join's order and place check,
Go refusing before spending, the window on the locked trip, the joiner's rare seed's kind, own invites only, 68's
`farm_trip_go_as` redefined, trips before the paddock (minors); the file's name, Join's answer, Go's question (nits).

## Stage 6d: grade 5's crops (the PRD's "The contract: stage 6d")

After 6c2. The product owner (27 December 2026): "6d: grade 5 crops". Nine crops for levels 56 to 70 (ginger, peaches,
pomegranate, figs, kiwi fruit at 61, cherries, orchids at 64, taro, mango at 69), each its own model and picture, on
sale by update 72, and two collections (Orchard: 20 gems; Sunny garden: a golden bean). Tests: only the pages each
change touches, World pages one at a time, once at the end. No stop for the models' looks (checked by me, close up,
beside their look-alikes).

### T6d.1 The numbers model
- **Change**: `tools/farm-economy.mjs`: `ON_SALE` 6; kiwi's level 61, orchids' 64, mango's 69 (`LIST`); grade 5's
  `sort` 53 to 61 (every older sort unchanged); `travelPrice`/`travelPriceRows` pinned to `TRAVEL_STAGE` (update 66's
  prices: nothing moves on the server); `COLLECTIONS` 13 (Orchard: peaches, pomegranate, figs, cherries; 20 gems) and
  14 (Sunny garden: ginger, kiwi fruit, orchids, taro, mango; 1 golden bean); `COLLECTIONS_66 = 12` for 66's printer
  (45's and 62's print the same already); `--check`'s stage list with 6; `rowsSql72` and `--sql72` (the 9 crops' rows and
  the two collections); `--json`.
- **Done when**: `--check` passes (the weekends 0.5 ×, levels' times, the exchange, gold held, the gems within 3,000 a
  year); every older `--sqlNN` prints the same; the numbers printed.
- **Size**: S

### T6d.2 The page and the pretend server
- **Change**: `grow.js`'s `COLLECTIONS` copy (the two); `index.js`'s `MODELS` (the 9); `fake.js` reads `farm-rows.json`
  (grade 5 on sale; `FB.farmGrade5Off`, implied by `farmTogetherOff`: the rows before 72, for the "before" checks and
  the older pages that count crops or collections).
- **Done when**: `tsc`; Node's collections check (two copies equal).
- **Size**: S

### T6d.3a The five trees (**risky**: the look)
- **Change**: `tools/blender/models/farm_crops_9.py` (`crop_kit.py`'s helpers): peaches, pomegranate, figs, cherries,
  mango; each reference's features and look-alikes first (the PRD's looks: each its own outline, the avocado, the
  lantern tree, the peaches and each other); crowns at most 0.65 m across; fruit on the crown's front, enlarged where a
  real one would be under 2 px; one material and one mesh each; built (`make-model.ps1`); previews close up, side by side with the avocado,
  the lantern tree and each other at the farm's slant and at a plot's picture size; reworked until each reads as itself.
- **Done when**: triangles (at most 2,000: Node's check), heights (the PRD's), foot at z = 0, each crown within 0.65 m,
  material names checked; the registry entries.
- **Size**: M (the making not counted)

### T6d.3b The other four models
- **Change**: the same for ginger (its rhizome above the mound's surface, at the front), kiwi fruit (one post and a T-bar,
  one kiwi cut in half), orchids (magenta), taro (huge arrowhead leaves on purple-black stalks) (look-alikes: sugar cane,
  corn, rice and flax; the passion fruit, beans and peas; tulips, lilies, roses, cotton and bluebells; wasabi, cabbage
  and lettuce); `collide.json` (`node tools/collide.mjs`: every crop `collide_none`);
  BLENDER.md's table, SIZES.md's ripe crops row.
- **Done when**: as T6d.3a; `node tools/collide.mjs --check`.
- **Size**: M

### T6d.4 The pictures
- **Change**: the second sheet's cells (`tools/blender/farm_sprites.py`, its second sheet's list: the 9 on the shared
  mound); `farm_sprites_2.png` made again; the page's cell map (as 6b2's).
- **Done when**: the second sheet under its tested 300 KB (18 cells); each new cell close up and the nine travel cells
  looked at again (the colours re-picked); the first sheet untouched.
- **Size**: S

### T6d.5 Update 72
- **Change**: `supabase/updates/update-72-farm-crops-5.sql` (stops with a message when 71 isn't there; only adds rows:
  the 9 crops and collections 13 and 14, the model's rows word for word; safe twice); setup.sql; the migration.
- **Done when**: the SQL test, both ways: a `ran72` flag; the ordered run's rows filter stage "6" out till 72's section
  (as stage "5" till 62's); 62's section's plant-of-the-day and rare-seed comparisons use the model's lists without grade
  5 before 72; the collection counts (12, then 14 once 72's run); 72's rows; every older row unchanged; ginger in the
  Shop's list at 56, not 55; kiwi at 61, orchids at 64, mango at 69; the collections claimed; 72's guard.
- **Size**: S

### T6d.6 The tests
- **Change**: Node (72's rows the model's; every older update's rows unchanged; the older rows' sort check with stage
  "6" left out; every crop's picture, model, registry entry and file, its own material, one mesh (grade 5's too); the
  second sheet's cells 18; `collectionsOf`'s variants with grade 5 filtered; the counts of 12 collections made 14);
  steps83 (its 22 costliest kinds by real triangles and parts: grade 5's nine among them; grade 5 in the shared-mound
  check and its count; its draw-call and triangle checks; the Shop's next 4 at level 55 showing ginger); steps88
  (level 56's ginger in the seed card and the Shop); steps89 (the two collections; before 72 not there).
- **Done when**: written; run with the rest in T6d.7.
- **Size**: M

### T6d.7 The look in the game, the test run, the docs, the stage review, main
- **Change**: all 9 ripe on the 3D field beside the other crops, the avatar by them, from above (and the phone's whole
  view: its draw calls within 150); the pages these changes touch (steps83, 88, 89, 95, 98), one at a time; `npm run
  check`; the SQL test both ways; PROJECT.md, SETUP-ONLINE.md (72 after 71), TESTING.md; `?v=`; the PRD's Result; the
  board; a stage review; pushed to main; 72 checked live.
- **Done when**: all pass; on main; 72 live.
- **Size**: M

## Stage 7a: achievements and trophies (the PRD's "The contract: stage 7a")

After 6d. The product owner (27 December 2026): "plan stage 7 achievements". 24 achievements of 3 stars, counted since
the farm began (nothing a minute crop pumps), their gems and gold, three trophies for Build, the Tasks place's
Achievements tab, update 73 (on main before 31 December: the log's first brushes). Tests: only the pages each change
touches, World pages one at a time, once at the end. No stop for the trophies' looks (checked by me, close up).

### T7a.1 The numbers model
- **Change**: `tools/farm-economy.mjs`: `ACHIEVEMENTS` (the 24: n, group, name, what, targets, opens, sort), `ACH_GEMS`
  [3, 5, 10], `ACH_GOLD` (the level's task gold × the star), `TROPHIES` (bronze 10, silver 30, gold 48, each its
  registry id); `play` counts each achievement's things (all but the friends' four; harvests only of crops of half an
  hour or more) and pays the stars' gems and gold at the next visit after they're reached; the printout (each way of
  playing: the day of each star from having its part, the trophies, the most gained by waiting to claim); checks (once
  a day: a first star within about 2 weeks of having its part, ★★ within about 4 months, bronze within 30 days,
  silver within 365; weekends: bronze within about 60; the grinder no star sooner than 0.6 × once a day's day; every
  way of playing's gems within the year's 3,000; held gold); the targets moved where the printout says (said in the
  log); `rowsSql73`, `--sql73`; `--json` (`achievements`, `trophies`).
- **Done when**: `--check` passes; every older `--sqlNN` prints the same; the numbers printed.
- **Size**: M

### T7a.2 Update 73
- **Change**: `supabase/updates/update-73-farm-achievements.sql` (stops with a message when 72 isn't there; safe twice):
  `farm_achievements` (rows the model's, word for word; read by signed-in players); `farm_ach_have(me)` (every count,
  one object: the PRD's list; the half-hour harvests by `kind:` rows joined to `farm_crops`; the plots' tiers added up;
  the merchant's things in `earned` from any source; the claims by exact keys); a copy of 63's `farm_json` adding
  `achievements` ({ have, stars }); `farm_ach_claim(n, req)` (pace, lock, answered, stars reached and unclaimed paid
  (gems and gold, a ledger line each), `farm_claims` `ach:<n>:<star>`, trophies through `earn_item` at 10, 30 and 48
  stars claimed, the answer naming any trophy given; "Nothing to claim yet" when none); `farm_totals`' check (the
  latest list, `ranch_help` and `together`); two triggers writing straight to `farm_totals` (the log's help rows: brush
  and wave +1, feed + its grass, for `who`; `farm_together_found`'s rows +1 `together` for their owner), each filled in
  once from the rows there (`on conflict do nothing`, the same run); `farm_together_found`'s unique index made again
  with ordinary nulls; `earned`'s source check and `earn_item` with `farm_achievement`; grants; setup.sql; the
  migration.
- **Done when**: the SQL test both ways (T7a.6's checks).
- **Size**: M

### T7a.3 The page's calls and the pretend server
- **Change**: `js/online/server.js`: `farmAchClaim(n, req)`; `farmRows` reads `farm_achievements` (missing before 73:
  none); `fake.js`: the rows from `farm-rows.json`, `achievements` in its farm (its own counts, the same rules: a
  radish not counted), `farmAchClaim`, the trophies as earned things; `FB.farmAchOff` (implied by `farmGrade5Off`: no
  rows, no field, the call missing).
- **Done when**: `tsc`; `node --check tests/pages/fake.js`.
- **Size**: S

### T7a.4 The Achievements tab
- **Change**: `grow.js`: `starsOf(row, have)`, `achReady(rows, data)`, `trophyWhere(rows, data, id)`; `panels.js`: the
  Tasks place's two tabs (Today as now; Achievements: the stars and trophies, the six groups' rows, Claim named for its
  row, not open yet, the words for screen readers; each tab's count); `claimable` counts achievements ready; the
  claim's words; a trophy given told to the feature's `earned()` hook; `farm.js`'s `showPanel` taking
  `tasks:achievements` (a `setTasksTab`, as Trips'); `index.js`'s `whereToEarn` for `garden.trophy_…` (your farm at
  Tasks' Achievements, its words); `css/farm.css`; UI.md.
- **Done when**: `tsc`; Node's `starsOf` checks.
- **Size**: M

### T7a.5 The trophies (**risky**: the look)
- **Change**: `tools/blender/models/farm_trophies.py` (the three: each its own outline, the PRD's looks; references
  first; collision built in); built (`make-model.ps1`); previews close up and beside the avatar; the registry's three
  entries (`"earned": "garden"`); `collide.json` (`node tools/collide.mjs`); the second sprite sheet's three cells (21:
  `farm_sprites_2_21.png`); Build's thumbnails as the merchant's things got theirs; BLENDER.md's table, SIZES.md's rows.
- **Done when**: triangles 500 to 3,000 and 2 to 4 materials each (Node's check), heights (the PRD's), foot at z = 0;
  `node tools/collide.mjs --check`; `npm run walkmap` where one's placed; the sheet under its 300 KB.
- **Size**: M (the making not counted)

### T7a.6 The tests
- **Change**: Node (73's rows the model's; `starsOf`; the stars' sum 72; every older update's rows unchanged; the
  trophies' models, registry entries, pictures; the second sheet's cells 21 (`garden.mjs`'s check said 18); the earned
  list both ways: every `"earned": "garden"` entry a ware, a souvenir thing or a trophy); the SQL test (`ran73`: each
  count moved by its act; a radish's harvest not counted, a potato's counted; a claim pays every star reached once and
  records each; a second claim "Nothing to claim yet"; the same request the same answer; the trophies at 10, 30 and 48
  through `earn_item`; the log's trigger counting the friend's brush, feed (its grass) and wave and never the owner's;
  the together trigger counting every trip together for both, past the table's one row a place and friend; the
  one-time counts and the whole update safe twice; two friends who went to the same place deleting their accounts;
  73's guard); a new page test, steps112 with `q_steps112.html` (the tabs and their counts, the rows, a claim and its
  words, the buttons' names, the dot, a row not open yet, a trophy, Build's locked trophy and its tap; `farmAchOff`: no
  tab; the phone), in `tests/run.ps1`'s list and the phone sizes; steps83, 84, 85, 89 where Tasks' tabs change what they
  click.
- **Done when**: written; run with the rest in T7a.7.
- **Size**: M

### T7a.7 The look in the game, the test run, the docs, the stage review, main
- **Change**: the three trophies placed on an island beside the avatar, looked at close up; the pages these changes
  touch (steps112, 83, 84, 85, 89), one at a time; `npm run check`; the SQL test both ways; PROJECT.md, SETUP-ONLINE.md
  (73 after 72), TESTING.md, UI.md, BLENDER.md, SIZES.md, decision 0012 (the fifth way), R5's gem sources, R34's row;
  `?v=`; the PRD's Result; the board; a stage review; pushed to main; 73 checked live (`farm_ach_claim` answers 42501
  signed out).
- **Done when**: all pass; on main; 73 live.
- **Size**: M

## Stage 7b1: decorating your field: four spots, their first styles (the PRD's "The contract: stage 7b")

After 7a. The product owner (28 December 2026): "Decorating your farm", "Fixed spots round the field", "Farm gold only".
The four spots (path, arch, post caps, border) with their first style each (gravel, a wooden arch, carved acorn caps,
marigolds), bought in any order in the Shop's Field tab (Try it first), shown in the farm window and in 3D, friends
seeing them; update 74. Tests: only the pages each change touches, World pages one at a time, once at the end. No stop
for the models' looks (checked by me, close up).

### T7b1.1 The numbers model
- **Change**: `tools/farm-economy.mjs`: `FIELD_DECOS` (the twelve: id, spot, style, name, level, days; the price from the
  days of a once-a-day player's gold at its level, rounded nicely), `FIELD_DECOS_74` (7b1's four); `play` under
  `opts.decor`: the buyer (a style once no land tier open at its level is left, a day's seeds kept); checks (each tier's
  day moves at most 7 days with it; the gold held at days 182 and 364 lower with it; once a day: every style 1 within its
  first year); the printout; `rowsSql74`, `--sql74`; `--json` (`fieldDecos`).
- **Done when**: `--check` passes; every older `--sqlNN` prints the same; the numbers printed.
- **Size**: M

### T7b1.2 The four models (**risky**: the look)
- **Change**: `tools/blender/models/farm_field_decos.py` (a Model Script: gravel pieces on the cross of paths; the
  wooden arch on the front beds' inner corner posts, 2.4 m; four acorn caps on the outer corner posts; a marigold border,
  0.25 m, just outside the frame, one piece a side; each at its spot in the field's metres; one material
  `field_deco_own`; each part named by its kind (post, path, overhead, border); `collide_none`; at most 600 triangles
  each); references first; previews close up, with the field and the avatar.
- **Done when**: Node's check by every vertex (on a post's box, flat within 0.03 m on a path, 2.1 m up over a path, or in
  the border strip); triangles, one material; `node tools/collide.mjs --check`; BLENDER.md, SIZES.md (the arch's row).
- **Size**: M (the making not counted)

### T7b1.3 The window's pieces
- **Change**: `tools/blender/farm_sprites.py`: each piece rendered alone from the field's camera with the field held out,
  cropped to its box (on a sheet of its own, `farm_field_decos_<n>.png`), its foot's place and box in the JSON
  (`field_decos`: cells, metres, feet, boxes); a check that no piece's solid pixels cover a plot's foot or its weed and
  bug points; the field picture untouched.
- **Done when**: the pieces lined up with the field (their feet over their spots' check points); the check passes.
- **Size**: S

### T7b1.4 Update 74
- **Change**: `supabase/updates/update-74-farm-field-decos.sql` (stops with a message without 73; safe twice):
  `farm_field_deco_kinds` (the model's rows), `farm_field_decos` (`on delete cascade`), `farm_farms.field_shown`,
  `farm_field_deco_buy`, `farm_field_deco_show`, a copy of 73's `farm_json` with `field_decos`, a copy of 60's
  `farm_visit_json` with the shown ones; grants; setup.sql; the migration.
- **Done when**: the SQL test both ways (T7b1.7's checks).
- **Size**: M

### T7b1.5 The page's calls and the pretend server
- **Change**: `server.js` (`farmFieldDecoBuy`, `farmFieldDecoShow`; `farmRows` reads the kinds, none before 74);
  `context.js`; `fake.js` (the rows, buys and shows, `field_decos` in the farm and the friend's view; `FB.farmFieldDecoOff`,
  implied by `farmAchOff`).
- **Done when**: `tsc`; `node --check tests/pages/fake.js`.
- **Size**: S

### T7b1.6 The Field tab, the window and 3D
- **Change**: `panels.js` (the Shop's Field tab: a card a spot, its styles, Buy asked first, Try it, the radio choice with
  None and a live line); `farm.js` (the pieces over the field by their feet, the path's under the plants, weeds, bugs
  and marks above every piece; a style being tried; a friend's field too); `index.js` (3D: the shown ones merged into
  one mesh on the field, the path's pieces at the ground's height with a polygon offset, moved and turned with it; a
  friend's island too; let go when the field goes); `css/farm.css`; UI.md.
- **Done when**: `tsc`; a look in the window and in 3D (checked by me).
- **Size**: M

### T7b1.7 The tests
- **Change**: Node (74's rows the model's; the vertex check; the models; the pieces' feet and boxes); the SQL test
  (`ran74`: a buy at its level with the gold, once, its ledger line; show, none, one you haven't got refused; a friend's
  view; a deleted account's rows gone; 74's guard; safe twice); a new page test (steps113: the Field tab, Try it, buy,
  the radio choice, None, the pieces over the field with a weed above them, a friend's view; before 74 no tab; the
  phone); steps83 (all four shown in 3D: one draw call more, within its limits).
- **Done when**: written; run with the rest in T7b1.8.
- **Size**: M

### T7b1.8 The test run, the docs, the stage review, main
- **Change**: the pages these changes touch (steps113, 83, 88 (the Shop), 95), one at a time; `npm run check`; the SQL
  test both ways; PROJECT.md, SETUP-ONLINE.md (74 after 73), TESTING.md, UI.md, BLENDER.md, SIZES.md, R34's row; `?v=`;
  the PRD's Result; the board; a stage review; pushed to main; 74 checked live.
- **Done when**: all pass; on main; 74 live.
- **Size**: M

## Stage 7c1: events: the calendar, Lunar New Year, the free side (the PRD's "The contract: stage 7c")

After 7b2. The product owner (29 December 2026): "plan events next"; a fixed calendar; Lunar New Year first; the free
side first. Update 76. Tests: only the pages each change touches, World pages one at a time, once at the end. No stop for
the models' looks (checked by me, close up).

### T7c1.1 The numbers model
- **Change**: `tools/farm-economy.mjs`: `EVENTS` (Lunar New Year: 2027-02-06 to 2027-02-20, its token, crops, steps,
  wares, the end's rate), the two event crops' rows (`special: 'event'`, priced by your grade), `play` under `opts.event`
  (each way of playing through the event, on a small farm and a big one: red lanterns earned, steps reached, the stall);
  checks (level 5's 8 plots, once a day on half the days, reach the last step; every hour at most 2.5 × once a day's red
  lanterns on the same farm; the crops' sale at least 0.9 × the best same-rhythm crop from 5 to 60; gems and beans in the
  year's totals; held gold); the weekends-only and trick-playing players printed; `rowsSql76`, `--sql76`; `--json`.
- **Done when**: `--check` passes; older printers unchanged; the numbers printed.
- **Size**: M

### T7c1.2 The models and pictures (**risky**: the look)
- **Change**: mandarins and plum blossom (`tools/blender/models/farm_crops_event.py`, as grade 5's: one material, the
  shared mound, references first), their pictures on the second sprite sheet; the red lantern border (`farm_field_decos.py`,
  the Border spot's own style, its pieces); the red lantern post for Build (`farm_things.py`'s way, collision built in);
  the event's banner (a picture made in Blender); registry, `collide.json`, BLENDER.md, SIZES.md.
- **Done when**: the Node checks (triangles, materials, vertices where nobody walks, the sheets); looked at close up.
- **Size**: M (the making not counted)

### T7c1.3 Update 76
- **Change**: `supabase/updates/update-76-farm-events.sql` (stops without 75; safe twice): the rows; `farm_events`,
  `farm_event_steps`, `farm_event_wares`; the crops (`special = 'event'`, `event`); `farm_event_on`; the totals', wallet's
  and ledger's checks; copies of the latest `farm_act` (planting while on, fast fertiliser refused, red lanterns in `done`)
  and `farm_buy` (seeds while on, by grade); the claim, the buy, the end's change (red lanterns, seeds, late harvests);
  `farm_event_json` in a copy of 74's `farm_json`; the decorations' fourth style and `event` (never sold); the testers'
  start, end and reset; `earned`'s `farm_event`; setup.sql; the migration.
- **Done when**: the SQL test both ways (T7c1.6).
- **Size**: L

### T7c1.4 The calls and the pretend server
- **Change**: `server.js`, `context.js`, `fake.js` (`FB.farmEventOff`, implied by `farmFieldDeco2Off`; the event's days
  by `FB.farmShift`); `tester-window.js` (Start it now, End it now, Reset).
- **Done when**: `tsc`; `node --check`.
- **Size**: S

### T7c1.5 The Event place
- **Change**: `farm.js` (the place while it's on, coming or waiting), `panels.js` (the event's page: dates, crops,
  lanterns, the ten steps, Claim, the stall), the end's words, `css/farm.css`, UI.md.
- **Done when**: `tsc`; looked at in the window.
- **Size**: M

### T7c1.6 The tests
- **Change**: Node (rows the model's; the models; the sheets); the SQL test (`ran76`: seeds only while it's on; a
  harvest's lanterns; a step claimed once, after the end too; the stall; the end's change once; the tester's start; 76's
  guard; safe twice); a new page test (steps114: before 76 nothing; coming; on: crops, lanterns, a step, the stall; ended:
  the change said, a step still to claim; the phone); the pages the Shop's seeds touch.
- **Done when**: written; run with the rest in T7c1.8.
- **Size**: M

### T7c1.7 The look in the game
- **Change**: the two crops on the field beside the others, the border on the field, the post in Build, close up.
- **Done when**: looked at.
- **Size**: S

### T7c1.8 The test run, the docs, the stage review, main
- **Change**: the pages touched, one at a time; `npm run check`; the SQL test both ways; the docs; `?v=`; the Result;
  the board; a stage review; main; 76 checked live.
- **Done when**: all pass; on main; 76 live.
- **Size**: M

## Stage 7c2a: the premium side: the third look, the buy, the plants, the gate, the lion, the coat (the PRD's "The contract: stage 7c2")

After 7c1 and update 77 (the Admin panel's money). The product owner (29 December 2026): "plan 7c2 the premium side";
Build things, field styles, paddock decorations, an animal look and special limited plants; five premium steps, six
things; the same set every year; the plants sell for farm gold and give red lanterns (decision 0013). Update 78. The
risky task first. Tests: only the pages each change touches, World pages one at a time, once at the end. No stop for the
models' looks (checked by me, close up).

### T7c2a.1 The third look (**risky**, first)
- **Change**: `animal_pics.py`'s pictures three looks high (each kind's own, its merchant look, a premium look; gutters
  kept), every kind's UV rects moved, all six animals rebuilt, the game's shift by a third (`ranch.js`), the window's
  pictures; new file and material names, `?v=` bumped with the models and the scripts together (an older page never
  mixes them); the New Year coat on the sheep (red and gold, a gold collar band painted: a look is a recolour, never new
  geometry).
- **Done when**: Node (every older look's colours unchanged); steps102 (the ranch's 3D) passes; looked at close up.
- **Size**: L

### T7c2a.2 The numbers model
- **Change**: `EVENT_PREMIUM` (300 gems; steps 2, 4, 6, 8, 10; six things), the two premium crops (`premium`, each its
  rhythm's free crop's numbers), `eventRun` with the premium side (each plant from the day its step's reached: the same
  red lanterns, steps and gold, a check), `rowsSql78`, `--sql78`, `--json`.
- **Done when**: `--check` passes; the numbers printed.
- **Size**: S

### T7c2a.3 The models and pictures
- **Change**: the dragon fruit tree and moon cake blossom (`farm_crops_event.py`), their cells on the second sheet; the
  red moon gate (`farm_field_decos.py`, the Arch spot's fourth style, its pieces, 2.1 m clear under it); the lion dance
  lion (`event_things.py`, collision built in); registry, `collide.json`, BLENDER.md, SIZES.md.
- **Done when**: the Node checks; looked at close up.
- **Size**: M

### T7c2a.4 Update 78
- **Change**: `farm_event_premium_steps`; event crops' `premium`; `farm_event_unlocks`; the coat's look row (`event`:
  never the merchant's); `farm_event_premium_buy` (on, level, 300 earned gems as `buy_gems`, once an event, not with all
  six, players only once every row's there); copies of `farm_event_claim` (each side its own key; what waits never fails
  the claim), `farm_event_json`, `farm_json`, `farm_buy`, the testers' tool (Reset's gems back), `farm_ach_have`
  (premium crops as their twin; event rows out of "Merchant's friend"), the merchant's picks and asks (no event rows);
  `farm_animal_look` (the coat on and off); `earn_item`'s `farm_event_premium`; the gate's row; setup.sql; the migration.
- **Done when**: the SQL test both ways.
- **Size**: L

### T7c2a.5 The calls, the pretend server
- **Change**: `server.js`, `context.js` (`eventPremiumBuy`, `animalLook`), `fake.js` (`FB.farmPremiumOff`, implied by
  `farmAdminMoneyOff`, itself by `farmEventOff`).
- **Done when**: `tsc`; `node --check`.
- **Size**: S

### T7c2a.6 The Event place's premium side, the coat in the ranch
- **Change**: `event-window.js` (each step's premium reward, Get the premium side asked first with what's new, short of
  gems, "Yours already", "Ready once you have…", the unlocked plants with the crops), `ranch-window.js` (a sheep's coat:
  On, Off), css, UI.md.
- **Done when**: `tsc`; looked at in the window.
- **Size**: M

### T7c2a.7 The tests
- **Change**: Node (rows, models, sheets, looks); the SQL test (`ran78`, the cases the PRD lists); steps115 (before 78
  none; bought, asked first; steps reached before; premium after the free side's claimed; the plant unlocked, its seeds;
  the coat put on; no paddock: the claim still works; all six had: not offered; short of gems; the phone); steps114,
  steps113, steps102.
- **Done when**: written; run with the rest in T7c2a.8.
- **Size**: M

### T7c2a.8 The test run, the docs, the stage review, main
- **Change**: the pages touched, one at a time; `npm run check`; the SQL test both ways; the docs (decision 0013
  accepted, 0012 amended); `?v=`; the Result; the board; a stage review; main; 78 checked live.
- **Done when**: all pass; on main; 78 live.
- **Size**: M

## Stage 7c2b: the premium side: the paddock's lanterns

After 7c2a. Update 79: the buy opens to players with it (before 6 February 2027).

### T7c2b.1 The lanterns and update 79
- **Change**: red paper lanterns on the shelter (a paddock decoration: its model, its window picture; `event`, never
  the merchant's); the model's rows; update 79 (step 8's premium row; the decoration's row; the claim gives it, waiting
  for the paddock); registry; fake.js (`FB.farmPremium2Off`).
- **Done when**: the Node checks; the SQL test both ways; looked at close up.
- **Size**: M

### T7c2b.2 The tests, the docs, the stage review, main
- **Change**: steps116 (the lanterns claimed, waiting without the paddock, in the paddock); steps102, steps115; the docs;
  the Result; a stage review; at the end of 7c the full set of reviews (REVIEWS.md); main; 79 live.
- **Done when**: all pass; on main; 79 live.
- **Size**: M

## Stage 7d: grade 6's crops (the PRD's "The contract: stages 7d and 7e")

After 7c2b. The product owner (29 December 2026): "plan grades 6 and 7 crops"; papaya for dragon fruit, olives for
truffle. Update 80. Tests: only the pages each change touches, World pages one at a time, once at the end. No stop for the
models' looks (checked by me, close up). 7e is the same for grade 7 (update 81, `farm_crops_11.py`, `ON_SALE` 8).

### T7d.1 The numbers model
- **Change**: `tools/farm-economy.mjs`: papaya for dragon fruit, olives for truffle, cocoa at 91; the rows' stages `7d`
  and `7e`; `ON_SALE` 7; the event crops' prices for levels 71 to 100 (the check to 100); the two collections
  (`COLLECTIONS_80`); `rowsSql80`, `--sql80`; `--json`; `grow.js`'s collections.
- **Done when**: `--check` passes; older printers unchanged.
- **Size**: S

### T7d.2 The models and pictures (**risky**: the look)
- **Change**: `farm_crops_10.py`: the nine, each its reference and look-alikes first; their cells on the second sheet;
  registry, `collide.json`, index.js `MODELS`, BLENDER.md, SIZES.md.
- **Done when**: the Node checks; looked at close up beside their look-alikes and on the field.
- **Size**: L

### T7d.3 Update 80
- **Change**: `supabase/updates/update-80-farm-crops-6.sql` (stops without 79; safe twice): the nine rows and the
  two collections; setup.sql; the migration.
- **Done when**: the SQL test both ways.
- **Size**: S

### T7d.4 The pretend server and the page
- **Change**: `fake.js` (`FB.farmGrade6Off`, implied by `farmPremium2Off`: no stage `7d` rows, no collections 15 and 16;
  the event prices the model's either way: no page test reads them above level 70); the Shop, the Crop book, the field
  and the 3D read the rows: checked.
- **Done when**: `node --check`; `tsc`.
- **Size**: S

### T7d.5 The tests
- **Change**: Node (rows, models, sheets); the SQL test (`ran80`; the grade counts); steps83 (the 22 costliest kinds by
  their real triangles and parts; the shared-mound list), steps88, steps89 (the collections), steps95.
- **Done when**: written; run with the rest in T7d.6.
- **Size**: S

### T7d.6 The test run, the docs, the stage review, main
- **Change**: the pages touched, one at a time; `npm run check`; the SQL test both ways; the docs; `?v=`; the Result; the
  board; a stage review; main; 80 checked live.
- **Done when**: all pass; on main; 80 live.
- **Size**: M

## Stage 7e: grade 7's crops

After 7d. Update 81. As 7d's tasks, with what differs:
- **T7e.1 The numbers model**: `ON_SALE` 8; the two collections (`COLLECTIONS_81`); the event prices for levels 86 to 100
  again; `rowsSql81`. Size S.
- **T7e.2 The models and pictures** (**risky**): `farm_crops_11.py`, the ten; their cells on the second sheet, or a third
  if the second would pass about 270 KB (the page's cell lookup taught a third sheet then). Size L.
- **T7e.3 Update 81**: stops without 80 (its row `fruit.coconut`); the ten rows, the two collections, the prices. Size S.
- **T7e.4 The pretend server**: `FB.farmGrade7Off` (implied by `farmGrade6Off`). Size S.
- **T7e.5 The tests**: as 7d's, `ran81`. Size S.
- **T7e.6 The test run, the docs, the stage review, main**: as 7d's; 81 live. Size M.

### Stage 6c's task review (26 December 2026)
A fresh reviewer (read the code each task changes): 2 Blockers, 7 Major, 9 Minor, 3 Nits, all taken in:
- **B1**: a trip's friend cleared at landing and by `farm_trip_go`; a solo trip after a trip together tested.
- **B2**: a join refused while your pet's away.
- **M1**: `gone` written under the locks when a swap leaves a card without a spare (never only worked out when read, so
  a new copy can't bring an old offer back).
- **M2**: a friend you've turned off stays on your list with the switch; "Turn off offers from Sam" on each offer.
- **M3**: an offer takes `farm_lock(me)` first; a no locks and checks it's still open.
- **M4**: the "one spare, two yeses" test replaced by the two cases that can happen.
- **M5**: `farm_together_found` an id and a unique index (a deleted friend's `null` allowed); invites `on delete
  cascade`, keyed by the inviter; deletion tests.
- **M6**: every helper checked not runnable by `authenticated`; 68's tables unreadable too.
- **M7**: an invite names no times (a join reads the inviter's locked trip); the 3-day lapse tested with the SQL test's
  own clock.
- Minors: `farm_swap_ok` true or false (m1); every list and count by it, invites only joinable (m2); `given` kept apart
  from `given_by` ("from a friend") (m3); the reads carry pets and gems, the steps answer `farm_json` (m4); a take-back
  deletes its row (m5); the roll at a place keeps the seed counts (m6); the lock order a Node text check, PGlite's one
  connection said (m7); indexes for the old rows' deletes (m8); T6c1.3 and T6c1.5 split, `setTripsTab` knows "swaps"
  (m9).
- Nits: `farm_album` is 63's; `joinWorth` in T6c2.1; `pets_kit.py` named; old invites' deletion tested.

## Task review

**A fresh reviewer** (22 December 2026; read the code the tasks change, ran the model): 0 Blockers, 6 Major, 14 Minor,
8 Nits. Taken in:
- Major: the SQL test's security checks couldn't fail (PGlite's superuser skips RLS) → Supabase's grants, `set role
  authenticated`, a positive read check (T2a.3). The main tasks undesigned and unmodelled → the 20 listed above (a
  draft for the product owner), their rewards in the model, `farm_totals` for lifetime counts (a PRD change). Where the
  page gets the tables → `farmRows()` (a PRD change). The pretend server too big and untested → split across T2a.6,
  T2a.11, T2a.12, each tested by its screen part. The farm screen task too big → split (T2a.8 the window and field,
  T2a.9 tapping); the models and pictures one task (T2a.13), so 15 still. The ✕ → farm.js makes its own; `#worldFarm`
  in the large list.
- Minor: the import map's `panels.js` with T2a.11 and `world-screen.mjs --update` in T2a.7; the new sums named apart
  from stage 1's; the full removal list and grep; the Seeds tab goes (the PRD fixed); T2a.7 tested (steps62, the start
  of steps83); `farm_now()` the only clock, days as dates (a PRD change); "called twice: one farm"; profiles' cascade
  and its test; the `--sql` rows checked word for word in `npm run check`; `coinsChanged` and the exchange answering
  the new coins; "in 2 h 10 min"; the phone drag checked in T2a.10; T2a.3's helpers moved to T2a.4; UI.md, PROJECT.md,
  SETUP-ONLINE.md in T2a.15.
- Nits: keys T and H; the loss cap 25% in the model; setup.sql's update 37 section replaced, not followed; "Buy
  seeds" wired in T2a.11; the close look in Blender; steps61 only run; the dug-up count from the day planted; one cell
  each for the mound and sprout.

**Stage 2b's task review** (a fresh reviewer, 22 December 2026; ran a fit check on the starter island and measured the
crops): 1 Blocker, 3 Major, 13 Minor, 7 Nits. Taken in:
- Blocker: the 6.6 × 7.6 m field (four raised beds) fits nowhere clear and level by the cottage on the starter island
  (0 places) → asked: the product owner chose a smaller field (0.8 m plots, 0.8 m walkable paths) and nature moving
  aside; the search as plain land logic with a Node check on `starterIsland()` (T2b.5).
- Major: how the plants follow a moved field → each frame the one field compared (T2b.4). T2b.5 too big, tests put off
  → split (the plants in 3D; placing the field), each with its own steps83 checks, 2a's tests run again after the
  shared state. The budget check couldn't fail, far crops drawn as sprouts → all 24 in full, the worst case against the
  island without the field, the field's own allowance (T2b.8).
- Minor, taken in: the sheet over 400 KB (a palette PNG); the SQL test's "not for sale" example; the field's collision
  by hand (walkable paths); T2b.1's test (tsc and a read; the Result says who's affected); update 38 run again (a stop)
  and `farm_mine` missing treated quietly; the field never over where you stand (no "Put my field here": the search
  goes over the island); two marked fields (the first keeps it); `spotOf` with a Node check and hand-worked places
  (also turned); no server reload every minute (a local redraw); `home` looked up each time an island opens; SIZES.md
  rows; the in-game look (ASSET_GUIDELINES §10); old islands and visitors checked; the risky 3D work before the three
  crops' models.
- Nits, taken in: `isFarmBed` by the model and the mark; the field placed with its `w`; placed in play only; messages
  through the context; Build's hint names the field; hello.html's version; `farm_mine`'s grants and an `anon` check.

**Stage 2c's task review** (a fresh reviewer, 22 December 2026; read the code the tasks change): 0 Blockers, 4 Major, 12
Minor, 5 Nits. Taken in:
- Major: the phone's hit test and its CSS (dialogs.css's and screens.css's 44 px stretching the squares before the
  turn) → the plots' sizes overridden, `elementFromPoint` checked in steps84 and steps85 too. How the turn fits the
  picture and follows its size → the grid in the field's metres, sized in shares, one unitless matrix (above). The phone
  plot's size depends on the room round the field and the sheet's padding (50 × 34 px at 360 px) → at most 0.3 m of
  grass, edge to edge, a Node check at 360, 375 and 390 px. A stage 2a fault: `hidden` didn't hide the field or the
  tools → fixed in T2c.2, checked by what's shown.
- Minor, taken in: the steps83 checks that assume the flat grid rewritten in T2c.2 (and steps84 and 85's 44 px check
  for plots moved to T2c.4); the JSON's `cells` kept as numbers, new maps beside them, `index.js` and the context
  listed; the camera in `grow.js` (the field works without the JSON), a broken picture tested; four corners measured
  from the model's soil; the drag test strays into the next row, and `fieldAt` with a round trip; the held tool's
  rule spelled out (plain taps already act on `click`) and "held: outlined and named" checked; the paint order, the
  badge, price tag, padlock and label checked; the top layer `aria-hidden`, the field redrawn layer by layer; T2c.1
  split (the camera and its checks first, the art later, T2c.5) and the furrows in the picture only (the 3D field not
  asked for); the grass in the default island's (Meadow's) greens, not Lantern Cove's; tablets, the computer's width and
  the sideways layout's picker and cards; hello.html's version.
- Nits, taken in: each plot's 24 px circle inside its own diamond; `shortTime` and `nextUp` as sums with Node checks;
  steps61 and 62 not run (2c can't break them); the look shown to the product owner at the stage's end; the plants'
  layer never clipped.

## Log

- 22 December 2026: version 2 of the PRD reviewed (design, industry) and its findings taken in; stage 2 split into 2a
  and 2b; this list written for 2a, reviewed, and the review taken in (four small PRD changes: the Seeds tab goes,
  `farm_totals`, `farmRows`, `farm_now()` the only clock).
- 22 December 2026, T2a.1: the model's daily tasks, 20 main tasks (their rewards modelled), level and land rows,
  `--sql` and `--json`; `npm run check` runs its 995 checks.
- T2a.2: the farm's sums in `grow.js` (named apart from stage 1's); `tests/node/garden.mjs` 54 checks (the sums, every
  number against the model, update 38's rows word for word, setup.sql holding update 38).
- T2a.3 to T2a.5: update 38 (964 lines): the tables, `farm_get`, `farm_act`, `farm_buy`, `farm_sell`,
  `farm_buy_plot`, `farm_exchange`, `farm_claim`; setup.sql's garden section replaced by it. `tests/sql/garden.mjs`
  (PGlite, Supabase's grants, as `authenticated`): 98 checks pass. Found while testing: feeding in the seed stage moves
  a crop into the sprout stage, where it can be fed again ("once a stage", as the PRD says).
- T2a.6: `server.js`'s farm calls (update 37's garden calls gone); `fake.js`'s `FAKE_FARM` (rows, get, act, as the SQL,
  with `grow.js`'s sums by a dynamic import) and `tests/pages/farm-rows.json` (checked equal to the model).
- T2a.7: the garden feature rewritten as the farm (the one state, the screen's context, the Garden button on your home
  island); stage 1's play removed: its hotbar, walk-up play, seed shop and basket, Build's plant rules and garden
  hotbar, the coins window's Seeds tab, the garden CSS (Build's and the CSS's stage-1 changes reversed exactly), the
  ring in `draw.js`; `farm.js`'s first window; `world-screen.json` updated (the Garden button's new rule, on purpose);
  the version 2027-07-04. steps83 (new) 14/14, steps62 38/38, steps69 27/28 (the known rose-arch failure); `npm run
  check` passes.
- T2a.8 to T2a.10: `farm.js` (the window, the top bar, the field as a grid with labels, plots for sale, tapping, the seed
  picker, taps sent together, the live region, the tools by tap-then-tap or drag, Tend all, Harvest all, digging
  asked when sprouted, fertiliser, T and H), `css/farm.css`, seven Lucide icons (`bug`, `leaf`, `shovel`, `gem`,
  `gift`, `arrow-left-right`, `list-checks`). steps83 57/57; steps84 (new: the phone drag) 7/7. Found: the field
  doesn't pan only while a tool is held (so a phone on its side can still scroll the window).
- T2a.11, T2a.12: `panels.js` (the warehouse, the Shop, Sunrise coins, Tasks with the day's gift and the week ahead),
  the places row (one sheet on phones), the coral dot on Tasks (inside the farm only), the level-up card; `fake.js`'s
  buy, sell, plot, exchange (`FB.coinsBroken`) and claim. steps83 79/79.
- T2a.13: `crop_potato`, `crop_sunflower`, `crop_pumpkin` in `garden_growing.py` (looked at close up and fixed: the
  potato's flowers on its stems, the sunflower's head facing out and a little up, its stem behind the head and its seed
  disc's texture kept inside its patch, the pumpkin's leaves all round); registered (tray false), `collide.json`
  updated. `tools/blender/farm_sprites.py`: the sheet (11 cells, 340 KB; collision shapes left out of the pictures);
  the farm screen draws from it (seed: the mound; sprout: the sprout; young and growing: the crop's picture smaller).
  `tests/node/garden.mjs` 40/40; steps83, steps84 pass.
- T2a.14: steps84 (phone upright: the drag, every button 44 px and on the screen, nothing wider than it, every panel)
  13/13; steps85 (phone sideways, rewritten: update 38 not run, it fits, the last plot reached by scrolling, coins
  failing) 14/14; steps61 71/71; TESTING.md's rows; `npm run check` passes.
- T2a.15: the docs (WORLD-ARCHITECTURE's garden row, UI.md's World paragraph, PROJECT.md (the newest, `css/farm.css`),
  SETUP-ONLINE.md (updates 36 to 38), BLENDER.md (`farm_sprites.py`), CORE_GARDEN_TASKS.md pointing here); no stage-1
  leftovers (the grep). One batch of pictures (computer, phone upright, sideways): ripe plots showed their settled
  problems and a problem twice ("Weeds Weeds"): fixed (a ripe plot just says Ripe; each kind once). Then the stage
  review.
- The stage review (no Blockers, 3 Major, 11 Minor): all but three nits fixed (the Result in the PRD says which and
  why); the tests for what changed once more: `npm run check`, the SQL test 104, steps83 82, steps84 13, steps85 14,
  steps62 38.

### Stage 2b
- T2b.1: `myWorlds()` asks for your own islands only (`owner` is you): your home island is your first own island.
- T2b.2: `tools/blender/models/farm_field.py`: `farm_field` (four farm beds in the raised bed's timber style, 2 × 3
  plots of 0.8 m each, 0.8 m paths between; 4.32 × 5.92 m; 2,816 triangles; each bed's frame a solid collision box,
  the paths walkable) and `plot_cover` (straw, 504 triangles, no collision); registered (tray false), `collide.json`
  166 models. `grow.js` `FIELD` and `spotOf(plot)` (the plots in the farm screen's order); SIZES.md's rows.
- T2b.3: `farm_mine()` in update 38 (your farm or null; makes nothing; paced; signed-in people only); `farmMine()` in
  `server.js` and the pretend server. The SQL test 107.
- T2b.4: the garden feature draws the farm in 3D on your home island while it's open (draw.js's instanced plants: by
  stage, the mound, the sprout, the crop smaller then full size; straw on unbought plots), redrawn each minute and after
  each answer, following the field when it's moved or turned. steps83 93/93; steps84, steps85 pass.
- T2b.5: `land/farm-field.js` (`fits`, `fieldSpot`), its Node checks on the starter island and three new players'
  meadow islands (beside the cottage each time; only the island's own nature moved; not on the path, the cottage or
  the sea; nowhere level: none; a thing you put down stays and the field goes round it). The garden feature puts the
  field down (play only), on opening your island, after your farm is made, and when you're back to playing from Build;
  no room: the farm window says what to do. Changed from the task as written: level within 0.1 m (not 0.35), the
  sides first (the nearest place was behind the cottage on the meadow islands, out of sight), only `nature.*` moves
  aside (as Build's example garden: trees and flowers planted from Build's Nature tray too; never a thing from the shop, a bench, a person). steps83 101/101; `npm run check` passes.
- T2b.6: `build.js` refuses Delete and Copy for the farm's field however asked (button, key, call): "This is your
  farm's field: it stays. You can move it."; its Copy and Delete buttons hidden while it's selected; Build's hint names
  it from the registry ("Farm field": the names of things never in the tray now come from the registry too) and says
  it stays. WORLD-ARCHITECTURE's saved data: the `ref` marks and their owners. steps83 107/107 (selected, the Delete
  key, Copy, R turning it with its plants, Undo).
- T2b.7: `crop_cress` (a lush patch of seedlings, 993 triangles), `crop_spring_onion` (three onions, hollow leaves with
  white shafts, some bent over, 1,179), `crop_strawberry` (leaves in threes, two flowers, four berries lying round it on
  arching stalks, their caps across them, 1,253) in `garden_growing.py`, looked at close up and fixed once (the cress
  was leggy; the onion leaves kinked; the berry stalks straight); registered (tray false), `collide.json` 169 models;
  the existing models built again byte for byte the same. The sprite sheet: 14 cells, now a palette PNG written by
  `farm_sprites.py` itself (k-means over its pixels, 255 colours and see-through; Blender can't save one): 75 KB (was
  340 KB with 11), looked at close up (no banding). The numbers model: `ON_SALE` 2.5 (stage 2b's crops on sale; the
  gift seeds unchanged: none of the three is once a day); update 38's rows, setup.sql, `farm-rows.json`. The SQL test's
  "not for sale" checks use a test row: 108 checks.
- T2b.8: steps83 adds the field's worst case (24 plots: every kind ripe, the rest seed, sprout, young and growing),
  measured against the same view with the field hidden and its plants taken away (removing it let the grass and flowers
  grow back where it stood: a first try counted that). (The numbers first written here, 8 draws and 14,615 triangles,
  were measured before the new crops' models had loaded: the stage review's fixes measure after drawing; see T2b.9.) Stage 1's raised bed (a plain
  `garden.bed_raised` by the house) kept and deletable, the field round it; the farm away on the server: World opens,
  no field, nothing said; the next visit, the field's back. One batch of pictures (the field beside the avatar at 4.5,
  10 and 24 m) found two things, both fixed: a tree just off the field hung its leaves over the front bed (a tree's
  footprint is its trunk: trees and pines whose leaves would reach the beds now move aside too; steps83 checks the
  leaves), and the meadow's own scattered daisies stood in the soil (the view grows grass and flowers on every grass
  tile but a thing's middle one: a registry item marked `"covers": true`, the field, now keeps every tile under it
  bare). `draw.js`: a budget of 0 now means none (it meant the default). TESTING.md's steps83 row. steps83 118,
  steps84 13, steps85 14, steps61 71, steps62 38; `npm run check` passes.
- T2b.9: the docs (WORLD-ARCHITECTURE's garden row and `ref` marks, UI.md, PROJECT.md, BLENDER.md's rows, SIZES.md,
  TESTING.md); the stage review (a fresh reviewer, lenses 1, 2 and 6: no Blockers, 3 Major, 8 Minor) and its fixes
  (the PRD's "Result: stage 2b" says each and what was done): the place search shared, cached and run a few milliseconds
  a frame; a field on a far piece not shown never put down twice; the window's state kept when the island opens; the
  plants moved with a dragged field, drawn properly once still; you moved out of its way; the soil at 0.18 m. The
  budget measured after the plants are drawn: every kind at every stage 31 more draws and 47k more triangles, 24 ripe
  tomatoes 8 and 74k (35 and 80k allowed); the view 146 draws at most (150). steps83 123, steps84, steps85, steps61;
  `npm run check`.

### Stage 2c
- T2c.1: `grow.js`: `FIELD_VIEW` (45°, the front-right corner nearest, looking down 42°; the picture 8.0893 × 5.4128 m,
  the field's middle at its centre), `slantAt`, `fieldAt`, `plotAt`, `shortTime`, `nextUp`. `farm_sprites.py`: one
  camera and one sun for everything; the field rendered from its model (`farm_field_slant.png`, 1100 × 736, 133 KB,
  0.3 m of room round it), its camera and the four corner plots measured from the model's soil in the JSON's `field`;
  every cell from the same camera, still filling it, with `metres` and `feet`; straw a cell (15 cells, 92 KB). Node:
  72 checks (the camera the same in both, the corners within 0.05%, a round trip for every plot, the plots' order, a
  plot 50.3 × 33.7 px at 360 px with a 28 px circle inside, the sizes, the short words). A composite (every kind on
  the field by its foot point and size) looked at: each plant on its plot, front over back.
- T2c.2: the window's field in four layers (`.farmSlant`: the picture; the plants by their foot points, front over back,
  a soft shadow each; the plots, 2a's grid placed from `spotOf` and turned by one matrix; the marks), the plots kept by
  number and changed in place; plain soil diamonds when the picture fails; `hidden` now hides the field and tools (a 2a
  fault). One look in the browser found the grid's columns misplaced (the gap between beds in the wrong place: now from
  `spotOf`, one source) and a class clash (the Shop's land row was already `farmLand`: the wrapper is `farmSlant`).
  steps83's flat-grid checks rewritten; new: every plot's soil middle presses it (an empty field; a tall tomato on
  every plot at two widths), each plant's foot within a pixel of its plot, front over back, the layers' order, a back
  plot's focus outline, the marks, the label, the picture failing. steps84 and 85 leave the plots out of their 44 px
  check (T2c.4 checks them) and say what's too wide when something is.
- T2c.3: a held tool's first plot outlined and named at once, acted on at the lift (or when a drag reaches another
  plot's middle part); lifted off the field: nothing; a drag takes a plot only within 70% of its middle (`fieldAt`,
  `plotAt`); a plain tap still on `click` (a real lift's click not counted twice); digging asks for any planted plot;
  the line under the field (focus, the mouse, a finger down; none: `nextUp`), not live. `shortTime` to the nearest
  hour (20 h 59 min is "21h"). steps83 148, steps84 13, steps85 14.
- T2c.4: a phone upright: the field edge to edge over the sheet's padding; at 390 and 360 px every plot's soil presses
  it, a plot 54 × 36 (50 × 34) px with a 24 px circle inside; the dark theme's plots see-through. A short screen (a
  phone on its side, about 823 × 297 in the test browser): the field on the left at the window's height (its height
  and padding set there so the field's is exact), the top bar on one line, the places as their pictures (their words
  their names), the seed picker in the places' and tools' place while it's open; all on screen without scrolling.
  Tablets use the same rules as a phone upright for the plots (screens.css's 44 px, overridden for the plots: checked
  at the phone's width, where it applies). The headless browser won't open a window under about 480 px, so the phone
  tests narrow the farm window itself to 390 and 360 px. UI.md: the plots' exception and the farm window's paragraph.
  steps84 18, steps85 16.
- T2c.5: the field's picture: its soil tilled for the picture only (furrows about 0.16 m apart, softly uneven: the 3D
  field unchanged), on a rounded patch of grass 0.25 m round it in the default island's (Meadow's) greens, two scales
  of soft mottling, a few of the island's own tufts (recoloured: the game colours them) round its front edges. Looked at
  close up twice (first a flat lime and black tufts: deepened, recoloured). Saved as WebP (57 KB; the palette PNG was
  242): the script keeps the smaller. The Node checks pass (the camera unchanged).
- T2c.6: TESTING.md's rows, PROJECT.md, BLENDER.md, decision 0011, UI.md; the product owner's "make the crops bigger"
  (1.7×, the tallest less; the marks moved to each plot's front corner, smaller on phones); the stage review (no
  Blockers, 5 Major, 13 Minor, 9 Nits) and its fixes (the PRD's "Result: stage 2c" says each); pictures at every size.
  `npm run check`; steps83 151, steps84 18, steps85 18.
- 22 December 2026, stage 3a: the stage 3 plan's two reviews (design: 1 Blocker, 5 Major; industry: 6 Major) taken in
  (the PRD says each; the 3a ones in its code: a closed island closes the farm, played days by doing, thanks for help
  only, no last played day, World's 3D reads with `farm_look`). T3a.1: update 39 (`tests/sql/garden.mjs` 145 with 38's).
  T3a.2: the calls and the pretend server. T3a.3, T3a.4: the Friends place, visiting, Help all, the log and Thank you.
  T3a.5: a friend's home island draws their farm; Garden opens it (steps86 on one page, not two86: the two-window
  pretend server has no farm). T3a.6: helping in the model (1010 checks), `HELP_XP_DAY` in `grow.js`, Node checks 74.
  T3a.7, T3a.8: the docs; the stage review (no Blockers, 1 Major: T and H acted on your own farm while visiting) and its
  fixes (the PRD's "Result: stage 3a"). The product owner's answers for 3b (picking on; the rest switch until turned
  off; a worth cap by level; visits kept in the log). Stage 3b's tasks written, in review.
- 22 December 2026, stage 3b (the product owner: "go build 3b", "no need to stop just keep build"): 3b's task review
  (0 Blockers, 8 Major) taken in. T3b.1: the numbers (the pick sum, the worth cap 6% of a day of the open plots, dog
  food, main task 21; 1,242 checks). T3b.2 to T3b.5: update 40, generated from the new SQL and update 38's three
  functions copied with their changes (`tests/sql/garden.mjs` 213, both ways). T3b.6: the calls, the pretend server
  (and a pretend `blockUser`), World passing `openReport`. T3b.7, T3b.8: Pick and Trick on a friend's farm, the signs,
  your settings, More with No more tricks, Block and Report. T3b.9: the dog in the window; a friend's island within the
  budget. T3b.10: steps86 (3b's part), steps84 (the phone), TESTING.md, setup.sql, the version (2027-07-09). Found on
  the way: switching branches for the merge left `trunks.js` with CRLF endings, which the collision check reads byte
  for byte (put back; no change in git).
- 22 December 2026, the product owner's changes after 3b was built: real friends a day and a day (planned a week and 5
  days); tricks not a setting ("remove them all together"); then the rest switch and "No more tricks from them" removed
  ("remove the switch as well! it is game feature no one can turn it off!"): only the dogs are settings. The stage
  review's fixes (3 Major, the Minors) in; update 40 made again; the SQL test 235 both ways (with update 41's start).
  Then "As soon as it's ripe": the pick time removed (update 40's `pick_after` column and rows gone; the model's
  fairness checks for children with 5 friends picking set to the new rule: about half to three quarters of a
  once-a-day child's income); the SQL test 234 both ways.
- 22 December 2026, stage 3c so far: T3c.1 (the numbers: 1,441 checks), T3c.2 to T3c.4 (update 41: invites, the
  welcome back; in the SQL test's both runs), T3c.5 (the window's own part moved into `context.js`, World's hooks in
  `index.js`; the layer rule for the farm window), T3c.6 (the Dashboard's Farm card: `outside.js`; steps87), T3c.7 (the
  calls, the pretend server, Invite, who invited you, the thanks, the welcome back card; steps86's 3c part).
- 22 December 2026, the product owner: "the idea of trick and pick is not daily it is per plant": each friend once a
  crop for picks and tricks, a crop picked 3 times at most, 3 tricks at most; every day's limit and the day's picked
  worth by level removed (update 40, the model, the pretend server, the SQL test). Pick all and a tap on a ripe crop say
  why nothing was picked. Stage 3c's review (0 Blockers, 3 Major) and its fixes; T3c.8: the docs, the Result.
- 22 December 2026, the product owner: "now it is all text… weed and bugs can be placed together", "keep them forever":
  the weed and the ladybird made (`garden_growing.py`: `farm_weed`, `farm_bug`; in the sprite sheet and the registry),
  drawn on each crop in the window and the 3D field; a pick rises from its plot with a card, the plot then Picked (the
  visit's `pick.mine`); cards for a trick, a help and a guard dog; the trick tools show the weed's and bug's pictures; a
  weed and a bug once each a crop from each friend (`farm_tricked` keyed by its kind; update 40 made again); invites
  kept forever. The SQL test 235 both ways; steps86 89 checks.
- 23 December 2026: the pictures change's code review (1 Major: a guard dog's catch showed as Picked) and its fixes
  (Spotted; bugs placed from the models; the re-run written down); the SQL test 236 both ways; steps83 157, steps86 90.
  The product owner's answers for stage 4: soil and luck first, then the crops (4a soil tiers, luck, fast fertiliser
  and the gem Shop; 4b grades 2 and 3's crops; 4c rare seeds, golden crops and beans, the crop book and collections; 4d
  precious and masterwork crops on joined farmland); a rare crop is a rare seed of a crop you know; lucky fruit kept as
  its own items; fast fertiliser takes 4 hours off.
- 23 December 2026, stage 4a: the plan's reviews (design 5 Major, industry 4 Major) and the task review (4 Major) taken
  in; the product owner's answers for 4d (masterwork crops on their own big bed; precious crops bought with golden
  beans). T4a.1 (the model: 1,772 checks), T4a.2 (`grow.js`: 105 Node checks), T4a.3 to T4a.6 (update 42: the SQL test
  285 both ways), T4a.7 (the pretend server: steps83 to 87 unchanged), T4a.8 (the window; steps88 33), the 3D soil and
  the docs (T4a.9). The stage review (1 Major: a refused Better soil still showed the new soil) and its fixes; the SQL
  test 285 both ways, Node 106, steps83 157, steps84 24, steps86 92, steps88 35.
- 23 December 2026, stage 4b: the product owner's answers (one shared mound; the vine stays); T4b.1 (the shared mound),
  T4b.2 (a plant that crops again), T4b.3 (corn, watermelon, grapes: shown, "Looks good, carry on"), T4b.4 and T4b.5
  (the other 15), T4b.6 (pictures, registry, `MODELS`, on sale, update 43; the model's seed reserve); the SQL test 290
  both ways, Node 110, steps83 158, steps84 24, steps86 92, steps88 41. T4b.7: the look in the game, the docs, the
  stage review (1 Major: grapes between crops shrank; now the vine alone) and its fixes; only plants 30 cm or taller
  cast shadows (the phone's 150 draw calls with 22 kinds). Node 112, steps83 159, steps88 43.
- 24 December 2026, stage S2: the tasks and their review (S2's task review above); the model (special plants, the
  plant of the day, friends' gifts: one a friend a plant; the lantern tree's 200; 2,007 checks), the honey bush's model
  (checked close up, made rounder after the first try read as a fan of sticks), update 48 (all of stage S's server), the
  pretend server, the page, 3D (the bees, the lavender outline); the SQL test 434 both ways, Node 168, steps83 to 94
  passing, steps95 new; the stage review (2 Major, 6 Minor) and its fixes (the PRD's Result S2).
- 28 December 2026, stage 7a: the plan, its review (0 Blockers, 3 Major) and the product owner's go ("Yes, build it");
  T7a.1 the model: the achievements counted in `play` under `opts.ach` (no older run moves); what it showed changed the
  plan in two places, said in the PRD: Caretaker (weeds and bugs fixed on your farm) became **Busy farmer** (daily tasks
  done: once a day never tends in the model, as weeds come while a crop grows and a once-a-day crop is ripe when you're
  back, so it would only have paid checking often), and Animal keeper (animals bought: the model's paddock never grows
  past a few) became **Haymaker** (grass harvested: 21 hours and more, never pumped); Merchant's friend counts the six
  paddock decorations too (its first star a month after the paddock, not five); targets moved to the model's pace
  (Farmer 10/30/60, Souvenir shelf 1/12/32, Wanderer 100/1,200/7,500, Special plants 1/2/5; long goals raised: Rancher
  50,000, Giant grower 60, Haymaker 1,000, Rare grower 100); 3,397 checks. T7a.2 update 73 (its builder copies 63's
  `farm_json` from setup.sql cut at 73's header). T7a.3 to T7a.6: the calls, the fake, the tab, the trophies (built,
  looked at close up: the handles made smooth loops, the gold's wheat a tied sheaf of grains, the metals a quarter
  shiny so they read solid at a picture's size), the tests: SQL 1,067 and 1,031, Node 336, `npm run check`, steps112
  (23, new), steps101 (33: seventeen locked tiles now, the trophy's tap), steps83 (176), steps84 (39), steps85 (27),
  steps89 (34).

## History

- **Version 1's tasks** (21 December 2026, for the PRD's version 1): T2.1 to T2.14 (the farm in 2D with Sunrise
  coins, 18 plots, a market room); reviewed once (1 Blocker, 9 Major); T2.1 to T2.4 were started before the revised
  list was reviewed again (the product owner: "plan first, review, task review: coding is the last step"), stopped, and
  all the code written after the QQ Farm study removed (the simulation, the farm's sums, update 38 and their tests);
  stage 1 (3d3ca42) as it was. Replaced by this list after the PRD's version 2.

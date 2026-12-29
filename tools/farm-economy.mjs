// Sunrise World: the Farm's economy, worked out (docs/design/GARDEN_FARM_PRD.md, "The numbers"). A planning tool, not
// game code: it plays a year for each kind of player, with real-life wobble (visits up to 1½ hours early or late, days
// missed), and prints what each earns, how fast they level, when they buy land, what they lose to poor care and picking,
// how many gems and Sunrise coins they get; so the crops, land, tiers, luck and the exchange are set by numbers, not
// guesses. The server's rows and the page's sums copy these tables (with Node checks that they match).
//   node tools/farm-economy.mjs                (the tables and the players: every stage)
//   node tools/farm-economy.mjs --stage 2      (only what stage 2 has: its crops; no friends, tiers or luck)
//   node tools/farm-economy.mjs --check        (fails if one of the PRD's rules is broken: npm run check runs it)
//   node tools/farm-economy.mjs --sql          (update 38's literal rows: crops, levels, land, main tasks)
//   node tools/farm-economy.mjs --sql40        (update 40's: each level's dog food, main task 21)
//   node tools/farm-economy.mjs --sql47        (update 47's: each level's price of a weed or a bug)
//   node tools/farm-economy.mjs --sql50        (update 50's: the ranch's four more kinds)
//   node tools/farm-economy.mjs --sql51        (update 51's: long grass, each kind's acorns a giant)
//   node tools/farm-economy.mjs --sql52        (update 52's: the paddock's decorations)
//   node tools/farm-economy.mjs --json         (the rows and the rules' numbers, for the Node checks and the pretend server)
//
// The rules (the research, version 1's lessons and the PRD's reviews):
// - Fair to every way of playing: each crop is labelled by when you'll be back ("once a day") and grows a little
//   quicker than that (20 hours), so a child who comes early still finds it ripe; it's priced by the label's hours, so
//   crops of a grade earn the same per hour of your rhythm, and the label's crop is the best for that rhythm (checked).
// - Nothing saved up is lost by being away: the exchange's room (Sunrise coins), the day's gift and the daily tasks save
//   up to 7 days (a daily reset pays children for logging in every day: version 1's model found it; the PRD review: a
//   week, so a child who comes at weekends loses nothing).
// - Care: each crop over half an hour gets 1 or 2 problems (dry, weeds, bugs) early in its growth (the first half); each
//   still there when it ripens takes a share. A child who comes back at half the crop's time loses nothing; a child who
//   only comes at harvest loses a little; friends can fix them (stage 3). Never more than half (friends' tricks too).
// - Picking (stage 3): friends may pick a share of a ripe crop only after its label's time and a quarter more (a day's
//   crop: 30 hours; a child who comes back when the label says, even a few hours late, never loses any); the owner
//   always keeps at least 70%.
// - No seed trap: a seed costs a tenth of what its crop sells for; the 1-minute radish's seed is free.
// - Every purchase (plots, tiers) pays for itself (checked), and levels and unlocks last months.
// - Gems: earned by playing (levels, main tasks, the day's gift, later trips and events), enough to enjoy what they buy
//   without paying (checked); never bought with farm gold, never buying farm gold.

// (stage 5a1: the ranch's one settle is grow.js's (the page's, the pretend server's and the SQL test's too), as
// tools/collide.mjs imports World's modules)
import { ranchSettle, RANCH } from "../js/world/features/garden/grow.js";

const tune = (name, v) => (typeof process !== "undefined" && process.env["FE_" + name] ? Number(process.env["FE_" + name]) : v); // (trying numbers: FE_R0=500 node …)

// ----- Rhythms: how long a crop grows (minutes) and the label's hours (when you'll be back) -----
// A crop grows in about 7/8 of its label's time (once a day: 21 hours): a child who comes up to 3 hours early still
// finds it ripe; a child who comes the moment it's ripe gains at most 1/7.
export const RHYTHMS = {
  m1: { grow: 1, gap: 1 / 60, label: "back in a minute" },
  m2: { grow: 2, gap: 2 / 60, label: "back in 2 minutes" },
  m5: { grow: 5, gap: 5 / 60, label: "back in 5 minutes" },
  m10: { grow: 10, gap: 10 / 60, label: "back in 10 minutes" },
  h1: { grow: 52, gap: 1, label: "back in an hour" },
  h2: { grow: 105, gap: 2, label: "back in a couple of hours" },
  school: { grow: 450, gap: 8.5, label: "morning to after school" },
  night: { grow: 630, gap: 12, label: "overnight" },
  day: { grow: 1260, gap: 24, label: "once a day" },
  day2: { grow: 2520, gap: 48, label: "every other day" },
  day3: { grow: 3780, gap: 72, label: "a few days away" },
  week: { grow: 9000, gap: 168, label: "once a week", pays: 0.85 }, // (6¼ days, for a child who comes at weekends: a little
  // less an hour, so it isn't the best crop for a child who comes every day)
};
// (fruit a harvest, by rhythm: more for longer crops, so prices stay readable)
const FRUIT = { m1: 2, m2: 3, m5: 4, m10: 5, h1: 8, h2: 10, school: 14, night: 16, day: 20, day2: 24, day3: 28, week: 36 };

// ----- The crops: [id, name, level, rhythm, harvests, stage] -----
// Only special and precious plants crop more than once (stage S: the product owner's "should be expensive and not
// common"), each a day apart: a plant that crops again on a shorter rhythm doesn't land on real visits (the PRD review).
// Grapes' line stays for update 43's rows; they're a special plant now (SPECIAL).
// stage: 2 (stage 2a, the farm in 2D: the crops with models, and three new ones), 2.5 (stage 2b: three more new models),
// 4 (luck and land), 5, 6, 7 (a batch with each later stage).
// Rare, masterwork, golden, event and travel crops are stage 4, 6 and 7's own (R12), not in this list.
const LIST = [
  // grade 1 (levels 1-10): stage 2. The long crops come first in each grade (a child who comes once a day, or less,
  // has a crop that fits from the start); the minute crops are for a child's first visits.
  ["veg.radish", "Radish", 1, "m1", 1, 2],
  ["veg.potato", "Potato", 1, "day", 1, 2],
  ["veg.cress", "Cress", 2, "m2", 1, 2.5],
  ["veg.carrot", "Carrot", 2, "h1", 1, 2],
  ["flower.sunflower", "Sunflowers", 3, "day2", 1, 2],
  ["veg.spring_onion", "Spring onions", 3, "m5", 1, 2.5],
  ["veg.cabbage", "Cabbage", 4, "day3", 1, 2],
  ["veg.pumpkin", "Pumpkin", 5, "week", 1, 2],
  ["veg.lettuce", "Lettuce", 4, "m10", 1, 2],
  ["fruit.tomato", "Tomato", 5, "night", 1, 2],
  ["fruit.strawberry", "Strawberries", 6, "school", 1, 2.5],
  ["flower.tulip", "Tulips", 7, "h2", 1, 2],
  // grade 2 (levels 11-25) and 3 (26-40): stage 4
  ["veg.corn", "Corn", 11, "day", 1, 4],
  ["flower.rose", "Roses", 12, "day2", 1, 4],
  ["fruit.watermelon", "Watermelon", 13, "day3", 1, 4],
  ["veg.squash", "Squash", 14, "week", 1, 4],
  ["veg.onion", "Onion", 15, "night", 1, 4],
  ["fruit.blueberry", "Blueberries", 17, "school", 1, 4],
  ["veg.beans", "Beans", 20, "h2", 1, 4],
  ["veg.peas", "Peas", 23, "h1", 1, 4],
  ["fruit.grape", "Grapes", 25, "day", 4, 4],
  ["veg.garlic", "Garlic", 26, "day", 1, 4],
  ["flower.lily", "Lilies", 27, "day2", 1, 4],
  ["fruit.melon", "Melon", 28, "day3", 1, 4],
  ["veg.sugar_cane", "Sugar cane", 29, "week", 1, 4],
  ["veg.pepper", "Peppers", 30, "night", 1, 4],
  ["fruit.raspberry", "Raspberries", 32, "school", 1, 4],
  ["veg.cucumber", "Cucumber", 35, "h2", 1, 4],
  ["veg.wheat", "Wheat", 38, "h1", 1, 4],
  ["veg.sweet_potato", "Sweet potato", 40, "night", 1, 4],
  // grades 4-7 (levels 41-100): a batch with each later stage
  ["veg.rice", "Rice", 41, "day", 1, 5],
  ["flower.cotton", "Cotton", 42, "day2", 1, 5],
  ["fruit.pineapple", "Pineapple", 43, "day3", 1, 5],
  ["fruit.avocado", "Avocado", 44, "week", 1, 5],
  ["veg.eggplant", "Eggplant", 45, "night", 1, 5],
  ["flower.lavender", "Lavender", 47, "school", 1, 5],
  ["veg.leek", "Leeks", 48, "h2", 1, 5], // (stage 5d: 48, not 50, and asparagus 52, not 53: the industry review spread level
  // 50's four unlocks; a crop's price is its grade's)
  ["veg.asparagus", "Asparagus", 52, "h1", 1, 5],
  ["veg.ginger", "Ginger", 56, "day", 1, 6],
  ["fruit.peach", "Peaches", 57, "day2", 1, 6],
  ["fruit.pomegranate", "Pomegranate", 58, "day3", 1, 6],
  ["fruit.fig", "Figs", 59, "week", 1, 6],
  ["fruit.kiwi", "Kiwi fruit", 61, "night", 1, 6], // (stage 6d: 61, not 60 (the wishing berries'); orchids 64, not 65 (the lantern tree's); mango 69, not 70 (blue crystal soil's))
  ["fruit.cherry", "Cherries", 62, "school", 1, 6],
  ["flower.orchid", "Orchids", 64, "h2", 1, 6],
  ["veg.taro", "Taro", 68, "h1", 1, 6],
  ["fruit.mango", "Mango", 69, "day", 1, 6], // (stage S: only special and precious plants crop again)
  ["fruit.coconut", "Coconut", 71, "day", 1, 7],
  ["flower.peony", "Peonies", 72, "day2", 1, 7],
  ["fruit.papaya", "Papaya", 73, "day3", 1, 7], // (stage 7d, the product owner: papaya, not dragon fruit (the premium side's dragon fruit tree))
  ["fruit.macadamia", "Macadamia", 74, "week", 1, 7],
  ["fruit.lychee", "Lychee", 75, "night", 1, 7],
  ["veg.tea", "Tea", 77, "school", 1, 7],
  ["veg.bamboo", "Bamboo shoots", 80, "h2", 1, 7],
  ["veg.artichoke", "Artichoke", 83, "h1", 1, 7],
  ["flower.lotus", "Lotus", 85, "night", 1, 7],
  ["veg.coffee", "Coffee", 86, "day", 1, 8],
  ["veg.vanilla", "Vanilla", 87, "day2", 1, 8],
  ["veg.ginseng", "Ginseng", 88, "day3", 1, 8],
  ["veg.yam", "Yam", 89, "week", 1, 8],
  ["fruit.cocoa", "Cocoa", 91, "night", 1, 8], // (stage 7d: 91, not 90 (Purple crystal soil's))
  ["flower.cherry_blossom", "Cherry blossom", 92, "school", 1, 8],
  ["flower.saffron", "Saffron", 95, "h2", 1, 8],
  ["fruit.starfruit", "Starfruit", 97, "h1", 1, 8],
  ["fruit.olive", "Olives", 99, "day3", 1, 8], // (stage 7d, the product owner: olives, not truffle (the pigs' truffles))
  ["flower.moonflower", "Moonflowers", 100, "day", 1, 8], // (stage 7d: grade 7 its own stage, 8: on sale in 7e)
];

// ----- Farm gold: profit an hour (of the label's hours) a plot, by the crop's grade (levels 1-10, then 15 levels a grade) -----
const R0 = tune("R0", 600); // (grade 1: QQ Classic Farm's level-1 crops make about 540 an hour)
const RG = tune("RG", 0.3); // (each grade: +30% of grade 1's: grade 7 is 2.8 ×)
export const gradeOf = (level) => (level <= 10 ? 1 : 1 + Math.ceil((level - 10) / 15));
export const rateOf = (level) => R0 * (1 + RG * (gradeOf(level) - 1));
export const SEED_SHARE = 0.1; // (a seed costs a tenth of what its crop sells for: QQ Classic Farm's shape)
const XPH = tune("XPH", 3); // (XP an hour of the label's hours, grade 1)
const XG = tune("XG", 0.4); // (each grade: +40% XP)
const nice = (v) => {
  // (rounded to two meaningful digits: 1,234 → 1,200)
  if (v < 100) return Math.max(1, Math.round(v));
  const p = Math.pow(10, Math.floor(Math.log10(v)) - 1);
  return Math.round(v / p) * p;
};
export function priced([id, name, level, rhythm, harvests, stage]) {
  const r = RHYTHMS[rhythm];
  const fruit = FRUIT[rhythm];
  const hours = r.gap * harvests;
  const sales = (rateOf(level) * hours * (r.pays || 1)) / (1 - SEED_SHARE);
  const sell = nice(sales / (fruit * harvests));
  const seed = id === "veg.radish" ? 0 : nice(SEED_SHARE * sell * fruit * harvests);
  const xp = Math.round(100 * XPH * r.gap * (1 + XG * (gradeOf(level) - 1))) / 100; // (exact, to a hundredth: no floor, so
  // a 1-minute crop gives 0.05: minute crops can't be ground for levels (the PRD review); the server keeps XP in hundredths)
  return { id, name, level, rhythm, label: r.label + (harvests > 1 ? ", " + harvests + " crops" : ""), grow: r.grow, regrow: harvests > 1 ? r.grow : 0, harvests, fruit, sell, seed, xp, stage, gap: r.gap, profit: sell * fruit * harvests - seed };
}
// ----- Stage S: special plants (the product owner, 23 December 2026: "expensive and not common ... special in some
// ways, not just earn more when you sell"; grapes "the early one, everyone can get, with weaker power, like auto
// regrow, sells more"). A list of their own, never in CROPS: grapes leave it (their old line stays in LIST for update
// 43's rows, word for word). Each is "once a day" (21 hours, its next crop 21 hours on), harvested `harvests` times, then
// done; open once its level is reached and its challenge done (counted from that level); one planted at a time; its
// seed SPECIAL_SEED_DAYS days of a plot's gold at its level (never refunded, never discounted); its goods priced so its
// life's sales less its seed are (1 + SPECIAL_PREMIUM) × its plot's ordinary once-a-day crop over the same days. Its
// power on the bought plots beside it in its bed (crops started there while it stands): fruit (power_n more fruit), xp
// (power_n more XP), luck (the chances × power_n); seeds: power_n of your grade's day crop with each of its harvests; sell
// (stage F2: grapes): power_n of the fruit kept's worth more in gold at harvest (before honey's extra and luck; never on
// a special or travel crop) -----
export const SPECIAL_PREMIUM = tune("SPP", 0.5);
export const SPECIAL_SEED_DAYS = tune("SPD", 2);
const SPECIAL_LIST = [
  // [id, name, one (for words: "Grape seeds"), level, harvests, power, power_n, challenge, target]
  ["fruit.grape", "Grapes", "Grape", 10, 4, "sell", 0.1, "harvest", 20], // (stage F2, the product owner: a power: the crops beside sell for 10% more (null before update 70))
  ["flower.honey_bush", "Honey bush", "Honey bush", 20, 6, "fruit", 0.1, "harvest", 60],
  ["flower.marigold", "Marigolds", "Marigold", 35, 6, "xp", 0.2, "kinds", 6],
  ["flower.clover", "Clover patch", "Clover", 50, 6, "luck", 1.5, "lucky", 5],
  ["fruit.lantern_tree", "Lantern tree", "Lantern tree", 65, 6, "seeds", tune("LANTERN", 3), "harvest", 200],
];
const SPECIAL_IDS = new Set(SPECIAL_LIST.map((x) => x[0]));
export const CROPS = LIST.filter((x) => !SPECIAL_IDS.has(x[0])).map(priced);
export const SPECIAL = SPECIAL_LIST.map(([id, name, one, level, harvests, power, power_n, challenge, target]) => {
  const c = priced([id, name, level, "day", harvests, 4]);
  const day = 24 * rateOf(level);
  const seed = nice(SPECIAL_SEED_DAYS * day);
  const sell = nice(((1 + SPECIAL_PREMIUM) * day * harvests + seed) / (c.fruit * harvests));
  return Object.assign(c, { one, special: "plant", power, power_n, challenge, target, seed, sell, profit: sell * c.fruit * harvests - seed });
});
// (the bought plots sharing a side with plot i in its bed (4 beds of 6: 2 across, 3 deep; grow.js's neighboursOf):
// n plots bought, numbered from 0)
export function neighbours(i, n) {
  const b = Math.floor(i / 6);
  const s = i % 6;
  const out = [s ^ 1];
  if (s >= 2) out.push(s - 2);
  if (s < 4) out.push(s + 2);
  return out.map((x) => b * 6 + x).filter((x) => x < n).sort((a, b2) => a - b2);
}
// (friends' gifts: a real friend visiting takes GIFT_SPECIAL seeds of their grade's day crop from each of your special
// plants, once in its whole life (given by the game: you lose nothing). The PRD's default was one a friend a crop: with
// every friend's plants standing it paid a player helping 20 friends 1.19 to 1.28 × once a day (S2's task review))
export const GIFT_SPECIAL = tune("GIFTSP", 1);

// ----- Stage 4d: precious crops (the product owner: 3 magical crops, their seeds bought with golden beans; Dusk melon,
// Glass roses, Wishing berries). A list of their own, never in CROPS (no ordinary check, rival, play choice or row
// changes). Each sells as its rhythm and level do (priced()) plus 3 days of a plot's gold at its level for each bean (a
// bonus: a bean always beats an ordinary crop over the same days); its seed costs beans, not gold -----
export const BEAN_DAYS = 3;
const PRECIOUS_LIST = [
  // [id, name, one (for words: "Wishing berry seeds"), level, rhythm, harvests, beans]
  ["fruit.dusk_melon", "Dusk melon", "Dusk melon", 40, "day3", 1, 1],
  ["flower.glass_rose", "Glass roses", "Glass rose", 50, "day2", 1, 1],
  ["fruit.wishing_berry", "Wishing berries", "Wishing berry", 60, "day", 3, 2],
];
export const PRECIOUS = PRECIOUS_LIST.map(([id, name, one, level, rhythm, harvests, beans]) => {
  const c = priced([id, name, level, rhythm, harvests, 4]);
  const bonus = BEAN_DAYS * 24 * rateOf(level) * beans;
  const sell = nice((c.sell * c.fruit * harvests + bonus) / (c.fruit * harvests));
  return Object.assign(c, { one, special: "precious", beans, seed: 0, sell, profit: sell * c.fruit * harvests, bonus });
});

// ----- A new farm: 6 plots, some gold, starter seeds -----
export const START_GOLD = 6000;
export const START_SEEDS = { "veg.potato": 6, "veg.radish": 12 };

// ----- Growth stages: seed, sprout, young, growing, ripe (by the share of the growing time) -----
export const STAGES = ["seed", "sprout", "young", "growing", "ripe"];
export const STAGE_AT = [0, 0.1, 0.3, 0.6, 1];

// ----- Ordinary fertiliser: skips the rest of the crop's stage, up to 4 hours; once a stage. Only as rewards (3 bags in
// the day's gift twice a week), never sold: it only helps a child who's there when a stage ends, so bought it made
// every hour earn 2 × twice a day (the PRD review); counted, it's a small help (checked: every hour uses every bag) -----
export const FERTILISER_SKIP = 4 * 3600; // (seconds)
export const GIFT_BAGS = 3;

// ----- Care: problems (dry, weeds, bugs) and what they cost -----
export const problemsOf = (grow) => (grow < 30 ? 0 : grow < 180 ? 1 : 2); // (natural problems a crop's growing: minutes)
export const PROBLEM_FROM = 0.1; // (they come between a tenth and half of the growing time)
export const PROBLEM_TO = 0.5;
export const PROBLEM_LOSS = tune("LOSS", 0.05); // (a share of the crop for each problem still there when it ripens)
export const TRICKS_MAX = 3; // (friends' weeds and bugs on one crop: at most 3)
export const LOSS_MAX = 0.25; // (at most a quarter: 5 problems × 5% (R11))

// ----- Picking (stage 3): friends pick after an hour past the label's time; the owner keeps at least 70% -----
export const PICK_SHARE = 0.1; // (a friend picks a tenth of the crop's fruit, at least 1)
export const KEEP = 0.7;
// (picking: as soon as a crop is ripe (the product owner, 22 December 2026; planned: its label's time and a quarter))
export const DOG_CATCH = [0, 0.1, 0.3, 0.5]; // (no dog, and the three dogs)
export const DOG_FINE = 0.1; // (a caught picker drops a tenth of the pick's worth, to the owner; the pick stays)
// (stage 3b: one pick's sum, the same in update 40, grow.js and the pretend server: base = the crop's fruit after care;
// a pick = a tenth, at least 1; allowed while the owner keeps at least 70% (whole fruit, rounded up))
export const pickOf = (base, picked) => {
  const n = Math.max(1, Math.floor(base / 10));
  return base - picked - n >= Math.floor((7 * base + 9) / 10) ? n : 0;
};
export const PICKS_CROP = 3; // (picks a crop at most, each by a different friend: per plant, not per day (the product owner))
export const plotsAt = (level) => START_PLOTS + PLOT_LEVEL.slice(START_PLOTS + 1).filter((l) => l <= level).length;
export const REAL_FRIEND_DAYS = 1; // (friends this many days, and both farms played on REAL_PLAYED_DAYS days: picking between them
export const REAL_PLAYED_DAYS = 1; // (the product owner, 22 December 2026: a day and a day; was a week and 5 days))
export const DOG_FOOD_DAYS = 28; // (food bought ahead at most)
export const dogFood = (level) => Math.max(1, Math.round(rateOf(level) / 10)); // (a day's guarding: a tenth of an hour of a plot)
// (stage L: a weed or a bug for a trick, bought in the Shop: about half an hour of one plot's gold at your level, as dog
// food is priced; what it takes from the friend at most is 5% of one crop if they never pull it; never XP, never a task)
export const trickPrice = (level) => Math.max(1, Math.round(rateOf(level) / 2));
export const TRICK_FROM = 30; // (minutes: tricks only on crops growing half an hour or more, as natural problems)
// (stage 5c2: tricks that reward both: pulled within a quarter of its crop's growing time (window) it's in time; not, the
// crop grows at half speed (speed) till it's pulled or its time is up, a crop's held time at most 3/4 (cap); the owner's
// XP a share of the crop's (xp), its gold a share of the crop's worth (worth) capped by a share of the trick's price at
// the lower of the two levels (ownerPay); the sender's a smaller share of the crop's XP (senderXp: more and tricks buy XP
// cheaper than playing) and a share of the price (senderPay): together always under the price; grow.js's TRICK)
// (stage F2, the product owner: "anyone help the plant or anima get same reward. you or your friend only one of you can do
// it": whoever clears a trick first gets the full reward (helper 1), so the reward is lower for everyone (xp, worth,
// ownerPay) to keep a helper within 1.15 ×; a bug eats at most bugShare of the crop's fruit by the time it's left)
export const TRICK = { window: 0.25, speed: 0.5, cap: 0.75, xp: 0.002, senderXp: 0.005, worth: 0.01, ownerPay: 0.03, senderPay: 0.3, helper: 1, bugShare: 0.1 };
export const TRICK_58 = { window: 0.25, speed: 0.5, cap: 0.75, xp: 0.05, senderXp: 0.005, worth: 0.1, ownerPay: 0.3, senderPay: 0.3, helper: 0.1 }; // (update 58's, as it ran: a friend's pull a tenth)
// (a friend pulling one for you: a tenth of the owner's (the whole gave a helper with 10 friends 1.26 × every hour's gold, a third 1.18 ×, a fifth 1.16 ×: every hour's helper has little room))
export const trickHelperXp = (c, tier) => Math.round(100 * TRICK.helper * trickOwnerXp(c, tier)) / 100;
export const trickHelperGold = (c, pay) => Math.round(TRICK.helper * trickOwnerGold(c, pay));
export const trickOwnerXp = (c, tier) => Math.round(100 * TRICK.xp * xpOf(c.xp, tier)) / 100;
export const trickSenderXp = (c, tier) => Math.round(100 * TRICK.senderXp * xpOf(c.xp, tier)) / 100;
export const trickOwnerGold = (c, pay) => Math.min(Math.round(TRICK.worth * c.fruit * c.sell), Math.round(TRICK.ownerPay * pay));
export const trickSenderGold = (pay) => Math.round(TRICK.senderPay * pay);
// (stage 5c3: mosquitoes the same way, timed by an animal's seconds a good (its G): TRICK's times and shares; an animal's
// own XP (its kind's `xp`: its grade's XP an hour over G) and worth (one good's sell) in the crop's place; a mosquito
// priced as a weed)
export const MOSQUITO = { window: TRICK.window, speed: TRICK.speed };
export const mosquitoOwnerXp = (k) => Math.round(100 * TRICK.xp * k.xp) / 100;
export const mosquitoSenderXp = (k) => Math.round(100 * TRICK.senderXp * k.xp) / 100;
export const mosquitoOwnerGold = (k, pay) => Math.min(Math.round(TRICK.worth * k.sell), Math.round(TRICK.ownerPay * pay));
// (a friend waving them off for you: a tenth of the owner's (update 61's farm_wave: rounded after the owner's))
export const mosquitoHelperXp = (k) => Math.round(100 * TRICK.helper * mosquitoOwnerXp(k)) / 100;
export const mosquitoHelperGold = (k, pay) => Math.round(TRICK.helper * mosquitoOwnerGold(k, pay));
// (stage 3c: inviting a Sunrise friend to the farm: a reward once they've played their farm on INVITE_DAYS days and you're
// real friends, at most INVITES_MAX; at most INVITES_OPEN waiting at once. The welcome back: away WELCOME_AWAY days,
// once a month: 6 of the newest once-a-day seed and a bag of fertiliser)
export const INVITE_BAGS = 2;
export const INVITE_GEMS = 10;
export const INVITES_MAX = 5;
export const INVITES_OPEN = 20;
export const INVITE_DAYS = 3;
export const WELCOME_AWAY = 14;
export const WELCOME_SEEDS = 6;
export const WELCOME_BAGS = 1;

// ----- Land: 6 plots to start, 24 at most; each from a level, for farm gold -----
export const START_PLOTS = 6;
export const MAX_PLOTS = 24;
export const PLOT_LEVEL = [0, 0, 0, 0, 0, 0, 0, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23, 25, 28, 31, 34, 37, 40, 44];
const PLOT_PAYBACK = (n) => 1 + (n - 7) * 1.5; // (days of the plot's own crop to pay for it: 1 for plot 7, 26.5 for 24)
export const plotPrice = (n) => nice(PLOT_PAYBACK(n) * 24 * rateOf(Math.min(PLOT_LEVEL[n], 10))); // (priced on grade 1: stage 2 has only grade-1 crops)
// ----- Stage 4e: the big bed and giant crops (the product owner: "Own big bed", "Giant crops", "Buy it, beside the
// field", "Farm gold"). A day of a once-a-day child's whole farm at a level: every plot open by then, a day of its rate
export const dayGold = (level) => plotsAt(level) * 24 * rateOf(level);
// Giants: a list of their own (never in CROPS). Each takes a week; its harvest is its base crop's fruit, as many as make
// its profit a week about one day of a once-a-day child's whole farm at its level; its seed (farm gold) a third of that
// harvest's sale at most. Their rows: `fruit` the base fruit a harvest gives, `sell` the base's own price -----
const GIANT_LIST = [
  // [id, name, base, size (plots a side), level]
  ["veg.giant_pumpkin", "Giant pumpkin", "veg.pumpkin", 2, 30],
  ["fruit.giant_watermelon", "Giant watermelon", "fruit.watermelon", 3, 36],
  ["flower.giant_sunflower", "Giant sunflower", "flower.sunflower", 4, 45],
];
export const GIANTS = GIANT_LIST.map(([id, name, base, size, level]) => {
  const b = CROPS.find((c) => c.id === base);
  const week = priced([id, name, level, "week", 1, 4]);
  const want = 1.5 * dayGold(level); // (the sale: profit (a day's farm) and its seed (half of that) together)
  const fruit = Math.round(want / b.sell);
  const sale = fruit * b.sell;
  const seed = nice(sale / 3.1);
  return Object.assign({}, week, { id, name, base, size, level, special: "giant", fruit, sell: b.sell, seed, profit: sale - seed, sale });
});
// The big bed: from level 30, its price about 53 days of the giant pumpkin's profit a day: its first giant's sale a week
// after it's bought, it pays back within 60 days
export const BIGBED = { level: 30, plot: 100, price: nice((53 * GIANTS[0].profit) / 7 / 1.02) };

// ----- Stage 5a1: the ranch (the product owner: a paddock beside the field, animals that stay and keep giving, grass a
// crop, goods from the grass you feed: "how much you have, not days"). Grass: a once-a-day crop cut 3 times, never sold,
// GRASS_CUT a cut; each grown animal in the paddock eats the trough's grass continuously at its kind's rate (whole units
// a second) and makes a good every so often, kept till collected. Each kind priced so the plots that grow its grass earn
// (1 + RANCH_PREMIUM) × an ordinary crop at its level; a young animal costs ANIMAL_DAYS days of what it adds (it pays
// back within about 2 weeks of being fed). 5a1 sells chickens and ducks; 5a2's four are here so the prices fit together
// -----
export const RANCH_PREMIUM = tune("RP", 1.0);
export const ANIMAL_DAYS = tune("AD", 6);
export const GRASS_CUT = 12; // (grass a cut: a plot feeds about two chickens)
export const GRASS = Object.assign(priced(["veg.grass", "Grass", RANCH.level, "day", 3, 5]), { special: "feed", fruit: GRASS_CUT, sell: 0 });
// ----- Stage P (the product owner, 25 December 2026: "any plants should be able to be picked by a friend. no
// exception!"; guard berries "each fruit maybe add 1 hour protection… i let you work out this new plant price hours and
// productivity"): every ripe crop picked by friends (rare, precious, giant, special plants, grass, guard berries); a
// guard berry bush from level 8, a once-a-day crop cropped 3 times with a potato's 20 berries a crop, its seed priced as
// any crop of its level and rhythm, its berries never sold (no gold: protection only); each berry an hour friends can't
// pick one crop, counted from ripe (so a once-a-day player's crop that waits 3 hours ripe takes 3) -----
// (the product owner, 25 December 2026, seeing that berries could be saved up in their thousands: "move the guard
// berries to the rare seed place, … only buy one guard berry seed a day, … 4 guard berries" a harvest; then "no limit to
// how much guard berries you can place on your garden bed": in the Shop's Rare tab, one seed a day, 4 berries a crop,
// as many bushes as seeds)
export const GUARD = { level: 8, hour: 3600, harvests: 3, fruit: 4, aDay: 1 };
export const GUARD_BERRY = Object.assign(priced(["fruit.guard_berry", "Guard berries", GUARD.level, "day", GUARD.harvests, 5]), { special: "guard", sell: 0, one: "Guard berry", fruit: GUARD.fruit });
const ANIMAL_LIST = [
  // [kind, name, good (its item), good's name, level, eats (units a second: 60,000 a grass), goods a day]
  // (stage 5a2's task review, M1: every kind eats at most 5 units a second, so 10 animals' grass is at most 6 plots and
  // the ranch stays within about 25% of the field however the player fills the paddock (a good's worth a grass is set by
  // its kind's level alone: the bale and the paddock, fixed by update 49, still hold))
  ["chicken", "Chicken", "goods.egg", "Eggs", 15, 4, 24],
  ["duck", "Duck", "goods.duck_egg", "Duck eggs", 17, 5, 18],
  ["sheep", "Sheep", "goods.wool", "Wool bundles", 20, 5, 8], // (stage F2: eats as a cow, so a sheep earns more a day than a duck)
  ["cow", "Cow", "goods.milk", "Milk bottles", 24, 5, 6],
  ["pig", "Pig", "goods.truffle", "Truffles", 28, 5, 3],
  ["alpaca", "Alpaca", "goods.fleece", "Fleece bundles", 32, 5, 4],
];
const grassADay = (eats) => (eats * 86400) / RANCH.unit; // (grass a grown animal eats in a day)
// (stage F2, the product owner: "every newer animal earns more than the one before", a day and a grass: each kind's goods
// worth at least KIND_STEP more a grass than the kind before it (kinds of one grade would otherwise earn the same))
export const KIND_STEP = 0.03;
const kindsOf = (list, step) => {
  let lastPerGrass = 0;
  return list.map(([kind, name, good, goodName, level, eats, perDay]) => {
    const plots = grassADay(eats) / GRASS_CUT; // (plot-days of grass it eats a day)
    const value = Math.max(plots * 24 * rateOf(level) * (1 + RANCH_PREMIUM), lastPerGrass * (1 + step) * grassADay(eats)); // (its goods a day)
    lastPerGrass = value / grassADay(eats);
    const every = Math.round(86400 / perDay);
    const sell = nice(value / perDay);
    const adds = sell * (86400 / every) - plots * 24 * rateOf(level); // (a day: its goods less its plots' ordinary crop)
    // (stage 5c3: its own XP, for a mosquito's reward: its grade's XP an hour (a crop's: XPH, XG) × its seconds a good, in hours)
    const xp = Math.round(100 * XPH * (1 + XG * (gradeOf(level) - 1)) * (every / 3600)) / 100;
    return { kind, name, good, goodName, level, eats, every, sell, price: nice(ANIMAL_DAYS * adds), adds, grass: grassADay(eats), xp };
  });
};
export const ANIMALS = kindsOf(ANIMAL_LIST, KIND_STEP);
// (updates 49 to 61's kinds, as they ran (the sheep ate 4; no step): their checks and the rooms' prices, frozen at 50's)
export const ANIMALS_50 = kindsOf(ANIMAL_LIST.map((r) => (r[0] === "sheep" ? Object.assign(r.slice(), { 5: 4 }) : r)), 0);
export const ANIMALS_5A1 = 2; // (update 49's kinds: chicken and duck; 5a2 adds the rest)
// (the paddock: from level 15; 4 animals' room at first; its price PADDOCK_DAYS days of 4 chickens' gain; a new one's
// trough holds `start` grass)
export const PADDOCK_DAYS = tune("PD", 20);
export const PADDOCK = { level: RANCH.level, room: RANCH.room, price: nice(PADDOCK_DAYS * 4 * ANIMALS_50[0].adds), start: 30 }; // (update 49's, as it ran)
// (stage 5a2: room, bought in order, each 2 more places in the paddock (4 at first, 10 at most), a thing you see in it
// (its size never changes); each priced PADDOCK_DAYS days of 2 of the best kind open at its level's gain)
export const ANIMALS_5A2 = ANIMALS.length; // (update 50's kinds: all six)
const bestAt = (level) => ANIMALS_50.filter((a) => a.level <= level).pop(); // (stage F2: the rooms' prices frozen at 50's)
export const ROOMS = [
  ["A bigger shelter", 18],
  ["A hay barn", 26],
  ["A second shelter", 34],
].map(([name, level], i) => ({ n: i + 1, name, level, add: 2, price: nice(PADDOCK_DAYS * 2 * bestAt(level).adds), best: bestAt(level).kind }));
// (a bale of grass from the Shop, straight into the trough: priced above what its goods sell for with any animal (a help
// for a player who forgot, never a way to turn gold into more gold))
// (the names an animal can have: chosen from this list, never typed (friends will see them); none a crop's, a special
// plant's or a guard dog's (Biscuit, Pepper, Juniper))
export const RANCH_NAMES = ["Daisy", "Poppy", "Maple", "Hazel", "Willow", "Pebble", "Button", "Sunny", "Bramble", "Nutmeg", "Toffee", "Pip", "Mochi", "Waffle", "Dumpling", "Marble", "Rosie", "Fern", "Tilly", "Bubbles", "Noodle", "Pudding", "Lulu", "Oscar", "Rufus", "Winnie", "Bonnie", "Mabel", "Archie", "Frankie", "Pickle", "Doodle", "Muffin", "Lark", "Sprinkles", "Pumpernickel", "Twig", "Flossie", "Bertie", "Juno"];
// (stage 5a2: fixed at update 49's (already run): the check below keeps it dearer than its goods with every kind)
// (stage F2, the product owner: "make it cheaper"; then "lowest safe price": the lowest that never makes gold with the best
// kind, each good counted as if brushed (1 in 25 giant at 2 ×: BRUSH.chance, checked below), rounded up nicely)
const goodsPerGrass = (a) => (a.sell * 86400) / a.every / a.grass;
export const BALE_49 = { grass: GRASS_CUT, price: 59000 }; // (update 49's, as it ran)
export const BALE = { grass: GRASS_CUT, price: Math.ceil((Math.max(...ANIMALS.map(goodsPerGrass)) * GRASS_CUT * (1 + (1 / 25) * (2 - 1)) * 1.01) / 1000) * 1000 };
// ----- Stage 5b1 (the product owner: a slow grass, so a ranch pays for every way of playing; "giant" a giant good, earned
// by play, its odds shown; acorns from giant goods; the merchant by days you play) -----
// (long grass: a week's crop cut 3 times, each cut a week of grass: a player who comes at weekends or every third day feeds
// a paddock as a daily player does with grass (for whom the two are the same))
export const LONG_GRASS_CUT = 7 * GRASS_CUT;
export const LONG_GRASS = Object.assign(priced(["veg.long_grass", "Long grass", RANCH.level, "week", 3, "5b1"]), { special: "feed", fruit: LONG_GRASS_CUT, sell: 0 });
// (a giant good: each good 1 in 50 when collected, sure when 74 of its kind in a row haven't been (a count per kind: never
// steered onto a dearer kind); it sells for 2 × its good and gives its kind's acorns at once, about the same acorns a
// grass for every kind (a chicken's egg 1 … a pig's truffle 10))
export const GIANT = { chance: 1 / 50, sure: 74, price: 2 };
// (stage 5c1: friends on the ranch: a good made after a friend's brush 1 in 25 giant; the brushing friend's share one of a
// kind's goods every 20 brushes of it (10 gave a helper with 20 friends 1.24 × once a day's gold), the feeding friend's
// a thank-you egg every 10 grass; XP each brush and each grass (hundredths): grow.js's BRUSH (a Node check))
export const BRUSH = { chance: 1 / 25, shareEvery: 20, eggEvery: 10, xp: 0.25, feedXp: 0.1 };
export const giantAverage = () => { let q = 1, e = 0; for (let k = 1; k <= GIANT.sure; k++) { const p = k === GIANT.sure ? 1 : GIANT.chance; e += k * q * p; q *= 1 - p; } return e; }; // (goods a giant, on average: about 39)
const acornsOf = (list) => Object.fromEntries(list.map((a) => [a.kind, Math.max(1, Math.round(((a.eats * a.every) / RANCH.unit) / ((list[0].eats * list[0].every) / RANCH.unit)))]));
export const ACORNS = acornsOf(ANIMALS);
export const ACORNS_51 = acornsOf(ANIMALS_50); // (update 51's, as it ran)
// (the travelling merchant: by days you play: here on 2 of every 3 (today counted once the farm's open); its rare seed (the
// week's kind, 4c's: the visit's crop by a fixed turn) for acorns, as many as acorns allow, one held at a time)
export const MERCHANT = { every: 3, stays: 2, rareAcorns: 90, stay: 48, gapMin: 12, gapMax: 72 }; // (a rare seed about two weeks of a daily player's acorns: at most half the weekly gift's again (golden beans' pace, 4c's); stage M: by the clock, a visit 48 hours, the next 12 to 72 hours after (every and stays: 5b1's days, before update 53))
export const merchantVisit = (p) => ({ here: (p - 1) % MERCHANT.every < MERCHANT.stays, visit: Math.floor((p - 1) / MERCHANT.every) });
// (stage M: the gap before a visit, in hours, even from 12 to 72: from a hash of the visit's number (the server's of the
// farm and the visit: the same however often it's worked out); `salt`: the model's own farm)
const hash01 = (a, b) => {
  let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
};
export const merchantGap = (visit, salt = 0) => MERCHANT.gapMin + (MERCHANT.gapMax - MERCHANT.gapMin) * hash01(visit, salt);
// ----- Stage 5b2: paddock decorations (looks only): each opening at an animal's level, bought once from the merchant
// for acorns and eggs or duck eggs (the goods every ranch has from its start: the model's ranches never keep sheep or
// pigs, so their goods would shut a decoration away); `one`: said in a list ("a flower box", "bunting") -----
export const DECORATIONS = [
  ["flower_box", "Flower box", "a flower box", 15, 60, "goods.egg", 12],
  ["water_tub", "Water tub", "a water tub for the ducks", 17, 75, "goods.duck_egg", 12],
  ["bench", "Bench", "a bench", 20, 90, "goods.egg", 18],
  ["bunting", "Bunting", "bunting", 24, 105, "goods.duck_egg", 18],
  ["scarecrow", "Scarecrow", "a scarecrow", 28, 120, "goods.egg", 24],
  ["weathervane", "Weathervane", "a weathervane", 32, 150, "goods.duck_egg", 24],
].map(([id, name, one, level, acorns, good, goods], i) => ({ id, name, one, level, acorns, good, goods, sort: i + 1 }));
// (the merchant's turn: of `open` (the decorations open to your level, in order) the ones not in `had`, the first after
// `after` (round again from the first; none: the first), never `other` while another is left; null: none left. A
// visit's is fixed when it starts, the next's then too: decoTurn(open, had, this visit's, this visit's))
export function decoTurn(open, had, after, other, all = DECORATIONS) {
  const left = open.filter((d) => !had.includes(d.id));
  const pool = other && left.length > 1 ? left.filter((d) => d.id !== other) : left;
  if (!pool.length) return null;
  const at = after ? (all.find((d) => d.id === after) || {}).sort : undefined;
  return (at === undefined ? pool[0] : pool.find((d) => d.sort > at) || pool[0]).id;
}
export const decosOpen = (level) => DECORATIONS.filter((d) => d.level <= level);
// ----- Stage 5b3a: the merchant's wares (farm things for Build, earned by play: decision 0012): each opening at a level,
// bought once for acorns and eggs or duck eggs, one a visit in turn (decoTurn's rule), or asked for next -----
export const WARES = [
  ["beehive", "garden.farm_beehive", "Straw beehive", "a straw beehive", 16, 100, "goods.egg", 15],
  ["farm_sign", "garden.farm_sign", "Farm sign", "a farm sign", 19, 110, "goods.duck_egg", 15],
  ["hay_cart", "garden.farm_hay_cart", "Hay cart", "a hay cart", 22, 130, "goods.egg", 20],
  ["dovecote", "garden.farm_dovecote", "Dovecote", "a dovecote", 26, 150, "goods.duck_egg", 20],
  ["stone_well", "garden.farm_well", "Stone well", "a stone well", 30, 170, "goods.egg", 25],
  ["wind_pump", "garden.farm_wind_pump", "Garden wind pump", "a garden wind pump", 34, 200, "goods.duck_egg", 25],
].map(([id, item, name, one, level, acorns, good, goods], i) => ({ id, item, kind: "thing", name, one, level, acorns, good, goods, sort: i + 1 }));
// (stage 5b3b: the rare looks: a young animal of its kind with its own colouring, the same goods at the same pace; for its
// acorns and its kind's own farm-gold price (never cheaper than an ordinary one), no goods; outside the 30 animals' cap;
// in the turn after the things (sort 7 to 12); its item the animal's kind; each from at least its kind's level)
export const LOOKS = [
  ["speckled_hen", "chicken", "Speckled hen", "a speckled hen", 16, 100],
  ["blue_duck", "duck", "Blue duck", "a blue duck", 18, 110],
  ["black_sheep", "sheep", "Black sheep", "a black sheep", 22, 130],
  ["ginger_cow", "cow", "Ginger cow", "a ginger cow", 26, 150],
  ["spotted_pig", "pig", "Spotted pig", "a spotted pig", 30, 170],
  ["chocolate_alpaca", "alpaca", "Chocolate alpaca", "a chocolate alpaca", 34, 200],
].map(([id, animal, name, one, level, acorns], i) => ({ id, item: "animal." + animal, kind: "look", name, one, level, acorns, good: null, goods: null, sort: WARES.length + i + 1 }));
export const THINGS = WARES.slice();
WARES.push(...LOOKS);
export const lookGold = (x) => ANIMALS.find((k) => "animal." + k.kind === x.item).price; // (a look's farm gold: its kind's price)
export const waresOpen = (level) => WARES.filter((x) => x.level <= level);

// ----- Land tiers (stage 4): each plot upgraded in order; our names -----
export const TIERS = [
  { name: "Ordinary soil", level: 0, crop: 1, time: 1, xp: 1, luck: 1, beans: 0 },
  { name: "Rich soil", level: 20, crop: 2, time: 1, xp: 1, luck: 1, beans: 0 },
  { name: "Dark loam", level: 35, crop: 3, time: 1, xp: 1.05, luck: 1, beans: 0 },
  { name: "Golden soil", level: 50, crop: 4, time: 0.97, xp: 1.1, luck: 1.05, beans: 0 },
  { name: "Blue crystal soil", level: 70, crop: 4.5, time: 0.94, xp: 1.2, luck: 1.15, beans: 1 },
  { name: "Purple crystal soil", level: 90, crop: 5, time: 0.9, xp: 1.3, luck: 1.25, beans: 2 },
];
const TIER_PAYBACK = [0, 40, 80, 120, 260, 320]; // (days of the extra crop to pay for it: the tiers are the farm's big
// gold sink, something to save for after the plots (the PRD review: gold piles up without one))
export const tierPrice = (t) => nice(TIER_PAYBACK[t] * 24 * rateOf(TIERS[t].level) * (TIERS[t].crop - TIERS[t - 1].crop));

// ----- Luck (stage 4): mutations at harvest; chances × the soil's luck -----
export const MUTATIONS = [
  { id: "plump", name: "Plump", what: "sells for ×2", words: "sells for twice as much", chance: 0.03, price: 2, qty: 1 },
  { id: "glowing", name: "Glowing", what: "sells for ×3", words: "sells for three times as much", chance: 0.01, price: 3, qty: 1 },
  { id: "bountiful", name: "Bountiful", what: "×2 fruit", words: "Double harvest!", chance: 0.03, price: 1, qty: 2 },
  { id: "abundant", name: "Abundant", what: "×3 fruit", words: "Triple harvest!", chance: 0.01, price: 1, qty: 3 },
];
// (the luck a harvest gets from its roll (0 to 1): each chance × the soil's luck, in this order; none for a crop under
// half an hour (seconds))
export function luckOf(roll, tier, seconds, more = 1) {
  if (seconds < LUCK_FROM * 60) return null;
  const luck = TIERS[tier].luck * more; // (stage S: the clover patch's × 1.5 on the crops beside it)
  for (const m of MUTATIONS) {
    if (roll < m.chance * luck) return m;
    roll -= m.chance * luck;
  }
  return null;
}
// (one fruit sum: round(fruit × the soil's crop) first, then the care's loss (5% a problem left, at most 25%, rounded))
export const baseOf = (fruit, tier, problems) => {
  const f = Math.round(fruit * TIERS[tier].crop);
  return f - Math.round((f * Math.min(Math.round(LOSS_MAX * 100), problems * Math.round(PROBLEM_LOSS * 100))) / 100);
};
// (the XP a harvest gives on a soil: to a hundredth)
export const xpOf = (xp, tier) => Math.round(100 * xp * TIERS[tier].xp) / 100;
// (the next plot for better soil: the lowest tier first, then the lowest plot number)
export const nextSoilPlot = (plots) => plots.reduce((a, q) => (!a || q.tier < a.tier ? q : a), null);
export const GOLDEN = 0.01; // (a rare seed's crop turning golden: its fruit sells for golden beans)
export const GOLDEN_BEANS = 2; // (golden beans a golden crop)
export const RARE_SEEDS_A_WEEK = 1; // (rare seeds earned in play (tasks, the day's gift, trips): about one a week; never sold for gems)
// Golden beans come by play only: golden crops (rare, above) and fixed rewards: 1 a week from level 40 (main tasks,
// collections, events), so the top tiers never wait on gems (checked over 3 years)
export const BEANS_A_WEEK = 1;
// (stage 4c: golden's promise (the product owner: "Guarantee, shown"): every 20th rare harvest without a golden is golden;
// the rare seed and the level-40 bean wait 4 weeks in the gift)
export const GOLDEN_SURE = 20;
export const RARE_WAIT_DAYS = 28;
// (the week's rare seed: the crops of a day or longer that crop once, open to you, in (level, list) order, by the week's
// number round them: no dice)
export const RARE_RHYTHMS = ["day", "day2", "day3", "week"];
export function rareCropOf(dayNumber, level, upTo = ON_SALE) { // (upTo: the grades on sale then (an older update's checks))
  const list = CROPS.filter((c) => RARE_RHYTHMS.includes(c.rhythm) && c.harvests === 1 && c.level <= level && c.stage <= upTo)
    .map((c) => ({ c, i: CROPS.indexOf(c) })).sort((a, b) => a.c.level - b.c.level || a.i - b.i).map((x) => x.c);
  return list[Math.floor(dayNumber / 7) % list.length];
}
// (stage 4c: collections, each claimed once; none needs a golden crop: "grown" means harvested once; find:<luck> a luck
// found on any crop, find:rare a rare crop harvested)
export const COLLECTIONS = [
  { n: 1, name: "First crops", needs: ["veg.radish", "veg.potato", "veg.carrot", "veg.cress", "flower.sunflower"], gems: 0, bags: 3, beans: 0 },
  { n: 2, name: "Kitchen garden", needs: ["veg.cabbage", "veg.lettuce", "fruit.tomato", "veg.spring_onion", "veg.onion", "veg.garlic"], gems: 20, bags: 0, beans: 0 },
  { n: 3, name: "Berries", needs: ["fruit.strawberry", "fruit.blueberry", "fruit.raspberry", "fruit.grape"], gems: 0, bags: 0, beans: 1 },
  { n: 4, name: "Flowers", needs: ["flower.tulip", "flower.sunflower", "flower.rose", "flower.lily"], gems: 20, bags: 0, beans: 0 },
  { n: 5, name: "Big fruit", needs: ["veg.pumpkin", "fruit.watermelon", "veg.squash", "fruit.melon"], gems: 0, bags: 0, beans: 1 },
  { n: 6, name: "Fields", needs: ["veg.corn", "veg.wheat", "veg.sugar_cane"], gems: 0, bags: 3, beans: 0 },
  { n: 7, name: "Lucky finds", needs: ["find:plump", "find:glowing", "find:bountiful", "find:abundant"], gems: 0, bags: 0, beans: 1 },
  { n: 8, name: "A rare harvest", needs: ["find:rare"], gems: 10, bags: 0, beans: 0 },
  // (stage 4d: the three precious crops harvested: 2 of their beans back, so trying them all costs less)
  { n: 9, name: "Precious", needs: ["fruit.dusk_melon", "flower.glass_rose", "fruit.wishing_berry"], gems: 0, bags: 0, beans: 2 },
  // (stage 5d: grade 4's two; the later, harder set (two short crops, asparagus at 52) the golden bean)
  { n: 10, name: "Warm fields", needs: ["veg.rice", "flower.cotton", "fruit.pineapple", "fruit.avocado"], gems: 20, bags: 0, beans: 0 },
  { n: 11, name: "Market stall", needs: ["veg.eggplant", "flower.lavender", "veg.leek", "veg.asparagus"], gems: 0, bags: 0, beans: 1 },
  // (stage 6b2: the eight travel crops, each grown once: a golden bean, as Market stall's)
  { n: 12, name: "Travellers' garden", needs: ["veg.sea_kale", "fruit.cloudberry", "flower.bluebell", "fruit.cape_gooseberry", "veg.wasabi", "flower.flax", "fruit.passion_fruit", "fruit.prickly_pear"], gems: 0, bags: 0, beans: 1 },
  // (stage 6d: grade 5's two; the later, larger set the golden bean)
  { n: 13, name: "Orchard", needs: ["fruit.peach", "fruit.pomegranate", "fruit.fig", "fruit.cherry"], gems: 20, bags: 0, beans: 0 },
  { n: 14, name: "Sunny garden", needs: ["veg.ginger", "fruit.kiwi", "flower.orchid", "veg.taro", "fruit.mango"], gems: 0, bags: 0, beans: 1 },
  // (stage 7d: grade 6's two; 7e: grade 7's: the first 20 gems, the later, larger set the golden bean, as 6d's)
  { n: 15, name: "Tropics", needs: ["fruit.coconut", "fruit.papaya", "fruit.macadamia", "fruit.lychee"], gems: 20, bags: 0, beans: 0 },
  { n: 16, name: "Garden pond", needs: ["flower.peony", "veg.tea", "veg.bamboo", "veg.artichoke", "flower.lotus"], gems: 0, bags: 0, beans: 1 },
  { n: 17, name: "Spice market", needs: ["veg.coffee", "veg.vanilla", "veg.ginseng", "fruit.cocoa", "flower.saffron"], gems: 20, bags: 0, beans: 0 },
  { n: 18, name: "Last harvest", needs: ["veg.yam", "flower.cherry_blossom", "fruit.starfruit", "fruit.olive", "flower.moonflower"], gems: 0, bags: 0, beans: 1 },
];
export const COLLECTIONS_44 = 8; // (update 44's rows: the first 8; 45 adds the ninth)
export const COLLECTIONS_45 = 9; // (update 45's one; 62 adds the tenth and eleventh)
export const COLLECTIONS_62 = 11; // (update 62's two; 66 adds the twelfth)
export const COLLECTIONS_66 = 12; // (update 66's one; 72 adds the thirteenth and fourteenth)
export const COLLECTIONS_72 = 14; // (update 72's two; 80 adds grade 6's two)
export const COLLECTIONS_80 = 16; // (update 80's two; 81 adds grade 7's)
export const COLLECTIONS_81 = 18; // (update 81's two)
export const collectionRows = (upTo = COLLECTIONS.length) => COLLECTIONS.slice(0, upTo).map((c) => ({ n: c.n, name: c.name, needs: c.needs.join(","), gems: c.gems, bags: c.bags, beans: c.beans }));
export const BEANS_FROM = 40;
// ----- Stage 7a: achievements: 24 of three stars, counted for life (nothing a minute crop pumps: harvests only of crops of
// half an hour or more; never plantings, things sold, button presses, days played, golden crops, picking or tricks) -----
// [n, group, name, what (the server's count), the three stars' targets, opens (the level its part of the farm opens),
// words (what's counted)]
export const ACH_GROUPS = [["fields", "Fields"], ["growing", "Growing"], ["luck", "Luck"], ["ranch", "Ranch"], ["trips", "Trips"], ["friends", "Friends"]];
export const ACHIEVEMENTS = [
  [1, "fields", "Harvester", "harvest30", [100, 1000, 10000], 1, "crops of half an hour or more harvested"],
  [2, "fields", "Busy farmer", "tasks", [20, 300, 1500], 1, "daily tasks done"],
  [3, "fields", "Well fed", "feed", [10, 100, 500], 1, "bags of fertiliser used"],
  [4, "fields", "Many kinds", "kinds", [10, 25, 45], 1, "kinds of crop grown"],
  [5, "growing", "Landholder", "plots", [12, 18, 24], 1, "plots"],
  [6, "growing", "Good soil", "soil", [5, 24, 96], 20, "soil steps on your plots"],
  [7, "growing", "Farmer", "level", [10, 30, 60], 1, "your level"],
  [8, "growing", "Special plants", "special", [1, 2, 5], 10, "special plants' challenges done"],
  [9, "luck", "Lucky", "lucky", [10, 100, 1000], 1, "lucky harvests (plump, glowing, bountiful, abundant)"],
  [10, "luck", "Rare grower", "rare", [1, 10, 100], 1, "rare crops harvested"],
  [11, "luck", "Collector", "collections", [2, 6, 12], 1, "collections finished"],
  [12, "luck", "Giant grower", "giant", [1, 10, 60], 30, "giant crops harvested"],
  [13, "ranch", "Rancher", "collect", [200, 3000, 50000], 15, "goods collected"],
  [14, "ranch", "Haymaker", "grass", [10, 100, 1000], 15, "grass and long grass harvested"],
  [15, "ranch", "Many goods", "goods", [2, 4, 6], 15, "kinds of goods collected"],
  [16, "ranch", "Merchant's friend", "merchant", [1, 6, 12], 15, "the merchant's decorations and things for Build you have"],
  [17, "trips", "Wanderer", "trip_hours", [100, 1200, 7500], 10, "hours your pet's been away"],
  [18, "trips", "Postcard album", "postcards", [8, 24, 40], 10, "postcards found"],
  [19, "trips", "Souvenir shelf", "souvenirs", [1, 12, 32], 10, "souvenirs found"],
  [20, "trips", "Seen it all", "places", [1, 4, 8], 10, "places with every postcard found"],
  [21, "friends", "Helping hand", "help", [20, 200, 1000], 1, "weeds, bugs and dry patches fixed on friends' crops"],
  [22, "friends", "Animal helper", "ranch_help", [10, 100, 500], 1, "times you helped friends' animals (a brush, a cloud waved off, a grass given)"],
  [23, "friends", "Postcard swapper", "swaps", [1, 10, 30], 10, "postcards swapped with friends"],
  [24, "friends", "Travel buddies", "together", [1, 10, 30], 10, "trips together"],
].map(([n, group, name, what, stars, opens, words]) => ({ n, group, name, what, stars, opens, words, sort: n }));
// (what the model doesn't play, so their targets are set by hand: the friends' four, and the kinds and collections (the
// model's players plant only their best-paying crop))
export const ACH_BY_HAND = ["kinds", "collections", "help", "ranch_help", "swaps", "together"];
export const ACH_GEMS = [3, 5, 10]; // (★, ★★, ★★★: 18 an achievement, 432 in all)
// (a star's farm gold: the level's daily-task gold (an hour of 6 plots' profit) × the star, at the level when it's claimed)
export const achGold = (level, star) => taskGold(level) * star;
// (three trophies for Build, by the stars claimed in all: the 20 achievements without friends give 60)
export const TROPHIES = [
  { id: "bronze", item: "garden.trophy_bronze", name: "Bronze trophy", stars: 10 },
  { id: "silver", item: "garden.trophy_silver", name: "Silver trophy", stars: 30 },
  { id: "gold", item: "garden.trophy_gold", name: "Gold trophy", stars: 48 },
];
// ----- Stage 7b: decorating your field: four fixed spots, three styles each, bought once with farm gold in any order
// once its level's reached; the price about 5, 20 and 60 days of a once-a-day player's gold at its level (the checks
// below); 7b1's first four (update 74), 7b2's eight after them (sort kept) -----
export const FIELD_SPOTS = [["path", "Path"], ["arch", "Arch"], ["caps", "Post caps"], ["border", "Border"]];
export const FIELD_DECOS = [
  ["path_gravel", "path", 1, "Gravel path", 15, 2000000],
  ["arch_wood", "arch", 1, "Wooden arch", 18, 2500000],
  ["caps_acorn", "caps", 1, "Carved acorn caps", 20, 3000000],
  ["border_marigold", "border", 1, "Marigold border", 22, 3500000],
  ["path_shell", "path", 2, "Crushed shell path", 35, 20000000],
  ["arch_wisteria", "arch", 2, "Wisteria arch", 38, 22000000],
  ["caps_copper", "caps", 2, "Copper caps with weathervanes", 40, 24000000],
  ["border_lavender", "border", 2, "Lavender border", 42, 26000000],
  ["path_brick", "path", 3, "Red brick path", 55, 120000000],
  ["arch_lantern", "arch", 3, "Lantern arch", 58, 130000000],
  ["caps_lantern", "caps", 3, "Little lantern caps", 60, 140000000],
  ["border_tulip", "border", 3, "Tulip and daisy border", 62, 150000000],
].map(([id, spot, style, name, level, price], i) => ({ id, spot, style, name, level, price, sort: i + 1 }));
export const FIELD_DECOS_74 = 4; // (update 74's: each spot's first style; 75 adds the other eight)
export const FIELD_DECOS_75 = 12;
export const fieldDecoRows = (upTo = FIELD_DECOS.length) => FIELD_DECOS.slice(0, upTo).map((d) => ({ id: d.id, spot: d.spot, style: d.style, name: d.name, level: d.level, price: d.price, sort: d.sort }));
// ----- Stage 7c: events (R31): a fixed calendar, the same for everyone, each back every year; its two crops (rows of their
// own, special "event": never in a list of crops on sale), planted only while it's on, priced by your grade (the best
// crop of the same rhythm open at your level, else that rhythm's first); each harvest's red lanterns; the free pass's ten
// steps by red lanterns earned in all; the stall; what's left turned into farm gold at the end -----
export const EVENTS = [
  { id: "lunar_2027", kind: "lunar", name: "Lunar New Year", year: 2027, first: "2027-02-06", last: "2027-02-20", level: 5, sort: 1 },
  { id: "lunar_2028", kind: "lunar", name: "Lunar New Year", year: 2028, first: "2028-01-26", last: "2028-02-09", level: 5, sort: 2 },
  // (update 82, the full review: "Back every year" with rows behind it: each year's first day to its fifteenth, to 2036)
  { id: "lunar_2029", kind: "lunar", name: "Lunar New Year", year: 2029, first: "2029-02-13", last: "2029-02-27", level: 5, sort: 3 },
  { id: "lunar_2030", kind: "lunar", name: "Lunar New Year", year: 2030, first: "2030-02-03", last: "2030-02-17", level: 5, sort: 4 },
  { id: "lunar_2031", kind: "lunar", name: "Lunar New Year", year: 2031, first: "2031-01-23", last: "2031-02-06", level: 5, sort: 5 },
  { id: "lunar_2032", kind: "lunar", name: "Lunar New Year", year: 2032, first: "2032-02-11", last: "2032-02-25", level: 5, sort: 6 },
  { id: "lunar_2033", kind: "lunar", name: "Lunar New Year", year: 2033, first: "2033-01-31", last: "2033-02-14", level: 5, sort: 7 },
  { id: "lunar_2034", kind: "lunar", name: "Lunar New Year", year: 2034, first: "2034-02-19", last: "2034-03-05", level: 5, sort: 8 },
  { id: "lunar_2035", kind: "lunar", name: "Lunar New Year", year: 2035, first: "2035-02-08", last: "2035-02-22", level: 5, sort: 9 },
  { id: "lunar_2036", kind: "lunar", name: "Lunar New Year", year: 2036, first: "2036-01-28", last: "2036-02-11", level: 5, sort: 10 },
];
export const EVENTS_76 = 2; // (update 76's: 2027 and 2028; 82 adds 2029 to 2036)
// (stage 7f: the year's animal, the Chinese calendar's twelve by their English names (2020 the rat), and the year's
// lantern for Build that step 10 gives; on Lunar New Year's rows only)
export const ZODIAC = ["rat", "ox", "tiger", "rabbit", "dragon", "snake", "horse", "goat", "monkey", "rooster", "dog", "pig"];
export const zodiacOf = (year) => ZODIAC[(((year - 2020) % 12) + 12) % 12];
for (const e of EVENTS) if (e.kind === "lunar") Object.assign(e, { animal: zodiacOf(e.year), thing: "garden.event_zodiac_" + zodiacOf(e.year) });
export const LANTERN_PRICE = 150; // (an earlier year's lantern at the stall, once each: as the post)
export const EVENT_CROPS = [
  { id: "fruit.mandarin", name: "Mandarins", kind: "lunar", rhythm: "day", label: "once a day", grow: 1260, fruit: 20, lanterns: 4, xp: 72, sort: 1 },
  { id: "flower.plum_blossom", name: "Plum blossom", kind: "lunar", rhythm: "h2", label: "back in a couple of hours", grow: 105, fruit: 10, lanterns: 1, xp: 5, sort: 2 },
];
// (stage 7c2a: the premium side's special limited plants (decision 0013): unlocked by a premium step, their seeds bought
// with farm gold while it's on; each its free twin's numbers exactly (grow, fruit, red lanterns, XP; its price the
// same): gems buy a look, never more gold or red lanterns a plot)
const premiumTwin = (id, name, twin, sort) => Object.assign({}, EVENT_CROPS.find((c) => c.id === twin), { id, name, sort, premium: true, twin });
EVENT_CROPS.push(premiumTwin("fruit.dragon_fruit", "Lunar dragon fruit tree", "fruit.mandarin", 3), premiumTwin("flower.moon_cake_blossom", "Moon cake blossom", "flower.plum_blossom", 4));
export const EVENT_CROPS_76 = 2; // (update 76's: the free side's two; 78 adds the premium two)
// (the ten steps: red lanterns earned in all, each its fixed reward: what, how many (gold: the level's task gold times n))
export const EVENT_STEPS = [[10, "seeds", 6], [25, "bags", 3], [45, "gold", 3], [70, "gems", 10], [95, "acorns", 40], [120, "gold", 6], [145, "gems", 10], [165, "bags", 3], [185, "gems", 30], [200, "deco", "border_redlantern"]]
  .map(([lanterns, what, n], i) => ({ kind: "lunar", step: i + 1, lanterns, what, n: typeof n === "number" ? n : 1, item: typeof n === "string" ? n : null }));
// (the stall: red lanterns for things, as often as you like (the post once: an earned thing); its own crop's seeds dearer
// than the red lanterns their harvests give)
export const EVENT_WARES = [
  { kind: "lunar", ware: "bags", name: "3 bags of fertiliser", lanterns: 20, what: "bags", n: 3, item: null, once: false, sort: 1 },
  { kind: "lunar", ware: "acorns", name: "40 acorns", lanterns: 60, what: "acorns", n: 40, item: null, once: false, sort: 2 },
  { kind: "lunar", ware: "rare", name: "A rare seed", lanterns: 120, what: "rare", n: 1, item: null, once: false, sort: 3 },
  { kind: "lunar", ware: "post", name: "A red lantern post for Build", lanterns: 150, what: "thing", n: 1, item: "garden.event_lantern_post", once: true, sort: 4 },
  // (the plan's mandarin seeds (the stage review): 5 red lanterns a seed, its harvest 4: they never make more red lanterns)
  { kind: "lunar", ware: "seeds", name: "5 mandarin seeds", lanterns: 25, what: "seeds", n: 5, item: "fruit.mandarin", once: false, sort: 5 },
  // (stage 7f, the product owner: an earlier year's lantern you don't have, once each: a row a year on the page)
  { kind: "lunar", ware: "zodiac", name: "An earlier year's lantern", lanterns: LANTERN_PRICE, what: "zodiac", n: 1, item: null, once: false, sort: 6 },
];
// (the field decoration it gives: the Border spot's fourth style, never sold)
// (its price never paid (farm_field_deco_buy refuses an event's style); so high a page from before 7c1 shows its Buy greyed)
export const EVENT_DECOS = [
  { id: "border_redlantern", spot: "border", style: 4, name: "Red lantern border", level: 5, price: 1e12, sort: 13, event: "lunar" },
  // (stage 7c2a: the premium side's step 6: the Arch spot's fourth style)
  { id: "arch_moongate", spot: "arch", style: 4, name: "Red moon gate", level: 5, price: 1e12, sort: 14, event: "lunar" },
];
export const EVENT_DECOS_76 = 1;
// (stage 7c2a: the premium side (the PRD's "The contract: stage 7c2"): 300 gems, once an event, earned gems only; its
// rewards on steps 2 to 10 (each step's own key: claimed apart from the free side); what: crop (a plant unlocked for
// good), field (a field style), deco (a paddock decoration: 7c2b's, update 79), thing (for Build), coat (a coat for an
// animal you have, unlocked for good))
export const EVENT_PREMIUM = { kind: "lunar", gems: 300, rows: 6 };
// (stage 7g1: each kind of event its own token (a money of its own, its words), the crop its token's farm gold follows
// at the end (a quarter of that crop's sale), its premium side's rows and price: the server's farm_event_kinds)
export const EVENT_KINDS = [
  { kind: "lunar", money: "red_lanterns", token_one: "red lantern", token_many: "red lanterns", gold_crop: "fruit.mandarin", premium_rows: EVENT_PREMIUM.rows, premium_gems: EVENT_PREMIUM.gems, sort: 1 },
];
export const eventKind = (kind) => EVENT_KINDS.find((k) => k.kind === kind) || EVENT_KINDS[0];
// ----- Stage 7g2: Mid-Autumn, the second event (the product owner, 29 December 2026: all of Lunar New Year's shape; moon
// lanterns; pomelos and osmanthus; a rabbit lantern a year in a new colour) -----
EVENT_KINDS.push({ kind: "midautumn", money: "moon_lanterns", token_one: "moon lantern", token_many: "moon lanterns", gold_crop: "fruit.pomelo", premium_rows: 6, premium_gems: 300, sort: 2 });
// (the festival's day each year (the 15th of the eighth month): its 15 days with that day in the middle)
export const MID_AUTUMN_DAYS = { 2027: "2027-09-15", 2028: "2028-10-03", 2029: "2029-09-22", 2030: "2030-09-12", 2031: "2031-10-01", 2032: "2032-09-19", 2033: "2033-09-08", 2034: "2034-09-27", 2035: "2035-09-16", 2036: "2036-10-04" };
// (the yearly rabbit lantern's twelve colours, 2027 jade, round again: the server's trigger the same)
export const RABBIT_COLOURS = ["jade", "silver", "gold", "rose", "sky", "violet", "coral", "teal", "amber", "indigo", "ruby", "lilac"];
export const rabbitOf = (year) => RABBIT_COLOURS[(((year - 2027) % 12) + 12) % 12];
const isoPlus = (iso, d) => new Date(Date.parse(iso) + d * 86400000).toISOString().slice(0, 10);
Object.entries(MID_AUTUMN_DAYS).forEach(([y, day], i) => EVENTS.push({ id: "midautumn_" + y, kind: "midautumn", name: "Mid-Autumn", year: Number(y), first: isoPlus(day, -7), last: isoPlus(day, 7), level: 5, sort: 11 + i, colour: rabbitOf(Number(y)), thing: "garden.event_rabbit_" + rabbitOf(Number(y)) }));
// (its crops: the pomelos as the mandarins (once a day, 4 moon lanterns a harvest), the osmanthus as the plum blossom)
EVENT_CROPS.push(
  { id: "fruit.pomelo", name: "Pomelos", kind: "midautumn", rhythm: "day", label: "once a day", grow: 1260, fruit: 20, lanterns: 4, xp: 72, sort: 5 },
  { id: "flower.osmanthus", name: "Osmanthus", kind: "midautumn", rhythm: "h2", label: "back in a couple of hours", grow: 105, fruit: 10, lanterns: 1, xp: 5, sort: 6 },
);
// (its ten steps: Lunar New Year's, step 10 the osmanthus border; its stall: the same, its own post and seeds)
EVENT_STEPS.push(...EVENT_STEPS.filter((x) => x.kind === "lunar").map((x) => Object.assign({}, x, { kind: "midautumn", item: x.what === "deco" ? "border_osmanthus" : x.item })));
EVENT_WARES.push(
  { kind: "midautumn", ware: "bags", name: "3 bags of fertiliser", lanterns: 20, what: "bags", n: 3, item: null, once: false, sort: 1 },
  { kind: "midautumn", ware: "acorns", name: "40 acorns", lanterns: 60, what: "acorns", n: 40, item: null, once: false, sort: 2 },
  { kind: "midautumn", ware: "rare", name: "A rare seed", lanterns: 120, what: "rare", n: 1, item: null, once: false, sort: 3 },
  { kind: "midautumn", ware: "post", name: "A moon lantern post for Build", lanterns: 150, what: "thing", n: 1, item: "garden.event_moon_post", once: true, sort: 4 },
  { kind: "midautumn", ware: "seeds", name: "5 pomelo seeds", lanterns: 25, what: "seeds", n: 5, item: "fruit.pomelo", once: false, sort: 5 },
  { kind: "midautumn", ware: "zodiac", name: "An earlier year's rabbit lantern", lanterns: LANTERN_PRICE, what: "zodiac", n: 1, item: null, once: false, sort: 6 },
);
EVENT_DECOS.push({ id: "border_osmanthus", spot: "border", style: 5, name: "Osmanthus border", level: 5, price: 1e12, sort: 15, event: "midautumn" });
export const EVENT_PREMIUM_STEPS = [
  [2, "crop", "fruit.dragon_fruit"],
  [4, "crop", "flower.moon_cake_blossom"],
  [6, "field", "arch_moongate"],
  [10, "thing", "garden.event_lion"],
  [10, "coat", "new_year_coat"],
  [8, "deco", "lanterns_red"], // (stage 7c2b, update 79: the paddock's lanterns, the last row)
].map(([step, what, item], i) => ({ kind: "lunar", step, what, item, sort: i + 1 }));
export const EVENT_PREMIUM_STEPS_78 = 5; // (update 78's: 79 adds the lanterns)
// (stage 7c2b: the premium side's paddock decoration: a paddock decoration of its own (`event`: never the merchant's,
// never "Merchant's friend"), on the shelter's front gable)
export const EVENT_PADDOCK_DECOS = [{ id: "lanterns_red", name: "Red paper lanterns", one: "red paper lanterns", level: 5, acorns: 0, good: "goods.egg", goods: 1, sort: 7, event: "lunar" }];
// (the coats: a look you put on an animal you have (never a new animal: within the paddock's room, nothing more made))
export const COATS = [{ id: "new_year_coat", animal: "sheep", name: "New Year coat", words: "red wool with gold dots and gold hooves" }];
// ----- Stage 7g3: Mid-Autumn's premium side (the same rules as Lunar New Year's: 300 earned gems, once an event): its two
// fantasy twins (each its free twin's numbers exactly), the jade rabbit caps for the field, a jade rabbit with its mortar
// for Build, the moonlight coat for an alpaca, a string of paper moons for the paddock -----
EVENT_CROPS.push(premiumTwin("fruit.moonlit_pomelo", "Moonlit pomelo tree", "fruit.pomelo", 7), premiumTwin("flower.moon_palace_osmanthus", "Moon palace osmanthus", "flower.osmanthus", 8));
EVENT_DECOS.push({ id: "caps_rabbit", spot: "caps", style: 4, name: "Jade rabbit caps", level: 5, price: 1e12, sort: 16, event: "midautumn" });
EVENT_PREMIUM_STEPS.push(...[
  [2, "crop", "fruit.moonlit_pomelo"],
  [4, "crop", "flower.moon_palace_osmanthus"],
  [6, "field", "caps_rabbit"],
  [10, "thing", "garden.event_mortar_rabbit"],
  [10, "coat", "moonlight_coat"],
  [8, "deco", "paper_moons"],
].map(([step, what, item], i) => ({ kind: "midautumn", step, what, item, sort: i + 1 })));
COATS.push({ id: "moonlight_coat", animal: "alpaca", name: "Moonlight coat", words: "silver-blue fleece starred with white and silver hooves" });
EVENT_PADDOCK_DECOS.push({ id: "paper_moons", name: "Paper moons", one: "a string of paper moons", level: 5, acorns: 0, good: "goods.egg", goods: 1, sort: 8, event: "midautumn" });
// (an event crop's sale and seed at a level: the same-rhythm crop it stands for, its profit kept for the event crop's fruit)
export function eventPrice(crop, level, onSale = ON_SALE) {
  const on = CROPS.filter((c) => c.stage <= onSale && !c.special && c.rhythm === crop.rhythm); // (stage 7d: by the grades on sale: 76's and 78's rows printed at 6)
  const best = on.filter((c) => c.level <= level).sort((a, b) => b.profit - a.profit)[0] || on.sort((a, b) => a.level - b.level)[0];
  return { sell: nice((best.sell * best.fruit) / crop.fruit), seed: best.seed };
}
// (a red lantern's worth in farm gold at the end (left unspent, or a crop ripe after it): a quarter of a mandarin's sale at
// your level (the stage review: a whole one made saving them pay more than the crops))
export const lanternGold = (level, kind = "lunar") => Math.round(eventPrice(EVENT_CROPS.find((c) => c.id === eventKind(kind).gold_crop), level).sell / 4); // (stage 7g1: by its kind)
export const eventPriceRows = (list = EVENT_CROPS, onSale = ON_SALE) => list.flatMap((c) => Array.from({ length: MAX_LEVEL }, (_, i) => Object.assign({ crop: c.id, level: i + 1 }, eventPrice(c, i + 1, onSale))));
// (red lanterns a day on a farm of `plots`, a player's visits (hours of the day) on its event's crop with the most: each
// plot harvested at the first visit after it's ripe)
export function lanternsADay(visits, plots, kind = null) {
  return Math.max(...EVENT_CROPS.filter((c) => !kind || c.kind === kind).map((c) => {
    let n = 0;
    let ripe = visits[0] + c.grow / 60;
    for (let d = 0; d < 20; d++) for (const h of visits) {
      const t = d * 24 + h;
      if (t + 1e-9 >= ripe) (n += 1), (ripe = t + c.grow / 60);
    }
    return (n / 20) * plots * c.lanterns;
  }));
}
export const achRows = () => ACHIEVEMENTS.map((a) => ({ n: a.n, grp: a.group, name: a.name, what: a.what, t1: a.stars[0], t2: a.stars[1], t3: a.stars[2], opens: a.opens, words: a.words, sort: a.sort }));

// ----- Levels: XP from level L to L+1 -----
const XPK = tune("XPK", 12);
const XPP = tune("XPP", 2.2);
export const xpToNext = (L) => nice(XPK * Math.pow(L, XPP));
export const MAX_LEVEL = 100;

// ----- Sunrise coins: farm gold changes into them, up to a room that fills by the hour and saves up to 7 days -----
export const EXCHANGE = 1000; // (farm gold a Sunrise coin)
export const roomPerDay = (level) => Math.min(60, 20 + Math.floor(level / 2)); // (20 at level 1; 60 from level 80)
export const ROOM_DAYS = 7; // (a week: a child who comes at weekends loses nothing)

// ----- The day's gift and the daily tasks: saved up to 7 days -----
// The day's gift, by the day of the week (shown ahead): seeds, fertiliser, farm gold, seeds, fertiliser, farm gold, gems
export const GIFT_WEEK = ["seeds", "fertiliser", "gold", "seeds", "fertiliser", "gold", "gems"];
export const GIFT_GEMS = 10;
// (the gift's seeds: 6 of the newest "once a day" crop open at your level (the PRD review: "the newest crop" swung from
// 18,600 to 66 gold); stage 2a: the potato)
// (the crops on sale: those of the stages built so far (stage 2b: 2.5))
export const ON_SALE = 8; // (stage 4b: grades 2 and 3 on sale, with their models and pictures; stage 5d: grade 4; stage 6d: grade 5; stage 7d: grade 6; stage 7e: grade 7)
export function giftSeeds(level) {
  const c = CROPS.filter((k) => k.rhythm === "day" && k.harvests === 1 && k.level <= level && k.stage <= ON_SALE).sort((a, b) => b.level - a.level)[0];
  return { crop: c.id, n: 6, worth: 6 * c.seed };
}
// (stage S: the plant of the day: one ordinary crop open at your level at half price (rounded up) for the farm's day, by
// a fixed turn (never random): the crops on sale with a seed price, by level then list order, the day's number round them)
export function plantOfDay(dayNumber, level, upTo = ON_SALE) {
  const list = CROPS.filter((c) => c.stage <= upTo && c.level <= level && c.seed > 0).map((c) => ({ c, i: CROPS.indexOf(c) })).sort((a, b) => a.c.level - b.c.level || a.i - b.i).map((x) => x.c);
  return list.length ? list[((dayNumber % list.length) + list.length) % list.length] : null;
}
export const halfPrice = (seed) => Math.ceil(seed / 2);
export const GIFT_DAYS = 7;
export const TASKS_A_DAY = 3; // (daily tasks: each pays an hour of profit of 6 plots and 1 hour's XP of 6 plots)
export const taskGold = (level) => nice(rateOf(level) * 6);
export const taskXp = (level) => Math.round(100 * XPH * 6 * (1 + XG * (gradeOf(level) - 1))) / 100;
export const levelGold = (level) => nice(rateOf(level) * 6); // (a level up: six hours of a plot's profit; the gift's gold too)
// ----- Gems (earned now; R5): level ups, main tasks, the day's gift; later trips, golden crops, the event pass -----
export const gemsForLevel = (L) => (L % 10 === 0 ? 30 : 5);
export const MAIN_TASKS = 60; // (the main tasks: one every couple of levels at first; 10 gems each)
export const MAIN_TASK_GEMS = 10;
// The main tasks (one at a time; counted since the farm began): stage 2a's 20 (docs/design/GARDEN_FARM_TASKS.md). what:
// a lifetime count (plant, harvest, sell, tend, buy (seeds), exchange (Sunrise coins), feed, kinds (crops grown)), or
// your level, or your plots. Each 10 gems, plus gold, seeds or bags of fertiliser.
export const MAIN_TASK_LIST = [
  ["Plant your first seed", "plant", 1, 0, "veg.potato", 6, 0],
  ["Harvest a crop", "harvest", 1, 2000, null, 0, 0],
  ["Sell 10 things", "sell", 10, 2000, null, 0, 0],
  ["Tend a crop (fix a weed, bug or dry patch)", "tend", 1, 0, null, 0, 3],
  ["Buy 5 seeds in the Shop", "buy", 5, 3000, null, 0, 0],
  ["Reach level 3", "level", 3, 5000, null, 0, 0],
  ["Buy your 7th plot", "plots", 7, 0, "flower.sunflower", 6, 0],
  ["Harvest 20 crops", "harvest", 20, 5000, null, 0, 0],
  ["Grow 3 kinds of crop", "kinds", 3, 0, "veg.cabbage", 3, 0],
  ["Use fertiliser", "feed", 1, 0, null, 0, 3],
  ["Change farm gold into a Sunrise coin", "exchange", 1, 5000, null, 0, 0],
  ["Reach level 5", "level", 5, 0, "veg.pumpkin", 3, 0],
  ["Sell 200 things", "sell", 200, 10000, null, 0, 0],
  ["Have 9 plots", "plots", 9, 10000, null, 0, 0],
  ["Fix 20 weeds, bugs or dry patches", "tend", 20, 0, null, 0, 3],
  ["Harvest 100 crops", "harvest", 100, 20000, null, 0, 0],
  ["Grow 6 kinds of crop", "kinds", 6, 0, "fruit.tomato", 6, 0],
  ["Reach level 8", "level", 8, 20000, null, 0, 0],
  ["Have 12 plots", "plots", 12, 30000, null, 0, 0],
  ["Reach level 10", "level", 10, 0, "flower.tulip", 6, 0],
  // (stage 3b: the first guard dog)
  ["Have 15 plots", "plots", 15, 0, null, 0, 0, 1],
].map(([words, what, target, gold, seed, seeds, bags, dog], i) => ({ n: i + 1, words, what, target, gold, gems: MAIN_TASK_GEMS, seed, seeds, bags, dog: dog || 0 }));
export const MAIN_TASKS_38 = 20; // (update 38's main tasks; update 40 adds the 21st)
// (what a main task's reward is worth in farm gold, for the model: its gold and its seeds at their price)
const mainWorth = (t) => t.gold + (t.seed ? t.seeds * CROPS.find((c) => c.id === t.seed).seed : 0);
// The daily tasks: 3 a day, by the farm's day number (days since 1 January 2026, Sydney)
export const DAY_ZERO = "2026-01-01";
export function dailyTasks(d) {
  const m = (k) => ((d + k) % 3 + 3) % 3;
  return [
    { n: 1, what: "harvest", target: [4, 6, 6][m(0)], words: "Harvest " + [4, 6, 6][m(0)] + " crops" },
    { n: 2, what: "plant", target: [4, 6, 6][m(1)], words: "Plant " + [4, 6, 6][m(1)] + " seeds" },
    { n: 3, what: "sell", target: [10, 15, 20][m(2)], words: "Sell " + [10, 15, 20][m(2)] + " things" },
  ];
}
// (nothing bought with gems contains or changes a chance: no rare seeds, mutation helpers or guard dogs for gems)
export const GEM_ITEMS = {
  "fast fertiliser (4 hours; as many as you have)": { gems: 5, chance: false },
  "gift pack (fixed contents: seeds, fertiliser, a decoration)": { gems: 150, chance: false },
  "monthly card (its daily part saves up)": { gems: 300, chance: false },
  "event pass (premium side: nothing with a chance)": { gems: 300, chance: false },
  "an exclusive decoration": { gems: 200, chance: false },
  // (stage 6: no gem travel supplies: anything gems bought for a trip would change what it finds (R5, R33))
};
// (stage 4a: fast fertiliser (the product owner, 23 December 2026: "Takes 4 hours off"): 4 hours off a growing crop at
// once, any stage, the problems in the skipped time fixed with it; 5 gems a bag; not with under half an hour left (it
// would save only minutes). Luck rolls only for crops of half an hour or more (as problems: the industry review's M4).
// Stage L (the product owner, 23 December 2026: "how much you have", not days): no "3 a day": as many bags as you have)
export const FAST = { skip: 4 * 3600, gems: 5, least: 1800 };
export const LUCK_FROM = 30; // (minutes: a crop's growing; luck from half an hour)
// ----- Stage 6: pet trips (the product owner's answers, 25 December 2026: your own pet goes, gone from your side; made-up
// storybook places; a bag packed from your farm; you send it off). Three lengths, the farm's own rhythms; a bag's worth
// (snacks by their `sell`) a share of a day's farm at your level for each hour away; a postcard for every `card` hours
// away in all (never by chance); a place's set of postcards found: its gems; no duplicate till every open postcard is
// found -----
export const TRIP = {
  level: 10,
  lengths: [
    { id: "short", hours: 2, words: "back in a couple of hours" },
    { id: "night", hours: 10, words: "overnight" },
    { id: "day", hours: 20, words: "once a day" },
  ],
  share: 0.08, // (a "once a day" bag: 8% of a day's whole farm at your level: about 3% of what a once-a-day player earns)
  card: 10, // (hours away for each postcard)
  cards: 6, // (postcards a place)
  setGems: 10, // (a place's set found)
  quiet: 14, // (stage 6b1: a souvenir every 14 finds with nothing new between: about a week of a once-a-day player's trips)
};
// (the places, each its level: stage 6a1 the first two (update 63), 6a2 the other six)
export const PLACES = [
  { id: "pebble_bay", name: "Pebble Bay", level: 10, part: "6a1", words: "a seaside town of little boats and striped huts",
    lines: ["The little boats bob in the harbour.", "Striped huts all along the beach!", "I found a shell as big as my paw.", "The lighthouse winks at me.", "A picnic by the water. Yum!", "Waves to chase and sand to dig."] },
  { id: "snowcap", name: "Snowcap Village", level: 10, part: "6a1", words: "a snowy mountain village of wooden houses",
    lines: ["Snow up to my nose!", "Smoke curls from every chimney.", "A sled ride down the hill. Whee!", "Warm by the fire at the inn.", "The mountains glow pink at sunrise.", "I made a little snow friend."] },
  { id: "bluebell_valley", name: "Bluebell Valley", level: 15, part: "6a2", words: "a valley of flowers and a winding stream",
    lines: ["Bluebells as far as I can see!", "A little bridge over the stream.", "A butterfly landed on my nose.", "I rolled all the way down the flowery hill.", "Busy bees in the wildflowers.", "Stepping stones across the water."] },
  { id: "lantern_market", name: "Lantern Market", level: 20, part: "6a2", words: "an evening market under paper lanterns",
    lines: ["Lanterns glowing all over the square!", "A stall full of sweet buns.", "Someone gave me a paper fish.", "Music and dancing in the lantern light.", "Lanterns bobbing on the river.", "A lantern just my size."] },
  { id: "mossy_bridge", name: "Mossy Bridge", level: 25, part: "6a2", words: "a rope bridge in a green rainforest",
    lines: ["The rope bridge wobbles. Eek!", "Giant leaves, like umbrellas.", "A waterfall behind the ferns.", "Bright little frogs on a mossy log.", "A parrot said hello.", "Mushrooms taller than me!"] },
  { id: "windmill_hill", name: "Windmill Hill", level: 30, part: "6a2", words: "a hill of windmills and tulip fields",
    lines: ["The windmills wave their arms.", "Rows and rows of tulips.", "A ride in a little wooden cart.", "Clogs by the door, just my size.", "A picnic by the canal.", "The sails go round and round."] },
  { id: "coral_cove", name: "Coral Cove", level: 40, part: "6a2", words: "a warm cove of palm trees and coral",
    lines: ["Palm trees and warm sand.", "Little fish in the rock pools.", "A hammock between two palms.", "Coconuts! Thump!", "A turtle came to say hi.", "The sunset turns the sea orange."] },
  { id: "starry_dunes", name: "Starry Dunes", level: 50, part: "6a2", words: "sand dunes under a sky of stars",
    lines: ["So many stars tonight!", "Rolling down a big dune.", "A tent glowing in the dark.", "A shooting star! I made a wish.", "Flowers by the oasis.", "The moon over the dunes."] },
];
// ----- Stage 6b1: souvenirs (the product owner's answers, 25 December 2026: keepsakes and one decoration a place; after
// a place's postcards). Each place's three keepsakes (pictures for the album's shelf) and its decoration (an island
// thing earned by play: its registry id `item`, in `earned` for good once found, so these ids never change). A trip
// finds a souvenir when one's due: right after a postcard, then every `TRIP.quiet` finds with nothing new between;
// from the place finished first, its keepsakes before its thing -----
export const SOUVENIRS = [
  ["pebble_bay", "sea_glass", "Jar of sea glass", "a jar of sea glass", "Smooth bits of glass from the beach, every colour."],
  ["pebble_bay", "painted_pebble", "Painted pebble", "a painted pebble", "I painted a little boat on it. Just for you!"],
  ["pebble_bay", "ship_bottle", "Ship in a bottle", "a ship in a bottle", "How did the ship get in there?"],
  ["pebble_bay", "lighthouse", "Little lighthouse", "a little lighthouse", "A lighthouse of your own, for your island.", "garden.trip_lighthouse"],
  ["snowcap", "snow_globe", "Snow globe", "a snow globe", "Shake it and it snows, just like Snowcap."],
  ["snowcap", "mittens", "Knitted mittens", "knitted mittens", "Warm mittens from the inn. Cosy!"],
  ["snowcap", "wooden_bird", "Carved wooden bird", "a carved wooden bird", "Carved by the fire at the inn."],
  ["snowcap", "sled", "Wooden sled", "a wooden sled", "The sled I rode down the hill, for your island.", "garden.trip_sled"],
  ["bluebell_valley", "pressed_bluebells", "Pressed bluebells", "pressed bluebells in a frame", "Bluebells from the valley, pressed flat."],
  ["bluebell_valley", "honey_pot", "Honey pot", "a honey pot", "Honey from the valley's busy bees."],
  ["bluebell_valley", "woven_basket", "Woven basket", "a woven basket", "A basket for picking flowers."],
  ["bluebell_valley", "bluebell_barrow", "Wheelbarrow of bluebells", "a wheelbarrow of bluebells", "A whole barrow of bluebells, for your island.", "garden.trip_bluebell_barrow"],
  ["lantern_market", "paper_lantern", "Paper lantern", "a paper lantern", "A little lantern from the market."],
  ["lantern_market", "folding_fan", "Folding fan", "a folding fan", "It opens with a swish!"],
  ["lantern_market", "bamboo_steamer", "Bamboo steamer", "a little bamboo steamer", "The buns were so good. Here's the basket!"],
  ["lantern_market", "lantern_post", "Lantern post", "a lantern post", "Lanterns to light up your island.", "garden.trip_lantern_post"],
  ["mossy_bridge", "moss_jar", "Moss garden in a jar", "a moss garden in a jar", "A tiny green forest in a jar."],
  ["mossy_bridge", "carved_frog", "Carved frog", "a carved frog", "It looks just like the frogs on the log."],
  ["mossy_bridge", "leaf_boat", "Leaf boat", "a leaf boat", "A boat made of a giant leaf."],
  ["mossy_bridge", "stone_lantern", "Mossy stone lantern", "a mossy stone lantern", "A mossy lantern from the forest, for your island.", "garden.trip_stone_lantern"],
  ["windmill_hill", "clogs", "Painted clogs", "painted clogs", "Clogs with tulips painted on."],
  ["windmill_hill", "cheese", "Round cheese", "a round cheese", "A whole cheese! I only had a nibble."],
  ["windmill_hill", "flour_sack", "Sack of flour", "a sack of flour", "Flour from the windmill, for baking."],
  ["windmill_hill", "windmill", "Garden windmill", "a garden windmill", "A windmill of your own, for your island.", "garden.trip_windmill"],
  ["coral_cove", "conch", "Conch shell", "a conch shell", "Hold it to your ear: you can hear the sea."],
  ["coral_cove", "shell_necklace", "Shell necklace", "a shell necklace", "Little shells on a string."],
  ["coral_cove", "coconut_cup", "Coconut cup", "a coconut cup", "A cup made from a coconut. Thump!"],
  ["coral_cove", "hammock", "Beach hammock", "a beach hammock", "A hammock for lazy days on your island.", "garden.trip_hammock"],
  ["starry_dunes", "star_jar", "Jar of stars", "a jar of stars", "It glows a little in the dark."],
  ["starry_dunes", "compass", "Brass compass", "a brass compass", "So I can always find my way home to you."],
  ["starry_dunes", "sand_bottle", "Bottle of coloured sand", "a bottle of coloured sand", "Sand from the dunes, in stripes."],
  ["starry_dunes", "telescope", "Brass telescope", "a brass telescope", "A telescope for looking at the stars, for your island.", "garden.trip_telescope"],
].map(([place, id, name, one, line, item], i) => ({ id, place, kind: item ? "thing" : "keepsake", item: item || null, name, one, line, sort: i + 1 }));
export const souvenirsOf = (place) => SOUVENIRS.filter((x) => x.place === place); // (by sort: its keepsakes, then its thing)
// ----- Stage 6b2: travel crops (the product owner's answers: one from each place; seeds only from trips). A once-a-day
// crop of its place's level (its grow, fruit and XP its grade's), seed 0, never for sale (`special` 'travel'); its fruit
// sells at the same price for all eight, by YOUR level: TRAVEL_PREMIUM × the best once-a-day crop's plot open at that
// level (for sale, its sell × fruit) ÷ its own fruit, so a level-10 place's crop is still worth its plot at level 50
// (the industry review's M2). A trip's plain finds after the souvenirs: every TRIP.spareEvery-th a spare postcard (the
// product owner's "swap": 6c's swaps need spares), the rest a packet of TRIP.packet seeds from the finished place whose
// seeds you've had fewest of -----
export const TRAVEL_PREMIUM = tune("TRP", 1.6);
TRIP.packet = 1; // (seeds a packet: scarce, as other games' crops from elsewhere are)
TRIP.spareEvery = 4;
export const TRAVEL = [
  ["veg.sea_kale", "Sea kale", "sea kale", "pebble_bay"],
  ["fruit.cloudberry", "Cloudberries", "cloudberry", "snowcap"],
  ["flower.bluebell", "Bluebells", "bluebell", "bluebell_valley"],
  ["fruit.cape_gooseberry", "Cape gooseberries", "cape gooseberry", "lantern_market"],
  ["veg.wasabi", "Wasabi", "wasabi", "mossy_bridge"],
  ["flower.flax", "Flax", "flax", "windmill_hill"],
  ["fruit.passion_fruit", "Passion fruit", "passion fruit", "coral_cove"],
  ["fruit.prickly_pear", "Prickly pears", "prickly pear", "starry_dunes"],
].map(([id, name, one, place], i) => {
  const level = PLACES.find((p) => p.id === place).level;
  const c = priced([id, name, level, "day", 1, 6]);
  return Object.assign(c, { one, place, special: "travel", seed: 0, for_sale: false, sort: 400 + i });
});
// (the best once-a-day crop's plot open at a level: for sale (the stages on sale: `upTo`), plain)
const bestDayPlot = (level, upTo = ON_SALE) => Math.max(...CROPS.filter((c) => c.stage <= upTo && c.rhythm === "day" && c.harvests === 1 && c.level <= level).map((c) => c.sell * c.fruit));
// (stage 6d: pinned to grade 4's crops (TRAVEL_STAGE), as update 66 wrote them: grade 5 on sale moves nothing on the server;
// a travel crop still pays more than the best day crop at every level)
export const travelPrice = (level, upTo = TRAVEL_STAGE) => nice((TRAVEL_PREMIUM * bestDayPlot(Math.max(1, level), upTo)) / TRAVEL[0].fruit);
export const travelPriceRows = (upTo = TRAVEL_STAGE) => Array.from({ length: MAX_LEVEL }, (_, i) => ({ level: i + 1, sell: travelPrice(i + 1, upTo) }));
// (update 66's prices: with grades 1 to 4 on sale (stage 5), fixed, so update 66's rows never change; a later grade's day
// crops going on sale (6d) raise them with an update of their own, rows upserted again)
export const TRAVEL_STAGE = 5;
// (each travel crop's row sells at its own place's level's price: the guard dog's fine and a pulled trick's reward read it)
for (const c of TRAVEL) c.sell = travelPrice(c.level, TRAVEL_STAGE), c.profit = c.sell * c.fruit;
export const tripWorth = (level, hours) => nice((TRIP.share * dayGold(level) * hours) / 20);
// ----- Stage 6t: travel food (the product owner, 26 December 2026: no bag; "special seed for travel food ... only from
// the merchant, one seed per merchant ... not too easy to get ... some gold, some rare seed by chance"; then the farm's
// audit: "each trip goes to a completely random place among the unlocked ones, and everything the pet brings comes from
// that place"). A trip takes a berry for each TRIP.berryHours away; the merchant sells one travel berry seed each visit
// (a missed visit's waits: at most two at a visit), its price a day bag's worth; a seed grows TRIP.harvest berries (no
// soil, luck or boosts: its own fruit less care); a trip brings back its old bag's worth in gold and a rare seed by
// chance (hours ÷ TRIP.rareEvery, sure once TRIP.rareSure hours pass without one). The finds: a random open place;
// while its six aren't all found, a random one of its six (a copy: a spare); then one souvenir a trip; then plain finds
// (every TRIP.spareEvery-th a spare, the rest its seeds) -----
TRIP.berryHours = 2;
TRIP.harvest = 20;
TRIP.rareEvery = 100;
TRIP.rareSure = 200;
// (stage 6c2, the product owner, 27 December 2026: "friend free to join, but must join before 30% of total travel time.
// you get 1.5 times gold + same chance of rare, friend get half of gold and half chance of rare seed"; the joiner's gold
// half a trip's at their own level, for the hours they're away)
TRIP.joinShare = 0.3;
TRIP.inviterGold = 1.5;
TRIP.joinerGold = 0.5;
TRIP.joinerRare = 0.5;
export const joinGold = (level, hours) => Math.round(TRIP.joinerGold * tripWorth(level, 20) * Math.floor(hours) / 20);
const POTATO = CROPS.find((c) => c.id === "veg.potato");
export const TRAVEL_BERRY = Object.assign(priced(["fruit.travel_berry", "Travel berries", 10, "day", 1, "6t"]), { fruit: TRIP.harvest, sell: POTATO.sell, seed: 0, profit: 0, one: "travel berry", special: "trip", for_sale: false, sort: 420 });
export const foodOf = (hours) => Math.ceil(hours / TRIP.berryHours);
// (a travel berry seed's price at a level: a day bag's worth (a day trip's old snacks): a little friction, never the limit
// (one seed a visit is); the server reads farm_trip_bags' day row)
export const berrySeedPrice = (level) => tripWorth(level, 20);
// (the chance words: a trip's chance hours ÷ TRIP.rareEvery, as "1 in N")
export const rareOneIn = (hours) => Math.round(TRIP.rareEvery / hours);
// ----- Stage 6c1: swapping spare postcards with friends (the product owner's "Swap" and "any place", 26 December 2026).
// An offer lasts SWAP.days (then lapses by itself); answered ones are kept SWAP.keep days. The pair: a once-a-day player
// and a friend `ahead` days further along (the same way of playing, started earlier), on the days both have spares: the
// friend's spare of a card you lack (any place: one above your level too) for one of yours, the friend saying yes about
// half the time. A swapped card is one fewer to find on trips; a place's set gives its gems once, only once it's open -----
export const SWAP = { days: 3, keep: 7 };
export function swapPair(run, ahead, yes = 0.5) {
  const t = run.trips;
  const lv = (d) => Math.max(1, ...Object.entries(run.levelAt).filter(([, at]) => at <= d + 1).map(([L]) => Number(L)));
  let r = 11;
  const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  const cardOf = (place) => place + ":" + (1 + Math.floor(rnd() * TRIP.cards));
  const mine = t.spareLog.map((x) => ({ day: x.day, card: cardOf(x.place), used: false }));
  const theirs = t.spareLog.map((x) => ({ day: x.day - ahead, card: cardOf(x.place), used: false }));
  const ids = PLACES.flatMap((p) => Array.from({ length: TRIP.cards }, (_, i) => p.id + ":" + (i + 1)));
  const found = new Set();
  const got = new Set();
  const gemDay = {};
  let swaps = 0;
  let gems = 0;
  let slot = 0;
  for (let d = 0; d < 365; d++) {
    // (a swap a day at most: one live offer to each friend)
    const give = mine.find((x) => !x.used && x.day <= d);
    const take = theirs.filter((x) => !x.used && x.day <= d && !found.has(x.card) && !got.has(x.card)).sort((a, b) => ids.indexOf(a.card) - ids.indexOf(b.card))[0];
    if (give && take && rnd() < yes) (give.used = take.used = true), got.add(take.card), swaps++;
    // (the day's finds: a postcard of an open place you still need, in place order; else something else)
    const L = lv(d);
    for (; slot < t.slotDays.length && t.slotDays[slot] <= d; slot++) {
      const need = ids.find((c) => !found.has(c) && !got.has(c) && PLACES.find((p) => c.startsWith(p.id + ":")).level <= L);
      if (need) found.add(need);
    }
    for (const p of PLACES) if (gemDay[p.id] === undefined && p.level <= L && ids.filter((c) => c.startsWith(p.id + ":")).every((c) => found.has(c) || got.has(c))) (gemDay[p.id] = d), (gems += TRIP.setGems);
  }
  const album = Object.keys(gemDay).length === PLACES.length ? Math.max(...Object.values(gemDay)) : null;
  return { ahead, swaps, got: got.size, gemDay, gems, album, early: Object.fromEntries(PLACES.map((p) => [p.id, [...got].filter((c) => c.startsWith(p.id + ":")).length])) };
}
// (the postcards' rows: a place's six, numbered 1 to 6)
export const postcardRows = (part) => PLACES.filter((p) => !part || p.part === part).flatMap((p) => Array.from({ length: TRIP.cards }, (_, i) => ({ id: p.id + "." + (i + 1), place: p.id, n: i + 1, words: (p.lines || [])[i] || "" })));
// (each level's three bags: their hours and worth, the server's and the page's)
export const tripBagRows = () => Array.from({ length: MAX_LEVEL }, (_, i) => i + 1).flatMap((level) => TRIP.lengths.map((l) => ({ level, length: l.id, hours: l.hours, worth: tripWorth(level, l.hours) })));
export const placeRows = (part) => PLACES.filter((p) => !part || p.part === part).map((p, i) => ({ id: p.id, name: p.name, level: p.level, words: p.words, cards: TRIP.cards, gems: TRIP.setGems, sort: PLACES.indexOf(p) + 1 }));
export const GEM_PRICES = Object.fromEntries(Object.entries(GEM_ITEMS).map(([k, v]) => [k.replace(/ \(.*$/, ""), v.gems]));
export const DOG_PRICES = [0, 0, 150000, 600000]; // (farm gold: the first dog is a reward; dog food a day: a tenth of an hour of a plot)

// (stage M: a player who comes once a day at any hour from 7 am to 10 pm, for the merchant by the clock alone (the farm's
// other numbers are checked by the players below))
export const ANY_HOUR = "once a day, at any hour (7 am to 10 pm)";
const ANY_HOUR_PLAYER = { visits: [16.5], anyHour: [7, 22] };
// ----- Kinds of player -----
// visits: hours of the day; every: days between visit days; skip: a share of visit days missed; days: which days of the
// week (0 Monday … 6 Sunday); first: a first-day binge; grind: an extra hour a day of minute crops; careless: never
// tends; friends: active friends picking (stage 3); dog: the guard dog (stage 3).
export const PLAYERS = {
  "every hour (7 to 21)": { visits: [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21] },
  "three times (+ evening)": { visits: [7.5, 16, 19.5] },
  "twice (breakfast, after school)": { visits: [7.5, 16.5] },
  "once a day (after school)": { visits: [16.5] },
  "once a day, missing 1 day in 5": { visits: [16.5], skip: 0.2, friends: 5 },
  "every other day": { visits: [16.5], every: 2, friends: 5 },
  "every third day": { visits: [16.5], every: 3 },
  "weekends only (Sat and Sun, 3 times)": { visits: [10, 14, 18], days: [5, 6] },
  "once a day, a 2-hour first day": { visits: [16.5], first: { from: 15, to: 17, every: 2 / 60 } },
  "an hour of radishes a day (7 pm), then a daily crop": { visits: [19], grind: 1 },
  "once a day, never tends": { visits: [16.5], careless: true },
  "once a day, 5 friends playing tricks": { visits: [16.5], friends: 5, tricks: true },
  // (helping (stage L: no daily cap): each friend a once-a-day farm at the helper's level, 2 problems a crop a day, shared
  // by its helpers: a once-a-day helper finds about a fifth, an every-hour one about four fifths)
  "once a day, helps 20 friends": { visits: [16.5], helpN: 20, share: 0.2 },
  "every hour, helps 10 friends": { visits: [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21], helpN: 10, share: 0.8 },
};
// Tending (stage 2a) and helping friends (stage 3a): 1 XP for each natural problem fixed, on your farm or a friend's (a
// trick pulled gives none); stage L: no daily cap (it was 30 a day each); no gold
export const TEND_XP = 1;
export const HELP_XP = 1;
let seed = 1;
const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; // (the same wobble every run)

// What a stage has: crops up to it; friends (picking) from 3; tiers and luck from 4
const has = (stage) => ({ friends: !stage || stage >= 3, tiers: !stage || stage >= 4, luck: !stage || stage >= 4 });

// One player: each visit: tend (unless careless), harvest, sell, take the gift and tasks, change gold into Sunrise coins
// (the room), buy plots and tiers they can afford, replant each empty plot with the crop paying most for their rhythm.
export function play(who, opts = {}) {
  const days = opts.days || 365;
  const on = has(opts.stage);
  const crops = CROPS.filter((c) => !opts.stage || c.stage <= opts.stage);
  const p = PLAYERS[who] || (who === ANY_HOUR ? ANY_HOUR_PLAYER : undefined);
  seed = 7 + who.length;
  // (stage 6t: the trips' own dice (the place, the postcard, the rare seed), so the farm's luck never moves with them)
  let tseed = 11 + who.length;
  const trnd = () => ((tseed = (tseed * 16807) % 2147483647) - 1) / 2147483646;
  const times = [];
  const plan = []; // (the visits they mean to make: no days missed, no wobble; they choose crops by these)
  for (let d = 0; d < days + 8; d++) {
    if (p.every && d % p.every) continue;
    if (p.days && !p.days.includes(d % 7)) continue;
    plan.push(...p.visits.map((h) => d * 24 + h));
    if (p.grind) for (let m = 1; m <= 60 * p.grind; m += 1) plan.push(d * 24 + 19 + m / 60);
  }
  plan.sort((a, b) => a - b);
  // (the first planned visit after x: a binary search)
  const first = (x) => {
    let lo = 0;
    let hi = plan.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (plan[mid] > x) hi = mid;
      else lo = mid + 1;
    }
    return lo;
  };
  for (let d = 0; d < days; d++) {
    if (p.every && d % p.every) continue;
    if (p.days && !p.days.includes(d % 7)) continue;
    if (p.skip && d > 0 && random() < p.skip) continue;
    const today = p.anyHour ? [d * 24 + p.anyHour[0] + random() * (p.anyHour[1] - p.anyHour[0])] : p.visits.map((h) => d * 24 + h + (p.visits.length < 4 ? (random() - 0.5) * 3 : 0)); // (±1½ h; stage M: any hour of the day)
    if (p.first && d === 0) for (let h = p.first.from; h <= p.first.to; h += p.first.every) today.push(d * 24 + h);
    if (p.grind) for (let m = 1; m <= 60 * p.grind; m += 1) today.push(d * 24 + 19 + m / 60); // (an hour from 7 pm, each minute)
    times.push(...today.sort((a, b) => a - b));
  }
  const s = { bags: 0, gold: START_GOLD, xp: 0, level: 1, plots: Array.from({ length: START_PLOTS }, () => ({ crop: null, tier: 0 })), sc: 0, room: 0, roomAt: 0, gifts: 0, tasks: 0, savedDay: -1, gems: 0, beans: 0, rare: 0, lostCare: 0, lostPick: 0, sold: 0 };
  // (stage P: opts.friends: active friends picking (else the player's own); every plant picked unless opts.pickOld (the
  // rules before update 60: special plants, grass, rare, precious and giant crops their owner's); opts.guard: bushes of
  // guard berries kept on the first plots, their berries put on crops that would be picked, an hour each)
  const friends = opts.friends !== undefined ? opts.friends : p.friends || 0;
  const pickAll = !opts.stage && !opts.pickOld;
  const share = () => (on.friends && friends ? Math.min(1 - KEEP, friends * PICK_SHARE) : 0);
  if (opts.guard) Object.assign(s, { berries: 0, berriesGrown: 0, berriesUsed: 0, berrySeeds: 0, savedByBerries: 0 });
  // (a lump crop (the week's rare seed's extra, a giant, a precious crop's bonus): picked at the share unless guarded (a
  // few berries: it waits about 4 hours ripe for a once-a-day player))
  const lumpKept = (worth) => {
    const f = pickAll ? share() : 0;
    if (!f) return worth;
    if (s.berries !== undefined && s.berries >= 4) {
      s.berries -= 4;
      s.berriesUsed += 4;
      s.savedByBerries += worth * f;
      return worth;
    }
    s.lostPick += worth * f;
    return worth * (1 - f);
  };
  s.gold += START_SEEDS["veg.potato"] * CROPS.find((c) => c.id === "veg.potato").seed; // (the starter seeds, as their price)
  const earned = Array(days).fill(0);
  // (gold made or spent at a time (in hours): counted on its farm day, so the exploits' checks see it (the stage 5c3 review:
  // tricks' and clouds' gold went into s.gold only))
  const earnAt = (now, g) => (earned[Math.min(Math.max(0, Math.floor(now / 24)), days - 1)] += g);
  const scDay = Array(days).fill(0);
  const levelAt = {};
  const plotAt = {};
  const tierAt = {};
  const gemsAt = {};
  const heldAt = {};
  let mainDone = 0;
  // (stage S: each special plant's challenge (counted from its level), the plot it stands on (an index) or null, the day
  // its challenge was done; the gold its plants and gifts brought)
  const sp = Object.fromEntries(SPECIAL.map((k) => [k.id, { n: 0, kinds: new Set(), done: false, at: null, doneDay: null }]));
  // (stage 7a: achievements (opts.ach): each star paid at the visit it's reached (claimed then): its gems and the level's
  // task gold × the star; the day of each star, the trophies' days, the day each part of the farm was had)
  const A = opts.ach ? { harvest30: 0, tasks: 0, grass: 0, feed: 0, lucky: 0, rare: 0, giant: 0, collect: 0, goods: new Set(), at: {}, open: {}, stars: 0, trophies: {}, gems: 0, gold: 0 } : null;
  const achHave = () => ({ harvest30: A.harvest30, tasks: A.tasks, grass: A.grass, feed: A.feed, plots: s.plots.length, soil: s.plots.reduce((a, q) => a + q.tier, 0), level: s.level, special: SPECIAL.filter((k) => sp[k.id].done).length, lucky: A.lucky, rare: A.rare, giant: A.giant, collect: A.collect, goods: A.goods.size, merchant: Object.keys(s.decoDays || {}).length + (s.waresHad || []).filter((id) => (WARES.find((w) => w.id === id) || {}).kind === "thing").length, trip_hours: s.tripHours || 0, postcards: s.cardsFound || 0, souvenirs: s.souvenirs || 0, places: Math.min(PLACES.length, Math.floor((s.cardsFound || 0) / TRIP.cards)) });
  const achStep = (day) => {
    const have = achHave();
    if (have.soil > 0 && A.open.soil === undefined) A.open.soil = day;
    for (const a of ACHIEVEMENTS) {
      if (have[a.what] === undefined) continue;
      const at = (A.at[a.n] = A.at[a.n] || []);
      for (let k = 0; k < 3; k++) {
        if (at[k] !== undefined || have[a.what] < a.stars[k]) continue;
        at[k] = day;
        const gold = achGold(s.level, k + 1);
        s.gems += ACH_GEMS[k];
        s.gold += gold;
        earned[Math.min(day, days - 1)] += gold;
        A.gems += ACH_GEMS[k];
        A.gold += gold;
        A.stars++;
        for (const t of TROPHIES) if (A.stars >= t.stars && A.trophies[t.id] === undefined) A.trophies[t.id] = day;
      }
    }
  };
  // (stage 5a1: the ranch (opts.ranch): its settle's state once the paddock's bought (grow.js's ranchSettle); the kinds
  // this player buys (5a1's two unless opts.ranchKinds); what its goods brought, the grass grown, the bales bought)
  const kindsOf = ANIMALS.slice(0, opts.ranchKinds || ANIMALS_5A2);
  const kindRates = Object.fromEntries(ANIMALS.map((a) => [a.kind, { eats: a.eats, every: a.every }]));
  let ranch = null;
  let ranchRoom = 0; // (stage 5a2: room steps bought (the settle's state has no room: it's who's in the paddock that counts))
  const secOf = (h) => Math.round(h * 3600);
  // (stage 5b1: each good collected rolled giant (1 in GIANT.chance, sure at GIANT.sure of its kind): 2 × its price and its
  // kind's acorns (opts.noGiants: none, for the checks' comparison))
  const giantSince = {};
  const ranchCollect = (now, day) => {
    if (!ranch) return;
    // (stage 5c3: opts.mosquitoes: friends cloud every grown paddock animal just after each collect (the worst-timed: a
    // minute after the owner leaves; one cloud between collects); at the owner's next visit each cloud still on is waved
    // off (in time or late: the owner's reward), its hold to then at half pace (grow.js's settle))
    if (opts.mosquitoes) {
      const at = secOf(now);
      for (const a of ranch.animals) {
        if (a.mosquito_at === undefined || a.mosquito_at === null || a.mosquito_pulled !== null || a.mosquito_at > at) continue;
        const k = ANIMALS.find((x) => x.kind === a.kind);
        if (at >= a.mosquito_at + k.every) {
          a.mosquito_pulled = a.mosquito_at + k.every; // (its time over: gone, no reward)
          s.cloudsGone = (s.cloudsGone || 0) + 1;
          continue;
        }
        a.mosquito_pulled = at;
        const xp = mosquitoOwnerXp(k);
        const gold = mosquitoOwnerGold(k, trickPrice(s.level));
        s.xp += xp;
        s.gold += gold;
        earnAt(now, gold);
        s.cloudXp = (s.cloudXp || 0) + xp;
        s.cloudGold = (s.cloudGold || 0) + gold;
        if (at < a.mosquito_at + Math.floor(k.every * MOSQUITO.window)) s.cloudsInTime = (s.cloudsInTime || 0) + 1;
        else s.cloudsLate = (s.cloudsLate || 0) + 1;
      }
    }
    ranch = ranchSettle(ranch, kindRates, secOf(now));
    let got = 0;
    for (const a of ranch.animals) {
      if (!a.goods) continue;
      const k = ANIMALS.find((x) => x.kind === a.kind);
      for (let i = 0; i < a.goods; i++) {
        got += k.sell;
        if (A) A.collect++, A.goods.add(k.good);
        if (opts.noGiants) continue;
        giantSince[k.kind] = (giantSince[k.kind] || 0) + 1;
        if (giantSince[k.kind] >= GIANT.sure || random() < (opts.brushed ? BRUSH.chance : GIANT.chance)) { // (stage 5c1: opts.brushed: every good made after a brush, the worst case)
          giantSince[k.kind] = 0;
          got += k.sell * (GIANT.price - 1);
          s.giantGold = (s.giantGold || 0) + k.sell * (GIANT.price - 1);
          s.acorns = (s.acorns || 0) + ACORNS[k.kind];
          s.acornsAll = (s.acornsAll || 0) + ACORNS[k.kind];
        }
      }
      a.goods = 0;
    }
    // (stage 5c3: the friends' next clouds, a minute after this collect; opts.tradeClouds: you put one on each of a friend's
    // animals as theirs come to yours (their price paid, the sender's thanks back); opts.cloudster: you put one on each
    // animal of 20 friends' paddocks (yours as theirs), as gold allows; opts.sendHelp: you and a partner: you put one on
    // each of a friend's animals and your partner waves it off as help (their tenth counted as yours))
    if (opts.cloudster || opts.sendHelp) {
      const pay = trickPrice(s.level);
      for (let f = 0; f < (opts.cloudster ? 20 : 1); f++) {
        for (const a of ranch.animals) {
          if (a.place !== "paddock" || a.grown_at > secOf(now) || s.gold - pay < 20000) continue;
          const k = ANIMALS.find((x) => x.kind === a.kind);
          const xp = mosquitoSenderXp(k) + (opts.sendHelp ? mosquitoHelperXp(k) : 0);
          const gold = trickSenderGold(pay) + (opts.sendHelp ? mosquitoHelperGold(k, pay) : 0);
          s.gold += gold - pay;
          s.xp += xp;
          earnAt(now, gold - pay);
          s.cloudSpent = (s.cloudSpent || 0) + pay;
          s.cloudXp = (s.cloudXp || 0) + xp;
          s.cloudGold = (s.cloudGold || 0) + gold;
          s.cloudsSent = (s.cloudsSent || 0) + 1;
        }
      }
    }
    if (opts.mosquitoes || opts.tradeClouds) {
      const at = secOf(now) + 60;
      for (const a of ranch.animals) {
        if (a.place !== "paddock" || a.grown_at > at) continue;
        const k = ANIMALS.find((x) => x.kind === a.kind);
        if (opts.mosquitoes && (a.mosquito_at === undefined || a.mosquito_at === null || a.mosquito_pulled !== null)) {
          a.mosquito_at = at;
          a.mosquito_pulled = null;
          a.half = a.half || 0;
          s.cloudsAll = (s.cloudsAll || 0) + 1;
        }
        if (opts.tradeClouds) {
          const pay = trickPrice(s.level);
          s.gold -= pay;
          s.cloudSpent = (s.cloudSpent || 0) + pay;
          const xp = mosquitoSenderXp(k);
          const gold = trickSenderGold(pay);
          s.xp += xp;
          s.gold += gold;
          earnAt(now, gold - pay);
          s.cloudXp = (s.cloudXp || 0) + xp;
          s.cloudGold = (s.cloudGold || 0) + gold;
          s.cloudsSent = (s.cloudsSent || 0) + 1;
        }
      }
    }
    s.gold += got;
    s.ranchGold = (s.ranchGold || 0) + got;
    earned[Math.min(day, days - 1)] += got;
  };
  const giftSeedPrice = (level) => giftSeeds(level).worth / giftSeeds(level).n;
  const levelUp = (now) => {
    while (s.level < MAX_LEVEL && s.xp >= xpToNext(s.level)) {
      s.xp -= xpToNext(s.level);
      s.level++;
      levelAt[s.level] = levelAt[s.level] || +(now / 24).toFixed(1);
      s.gems += gemsForLevel(s.level);
      s.gold += levelGold(s.level);
      // (main tasks: about one every couple of levels at first, then one a level past 20, to MAIN_TASKS)
      const due = Math.min(MAIN_TASKS, s.level < 20 ? Math.floor(s.level / 2) : 10 + (s.level - 20));
      while (mainDone < due) {
        if (MAIN_TASK_LIST[mainDone]) s.gold += mainWorth(MAIN_TASK_LIST[mainDone]); // (stage 2a's listed tasks' gold and seeds)
        mainDone++;
        s.gems += MAIN_TASK_GEMS;
      }
    }
  };
  // (stage M: the travelling merchant by the clock (with the paddock): here 48 hours from when it came, the next 12 to 72
  // hours after it goes (merchantGap: the same however often it's worked out), a visit missed passed over; each visit's
  // stock fixed when it's first seen, by the visits seen (the rare seed by their count, the decorations' turn by the last
  // seen); stage 5b2: its decoration bought first when its acorns allow and its kind's laid (the goods' gold not earned),
  // no rare seed while one open to you is still to get (the buyer saves for it); then its rare seed as acorns allow, one
  // held at a time (planted at once: its fruit ×2 and its golden roll, as the week's gift's))
  const salt = [...who].reduce((t, ch) => (t * 31 + ch.charCodeAt(0)) | 0, 7);
  // (the gold kept for seeds: a buy leaves at least a day's seeds for n plots (or 20,000))
  const seedsFor = (n) => Math.max(20000, n * (s.plantSeed || 0));
  const merchantStep = (now, day) => {
    if (!ranch || opts.noMerchant) return;
    const m = (s.merchant = s.merchant || { from: now, until: now + MERCHANT.stay, visit: 0, seen: 0, seenVisit: -1, visits: 1 });
    for (let guard = 0; now >= m.until && guard < 10000; guard++) {
      m.from = m.until + merchantGap(m.visit + 1, salt);
      m.until = m.from + MERCHANT.stay;
      m.visit++;
      if (m.from < days * 24) m.visits++;
    }
    if (now < m.from) return;
    const had = (s.decoHad = s.decoHad || []);
    const open = decosOpen(s.level);
    if (m.seenVisit !== m.visit) {
      m.seenVisit = m.visit;
      m.seen++;
      // (stage 6t: this visit's travel berry seed, and the last visit's by the clock if it wasn't bought (missed): at most
      // two; bought when the gold allows, seeds' gold kept)
      if (opts.food) {
        const bought = (s.berryVisits = s.berryVisits || new Set());
        const price = berrySeedPrice(s.level);
        for (const vis of [m.visit - 1, m.visit]) {
          // (a seed bought when berries are running low: fewer than two day trips' held, growing and in seeds)
          const growing = s.plots.filter((q) => q.crop === TRAVEL_BERRY).length * TRIP.harvest;
          if ((s.tripBerries || 0) + growing + (s.tripSeeds || 0) * TRIP.harvest >= 2 * foodOf(20)) break;
          if (vis < 0 || bought.has(vis) || s.gold - price < seedsFor(s.plots.length)) continue;
          bought.add(vis);
          s.gold -= price;
          s.tripSeedGold = (s.tripSeedGold || 0) + price;
          s.tripSeeds = (s.tripSeeds || 0) + 1;
          s.tripSeedsAll = (s.tripSeedsAll || 0) + 1;
        }
      }
      m.crop = m.next !== undefined ? m.next : rareCropOf((m.seen - 1) * 7, s.level); // (the last seen visit's next, chosen at its level: the SQL's)
      m.next = rareCropOf(m.seen * 7, s.level);
      if (!opts.noDecos) {
        s.deco = s.decoNext && !had.includes(s.decoNext) ? s.decoNext : decoTurn(open, had, s.deco || null, null);
        s.decoNext = s.deco ? decoTurn(open, had, s.deco, s.deco) : null;
      }
      if (!opts.noWares) {
        const wHad = (s.waresHad = s.waresHad || []);
        const wOpen = waresOpen(s.level);
        s.ware = s.wareNext && !wHad.includes(s.wareNext) ? s.wareNext : decoTurn(wOpen, wHad, s.ware || null, null, WARES);
        s.wareNext = s.ware ? decoTurn(wOpen, wHad, s.ware, s.ware, WARES) : null;
      }
    }
    let saving = false;
    if (!opts.noDecos) {
      const held = (good) => ranch.animals.some((a) => ANIMALS.find((k) => k.kind === a.kind).good === good);
      const d = DECORATIONS.find((x) => x.id === s.deco);
      if (d && !had.includes(d.id) && (s.acorns || 0) >= d.acorns && held(d.good)) {
        const sell = ANIMALS.find((k) => k.good === d.good).sell;
        s.acorns -= d.acorns;
        s.gold -= d.goods * sell;
        s.decoAcorns = (s.decoAcorns || 0) + d.acorns;
        s.decoGold = (s.decoGold || 0) + d.goods * sell;
        had.push(d.id);
        (s.decoDays = s.decoDays || {})[d.id] = day;
      }
      saving = open.some((x) => !had.includes(x.id) && held(x.good));
    }
    // (stage 5b3a: the visit's ware, after the decorations: bought when its acorns and goods allow; the buyer saves for
    // one open to it before a rare seed (opts.seedsFirst: rare seeds first, a ware with what's left))
    if (!opts.noWares && !(saving && !opts.seedsFirst)) {
      const held = (good) => ranch.animals.some((a) => ANIMALS.find((k) => k.kind === a.kind).good === good);
      const wHad = (s.waresHad = s.waresHad || []);
      const x = WARES.find((y) => y.id === s.ware);
      const keep = opts.seedsFirst ? MERCHANT.rareAcorns : 0;
      // (stage 5b3b: a look: its acorns and its kind's gold (seeds kept), no goods: a young animal of its kind, in the
      // paddock if there's room, else the meadow, outside the 30)
      const canPay = (y) => (y.kind === "look" ? s.gold - lookGold(y) >= seedsFor(s.plots.length) : held(y.good));
      if (x && !wHad.includes(x.id) && (s.acorns || 0) - keep >= x.acorns && canPay(x)) {
        s.acorns -= x.acorns;
        if (x.kind === "look") {
          const kind = x.item.slice("animal.".length);
          ranchCollect(now, day);
          s.gold -= lookGold(x);
          s.lookGold = (s.lookGold || 0) + lookGold(x);
          const room = PADDOCK.room + 2 * ranchRoom;
          ranch.animals.push({ id: ranch.animals.length, kind, look: x.id, grown_at: secOf(now) + RANCH.grow, place: ranch.animals.filter((a) => a.place === "paddock").length < room ? "paddock" : "meadow", progress: 0, goods: 0 });
        } else {
          const sell = ANIMALS.find((k) => k.good === x.good).sell;
          s.gold -= x.goods * sell;
        }
        s.wareAcorns = (s.wareAcorns || 0) + x.acorns;
        wHad.push(x.id);
        (s.wareDays = s.wareDays || {})[x.id] = day;
      }
      if (!opts.seedsFirst) saving = saving || waresOpen(s.level).some((y) => !wHad.includes(y.id) && (y.kind === "look" || held(y.good)));
    }
    if (opts.seedsFirst) saving = false;
    const c = m.crop;
    for (let n = 0; !saving && c && (s.acorns || 0) >= MERCHANT.rareAcorns && n < 30; n++) {
      s.acorns -= MERCHANT.rareAcorns;
      s.merchantSeeds = (s.merchantSeeds || 0) + 1;
      s.rareSince = (s.rareSince || 0) + 1;
      if (A) A.rare++;
      if (random() < GOLDEN || s.rareSince >= GOLDEN_SURE) (s.beans += GOLDEN_BEANS), (s.rareSince = 0), (s.merchantBeans = (s.merchantBeans || 0) + GOLDEN_BEANS);
      const extra = c.fruit * c.sell;
      s.gold += extra;
      s.rareGold = (s.rareGold || 0) + extra;
      earned[Math.min(day, days - 1)] += extra;
    }
  };
  for (let v = 0; v < times.length; v++) {
    const now = times[v];
    const day = Math.max(0, Math.floor(now / 24)); // (the farm's day: midnight)
    // (the room for Sunrise coins fills by the hour from nothing (as update 38's new farm), saved up to 7 days)
    s.room = Math.min(roomPerDay(s.level) * ROOM_DAYS, s.room + (roomPerDay(s.level) * (now - s.roomAt)) / 24);
    s.roomAt = now;
    // (the day's gift and the daily tasks: saved up to 7 days)
    if (day !== s.savedDay) {
      const add = s.savedDay < 0 ? 1 : Math.min(GIFT_DAYS, day - s.savedDay);
      for (let i = 0; i < add && s.gifts < GIFT_DAYS; i++) {
        const g = GIFT_WEEK[(day - i + 7) % 7];
        s.gifts++;
        if (g === "gems") s.gems += GIFT_GEMS;
        if (g === "gold") s.gold += levelGold(s.level);
        if (g === "seeds") s.gold += giftSeeds(s.level).worth; // (6 seeds of your grade's once-a-day crop, as their price)
        if (g === "fertiliser") s.bags += GIFT_BAGS;
        if (A && g === "fertiliser") A.feed += GIFT_BAGS; // (stage 7a: every bag given used: Well fed counts bags used)
      }
      s.tasks = Math.min(GIFT_DAYS * TASKS_A_DAY, s.tasks + add * TASKS_A_DAY);
      s.savedDay = day;
      s.gifts = 0;
    }
    // (daily tasks: done in the visit; each an hour's profit and XP of 6 plots)
    if (s.tasks > 0) {
      if (A) A.tasks += s.tasks;
      s.gold += s.tasks * taskGold(s.level);
      s.xp += s.tasks * taskXp(s.level);
      s.tasks = 0;
      levelUp(now);
    }
    // (helping friends, on the day's first visit: the problems the helper finds on its friends' farms, 1 XP each)
    if (on.friends && p.helpN && s.helpedDay !== day) {
      s.helpedDay = day;
      const got = p.helpN * 2 * plotsAt(s.level) * p.share * HELP_XP;
      s.xp += got;
      s.helpXp = (s.helpXp || 0) + got;
      // (stage 5c2: the tricks it pulls for its friends (about half a trick a crop a day on each friend's farm, 5 friends
      // each 1 in 10; its share as its problems'): the reward is the one who pulls it's)
      if (!opts.noTrickHelp) {
        const c = CROPS.filter((k) => k.rhythm === "day" && k.level <= s.level && !k.special).pop();
        const n = p.helpN * plotsAt(s.level) * 0.5 * p.share;
        if (c) {
          s.xp += n * trickHelperXp(c, 0);
          s.gold += n * trickHelperGold(c, trickPrice(s.level));
          earned[Math.min(day, days - 1)] += n * trickHelperGold(c, trickPrice(s.level));
          s.trickXp = (s.trickXp || 0) + n * trickHelperXp(c, 0);
          s.trickGold = (s.trickGold || 0) + n * trickHelperGold(c, trickPrice(s.level));
        }
      }
      levelUp(now);
      // (stage 5c1: opts.brushHelp: from the paddock's level a helper brushes every grown animal of each friend's full
      // paddock once a day (each friend's ranch at the helper's level, the kinds open to it in equal numbers): its XP, and
      // a share every BRUSH.shareEvery brushes of a kind)
      if (opts.brushHelp && s.level >= PADDOCK.level) {
        const places = PADDOCK.room + 2 * ROOMS.filter((r) => r.level <= s.level).length;
        const brushes = p.helpN * places;
        const was = s.brushes || 0;
        s.brushes = was + brushes;
        const xp = brushes * BRUSH.xp;
        s.xp += xp;
        s.helpXp = (s.helpXp || 0) + xp;
        s.brushXp = (s.brushXp || 0) + xp;
        const open = ANIMALS.filter((k) => k.level <= s.level);
        const each = open.reduce((m, k) => m + k.sell, 0) / open.length;
        const worth = (Math.floor(s.brushes / BRUSH.shareEvery) - Math.floor(was / BRUSH.shareEvery)) * each;
        s.gold += worth;
        s.shareGold = (s.shareGold || 0) + worth;
        earned[Math.min(day, days - 1)] += worth;
        levelUp(now);
      }
      // (stage S: a gift from each crop of each friend's special plants (the worst case: every friend at the helper's
      // level with every plant open to it standing, each cropping once a day))
      if (opts.special) {
        const plants = SPECIAL.filter((k) => k.level <= s.level).reduce((t, k) => t + 1 / k.harvests, 0); // (one a friend a plant: its whole life)
        const worth = p.helpN * plants * GIFT_SPECIAL * giftSeedPrice(s.level);
        s.gold += worth;
        s.giftGold = (s.giftGold || 0) + worth;
        earned[Math.min(day, days - 1)] += worth;
      }
    }
    // (tending: problems on crops still growing are fixed, unless careless; a ripe crop's were settled when it ripened;
    // 1 XP for each natural one (stage L: no cap), none for a friend's trick)
    s.plots.forEach((pl) => {
      if (!pl.crop || p.careless || pl.ripeAt <= now) return;
      const gone = pl.problems.filter((t) => t <= now);
      if (!gone.length) return;
      pl.problems = pl.problems.filter((t) => t > now);
      const xp = gone.length * TEND_XP; // (stage 5c2: tricks are their own, never in problems)
      s.xp += xp;
      s.tendXp = (s.tendXp || 0) + xp;
    });
    levelUp(now);
    // (fertiliser: a child who comes 3 or more times a day uses a bag a visit on the growing crop it helps most)
    if (p.visits.length >= 3 && s.bags > 0) {
      const growing = s.plots.filter((q) => q.crop && q.ripeAt > now + 1e-9).sort((a, b) => a.ripeAt - b.ripeAt);
      if (growing.length) {
        const q = growing[0];
        q.ripeAt = Math.max(now, q.ripeAt - Math.min(FERTILISER_SKIP / 3600, (q.crop.grow / 60) * 0.4)); // (the rest of a stage: at most 4 hours)
        s.bags--;
      }
    }
    // (fast fertiliser (stage 4a): a player spending every gem on it (opts.fast): on the growing crop ripening soonest
    // with half an hour or more left (stage L: as many as it has); the problems in the skipped time fixed with it)
    if (opts.fast) {
      for (;;) {
        if (s.gems < FAST.gems) break;
        const q = s.plots.filter((x) => x.crop && x.ripeAt - now >= FAST.least / 3600 - 1e-9).sort((a, b) => a.ripeAt - b.ripeAt)[0];
        if (!q) break;
        const skip = Math.min(FAST.skip / 3600, q.ripeAt - now);
        q.problems = q.problems.filter((t) => t > now + skip).map((t) => t - skip);
        q.ripeAt -= skip;
        s.gems -= FAST.gems;
        s.fastBags = (s.fastBags || 0) + 1;
      }
    }
    // (stage 5c2: friends' tricks come due: one put down since you last looked is pulled now if it's in time (or a friend
    // pulled it); else it held the crop at half speed from its quarter till now (pulled late) or its time's end, the holds
    // joined, at most 3/4 of its time; a ripe crop's (or one whose time's up) isn't pulled: no reward)
    for (const pl of s.plots) {
      if (!pl.crop || !pl.tricks) continue;
      for (const t of pl.tricks) {
        if (t.done || t.at > now) continue;
        t.done = true;
        s.tricksAll = (s.tricksAll || 0) + 1;
        const deadline = t.at + t.G * TRICK.window;
        const end = t.at + t.G;
        // (pulled by a friend helping (the product owner: whoever pulls it gets the reward: theirs, not yours) or by you in
        // time)
        if (t.helper) continue;
        if (now <= deadline) {
          trickPulled(pl.crop, pl.tier, trickPrice(s.level), true, now);
          continue;
        }
        const from = Math.max(deadline, pl.holdEnd);
        const to = Math.min(now, end);
        const L = Math.min(Math.max(0, to - from), t.G * TRICK.cap - pl.held);
        if (L > 0 && pl.ripeAt > from) {
          const R = pl.ripeAt - from;
          const before = pl.ripeAt;
          pl.ripeAt = TRICK.speed * L >= R ? from + R / TRICK.speed : pl.ripeAt + (1 - TRICK.speed) * L;
          s.trickDelay = (s.trickDelay || 0) + (pl.ripeAt - before);
          pl.held += L;
        }
        pl.holdEnd = Math.max(pl.holdEnd, to);
        if (now < end && pl.ripeAt > now) trickPulled(pl.crop, pl.tier, trickPrice(s.level), false, now);
        else s.tricksGone = (s.tricksGone || 0) + 1;
      }
    }
    // (harvest what's ripe: problems left when it ripened take their share; friends picked if it waited too long)
    let value = 0;
    s.plots.forEach((pl, i) => {
      const c = pl.crop;
      if (!c || pl.ripeAt > now + 1e-9) return;
      if (A && c.grow >= LUCK_FROM) A.harvest30++; // (stage 7a: crops of half an hour or more)
      const left = pl.problems.filter((t) => t <= pl.ripeAt).length;
      // (one fruit sum (stage 4a; the server's farm_base and grow.js the same): the fruit × the soil, rounded first, then
      // the care's 5%s (rounded), then what friends picked, then luck's ×fruit)
      // (stage 5a1: grass: into the trough (settled first), never sold, never picked or lucky; its XP as any crop's)
      // (stage P: guard berries: into the warehouse (friends pick them too: the product owner's no exception); their XP as
      // any crop's; never sold)
      if (c.special === "trip") {
        // (stage 6t: travel berries: its own fruit less care (no soil, luck or boosts); friends pick them as any crop)
        const b = baseOf(c.fruit, 0, left);
        const got = Math.round(b * (1 - (now > pl.ripeAt + 1e-9 && pickAll ? share() : 0)));
        s.tripBerries = (s.tripBerries || 0) + got;
        s.berriesAll = (s.berriesAll || 0) + got;
        s.berriesLost = (s.berriesLost || 0) + (c.fruit - got);
        s.xp += xpOf(c.xp, pl.tier);
        pl.crop = null;
        return;
      }
      if (c.special === "guard") {
        const b = baseOf(c.fruit, pl.tier, left);
        const f = now > pl.ripeAt + 1e-9 ? share() : 0;
        s.berries += b * (1 - f);
        s.berriesGrown += b;
        s.xp += xpOf(c.xp, pl.tier);
        if (--pl.left > 0) plant(pl, c, now, true);
        else pl.crop = null;
        return;
      }
      if (c.special === "feed") {
        if (A) A.grass++;
        // (stage P: grass picked too, by friends with a paddock: the owner's trough gets the rest)
        const g = baseOf(c.fruit, pl.tier, left) * (pickAll && now > pl.ripeAt + 1e-9 ? 1 - share() : 1);
        ranchCollect(now, day);
        if (ranch) (ranch.trough += g * RANCH.unit), (ranch.trough_out = null);
        s.grassGrown = (s.grassGrown || 0) + g;
        // (stage 5c1: opts.swapGrass: two friends putting all their grass in each other's troughs: the same grass in, and
        // each gets the feeding friend's thanks: a thank-you egg every 10 grass and its XP)
        if (ranch && opts.swapGrass) {
          const was = s.fedGrass || 0;
          s.fedGrass = was + g;
          const eggs = Math.floor(s.fedGrass / BRUSH.eggEvery) - Math.floor(was / BRUSH.eggEvery);
          const worth = eggs * ANIMALS.find((k) => k.kind === "chicken").sell;
          s.gold += worth;
          s.shareGold = (s.shareGold || 0) + worth;
          earned[Math.min(day, days - 1)] += worth;
          s.xp += g * BRUSH.feedXp;
          s.helpXp = (s.helpXp || 0) + g * BRUSH.feedXp;
        }
        s.xp += xpOf(c.xp, pl.tier);
        if (--pl.left > 0) plant(pl, c, now, true);
        else pl.crop = null;
        return;
      }
      const fruit = baseOf(c.fruit, pl.tier, 0);
      const plantOf = c.special === "plant"; // (stage S: a special plant: never picked, never lucky)
      let kept = baseOf(c.fruit, pl.tier, left);
      let picked = 0;
      if (now > pl.ripeAt + 1e-9 && (pickAll || !plantOf)) picked = share(); // (stage P: special plants too)
      // (stage S: a crop started beside a special plant: honey's more fruit (rounded), marigolds' XP, clover's luck)
      const boost = pl.boost || { fruit: 0, xp: 0, luck: 1, sell: 0 };
      const keptBase = kept; // (stage F2: grapes' 10% taken on this: before honey's extra and luck)
      kept += Math.round(kept * boost.fruit);
      let price = c.special === "travel" ? travelPrice(s.level) : c.sell; // (stage 6b2: by your level)
      let qty = 1;
      const m = on.luck && !plantOf ? luckOf(random(), pl.tier, c.grow * 60, boost.luck) : null;
      if (A && m) A.lucky++;
      if (m) (price *= m.price), (qty = m.qty);
      // (stage P: guarded: as many berries as hours it waited ripe, when there are enough: nobody picks it)
      if (picked && s.berries !== undefined) {
        const need = Math.max(1, Math.ceil(now - pl.ripeAt - 1e-9));
        if (s.berries >= need) {
          s.berries -= need;
          s.berriesUsed += need;
          s.savedByBerries += kept * qty * price * picked;
          picked = 0;
        }
      }
      const got = kept * qty * price * (1 - picked);
      if (c.special === "travel") s.travelGold = (s.travelGold || 0) + got;
      s.lostCare += (fruit - kept) * qty * price;
      s.lostPick += kept * qty * price * picked;
      value += got;
      if (boost.fruit) s.boostGold = (s.boostGold || 0) + Math.round(kept - kept / (1 + boost.fruit)) * qty * price * (1 - picked);
      if (boost.sell && !plantOf && c.special !== "travel") {
        const more = Math.round(boost.sell * keptBase * c.sell * (1 - picked));
        value += more;
        s.boostGold = (s.boostGold || 0) + more;
        s.sellGold = (s.sellGold || 0) + more;
      }
      s.xp += xpOf(c.xp, pl.tier) * (1 + boost.xp);
      // (stage S: each harvest counts toward the challenges open at your level: harvests, kinds, lucky harvests)
      for (const k of SPECIAL) {
        const q = sp[k.id];
        if (q.done || s.level < k.level) continue;
        if (k.challenge === "harvest") q.n++;
        else if (k.challenge === "kinds") q.kinds.add(c.id), (q.n = q.kinds.size);
        else if (k.challenge === "lucky" && m) q.n++;
        if (q.n >= k.target) (q.done = true), (q.doneDay = day);
      }
      if (plantOf) {
        s.plantGold = (s.plantGold || 0) + got;
        // (the lantern tree: power_n of your grade's day crop's seeds with each harvest, at their price)
        if (c.power === "seeds") (value += c.power_n * giftSeedPrice(s.level)), (s.plantGold += c.power_n * giftSeedPrice(s.level));
      }
      if (--pl.left > 0) plant(pl, c, now, true);
      else {
        if (plantOf) sp[c.id].at = null;
        pl.crop = null;
      }
    });
    s.gold += value;
    s.sold += value;
    earned[Math.min(day, days - 1)] += value;
    levelUp(now);
    ranchCollect(now, day); // (stage 5a1: every visit, the goods built up since collected and sold)
    merchantStep(now, day); // (stage M: the merchant by the clock, at every visit)
    // (change gold into Sunrise coins while there's room, keeping a day's seeds)
    const sc = Math.floor(Math.min(s.room, (s.gold - 50000) / EXCHANGE));
    if (sc > 0) (s.room -= sc), (s.sc += sc), (s.gold -= sc * EXCHANGE), (scDay[Math.min(day, days - 1)] += sc);
    // (buy land and tiers they can afford, keeping gold for a round of seeds: every plot (and the new one) replanted with the
    // crop they plant (stage 4b: a big buy just before replanting left plots empty a week))
    for (;;) {
      const n = s.plots.length + 1;
      if (n <= MAX_PLOTS && s.level >= PLOT_LEVEL[n] && s.gold - plotPrice(n) >= seedsFor(n)) {
        s.gold -= plotPrice(n);
        s.plots.push({ crop: null, tier: 0 });
        plotAt[n] = +(now / 24).toFixed(1);
        continue;
      }
      if (on.tiers) {
        // (the soil's order (the server's): the lowest tier first, then the lowest plot; that plot or none)
        const pl = nextSoilPlot(s.plots);
        if (pl && pl.tier < TIERS.length - 1 && s.level >= TIERS[pl.tier + 1].level && s.beans >= TIERS[pl.tier + 1].beans && s.gold - tierPrice(pl.tier + 1) >= seedsFor(s.plots.length)) {
          s.gold -= tierPrice(pl.tier + 1);
          s.beans -= TIERS[pl.tier + 1].beans;
          s.beansSpent = (s.beansSpent || 0) + TIERS[pl.tier + 1].beans;
          pl.tier++;
          tierAt[pl.tier] = tierAt[pl.tier] || +(now / 24).toFixed(1);
          continue;
        }
      }
      break;
    }
    // (stage 7b: the field's decorations (opts.decor): one at a time, the cheapest open first, once no plot is left to
    // buy and no tier open at your level (its beans had) is left: land before looks; a day's seeds kept)
    if (opts.decor) {
      const had = (s.decoField = s.decoField || {});
      const landLeft = () => {
        const n = s.plots.length + 1;
        if (n <= MAX_PLOTS && s.level >= PLOT_LEVEL[n]) return true;
        return on.tiers && s.plots.some((q) => q.tier < TIERS.length - 1 && s.level >= TIERS[q.tier + 1].level && s.beans >= TIERS[q.tier + 1].beans);
      };
      for (;;) {
        if (landLeft()) break;
        const d = FIELD_DECOS.filter((x) => had[x.id] === undefined && x.level <= s.level).sort((x, y) => x.price - y.price)[0];
        if (!d || s.gold - d.price < seedsFor(s.plots.length)) break;
        s.gold -= d.price;
        s.decoGoldField = (s.decoGoldField || 0) + d.price;
        had[d.id] = day;
      }
    }
    // (stage 5a1: the ranch: the paddock at its level when the gold allows (seeds kept), then animals while there's room
    // (the newest kind open; each settles first); a bale-only player (opts.bale) feeds bales instead of grass: enough for
    // the eating till its next visit)
    if (opts.ranch) {
      if (!ranch && s.level >= PADDOCK.level && s.ranchPays !== false && s.gold - PADDOCK.price >= seedsFor(s.plots.length)) {
        s.gold -= PADDOCK.price;
        ranch = { trough: PADDOCK.start * RANCH.unit, settled_at: secOf(now), trough_out: null, animals: [] };
        s.paddockAt = day;
      }
      // (stage 5a2: room, in order, once the paddock's full and its level's reached (seeds kept))
      const inPaddock = () => ranch.animals.filter((a) => a.place === "paddock").length;
      while (ranch && !opts.noRoom && ranchRoom < ROOMS.length && inPaddock() >= PADDOCK.room + 2 * ranchRoom) {
        const r = ROOMS[ranchRoom];
        if (s.level < r.level || s.gold - r.price < seedsFor(s.plots.length) || !(s.kindGain * 2 * 31 >= r.price)) break;
        ranchCollect(now, day);
        s.gold -= r.price;
        s.roomSpent = (s.roomSpent || 0) + r.price;
        ranchRoom++;
        // (stage 5a2: the meadow's oldest moved into the new places, as update 50's farm_buy_room)
        for (const a of ranch.animals.filter((x) => x.place === "meadow").slice(0, Math.max(0, PADDOCK.room + 2 * ranchRoom - inPaddock()))) a.place = "paddock";
      }
      while (ranch && inPaddock() < PADDOCK.room + 2 * ranchRoom && ranch.animals.filter((a) => !a.look).length < 30) {
        const k = kindsOf.filter((a) => a.level <= s.level).pop();
        if (!k || s.gold - k.price < seedsFor(s.plots.length)) break;
        ranchCollect(now, day);
        s.gold -= k.price;
        s.animalSpent = (s.animalSpent || 0) + k.price;
        ranch.animals.push({ id: ranch.animals.length, kind: k.kind, grown_at: secOf(now) + RANCH.grow, place: "paddock", progress: 0, goods: 0 });
      }
      // (stage 5a2's task review, M1: a player who fills every place with the best kind: buys it into the meadow and swaps
      // it in for the paddock's least worth, up to 30 animals)
      if (ranch && opts.swap) {
        const worth = (kind) => { const k = ANIMALS.find((x) => x.kind === kind); return (k.sell * 86400) / k.every / k.grass; };
        const best = kindsOf.filter((a) => a.level <= s.level).pop();
        for (let n = 0; best && n < 30 && ranch.animals.filter((a) => !a.look).length < 30 && s.gold - best.price >= seedsFor(s.plots.length); n++) {
          ranchCollect(now, day);
          const inside = ranch.animals.filter((a) => a.place === "paddock");
          const worst = inside.reduce((w, a) => (!w || worth(a.kind) < worth(w.kind) ? a : w), null);
          if (!worst || worth(worst.kind) >= worth(best.kind) - 1e-9) break;
          s.gold -= best.price;
          s.animalSpent = (s.animalSpent || 0) + best.price;
          worst.place = "meadow";
          ranch.animals.push({ id: ranch.animals.length, kind: best.kind, grown_at: secOf(now) + RANCH.grow, place: "paddock", progress: 0, goods: 0 });
        }
      }
      if (ranch && opts.bale) {
        ranchCollect(now, day);
        const rate = ranch.animals.reduce((n, a) => n + kindRates[a.kind].eats, 0);
        const till = (times[v + 1] === undefined ? 24 : times[v + 1] - now) * 3600;
        while (ranch.trough < rate * till && s.gold - BALE.price >= seedsFor(s.plots.length)) {
          s.gold -= BALE.price;
          s.baleSpent = (s.baleSpent || 0) + BALE.price;
          earned[Math.min(day, days - 1)] -= BALE.price; // (gold turned into goods: counted net, so a bale never looks like income)
          ranch.trough += BALE.grass * RANCH.unit;
          ranch.trough_out = null;
        }
      }
    }
    // (golden beans: the fixed rewards from level 40, and golden crops from the rare seeds earned (their expected share))
    if (on.luck && day !== s.rareDay) {
      s.rareDay = day;
      s.beans += s.level >= BEANS_FROM ? BEANS_A_WEEK / 7 : 0;
      // (stage 4c: the week's rare seed (claimed within its 4 weeks: every player does), grown on a plot: its fruit ×2 (the
      // crop's sales once more), golden 1 in 100 or on the 20th rare harvest without one: 2 beans)
      if (day % 7 === 6) {
        const c = rareCropOf(day, s.level);
        if (c) {
          s.rareSince = (s.rareSince || 0) + 1;
          if (A) A.rare++;
          if (random() < GOLDEN || s.rareSince >= GOLDEN_SURE) (s.beans += GOLDEN_BEANS), (s.rareSince = 0);
          const extra = lumpKept(c.fruit * c.sell); // (stage P: picked as any crop)
          s.gold += extra;
          s.rareGold = (s.rareGold || 0) + extra;
          earned[Math.min(day, days - 1)] += extra;
        }
      }
      s.played = (s.played || 0) + 1; // (days played; stage M: the merchant by the clock, at every visit: merchantStep)
      // (stage 4e: a child with the big bed (opts.giants): bought once its gold allows (seeds kept), then a giant a week
      // (the newest open to it): its seed paid, its sale a week on (here at once: a week's crop each week))
      if (opts.giants && day % 7 === 0 && s.level >= BIGBED.level) {
        if (!s.bigbed && s.gold - BIGBED.price >= seedsFor(s.plots.length) + GIANTS[0].seed) {
          s.gold -= BIGBED.price;
          s.bigbed = day;
          s.bigbedPaid = -BIGBED.price;
        }
        // (last week's giant harvested now: its sale; then this week's planted: its seed)
        if (s.giant) {
          const sale = lumpKept(s.giant.sale); // (stage P: a giant picked as any crop: its own fruit)
          if (A) A.giant++;
          s.gold += sale;
          s.bigbedPaid += sale;
          earned[Math.min(day, days - 1)] += sale - s.giant.seed;
          if (s.bigbedPaid >= 0 && s.bigbedBack === undefined) s.bigbedBack = day - s.bigbed;
          s.giant = null;
        }
        const g = s.bigbed !== undefined && GIANTS.filter((k) => k.level <= s.level).pop();
        if (g && s.gold >= g.seed) {
          s.gold -= g.seed;
          s.bigbedPaid -= g.seed;
          s.giant = g;
        }
      }
      // (stage L: a saver (opts.saver) keeps 30 days of gems, then spends them at once on its giant (the best use: every 4
      // hours off a week's giant is a share of another giant's profit), as many bags as the gems buy)
      if (opts.saver && day % 30 === 29 && s.giant) {
        const bags = Math.floor(s.gems / FAST.gems);
        const extra = ((bags * FAST.skip) / 3600 / (7 * 24)) * s.giant.profit;
        s.gems -= bags * FAST.gems;
        s.gold += extra;
        earned[Math.min(day, days - 1)] += extra;
        s.saverGems = (s.saverGems || 0) + bags * FAST.gems;
        s.saverGold = (s.saverGold || 0) + extra;
      }
      // (stage 4d: a child who loves precious crops (opts.precious): each week, on its gift day, the dearest precious seed
      // its level and beans allow (seeds first; soil gets what's left), grown on a plot: its bean bonus on top of what
      // the plot would make; all three grown: the Precious collection's 2 beans back)
      if (opts.precious && day % 7 === 6) {
        const c = PRECIOUS.filter((k) => k.level <= s.level && k.beans <= s.beans).sort((a, b) => b.beans - a.beans || b.level - a.level)[0];
        if (c) {
          s.beans -= c.beans;
          s.beansSpent = (s.beansSpent || 0) + c.beans;
          const bonus = lumpKept(c.bonus); // (stage P: picked as any crop)
          s.gold += bonus;
          earned[Math.min(day, days - 1)] += bonus;
          s.precious = s.precious || new Set();
          s.precious.add(c.id);
          if (s.precious.size === PRECIOUS.length && !s.preciousBack) (s.preciousBack = true), (s.beans += COLLECTIONS.find((k) => k.n === 9).beans);
        }
      }
    }
    // (replant each empty plot with the crop paying most for this player's rhythm: ripe between visits waits)
    // (a crop's span: from now to the first visit they plan after it's ripe (each of its crops); a first-day binge
    // or a grind plans on the next minutes)
    const quick = (p.first && now < 24) || (p.grind && times[v + 1] - now < 0.05);
    // (the planned visit this one is (the nearest: it may be early or late); they plan from it)
    const i0 = first(now);
    const here = i0 > 0 && (i0 >= plan.length || now - plan[i0 - 1] < plan[i0] - now) ? plan[i0 - 1] : plan[Math.min(i0, plan.length - 1)];
    const span = (c) => {
      if (quick) return Math.ceil(c.grow / (p.first && now < 24 ? 2 : 1) - 1e-9) * (p.first && now < 24 ? 2 : 1) / 60 * c.harvests;
      let at = here; // (each of its crops: the first visit they plan after it's ripe)
      for (let k = 0; k < c.harvests; k++) {
        const i = first(Math.max(at + 0.5, at + c.grow / 60 - 1e-9));
        at = i < plan.length ? plan[i] : at + c.grow / 60;
      }
      return at - here;
    };
    const open = crops.filter((c) => c.level <= s.level);
    // (stage S: the plant of the day (opts.potd): its seeds half price today, so its profit is that much more)
    const potd = opts.potd ? plantOfDay(day, s.level) : null;
    const priceOf = (c) => (potd && c.id === potd.id ? halfPrice(c.seed) : c.seed);
    const profitOf = (c) => c.profit + c.seed - priceOf(c);
    // (the crop paying most an hour of their rhythm; among those within 3% of it, the quickest: money sooner)
    const best = Math.max(...open.map((c) => profitOf(c) / span(c)));
    const pick = open.filter((c) => profitOf(c) / span(c) >= 0.97 * best).sort((a, b) => span(a) - span(b));
    const grinding = p.grind && times[v + 1] !== undefined && times[v + 1] - now < 0.05;
    // (stage S (opts.special): each special plant open (its level, its challenge), not standing, planted when it pays for
    // this player's rhythm: its life's sales less its seed, and its power on the plots beside it, against the best crop
    // over the same span; on the empty plot with the most bought plots beside it)
    if (opts.special && !grinding) {
      for (const k of SPECIAL) {
        const q = sp[k.id];
        if (!q.done || q.at !== null || s.level < k.level) continue;
        const empty = s.plots.map((pl, i) => i).filter((i) => !s.plots[i].crop);
        if (!empty.length) break;
        const i = empty.sort((a, b) => neighbours(b, s.plots.length).length - neighbours(a, s.plots.length).length || a - b)[0];
        const nb = neighbours(i, s.plots.length).length;
        const sk = span(k);
        const power = k.power === "fruit" || k.power === "sell" ? k.power_n * nb * best * sk : k.power === "luck" ? (k.power_n - 1) * 0.1 * nb * best * sk : k.power === "seeds" ? k.power_n * k.harvests * giftSeedPrice(s.level) : 0;
        if ((k.profit + power) / sk < best) continue;
        if (s.gold - k.seed < seedsFor(s.plots.length)) continue;
        s.gold -= k.seed;
        s.plantSeeds = (s.plantSeeds || 0) + k.seed;
        s.plots[i].left = k.harvests;
        plant(s.plots[i], k, now, false);
        q.at = i;
        q.planted = (q.planted || 0) + 1;
      }
      // (going for "grow 6 kinds": one plot a visit of the best crop of a kind not harvested since its level, not growing)
      const mk = SPECIAL.find((k) => k.challenge === "kinds");
      const q = sp[mk.id];
      if (!q.done && s.level >= mk.level) {
        const growing = new Set(s.plots.filter((pl) => pl.crop).map((pl) => pl.crop.id));
        const fresh = open.filter((c) => !q.kinds.has(c.id) && !growing.has(c.id)).sort((a, b) => profitOf(b) / span(b) - profitOf(a) / span(a))[0];
        const pl = s.plots.find((x) => !x.crop);
        if (fresh && pl && s.gold >= priceOf(fresh)) {
          s.gold -= priceOf(fresh);
          pl.left = fresh.harvests;
          plant(pl, fresh, now, false);
        }
      }
    }
    // (stage P: opts.guard bushes of guard berries on the first plots, from level 8, replanted when done)
    if (opts.guard && s.level >= GUARD_BERRY.level && !grinding) {
      for (let i = 0; i < Math.min(opts.guard, s.plots.length); i++) { // (as many bushes as seeds: a seed a day, the product owner's)
        const pl = s.plots[i];
        if (pl.crop || s.gold < GUARD_BERRY.seed || s.guardSeedDay === day) continue;
        s.guardSeedDay = day;
        s.gold -= GUARD_BERRY.seed;
        s.berrySeeds += GUARD_BERRY.seed;
        pl.left = GUARD_BERRY.harvests;
        plant(pl, GUARD_BERRY, now, false);
      }
    }
    // (stage 5a1: does a ranch pay for this player? A plot of grass, by its rhythm's cuts, through the open kind's goods,
    // against its best crop: worked out at each visit, for buying the paddock at the next)
    // (stage 5a2: and what one more of the best kind gains a day at this rhythm, its grass plots given up: room is bought
    // only when two of them would pay it back within a month)
    // (stage 5b1: the grass that gives this player most a day: grass, or long grass (opts.noLongGrass: grass only))
    const grassHere = opts.noLongGrass ? GRASS : [GRASS, LONG_GRASS].sort((x, y) => (y.fruit * y.harvests) / span(y) - (x.fruit * x.harvests) / span(x))[0];
    if (opts.ranch) {
      const k = kindsOf.filter((a) => a.level <= s.level).pop() || kindsOf[0];
      const grassADayHere = (grassHere.fruit * grassHere.harvests * 24) / span(grassHere);
      const cropPerPlot = pick[0] ? (pick[0].profit / span(pick[0])) * 24 : 0;
      if (!ranch) s.ranchPays = Boolean(pick[0]) && grassADayHere * ((k.sell * 86400) / k.every / k.grass) > cropPerPlot;
      s.kindGain = (k.sell * 86400) / k.every - (k.grass / grassADayHere) * cropPerPlot;
    }
    // (stage 5a1: grass first, on as many plots as feed the animals (the young too: they'll eat), each plot's grass by
    // its soil; on the poorest soil first; only while a plot of grass, through the animals, pays more than the best crop
    // there would (a player of sense: later in the game the chickens' goods may not))
    if (ranch && !opts.bale && !grinding && ranch.animals.length) {
      const eaters = ranch.animals.filter((a) => a.place === "paddock"); // (stage 5a2: the meadow's don't eat)
      const eat = eaters.reduce((n, a) => n + ANIMALS.find((k) => k.kind === a.kind).grass, 0);
      const perGrass = eaters.reduce((n, a) => { const k = ANIMALS.find((x) => x.kind === a.kind); return n + (k.sell * 86400) / k.every; }, 0) / eat;
      // (a grass plot's grass a day for this player: its 3 cuts over the span its visits give them)
      const G_ = grassHere;
      const cutsADay = (G_.harvests * 24) / span(G_);
      const keepsGrass = pickAll ? 1 - share() : 1; // (stage P: friends pick grass too: a grower plants for what's left)
      let have = s.plots.filter((pl) => pl.crop && pl.crop.special === "feed").reduce((n, pl) => n + baseOf(pl.crop.fruit, pl.tier, 0) * keepsGrass * ((pl.crop.harvests * 24) / span(pl.crop)), 0);
      const empty = s.plots.filter((pl) => !pl.crop).sort((a, b) => a.tier - b.tier);
      for (const pl of empty) {
        if (have >= eat - 1e-9 || s.gold < G_.seed) break;
        const grass = baseOf(G_.fruit, pl.tier, 0) * cutsADay * keepsGrass;
        const crop = pick[0] ? (pick[0].profit / span(pick[0])) * 24 * TIERS[pl.tier].crop : 0;
        // (the whole plot given up for the grass eaten from it)
        if (Math.min(grass, eat - have) * perGrass < crop) break;
        s.gold -= G_.seed;
        pl.left = G_.harvests;
        plant(pl, G_, now, false);
        have += grass;
      }
    }
    s.plots.forEach((pl) => {
      if (pl.crop) return;
      // (stage 6t: a travel berry seed held: planted at once (its plot's day crop given up))
      if (opts.food && !grinding && (s.tripSeeds || 0) > 0) {
        s.tripSeeds--;
        s.berryPlanted = (s.berryPlanted || 0) + 1;
        pl.left = 1;
        plant(pl, TRAVEL_BERRY, now, false);
        return;
      }
      // (stage 6b2: a travel seed held: planted when it pays this player more than the crop they'd plant there (a once-a-day
      // crop: worth more than a day crop at any level, but less than a two-day crop for a player who comes every other
      // day); kept for later otherwise)
      if (opts.travel && !grinding && (s.travelSeeds || []).length && pick[0] && travelPrice(s.level) * TRAVEL[0].fruit >= profitOf(pick[0])) {
        s.travelPlanted = (s.travelPlanted || 0) + 1;
        pl.left = 1;
        plant(pl, s.travelSeeds.shift(), now, false);
        return;
      }
      const c = grinding ? open.find((k) => k.rhythm === "m1") : pick[0];
      if (s.gold < priceOf(c)) return;
      s.gold -= priceOf(c);
      s.potdSaved = (s.potdSaved || 0) + c.seed - priceOf(c);
      s.plantSeed = c.seed;
      if (opts.trace) opts.trace[c.name] = (opts.trace[c.name] || 0) + 1;
      pl.left = c.harvests;
      plant(pl, c, now, false);
    });
    // (stage 6: pet trips: home at its back time; a new one sent with the length that keeps it away the most of the time
    // till the visit it's back for (the farm's rhythms: once a day "once a day", every hour "a couple of hours" by day
    // and "overnight" at night); its snacks' gold not earned; a postcard for every TRIP.card hours away in all (found if
    // one's open, else a spare); a place's set found: its gems)
    if (opts.trips && s.level >= TRIP.level) { // (opts.trips: as the special plants and mosquitoes, its own run: the older checks without)
      if (s.trip && now >= s.trip.back - 1e-9) s.trip = null;
      // (stage 6t: opts.pickers: a player picking travel berries from that many friends growing them (each a bush about
      // every merchant visit, about 3.9 days): a picker's share of each)
      if (opts.food && opts.pickers && day !== s.pickDay) {
        s.pickDay = day;
        s.pickedAcc = (s.pickedAcc || 0) + (opts.pickers * Math.max(1, Math.round(TRIP.harvest * PICK_SHARE))) / 3.9;
        const whole = Math.floor(s.pickedAcc);
        s.pickedAcc -= whole;
        s.tripBerries = (s.tripBerries || 0) + whole;
        s.berriesPickedIn = (s.berriesPickedIn || 0) + whole;
      }
      if (!s.trip) {
        let best = null;
        for (const L of TRIP.lengths) {
          // (stage 6c2: opts.together 'pair': two friends taking turns, every other trip joined for free (no berries))
          const joining = opts.together === "pair" && (s.trips || 0) % 2 === 1;
          if (joining && L.id === "short") continue; // (only overnight and once-a-day trips take a friend)
          if (opts.food && !joining && (s.tripBerries || 0) < foodOf(L.hours)) continue; // (stage 6t: only a length its berries pay for)
          const back = now + L.hours;
          let next;
          for (let i = v + 1; i < times.length; i++) if (times[i] >= back - 1e-9) { next = times[i]; break; }
          if (next === undefined) continue;
          const eff = L.hours / (next - now);
          if (!best || eff > best.eff + 1e-9 || (Math.abs(eff - best.eff) <= 1e-9 && L.hours > best.L.hours)) best = { L, eff };
        }
        if (best && opts.food) {
          // (stage 6t: its berries taken; its old bag's worth back in gold (at home: counted now); a rare seed by chance,
          // sure once TRIP.rareSure hours pass without one, planted at once as the merchant's (its extra crop and golden roll))
          // (stage 6c2: opts.together: 'alt' a main whose alt joins every trip it can (1.5 × its gold); 'pair' two friends
          // taking turns: inviting (1.5 ×, its berries) and joining (free, half a trip's gold at its level, half the
          // chance, half the hours toward the sure one))
          const joining = opts.together === "pair" && (s.trips || 0) % 2 === 1;
          const invited = best.L.id !== "short" && (opts.together === "alt" || (opts.together === "pair" && !joining));
          if (!joining) s.tripBerries -= foodOf(best.L.hours);
          s.firstTripDay = s.firstTripDay === undefined ? day : s.firstTripDay;
          const alone = tripWorth(s.level, best.L.hours);
          const back = joining ? joinGold(s.level, best.L.hours) : invited ? Math.round(alone * TRIP.inviterGold) : alone;
          s.gold += back;
          s.tripGoldBack = (s.tripGoldBack || 0) + back;
          s.togetherExtra = (s.togetherExtra || 0) + back - (joining ? 0 : alone);
          earned[Math.min(day, days - 1)] += back;
          s.rareHours = (s.rareHours || 0) + (joining ? Math.floor(best.L.hours / 2) : best.L.hours);
          if (trnd() < (joining ? TRIP.joinerRare : 1) * (best.L.hours / TRIP.rareEvery) || s.rareHours >= TRIP.rareSure) {
            s.rareHours = 0;
            s.tripRare = (s.tripRare || 0) + 1;
            const rc = rareCropOf(day, s.level);
            s.rareSince = (s.rareSince || 0) + 1;
            if (A) A.rare++;
            if (trnd() < GOLDEN || s.rareSince >= GOLDEN_SURE) (s.beans += GOLDEN_BEANS), (s.rareSince = 0), (s.tripBeans = (s.tripBeans || 0) + GOLDEN_BEANS);
            const extra = rc.fruit * rc.sell;
            s.gold += extra;
            s.rareGold = (s.rareGold || 0) + extra;
            s.tripRareGold = (s.tripRareGold || 0) + extra;
            earned[Math.min(day, days - 1)] += extra;
          }
        } else if (best) {
          const pay = tripWorth(s.level, best.L.hours);
          s.gold -= pay; // (produce packed, not sold: spent, as seeds are, never a fall in what the farm earns)
          s.snackGold = (s.snackGold || 0) + pay;
        }
        if (best) {
          s.trip = { back: now + best.L.hours };
          s.trips = (s.trips || 0) + 1;
          if (A && A.open.trips === undefined) A.open.trips = day;
          s.tripHours = (s.tripHours || 0) + best.L.hours;
          (s.tripsBy = s.tripsBy || {})[best.L.id] = (s.tripsBy[best.L.id] || 0) + 1;
          const open = PLACES.filter((p) => p.level <= s.level).length * TRIP.cards;
          // (stage 6b1: the finds' rule (GARDEN_FARM_TASKS.md, stage 6b1): each slot a postcard not found yet; else a
          // souvenir when one's due (the line: finished places with souvenirs left, by level; the first in line's first
          // at once, then every TRIP.quiet slots with nothing new between); else a spare. Places are finished in order
          // here (their postcards found one place after another, as the server's "the trip's place first" makes them))
          s.souv = s.souv || {};
          // (stage 6t: the product owner's rule: a random open place; while its six aren't all found a random one of its
          // six (a copy: a spare); then one souvenir a trip; then plain finds (every TRIP.spareEvery-th a spare, the rest
          // its seeds))
          if (opts.food) {
            const openP = PLACES.filter((q) => q.level <= s.level);
            const place = openP[Math.floor(trnd() * openP.length)];
            const got = ((s.foundBy = s.foundBy || {})[place.id] = (s.foundBy[place.id] || new Set()));
            let souvToday = false;
            while ((s.cardsGot || 0) < Math.floor(s.tripHours / TRIP.card)) {
              s.cardsGot = (s.cardsGot || 0) + 1;
              (s.slotDays = s.slotDays || []).push(day);
              if (got.size < TRIP.cards) {
                const n = 1 + Math.floor(trnd() * TRIP.cards);
                if (got.has(n)) {
                  s.spares = (s.spares || 0) + 1;
                  (s.spareLog = s.spareLog || []).push({ day, place: place.id });
                  continue;
                }
                got.add(n);
                s.cardsFound = (s.cardsFound || 0) + 1;
                (s.cardDays = s.cardDays || []).push(day);
                (s.newDays = s.newDays || []).push(day);
                if (got.size === TRIP.cards) {
                  (s.gems += TRIP.setGems), (s.tripGems = (s.tripGems || 0) + TRIP.setGems);
                  (s.sixthDay = s.sixthDay || {})[place.id] = day;
                }
                if (s.cardsFound === PLACES.length * TRIP.cards) s.albumDay = s.albumDay || day;
              } else if (!souvToday && (s.souv[place.id] || 0) < souvenirsOf(place.id).length) {
                souvToday = true;
                const k = (s.souv[place.id] = (s.souv[place.id] || 0) + 1);
                s.souvenirs = (s.souvenirs || 0) + 1;
                (s.newDays = s.newDays || []).push(day);
                if (k === 1) (s.souvFirst = s.souvFirst || {})[place.id] = day;
                if (k === souvenirsOf(place.id).length) (s.souvDone = s.souvDone || {})[place.id] = day;
              } else {
                s.plain = (s.plain || 0) + 1;
                s.packets = s.packets || {};
                if (opts.travel && s.plain % TRIP.spareEvery !== 0) {
                  s.packets[place.id] = (s.packets[place.id] || 0) + 1;
                  s.packetsAll = (s.packetsAll || 0) + 1;
                  for (let n = 0; n < TRIP.packet; n++) (s.travelSeeds = s.travelSeeds || []).push(TRAVEL.find((c) => c.place === place.id));
                  if ((s.firstPacket = s.firstPacket || {})[place.id] === undefined) s.firstPacket[place.id] = day;
                } else {
                  s.spares = (s.spares || 0) + 1;
                  (s.spareLog = s.spareLog || []).push({ day, place: place.id });
                }
              }
            }
          }
          while (!opts.food && (s.cardsGot || 0) < Math.floor(s.tripHours / TRIP.card)) {
            const k = (s.cardsGot = (s.cardsGot || 0) + 1);
            (s.slotDays = s.slotDays || []).push(day); // (stage 6c1: each find's day, for the swaps' pair)
            const line = PLACES.filter((p, i) => (s.cardsFound || 0) >= (i + 1) * TRIP.cards && (s.souv[p.id] || 0) < souvenirsOf(p.id).length);
            if ((s.cardsFound || 0) < open) {
              s.cardsFound = (s.cardsFound || 0) + 1;
              (s.cardDays = s.cardDays || []).push(day);
              s.quiet = k;
              (s.newDays = s.newDays || []).push(day);
              if (s.cardsFound % TRIP.cards === 0) {
                (s.gems += TRIP.setGems), (s.tripGems = (s.tripGems || 0) + TRIP.setGems);
                (s.sixthDay = s.sixthDay || {})[PLACES[s.cardsFound / TRIP.cards - 1].id] = day;
              }
              if (s.cardsFound === PLACES.length * TRIP.cards) s.albumDay = s.albumDay || day;
            } else if (line.length && (!s.souv[line[0].id] || s.quiet === undefined || k - s.quiet >= TRIP.quiet)) {
              const p = line[0].id;
              s.souv[p] = (s.souv[p] || 0) + 1;
              s.souvenirs = (s.souvenirs || 0) + 1;
              s.quiet = k;
              (s.newDays = s.newDays || []).push(day);
              if (s.souv[p] === 1) (s.souvFirst = s.souvFirst || {})[p] = day;
              if (s.souv[p] === souvenirsOf(p).length) (s.souvDone = s.souvDone || {})[p] = day;
            } else {
              // (stage 6b2 (opts.travel): every TRIP.spareEvery-th plain find a spare, the rest a packet from the finished
              // place whose seeds you've had fewest of (by level on a tie))
              s.plain = (s.plain || 0) + 1;
              const finished = PLACES.filter((p, i) => (s.cardsFound || 0) >= (i + 1) * TRIP.cards);
              s.packets = s.packets || {};
              if (opts.travel && finished.length && s.plain % TRIP.spareEvery !== 0) {
                const fp = finished.slice().sort((a, b) => (s.packets[a.id] || 0) - (s.packets[b.id] || 0) || a.level - b.level)[0];
                s.packets[fp.id] = (s.packets[fp.id] || 0) + 1;
                s.packetsAll = (s.packetsAll || 0) + 1;
                for (let n = 0; n < TRIP.packet; n++) (s.travelSeeds = s.travelSeeds || []).push(TRAVEL.find((c) => c.place === fp.id));
                if ((s.firstPacket = s.firstPacket || {})[fp.id] === undefined) s.firstPacket[fp.id] = day;
              } else {
                s.spares = (s.spares || 0) + 1;
                // (stage 6c1: the spare's place: a finished place, the one you've had fewest spares of (by level on a tie))
                s.sparesBy = s.sparesBy || {};
                const sp = finished.slice().sort((a, b) => (s.sparesBy[a.id] || 0) - (s.sparesBy[b.id] || 0) || a.level - b.level)[0];
                if (sp) (s.sparesBy[sp.id] = (s.sparesBy[sp.id] || 0) + 1), (s.spareLog = s.spareLog || []).push({ day, place: sp.id });
              }
              // (a plain find while souvenirs are left: how long since something new (the check: about a week))
              if (line.length) s.lineWait = Math.max(s.lineWait || 0, day - (s.newDays || [day]).slice(-1)[0]);
            }
          }
        }
      }
    }
    if (A) achStep(day);
    gemsAt[day] = s.gems;
    heldAt[day] = s.gold;
  }
  // (stage 5c2: a trick on your crop pulled (in time or late): your reward, made new)
  function trickPulled(c, tier, pay, inTime, now) {
    const xp = trickOwnerXp(c, tier);
    const gold = trickOwnerGold(c, pay);
    s.xp += xp;
    s.gold += gold;
    earnAt(now, gold);
    s.trickXp = (s.trickXp || 0) + xp;
    s.trickGold = (s.trickGold || 0) + gold;
    if (inTime) s.tricksInTime = (s.tricksInTime || 0) + 1;
    else s.tricksLate = (s.tricksLate || 0) + 1;
  }
  function plant(pl, c, now, again) {
    const time = TIERS[pl.tier].time;
    pl.crop = c;
    // (stage S: the special plants beside it now give it their powers (worked out at its start); never to a special plant)
    pl.boost = null;
    if (opts.special && c.special !== "plant") {
      const i = s.plots.indexOf(pl);
      const b = { fruit: 0, xp: 0, luck: 1, sell: 0 };
      for (const j of neighbours(i, s.plots.length)) {
        const k = s.plots[j].crop;
        if (!k || k.special !== "plant") continue;
        if (k.power === "fruit") b.fruit += k.power_n;
        if (k.power === "xp") b.xp += k.power_n;
        if (k.power === "luck") b.luck *= k.power_n;
        if (k.power === "sell") b.sell += k.power_n;
      }
      if (b.fruit || b.xp || b.luck !== 1 || b.sell) pl.boost = b;
    }
    pl.ripeAt = now + (c.grow * time) / 60;
    pl.problems = [];
    for (let k = 0; k < problemsOf(c.grow); k++) {
      const at = now + ((c.grow * time) / 60) * (PROBLEM_FROM + (PROBLEM_TO - PROBLEM_FROM) * random());
      // (friends tend each other's farms (stage 3): a share of problems fixed by them, more with more friends)
      if (has(opts.stage).friends && p.friends && random() < Math.min(0.8, p.friends * 0.15)) continue;
      pl.problems.push(at);
    }
    // (friends' tricks (stage 3): each friend a 1 in 10 chance a crop, at most 3, in its first half (opts.trickAll: every
    // friend at every chance, put down just after you leave: the worst case); friends pull some for you (help: your reward
    // stays yours); stage L: only on crops growing half an hour or more; stage 5c2: no loss at harvest: a trick not pulled
    // in time slows the crop (worked out at each visit), pulling one rewards you)
    pl.tricks = null;
    pl.held = 0;
    pl.holdEnd = -Infinity;
    const G = (c.grow * time) / 60;
    if (has(opts.stage).friends && (p.tricks || opts.trickAll) && c.grow >= TRICK_FROM && !c.special) { // (never on grass, precious, special or giant crops)
      let n = 0;
      const list = [];
      for (let f = 0; f < (opts.friendsAll || p.friends) && n < TRICKS_MAX; f++) {
        if (!opts.trickAll && random() >= 0.1) continue;
        n++;
        const at = now + (opts.trickAll ? G * 0.1 + 0.02 * n : G * (0.1 + 0.4 * random())); // (update 58: once it's sprouted, in its first half)
        list.push({ at, G, helper: !opts.trickAll && random() < Math.min(0.8, p.friends * 0.15) });
      }
      if (list.length) pl.tricks = list;
    }
    // (stage 5c2's exploits, each trick timed to be pulled in time, at once: opts.tradeTricks: a friend and you put a weed
    // and a bug on each other's every crop (you pay for yours: the friend's farm as yours); opts.altFed: 3 from alts on
    // each of yours; opts.trickster: you put a weed and a bug on each crop of 20 friends' farms as yours, as gold allows)
    if (has(opts.stage).friends && c.grow >= TRICK_FROM && !c.special && (opts.tradeTricks || opts.altFed || opts.trickster)) {
      const pay = trickPrice(s.level);
      const got = opts.altFed ? 3 : opts.tradeTricks ? 2 : 0;
      for (let k = 0; k < got; k++) trickPulled(c, pl.tier, pay, true, now);
      const send = opts.tradeTricks ? 2 : opts.trickster ? 40 : 0;
      for (let k = 0; k < send && s.gold - pay >= 20000; k++) {
        s.gold -= pay;
        s.trickSpent = (s.trickSpent || 0) + pay;
        const back = trickSenderGold(pay);
        s.gold += back;
        earnAt(now, back - pay);
        s.xp += trickSenderXp(c, pl.tier);
        s.trickXp = (s.trickXp || 0) + trickSenderXp(c, pl.tier);
        s.trickGold = (s.trickGold || 0) + back;
        s.tricksSent = (s.tricksSent || 0) + 1;
      }
    }
    if (again) pl.left = pl.left; // (another crop of the same plant)
  }
  const avg = (a, b) => Math.round(earned.slice(a, Math.min(b, days)).reduce((x, y) => x + y, 0) / (Math.min(b, days) - a));
  const scAvg = (a, b) => +(scDay.slice(a, Math.min(b, days)).reduce((x, y) => x + y, 0) / (Math.min(b, days) - a)).toFixed(1);
  const gemsBy = (d) => gemsAt[Object.keys(gemsAt).map(Number).filter((k) => k <= d).pop()] || 0;
  const heldBy = (d) => heldAt[Object.keys(heldAt).map(Number).filter((k) => k <= d).pop()] || 0;
  // (gold held, in days of the last fortnight's income: is there something to spend it on?)
  const heldDays = (d) => Math.round(heldBy(d) / Math.max(1, earned.slice(Math.max(0, d - 14), d).reduce((x, y) => x + y, 0) / 14));
  const W = [[0, 7], [7, 14], [14, 28], [28, 56], [56, 91], [91, 182], [182, 365]];
  return { who, decoField: s.decoField || {}, earnedDays: earned, heldGold: [heldBy(182), heldBy(364)], ach: A ? { at: A.at, open: Object.assign({ paddock: s.paddockAt, bigbed: s.bigbed }, A.open), trophies: A.trophies, gems: A.gems, gold: Math.round(A.gold), stars: A.stars } : null, level: s.level, plots: s.plots.length, tiers: s.plots.reduce((a, q) => a + q.tier, 0), gold: Math.round(s.gold), perDay: W.map(([a, b]) => avg(a, b)), sc: W.map(([a, b]) => scAvg(a, b)), care: s.sold ? +((100 * s.lostCare) / (s.sold + s.lostCare + s.lostPick)).toFixed(1) : 0, pick: s.sold ? +((100 * s.lostPick) / (s.sold + s.lostCare + s.lostPick)).toFixed(1) : 0, levelAt, plotAt, tierAt, gems30: gemsBy(30), gems60: gemsBy(60), gems365: gemsBy(364), held: [14, 28, 56, 91, 182, 364].filter((d) => d < days).map(heldDays), beans: Math.round(s.beans), blue: s.plots.filter((q) => q.tier >= 4).length, bigbed: s.bigbed, bigbedBack: s.bigbedBack, visits: times.length, rareGold: s.rareGold || 0, earnedAll: earned.reduce((x, y) => x + y, 0), tendXp: Math.round(s.tendXp || 0), helpXp: Math.round(s.helpXp || 0), fastBags: s.fastBags || 0, saverGems: s.saverGems || 0, saverGold: s.saverGold || 0, spDone: Object.fromEntries(SPECIAL.map((k) => [k.id, sp[k.id].doneDay])), spPlanted: Object.fromEntries(SPECIAL.map((k) => [k.id, sp[k.id].planted || 0])), plantGold: Math.round(s.plantGold || 0), plantSeeds: s.plantSeeds || 0, giftGold: Math.round(s.giftGold || 0), potdSaved: s.potdSaved || 0, ranchGold: Math.round(s.ranchGold || 0), grassGrown: s.grassGrown || 0, baleSpent: s.baleSpent || 0, animalSpent: s.animalSpent || 0, paddockAt: s.paddockAt, animals: ranch ? ranch.animals.length : 0, room: ranchRoom, roomSpent: s.roomSpent || 0, kindsHeld: ranch ? [...new Set(ranch.animals.map((a) => a.kind))].length : 0, acornsAll: s.acornsAll || 0, giantGold: Math.round(s.giantGold || 0), merchantSeeds: s.merchantSeeds || 0, merchantBeans: s.merchantBeans || 0, merchantVisits: s.merchant ? s.merchant.visits : 0, merchantSeen: s.merchant ? s.merchant.seen : 0, decos: (s.decoHad || []).length, decoDays: s.decoDays || {}, wares: (s.waresHad || []).filter((id) => THINGS.some((x) => x.id === id)).length, looks: (s.waresHad || []).filter((id) => LOOKS.some((x) => x.id === id)).length, wareDays: s.wareDays || {}, wareAcorns: s.wareAcorns || 0, lookAnimals: ranch ? ranch.animals.filter((a) => a.look).length : 0, decoAcorns: s.decoAcorns || 0, brushes: s.brushes || 0, brushXp: Math.round(s.brushXp || 0), shareGold: Math.round(s.shareGold || 0), fedGrass: s.fedGrass || 0, tricksAll: s.tricksAll || 0, tricksInTime: s.tricksInTime || 0, tricksLate: s.tricksLate || 0, tricksGone: s.tricksGone || 0, trickXp: Math.round(s.trickXp || 0), trickGold: Math.round(s.trickGold || 0), trickSpent: Math.round(s.trickSpent || 0), tricksSent: s.tricksSent || 0, trickDelay: +(s.trickDelay || 0).toFixed(1), decoGold: Math.round(s.decoGold || 0), beansAll: Math.round(s.beans + (s.beansSpent || 0)), boostGold: Math.round(s.boostGold || 0), cloudsAll: s.cloudsAll || 0, cloudsInTime: s.cloudsInTime || 0, cloudsLate: s.cloudsLate || 0, cloudsGone: s.cloudsGone || 0, cloudsSent: s.cloudsSent || 0, cloudXp: Math.round(s.cloudXp || 0), cloudGold: Math.round(s.cloudGold || 0), cloudSpent: Math.round(s.cloudSpent || 0), lostPickGold: Math.round(s.lostPick), togetherExtra: Math.round(s.togetherExtra || 0), berriesGrown: Math.round(s.berriesGrown || 0), berriesUsed: s.berriesUsed || 0, berrySeeds: s.berrySeeds || 0, savedByBerries: Math.round(s.savedByBerries || 0), trips: { gold: s.snackGold || 0, n: s.trips || 0, hours: s.tripHours || 0, found: s.cardsFound || 0, spares: s.spares || 0, gems: s.tripGems || 0, newDays: s.newDays || [], albumDay: s.albumDay || null, by: s.tripsBy || {}, souvenirs: s.souvenirs || 0, sixthDay: s.sixthDay || {}, souvFirst: s.souvFirst || {}, souvDone: s.souvDone || {}, lineWait: s.lineWait || 0, packets: s.packetsAll || 0, byPlace: s.packets || {}, firstPacket: s.firstPacket || {}, travelGold: Math.round(s.travelGold || 0), travelPlanted: s.travelPlanted || 0, slotDays: s.slotDays || [], cardDays: s.cardDays || [], spareLog: s.spareLog || [], berries: s.berriesAll || 0, berriesLost: s.berriesLost || 0, berriesPickedIn: s.berriesPickedIn || 0, seedsBought: s.tripSeedsAll || 0, seedGold: s.tripSeedGold || 0, goldBack: s.tripGoldBack || 0, rare: s.tripRare || 0, rareGold: s.tripRareGold || 0, beans: s.tripBeans || 0, firstDay: s.firstTripDay === undefined ? null : s.firstTripDay } };
}

// (stage 7b: the decorations' runs: each way of playing with and without the buyer, the ranch on; once a day 3 years)
const DECO_WHO = ["once a day (after school)", "every third day", "weekends only (Sat and Sun, 3 times)"];
let decoCache = null;
export function decoRuns() {
  if (!decoCache) decoCache = Object.fromEntries(DECO_WHO.map((w) => { const d = w === DECO_WHO[0] ? 1095 : 365; return [w, { base: play(w, { ranch: true, days: d }), deco: play(w, { ranch: true, decor: true, days: d }) }]; }));
  return decoCache;
}
// (stage 7c: the events' checks: half the event's days on the smallest farm that joins reaches the last step; every hour
// at most 2.5 × once a day on the same farm; the event crops pay as the crop they stand for)
export function eventChecks(want) {
  // (the full review: "Back every year" with rows behind it: the calendar at least three years ahead of today)
  want(EVENTS.filter((e) => e.kind === "lunar").every((e) => e.animal === ZODIAC[(e.year - 2020) % 12] && e.thing === "garden.event_zodiac_" + e.animal) && zodiacOf(2027) === "goat" && zodiacOf(2028) === "monkey" && zodiacOf(2036) === "dragon" && zodiacOf(2019) === "pig", "each Lunar New Year's animal its year's (2027 the goat, 2028 the monkey, 2036 the dragon) and its lantern");
  // (stage 7g1: no two events' days, with their 14 days' notice, ever overlap: one event on or coming at a time; every
  // kind's row, its crops, steps and stall there)
  const win = EVENTS.map((e) => ({ id: e.id, a: Date.parse(e.first) - 14 * 86400000, b: Date.parse(e.last) })).sort((x, y) => x.a - y.a);
  want(win.every((w, i) => i === 0 || win[i - 1].b < w.a), "no two events' days (with their notice) overlap");
  want(EVENT_KINDS.every((k) => EVENTS.some((e) => e.kind === k.kind) && EVENT_CROPS.some((c) => c.kind === k.kind && c.id === k.gold_crop) && EVENT_STEPS.some((x) => x.kind === k.kind) && EVENT_WARES.some((w) => w.kind === k.kind)) && EVENTS.every((e) => EVENT_KINDS.some((k) => k.kind === e.kind)), "each kind of event: its calendar, its token's crop, its steps and stall");
  const lastYear = Math.max(...EVENTS.map((e) => e.year));
  want(lastYear >= new Date().getUTCFullYear() + 3, "the events' calendar runs to " + lastYear + ": at least three years ahead (add the next years' rows in an update)");
  for (const e of EVENTS) {
    const days = Math.round((Date.parse(e.last) - Date.parse(e.first)) / 86400000) + 1;
    const small = plotsAt(e.level);
    const half = Math.ceil(days / 2);
    const once = lanternsADay([16.5], small, e.kind) * (half - 1); // (the first day's crops harvested from the second)
    const last = EVENT_STEPS.filter((x) => x.kind === e.kind).pop();
    want(once >= last.lanterns, e.name + " " + e.year + ": once a day on " + half + " of " + days + " days on level " + e.level + "'s " + small + " plots makes " + Math.round(once) + " red lanterns (the last step wants " + last.lanterns + ")");
    for (const plots of [small, MAX_PLOTS]) {
      const r = lanternsADay(PLAYERS["every hour (7 to 21)"].visits, plots, e.kind) / lanternsADay([16.5], plots, e.kind);
      want(r <= 2.5, e.name + ": every hour makes " + r.toFixed(2) + " × once a day's red lanterns on " + plots + " plots (want at most 2.5)");
    }
  }
  for (const c of EVENT_CROPS) for (let L = 5; L <= MAX_LEVEL; L++) { // (stage 7d: to level 100, the later grades on sale)
    const on = CROPS.filter((k) => k.stage <= ON_SALE && !k.special && k.rhythm === c.rhythm && k.level <= L).sort((a, b) => b.profit - a.profit)[0];
    if (!on) continue;
    const p = eventPrice(c, L);
    want(p.sell * c.fruit - p.seed >= 0.9 * on.profit, c.name + " at level " + L + ": " + (p.sell * c.fruit - p.seed) + " a crop against " + on.name + "'s " + on.profit + " (want at least 0.9 ×)");
  }
  want(EVENT_WARES.filter((w) => w.what === "seeds").every((w) => w.lanterns / w.n > EVENT_CROPS.find((c) => c.id === w.item).lanterns) && EVENT_CROPS.every((c) => c.lanterns >= 1 && c.grow >= 30), "the stall's seeds cost more red lanterns than their harvests give; every event crop grows half an hour or more (nothing pumps red lanterns)");
  want(EVENT_STEPS.every((x) => x.what !== "beans") && EVENT_WARES.every((w) => !["beans", "gems"].includes(w.what)), "no golden bean in the pass or the stall (R6), no gems at the stall");
  // (stage 7c2a: the premium plants their free twins' numbers at every level; the premium side's price R5's; its rewards
  // on steps 2 to 10 only, the plants early (steps 2 and 4: grown while it's on))
  for (const c of EVENT_CROPS.filter((k) => k.premium)) {
    const t = EVENT_CROPS.find((k) => k.id === c.twin);
    want(["rhythm", "grow", "fruit", "lanterns", "xp", "kind"].every((k) => c[k] === t[k]) && Array.from({ length: MAX_LEVEL }, (_, i) => i + 1).every((L) => JSON.stringify(eventPrice(c, L)) === JSON.stringify(eventPrice(t, L))), c.name + ": its free twin's (" + t.name + ") numbers and price at every level: gems buy a look, never more gold or red lanterns a plot");
  }
  want(EVENT_PREMIUM.gems === GEM_ITEMS["event pass (premium side: nothing with a chance)"].gems && EVENT_PREMIUM_STEPS.every((x) => [2, 4, 6, 8, 10].includes(x.step)) && EVENT_PREMIUM_STEPS.filter((x) => x.what === "crop").every((x) => x.step <= 4), "the premium side: " + EVENT_PREMIUM.gems + " gems (R5's), its rewards on steps 2, 4, 6, 8 and 10 only, its plants on steps 2 and 4");
  // (the stage review: each way of playing through it, on the smallest farm that joins and the biggest)
  for (const e of EVENTS) {
    const small = plotsAt(e.level);
    const R = (who, plots) => eventRun(who, e, plots);
    for (const plots of [small, MAX_PLOTS]) {
      const once = R("once a day (after school)", plots);
      const hour = R("every hour (7 to 21)", plots);
      want(hour.earned <= 2.5 * once.earned, e.name + " " + e.year + " on " + plots + " plots: every hour earns " + hour.earned + " red lanterns, once a day " + once.earned + " (want at most 2.5 ×)");
      for (const who of EVENT_WHO) {
        const r = R(who, plots);
        const L = e.level + (plots === MAX_PLOTS ? 55 : 0);
        const gold = (r.held + r.late) * lanternGold(L, e.kind);
        const crops = r.fruit * eventPrice(EVENT_CROPS.find((c) => c.id === r.crop), L).sell;
        want(gold <= 0.25 * crops, who + " on " + plots + " plots: the end's farm gold " + gold + " at most a quarter of what its crops sold for (" + crops + ")");
      }
    }
    want(R("every other day", small).steps === EVENT_STEPS.filter((x) => x.kind === e.kind).length, e.name + " " + e.year + ": every other day (half the days) on " + small + " plots reaches the last step");
    // (gems: the pass's in each year's, still within 3,000 for the most active)
    const ach = achRuns();
    const passGems = (who) => R(EVENT_WHO.includes(who) ? who : "once a day (after school)", MAX_PLOTS).gems;
    for (const w of Object.keys(ach)) want(ach[w].gems365 + passGems(w) + (w === "every hour (7 to 21)" ? INVITES_MAX * INVITE_GEMS + COLLECTIONS.reduce((t, c) => t + c.gems, 0) : 0) <= 3000, w + " with achievements and " + e.name + "'s pass: " + (ach[w].gems365 + passGems(w)) + " gems in a year (want at most 3,000)");
  }
}
// (the ways of playing an event is printed and checked for)
export const EVENT_WHO = ["every hour (7 to 21)", "twice (breakfast, after school)", "once a day (after school)", "once a day, 5 friends playing tricks", "every other day", "every third day", "weekends only (Sat and Sun, 3 times)"];
// (stage 7c1 (the stage review): an event played by a way of playing: each of its days the player plays (its days of the
// week, every other or third day, a missed day in 5), every plot on the event crop earning most red lanterns for those
// visits, planted at a visit, harvested at the first visit once ripe; crops ripe after its last day pay farm gold. Friends'
// tricks take fruit, never red lanterns (fixed a harvest). The steps reached, their gems and acorns; the stall (the post
// first); what's left for the end)
export function eventRun(who, e, plots) {
  const p = PLAYERS[who];
  const days = Math.round((Date.parse(e.last) - Date.parse(e.first)) / 86400000) + 1;
  const plays = (d) => {
    const wd = (new Date(Date.parse(e.first) + d * 86400000).getUTCDay() + 6) % 7; // (0 Monday: PLAYERS' days)
    return !(p.days && !p.days.includes(wd)) && !(p.every && d % p.every) && !(p.skip && d % 5 === 4);
  };
  let best = null;
  for (const c of EVENT_CROPS.filter((k) => k.kind === e.kind && !k.premium)) { // (the premium plants their twins' numbers: a check)
    let lan = 0;
    let late = 0;
    let crops = 0;
    let ripe = null;
    for (let d = 0; d < days + 7; d++) {
      if (!plays(d)) continue;
      for (const h of p.visits) {
        const t = d * 24 + h;
        if (ripe !== null && t + 1e-9 >= ripe) (d < days ? (lan += c.lanterns) : (late += c.lanterns)), (crops += 1), (ripe = null);
        if (ripe === null && d < days) ripe = t + c.grow / 60;
      }
    }
    const r = { crop: c.id, earned: lan * plots, late: late * plots, fruit: crops * plots * c.fruit * (p.tricks ? 0.9 : 1) };
    if (!best || r.earned > best.earned) best = r;
  }
  const steps = EVENT_STEPS.filter((x) => x.kind === e.kind && x.lanterns <= best.earned);
  const sum = (what) => steps.filter((x) => x.what === what).reduce((t, x) => t + x.n, 0);
  const post = EVENT_WARES.find((w) => w.kind === e.kind && w.once);
  const buys = post && best.earned >= post.lanterns;
  return Object.assign(best, { who, plots, steps: steps.length, gems: sum("gems"), acorns: sum("acorns"), post: Boolean(buys), held: best.earned - (buys ? post.lanterns : 0) });
}
// (stage 7a: the achievement runs: every part of the farm played, once a day for 3 years (its first year for the gems),
// the rest a year; cached, as the checks and the printout both read them)
const ACH_OPTS = { ranch: true, trips: true, travel: true, food: true, giants: true, special: true, ach: true };
const ACH_WHO = ["once a day (after school)", "weekends only (Sat and Sun, 3 times)", "an hour of radishes a day (7 pm), then a daily crop", "every hour (7 to 21)", "every hour, helps 10 friends", "every third day"];
let achCache = null;
export function achRuns() {
  if (!achCache) achCache = Object.fromEntries(ACH_WHO.map((w) => [w, play(w, Object.assign({ days: w === ACH_WHO[0] ? 1095 : 365 }, ACH_OPTS))]));
  return achCache;
}
// (the day a player had an achievement's part of the farm: the paddock or the big bed bought, the first trip, the first
// soil step, else the level it opens)
export function achPart(r, a) {
  const o = r.ach.open;
  if (a.group === "ranch") return o.paddock;
  if (a.what === "giant") return o.bigbed;
  if (a.group === "trips") return o.trips;
  if (a.what === "soil") return o.soil;
  return a.opens > 1 ? r.levelAt[a.opens] : 0;
}
// The checks: the PRD's rules ("The numbers"); each says what's broken
export function check(opts = {}) {
  const at0 = (r, L) => r.levelAt[L] || 9999;
  const results = Object.keys(PLAYERS).map((w) => play(w, opts));
  const by = Object.fromEntries(results.map((r) => [r.who, r]));
  const once = by["once a day (after school)"];
  const twice = by["twice (breakfast, after school)"];
  const checks = [];
  const want = (ok, words) => checks.push({ ok: Boolean(ok), words });
  const when = ["week 1", "week 2", "weeks 3-4", "weeks 5-8", "weeks 9-13", "weeks 14-26", "weeks 27-52"];
  for (let w = 1; w < when.length; w++) {
    // (1.35 once land tiers come: a child who earns a little more buys richer land a little sooner)
    const most = has(opts.stage).tiers ? 1.35 : 1.3;
    want(by["every hour (7 to 21)"].perDay[w] <= most * twice.perDay[w], when[w] + ": every hour earns more than " + most + " × twice a day");
    want(once.perDay[w] >= 0.85 * twice.perDay[w], when[w] + ": once a day earns less than 0.85 × twice a day");
    // (missing 1 day in 5 plays 4 days in 5; friends pick crops left a day; with land tiers it buys them later)
    // (these two players have 5 friends picking every crop the moment it's ripe (the product owner, 22 December 2026:
    // picking as soon as ripe, not a setting): each crop loses up to 30%, so they earn about half to three quarters of a
    // once-a-day child without friends (planned, with the label's time and a quarter: 0.7 and 0.8))
    want(by["once a day, missing 1 day in 5"].perDay[w] >= 0.45 * once.perDay[w], when[w] + ": missing 1 day in 5 (5 friends picking) earns less than 0.45 × once a day");
    if (w >= 2) want(by["every other day"].perDay[w] >= 0.5 * once.perDay[w], when[w] + ": every other day (5 friends picking) earns less than 0.5 × once a day");
    if (w >= 2) want(by["every third day"].perDay[w] >= 0.7 * once.perDay[w], when[w] + ": every third day earns less than 0.7 × once a day");
    // (weeks 5 to 13 taken together (stage 4c): a weekends-only child's one plot bought on a Saturday or a Sunday swings a
    // single window by ±0.05 (seen 0.43 to 0.51 for changes of under 1% of income); from week 14 each window)
    if (w >= 5) want(by["weekends only (Sat and Sun, 3 times)"].perDay[w] >= 0.5 * once.perDay[w], when[w] + ": weekends only earns less than 0.5 × once a day (the weekly crop, from its fourth weekend)");
    if (w === 4) {
      const wk = by["weekends only (Sat and Sun, 3 times)"];
      const span = (r) => (r.perDay[3] * 28 + r.perDay[4] * 35) / 63;
      want(span(wk) >= 0.5 * span(once), "weeks 5 to 13: weekends only earns " + (span(wk) / span(once)).toFixed(2) + " × once a day (want at least 0.5)");
    }
    if (w >= 2) want(by["weekends only (Sat and Sun, 3 times)"].perDay[w] <= 1.1 * once.perDay[w], when[w] + ": weekends only earns more than 1.1 × once a day");
    if (w >= 2) want(by["weekends only (Sat and Sun, 3 times)"].sc[w] >= 0.8 * once.sc[w], when[w] + ": weekends only gets less than 0.8 × once a day's Sunrise coins (the room saves a week)");
    want(by["once a day, a 2-hour first day"].perDay[w] <= 1.1 * once.perDay[w], when[w] + ": a 2-hour first day still pays later");
    want(by["an hour of radishes a day (7 pm), then a daily crop"].perDay[w] <= 1.3 * once.perDay[w], when[w] + ": an hour of minute crops a day earns more than 1.3 × once a day");
    // (Sunrise coins: the room saves up a week, so coming every third day gets as much as once a day)
    want(results.every((r) => r.sc[w] <= 60), when[w] + ": someone changes more than 60 Sunrise coins a day");
    if (w >= 2) want(by["every third day"].sc[w] >= 0.9 * once.sc[w], when[w] + ": every third day gets less than 0.9 × once a day's Sunrise coins");
  }
  want(once.sc[0] >= 15 && once.sc[0] <= 25, "week 1: once a day changes " + once.sc[0] + " Sunrise coins a day (want about 20)");
  want(by["once a day, a 2-hour first day"].perDay[0] <= 1.6 * once.perDay[0], "week 1: a 2-hour first day earns more than 1.6 × once a day");
  want(results.every((r) => r.gold >= 0), "someone ran out of farm gold (the seed trap)");
  // (care: tending loses nothing; the careless lose a little, never more than half)
  want(by["every hour (7 to 21)"].care <= 0.5, "every hour loses " + by["every hour (7 to 21)"].care + "% to poor care (it tends)");
  want(twice.care <= 3, "twice a day loses " + twice.care + "% to poor care (it tends half-way, mostly)");
  want(once.care <= 12, "once a day loses " + once.care + "% to poor care (want at most 12%)");
  want(by["once a day, never tends"].care <= 50, "never tending loses more than half");
  // (helping friends with no daily cap (stage L): a little quicker, never a race (XP only; a level's gold and gems):
  // once a day with 20 friends against once a day; every hour with 10 against every hour (its level 20 against twice a day)
  if (has(opts.stage).friends) {
    const helper = by["once a day, helps 20 friends"];
    const hourly = by["every hour, helps 10 friends"];
    const every = by["every hour (7 to 21)"];
    want(at0(helper, 20) >= 0.75 * at0(once, 20), "once a day helping 20 friends reaches level 20 on day " + at0(helper, 20) + " (once a day: " + at0(once, 20) + "; want at least 0.75 × its time)");
    want(at0(hourly, 20) >= 0.6 * at0(twice, 20), "every hour helping 10 friends reaches level 20 on day " + at0(hourly, 20) + " (twice a day: " + at0(twice, 20) + "; want at least 0.6 × its time)");
    // (weeks 1 to 4 taken together: levels come quickly then, and a plot bought a few days sooner swings one week (every
    // hour helping 10: 1.23 × in week 2 alone, 1.04 in weeks 3 to 4); from week 5 each window)
    const first4 = (r) => (r.perDay[0] * 7 + r.perDay[1] * 7 + r.perDay[2] * 14) / 28;
    want(first4(helper) <= 1.15 * first4(once), "weeks 1 to 4: once a day helping 20 friends earns " + (first4(helper) / first4(once)).toFixed(2) + " × once a day (want at most 1.15)");
    want(first4(hourly) <= 1.15 * first4(every), "weeks 1 to 4: every hour helping 10 friends earns " + (first4(hourly) / first4(every)).toFixed(2) + " × every hour (want at most 1.15)");
    for (let w = 3; w < when.length; w++) {
      want(helper.perDay[w] <= 1.15 * once.perDay[w], when[w] + ": once a day helping 20 friends earns " + (helper.perDay[w] / once.perDay[w]).toFixed(2) + " × once a day (want at most 1.15)");
      want(hourly.perDay[w] <= 1.15 * every.perDay[w], when[w] + ": every hour helping 10 friends earns " + (hourly.perDay[w] / every.perDay[w]).toFixed(2) + " × every hour (want at most 1.15)");
    }
    // (picking (stage 3b) has no day's limit now (the product owner: per plant, not per day): what a picker gains depends
    // on how many friends' crops wait ripe; the owner's side is modelled (5 friends picking every crop, up to 30% of it))
    // (3c: every invite rewarded keeps gems special for the most active player; the welcome back worth less than a day of
    // a once-a-day child's crops at every level (a small hello, not a reason to stay away))
    const colGems = COLLECTIONS.reduce((t, c) => t + c.gems, 0);
    want(by["every hour (7 to 21)"].gems365 + INVITES_MAX * INVITE_GEMS + colGems <= 3000, "every hour with every invite rewarded and every collection: " + (by["every hour (7 to 21)"].gems365 + INVITES_MAX * INVITE_GEMS + colGems) + " gems in a year (want at most 3,000)");
    for (let L = 1; L <= MAX_LEVEL; L++) want(giftSeeds(L).worth <= plotsAt(L) * 24 * rateOf(L), "the welcome back's seeds at level " + L + " are worth more than a day of a once-a-day child's crops");
    want(pickOf(8, 0) === 1 && pickOf(8, 1) === 1 && pickOf(8, 2) === 0 && pickOf(2, 0) === 0 && pickOf(20, 0) === 2 && pickOf(20, 4) === 2 && pickOf(20, 6) === 0, "a pick's sum: a carrot's 8 twice 1, a radish's 2 never, 20 three times 2");
  }
  // (stage 4e: the giants and the big bed: a giant sells for at least 3 × its seed; its profit a week about a day of a
  // once-a-day child's farm; never the best gold a plot-hour for a child who plays every hour; the big bed adds at most
  // about 15% and pays back within 60 days)
  if (has(opts.stage).tiers) {
    for (const g of GIANTS) {
      want(g.sale >= 3 * g.seed, g.name + ": its harvest sells for less than 3 × its seed");
      want(Math.abs(g.profit / dayGold(g.level) - 1) <= 0.1, g.name + ": its profit a week isn't about a day's farm at level " + g.level + " (" + Math.round(g.profit) + " against " + Math.round(dayGold(g.level)) + ")");
      want(g.profit / (168 * g.size * g.size) <= rateOf(g.level), g.name + ": more gold a plot-hour than an ordinary crop for a child who plays every hour");

    }
    want((60 * GIANTS[0].profit) / 7 >= BIGBED.price, "the big bed doesn't pay back within 60 days of giant pumpkins (" + BIGBED.price + ")");
    if (!opts.stage) {
      const grow = play("once a day (after school)", { giants: true });
      want((once.levelAt[45] || 9999) <= 365, "once a day: the giant sunflower's level 45 isn't reached within a year (" + once.levelAt[45] + ")");
      want(grow.bigbed !== undefined && grow.bigbedBack !== undefined && grow.bigbedBack <= 60, "once a day: the big bed bought and paid back within 60 days, its giants' sales counted at harvest (bought day " + grow.bigbed + ", back in " + grow.bigbedBack + ")");
      // (what it adds: once a day with it against without, the second half of the year, at most about 15%)
      const more = grow.perDay[6] / once.perDay[6] - 1;
      want(more <= 0.16, "once a day: the big bed adds " + Math.round(more * 100) + "% to the second half-year's gold (want at most about 15%)");
    }
  }
  // (stage 4d: a bean's precious crop out-earns every ordinary crop of its rhythm and grade over the same days)
  if (has(opts.stage).tiers)
    for (const c of PRECIOUS) {
      const a = c.profit / (c.gap * c.harvests);
      const rivals = CROPS.filter((k) => k.rhythm === c.rhythm && gradeOf(k.level) === gradeOf(c.level));
      for (const k of rivals) want(a > k.profit / (k.gap * k.harvests), c.name + " earns less a day than " + k.name + " (a bean should always beat an ordinary crop)");
      want(c.seed === 0 && c.beans >= 1 && c.special === "precious", c.name + ": its seed costs beans, not gold");
    }
  // ----- stage 5c2: tricks that reward both -----
  if (has(opts.stage).friends && !opts.stage) {
    const log5c2 = [];
    // (each level's price, both rewards on its grade's once-a-day crop, together always under the price: every crop,
    // every pair of levels (the lower's price), a bag bought low and used high never pays more than it cost)
    let under = true;
    for (const c of CROPS.filter((k) => k.grow >= TRICK_FROM && !k.special)) for (const a of [1, 5, 10, 20, 30, 40, 60, 80, 100]) for (const b of [1, 10, 30, 60, 100]) {
      const pay = trickPrice(Math.min(a, b));
      if (trickOwnerGold(c, pay) + trickSenderGold(pay) >= pay) under = false;
      if (trickSenderGold(trickPrice(Math.min(a, b))) > trickPrice(Math.min(a, b))) under = false;
    }
    want(under, "a trick's two rewards always under its price (every crop, every pair of levels, at the lower's price)");
    for (const L of [10, 20, 30, 40, 60]) {
      const c = CROPS.filter((k) => k.rhythm === "day" && k.level <= L && !k.special).pop();
      if (c) log5c2.push("L" + L + ": a trick " + trickPrice(L) + " gold; on " + c.name + " the owner +" + trickOwnerXp(c, 0) + " XP and " + trickOwnerGold(c, trickPrice(L)) + " gold, the sender +" + trickSenderXp(c, 0) + " XP and " + trickSenderGold(trickPrice(L)) + " gold; slowed at most " + ((c.grow / 60) * TRICK.cap * (1 - TRICK.speed)).toFixed(1) + " hours");
    }
    // (every way of playing with 5 friends tricking at every chance, just after it leaves: its income, the share pulled
    // in time (the product owner accepts the loss: no floor), printed)
    for (const who of Object.keys(PLAYERS)) {
      const t = play(who, { stage: opts.stage, friendsAll: 5, trickAll: true });
      const plain = by[who];
      log5c2.push(who + ", 5 friends tricking at every chance: income " + (t.earnedAll / Math.max(1, plain.earnedAll)).toFixed(2) + " ×, " + t.tricksAll + " tricks: " + t.tricksInTime + " pulled in time, " + t.tricksLate + " late, " + t.tricksGone + " gone; " + t.trickXp + " XP and " + t.trickGold + " gold from them; crops later by " + t.trickDelay + " hours in all");
    }
    // (the exploits: at most 1.15 × once a day's (or every hour's) gold, level 20 and 40 at least 0.75 × its time)
    const at0x = (r, L) => r.levelAt[L] || 999;
    for (const [who, opt, tag] of [["once a day (after school)", { tradeTricks: true }, "two friends trading tricks"], ["every hour (7 to 21)", { tradeTricks: true }, "two friends trading tricks every hour"], ["once a day (after school)", { altFed: true }, "a main fed by 4 alts"], ["every hour (7 to 21)", { altFed: true }, "a main fed by 4 alts every hour"], ["once a day (after school)", { trickster: true }, "a trickster with 20 friends"], ["every hour (7 to 21)", { trickster: true }, "a trickster with 20 friends every hour"], ["an hour of radishes a day (7 pm), then a daily crop", { tradeTricks: true }, "two friends trading tricks on short crops"]]) {
      const r = play(who, Object.assign({ stage: opts.stage }, opt));
      const o = by[who];
      const span = (q) => (q.perDay[3] * 28 + q.perDay[4] * 35 + q.perDay[5] * 91 + q.perDay[6] * 183) / 337;
      want(span(r) <= 1.15 * span(o), tag + " (" + who + "): earns " + (span(r) / Math.max(1, span(o))).toFixed(2) + " × (want at most 1.15)");
      for (const L of [20, 40]) want(at0x(r, L) >= 0.75 * at0x(o, L), tag + " (" + who + "): level " + L + " on day " + at0x(r, L) + " (" + at0x(o, L) + "; want at least 0.75 × its time)");
      want(!opt.tradeTricks || r.trickSpent > r.trickGold, tag + ": the tricks cost more gold than they bring back (" + r.trickSpent + " against " + r.trickGold + ")");
      log5c2.push(tag + " (" + who + "): " + r.tricksSent + " sent, " + r.trickXp + " XP and " + r.trickGold + " gold from tricks, " + r.trickSpent + " spent; earns " + (span(r) / Math.max(1, span(o))).toFixed(2) + " ×; level 20 on day " + at0x(r, 20) + " (" + at0x(o, 20) + "), 40 on day " + at0x(r, 40) + " (" + at0x(o, 40) + ")");
    }
    if (args.includes("--5c2")) console.log(log5c2.join("\n"));
  }
  // ----- stage P: picking every plant; guard berries -----
  if (has(opts.stage).friends && !opts.stage) {
    const logP = [];
    const G_ = GUARD_BERRY;
    want(G_.id === "fruit.guard_berry" && G_.special === "guard" && G_.sell === 0 && G_.level === 8 && G_.rhythm === "day" && G_.harvests === 3 && G_.fruit === 4 && G_.seed > 0 && GUARD.aDay === 1, "guard berries: level 8, a once-a-day crop cropped 3 times, 4 a crop, a seed a day for farm gold, never sold (" + G_.seed + ")");
    want(GUARD.hour === 3600, "a guard berry: an hour friends can't pick a crop");
    // (what picking every plant costs a once-a-day player with 5 friends picking at every chance, and what the berries
    // save: never more than playing with nobody picking (berries never make gold))
    const span = (r) => r.perDay.slice(2).reduce((a, b) => a + b, 0);
    const alone = play("once a day (after school)", { giants: true, precious: true });
    const picked = play("once a day (after school)", { friends: 5, giants: true, precious: true });
    const old = play("once a day (after school)", { friends: 5, giants: true, precious: true, pickOld: true });
    logP.push("once a day, nobody picking: " + Math.round(span(alone)) + "; 5 friends picking every plant: " + (span(picked) / span(alone)).toFixed(2) + " × (lost to picks " + picked.lostPickGold + "); before stage P (rare, precious, giants their own): " + (span(old) / span(alone)).toFixed(2) + " ×");
    want(span(picked) < span(alone) && span(picked) <= span(old) + 1e-6, "picking every plant costs a once-a-day player with friends something (" + (span(picked) / span(alone)).toFixed(2) + " × nobody picking; " + (span(old) / span(alone)).toFixed(2) + " × before)");
    want(span(picked) >= 0.6 * span(alone), "…never much more than the 30% a crop the owner always keeps (" + (span(picked) / span(alone)).toFixed(2) + " ×, want at least 0.6)");
    let best = { k: 0, r: picked };
    for (const k of [1, 2, 3]) { // (a seed a day: at most about 3 bushes growing at once)
      const r = play("once a day (after school)", { friends: 5, giants: true, precious: true, guard: k });
      logP.push("  with " + k + (k === 1 ? " bush" : " bushes") + " of guard berries: " + (span(r) / span(alone)).toFixed(2) + " ×; " + r.berriesGrown + " berries grown, " + r.berriesUsed + " used in the year, " + r.savedByBerries + " gold kept from picks, " + r.berrySeeds + " on seeds; lost to picks " + r.lostPickGold);
      want(span(r) <= span(alone) * 1.001, k + " bushes: never more than nobody picking (" + (span(r) / span(alone)).toFixed(3) + " ×): berries only keep what picking would take (never sold: farm_sell's SQL test)");
      want(r.berriesUsed > 0 && r.savedByBerries > 0, k + " bushes: their berries keep crops from friends");
      if (span(r) > span(best.r)) best = { k, r };
    }
    logP.push("  a seed a day, 4 berries a crop: " + (best.k ? "the best " + best.k + (best.k === 1 ? " bush" : " bushes") + " (the giants and precious crops guarded)" : "it doesn't pay for this player: protection for the giants and precious crops, not every crop"));
    // (the best case: berries on the giants and precious crops: a giant pumpkin guarded with a few berries)
    const pump = GIANTS[0];
    logP.push("a giant pumpkin's " + pump.fruit + " giant pumpkins (" + pump.sale + " gold): picked by 5 friends, " + Math.round(pump.sale * (1 - KEEP)) + " gone; guarded with 4 berries (a once-a-day wait), none");
    // (the older checks, at the most picking (30% of every crop): a giant at least 2 × its seed, the big bed paid back
    // within 100 days (about 92), a bean's precious crop still beating an ordinary crop; unpicked, as they were)
    for (const g of GIANTS) want(KEEP * g.sale >= 2 * g.seed, g.name + ": picked the most, its harvest sells for less than 2 × its seed");
    const backDays = BIGBED.price / ((KEEP * GIANTS[0].sale - GIANTS[0].seed) / 7);
    logP.push("the big bed picked the most (30% of every giant): paid back in " + backDays.toFixed(0) + " days of giant pumpkins (" + (BIGBED.price / (GIANTS[0].profit / 7)).toFixed(0) + " unpicked)");
    want(backDays <= 100, "picked the most, the big bed pays back within 100 days of giant pumpkins (" + backDays.toFixed(1) + ")");
    for (const c of PRECIOUS) {
      const a = (KEEP * (c.profit + c.seed) - c.seed) / (c.gap * c.harvests);
      for (const k of CROPS.filter((x) => x.rhythm === c.rhythm && gradeOf(x.level) === gradeOf(c.level))) want(a > (KEEP * (k.profit + k.seed) - k.seed) / (k.gap * k.harvests), c.name + ", picked the most, earns less a day than " + k.name + " picked the most");
    }
    want(picked.rareGold / Math.max(1, picked.earnedAll) <= 0.02, "picked: the rare seeds add at most 2% (" + ((100 * picked.rareGold) / Math.max(1, picked.earnedAll)).toFixed(2) + "%)");
    if (args.includes("--P")) console.log(logP.join("\n"));
  }
  // ----- stage 6: pet trips -----
  if (!opts.stage) {
    const logT = [];
    const byT = Object.fromEntries(Object.keys(by).map((who) => [who, play(who, { trips: true, travel: true })])); // (stage 6b2: with travel crops)
    const once = byT["once a day (after school)"].trips;
    for (const who of Object.keys(by)) {
      const r = byT[who];
      const t = r.trips;
      const at0 = (q, L) => q.levelAt[L] || 999;
      want(r.earnedAll >= 0.97 * by[who].earnedAll && at0(r, 20) <= 1.03 * at0(by[who], 20) && at0(r, 40) <= 1.03 * at0(by[who], 40), who + ": trips cost little: its gold " + (r.earnedAll / Math.max(1, by[who].earnedAll)).toFixed(3) + " × without, level 20 and 40 within 3% of their days");
      const from = r.levelAt[TRIP.level] || 0;
      const gaps = t.newDays.slice(1).map((d, i) => d - t.newDays[i]);
      logT.push(who + ": " + t.n + " trips (" + Object.entries(t.by).map(([k, n]) => n + " " + k).join(", ") + "), " + (t.hours / Math.max(1, 365 - from)).toFixed(1) + " h away a day from level " + TRIP.level + " (day " + from + "), " + t.found + " postcards found, " + t.souvenirs + " souvenirs and " + t.spares + " spares, " + t.gems + " gems, the longest wait for a new one " + (gaps.length ? Math.max(...gaps) : 0) + " days, the album " + (t.albumDay ? "done on day " + t.albumDay : "not done in a year") + "; snacks " + ((100 * t.gold) / Math.max(1, r.earnedAll)).toFixed(1) + "% of its gold");
      want(t.gold <= 0.05 * r.earnedAll, who + ": a trip's snacks at most 5% of its gold (" + ((100 * t.gold) / Math.max(1, r.earnedAll)).toFixed(1) + "%)");
      want(t.gems <= PLACES.length * TRIP.setGems, who + ": trips' gems only for the places' sets (" + t.gems + ")");
      want(t.found + t.spares + t.souvenirs + t.packets === Math.floor(t.hours / TRIP.card), who + ": a find for every " + TRIP.card + " hours away (a postcard, a souvenir, a spare or a seed packet), never by chance");
      want(r.earnedAll <= 1.05 * by[who].earnedAll, who + ": travel crops add little: its gold " + (r.earnedAll / Math.max(1, by[who].earnedAll)).toFixed(3) + " × without trips (at most 1.05)");
      if (t.packets) want(t.spares >= Math.floor(t.packets / (TRIP.spareEvery - 1)) - 1, who + ": spares still come (every " + TRIP.spareEvery + "th plain find: " + t.spares + " with " + t.packets + " packets)");
    }
    for (const who of ["twice (breakfast, after school)", "three times (+ evening)", "every hour (7 to 21)"]) {
      const t = byT[who].trips;
      want(t.hours <= 1.3 * once.hours && t.hours >= 0.8 * once.hours, who + ": about as many hours away as once a day (" + (t.hours / Math.max(1, once.hours)).toFixed(2) + " ×)");
    }
    want(once.n > 200 && once.found >= 20, "once a day: a trip most days and the first places' postcards found (" + once.n + " trips, " + once.found + " postcards)");
    // (stage 6b1: souvenirs, once a day: each place's four within about six weeks of its first (places wait their turn in
    // the line: the gap from its sixth postcard printed), something new about every week while souvenirs are left, all 32
    // within the year)
    for (const p of PLACES) if (once.souvDone[p.id] !== undefined) want(once.souvDone[p.id] - once.souvFirst[p.id] <= 42, "once a day: " + p.name + "'s four souvenirs within about six weeks of its first (a new place's postcards come first: " + (once.souvDone[p.id] - once.souvFirst[p.id]) + " days)");
    want(once.lineWait <= 8, "once a day: while souvenirs are left, something new at least about every week (the longest wait " + once.lineWait + " days)");
    // (all 32 by day 420: the last place opens at level 50, about day 340, and its four take about three weeks)
    const long = play("once a day (after school)", { trips: true, travel: true, days: 420 }).trips;
    want(long.souvenirs === SOUVENIRS.length, "once a day: all " + SOUVENIRS.length + " souvenirs found by day 420 (" + long.souvenirs + "; " + once.souvenirs + " in the year)");
    // (stage 6b2: each place's first packet within about two weeks of its sixth postcard (once a day); a travel plot worth
    // more than the best day crop's at every level from 10)
    for (const p of PLACES) if (once.sixthDay[p.id] !== undefined && once.sixthDay[p.id] < 350) want(once.firstPacket[p.id] !== undefined && once.firstPacket[p.id] - once.sixthDay[p.id] <= 14, "once a day: " + p.name + "'s first seed packet within about two weeks of its sixth postcard (" + (once.firstPacket[p.id] !== undefined ? once.firstPacket[p.id] - once.sixthDay[p.id] + " days" : "none") + ")");
    want(Array.from({ length: MAX_LEVEL - 9 }, (_, i) => i + 10).every((L) => travelPrice(L) * TRAVEL[0].fruit > bestDayPlot(L)), "a travel crop's plot worth more than the best day crop's at every level from 10");
    logT.push("Travel crops, once a day: " + once.packets + " packets (" + Object.entries(once.byPlace).map(([k, n]) => k + " " + n).join(", ") + "), " + once.travelPlanted + " planted, " + ((100 * once.travelGold) / Math.max(1, byT["once a day (after school)"].earnedAll)).toFixed(1) + "% of its gold; prices " + [10, 20, 30, 40, 50].map((L) => "L" + L + " " + travelPrice(L)).join(", "));
    logT.push("Souvenirs, once a day: " + PLACES.map((p) => p.name + " (sixth postcard day " + (once.sixthDay[p.id] ?? "-") + ", souvenirs days " + (once.souvFirst[p.id] ?? "-") + " to " + (once.souvDone[p.id] ?? "-") + ")").join("; ") + "; the longest wait while souvenirs are left " + once.lineWait + " days");
    // (stage 6c1: spares and swaps: once a day and a friend about ten levels ahead (at level 10))
    {
      const run = byT["once a day (after school)"];
      const ahead = Math.round((run.levelAt[20] || 0) - (run.levelAt[10] || 0));
      const sw = swapPair(run, ahead);
      const none = swapPair(run, ahead, 0);
      logT.push("Spares a year: " + Object.keys(by).map((who) => who + " " + byT[who].trips.spares).join(", "));
      logT.push("Swaps, once a day with a friend " + ahead + " days ahead (level " + (Object.entries(run.levelAt).filter(([, at]) => at <= (run.levelAt[10] || 0) + ahead).map(([L]) => Number(L)).pop() || 1) + " when you reach 10): " + sw.swaps + " swaps in the year, " + sw.got + " new postcards from them (" + PLACES.filter((p) => sw.early[p.id]).map((p) => p.name + " " + sw.early[p.id]).join(", ") + "); each place's gems day with and without: " + PLACES.map((p) => p.name + " " + (sw.gemDay[p.id] ?? "-") + "/" + (none.gemDay[p.id] ?? "-")).join(", ") + "; the album " + (sw.album ?? "-") + "/" + (none.album ?? "-"));
      want(sw.gems <= PLACES.length * TRIP.setGems && sw.gems === Object.keys(sw.gemDay).length * TRIP.setGems && sw.gems >= none.gems, "swaps: each place's gems once, never more in all (" + sw.gems + " with, " + none.gems + " without)");
      want(PLACES.every((p) => none.gemDay[p.id] === undefined || (sw.gemDay[p.id] !== undefined && sw.gemDay[p.id] <= none.gemDay[p.id])) && (none.album === null || (sw.album !== null && sw.album <= none.album)), "swaps: every place's set and the album done no later with swaps");
      want(sw.swaps > 0 && sw.got === sw.swaps, "swaps bring new postcards (" + sw.got + ")");
    }
    if (args.includes("--6")) console.log(logT.join("\n") + "\nBags: " + [10, 20, 30, 40, 50].map((L) => "L" + L + " " + TRIP.lengths.map((x) => x.words + " " + tripWorth(L, x.hours)).join(", ")).join("; "));
  }
  // ----- stage 6t: travel food (the ranch on: the merchant brings the seed), the new finds -----
  if (!opts.stage) {
    const logF = [];
    const byF = {};
    for (const who of Object.keys(by)) {
      const base = play(who, { ranch: true });
      const r = play(who, { ranch: true, trips: true, travel: true, food: true });
      byF[who] = r;
      const t = r.trips;
      const from = t.firstDay === null ? 365 : t.firstDay;
      const gaps = t.newDays.slice(1).map((d, i) => d - t.newDays[i]);
      const ratio = r.earnedAll / Math.max(1, base.earnedAll);
      logF.push(who + ": first trip day " + t.firstDay + ", " + t.n + " trips (" + Object.entries(t.by).map(([k, n]) => n + " " + k).join(", ") + "), " + (t.hours / Math.max(1, 365 - from)).toFixed(1) + " h away a day; " + t.seedsBought + " seeds, " + t.berries + " berries (" + t.berriesLost + " lost to care and picks); gold " + ratio.toFixed(3) + " × without trips, trips' gold " + ((100 * t.goldBack) / Math.max(1, r.earnedAll)).toFixed(2) + "%; " + t.rare + " rare seeds (" + ((100 * t.rareGold) / Math.max(1, r.earnedAll)).toFixed(2) + "%, " + t.beans + " golden beans); " + t.found + " postcards, " + t.spares + " spares, " + t.souvenirs + " souvenirs, " + t.packets + " packets; the longest wait for something new " + (gaps.length ? Math.max(...gaps) : 0) + " days");
      want(ratio >= 0.96 && ratio <= 1.05, who + ": travel food costs little and adds little: its gold " + ratio.toFixed(3) + " × the same farm without trips (0.96 to 1.05: the bush waits on its plot between visits)");
      want(t.goldBack <= 0.03 * r.earnedAll, who + ": trips' gold at most 3% of the farm's (" + ((100 * t.goldBack) / Math.max(1, r.earnedAll)).toFixed(2) + "%)");
      want(t.rareGold <= 0.02 * r.earnedAll, who + ": trips' rare seeds' fruit at most 2% (" + ((100 * t.rareGold) / Math.max(1, r.earnedAll)).toFixed(2) + "%)");
      want(t.found + t.spares + t.souvenirs + t.packets === Math.floor(t.hours / TRIP.card), who + ": a find for every " + TRIP.card + " hours away, never by chance in number");
      want(t.gems === Object.keys(t.sixthDay).length * TRIP.setGems, who + ": a place's gems once, when its six are found (" + t.gems + ")");
      want(t.n === 0 || t.firstDay >= Math.floor(r.paddockAt || 0), who + ": no trip before the paddock brings the merchant's seed (day " + t.firstDay + ", paddock " + r.paddockAt + ")");
    }
    const onceF = byF["once a day (after school)"].trips;
    const daysF = 365 - onceF.firstDay;
    want(onceF.hours / daysF >= 0.4 * 20 && onceF.hours / daysF <= 0.6 * 20, "once a day: away about every other day's worth from its first berries (" + (onceF.hours / daysF).toFixed(1) + " h a day: 8 to 12)");
    want(onceF.firstDay <= 30, "once a day: its first trip within a month (day " + onceF.firstDay + ")");
    want(onceF.souvenirs >= 20, "once a day: most open places' souvenirs found in the year (" + onceF.souvenirs + ")");
    for (const n of [5, 20]) {
      const pk = play("once a day (after school)", { ranch: true, trips: true, travel: true, food: true, pickers: n });
      const t = pk.trips;
      logF.push("once a day, picking travel berries from " + n + " friends: " + t.berriesPickedIn + " picked, " + t.n + " trips, " + (t.hours / Math.max(1, 365 - t.firstDay)).toFixed(1) + " h away a day, trips' gold " + ((100 * t.goldBack) / Math.max(1, pk.earnedAll)).toFixed(2) + "%, " + t.rare + " rare seeds, " + t.souvenirs + " souvenirs");
      want(t.goldBack <= 0.03 * pk.earnedAll && t.rareGold <= 0.02 * pk.earnedAll, "once a day, picking from " + n + " friends: trips' gold at most 3%, rare fruit at most 2% (one trip at a time)");
    }
    // (stage 6c2: trips together: a main with an alt joining every trip gains little; two friends taking turns stay near
    // a trip alone's gold; 6t's checks on both)
    for (const [mode, words] of [["alt", "a main whose alt joins every trip"], ["pair", "two friends taking turns (one invites, the other joins)"]]) {
      const base = byF["once a day (after school)"];
      const tg = play("once a day (after school)", { ranch: true, trips: true, travel: true, food: true, together: mode });
      const t = tg.trips;
      logF.push("once a day, " + words + ": " + t.n + " trips, trips' gold " + ((100 * t.goldBack) / Math.max(1, tg.earnedAll)).toFixed(2) + "% (alone " + ((100 * base.trips.goldBack) / Math.max(1, base.earnedAll)).toFixed(2) + "%), the extra " + ((100 * tg.togetherExtra) / Math.max(1, tg.earnedAll)).toFixed(2) + "%, " + t.rare + " rare seeds (alone " + base.trips.rare + "), " + t.beans + " golden beans, " + t.found + " postcards");
      want(t.goldBack <= 0.03 * tg.earnedAll && t.rareGold <= 0.02 * tg.earnedAll, "once a day, " + words + ": trips' gold at most 3%, rare fruit at most 2%");
      want(t.found + t.spares + t.souvenirs + t.packets === Math.floor(t.hours / TRIP.card), "once a day, " + words + ": a find for every " + TRIP.card + " hours away, joined hours counted");
      // (free joining keeps a pair's pets away more (the product owner's rule): what together adds, kept small)
      want(tg.togetherExtra <= 0.015 * tg.earnedAll, "once a day, " + words + ": what travelling together adds at most 1.5% of the farm's gold (" + ((100 * tg.togetherExtra) / Math.max(1, tg.earnedAll)).toFixed(2) + "%)");
    }
    logF.push("Joining's gold at level 20: " + [6, 10, 14, 20].map((h) => h + " h " + joinGold(20, h)).join(", ") + "; a trip alone's: overnight " + tripWorth(20, 10) + ", once a day " + tripWorth(20, 20));
    logF.push("Once a day: each place's sixth postcard and its souvenirs: " + PLACES.map((q) => q.name + " " + (onceF.sixthDay[q.id] ?? "-") + "/" + (onceF.souvFirst[q.id] ?? "-") + "-" + (onceF.souvDone[q.id] ?? "-")).join(", ") + "; seed " + berrySeedPrice(20) + " gold at level 20; chance words: " + TRIP.lengths.map((L) => L.id + " 1 in " + rareOneIn(L.hours)).join(", "));
    if (args.includes("--6t")) console.log(logF.join("\n"));
  }
  // ----- stage 5c3: mosquitoes that reward both -----
  if (has(opts.stage).friends && !opts.stage) {
    const log5c3 = [];
    // (every kind and level pair: both rewards under the mosquito's price (the lower level's): trading clouds costs gold)
    let under = true;
    for (const k of ANIMALS) for (const a of [15, 20, 30, 40, 60, 80, 100]) for (const b of [15, 30, 60, 100]) {
      const pay = trickPrice(Math.min(a, b));
      if (mosquitoOwnerGold(k, pay) + trickSenderGold(pay) >= pay) under = false;
    }
    want(under, "a mosquito's two rewards (the owner's and the sender's) are always under its price: trading clouds costs gold");
    want(JSON.stringify(MOSQUITO) === JSON.stringify({ window: TRICK.window, speed: TRICK.speed }) && ANIMALS.every((k) => k.xp > 0 && Number.isInteger(k.every * MOSQUITO.window)), "mosquitoes: weeds' times (a quarter of an animal's seconds a good, then half pace), each kind's XP");
    log5c3.push("each kind's XP and its rewards at level 30 (price " + trickPrice(30) + "): " + ANIMALS.map((k) => k.kind + " xp " + k.xp + ", owner " + mosquitoOwnerXp(k) + " XP + " + mosquitoOwnerGold(k, trickPrice(30)) + " gold, sender " + mosquitoSenderXp(k) + " XP + " + trickSenderGold(trickPrice(30)) + " gold").join("; "));
    const span = (r) => r.perDay.slice(2).reduce((a, b) => a + b, 0);
    const at0x = (r, L) => r.levelAt[L] || 999;
    for (const who of ["once a day (after school)", "twice (breakfast, after school)", "every hour (7 to 21)"]) {
      const base = play(who, { ranch: true });
      const m = play(who, { ranch: true, mosquitoes: true });
      log5c3.push(who + ", 5 friends clouding every animal at every chance: goods' gold " + (m.ranchGold / Math.max(1, base.ranchGold)).toFixed(2) + " × (" + m.cloudsAll + " clouds: " + m.cloudsInTime + " waved off in time, " + m.cloudsLate + " late, " + m.cloudsGone + " gone; +" + m.cloudXp + " XP, +" + m.cloudGold + " gold); all its gold " + (span(m) / Math.max(1, span(base))).toFixed(2) + " ×");
      want(m.ranchGold <= base.ranchGold + 1 && m.cloudsAll > 0, who + ": clouds only ever slow the goods (" + m.ranchGold + " against " + base.ranchGold + ")");
      // (a main fed by alts' clouds: every cloud's reward, at most the helpers' 1.15 × and never a faster way to level)
      want(span(m) <= 1.15 * span(base) && at0x(m, 20) >= 0.75 * at0x(base, 20) && at0x(m, 40) >= 0.75 * at0x(base, 40), who + ": clouded at every chance (a main fed by alts) at most 1.15 × its gold (" + (span(m) / span(base)).toFixed(2) + "), level 20 and 40 at least 0.75 × its time");
      const t = play(who, { ranch: true, mosquitoes: true, tradeClouds: true });
      log5c3.push("  two friends trading clouds (" + who + "): " + t.cloudsSent + " sent, " + t.cloudSpent + " spent, " + t.cloudGold + " gold and " + t.cloudXp + " XP back; earns " + (span(t) / Math.max(1, span(base))).toFixed(2) + " ×; level 20 on day " + at0x(t, 20) + " (" + at0x(base, 20) + "), 40 on day " + at0x(t, 40) + " (" + at0x(base, 40) + ")");
      want(t.cloudSpent > t.cloudGold - m.cloudGold, who + ": trading clouds costs more gold than the sender's thanks bring back");
      want(span(t) <= 1.15 * span(base) && at0x(t, 20) >= 0.75 * at0x(base, 20) && at0x(t, 40) >= 0.75 * at0x(base, 40), who + ": two friends trading clouds at most 1.15 × its gold, level 20 and 40 at least 0.75 × its time");
    }
    // (the exploits the task names: a trickster with 20 friends, a sender and a helper together: each costs gold, at most
    // 1.15 × its gold and never a faster way to level)
    for (const who of ["once a day (after school)", "every hour (7 to 21)"]) {
      const base = play(who, { ranch: true });
      for (const [opt, tag] of [[{ cloudster: true }, "a trickster clouding 20 friends' animals"], [{ sendHelp: true }, "a sender and a helper together"]]) {
        const r = play(who, Object.assign({ ranch: true }, opt));
        log5c3.push("  " + tag + " (" + who + "): " + r.cloudsSent + " sent, " + r.cloudSpent + " spent, " + r.cloudGold + " gold and " + Math.round(r.cloudXp || 0) + " XP back; earns " + (span(r) / Math.max(1, span(base))).toFixed(2) + " ×; level 20 on day " + at0x(r, 20) + " (" + at0x(base, 20) + "), 40 on day " + at0x(r, 40) + " (" + at0x(base, 40) + ")");
        want(r.cloudsSent > 0 && r.cloudSpent > r.cloudGold, tag + " (" + who + "): the clouds cost more gold than they bring back (" + r.cloudSpent + " against " + r.cloudGold + ")");
        want(span(r) <= 1.15 * span(base) && at0x(r, 20) >= 0.75 * at0x(base, 20) && at0x(r, 40) >= 0.75 * at0x(base, 40), tag + " (" + who + "): at most 1.15 × its gold (" + (span(r) / span(base)).toFixed(2) + "), level 20 and 40 at least 0.75 × its time");
      }
    }
    if (args.includes("--5c3")) console.log(log5c3.join("\n"));
  }
  if (has(opts.stage).friends) want(by["once a day, 5 friends playing tricks"].care <= once.care + 5, "5 friends playing tricks: loses " + by["once a day, 5 friends playing tricks"].care + "% to care (want at most 5% more than once a day)");
  // (gold has something to spend on: held gold in days of income, through the first 13 weeks once the tiers come)
  if (has(opts.stage).tiers) for (const r of results) want(Math.max(...r.held.slice(2, 4)) <= 45, r.who + ": holds " + Math.max(...r.held.slice(2, 4)) + " days of income in weeks 5 to 13 (want at most 45)");
  if (has(opts.stage).tiers) for (let t = 1; t < TIERS.length; t++) want(TIER_PAYBACK[t] <= 365, TIERS[t].name + " takes more than a year to pay back");
  if (has(opts.stage).tiers) for (let t = 2; t < TIERS.length; t++) want(tierPrice(t) > tierPrice(t - 1), TIERS[t].name + " costs less than " + TIERS[t - 1].name);
  // (stage 4c: a week's rare seed adds a little: at most 2% of a once-a-day child's income in a year)
  if (has(opts.stage).luck) {
    const share = once.rareGold / Math.max(1, once.earnedAll);
    want(share <= 0.02, "once a day: the rare seeds add " + (100 * share).toFixed(1) + "% (want at most 2%)");
  }
  // (fast fertiliser (stage 4a): every player also played spending every gem on it (every hour with ordinary fertiliser
  // on top; the industry review's M3). It helps only a child who comes again before the crop would have ripened: once a
  // day gains nothing, three times a day about a tenth, every hour a little. Checked: at most 15% more for anyone; a
  // weekends-only child catching up (its first weeks) never past once a day; every hour with it at most 1.35 × twice a day
  // with it)
  if (has(opts.stage).tiers && !opts.fast) {
    const fast = Object.fromEntries(Object.keys(PLAYERS).map((w) => [w, play(w, Object.assign({}, opts, { fast: true }))]));
    const weekends = "weekends only (Sat and Sun, 3 times)";
    // (stage L: no daily cap, so a burst of saved gems can land in one week: weeks 1 to 4 taken together, then each window)
    const first4 = (r) => (r.perDay[0] * 7 + r.perDay[1] * 7 + r.perDay[2] * 14) / 28;
    for (const r of results) {
      if (r.who === weekends) want(first4(fast[r.who]) <= 1.1 * first4(once), "weeks 1 to 4: weekends only with fast fertiliser earns more than 1.1 × once a day");
      else want(first4(fast[r.who]) <= 1.15 * first4(r), "weeks 1 to 4: " + r.who + " with fast fertiliser earns " + (first4(fast[r.who]) / first4(r)).toFixed(2) + " × without (want at most 1.15)");
      for (let w = 3; w < when.length; w++) {
        if (r.who === weekends) want(fast[r.who].perDay[w] <= 1.1 * once.perDay[w], when[w] + ": weekends only with fast fertiliser earns more than 1.1 × once a day");
        else want(fast[r.who].perDay[w] <= 1.15 * r.perDay[w], when[w] + ": " + r.who + " with fast fertiliser earns " + (fast[r.who].perDay[w] / r.perDay[w]).toFixed(2) + " × without (want at most 1.15)");
      }
    }
    // (a saver: 30 days of gems spent at once on its giant (the best use), against the same child without: at most 15%)
    if (!opts.stage) {
      const plain = play("once a day (after school)", { giants: true });
      const saver = play("once a day (after school)", { giants: true, saver: true });
      for (let w = 3; w < when.length; w++) want(saver.perDay[w] <= 1.15 * plain.perDay[w], when[w] + ": once a day saving gems for its giant earns " + (saver.perDay[w] / plain.perDay[w]).toFixed(2) + " × without (want at most 1.15)");
    }
    for (let w = 1; w < when.length; w++) want(fast["every hour (7 to 21)"].perDay[w] <= 1.35 * fast["twice (breakfast, after school)"].perDay[w], when[w] + ": every hour with fast fertiliser earns more than 1.35 × twice a day with it");
  }
  // (stage S: special plants, the plant of the day, friends' gifts (the full run only))
  if (!opts.stage && !opts.special) {
    const sp = Object.fromEntries(Object.keys(PLAYERS).map((w) => [w, play(w, { special: true })]));
    const first4 = (r) => (r.perDay[0] * 7 + r.perDay[1] * 7 + r.perDay[2] * 14) / 28;
    const mid = (r) => (r.perDay[3] * 28 + r.perDay[4] * 35) / 63; // (weeks 5 to 13 together)
    const x = (a, b) => (a / b).toFixed(2);
    // (each plant: for a player of its rhythm (once a day) its life's profit beats its plot's ordinary once-a-day crop
    // over the same days; its sales always cover its seed; its seed much dearer than its level's ordinary day seed;
    // a day apart, then done; never a gem or a golden bean)
    for (const k of SPECIAL) {
      const ordinary = k.harvests * 24 * rateOf(k.level);
      want(k.profit >= ordinary, k.name + ": its life's profit " + k.profit + " is under its plot's ordinary once-a-day crop's " + Math.round(ordinary));
      // (always on sale once open, so bought later too: it still beats an ordinary crop 10 levels on (about the next
      // grade); later still, like any crop of its grade, newer ones pay more (S2's stage review: said in the Result))
      const later = k.harvests * 24 * rateOf(k.level + 10);
      want(k.profit >= later, k.name + ": 10 levels on, its life's profit " + k.profit + " is under an ordinary crop's " + Math.round(later));
      want(k.sell * k.fruit * k.harvests >= 2 * k.seed, k.name + ": its sales under twice its seed");
      const day = CROPS.filter((c) => c.rhythm === "day" && c.level <= k.level).pop();
      want(k.seed >= 10 * day.seed, k.name + ": its seed (" + k.seed + ") isn't 10 × " + day.name + "'s (" + day.seed + ")");
      want(k.rhythm === "day" && k.regrow === k.grow && k.harvests >= 4 && !k.beans, k.name + ": not a day apart, or gives beans");
    }
    for (let w = 0; w < when.length; w++) {
      const r = (who) => [sp[who], by[who]];
      // (once a day with special plants at most 1.15 × without; every hour with them at most 1.35 × twice a day with
      // them; nobody under 0.95 × without: weeks 1 to 4 together, then each window)
      const span = w < 3 ? first4 : (q) => q.perDay[w];
      if (w > 0 && w < 3) continue;
      const tag = w < 3 ? "weeks 1 to 4" : when[w];
      want(span(sp["once a day (after school)"]) <= 1.15 * span(once), tag + ": once a day with special plants earns " + x(span(sp["once a day (after school)"]), span(once)) + " × without (want at most 1.15)");
      want(span(sp["every hour (7 to 21)"]) <= 1.35 * span(sp["twice (breakfast, after school)"]), tag + ": every hour with special plants earns " + x(span(sp["every hour (7 to 21)"]), span(sp["twice (breakfast, after school)"])) + " × twice a day with them (want at most 1.35)");
      for (const who of Object.keys(PLAYERS)) want(span(r(who)[0]) >= 0.95 * span(r(who)[1]), tag + ": " + who + " with special plants earns " + x(span(r(who)[0]), span(r(who)[1])) + " × without (want at least 0.95)");
    }
    // (helping with friends' gifts: within the helpers' 1.15: weeks 1 to 4, weeks 5 to 13 (a helper levels sooner, so its
    // honey bush comes a few days earlier: timing, seen 1.16 in weeks 5 to 8 alone with no gifts at all), then each window)
    const pairs = [["once a day, helps 20 friends", "once a day (after school)"], ["every hour, helps 10 friends", "every hour (7 to 21)"]];
    for (const [h, o] of pairs) {
      want(first4(sp[h]) <= 1.15 * first4(sp[o]), "weeks 1 to 4: " + h + " with gifts earns " + x(first4(sp[h]), first4(sp[o])) + " × " + o + " (want at most 1.15)");
      want(mid(sp[h]) <= 1.15 * mid(sp[o]), "weeks 5 to 13: " + h + " with gifts earns " + x(mid(sp[h]), mid(sp[o])) + " × " + o + " (want at most 1.15)");
      for (let w = 5; w < when.length; w++) want(sp[h].perDay[w] <= 1.15 * sp[o].perDay[w], when[w] + ": " + h + " with gifts earns " + x(sp[h].perDay[w], sp[o].perDay[w]) + " × " + o + " (want at most 1.15)");
    }
    for (const who of Object.keys(PLAYERS)) {
      // (gems and golden beans: special plants give none; with and without differ only by levels' timing and luck's wobble)
      want(Math.abs(sp[who].gems365 - by[who].gems365) <= 0.02 * by[who].gems365 && Math.abs(sp[who].beans - by[who].beans) <= 4, who + ": gems or golden beans change with special plants (" + sp[who].gems365 + " against " + by[who].gems365 + ", " + sp[who].beans + " against " + by[who].beans + ")");
      // (each challenge done within 30 days of its level, for a player reaching it 30 days before the year's end)
      for (const k of SPECIAL) {
        const at = sp[who].levelAt[k.level];
        if (at === undefined || at > 365 - 30) continue;
        const done = sp[who].spDone[k.id];
        want(done !== null && done - at <= 30, who + ": " + k.name + "'s challenge done on day " + done + ", level " + k.level + " on day " + at + " (want within 30 days)");
      }
      // (the plant of the day: what its half price saves, at most 3% of what the player earns)
      const potd = play(who, { potd: true });
      want(potd.potdSaved <= 0.03 * potd.earnedAll, who + ": the plant of the day saves " + ((100 * potd.potdSaved) / potd.earnedAll).toFixed(1) + "% (want at most 3%)");
    }
    // (three years, so the later plants' challenges (clover from 50, the lantern tree from 65) are proven too)
    for (const who of ["once a day (after school)", "every hour (7 to 21)", "every third day", "weekends only (Sat and Sun, 3 times)"]) {
      const r = play(who, { special: true, days: 1095 });
      for (const k of SPECIAL) {
        const at = r.levelAt[k.level];
        if (at === undefined || at > 1095 - 30) continue;
        const done = r.spDone[k.id];
        want(done !== null && done - at <= 30, "three years, " + who + ": " + k.name + "'s challenge done on day " + done + ", level " + k.level + " on day " + at + " (want within 30 days)");
      }
    }
  }
  // (stage 5a1: the ranch (the full run only). Each player plays with a ranch (bought when it pays for its rhythm: grass
  // is a once-a-day crop, so players coming every third day or at weekends get too few cuts and don't), and with bales
  // only)
  if (!opts.stage && !opts.special) {
    const first4 = (r) => (r.perDay[0] * 7 + r.perDay[1] * 7 + r.perDay[2] * 14) / 28;
    const mid = (r) => (r.perDay[3] * 28 + r.perDay[4] * 35) / 63;
    const spans = [["weeks 1 to 4", first4], ["weeks 5 to 13", mid], [when[5], (r) => r.perDay[5]], [when[6], (r) => r.perDay[6]]];
    const rr = {};
    for (const who of Object.keys(PLAYERS)) {
      const plain = by[who];
      const ranchy = (rr[who] = play(who, { ranch: true }));
      const bale = play(who, { ranch: true, bale: true });
      const swapper = play(who, { ranch: true, swap: true }); // (stage 5a2's task review, M1)
      for (const [tag, f] of spans) {
        // (the ranch at most about 25% of the field's gold; never a loss past the wobble; bales never ahead)
        want(f(ranchy) <= 1.25 * f(plain), tag + ": " + who + " with the ranch earns " + (f(ranchy) / f(plain)).toFixed(2) + " × without (want at most 1.25)");
        want(f(ranchy) >= 0.95 * f(plain), tag + ": " + who + " with the ranch earns " + (f(ranchy) / f(plain)).toFixed(2) + " × without (want at least 0.95)");
        want(f(bale) <= 1.01 * f(plain), tag + ": " + who + " feeding only bales earns " + (f(bale) / f(plain)).toFixed(2) + " × without a ranch (want never ahead)");
        want(f(swapper) <= 1.25 * f(plain), tag + ": " + who + " filling the paddock with the best kind earns " + (f(swapper) / f(plain)).toFixed(2) + " × without (want at most 1.25)");
      }
      want(ranchy.paddockAt === undefined || ranchy.grassGrown > 0, who + ": bought the paddock and grew no grass");
    }
    // (the grass each grows: its goods a grass, every hour at most 1.3 × once a day's; weekends at least 0.8 × when it
    // runs a ranch (it doesn't: its cuts are too few for a once-a-day crop to pay, said in the Result))
    const perGrass = (r) => r.ranchGold / Math.max(1, r.grassGrown);
    const once = rr["once a day (after school)"];
    want(perGrass(rr["every hour (7 to 21)"]) <= 1.3 * perGrass(once), "the ranch's goods a grass: every hour " + (perGrass(rr["every hour (7 to 21)"]) / perGrass(once)).toFixed(2) + " × once a day (want at most 1.3)");
    const wk = rr["weekends only (Sat and Sun, 3 times)"];
    want(wk.paddockAt === undefined || perGrass(wk) >= 0.8 * perGrass(once), "the ranch's goods a grass: weekends " + (perGrass(wk) / perGrass(once)).toFixed(2) + " × once a day (want at least 0.8)");
    // (each animal pays back within about 2 weeks of being fed; the paddock within about a month of 4 chickens; a bale
    // dearer than its goods with any kind; levels in order from the paddock's, a whole number of units a second)
    for (const a of ANIMALS) {
      want(a.price <= 14 * a.adds, a.name + ": its price " + a.price + " is over 2 weeks of what it adds (" + Math.round(a.adds) + " a day)");
      want(a.adds > 0, a.name + ": its goods earn less than its grass plots would");
      want(Number.isInteger(a.eats) && a.eats >= 1 && Number.isInteger(a.every) && a.every > 0, a.name + ": eats or a good's time not a whole number");
      want(BALE.price > ((a.sell * 86400) / a.every / a.grass) * BALE.grass, "a bale (" + BALE.price + ") is worth less than its goods with a " + a.name.toLowerCase());
    }
    want(PADDOCK.price <= 31 * 4 * ANIMALS[0].adds, "the paddock takes more than a month of 4 chickens to pay back");
    // (stage F2: each kind earns more than the one before, a day and a grass (KIND_STEP at least); a good's time and the
    // kinds' order as update 50's (so a ranch settled at the old numbers carries on); the bale the lowest safe price)
    const dayOf = (a) => (a.sell * 86400) / a.every;
    for (let i = 1; i < ANIMALS.length; i++) {
      const a = ANIMALS[i], b = ANIMALS[i - 1];
      want(dayOf(a) > dayOf(b) && dayOf(a) / a.grass >= 1.02 * (dayOf(b) / b.grass), a.name + ": earns " + Math.round(dayOf(a)) + " a day and " + Math.round(dayOf(a) / a.grass) + " a grass, not 2% more than a " + b.name.toLowerCase() + " (" + Math.round(dayOf(b)) + ", " + Math.round(dayOf(b) / b.grass) + ") (KIND_STEP " + KIND_STEP + " before rounding)");
    }
    want(ANIMALS.every((a, i) => a.kind === ANIMALS_50[i].kind && a.every === ANIMALS_50[i].every && a.level === ANIMALS_50[i].level && a.eats >= ANIMALS_50[i].eats), "the kinds, their order, levels and a good's time as update 50's");
    want(BALE.price < BALE_49.price && BALE.price % 1000 === 0, "the bale (" + BALE.price + ") cheaper than 49's (" + BALE_49.price + "), a whole thousand");
    const grape = SPECIAL.find((k) => k.id === "fruit.grape"), honey = SPECIAL.find((k) => k.id === "flower.honey_bush");
    want(grape.power === "sell" && grape.power_n <= honey.power_n && grape.level < honey.level, "grapes' power (" + grape.power + " " + grape.power_n + ") no more than the honey bush's (" + honey.power + " " + honey.power_n + ", whose extra fruit is lucky too)");
    want(TRICK.bugShare > 0 && TRICK.bugShare <= 0.1 && TRICK.helper === 1, "bugs eat at most a tenth of a crop; whoever clears a trick first gets the whole reward");
    // (stage 5a2: each room step pays back within about a month of 2 of the best kind at its level; in order, all by
    // level 40; the once-a-day player gets all six kinds and all the room within the year)
    for (const r of ROOMS) want(r.price <= 31 * 2 * ANIMALS.find((a) => a.kind === r.best).adds, r.name + ": takes more than a month of 2 " + r.best + "s to pay back");
    want(ROOMS.every((r, i) => r.level >= PADDOCK.level && (!i || r.level > ROOMS[i - 1].level)) && ROOMS[ROOMS.length - 1].level <= 40 && PADDOCK.room + 2 * ROOMS.length === 10, "room: 3 steps in level order, all by 40, 10 places at most");
    want(once.room === ROOMS.length && once.kindsHeld >= 4, "once a day: all the room (" + once.room + ") and at least 4 kinds (" + once.kindsHeld + ") within the year");
    want(GRASS.level === PADDOCK.level && ANIMALS[0].level === PADDOCK.level && ANIMALS.every((a, i) => !i || a.level > ANIMALS[i - 1].level) && ANIMALS[ANIMALS.length - 1].level <= 40, "the ranch's levels: grass and chickens at the paddock's, each kind later, all by level 40");
    want(GRASS.special === "feed" && GRASS.sell === 0 && GRASS.harvests === 3 && GRASS.rhythm === "day", "grass: a once-a-day crop cut 3 times, never sold");
    // ----- stage 5b1: long grass, giant goods, acorns, the merchant's rare seed -----
    want(LONG_GRASS.special === "feed" && LONG_GRASS.sell === 0 && LONG_GRASS.harvests === 3 && LONG_GRASS.rhythm === "week" && LONG_GRASS.level === GRASS.level, "long grass: a week's crop cut 3 times, never sold, from the paddock's level");
    for (const who of Object.keys(PLAYERS)) want(rr[who].paddockAt !== undefined, who + ": runs a ranch (long grass: every way of playing)");
    const acornsOf = (r) => r.acornsAll;
    for (const who of ["every third day", "weekends only (Sat and Sun, 3 times)", "every other day"]) want(acornsOf(rr[who]) >= 0.5 * acornsOf(once), who + ": acorns a year " + acornsOf(rr[who]) + ", at least half once a day's (" + acornsOf(once) + ")");
    want(acornsOf(rr["every hour (7 to 21)"]) <= 1.3 * acornsOf(once), "every hour's acorns " + acornsOf(rr["every hour (7 to 21)"]) + " at most 1.3 × once a day's (" + acornsOf(once) + ")");
    for (const who of Object.keys(PLAYERS)) {
      const r = rr[who];
      want(r.giantGold <= 0.05 * Math.max(1, r.ranchGold - r.giantGold), who + ": giant goods add " + ((100 * r.giantGold) / Math.max(1, r.ranchGold - r.giantGold)).toFixed(1) + "% to the goods' gold (want at most 5%)");
      // (the merchant's rare seeds: at most half the weekly gift's (26 a year), adding at most about 6 golden beans a year)
      want(r.merchantSeeds <= 26 && r.merchantBeans <= 6, who + ": " + r.merchantSeeds + " rare seeds a year from the merchant (at most 26), " + r.merchantBeans + " golden beans from them (at most 6)");
    }
    // (bales cost more than their goods, so acorns from bales always cost gold: at most about a grower's, for every rhythm
    // (a full trough always, where grass leaves gaps: 1.2 ×))
    for (const who of Object.keys(PLAYERS)) {
      const bale = play(who, { ranch: true, bale: true });
      // (stage P: against a grower whose grass isn't picked: friends picking grass is a cost of play, never a reason bales pay)
      const grower = PLAYERS[who].friends ? play(who, { ranch: true, pickOld: true }) : rr[who];
      want(bale.acornsAll <= 1.2 * grower.acornsAll, who + ": bales only, " + bale.acornsAll + " acorns a year, at most about a grower's (" + grower.acornsAll + ", want at most 1.2 ×)");
      want(rr[who].rareGold / Math.max(1, rr[who].earnedAll) <= 0.02, who + ": rare fruit with the merchant's seeds " + ((100 * rr[who].rareGold) / rr[who].earnedAll).toFixed(2) + "% of income (want at most 2%: 4c's)");
    }
    // (the ranch's gold by rhythm: the same floors as acorns' (stage 5b1: long grass))
    for (const who of ["every third day", "weekends only (Sat and Sun, 3 times)", "every other day"]) want(rr[who].ranchGold >= 0.5 * once.ranchGold, who + ": the ranch's gold a year " + rr[who].ranchGold + ", at least half once a day's (" + once.ranchGold + ")");
    want(rr["every hour (7 to 21)"].ranchGold <= 1.3 * once.ranchGold, "every hour's ranch gold at most 1.3 × once a day's");
    const acornsADay = once.acornsAll / Math.max(1, 365 - (once.paddockAt || 0));
    want(MERCHANT.rareAcorns <= 21 * acornsADay && MERCHANT.rareAcorns >= 7 * acornsADay, "a rare seed's " + MERCHANT.rareAcorns + " acorns: 1 to 3 weeks of once a day's acorns (" + acornsADay.toFixed(1) + " a day)");
    const perGrassAcorns = ANIMALS.map((a) => ACORNS[a.kind] / ((a.eats * a.every) / RANCH.unit));
    want(Object.values(ACORNS).every((n) => Number.isInteger(n) && n >= 1) && Math.max(...perGrassAcorns) <= 1.3 * Math.min(...perGrassAcorns), "acorns a giant by kind (" + ANIMALS.map((a) => a.kind + " " + ACORNS[a.kind]).join(", ") + "): about the same acorns a grass for every kind");
    want(Math.abs(giantAverage() - 39) < 1.5 && GIANT.price === 2, "a giant on average every " + giantAverage().toFixed(1) + " goods (1 in 50, sure at 74): said as about 1 in 39");
    // ----- stage 5b3a: the merchant's wares -----
    {
      for (const x of WARES) want(x.acorns >= 14 * acornsADay && x.acorns <= 35 * acornsADay, x.name + ": " + x.acorns + " acorns, want 2 to 5 weeks of once a day's (" + acornsADay.toFixed(1) + " a day)");
      want(THINGS.every((x, i) => (!i || x.level > THINGS[i - 1].level) && ["goods.egg", "goods.duck_egg"].includes(x.good) && x.sort === i + 1 && /^garden\.farm_[a-z_]+$/.test(x.item)), "the things: in level order, for eggs or duck eggs, each its registry id");
      // (stage 5b3b: the looks: each its kind's (item animal.<kind>), from at least its kind's level, no goods, sort 7 to 12)
      want(LOOKS.every((x, i) => { const k = ANIMALS.find((a) => "animal." + a.kind === x.item); return k && x.level >= k.level && x.good === null && x.goods === null && x.sort === THINGS.length + i + 1; }) && new Set(LOOKS.map((x) => x.item)).size === ANIMALS.length, "the looks: one for each kind, from at least its level, no goods, after the things in the turn");
      want(once.decos === DECORATIONS.length && once.wares + once.looks >= WARES.length / 2 && once.lookAnimals === once.looks, "once a day: every decoration and at least half the wares within the year (" + once.decos + ", " + once.wares + " things, " + once.looks + " looks: each a young animal of its kind)");
      for (const who of Object.keys(PLAYERS)) {
        const two = play(who, { ranch: true, days: 730 });
        want(two.decos === DECORATIONS.length && two.wares + two.looks >= WARES.length / 3, who + ": every decoration and a third of the wares within two years (" + two.decos + ", " + (two.wares + two.looks) + ")");
        const sf = play(who, { ranch: true, seedsFirst: true });
        want(sf.merchantSeeds <= 26 && sf.merchantBeans <= 6 && sf.rareGold / Math.max(1, sf.earnedAll) <= 0.02, who + ": rare seeds first: " + sf.merchantSeeds + " seeds, " + sf.merchantBeans + " beans, rare fruit " + ((100 * sf.rareGold) / sf.earnedAll).toFixed(2) + "% (at most 26, 6, 2%)");
      }
    }
    // ----- stage M: the merchant by the clock -----
    {
      let lo = Infinity;
      let hi = -Infinity;
      for (let v = 1; v <= 5000; v++) for (const salt of [0, 7, 123456]) (lo = Math.min(lo, merchantGap(v, salt))), (hi = Math.max(hi, merchantGap(v, salt)));
      want(lo >= MERCHANT.gapMin && hi <= MERCHANT.gapMax && hi - lo > 0.95 * (MERCHANT.gapMax - MERCHANT.gapMin) && MERCHANT.stay === 48 && MERCHANT.gapMin >= 12, "the merchant's gap " + lo.toFixed(1) + " to " + hi.toFixed(1) + " hours (want 12 to 72, never straight after), a visit " + MERCHANT.stay + " hours");
      const any = play(ANY_HOUR, { ranch: true });
      want(any.merchantSeen >= any.merchantVisits - 1, "once a day at any hour: sees every visit (" + any.merchantSeen + " of " + any.merchantVisits + ")");
      for (const who of Object.keys(PLAYERS)) {
        const r = rr[who];
        want(r.merchantSeen <= r.merchantVisits && r.merchantVisits >= 80 && r.merchantVisits <= 140, who + ": the merchant came " + r.merchantVisits + " times in the year (want about 365 / 3.75), seen " + r.merchantSeen);
      }
      want(once.merchantSeen >= once.merchantVisits - 1, "once a day: sees every visit (" + once.merchantSeen + " of " + once.merchantVisits + ")");
    }
    // ----- stage 5c1: friends on the ranch: brushing and feeding -----
    const log5c = [];
    {
      // (the worst case for brushing: every good made after a friend's brush (an every-hour collector with enough
      // friends): giant goods at most 8% of the goods' gold, and 4c's caps with its acorns)
      for (const who of Object.keys(PLAYERS)) {
        const b = play(who, { ranch: true, brushed: true });
        log5c.push(who + ", brushed every good: giants add " + ((100 * b.giantGold) / Math.max(1, b.ranchGold - b.giantGold)).toFixed(1) + "% (unbrushed " + ((100 * rr[who].giantGold) / Math.max(1, rr[who].ranchGold - rr[who].giantGold)).toFixed(1) + "%), acorns " + b.acornsAll + " (" + rr[who].acornsAll + "), merchant seeds " + b.merchantSeeds);
        want(b.giantGold <= 0.08 * Math.max(1, b.ranchGold - b.giantGold), who + ": brushed every good, giant goods add " + ((100 * b.giantGold) / Math.max(1, b.ranchGold - b.giantGold)).toFixed(1) + "% to the goods' gold (want at most 8%)");
        want(b.merchantSeeds <= 26 && b.merchantBeans <= 6 && b.rareGold / Math.max(1, b.earnedAll) <= 0.02, who + ": brushed every good: " + b.merchantSeeds + " rare seeds from the merchant (at most 26), " + b.merchantBeans + " golden beans (at most 6), rare fruit " + ((100 * b.rareGold) / Math.max(1, b.earnedAll)).toFixed(2) + "% (at most 2%)");
      }
      // (the helpers brushing their friends' animals too: a little quicker, never a race: level 20 in at least 0.75 × once
      // a day's time, its gold at most 1.15 × (weeks 1 to 4, weeks 5 to 13, then each window))
      const pairs = [["once a day, helps 20 friends", "once a day (after school)"], ["every hour, helps 10 friends", "every hour (7 to 21)"]];
      for (const [h, o] of pairs) {
        const hb = play(h, { ranch: true, brushHelp: true });
        want(hb.brushes > 0 && (hb.levelAt[20] || 999) >= 0.75 * (rr[o].levelAt[20] || 999), h + " (brushing too): level 20 on day " + hb.levelAt[20] + " (" + o + ": " + rr[o].levelAt[20] + "; want at least 0.75 × its time)");
        for (const [tag, f] of [["weeks 1 to 4", first4], ["weeks 5 to 13", mid], ...[5, 6].map((w) => [when[w], (r) => r.perDay[w]])]) want(f(hb) <= 1.15 * f(rr[o]), tag + ": " + h + " (brushing, " + hb.brushes + " brushes, " + hb.shareGold + " gold of shares) earns " + (f(hb) / Math.max(1, f(rr[o]))).toFixed(2) + " × " + o + " (want at most 1.15)");
        log5c.push(h + ": " + hb.brushes + " brushes a year, " + hb.brushXp + " XP from them, " + hb.shareGold + " gold of shares; level 20 on day " + hb.levelAt[20]);
      }
      // (two friends swapping all their grass: the same grass, plus the thank-you eggs and XP: at most 1.15 ×)
      const sw = play("once a day (after school)", { ranch: true, swapGrass: true });
      log5c.push("two friends swapping their grass: " + sw.fedGrass + " grass a year, " + sw.shareGold + " gold of thank-you eggs");
      if (args.includes("--5c")) console.log(log5c.join("\n"));
      // (against once a day with its own ranch (what the swap adds), and its level 20 at least 0.75 × its time)
      const onceR = rr["once a day (after school)"];
      for (const [tag, f] of [["weeks 1 to 4", first4], ["weeks 5 to 13", mid], ...[5, 6].map((w) => [when[w], (r) => r.perDay[w]])]) want(f(sw) <= 1.15 * f(onceR), tag + ": two friends swapping their grass (" + sw.fedGrass + " grass, " + sw.shareGold + " gold of eggs) earn " + (f(sw) / Math.max(1, f(onceR))).toFixed(2) + " × once a day with its ranch (want at most 1.15)");
      want((sw.levelAt[20] || 999) >= 0.75 * (onceR.levelAt[20] || 999), "two friends swapping their grass: level 20 on day " + sw.levelAt[20] + " (once a day: " + onceR.levelAt[20] + "; want at least 0.75 × its time)");
      // (a friend's grass is always worth more in its own paddock than the egg it brings back: every kind)
      for (const k of ANIMALS) want(ANIMALS.find((x) => x.kind === "chicken").sell < (BRUSH.eggEvery * RANCH.unit * k.sell) / (k.eats * k.every), "10 grass in your own " + k.name.toLowerCase() + "'s paddock (" + Math.round((BRUSH.eggEvery * RANCH.unit * k.sell) / (k.eats * k.every)) + " gold of goods) beat the thank-you egg for feeding them to a friend");
    }
    // ----- stage 5b2: paddock decorations -----
    for (const d of DECORATIONS) want(d.acorns >= 7 * acornsADay && d.acorns <= 28 * acornsADay, d.name + ": " + d.acorns + " acorns, want 1 to 4 weeks of once a day's (" + acornsADay.toFixed(1) + " a day)");
    want(DECORATIONS.every((d, i) => ANIMALS.some((a) => a.level === d.level) && (!i || d.level > DECORATIONS[i - 1].level) && ["goods.egg", "goods.duck_egg"].includes(d.good) && Number.isInteger(d.goods) && d.goods >= 1 && d.sort === i + 1), "decorations: at the animals' levels, in order, for eggs or duck eggs");
    want(once.decos === DECORATIONS.length, "once a day: all six decorations within the year (" + once.decos + ")");
    for (const who of Object.keys(PLAYERS)) {
      const r = rr[who];
      const never = DECORATIONS.filter((d) => (r.levelAt[d.level] || 9999) <= 300 && r.decoDays[d.id] === undefined);
      want(!never.length, who + ": decorations open by day 300 and never bought: " + never.map((d) => d.name).join(", "));
      want(r.merchantSeeds <= 26, who + ": the merchant's rare seeds with decorations " + r.merchantSeeds + " a year (at most 26)");
    }
    // (the turn: from any visit, each decoration open and not had comes within as many visits as are left, open or not
    // (random buys and level-ups, the next fixed a visit ahead as the server does))
    {
      let seed = 7;
      const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      let worst = 0;
      for (let run = 0; run < 400; run++) {
        let level = 15 + Math.floor(rnd() * 10);
        const had = [];
        let deco = null;
        let next = null;
        const seen = [];
        for (let v = 0; v < 60; v++) {
          if (rnd() < 0.2) level += 1 + Math.floor(rnd() * 3);
          const open = decosOpen(level);
          deco = v && next && !had.includes(next) ? next : decoTurn(open, had, deco, null);
          next = deco ? decoTurn(open, had, deco, deco) : null;
          seen.push({ deco, left: DECORATIONS.length - had.length, open: open.filter((d) => !had.includes(d.id)).map((d) => d.id), had: had.slice() });
          if (deco && rnd() < 0.3) had.push(deco);
        }
        // (for each visit and each one open and not had then: the visits until it's brought (or bought, so gone))
        for (let i = 0; i < seen.length; i++) {
          for (const id of seen[i].open) {
            let j = i;
            while (j < seen.length && seen[j].deco !== id && !seen[j].had.includes(id)) j++;
            if (j < seen.length) worst = Math.max(worst, (j - i + 1) / seen[i].left);
          }
        }
      }
      want(worst <= 1, "the merchant's turn: a decoration came after more visits than are left (" + worst.toFixed(2) + " × the visits left)");
    }
  }
  // (gems never buy a chance (the PRD review: rule 1); dogs and rare seeds are earned or bought with farm gold)
  for (const [item, g] of Object.entries(GEM_ITEMS)) want(!g.chance, "a gem item buys a chance: " + item);
  // (each crop's stage is its grade's: 2 grade 1, 4 grades 2-3, 5 grade 4, 6 grade 5, 7 grade 6, 8 grade 7)
  for (const c of CROPS) want(c.stage === [0, 2, 4, 4, 5, 6, 7, 8][gradeOf(c.level)] || (c.stage === 2.5 && gradeOf(c.level) === 1), c.name + ": stage " + c.stage + " isn't its grade's");
  // (picking: coming back when the label says loses nothing; missing days loses at most 15%)
  if (has(opts.stage).friends) {
    want(once.pick === 0, "once a day loses " + once.pick + "% to picking");
    want(by["once a day, missing 1 day in 5"].pick <= 30, "missing 1 day in 5 loses " + by["once a day, missing 1 day in 5"].pick + "% to picking (want at most 30%: the owner always keeps 70%)");
  }
  // (levels: quick at first, lasting months)
  const at = (r, L) => r.levelAt[L] || 9999;
  want(at(twice, 5) <= 2, "twice a day: level 5 after day 2 (" + at(twice, 5) + ")");
  want(at(twice, 10) >= 5 && at(twice, 10) <= 14, "twice a day: level 10 on day " + at(twice, 10) + " (want 5 to 14)");
  want(at(once, 20) >= 25 && at(once, 20) <= 60, "once a day: level 20 on day " + at(once, 20) + " (want 25 to 60)");
  if (!opts.stage) want(at(once, 40) >= 120 && at(once, 40) <= 300, "once a day: level 40 on day " + at(once, 40) + " (want 120 to 300)");
  if (!opts.stage) want(once.level <= 60, "once a day: level " + once.level + " after a year (want at most 60: levels last years)");
  want(at(by["every hour (7 to 21)"], 20) >= 0.6 * at(twice, 20), "every hour reaches level 20 in less than 0.6 × twice a day's time");
  want(at(by["an hour of radishes a day (7 pm), then a daily crop"], 20) >= 0.6 * at(once, 20), "an hour of minute crops reaches level 20 in less than 0.6 × once a day's time");
  // (three years of once a day: the golden beans never hold the top tiers back (they come by play only); levels last)
  if (!opts.stage) {
    const long = play("once a day (after school)", { days: 1095 });
    want(long.tiers >= 24 * 4, "three years of once a day: Blue crystal soil isn't on every plot (" + long.tiers + " tiers)");
    want((long.levelAt[69] || 9999) >= 600 && (long.levelAt[82] || 9999) >= 900, "three years of once a day: level 69 on day " + long.levelAt[69] + ", 82 on day " + long.levelAt[82] + " (want after 600 and 900)");
  }
  // (land: every plot on the farm within a year of once a day; each pays back)
  if (!opts.stage) want((once.plotAt[24] || 9999) <= 365, "once a day: all 24 plots not bought in a year");
  for (let n = START_PLOTS + 1; n <= MAX_PLOTS; n++) want(plotPrice(n) <= 30 * 24 * rateOf(Math.min(PLOT_LEVEL[n], 10)), "plot " + n + " takes more than 30 days to pay back");
  // (gems: enough to enjoy without paying: the event pass's premium side within 2 months; still special)
  // (stage 7g3: two premium sides a year (Lunar New Year's and Mid-Autumn's): a once-a-day player's year earns both)
  want(once.gems365 >= EVENT_KINDS.reduce((t, k) => t + k.premium_gems, 0), "once a day: " + once.gems365 + " gems in a year (want both events' premium sides, " + EVENT_KINDS.reduce((t, k) => t + k.premium_gems, 0) + ")");
  want(once.gems60 >= GEM_PRICES["event pass"], "once a day: " + once.gems60 + " gems by day 60 (the premium pass costs " + GEM_PRICES["event pass"] + ")");
  want(by["every third day"].gems60 >= 0.5 * GEM_PRICES["event pass"], "every third day: " + by["every third day"].gems60 + " gems by day 60 (want half the premium pass)");
  want(by["every hour (7 to 21)"].gems365 <= 3000, "every hour: " + by["every hour (7 to 21)"].gems365 + " gems in a year (want at most 3,000: gems stay special)");
  // (stage 7a: achievements, every part of the farm played (the ranch, trips with travel crops and food, the big bed,
  // special plants): each star's day from having its part (the level it opens, the paddock or the big bed bought, the
  // first trip), the trophies, the gems; the friends' four, the kinds and the collections set by hand (ACH_BY_HAND))
  if (!opts.stage) {
    const ach = achRuns();
    const onceA = ach["once a day (after school)"];
    for (const a of ACHIEVEMENTS.filter((x) => !ACH_BY_HAND.includes(x.what))) {
      const p = achPart(onceA, a);
      const at = onceA.ach.at[a.n] || [];
      if (p === undefined) { want(false, "once a day (3 years): " + a.name + "'s part of the farm never had"); continue; }
      want(at[0] !== undefined && at[0] - p <= 30, "once a day: " + a.name + "'s first star " + (at[0] === undefined ? "never" : Math.round(at[0] - p) + " days") + " after having its part (want within 30)");
      if (p + 140 <= 1095) want(at[1] !== undefined && at[1] - p <= 140, "once a day: " + a.name + "'s second star " + (at[1] === undefined ? "never" : Math.round(at[1] - p) + " days") + " after having its part (want within about 4 months: 140)");
      want(at[2] === undefined || at[2] - p >= 180, "once a day: " + a.name + "'s third star " + Math.round((at[2] || 0) - p) + " days after having its part (want a long goal: at least half a year)");
    }
    want((onceA.ach.trophies.bronze || 9999) <= 30, "once a day: the bronze trophy on day " + onceA.ach.trophies.bronze + " (want within the first month)");
    want((onceA.ach.trophies.silver || 9999) <= 365, "once a day: the silver trophy on day " + onceA.ach.trophies.silver + " (want within the year)");
    const wk = ach["weekends only (Sat and Sun, 3 times)"];
    want((wk.ach.trophies.bronze || 9999) <= 60, "weekends only: the bronze trophy on day " + wk.ach.trophies.bronze + " (want within about 2 months)");
    // (the grinder: an hour of minute crops a day reaches no star sooner than 0.6 × once a day's day (R19's rule for levels))
    const gr = ach["an hour of radishes a day (7 pm), then a daily crop"];
    for (const a of ACHIEVEMENTS) for (let k = 0; k < 3; k++) {
      const o = (onceA.ach.at[a.n] || [])[k];
      const g = (gr.ach.at[a.n] || [])[k];
      if (o !== undefined && o <= 364 && o >= 5) want(g === undefined || g >= 0.6 * o, "an hour of minute crops: " + a.name + " " + (k + 1) + " stars on day " + g + ", once a day on day " + o + " (want at least 0.6 ×)");
    }
    // (gems: with every star of the year, still within 3,000 a year for the most active players)
    for (const w of Object.keys(ach)) want(ach[w].gems365 + (w === "every hour (7 to 21)" ? INVITES_MAX * INVITE_GEMS + COLLECTIONS.reduce((t, c) => t + c.gems, 0) : 0) <= 3000, w + " with achievements: " + ach[w].gems365 + " gems in a year (want at most 3,000)");
    want(ACHIEVEMENTS.length === 24 && ACHIEVEMENTS.every((a) => a.stars[0] < a.stars[1] && a.stars[1] < a.stars[2]), "achievements: 24, each star's target above the one before");
    want(TROPHIES[2].stars <= 3 * ACHIEVEMENTS.filter((a) => a.group !== "friends").length, "the gold trophy needs friends");
  }
  if (!opts.stage) eventChecks(want);
  // (stage 7b: the field's decorations: the land first (each tier's day at most 7 days later with the buyer); the gold
  // held lower at days 182 and 364 (the sink works); once a day every first style within its first year; the prices
  // about 5, 20 and 60 days of once a day's gold when its level's reached)
  if (!opts.stage) {
    const dec = decoRuns();
    for (const w of Object.keys(dec)) {
      const { base, deco } = dec[w];
      for (let t = 1; t < TIERS.length; t++) if (base.tierAt[t] !== undefined) want(deco.tierAt[t] !== undefined && deco.tierAt[t] - base.tierAt[t] <= 7, w + ": " + TIERS[t].name + " on day " + deco.tierAt[t] + " with decorations, " + base.tierAt[t] + " without (want at most 7 days later)");
      if (Object.keys(deco.decoField).length || w === DECO_WHO[0]) want(deco.heldGold[1] < base.heldGold[1], w + ": the gold held at day 364 " + deco.heldGold[1] + " with decorations, " + base.heldGold[1] + " without (want lower: the sink works)");
    }
    const once = dec[DECO_WHO[0]].deco;
    for (const d of FIELD_DECOS.filter((x) => x.style === 1)) want(once.decoField[d.id] !== undefined && once.decoField[d.id] <= 365, "once a day: the " + d.name.toLowerCase() + " bought on day " + once.decoField[d.id] + " (want within the first year)");
    const want3 = { 1: [3, 12], 2: [12, 35], 3: [35, 100] };
    for (const d of FIELD_DECOS) {
      const at = once.levelAt[d.level];
      if (at === undefined) continue;
      const k = Math.min(Math.floor(at / 7), once.earnedDays.length - 8);
      const perDay = once.earnedDays.slice(Math.max(0, k * 7), k * 7 + 14).reduce((x, y) => x + y, 0) / 14;
      const days = d.price / Math.max(1, perDay);
      want(days >= want3[d.style][0] && days <= want3[d.style][1], "the " + d.name.toLowerCase() + ": " + days.toFixed(1) + " days of once a day's gold at level " + d.level + " (want " + want3[d.style].join(" to ") + ")");
    }
  }
  const crops = CROPS.filter((c) => !opts.stage || c.stage <= opts.stage);
  for (const c of crops) {
    want(c.profit >= 1 && c.sell >= 1, c.name + ": no profit");
    want(c.seed <= 0.12 * c.sell * c.fruit * c.harvests, c.name + ": its seed costs more than 12% of its crop");
    if (c.gap < 0.5) continue;
    // (its label: no crop of its grade, open at its level, that's ripe by then pays more than 1.15 × it an hour, for a child
    // who comes back that often (crops that aren't ripe by then aren't a choice for that rhythm))
    const span = (k) => Math.ceil(k.grow / 60 / c.gap - 1e-9) * c.gap * k.harvests;
    const rival = crops.filter((k) => k.level <= c.level && gradeOf(k.level) === gradeOf(c.level) && k.grow <= c.gap * 60).sort((a, b) => b.profit / span(b) - a.profit / span(a))[0];
    want(rival.profit / span(rival) <= 1.15 * (c.profit / span(c)), c.name + ' ("' + c.label + '"): ' + rival.name + " pays more for that rhythm");
  }
  return { results, checks };
}

// ----- What the server (update 38's literal rows) and the page (`grow.js`, the pretend server) copy -----
const KIND = (id) => id.split(".")[0];
// (stage 4d: every row gains `special`, `beans`, `base`, `size`, `one`, none for ordinary crops; the precious rows come
// after every ordinary one (from stage 4 on), `for_sale` false: every list that filters on it leaves them out)
const rowOf = (c, i, more) => Object.assign({ id: c.id, name: c.name, kind: KIND(c.id), level: c.level, rhythm: c.rhythm, label: c.label, grow: c.grow * 60, regrow: c.regrow * 60, harvests: c.harvests, fruit: c.fruit, sell: c.sell, seed: c.seed, xp: c.xp, stage: c.stage === 2.5 ? "2b" : c.stage === 7 ? "7d" : c.stage === 8 ? "7e" : String(c.stage === 2 ? "2a" : c.stage), for_sale: c.stage <= ON_SALE, sort: i + 1, special: null, beans: 0, base: null, size: 0, one: null, power: null, power_n: 0, challenge: null, target: 0 }, more || {});
// (the ordinary rows up to a stage, each its sort from its place in LIST: stage S's special plants leave their places
// empty (grapes'), so no other row moves; `old`: as before stage S (grapes an ordinary crop), for update 43's rows)
const listRows = (upTo, old) => LIST.filter((x) => x[5] <= upTo).map((x, i) => [x, i]).filter(([x]) => old || !SPECIAL_IDS.has(x[0])).map(([x, i]) => rowOf(priced(x), i));
export function cropRows(upTo = 2.5) {
  // (stage 5d: the later grades' crops come after the guard berries (below), so every older row keeps its sort)
  const n = LIST.filter((x) => x[5] <= Math.min(upTo, 4)).length;
  const rows = listRows(Math.min(upTo, 4), false);
  if (upTo >= 4) rows.push(...PRECIOUS.map((c, i) => rowOf(c, n + i, { stage: "4d", for_sale: false, special: c.special, beans: c.beans, one: c.one })));
  if (upTo >= 4) rows.push(...GIANTS.map((c, i) => rowOf(c, n + PRECIOUS.length + i, { stage: "4e", for_sale: false, special: "giant", base: c.base, size: c.size, fruit: c.fruit, sell: c.sell, seed: c.seed })));
  // (stage S: the special plants, after the giants; `for_sale` false (every list filtering on it leaves them out); their
  // power, its number, their challenge and its target)
  if (upTo >= 4) rows.push(...SPECIAL.map((c, i) => rowOf(c, n + PRECIOUS.length + GIANTS.length + i, { stage: "S2", for_sale: false, special: "plant", one: c.one, power: c.power, power_n: c.power_n, challenge: c.challenge, target: c.target })));
  // (stage 5a1: grass, after the special plants: not for sale (the Shop sells its seeds once you have the paddock), its
  // fruit grass for the trough, never sold)
  if (upTo >= 4) rows.push(rowOf(GRASS, n + PRECIOUS.length + GIANTS.length + SPECIAL.length, { stage: "5a1", for_sale: false, special: "feed", fruit: GRASS_CUT, sell: 0 }));
  // (stage 5b1: long grass, after grass)
  if (upTo >= 4) rows.push(rowOf(LONG_GRASS, n + PRECIOUS.length + GIANTS.length + SPECIAL.length + 1, { stage: "5b1", for_sale: false, special: "feed", fruit: LONG_GRASS_CUT, sell: 0 }));
  // (stage P: guard berries, after long grass: for sale (the Shop's Seeds, from level 8); never sold)
  if (upTo >= 4) rows.push(rowOf(GUARD_BERRY, n + PRECIOUS.length + GIANTS.length + SPECIAL.length + 2, { stage: "P", for_sale: false, special: "guard", one: GUARD_BERRY.one, sell: 0, fruit: GUARD.fruit })); // (the Shop's Rare tab, not Seeds)
  // (stage 5d: grade 4's (and later grades', with their stages) after the guard berries: sort 45 on)
  const later = n + PRECIOUS.length + GIANTS.length + SPECIAL.length + 3;
  if (upTo >= 5) rows.push(...LIST.filter((x) => x[5] > 4 && x[5] <= upTo).map((x, j) => rowOf(priced(x), later + j)));
  return rows;
}
// (stage 6b2: the travel crops' rows: never for sale, their own sorts (400 on: clear of every later grade's), their place)
export const travelRows = () => TRAVEL.map((c) => rowOf(c, c.sort - 1, { stage: "6b2", for_sale: false, special: "travel", one: c.one }));
// (stage 6t: travel berries' row (update 68))
export const berryRows = () => [rowOf(TRAVEL_BERRY, TRAVEL_BERRY.sort - 1, { stage: "6t", for_sale: false, special: "trip", one: TRAVEL_BERRY.one })];
// (stage 5a1: the animals' kinds as update 49's rows (5a1's two): eats in units a second, every in seconds a good)
export const animalRows = (upTo = ANIMALS_5A1, kinds = ANIMALS, acorns = ACORNS) => kinds.slice(0, upTo).map((a, i) => ({ kind: a.kind, name: a.name, good: a.good, good_name: a.goodName, level: a.level, price: a.price, eats: a.eats, every: a.every, sell: a.sell, sort: i + 1, acorns: acorns[a.kind], xp: a.xp })); // (acorns: update 51's column; xp: 61's)
export function levelRows() {
  // (level L: the XP from L to L+1 and in all to reach L; what reaching L pays; a daily task's pay at L; the room a day)
  const rows = [];
  let total = 0;
  for (let L = 1; L <= MAX_LEVEL; L++) {
    rows.push({ level: L, to_next: L < MAX_LEVEL ? xpToNext(L) : 0, total, gold: L > 1 ? levelGold(L) : 0, gems: L > 1 ? gemsForLevel(L) : 0, task_gold: taskGold(L), task_xp: taskXp(L), room: roomPerDay(L), dog_food: dogFood(L), trick: trickPrice(L) });
    total += xpToNext(L);
  }
  return rows;
}
export const landRows = () => Array.from({ length: MAX_PLOTS - START_PLOTS }, (_, i) => ({ plot: START_PLOTS + i, level: PLOT_LEVEL[START_PLOTS + i + 1], price: plotPrice(START_PLOTS + i + 1) }));
export const RULES = { START_GOLD, START_SEEDS, START_PLOTS, MAX_PLOTS, STAGES, STAGE_AT, PROBLEM_FROM, PROBLEM_TO, PROBLEM_LOSS, LOSS_MAX, problemsOf: [[30, 0], [180, 1], [Infinity, 2]].map(([below, n]) => ({ below: below === Infinity ? null : below, n })), FERTILISER_SKIP, GIFT_WEEK, GIFT_BAGS, GIFT_GEMS, GIFT_SEEDS: 6, SAVE_DAYS: GIFT_DAYS, EXCHANGE, TEND_XP, TRICK_FROM: TRICK_FROM * 60, HELP_XP, DAY_ZERO, PICK_SHARE, KEEP, PICKS_CROP, REAL_FRIEND_DAYS, REAL_PLAYED_DAYS, TRICKS_MAX, DOG_CATCH, DOG_FINE, DOG_PRICES, DOG_FOOD_DAYS, INVITE_BAGS, INVITE_GEMS, INVITES_MAX, INVITES_OPEN, INVITE_DAYS, WELCOME_AWAY, WELCOME_SEEDS, WELCOME_BAGS };
export const tierRows = () => TIERS.map((t, i) => ({ tier: i, name: t.name, level: t.level, crop: t.crop, time: t.time, xp: t.xp, luck: t.luck, beans: t.beans, price: i ? tierPrice(i) : 0 }));
export const mutationRows = () => MUTATIONS.map((m, i) => ({ kind: m.id, name: m.name, words: m.words, chance: m.chance, price: m.price, qty: m.qty, sort: i + 1 }));
// (update 44's literal rows (stage 4c): the collections)
export function rowsSql44() {
  const q = (v) => (typeof v === "number" ? String(v) : "'" + String(v).split("'").join("''") + "'");
  const cols = ["n", "name", "needs", "gems", "bags", "beans"];
  return [
    "-- (the numbers model's rows for update 44: node tools/farm-economy.mjs --sql44; don't edit by hand)",
    "insert into farm_collections (" + cols.join(", ") + ") values\n" + collectionRows(COLLECTIONS_44).map((r) => "  (" + cols.map((c) => q(r[c])).join(", ") + ")").join(",\n") + "\non conflict (n) do update set " + cols.filter((c) => c !== "n").map((c) => c + " = excluded." + c).join(", ") + ";",
    "-- (end of the numbers model's rows for update 44)",
  ].join("\n");
}
export function rowsJson() {
  return { places: TRIP_PARTS.flatMap((part) => placeRows(part)).map((p) => Object.assign({}, p, { crop: (TRAVEL.find((c) => c.place === p.id) || {}).id || null })), postcards: TRIP_PARTS.flatMap((part) => postcardRows(part)), souvenirs: SOUVENIRS, trip: TRIP, tripBags: tripBagRows(), travelPrices: travelPriceRows(), crops: cropRows(ON_SALE).concat(travelRows(), berryRows()), levels: levelRows().map((l) => Object.assign({}, l, { trick_back: trickSenderGold(l.trick) })), land: landRows(), main: MAIN_TASK_LIST, rules: RULES, tiers: tierRows(), luck: mutationRows(), fast: FAST, luckFrom: LUCK_FROM * 60, collections: collectionRows(), special: { gift: GIFT_SPECIAL, grape43: listRows(4, true).find((r) => r.id === "fruit.grape") }, ranch: { kinds: animalRows(ANIMALS_5A2), names: RANCH_NAMES, paddock: PADDOCK, bale: BALE, unit: RANCH.unit, grow: RANCH.grow, rooms: ROOMS.map((r) => ({ n: r.n, name: r.name, level: r.level, add: r.add, price: r.price })), giant: GIANT, merchant: MERCHANT, acorns: ACORNS, decorations: DECORATIONS, wares: WARES }, golden: { chance: GOLDEN, beans: GOLDEN_BEANS, sure: GOLDEN_SURE, wait: RARE_WAIT_DAYS, rhythms: RARE_RHYTHMS, beansFrom: BEANS_FROM }, bigbed: BIGBED, achievements: achRows(), trophies: TROPHIES, achGems: ACH_GEMS, fieldDecos: fieldDecoRows(), fieldSpots: FIELD_SPOTS, events: EVENTS, eventKinds: EVENT_KINDS, eventCrops: eventCropRows(), eventSteps: EVENT_STEPS, eventWares: EVENT_WARES, eventDecos: EVENT_DECOS, eventPrices: eventPriceRows(), eventPremium: EVENT_PREMIUM, eventPremiumSteps: EVENT_PREMIUM_STEPS, coats: COATS, eventPaddockDecos: EVENT_PADDOCK_DECOS };
}
// (update 38's literal rows: copied word for word into supabase/updates/update-38-farm.sql; tests/node/garden.mjs checks)
export function rowsSql() {
  const q = (v) => (v === null || v === undefined ? "null" : typeof v === "number" ? String(v) : typeof v === "boolean" ? String(v) : "'" + String(v).split("'").join("''") + "'");
  const table = (name, cols, rows, key) =>
    "insert into " + name + " (" + cols.join(", ") + ") values\n" + rows.map((r) => "  (" + cols.map((c) => q(r[c])).join(", ") + ")").join(",\n") + "\non conflict (" + key + ") do update set " + cols.filter((c) => c !== key).map((c) => c + " = excluded." + c).join(", ") + ";";
  return [
    "-- (the numbers model's rows: node tools/farm-economy.mjs --sql; don't edit by hand)",
    table("farm_crops", ["id", "name", "kind", "level", "rhythm", "label", "grow", "regrow", "harvests", "fruit", "sell", "seed", "xp", "stage", "for_sale", "sort"], cropRows(), "id"),
    table("farm_levels", ["level", "to_next", "total", "gold", "gems", "task_gold", "task_xp", "room"], levelRows(), "level"),
    table("farm_land", ["plot", "level", "price"], landRows(), "plot"),
    table("farm_main_tasks", ["n", "words", "what", "target", "gold", "gems", "seed", "seeds", "bags"], MAIN_TASK_LIST.slice(0, MAIN_TASKS_38), "n"),
    "-- (end of the numbers model's rows)",
  ].join("\n");
}
// (update 47's literal rows (stage L): each level's price of a weed or a bug)
export function rowsSql47() {
  return [
    "-- (the numbers model's rows for update 47: node tools/farm-economy.mjs --sql47; don't edit by hand)",
    "update farm_levels set trick = v.trick from (values\n" + levelRows().map((l) => "  (" + l.level + ", " + l.trick + ")").join(",\n") + "\n) v (level, trick) where farm_levels.level = v.level;",
    "-- (end of the numbers model's rows for update 47)",
  ].join("\n");
}
// (update 40's literal rows (stage 3b): each level's dog food, main task 21)
export function rowsSql40() {
  const q = (v) => (v === null || v === undefined ? "null" : typeof v === "number" ? String(v) : "'" + String(v).split("'").join("''") + "'");
  const crops = cropRows();
  const levels = levelRows();
  const tasks = MAIN_TASK_LIST.slice(MAIN_TASKS_38);
  const cols = ["n", "words", "what", "target", "gold", "gems", "seed", "seeds", "bags", "dog"];
  return [
    "-- (the numbers model's rows for update 40: node tools/farm-economy.mjs --sql40; don't edit by hand)",
    "update farm_levels set dog_food = v.dog_food from (values\n" + levels.map((l) => "  (" + l.level + ", " + l.dog_food + ")").join(",\n") + "\n) v (level, dog_food) where farm_levels.level = v.level;",
    "insert into farm_main_tasks (" + cols.join(", ") + ") values\n" + tasks.map((t) => "  (" + cols.map((c) => q(t[c])).join(", ") + ")").join(",\n") + "\non conflict (n) do update set " + cols.filter((c) => c !== "n").map((c) => c + " = excluded." + c).join(", ") + ";",
    "-- (end of the numbers model's rows for update 40)",
  ].join("\n");
}

// (update 43's literal rows (stage 4b): grades 2 and 3's crops, as update 38's (their sort after grade 1's))
export function rowsSql43() {
  const q = (v) => (v === null || v === undefined ? "null" : typeof v === "number" ? String(v) : typeof v === "boolean" ? String(v) : "'" + String(v).split("'").join("''") + "'");
  const cols = ["id", "name", "kind", "level", "rhythm", "label", "grow", "regrow", "harvests", "fruit", "sell", "seed", "xp", "stage", "for_sale", "sort"];
  const rows = listRows(4, true).filter((c) => c.stage === "4"); // (stage S: as they were: grapes an ordinary crop)
  return [
    "-- (the numbers model's rows for update 43: node tools/farm-economy.mjs --sql43; don't edit by hand)",
    "insert into farm_crops (" + cols.join(", ") + ") values\n" + rows.map((r) => "  (" + cols.map((c) => q(r[c])).join(", ") + ")").join(",\n") + "\non conflict (id) do update set " + cols.filter((c) => c !== "id").map((c) => c + " = excluded." + c).join(", ") + ";",
    "-- (end of the numbers model's rows for update 43)",
  ].join("\n");
}
// (update 45's literal rows (stage 4d): the precious crops (their new columns too) and the Precious collection)
export function rowsSql45() {
  const q = (v) => (v === null || v === undefined ? "null" : typeof v === "number" ? String(v) : typeof v === "boolean" ? String(v) : "'" + String(v).split("'").join("''") + "'");
  const cols = ["id", "name", "kind", "level", "rhythm", "label", "grow", "regrow", "harvests", "fruit", "sell", "seed", "xp", "stage", "for_sale", "sort", "special", "beans", "base", "size", "one"];
  const rows = cropRows(4).filter((c) => c.special === "precious");
  const ccols = ["n", "name", "needs", "gems", "bags", "beans"];
  return [
    "-- (the numbers model's rows for update 45: node tools/farm-economy.mjs --sql45; don't edit by hand)",
    "insert into farm_crops (" + cols.join(", ") + ") values\n" + rows.map((r) => "  (" + cols.map((c) => q(r[c])).join(", ") + ")").join(",\n") + "\non conflict (id) do update set " + cols.filter((c) => c !== "id").map((c) => c + " = excluded." + c).join(", ") + ";",
    "insert into farm_collections (" + ccols.join(", ") + ") values\n" + collectionRows().slice(COLLECTIONS_44, COLLECTIONS_45).map((r) => "  (" + ccols.map((c) => q(r[c])).join(", ") + ")").join(",\n") + "\non conflict (n) do update set " + ccols.filter((c) => c !== "n").map((c) => c + " = excluded." + c).join(", ") + ";",
    "-- (end of the numbers model's rows for update 45)",
  ].join("\n");
}
// (update 46's literal rows (stage 4e): the giants)
export function rowsSql46() {
  const q = (v) => (v === null || v === undefined ? "null" : typeof v === "number" ? String(v) : typeof v === "boolean" ? String(v) : "'" + String(v).split("'").join("''") + "'");
  const cols = ["id", "name", "kind", "level", "rhythm", "label", "grow", "regrow", "harvests", "fruit", "sell", "seed", "xp", "stage", "for_sale", "sort", "special", "beans", "base", "size", "one"];
  const rows = cropRows(4).filter((c) => c.special === "giant");
  return [
    "-- (the numbers model's rows for update 46: node tools/farm-economy.mjs --sql46; don't edit by hand)",
    "insert into farm_crops (" + cols.join(", ") + ") values\n" + rows.map((r) => "  (" + cols.map((c) => q(r[c])).join(", ") + ")").join(",\n") + "\non conflict (id) do update set " + cols.filter((c) => c !== "id").map((c) => c + " = excluded." + c).join(", ") + ";",
    "-- (end of the numbers model's rows for update 46)",
  ].join("\n");
}
// (update 48's literal rows (stage S): the special plants (grapes' row replaced), with their new columns)
export function rowsSql48() {
  const q = (v) => (v === null || v === undefined ? "null" : typeof v === "number" ? String(v) : typeof v === "boolean" ? String(v) : "'" + String(v).split("'").join("''") + "'");
  const cols = ["id", "name", "kind", "level", "rhythm", "label", "grow", "regrow", "harvests", "fruit", "sell", "seed", "xp", "stage", "for_sale", "sort", "special", "beans", "base", "size", "one", "power", "power_n", "challenge", "target"];
  const rows = cropRows(4).filter((c) => c.special === "plant").map((r) => (r.id === "fruit.grape" ? Object.assign({}, r, { power: null, power_n: 0 }) : r)); // (grapes with no power, as 48 ran)
  return [
    "-- (the numbers model's rows for update 48: node tools/farm-economy.mjs --sql48; don't edit by hand)",
    "insert into farm_crops (" + cols.join(", ") + ") values\n" + rows.map((r) => "  (" + cols.map((c) => q(r[c])).join(", ") + ")").join(",\n") + "\non conflict (id) do update set " + cols.filter((c) => c !== "id").map((c) => c + " = excluded." + c).join(", ") + ";",
    "-- (end of the numbers model's rows for update 48)",
  ].join("\n");
}
// (update 70's literal rows (stage F2): every kind's new numbers (each a step more than the one before; every ranch
// settled first), each its acorns a giant again; grapes' power)
export function rowsSql70() {
  const q = (v) => (v === null || v === undefined ? "null" : typeof v === "number" ? String(v) : "'" + String(v).split("'").join("''") + "'");
  const g = cropRows(4).find((c) => c.id === "fruit.grape");
  return [
    "-- (the numbers model's rows for update 70: node tools/farm-economy.mjs --sql70; don't edit by hand)",
    ...animalRows(ANIMALS_5A2).map((r) => "update farm_animal_kinds set eats = " + r.eats + ", sell = " + r.sell + ", price = " + r.price + ", acorns = " + r.acorns + ", xp = " + r.xp + " where kind = " + q(r.kind) + ";"),
    "update farm_crops set power = " + q(g.power) + ", power_n = " + g.power_n + " where id = " + q(g.id) + ";",
    "-- (end of the numbers model's rows for update 70)",
  ].join("\n");
}
// (update 49's literal rows (stage 5a1): grass, the animals' kinds (chicken and duck), the names list)
export function rowsSql49() {
  const q = (v) => (v === null || v === undefined ? "null" : typeof v === "number" ? String(v) : typeof v === "boolean" ? String(v) : "'" + String(v).split("'").join("''") + "'");
  const cols = ["id", "name", "kind", "level", "rhythm", "label", "grow", "regrow", "harvests", "fruit", "sell", "seed", "xp", "stage", "for_sale", "sort", "special", "beans", "base", "size", "one", "power", "power_n", "challenge", "target"];
  const grass = cropRows(4).filter((c) => c.id === "veg.grass"); // (update 49's: grass alone (51 adds long grass))
  const kcols = ["kind", "name", "good", "good_name", "level", "price", "eats", "every", "sell", "sort"];
  return [
    "-- (the numbers model's rows for update 49: node tools/farm-economy.mjs --sql49; don't edit by hand)",
    "insert into farm_crops (" + cols.join(", ") + ") values\n" + grass.map((r) => "  (" + cols.map((c) => q(r[c])).join(", ") + ")").join(",\n") + "\non conflict (id) do update set " + cols.filter((c) => c !== "id").map((c) => c + " = excluded." + c).join(", ") + ";",
    "insert into farm_animal_kinds (" + kcols.join(", ") + ") values\n" + animalRows(ANIMALS_5A1, ANIMALS_50, ACORNS_51).map((r) => "  (" + kcols.map((c) => q(r[c])).join(", ") + ")").join(",\n") + "\non conflict (kind) do update set " + kcols.filter((c) => c !== "kind").map((c) => c + " = excluded." + c).join(", ") + ";",
    "insert into farm_ranch_names (name, sort) values\n" + RANCH_NAMES.map((n, i) => "  (" + q(n) + ", " + (i + 1) + ")").join(",\n") + "\non conflict (name) do update set sort = excluded.sort;",
    "-- (end of the numbers model's rows for update 49)",
  ].join("\n");
}
// (update 56's literal rows (stage 5b3b): the rare looks)
// (update 58's literal rows (stage 5c2): each level's sender's gold back for a trick)
// (update 61's literal rows (stage 5c3): each kind's own XP, for a mosquito's reward)
// (update 63's literal rows (stage 6a1): the first two places and their postcards)
export const TRIP_PARTS = ["6a1", "6a2"]; // (the parts whose places are on the server (6a1: update 63; 6a2: update 64))
export function rowsSql63() {
  const q = (v) => (v === null || v === undefined ? "null" : typeof v === "number" ? String(v) : typeof v === "boolean" ? String(v) : "'" + String(v).split("'").join("''") + "'");
  const pc = ["id", "name", "level", "words", "cards", "gems", "sort"];
  const cc = ["id", "place", "n", "words"];
  const places = placeRows("6a1");
  const cards = postcardRows("6a1");
  const bc = ["level", "length", "hours", "worth"];
  return [
    "-- (the numbers model's rows for update 63: node tools/farm-economy.mjs --sql63; don't edit by hand)",
    "insert into farm_places (" + pc.join(", ") + ") values\n" + places.map((r) => "  (" + pc.map((c) => q(r[c])).join(", ") + ")").join(",\n") + "\non conflict (id) do update set " + pc.filter((c) => c !== "id").map((c) => c + " = excluded." + c).join(", ") + ";",
    "insert into farm_postcards (" + cc.join(", ") + ") values\n" + cards.map((r) => "  (" + cc.map((c) => q(r[c])).join(", ") + ")").join(",\n") + "\non conflict (id) do update set " + cc.filter((c) => c !== "id").map((c) => c + " = excluded." + c).join(", ") + ";",
    "insert into farm_trip_bags (" + bc.join(", ") + ") values\n" + tripBagRows().map((r) => "  (" + bc.map((c) => q(r[c])).join(", ") + ")").join(",\n") + "\non conflict (level, length) do update set hours = excluded.hours, worth = excluded.worth;",
    "-- (end of the numbers model's rows for update 63)",
  ].join("\n");
}
// (update 64's literal rows (stage 6a2): the other six places and their postcards: rows added, none changed)
export function rowsSql64() {
  const q = (v) => (v === null || v === undefined ? "null" : typeof v === "number" ? String(v) : typeof v === "boolean" ? String(v) : "'" + String(v).split("'").join("''") + "'");
  const pc = ["id", "name", "level", "words", "cards", "gems", "sort"];
  const cc = ["id", "place", "n", "words"];
  return [
    "-- (the numbers model's rows for update 64: node tools/farm-economy.mjs --sql64; don't edit by hand)",
    "insert into farm_places (" + pc.join(", ") + ") values\n" + placeRows("6a2").map((r) => "  (" + pc.map((c) => q(r[c])).join(", ") + ")").join(",\n") + "\non conflict (id) do update set " + pc.filter((c) => c !== "id").map((c) => c + " = excluded." + c).join(", ") + ";",
    "insert into farm_postcards (" + cc.join(", ") + ") values\n" + postcardRows("6a2").map((r) => "  (" + cc.map((c) => q(r[c])).join(", ") + ")").join(",\n") + "\non conflict (id) do update set " + cc.filter((c) => c !== "id").map((c) => c + " = excluded." + c).join(", ") + ";",
    "-- (end of the numbers model's rows for update 64)",
  ].join("\n");
}
// (update 65's literal rows (stage 6b1): the souvenirs (each place's three keepsakes and its thing))
export function rowsSql65() {
  const q = (v) => (v === null || v === undefined ? "null" : typeof v === "number" ? String(v) : typeof v === "boolean" ? String(v) : "'" + String(v).split("'").join("''") + "'");
  const cols = ["id", "place", "kind", "item", "name", "one", "line", "sort"];
  return [
    "-- (the numbers model's rows for update 65: node tools/farm-economy.mjs --sql65; don't edit by hand)",
    "insert into farm_souvenirs (" + cols.join(", ") + ") values\n" + SOUVENIRS.map((r) => "  (" + cols.map((c) => q(r[c])).join(", ") + ")").join(",\n") + "\non conflict (id) do update set " + cols.filter((c) => c !== "id").map((c) => c + " = excluded." + c).join(", ") + ";",
    "-- (end of the numbers model's rows for update 65)",
  ].join("\n");
}
// (update 66's literal rows (stage 6b2): the travel crops, their price by level, each place's crop, the twelfth collection)
export const TRAVEL_PARTS = ["6b2"]; // (on the server: update 66)
// (update 68's literal rows (stage 6t): travel berries' row)
export function rowsSql68() {
  const q = (v) => (v === null || v === undefined ? "null" : typeof v === "number" ? String(v) : typeof v === "boolean" ? String(v) : "'" + String(v).split("'").join("''") + "'");
  const cols = ["id", "name", "kind", "level", "rhythm", "label", "grow", "regrow", "harvests", "fruit", "sell", "seed", "xp", "stage", "for_sale", "sort", "special", "one"];
  return [
    "-- (the numbers model's rows for update 68: node tools/farm-economy.mjs --sql68; don't edit by hand)",
    "insert into farm_crops (" + cols.join(", ") + ") values\n" + berryRows().map((r) => "  (" + cols.map((c) => q(r[c])).join(", ") + ")").join(",\n") + "\non conflict (id) do update set " + cols.filter((c) => c !== "id").map((c) => c + " = excluded." + c).join(", ") + ";",
    "-- (end of the numbers model's rows for update 68)",
  ].join("\n");
}
export function rowsSql66() {
  const q = (v) => (v === null || v === undefined ? "null" : typeof v === "number" ? String(v) : typeof v === "boolean" ? String(v) : "'" + String(v).split("'").join("''") + "'");
  const cols = ["id", "name", "kind", "level", "rhythm", "label", "grow", "regrow", "harvests", "fruit", "sell", "seed", "xp", "stage", "for_sale", "sort", "special", "one"];
  const ccols = ["n", "name", "needs", "gems", "bags", "beans"];
  return [
    "-- (the numbers model's rows for update 66: node tools/farm-economy.mjs --sql66; don't edit by hand)",
    "insert into farm_crops (" + cols.join(", ") + ") values\n" + travelRows().map((r) => "  (" + cols.map((c) => q(r[c])).join(", ") + ")").join(",\n") + "\non conflict (id) do update set " + cols.filter((c) => c !== "id").map((c) => c + " = excluded." + c).join(", ") + ";",
    "insert into farm_travel_prices (level, sell) values\n" + travelPriceRows(TRAVEL_STAGE).map((r) => "  (" + r.level + ", " + r.sell + ")").join(",\n") + "\non conflict (level) do update set sell = excluded.sell;",
    TRAVEL.map((c) => "update farm_places set crop = " + q(c.id) + " where id = " + q(c.place) + ";").join("\n"),
    "insert into farm_collections (" + ccols.join(", ") + ") values\n" + collectionRows().slice(COLLECTIONS_62, COLLECTIONS_66).map((r) => "  (" + ccols.map((c) => q(r[c])).join(", ") + ")").join(",\n") + "\non conflict (n) do update set " + ccols.filter((c) => c !== "n").map((c) => c + " = excluded." + c).join(", ") + ";",
    "-- (end of the numbers model's rows for update 66)",
  ].join("\n");
}
// (update 76's literal rows (stage 7c1): the events' calendar, steps, stall and prices; the two event crops; the event's
// field decoration)
export function eventCropRows(list = EVENT_CROPS) {
  return list.map((c) => { const p = eventPrice(c, 5); return Object.assign({ id: c.id, name: c.name, kind: KIND(c.id), level: 5, rhythm: c.rhythm, label: c.label, grow: c.grow * 60, regrow: 0, harvests: 1, fruit: c.fruit, sell: p.sell, seed: p.seed, xp: c.xp, stage: "7", for_sale: false, sort: 700 + c.sort, special: "event", event: c.kind, lanterns: c.lanterns }, c.premium ? { premium: true } : {}); });
}
export function rowsSql76() {
  const q = (v) => (v === null || v === undefined ? "null" : typeof v === "number" || typeof v === "boolean" ? String(v) : "'" + String(v).split("'").join("''") + "'");
  const ins = (table, cols, rows, key) => "insert into " + table + " (" + cols.join(", ") + ") values\n" + rows.map((r) => "  (" + cols.map((c) => q(r[c])).join(", ") + ")").join(",\n") + "\non conflict (" + key.join(", ") + ") do update set " + cols.filter((c) => !key.includes(c)).map((c) => c + " = excluded." + c).join(", ") + ";";
  const ev = EVENTS.slice(0, EVENTS_76).map((e) => ({ id: e.id, kind: e.kind, name: e.name, year: e.year, first_day: e.first, last_day: e.last, level: e.level, sort: e.sort }));
  return [
    "-- (the numbers model's rows for update 76: node tools/farm-economy.mjs --sql76; don't edit by hand)",
    ins("farm_events", ["id", "kind", "name", "year", "first_day", "last_day", "level", "sort"], ev, ["id"]),
    ins("farm_event_steps", ["kind", "step", "lanterns", "what", "n", "item"], EVENT_STEPS.filter((x) => x.kind === "lunar"), ["kind", "step"]),
    ins("farm_event_wares", ["kind", "ware", "name", "lanterns", "what", "n", "item", "once", "sort"], EVENT_WARES.filter((w) => w.what !== "zodiac" && w.kind === "lunar"), ["kind", "ware"]),
    ins("farm_crops", ["id", "name", "kind", "level", "rhythm", "label", "grow", "regrow", "harvests", "fruit", "sell", "seed", "xp", "stage", "for_sale", "sort", "special", "event", "lanterns"], eventCropRows(EVENT_CROPS.slice(0, EVENT_CROPS_76)), ["id"]),
    ins("farm_event_prices", ["crop", "level", "sell", "seed"], eventPriceRows(EVENT_CROPS.slice(0, EVENT_CROPS_76), 6), ["crop", "level"]),
    ins("farm_field_deco_kinds", ["id", "spot", "style", "name", "level", "price", "sort", "event"], EVENT_DECOS.slice(0, EVENT_DECOS_76), ["id"]),
    "-- (end of the numbers model's rows for update 76)",
  ].join("\n");
}
// (update 78's rows (stage 7c2a): the premium side's steps, its coats, its two plants and their prices, the moon gate)
export function rowsSql78() {
  const q = (v) => (v === null || v === undefined ? "null" : typeof v === "number" || typeof v === "boolean" ? String(v) : "'" + String(v).split("'").join("''") + "'");
  const ins = (table, cols, rows, key) => "insert into " + table + " (" + cols.join(", ") + ") values\n" + rows.map((r) => "  (" + cols.map((c) => q(r[c])).join(", ") + ")").join(",\n") + "\non conflict (" + key.join(", ") + ") do update set " + cols.filter((c) => !key.includes(c)).map((c) => c + " = excluded." + c).join(", ") + ";";
  const premium = EVENT_CROPS.filter((x) => x.kind === "lunar").slice(EVENT_CROPS_76); // (Lunar New Year's: Mid-Autumn's its own update)
  return [
    "-- (the numbers model's rows for update 78: node tools/farm-economy.mjs --sql78; don't edit by hand)",
    ins("farm_event_premium_steps", ["kind", "step", "what", "item", "sort"], EVENT_PREMIUM_STEPS.filter((x) => x.kind === "lunar").slice(0, EVENT_PREMIUM_STEPS_78), ["kind", "step", "item"]),
    ins("farm_coats", ["id", "animal", "name", "words"], COATS.filter((c) => c.id === "new_year_coat"), ["id"]),
    ins("farm_crops", ["id", "name", "kind", "level", "rhythm", "label", "grow", "regrow", "harvests", "fruit", "sell", "seed", "xp", "stage", "for_sale", "sort", "special", "event", "lanterns", "premium"], eventCropRows(premium).map((r) => (r.id === "fruit.dragon_fruit" ? Object.assign({}, r, { name: "Dragon fruit tree" }) : r)), ["id"]), // (78's own name: update 84 renames it)
    ins("farm_event_prices", ["crop", "level", "sell", "seed"], eventPriceRows(premium, 6), ["crop", "level"]),
    ins("farm_field_deco_kinds", ["id", "spot", "style", "name", "level", "price", "sort", "event"], EVENT_DECOS.filter((x) => x.event === "lunar").slice(EVENT_DECOS_76), ["id"]),
    "-- (end of the numbers model's rows for update 78)",
  ].join("\n");
}
// (update 80's rows (stage 7d): grade 6's nine crops, its two collections, the event crops' prices for levels 71 to 100
// (by the grades now on sale: 7c's at least 0.9 × your best crop of the same rhythm))
export function rowsSql80() {
  const q = (v) => (v === null || v === undefined ? "null" : typeof v === "number" ? String(v) : typeof v === "boolean" ? String(v) : "'" + String(v).split("'").join("''") + "'");
  const cols = ["id", "name", "kind", "level", "rhythm", "label", "grow", "regrow", "harvests", "fruit", "sell", "seed", "xp", "stage", "for_sale", "sort"];
  const ccols = ["n", "name", "needs", "gems", "bags", "beans"];
  const rows = cropRows(8).filter((c) => c.stage === "7d");
  const prices = eventPriceRows(EVENT_CROPS.filter((x) => x.kind === "lunar"), 7).filter((r) => r.level >= 71);
  return [
    "-- (the numbers model's rows for update 80: node tools/farm-economy.mjs --sql80; don't edit by hand)",
    "insert into farm_crops (" + cols.join(", ") + ") values\n" + rows.map((r) => "  (" + cols.map((c) => q(r[c])).join(", ") + ")").join(",\n") + "\non conflict (id) do update set " + cols.filter((c) => c !== "id").map((c) => c + " = excluded." + c).join(", ") + ";",
    "insert into farm_collections (" + ccols.join(", ") + ") values\n" + collectionRows().slice(COLLECTIONS_72, COLLECTIONS_80).map((r) => "  (" + ccols.map((c) => q(r[c])).join(", ") + ")").join(",\n") + "\non conflict (n) do update set " + ccols.filter((c) => c !== "n").map((c) => c + " = excluded." + c).join(", ") + ";",
    "insert into farm_event_prices (crop, level, sell, seed) values\n" + prices.map((r) => "  (" + [r.crop, r.level, r.sell, r.seed].map(q).join(", ") + ")").join(",\n") + "\non conflict (crop, level) do update set sell = excluded.sell, seed = excluded.seed;",
    "-- (end of the numbers model's rows for update 80)",
  ].join("\n");
}
// (update 81's rows (stage 7e): grade 7's ten crops, its two collections, the event crops' prices for levels 86 to 100
// by the grades now on sale)
export function rowsSql81() {
  const q = (v) => (v === null || v === undefined ? "null" : typeof v === "number" ? String(v) : typeof v === "boolean" ? String(v) : "'" + String(v).split("'").join("''") + "'");
  const cols = ["id", "name", "kind", "level", "rhythm", "label", "grow", "regrow", "harvests", "fruit", "sell", "seed", "xp", "stage", "for_sale", "sort"];
  const ccols = ["n", "name", "needs", "gems", "bags", "beans"];
  const rows = cropRows(8).filter((c) => c.stage === "7e");
  const prices = eventPriceRows(EVENT_CROPS.filter((x) => x.kind === "lunar"), 8).filter((r) => r.level >= 86);
  return [
    "-- (the numbers model's rows for update 81: node tools/farm-economy.mjs --sql81; don't edit by hand)",
    "insert into farm_crops (" + cols.join(", ") + ") values\n" + rows.map((r) => "  (" + cols.map((c) => q(r[c])).join(", ") + ")").join(",\n") + "\non conflict (id) do update set " + cols.filter((c) => c !== "id").map((c) => c + " = excluded." + c).join(", ") + ";",
    "insert into farm_collections (" + ccols.join(", ") + ") values\n" + collectionRows().slice(COLLECTIONS_80, COLLECTIONS_81).map((r) => "  (" + ccols.map((c) => q(r[c])).join(", ") + ")").join(",\n") + "\non conflict (n) do update set " + ccols.filter((c) => c !== "n").map((c) => c + " = excluded." + c).join(", ") + ";",
    "insert into farm_event_prices (crop, level, sell, seed) values\n" + prices.map((r) => "  (" + [r.crop, r.level, r.sell, r.seed].map(q).join(", ") + ")").join(",\n") + "\non conflict (crop, level) do update set sell = excluded.sell, seed = excluded.seed;",
    "-- (end of the numbers model's rows for update 81)",
  ].join("\n");
}
// (update 87's rows (stage 7g3): Mid-Autumn's premium side: its two plants and their prices, its six rows, the moonlight
// coat, the paper moons, the jade rabbit caps)
export function rowsSql87() {
  const q = (v) => (v === null || v === undefined ? "null" : typeof v === "number" || typeof v === "boolean" ? String(v) : "'" + String(v).split("'").join("''") + "'");
  const ins = (table, cols, rows, key) => "insert into " + table + " (" + cols.join(", ") + ") values\n" + rows.map((r) => "  (" + cols.map((c) => q(r[c])).join(", ") + ")").join(",\n") + "\non conflict (" + key.join(", ") + ") do update set " + cols.filter((c) => !key.includes(c)).map((c) => c + " = excluded." + c).join(", ") + ";";
  const premium = EVENT_CROPS.filter((c) => c.kind === "midautumn" && c.premium);
  return [
    "-- (the numbers model's rows for update 87: node tools/farm-economy.mjs --sql87; don't edit by hand)",
    ins("farm_crops", ["id", "name", "kind", "level", "rhythm", "label", "grow", "regrow", "harvests", "fruit", "sell", "seed", "xp", "stage", "for_sale", "sort", "special", "event", "lanterns", "premium"], eventCropRows(premium), ["id"]),
    ins("farm_event_prices", ["crop", "level", "sell", "seed"], eventPriceRows(premium, ON_SALE), ["crop", "level"]),
    ins("farm_coats", ["id", "animal", "name", "words"], COATS.filter((c) => c.id === "moonlight_coat"), ["id"]),
    ins("farm_decoration_kinds", ["id", "name", "one", "level", "acorns", "good", "goods", "sort", "event"], EVENT_PADDOCK_DECOS.filter((x) => x.event === "midautumn"), ["id"]),
    ins("farm_field_deco_kinds", ["id", "spot", "style", "name", "level", "price", "sort", "event"], EVENT_DECOS.filter((x) => x.id === "caps_rabbit"), ["id"]),
    ins("farm_event_premium_steps", ["kind", "step", "what", "item", "sort"], EVENT_PREMIUM_STEPS.filter((x) => x.kind === "midautumn"), ["kind", "step", "item"]),
    "-- (end of the numbers model's rows for update 87)",
  ].join("\n");
}
// (update 86's rows (stage 7g2): Mid-Autumn: its kind, calendar (each year's rabbit colour and lantern), crops and their
// prices, steps, stall, its border)
export function rowsSql86() {
  const q = (v) => (v === null || v === undefined ? "null" : typeof v === "number" || typeof v === "boolean" ? String(v) : "'" + String(v).split("'").join("''") + "'");
  const ins = (table, cols, rows, key) => "insert into " + table + " (" + cols.join(", ") + ") values\n" + rows.map((r) => "  (" + cols.map((c) => q(r[c])).join(", ") + ")").join(",\n") + "\non conflict (" + key.join(", ") + ") do update set " + cols.filter((c) => !key.includes(c)).map((c) => c + " = excluded." + c).join(", ") + ";";
  const M = (x) => x.kind === "midautumn";
  const kcols = ["kind", "money", "token_one", "token_many", "gold_crop", "premium_rows", "premium_gems", "sort"];
  const ev = EVENTS.filter(M).map((e) => ({ id: e.id, kind: e.kind, name: e.name, year: e.year, first_day: e.first, last_day: e.last, level: e.level, sort: e.sort }));
  const crops = EVENT_CROPS.filter((c) => M(c) && !c.premium); // (its premium twins: 87's)
  return [
    "-- (the numbers model's rows for update 86: node tools/farm-economy.mjs --sql86; don't edit by hand)",
    ins("farm_event_kinds", kcols, EVENT_KINDS.filter(M), ["kind"]),
    ins("farm_events", ["id", "kind", "name", "year", "first_day", "last_day", "level", "sort"], ev, ["id"]),
    ins("farm_crops", ["id", "name", "kind", "level", "rhythm", "label", "grow", "regrow", "harvests", "fruit", "sell", "seed", "xp", "stage", "for_sale", "sort", "special", "event", "lanterns"], eventCropRows(crops), ["id"]),
    ins("farm_event_prices", ["crop", "level", "sell", "seed"], eventPriceRows(crops, ON_SALE), ["crop", "level"]),
    ins("farm_event_steps", ["kind", "step", "lanterns", "what", "n", "item"], EVENT_STEPS.filter(M), ["kind", "step"]),
    ins("farm_event_wares", ["kind", "ware", "name", "lanterns", "what", "n", "item", "once", "sort"], EVENT_WARES.filter(M), ["kind", "ware"]),
    ins("farm_field_deco_kinds", ["id", "spot", "style", "name", "level", "price", "sort", "event"], EVENT_DECOS.filter((x) => x.event === "midautumn" && x.id !== "caps_rabbit"), ["id"]),
    "-- (end of the numbers model's rows for update 86)",
  ].join("\n");
}
// (update 85's rows (stage 7g1): each kind of event's token, its gold's crop, its premium side)
export function rowsSql85() {
  const q = (v) => (typeof v === "number" ? String(v) : "'" + String(v).split("'").join("''") + "'");
  const cols = ["kind", "money", "token_one", "token_many", "gold_crop", "premium_rows", "premium_gems", "sort"];
  return [
    "-- (the numbers model's rows for update 85: node tools/farm-economy.mjs --sql85; don't edit by hand)",
    "insert into farm_event_kinds (" + cols.join(", ") + ") values\n" + EVENT_KINDS.filter((x) => x.kind === "lunar").map((k) => "  (" + cols.map((c) => q(k[c])).join(", ") + ")").join(",\n") + "\non conflict (kind) do update set " + cols.slice(1).map((c) => c + " = excluded." + c).join(", ") + ";",
    "-- (end of the numbers model's rows for update 85)",
  ].join("\n");
}
// (update 84's rows (the product owner, 29 December 2026): the dragon fruit tree is the Lunar dragon fruit tree)
export function rowsSql84() {
  const c = EVENT_CROPS.find((x) => x.id === "fruit.dragon_fruit");
  return ["-- (the numbers model's rows for update 84: node tools/farm-economy.mjs --sql84; don't edit by hand)", "update farm_crops set name = '" + c.name.split("'").join("''") + "' where id = '" + c.id + "';", "-- (end of the numbers model's rows for update 84)"].join("\n");
}
// (update 83's rows (stage 7f): each Lunar New Year row's animal and lantern; the stall's earlier lanterns)
export function rowsSql83() {
  const q = (v) => (v === null || v === undefined ? "null" : typeof v === "number" || typeof v === "boolean" ? String(v) : "'" + String(v).split("'").join("''") + "'");
  const w = EVENT_WARES.find((x) => x.what === "zodiac" && x.kind === "lunar");
  const wcols = ["kind", "ware", "name", "lanterns", "what", "n", "item", "once", "sort"];
  return [
    "-- (the numbers model's rows for update 83: node tools/farm-economy.mjs --sql83; don't edit by hand)",
    EVENTS.filter((e) => e.animal).map((e) => "update farm_events set animal = " + q(e.animal) + ", thing = " + q(e.thing) + " where id = " + q(e.id) + ";").join("\n"),
    "insert into farm_event_wares (" + wcols.join(", ") + ") values\n  (" + wcols.map((c) => q(w[c])).join(", ") + ")\non conflict (kind, ware) do update set " + wcols.filter((c) => c !== "kind" && c !== "ware").map((c) => c + " = excluded." + c).join(", ") + ";",
    "-- (end of the numbers model's rows for update 83)",
  ].join("\n");
}
// (update 82's rows (the full review): Lunar New Year's calendar from 2029 to 2036)
export function rowsSql82() {
  const q = (v) => (typeof v === "number" ? String(v) : "'" + String(v).split("'").join("''") + "'");
  const cols = ["id", "kind", "name", "year", "first_day", "last_day", "level", "sort"];
  const ev = EVENTS.filter((x) => x.kind === "lunar").slice(EVENTS_76).map((e) => ({ id: e.id, kind: e.kind, name: e.name, year: e.year, first_day: e.first, last_day: e.last, level: e.level, sort: e.sort }));
  return [
    "-- (the numbers model's rows for update 82: node tools/farm-economy.mjs --sql82; don't edit by hand)",
    "insert into farm_events (" + cols.join(", ") + ") values\n" + ev.map((r) => "  (" + cols.map((c) => q(r[c])).join(", ") + ")").join(",\n") + "\non conflict (id) do update set " + cols.filter((c) => c !== "id").map((c) => c + " = excluded." + c).join(", ") + ";",
    "-- (end of the numbers model's rows for update 82)",
  ].join("\n");
}
// (update 79's rows (stage 7c2b): the paddock's lanterns and the premium side's last row)
export function rowsSql79() {
  const q = (v) => (v === null || v === undefined ? "null" : typeof v === "number" || typeof v === "boolean" ? String(v) : "'" + String(v).split("'").join("''") + "'");
  const ins = (table, cols, rows, key) => "insert into " + table + " (" + cols.join(", ") + ") values\n" + rows.map((r) => "  (" + cols.map((c) => q(r[c])).join(", ") + ")").join(",\n") + "\non conflict (" + key.join(", ") + ") do update set " + cols.filter((c) => !key.includes(c)).map((c) => c + " = excluded." + c).join(", ") + ";";
  return [
    "-- (the numbers model's rows for update 79: node tools/farm-economy.mjs --sql79; don't edit by hand)",
    ins("farm_decoration_kinds", ["id", "name", "one", "level", "acorns", "good", "goods", "sort", "event"], EVENT_PADDOCK_DECOS.filter((x) => x.event === "lunar"), ["id"]),
    ins("farm_event_premium_steps", ["kind", "step", "what", "item", "sort"], EVENT_PREMIUM_STEPS.filter((x) => x.kind === "lunar").slice(EVENT_PREMIUM_STEPS_78), ["kind", "step", "item"]),
    "-- (end of the numbers model's rows for update 79)",
  ].join("\n");
}
// (update 75's literal rows (stage 7b2): the other eight styles, rows added, none changed)
export function rowsSql75() {
  const q = (v) => (v === null || v === undefined ? "null" : typeof v === "number" ? String(v) : "'" + String(v).split("'").join("''") + "'");
  const cols = ["id", "spot", "style", "name", "level", "price", "sort"];
  return [
    "-- (the numbers model's rows for update 75: node tools/farm-economy.mjs --sql75; don't edit by hand)",
    "insert into farm_field_deco_kinds (" + cols.join(", ") + ") values\n" + fieldDecoRows(FIELD_DECOS_75).slice(FIELD_DECOS_74).map((r) => "  (" + cols.map((c) => q(r[c])).join(", ") + ")").join(",\n") + "\non conflict (id) do update set " + cols.filter((c) => c !== "id").map((c) => c + " = excluded." + c).join(", ") + ";",
    "-- (end of the numbers model's rows for update 75)",
  ].join("\n");
}
// (update 74's literal rows (stage 7b1): the field's decorations, each spot's first style)
export function rowsSql74() {
  const q = (v) => (v === null || v === undefined ? "null" : typeof v === "number" ? String(v) : "'" + String(v).split("'").join("''") + "'");
  const cols = ["id", "spot", "style", "name", "level", "price", "sort"];
  return [
    "-- (the numbers model's rows for update 74: node tools/farm-economy.mjs --sql74; don't edit by hand)",
    "insert into farm_field_deco_kinds (" + cols.join(", ") + ") values\n" + fieldDecoRows(FIELD_DECOS_74).map((r) => "  (" + cols.map((c) => q(r[c])).join(", ") + ")").join(",\n") + "\non conflict (id) do update set " + cols.filter((c) => c !== "id").map((c) => c + " = excluded." + c).join(", ") + ";",
    "-- (end of the numbers model's rows for update 74)",
  ].join("\n");
}
// (update 73's literal rows (stage 7a): the achievements, the stars' gems and the trophies: new rows, none changed)
export function rowsSql73() {
  const q = (v) => (v === null || v === undefined ? "null" : typeof v === "number" ? String(v) : "'" + String(v).split("'").join("''") + "'");
  const cols = ["n", "grp", "name", "what", "t1", "t2", "t3", "opens", "words", "sort"];
  return [
    "-- (the numbers model's rows for update 73: node tools/farm-economy.mjs --sql73; don't edit by hand)",
    "insert into farm_achievements (" + cols.join(", ") + ") values\n" + achRows().map((r) => "  (" + cols.map((c) => q(r[c])).join(", ") + ")").join(",\n") + "\non conflict (n) do update set " + cols.filter((c) => c !== "n").map((c) => c + " = excluded." + c).join(", ") + ";",
    "create or replace function farm_ach_gems(star integer) returns integer language sql immutable as $$ select (array[" + ACH_GEMS.join(", ") + "])[star] $$;",
    "create or replace function farm_ach_trophies() returns table (item text, stars integer) language sql immutable as $$ values " + TROPHIES.map((t) => "(" + q(t.item) + "::text, " + t.stars + ")").join(", ") + " $$;",
    "-- (end of the numbers model's rows for update 73)",
  ].join("\n");
}
// (update 72's literal rows (stage 6d): grade 5's crops and their two collections: rows added, none changed)
export function rowsSql72() {
  const q = (v) => (v === null || v === undefined ? "null" : typeof v === "number" ? String(v) : typeof v === "boolean" ? String(v) : "'" + String(v).split("'").join("''") + "'");
  const cols = ["id", "name", "kind", "level", "rhythm", "label", "grow", "regrow", "harvests", "fruit", "sell", "seed", "xp", "stage", "for_sale", "sort"];
  const ccols = ["n", "name", "needs", "gems", "bags", "beans"];
  const rows = cropRows(6).filter((c) => c.stage === "6");
  return [
    "-- (the numbers model's rows for update 72: node tools/farm-economy.mjs --sql72; don't edit by hand)",
    "insert into farm_crops (" + cols.join(", ") + ") values\n" + rows.map((r) => "  (" + cols.map((c) => q(r[c])).join(", ") + ")").join(",\n") + "\non conflict (id) do update set " + cols.filter((c) => c !== "id").map((c) => c + " = excluded." + c).join(", ") + ";",
    "insert into farm_collections (" + ccols.join(", ") + ") values\n" + collectionRows().slice(COLLECTIONS_66, COLLECTIONS_72).map((r) => "  (" + ccols.map((c) => q(r[c])).join(", ") + ")").join(",\n") + "\non conflict (n) do update set " + ccols.filter((c) => c !== "n").map((c) => c + " = excluded." + c).join(", ") + ";",
    "-- (end of the numbers model's rows for update 72)",
  ].join("\n");
}
// (update 62's literal rows (stage 5d): grade 4's crops and their two collections: rows added, none changed)
export function rowsSql62() {
  const q = (v) => (v === null || v === undefined ? "null" : typeof v === "number" ? String(v) : typeof v === "boolean" ? String(v) : "'" + String(v).split("'").join("''") + "'");
  const cols = ["id", "name", "kind", "level", "rhythm", "label", "grow", "regrow", "harvests", "fruit", "sell", "seed", "xp", "stage", "for_sale", "sort"];
  const rows = cropRows(5).filter((c) => c.stage === "5");
  const ccols = ["n", "name", "needs", "gems", "bags", "beans"];
  return [
    "-- (the numbers model's rows for update 62: node tools/farm-economy.mjs --sql62; don't edit by hand)",
    "insert into farm_crops (" + cols.join(", ") + ") values\n" + rows.map((r) => "  (" + cols.map((c) => q(r[c])).join(", ") + ")").join(",\n") + "\non conflict (id) do update set " + cols.filter((c) => c !== "id").map((c) => c + " = excluded." + c).join(", ") + ";",
    "insert into farm_collections (" + ccols.join(", ") + ") values\n" + collectionRows().slice(COLLECTIONS_45, COLLECTIONS_62).map((r) => "  (" + ccols.map((c) => q(r[c])).join(", ") + ")").join(",\n") + "\non conflict (n) do update set " + ccols.filter((c) => c !== "n").map((c) => c + " = excluded." + c).join(", ") + ";",
    "-- (end of the numbers model's rows for update 62)",
  ].join("\n");
}
export function rowsSql61() {
  return ["-- (the numbers model's rows for update 61: node tools/farm-economy.mjs --sql61; don't edit by hand)", ...ANIMALS.map((a) => "update farm_animal_kinds set xp = " + a.xp + " where kind = '" + a.kind + "';"), "-- (end of the numbers model's rows for update 61)"].join("\n");
}
// (update 60's literal rows (stage P): the guard berry's crop)
export function rowsSql60() {
  const q = (v) => (v === null || v === undefined ? "null" : typeof v === "number" ? String(v) : typeof v === "boolean" ? String(v) : "'" + String(v).split("'").join("''") + "'");
  const cols = ["id", "name", "kind", "level", "rhythm", "label", "grow", "regrow", "harvests", "fruit", "sell", "seed", "xp", "stage", "for_sale", "sort", "special", "beans", "base", "size", "one", "power", "power_n", "challenge", "target"];
  const g = cropRows(4).filter((c) => c.id === GUARD_BERRY.id);
  return [
    "-- (the numbers model's rows for update 60: node tools/farm-economy.mjs --sql60; don't edit by hand)",
    "insert into farm_crops (" + cols.join(", ") + ") values\n" + g.map((r) => "  (" + cols.map((c) => q(r[c])).join(", ") + ")").join(",\n") + "\non conflict (id) do update set " + cols.filter((c) => c !== "id").map((c) => c + " = excluded." + c).join(", ") + ";",
    "-- (end of the numbers model's rows for update 60)",
  ].join("\n");
}
export function rowsSql58() {
  return [
    "-- (the numbers model's rows for update 58: node tools/farm-economy.mjs --sql58; don't edit by hand)",
    "update farm_levels set trick_back = v.trick_back from (values\n" + levelRows().map((l) => "  (" + l.level + ", " + trickSenderGold(l.trick) + ")").join(",\n") + "\n) v (level, trick_back) where farm_levels.level = v.level;",
    "-- (end of the numbers model's rows for update 58)",
  ].join("\n");
}
export function rowsSql56() {
  const q = (v) => (v === null || v === undefined ? "null" : typeof v === "number" ? String(v) : "'" + String(v).split("'").join("''") + "'");
  const cols = ["id", "item", "kind", "name", "one", "level", "acorns", "good", "goods", "sort"];
  return [
    "-- (the numbers model's rows for update 56: node tools/farm-economy.mjs --sql56; don't edit by hand)",
    "insert into farm_ware_kinds (" + cols.join(", ") + ") values\n" + LOOKS.map((r) => "  (" + cols.map((c) => q(r[c])).join(", ") + ")").join(",\n") + "\non conflict (id) do update set " + cols.filter((c) => c !== "id").map((c) => c + " = excluded." + c).join(", ") + ";",
    "-- (end of the numbers model's rows for update 56)",
  ].join("\n");
}
// (update 55's literal rows (stage 5b3a): the merchant's wares)
export function rowsSql55() {
  const q = (v) => (v === null || v === undefined ? "null" : typeof v === "number" ? String(v) : "'" + String(v).split("'").join("''") + "'");
  const cols = ["id", "item", "kind", "name", "one", "level", "acorns", "good", "goods", "sort"];
  return [
    "-- (the numbers model's rows for update 55: node tools/farm-economy.mjs --sql55; don't edit by hand)",
    "insert into farm_ware_kinds (" + cols.join(", ") + ") values\n" + THINGS.map((r) => "  (" + cols.map((c) => q(r[c])).join(", ") + ")").join(",\n") + "\non conflict (id) do update set " + cols.filter((c) => c !== "id").map((c) => c + " = excluded." + c).join(", ") + ";",
    "-- (end of the numbers model's rows for update 55)",
  ].join("\n");
}
// (update 52's literal rows (stage 5b2): the paddock's decorations)
export function rowsSql52() {
  const q = (v) => (v === null || v === undefined ? "null" : typeof v === "number" ? String(v) : "'" + String(v).split("'").join("''") + "'");
  const cols = ["id", "name", "one", "level", "acorns", "good", "goods", "sort"];
  return [
    "-- (the numbers model's rows for update 52: node tools/farm-economy.mjs --sql52; don't edit by hand)",
    "insert into farm_decoration_kinds (" + cols.join(", ") + ") values\n" + DECORATIONS.map((r) => "  (" + cols.map((c) => q(r[c])).join(", ") + ")").join(",\n") + "\non conflict (id) do update set " + cols.filter((c) => c !== "id").map((c) => c + " = excluded." + c).join(", ") + ";",
    "-- (end of the numbers model's rows for update 52)",
  ].join("\n");
}
// (update 51's literal rows (stage 5b1): long grass; each kind's acorns a giant)
export function rowsSql51() {
  const q = (v) => (v === null || v === undefined ? "null" : typeof v === "number" ? String(v) : typeof v === "boolean" ? String(v) : "'" + String(v).split("'").join("''") + "'");
  const cols = ["id", "name", "kind", "level", "rhythm", "label", "grow", "regrow", "harvests", "fruit", "sell", "seed", "xp", "stage", "for_sale", "sort", "special", "beans", "base", "size", "one", "power", "power_n", "challenge", "target"];
  const long = cropRows(4).filter((c) => c.id === "veg.long_grass");
  return [
    "-- (the numbers model's rows for update 51: node tools/farm-economy.mjs --sql51; don't edit by hand)",
    "insert into farm_crops (" + cols.join(", ") + ") values\n" + long.map((r) => "  (" + cols.map((c) => q(r[c])).join(", ") + ")").join(",\n") + "\non conflict (id) do update set " + cols.filter((c) => c !== "id").map((c) => c + " = excluded." + c).join(", ") + ";",
    ...ANIMALS_50.map((a) => "update farm_animal_kinds set acorns = " + ACORNS_51[a.kind] + " where kind = " + q(a.kind) + ";"),
    "-- (end of the numbers model's rows for update 51)",
  ].join("\n");
}
// (update 50's literal rows (stage 5a2): the four more kinds (sheep, cow, pig, alpaca); 49's two unchanged)
export function rowsSql50() {
  const q = (v) => (v === null || v === undefined ? "null" : typeof v === "number" ? String(v) : "'" + String(v).split("'").join("''") + "'");
  const kcols = ["kind", "name", "good", "good_name", "level", "price", "eats", "every", "sell", "sort"];
  return [
    "-- (the numbers model's rows for update 50: node tools/farm-economy.mjs --sql50; don't edit by hand)",
    "insert into farm_animal_kinds (" + kcols.join(", ") + ") values\n" + animalRows(ANIMALS_5A2, ANIMALS_50, ACORNS_51).slice(ANIMALS_5A1).map((r) => "  (" + kcols.map((c) => q(r[c])).join(", ") + ")").join(",\n") + "\non conflict (kind) do update set " + kcols.filter((c) => c !== "kind").map((c) => c + " = excluded." + c).join(", ") + ";",
    "-- (end of the numbers model's rows for update 50)",
  ].join("\n");
}
// (update 42's literal rows (stage 4a): the soils and the luck)
export function rowsSql42() {
  const q = (v) => (v === null || v === undefined ? "null" : typeof v === "number" ? String(v) : "'" + String(v).split("'").join("''") + "'");
  const table = (name, cols, rows, key) =>
    "insert into " + name + " (" + cols.join(", ") + ") values\n" + rows.map((r) => "  (" + cols.map((c) => q(r[c])).join(", ") + ")").join(",\n") + "\non conflict (" + key + ") do update set " + cols.filter((c) => c !== key).map((c) => c + " = excluded." + c).join(", ") + ";";
  return [
    "-- (the numbers model's rows for update 42: node tools/farm-economy.mjs --sql42; don't edit by hand)",
    table("farm_tiers", ["tier", "name", "level", "crop", "time", "xp", "luck", "beans", "price"], tierRows(), "tier"),
    table("farm_mutations", ["kind", "name", "words", "chance", "price", "qty", "sort"], mutationRows(), "kind"),
    "-- (end of the numbers model's rows for update 42)",
  ].join("\n");
}

const args = typeof process !== "undefined" ? process.argv.slice(2) : [];
const main = typeof process !== "undefined" && process.argv[1] && /farm-economy\.mjs$/.test(process.argv[1]);
if (main && args.includes("--json")) console.log(JSON.stringify(rowsJson(), null, 1));
else if (main && args.includes("--sql40")) console.log(rowsSql40());
else if (main && args.includes("--sql42")) console.log(rowsSql42());
else if (main && args.includes("--sql43")) console.log(rowsSql43());
else if (main && args.includes("--sql44")) console.log(rowsSql44());
else if (main && args.includes("--sql45")) console.log(rowsSql45());
else if (main && args.includes("--sql46")) console.log(rowsSql46());
else if (main && args.includes("--sql47")) console.log(rowsSql47());
else if (main && args.includes("--sql48")) console.log(rowsSql48());
else if (main && args.includes("--sql49")) console.log(rowsSql49());
else if (main && args.includes("--sql50")) console.log(rowsSql50());
else if (main && args.includes("--sql51")) console.log(rowsSql51());
else if (main && args.includes("--sql52")) console.log(rowsSql52());
else if (main && args.includes("--sql55")) console.log(rowsSql55());
else if (main && args.includes("--sql56")) console.log(rowsSql56());
else if (main && args.includes("--sql58")) console.log(rowsSql58());
else if (main && args.includes("--sql60")) console.log(rowsSql60());
else if (main && args.includes("--sql61")) console.log(rowsSql61());
else if (main && args.includes("--sql62")) console.log(rowsSql62());
else if (main && args.includes("--sql63")) console.log(rowsSql63());
else if (main && args.includes("--sql64")) console.log(rowsSql64());
else if (main && args.includes("--sql65")) console.log(rowsSql65());
else if (main && args.includes("--sql66")) console.log(rowsSql66());
else if (main && args.includes("--sql68")) console.log(rowsSql68());
else if (main && args.includes("--sql70")) console.log(rowsSql70());
else if (main && args.includes("--sql72")) console.log(rowsSql72());
else if (main && args.includes("--sql73")) console.log(rowsSql73());
else if (main && args.includes("--sql74")) console.log(rowsSql74());
else if (main && args.includes("--sql75")) console.log(rowsSql75());
else if (main && args.includes("--sql76")) console.log(rowsSql76());
else if (main && args.includes("--sql78")) console.log(rowsSql78());
else if (main && args.includes("--sql79")) console.log(rowsSql79());
else if (main && args.includes("--sql80")) console.log(rowsSql80());
else if (main && args.includes("--sql81")) console.log(rowsSql81());
else if (main && args.includes("--sql82")) console.log(rowsSql82());
else if (main && args.includes("--sql83")) console.log(rowsSql83());
else if (main && args.includes("--sql84")) console.log(rowsSql84());
else if (main && args.includes("--sql85")) console.log(rowsSql85());
else if (main && args.includes("--sql86")) console.log(rowsSql86());
else if (main && args.includes("--sql87")) console.log(rowsSql87());
else if (main && args.includes("--sql")) console.log(rowsSql());
else if (main) {
  // (undefined: ON_SALE, now 8)
  const stages = args.includes("--check") ? [undefined, 2, 2.5, 3, 4, 5] : [args.includes("--stage") ? Number(args[args.indexOf("--stage") + 1]) : undefined];
  let broken = 0;
  let all = 0;
  const n = (v) => Math.round(v).toLocaleString("en-AU");
  for (const stage of stages) {
    const { results, checks } = check({ stage });
    if (!args.includes("--check")) {
      console.log("Crop             lvl  grows     crops fruit   seed    sells each  profit    xp  stage  label");
      for (const c of CROPS.filter((k) => !stage || k.stage <= stage)) {
        const t = c.grow >= 1440 ? +(c.grow / 1440).toFixed(1) + " days" : c.grow >= 60 ? +(c.grow / 60).toFixed(1) + " h" : c.grow + " min";
        console.log(`${c.name.padEnd(16)} ${String(c.level).padStart(3)}  ${t.padEnd(9)} ${String(c.harvests).padStart(5)} ${String(c.fruit).padStart(5)} ${n(c.seed).padStart(6)} ${n(c.sell).padStart(10)} ${n(c.profit).padStart(9)} ${String(c.xp).padStart(5)}  ${String(c.stage).padStart(5)}  ${c.label}`);
      }
      console.log("\nPlots: " + Array.from({ length: MAX_PLOTS - START_PLOTS }, (_, i) => `#${i + START_PLOTS + 1} ${n(plotPrice(i + START_PLOTS + 1))} (L${PLOT_LEVEL[i + START_PLOTS + 1]})`).join(", "));
      console.log("Tiers (a plot): " + TIERS.slice(1).map((t, i) => `${t.name} L${t.level} ${n(tierPrice(i + 1))}${t.beans ? " + " + t.beans + " golden beans" : ""} (×${t.crop} crop, ${Math.round(t.time * 100)}% time, +${Math.round((t.xp - 1) * 100)}% XP, ×${t.luck} luck)`).join("; "));
      console.log("Levels (XP in all): " + [2, 3, 5, 10, 15, 20, 30, 40, 50, 60, 80, 100].map((L) => { let t = 0; for (let i = 1; i < L; i++) t += xpToNext(i); return "L" + L + " " + n(t); }).join(", "));
      for (const g of GIANTS) console.log("Giant: " + g.name + " (" + g.size + " × " + g.size + ") L" + g.level + ", a week: " + g.fruit + " × " + g.base + " (" + n(g.sale) + "), its seed " + n(g.seed) + ", profit " + n(g.profit) + " (a day's farm at L" + g.level + ": " + n(dayGold(g.level)) + ")");
      console.log("The big bed: L" + BIGBED.level + ", " + n(BIGBED.price) + " farm gold");
      if (!stage) {
        // (stage L: a trick's price against 5% of a once-a-day crop at that level; the gold a gem buys at its best use
        // (fast fertiliser on a week's giant) against on an ordinary crop (an hour of a plot for each hour off))
        console.log("Tricks (a weed or a bug): " + [5, 10, 20, 30, 40, 60].map((L) => "L" + L + " " + n(trickPrice(L)) + " (5% of a day's crop: " + n(0.05 * 24 * rateOf(L)) + ")").join(", "));
        const g = GIANTS[0];
        console.log("A gem's gold at its best use: a fast bag on the " + g.name.toLowerCase() + " " + n(((FAST.skip / 3600 / 168) * g.profit) / FAST.gems) + " a gem; on an ordinary crop at level " + g.level + " " + n(((FAST.skip / 3600) * rateOf(g.level)) / FAST.gems) + " a gem");
        const saver = play("once a day (after school)", { giants: true, saver: true });
        console.log("A saver (once a day, 30 days of gems on its giant at once): " + n(saver.saverGems) + " gems for " + n(saver.saverGold) + " farm gold in a year");
      }
      for (const k of SPECIAL) console.log("Special: " + k.name + " L" + k.level + " (" + k.challenge + " " + k.target + "), " + k.label + ", its seed " + n(k.seed) + ", sells " + n(k.sell) + " each, " + n(k.profit) + " a seed's life (its plot's ordinary crop: " + n(k.harvests * 24 * rateOf(k.level)) + ")" + (k.power ? "; " + k.power + " " + k.power_n : ""));
      for (const c of PRECIOUS) console.log("Precious: " + c.name + " L" + c.level + ", " + c.label + ", " + c.beans + (c.beans === 1 ? " golden bean" : " golden beans") + " a seed, sells " + n(c.sell) + " each (" + n(c.profit) + " a seed; its bonus " + n(c.bonus) + ")");
      if (!stage) {
        // (the beans' pace with precious seeds: a child who saves, and one who buys the dearest it can each week)
        const save = play("once a day (after school)", { days: 1095 });
        const spend = play("once a day (after school)", { days: 1095, precious: true });
        const wait = (r, L, t) => (r.levelAt[L] ? (r.tierAt[t] ? Math.round(r.tierAt[t] - r.levelAt[L]) + " days after level " + L : "not within 3 years of level " + L) : "level " + L + " not reached in 3 years");
        const left = (r) => r.blue + " of 24 plots Blue at the end, " + r.beans + (r.beans === 1 ? " bean" : " beans") + " left";
        console.log("Beans, three years of once a day: saving: the first Blue crystal soil " + wait(save, 70, 4) + ", Purple " + wait(save, 90, 5) + " (" + left(save) + "); a precious seed a week: Blue " + wait(spend, 70, 4) + ", Purple " + wait(spend, 90, 5) + " (" + left(spend) + ")");
      }
      console.log("Sunrise coins: 1 for " + n(EXCHANGE) + " farm gold; room a day " + [1, 20, 40, 60, 80].map((L) => "L" + L + " " + roomPerDay(L)).join(", ") + " (saved up to " + ROOM_DAYS + " days)\n");
      console.log("Player                                 gold a day: wk1     wk2   wk3-4   wk5-8  wk9-13   wk14-26  wk27-52  lvl plots tiers care% pick%  L10/L20/L40 on day   plot 24  gems d30/60/365  coins/day wk1/wk5-8/wk27-52  gold held (days of income) d14/28/56/91/182/364");
      for (const r of results) {
        console.log(`${r.who.padEnd(38)} ${r.perDay.map((x) => n(x).padStart(7)).join(" ")}  ${String(r.level).padStart(4)} ${String(r.plots).padStart(5)} ${String(r.tiers).padStart(5)} ${String(r.care).padStart(5)} ${String(r.pick).padStart(5)}  ${String(r.levelAt[10] ?? "-").padStart(5)}/${String(r.levelAt[20] ?? "-").padStart(5)}/${String(r.levelAt[40] ?? "-").padStart(5)}  ${String(r.plotAt[24] ?? "-").padStart(8)}  ${String(r.gems30).padStart(4)}/${String(r.gems60).padStart(4)}/${String(r.gems365).padStart(5)}  ${r.sc[0]}/${r.sc[3]}/${r.sc[6]}  ${r.held.join("/")}`);
      }
      if (!stage) {
        // (stage 7a: achievements: once a day for 3 years with every part played, each star's day (and days after having
        // its part); the trophies for each way of playing run; the gems; waiting to claim)
        const ach = achRuns();
        const o = ach[ACH_WHO[0]];
        console.log("\nAchievements, once a day for 3 years (every part played): each star's day (days after having its part)" + "; set by hand: " + ACH_BY_HAND.join(", "));
        for (const a of ACHIEVEMENTS) {
          const p = achPart(o, a);
          const at = o.ach.at[a.n] || [];
          console.log("  " + a.name.padEnd(18) + " " + a.stars.map((t, k) => n(t) + ": " + (at[k] === undefined ? "-" : at[k] + " (" + Math.round(at[k] - (p || 0)) + ")")).join("   "));
        }
        for (const w of ACH_WHO) console.log("  " + w.padEnd(52) + " trophies " + TROPHIES.map((t) => t.id + " day " + (ach[w].ach.trophies[t.id] === undefined ? "-" : ach[w].ach.trophies[t.id])).join(", ") + "; stars " + ach[w].ach.stars + ", achievement gems " + ach[w].ach.gems + ", gems in the year " + ach[w].gems365);
        let most = 0;
        for (let L = 1; L + 15 <= MAX_LEVEL; L++) most = Math.max(most, taskGold(L + 15) / taskGold(L));
        console.log("  Waiting to claim: a star claimed a grade (15 levels) later pays at most " + most.toFixed(2) + " × its gold (its gems the same)\n");
        // (stage 7c1: each event, each way of playing, on the smallest farm that joins and the biggest)
        for (const e of EVENTS) {
          console.log(e.name + " " + e.year + " (" + e.first + " to " + e.last + "): red lanterns earned, steps reached, gems, acorns, the post, left for the end");
          for (const plots of [plotsAt(e.level), MAX_PLOTS]) for (const w of EVENT_WHO) {
            const r = eventRun(w, e, plots);
            console.log("  " + (plots + " plots").padEnd(9) + w.padEnd(40) + String(r.earned).padStart(5) + "  step " + String(r.steps).padStart(2) + "  " + String(r.gems).padStart(2) + " gems  " + String(r.acorns).padStart(2) + " acorns  " + (r.post ? "post" : "    ") + "  " + r.held + " left, " + r.late + " after (" + r.crop + ")");
          }
        }
        console.log("");
      }
    }
    const fails = checks.filter((c) => !c.ok);
    broken += fails.length;
    all += checks.length;
    if (fails.length) console.error("Farm economy" + (stage ? " (stage " + String(stage).replace("2.5", "2b").replace(/^2$/, "2a") + ")" : "") + ": " + fails.length + " broken:\n  " + fails.map((f) => f.words).join("\n  "));
  }
  if (broken) process.exit(1);
  console.log("Farm economy: " + all + " checks passed");
}

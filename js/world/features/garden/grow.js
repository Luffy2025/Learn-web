// Sunrise World: the farm's sums (docs/design/GARDEN_FARM_PRD.md; decision 0011). Plain data, no page: tested in Node
// (tests/node/garden.mjs). The server (supabase/updates/update-38-farm.sql) does the same sums and is the one that
// counts; the page uses these to draw a crop's stage and times between the server's answers, by the server's clock,
// and the pretend server (tests/pages/fake.js) uses them to answer as the SQL does.

// The server's clock: the page keeps how far its own clock is from the server's (from every answer's `now`)
export function clockFrom(serverNow, pageNow) {
  return serverNow - pageNow;
}

// ===== The rules' numbers =====
// Copied from the numbers model, tools/farm-economy.mjs (tests/node/garden.mjs checks they match: World can't import
// tools/). The tables (crops, levels, land, main tasks) come from the server (farmRows), never from here.
//   a plot as the server sends it: { plot, crop, cycle, started (ms), skip (seconds fertiliser took off), fed (a bit for
//   each stage fed), problems: [{ at (a share of the growing), kind, fixed }] (only the ones that have come) }
//   a crop: { id, grow, regrow (seconds), harvests, fruit, sell, seed, xp, level, … }

export const FARM_STAGES = ["seed", "sprout", "young", "growing", "ripe"];
export const STAGE_AT = [0, 0.1, 0.3, 0.6, 1]; // (each stage starts at this share of the growing)
export const PROBLEM_FROM = 0.1; // (problems come between a tenth and half of the growing)
export const PROBLEM_TO = 0.5;
export const LOSS_PCT = 5; // (each problem still there when the crop ripens: 5% of its fruit)
export const LOSS_MAX_PCT = 25; // (at most a quarter)
export const FERTILISER_SKIP = 4 * 3600; // (seconds: the rest of a stage, at most 4 hours)
export const SAVE_DAYS = 7; // (the exchange's room, the day's gifts and the daily tasks save up a week)
export const EXCHANGE = 1000; // (farm gold a Sunrise coin)
export const GIFT_WEEK = ["seeds", "fertiliser", "gold", "seeds", "fertiliser", "gold", "gems"]; // (by the day number mod 7)
export const GIFT_SEEDS = 6;
export const GIFT_BAGS = 3;
export const GIFT_GEMS = 10;
export const START_GOLD = 6000;
export const START_SEEDS = { "veg.potato": 6, "veg.radish": 12 };
export const START_PLOTS = 6;
export const MAX_PLOTS = 24;
export const TEND_XP = 1;
export const HELP_XP = 1; // (stage L: 1 XP for each natural problem fixed on a friend's farm, no daily cap)
// (picking, tricks, dogs (stage 3b): the numbers model's, the same in update 40)
export const PICKS_CROP = 3; // (picks a crop at most, each by a different friend: per plant, not per day)
export const REAL_FRIEND_DAYS = 1; // (picking between real friends: friends a day, both farms played on a day)
export const REAL_PLAYED_DAYS = 1;
export const TRICKS_CROP = 3; // (tricks on one crop, each friend once: per plant, not per day)
// (stage L: a weed or a bug is bought in the Shop (update 47) and used from your bag: only on crops growing half an hour
// or more (seconds, as natural problems); its price by level, from the levels' rows (none before update 47))
export const TRICK_FROM = 1800;
export const TRICK_ITEMS = { weeds: "trick.weed", bugs: "trick.bug", mosquitoes: "trick.mosquito" }; // (stage 5c3: mosquitoes, for a friend's animals)
// (update 47 is in: the levels carry a trick's price. Before it the server keeps its old daily limits (3 fast bags a day)
// and sells no weeds or bugs: the page says what that server does)
export const noDayLimits = (levels) => (levels || []).some((l) => l.trick != null);
export const OLD_FAST_A_DAY = 3;
export const trickPrice = (levels, level) => {
  const row = (levels || []).find((l) => l.level === level);
  return row && row.trick != null ? Number(row.trick) : null;
};
export const DOG_CATCH = [0, 0.1, 0.3, 0.5]; // (no dog, and the three dogs)
export const DOG_PRICES = [0, 0, 150000, 600000]; // (farm gold: the first dog is main task 21's reward)
export const DOG_FOOD_DAYS = 28; // (food bought ahead at most)
// (inviting and the welcome back (stage 3c): the numbers model's, the same in update 41)
export const INVITE_BAGS = 2; // (an invite's reward: 2 bags of fertiliser and 10 gems)
export const INVITE_GEMS = 10;
export const INVITES_MAX = 5; // (rewarded at most)
export const INVITES_OPEN = 20; // (waiting at once)
export const INVITE_DAYS = 3; // (the friend's days played before the reward)
export const WELCOME_AWAY = 14; // (days away for a welcome back, once a month)
export const WELCOME_SEEDS = 6;
export const WELCOME_BAGS = 1;
// (one pick of a crop: base = its fruit after care, picked = what friends took already; a tenth, at least 1, while the
// owner keeps at least 70% (rounded up); 0: nothing more to pick)
export function pickOf(base, picked) {
  const n = Math.max(1, Math.floor(base / 10));
  return base - picked - n >= Math.floor((7 * base + 9) / 10) ? n : 0;
}
export const DAY_ZERO = "2026-01-01"; // (the daily tasks and the gift week count days from here)
// (natural problems a crop gets, by its growing time in minutes: none under 30, 1 under 3 hours, else 2)
export const problemsFor = (seconds) => (seconds < 30 * 60 ? 0 : seconds < 180 * 60 ? 1 : 2);

// ----- Soil and luck (stage 4a: the numbers model's TIERS and MUTATIONS, update 42's rows: a Node check) -----
// (each plot's soil, upgraded one tier at a time, the lowest tier first, then the lowest plot: crop ×fruit, its growing
// time's share (at each crop's start), XP ×, luck ×; golden beans for the top two; its price a plot)
export const TIERS = [
  { name: "Ordinary soil", level: 0, crop: 1, time: 1, xp: 1, luck: 1, beans: 0, price: 0 },
  { name: "Rich soil", level: 20, crop: 2, time: 1, xp: 1, luck: 1, beans: 0, price: 750000 },
  { name: "Dark loam", level: 35, crop: 3, time: 1, xp: 1.05, luck: 1, beans: 0, price: 1800000 },
  { name: "Golden soil", level: 50, crop: 4, time: 0.97, xp: 1.1, luck: 1.05, beans: 0, price: 3300000 },
  { name: "Blue crystal soil", level: 70, crop: 4.5, time: 0.94, xp: 1.2, luck: 1.15, beans: 1, price: 4100000 },
  { name: "Purple crystal soil", level: 90, crop: 5, time: 0.9, xp: 1.3, luck: 1.25, beans: 2, price: 6500000 },
];
// (a harvest's luck: one roll a crop of half an hour or more, each chance × the soil's luck, in this order)
export const MUTATIONS = [
  { id: "plump", name: "Plump", words: "sells for twice as much", chance: 0.03, price: 2, qty: 1, stars: 1 },
  { id: "glowing", name: "Glowing", words: "sells for three times as much", chance: 0.01, price: 3, qty: 1, stars: 2 },
  { id: "bountiful", name: "Bountiful", words: "Double harvest!", chance: 0.03, price: 1, qty: 2 },
  { id: "abundant", name: "Abundant", words: "Triple harvest!", chance: 0.01, price: 1, qty: 3 },
];
export const LUCK_FROM = 1800; // (seconds: a crop's growing; luck from half an hour)
// (fast fertiliser (gems): 4 hours off at once, any stage, the problems it passes fixed; not under half an hour; stage L:
// as many bags as you have)
export const FAST = { skip: 4 * 3600, gems: 5, least: 1800 };
const tierOf = (t) => TIERS[Math.max(0, Math.min(TIERS.length - 1, t || 0))];
export function luckOf(roll, tier, seconds, more = 1) {
  if (seconds < LUCK_FROM) return null;
  const k = tierOf(tier).luck * more; // (stage S: × 1.5 beside a clover patch)
  for (const m of MUTATIONS) {
    if (roll < m.chance * k) return m;
    roll -= m.chance * k;
  }
  return null;
}
// (the chance of any luck on a soil, and in words a child reads: "about 1 in 12" (rounded down))
export const luckChance = (tier) => MUTATIONS.reduce((t, m) => t + m.chance, 0) * tierOf(tier).luck;
export const oneIn = (p) => "about 1 in " + Math.floor(1 / p + 1e-9);
// (a soil's luck in plain words: any luck about 1 in N, and each luck's own "N in 100" (one roll a crop))
export function luckWords(tier, more = 1) {
  const k = tierOf(tier).luck * more; // (stage S3: × 1.5 beside a clover patch)
  // (to a tenth when not whole: beside a clover patch Plump is 4.5 in 100, never rounded up to 5 (S3's stage review))
  const per = (v) => { const r = Math.round(v * 1000) / 10; return Number.isInteger(r) ? String(r) : r.toFixed(1); };
  const each = MUTATIONS.map((m) => (m.price > 1 ? m.name : m.words.replace("!", "").toLowerCase()) + " " + per(m.chance * k) + " in 100");
  return oneIn(luckChance(tier) * more).replace(/^a/, "A") + " harvests is lucky (one roll a crop): " + each.join(", ") + ".";
}
// (one fruit sum (the server's farm_base, the model's): round(fruit × the soil) first, then the care's loss)
export const baseOf = (fruit, tier, problems) => careKept(Math.round(fruit * tierOf(tier).crop), problems);
export const xpOf = (xp, tier) => Math.round(100 * xp * tierOf(tier).xp) / 100;
// (the next plot for better soil: the lowest tier first, then the lowest plot; what it would be, how far along, or why
// not ("top", "level", "gold", "beans"))
export function nextSoil(plots, level, gold, beans) {
  const owned = plots.filter((p) => p && typeof p.plot === "number" && p.plot < MAX_PLOTS); // (stage 4e: never the big bed)
  if (!owned.length) return null;
  const at = owned.reduce((a, p) => ((p.tier || 0) < (a.tier || 0) || ((p.tier || 0) === (a.tier || 0) && p.plot < a.plot) ? p : a));
  const from = at.tier || 0;
  if (from >= TIERS.length - 1) return { plot: null, why: "top" };
  const to = from + 1;
  const t = TIERS[to];
  const done = owned.filter((p) => (p.tier || 0) >= to).length;
  const offer = { plot: at.plot, from, to, name: t.name, price: t.price, beans: t.beans, level: t.level, done, of: owned.length };
  if (level < t.level) return Object.assign(offer, { why: "level" });
  if (gold < t.price) return Object.assign(offer, { why: "gold" });
  if ((beans || 0) < t.beans) return Object.assign(offer, { why: "beans" });
  return Object.assign(offer, { why: null });
}
// (the items' names (stage 4, settled once): produce <crop>[~rare][~plump|~glowing], seeds seed.<crop>[~rare],
// fertiliser, fertiliser.fast, bean.golden, trick.weed, trick.bug; stage 5a1: goods.<good>, veg.grass (feed); anything
// else: null (the page skips it))
export function itemOf(name) {
  if (name === "fertiliser" || name === "fertiliser.fast" || name === "bean.golden") return { kind: name };
  // (stage 5a1: an animal's goods (goods.egg), sold; grass from a harvest, for the trough (its own kind: never produce,
  // so Sell all never sends it))
  const g = /^goods\.([a-z_]{1,30})(~giant)?$/.exec(name || "");
  if (g) return { kind: "goods", good: g[1], giant: Boolean(g[2]), price: g[2] ? GIANT_GOOD.price : 1 }; // (stage 5b1: a giant good)
  if (name === "veg.grass" || name === "veg.long_grass") return { kind: "feed", crop: name }; // (stage 5b1: long grass too)
  if (name === TRICK_ITEMS.weeds || name === TRICK_ITEMS.bugs || name === TRICK_ITEMS.mosquitoes) return { kind: "trick", trick: name === TRICK_ITEMS.weeds ? "weeds" : name === TRICK_ITEMS.bugs ? "bugs" : "mosquitoes" };
  if (name === "fruit.guard_berry") return { kind: "guard", crop: name }; // (stage P: guard berries: never produce, never sold)
  if (name === TRIP_FOOD) return { kind: "trip", crop: name }; // (stage 6t: travel berries: never produce, never sold)
  const m = /^(seed\.)?((?:veg|fruit|flower)\.[a-z_]+)(~rare)?(~plump|~glowing)?$/.exec(name || "");
  if (!m || (m[1] && m[4])) return null;
  const luck = m[4] ? MUTATIONS.find((x) => "~" + x.id === m[4]) : null;
  return { kind: m[1] ? "seed" : "produce", crop: m[2], rare: Boolean(m[3]), luck: luck ? luck.id : null, price: (m[3] ? 2 : 1) * (luck ? luck.price : 1) };
}

// ----- Rare seeds, golden crops, collections (stage 4c: the numbers model's, update 44's rows: a Node check) -----
// (golden: 1 in 100, rolled when a rare seed is planted and shown once ripe; every 20th rare crop without one is golden; 2
// golden beans)
export const GOLDEN = { chance: 0.01, beans: 2, sure: 20, wait: 28, beansFrom: 40 };
export const RARE_RHYTHMS = ["day", "day2", "day3", "week"];
// (the week's rare seed: the crops of a day or longer that crop once, open at your level, by level then their list order,
// the gift day's week round them (crops: the farm's rows, in their sort order))
export function rareCropOf(dayNumber, level, crops) {
  const list = crops.filter((c) => c.for_sale && RARE_RHYTHMS.includes(c.rhythm) && c.harvests === 1 && c.level <= level)
    .slice().sort((a, b) => a.level - b.level || a.sort - b.sort);
  return list.length ? list[Math.floor(dayNumber / 7) % list.length] : null;
}
export const COLLECTIONS = [
  { n: 1, name: "First crops", needs: ["veg.radish", "veg.potato", "veg.carrot", "veg.cress", "flower.sunflower"], gems: 0, bags: 3, beans: 0 },
  { n: 2, name: "Kitchen garden", needs: ["veg.cabbage", "veg.lettuce", "fruit.tomato", "veg.spring_onion", "veg.onion", "veg.garlic"], gems: 20, bags: 0, beans: 0 },
  { n: 3, name: "Berries", needs: ["fruit.strawberry", "fruit.blueberry", "fruit.raspberry", "fruit.grape"], gems: 0, bags: 0, beans: 1 },
  { n: 4, name: "Flowers", needs: ["flower.tulip", "flower.sunflower", "flower.rose", "flower.lily"], gems: 20, bags: 0, beans: 0 },
  { n: 5, name: "Big fruit", needs: ["veg.pumpkin", "fruit.watermelon", "veg.squash", "fruit.melon"], gems: 0, bags: 0, beans: 1 },
  { n: 6, name: "Fields", needs: ["veg.corn", "veg.wheat", "veg.sugar_cane"], gems: 0, bags: 3, beans: 0 },
  { n: 7, name: "Lucky finds", needs: ["find:plump", "find:glowing", "find:bountiful", "find:abundant"], gems: 0, bags: 0, beans: 1 },
  { n: 8, name: "A rare harvest", needs: ["find:rare"], gems: 10, bags: 0, beans: 0 },
  // (stage 4d: the three precious crops harvested: 2 of their beans back)
  { n: 9, name: "Precious", needs: ["fruit.dusk_melon", "flower.glass_rose", "fruit.wishing_berry"], gems: 0, bags: 0, beans: 2 },
  // (stage 5d: grade 4's two (update 62))
  { n: 10, name: "Warm fields", needs: ["veg.rice", "flower.cotton", "fruit.pineapple", "fruit.avocado"], gems: 20, bags: 0, beans: 0 },
  { n: 11, name: "Market stall", needs: ["veg.eggplant", "flower.lavender", "veg.leek", "veg.asparagus"], gems: 0, bags: 0, beans: 1 },
  // (stage 6b2: the eight travel crops (update 66))
  { n: 12, name: "Travellers' garden", needs: ["veg.sea_kale", "fruit.cloudberry", "flower.bluebell", "fruit.cape_gooseberry", "veg.wasabi", "flower.flax", "fruit.passion_fruit", "fruit.prickly_pear"], gems: 0, bags: 0, beans: 1 },
  // (stage 6d: grade 5's two (update 72); hidden till their crops are in the server's rows)
  { n: 13, name: "Orchard", needs: ["fruit.peach", "fruit.pomegranate", "fruit.fig", "fruit.cherry"], gems: 20, bags: 0, beans: 0 },
  { n: 14, name: "Sunny garden", needs: ["veg.ginger", "fruit.kiwi", "flower.orchid", "veg.taro", "fruit.mango"], gems: 0, bags: 0, beans: 1 },
  // (stage 7d: grade 6's two; 7e: grade 7's (each shown once its crops are in the rows))
  { n: 15, name: "Tropics", needs: ["fruit.coconut", "fruit.papaya", "fruit.macadamia", "fruit.lychee"], gems: 20, bags: 0, beans: 0 },
  { n: 16, name: "Garden pond", needs: ["flower.peony", "veg.tea", "veg.bamboo", "veg.artichoke", "flower.lotus"], gems: 0, bags: 0, beans: 1 },
  { n: 17, name: "Spice market", needs: ["veg.coffee", "veg.vanilla", "veg.ginseng", "fruit.cocoa", "flower.saffron"], gems: 20, bags: 0, beans: 0 },
  { n: 18, name: "Last harvest", needs: ["veg.yam", "flower.cherry_blossom", "fruit.starfruit", "fruit.olive", "flower.moonflower"], gems: 0, bags: 0, beans: 1 },
];
// ----- Precious crops (stage 4d: their rows' `special`, `beans`, `one`; `for_sale` false, so every list filtering on it
// leaves them out by itself; what shows them reads `special`) -----
// (update 45 there? Its rows have the new columns: before it, nothing precious shows, and the ninth collection hides)
export const hasPrecious = (rows) => Boolean(rows && rows.crops && rows.crops.length && "special" in rows.crops[0]);
export const preciousOf = (rows) => (hasPrecious(rows) ? rows.crops.filter((c) => c.special === "precious").slice().sort((a, b) => a.sort - b.sort) : []);
// (stage 5d: a later collection only once every crop it needs is in the server's rows (update 62's two), so an older
// server never shows one nobody can finish)
export const collectionsOf = (rows) => {
  const ids = new Set(((rows && rows.crops) || []).map((c) => c.id));
  return COLLECTIONS.filter((c) => c.n <= 8 || (c.n === 9 ? hasPrecious(rows) : c.needs.every((x) => /^find:/.test(x) || ids.has(x))));
};
// (where a seed comes in the window's picker and the hotbar: ordinary first, then precious, then rare, then special
// plants (stage S): never first by "last chosen", so a quick run of taps never spends beans, a rare seed or a special
// plant's seed by surprise)
export const seedRank = (crop, rare) => (crop && crop.special === "plant" ? 3 : rare ? 2 : crop && (crop.special === "precious" || crop.special === "travel" || crop.special === "trip") ? 1 : 0); // (stage 6b2: travel seeds with the precious: after the ordinary, never first by "last seed")
// ----- Special plants and the plant of the day (stage S: the numbers model's, update 48's rows: a Node check). Their rows:
// `special: "plant"`, `for_sale` false (every list filtering on it leaves them out by itself), `power` (fruit, xp, luck,
// seeds or none), `power_n`, `challenge` (harvest, kinds, lucky) and its `target` -----
// (update 48 there? Its rows have the new columns: before it, nothing special shows, and there's no plant of the day)
export const hasSpecial = (rows) => Boolean(rows && rows.crops && rows.crops.length && "power" in rows.crops[0]);
// (the ones the page shows: every special plant with its model (stage S3: all five). Kept so a server row with no model
// yet (a later plant) stays hidden rather than drawn as a plain sprout)
export const SPECIAL_SHOWN = ["fruit.grape", "flower.honey_bush", "flower.marigold", "flower.clover", "fruit.lantern_tree"];
export const specialOf = (rows) => (hasSpecial(rows) ? rows.crops.filter((c) => c.special === "plant" && SPECIAL_SHOWN.includes(c.id)).slice().sort((a, b) => a.sort - b.sort) : []);
export const GIFT_SPECIAL = 1; // (seeds of your grade's day crop a friend takes from each special plant, once in its life)
// (the bought plots sharing a side with a plot in its bed (four beds of 6: 2 across, 3 deep): 2 or 3; never across a
// path, never the big bed. owned: the plots bought (numbers))
export function neighboursOf(plot, owned) {
  if (!(plot >= 0 && plot < MAX_PLOTS)) return [];
  const b = Math.floor(plot / 6);
  const s = plot % 6;
  const near = [s ^ 1];
  if (s >= 2) near.push(s - 2);
  if (s < 4) near.push(s + 2);
  const have = new Set(owned);
  return near.map((x) => b * 6 + x).filter((x) => have.has(x)).sort((a, c) => a - c);
}
// (a crop beside a honey bush: its extra fruit, the server's round(kept × n) in whole hundredths, so it's exact)
export const honeyExtra = (kept, n) => Math.round((kept * Math.round(n * 100)) / 100);
// (the plant of the day: one ordinary crop open at your level, half price (rounded up) for the farm's day, by a fixed
// turn: the crops on sale with a seed price, by level then their sort, the day's number round them; null: none)
export const halfPrice = (seed) => Math.ceil(seed / 2);
export function plantOfDay(dayNumber, level, crops) {
  const list = (crops || []).filter((c) => c.for_sale && !c.special && c.level <= level && c.seed > 0).slice().sort((a, b) => a.level - b.level || a.sort - b.sort);
  return list.length ? list[((dayNumber % list.length) + list.length) % list.length] : null;
}
// (a special plant's power in words, and on a crop beside it: "Honey bush: 10% more fruit")
export function powerWords(c) {
  const pct = Math.round(Number(c.power_n) * 100);
  if (c.power === "fruit") return pct + "% more fruit";
  if (c.power === "xp") return pct + "% more XP";
  if (c.power === "luck") return "lucky harvests " + Number(c.power_n) + " times as often";
  if (c.power === "seeds") return Number(c.power_n) + " seeds with each harvest";
  if (c.power === "sell") return pct + "% more farm gold when harvested"; // (update 70: grapes)
  return "its fruit sells for more";
}
export const boostWords = (c) => c.name + ": " + powerWords(c);
// (the powers that help the bought plots beside a special plant (update 70: grapes' sell too); the lantern tree's seeds
// are its own harvest's)
export const NEAR_POWERS = ["fruit", "xp", "luck", "sell"];
// (a special plant's challenge and how far along: "Harvest 60 crops from level 20: 41 of 60")
export function challengeWords(c, n) {
  const t = c.target;
  const what = c.challenge === "kinds" ? "Grow " + t + " kinds of crop" : c.challenge === "lucky" ? "Have " + t + " lucky harvests" : "Harvest " + t + " crops";
  return what + " from level " + c.level + (n === undefined ? "" : ": " + Math.min(n, t) + " of " + t);
}
// ("Helps the 3 plots beside it", "Helps the plot beside it")
export const helpsWords = (n) => (n === 1 ? "Helps the plot beside it" : n ? "Helps the " + n + " plots beside it" : "No bought plots beside it yet");
// (a special plant's goods in the warehouse: the honey bush's honey; the rest by the crop's name)
// (the day's gift's crop at a level (the server's, update 38's and 48's): the newest "once a day" crop on sale that crops
// once; the lantern tree's seeds and a friend's gift are of it)
export const daySeedOf = (level, crops) => (crops || []).filter((c) => c.for_sale && c.rhythm === "day" && c.harvests === 1 && c.level <= level).slice().sort((a, b) => b.level - a.level || a.sort - b.sort)[0] || null;
export const GOODS = { "flower.honey_bush": "Honey", "flower.clover": "Clover", "fruit.lantern_tree": "Lantern fruit" };
// (marigolds' gain on a crop beside them: its XP with the power less its XP without, as the server sums each (to a
// hundredth on its plot's soil))
export const xpExtra = (xp, tier, n) => (Math.round(100 * xp * tierOf(tier).xp * (1 + Number(n))) - Math.round(100 * xp * tierOf(tier).xp)) / 100;
export const goodsName = (crop) => GOODS[crop.id] || crop.name;
// ----- The big bed and giant crops (stage 4e: the product owner's "Own big bed", "Giant crops"). Its plot is plot 100 on
// the server; the model's price (a Node check against it and update 46) -----
export const BIGBED = { level: 30, plot: 100, price: 3300000, size: 3.36, soil: 0.26 };
export const hasGiants = (rows) => Boolean(rows && rows.crops && rows.crops.some((c) => c.special === "giant"));
export const giantsOf = (rows) => (rows && rows.crops ? rows.crops.filter((c) => c.special === "giant").slice().sort((a, b) => a.sort - b.sort) : []);
// (a plot in words: "Plot 5", or "the big bed": never "Plot 101")
export const plotName = (n, start) => (n === BIGBED.plot ? (start ? "The big bed" : "the big bed") : "Plot " + (n + 1));
// (each giant's full size, from its model: the way it's measured)
export const GIANT_SIZE = { "veg.giant_pumpkin": [1.5, "across"], "fruit.giant_watermelon": [2.3, "long"], "flower.giant_sunflower": [4.2, "tall"] };
// (how big a giant is now: by its stage, and within it by its progress (it grows a little every day), in 2% steps)
const GIANT_AT = [0.08, 0.2, 0.55, 0.8, 1];
export function giantScale(plot, crop, now) {
  const p = progressAt(plot, crop, now);
  let i = 0;
  STAGE_AT.forEach((at, k) => p >= at - 1e-9 && (i = k));
  if (i >= 4) return 1;
  const t = (p - STAGE_AT[i]) / (STAGE_AT[i + 1] - STAGE_AT[i]);
  return Math.round((GIANT_AT[i] + (GIANT_AT[i + 1] - GIANT_AT[i]) * t) * 50) / 50;
}
// ("1.8 m tall, ripe Saturday"; ripe: "1.5 m across, ripe")
export function giantWords(plot, crop, now) {
  const [m, way] = GIANT_SIZE[crop.id] || [1, "across"];
  const size = (Math.round(m * giantScale(plot, crop, now) * 10) / 10).toFixed(1) + " m " + way;
  const left = (1 - progressAt(plot, crop, now)) * growing(plot, crop) * 1000;
  if (left <= 0) return size + ", ripe";
  // (by calendar days: today, tomorrow, then its weekday (a week on: "next Wednesday"))
  const day = (t) => Math.floor((t - new Date(t).getTimezoneOffset() * 60000) / 86400000);
  const days = day(now + left) - day(now);
  const weekday = new Date(now + left).toLocaleDateString("en-AU", { weekday: "long" });
  return size + ", ripe " + (days <= 0 ? "today" : days === 1 ? "tomorrow" : days >= 7 ? "next " + weekday : weekday);
}
// (a crop's seeds in words: "Wishing berry seeds", "Radish seeds")
export const seedName = (crop) => (crop.one || crop.name) + " seeds";
// (a collection's progress: each need met (a crop harvested once; a luck found on any crop; a rare crop harvested))
export function collectionDone(c, harvested, found) {
  const met = c.needs.filter((k) => (k.startsWith("find:") ? (found || []).includes(k.slice(5)) : (harvested[k] || 0) > 0));
  return { met: met.length, of: c.needs.length, done: met.length === c.needs.length };
}
export const goldenWords = (sinceGolden) => "About 1 rare crop in 100 turns golden, and every " + GOLDEN.sure + "th without one always does" + (sinceGolden !== undefined ? " (golden for sure within " + Math.max(1, GOLDEN.sure - sinceGolden) + " more rare harvests)" : "") + ".";

// ----- Growing -----
// (a crop's growing seconds: the crop's (or its regrowing time), × its start soil's time (stage 4a))
const growing = (plot, crop) => (plot.cycle > 0 && crop.regrow ? crop.regrow : crop.grow) * tierOf(plot.start_tier).time;
// ----- Stage 5c2: tricks that reward both (GARDEN_FARM_PRD.md, "The contract: stages 5c2 and 5c3"): a trick put down at
// T on a crop growing G seconds is in time till T + G/4; not pulled by then it holds (the crop at half speed) till it's
// pulled or T + G; a crop's holds joined, at most 3G/4 in all. One sum with the server's farm_progress and farm_ripe_at,
// fake.js's and the numbers model's (Node and SQL checks) -----
// (window: the share of G to pull it in time; speed: a held crop's; cap: a crop's held time at most; the rewards' shares:
// the model's (a Node check))
// (stage F2, update 70: whoever clears a trick first gets the whole reward (helper 1), lower for everyone; a friend's bug
// eats up to bugShare of the crop's fruit instead of slowing it. TRICK_58: before 70 (the pretend server's older ones))
export const TRICK = { window: 0.25, speed: 0.5, cap: 0.75, xp: 0.002, senderXp: 0.005, worth: 0.01, ownerPay: 0.03, senderPay: 0.3, helper: 1, bugShare: 0.1 };
export const TRICK_58 = { window: 0.25, speed: 0.5, cap: 0.75, xp: 0.05, senderXp: 0.005, worth: 0.1, ownerPay: 0.3, senderPay: 0.3, helper: 0.1 };
// (update 70 there: grapes have their power (the farm's crops' rows))
export const hasF2 = (rows) => Boolean(rows && rows.crops && rows.crops.some((c) => c.id === "fruit.grape" && c.power === "sell"));
// (update 58 there: the levels carry a sender's gold back)
export const hasTrickRewards = (rows) => Boolean(rows && rows.levels && rows.levels.some((l) => l.trick_back !== undefined && l.trick_back !== null));
const msOf = (t) => (t === null || t === undefined ? null : typeof t === "number" ? t : Date.parse(t));
// (a crop's holds (ms intervals), from its plot's own `tricks` ([{ at, pulled }]: the server's times): joined, capped)
export function holdsOf(plot, crop) {
  const g = growing(plot, crop) * 1000;
  const raw = [];
  for (const t of plot.tricks || []) {
    const at = msOf(t.at);
    if (at === null || Number.isNaN(at)) continue; // (a trick from before update 58: no times, no hold)
    if (t.eats) continue; // (update 70: a bug that eats never slows)
    const pulled = msOf(t.pulled);
    const from = at + g * TRICK.window;
    const to = Math.min(at + g, pulled === null ? Infinity : pulled);
    if (to > from) raw.push([from, to]);
  }
  raw.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const joined = [];
  for (const [a, b] of raw) {
    const last = joined[joined.length - 1];
    if (last && a <= last[1]) last[1] = Math.max(last[1], b);
    else joined.push([a, b]);
  }
  let left = g * TRICK.cap;
  const out = [];
  for (const [a, b] of joined) {
    if (left <= 0) break;
    const len = Math.min(b - a, left);
    out.push([a, a + len]);
    left -= len;
  }
  return out;
}
// (a crop's held seconds between two times)
const heldSec = (holds, from, to) => holds.reduce((t, [a, b]) => t + Math.max(0, Math.min(b, to) - Math.max(a, from)), 0) / 1000;
// (how far it's grown, 0 to 1: the time since this crop started, and what fertiliser took off; stage 5c2: less half the
// time a trick held it)
export function progressAt(plot, crop, now) {
  const g = growing(plot, crop);
  const held = plot.tricks && plot.tricks.length ? heldSec(holdsOf(plot, crop), plot.started, now) : 0;
  return Math.min(1, Math.max(0, ((now - plot.started) / 1000 + (plot.skip || 0) - (1 - TRICK.speed) * held) / g));
}
export function stageAt(plot, crop, now) {
  const p = progressAt(plot, crop, now);
  let s = 0;
  STAGE_AT.forEach((at, i) => p >= at - 1e-9 && (s = i));
  // (a plant's next crop (grapes: stage 4b; the product owner's "Vine stays, grapes regrow"): the plant stays standing,
  // young at least, its fruit growing back on it)
  if (plot.cycle > 0) s = Math.max(s, 2);
  return FARM_STAGES[s];
}
// (when it's ripe: progressAt's inverse, stepping over its holds (stage 5c2))
export function ripeAt(plot, crop) {
  const need = growing(plot, crop) - (plot.skip || 0);
  let t = plot.started;
  let eff = 0;
  for (const [a, b] of plot.tricks && plot.tricks.length ? holdsOf(plot, crop) : []) {
    if (b <= t) continue;
    const a1 = Math.max(a, t);
    if (eff + (a1 - t) / 1000 >= need) return t + (need - eff) * 1000;
    eff += (a1 - t) / 1000;
    t = a1;
    const slow = ((b - t) / 1000) * TRICK.speed;
    if (eff + slow >= need) return t + ((need - eff) / TRICK.speed) * 1000;
    eff += slow;
    t = b;
  }
  return t + (need - eff) * 1000;
}
// (update 70: the share of a crop's fruit its friends' bugs ate (the server's farm_bug_share): each bug, once past its
// window, at an even pace till it's pulled, its time's up or the crop's ripe, TRICK.bugShare over the rest of the crop's
// growing; all of them together at most TRICK.bugShare)
export function bugShareOf(plot, crop) {
  const g = growing(plot, crop) * 1000;
  const eating = (plot.tricks || []).filter((t) => t.eats && msOf(t.at) !== null && !Number.isNaN(msOf(t.at)));
  if (!eating.length) return 0;
  const ripe = ripeAt(plot, crop);
  let s = 0;
  for (const t of eating) {
    const at = msOf(t.at);
    const pulled = msOf(t.pulled);
    s += Math.max(0, Math.min(pulled === null ? Infinity : pulled, at + g, ripe) - (at + g * TRICK.window)) / (g * (1 - TRICK.window));
  }
  return Math.min(TRICK.bugShare, TRICK.bugShare * s);
}
// (what the bugs ate of a crop's fruit after care (whole fruit, rounded as the server's))
export const bugAte = (cared, share) => Math.round(cared * share);
// (a trick now: "time" (pull it in time), "held" (slowing the crop), "gone" (its time over), "pulled")
export function trickState(t, plot, crop, now) {
  const g = growing(plot, crop) * 1000;
  const at = msOf(t.at);
  if (t.pulled) return "pulled";
  if (at === null || Number.isNaN(at)) return "time"; // (from before update 58: pullable, no hold)
  if (now >= at + g) return "gone";
  return now < at + g * TRICK.window ? "time" : "held";
}
// ("4:30 pm", "tomorrow at 4:30 pm", "Friday at 4:30 pm")
export function clockWords(ms, now, off = now - Date.now()) {
  const shown = ms - off; // (the farm's clock is the server's: shown on the device's, as the plot's "ready at" is)
  const time = new Date(shown).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  const day = (x) => Math.floor((x - new Date(x).getTimezoneOffset() * 60000) / 86400000);
  const d = day(ms) - day(now);
  return d <= 0 ? time : d === 1 ? "tomorrow at " + time : new Date(shown).toLocaleDateString([], { weekday: "long" }) + " at " + time;
}
// (a trick in words on its plot: its owner's (t.by: its sender's name, or "a friend"), its sender's (t.mine) and a
// visitor's; nothing once it's pulled or gone)
export function trickWords(t, plot, crop, now) {
  const what = t.kind === "bugs" ? "bug" : "weed";
  const st = trickState(t, plot, crop, now);
  const g = growing(plot, crop) * 1000;
  const at = msOf(t.at);
  const timed = at !== null && !Number.isNaN(at);
  const until = timed ? at + g * TRICK.window : null;
  if (st === "pulled" || st === "gone") return "";
  // (held: slowing the crop only while a hold covers now (a crop's held time capped, holds joined))
  const holding = st === "held" && holdsOf(plot, crop).some(([a, b]) => now >= a && now < b);
  const by = t.by === "A friend" ? null : t.by;
  // (update 70: a bug that eats a little of the fruit while it's left, till the crop's ripe)
  if (t.eats) {
    const eating = st === "held" && now < ripeAt(plot, crop);
    if (t.mine) return st === "time" ? "Your bug: they have till " + clockWords(until, now) + " to pull it before it eats some of the crop." : eating ? "Your bug is eating some of this crop till it's pulled." : "";
    if (st === "time") return (by ? "A bug from " + by : "A bug from a friend") + ": pulling it by " + clockWords(until, now) + " keeps it from eating this crop. Whoever pulls it first gets XP and farm gold.";
    return (by ? by + "'s bug" : "A friend's bug") + (eating ? " is eating some of this crop: pull it to stop that (whoever pulls it first gets XP and farm gold)." : ": pulling it gives XP and farm gold to whoever pulls it first.");
  }
  if (t.mine) return st === "time" ? "Your " + what + ": they have till " + clockWords(until, now) + " to pull it before it slows the crop." : holding ? "Your " + what + " is slowing this crop to half speed till it's pulled." : "";
  if (st === "time") return (by ? "A " + what + " from " + by : "A " + what + " from a friend") + (timed ? ": pulling it by " + clockWords(until, now) + " keeps this crop growing at full speed. Pulling it gives you XP and farm gold." : ": pulling it gives you XP and farm gold.");
  const whose = by ? by + "'s " + what : "A friend's " + what;
  return holding ? whose + " is slowing this crop to half speed: pull it to stop that (you still get XP and farm gold)." : whose + ": pulling it gives you XP and farm gold.";
}
// (the sender's words when it's down: "+3 XP and 120 farm gold. Alex has till 4:30 pm to pull it before it slows the crop.")
export const trickSentWords = (xp, gold, name, until, now, eats) => "+" + xp + " XP and " + full(gold) + " farm gold. " + name + " has till " + clockWords(until, now) + " to pull it before it " + (eats ? "eats some of the crop." : "slows the crop."); // (update 70: a bug eats)
// (a pull's words: "+3 XP and 140 farm gold")
export const trickPulledWords = (xp, gold) => "+" + xp + " XP and " + full(gold) + " farm gold";
// ----- Stage P (update 60): every plant picked by friends; guard berries (the numbers model's GUARD: a Node check). A
// crop's `guard`: hours friends can't pick it, counted from its ripe time (the server's farm_ripe_at + guard); n berries
// put on make it greatest(guard, hours since ripe) + n, so one put on a ripe crop counts from now -----
export const GUARD = { level: 8, hour: 3600, harvests: 3, fruit: 4, aDay: 1 }; // (the product owner's: 4 a crop, a seed a day, one bush at a time)
export const GUARD_ITEM = "fruit.guard_berry";
export const hasPickAll = (rows) => Boolean(rows && rows.crops && rows.crops.some((c) => c.id === GUARD_ITEM));
export function guardEnd(plot, crop) {
  const h = Number(plot && plot.guard) || 0;
  return h > 0 && crop ? ripeAt(plot, crop) + h * GUARD.hour * 1000 : null;
}
export function guardAfter(plot, crop, n, now) {
  const since = Math.max(0, (now - ripeAt(plot, crop)) / (GUARD.hour * 1000));
  return Math.max(Number(plot.guard) || 0, since) + n;
}
export const hoursOf = (h) => {
  const r = Math.round(h * 10) / 10;
  return r === 1 ? "an hour" : r + " hours";
};
// (the guard in its owner's words: growing, for how long once it's ripe; ripe, till when (their clock); over: nothing.
// A visiting friend only ever sees GUARD_FRIEND_WORDS: never when it ends)
export function guardWords(plot, crop, now) {
  const end = guardEnd(plot, crop);
  if (end === null || now >= end) return "";
  if (now < ripeAt(plot, crop)) return "Guarded: friends can't pick it for " + hoursOf(Number(plot.guard)) + " once it's ripe.";
  return "Guarded till " + clockWords(end, now) + ": friends can't pick it.";
}
export const GUARD_FRIEND_WORDS = "Guarded: no picking.";
export const GUARD_TOOL_WORDS = "Guard berries: each one keeps friends from picking a crop for an hour once it's ripe (from now if it's ripe already). Weeds and bugs still come.";
// (a giant's own fruit (stage P: "make the big fruit a separate fruit"): "253 giant pumpkins"; its name as the crop's)
export const giantFruitWords = (n, crop) => full(n) + " " + crop.name.toLowerCase() + (n === 1 ? "" : "s");
export const TRICK_SHOP_WORDS = "A joke on a friend: if they don't pull it within a quarter of the crop's growing time, it slows the crop for a while. You both get a little for it. They'll see it was you.";
// (update 70: a weed slows, a bug eats a little; whoever pulls it first gets the reward)
export const TRICK_SHOP_WORDS_70 = "A joke on a friend: if nobody pulls it within a quarter of the crop's growing time, a weed slows the crop and a bug eats a little of its fruit, till it's pulled. Whoever pulls it first, its owner or another friend, gets a little XP and farm gold, and you get a little for it too. They'll see it was you.";
// (the problems that have come by now and aren't fixed: the pretend server knows them all; the page gets only these)
export const problemsCome = (plot, crop, now) => (plot.problems || []).filter((p) => !p.fixed && p.at <= progressAt(plot, crop, now) + 1e-9);
// (the fruit kept when a crop is harvested with `left` problems still there: whole fruit, the loss rounded half up)
export function careKept(fruit, left) {
  const pct = Math.min(LOSS_MAX_PCT, left * LOSS_PCT);
  return fruit - Math.round((fruit * pct) / 100);
}
// (what a fast bag would do now (stage 4a): 4 hours off, or all that's left; none on a ripe crop or under half an hour)
export function fastSkip(plot, crop, now) {
  const p = progressAt(plot, crop, now);
  const left = (1 - p) * growing(plot, crop);
  if (p >= 1 || left < FAST.least) return 0;
  return Math.round(Math.min(FAST.skip, left));
}
// (what a bag of fertiliser would do now: the rest of this stage, at most 4 hours; once a stage; nothing when ripe)
export function feedSkip(plot, crop, now) {
  const p = progressAt(plot, crop, now);
  if (p >= 1) return { skip: 0, stage: 4 };
  // (the stage by its growing, as the server's: a plant's next crop drawn young from its start still feeds by its growing)
  let stage = 0;
  STAGE_AT.forEach((at, i) => i < 4 && p >= at - 1e-9 && (stage = i));
  if ((plot.fed || 0) & (1 << stage)) return { skip: 0, stage };
  const rest = (STAGE_AT[stage + 1] - p) * growing(plot, crop);
  return { skip: Math.max(0, Math.min(FERTILISER_SKIP, rest)), stage };
}

// ----- Levels: the level rows (from the server) say the XP in all to reach each level -----
export function levelOf(xp, levels) {
  let row = levels[0];
  for (const r of levels) if (xp + 1e-9 >= r.total) row = r;
  return { level: row.level, into: xp - row.total, toNext: row.to_next };
}

// ----- The exchange's room: fills by the hour, saves up a week -----
export const roomNow = (room, at, perDay, now) => Math.min(perDay * SAVE_DAYS, room + (perDay * Math.max(0, now - at)) / 86400000);

// ----- Days: the farm's day is Sydney's (the quests' day), written as a date -----
const sydney = typeof Intl !== "undefined" ? new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Sydney", year: "numeric", month: "2-digit", day: "2-digit" }) : null;
export function farmDay(ms) {
  const parts = Object.fromEntries(sydney.formatToParts(new Date(ms)).map((p) => [p.type, p.value]));
  return parts.year + "-" + parts.month + "-" + parts.day;
}
const dayMs = (date) => Date.UTC(+date.slice(0, 4), +date.slice(5, 7) - 1, +date.slice(8, 10));
export const dayNumber = (date) => Math.round((dayMs(date) - dayMs(DAY_ZERO)) / 86400000);
export const addDays = (date, n) => new Date(dayMs(date) + n * 86400000).toISOString().slice(0, 10);
// (the days whose gifts and tasks still wait: the last week's, not before the farm was made)
export function savedDays(madeDay, today) {
  const days = [];
  for (let i = SAVE_DAYS - 1; i >= 0; i--) {
    const d = addDays(today, -i);
    if (d >= madeDay) days.push(d);
  }
  return days;
}
export const giftOf = (date) => GIFT_WEEK[((dayNumber(date) % 7) + 7) % 7];
// (the day's 3 tasks: harvest, plant, sell, the numbers by the day)
export function tasksOf(date) {
  const d = dayNumber(date);
  const m = (k) => (((d + k) % 3) + 3) % 3;
  const h = [4, 6, 6][m(0)];
  const p = [4, 6, 6][m(1)];
  const s = [10, 15, 20][m(2)];
  return [
    { n: 1, what: "harvest", target: h, words: "Harvest " + h + " crops" },
    { n: 2, what: "plant", target: p, words: "Plant " + p + " seeds" },
    { n: 3, what: "sell", target: s, words: "Sell " + s + " things" },
  ];
}
// (a task's progress: what you've done since its day began; counts: { "2026-12-22": { harvest: 3, … } })
export function taskProgress(task, date, counts) {
  let n = 0;
  for (const [day, c] of Object.entries(counts || {})) if (day >= date) n += c[task.what] || 0;
  return n;
}

// ----- The field: 4 plots wide, 6 deep, in four beds of 6 (2 across, 3 deep) in a 2 × 2 block -----
export function cellOf(plot) {
  const b = Math.floor(plot / 6);
  const s = plot % 6;
  return { bed: b, col: 2 * (b % 2) + (s % 2), row: 3 * Math.floor(b / 2) + Math.floor(s / 2) };
}

// ----- The field in 3D (tools/blender/models/farm_field.py, garden.farm_field): four farm beds in a 2 × 2 block, each
// 2 plots across and 3 deep (a plot 0.8 m), 0.8 m paths between; the same plots as the farm screen's (cellOf) -----
// (a growing crop's weeds and bugs, where they're drawn (the window and the 3D the same): weeds on the soil about its foot,
// in metres from the plot's middle (its front half mostly, clear of its mark); bugs on the plant: across its width and along
// its depth (shares of its half-size), up its height (a share). Five of each: as many as a crop can have (its own 2 and 3
// friends' tricks))
export const WEED_AT = [[0.25, -0.1], [-0.1, 0.25], [0.14, 0.1], [-0.24, 0.02], [0.02, -0.24]];
export const BUG_AT = [[-0.3, 0.2, 0.6], [0.35, -0.1, 0.4], [0.05, -0.35, 0.8], [-0.1, 0.35, 0.3], [0.3, 0.3, 0.75]];
export const FIELD = { width: 4.32, depth: 5.92, height: 0.27, soil: 0.18, plot: 0.8, bedX: 1.28, bedZ: 1.68 };
// (a plot's centre in the field's own metres, before it's turned: x across (left to right), z back to front)
export function spotOf(plot) {
  const b = Math.floor(plot / 6);
  const s = plot % 6;
  const x = (b % 2 ? 1 : -1) * FIELD.bedX + (s % 2 ? 0.5 : -0.5) * FIELD.plot;
  const z = (Math.floor(b / 2) ? 1 : -1) * FIELD.bedZ + (Math.floor(s / 2) - 1) * FIELD.plot;
  return { x, z };
}

// ----- The slanted field (stage 2c: GARDEN_FARM_PRD.md R1a): the farm window draws the field from one camera, as
// tools/blender/farm_sprites.py rendered it (its JSON's "field" says the same: tests/node/garden.mjs checks). Turned 45°
// with the field's front-right corner nearest you (a row of plots runs down to the right on the screen, a column down to
// the left: plot 1 at the top corner, plot 24 at the bottom), looking down `el`; its picture `w` × `h` metres, the
// field's middle (its foot) at `cx`, `cy` (shares of the picture)
export const FIELD_VIEW = { az: 45, el: 42, w: 8.0893, h: 5.4128, cx: 0.5, cy: 0.5 };
const RAD = Math.PI / 180;
// A point on the field (x across, z back to front, y up: its metres, as spotOf) to the picture (shares of its width
// and height)
export function slantAt(x, z, y = 0, v = FIELD_VIEW) {
  const a = v.az * RAD;
  const e = v.el * RAD;
  const right = Math.cos(a) * x - Math.sin(a) * z;
  const down = Math.sin(e) * (Math.sin(a) * x + Math.cos(a) * z) - Math.cos(e) * y;
  return { u: v.cx + right / v.w, v: v.cy + down / v.h };
}
// A point on the picture back to the field at height y (the soil's, by default): its x and z
export function fieldAt(u, vv, y = FIELD.soil, v = FIELD_VIEW) {
  const a = v.az * RAD;
  const e = v.el * RAD;
  const right = (u - v.cx) * v.w;
  const along = ((vv - v.cy) * v.h + Math.cos(e) * y) / Math.sin(e);
  return { x: Math.cos(a) * right + Math.sin(a) * along, z: -Math.sin(a) * right + Math.cos(a) * along };
}
// The plot at a point on the field, and how near its middle (0 at the middle, 1 at its edge: the larger of across and
// along), or null (a path, off the field). `slack` (stage H: a tap in 3D): a plot holding the point first, else the
// nearest plot up to `slack` metres away (a near miss onto a path), never outside the field
export function plotAt(x, z, slack = 0) {
  let best = null;
  for (let p = 0; p < MAX_PLOTS; p++) {
    const s = spotOf(p);
    const near = Math.max(Math.abs(x - s.x), Math.abs(z - s.z)) / (FIELD.plot / 2);
    if (near <= 1) return { plot: p, near };
    if (slack > 0 && (!best || near < best.near)) best = { plot: p, near };
  }
  if (!best || Math.abs(x) > FIELD.width / 2 || Math.abs(z) > FIELD.depth / 2) return null;
  return best.near <= 1 + slack / (FIELD.plot / 2) ? best : null;
}

// ----- The ranch (stage 5a1: GARDEN_FARM_PRD.md "The contract: stage 5"): the paddock's animals turn the trough's grass
// into goods, each at its own pace, while there's grass; one settle, the same in the numbers model, update 49's SQL and
// the pretend server (a Node and an SQL check: settling at any cut points gives exactly one settle's) -----
// (the paddock's level and first room; the trough's units: 60,000 to a grass, so each kind eats a whole number a second;
// a young animal grows up 3 days after it's bought; the paddock's price and the grass in its trough to start, a bale's
// grass and price: update 49's, the numbers model's (a Node check))
export const RANCH = { level: 15, room: 4, unit: 60000, grow: 3 * 86400, price: 720000, start: 30, bale: { grass: 12, price: 50000 }, paddock: { w: 4.8, d: 3.8 } }; // (the paddock about 5 × 4 m: the starter island has room for it and the big bed beside the field, in either order; 6 × 5 fitted only 15 m off, and 5 × 4 not with the big bed down first)
// (the ranch's kinds and names, from their own call (update 49; none before it: no ranch shown))
export const hasRanch = (rows) => Boolean(rows && rows.kinds && rows.kinds.length);
// (stage 5a2: room, bought in order, each 2 more places (4 at first, 10 at most), a thing you see in the paddock: the
// numbers model's (a Node check) and update 50's)
export const ROOMS = [
  { n: 1, name: "A bigger shelter", level: 18, add: 2, price: 410000 },
  { n: 2, name: "A hay barn", level: 26, add: 2, price: 440000 },
  { n: 3, name: "A second shelter", level: 34, add: 2, price: 550000 },
];
// ----- Stage 5b1: giant goods, acorns, the travelling merchant (GARDEN_FARM_PRD.md, "The contract: stage 5b") -----
// (a giant good: each good 1 in 50 when it's collected (the server's roll), sure when 74 of its kind in a row haven't been;
// it sells for 2 × its good and gives its kind's acorns (the rows' `acorns`): the numbers model's (a Node check))
export const GIANT_GOOD = { chance: 1 / 50, sure: 74, price: 2 };
export const giantGoodAverage = () => {
  let q = 1;
  let e = 0;
  for (let k = 1; k <= GIANT_GOOD.sure; k++) {
    const p = k === GIANT_GOOD.sure ? 1 : GIANT_GOOD.chance;
    e += k * q * p;
    q *= 1 - p;
  }
  return e;
};
// (brushes: update 57's there: the brushed odds said too, the average the friendless one)
export const giantGoodWords = (brushes) => (brushes ? "Each good 1 in " + Math.round(1 / GIANT_GOOD.chance) + "; a good made after a friend's brush 1 in " + Math.round(1 / BRUSH.chance) + ". Without brushes, on average about 1 in " : "Each good 1 in " + Math.round(1 / GIANT_GOOD.chance) + ". On average about 1 in ") + Math.round(giantGoodAverage()) + ": the " + GIANT_GOOD.sure + "th of a kind without one always is.";
// ----- Stage 5c1: friends on the ranch: brushing and feeding (GARDEN_FARM_PRD.md, "The contract: stage 5c") -----
// (a good made after a friend's brush: 1 in 25 giant; the brushing friend's share: one of a kind's goods every 20 brushes
// of it; the feeding friend's: a thank-you egg every 10 grass; XP each brush and each grass (hundredths): the numbers
// model's (a Node check))
export const BRUSH = { chance: 1 / 25, shareEvery: 20, eggEvery: 10, xp: 0.25, feedXp: 0.1 };
// ("the next egg it makes" (every kind's word: a pig finds, a cow gives); kind: the animal's row)
const goodOne = (k) => (k && k.good_name ? goodWord(k, 1) : "good");
export const brushedWords = (by, k) => "Brushed by " + (by === "A friend" ? "a friend" : by) + ": the next " + goodOne(k) + " it makes has a 1 in " + Math.round(1 / BRUSH.chance) + " chance of coming out giant";
export const boostedWords = (n, k) => (k && k.good_name ? goodsWords(k, n) : n + (n === 1 ? " good" : " goods")) + " with a 1 in " + Math.round(1 / BRUSH.chance) + " chance, ready to collect";
// (the shares: n brushes of a kind (or grass) so far toward the next)
export const brushShareWords = (n, k) => { const left = BRUSH.shareEvery - (Number(n || 0) % BRUSH.shareEvery); return left + " more " + (k ? k.name.toLowerCase() : "") + (left === 1 ? " brush" : " brushes") + " for " + (/^[aeiou]/.test(goodOne(k)) ? "an " : "a ") + goodOne(k) + " of your own"; };
// (update 57 there: the ranch's answer says so)
export const hasBrushes = (ranch) => Boolean(ranch && ranch.brushes);
export const feedShareWords = (n) => { const left = BRUSH.eggEvery - (Number(n || 0) % BRUSH.eggEvery); return left + " more grass for a thank-you egg"; };
export const giantGoodSureIn = (since) => Math.max(1, GIANT_GOOD.sure - Number(since || 0)); // (goods of that kind till a sure giant)
export const hasGiantGoods = (rows) => Boolean(rows && rows.kinds && rows.kinds.some((k) => k.acorns !== undefined && k.acorns !== null)); // (update 51's)
// (stage 5c3: update 61 there: the kinds carry their own XP (a mosquito's reward))
export const hasMosquitoes = (rows) => Boolean(rows && rows.kinds && rows.kinds.some((k) => k.xp !== undefined && k.xp !== null));
// (the travelling merchant: by the days you open your farm from when you have the paddock (the server counts them), here
// on 2 of every 3; each visit's rare seed fixed when it starts (the server's), the visit's crop by a fixed turn over your
// open crops (as the week's gift's), for acorns)
export const MERCHANT = { every: 3, stays: 2, rareAcorns: 90, stay: 48, gapMin: 12, gapMax: 72 }; // (stage M: by the clock (hours); every and stays: 5b1's days, before update 53)
export const merchantDay = (days, countedOn, today) => Number(days || 0) + (countedOn === today ? 0 : 1); // (today counted if not yet)
export const merchantVisit = (p) => ({ here: (p - 1) % MERCHANT.every < MERCHANT.stays, visit: Math.floor((p - 1) / MERCHANT.every) });
export const merchantSeed = (visit, level, crops) => rareCropOf(visit * 7, level, crops);
// (stage M: the merchant by the clock: the answer's `here` while it's here, with its `until` (the server's time; never
// shown: no countdown) for the page to read the farm again then; a buy honoured for 10 minutes after it goes; the words)
export const MERCHANT_GRACE = 600;
export const merchantHere = (m, nowMs) => Boolean(m && m.here && m.until && nowMs < Date.parse(m.until));
export const merchantWords = (here) => (here ? "Here now. Each visit lasts two days." : "Away for now: it comes back at a random time, usually within about 3 days, never straight after a visit. Everything it sells comes round again.");
// ----- Stage 5b2: the paddock's decorations (the rows: farm_decoration_kinds, the numbers model's): each opening at an
// animal's level, bought once from the merchant for acorns and eggs or duck eggs; one a visit in turn -----
export const decorationsOf = (rows) => (rows && rows.decorations ? rows.decorations.slice().sort((a, b) => a.sort - b.sort) : []);
// (the turn: of `open` (the decorations open to your level, in order) the ones not in `had`, the first after `after`
// (round again from the first; none: the first), never `other` while another is left; null: none left. A visit's is
// fixed when it starts, its next then too: decoTurn(open, had, this one, this one). One rule with the SQL's
// farm_deco_after and the numbers model's; `all`: every decoration, to find `after`'s place)
export function decoTurn(open, had, after, other, all = open) {
  const left = open.filter((d) => !had.includes(d.id));
  const pool = other && left.length > 1 ? left.filter((d) => d.id !== other) : left;
  if (!pool.length) return null;
  const at = after ? (all.find((d) => d.id === after) || {}).sort : undefined;
  return (at === undefined ? pool[0] : pool.find((d) => d.sort > at) || pool[0]).id;
}
// ("60 acorns and 12 eggs"; kinds: the ranch's animal rows, for the goods' name)
export function decoWords(d, kinds) {
  const k = (kinds || []).find((x) => x.good === d.good);
  return d.acorns + " acorns and " + (k ? goodsWords(k, d.goods) : d.goods + " goods");
}
// ----- Stage 5b3a: the merchant's wares (farm things for Build, earned by play: decision 0012): the rows' kinds this page
// knows (`thing`, and stage 5b3b's `look`), the turn decoTurn's, the words for where one is -----
export const WARE_KINDS = ["thing", "look"];
export const waresOf = (rows) => (rows && rows.wares ? rows.wares.filter((x) => WARE_KINDS.includes(x.kind)).slice().sort((a, b) => a.sort - b.sort) : []);
export const wareTurn = decoTurn;
// ----- Stage 5b3b: the rare looks: a ware of kind `look` (its item the animal's kind: "animal.chicken"), a young animal
// of that kind with its own colouring (the same goods at the same pace), bought once for its acorns and its kind's own
// farm-gold price, outside the 30 animals' cap (ANIMAL_CAP ordinary ones; at most 36 in all); an animal's `look` the
// ware's id -----
export const ANIMAL_CAP = 30;
export const isLook = (x) => Boolean(x && x.kind === "look");
export const lookKind = (x) => (isLook(x) ? String(x.item).replace(/^animal\./, "") : null);
// (stage 7c2a: an animal's slot in its picture (animal_pics.py): 0 its own colours, 1 a coat (the New Year coat, put on
// a sheep you have), 2 its merchant look (half-way up, where a page from before 7c2 finds it too); a coat over a look)
export const lookSlot = (animal) => (animal && animal.coat ? 1 : animal && animal.look ? 2 : 0);
export const lookOf = (rows, animal) => (animal && animal.look && rows && rows.wares ? rows.wares.find((x) => x.id === animal.look && isLook(x)) || null : null);
export const ordinaryCount = (animals) => (animals || []).filter((a) => !a.look).length; // (the ones the cap counts)
// (a look's gold: its kind's own price (kinds: the ranch's animal rows); null when the kind's unknown)
export function lookGold(x, kinds) {
  const k = (kinds || []).find((y) => y.kind === lookKind(x));
  return k ? Number(k.price) : null;
}
// ("120 acorns and 410,000 farm gold"; a thing's: its acorns and goods)
export function wareWords(x, kinds) {
  if (!isLook(x)) return decoWords(x, kinds);
  const g = lookGold(x, kinds);
  return x.acorns + " acorns" + (g === null ? "" : " and " + full(g) + " farm gold");
}
// (an animal's picture's cell in the farm's sheet: "animal.chicken", a look's "animal.chicken~speckled_hen"; a look's
// ware alone: lookCell(x))
export const animalCell = (a) => "animal." + a.kind + (a.coat ? "~" + a.coat : a.look ? "~" + a.look : ""); // (stage 7c2a: a coat over a look)
export const lookCell = (x) => "animal." + lookKind(x) + "~" + x.id;
// (what an animal is, in a word or two: "Speckled hen", "Chicken")
export function animalKindName(a, rows) {
  const look = lookOf(rows, a);
  if (look) return look.name;
  const k = animalsOf(rows).find((y) => y.kind === a.kind);
  return k ? k.name : String(a.kind || "Animal");
}
// (a look's own words when you have it already: "You have the speckled hen already.")
export const lookHadWords = (x) => "You have the " + String(x.name).toLowerCase() + " already.";
// (where a ware is: m the merchant's answer (null: no paddock), level yours; left the wares you haven't got)
export function wareWhere(ware, m, level, left) {
  if (!m) return "The travelling merchant comes once you have the paddock (level 15).";
  if (Number(ware.level) > Number(level)) return "From level " + ware.level + ".";
  if (m.here && m.ware && m.ware.ware === ware.id) return "Here now.";
  if (m.ware_next && m.ware_next.ware === ware.id) return "Its next visit brings it.";
  return "Comes round within " + left + (left === 1 ? " visit." : " visits.");
}
// (left: the decorations you haven't got, open or not: each one comes round within that many visits)
export const decoRoundWords = (left) => "Each decoration comes round in turn: back within " + left + (left === 1 ? " visit." : " visits.");
// (room shown only once update 50's there: its kinds in the rows (49 has chicken and duck only))
export const hasRoom = (rows) => animalsOf(rows).length > 2;
export const roomOf = (n) => RANCH.room + ROOMS.slice(0, n).reduce((t, r) => t + r.add, 0); // (the paddock's places with n steps bought)
export const nextRoom = (n) => ROOMS[n] || null;
export const roomStep = (places) => Math.max(0, Math.min(ROOMS.length, Math.round((Number(places) - RANCH.room) / 2))); // (the steps bought, from the places)
// (an animal's name in the plural: "chickens", "sheep"; its goods counted: "1 egg", "3 eggs", "1 wool bundle" (every
// good's name a plural ending in "s": a Node check))
export const animalsWord = (k) => (/sheep$/i.test(k.name) ? k.name.toLowerCase() : k.name.toLowerCase() + "s");
export const goodWord = (k, n) => (n === 1 ? k.good_name.toLowerCase().replace(/s$/, "") : k.good_name.toLowerCase());
export const goodsWords = (k, n) => n + " " + goodWord(k, n);
// ----- Stage 5c3: a cloud of mosquitoes on an animal (its times whole seconds, as grown_at; G its kind's seconds a good):
// "time" (wave it off by T + G/4), "held" (slowing it to half pace), "gone" (its time a good over), "waved"; none: null -----
export function cloudState(a, k, nowSec) {
  if (!a || a.mosquito_at === null || a.mosquito_at === undefined) return null;
  if (a.mosquito_pulled !== null && a.mosquito_pulled !== undefined) return "waved";
  const G = Number(k.every);
  if (nowSec >= a.mosquito_at + G) return "gone";
  return nowSec < a.mosquito_at + Math.floor(G * MOSQUITO.window) ? "time" : "held";
}
// (what it makes, in words: "laying eggs", "making milk": the kind's good)
const making = (k) => (/egg/.test(k.good) ? "laying" : "making " + goodWord(k, 2).replace(/ (bottles|bundles)$/, ""));
// (its words on the animal's card: the owner's (who sent it, "a friend" when blocked), its sender's, a visitor's; now: the
// farm's clock in ms (ctx.now()), shown on the device's as every farm time)
export function cloudWords(a, k, now) {
  const st = cloudState(a, k, Math.floor(now / 1000));
  if (st !== "time" && st !== "held") return "";
  const until = (a.mosquito_at + Math.floor(Number(k.every) * MOSQUITO.window)) * 1000;
  const by = a.mosquito_by && a.mosquito_by !== "A friend" ? a.mosquito_by : null;
  if (a.mosquito_mine) return st === "time" ? "Your mosquitoes: they have till " + clockWords(until, now) + " to wave them off before " + a.name + " slows down." : "Your mosquitoes are slowing " + a.name + " to half pace till they're waved off.";
  if (st === "time") return (by ? "Mosquitoes from " + by : "Mosquitoes from a friend") + ": waving them off by " + clockWords(until, now) + " keeps " + a.name + " eating and " + making(k) + " at full pace. Waving them off gives you XP and farm gold.";
  return (by ? by + "'s mosquitoes are" : "A friend's mosquitoes are") + " slowing " + a.name + " to half pace: wave them off to stop that (you still get XP and farm gold).";
}
export const MOSQUITO_SHOP_WORDS = "A joke on a friend: if they don't wave them off within a quarter of their animal's time a good, it eats and makes its goods at half pace for a while. You both get a little for it. They'll see it was you.";
export const MOSQUITO_SHOP_WORDS_70 = "A joke on a friend: if nobody waves them off within a quarter of their animal's time a good, it eats and makes its goods at half pace for a while. Whoever waves them off first, its owner or another friend, gets a little XP and farm gold, and you get a little for it too. They'll see it was you."; // (update 70)
export const animalsOf = (rows) => (rows && rows.kinds ? rows.kinds.slice().sort((a, b) => a.sort - b.sort) : []);
export const kindRates = (rows) => Object.fromEntries(animalsOf(rows).map((k) => [k.kind, { eats: Number(k.eats), every: Number(k.every) }]));
export const grownAt = (boughtSec) => boughtSec + RANCH.grow;
// (a young animal's time to grown, in words that change at most hourly: "in 2 days", "in 5 h", "in under an hour")
export function grownIn(seconds) {
  if (seconds >= 36 * 3600) return "in " + Math.round(seconds / 86400) + " days";
  if (seconds >= 20 * 3600) return "in a day";
  if (seconds >= 3600) return "in " + Math.round(seconds / 3600) + " h";
  return "in under an hour";
}
export const namesOf = (rows) => (rows && rows.names ? rows.names.slice() : []);
// (empty, as the words, the window's picture and the 3D hay all say it: under a grass left, and that gone within the
// hour or nobody eating it (a settled state))
export function troughEmpty(state, kinds, now) {
  const lasts = troughLasts(state, kinds, now);
  return state.trough < RANCH.unit && (lasts < 3600 || lasts === Infinity);
}
// (the trough in words: "Grass for about 3 days", "about 5 hours", "Trough empty: grow grass to fill it"; never hungry)
export function troughWords(state, kinds, now) {
  const lasts = troughLasts(state, kinds, now);
  if (troughEmpty(state, kinds, now)) return "Trough empty: grow grass to fill it";
  if (lasts === Infinity) return "Grass for when they're grown (" + Math.floor(state.trough / RANCH.unit) + " grass)";
  if (lasts >= 36 * 3600) return "Grass for about " + Math.round(lasts / 86400) + " days";
  if (lasts >= 20 * 3600) return "Grass for about a day";
  return "Grass for about " + Math.max(1, Math.round(lasts / 3600)) + (Math.round(lasts / 3600) === 1 ? " hour" : " hours");
}
// state: { trough (units), settled_at (whole seconds), trough_out (whole seconds or null: when it last ran out),
//   animals: [{ id, kind, grown_at (whole seconds), place: "paddock" | "meadow", progress (seconds toward its next good),
//   goods (kept till collected), brushed_by (stage 5c1: a friend's waiting brush, or null), boosted (goods made after a
//   brush, not yet collected); stage 5c3: mosquito_at, mosquito_pulled (whole seconds or null: a cloud's), half (0 or 1:
//   a held animal's odd second) }] }; kinds: { kind: { eats (units a second, whole, at least 1), every (seconds a good) } };
// now: seconds (whole or not: settled to its whole second). Returns the settled state (a copy).
// In pieces, each ending where something changes: a young animal in the paddock grows up, or the trough empties (at the
// last whole second it can feed everyone eating; what's left, less than a second's eating, stays). Grown animals in the
// paddock eat; young ones and the meadow's don't. Once it's empty nobody eats again till it's fed (stage 5c3: enforced, a
// settle starting with it out eats nothing). Stage 5c3: a cloud put on at T holds from T + G/4 (G its kind's seconds a
// good) till it's waved off or T + G: the animal eats and makes goods at half pace (its seconds in pairs).
// (stage 5c3: mosquitoes, as weeds and bugs (TRICK's times and shares, the numbers model's: a Node check), timed by an
// animal's seconds a good)
export const MOSQUITO = { window: TRICK.window, speed: TRICK.speed };

// ----- Stage 6a1 (update 63): pet trips (the numbers model's TRIP: a Node check). Your farm's home island's pet goes,
// with a bag packed from your warehouse (its worth by the length: the server's farm_trip_bags); a postcard for every
// `card` hours away; never a duplicate till every open postcard is found -----
export const TRIP = {
  level: 10,
  lengths: [
    { id: "short", hours: 2, words: "back in a couple of hours" },
    { id: "night", hours: 10, words: "overnight" },
    { id: "day", hours: 20, words: "once a day" },
  ],
  share: 0.08,
  card: 10,
  cards: 6,
  setGems: 10,
  quiet: 14, // (stage 6b1: a souvenir every 14 finds with nothing new between)
  packet: 1, // (stage 6b2: seeds a packet)
  spareEvery: 4, // (stage 6b2: every 4th plain find still a spare postcard)
  berryHours: 2, // (stage 6t: a travel berry for each 2 hours away)
  harvest: 20, // (stage 6t: travel berries a harvest, whatever the soil)
  rareEvery: 100, // (stage 6t: a trip's rare seed chance: its hours ÷ 100)
  rareSure: 200, // (stage 6t: never more than 200 trip-hours without one)
  joinShare: 0.3, // (stage 6c2: a friend joins within the first 30% of the trip's time)
  inviterGold: 1.5, // (stage 6c2: the inviter's gold once a friend's joined)
  joinerGold: 0.5, // (stage 6c2: the joiner's: half a trip's at their own level, for the hours away)
  joinerRare: 0.5, // (stage 6c2: the joiner's rare-seed chance, half)
};
export const PET_WORDS = { cat: "cat", dog: "dog", bunny: "bunny" };
// (update 63 there? The rows carry the places)
export const hasTrips = (rows) => Boolean(rows && Array.isArray(rows.places) && rows.places.length);
// (what may go in a bag: ordinary crops and ranch goods, plain: never lucky, rare, golden, giant, precious, a special
// plant's or the guard's, never grass or seeds; crops: the rows' crops)
export function packable(name, crops) {
  const it = itemOf(name);
  if (!it) return false;
  if (it.kind === "goods") return !it.giant;
  if (it.kind !== "produce" || it.rare || it.luck) return false;
  const c = (crops || []).find((x) => x.id === it.crop);
  return Boolean(c && !c.special && c.sell > 0);
}
// (a thing's worth in the bag: its sell (a crop's row, or a kind's good))
export function snackWorth(name, crops, kinds) {
  const it = itemOf(name);
  if (!it) return 0;
  if (it.kind === "goods") return Number(((kinds || []).find((k) => k.good === "goods." + it.good) || {}).sell || 0);
  return Number(((crops || []).find((c) => c.id === it.crop) || {}).sell || 0);
}
// (the bag filled for you: from what you hold most of, each thing as few as make up the worth; held: { item: count })
export function fillBag(worth, held, crops, kinds) {
  const list = Object.entries(held || {}).filter(([k, n]) => n > 0 && packable(k, crops) && snackWorth(k, crops, kinds) > 0)
    .sort((a, b) => b[1] * snackWorth(b[0], crops, kinds) - a[1] * snackWorth(a[0], crops, kinds) || (a[0] < b[0] ? -1 : 1));
  const bag = {};
  let got = 0;
  for (const [k, n] of list) {
    if (got >= worth) break;
    const w = snackWorth(k, crops, kinds);
    const take = Math.min(n, Math.ceil((worth - got) / w));
    if (take > 0) (bag[k] = take), (got += take * w);
  }
  return { bag, worth: got, enough: got >= worth };
}
export const bagWorth = (bag, crops, kinds) => Object.entries(bag || {}).reduce((t, [k, n]) => t + n * snackWorth(k, crops, kinds), 0);
// (the trip in words: "Away on a trip to Pebble Bay: back about 6:10 pm", "back tomorrow about 7:00 am"; home: "Home
// from Pebble Bay"; off: the farm's clock against the device's, as clockWords)
export function tripWords(trip, nowMs, places, off) {
  if (!trip) return "";
  const back = Date.parse(trip.back_at);
  const place = ((places || []).find((p) => p.id === trip.place) || {}).name;
  if (nowMs >= back) return place ? "Home from " + place : "Home from its trip";
  return "Away on a trip" + (place ? " to " + place : "") + ": back " + aboutWords(back, nowMs, off);
}
// ("about 7 pm", "tomorrow about 7 pm", "Friday about 7 pm": to ten minutes; stage 6c2's words share it)
export function aboutWords(ms, nowMs, off) {
  const round = Math.round(ms / 600000) * 600000;
  return clockWords(round, nowMs, off === undefined ? nowMs - Date.now() : off).replace(/^tomorrow at /, "tomorrow about ").replace(/^([A-Z][a-z]+day) at /, "$1 about ").replace(/^(\d)/, "about $1");
}
// (its homecoming card's words: "Your cat's back from Pebble Bay!")
export const backWords = (pet, placeName) => "Your " + (PET_WORDS[pet] || "pet") + "'s back from " + (placeName || "its trip") + "!";
// (a postcard's picture: its place, number and the pet in it)
export const postcardPicture = (card, pet) => "postcards/" + card.replace(".", "_") + "_" + (PET_WORDS[pet] ? pet : "cat") + ".webp";
// ----- Stage 6b2 (update 66): travel crops: one from each place, their seeds only from trips (held as seeds are, planted
// from them); never for sale; sold at the same price for all eight, by your level (the server's farm_travel_prices) -----
// (update 66 there? The rows carry the prices)
export const hasTravel = (rows) => Boolean(rows && Array.isArray(rows.travelPrices) && rows.travelPrices.length);
export const travelOf = (rows) => ((rows && rows.crops) || []).filter((c) => c.special === "travel").sort((a, b) => a.sort - b.sort);
export function travelPrice(rows, level, crop) {
  const r = ((rows && rows.travelPrices) || []).find((x) => Number(x.level) === Number(level));
  return r ? Number(r.sell) : Number((crop && crop.sell) || 0);
}
// (a crop's price in the warehouse: a travel crop's by your level, any other its own)
export const sellPriceOf = (crop, rows, level) => (crop && crop.special === "travel" ? travelPrice(rows, level, crop) : crop && crop.special === "event" ? eventPriceOf(rows, crop, level).sell : Number((crop && crop.sell) || 0)); // (stage 7c1: an event crop's by your level too)
const oneOf = (rows, id) => { const c = ((rows && rows.crops) || []).find((x) => x.id === id); return c ? c.one || c.name.toLowerCase() : "travel"; };
// ("a packet of sea kale seeds", "2 packets of cloudberry seeds": the packets a trip brought, by crop)
export function packetWords(rows, seeds) {
  const by = new Map();
  for (const x of seeds || []) by.set(x.crop, (by.get(x.crop) || 0) + 1);
  return [...by].map(([id, n]) => (n === 1 ? "a packet of " : n + " packets of ") + oneOf(rows, id) + " seeds");
}
// (a held travel seed's words in the seed picker: "2 sea kale seeds from your pet's trips")
export const travelSeedWords = (rows, crop, n) => n + " " + oneOf(rows, crop.id) + (n === 1 ? " seed" : " seeds") + " from your pet's trips";
// (the level-up card's new seeds: those for sale, the precious and giants opening; never a special plant (its own line),
// grass (the ranch's line), a travel crop (only from trips) or an event's (only while it's on: 7c1's review))
export const newSeedsAt = (rows, from, to) => ((rows && rows.crops) || []).filter((c) => (c.for_sale || (c.special && c.special !== "plant" && c.special !== "feed" && c.special !== "travel" && c.special !== "trip" && c.special !== "event")) && c.level >= from && c.level <= to)
  .map((c) => c.name + (c.special === "precious" ? " (precious)" : c.special === "giant" ? " (for the big bed)" : ""));
// ----- Stage 6b1 (update 65): souvenirs: each place's three keepsakes (the album's shelf) and its thing (an island thing
// earned by play, in Build). A trip brings one when it's due, after the place's postcards (the server rolls them) -----
// (update 65 there? The rows carry the souvenirs: the one sign)
export const hasShelf = (rows) => Boolean(rows && Array.isArray(rows.souvenirs) && rows.souvenirs.length);
export const souvenirsOf = (rows, place) => ((rows && rows.souvenirs) || []).filter((x) => x.place === place).sort((a, b) => a.sort - b.sort);
export const souvenirPicture = (id) => "souvenirs/" + id + ".webp";
// (what the homecoming brought, in words: "It brought a snow globe." / "It brought a snow globe and 2 postcards."; stage
// 6b2: "… a packet of sea kale seeds")
export function broughtWords(rows, cards, souvenirs, seeds) {
  const n = (cards || []).length;
  const parts = (souvenirs || []).map((id) => ((rows && rows.souvenirs) || []).find((x) => x.id === id)).filter(Boolean).map((x) => x.one);
  parts.push(...packetWords(rows, seeds));
  if (n) parts.push(n === 1 ? "a postcard" : n + " postcards");
  if (!parts.length) return "";
  return " It brought " + (parts.length === 1 ? parts[0] : parts.slice(0, -1).join(", ") + " and " + parts[parts.length - 1]) + ".";
}
// (a shelf tile's words: found, its line; not found, said kindly; a thing: where it is)
export const shelfBlankWords = (pet) => "Not found yet: your " + (PET_WORDS[pet] || "pet") + " will bring it home one day";
export const SHELF_THING_WORDS = "On your island: Build, Outdoors, Garden";
// (Build's words for a locked souvenir thing: rows the farm's (null: not read yet), level yours (null: no farm))
export function souvenirWhere(rows, item, level) {
  const x = ((rows && rows.souvenirs) || []).find((s) => s.item === item);
  if (!x) return "It comes with pet trips on your farm.";
  const p = ((rows && rows.places) || []).find((q) => q.id === x.place);
  if (p && level !== null && level !== undefined && Number(p.level) > Number(level)) return "Your pet brings it home from " + p.name + ", which opens at level " + p.level + ".";
  return "Your pet brings it home from " + (p ? p.name : "its trips") + ", once that place's postcards are all found.";
}
// ----- Stage 6t (update 68): travel food: no bag; a trip takes a travel berry for each 2 hours away (grown from the
// travelling merchant's seed, one each visit); it brings back gold and, by chance, a rare seed -----
export const TRIP_FOOD = "fruit.travel_berry";
// (update 68 there? The trip says so: the one sign)
export const hasFood = (data) => Boolean(data && data.trip && data.trip.food === true);
export const foodOf = (hours) => Math.ceil(hours / TRIP.berryHours);
// (a crop's fruit sum: travel berries never × the soil (their own fruit less care))
export const cropBase = (crop, tier, problems) => baseOf(crop.fruit, crop.special === "trip" ? 0 : tier, problems);
export const berriesWords = (n) => (n === 1 ? "1 travel berry" : full(n) + " travel berries");
export const heldBerriesWords = (n) => (n ? "You have " + berriesWords(n) + "." : "You have no travel berries yet.");
export const shortBerriesWords = (need, have) => "Your pet needs " + berriesWords(need) + " for that trip: you have " + (have || "none") + ".";
// ("About 1 in 5 day trips brings a rare seed": a trip's chance its hours ÷ 100)
const LENGTH_TRIPS = { short: "short trips", night: "overnight trips", day: "day trips" };
export const rareChanceWords = (length) => {
  const L = TRIP.lengths.find((x) => x.id === length) || TRIP.lengths[2];
  return "About 1 in " + Math.round(TRIP.rareEvery / L.hours) + " " + LENGTH_TRIPS[L.id] + " brings a rare seed.";
};
// (no berries: where they come from, before the paddock and after)
export const whereBerriesWords = (paddock, together) => together && !paddock ? "Your pet travels on travel berries, grown from the travelling merchant's seed (it comes once you have the paddock, from level 15), or joins a friend's trip for free when they invite it." : paddock ? "The travelling merchant brings a travel berry seed each visit: plant it, and its berries take your pet travelling." : "Your pet travels on travel berries, grown from the travelling merchant's seed. The merchant comes once you have the paddock (from level 15, the Shop's Ranch part).";
// (the homecoming card's: "+1,200 farm gold", "and a rare seed!")
export const tripGoldWords = (gold) => (Number(gold) > 0 ? " +" + full(Number(gold)) + " farm gold" : "");
export const rareSeedWords = (rows, crop) => {
  const c = ((rows && rows.crops) || []).find((x) => x.id === crop);
  return crop ? (c ? " And a rare " + (c.one || c.name.toLowerCase()) + " seed!" : " And a rare seed!") : "";
};
// (the merchant's line)
export const BERRY_SEED_WORDS = "A travel berry seed: one each visit, for your pet's trips.";
export const berryWaitingWords = (n, had) => (n > 1 ? "Two waiting: this visit's and last visit's." : n === 1 ? (had ? "One waiting from last visit." : "One this visit.") : "You've had this visit's seed.");
// (the change's card, once)
export const TRIP_NEWS_WORDS = "Trips need travel berries now, not snacks: the travelling merchant brings their seed.";
// ----- Stage 6c2 (update 71): trips together (the PRD's "6c2 rewritten for travel food"; the numbers model's TRIP: a
// Node check). Inviting: overnight and once-a-day trips; joining: free, in the first 30% of the trip's time; the
// inviter's gold 1.5 ×, the joiner's half a trip's at their level for the hours away and half the rare chance -----
// (update 71 there? The trip says so: the one sign)
export const hasTogether = (data) => Boolean(data && data.trip && data.trip.together === true);
export const canInvite = (length) => length === "night" || length === "day";
// (the joiner's gold: half a once-a-day trip's worth at their level, for the whole hours away, as the server's)
export const joinGold = (dayWorth, hours) => Math.round((TRIP.joinerGold * Number(dayWorth) * Math.floor(hours)) / 20);
// (the last moment to join: the trip's start and 30% of its time)
export const joinBy = (started, backAt) => started + TRIP.joinShare * (backAt - started);
const petW = (pet) => PET_WORDS[pet] || "pet";
export const inviteWords = (name, theirPet, myPet, placeName, by, back, now) => name + "'s " + petW(theirPet) + " invites your " + petW(myPet) + " on a trip to " + placeName + ": join by " + clockWords(by, now) + ", back " + aboutWords(back, now) + ".";
export const joinWords = (myPet, name, theirPet, back, gold, now) => "Free: your " + petW(myPet) + " comes home with " + name + "'s " + petW(theirPet) + " " + aboutWords(back, now) + ", with about " + full(gold) + " farm gold and a small chance of a rare seed.";
export const goWithWords = (name) => name + "'s pet can join if the place your pet goes to is open to them.";
export const awayWithWords = (myPet, placeName, name, theirPet) => "Your " + petW(myPet) + "'s at " + placeName + " with " + name + "'s " + petW(theirPet) + ".";
export const invitedWords = (name) => "You invited " + name + "'s pet: it can join for a while after your pet sets off.";
export const notOpenWords = (placeName, name, myPet) => placeName + " isn't open to " + name + " yet: your " + petW(myPet) + " went on its own.";
export const TOGETHER_HOME_WORDS = " And a postcard of you both!";
export const togetherTileWords = (myPet, name, theirPet, placeName) => "Your " + petW(myPet) + " and " + name + "'s " + petW(theirPet) + " at " + placeName;
export const beenWithWords = (placeName, names) => "Been to " + placeName + " with " + names.join(", ");
export const TOGETHER_NOT_FOUND = "Travel with a friend's pet to find it";
// (a place's together picture: its two pets in a fixed order, so each pair is one picture whoever invited)
export function togetherPicture(place, a, b) {
  const [x, y] = [a, b].map((p) => (PET_WORDS[p] ? p : "cat")).sort();
  return "together/" + place + "_" + x + "_" + y + ".webp";
}
// ----- Stage 6c1 (update 67): swapping spare postcards with real friends (the numbers model's SWAP: a Node check). A
// spare: a postcard found more than once (its copies n − 1); one of yours for one of theirs, from any place; an offer
// lapses by itself after SWAP.days -----
export const SWAP = { days: 3, keep: 7 };
// (update 67 there? The trip says so: the one sign)
export const hasSwaps = (data) => Boolean(data && data.trip && data.trip.swaps === true);
// (the album's spares: card → its spare copies, only those with one or more)
export const spareCopies = (album) => Object.fromEntries((album || []).filter((x) => Number(x.n) >= 2).map((x) => [x.card, Number(x.n) - 1]));
// ("Starry Dunes 5")
export function cardName(rows, id) {
  const c = ((rows && rows.postcards) || []).find((x) => x.id === id);
  const p = c && ((rows && rows.places) || []).find((x) => x.id === c.place);
  return c ? (p ? p.name : "A place") + " " + c.n : "a postcard";
}
// (Offer's question: "Offer your Snowcap Village 3 for Mia's Starry Dunes 5?")
export const offerWords = (rows, give, take, name) => "Offer your " + cardName(rows, give) + " for " + name + "'s " + cardName(rows, take) + "?";
// (an offer in words, as its state reads to you (mine: you made it); gems: yours from it)
export function swapWords(rows, o) {
  const give = cardName(rows, o.give);
  const take = cardName(rows, o.take);
  const name = o.name || "a friend";
  const Name = name.replace(/^a /, "A ");
  const gems = Number(o.gems || 0) ? " And " + o.gems + " gems: a place's postcards all found!" : "";
  if (o.mine) {
    if (o.state === "swapped") return Name + " swapped: " + take + " is yours." + gems;
    if (o.state === "declined") return Name + " kept their cards this time.";
    if (o.state === "gone") return goneWords(rows, o.went);
    if (o.state === "lapsed") return "Your offer to " + name + " (" + give + " for " + take + ") ran out.";
    return "You offered " + name + " " + give + " for " + take + ".";
  }
  if (o.state === "swapped") return "You swapped with " + name + ": " + give + " is yours." + gems;
  if (o.state === "declined") return "You kept your " + take + ".";
  if (o.state === "gone") return goneWords(rows, o.went);
  if (o.state === "lapsed") return Name + "'s offer ran out.";
  return Name + " offers " + give + " for your " + take + ".";
}
// (a swap that couldn't happen: "Starry Dunes 5 already went to another friend" (which card, when known))
export const goneWords = (rows, went) => (went ? cardName(rows, went) : "One of those postcards") + " already went to another friend.";
export const NEW_FOR_YOU = "new for you";
export const newForWords = (name) => "new for " + (name || "them");
export const hasItWords = (name) => (name ? name + " has" : "They have") + " this one already";
// (a card a friend gave you: "from Sam", or "from a friend" (no longer friends, or the account's gone))
export const givenWords = (x) => (x && x.given ? "from " + (x.given_by || "a friend") : "");
// (the album's peek at a place above your level with postcards found by swaps)
export const peekWords = (p) => p.name + ": opens at level " + p.level + ".";
export const peekGemsWords = (p, got, all) => (got === all ? "All " + all + " found: its " + p.gems + " gems come at level " + p.level + "." : got + " of " + all + " found, from friends.");
// (a level-up that opens a place whose postcards were all found already: its gems)
export const placeOpenWords = (rows, set) => possessive((((rows && rows.places) || []).find((p) => p.id === set.place) || { name: "A place" }).name) + " postcards were all found already: " + set.gems + " gems!";
const possessive = (name) => name + (/s$/.test(name) ? "'" : "'s");
export function ranchSettle(state, kinds, now) {
  const end = Math.floor(now);
  const s = { trough: state.trough, settled_at: state.settled_at, trough_out: state.trough_out === undefined ? null : state.trough_out, animals: state.animals.map((a) => Object.assign({}, a)) };
  let t = s.settled_at;
  if (!(end > t)) return s;
  // (stage 5c3: the trough out at the start: nobody eats till it's fed (every feed clears trough_out), so a hold that
  // lowers eating later never lets anyone eat again: one settle or many, the same. Only once the server's update 61 is
  // there (its animals carry `half`), so an older server's settle and this one agree)
  if (s.trough_out !== null && s.animals.some((a) => a.half !== undefined)) {
    s.settled_at = end;
    return s;
  }
  const paddock = s.animals.filter((a) => a.place === "paddock");
  // (stage 5c3: a cloud's hold on an animal: [from, to) whole seconds, or none)
  const holdOf = (a) => {
    if (a.mosquito_at === null || a.mosquito_at === undefined) return null;
    const G = kinds[a.kind].every;
    const from = a.mosquito_at + Math.floor(G * MOSQUITO.window);
    const to = Math.min(a.mosquito_at + G, a.mosquito_pulled === null || a.mosquito_pulled === undefined ? Infinity : a.mosquito_pulled);
    return to > from ? [from, to] : null;
  };
  const holds = new Map(paddock.map((a) => [a, holdOf(a)]));
  while (t < end) {
    const eaters = paddock.filter((a) => a.grown_at <= t);
    let next = end;
    for (const a of paddock) {
      if (a.grown_at > t && a.grown_at < next) next = a.grown_at;
      const h = holds.get(a);
      if (h) for (const x of h) if (x > t && x < next) next = x;
    }
    const held = new Set(eaters.filter((a) => { const h = holds.get(a); return h && t >= h[0] && t < h[1]; }));
    const full = eaters.filter((a) => !held.has(a)).reduce((n, a) => n + kinds[a.kind].eats, 0);
    // (what everyone eating eats in dt seconds: full pace every second; a held animal its units for each pair of seconds,
    // the odd one carried in `half`)
    const eaten = (dt) => full * dt + [...held].reduce((n, a) => n + kinds[a.kind].eats * Math.floor(((a.half || 0) + dt) / 2), 0);
    if (!eaters.length) {
      t = next;
      continue;
    }
    // (the most whole seconds the trough feeds them, at most to the piece's end: the largest dt that fits)
    let dt = next - t;
    if (eaten(dt) > s.trough) {
      let lo = 0;
      let hi = dt;
      while (hi - lo > 1) {
        const mid = Math.floor((lo + hi) / 2);
        if (eaten(mid) <= s.trough) lo = mid;
        else hi = mid;
      }
      dt = lo;
    }
    const to = t + dt;
    const ate = eaten(dt); // (before the held ones' odd seconds move on)
    for (const a of eaters) {
      const every = kinds[a.kind].every;
      let step = dt;
      if (held.has(a)) {
        step = Math.floor(((a.half || 0) + dt) / 2);
        a.half = ((a.half || 0) + dt) % 2;
      }
      a.progress += step;
      const made = Math.floor(a.progress / every);
      a.goods += made;
      a.progress %= every;
      // (stage 5c1: a waiting brush is used by the next good it makes: that good's giant chance 1 in 25 when collected)
      // (a visitor is told only that it's brushed (`brushed`), never who: either waits the same)
      if (made > 0 && (a.brushed_by || a.brushed)) {
        a.boosted = (a.boosted || 0) + 1;
        a.brushed_by = null;
        if (a.brushed) a.brushed = false;
      }
    }
    s.trough -= ate;
    if (to < next) {
      // (empty: less than a second's eating left; the first time it ran out kept till it's fed)
      if (s.trough_out === null) s.trough_out = to;
      break;
    }
    t = to;
  }
  s.settled_at = end;
  return s;
}
// (how long the trough's grass lasts the animals eating now, in seconds: Infinity when nobody eats)
export function troughLasts(state, kinds, now) {
  const rate = state.animals.filter((a) => a.place === "paddock" && a.grown_at <= Math.floor(now)).reduce((n, a) => n + kinds[a.kind].eats, 0);
  return rate ? Math.floor(state.trough / rate) : Infinity;
}

// (a crop's grade by its level: the numbers model's gradeOf (a Node check): grade 1 to level 10, then one every 15)
export const gradeOf = (level) => (level <= 10 ? 1 : 1 + Math.ceil((level - 10) / 15));

// ----- Words for numbers and times -----
export const full = (n) => Math.round(n).toLocaleString("en-AU");
export function short(n) {
  const a = Math.abs(n);
  const one = (v, unit) => (v >= 100 ? Math.floor(v) : Math.floor(v * 10) / 10) + unit;
  if (a < 10000) return full(n);
  if (a < 1e6) return one(n / 1e3, "k");
  if (a < 1e9) return one(n / 1e6, "M");
  return one(n / 1e9, "B");
}
// (a time left, short, for a plot at a glance: "45s", "12m", "2h", "3d", to the nearest hour or day (20 h 59 min is
// "21h"); the line under the field says it in full)
export function shortTime(ms) {
  if (ms <= 0) return "";
  if (ms <= 59000) return Math.ceil(ms / 1000) + "s";
  if (ms <= 59 * 60000) return Math.ceil(ms / 60000) + "m"; // (59 min 30 s is "1h", not "60m")
  if (ms < 23.5 * 3600000) return Math.max(1, Math.round(ms / 3600000)) + "h";
  return Math.round(ms / 86400000) + "d";
}
// (what's next on the farm, for the line under the field when no plot is picked: items are the planted plots,
// { plot, name, ripeAt })
export function nextUp(items, now) {
  if (!items.length) return "Nothing planted yet: tap an empty plot to plant.";
  const ripe = items.filter((p) => p.ripeAt <= now).sort((a, b) => a.plot - b.plot);
  if (ripe.length) return "Ripe now: " + ripe[0].name + " on plot " + (ripe[0].plot + 1) + (ripe.length > 1 ? " and " + (ripe.length - 1) + " more" : "") + ".";
  const soon = items.slice().sort((a, b) => a.ripeAt - b.ripeAt || a.plot - b.plot)[0];
  return soon.name + ", plot " + (soon.plot + 1) + ": ripe " + readyIn(soon.ripeAt - now) + ".";
}
export function readyIn(ms) {
  const min = Math.ceil(ms / 60000);
  if (ms <= 0) return "now";
  if (min < 60) return "in " + min + " min";
  const h = Math.floor(min / 60);
  if (h < 24) return "in " + h + " h" + (min % 60 ? " " + (min % 60) + " min" : "");
  const d = Math.floor(h / 24);
  return "in " + d + (d === 1 ? " day" : " days") + (h % 24 ? " " + (h % 24) + " h" : "");
}
// ----- Stage 7a (update 73): achievements (the PRD's "The contract: stage 7a"; the numbers model's ACH_GEMS and
// TROPHIES: a Node check). 24 achievements of 3 stars, counted for life on the server (the farm's `achievements`:
// { have, stars, trophies }); the rows (`farm_achievements`) read with the farm's -----
export const ACH_GEMS = [3, 5, 10];
export const ACH_GROUPS = [["fields", "Fields"], ["growing", "Growing"], ["luck", "Luck"], ["ranch", "Ranch"], ["trips", "Trips"], ["friends", "Friends"]];
export const TROPHIES = [
  { id: "bronze", item: "garden.trophy_bronze", name: "Bronze trophy", stars: 10 },
  { id: "silver", item: "garden.trophy_silver", name: "Silver trophy", stars: 30 },
  { id: "gold", item: "garden.trophy_gold", name: "Gold trophy", stars: 48 },
];
// (update 73 there? The farm says so: the one sign)
export const hasAch = (data, rows) => Boolean(data && data.achievements && rows && rows.achievements && rows.achievements.length);
// (an achievement's state: its count, the stars reached and claimed, the next star's target (none when all 3 are
// claimed), how many stars are ready to claim, and whether its part of the farm is open at this level)
export function starsOf(row, ach, level) {
  const targets = [Number(row.t1), Number(row.t2), Number(row.t3)];
  const have = Number(((ach && ach.have) || {})[row.what] || 0);
  const claimed = Number(((ach && ach.stars) || {})[String(row.n)] || 0);
  const reached = targets.filter((t) => have >= t).length;
  const open = (level || 1) >= Number(row.opens || 1);
  // (one not open at your level isn't claimed, as the server's: a thing given early still waits for its level)
  return { have, targets, reached, claimed, ready: open ? Math.max(0, reached - claimed) : 0, next: claimed < 3 ? targets[claimed] : null, open };
}
// (the achievements with a star ready to claim: the Tasks place's dot counts these)
export function achReady(rows, data) {
  if (!hasAch(data, rows)) return 0;
  return rows.achievements.filter((r) => starsOf(r, data.achievements, data.farm && data.farm.level).ready > 0).length;
}
// (the stars claimed in all)
export function achStars(data) {
  return Object.values((data && data.achievements && data.achievements.stars) || {}).reduce((n, s) => n + Number(s), 0);
}
// (a trophy's where, for Build's locked tile: its stars, and yours)
export function trophyWhere(data, item) {
  const t = TROPHIES.find((x) => x.item === item);
  if (!t) return "From achievements on your farm.";
  const have = (data && data.achievements && data.achievements.trophies) || [];
  if (have.includes(item)) return t.name + ": yours. It's in Build.";
  return t.name + ": at " + t.stars + " stars (you have " + achStars(data) + "). Stars come from achievements, in the farm's Tasks.";
}
// (a star's reward: its gems and the level's daily-task gold × the star)
export const starReward = (star, taskGold) => ({ gems: ACH_GEMS[star - 1], gold: Number(taskGold) * star });
// ----- Stage 7b1 (update 74): the field's decorations (the PRD's "The contract: stage 7b"; the numbers model's
// FIELD_SPOTS: a Node check). Four fixed spots, each style bought once with farm gold in any order once its level's
// reached; the farm's `field_decos`: { have, shown }; the rows (`farm_field_deco_kinds`) read with the farm's -----
export const FIELD_SPOTS = [["path", "Path"], ["arch", "Arch"], ["caps", "Post caps"], ["border", "Border"]];
// (the styles this page has models for (the model's FIELD_DECOS: a Node check): a newer one a server or a friend shows is
// never asked for)
export const FIELD_DECO_IDS = ["path_gravel", "arch_wood", "caps_acorn", "border_marigold", "path_shell", "arch_wisteria", "caps_copper", "border_lavender", "path_brick", "arch_lantern", "caps_lantern", "border_tulip", "border_redlantern", "arch_moongate", "border_osmanthus", "caps_rabbit"]; // (stage 7c1: and Lunar New Year's border; 7c2a: its moon gate; 7g2: Mid-Autumn's border; 7g3: its rabbit caps)
// (update 74 there? The farm says so: the one sign)
export const hasFieldDecos = (data, rows) => Boolean(data && data.field_decos && rows && rows.fieldDecos && rows.fieldDecos.length);
// (what each spot shows: the server's choice, a style being tried in its place (never bought by trying))
export function fieldShown(data, tried) {
  const shown = Object.assign({}, (data && data.field_decos && data.field_decos.shown) || {});
  if (tried) shown[tried.spot] = tried.id;
  return shown;
}
// (a piece's picture from the decorations' sheet: its background size and place, as shares, for an element sized to it)
export function pieceStyle(sheetPx, cell) {
  const [sw, sh] = sheetPx;
  const [x, y, w, h] = cell;
  const pos = (at, size, whole) => (whole > size ? ((at / (whole - size)) * 100).toFixed(4) : "0") + "%";
  return { size: ((sw / w) * 100).toFixed(4) + "% " + ((sh / h) * 100).toFixed(4) + "%", position: pos(x, w, sw) + " " + pos(y, h, sh) };
}

// ----- Stage 7c1 (update 76): events (the PRD's "The contract: stage 7c"): a fixed calendar, each event back every year;
// its crops planted only while it's on, priced by your level; red lanterns from their harvests; ten steps by red lanterns
// earned; a stall; what's left turned into farm gold at the end. The farm's `event`: { id, kind, name, first_day,
// last_day, level, state ("on", "coming", "ended": a step still to claim), open, earned, held, claimed, bought } or null;
// the rows (`events`, `eventSteps`, `eventWares`, `eventPrices`) read with the farm's -----
// (update 76 there? The farm says so (its `event`, null when none), and the calendar's rows came)
export const hasEvents = (data, rows) => Boolean(data && data.event !== undefined && rows && Array.isArray(rows.events) && rows.events.length);
export const eventCropsOf = (rows, kind) => ((rows && rows.crops) || []).filter((c) => c.special === "event" && (!kind || c.event === kind)).sort((a, b) => a.sort - b.sort);
// (an event crop's sale and seed at your level: farm_event_prices; the crop's own row if none)
export function eventPriceOf(rows, crop, level) {
  const r = ((rows && rows.eventPrices) || []).find((x) => x.crop === (crop && crop.id) && Number(x.level) === Number(level));
  return { sell: Number(r ? r.sell : (crop && crop.sell) || 0), seed: Number(r ? r.seed : (crop && crop.seed) || 0) };
}
// (a crop's seed in words, from its id: "fruit.mandarin" → "mandarin", "flower.plum_blossom" → "plum blossom")
export const seedWord = (id) => String(id).split(".").pop().replace(/_/g, " ");
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
// ("6 to 20 February"; "26 January to 9 February": never a countdown)
export function eventDates(first, last) {
  const [, m1, d1] = String(first).split("-").map(Number);
  const [, m2, d2] = String(last).split("-").map(Number);
  return m1 === m2 ? d1 + " to " + d2 + " " + MONTHS[m2 - 1] : d1 + " " + MONTHS[m1 - 1] + " to " + d2 + " " + MONTHS[m2 - 1];
}
// (a step's reward in words: "6 seeds of your newest once-a-day crop", "27,000 farm gold", "the red lantern border")
export function eventStepWords(step, taskGold, rows) {
  const n = Number(step.n);
  if (step.what === "seeds") return n + " seeds of your newest once-a-day crop";
  if (step.what === "bags") return n + " bags of fertiliser";
  if (step.what === "gold") return full(Number(taskGold) * n) + " farm gold";
  if (step.what === "gems") return n + " gems";
  if (step.what === "acorns") return n + " acorns";
  if (step.what === "deco") return "the " + (((rows && rows.fieldDecos) || []).find((k) => k.id === step.item) || { name: "decoration" }).name.toLowerCase() + " for your field";
  if (step.what === "thing" && lanternOf(step.item)) return "the " + lanternOf(step.item) + " lantern for Build"; // (stage 7f: the last step's)
  return step.what;
}
// ----- stage 7f (update 83): the year's animal: the Chinese calendar's twelve (2020 the rat), its line, its lantern -----
export const ZODIAC = ["rat", "ox", "tiger", "rabbit", "dragon", "snake", "horse", "goat", "monkey", "rooster", "dog", "pig"];
export const zodiacOf = (year) => ZODIAC[(((Number(year) - 2020) % 12) + 12) % 12];
// (a year's keepsake from its Build thing: Lunar New Year's animal lantern ("garden.event_zodiac_monkey"), stage 7g2's
// Mid-Autumn rabbit lantern ("garden.event_rabbit_jade"): its kind, its key (the animal or colour), its words before
// "lantern" ("monkey", "jade rabbit"); anything else null)
export const RABBIT_COLOURS = ["jade", "silver", "gold", "rose", "sky", "violet", "coral", "teal", "amber", "indigo", "ruby", "lilac"];
export const rabbitOf = (year) => RABBIT_COLOURS[(((Number(year) - 2027) % 12) + 12) % 12];
export function keepsakeOf(item) {
  const z = /^garden\.event_zodiac_([a-z]+)$/.exec(String(item || ""));
  if (z) return { kind: "lunar", key: z[1], word: z[1], event: "Lunar New Year", next: (y) => zodiacOf(y) === z[1] };
  const r = /^garden\.event_rabbit_([a-z]+)$/.exec(String(item || ""));
  if (r) return { kind: "midautumn", key: r[1], word: r[1] + " rabbit", event: "Mid-Autumn", next: (y) => rabbitOf(y) === r[1] };
  return null;
}
export const lanternOf = (item) => (keepsakeOf(item) || {}).word || null;
// (the line under the event's name: "2028 is the year of the monkey."; coming: "The year of the monkey starts on 26
// January."; none before update 83)
// (`rows`: the calendar's own row gives the festival's day, as a tester's own dates start on the day they pick)
export function yearLine(ev, rows) {
  // (stage 7g2: Mid-Autumn's: its day (the middle of its 15) and the year's rabbit lantern)
  if (ev && ev.colour) {
    const cal = ((rows && rows.events) || []).find((e) => e.id === ev.id);
    const mid = new Date(Date.parse(((cal && cal.first_day) || ev.first_day) + "T00:00:00Z") + 7 * 86400000);
    return "Mid-Autumn " + (ev.state === "ended" ? "was" : "is") + " on " + mid.getUTCDate() + " " + MONTHS[mid.getUTCMonth()] + ". This year's rabbit lantern is " + ev.colour + ".";
  }
  if (!ev || !ev.animal) return "";
  if (ev.state === "coming") {
    const [, m, d] = String(ev.first_day).split("-").map(Number);
    return "The year of the " + ev.animal + " starts on " + d + " " + MONTHS[m - 1] + ".";
  }
  return ev.year + " is the year of the " + ev.animal + ".";
}
// (a locked lantern tapped in Build: where it comes from. Its year still to come: step 10 that year; one gone by: the
// stall in any Lunar New Year since, or step 10 when it comes round again. `year`: the event's on, or this year;
// `today` (when none's on): this year's Lunar New Year over (its row's last day, or past early March without a row,
// as it's always over by then) counts as gone by)
export function lanternWhere(item, rows, year, today) {
  const k = keepsakeOf(item);
  if (!k) return "From a farm event.";
  const name = k.word + " lantern";
  const events = ((rows && rows.events) || []).filter((e) => e.kind === k.kind && e.thing);
  const over = (y) => Boolean(today) && String(today) > String(((events.find((e) => Number(e.year) === y) || {}).last_day) || y + (k.kind === "midautumn" ? "-10-20" : "-03-06"));
  let next = Number(year);
  if (over(next)) next++;
  while (!k.next(next)) next++;
  const ware = ((rows && rows.eventWares) || []).find((w) => w.what === "zodiac" && (w.kind || "lunar") === k.kind);
  const past = events.some((e) => e.thing === item && (Number(e.year) < Number(year) || (Number(e.year) === Number(year) && over(Number(year)))));
  const tokens = kindTokens(rows, k.kind).token_many;
  const when = k.kind === "midautumn" ? "in " + anAnimal(k.key) + " year" : "in the year of the " + k.key; // ("in an amber year")
  if (past && ware) return "The " + name + ": at " + k.event + "'s stall for " + full(Number(ware.lanterns)) + " " + tokens + ", or from step 10 " + when + " (next in " + next + ").";
  return "The " + name + ": from step 10 of " + k.event + " " + when + " (next in " + next + ").";
}
// (the steps: each reached (red lanterns earned in all) and claimed or not; the next one's red lanterns)
export function eventSteps(rows, ev) {
  const all = ((rows && rows.eventSteps) || []).filter((s) => s.kind === ev.kind).sort((a, b) => a.step - b.step);
  const earned = Number(ev.earned || 0);
  const claimed = ev.claimed || [];
  return all.map((s) => ({ step: s.step, lanterns: Number(s.lanterns), what: s.what, n: s.n, item: s.item, reached: earned >= Number(s.lanterns), claimed: claimed.includes(s.step) }));
}
// (stage 7g1: an event's token in words: "1 red lantern", "12 moon lanterns": its kind's (the event's answer, its end, or
// the kinds' rows); Lunar New Year's before update 85)
export const tokenWord = (n, ev) => n + " " + (Number(n) === 1 ? (ev && ev.token_one) || "red lantern" : (ev && ev.token_many) || "red lanterns");
export function kindTokens(rows, kind) {
  const k = ((rows && rows.eventKinds) || []).find((x) => x.kind === kind);
  return k ? { token_one: k.token_one, token_many: k.token_many } : { token_one: "red lantern", token_many: "red lanterns" };
}
// (the words when an event's ended for you: its tokens and seeds turned into farm gold (farm_get's `event_end`); stage
// 7g1: another kind's ending too (`more`), each said on its own)
export function eventEndWords(end, rows) {
  if (!end) return "";
  return [end].concat(end.more || []).map((x) => oneEndWords(x)).join(" ");
}
function oneEndWords(end) {
  const said = [];
  if (Number(end.lanterns) > 0) said.push(tokenWord(end.lanterns, end.token_many ? { token_one: end.token_one || end.token_many, token_many: end.token_many } : null) + " turned into " + full(Number(end.gold)) + " farm gold");
  const seeds = (end.seeds || []).filter((x) => Number(x.n) > 0);
  if (seeds.length) {
    const names = seeds.map((x) => x.n + " " + seedWord(x.crop) + (Number(x.n) === 1 ? " seed" : " seeds"));
    said.push((names.length > 1 ? names.slice(0, -1).join(", ") + " and " + names[names.length - 1] : names[0]) + " into " + full(Number(end.seed_gold)) + " farm gold");
  }
  return end.name + " is over for this year: " + (said.length ? said.join("; ") + "." : "thanks for joining in.") + " It's back next year.";
}

// ----- Stage 7c2a (update 78): an event's premium side (the PRD's "The contract: stage 7c2"; decision 0013): 300 gems,
// once an event, earned gems only; a second reward on steps 2 to 10 (each step's own claim); its plants unlocked for
// good (their seeds for farm gold, cropping as their free twins), the moon gate, the lion, the coat. The farm's `event`
// gains premium, premium_claimed, premium_had, premium_ready, premium_new, unlocked; the rows `eventPremiumSteps`, `coats` -----
export const PREMIUM_GEMS = 300;
export const hasPremium = (ev, rows) => Boolean(ev && ev.premium !== undefined && rows && (rows.eventPremiumSteps || []).some((p) => p.kind === ev.kind));
export const premiumOf = (rows, ev, step) => ((rows && rows.eventPremiumSteps) || []).filter((p) => p.kind === ev.kind && (step === undefined || p.step === step)).sort((a, b) => a.sort - b.sort);
// (a premium reward in words: "the lunar dragon fruit tree", "the red moon gate for your field", "a lion dance lion for Build",
// "the New Year coat for a sheep", "red paper lanterns for your paddock")
// (a coat's name in a sentence: "moonlight coat"; one with another capital kept: "New Year coat"; an animal with its
// article: "a sheep", "an alpaca")
export const coatName = (c) => (/\s[A-Z]/.test(c.name) ? c.name : c.name.charAt(0).toLowerCase() + c.name.slice(1));
export const anAnimal = (kind) => (/^[aeiou]/.test(kind) ? "an " : "a ") + kind;
// (each premium side's thing for Build, in words: stage 7c2a's lion, 7g3's jade rabbit)
export const PREMIUM_THINGS = { "garden.event_lion": "a lion dance lion", "garden.event_mortar_rabbit": "a jade rabbit with its mortar" };
export function premiumWords(p, rows) {
  const find = (list, id) => ((rows && rows[list]) || []).find((x) => x.id === id);
  if (p.what === "crop") return "the " + ((find("crops", p.item) || { name: seedWord(p.item) }).name.toLowerCase());
  if (p.what === "field") return "the " + ((find("fieldDecos", p.item) || { name: "decoration" }).name.toLowerCase()) + " for your field";
  if (p.what === "coat") {
    // (stage 7g3: "the moonlight coat for an alpaca"; a name with another capital kept as it is: "the New Year coat")
    const c = find("coats", p.item) || { name: "coat", animal: "animal" };
    return "the " + coatName(c) + " for " + anAnimal(c.animal);
  }
  if (p.what === "deco") return "the " + ((find("decorations", p.item) || { name: "decoration" }).name.toLowerCase()) + " for your paddock";
  if (p.what === "thing") return (PREMIUM_THINGS[p.item] || "a thing") + " for Build";
  return p.item;
}
// (a step: its premium side's rewards, claimed or not, and whether it waits to be claimed)
export function premiumStep(rows, ev, step) {
  const list = premiumOf(rows, ev, step.step);
  const claimed = (ev.premium_claimed || []).includes(step.step);
  const waiting = (ev.premium_waiting || []).includes(step.step); // (a paddock decoration before the paddock: it waits)
  return { list, claimed, waiting, ready: Boolean(list.length && ev.premium && step.reached && !claimed && !waiting) };
}
// (the coats you can put on one of your animals: unlocked, for its kind)
export const coatsFor = (rows, data, kind) => ((rows && rows.coats) || []).filter((c) => c.animal === kind && ((data && data.ranch && data.ranch.coats) || []).includes(c.id)); // (the ranch's: yours for good)

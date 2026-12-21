// Sunrise World: the garden's economy, worked out (docs/design/GARDEN_FARM_PRD.md, "The numbers").
// Plays 150 days for each kind of player, with real-life wobble (visits up to 1½ hours early or late, some days missed),
// and prints what each earns, how fast they level, when they buy land: so the crops, the land's prices and the market
// are set by numbers, not guesses. The server's rows copy these tables.
//   node tools/garden-economy.mjs              (the tables and the players)
//   node tools/garden-economy.mjs --check      (fails if one of the PRD's rules is broken: npm run check runs it)
//   node tools/garden-economy.mjs --stage 2    (only the crops stage 2 has models for)
//
// The rules (the research and the PRD's two reviews):
// - Nothing lost by being away: the market's room (the profit it will pay) fills hour by hour and saves up to 3 days
//   (World of Warcraft's rested bonus; Honkai: Star Rail's reserve). A watering lasts 3 days; a thirsty plant pauses,
//   never dies; ripe crops wait for ever; weeds and bugs never slow anything (clearing one gives +1 fruit).
// - Each crop is labelled by when you'll be back, and grows a little quicker than that ("once a day": 20 hours), so a
//   child who comes early still finds it ripe. The label's crop is the best choice for that rhythm (checked).
// - The market always pays back what you paid for seeds (a seed credit: gifted seeds pay none), and the profit while
//   there's room; past the room, the seed credit only (no profit, never a loss: no seed trap).
// - Land, richer soil and levels raise the room; each purchase pays for itself within 90 days.
// - XP: 1 a harvest + 3 an hour grown (checking often isn't worth much more); unlocks spread to level 28.

// ----- The crops -----
// T: minutes to ripe; harvests: how many times it crops; regrow: minutes between crops after the first; yield: fruit a
// crop; level: when its seed unlocks; gap: the rhythm its label names (hours between visits); stage: when it comes (2:
// the models we have, or one made in stage 2; 4: new models).
export const CROPS = [
  { id: "veg.radish", name: "Radish", T: 3, yield: 2, level: 1, gift: true, gap: 0.1, stage: 2, fits: "your first crop (a gift)" },
  { id: "veg.carrot", name: "Carrot", T: 45, yield: 3, level: 1, gap: 1, stage: 2, fits: "back in an hour" },
  { id: "flower.tulip", name: "Tulips", T: 90, yield: 3, level: 2, gap: 2, stage: 2, fits: "back in a couple of hours" },
  { id: "veg.lettuce", name: "Lettuce", T: 420, yield: 4, level: 1, gap: 8.5, stage: 2, fits: "morning to after school" },
  { id: "veg.cabbage", name: "Cabbage", T: 600, yield: 5, level: 3, gap: 12, stage: 2, fits: "overnight" },
  { id: "veg.potato", name: "Potato", T: 1200, yield: 6, level: 2, gap: 24, stage: 2, fits: "once a day" },
  { id: "fruit.tomato", name: "Tomato", T: 2400, harvests: 3, regrow: 2400, yield: 4, level: 3, gap: 48, stage: 2, fits: "every other day, three crops" },
  { id: "veg.pumpkin", name: "Pumpkin", T: 3600, yield: 6, level: 4, gap: 72, stage: 2, fits: "a few days away" },
  { id: "veg.onion", name: "Onion", T: 600, yield: 5, level: 9, gap: 12, stage: 4, fits: "overnight" },
  { id: "veg.corn", name: "Corn", T: 1200, yield: 6, level: 11, gap: 24, stage: 4, fits: "once a day" },
  { id: "fruit.melon", name: "Melon", T: 2400, yield: 5, level: 13, gap: 48, stage: 4, fits: "every other day" },
  { id: "flower.sunflower", name: "Sunflowers", T: 420, yield: 4, level: 15, gap: 8.5, stage: 4, fits: "morning to after school" },
  { id: "fruit.strawberry", name: "Strawberries", T: 1200, harvests: 4, regrow: 1200, yield: 5, level: 17, gap: 24, stage: 4, fits: "once a day, four crops" },
  { id: "veg.beans", name: "Beans", T: 600, harvests: 2, regrow: 600, yield: 6, level: 19, gap: 12, stage: 4, fits: "overnight, two crops" },
  { id: "flower.rose", name: "Roses", T: 2400, yield: 6, level: 21, gap: 48, stage: 4, fits: "every other day" },
  { id: "fruit.blueberry", name: "Blueberries", T: 1200, harvests: 3, regrow: 1200, yield: 6, level: 23, gap: 24, stage: 4, fits: "once a day, three crops" },
  { id: "fruit.watermelon", name: "Watermelon", T: 3600, yield: 6, level: 25, gap: 72, stage: 4, fits: "a few days away" },
  { id: "flower.lily", name: "Lilies", T: 1200, yield: 6, level: 28, gap: 24, stage: 4, fits: "once a day" },
].map((c) => Object.assign({ harvests: 1 }, c));
const tune = (name, v) => (typeof process !== "undefined" && process.env["GE_" + name] ? Number(process.env["GE_" + name]) : v); // (trying numbers: GE_RATE=0.2 node …)
export const rankOf = (level) => (level >= 24 ? 4 : level >= 16 ? 3 : level >= 8 ? 2 : 1);
const RANK = [0, 1, 1.15, 1.3, 1.45]; // (better crops, and more room, as you level)
export const rateFor = (level) => tune("RATE", 0.16) * RANK[rankOf(level)]; // (coins of profit an hour of growing, a plot)
const SEED_SHARE = 0.4; // (a seed costs about 40% of what its crop sells for: FarmVille 20-50%)
const minutesOf = (c) => c.T + (c.harvests - 1) * (c.regrow || 0);
export function priced(c) {
  // (profit worked out on the rhythm's hours, not the growing time: a crop's slack isn't paid less)
  const hours = (c.gap * c.harvests) || minutesOf(c) / 60;
  const profit = Math.max(1, Math.round(rateFor(c.level) * hours));
  const fruit = c.yield * c.harvests;
  const sell = Math.max(1, Math.round(profit / (fruit * (1 - SEED_SHARE))));
  const seed = Math.max(1, sell * fruit - profit);
  const xp = Math.round(1 + (3 * (c.harvests > 1 ? c.regrow : c.T)) / 60); // (each harvest)
  return Object.assign({}, c, { sell, seed, xp, profit: sell * fruit - seed, minutes: minutesOf(c) });
}
export const PRICED = CROPS.map(priced);

// ----- Land: 6 plots to start (the free bed), 18 at most (3 beds); richer soil a bed at a time (+1 fruit a crop) -----
export const START_PLOTS = 6;
export const MAX_PLOTS = 18;
export const plotPrice = (n) => Math.round((tune("PLOT", 25) * Math.pow(tune("PLOTG", 1.15), n - START_PLOTS - 1)) / 5) * 5; // (n: 7…18)
export const plotLevel = (n) => [0, 0, 0, 0, 0, 0, 0, 2, 3, 4, 6, 7, 9, 11, 13, 15, 17, 19, 21][n];
export const SOIL_PRICE = [150, 225, 300];
export const SOIL_LEVEL = [12, 16, 20];

// ----- Levels: XP from level L to L+1 = 18 × L^1.85 -----
export const xpToNext = (L) => Math.round(tune("XPK", 18) * Math.pow(L, tune("XPP", 1.85)));

// ----- The market's room: the profit it will pay. It fills hour by hour and saves up to 3 days -----
// A day's room = (8 + 1.4 a plot + 0.5 a plot of richer soil) × your level's rank (1 to 1.45)
const R0 = tune("R0", 8);
const R1 = tune("R1", 1.4);
const R2 = tune("R2", 0.5);
export const roomPerDay = (plots, richPlots, level) => (R0 + R1 * plots + R2 * richPlots) * RANK[rankOf(level)];
export const ROOM_DAYS = 3;
// The day's gift: fixed, shown in advance (a few seeds: their worth in coins of profit, as they're grown), saved up to 3
export const GIFT_SEEDS = 3;

// ----- Kinds of player -----
// visits: hours of the day; every: days between visit days; skip: a share of visit days missed; days: which days of
// the week (0 Monday … 6 Sunday); first: a first-day binge.
export const PLAYERS = {
  "every hour (7 to 21)": { visits: [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21] },
  "three times (+ evening)": { visits: [7.5, 16, 19.5] },
  "twice (breakfast, after school)": { visits: [7.5, 16.5] },
  "once a day (after school)": { visits: [16.5] },
  "once a day, missing 1 day in 5": { visits: [16.5], skip: 0.2 },
  "every other day": { visits: [16.5], every: 2 },
  "every third day": { visits: [16.5], every: 3 },
  "weekends only (Sat and Sun, 3 times)": { visits: [10, 14, 18], days: [5, 6] },
  "once a day, a 2-hour first day": { visits: [16.5], first: { from: 15, to: 17, every: 5 / 60 } },
};
let seed = 1;
const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; // (the same wobble every run)

// One player: each visit clear weeds, harvest, sell (the room), buy land and soil they can afford, water, replant each
// empty plot with the crop paying most for their own rhythm.
export function play(who, opts = {}) {
  const days = opts.days || 150;
  const crops = PRICED.filter((c) => !opts.stage || c.stage <= opts.stage);
  const lastUnlock = Math.max(...crops.map((c) => c.level));
  const p = PLAYERS[who];
  seed = 7 + who.length;
  const times = [];
  for (let d = 0; d < days; d++) {
    if (p.every && d % p.every) continue;
    if (p.days && !p.days.includes(d % 7)) continue;
    if (p.skip && d > 0 && random() < p.skip) continue;
    const today = p.visits.map((h) => d * 24 + h + (p.visits.length < 4 ? (random() - 0.5) * 3 : 0)); // (±1½ h)
    if (p.first && d === 0) for (let h = p.first.from; h <= p.first.to; h += p.first.every) today.push(h);
    times.push(...today.sort((a, b) => a - b));
  }
  const s = { coins: 30, credit: 0, xp: 0, level: 1, plots: Array.from({ length: START_PLOTS }, () => null), rich: 0, room: roomPerDay(6, 0, 1), roomAt: 0, gifts: 0, giftDay: -1, spentLand: 0, over: 0, wilted: 0 };
  const earned = Array(days).fill(0);
  const levelAt = {};
  const plotAt = {};
  let planted = 0;
  for (let v = 0; v < times.length; v++) {
    const now = times[v];
    const day = Math.max(0, Math.floor((now - 5) / 24)); // (the day starts at 5 in the morning)
    const perDay = roomPerDay(s.plots.length, s.rich * 6, s.level);
    s.room = Math.min(perDay * ROOM_DAYS, s.room + (perDay * (now - s.roomAt)) / 24);
    s.roomAt = now;
    if (day !== s.giftDay) (s.gifts = Math.min(3 * GIFT_SEEDS, s.gifts + GIFT_SEEDS * (s.giftDay < 0 ? 1 : Math.min(3, day - s.giftDay)))), (s.giftDay = day);
    let profit = 0;
    let value = 0;
    s.plots.forEach((pl, i) => {
      if (!pl) return;
      const ripe = pl.ripeAt + pl.dry;
      if (pl.weed && !pl.cleared && now < ripe) pl.cleared = true; // (a weed or bug cleared before it's ripe: +1 fruit)
      if (ripe > now) return;
      const fruit = pl.c.yield + (i < s.rich * 6 ? 1 : 0) + (pl.cleared ? 1 : 0);
      value += fruit * pl.c.sell;
      s.xp += pl.c.xp;
      if (--pl.left > 0) Object.assign(pl, { ripeAt: now + pl.c.regrow / 60, dry: 0, weed: random() < 0.3, cleared: false });
      else s.plots[i] = null;
    });
    // (selling: the seed credit back first, then the profit while there's room; past it, nothing more)
    const back = Math.min(value, s.credit);
    s.credit -= back;
    profit = value - back;
    const paid = back + Math.min(profit, s.room);
    s.over += Math.max(0, profit - s.room);
    earned[day] += Math.min(profit, s.room);
    s.room = Math.max(0, s.room - profit);
    s.coins += paid;
    while (s.xp >= xpToNext(s.level)) (s.xp -= xpToNext(s.level)), s.level++, (levelAt[s.level] = levelAt[s.level] || +(now / 24).toFixed(1));
    for (;;) {
      const n = s.plots.length + 1;
      if (n <= MAX_PLOTS && s.level >= plotLevel(n) && s.coins - plotPrice(n) >= 20) {
        s.coins -= plotPrice(n);
        s.spentLand += plotPrice(n);
        s.plots.push(null);
        plotAt[n] = +(now / 24).toFixed(1);
        continue;
      }
      if (s.rich < 3 && s.level >= SOIL_LEVEL[s.rich] && s.rich < Math.floor(s.plots.length / 6) && s.coins - SOIL_PRICE[s.rich] >= 20) {
        s.spentLand += SOIL_PRICE[s.rich];
        s.coins -= SOIL_PRICE[s.rich++];
        continue;
      }
      break;
    }
    // (watering: a watering lasts 3 days; plants growing through a longer gap paused for the rest)
    const since = v > 0 ? now - times[v - 1] : 0;
    s.plots.forEach((pl) => {
      if (pl && since > 72 && pl.plantedAt < now - 72) (pl.dry += since - 72), s.wilted++;
    });
    // (replanting: the crop paying most for this player's rhythm: a crop ripe between visits waits for the next)
    const g = Math.max(times[v + 1] !== undefined ? times[v + 1] - now : 24, 0.05);
    const span = (c) => Math.ceil(c.T / 60 / g - 1e-9) * g + (c.harvests - 1) * Math.ceil((c.regrow || 0) / 60 / g - 1e-9) * g;
    const open = crops.filter((c) => c.level <= s.level && !c.gift);
    const c = open.slice().sort((a, b) => b.profit / span(b) - a.profit / span(a))[0];
    s.plots.forEach((pl, i) => {
      if (pl) return;
      const gift = s.gifts > 0;
      if (!gift && s.coins < c.seed) return;
      if (gift) s.gifts--;
      else (s.coins -= c.seed), (s.credit += c.seed);
      planted++;
      s.plots[i] = { c, ripeAt: now + c.T / 60, plantedAt: now, left: c.harvests, dry: 0, weed: random() < 0.3, cleared: false };
    });
  }
  const avg = (a, b) => Math.round(earned.slice(a, b).reduce((x, y) => x + y, 0) / (b - a));
  return { who, level: s.level, lastUnlock, plots: s.plots.length, rich: s.rich, coins: Math.round(s.coins), over: Math.round(s.over / days), wilted: s.wilted, perDay: [avg(0, 7), avg(7, 14), avg(14, 30), avg(30, 60), avg(60, days)], levelAt, plotAt, visits: times.length };
}

// The checks: the PRD's rules ("The numbers"); each says what's broken
export function check(opts = {}) {
  const results = Object.keys(PLAYERS).map((w) => play(w, opts));
  const by = Object.fromEntries(results.map((r) => [r.who, r]));
  const once = by["once a day (after school)"];
  const twice = by["twice (breakfast, after school)"];
  const checks = [];
  const want = (ok, words) => checks.push({ ok: Boolean(ok), words });
  const when = ["week 1", "week 2", "weeks 3-4", "weeks 5-8", "weeks 9-13"];
  for (let w = 1; w < 5; w++) {
    want(by["every hour (7 to 21)"].perDay[w] <= 1.3 * twice.perDay[w] + 3, when[w] + ": every hour earns more than 1.3 × twice a day");
    want(once.perDay[w] >= 0.85 * twice.perDay[w] - 3, when[w] + ": once a day earns less than 0.85 × twice a day");
    want(by["once a day, missing 1 day in 5"].perDay[w] >= 0.8 * once.perDay[w] - 3, when[w] + ": missing 1 day in 5 earns less than 0.8 × once a day");
    if (w >= 2) want(by["every other day"].perDay[w] >= 0.85 * once.perDay[w] - 3, when[w] + ": every other day earns less than 0.85 × once a day");
    if (w >= 2) want(by["every third day"].perDay[w] >= 0.7 * once.perDay[w] - 3, when[w] + ": every third day earns less than 0.7 × once a day");
    if (w >= 2) want(by["weekends only (Sat and Sun, 3 times)"].perDay[w] >= 0.3 * once.perDay[w] - 3, when[w] + ": weekends only earns less than 0.3 × once a day (2 days in 7)");
    want(by["once a day, a 2-hour first day"].perDay[w] <= 1.05 * once.perDay[w] + 3, when[w] + ": a 2-hour first day still pays later");
  }
  want(by["once a day, a 2-hour first day"].perDay[0] <= 1.5 * once.perDay[0] + 3, "week 1: a 2-hour first day earns more than 1.5 × once a day");
  want(results.every((r) => Math.max(...r.perDay) <= 65), "someone earns more than 65 coins a day");
  want(twice.perDay[0] >= 10 && twice.perDay[0] <= 40, "week 1 not between 10 and 40 coins a day (quests pay about 43): " + twice.perDay[0]);
  want(results.every((r) => r.coins >= 0), "someone ran out of coins (the seed trap)");
  want((twice.levelAt[5] || 99) <= 4 && (twice.levelAt[10] || 99) <= 21, "twice a day: level 5 after day 4 or level 10 after day 21");
  if (!opts.stage) want((twice.levelAt[twice.lastUnlock] || 999) >= 60, "twice a day: everything unlocked before day 60");
  if (!opts.stage) want((once.levelAt[once.lastUnlock] || 999) <= 150, "once a day: the last unlock takes more than 150 days");
  const crops = PRICED.filter((c) => !opts.stage || c.stage <= opts.stage);
  for (const c of crops) {
    want(c.profit >= 1 && c.seed >= 1, c.name + ": no profit");
    if (c.gift) continue;
    // (its label's rhythm: no crop open at its level pays more than 1.15 × it, for a child who comes back that often)
    const span = (k) => Math.ceil(k.T / 60 / c.gap - 1e-9) * c.gap + (k.harvests - 1) * Math.ceil((k.regrow || 0) / 60 / c.gap - 1e-9) * c.gap;
    const rival = crops.filter((k) => !k.gift && k.level <= c.level && rankOf(k.level) === rankOf(c.level)).sort((a, b) => b.profit / span(b) - a.profit / span(a))[0];
    want(rival.profit / span(rival) <= 1.15 * (c.profit / span(c)), c.name + ' ("' + c.fits + '"): ' + rival.name + " pays more for that rhythm");
    want(c.T / 60 <= c.gap * 0.9 || c.gap < 1.5, c.name + ": no slack before its label's time");
  }
  for (let n = START_PLOTS + 1; n <= MAX_PLOTS; n++) want(plotPrice(n) <= 90 * R1 * RANK[rankOf(plotLevel(n))], "plot " + n + " takes more than 90 days to pay back");
  SOIL_PRICE.forEach((price, i) => want(price <= 90 * R2 * 6 * RANK[rankOf(SOIL_LEVEL[i])] + 90 * 6 * 0.5, "richer soil " + (i + 1) + " takes more than 90 days to pay back"));
  return { results, checks };
}

const args = typeof process !== "undefined" ? process.argv.slice(2) : [];
const main = typeof process !== "undefined" && process.argv[1] && /garden-economy\.mjs$/.test(process.argv[1]);
if (main) {
  const stages = args.includes("--check") ? [undefined, 2] : [args.includes("--stage") ? Number(args[args.indexOf("--stage") + 1]) : undefined];
  let broken = 0;
  let all = 0;
  for (const stage of stages) {
    const { results, checks } = check({ stage });
    if (!args.includes("--check")) {
      console.log("Crop          lvl  grows      crops fruit seed sells profit  xp  stage  fits");
      for (const c of PRICED.filter((k) => !stage || k.stage <= stage)) {
        const t = c.T >= 1440 ? +(c.T / 1440).toFixed(1) + " days" : c.T >= 60 ? +(c.T / 60).toFixed(1) + " h" : c.T + " min";
        console.log(`${c.name.padEnd(13)} ${String(c.level).padStart(3)}  ${t.padEnd(10)} ${String(c.harvests).padStart(5)} ${String(c.yield).padStart(5)} ${String(c.seed).padStart(4)} ${String(c.sell).padStart(5)} ${String(c.profit).padStart(6)} ${String(c.xp).padStart(3)}  ${String(c.stage).padStart(5)}  ${c.fits}`);
      }
      let land = 0;
      for (let n = START_PLOTS + 1; n <= MAX_PLOTS; n++) land += plotPrice(n);
      console.log("\nPlots: " + Array.from({ length: MAX_PLOTS - START_PLOTS }, (_, i) => `#${i + START_PLOTS + 1} ${plotPrice(i + START_PLOTS + 1)} (L${plotLevel(i + START_PLOTS + 1)})`).join(", "));
      console.log("All plots " + land + " coins; richer soil " + SOIL_PRICE.map((p, i) => p + " (L" + SOIL_LEVEL[i] + ")").join(", "));
      console.log("Levels (XP in all): " + [2, 3, 5, 10, 15, 20, 25, 28].map((L) => { let t = 0; for (let i = 1; i < L; i++) t += xpToNext(i); return "L" + L + " " + t; }).join(", "));
      console.log("Room a day: 6 plots L1 " + roomPerDay(6, 0, 1).toFixed(0) + ", 12 plots L10 " + roomPerDay(12, 0, 10).toFixed(0) + ", 18 plots L20 " + roomPerDay(18, 12, 20).toFixed(0) + ", 18 plots all rich L24+ " + roomPerDay(18, 18, 24).toFixed(0) + " (saved up to 3 days)\n");
      console.log("Player                                   coins a day: wk1 wk2 wk3-4 wk5-8 wk9-13  level plots rich over/day  L5 / L10 / last on day  plot 12 / 18 on day");
      for (const r of results) {
        console.log(`${r.who.padEnd(40)} ${r.perDay.map((x) => String(x).padStart(4)).join(" ").padEnd(26)} ${String(r.level).padStart(6)} ${String(r.plots).padStart(5)} ${String(r.rich).padStart(4)} ${String(r.over).padStart(8)}  ${String(r.levelAt[5] ?? "-").padStart(4)} / ${String(r.levelAt[10] ?? "-").padStart(4)} / ${String(r.levelAt[r.lastUnlock] ?? "-").padEnd(6)}  ${r.plotAt[12] ?? "-"} / ${r.plotAt[18] ?? "-"}`);
      }
    }
    const fails = checks.filter((c) => !c.ok);
    broken += fails.length;
    all += checks.length;
    if (fails.length) console.error("Garden economy" + (stage ? " (stage " + stage + ")" : "") + ": " + fails.length + " broken: " + fails.map((f) => f.words).join("; "));
  }
  if (broken) process.exit(1);
  console.log("Garden economy: " + all + " checks passed");
}

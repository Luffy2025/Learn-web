// The farm's sums (js/world/features/garden/grow.js; docs/design/GARDEN_FARM_PRD.md, stage 2a): stages, problems, the
// care loss, fertiliser, levels, the exchange's room, Sydney's days, gifts and tasks waiting a week, the field, short
// numbers; and that the farm's numbers match the numbers model (tools/farm-economy.mjs), that update 38's rows are the
// model's word for word, setup.sql holds update 38, and the pretend server's rows are the model's
import * as G from "../../js/world/features/garden/grow.js";

let failed = 0;
let passed = 0;
const check = (ok, what) => (ok ? passed++ : (failed++, console.log("FAIL " + what)));
const H = 3600 * 1000;

// ----- the server's clock -----
check(G.clockFrom(1000, 400) === 600, "the page's clock 600 ms behind the server's: drawn with the server's");

// ===== The farm's sums (docs/design/GARDEN_FARM_PRD.md, stage 2a) =====
const M = await import("../../tools/farm-economy.mjs");
const rows = M.rowsJson();
const crop = (id) => rows.crops.find((c) => c.id === id);
const potato = crop("veg.potato");
const carrotF = crop("veg.carrot");
const T0 = Date.UTC(2026, 11, 22, 6, 0, 0); // (a Tuesday afternoon in Sydney)
const at = (h) => T0 + h * H;
const field = (over) => Object.assign({ plot: 0, crop: "veg.potato", cycle: 0, started: T0, skip: 0, fed: 0, problems: [] }, over);

// ----- the numbers match the model (grow.js copies them: it can't import tools/) -----
const R = rows.rules;
check(JSON.stringify(G.FARM_STAGES) === JSON.stringify(R.STAGES) && JSON.stringify(G.STAGE_AT) === JSON.stringify(R.STAGE_AT), "the stages match the model");
check(G.PROBLEM_FROM === R.PROBLEM_FROM && G.PROBLEM_TO === R.PROBLEM_TO && G.LOSS_PCT / 100 === R.PROBLEM_LOSS && G.LOSS_MAX_PCT / 100 === R.LOSS_MAX, "the problem rules match the model");
check(R.problemsOf.every((r) => G.problemsFor((r.below === null ? 10000 : r.below) * 60 - 1) === r.n) && G.problemsFor(30 * 60) === 1 && G.problemsFor(180 * 60) === 2, "the problems a crop gets match the model");
check(G.FERTILISER_SKIP === R.FERTILISER_SKIP && G.SAVE_DAYS === R.SAVE_DAYS && G.EXCHANGE === R.EXCHANGE, "fertiliser, saving and the exchange match the model");
check(JSON.stringify(G.GIFT_WEEK) === JSON.stringify(R.GIFT_WEEK) && G.GIFT_SEEDS === R.GIFT_SEEDS && G.GIFT_BAGS === R.GIFT_BAGS && G.GIFT_GEMS === R.GIFT_GEMS, "the gift week matches the model");
check(G.START_GOLD === R.START_GOLD && JSON.stringify(G.START_SEEDS) === JSON.stringify(R.START_SEEDS) && G.START_PLOTS === R.START_PLOTS && G.MAX_PLOTS === R.MAX_PLOTS, "the start matches the model");
check(G.TEND_XP === R.TEND_XP && G.TEND_XP_DAY === R.TEND_XP_DAY && G.DAY_ZERO === R.DAY_ZERO, "tending's XP and day zero match the model");
check(["INVITE_BAGS", "INVITE_GEMS", "INVITES_MAX", "INVITES_OPEN", "INVITE_DAYS", "WELCOME_AWAY", "WELCOME_SEEDS", "WELCOME_BAGS"].every((k) => G[k] === R[k]), "inviting's and the welcome back's numbers match the model (stage 3c)");
check(G.PICKS_DAY === R.PICKS_DAY && G.PICKS_FARM === R.PICKS_FARM && G.REAL_FRIEND_DAYS === R.REAL_FRIEND_DAYS && G.REAL_PLAYED_DAYS === R.REAL_PLAYED_DAYS && G.TRICKS_CROP === R.TRICKS_MAX && G.TRICKS_FARM === R.TRICKS_FARM && G.TRICKS_DAY === R.TRICKS_DAY && G.DOG_CATCH.join() === R.DOG_CATCH.join() && G.DOG_PRICES.join() === R.DOG_PRICES.join() && G.DOG_FOOD_DAYS === R.DOG_FOOD_DAYS, "picking's, tricks' and dogs' numbers match the model (stage 3b)");
{
  let same = true;
  for (let base = 0; base <= 400; base++) for (let picked = 0; picked <= base; picked++) if (G.pickOf(base, picked) !== M.pickOf(base, picked)) same = false;
  check(same && G.pickOf(8, 0) === 1 && G.pickOf(8, 2) === 0 && G.pickOf(2, 0) === 0, "a pick's sum the same as the model's, for every crop size to 400 and every amount picked");
}
{
  const sql39 = (await import("node:fs")).readFileSync(new URL("../../supabase/updates/update-39-farm-friends.sql", import.meta.url), "utf8");
  const limits = [...sql39.matchAll(/greatest\(0, (\d+) - coalesce\(\(select sum\((?:x\.)?n\) from farm_friend_day/g)].map((m) => Number(m[1]));
  check(G.HELP_XP_DAY === R.HELP_XP_DAY && limits.length === 2 && limits.every((n) => n === R.HELP_XP_DAY), "helping's XP a day from friends' farms matches the model in grow.js and update 39 (" + limits.join(", ") + ")");
}
const sameTasks = Array.from({ length: 12 }, (_, i) => G.addDays("2026-12-20", i)).every((d) => JSON.stringify(G.tasksOf(d).map((t) => [t.what, t.target, t.words])) === JSON.stringify(M.dailyTasks(G.dayNumber(d)).map((t) => [t.what, t.target, t.words])));
check(sameTasks, "the daily tasks match the model's, day by day");

// ----- update 38 copies the model's rows word for word; setup.sql holds update 38 as it is -----
const fs = await import("node:fs");
const u38 = fs.readFileSync(new URL("../../supabase/updates/update-38-farm.sql", import.meta.url), "utf8").split("\r\n").join("\n");
const setup = fs.readFileSync(new URL("../../supabase/setup.sql", import.meta.url), "utf8").split("\r\n").join("\n");
check(u38.includes(M.rowsSql()), "update 38's rows are the model's (node tools/farm-economy.mjs --sql), word for word");
const u38body = u38.slice(u38.indexOf("-- ----- Update 37's garden goes -----"));
check(u38body.length > 1000 && setup.includes(u38body), "setup.sql holds update 38 as it is (its farm section)");
const u39 = fs.readFileSync(new URL("../../supabase/updates/update-39-farm-friends.sql", import.meta.url), "utf8").split("\r\n").join("\n");
const u39body = u39.slice(u39.indexOf("-- ----- When a friendship began")).trimEnd();
check(u39body.length > 1000 && setup.includes(u39body), "setup.sql holds update 39 as it is (the farm's friends section)");
const u40 = fs.readFileSync(new URL("../../supabase/updates/update-40-farm-picking.sql", import.meta.url), "utf8").split("\r\n").join("\n");
check(u40.includes(M.rowsSql40()), "update 40's rows are the model's (node tools/farm-economy.mjs --sql40), word for word");
const u40body = u40.slice(u40.indexOf("-- ----- The new numbers' places")).trimEnd();
check(u40body.length > 1000 && setup.includes(u40body), "setup.sql holds update 40 as it is (picking, tricks, dogs)");
{
  // (update 40's literal numbers: the model's)
  const has = (t) => u40.includes(t);
  check(has("array[0, " + R.DOG_CATCH.slice(1).join(", ") + "]") && has("array[0, 0, " + R.DOG_PRICES.slice(2).join(", ") + "]"), "update 40's dogs: their chances and prices the model's");
  check((u40.match(/< 40\b|>= 40\b|40 - picks_all/g) || []).length >= 4 && R.PICKS_DAY === 40 && (u40.match(/< 12\b|>= 12\b|12 - picks_here/g) || []).length >= 3 && R.PICKS_FARM === 12, "update 40's pick counts (40 a day, 12 from one farm) the model's");
  check(has("interval '" + R.REAL_FRIEND_DAYS + " days'") && (u40.match(new RegExp("what = 'days'\\), 0\\) >= " + R.REAL_PLAYED_DAYS + "\\b", "g")) || []).length === 2, "update 40's real friends (friends " + R.REAL_FRIEND_DAYS + " days, both farms played on " + R.REAL_PLAYED_DAYS + "): the model's");
  check(has("n > " + R.DOG_FOOD_DAYS) && has("interval '" + R.DOG_FOOD_DAYS + " days'") && has("tn >= " + R.TRICKS_MAX) && has(">= " + R.TRICKS_FARM + " then") && has(">= " + R.TRICKS_DAY + " then"), "update 40's dog food (28 days) and tricks (3 a crop, 3 a farm, 10 a day): the model's");
  check(has("greatest(1, base / 10) >= (7 * base + 9) / 10"), "update 40's pick sum: the model's (a tenth, at least 1; 70% kept, rounded up)");
}
const u41 = fs.readFileSync(new URL("../../supabase/updates/update-41-farm-invites.sql", import.meta.url), "utf8").split("\r\n").join("\n");
const u41body = u41.slice(u41.indexOf("-- ----- Invites: who invited whom")).trimEnd();
check(u41body.length > 1000 && setup.includes(u41body), "setup.sql holds update 41 as it is (invites, the welcome back)");
{
  // (update 41's literal numbers: the model's)
  const has = (t) => u41.includes(t);
  check(has("perform farm_give(me, 'fertiliser', " + R.INVITE_BAGS + ")") && has("farm_pay(me, 'gems', " + R.INVITE_GEMS + ",") && has("rewarded_at is not null) >= " + R.INVITES_MAX) && has(">= " + R.INVITES_OPEN + " then") && has("t.what = 'days'), 0) >= " + R.INVITE_DAYS), "update 41's invites (2 bags and 10 gems, 5 rewarded, 20 waiting, 3 days played): the model's");
  check(has("farm_day() - " + R.WELCOME_AWAY + " then") && has("'seed.' || c.id, " + R.WELCOME_SEEDS + ");\n    perform farm_give(me, 'fertiliser', " + R.WELCOME_BAGS + ")"), "update 41's welcome back (14 days away; 6 seeds and a bag): the model's");
}
const fakeRows = JSON.parse(fs.readFileSync(new URL("../pages/farm-rows.json", import.meta.url), "utf8"));
check(JSON.stringify(fakeRows) === JSON.stringify(JSON.parse(JSON.stringify(rows))), "the pretend server's rows (tests/pages/farm-rows.json) are the model's (node tools/farm-economy.mjs --json)");

// ----- the farm's pictures (tools/blender/farm_sprites.py): every crop for sale has its cell; the sheet stays small -----
const sheet = JSON.parse(fs.readFileSync(new URL("../../assets/world/sunrise/farm_sprites.json", import.meta.url), "utf8"));
const forSale = rows.crops.filter((c) => c.for_sale).map((c) => c.id);
check(["mound", "sprout"].concat(forSale).every((n) => Number.isInteger(sheet.cells[n])), "the sprite sheet has the seed mound, the sprout and every crop for sale (" + forSale.length + ")");
const png = fs.statSync(new URL("../../assets/world/sunrise/farm_sprites.png", import.meta.url)).size;
check(png < 400 * 1024, "the sprite sheet is under 400 KB (" + Math.round(png / 1024) + " KB)");

// ----- the slanted field (stage 2c): one camera for the field's picture and every cell; its maths in grow.js -----
const V = G.FIELD_VIEW;
check(["az", "el", "w", "h", "cx", "cy"].every((k) => sheet.field && sheet.field[k] === V[k]), "the field's picture was rendered from grow.js's camera (FIELD_VIEW: " + JSON.stringify(V) + ")");
const measured = sheet.field.check;
check(Object.keys(measured).length === 4 && Object.entries(measured).every(([p, [u, v]]) => { const s = G.spotOf(Number(p)); const at = G.slantAt(s.x, s.z, G.FIELD.soil); return Math.abs(at.u - u) < 0.005 && Math.abs(at.v - v) < 0.005; }), "slantAt puts the four corner plots (1, 8, 17, 24) where the render measured them on the model's soil (within half a percent)");
check(Array.from({ length: 24 }, (_, p) => { const s = G.spotOf(p); const a = G.slantAt(s.x, s.z, G.FIELD.soil); const b = G.fieldAt(a.u, a.v); const c = G.plotAt(b.x, b.z); return Math.abs(b.x - s.x) < 1e-9 && Math.abs(b.z - s.z) < 1e-9 && c && c.plot === p && c.near < 1e-9; }).every(Boolean), "fieldAt(slantAt(a plot's middle)) is its middle, and plotAt finds it there (every plot)");
{
  const at = (p) => { const s = G.spotOf(p); return G.slantAt(s.x, s.z, G.FIELD.soil); };
  const byCell = {};
  for (let p = 0; p < 24; p++) byCell[G.cellOf(p).row + "," + G.cellOf(p).col] = p;
  let ok = true;
  for (let r = 0; r < 6; r++)
    for (let c = 0; c < 4; c++) {
      if (c < 3) ok = ok && at(byCell[r + "," + (c + 1)]).u > at(byCell[r + "," + c]).u && at(byCell[r + "," + (c + 1)]).v > at(byCell[r + "," + c]).v;
      if (r < 5) ok = ok && at(byCell[r + 1 + "," + c]).u < at(byCell[r + "," + c]).u && at(byCell[r + 1 + "," + c]).v > at(byCell[r + "," + c]).v;
    }
  const top = [...Array(24).keys()].sort((a, b) => at(a).v - at(b).v);
  check(ok && top[0] === 0 && top[23] === 23, "on the screen a row of plots runs down to the right, a column down to the left; plot 1 at the top, plot 24 at the bottom");
  check([...Array(24).keys()].every((p) => at(p).u > 0 && at(p).u < 1 && at(p).v > 0 && at(p).v < 1), "every plot's middle inside the field's picture");
}
// (a plot on a phone, the field edge to edge: its diamond, and the biggest circle inside it (WCAG 2.5.8: 24 px))
for (const px of [360, 375, 390]) {
  const ppm = px / V.w;
  const wide = G.FIELD.plot * Math.SQRT2 * ppm;
  const tall = wide * Math.sin((V.el * Math.PI) / 180);
  const circle = (2 * (wide / 2) * (tall / 2)) / Math.hypot(wide / 2, tall / 2);
  check(wide >= 50 && tall >= 33.5 && circle >= 24, "a phone " + px + " px wide: a plot " + wide.toFixed(1) + " × " + tall.toFixed(1) + " px, a " + circle.toFixed(1) + " px circle inside it (24 px: WCAG 2.5.8)");
}
check(Object.keys(sheet.cells).every((n) => sheet.metres[n] > 0 && Array.isArray(sheet.feet[n]) && sheet.feet[n].every((f) => f > 0 && f < 1)) && Number.isInteger(sheet.cells.straw), "every cell has its metres across and its foot point (straw a cell too)");
const slantPng = fs.statSync(new URL("../../assets/world/sunrise/" + sheet.field.file, import.meta.url)).size;
check(slantPng <= 250 * 1024 && sheet.field.px[0] >= 1000, "the field's picture: " + sheet.field.px.join(" × ") + " px, " + Math.round(slantPng / 1024) + " KB (at most 250)");
// (a plot's time at a glance, and what's next)
check(["", "45s", "1m", "12m", "2h", "21h", "23h", "1d", "3d"].join() === [0, 45000, 60000, 11.5 * 60000, 2 * 3600000 + 10 * 60000, 20 * 3600000 + 59 * 60000, 23.2 * 3600000, 23.9 * 3600000, 3.2 * 86400000].map(G.shortTime).join(), "the short time: 45s, 1m, 12m, 2h (2 h 10 min), 21h (20 h 59 min), 23h, 1d, 3d; nothing when ripe");
{
  const now = 1e12;
  check(G.nextUp([], now) === "Nothing planted yet: tap an empty plot to plant.", "what's next: nothing planted");
  check(G.nextUp([{ plot: 4, name: "Potato", ripeAt: now + 3600000 }, { plot: 2, name: "Carrots", ripeAt: now + 12 * 60000 }], now) === "Carrots, plot 3: ripe in 12 min.", "what's next: the soonest (\"Carrots, plot 3: ripe in 12 min.\")");
  check(G.nextUp([{ plot: 5, name: "Radish", ripeAt: now - 1 }, { plot: 1, name: "Potato", ripeAt: now - 5 }, { plot: 2, name: "Carrots", ripeAt: now + 60000 }], now) === "Ripe now: Potato on plot 2 and 1 more.", "what's next: the ripe ones first");
}

// ----- growing: stages, ripe -----
check(G.stageAt(field(), potato, at(0)) === "seed" && G.stageAt(field(), potato, at(2.2)) === "sprout" && G.stageAt(field(), potato, at(6.4)) === "young" && G.stageAt(field(), potato, at(12.7)) === "growing" && G.stageAt(field(), potato, at(21)) === "ripe", "a potato: seed, sprout (10%), young (30%), growing (60%), ripe (21 hours)");
check(G.ripeAt(field(), potato) === at(21) && G.ripeAt(field({ skip: 3600 }), potato) === at(20), "ripe at 21 hours; an hour sooner with an hour's fertiliser");
check(G.progressAt(field(), potato, at(30)) === 1 && G.progressAt(field(), potato, at(-1)) === 0, "progress stays between 0 and 1");
check(G.stageAt(field({ cycle: 1 }), { grow: 100, regrow: 50 }, T0 + 50000) === "ripe", "a plant's next crop grows for its regrow time");

// ----- problems: hidden until they come; settled at ripening -----
const sick = field({ problems: [{ at: 0.2, kind: "weeds", fixed: false }, { at: 0.45, kind: "bugs", fixed: false }] });
check(G.problemsCome(sick, potato, at(3)).length === 0 && G.problemsCome(sick, potato, at(5)).length === 1 && G.problemsCome(sick, potato, at(10)).length === 2, "problems come at their share of the growing (20%: 4.2 h; 45%: 9.45 h)");
check(G.problemsCome(field({ problems: [{ at: 0.2, kind: "weeds", fixed: true }] }), potato, at(10)).length === 0, "a fixed problem has gone");
check(G.problemsFor(10 * 60) === 0 && G.problemsFor(52 * 60) === 1 && G.problemsFor(21 * 3600) === 2, "problems a crop gets: none for 10 minutes, 1 for 52 minutes, 2 for 21 hours");
check(G.careKept(8, 0) === 8 && G.careKept(8, 1) === 8 && G.careKept(8, 2) === 7 && G.careKept(20, 2) === 18 && G.careKept(20, 9) === 15, "the care loss in whole fruit: carrot 8 → 8 (1 left), 7 (2 left); potato 20 → 18; at most a quarter");

// ----- fertiliser: the rest of the stage, at most 4 hours, once a stage -----
const f1 = G.feedSkip(field(), potato, at(1));
check(f1.stage === 0 && Math.abs(f1.skip - 1.1 * 3600) < 1, "fed in the seed stage at 1 hour: skips the rest of it (1.1 hours)");
const f2 = G.feedSkip(field(), potato, at(13));
check(f2.stage === 3 && f2.skip === 4 * 3600, "fed while growing (8 hours left): 4 hours, no more");
check(G.feedSkip(field({ fed: 1 << 3 }), potato, at(13)).skip === 0 && G.feedSkip(field(), potato, at(22)).skip === 0, "not twice in a stage; not when ripe");

// ----- levels -----
check(G.levelOf(0, rows.levels).level === 1 && G.levelOf(12, rows.levels).level === 2 && G.levelOf(11.99, rows.levels).level === 1, "levels across a boundary (12 XP to level 2)");
const l10 = rows.levels.find((r) => r.level === 10);
const lv = G.levelOf(l10.total + 5, rows.levels);
check(lv.level === 10 && Math.abs(lv.into - 5) < 1e-6 && lv.toNext === l10.to_next, "level 10 and 5 XP into it");

// ----- the exchange's room -----
check(G.roomNow(0, T0, 20, at(12)) === 10 && G.roomNow(0, T0, 20, at(24 * 10)) === 140 && G.roomNow(5, T0, 20, T0) === 5, "the room fills 20 a day (10 in 12 hours) and saves up a week (140), no more");

// ----- days (Sydney), gifts and tasks waiting a week -----
check(G.farmDay(Date.UTC(2026, 11, 21, 12, 59)) === "2026-12-21" && G.farmDay(Date.UTC(2026, 11, 21, 13, 0)) === "2026-12-22", "the farm's day: midnight Sydney in summer (13:00 UTC)");
check(G.farmDay(Date.UTC(2026, 5, 21, 13, 59)) === "2026-06-21" && G.farmDay(Date.UTC(2026, 5, 21, 14, 0)) === "2026-06-22", "…and in winter (14:00 UTC)");
check(G.dayNumber("2026-01-01") === 0 && G.dayNumber("2026-12-22") === 355 && G.addDays("2026-12-30", 3) === "2027-01-02", "day numbers and adding days");
check(JSON.stringify(G.savedDays("2026-12-01", "2026-12-22")) === JSON.stringify(["2026-12-16", "2026-12-17", "2026-12-18", "2026-12-19", "2026-12-20", "2026-12-21", "2026-12-22"]), "a week of days waiting");
check(JSON.stringify(G.savedDays("2026-12-21", "2026-12-22")) === JSON.stringify(["2026-12-21", "2026-12-22"]), "…not before the farm was made");
check(G.giftOf("2026-01-07") === "gems" && G.giftOf("2026-01-01") === "seeds" && G.giftOf("2026-01-08") === "seeds", "the gift week: day 6 gems, then round again");
const task = G.tasksOf("2026-12-20")[0];
const counts = { "2026-12-19": { harvest: 10 }, "2026-12-20": { harvest: 2 }, "2026-12-22": { harvest: 3 } };
check(G.taskProgress(task, "2026-12-20", counts) === 5, "a task counts what you've done since its day began (not before)");

// ----- the field -----
const cells = Array.from({ length: 24 }, (_, p) => G.cellOf(p));
check(new Set(cells.map((c) => c.col + "," + c.row)).size === 24 && cells.every((c) => c.col >= 0 && c.col < 4 && c.row >= 0 && c.row < 6), "24 plots fill the 4 × 6 field, one each");
check(JSON.stringify(G.cellOf(0)) === JSON.stringify({ bed: 0, col: 0, row: 0 }) && JSON.stringify(G.cellOf(7)) === JSON.stringify({ bed: 1, col: 3, row: 0 }) && JSON.stringify(G.cellOf(23)) === JSON.stringify({ bed: 3, col: 3, row: 5 }), "plot 0 top left, plot 7 in bed 1, plot 23 bottom right");

// ----- the field in 3D: spotOf matches cellOf's order, every plot inside the field, on a 0.8 m grid -----
const spots = Array.from({ length: 24 }, (_, p) => G.spotOf(p));
check(spots.every((a, p) => spots.every((b, q) => (G.cellOf(p).col < G.cellOf(q).col ? a.x < b.x : true) && (G.cellOf(p).row < G.cellOf(q).row ? a.z < b.z : true))), "the 3D plots go left to right and back to front as the farm screen's");
check(spots.every((s) => Math.abs(s.x) + G.FIELD.plot / 2 <= G.FIELD.width / 2 && Math.abs(s.z) + G.FIELD.plot / 2 <= G.FIELD.depth / 2), "every plot inside the field");
const near = (a, x, z) => Math.abs(a.x - x) < 1e-6 && Math.abs(a.z - z) < 1e-6;
check(near(G.spotOf(0), -1.68, -2.48) && near(G.spotOf(7), 1.68, -2.48) && near(G.spotOf(23), 1.68, 2.48), "plot 1 back left (-1.68, -2.48), plot 8 in the right-hand back bed, plot 24 front right (worked out by hand)");

// ----- where the field goes: by the cottage, on the starter island and on new players' meadow islands (land/farm-field.js) -----
const { starter: starterPieces, starterIsland } = await import("../../js/world/land/starter.js");
const { makePersonalLand, seedOf } = await import("../../js/world/land/terrain.js");
const { homePieces } = await import("../../js/world/land/starter.js");
const { planIsland } = await import("../../js/world/land/island.js");
const { fieldSpot, fits, MOVABLE } = await import("../../js/world/land/farm-field.js");
// (an island as the garden feature sees it, from its pieces (16 × 16 tiles) and its heights; each thing's footprint
// roughly its model's: the cottage's box as its model's, a bench's, the rest by size)
function islandOf(pieces, heightAt) {
  const kinds = new Map();
  const things = [];
  for (const c of pieces) {
    for (let n = 0; n < 256; n++) kinds.set(c.cx * 16 + (n % 16) + "," + (c.cz * 16 + Math.floor(n / 16)), c.data.tiles[n]);
    for (const o of c.data.objects || []) things.push(Object.assign({}, o, { x: o.x + c.cx * 16, z: o.z + c.cz * 16 }));
  }
  const footOf = (t) => (t.a === "sunrise.cottage" ? { x: t.x, z: t.z + 0.25, hx: 3.5, hz: 3.15, r: t.r } : { x: t.x, z: t.z, hx: Math.max(0.4, 0.5 * (t.w || 1)), hz: Math.max(0.4, 0.5 * (t.w || 1)), r: t.r || 0 });
  const kindAt = (i, j) => kinds.get(i + "," + j) || null;
  const cottage = things.find((t) => t.a === "sunrise.cottage");
  return {
    kindAt,
    heightAt: (i, j) => (kindAt(i, j) && kindAt(i, j) !== "." ? heightAt(i, j) : null),
    things: things.map((t) => Object.assign({}, t, { foot: footOf(t) })),
    home: { x: cottage.x, z: cottage.z, r: cottage.r },
    door: { x: cottage.x, z: cottage.z + 4.2, hx: 1.6, hz: 1.4, r: 0 },
    size: { w: G.FIELD.width, d: G.FIELD.depth },
  };
}
const islands = [["the starter island", islandOf(starterIsland(), () => 0.45)]];
for (const name of ["a", "sunrise", "farm-7"]) {
  const seed = seedOf(name);
  const land = makePersonalLand(homePieces(), seed, null, [], planIsland(seed, "meadow", 1));
  const pieces = [];
  for (let cz = land.bounds[1]; cz < land.bounds[3]; cz++)
    for (let cx = land.bounds[0]; cx < land.bounds[2]; cx++) {
      const own = starterPieces().find((c) => c.cx === cx && c.cz === cz);
      pieces.push({ cx, cz, data: land.isHome(cx, cz) && own ? land.adopt(cx, cz, own.data) : land.chunk(cx, cz).data });
    }
  islands.push(["a meadow island (" + name + ")", islandOf(pieces, (i, j) => land.height(i + 0.5, j + 0.5))]);
}
for (const [name, isle] of islands) {
  const spot = fieldSpot(isle);
  const at = spot ? [spot.x, spot.z, spot.r.toFixed(2)].join(", ") + "; aside: " + (spot.aside.map((t) => t.a).join(" ") || "nothing") : "none";
  check(spot && Math.hypot(spot.x - isle.home.x, spot.z - isle.home.z) <= 12 && Math.abs(spot.z - isle.home.z) < 4, name + ": the field's place beside the cottage (" + at + ")");
  check(spot && spot.aside.every((t) => MOVABLE.test(t.a)), "…only its own nature moves aside");
  check(spot && fits(isle, spot.x, spot.z, spot.r) !== null, "…every tile under it land and level, nothing that stays in the way");
}
const starterIsle = islands[0][1];
check(fits(starterIsle, 16, 20, 0) === null && fits(starterIsle, 16, 10.4, 0) === null && fits(starterIsle, 3, 3, 0) === null, "not on the path, the cottage or the sea");
const bumpy = Object.assign({}, starterIsle, { heightAt: (i, j) => (starterIsle.heightAt(i, j) === null ? null : (i % 2) * 0.2) });
check(fieldSpot(bumpy) === null, "nowhere level: no place (the farm says to make room)");
const first = fieldSpot(starterIsle);
const bed = { a: "garden.raised_bed", foot: { x: first.x, z: first.z, hx: 1, hz: 0.6, r: 0 } };
const built = Object.assign({}, starterIsle, { things: starterIsle.things.concat([bed]) });
const round = fieldSpot(built);
check(round && fits(built, round.x, round.z, round.r) && !round.aside.includes(bed) && Math.hypot(round.x - first.x, round.z - first.z) > 2, "a thing you put down stays: the field goes round it");

// ----- words -----
check(G.short(6000) === "6,000" && G.short(14400) === "14.4k" && G.short(380000) === "380k" && G.short(2712345) === "2.7M" && G.short(4.2e9) === "4.2B", "short numbers: 6,000, 14.4k, 380k, 2.7M, 4.2B");
check(G.full(2712345) === "2,712,345", "full numbers, read aloud");
check(G.readyIn(130 * 60000) === "in 2 h 10 min" && G.readyIn(5 * 60000) === "in 5 min" && G.readyIn(27 * H) === "in 1 day 3 h" && G.readyIn(0) === "now" && G.readyIn(20000) === "in 1 min", "ready in: 2 h 10 min, 5 min, 1 day 3 h, now");

console.log((failed ? "Garden: " + failed + " failed, " : "Garden: ") + passed + " checks passed");
if (failed) process.exit(1);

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
const sameTasks = Array.from({ length: 12 }, (_, i) => G.addDays("2026-12-20", i)).every((d) => JSON.stringify(G.tasksOf(d).map((t) => [t.what, t.target, t.words])) === JSON.stringify(M.dailyTasks(G.dayNumber(d)).map((t) => [t.what, t.target, t.words])));
check(sameTasks, "the daily tasks match the model's, day by day");

// ----- update 38 copies the model's rows word for word; setup.sql holds update 38 as it is -----
const fs = await import("node:fs");
const u38 = fs.readFileSync(new URL("../../supabase/updates/update-38-farm.sql", import.meta.url), "utf8").split("\r\n").join("\n");
const setup = fs.readFileSync(new URL("../../supabase/setup.sql", import.meta.url), "utf8").split("\r\n").join("\n");
check(u38.includes(M.rowsSql()), "update 38's rows are the model's (node tools/farm-economy.mjs --sql), word for word");
const u38body = u38.slice(u38.indexOf("-- ----- Update 37's garden goes -----"));
check(u38body.length > 1000 && setup.includes(u38body), "setup.sql holds update 38 as it is (its farm section)");
const fakeRows = JSON.parse(fs.readFileSync(new URL("../pages/farm-rows.json", import.meta.url), "utf8"));
check(JSON.stringify(fakeRows) === JSON.stringify(JSON.parse(JSON.stringify(rows))), "the pretend server's rows (tests/pages/farm-rows.json) are the model's (node tools/farm-economy.mjs --json)");

// ----- the farm's pictures (tools/blender/farm_sprites.py): every crop for sale has its cell; the sheet stays small -----
const sheet = JSON.parse(fs.readFileSync(new URL("../../assets/world/sunrise/farm_sprites.json", import.meta.url), "utf8"));
const forSale = rows.crops.filter((c) => c.for_sale).map((c) => c.id);
check(["mound", "sprout"].concat(forSale).every((n) => Number.isInteger(sheet.cells[n])), "the sprite sheet has the seed mound, the sprout and every crop for sale (" + forSale.length + ")");
const png = fs.statSync(new URL("../../assets/world/sunrise/farm_sprites.png", import.meta.url)).size;
check(png < 400 * 1024, "the sprite sheet is under 400 KB (" + Math.round(png / 1024) + " KB)");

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

// ----- words -----
check(G.short(6000) === "6,000" && G.short(14400) === "14.4k" && G.short(380000) === "380k" && G.short(2712345) === "2.7M" && G.short(4.2e9) === "4.2B", "short numbers: 6,000, 14.4k, 380k, 2.7M, 4.2B");
check(G.full(2712345) === "2,712,345", "full numbers, read aloud");
check(G.readyIn(130 * 60000) === "in 2 h 10 min" && G.readyIn(5 * 60000) === "in 5 min" && G.readyIn(27 * H) === "in 1 day 3 h" && G.readyIn(0) === "now" && G.readyIn(20000) === "in 1 min", "ready in: 2 h 10 min, 5 min, 1 day 3 h, now");

console.log((failed ? "Garden: " + failed + " failed, " : "Garden: ") + passed + " checks passed");
if (failed) process.exit(1);

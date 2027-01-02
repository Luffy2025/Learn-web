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
check(G.TEND_XP === R.TEND_XP && G.HELP_XP === R.HELP_XP && G.DAY_ZERO === R.DAY_ZERO && R.TEND_XP_DAY === undefined && R.HELP_XP_DAY === undefined, "tending's and helping's XP (no daily cap: stage L) and day zero match the model");
check(["INVITE_BAGS", "INVITE_GEMS", "INVITES_MAX", "INVITES_OPEN", "INVITE_DAYS", "WELCOME_AWAY", "WELCOME_SEEDS", "WELCOME_BAGS"].every((k) => G[k] === R[k]), "inviting's and the welcome back's numbers match the model (stage 3c)");
check(G.PICKS_CROP === R.PICKS_CROP && G.REAL_FRIEND_DAYS === R.REAL_FRIEND_DAYS && G.REAL_PLAYED_DAYS === R.REAL_PLAYED_DAYS && G.TRICKS_CROP === R.TRICKS_MAX && G.DOG_CATCH.join() === R.DOG_CATCH.join() && G.DOG_PRICES.join() === R.DOG_PRICES.join() && G.DOG_FOOD_DAYS === R.DOG_FOOD_DAYS, "picking's, tricks' and dogs' numbers match the model (stage 3b)");
{
  let same = true;
  for (let base = 0; base <= 400; base++) for (let picked = 0; picked <= base; picked++) if (G.pickOf(base, picked) !== M.pickOf(base, picked)) same = false;
  check(same && G.pickOf(8, 0) === 1 && G.pickOf(8, 2) === 0 && G.pickOf(2, 0) === 0, "a pick's sum the same as the model's, for every crop size to 400 and every amount picked");
}
{
  const sql39 = (await import("node:fs")).readFileSync(new URL("../../supabase/updates/update-39-farm-friends.sql", import.meta.url), "utf8");
  const limits = [...sql39.matchAll(/greatest\(0, (\d+) - coalesce\(\(select sum\((?:x\.)?n\) from farm_friend_day/g)].map((m) => Number(m[1]));
  // (update 39's 30 a day is the old server's (before update 47, as fake.js's FB.farmLimitsOn): the model has no cap now)
  check(limits.length === 2 && limits.every((n) => n === 30), "helping's old 30 XP a day in update 39 (" + limits.join(", ") + ")");
}
// (stage L: a weed or a bug's price by level, from the model's rows; tricks only on crops of half an hour or more; their
// items)
check(rows.levels.every((l) => G.trickPrice(rows.levels, l.level) === M.trickPrice(l.level)) && G.trickPrice([{ level: 5 }], 5) === null && G.trickPrice(rows.levels, 999) === null, "a trick's price by level matches the model (none in rows without it: before update 47)");
check(G.TRICK_FROM === R.TRICK_FROM && G.TRICK_FROM === 1800, "tricks only on crops of half an hour or more: grow.js and the model");
check(Array.from({ length: 100 }, (_, i) => i + 1).every((L) => G.gradeOf(L) === M.gradeOf(L)), "a crop's grade by its level: grow.js's gradeOf is the model's (the Shop's cards, stage S1)");
check(G.itemOf("trick.weed").kind === "trick" && G.itemOf("trick.weed").trick === "weeds" && G.itemOf("trick.bug").trick === "bugs" && G.itemOf("trick.worm") === null, "the trick items' names");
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
  check((u40.match(new RegExp("k\\.started = p\\.started\\) >= " + R.PICKS_CROP + "\\b", "g")) || []).length === 2, "update 40's picks a crop at most (" + R.PICKS_CROP + "): the model's");
  check(has("interval '" + R.REAL_FRIEND_DAYS + " days'") && (u40.match(new RegExp("what = 'days'\\), 0\\) >= " + R.REAL_PLAYED_DAYS + "\\b", "g")) || []).length === 2, "update 40's real friends (friends " + R.REAL_FRIEND_DAYS + " days, both farms played on " + R.REAL_PLAYED_DAYS + "): the model's");
  check(has("n > " + R.DOG_FOOD_DAYS) && has("interval '" + R.DOG_FOOD_DAYS + " days'") && has("tn >= " + R.TRICKS_MAX), "update 40's dog food (28 days) and tricks (3 a crop): the model's");
  check(has("greatest(1, base / 10) >= (7 * base + 9) / 10"), "update 40's pick sum: the model's (a tenth, at least 1; 70% kept, rounded up)");
}
const u41 = fs.readFileSync(new URL("../../supabase/updates/update-41-farm-invites.sql", import.meta.url), "utf8").split("\r\n").join("\n");
const u41body = u41.slice(u41.indexOf("-- ----- Invites: who invited whom")).trimEnd();
check(u41body.length > 1000 && setup.includes(u41body), "setup.sql holds update 41 as it is (invites, the welcome back)");
const u42 = fs.readFileSync(new URL("../../supabase/updates/update-42-farm-soil-luck.sql", import.meta.url), "utf8").split("\r\n").join("\n");
const u42body = u42.slice(u42.indexOf("-- ----- The soils and the luck")).trimEnd();
check(u42body.length > 1000 && setup.includes(u42body), "setup.sql holds update 42 as it is (soil, luck, fast fertiliser)");
const u44 = fs.readFileSync(new URL("../../supabase/updates/update-44-farm-rare.sql", import.meta.url), "utf8").split("\r\n").join("\n");
check(u44.includes(M.rowsSql44()) && setup.includes(u44.slice(u44.indexOf("-- ----- Collections: the numbers model's rows")).trimEnd()), "update 44's collections are the model's rows word for word; setup.sql holds it");
const u45 = fs.readFileSync(new URL("../../supabase/updates/update-45-farm-precious.sql", import.meta.url), "utf8").split("\r\n").join("\n");
check(u45.includes(M.rowsSql45()) && setup.includes(u45.slice(u45.indexOf("-- ----- The crops' new columns")).trimEnd()), "update 45's precious crops and collection are the model's rows word for word; setup.sql holds it");
const u46 = fs.readFileSync(new URL("../../supabase/updates/update-46-farm-giants.sql", import.meta.url), "utf8").split("\r\n").join("\n");
check(u46.includes(M.rowsSql46()) && setup.includes(u46.slice(u46.indexOf("-- ----- The big bed: plot 100 allowed")).trimEnd()) && u46.includes("-" + M.BIGBED.price + ", 'The big bed'"), "update 46's giants and the big bed's price are the model's word for word; setup.sql holds it");
// (stage 5d: update 62 only adds rows: grade 4's crops and their two collections, the model's word for word; setup.sql holds it)
const u62 = fs.readFileSync(new URL("../../supabase/updates/update-62-farm-crops-4.sql", import.meta.url), "utf8").split("\r\n").join("\n");
check(u62.includes(M.rowsSql62()) && setup.includes(u62.slice(u62.indexOf("-- ----- Grade 4")).trimEnd()) && !/update farm_crops|delete from/.test(u62), "update 62's grade 4 crops and two collections are the model's rows word for word (rows added, none changed); setup.sql holds it");
// (stage 6a1: update 63's rows the model's (the first two places, their postcards, each level's bags); setup.sql holds it)
const u63 = fs.readFileSync(new URL("../../supabase/updates/update-63-farm-trips.sql", import.meta.url), "utf8").split("\r\n").join("\n");
check(u63.includes(M.rowsSql63()) && setup.includes(u63.slice(u63.indexOf("-- ----- The places, their postcards")).trimEnd()) && u63.includes("select " + M.TRIP.card + "::numeric") && u63.includes("select " + M.TRIP.level + " $$"), "update 63's places, postcards and bags are the model's rows word for word, its postcard hours and level the model's; setup.sql holds it");
// (stage 6a2: update 64's six places and their postcards, the model's, rows added only; setup.sql holds it after 63's)
const u64 = fs.readFileSync(new URL("../../supabase/updates/update-64-farm-places.sql", import.meta.url), "utf8").split("\r\n").join("\n");
check(u64.includes(M.rowsSql64()) && !/update farm_|delete from/.test(u64) && setup.includes(u64.slice(u64.indexOf("-- ----- The other six places")).trimEnd()) && setup.indexOf(u64.slice(u64.indexOf("-- ----- The other six places"), u64.indexOf("-- ----- The other six places") + 60)) > setup.indexOf("-- ----- The places, their postcards"), "update 64's six places and their postcards are the model's rows word for word (rows added only); setup.sql holds it after 63's");
// (stage 6b1: update 65's souvenirs the model's rows, its quiet finds the model's; setup.sql holds it after 64's)
const u65 = fs.readFileSync(new URL("../../supabase/updates/update-65-farm-souvenirs.sql", import.meta.url), "utf8").split("\r\n").join("\n");
check(u65.includes(M.rowsSql65()) && u65.includes("select " + M.TRIP.quiet + " $$") && setup.includes(u65.slice(u65.indexOf("-- ----- The souvenirs (read by anyone signed in)")).trimEnd()) && setup.indexOf("-- ----- The souvenirs (read by anyone signed in)") > setup.indexOf("-- ----- The other six places"), "update 65's souvenirs are the model's rows word for word, its quiet finds the model's (" + M.TRIP.quiet + "); setup.sql holds it after 64's");
// (stage 6b2: update 66's rows the model's (the travel crops, their prices by level, the places' crops, the twelfth
// collection), its packet and spares the model's; setup.sql holds it after 65's)
const u66 = fs.readFileSync(new URL("../../supabase/updates/update-66-farm-travel-crops.sql", import.meta.url), "utf8").split("\r\n").join("\n");
{
  // (stage F1: update 69 in setup.sql after 68's; its steps signed-in only, its helpers nobody's, no read policy)
  const u69 = fs.readFileSync(new URL("../../supabase/updates/update-69-farm-audit-1.sql", import.meta.url), "utf8").split("\r\n").join("\n");
  check(setup.includes(u69.slice(u69.indexOf("-- ----- Islands always open to friends")).trimEnd()) && setup.indexOf("-- ----- Islands always open to friends") > setup.indexOf("-- ----- Travel berries: a kind of crop of their own"), "update 69: setup.sql holds it after 68's");
  check(["world_reopened_take()", "farm_spare_sell(text, integer, text)"].every((s) => u69.includes("revoke execute on function " + s + " from public, anon;\ngrant execute on function " + s + " to authenticated;")) && u69.includes("revoke execute on function farm_rare_plantable(text) from public, anon, authenticated;") && !/create policy/.test(u69), "update 69's steps signed-in only, its helper nobody's; no read policy");
}
{
  // (stage 6d: update 72 only adds the model's rows; setup.sql holds the same block after 71's)
  const u72 = fs.readFileSync(new URL("../../supabase/updates/update-72-farm-crops-5.sql", import.meta.url), "utf8").split("\r\n").join("\n");
  check(u72.includes(M.rowsSql72()) && !/update farm_|delete from/.test(u72) && setup.includes(u72.slice(u72.indexOf("-- ----- Grade 5's crops")).trimEnd()) && setup.indexOf("-- ----- Grade 5's crops") > setup.indexOf("-- ----- Trips together: the invites"), "update 72's grade 5 crops and two collections are the model's rows word for word (rows added, none changed); setup.sql holds it after 71's");
}
{
  // (stage 6c2: update 71 in setup.sql after 70's; its steps signed-in only, its helpers nobody's; the join locks both farms
  // in owner order before reading its request; its numbers the model's; grow.js's TRIP the model's; the words; the 48
  // together pictures, each named both ways round, each within 20 KB)
  const u71 = fs.readFileSync(new URL("../../supabase/updates/update-71-farm-trips-together.sql", import.meta.url), "utf8").split("\r\n").join("\n");
  check(setup.includes(u71.slice(u71.indexOf("-- ----- Trips together: the invites")).trimEnd()) && setup.indexOf("-- ----- Trips together: the invites") > setup.indexOf("-- ----- The animals: every ranch settled"), "update 71: setup.sql holds it after 70's");
  check(["farm_trip_go(text, uuid, text)", "farm_trip_join(uuid, text)", "farm_trip_decline(uuid, text)", "farm_trip_friends()", "farm_together()"].every((s) => u71.includes("revoke execute on function " + s + " from public, anon;\ngrant execute on function " + s + " to authenticated;")) && ["farm_trip_roll_at(uuid, integer, numeric, timestamptz, text)", "farm_trip_invites_for(uuid)", "farm_trip_join_gold(integer, integer)", "farm_trip_join_by(farm_trips)", "farm_trip_go_as(uuid, text, text)", "farm_trip_land(uuid, text)"].every((s) => u71.includes("revoke execute on function " + s + " from public, anon, authenticated;")) && !/create policy/.test(u71), "update 71's steps signed-in only, its helpers nobody's, no read policy");
  const joinFn = u71.slice(u71.indexOf("create or replace function farm_trip_join("), u71.indexOf("end $$;", u71.indexOf("create or replace function farm_trip_join(")));
  check(joinFn.indexOf("order by x.owner for update") > 0 && joinFn.indexOf("order by x.owner for update") < joinFn.lastIndexOf("a := farm_answered(") && !joinFn.includes("farm_lock("), "update 71's join: both farms locked in owner order, then its request read (never one farm first)");
  check(u71.includes("select 0.3::numeric") && M.TRIP.joinShare === 0.3 && u71.includes("round(gold * 1.5)".replace("gold", "x.gold")) && M.TRIP.inviterGold === 1.5 && u71.includes("round(0.5 * coalesce((select b.worth from farm_trip_bags b where b.level = lvl and b.length = 'day'), 0) * hours / 20.0)") && M.TRIP.joinerGold === 0.5 && u71.includes("0.5 * hours / farm_trip_rare_every()") && M.TRIP.joinerRare === 0.5 && ["joinShare", "inviterGold", "joinerGold", "joinerRare"].every((k) => G.TRIP[k] === M.TRIP[k]), "update 71's numbers the model's (30% to join, 1.5 ×, half the gold, half the chance); grow.js's TRIP the same");
  check(G.joinGold(22000, 8.9) === M.joinGold(20, 8) && G.joinGold(22000, 8.9) === Math.round((0.5 * 22000 * 8) / 20) && G.joinBy(0, 10 * 3600000) === 3 * 3600000 && G.canInvite("night") && G.canInvite("day") && !G.canInvite("short"), "the joiner's gold (whole hours) and the last moment to join as the server's");
  check(G.inviteWords("Sam", "cat", "dog", "Pebble Bay", 0, 0, 0).startsWith("Sam's cat invites your dog on a trip to Pebble Bay: join by ") && G.notOpenWords("Pebble Bay", "Mia", "cat") === "Pebble Bay isn't open to Mia yet: your cat went on its own." && G.togetherTileWords("cat", "Mia", "dog", "Pebble Bay") === "Your cat and Mia's dog at Pebble Bay" && G.beenWithWords("Pebble Bay", ["Mia", "Sam"]) === "Been to Pebble Bay with Mia, Sam", "the trips together's words");
  const tpics = [];
  let tBytes = 0;
  for (const p of M.PLACES || []) for (const a of ["cat", "dog", "bunny"]) for (const b of ["cat", "dog", "bunny"]) {
    const name = G.togetherPicture(p.id, a, b);
    if (name !== G.togetherPicture(p.id, b, a)) tpics.push(name + " differs the other way round");
    const url = new URL("../../assets/world/sunrise/" + name, import.meta.url);
    if (!fs.existsSync(url)) tpics.push(name + " missing");
    else if (fs.statSync(url).size > 20 * 1024) tpics.push(name + " over 20 KB");
    else if (a <= b) tBytes += fs.statSync(url).size;
  }
  check((M.PLACES || []).length === 8 && !tpics.length && tBytes < 1024 * 1024, "every together picture: 8 places × 6 pairs, each within 20 KB, " + Math.round(tBytes / 1024) + " KB in all (under 1 MB)" + (tpics.length ? ": " + tpics.slice(0, 3).join(", ") : ""));
}
{
  // (stage F2: update 70 in setup.sql after 69's; its rows the model's word for word, the bale's price; its steps signed-in
  // only, its helpers nobody's; the look's refusal in the merchant's buy, never in farm_ware_give (gifts reach the meadow);
  // the rewards the model's; a bug eats in one sum with grow.js's)
  const u70 = fs.readFileSync(new URL("../../supabase/updates/update-70-farm-audit-2.sql", import.meta.url), "utf8").split("\r\n").join("\n");
  check(u70.includes(M.rowsSql70()) && setup.includes(u70.slice(u70.indexOf("-- ----- The animals: every ranch settled")).trimEnd()) && setup.indexOf("-- ----- The animals: every ranch settled") > setup.indexOf("-- ----- Islands always open to friends"), "update 70: the kinds' and grapes' rows the model's word for word; setup.sql holds it after 69's");
  check(u70.includes("-(" + M.BALE.price + "::bigint * n)") && G.RANCH.bale.price === M.BALE.price && M.BALE.price < M.BALE_49.price, "update 70: a bale " + M.BALE.price + " (the model's lowest safe price; grow.js's)");
  check(["farm_let_go(integer, text)", "farm_collect(integer[], text)"].every((s) => u70.includes("revoke execute on function " + s + " from public, anon;\ngrant execute on function " + s + " to authenticated;")) && ["farm_collect_goods(uuid, integer[], text)", "farm_bug_share(farm_plots, farm_crops)", "farm_bug_ate(farm_plots, farm_crops)", "farm_base_cared(farm_plots, farm_crops)"].every((s) => u70.includes("revoke execute on function " + s + " from public, anon, authenticated;")) && !/create policy/.test(u70) && !/create or replace function farm_ware_give\(/.test(u70), "update 70's steps signed-in only, its helpers nobody's; farm_ware_give untouched (gifts and the testers' still reach the meadow)");
  check(u70.includes("round(" + M.TRICK.xp + " * round(c.xp * coalesce(t.xp, 1), 2), 2)") && u70.includes("least(round(" + M.TRICK.worth + " * c.fruit * c.sell), round(" + M.TRICK.ownerPay + " * trk.pay))") && u70.includes("least(round(" + M.TRICK.worth + " * k.sell), round(" + M.TRICK.ownerPay + " * a.mosquito_pay))") && !/round\(0\.1 \* /.test(u70) && JSON.stringify(G.TRICK) === JSON.stringify(M.TRICK) && u70.includes("return least(" + M.TRICK.bugShare + ", " + M.TRICK.bugShare + " * s);"), "update 70's rewards the model's, whole to whoever clears first (no tenth); a bug's share at most " + M.TRICK.bugShare);
  // (a bug's share: grow.js's sum at random times, as the server's (pulled or not, past its time, ripe first))
  const pot = M.CROPS.find((c) => c.id === "veg.potato");
  const crop = { grow: pot.grow * 60, regrow: 0 };
  const g = crop.grow * 1000;
  const p0 = { started: 0, skip: 0, cycle: 0, start_tier: 0 };
  const one = (at, pulled) => G.bugShareOf(Object.assign({}, p0, { tricks: [{ at, pulled, eats: true, kind: "bugs" }] }), crop);
  check(one(0.1 * g, null) === Math.min(0.1, (0.1 * (g - 0.35 * g)) / (0.75 * g)) && one(0.1 * g, 0.2 * g) === 0 && Math.abs(one(0.1 * g, 0.5 * g) - (0.1 * 0.15) / 0.75) < 1e-12 && G.bugShareOf(Object.assign({}, p0, { tricks: [{ at: 0.1 * g, pulled: null, eats: true }, { at: 0.12 * g, pulled: null, eats: true }] }), crop) === 0.1 && G.holdsOf(Object.assign({}, p0, { tricks: [{ at: 0.1 * g, pulled: null, eats: true }] }), crop).length === 0, "a bug's share: by the time it's left past its window till ripe; pulled in time nothing; two at most 10%; an eating bug never slows");
}
{
  // (stage 6t: update 68: its row the model's, word for word; setup.sql holds it after 67's; a berry for each 2 hours and the
  // rare seed's chance and sureness the model's; its steps signed-in only)
  const u68 = fs.readFileSync(new URL("../../supabase/updates/update-68-farm-travel-food.sql", import.meta.url), "utf8").split("\r\n").join("\n");
  check(u68.includes(M.rowsSql68()) && setup.includes(u68.slice(u68.indexOf("-- ----- Travel berries: a kind of crop of their own")).trimEnd()) && setup.indexOf("-- ----- Travel berries: a kind of crop of their own") > setup.indexOf("-- ----- Swaps: offers"), "update 68: travel berries' row the model's word for word; setup.sql holds it after 67's");
  check(u68.includes("ceil(b.hours / " + M.TRIP.berryHours + ".0)") && u68.includes("farm_trip_rare_every() returns numeric language sql immutable as $$ select " + M.TRIP.rareEvery + "::numeric $$") && u68.includes("farm_trip_rare_sure() returns numeric language sql immutable as $$ select " + M.TRIP.rareSure + "::numeric $$"), "update 68: a berry for each " + M.TRIP.berryHours + " hours, the rare seed's chance hours ÷ " + M.TRIP.rareEvery + " and sure at " + M.TRIP.rareSure + ": the model's");
  check(["farm_trip_go(text, uuid, text)", "farm_merchant_berry(text)", "farm_trip_send(text, jsonb, text)"].every((s) => u68.includes("revoke execute on function " + s + " from public, anon;\ngrant execute on function " + s + " to authenticated;")) && ["farm_trip_go_as(uuid, text, text)", "farm_berry_json(uuid, jsonb, integer)", "farm_trip_rare_roll()", "farm_trip_roll(uuid, integer, numeric, timestamptz)"].every((s) => u68.includes("revoke execute on function " + s + " from public, anon, authenticated;")) && !/create policy/.test(u68), "update 68's steps signed-in only, its helpers nobody's; no read policy");
}
{
  // (stage 6c1: update 67: setup.sql holds it after 66's; its offer's days the model's; the two-person steps take both
  // farms' locks in owner order and never one farm's first (a yes and a take-back), the one-person steps their own farm's
  // first (an offer, offers off: two taps can't both pass the counts); every step not anon's; no read policy on its tables)
  const u67 = fs.readFileSync(new URL("../../supabase/updates/update-67-farm-swaps.sql", import.meta.url), "utf8").split("\r\n").join("\n");
  const fnOf = (name) => u67.slice(u67.indexOf("create or replace function " + name + "("), u67.indexOf("end $$;", u67.indexOf("create or replace function " + name + "(")));
  check(setup.includes(u67.slice(u67.indexOf("-- ----- Swaps: offers")).trimEnd()) && setup.indexOf("-- ----- Swaps: offers") > setup.indexOf("-- ----- Travel crops: their kind") && u67.includes("farm_swap_days() returns integer language sql immutable as $$ select " + M.SWAP.days + " $$"), "update 67: setup.sql holds it after 66's; an offer's days the model's (" + M.SWAP.days + ")");
  const two = ["farm_swap_answer", "farm_swap_back"].map(fnOf);
  const one = ["farm_swap_offer", "farm_swap_off"].map(fnOf);
  check(two.every((f) => f.includes("order by owner for update") && !f.includes("farm_lock(") && f.indexOf("order by owner for update") < f.lastIndexOf("farm_answered(")) && one.every((f) => f.includes("perform farm_lock(me);") && f.indexOf("perform farm_lock(me);") < f.indexOf("farm_answered(")), "update 67's lock order: a yes and a take-back lock both farms in owner order (never one first); an offer and offers off their own farm first");
  const steps = ["farm_swap_friends()", "farm_swap_spares(uuid)", "farm_swaps()", "farm_swap_offer(uuid, text, text, text)", "farm_swap_answer(bigint, boolean, text)", "farm_swap_back(bigint, text)", "farm_swap_off(uuid, boolean, text)"];
  check(steps.every((s) => u67.includes("revoke execute on function " + s + " from public, anon;\ngrant execute on function " + s + " to authenticated;")) && !/create policy/.test(u67), "update 67's steps and reads: signed-in players only; no read policy on its tables");
}
check(u66.includes(M.rowsSql66()) && u66.includes("select " + M.TRIP.packet + " $$") && u66.includes("select " + M.TRIP.spareEvery + " $$") && setup.includes(u66.slice(u66.indexOf("-- ----- Travel crops: their kind")).trimEnd()) && setup.indexOf("-- ----- Travel crops: their kind") > setup.indexOf("-- ----- The souvenirs (read by anyone signed in)"), "update 66's rows are the model's word for word, its packet (" + M.TRIP.packet + ") and spares (every " + M.TRIP.spareEvery + "th) the model's; setup.sql holds it after 65's");
// (Supabase's GitHub link: every update from 59 on in supabase/migrations, word for word, in order (tools/migrations.mjs))
{
  const MG = await import("../../tools/migrations.mjs");
  const list = MG.migrationFiles();
  const dir = new URL("../../supabase/migrations/", import.meta.url);
  const have = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith(".sql")).sort() : [];
  const bad = list.filter((x) => !have.includes(x.to) || fs.readFileSync(new URL(x.to, dir), "utf8") !== x.text).map((x) => x.to);
  check(list.length >= 5 && !bad.length && have.length === list.length && JSON.stringify(have) === JSON.stringify(list.map((x) => x.to)), "Supabase's migrations: every update from 59 on, word for word, in order (" + (bad.join(", ") || have.length + " files") + "; node tools/migrations.mjs)");
}
{
  // (stage 6a1: grow.js's TRIP the model's; the bag's rules; the words with their day; the pets' numbers for Blender)
  check(JSON.stringify(G.TRIP) === JSON.stringify(M.TRIP), "grow.js's TRIP is the model's");
  const crops = rows.crops;
  const kinds = rows.ranch ? rows.ranch.kinds : [];
  check(G.packable("veg.potato", crops) && G.packable("goods.egg", crops) && !G.packable("veg.potato~plump", crops) && !G.packable("veg.potato~rare", crops) && !G.packable("goods.egg~giant", crops) && !G.packable("veg.grass", crops) && !G.packable("fruit.guard_berry", crops) && !G.packable("seed.veg.potato", crops) && !G.packable("fruit.dusk_melon", crops) && !G.packable("veg.giant_pumpkin", crops), "a bag: plain crops and ranch goods only (never lucky, rare, giant, grass, the guard's, seeds, precious or a giant's fruit)");
  const potato = crops.find((c) => c.id === "veg.potato").sell;
  const fb = G.fillBag(10 * potato + 1, { "veg.potato": 30, "veg.radish": 2, "veg.potato~plump": 9 }, crops, kinds);
  check(fb.enough && fb.bag["veg.potato"] === 11 && !fb.bag["veg.potato~plump"] && fb.worth >= 10 * potato + 1 && !G.fillBag(10 * potato, { "veg.potato": 3 }, crops, kinds).enough, "the bag filled for you from what you hold most of, just enough; not enough said");
  const t0 = Date.parse("2027-01-04T10:00:00");
  const tw = G.tripWords({ back_at: new Date(t0 + 3 * 3600000).toISOString(), place: "pebble_bay" }, t0, rows.places, 0);
  const tt = G.tripWords({ back_at: new Date(t0 + 20 * 3600000).toISOString(), place: "pebble_bay" }, t0, rows.places, 0);
  check(/^Away on a trip to Pebble Bay: back about 1:00/.test(tw) && /^Away on a trip to Pebble Bay: back tomorrow about 6:00/.test(tt) && G.tripWords({ back_at: new Date(t0 - 1).toISOString(), place: "snowcap" }, t0, rows.places) === "Home from Snowcap Village" && G.backWords("dog", "Pebble Bay") === "Your dog's back from Pebble Bay!", "the trip in words, its day said (" + tw + "; " + tt + ")");
  const pj = JSON.parse(fs.readFileSync(new URL("../../tools/blender/pets.json", import.meta.url), "utf8"));
  const PS = await import("../../js/world/people/pet-shapes.js");
  // (every postcard on the server's rows: its three pictures (one with each pet), each at most 20 KB; each pet's own)
  const pics = [];
  let picBytes = 0;
  for (const c of rows.postcards || []) for (const pet of ["cat", "dog", "bunny"]) {
    const url = new URL("../../assets/world/sunrise/" + G.postcardPicture(c.id, pet), import.meta.url);
    if (!fs.existsSync(url)) pics.push(G.postcardPicture(c.id, pet) + " missing");
    else if (fs.statSync(url).size > 20 * 1024) pics.push(G.postcardPicture(c.id, pet) + " over 20 KB");
    else picBytes += fs.statSync(url).size;
  }
  for (const pet of ["cat", "dog", "bunny"]) if (!fs.existsSync(new URL("../../assets/world/sunrise/pets/" + pet + ".webp", import.meta.url))) pics.push("pets/" + pet + ".webp missing");
  check(!pics.length && (rows.postcards || []).length === 48 && rows.postcards.length === M.postcardRows().length && picBytes <= 1.2 * 1024 * 1024, "every postcard's three pictures (one with each pet) and each pet's picture, each at most 20 KB, all at most 1.2 MB (" + (pics.join(", ") || (rows.postcards.length * 3) + " pictures, " + Math.round(picBytes / 1024) + " KB") + ")");
  // (stage 6b1: every souvenir's picture, each at most 8 KB, all at most about 200 KB; each place three keepsakes then its
  // thing; the words)
  const sp = [];
  let spBytes = 0;
  for (const x of rows.souvenirs || []) {
    const url = new URL("../../assets/world/sunrise/" + G.souvenirPicture(x.id), import.meta.url);
    if (!fs.existsSync(url)) sp.push(x.id + " missing");
    else if (fs.statSync(url).size > 8 * 1024) sp.push(x.id + " over 8 KB");
    else spBytes += fs.statSync(url).size;
  }
  check(!sp.length && (rows.souvenirs || []).length === 32 && spBytes <= 200 * 1024, "every souvenir's picture, each at most 8 KB, all at most 200 KB (" + (sp.join(", ") || Math.round(spBytes / 1024) + " KB") + ")");
  check((rows.places || []).every((p) => { const l = G.souvenirsOf(rows, p.id); return l.length === 4 && l.slice(0, 3).every((x) => x.kind === "keepsake" && !x.item) && l[3].kind === "thing" && /^garden\.trip_/.test(l[3].item); }), "each place: three keepsakes, then its thing last (an island thing, garden.trip_…)");
  check(G.hasShelf(rows) && !G.hasShelf({ souvenirs: [] }) && G.broughtWords(rows, ["pebble_bay.1"], ["snow_globe"]) === " It brought a snow globe and a postcard." && G.broughtWords(rows, [], ["sea_glass"]) === " It brought a jar of sea glass." && G.broughtWords(rows, [], []) === "" && G.shelfBlankWords("dog") === "Not found yet: your dog will bring it home one day", "the shelf's sign (the rows' souvenirs) and words: what it brought, a blank tile's");
  check(G.souvenirWhere(rows, "garden.trip_windmill", 12) === "Your pet brings it home from Windmill Hill, which opens at level 30." && G.souvenirWhere(rows, "garden.trip_lighthouse", 12) === "Your pet brings it home from Pebble Bay, once that place's postcards are all found." && G.souvenirWhere({ souvenirs: [] }, "garden.trip_sled", 12) === "It comes with pet trips on your farm.", "a souvenir thing's where, in Build's words: above your level, open, before update 65");
  // (stage 6t: travel food: the sign; a berry for each 2 hours; the chance's words true to hours ÷ 100, as fixed strings;
  // travel berries never × the soil and never produce; the crop's row the model's)
  check(G.hasFood({ trip: { food: true } }) && !G.hasFood({ trip: {} }) && G.foodOf(2) === 1 && G.foodOf(10) === 5 && G.foodOf(20) === 10 && G.TRIP_FOOD === M.TRAVEL_BERRY.id, "travel food: the sign 68 is there; a berry for each 2 hours away (1, 5, 10)");
  check(G.rareChanceWords("day") === "About 1 in 5 day trips brings a rare seed." && G.rareChanceWords("night") === "About 1 in 10 overnight trips brings a rare seed." && G.rareChanceWords("short") === "About 1 in 50 short trips brings a rare seed." && M.rareOneIn(20) === 5 && M.rareOneIn(2) === 50, "the rare seed's chance in words, true to hours ÷ 100 at every length");
  check(G.cropBase(M.TRAVEL_BERRY, 4, 0) === 20 && G.cropBase(M.TRAVEL_BERRY, 4, 1) === 19 && G.cropBase(rows.crops.find((c) => c.id === "veg.potato"), 4, 0) > 20 && G.itemOf(G.TRIP_FOOD).kind === "trip" && G.itemOf("seed." + G.TRIP_FOOD).kind === "seed", "20 travel berries on golden soil (19 with a problem left): never × the soil; never produce (no Sell), its seed in the seed bag");
  check(G.heldBerriesWords(37) === "You have 37 travel berries." && G.heldBerriesWords(1) === "You have 1 travel berry." && G.heldBerriesWords(0) === "You have no travel berries yet." && G.shortBerriesWords(10, 4) === "Your pet needs 10 travel berries for that trip: you have 4." && G.tripGoldWords(1200) === " +1,200 farm gold" && /once you have the paddock/.test(G.whereBerriesWords(false)) && /each visit/.test(G.whereBerriesWords(true)), "travel food's words: held, short, the card's gold, where berries come from before the paddock and after");
  check(M.TRAVEL_BERRY.fruit === 20 && M.TRAVEL_BERRY.special === "trip" && M.TRAVEL_BERRY.level === 10 && M.TRAVEL_BERRY.sell === rows.crops.find((c) => c.id === "veg.potato").sell && !M.TRAVEL_BERRY.for_sale && M.berrySeedPrice(20) === M.tripWorth(20, 20) && !G.newSeedsAt({ crops: [M.TRAVEL_BERRY] }, 1, 100).length && G.seedRank(M.TRAVEL_BERRY, false) === 1, "travel berries' row: 20 a harvest, level 10, a potato's price (for a fine or a trick's gold), never for sale; the seed a day bag's worth; never in the level-up card or first by last seed");
  // (stage 6c1: swaps: SWAP the model's; the sign; spares; the words)
  {
    const pc = rows.postcards.find((c) => c.place === "starry_dunes" && c.n === 5);
    const sn = rows.postcards.find((c) => c.place === "snowcap" && c.n === 3);
    const sd = rows.places.find((p) => p.id === "starry_dunes");
    check(JSON.stringify(G.SWAP) === JSON.stringify(M.SWAP) && G.hasSwaps({ trip: { swaps: true } }) && !G.hasSwaps({ trip: {} }) && !G.hasSwaps({}), "grow.js's SWAP is the model's; the sign 67 is there (the trip's swaps)");
    check(JSON.stringify(G.spareCopies([{ card: "a.1", n: 1 }, { card: "a.2", n: 3 }, { card: "b.1", n: 2 }])) === JSON.stringify({ "a.2": 2, "b.1": 1 }), "spares: a postcard found more than once, its copies n − 1");
    check(G.cardName(rows, pc.id) === "Starry Dunes 5" && G.offerWords(rows, sn.id, pc.id, "Mia") === "Offer your Snowcap Village 3 for Mia's Starry Dunes 5?", "a card's name; Offer's question");
    const o = { give: sn.id, take: pc.id, name: "Mia" };
    check(G.swapWords(rows, Object.assign({ mine: true, state: "swapped", gems: 10 }, o)) === "Mia swapped: Starry Dunes 5 is yours. And 10 gems: a place's postcards all found!" && G.swapWords(rows, Object.assign({ mine: true, state: "declined" }, o)) === "Mia kept their cards this time." && G.swapWords(rows, Object.assign({ mine: false, state: "open" }, o, { name: "Sam" })) === "Sam offers Snowcap Village 3 for your Starry Dunes 5." && G.swapWords(rows, Object.assign({ mine: false, state: "gone", went: pc.id }, o)) === "Starry Dunes 5 already went to another friend." && G.swapWords(rows, Object.assign({ mine: true, state: "gone", went: sn.id }, o)) === "Snowcap Village 3 already went to another friend." && G.swapWords(rows, Object.assign({ mine: true, state: "gone" }, o)) === "One of those postcards already went to another friend." && G.swapWords(rows, Object.assign({ mine: false, state: "lapsed" }, o, { name: null })) === "A friend's offer ran out.", "an offer's words: swapped (with gems), kept, offered, gone, lapsed (a friend no more: \"a friend\")");
    check(G.givenWords({ given: true, given_by: "Sam" }) === "from Sam" && G.givenWords({ given: true, given_by: null }) === "from a friend" && G.givenWords({ given: false }) === "" && G.hasItWords("Mia") === "Mia has this one already" && G.hasItWords(null) === "They have this one already" && G.newForWords("Mia") === "new for Mia", "a given card's words (a friend no more: \"from a friend\"); has it already; new for them");
    check(G.peekWords(sd) === "Starry Dunes: opens at level 50." && G.peekGemsWords(sd, 6, 6) === "All 6 found: its 10 gems come at level 50." && G.placeOpenWords(rows, { place: "starry_dunes", gems: 10 }) === "Starry Dunes' postcards were all found already: 10 gems!", "the peek at a place above your level; a level-up opening a set found already");
  }
  // (stage 6b2: the travel crops: grow.js's price the model's at every level, from the rows; the words; never in the level-up
  // list or a quick tap's "last seed"; their models, registry, collision; the second sheet (its cells, its size), the first
  // sheet without them)
  const trav = G.travelOf(rows);
  check(trav.length === 8 && G.hasTravel(rows) && Array.from({ length: 100 }, (_, i) => i + 1).every((L) => G.travelPrice(rows, L) === M.travelPrice(L)) && G.sellPriceOf(trav[0], rows, 50) === M.travelPrice(50) && G.sellPriceOf(rows.crops.find((c) => c.id === "veg.potato"), rows, 50) === rows.crops.find((c) => c.id === "veg.potato").sell, "a travel crop's price by your level: grow.js's from the rows the model's at every level; any other crop its own");
  check(G.packetWords(rows, [{ crop: "veg.sea_kale", n: 1 }, { crop: "veg.sea_kale", n: 1 }, { crop: "fruit.cloudberry", n: 1 }]).join("; ") === "2 packets of sea kale seeds; a packet of cloudberry seeds" && G.broughtWords(rows, ["pebble_bay.1"], [], [{ crop: "veg.sea_kale", n: 1 }]) === " It brought a packet of sea kale seeds and a postcard." && G.travelSeedWords(rows, trav[0], 2) === "2 sea kale seeds from your pet's trips", "the packets' words, the card's, the seed picker's");
  check(!G.newSeedsAt(rows, 1, 100).some((w) => trav.some((c) => w.startsWith(c.name))) && G.newSeedsAt(rows, 41, 41).join() === "Rice" && G.seedRank(trav[0], false) === 1 && G.seedRank(rows.crops.find((c) => c.id === "veg.potato"), false) === 0, "never in the level-up card's new seeds; their seeds after the ordinary ones (never first by last seed)");
  {
    const regT = JSON.parse(fs.readFileSync(new URL("../../assets/world/registry.json", import.meta.url), "utf8")).items;
    const CT = JSON.parse(fs.readFileSync(new URL("../../assets/world/collide.json", import.meta.url), "utf8")).models;
    const sheetT = JSON.parse(fs.readFileSync(new URL("../../assets/world/sunrise/farm_sprites.json", import.meta.url), "utf8"));
    const glbT = (file) => {
      const b = fs.readFileSync(new URL("../../assets/world/" + file, import.meta.url));
      const j = JSON.parse(b.slice(20, 20 + b.readUInt32LE(12)).toString("utf8"));
      return { tris: j.meshes.reduce((t, m) => t + m.primitives.reduce((u, p) => u + j.accessors[p.indices].count / 3, 0), 0), mats: (j.materials || []).map((x) => x.name), meshes: j.meshes.length };
    };
    const IDX = fs.readFileSync(new URL("../../js/world/features/garden/index.js", import.meta.url), "utf8");
    const off = [];
    for (const c of trav.concat([M.TRAVEL_BERRY], M.EVENT_CROPS)) { // (stage 6t: travel berries too; 7c1: the events' crops)
      const m = (IDX.match(new RegExp('"' + c.id.replace(".", "\\.") + '": "(garden\\.crop_[a-z_]+)"')) || [])[1];
      const r = m && regT.find((i) => i.id === m);
      const g = r && glbT(r.file);
      if (!r || r.tray !== false || !CT[m] || !g || g.tris > 2000 || g.mats.length !== 1 || !/_own$/.test(g.mats[0]) || !sheetT.sheet2 || !Number.isInteger(sheetT.sheet2.cells[c.id]) || c.id in sheetT.cells) off.push(c.id + " " + JSON.stringify(g || null));
    }
    const png2 = fs.statSync(new URL("../../assets/world/sunrise/" + (sheetT.sheet2 || {}).file, import.meta.url)).size;
    // (stage 6d: grade 5's nine on the second sheet too, the same way)
    for (const c of M.CROPS.filter((x) => x.stage >= 6)) { // (stage 7d: and grade 6's; 7e: grade 7's)
      const m = (IDX.match(new RegExp('"' + c.id.replace(".", "\\.") + '": "(garden\\.crop_[a-z_]+)"')) || [])[1];
      const r = m && regT.find((i) => i.id === m);
      const g = r && glbT(r.file);
      if (!r || r.tray !== false || !CT[m] || !g || g.tris > 2000 || g.mats.length !== 1 || !/_own$/.test(g.mats[0]) || !Number.isInteger(sheetT.sheet2.cells[c.id]) || c.id in sheetT.cells) off.push(c.id + " " + JSON.stringify(g || null));
    }
    check(!off.length && png2 <= 300 * 1024 && Object.keys(sheetT.sheet2.cells).length === 49, "each travel crop, travel berries, grade 5's, 6's and 7's crops, Lunar New Year's four, Mid-Autumn's four and the alpaca's coat: its model (at most 2,000 triangles, its own one material), registry entry and collision, its cell in the second sheet (" + Math.round(png2 / 1024) + " KB of 300), never in the first" + (off.length ? " (" + off.join("; ") + ")" : ""));
  }
  const PJ = await import("../../tools/pets-json.mjs");
  check(JSON.stringify(pj) === JSON.stringify(PJ.petsJson()) && pj.scale === PS.PET_SCALE, "the pets for Blender are pet-shapes.js's own numbers, every pet, colour and tilt (node tools/pets-json.mjs)");
  // (World's pets feature says the away words as grow.js does (features never import features): the same at its times)
  const PF = await import("../../js/world/features/pets/index.js");
  const same = [3, 9, 20, 30, 50].every((h) => {
    const back = t0 + h * 3600000;
    return PF.awayWords(back, t0, 0) === G.tripWords({ back_at: new Date(back).toISOString() }, t0, [], 0);
  });
  check(same, "World's away words are the farm's (" + PF.awayWords(t0 + 20 * 3600000, t0, 0) + ")");
}
check(u44.includes("farm_golden_roll() < " + M.GOLDEN + " or") && u44.includes("+ 1 >= " + M.GOLDEN_SURE + ";") && u44.includes("today - " + (M.RARE_WAIT_DAYS - 1)) && u44.includes("perform farm_give(me, 'bean.golden', " + M.GOLDEN_BEANS + ")") && u44.includes("if lv >= " + M.BEANS_FROM + " then"), "update 44's golden (1 in 100, the 20th, 2 beans), the 4 weeks and level 40's bean: the model's");
// (stage L: update 47's trick prices are the model's; no daily cap left in its functions; tricks from half an hour)
const u47 = fs.readFileSync(new URL("../../supabase/updates/update-47-farm-no-limits.sql", import.meta.url), "utf8").split("\r\n").join("\n");
check(u47.includes(M.rowsSql47()) && setup.includes(u47.slice(u47.indexOf("-- ----- The items' names: update 42's and the weeds")).trimEnd()) && !/fast_used|help_xp_left|xp_left|30 - tend_used|left_today/.test(u47) && u47.includes("if c.grow < " + M.TRICK_FROM * 60 + " then"), "update 47's trick prices are the model's rows word for word, no daily cap in it, tricks from half an hour; setup.sql holds it");
const u43 = fs.readFileSync(new URL("../../supabase/updates/update-43-farm-crops-2.sql", import.meta.url), "utf8").split("\r\n").join("\n");
check(u43.includes(M.rowsSql43()) && setup.includes(u43.slice(u43.indexOf("-- (the numbers model's rows for update 43")).trimEnd()), "update 43's crops are the model's rows word for word; setup.sql holds it");
{
  // (every crop for sale: its picture, its 3D model in index.js's MODELS, its registry entry and its model file; each
  // crop model's own material (`..._own`) one model's (the soil's shared))
  const indexJs = fs.readFileSync(new URL("../../js/world/features/garden/index.js", import.meta.url), "utf8");
  const registry = JSON.parse(fs.readFileSync(new URL("../../assets/world/registry.json", import.meta.url), "utf8")).items;
  const missing = [];
  const owners = {};
  const parts = []; // (stage 5d: grade 4's models one mesh, one part each (the plan's))
  // (stage S3's task review: special plants too (not for sale: bought in Rare), and every plant alone between its crops)
  for (const c of rows.crops.filter((x) => x.for_sale || x.special === "plant" || x.special === "feed")) {
    const m = new RegExp('"' + c.id.replace(".", "\\.") + '": "(garden\\.[a-z_]+)"').exec(indexJs);
    const item = m && registry.find((r) => r.id === m[1]);
    const file = item && new URL("../../assets/world/" + item.file, import.meta.url);
    if (!m || !item || !fs.existsSync(file)) { missing.push(c.id); continue; }
    const b = fs.readFileSync(file);
    const j = JSON.parse(b.slice(20, 20 + b.readUInt32LE(12)).toString());
    for (const mat of j.materials || []) if (/_own$/.test(mat.name) && mat.name !== "garden_soil_own") (owners[mat.name] = owners[mat.name] || new Set()).add(m[1]);
    if (c.stage === "5" && !((j.meshes || []).length === 1 && j.meshes[0].primitives.length === 1 && (j.materials || []).length === 1)) parts.push(c.id);
  }
  check(!parts.length && rows.crops.filter((x) => x.stage === "5").length === 8, "grade 4's 8 models: one mesh, one part and one material each (" + (parts.join(", ") || "all") + ")");
  // (and every model in the farm's pack (the game shares materials by their pack and name, render/assets.js): a material's
  // name one definition in it. Other packs' clashes from before stage 4b (leaves_own; the cosy furniture's book_0 to
  // book_7) are a separate fix)
  const defs = {};
  // (a crop look sharing its ripe model's picture (`picture`, the final review) carries none: its ripe model's definition counts)
  for (const it of registry.filter((r) => r.file && /\.glb$/.test(r.file) && r.pack === "Sunrise garden (made in Blender)" && !r.picture)) {
    const url = new URL("../../assets/world/" + it.file, import.meta.url);
    if (!fs.existsSync(url)) continue;
    const b = fs.readFileSync(url);
    const j = JSON.parse(b.slice(20, 20 + b.readUInt32LE(12)).toString());
    for (const mat of j.materials || []) {
      const name = it.pack + "/" + mat.name;
      const key = JSON.stringify({ c: (mat.pbrMetallicRoughness || {}).baseColorFactor || null, t: Boolean((mat.pbrMetallicRoughness || {}).baseColorTexture), a: mat.alphaMode || "OPAQUE" });
      (defs[name] = defs[name] || {})[key] = true;
    }
  }
  const clashes = Object.entries(defs).filter(([n, d]) => Object.keys(d).length > 1 && !/\/leaves_own$/.test(n)).map(([n]) => n);
  check(!clashes.length, "the garden pack's material names: one definition each (" + (clashes.join(", ") || "none new") + ")");
  const shared = Object.entries(owners).filter(([, set]) => set.size > 1).map(([n]) => n);
  check(!missing.length, "every crop for sale has its 3D model (MODELS), registry entry and model file (" + (missing.join(", ") || rows.crops.filter((x) => x.for_sale).length + " crops") + ")");
  check(!shared.length, "each crop model's own material is its own (shared by name they'd take each other's colours: " + (shared.join(", ") || "none") + ")");
}
check(u42.includes(M.rowsSql42()), "update 42's soils and luck are the model's rows word for word (node tools/farm-economy.mjs --sql42)");
check(u42.includes("-(" + M.FAST.gems + " * n)") && u42.includes("least(" + M.FAST.skip + ", (1 - prog) * span)") && u42.includes("fast_used >= 3") && M.FAST.perDay === undefined && u42.includes("(1 - prog) * span < " + M.FAST.least) && u42.includes("c.grow >= " + M.LUCK_FROM * 60), "update 42's fast fertiliser (5 gems, 4 hours, 3 a day, not under half an hour) and luck's half hour: the model's");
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
const forSale = rows.crops.filter((c) => c.for_sale || c.special === "plant" || c.special === "feed").map((c) => c.id);
const again = rows.crops.filter((c) => c.harvests > 1 && (c.for_sale || c.special)).map((c) => c.id + ":vine");
check(["mound", "sprout"].concat(forSale, again).every((n) => Number.isInteger(sheet.cells[n]) || (/^[a-z]+\.[a-z_]+$/.test(n) && Number.isInteger(((sheet.sheet2 || {}).cells || {})[n]))), /* (stage 6d: grade 5's on the second sheet) */ "the sprite sheet has the seed mound, the sprout, every crop for sale and every special plant (" + forSale.length + "), each plant that crops again alone (" + again.join(", ") + ")");
{
  // (each plant that crops again: its model alone between crops in index.js's BETWEEN, registered, its file there)
  const indexJs = fs.readFileSync(new URL("../../js/world/features/garden/index.js", import.meta.url), "utf8");
  const registry = JSON.parse(fs.readFileSync(new URL("../../assets/world/registry.json", import.meta.url), "utf8")).items;
  const between = /const BETWEEN = \{([^}]*)\}/.exec(indexJs)[1];
  const lost = rows.crops.filter((c) => c.harvests > 1 && (c.for_sale || c.special)).filter((c) => {
    const m = new RegExp('"' + c.id.replace(".", "\\.") + '": "(garden\\.[a-z_]+)"').exec(between);
    const item = m && registry.find((r) => r.id === m[1]);
    return !item || !fs.existsSync(new URL("../../assets/world/" + item.file, import.meta.url));
  }).map((c) => c.id);
  check(!lost.length, "every plant that crops again has its model alone between crops, registered, its file there" + (lost.length ? " (missing: " + lost.join(", ") + ")" : ""));
}
// (the farm rework, stage 2b: the sheets as WebP, named in the JSON; the first within 400 KB, the others 300 KB, as before)
const sheetJ = JSON.parse(fs.readFileSync(new URL("../../assets/world/sunrise/farm_sprites.json", import.meta.url), "utf8"));
const sheetSizes = [sheetJ.file, sheetJ.sheet2.file, sheetJ.field_decos.file].map((f) => [f, fs.statSync(new URL("../../assets/world/sunrise/" + f, import.meta.url)).size]);
check(sheetSizes.every(([f, n], i) => /\.webp$/.test(f) && n <= (i ? 300 : 400) * 1024), "the picture sheets are WebP, the first within 400 KB, the others 300 KB (" + sheetSizes.map(([f, n]) => f + " " + Math.round(n / 1024) + " KB").join(", ") + ")");

// (the farm rework, stage 3a1: each growing stage's own look: every crop index.js lists (STAGED) has its leafy and bloom
// models (registered and there) and cells on the stages' sheets, each sheet within 300 KB)
{
  const ij = fs.readFileSync(new URL("../../js/world/features/garden/index.js", import.meta.url), "utf8");
  const staged = JSON.parse("[" + /export const STAGED = new Set\(\[([^\]]*)\]\)/.exec(ij)[1] + "]");
  const regS = JSON.parse(fs.readFileSync(new URL("../../assets/world/registry.json", import.meta.url), "utf8")).items;
  const sj = JSON.parse(fs.readFileSync(new URL("../../assets/world/sunrise/farm_sprites.json", import.meta.url), "utf8"));
  const moreCells = Object.assign({}, ...(sj.more || []).map((m) => m.cells));
  const lacks = [];
  for (const id of staged) {
    const ripe = new RegExp('"' + id.replace(".", "\\.") + '": "(garden\\.[a-z_]+)"').exec(ij);
    for (const st of ["leafy", "bloom"]) {
      const item = ripe && regS.find((r) => r.id === ripe[1] + "_" + st);
      if (!item || item.tray !== false || !fs.existsSync(new URL("../../assets/world/" + item.file, import.meta.url))) lacks.push(id + " " + st + " model");
      if (moreCells[id + ":" + st] === undefined) lacks.push(id + ":" + st + " cell");
    }
  }
  // (stage 3a2: each stage model's materials its ripe one's (the game shares a material by name: one picture), its
  // triangles at most the ripe one's)
  const glbOf = (file) => {
    const b = fs.readFileSync(new URL("../../assets/world/" + file, import.meta.url));
    const j = JSON.parse(b.slice(20, 20 + b.readUInt32LE(12)).toString("utf8"));
    return { mats: (j.materials || []).map((m) => m.name).sort().join(), tris: j.meshes.reduce((t, m) => t + m.primitives.reduce((u, q) => u + j.accessors[q.indices].count / 3, 0), 0) };
  };
  for (const id of staged) {
    const ripe = new RegExp('"' + id.replace(".", "\\.") + '": "(garden\\.[a-z_]+)"').exec(ij);
    const r = ripe && regS.find((x) => x.id === ripe[1]);
    if (!r) continue;
    const g = glbOf(r.file);
    for (const st of ["leafy", "bloom"]) {
      const item = regS.find((x) => x.id === ripe[1] + "_" + st);
      if (!item) continue;
      const h = glbOf(item.file);
      if (h.mats !== g.mats || h.tris > g.tris) lacks.push(id + " " + st + ": materials " + h.mats + " (ripe " + g.mats + "), " + h.tris + " triangles (ripe " + g.tris + ")");
    }
  }
  // (stage 3e1: each between-crops model (BETWEEN: the plant alone, between its crops) of its ripe one's material, its
  // triangles at most the ripe one's)
  const between = JSON.parse(/const BETWEEN = (\{[^}]*\})/.exec(ij)[1]);
  const betweenLacks = [];
  for (const [id, model] of Object.entries(between)) {
    const ripe = new RegExp('"' + id.replace(".", "\\.") + '": "(garden\\.[a-z_]+)"').exec(ij);
    const r = ripe && regS.find((x) => x.id === ripe[1]);
    const b = regS.find((x) => x.id === model);
    if (!r || !b) { betweenLacks.push(id + " (no model)"); continue; }
    const g = glbOf(r.file), h = glbOf(b.file);
    if (h.mats !== g.mats || h.tris > g.tris) betweenLacks.push(id + ": materials " + h.mats + " (ripe " + g.mats + "), " + h.tris + " triangles (ripe " + g.tris + ")");
  }
  check(Object.keys(between).length >= 9 && !betweenLacks.length, "each between-crops model of its ripe one's material, its triangles at most the ripe one's (" + Object.keys(between).length + ")" + (betweenLacks.length ? ": " + betweenLacks.join(", ") : ""));
  // (the farm rework's final review: every young, growing and between-crops look carries no picture of its own, its
  // registry line naming the ripe model whose picture it shares (tools/share-pictures.mjs, run after building crops))
  const unshared = [];
  for (const item of regS) {
    const m = /^(garden\.[a-z_]+?)_(leafy|bloom|vine|bare|cut)$/.exec(item.id);
    const ripeItem = m && regS.find((x) => x.id === m[1]);
    if (!ripeItem || !/^garden\.(crop|farm|plant)_/.test(item.id)) continue;
    const b = fs.readFileSync(new URL("../../assets/world/" + item.file, import.meta.url));
    const j = JSON.parse(b.slice(20, 20 + b.readUInt32LE(12)).toString("utf8"));
    if ((j.images || []).length || item.picture !== ripeItem.id) unshared.push(item.id);
  }
  check(!unshared.length, "each crop look shares its ripe model's picture, carrying none of its own (tools/share-pictures.mjs)" + (unshared.length ? ": not " + unshared.join(", ") : ""));
  const sizes = (sj.more || []).map((m) => fs.statSync(new URL("../../assets/world/sunrise/" + m.file, import.meta.url)).size);
  check(staged.length > 0 && !lacks.length && sizes.every((n) => n <= 300 * 1024), "each growing stage's own look: " + staged.length + " crops with their leafy and bloom models and cells, the stages' sheets within 300 KB (" + sizes.map((n) => Math.round(n / 1024) + " KB").join(", ") + ")" + (lacks.length ? " (missing: " + lacks.join(", ") + ")" : ""));
}
// (the farm rework, stage 4a: each animal remade: one mesh, one material (its name as before: the game shares it by name),
// at most 1,200 triangles, and its legs marked (`_leg`: which leg, how far below its hip) for the legs' swing)
{
  const lacks = [];
  for (const [kind, mat] of [["chicken", "chicken_own4"], ["duck", "duck_own4"], ["sheep", "sheep_own4"], ["cow", "cow_own4"], ["pig", "pig_own4"], ["alpaca", "alpaca_own4"]]) {
    const b = fs.readFileSync(new URL("../../assets/world/sunrise/animal_" + kind + ".glb", import.meta.url));
    const j = JSON.parse(b.slice(20, 20 + b.readUInt32LE(12)).toString("utf8"));
    const prims = j.meshes.flatMap((m) => m.primitives);
    const tris = prims.reduce((t, q) => t + j.accessors[q.indices].count / 3, 0);
    const mats = (j.materials || []).map((m) => m.name);
    const leg = prims[0] && Object.keys(prims[0].attributes).find((k) => k.toLowerCase() === "_leg");
    // (the marks themselves: every leg there (a bird's two, a beast's four), whole numbers)
    let legs = "";
    if (leg) {
      const acc = j.accessors[prims[0].attributes[leg]];
      const bv = j.bufferViews[acc.bufferView];
      const start = 20 + b.readUInt32LE(12) + 8 + (bv.byteOffset || 0) + (acc.byteOffset || 0);
      const stride = bv.byteStride || 8;
      const seen = new Set();
      for (let i = 0; i < acc.count; i++) seen.add(b.readFloatLE(start + i * stride));
      legs = [...seen].sort((x, y) => x - y).join();
    }
    const wanted = kind === "chicken" || kind === "duck" ? "0,1,2" : "0,1,2,3,4";
    if (legs !== wanted) lacks.push(kind + " (its legs marked " + (legs || "nowhere") + ", not " + wanted + ")");
    if (j.meshes.length !== 1 || prims.length !== 1 || mats.join() !== mat || tris > 1200 || !leg || j.accessors[prims[0].attributes[leg]].type !== "VEC2") lacks.push(kind + " (" + [j.meshes.length + " meshes", prims.length + " parts", mats.join("+"), tris + " triangles", leg ? "legs marked" : "no _leg"].join(", ") + ")");
  }
  check(!lacks.length, "each animal one mesh, one material named as before, at most 1,200 triangles, its legs marked" + (lacks.length ? ": " + lacks.join("; ") : ""));
}
// ----- stage H: a tap on the 3D field: plotAt with a near miss (0.15 m onto a path counts as the nearest plot) -----
{
  const half = G.FIELD.plot / 2;
  const inside = Array.from({ length: 24 }, (_, p) => { const s = G.spotOf(p); return [[0, 0], [-1, -1], [-1, 1], [1, -1], [1, 1]].every(([a, b]) => { const c = G.plotAt(s.x + a * (half - 0.01), s.z + b * (half - 0.01), 0.15); return c && c.plot === p; }); });
  check(inside.every(Boolean), "plotAt with a near miss: every plot's middle, and 1 cm inside each of its corners, is that plot");
  const neighbour = Array.from({ length: 24 }, (_, p) => { const s = G.spotOf(p); return [-1, 1].every((k) => { const c = G.plotAt(s.x + k * (half - 0.1), s.z, 0.15); const d = G.plotAt(s.x, s.z + k * (half - 0.1), 0.15); return c && c.plot === p && d && d.plot === p; }); });
  check(neighbour.every(Boolean), "…a point in a plot 10 cm from its neighbour is that plot, not the neighbour");
  const inner = G.spotOf(1); // (bed 1's plot by the middle path across: x -0.88, its edge at -0.48)
  const intoPath = (d) => G.plotAt(inner.x + half + d, inner.z, 0.15);
  check(G.plotAt(inner.x + half + 0.1, inner.z) === null && intoPath(0.1) && intoPath(0.1).plot === 1 && intoPath(0.2) === null, "…0.1 m into the middle path is the nearest plot (none without the near miss); 0.2 m is none");
  const front = G.spotOf(4); // (bed 1's middle-row plot by the middle path along z: z -0.88, its edge at -0.48)
  check(G.plotAt(front.x, front.z + half + 0.1, 0.15) && G.plotAt(front.x, front.z + half + 0.1, 0.15).plot === 4 && G.plotAt(front.x, front.z + half + 0.2, 0.15) === null, "…the same across the middle path along the field");
  const rim = G.FIELD.width / 2;
  const outer = Array.from({ length: 24 }, (_, p) => G.spotOf(p)).find((s) => s.x + half > rim - 0.1);
  check(outer && G.plotAt(rim + 0.09, outer.z, 0.15) === null && G.plotAt(outer.x, G.FIELD.depth / 2 + 0.09, 0.15) === null, "…0.09 m past the field's rim is none (never off the field)");
}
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
// (stage 4e: the big bed beside the field: once the field's down (a thing that stays), there's room for the bed by it)
for (const [name, isle] of islands) {
  const spot = fieldSpot(isle);
  if (!spot) continue;
  const moved = new Set(spot.aside);
  const things = isle.things.filter((t) => !moved.has(t)).concat([{ a: "garden.farm_field", foot: { x: spot.x, z: spot.z, hx: 4.32 / 2, hz: 5.92 / 2, r: spot.r } }]);
  const bedIsle = Object.assign({}, isle, { things, home: { x: spot.x, z: spot.z, r: spot.r }, size: { w: 3.36, d: 3.36 } });
  const bed = fieldSpot(bedIsle);
  check(bed && Math.hypot(bed.x - spot.x, bed.z - spot.z) <= 10 && fits(bedIsle, bed.x, bed.z, bed.r) !== null && bed.aside.every((t) => MOVABLE.test(t.a)), name + ": room for the big bed beside the field (" + (bed ? [bed.x, bed.z].join(", ") + ", " + Math.hypot(bed.x - spot.x, bed.z - spot.z).toFixed(1) + " m from it" : "none") + ")");
}
// (stage 5a1: the paddock (4.8 × 3.8 m: G.RANCH.paddock) beside the field too, with the big bed there or not, put down in either order)
for (const [name, isle] of islands) {
  const spot = fieldSpot(isle);
  if (!spot) continue;
  const moved = new Set(spot.aside);
  const field = { a: "garden.farm_field", foot: { x: spot.x, z: spot.z, hx: 4.32 / 2, hz: 5.92 / 2, r: spot.r } };
  const around = (things, size) => Object.assign({}, isle, { things, home: { x: spot.x, z: spot.z, r: spot.r }, size });
  const put = (things, size, a) => {
    const at = fieldSpot(around(things, size));
    if (!at || !at.aside.every((t) => MOVABLE.test(t.a)) || fits(around(things, size), at.x, at.z, at.r) === null || Math.hypot(at.x - spot.x, at.z - spot.z) > 15) return null; // (the starter island is small: the second of the paddock and the big bed goes about 14 m off; meadow islands fit both close)
    const gone = new Set(at.aside);
    return { at, things: things.filter((t) => !gone.has(t)).concat([{ a, foot: { x: at.x, z: at.z, hx: size.w / 2, hz: size.d / 2, r: at.r } }]) };
  };
  const base = isle.things.filter((t) => !moved.has(t)).concat([field]);
  const BED = { w: 3.36, d: 3.36 };
  const PAD = G.RANCH.paddock;
  const alone = put(base, PAD, "garden.farm_paddock");
  const bedFirst = put(base, BED, "garden.farm_bigbed");
  const thenPad = bedFirst && put(bedFirst.things, PAD, "garden.farm_paddock");
  const padFirst = alone;
  const thenBed = padFirst && put(padFirst.things, BED, "garden.farm_bigbed");
  check(alone && thenPad && thenBed, name + ": room for the paddock beside the field, with the big bed put down before it or after (" + [alone, thenPad, thenBed].map((x) => (x ? Math.hypot(x.at.x - spot.x, x.at.z - spot.z).toFixed(1) + " m" : "none")).join(", ") + ")");
}
// (the farm rework, stage 2c2: the big paddock (9.6 × 7.6 m) beside the field on the default home island (the starter's
// pieces in the island round it, no island plan: every player's home) and on the meadow islands, the big bed before it or
// not; on the starter's pieces alone there's no room for it: today's paddock there)
{
  const PP = await import("../../js/world/features/garden/paddock-places.js");
  const homes = [["the default home island", (() => {
    const land = makePersonalLand(homePieces(), seedOf("farm-7"), null, [], null);
    const pieces = [];
    for (let cz = land.bounds[1]; cz < land.bounds[3]; cz++)
      for (let cx = land.bounds[0]; cx < land.bounds[2]; cx++) {
        const own = starterPieces().find((c) => c.cx === cx && c.cz === cz);
        pieces.push({ cx, cz, data: land.isHome(cx, cz) && own ? land.adopt(cx, cz, own.data) : land.chunk(cx, cz).data });
      }
    return islandOf(pieces, (i, j) => land.height(i + 0.5, j + 0.5));
  })()]].concat(islands.slice(1));
  const BIGP = PP.PADDOCK_SIZES.big;
  const room = (isle, size, withBed) => {
    const spot = fieldSpot(isle);
    if (!spot) return null;
    const moved = new Set(spot.aside);
    let things = isle.things.filter((t) => !moved.has(t)).concat([{ a: "garden.farm_field", foot: { x: spot.x, z: spot.z, hx: 4.32 / 2, hz: 5.92 / 2, r: spot.r } }]);
    const around = (sz) => Object.assign({}, isle, { things, home: { x: spot.x, z: spot.z, r: spot.r }, size: sz });
    if (withBed) {
      const b = fieldSpot(around({ w: 3.36, d: 3.36 }));
      if (!b) return null;
      const gone = new Set(b.aside);
      things = things.filter((t) => !gone.has(t)).concat([{ a: "garden.farm_bigbed", foot: { x: b.x, z: b.z, hx: 1.68, hz: 1.68, r: b.r } }]);
    }
    const at = fieldSpot(around({ w: size.w, d: size.d }));
    return at && at.aside.every((t) => MOVABLE.test(t.a)) && fits(around({ w: size.w, d: size.d }), at.x, at.z, at.r) !== null ? Math.hypot(at.x - spot.x, at.z - spot.z) : null;
  };
  for (const [name, isle] of homes) {
    const alone = room(isle, BIGP, false);
    const after = room(isle, BIGP, true);
    check(alone !== null && after !== null && alone <= 15 && after <= 15, name + ": room for the big paddock beside the field, the big bed down first or not (" + [alone, after].map((d) => (d === null ? "none" : d.toFixed(1) + " m")).join(", ") + ")");
  }
  check(room(islands[0][1], BIGP, false) === null && room(islands[0][1], PP.PADDOCK_SIZES.small, false) !== null, "the starter's pieces alone: no room for the big paddock, today's goes down");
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

// ===== Stage 4a: soil, luck, fast fertiliser (grow.js against the model) =====
{
  const T = rows.tiers;
  check(JSON.stringify(G.TIERS.map((t, i) => Object.assign({ tier: i }, t))) === JSON.stringify(T.map((t) => ({ tier: t.tier, name: t.name, level: t.level, crop: t.crop, time: t.time, xp: t.xp, luck: t.luck, beans: t.beans, price: t.price }))), "the soils (names, levels, ×crop, time, XP, luck, beans, prices) match the model");
  check(JSON.stringify(G.MUTATIONS.map((m) => [m.id, m.name, m.words, m.chance, m.price, m.qty])) === JSON.stringify(rows.luck.map((m) => [m.kind, m.name, m.words, m.chance, m.price, m.qty])), "the luck (Plump, Glowing, Bountiful, Abundant) matches the model");
  check(JSON.stringify(G.FAST) === JSON.stringify(rows.fast) && G.LUCK_FROM === rows.luckFrom, "fast fertiliser and luck's half hour match the model");
  // (one fruit sum and the XP by soil: every crop × soil × problems, as the model's)
  let same = true;
  for (const c of rows.crops) for (let t = 0; t < G.TIERS.length; t++) {
    for (let n = 0; n <= 6; n++) if (G.baseOf(c.fruit, t, n) !== M.baseOf(c.fruit, t, n)) same = false;
    if (G.xpOf(c.xp, t) !== M.xpOf(c.xp, t)) same = false;
  }
  check(same, "the fruit after soil and care, and the XP by soil, are the model's for every crop, soil and problem count");
  check(G.baseOf(5, 4, 0) === 23 && G.baseOf(20, 1, 1) === 38 && G.baseOf(20, 0, 2) === 18, "round(fruit × soil) first: lettuce's 5 on Blue crystal soil 23 (22.5 rounded up); 20 on Rich soil with a problem 38");
  // (luck: each edge; the soil's luck moves them; none for a crop under half an hour)
  const L = (roll, t, secs = 3600) => (G.luckOf(roll, t, secs) || { id: null }).id;
  check(L(0, 0) === "plump" && L(0.0299, 0) === "plump" && L(0.03, 0) === "glowing" && L(0.0399, 0) === "glowing" && L(0.04, 0) === "bountiful" && L(0.0699, 0) === "bountiful" && L(0.07, 0) === "abundant" && L(0.0799, 0) === "abundant" && L(0.08, 0) === null, "luck by its roll: Plump 3%, Glowing 1%, Bountiful 3%, Abundant 1%, then none");
  check(L(0.0839, 3) === "abundant" && L(0.084, 3) === null && L(0.0314, 3) === "plump", "Golden soil's luck ×1.05 moves the edges (8.4% in all)");
  check(L(0, 0, 1799) === null && L(0, 0, 1800) === "plump", "no luck for a crop under half an hour");
  check(G.luckWords(0) === "About 1 in 12 harvests is lucky (one roll a crop): Plump 3 in 100, Glowing 1 in 100, double harvest 3 in 100, triple harvest 1 in 100." && /About 1 in 10 harvests/.test(G.luckWords(5)) && /Plump 3\.8 in 100/.test(G.luckWords(5)), "a soil's luck in words: any luck about 1 in N, each luck N in 100, to a tenth when not whole (Purple crystal soil's ×1.25: 1 in 10, Plump 3.8 in 100)");
  check(G.oneIn(G.luckChance(0)) === "about 1 in 12" && G.oneIn(G.luckChance(3)) === "about 1 in 11" && G.oneIn(0.03) === "about 1 in 33", "the odds in words, rounded down: ordinary about 1 in 12, Golden soil about 1 in 11, Plump about 1 in 33");
  // (the next soil: the lowest tier first, then the lowest plot; how far along; why not)
  const P = (tiers) => tiers.map((t, i) => ({ plot: i, tier: t }));
  const a1 = G.nextSoil(P([0, 0, 0]), 20, 1e9, 0);
  const a2 = G.nextSoil(P([1, 0, 1]), 40, 1e9, 0);
  const a3 = G.nextSoil(P([2, 1, 1]), 40, 1e9, 0);
  check(a1.plot === 0 && a1.to === 1 && a1.why === null && a1.done === 0 && a1.of === 3 && a2.plot === 1 && a2.to === 1 && a2.done === 2 && a3.plot === 1 && a3.to === 2 && a3.done === 1, "the next soil: the lowest tier first, then the lowest plot; how many have it already");
  check(G.nextSoil(P([0]), 19, 1e9, 0).why === "level" && G.nextSoil(P([0]), 20, 749999, 0).why === "gold" && G.nextSoil(P([3]), 70, 1e9, 0).why === "beans" && G.nextSoil(P([3]), 70, 1e9, 1).why === null && G.nextSoil(P([5]), 99, 1e9, 9).why === "top", "why not: its level, the gold, golden beans for Blue crystal soil; the top soil");
  // (the growing time by the start soil; fast fertiliser's skip)
  const fast = field({ start_tier: 5 });
  check(G.ripeAt(fast, potato) === T0 + Math.round(potato.grow * 0.9) * 1000 || Math.abs(G.ripeAt(fast, potato) - (T0 + potato.grow * 0.9 * 1000)) < 1, "a crop started on Purple crystal soil grows in 90% of its time");
  check(G.fastSkip(field({}), potato, at(1)) === 4 * 3600 && G.fastSkip(field({}), potato, T0 + (potato.grow - 3600) * 1000) === 3600 && G.fastSkip(field({}), potato, T0 + (potato.grow - 1799) * 1000) === 0 && G.fastSkip(field({}), potato, at(30)) === 0, "a fast bag: 4 hours off, or all that's left (an hour); none under half an hour left, none when ripe");
  // (a plant that crops again (grapes, stage 4b): its next crop never below young: the plant stays standing)
  check(G.feedSkip(field({ cycle: 1 }), potato, at(1)).stage === 0 && G.feedSkip(field({ cycle: 1 }), potato, at(4)).stage === 1 && Math.abs(G.feedSkip(field({ cycle: 1 }), potato, at(1)).skip - (0.1 * potato.grow - 3600)) < 1, "fertiliser on a plant's next crop goes by its growing (its stage's bit, the rest of that stage), as the server's");
  check(G.stageAt(field({ cycle: 1 }), potato, T0 + 1000) === "young" && G.stageAt(field({ cycle: 1 }), potato, at(15)) === "growing" && G.stageAt(field({ cycle: 1 }), potato, at(22)) === "ripe" && G.stageAt(field({ cycle: 0 }), potato, T0 + 1000) === "seed", "a plant's next crop: young from its start (the plant stays), growing, ripe; a first crop from its seed");
  // (the items' names)
  const I = (n) => JSON.stringify(G.itemOf(n));
  check(G.itemOf("veg.potato~plump").price === 2 && G.itemOf("veg.potato~glowing").price === 3 && G.itemOf("veg.potato~rare~glowing").price === 6 && G.itemOf("veg.potato").price === 1 && G.itemOf("seed.veg.potato~rare").kind === "seed" && G.itemOf("fertiliser.fast").kind === "fertiliser.fast" && G.itemOf("bean.golden").kind === "bean.golden", "the items' names: produce with rare and luck (prices ×2, ×3, ×6), rare seeds, fast fertiliser, golden beans");
  check(I("seed.veg.potato~plump") === "null" && I("veg.potato~plump~rare") === "null" && I("veg.potato~shiny") === "null" && I("toy.ball") === "null" && I("") === "null", "a wrong name: nothing (the page skips it)");
}

// ===== Stage 4c: rare seeds, golden crops, collections (grow.js against the model) =====
{
  const fakeJs = fs.readFileSync(new URL("../pages/fake.js", import.meta.url), "utf8");
  check(fakeJs.includes("G.rareCropOf(") && (fakeJs.includes("G.COLLECTIONS") || fakeJs.includes("G.collectionsOf(")) && fakeJs.includes("G.collectionDone("), "the pretend server uses grow.js's rare crop, collections and their progress (not its own copies)");
}
{
  check(JSON.stringify(G.COLLECTIONS.map((c) => ({ n: c.n, name: c.name, needs: c.needs.join(","), gems: c.gems, bags: c.bags, beans: c.beans }))) === JSON.stringify(rows.collections), "the collections match the model");
  check(G.GOLDEN.chance === rows.golden.chance && G.GOLDEN.beans === rows.golden.beans && G.GOLDEN.sure === rows.golden.sure && G.GOLDEN.wait === rows.golden.wait && G.GOLDEN.beansFrom === rows.golden.beansFrom && JSON.stringify(G.RARE_RHYTHMS) === JSON.stringify(rows.golden.rhythms), "golden's numbers (1 in 100, 2 beans, the 20th, 4 weeks, beans from 40) match the model");
  let same = true;
  for (let d = 0; d < 400; d += 3) for (const L of [1, 3, 5, 11, 13, 14, 25, 26, 28, 29, 40]) if ((G.rareCropOf(d, L, rows.crops) || {}).id !== (M.rareCropOf(d, L) || {}).id) same = false;
  check(same, "the week's rare crop, by turn, is the model's for every week and level");
  check(G.rareCropOf(0, 1, rows.crops).id === "veg.potato" && G.rareCropOf(7, 1, rows.crops).id === "veg.potato" && G.rareCropOf(7, 3, rows.crops).id === "flower.sunflower", "level 1: always the potato; level 3: potato, then sunflowers");
  const harvested = { "veg.radish": 2, "veg.potato": 1, "veg.carrot": 1, "veg.cress": 1 };
  check(G.collectionDone(G.COLLECTIONS[0], harvested, []).met === 4 && !G.collectionDone(G.COLLECTIONS[0], harvested, []).done && G.collectionDone(G.COLLECTIONS[0], Object.assign({ "flower.sunflower": 1 }, harvested), []).done && G.collectionDone(G.COLLECTIONS[6], {}, ["plump", "glowing", "bountiful", "abundant"]).done && G.collectionDone(G.COLLECTIONS[7], {}, ["rare"]).done, "a collection's progress: crops harvested once, finds on any crop");
  check(/every 20th without one always does \(golden for sure within 5 more rare harvests\)/.test(G.goldenWords(15)), "golden's words: the chance and the promise, how many more");
}

// ===== Stage 4d: precious crops (grow.js against the model) =====
{
  const P = G.preciousOf(rows);
  check(JSON.stringify(P.map((c) => [c.id, c.level, c.beans, c.harvests, c.rhythm])) === JSON.stringify(M.PRECIOUS.map((c) => [c.id, c.level, c.beans, c.harvests, c.rhythm])), "the precious crops are the model's (" + P.map((c) => c.name).join(", ") + ")");
  check(P.every((c) => c.special === "precious" && c.for_sale === false && c.seed === 0 && c.stage === "4d") && rows.crops.filter((c) => c.for_sale).every((c) => !c.special || c.special === "guard"), "precious rows aren't for sale (bought with beans): every list filtering on for_sale leaves them out (stage P: guard berries the one special crop for sale)");
  const plain = rows.crops.filter((c) => !c.special);
  const old = plain.filter((c) => c.stage !== "5" && c.stage !== "6" && c.stage !== "7d" && c.stage !== "7e");
  const g7 = plain.filter((c) => c.stage === "7e");
  const g4 = plain.filter((c) => c.stage === "5");
  const g5 = plain.filter((c) => c.stage === "6");
  const g6 = plain.filter((c) => c.stage === "7d");
  check(P.map((c) => c.sort).join() === "31,32,33" && old.length === 29 && old.every((c) => c.sort >= 1 && c.sort <= 30) && new Set(old.map((c) => c.sort)).size === 29 && g4.map((c) => c.sort).join() === "45,46,47,48,49,50,51,52" && g5.map((c) => c.sort).join() === "53,54,55,56,57,58,59,60,61" && g6.map((c) => c.sort).join() === "62,63,64,65,66,67,68,69,70" && g7.map((c) => c.sort).join() === "71,72,73,74,75,76,77,78,79,80", "precious rows after every ordinary one: no ordinary crop's sort moved (grapes' place, 1 of 30, left empty: a special plant now); stage 5d: grade 4's after the guard berries (45 to 52); stage 6d: grade 5's after them (53 to 61), so no older sort moved");
  let same = true;
  for (let d = 0; d < 400; d += 3) for (const L of [40, 50, 60, 80, 100]) if ((G.rareCropOf(d, L, rows.crops) || {}).id !== (M.rareCropOf(d, L) || {}).id || ((G.rareCropOf(d, L, rows.crops) || {}).special)) same = false;
  check(same, "the week's rare crop never a precious one, and the same as before at levels 40 to 100");
  const noG7 = rows.crops.filter((c) => c.stage !== "7e");
  const noG6 = noG7.filter((c) => c.stage !== "7d");
  const noG5 = noG6.filter((c) => c.stage !== "6");
  check(G.collectionsOf(rows).length === 18 && G.collectionsOf(Object.assign({}, rows, { crops: noG7 })).length === 16 && G.collectionsOf(Object.assign({}, rows, { crops: noG6 })).length === 14 && G.collectionsOf(Object.assign({}, rows, { crops: noG5 })).length === 12 && G.collectionsOf(Object.assign({}, rows, { crops: noG5.filter((c) => c.special !== "travel") })).length === 11 && G.collectionsOf({ crops: [{ id: "veg.radish" }] }).length === 8 && G.collectionsOf(Object.assign({}, rows, { crops: noG5.filter((c) => c.stage !== "5" && c.special !== "travel") })).length === 9 && G.COLLECTIONS[8].beans === 2, "the Precious collection (2 beans back), hidden before update 45 (rows without `special`); stage 5d: the tenth and eleventh hidden before update 62 (rows without grade 4); stage 6d: the thirteenth and fourteenth before update 72 (rows without grade 5); stage 7d: the fifteenth and sixteenth before update 80 (rows without grade 6)");
  check(JSON.stringify(G.COLLECTIONS) === JSON.stringify(M.COLLECTIONS) && M.COLLECTIONS[9].name === "Warm fields" && M.COLLECTIONS[10].beans === 1, "grow.js's collections are the model's (stage 5d: Warm fields, Market stall)");
  check(G.seedName(P[2]) === "Wishing berry seeds" && G.seedName({ name: "Radish" }) === "Radish seeds", "a crop's seeds in words (\"Wishing berry seeds\")");
  check(!G.hasPrecious({ crops: [{ id: "veg.radish" }] }) && G.hasPrecious(rows) && G.preciousOf({ crops: [{ id: "veg.radish" }] }).length === 0, "before update 45: no precious crops");
  const fakeJs = fs.readFileSync(new URL("../pages/fake.js", import.meta.url), "utf8");
  check(fakeJs.includes("G.collectionsOf(") && fakeJs.includes(".special"), "the pretend server reads the rows' `special` and grow.js's collections (hiding the ninth before update 45)");
}

// ===== Stage 4e: the big bed and giant crops (grow.js against the model) =====
{
  const Gs = G.giantsOf(rows);
  check(JSON.stringify(Gs.map((c) => [c.id, c.level, c.base, c.size, c.fruit, c.seed])) === JSON.stringify(M.GIANTS.map((c) => [c.id, c.level, c.base, c.size, c.fruit, c.seed])), "the giants are the model's (" + Gs.map((c) => c.name + " " + c.fruit + " × " + c.base).join(", ") + ")");
  check(Gs.every((c) => c.special === "giant" && c.for_sale === false && c.rhythm === "week" && c.stage === "4e") && Gs.map((c) => c.sort).join() === "34,35,36", "giant rows: not for sale (their own Shop part), a week each, after the precious ones");
  check(G.BIGBED.level === rows.bigbed.level && G.BIGBED.plot === rows.bigbed.plot && G.BIGBED.price === rows.bigbed.price, "the big bed's level, plot and price are the model's (" + G.BIGBED.price + ")");
  const plots = Array.from({ length: 24 }, (_, n) => ({ plot: n, tier: 1 })).concat([{ plot: 100, tier: 0 }]);
  check(G.nextSoil(plots, 99, 1e12, 99).plot !== 100 && G.nextSoil(plots, 99, 1e12, 99).of === 24, "better soil never offered for the big bed (\"of 24 plots\")");
  check(G.plotName(100) === "the big bed" && G.plotName(100, true) === "The big bed" && G.plotName(4) === "Plot 5", "a plot in words: never \"Plot 101\"");
  const now = Date.parse("2027-01-01T10:00:00Z");
  const sun = Gs.find((c) => c.id === "flower.giant_sunflower");
  const p = (days) => ({ plot: 100, started: now - days * 86400000, skip: 0, cycle: 0, start_tier: 0 });
  const scales = [0, 1, 2, 3, 4, 5, 6, 6.3].map((d) => G.giantScale(p(d), sun, now));
  check(scales.every((x, i) => !i || x >= scales[i - 1]) && scales[scales.length - 1] === 1 && scales.every((x) => Math.abs(Math.round(x * 50) - x * 50) < 1e-9), "a giant grows a little every day, in 2% steps, full size once ripe (" + scales.join(", ") + ")");
  check(/^\d\.\d m tall, ripe \w+$/.test(G.giantWords(p(2), sun, now)) && G.giantWords(p(7), sun, now) === "4.2 m tall, ripe", "a giant's words: its size and when it's ripe (\"" + G.giantWords(p(2), sun, now) + "\")");
}

// ===== Stage 5a1: the ranch's settle (grow.js's: the model's, update 49's and the pretend server's) =====
{
  // (settling at random cut points (fractions of a second too) gives exactly what one settle gives, for a thousand random
  // states: young ones growing up mid-way, the meadow's not eating, the trough running out)
  const kinds = G.kindRates({ kinds: rows.ranch.kinds });
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  let bad = 0;
  let emptied = 0;
  for (let k = 0; k < 1000; k++) {
    const t0 = 1800000000 + Math.floor(rnd() * 100000);
    const state = { trough: Math.floor(rnd() * G.RANCH.unit * 40), settled_at: t0, trough_out: null, animals: Array.from({ length: 1 + Math.floor(rnd() * 6) }, (_, i) => ({ id: i, kind: rnd() < 0.5 ? "chicken" : "duck", grown_at: t0 + Math.floor((rnd() - 0.4) * 400000), place: rnd() < 0.8 ? "paddock" : "meadow", progress: Math.floor(rnd() * 3000), goods: Math.floor(rnd() * 3) })) };
    const end = t0 + rnd() * 900000;
    const one = G.ranchSettle(state, kinds, end);
    let x = state;
    for (const c of Array.from({ length: 1 + Math.floor(rnd() * 8) }, () => t0 + rnd() * (end - t0)).sort((a, b) => a - b)) x = G.ranchSettle(x, kinds, c);
    x = G.ranchSettle(x, kinds, end);
    if (JSON.stringify(one) !== JSON.stringify(x)) bad++;
    if (one.trough_out !== null) emptied++;
  }
  check(!bad && emptied > 50, "the ranch's settle: at random cut points the same as one settle, for 1,000 random states (" + emptied + " ran out)");
  const st = { trough: 4 * G.RANCH.unit, settled_at: 0, trough_out: null, animals: [{ id: 1, kind: "chicken", grown_at: 0, place: "paddock", progress: 0, goods: 0 }, { id: 2, kind: "duck", grown_at: 0, place: "meadow", progress: 0, goods: 0 }] };
  const after = G.ranchSettle(st, kinds, 86400);
  const lasts = Math.floor((4 * G.RANCH.unit) / kinds.chicken.eats);
  check(after.animals[0].goods === Math.floor(lasts / kinds.chicken.every) && after.trough_out === lasts && after.animals[1].goods === 0 && after.trough < kinds.chicken.eats, "4 grass for one chicken: eggs while it lasts (" + after.animals[0].goods + "), the time it ran out kept; the meadow's duck eats nothing");
  // (a chicken eats 4 units a second: a grass lasts it 15,000 seconds (4 h 10 min))
  const words = [G.troughWords(st, kinds, 0), G.troughWords(after, kinds, 86400), G.troughWords(Object.assign({}, st, { trough: 20 * G.RANCH.unit }), kinds, 0)];
  check(words.join("|") === "Grass for about 17 hours|Trough empty: grow grass to fill it|Grass for about 3 days", "the trough in words, never hungry (" + words.join("; ") + ")");
  check(G.itemOf("goods.egg").kind === "goods" && G.itemOf("goods.egg").good === "egg" && G.itemOf("veg.grass").kind === "feed" && G.itemOf("seed.veg.grass").kind === "seed" && G.itemOf("goods.Egg") === null, "the items: goods.egg (goods), veg.grass (feed: never produce), grass seeds");
  check(JSON.stringify(rows.ranch.kinds.map((k) => [k.kind, k.level, k.eats, k.every, k.sell, k.price])) === JSON.stringify(M.ANIMALS.map((a) => [a.kind, a.level, a.eats, a.every, a.sell, a.price])) && G.RANCH.level === M.PADDOCK.level && G.RANCH.room === M.PADDOCK.room && G.RANCH.unit === rows.ranch.unit && G.RANCH.grow === rows.ranch.grow && G.RANCH.price === M.PADDOCK.price && G.RANCH.start === M.PADDOCK.start && G.RANCH.bale.grass === M.BALE.grass && G.RANCH.bale.price === M.BALE.price, "the ranch's six kinds (5a2: update 50's four too), level, room, units, growing time, paddock price, starting grass and bales: the model's");
}

{
  // (update 49's rows and numbers: the model's; setup.sql holds it)
  const u49 = fs.readFileSync(new URL("../../supabase/updates/update-49-farm-ranch.sql", import.meta.url), "utf8").split("\r\n").join("\n");
  check(u49.includes(M.rowsSql49()) && setup.includes(u49.slice(u49.indexOf("-- ----- What the farm keeps: goods and grass")).trimEnd()), "update 49's grass, animal kinds and names are the model's rows word for word; setup.sql holds it");
  // (never a sad animal: "hungry" nowhere a player could read it: the ranch's code and the farm window's (comments left
  // out), update 49's words, the pretend server's)
  const code = (f) => fs.readFileSync(new URL("../../" + f, import.meta.url), "utf8").split(/\r?\n/).map((l) => l.replace(/(^|\s)(\/\/|--).*$/, "")).join("\n");
  const sad = ["js/world/features/garden/ranch.js", "js/world/features/garden/ranch-window.js", "js/world/features/garden/farm.js", "js/world/features/garden/panels.js", "js/world/features/garden/grow.js", "js/world/features/garden/index.js", "js/online/server.js", "tests/pages/fake.js", "supabase/updates/update-49-farm-ranch.sql"].filter((f) => /hungry|starv/i.test(code(f)));
  check(!sad.length, "never \"hungry\" or \"starving\" where a player reads it (" + (sad.join(", ") || "none") + ")");
  // (stage 5a2: room: grow.js's steps the model's, 4 places at first, 10 at most)
  check(JSON.stringify(G.ROOMS) === JSON.stringify(M.ROOMS.map((r) => ({ n: r.n, name: r.name, level: r.level, add: r.add, price: r.price }))) && JSON.stringify(rows.ranch.rooms) === JSON.stringify(G.ROOMS) && G.roomOf(0) === 4 && G.roomOf(3) === 10 && G.nextRoom(3) === null && G.nextRoom(1).name === "A hay barn", "room: grow.js's three steps the model's (4 places, 10 at most)");
  // (stage 5a2: every kind's picture and its goods' in the sheet, a bubble slot for each good, the room's three pictures;
  // the words: every good's name a plural ending in "s", the animals' plurals ("sheep"))
  const sheet = JSON.parse(fs.readFileSync(new URL("../../assets/world/sunrise/farm_sprites.json", import.meta.url), "utf8"));
  check(rows.ranch.kinds.every((k) => ("animal." + k.kind) in sheet.cells && k.good in sheet.cells && k.good in sheet.bubbles.slots) && Object.keys(sheet.bubbles.slots).length === rows.ranch.kinds.length + 2 && sheet.bubbles.slots.giant === rows.ranch.kinds.length && sheet.bubbles.slots.mosquitoes === rows.ranch.kinds.length + 1 && ["1", "2", "3"].every((n) => sheet.paddock.rooms[n]) && sheet.bubbles.px[0] === sheet.bubbles.slot * (rows.ranch.kinds.length + 2) && rows.ranch.kinds.every((k, i) => sheet.bubbles.slots[k.good] === i), "every kind and its goods in the sheet, a bubble slot each in the kinds' order, then the giant's and the mosquito cloud's (" + sheet.bubbles.px.join(" × ") + "), the room's three pictures");
  check(rows.ranch.kinds.every((k) => /s$/.test(k.good_name) && G.goodsWords(k, 1) !== G.goodsWords(k, 2).replace(/^2/, "1")) && rows.ranch.kinds.map((k) => G.animalsWord(k)).join() === "chickens,ducks,sheep,cows,pigs,alpacas" && G.goodsWords(rows.ranch.kinds[3], 1) === "1 milk bottle", "the words: every good a plural (\"1 milk bottle\", \"3 milk bottles\"); the animals' plurals (sheep)");
  // (the farm rework, stage 4c: the bubbles' sheet within 40 KB)
  const bubbleKB = fs.statSync(new URL("../../assets/world/sunrise/" + sheet.bubbles.file, import.meta.url)).size / 1024;
  check(bubbleKB <= 40, "the bubbles' sheet within 40 KB (" + Math.round(bubbleKB) + " KB)");
  // (stage 5b1: giant goods, the played day and the merchant: grow.js's the model's)
  check(JSON.stringify(G.GIANT_GOOD) === JSON.stringify(M.GIANT) && Math.abs(G.giantGoodAverage() - M.giantAverage()) < 1e-9 && JSON.stringify(G.MERCHANT) === JSON.stringify(M.MERCHANT) && rows.ranch.kinds.every((k) => k.acorns === M.ACORNS[k.kind]), "giant goods (1 in 50, sure at 74, 2 ×), each kind's acorns and the merchant: grow.js's the model's");
  let visits = true;
  for (let p = 1; p <= 100; p++) if (JSON.stringify([G.merchantVisit(p).here, G.merchantVisit(p).visit]) !== JSON.stringify([M.merchantVisit(p).here, M.merchantVisit(p).visit])) visits = false;
  check(visits && [1, 2, 3, 4, 5, 6].map((p) => (G.merchantVisit(p).here ? "H" : "-")).join("") === "HH-HH-" && G.merchantDay(10, "2026-12-24", "2026-12-24") === 10 && G.merchantDay(10, "2026-12-23", "2026-12-24") === 11, "the merchant here on 2 of every 3 days the farm's opened (HH-HH-), today counted if not yet: the model's for 100 days");
  let seeds = true;
  for (let v = 0; v < 60; v++) for (const L of [15, 22, 40, 80]) if ((G.merchantSeed(v, L, rows.crops) || {}).id !== (M.rareCropOf(v * 7, L) || {}).id) seeds = false;
  check(seeds, "the merchant's rare seed by visit: grow.js's the model's (60 visits × 4 levels)");
  check(G.itemOf("goods.egg~giant").giant === true && G.itemOf("goods.egg~giant").price === 2 && G.itemOf("goods.egg").giant === false && G.itemOf("veg.long_grass").kind === "feed" && G.itemOf("goods.egg~rare") === null, "items: a giant egg (2 ×), long grass for the trough");
  check(/^Each good 1 in 50\. On average about 1 in 39: the 74th of a kind without one always is\.$/.test(G.giantGoodWords()) && G.giantGoodSureIn(62) === 12, "the giant odds in words (" + G.giantGoodWords() + ")");
  // (the pretend server settles with grow.js's own sum, never a copy of it; "kinds of crop" never counts goods)
  const fk = fs.readFileSync(new URL("../pages/fake.js", import.meta.url), "utf8");
  check(/FAKE_FARM\.G\.ranchSettle\(f\.ranch,/.test(fk) && !/function ranchSettle/.test(fk) && /\^kind:\(veg\|fruit\|flower\)/.test(fk), "the pretend server settles with grow.js's ranchSettle; its kinds of crop count crops only");
  check(G.troughWords({ trough: 0, settled_at: 0, trough_out: null, animals: [] }, {}, 0) === "Trough empty: grow grass to fill it" && G.grownIn(2 * 86400) === "in 2 days" && G.grownIn(5.2 * 3600) === "in 5 h" && G.grownIn(600) === "in under an hour", "an empty trough with nobody eating says it's empty; a young one's time in words that change at most hourly");
  check(u49.includes("perform farm_pay(me, 'gold', -" + M.PADDOCK.price + ", 'The paddock', req);") && u49.includes("trough = " + M.PADDOCK.start * G.RANCH.unit + ",") && u49.includes("room := " + M.PADDOCK.room + " + 2") && u49.includes("-(" + M.BALE_49.price + "::bigint * n)") && u49.includes("put := " + M.BALE.grass + " * n;") && u49.includes("floor(extract(epoch from farm_now())) + " + G.RANCH.grow + ")") && u49.includes("put::bigint * " + G.RANCH.unit), "update 49's paddock price, starting grass, room, bales, growing time and units: the model's and grow.js's");
}

{
  // (stage 5a2: update 50's four kinds and room steps: the model's; setup.sql holds it)
  const u50 = fs.readFileSync(new URL("../../supabase/updates/update-50-farm-ranch-room.sql", import.meta.url), "utf8").split("\r\n").join("\n");
  check(u50.includes(M.rowsSql50()) && setup.includes(u50.slice(u50.indexOf("-- (the numbers model's rows for update 50")).trimEnd()) && G.ROOMS.every((r) => u50.includes("(" + r.n + ", " + r.level + ", " + r.price + "::bigint, '" + r.name + "')")), "update 50's kinds and room steps are the model's word for word; setup.sql holds it");
}

{
  // (stage 5b1: update 51's rows, odds, sure count, price and the merchant's rule: the model's; setup.sql holds it)
  const u51 = fs.readFileSync(new URL("../../supabase/updates/update-51-farm-giants-merchant.sql", import.meta.url), "utf8").split("\r\n").join("\n");
  check(u51.includes(M.rowsSql51()) && setup.includes(u51.slice(u51.indexOf("-- ----- What the farm keeps: giant goods")).trimEnd()), "update 51's long grass and acorns are the model's rows word for word; setup.sql holds it");
  check(u51.includes("if since >= " + M.GIANT.sure + " or farm_giant_roll() < " + M.GIANT.chance.toFixed(6) + " then") && u51.includes("k2.sell * case when k like '%~giant' then " + M.GIANT.price + " else 1 end") && u51.includes("'acorns', " + M.MERCHANT.rareAcorns + ")") && u51.includes("(p - 1) % " + M.MERCHANT.every + " < " + M.MERCHANT.stays), "update 51's giant odds, sure count, price, the rare seed's acorns and the merchant's days: the model's");
}

// ===== Stage S: special plants and the plant of the day (grow.js against the model; update 48) =====
{
  const u48 = fs.readFileSync(new URL("../../supabase/updates/update-48-farm-special.sql", import.meta.url), "utf8").split("\r\n").join("\n");
  check(u48.includes(M.rowsSql48()) && setup.includes(u48.slice(u48.indexOf("-- ----- The crops' new columns; special plants")).trimEnd()), "update 48's special plants are the model's rows word for word; setup.sql holds it");
  const S = rows.crops.filter((c) => c.special === "plant");
  const by = (id) => S.find((c) => c.id === id);
  check(JSON.stringify(S.map((c) => [c.id, c.level, c.harvests, c.power, c.power_n, c.challenge, c.target, c.seed])) === JSON.stringify(M.SPECIAL.map((c) => [c.id, c.level, c.harvests, c.power, c.power_n, c.challenge, c.target, c.seed])) && S.map((c) => c.sort).join() === "37,38,39,40,41" && S.every((c) => !c.for_sale && c.stage === "S2" && c.regrow === c.grow && c.rhythm === "day"), "the five special plants are the model's: after the giants, not for sale, a day apart (" + S.map((c) => c.name).join(", ") + ")");
  check(G.specialOf(rows).map((c) => c.id).join() === G.SPECIAL_SHOWN.join() && G.SPECIAL_SHOWN.join() === S.map((c) => c.id).join(), "the page shows all five special plants (stage S3), in their order");
  check(!G.hasSpecial({ crops: [{ id: "veg.radish", special: null }] }) && G.hasSpecial(rows) && G.specialOf({ crops: [{ id: "veg.radish" }] }).length === 0, "before update 48 (rows without `power`): nothing special");
  const all24 = Array.from({ length: 24 }, (_, i) => i);
  let same = true;
  for (const n of [6, 10, 17, 24]) for (let q = 0; q < 24; q++) if (G.neighboursOf(q, all24.slice(0, n)).join() !== M.neighbours(q, n).join()) same = false;
  check(same && G.neighboursOf(2, all24).join() === "0,3,4" && G.neighboursOf(0, all24).join() === "1,2" && G.neighboursOf(100, all24).length === 0 && all24.every((q) => [2, 3].includes(G.neighboursOf(q, all24).length)), "the plots beside a plot (2 or 3, in its bed, bought ones): grow.js's are the model's; none for the big bed");
  let pd = true;
  for (let d = 0; d < 400; d++) for (const L of [1, 2, 3, 5, 9, 11, 20, 26, 40, 60, 100]) if ((G.plantOfDay(d, L, rows.crops) || {}).id !== (M.plantOfDay(d, L) || {}).id) pd = false;
  check(pd && G.plantOfDay(5, 1, rows.crops).id === "veg.potato", "the plant of the day: the model's for 400 days × 11 levels (never radish's free seed, never special)");
  check(G.halfPrice(1600) === 800 && G.halfPrice(5) === 3 && M.halfPrice(5) === 3 && G.halfPrice(1) === 1, "half price, rounded up: grow.js and the model");
  check(Array.from({ length: 400 }, (_, k) => k).every((k) => G.honeyExtra(k, 0.1) === Math.floor((k + 5) / 10)), "the honey bush's extra fruit: a tenth, rounded half up, exact (the server's round(kept × 0.10))");
  check(G.boostWords(by("flower.honey_bush")) === "Honey bush: 10% more fruit" && G.powerWords(by("flower.marigold")) === "20% more XP" && G.powerWords(by("flower.clover")) === "lucky harvests 1.5 times as often" && G.powerWords(by("fruit.grape")) === "10% more farm gold when harvested" && G.powerWords(Object.assign({}, by("fruit.grape"), { power: null })) === "its fruit sells for more" && G.powerWords(by("fruit.lantern_tree")) === "3 seeds with each harvest", "each power in words (update 70: grapes' 10% more farm gold; before it, their fruit sells for more)");
  // (stage S3: marigolds' gain, the server's sum (its XP with the power less without, each to a hundredth); the clover's
  // odds said with its × 1.5)
  let xpSame = true;
  for (const c of rows.crops.filter((x) => x.for_sale)) for (let t = 0; t < G.TIERS.length; t++) {
    const fake = Math.round(100 * c.xp * G.TIERS[t].xp * 1.2) / 100 - Math.round(100 * c.xp * G.TIERS[t].xp) / 100;
    if (Math.abs(G.xpExtra(c.xp, t, 0.2) - fake) > 1e-9) xpSame = false;
  }
  const u48s = fs.readFileSync(new URL("../../supabase/updates/update-48-farm-special.sql", import.meta.url), "utf8");
  const fakeS = fs.readFileSync(new URL("../pages/fake.js", import.meta.url), "utf8");
  check(xpSame && G.xpExtra(72, 0, 0.2) === 14.4 && u48s.includes("got_xp := round(c.xp * coalesce(t.xp, 1) * (1 + b_xp), 2);") && fakeS.includes('Math.round(100 * c.xp * G.TIERS[tier].xp * (1 + sum("xp"))) / 100'), "marigolds' XP gain: grow.js's xpExtra is the XP with the power less without, each to a hundredth, as update 48 and the pretend server sum it (a potato's 72 XP: +14.4)");
  check(G.daySeedOf(70, rows.crops).id === M.giftSeeds(70).crop && G.daySeedOf(11, rows.crops).id === M.giftSeeds(11).crop, "the day's crop by level (the lantern tree's seeds, a friend's gift): the model's gift seeds");
  check(G.luckWords(0, 1.5) === "About 1 in 8 harvests is lucky (one roll a crop): Plump 4.5 in 100, Glowing 1.5 in 100, double harvest 4.5 in 100, triple harvest 1.5 in 100.", "the luck's odds beside a clover patch (× 1.5), exact: \"" + G.luckWords(0, 1.5) + "\"");
  check(G.goodsName(by("flower.clover")) === "Clover" && G.goodsName(by("fruit.lantern_tree")) === "Lantern fruit", "the clover's and the lantern tree's goods by their own names");
  check(G.challengeWords(by("flower.honey_bush"), 41) === "Harvest 60 crops from level 20: 41 of 60" && G.challengeWords(by("flower.marigold"), 9) === "Grow 6 kinds of crop from level 35: 6 of 6" && G.challengeWords(by("flower.clover")) === "Have 5 lucky harvests from level 50", "each challenge in words, how far along");
  check(G.helpsWords(3) === "Helps the 3 plots beside it" && G.helpsWords(1) === "Helps the plot beside it" && G.goodsName(by("flower.honey_bush")) === "Honey" && G.goodsName(by("fruit.grape")) === "Grapes", "the outline's words; the honey bush's goods (\"Honey\")");
  check(G.GIFT_SPECIAL === rows.special.gift && u48.includes("perform farm_give(me, 'seed.' || seed_id, " + G.GIFT_SPECIAL + ");"), "a friend's gift: " + G.GIFT_SPECIAL + " seed in grow.js, the model and update 48");
  check(G.seedRank(by("fruit.grape")) === 3 && G.seedRank(potato, true) === 2 && G.seedRank(potato) === 0, "special seeds last on the hotbar and in the picker");
  check(rows.special.grape43 && rows.special.grape43.level === 25 && rows.special.grape43.for_sale === true && M.rowsSql43().includes("('fruit.grape', 'Grapes', 'fruit', 25"), "update 43's grape row kept word for word (the pretend server's rows before update 48)");
  let rare = true;
  for (let d = 0; d < 400; d += 3) for (const L of [1, 5, 10, 11, 20, 25, 26, 30]) if ((G.rareCropOf(d, L, rows.crops) || {}).id !== (M.rareCropOf(d, L) || {}).id) rare = false;
  check(rare && Array.from({ length: 100 }, (_, i) => i + 1).every((L) => M.giftSeeds(L).crop !== "fruit.grape"), "the week's rare crop and the gift's seeds never a special plant, the same at every level");
}

{
  const farmJs = fs.readFileSync(new URL("../../js/world/features/garden/farm.js", import.meta.url), "utf8");
  check(/giant: "it's a giant: only its owner picks it"/.test(farmJs), "a friend's refused pick of a giant says why (\"it's a giant: only its owner picks it\")");
}
// ===== Stage 5b2: the paddock's decorations =====
{
  const P = await import("../../js/world/features/garden/paddock-places.js");
  // (the turn: grow.js's the model's over random sequences; the words)
  let seed = 5;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const all = M.DECORATIONS;
  let turnSame = true;
  for (let i = 0; i < 2000; i++) {
    const level = 14 + Math.floor(rnd() * 22);
    const had = all.filter(() => rnd() < 0.4).map((d) => d.id);
    const pick = () => (rnd() < 0.25 ? null : all[Math.floor(rnd() * all.length)].id);
    const after = pick();
    const other = rnd() < 0.5 ? after : pick();
    const open = all.filter((d) => d.level <= level);
    if (G.decoTurn(open, had, after, other, all) !== M.decoTurn(open, had, after, other)) turnSame = false;
  }
  check(turnSame, "the merchant's turn: grow.js's the model's (2,000 random visits)");
  check(JSON.stringify(G.decorationsOf(rows.ranch)) === JSON.stringify(all), "the decorations' rows from the model (in order)");
  const kinds = rows.ranch.kinds;
  check(G.decoWords(all[0], kinds) === "60 acorns and 12 eggs" && G.decoWords(all[1], kinds) === "75 acorns and 12 duck eggs", "a decoration's price in words (\"60 acorns and 12 eggs\")");
  check(G.decoRoundWords(3) === "Each decoration comes round in turn: back within 3 visits." && G.decoRoundWords(1) === "Each decoration comes round in turn: back within 1 visit.", "the turn's words");
  const u52 = fs.readFileSync(new URL("../../supabase/updates/update-52-farm-decorations.sql", import.meta.url), "utf8");
  const setup = fs.readFileSync(new URL("../../supabase/setup.sql", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  check(u52.includes(M.rowsSql52()) && setup.includes(M.rowsSql52()) && setup.includes("create or replace function farm_deco_after(me uuid, after text, other text)"), "update 52's rows the model's, and in setup.sql");
  // (each decoration's spot, from the models' own built boxes, for every room step: inside the paddock; clear of the huts,
  // the trough, the rest spots, the gate's gap and each other; a ground one a keep-out box the animals at most brush (a
  // cow's nose 0.47 m ahead of its middle), the rest spots still reached with all six; the others beyond every animal's
  // reach or over its head (the task review's M3))
  const C = JSON.parse(fs.readFileSync(new URL("../../assets/world/collide.json", import.meta.url), "utf8")).models;
  const ids = Object.keys(P.DECO_MODEL);
  check(ids.length === all.length + M.EVENT_PADDOCK_DECOS.length && all.concat(M.EVENT_PADDOCK_DECOS).every((d) => P.DECO_MODEL[d.id] && C[P.DECO_MODEL[d.id]]), "every decoration (7c2b: and the event's) has its model and built box (collide.json)");
  // (the farm rework, stage 2c2: for both sizes, each piece moved by its SHIFT; the pictures' table the game's)
  const problems = [];
  for (const size of ["small", "big"]) {
    const pad = C[P.PADDOCK_SIZES[size].model].box;
    const frame = { k: P.PADDOCK_SIZES[size].w / (pad[3] - pad[0]), cx: (pad[0] + pad[3]) / 2, cz: (pad[2] + pad[5]) / 2 };
    const shifted = (b, piece) => { const [du, dv] = P.shiftOf(size, piece); return Object.assign({}, b, { u0: b.u0 + du, u1: b.u1 + du, v0: b.v0 + dv, v1: b.v1 + dv }); };
    const box = (id) => shifted(P.inPaddock(C[P.DECO_MODEL[id]].box, frame), id);
    const inside = P.inPaddock(pad, frame);
    const hx = (inside.u1 - inside.u0) / 2;
    const hz = (inside.v1 - inside.v0) / 2;
    const limU = hx - 0.45;
    const limV = hz - 0.45;
    const overlaps = (a, b, m = 0) => a.u0 < b.u1 + m && b.u0 < a.u1 + m && a.v0 < b.v1 + m && b.v0 < a.v1 + m;
    const rect = (o) => ({ u0: o.u - o.hu, u1: o.u + o.hu, v0: o.v - o.hv, v1: o.v + o.hv });
    for (const id of ids) {
      const b = box(id);
      if (b.u0 < inside.u0 || b.u1 > inside.u1 || b.v0 < inside.v0 || b.v1 > inside.v1) problems.push(size + ": " + id + " outside the paddock");
      for (let room = 0; room <= 3; room++) {
        const huts = P.KEEP_OUT(room, [], {}, frame, size).map(rect);
        if (b.y0 < 0.85 && huts.some((h) => overlaps(b, h))) problems.push(size + ": " + id + " on a hut or the trough at room step " + room);
        if (b.y0 < 0.85 && P.RESTS(room, size).some((r) => r.u > b.u0 - 0.35 && r.u < b.u1 + 0.35 && r.v > b.v0 - 0.35 && r.v < b.v1 + 0.35)) problems.push(size + ": " + id + " on a rest spot at room step " + room);
      }
      // (room 1's lean-to: its own box)
      if (b.y0 < 0.85 && overlaps(b, shifted(P.inPaddock(C["garden.farm_paddock_leanto"].box, frame), "leanto"))) problems.push(size + ": " + id + " on the lean-to");
      if (b.y0 < 1.0 && b.v1 > hz - 0.4 && b.u0 < 0.45 && b.u1 > -0.45) problems.push(size + ": " + id + " in the gate's gap");
      for (const other of ids) if (other !== id && overlaps(b, box(other)) && b.y0 < box(other).y1 && box(other).y0 < b.y1) problems.push(size + ": " + id + " overlaps " + other);
      if (!P.DECO_GROUND.includes(id)) {
        for (const k of ["chicken", "duck", "sheep", "cow", "pig", "alpaca"]) {
          const a = C["garden.animal_" + k].box;
          const reach = Math.max(Math.abs(a[2]), Math.abs(a[5]), Math.abs(a[0]), Math.abs(a[3]));
          const height = a[4];
          const touches = b.u0 < limU + reach && b.u1 > -limU - reach && b.v0 < limV + reach && b.v1 > -limV - reach;
          if (touches && b.y0 < height) problems.push(size + ": " + id + " within a " + k + "'s reach (not kept out)");
        }
      }
    }
    const noseMax = Math.max(...["chicken", "duck", "sheep", "cow", "pig", "alpaca"].map((k) => Math.max(...C["garden.animal_" + k].box.map(Math.abs).filter((_, i) => i !== 1 && i !== 4))));
    if (size === "small") check(P.DECO_MARGIN + 0.12 >= noseMax - 0.05, "a ground decoration kept out by enough that an animal at most brushes it (" + (P.DECO_MARGIN + 0.12).toFixed(2) + " against a nose " + noseMax.toFixed(2) + " m ahead)");
    // (the rest spots still reached: from the open grid inside the walk, as many points reach each rest with all six as
    // at least half of those without)
    const boxes = Object.fromEntries(ids.map((id) => [P.DECO_MODEL[id], C[P.DECO_MODEL[id]].box]));
    for (let room = 0; room <= 3; room++) {
      const none = P.KEEP_OUT(room, [], boxes, frame, size);
      const six = P.KEEP_OUT(room, ids, boxes, frame, size);
      for (const r of P.RESTS(room, size)) {
        let before = 0;
        let after = 0;
        for (let u = -limU; u <= limU + 1e-9; u += 0.25) for (let v = -limV; v <= limV + 1e-9; v += 0.25) {
          if (P.clearAt(none, u, v) && P.clearWalk(none, u, v, r.u, r.v)) before++;
          if (P.clearAt(six, u, v) && P.clearWalk(six, u, v, r.u, r.v)) after++;
        }
        if (after < before / 2 || !after) problems.push(size + ": the rest at " + r.u + ", " + r.v + " (room step " + room + "): reached from " + after + " points with all six, " + before + " without");
      }
    }
  }
  const layout = JSON.parse(fs.readFileSync(new URL("../../assets/world/sunrise/farm_sprites.json", import.meta.url), "utf8")).paddock_layout;
  check(layout && JSON.stringify(Object.fromEntries(Object.entries(layout).sort())) === JSON.stringify(Object.fromEntries(Object.entries(P.SHIFT.big).sort())), "the big paddock's layout: the pictures' table (farm_sprites.py) is the game's (paddock-places.js)");
  check(P.ROOM_PIECES.every((ps) => ps.every((x) => P.PIECE_MODEL[x] && C[P.PIECE_MODEL[x]])) && C[P.PADDOCK_SIZES.big.model] && JSON.parse(fs.readFileSync(new URL("../../assets/world/registry.json", import.meta.url), "utf8")).items.some((i) => i.id === P.PADDOCK_SIZES.big.model && i.w === 9.6 && i.tray === false), "the big paddock and the room's pieces: built, with their boxes, registered (w 9.6, never in Build's tray)");
  check(!problems.length, "the decorations' spots clear for every room step" + (problems.length ? ": " + problems.join("; ") : ""));
  // (each decoration at most 250 triangles (the hay's layer draws them all with the room in its 2,000))
  const tris = (file) => {
    const b = fs.readFileSync(new URL("../../assets/world/" + file, import.meta.url));
    const len = b.readUInt32LE(12);
    const j = JSON.parse(b.slice(20, 20 + len).toString("utf8"));
    return j.meshes.reduce((t, m) => t + m.primitives.reduce((u, p) => u + j.accessors[p.indices].count / 3, 0), 0);
  };
  const reg = JSON.parse(fs.readFileSync(new URL("../../assets/world/registry.json", import.meta.url), "utf8")).items;
  const decoTris = ids.map((id) => tris(reg.find((x) => x.id === P.DECO_MODEL[id]).file));
  const roomTris = tris(reg.find((x) => x.id === "garden.farm_paddock_room3").file) + tris(reg.find((x) => x.id === "garden.farm_paddock_hay").file);
  check(decoTris.every((n) => n <= 250) && roomTris + decoTris.reduce((t, n) => t + n, 0) <= 2000, "each decoration at most 250 triangles (" + decoTris.join(", ") + "), all of them with the room and hay within the hay layer's 2,000");
  check(ids.every((id) => reg.find((x) => x.id === P.DECO_MODEL[id]).tray === false), "the decorations never in Build's tray (tray: false)");
}
// ===== Stage 5b3a: the merchant's wares =====
{
  check(JSON.stringify(G.waresOf(rows.ranch)) === JSON.stringify(M.WARES), "the wares' rows from the model, in order (things, then stage 5b3b's looks)");
  check(G.waresOf({ wares: M.WARES.concat([{ id: "a_hat", kind: "hat", sort: 99 }]) }).length === M.WARES.length, "a ware kind this page doesn't know left out");
  let seed = 9;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let same = true;
  for (let i = 0; i < 1500; i++) {
    const level = 14 + Math.floor(rnd() * 24);
    const had = M.WARES.filter(() => rnd() < 0.4).map((x) => x.id);
    const pick = () => (rnd() < 0.25 ? null : M.WARES[Math.floor(rnd() * M.WARES.length)].id);
    const after = pick();
    const other = rnd() < 0.5 ? after : pick();
    const open = M.WARES.filter((x) => x.level <= level);
    if (G.wareTurn(open, had, after, other, M.WARES) !== M.decoTurn(open, had, after, other, M.WARES)) same = false;
  }
  check(same, "the wares' turn: grow.js's the model's (1,500 random visits)");
  const w0 = M.WARES[0];
  check(G.wareWhere(w0, null, 30, 6) === "The travelling merchant comes once you have the paddock (level 15)." && G.wareWhere(M.WARES[5], { here: true }, 20, 6) === "From level 34." && G.wareWhere(w0, { here: true, ware: { ware: w0.id } }, 30, 6) === "Here now." && G.wareWhere(w0, { here: false, ware_next: { ware: w0.id } }, 30, 6) === "Its next visit brings it." && G.wareWhere(w0, { here: true }, 30, 4) === "Comes round within 4 visits.", "where a ware is, in words");
  const u55 = fs.readFileSync(new URL("../../supabase/updates/update-55-earned-farm-wares.sql", import.meta.url), "utf8").split("\r\n").join("\n");
  check(u55.includes(M.rowsSql55()) && setup.includes(u55.slice(u55.indexOf("-- ----- The core: things earned by play")).trimEnd()), "update 55's rows are the model's word for word; setup.sql holds it");
  // (the wares and the registry's things earned on the farm: the same both ways; each model its planned size (10%), a
  // prop's triangles and materials)
  const reg = JSON.parse(fs.readFileSync(new URL("../../assets/world/registry.json", import.meta.url), "utf8")).items;
  const marked = reg.filter((i) => i.earned === "garden").map((i) => i.id).sort();
  check(JSON.stringify(marked) === JSON.stringify(M.THINGS.map((x) => x.item).concat(M.SOUVENIRS.filter((x) => x.item).map((x) => x.item), M.TROPHIES.map((x) => x.item), M.EVENT_WARES.filter((x) => x.what === "thing").map((x) => x.item), M.EVENT_PREMIUM_STEPS.filter((x) => x.what === "thing").map((x) => x.item), M.ZODIAC.map((a) => "garden.event_zodiac_" + a), M.RABBIT_COLOURS.map((c) => "garden.event_rabbit_" + c)).sort()) && M.THINGS.every((x) => { const r = reg.find((i) => i.id === x.item); return r && r.category === "outdoors" && r.from === "the travelling merchant on your farm" && r.tray !== false; }), "every ware a registry thing earned on the farm (outdoors, in the tray, its words), and every such thing a ware");
  const C = JSON.parse(fs.readFileSync(new URL("../../assets/world/collide.json", import.meta.url), "utf8")).models;
  const plan = { "garden.farm_beehive": ["h", 0.9], "garden.farm_sign": ["h", 1.5], "garden.farm_hay_cart": ["l", 1.7], "garden.farm_dovecote": ["h", 2.2], "garden.farm_well": ["h", 2.0], "garden.farm_wind_pump": ["h", 3.0] };
  const glb = (file) => {
    const b = fs.readFileSync(new URL("../../assets/world/" + file, import.meta.url));
    const j = JSON.parse(b.slice(20, 20 + b.readUInt32LE(12)).toString("utf8"));
    return { tris: j.meshes.reduce((t, m) => t + m.primitives.reduce((u, p) => u + j.accessors[p.indices].count / 3, 0), 0), mats: (j.materials || []).length };
  };
  const off = [];
  for (const [id, [axis, want]] of Object.entries(plan)) {
    const box = C[id] && C[id].box;
    const size = axis === "h" ? box[4] - box[1] : Math.max(box[3] - box[0], box[5] - box[2]);
    const g = glb(reg.find((i) => i.id === id).file);
    // (the farm rework, stage 2d: their flat colours on one painted picture (farm_kit.storybook): 1 material now, fewer draw
    // calls; at most a prop's 4)
    if (Math.abs(size - want) > 0.1 * want || g.tris < 300 || g.tris > 3000 || g.mats < 1 || g.mats > 4) off.push(id + " " + size.toFixed(2) + " m, " + g.tris + " triangles, " + g.mats + " materials");
  }
  check(!off.length, "the six farm things: each within 10% of its planned size, a prop's triangles and at most 4 materials (1 since the painted pass)" + (off.length ? " (" + off.join("; ") + ")" : ""));
  // (stage 6b1: the eight souvenir things: each a registry thing earned on the farm, its from words its place's, its
  // collision built in, within 10% of its planned size (SIZES.md), at most 1,500 triangles, 2 to 4 materials)
  // (the sizes SIZES.md plans for them)
  const splan = { "garden.trip_lighthouse": ["h", 1.8, "Pebble Bay"], "garden.trip_sled": ["l", 1.3, "Snowcap Village"], "garden.trip_bluebell_barrow": ["l", 1.4, "Bluebell Valley"], "garden.trip_lantern_post": ["h", 2.2, "Lantern Market"], "garden.trip_stone_lantern": ["h", 1.15, "Mossy Bridge"], "garden.trip_windmill": ["h", 2.4, "Windmill Hill"], "garden.trip_hammock": ["l", 2.5, "Coral Cove"], "garden.trip_telescope": ["h", 1.45, "Starry Dunes"] };
  const soff = [];
  for (const [id, [axis, want, place]] of Object.entries(splan)) {
    const r = reg.find((i) => i.id === id);
    const c = C[id];
    if (!r || !c || !c.box) { soff.push(id + " missing"); continue; }
    const g = glb(r.file);
    const size = axis === "h" ? c.box[4] - c.box[1] : Math.max(c.box[3] - c.box[0], c.box[5] - c.box[2]);
    if (r.category !== "outdoors" || r.from !== "your pet's trips to " + place || r.tray === false || Math.abs(size - want) > 0.1 * want || g.tris > 1500 || g.mats < 2 || g.mats > 4) soff.push(id + " " + size.toFixed(2) + " m, " + g.tris + " triangles, " + g.mats + " materials, " + r.from);
  }
  check(!soff.length && Object.keys(splan).length === M.SOUVENIRS.filter((x) => x.item).length && M.SOUVENIRS.filter((x) => x.item).every((x) => splan[x.item]), "the eight souvenir things: registry things earned on the farm (from their place's trips), collision built in, each its planned size, at most 1,500 triangles, 2 to 4 materials" + (soff.length ? " (" + soff.join("; ") + ")" : ""));
}
// ===== Stage 5c1: friends on the ranch: brushing and feeding =====
{
  check(JSON.stringify(G.BRUSH) === JSON.stringify(M.BRUSH), "brushing's numbers are the model's (1 in 25, a share every " + G.BRUSH.shareEvery + " brushes, an egg every " + G.BRUSH.eggEvery + " grass)");
  const u57 = fs.readFileSync(new URL("../../supabase/updates/update-57-farm-ranch-friends.sql", import.meta.url), "utf8").split("\r\n").join("\n");
  check(u57.includes("then " + M.BRUSH.chance.toFixed(6) + " else " + M.GIANT.chance.toFixed(6) + " end") && u57.includes("if n % " + M.BRUSH.shareEvery + " = 0 then") && u57.includes("eggs := now_n / " + M.BRUSH.eggEvery + " - was / " + M.BRUSH.eggEvery + ";") && u57.includes("farm_add_xp(me, " + M.BRUSH.xp + ", req)") && u57.includes("round(put * " + M.BRUSH.feedXp.toFixed(2) + ", 2)") && setup.includes(u57.slice(u57.indexOf("-- ----- A friend's brush on an animal")).trimEnd()), "update 57's numbers are the model's (1 in 25, every 20 brushes, an egg every 10 grass, the XP); setup.sql holds it");
  // (a waiting brush used by the next good made: settling at random cut points gives one settle's, brushes and all)
  const kinds = G.kindRates({ kinds: rows.ranch.kinds });
  let seed = 23;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  let bad = 0;
  let used = 0;
  let waiting = 0;
  for (let k = 0; k < 1000; k++) {
    const t0 = 1800000000 + Math.floor(rnd() * 100000);
    const state = { trough: Math.floor(rnd() * G.RANCH.unit * 40), settled_at: t0, trough_out: null, animals: Array.from({ length: 1 + Math.floor(rnd() * 6) }, (_, i) => ({ id: i, kind: ["chicken", "duck", "pig", "cow"][Math.floor(rnd() * 4)], grown_at: t0 + Math.floor((rnd() - 0.4) * 400000), place: rnd() < 0.8 ? "paddock" : "meadow", progress: Math.floor(rnd() * 3000), goods: 0, brushed_by: rnd() < 0.6 ? "Sam" : null, boosted: Math.floor(rnd() * 2) })) };
    const end = t0 + rnd() * 90000;
    const one = G.ranchSettle(state, kinds, end);
    let x = state;
    for (const c of Array.from({ length: 1 + Math.floor(rnd() * 8) }, () => t0 + rnd() * (end - t0)).sort((a, b) => a - b)) x = G.ranchSettle(x, kinds, c);
    x = G.ranchSettle(x, kinds, end);
    if (JSON.stringify(one) !== JSON.stringify(x)) bad++;
    one.animals.forEach((a, i) => {
      const was = state.animals[i];
      if (was.brushed_by && !a.brushed_by) used++;
      if (was.brushed_by && a.brushed_by) waiting++;
      if ((was.brushed_by && !a.brushed_by) !== (was.brushed_by && a.goods > 0) || a.boosted !== was.boosted + (was.brushed_by && !a.brushed_by ? 1 : 0)) bad++;
    });
  }
  check(!bad && used > 100 && waiting > 100, "a waiting brush used by the next good made, and only then (" + used + " used, " + waiting + " still waiting); at random cut points the same as one settle");
  const hen = { name: "Chicken", good_name: "Eggs" };
  const pig = { name: "Pig", good_name: "Truffles" };
  check(G.brushedWords("A friend", hen) === "Brushed by a friend: the next egg it makes has a 1 in 25 chance of coming out giant" && G.brushedWords("Sam", hen) === "Brushed by Sam: the next egg it makes has a 1 in 25 chance of coming out giant" && G.boostedWords(1, hen) === "1 egg with a 1 in 25 chance, ready to collect" && G.boostedWords(2, pig) === "2 truffles with a 1 in 25 chance, ready to collect", "a brushed animal's words");
  check(G.brushShareWords(17, hen) === "3 more chicken brushes for an egg of your own" && G.brushShareWords(19, pig) === "1 more pig brush for a truffle of your own" && G.brushShareWords(0, hen) === "20 more chicken brushes for an egg of your own" && G.feedShareWords(6) === "4 more grass for a thank-you egg", "the shares' words");
  check(G.giantGoodWords(true) === "Each good 1 in 50; a good made after a friend's brush 1 in 25. Without brushes, on average about 1 in 39: the 74th of a kind without one always is." && G.giantGoodWords() === "Each good 1 in 50. On average about 1 in 39: the 74th of a kind without one always is.", "the giant odds with brushes (the average the friendless one); before update 57 as before");
}
// ===== Stage 5c2: tricks that reward both (the one sum and its inverse) =====
{
  const crop = { id: "veg.potato", grow: 21 * 3600 };
  const G0 = crop.grow * 1000;
  let seed = 31;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  // (step by step: each second at full speed, or at half while a joined, capped hold covers it)
  const slow = (plot, now) => {
    const holds = G.holdsOf(plot, crop);
    let eff = plot.skip || 0;
    const step = 60000;
    for (let t = plot.started; t < now; t += step) {
      const dt = Math.min(step, now - t);
      const mid = t + dt / 2;
      eff += (holds.some(([a, b]) => mid >= a && mid < b) ? G.TRICK.speed : 1) * (dt / 1000);
    }
    return Math.min(1, Math.max(0, eff / crop.grow));
  };
  let bad = 0;
  let badRipe = 0;
  let capped = 0;
  for (let k = 0; k < 300; k++) {
    const started = 1800000000000 + Math.floor(rnd() * 1e9 / 60000) * 60000;
    const tricks = Array.from({ length: Math.floor(rnd() * 4) }, () => {
      const at = started + Math.floor((rnd() * 0.5 * G0) / 60000) * 60000;
      const pulled = rnd() < 0.4 ? at + Math.floor((rnd() * G0) / 60000) * 60000 : null;
      return { at: new Date(at).toISOString(), pulled: pulled ? new Date(pulled).toISOString() : null, kind: rnd() < 0.5 ? "weeds" : "bugs" };
    });
    const plot = { started, skip: rnd() < 0.3 ? 4 * 3600 : 0, cycle: 0, start_tier: 0, tricks };
    const held = G.holdsOf(plot, crop).reduce((t, [a, b]) => t + (b - a), 0);
    if (held >= 0.75 * G0 - 1) capped++;
    if (held > 0.75 * G0 + 1) bad++;
    const now = started + Math.floor((rnd() * 2 * G0) / 60000) * 60000;
    if (Math.abs(G.progressAt(plot, crop, now) - slow(plot, now)) > 1e-6) bad++;
    const r = G.ripeAt(plot, crop);
    if (Math.abs(G.progressAt(plot, crop, r) - 1) > 1e-9 || G.progressAt(plot, crop, r - 2000) >= 1) badRipe++;
  }
  check(!bad && capped > 0, "a crop's progress with tricks: the step-by-step sum at 300 random times (holds joined, at most 3/4 of its time: " + capped + " capped)");
  check(!badRipe, "its ripe time progressAt's exact inverse, holds and fast fertiliser too");
  const plain = { started: 0, skip: 0, cycle: 0, start_tier: 0 };
  check(G.progressAt(plain, crop, 3600000) === 3600 / crop.grow && G.ripeAt(plain, crop) === crop.grow * 1000, "without tricks: as before");
  check(G.holdsOf({ started: 0, cycle: 0, start_tier: 0, tricks: [{ at: null }] }, crop).length === 0, "a trick from before update 58 (no times): no hold");
  const t0 = Date.parse("2027-03-01T05:00:00Z");
  const p1 = { started: t0, skip: 0, cycle: 0, start_tier: 0, tricks: [{ at: new Date(t0).toISOString(), pulled: null, kind: "weeds", by: "Sam" }] };
  check(G.trickState(p1.tricks[0], p1, crop, t0 + 1000) === "time" && G.trickState(p1.tricks[0], p1, crop, t0 + 0.3 * G0) === "held" && G.trickState(p1.tricks[0], p1, crop, t0 + G0 + 1) === "gone" && G.trickState({ at: p1.tricks[0].at, pulled: "x" }, p1, crop, t0) === "pulled", "a trick's state: in time, held, gone, pulled");
  check(/^A weed from Sam: pulling it by .+ keeps this crop growing at full speed\. Pulling it gives you XP and farm gold\.$/.test(G.trickWords(p1.tricks[0], p1, crop, t0 + 1000)) && G.trickWords(p1.tricks[0], p1, crop, t0 + 0.3 * G0) === "Sam's weed is slowing this crop to half speed: pull it to stop that (you still get XP and farm gold)." && G.trickWords(Object.assign({}, p1.tricks[0], { by: null }), p1, crop, t0 + 0.3 * G0) === "A friend's weed is slowing this crop to half speed: pull it to stop that (you still get XP and farm gold)." && /^Your weed: they have till .+ to pull it before it slows the crop\.$/.test(G.trickWords(Object.assign({}, p1.tricks[0], { mine: true }), p1, crop, t0 + 1000)), "a trick's words: the owner's, a visitor's, the sender's");
  check(/^A weed from a friend: pulling it by /.test(G.trickWords(Object.assign({}, p1.tricks[0], { by: "A friend" }), p1, crop, t0 + 1000)) && G.trickWords(Object.assign({}, p1.tricks[0], { by: "A friend" }), p1, crop, t0 + 0.3 * G0) === "A friend's weed is slowing this crop to half speed: pull it to stop that (you still get XP and farm gold).", "a blocked sender: \"a friend\"");
  const two = { started: t0, skip: 0, cycle: 0, start_tier: 0, tricks: [{ at: new Date(t0).toISOString(), pulled: null, kind: "weeds", by: "Sam" }, { at: new Date(t0 + 0.4 * G0).toISOString(), pulled: null, kind: "bugs", by: "Sam" }] };
  check(G.trickWords(two.tricks[1], two, crop, t0 + 1.2 * G0) === "Sam's bug: pulling it gives you XP and farm gold.", "a held trick once the crop's held time is used up: no \"slowing\" words");
  check(/^\+3 XP and 120 farm gold\. Alex has till .+ to pull it before it slows the crop\.$/.test(G.trickSentWords(3, 120, "Alex", t0 + 3600000, t0)) && G.trickPulledWords(3, 1400) === "+3 XP and 1,400 farm gold", "the sender's and a pull's words");
  check(JSON.stringify(G.TRICK) === JSON.stringify(M.TRICK), "the tricks' numbers are the model's");
  const u58 = fs.readFileSync(new URL("../../supabase/updates/update-58-farm-tricks-reward.sql", import.meta.url), "utf8").split("\r\n").join("\n");
  check(u58.includes(M.rowsSql58()) && setup.includes(u58.slice(u58.indexOf("-- ----- Each trick's place")).trimEnd()) && u58.includes("round(" + M.TRICK_58.senderXp + " * round(") && u58.includes("round(" + M.TRICK_58.senderPay + " * pay)") && u58.includes("round(" + M.TRICK_58.xp + " * round(c.xp") && u58.includes("least(round(" + M.TRICK_58.worth + " * c.fruit * c.sell), round(" + M.TRICK_58.ownerPay + " * trk.pay))") && u58.includes("round(" + M.TRICK_58.helper + " * least(") && u58.includes("g * " + M.TRICK_58.window) && u58.includes("left_ := g * " + M.TRICK_58.cap) && u58.includes("- " + (1 - M.TRICK_58.speed) + " * held"), "update 58's numbers are the model's (the quarter, half speed, the cap, every share); setup.sql holds it");
}
// ===== Stage 5b3b: the rare looks =====
{
  const looks = G.waresOf(rows.ranch).filter(G.isLook);
  const kinds = G.animalsOf(rows.ranch);
  check(looks.length === 6 && JSON.stringify(looks) === JSON.stringify(M.LOOKS) && looks.every((x) => { const k = kinds.find((y) => y.kind === G.lookKind(x)); return k && x.level >= k.level && x.good === null && x.goods === null; }), "the six looks from the model: one a kind, from at least its kind's level, no goods");
  check(G.ANIMAL_CAP === 30 && G.ordinaryCount([{ id: 1 }, { id: 2, look: "blue_duck" }, { id: 3, look: null }]) === 2 && fs.readFileSync(new URL("../pages/fake.js", import.meta.url), "utf8").includes("G.ordinaryCount(f.ranch.animals) >= G.ANIMAL_CAP"), "the cap counts ordinary animals only (30; the pretend server's rule)");
  const hen = looks.find((x) => x.id === "speckled_hen");
  const chicken = kinds.find((k) => k.kind === "chicken");
  check(G.wareWords(hen, kinds) === hen.acorns + " acorns and " + G.full(chicken.price) + " farm gold" && G.lookGold(hen, kinds) === Number(chicken.price) && G.lookGold(hen, []) === null && G.wareWords(M.THINGS[0], kinds) === G.decoWords(M.THINGS[0], kinds), "a look's price in words (its acorns and its kind's gold); a thing's as before");
  check(G.animalKindName({ kind: "chicken", look: "speckled_hen" }, rows.ranch) === "Speckled hen" && G.animalKindName({ kind: "chicken" }, rows.ranch) === "Chicken" && G.animalKindName({ kind: "alpaca", look: "nope" }, rows.ranch) === "Alpaca" && G.animalCell({ kind: "cow", look: "ginger_cow" }) === "animal.cow~ginger_cow" && G.animalCell({ kind: "cow" }) === "animal.cow" && G.lookCell(looks.find((x) => x.id === "black_sheep")) === "animal.sheep~black_sheep", "an animal's name and picture, with its look");
  check(G.lookOf(rows.ranch, { look: "black_sheep" }) === looks.find((x) => x.id === "black_sheep") && G.lookOf(rows.ranch, { look: "beehive" }) === null && G.lookOf(rows.ranch, {}) === null, "an animal's look from the rows (a thing's id isn't a look)");
  check(G.lookHadWords(hen) === "You have the speckled hen already." && fs.readFileSync(new URL("../pages/fake.js", import.meta.url), "utf8").includes("G.lookHadWords(x)"), "a look's own words when you have it (the pretend server's)");
  check(G.wareWhere(hen, { here: true }, 15, 6) === "From level 16.", "where a look is, as a thing's");
  const u56 = fs.readFileSync(new URL("../../supabase/updates/update-56-farm-rare-looks.sql", import.meta.url), "utf8").split("\r\n").join("\n");
  check(u56.includes(M.rowsSql56()) && setup.includes(u56.slice(u56.indexOf("-- ----- The rare looks")).trimEnd()), "update 56's rows are the model's word for word; setup.sql holds it");
}
// ===== Stage M: the merchant by the clock, the testers' panel =====
{
  check(["stay", "gapMin", "gapMax", "rareAcorns"].every((k) => G.MERCHANT[k] === M.MERCHANT[k]) && G.MERCHANT.stay === 48 && G.MERCHANT.gapMin === 12 && G.MERCHANT.gapMax === 72, "the merchant's clock (48 hours a visit, 12 to 72 between): grow.js's the model's");
  const t0 = Date.UTC(2026, 11, 24, 9);
  const m = { here: true, until: new Date(t0 + 48 * H).toISOString() };
  check(G.merchantHere(m, t0) && G.merchantHere(m, t0 + 47.9 * H) && !G.merchantHere(m, t0 + 48 * H) && !G.merchantHere({ here: false, until: null }, t0) && !G.merchantHere({}, t0), "here by the answer's `here` up to its `until`");
  check(G.merchantWords(true) === "Here now. Each visit lasts two days." && /^Away for now: it comes back at a random time, usually within about 3 days, never straight after a visit\. Everything it sells comes round again\.$/.test(G.merchantWords(false)) && !/\d+ (hours|minutes) left|last chance|hurry/i.test(G.merchantWords(true) + G.merchantWords(false)), "the merchant's words: no countdown, no last chance");
  const u53 = fs.readFileSync(new URL("../../supabase/updates/update-53-farm-merchant-clock-testers.sql", import.meta.url), "utf8");
  const setup = fs.readFileSync(new URL("../../supabase/setup.sql", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  check(u53.includes("select 12 + 60 * (('x' || substr(md5(owner_id::text || ':' || visit::text), 1, 8))::bit(32)::bigint / 4294967296.0)") && (u53.match(/interval '48 hours'/g) || []).length >= 4 && u53.includes("where username in ('test1', 'owner')") && u53.includes("if not exists (select 1 from farm_testers_added) then"), "update 53: the gap 12 to 72 from md5, visits of 48 hours, test1 and owner added once only");
  check(setup.includes("create or replace function farm_tester(tool text, arg jsonb, req text)") && setup.includes("Testers'' farms can''t change gold into Sunrise coins."), "setup.sql holds update 53 (the testers' panel, the exchange refused to a tester)");
  const farmJs = fs.readFileSync(new URL("../../js/world/features/garden/farm.js", import.meta.url), "utf8");
  check(/\["testing", "sliders-horizontal", "Admin"\]/.test(farmJs) && /key === "testing" && !\(ctx\.isTester && ctx\.isTester\(\)\)/.test(farmJs), "the Testing place beside the Crop book, only for a tester");
}
// ----- stage P: picking every plant, guard berries (grow.js, the model, update 60) -----
{
  const u60 = fs.readFileSync(new URL("../../supabase/updates/update-60-farm-pick-all-guard.sql", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  check(JSON.stringify(G.GUARD) === JSON.stringify(M.GUARD) && G.GUARD_ITEM === M.GUARD_BERRY.id, "grow.js's GUARD is the model's (" + JSON.stringify(G.GUARD) + ")");
  check(u60.includes(M.rowsSql60()), "update 60's row is the model's (node tools/farm-economy.mjs --sql60)");
  const crop = { id: "veg.potato", grow: 75600, regrow: 0, harvests: 1 };
  const t0 = Date.UTC(2027, 0, 1, 8);
  const plot = { started: t0, skip: 0, cycle: 0, start_tier: 0, tricks: [], guard: 0 };
  const ripe = G.ripeAt(plot, crop);
  check(G.guardEnd(plot, crop) === null && G.guardWords(plot, crop, t0) === "", "no berries: no guard, no words");
  const g3 = G.guardAfter(plot, crop, 3, t0);
  check(g3 === 3 && G.guardEnd(Object.assign({}, plot, { guard: g3 }), crop) === ripe + 3 * 3600000, "3 berries on a growing crop: 3 hours from its ripe time");
  const g5 = G.guardAfter(Object.assign({}, plot, { guard: 3 }), crop, 2, ripe + 1800000);
  check(g5 === 5, "2 more on it half an hour after ripe: 5 (counted from ripe, topped up)");
  check(Math.abs(G.guardAfter(plot, crop, 1, ripe + 2 * 3600000) - 3) < 1e-9, "1 berry on a crop ripe 2 hours: 3 hours from ripe (an hour from now)");
  check(/^Guarded: friends can't pick it for 3 hours once it's ripe\.$/.test(G.guardWords(Object.assign({}, plot, { guard: 3 }), crop, t0)) && /^Guarded till .+: friends can't pick it\.$/.test(G.guardWords(Object.assign({}, plot, { guard: 3 }), crop, ripe + 60000)) && G.guardWords(Object.assign({}, plot, { guard: 3 }), crop, ripe + 3 * 3600000) === "", "the owner's words: for how long once ripe; till when; nothing once it's over");
  check(G.GUARD_FRIEND_WORDS === "Guarded: no picking." && !/\d/.test(G.GUARD_FRIEND_WORDS), "a friend sees only \"Guarded\": never when it ends");
  check(G.itemOf("fruit.guard_berry").kind === "guard" && G.itemOf("seed.fruit.guard_berry").kind === "seed", "guard berries are never produce (Sell all never sends them); their seeds are seeds");
  check(G.giantFruitWords(253, { name: "Giant pumpkin" }) === "253 giant pumpkins" && G.giantFruitWords(1, { name: "Giant pumpkin" }) === "1 giant pumpkin", "a giant's own fruit: 253 giant pumpkins");
  check(G.hasPickAll({ crops: [{ id: "fruit.guard_berry" }] }) && !G.hasPickAll({ crops: [{ id: "veg.potato" }] }), "update 60 is there when the guard berry's row is");
  check(u60.includes("tricks = 0, picked = 0, guard = 0, own_only = false,") && (u60.match(/guard = 0, own_only = false/g) || []).length === 4, "update 60's farm_act clears the guard and the old rule at its four plot writes");
}
// ----- stage 5c3: mosquitoes (grow.js's settle with clouds, the model's MOSQUITO and kinds' XP, update 61's rows) -----
{
  const u61 = fs.readFileSync(new URL("../../supabase/updates/update-61-farm-mosquitoes.sql", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  check(JSON.stringify(G.MOSQUITO) === JSON.stringify(M.MOSQUITO) && u61.includes(M.rowsSql61()), "grow.js's MOSQUITO is the model's; update 61's kinds' XP the model's");
  const kinds = G.kindRates({ kinds: M.rowsJson().ranch.kinds });
  const every = Object.fromEntries(M.rowsJson().ranch.kinds.map((k) => [k.kind, k.every]));
  let seed = 3;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  let bad = 0;
  let held = 0;
  for (let n = 0; n < 200; n++) {
    const t0 = 1800000000;
    const animals = Array.from({ length: 1 + Math.floor(rnd() * 4) }, (_, i) => {
      const kind = ["chicken", "duck", "cow", "pig"][Math.floor(rnd() * 4)];
      const a = { id: i + 1, kind, grown_at: t0 + Math.floor((rnd() - 0.6) * 100000), place: rnd() < 0.85 ? "paddock" : "meadow", progress: Math.floor(rnd() * 3000), goods: 0, half: rnd() < 0.5 ? 0 : 1, mosquito_at: null, mosquito_pulled: null };
      if (rnd() < 0.8) {
        a.mosquito_at = t0 + Math.floor((rnd() - 0.3) * every[kind]);
        if (rnd() < 0.5) a.mosquito_pulled = a.mosquito_at + Math.floor(rnd() * every[kind] * 1.2);
      }
      return a;
    });
    const state = { trough: Math.floor(rnd() * G.RANCH.unit * (rnd() < 0.5 ? 0.5 : 20)), settled_at: t0, trough_out: null, animals };
    const end = t0 + Math.floor(rnd() * 200000);
    const one = G.ranchSettle(state, kinds, end);
    let many = state;
    for (const c of Array.from({ length: 1 + Math.floor(rnd() * 8) }, () => t0 + Math.floor(rnd() * (end - t0))).sort((a, b) => a - b).concat([end])) many = G.ranchSettle(many, kinds, c);
    const same = one.trough === many.trough && one.trough_out === many.trough_out && one.animals.every((a, i) => a.progress === many.animals[i].progress && a.goods === many.animals[i].goods && a.half === many.animals[i].half);
    if (!same) bad++;
    if (animals.some((a) => a.mosquito_at !== null)) held++;
  }
  check(!bad && held > 100, "the settle with clouds: one settle and many at random cut points the same (200 states, " + held + " with clouds; " + bad + " differ)");
  // (a held animal at half pace: a chicken (an hour a good) clouded at once, never waved: in time 15 minutes, held 45 at half pace)
  const ch = { trough: 10 * G.RANCH.unit, settled_at: 0, trough_out: null, animals: [{ id: 1, kind: "chicken", grown_at: -10, place: "paddock", progress: 0, goods: 0, half: 0, mosquito_at: 0, mosquito_pulled: null }] };
  const after = G.ranchSettle(ch, kinds, 3600);
  check(after.animals[0].progress === 900 + 1350 && after.animals[0].goods === 0, "a chicken clouded and never waved off: 15 minutes at full pace, 45 at half: 37½ minutes toward its egg (" + after.animals[0].progress + " s)");
  check(G.ranchSettle(ch, kinds, 3600).trough === 10 * G.RANCH.unit - kinds.chicken.eats * (900 + 1350), "…and eats at half pace while held");
}
// ----- stage A: the Admin panel's words and limits (tester-window.js), as update 59's -----
{
  const A = await import("../../js/world/features/garden/tester-window.js");
  const u59 = fs.readFileSync(new URL("../../supabase/updates/update-59-admin-panel-messages.sql", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  check(A.forWords("me") === "For you." && A.forWords("user", "  ", null) === "Type a username." && /^Looking for pia/.test(A.forWords("user", " Pia ", null)), "the row's line: for you; type a username; looking (trimmed, lower case)");
  check(A.forWords("user", "pia", { asked: "pia", found: false }) === "There's nobody called pia." && A.forWords("user", "pia", { asked: "pia", found: true, username: "pia", name: "Pia", farm: true }) === "For pia (Pia)." && /haven't opened their farm yet/.test(A.forWords("user", "pia", { asked: "pia", found: true, username: "pia", name: "Pia", farm: false })), "…nobody by that name; a player (their name); one with no farm yet");
  check(A.forWords("user", "pia", { asked: "pi", found: true, username: "pi", name: "Pi", farm: true }).startsWith("Looking for pia"), "…an answer for another name never shown as this one's");
  check(A.forWords("everyone", "", null, 412) === "For every player (about 412 accounts)." && A.forWords("everyone", "", null, 0) === "For every player.", "…every player, the accounts counted");
  check(A.lettersOf("a\u{1F600}b") === 3 && A.lettersOf("") === 0, "a big message's letters counted by characters (an emoji one), as the server's char_length");
  check(A.paddockWords("user", { found: true, username: "sam", paddock: false }, 0) === " sam has no paddock yet: it waits till they buy one (up to 30 days)." && A.paddockWords("user", { found: true, username: "sam" }, 0) === " sam has no paddock yet: it waits till they buy one (up to 30 days)." && A.paddockWords("user", { found: true, username: "sam", paddock: true }, 0) === "" && A.paddockWords("user", { found: false, username: "sam" }, 0) === "" && A.paddockWords("everyone", null, 3) === " 3 farms have no paddock yet: theirs waits till they buy one (up to 30 days)." && A.paddockWords("everyone", null, 0) === "", "stage F1: the Admin's gift that needs the paddock says truly that it waits (a player, everyone)");
  const u77 = fs.readFileSync(new URL("../../supabase/updates/update-77-admin-money.sql", import.meta.url), "utf8");
  check(A.BIG_MAX === 300 && u59.includes("if char_length(w) > 300 then") && A.MONEY_MAX === 1e15 && A.OTHERS_THINGS === 1000 && u77.includes("cap := case when arg ? 'money' then 1000000000000000 else 1000 end;") && u77.includes("num > (case when arg ? 'money' then 1000000000000000 else 1000000 end)"), "the page's limits are the server's (300 letters; money as much as you like (update 77: up to a thousand million million); 1,000 of a thing for others)");
  check(u59.includes("'sunrise_gifts', opened -> 'gifts'") && !u59.includes("jsonb_build_object('invite_rewards', rewards, 'gifts'"), "update 59's opened gifts are `sunrise_gifts`, never the day's `gifts`");
}
// ===== Stage 7a: achievements (update 73) =====
{
  const u73 = fs.readFileSync(new URL("../../supabase/updates/update-73-farm-achievements.sql", import.meta.url), "utf8").split("\r\n").join("\n");
  check(u73.includes(M.rowsSql73()) && setup.includes(u73.slice(u73.indexOf("-- ----- The achievements")).trimEnd()) && setup.indexOf("-- ----- The achievements") > setup.indexOf("-- ----- Grade 5's crops"), "update 73's rows are the model's word for word; setup.sql holds it after 72");
  check(u73.includes("'achievements', farm_ach_json(me)") && u73.includes("create trigger farm_log_counted after insert on farm_log") && u73.includes("create trigger farm_together_counted after insert on farm_together_found") && u73.includes("create unique index if not exists farm_together_found_one on farm_together_found (owner, place, friend);"), "update 73: the farm's answer with the achievements, the two triggers, 6c2's index with ordinary nulls");
  // (the page's copies: the stars' gems, the groups and the trophies the model's)
  check(JSON.stringify(G.ACH_GEMS) === JSON.stringify(M.ACH_GEMS) && JSON.stringify(G.ACH_GROUPS) === JSON.stringify(M.ACH_GROUPS) && JSON.stringify(G.TROPHIES) === JSON.stringify(M.TROPHIES), "grow.js's stars' gems, groups and trophies are the model's");
  check(M.ACHIEVEMENTS.length === 24 && M.ACHIEVEMENTS.reduce((n) => n + 3, 0) === 72 && M.ACH_GROUPS.every(([g]) => M.ACHIEVEMENTS.filter((a) => a.group === g).length === 4), "24 achievements, 72 stars, four in each of the six groups");
  // (no achievement counts what a minute crop pumps, days played, golden crops, picking or tricks)
  check(!M.ACHIEVEMENTS.some((a) => ["plant", "sell", "harvest", "trough", "days", "golden", "pick", "trick"].includes(a.what)), "nothing counted that a minute crop pumps (plantings, things sold, every harvest, trough fills), nor days played, golden crops, picking or tricks");
  // (starsOf: the stars reached, claimed and ready; the next star; a row not open yet)
  const row = { n: 1, what: "harvest30", t1: 100, t2: 1000, t3: 10000, opens: 1 };
  const a1 = G.starsOf(row, { have: { harvest30: 1200 }, stars: { 1: 1 } }, 5);
  const a2 = G.starsOf(row, { have: { harvest30: 20000 }, stars: { 1: 3 } }, 5);
  const a3 = G.starsOf(Object.assign({}, row, { opens: 15 }), { have: { harvest30: 500 }, stars: {} }, 10);
  check(a1.reached === 2 && a1.claimed === 1 && a1.ready === 1 && a1.next === 1000 && a1.open && a2.ready === 0 && a2.next === null && !a3.open && a3.have === 500 && a3.reached === 1 && a3.ready === 0, "starsOf: 1,200 of 1,000 with one claimed: one ready, next 1,000; all claimed: none next; level 10 under a row opening at 15: not open, nothing ready though counted");
  const rows = { achievements: [row, Object.assign({}, row, { n: 2, what: "tasks" })] };
  check(G.achReady(rows, { farm: { level: 5 }, achievements: { have: { harvest30: 150, tasks: 3 }, stars: {} } }) === 1 && G.achReady(rows, { farm: { level: 5 } }) === 0 && G.achStars({ achievements: { stars: { 1: 2, 7: 3 } } }) === 5, "achReady counts the rows with a star ready (none before 73); achStars adds up the stars claimed");
  check(G.trophyWhere({ achievements: { stars: { 1: 3, 2: 3 }, trophies: [] } }, "garden.trophy_silver") === "Silver trophy: at 30 stars (you have 6). Stars come from achievements, in the farm's Tasks." && /yours/.test(G.trophyWhere({ achievements: { stars: {}, trophies: ["garden.trophy_bronze"] } }, "garden.trophy_bronze")), "trophyWhere: the stars wanted and yours; one you have: yours");
  check(JSON.stringify(G.starReward(2, 1000)) === JSON.stringify({ gems: 5, gold: 2000 }), "a star's reward: its gems and the level's task gold × the star");
  // (the trophies: registry things earned on the farm, from achievements; collision built in; each its planned height
  // (10%); a prop's triangles (500 to 3,000) and 2 to 4 materials; each its picture on the second sheet)
  const reg = JSON.parse(fs.readFileSync(new URL("../../assets/world/registry.json", import.meta.url), "utf8")).items;
  const C = JSON.parse(fs.readFileSync(new URL("../../assets/world/collide.json", import.meta.url), "utf8")).models;
  const sheet = JSON.parse(fs.readFileSync(new URL("../../assets/world/sunrise/farm_sprites.json", import.meta.url), "utf8"));
  const glb = (file) => {
    const b = fs.readFileSync(new URL("../../assets/world/" + file, import.meta.url));
    const j = JSON.parse(b.slice(20, 20 + b.readUInt32LE(12)).toString("utf8"));
    return { tris: j.meshes.reduce((t, m) => t + m.primitives.reduce((u, p) => u + j.accessors[p.indices].count / 3, 0), 0), mats: (j.materials || []).length };
  };
  const tplan = { "garden.trophy_bronze": 0.9, "garden.trophy_silver": 1.25, "garden.trophy_gold": 1.5 };
  const toff = [];
  for (const t of M.TROPHIES) {
    const r = reg.find((i) => i.id === t.item);
    const c = C[t.item];
    if (!r || !c || !c.box || !(c.parts || c.shapes || c.box)) { toff.push(t.item + " missing"); continue; }
    const g = glb(r.file);
    const h = c.box[4] - c.box[1];
    if (r.category !== "outdoors" || r.earned !== "garden" || r.from !== "achievements on your farm" || r.tray === false || Math.abs(h - tplan[t.item]) > 0.1 * tplan[t.item] || g.tris < 500 || g.tris > 3000 || g.mats < 2 || g.mats > 4 || !Number.isInteger(sheet.sheet2.cells["trophy." + t.id])) toff.push(t.item + " " + h.toFixed(2) + " m, " + g.tris + " triangles, " + g.mats + " materials");
  }
  check(!toff.length && M.TROPHIES.map((t) => t.stars).join() === "10,30,48", "the three trophies (10, 30 and 48 stars): registry things earned on the farm, from achievements; each its height, a prop's triangles and materials, its picture" + (toff.length ? " (" + toff.join("; ") + ")" : ""));
}
// ===== Stage 7b1: the field's decorations (update 74) =====
{
  const u74 = fs.readFileSync(new URL("../../supabase/updates/update-74-farm-field-decos.sql", import.meta.url), "utf8").split("\r\n").join("\n");
  const u75 = fs.readFileSync(new URL("../../supabase/updates/update-75-farm-field-decos-2.sql", import.meta.url), "utf8").split("\r\n").join("\n");
  check(u75.includes(M.rowsSql75()) && !/update farm_|delete from|create or replace/.test(u75) && setup.includes(u75.slice(u75.indexOf("-- ----- The other eight")).trimEnd()), "update 75 only adds the model's eight rows; setup.sql holds it");
  check(u74.includes(M.rowsSql74()) && setup.includes(u74.slice(u74.indexOf("-- ----- The field's decorations")).trimEnd()) && setup.indexOf("-- ----- The field's decorations") > setup.indexOf("-- ----- The achievements"), "update 74's rows are the model's word for word; setup.sql holds it after 73");
  check(u74.includes("'field_decos', farm_field_json(me)") && u74.includes("'field_decos', jsonb_build_object('shown', coalesce(f.field_shown, '{}'))") && u74.includes("references profiles (id) on delete cascade"), "update 74: the farm's answer and a friend's view with the decorations; gone with an account");
  check(JSON.stringify(G.FIELD_DECO_IDS) === JSON.stringify(M.FIELD_DECOS.concat(M.EVENT_DECOS).map((d) => d.id)) && JSON.stringify(G.FIELD_SPOTS) === JSON.stringify(M.FIELD_SPOTS) && M.FIELD_DECOS.length === 12 && M.FIELD_SPOTS.every(([sp]) => [1, 2, 3].every((n) => M.FIELD_DECOS.some((d) => d.spot === sp && d.style === n))), "grow.js's spots the model's; four spots of three styles each");
  check(JSON.stringify(G.fieldShown({ field_decos: { shown: { path: "path_gravel" } } }, { spot: "arch", id: "arch_wood" })) === JSON.stringify({ path: "path_gravel", arch: "arch_wood" }) && JSON.stringify(G.pieceStyle([1100, 300], [100, 50, 200, 100])) === JSON.stringify({ size: "550.0000% 300.0000%", position: "11.1111% 25.0000%" }), "fieldShown: a style being tried in its place; pieceStyle: a piece's picture from the sheet");
  // (every vertex of every model on a post (over a bed's footprint), flat on a path (under 3 cm), overhead (2.1 m and
  // up) or in the low border strip just outside the frame: nowhere anyone walks into it)
  const reg = JSON.parse(fs.readFileSync(new URL("../../assets/world/registry.json", import.meta.url), "utf8")).items;
  const verts = (file) => {
    const b = fs.readFileSync(new URL("../../assets/world/" + file, import.meta.url));
    const jl = b.readUInt32LE(12);
    const j = JSON.parse(b.slice(20, 20 + jl).toString("utf8"));
    const bin = b.slice(20 + jl + 8);
    const out = [];
    for (const m of j.meshes) for (const pr of m.primitives) {
      const acc = j.accessors[pr.attributes.POSITION];
      const view = j.bufferViews[acc.bufferView];
      const at = (view.byteOffset || 0) + (acc.byteOffset || 0);
      const stride = view.byteStride || 12;
      for (let i = 0; i < acc.count; i++) out.push([bin.readFloatLE(at + i * stride), bin.readFloatLE(at + i * stride + 4), bin.readFloatLE(at + i * stride + 8)]);
    }
    return { out, mats: (j.materials || []).map((x) => x.name), tris: j.meshes.reduce((t, m) => t + m.primitives.reduce((u, p) => u + j.accessors[p.indices].count / 3, 0), 0), nodes: j.nodes };
  };
  const HX = 2.16, HZ = 2.96, PATH = 0.4;
  const where = ([x, y, z]) => {
    const ax = Math.abs(x), az = Math.abs(z);
    const inside = ax <= HX + 0.005 && az <= HZ + 0.005;
    const onPath = inside && (ax <= PATH + 0.005 || az <= PATH + 0.005);
    if (y >= 2.1) return "overhead";
    if (inside && !onPath) return "bed";
    if (onPath && y <= 0.03) return "path";
    if (!inside && ax <= HX + 0.3 && az <= HZ + 0.3 && y <= 0.15) return "border";
    return null;
  };
  const off = [];
  const u76 = fs.readFileSync(new URL("../../supabase/updates/update-76-farm-events.sql", import.meta.url), "utf8");
  for (const d of M.FIELD_DECOS.concat(M.EVENT_DECOS)) { // (stage 7c1: and the events' own)
    const r = reg.find((i) => i.id === "garden.fielddeco_" + d.id);
    const u78 = fs.readFileSync(new URL("../../supabase/updates/update-78-farm-event-premium.sql", import.meta.url), "utf8");
    const u86 = fs.readFileSync(new URL("../../supabase/updates/update-86-mid-autumn.sql", import.meta.url), "utf8");
    const u87 = fs.readFileSync(new URL("../../supabase/updates/update-87-mid-autumn-premium.sql", import.meta.url), "utf8");
    if (d.event && ![u76, u78, u86, u87].some((u) => u.includes("'" + d.id + "'"))) off.push(d.id + ": not in update 76, 78, 86 or 87");
    if (!r || r.tray !== false) { off.push(d.id + ": no registry entry, or in Build's tray"); continue; }
    if (d.style > 1 && !d.event && !u75.includes("'" + d.id + "'")) off.push(d.id + ": not in update 75");
    const g = verts(r.file);
    const bad = g.out.filter((v) => !where(v));
    const budget = d.spot === "border" ? 1000 : 600;
    const glows = /_lantern$/.test(d.id); // (the lantern arch and caps: their glass; 7c1: the red lantern border has none)
    if (bad.length || g.mats.length !== (glows ? 2 : 1) || !g.mats.includes("field_deco_own4") || (glows && !g.mats.includes("field_deco_glow")) || g.tris > budget || g.nodes.some((n) => n.translation || n.rotation || n.scale)) off.push(d.id + ": " + bad.length + " vertices where someone walks (" + JSON.stringify(bad[0]) + "), " + g.tris + " triangles, materials " + g.mats.join());
  }
  check(!off.length, "the sixteen decorations: every vertex on a bed, flat on a path, overhead or in the border strip; one material, field_deco_own (and the lanterns' field_deco_glow); within their triangles; at the field's own origin" + (off.length ? " (" + off.join("; ") + ")" : ""));
  // (their pieces for the window: each decoration's pieces on the sheet, its place and foot; the sheet small)
  const sheet = JSON.parse(fs.readFileSync(new URL("../../assets/world/sunrise/farm_sprites.json", import.meta.url), "utf8")).field_decos;
  const size = fs.statSync(new URL("../../assets/world/sunrise/" + sheet.file, import.meta.url)).size;
  const want = Object.fromEntries(M.FIELD_DECOS.concat(M.EVENT_DECOS).map((d) => [d.id, d.spot === "caps" ? 4 : d.spot === "border" ? 8 : 1]));
  check(Object.entries(want).every(([id, n]) => (sheet.pieces[id] || []).length === n && sheet.pieces[id].every((p) => p.cell.length === 4 && p.at.length === 4 && p.foot.length === 2)) && size <= 260 * 1024, "the window's pieces: the path and arch one each, a cap a post, the border a run; each its cell, place and foot; the sheet " + Math.round(size / 1024) + " KB (at most 260: 16 decorations since stage 7g3)");
}
// ----- Stage 7c1: events (update 76): the page's words and prices from the rows; the banner; the post in Build -----
{
  const rows = fakeRows;
  const ev = { id: "lunar_2027", kind: "lunar", name: "Lunar New Year", first_day: "2027-02-06", last_day: "2027-02-20", earned: 47, claimed: [1] };
  check(G.eventDates("2027-02-06", "2027-02-20") === "6 to 20 February" && G.eventDates("2028-01-26", "2028-02-09") === "26 January to 9 February", "an event's dates in words, never a countdown");
  const st = G.eventSteps(rows, ev);
  check(st.length === 10 && st[0].claimed && st[1].reached && !st[1].claimed && st[2].reached && !st[3].reached && st[9].what === "deco", "the ten steps: reached by red lanterns earned in all, claimed or not");
  check(G.eventStepWords(st[2], 9000, rows) === "27,000 farm gold" && G.eventStepWords(st[0], 9000, rows) === "6 seeds of your newest once-a-day crop" && G.eventStepWords(st[9], 9000, { fieldDecos: M.EVENT_DECOS }) === "the red lantern border for your field", "a step's reward in words");
  const mand = rows.eventCrops.find((c) => c.id === "fruit.mandarin");
  const at60 = rows.eventPrices.find((r) => r.crop === mand.id && r.level === 60);
  check(G.sellPriceOf(mand, rows, 60) === at60.sell && G.eventPriceOf(rows, mand, 60).seed === at60.seed && G.sellPriceOf(mand, { eventPrices: [] }, 60) === mand.sell && G.eventCropsOf({ crops: rows.crops.concat(rows.eventCrops) }, "lunar").length === 4 && !rows.crops.some((c) => c.special === "event"), "an event crop's price by your level (its own row's when none); its crops kept out of the crops on sale");
  check(G.eventEndWords({ name: "Lunar New Year", lanterns: 12, gold: 9600, seeds: [{ crop: "fruit.mandarin", n: 3 }], seed_gold: 4800 }, { crops: rows.eventCrops }) === "Lunar New Year is over for this year: 12 red lanterns turned into 9,600 farm gold; 3 mandarin seeds into 4,800 farm gold. It's back next year." && G.eventEndWords({ name: "Lunar New Year", lanterns: 0, gold: 0, seeds: [], seed_gold: 0 }, rows) === "Lunar New Year is over for this year: thanks for joining in. It's back next year.", "the end's words: what turned into farm gold, back next year");
  const both = { crops: rows.crops.concat(rows.eventCrops) };
  check(!G.newSeedsAt(both, 1, 100).some((n) => /Mandarins|Plum blossom/.test(n)) && G.newSeedsAt(both, 5, 5).length > 0, "the level-up card's new seeds never an event's crops (only while it's on, in its place)");
  check(G.hasEvents({ event: null }, { events: [{}] }) && !G.hasEvents({}, { events: [{}] }) && !G.hasEvents({ event: null }, { events: [] }), "the Event place's sign: the farm's event (null when none) and the calendar's rows");
  const banner = fs.statSync(new URL("../../assets/world/sunrise/event_lunar.webp", import.meta.url)).size;
  const head = fs.readFileSync(new URL("../../assets/world/sunrise/event_lunar.webp", import.meta.url)).subarray(0, 16).toString("latin1");
  check(/^RIFF....WEBP/s.test(head) && banner <= 40 * 1024, "the Lunar New Year banner: a WebP, " + Math.round(banner / 1024) + " KB (at most 40)");
  const reg = JSON.parse(fs.readFileSync(new URL("../../assets/world/registry.json", import.meta.url), "utf8")).items;
  const post = reg.find((i) => i.id === "garden.event_lantern_post");
  const coll = JSON.parse(fs.readFileSync(new URL("../../assets/world/collide.json", import.meta.url), "utf8"));
  // (stage 7f: a banner for each of the twelve, each a WebP of at most 40 KB; each year's lantern a registry thing earned
  // on the farm, its words, its collision, its file at most 100 KB; the words)
  const bannerOk = M.ZODIAC.map((a) => { const f = new URL("../../assets/world/sunrise/event_lunar_" + a + ".webp", import.meta.url); const b = fs.readFileSync(f); return /^RIFF....WEBP/s.test(b.subarray(0, 16).toString("latin1")) && b.length <= 40 * 1024; });
  check(bannerOk.every(Boolean), "the twelve banners: WebP, each at most 40 KB");
  const lanterns = M.ZODIAC.map((a) => ({ a, r: reg.find((i) => i.id === "garden.event_zodiac_" + a), size: fs.statSync(new URL("../../assets/world/sunrise/event_zodiac_" + a + ".glb", import.meta.url)).size }));
  check(lanterns.every((x) => x.r && x.r.earned === "garden" && x.r.category === "outdoors" && x.r.tray !== false && x.r.name === x.a.charAt(0).toUpperCase() + x.a.slice(1) + " lantern" && x.r.from === "Lunar New Year in the year of the " + x.a + " on your farm" && coll.models["garden.event_zodiac_" + x.a] && x.size <= 100 * 1024), "the twelve lanterns: registry things earned on the farm, their words, their collision, each file at most 100 KB (the largest " + Math.round(Math.max(...lanterns.map((x) => x.size)) / 1024) + " KB)");
  const zrows = { events: M.EVENTS, eventWares: M.EVENT_WARES, eventKinds: M.EVENT_KINDS };
  // (stage 7g2: Mid-Autumn's twelve banners and rabbit lanterns, the moon lantern post: as the animals')
  const maBanners = M.RABBIT_COLOURS.concat([""]).map((c) => { const b = fs.readFileSync(new URL("../../assets/world/sunrise/event_midautumn" + (c ? "_" + c : "") + ".webp", import.meta.url)); return /^RIFF....WEBP/s.test(b.subarray(0, 16).toString("latin1")) && b.length <= 40 * 1024; });
  check(maBanners.every(Boolean), "Mid-Autumn's banners (a colour each, and its first): WebP, each at most 40 KB");
  const rabbits = M.RABBIT_COLOURS.map((c) => ({ c, r: reg.find((i) => i.id === "garden.event_rabbit_" + c), size: fs.statSync(new URL("../../assets/world/sunrise/event_rabbit_" + c + ".glb", import.meta.url)).size }));
  const mpost = reg.find((i) => i.id === "garden.event_moon_post");
  check(rabbits.every((x) => x.r && x.r.earned === "garden" && x.r.category === "outdoors" && x.r.tray !== false && x.r.name === x.c.charAt(0).toUpperCase() + x.c.slice(1) + " rabbit lantern" && x.r.from === "Mid-Autumn in " + G.anAnimal(x.c) + " year on your farm" && coll.models["garden.event_rabbit_" + x.c] && x.size <= 100 * 1024) && mpost && mpost.from === "Mid-Autumn on your farm" && coll.models["garden.event_moon_post"], "the twelve rabbit lanterns and the moon lantern post: registry things earned on the farm, their words, their collision, each at most 100 KB");
  check(G.yearLine({ colour: "jade", year: 2027, state: "on", first_day: "2027-09-08" }) === "Mid-Autumn is on 15 September. This year's rabbit lantern is jade." && G.lanternWhere("garden.event_rabbit_jade", zrows, 2028) === "The jade rabbit lantern: at Mid-Autumn's stall for 150 moon lanterns, or from step 10 in a jade year (next in 2039)." && G.eventStepWords({ what: "thing", item: "garden.event_rabbit_silver" }, 0, zrows) === "the silver rabbit lantern for Build", "Mid-Autumn's words: its line, a rabbit lantern's where and step words");
  // (the full review: the cycle by value, not only the page's and the model's agreeing; "an" before a vowel; a tester's own
  // dates never move the festival's day)
  check(G.rabbitOf(2027) === "jade" && G.rabbitOf(2033) === "coral" && G.rabbitOf(2037) === "ruby" && G.rabbitOf(2039) === "jade" && new Set(M.EVENTS.filter((e) => e.kind === "midautumn").map((e) => e.colour)).size === M.EVENTS.filter((e) => e.kind === "midautumn").length && G.zodiacOf(2037) === "snake" && G.zodiacOf(2039) === "goat", "the cycles by value: 2033 coral, 2037 ruby, 2039 jade again; every Mid-Autumn year its own colour; 2037 the snake");
  const drows = Object.assign({}, zrows, { events: M.EVENTS.map((e) => Object.assign({ first_day: e.first, last_day: e.last }, e)) }); // (as the server's rows: their days)
  check(G.lanternWhere("garden.event_rabbit_amber", zrows, 2027).includes("in an amber year (next in 2035)") && G.yearLine({ id: "midautumn_2027", colour: "jade", year: 2027, state: "on", first_day: "2026-12-29" }, drows) === "Mid-Autumn is on 15 September. This year's rabbit lantern is jade.", "an amber year (never \"a amber\"); a tester's Mid-Autumn started today still says the festival's own day");
  check(G.lanternWhere("garden.event_zodiac_goat", drows, 2028, "2028-03-01").startsWith("The goat lantern: at Lunar New Year's stall") && G.lanternWhere("garden.event_zodiac_monkey", drows, 2028, "2028-03-01") === "The monkey lantern: at Lunar New Year's stall for 150 red lanterns, or from step 10 in the year of the monkey (next in 2040).", "an ended Lunar New Year shown in March 2028: its monkey lantern at the stall, next in 2040 (never \"next in 2028\")");
  check(G.zodiacOf(2027) === "goat" && G.zodiacOf(2028) === "monkey" && G.zodiacOf(2020) === "rat" && G.ZODIAC.join() === M.ZODIAC.join() && M.EVENTS.filter((e) => e.kind === "lunar").every((e) => e.animal === G.zodiacOf(e.year)) && M.EVENTS.filter((e) => e.kind === "midautumn").every((e) => e.colour === G.rabbitOf(e.year) && e.thing === "garden.event_rabbit_" + e.colour) && G.RABBIT_COLOURS.join() === M.RABBIT_COLOURS.join(), "the year's animal: the page's and the model's the same, every row's its year's");
  check(G.yearLine({ animal: "monkey", year: 2028, state: "on", first_day: "2028-01-26" }) === "2028 is the year of the monkey." && G.yearLine({ animal: "monkey", year: 2028, state: "coming", first_day: "2028-01-26" }) === "The year of the monkey starts on 26 January." && G.yearLine({ year: 2028, state: "on" }) === "", "the year's line: on, coming, none before update 83");
  check(G.lanternWhere("garden.event_zodiac_monkey", zrows, 2027) === "The monkey lantern: from step 10 of Lunar New Year in the year of the monkey (next in 2028)." && G.lanternWhere("garden.event_zodiac_goat", zrows, 2028) === "The goat lantern: at Lunar New Year's stall for 150 red lanterns, or from step 10 in the year of the goat (next in 2039)." && G.eventStepWords({ what: "thing", item: "garden.event_zodiac_dog" }, 0, zrows) === "the dog lantern for Build", "a lantern's words: where it comes from, the next year, the stall for a year gone by");
  check(G.lanternWhere("garden.event_zodiac_horse", zrows, 2026, "2026-12-29") === "The horse lantern: from step 10 of Lunar New Year in the year of the horse (next in 2038)." && G.lanternWhere("garden.event_zodiac_goat", zrows, 2027, "2027-03-10") === "The goat lantern: at Lunar New Year's stall for 150 red lanterns, or from step 10 in the year of the goat (next in 2039)." && G.lanternWhere("garden.event_zodiac_goat", zrows, 2027, "2027-01-20") === "The goat lantern: from step 10 of Lunar New Year in the year of the goat (next in 2027).", "a lantern's next year: this year's once its event's over (the review: the horse in December 2026 said 2026)");
  check(post && post.earned === "garden" && post.from === "Lunar New Year on your farm" && post.tray !== false && post.category === "outdoors" && JSON.stringify(coll).includes("garden.event_lantern_post"), "the red lantern post: earned on the farm, in Build's tray, its collision");
}
// ----- Stage 7c2a: the premium side: the page's words, the slots, update 78's rows, the lion in Build -----
{
  const rows = Object.assign({}, fakeRows, { crops: fakeRows.crops.concat(fakeRows.eventCrops), fieldDecos: fakeRows.fieldDecos.concat(fakeRows.eventDecos) });
  const ev = { kind: "lunar", premium: true, premium_claimed: [2], earned: 50, claimed: [1, 2] };
  const st = G.eventSteps(rows, ev);
  check(G.premiumWords(M.EVENT_PREMIUM_STEPS[0], rows) === "the lunar dragon fruit tree" && G.premiumWords(M.EVENT_PREMIUM_STEPS[2], rows) === "the red moon gate for your field" && G.premiumWords(M.EVENT_PREMIUM_STEPS[3], rows) === "a lion dance lion for Build" && G.premiumWords(M.EVENT_PREMIUM_STEPS[4], rows) === "the New Year coat for a sheep", "the premium rewards in words");
  check(G.hasPremium(ev, rows) && !G.hasPremium({ kind: "lunar" }, rows) && G.premiumStep(rows, ev, st[1]).claimed && !G.premiumStep(rows, ev, st[1]).ready && G.premiumStep(rows, Object.assign({}, ev, { premium_claimed: [] }), st[1]).ready && !G.premiumStep(rows, ev, st[0]).list.length, "a step's premium side: claimed on its own, ready when bought and reached, none on step 1");
  check(G.lookSlot({ coat: "new_year_coat", look: "black_sheep" }) === 1 && G.lookSlot({ look: "black_sheep" }) === 2 && G.lookSlot({}) === 0 && G.animalCell({ kind: "sheep", coat: "new_year_coat" }) === "animal.sheep~new_year_coat" && G.coatsFor(rows, { ranch: { coats: ["new_year_coat"] } }, "sheep").length === 1 && !G.coatsFor(rows, { ranch: { coats: ["new_year_coat"] } }, "cow").length, "an animal's slot (own 0, coat 1, the merchant's look 2: half-way, as before) and its coats");
  const u78 = fs.readFileSync(new URL("../../supabase/updates/update-78-farm-event-premium.sql", import.meta.url), "utf8").split("\r\n").join("\n");
  const setupNow = fs.readFileSync(new URL("../../supabase/setup.sql", import.meta.url), "utf8").split("\r\n").join("\n");
  check(u78.includes(M.rowsSql78()) && setupNow.includes(u78.slice(u78.indexOf("-- ----- ")).trimEnd()), "update 78's rows are the model's word for word; setup.sql holds it");
  const reg = JSON.parse(fs.readFileSync(new URL("../../assets/world/registry.json", import.meta.url), "utf8")).items;
  const lion = reg.find((i) => i.id === "garden.event_lion");
  const coll = JSON.parse(fs.readFileSync(new URL("../../assets/world/collide.json", import.meta.url), "utf8"));
  // (Build's tray pictures made once (the full review: the tray loaded 28 whole models to draw them): every event thing's,
  // WebP, 128 square, a few KB)
  const evThings = reg.filter((i) => i.id.startsWith("garden.event_"));
  const thumbOk = evThings.map((i) => { if (!i.thumb || i.thumb !== "sunrise/tray/" + i.file.replace(/^sunrise\//, "").replace(/\.glb$/, ".webp")) return false; const b = fs.readFileSync(new URL("../../assets/world/" + i.thumb, import.meta.url)); return /^RIFF....WEBP/s.test(b.subarray(0, 16).toString("latin1")) && b.length <= 8 * 1024; });
  check(evThings.length === 28 && thumbOk.every(Boolean), "Build's tray pictures: all 28 event things', WebP, each at most 8 KB (" + thumbOk.filter((x) => !x).length + " wrong)");
  // (stage 7h: each event thing one painted material (its family's: a colour picture and a glow picture, each tiny), so
  // one draw; each at most 100 KB)
  const paintOff = evThings.filter((i) => {
    const b = fs.readFileSync(new URL("../../assets/world/" + i.file, import.meta.url));
    const j = JSON.parse(b.slice(20, 20 + b.readUInt32LE(12)).toString("utf8"));
    const m = (j.materials || [])[0];
    const pics = (j.images || []).map((im) => j.bufferViews[im.bufferView].byteLength);
    return (j.materials || []).length !== 1 || !/_paint$/.test(m.name) || !m.pbrMetallicRoughness.baseColorTexture || !m.emissiveTexture || pics.length !== 2 || pics.some((n) => n > 4096) || b.length > (i.id === "garden.event_lion" ? 130 : 100) * 1024; // (the lion a feature prop: 147 KB before, 124 now)
  }).map((i) => i.id);
  check(!paintOff.length, "the 28 event things: one painted material each (its colour and glow pictures, each at most 4 KB), at most 100 KB (the lion 130)" + (paintOff.length ? " (" + paintOff.join(", ") + ")" : ""));
  // (stage 7h: the server's farm words the page shows (they came out as "Something went wrong"), a raw error still hidden)
  const srvJs = fs.readFileSync(new URL("../../js/online/server.js", import.meta.url), "utf8");
  const feSrc = srvJs.slice(srvJs.indexOf("function friendlyError("), srvJs.indexOf("\n}\n", srvJs.indexOf("function friendlyError(")) + 2);
  const friendly = new Function(feSrc + "\nreturn friendlyError;")();
  const shown = ["Not enough moon lanterns.", "Not enough red lanterns.", "The moonlight coat is for an alpaca.", "The new year coat is for a sheep.", "The moonlight coat comes from the premium side's steps."];
  check(shown.every((t) => friendly({ message: t }) === t) && friendly({ message: "Not enough moon_lanterns." }) !== "Not enough moon_lanterns." && friendly({ message: "duplicate key value violates unique constraint \"farm_items_pkey\"" }) !== "duplicate key value violates unique constraint \"farm_items_pkey\"", "the page shows the farm's money and coat words as they are, and still hides a raw error");
  // (stage 7h: no old picture sheets left behind: each family's files are the one farm_sprites.json names and at most the
  // one it replaced (a page already open still loads its own))
  const sheetFiles = fs.readdirSync(new URL("../../assets/world/sunrise/", import.meta.url));
  const sj = JSON.parse(fs.readFileSync(new URL("../../assets/world/sunrise/farm_sprites.json", import.meta.url), "utf8"));
  const fam1 = sheetFiles.filter((f) => /^farm_sprites(_1_\d+\.webp|\.png)$/.test(f));
  const fam2 = sheetFiles.filter((f) => /^farm_sprites_2(_\d+)?\.(png|webp)$/.test(f));
  const famD = sheetFiles.filter((f) => /^farm_field_decos_\d+\.(png|webp)$/.test(f));
  check(fam1.includes(sj.file) && fam1.length <= 2 && fam2.includes(sj.sheet2.file) && fam2.length <= 2 && famD.includes(sj.field_decos.file) && famD.length <= 2, "the farm's picture sheets: the ones named and at most the one each replaced (" + fam1.concat(fam2, famD).join(", ") + ")");
  const mortar = reg.find((i) => i.id === "garden.event_mortar_rabbit");
  check(mortar && mortar.earned === "garden" && mortar.from === "Mid-Autumn's premium side on your farm" && mortar.tray !== false && coll.models["garden.event_mortar_rabbit"] && fs.statSync(new URL("../../assets/world/sunrise/event_mortar_rabbit.glb", import.meta.url)).size <= 100 * 1024, "the jade rabbit with its mortar: earned on the farm, in Build's tray, its collision, at most 100 KB");
  check(lion && lion.earned === "garden" && lion.from === "Lunar New Year's premium side on your farm" && lion.tray !== false && JSON.stringify(coll).includes("garden.event_lion"), "the lion dance lion: earned on the farm, in Build's tray, its collision");
  const sheet = JSON.parse(fs.readFileSync(new URL("../../assets/world/sunrise/farm_sprites.json", import.meta.url), "utf8"));
  const u79 = fs.readFileSync(new URL("../../supabase/updates/update-79-farm-event-premium-2.sql", import.meta.url), "utf8").split("\r\n").join("\n");
  check(u79.includes(M.rowsSql79()) && setupNow.includes(u79.slice(u79.indexOf("-- ----- ")).trimEnd()) && M.EVENT_PREMIUM_STEPS.filter((x) => x.kind === "lunar").length === M.EVENT_PREMIUM.rows && sheet.paddock.decos.lanterns_red && reg.some((i) => i.id === "garden.farm_paddock_deco_lanterns_red" && i.tray === false), "update 79's rows the model's (every premium row: 6), setup.sql holds it; the paddock's lanterns: their picture and registry entry");
  check(Number.isInteger(sheet.cells["animal.sheep~new_year_coat"]) && Number.isInteger(sheet.cells["animal.sheep~black_sheep"]) && fs.statSync(new URL("../../assets/world/sunrise/" + sheet.file, import.meta.url)).size <= 400 * 1024, "the first sheet: the New Year coat's cell beside the black sheep's, within 400 KB");
}
console.log((failed ? "Garden: " + failed + " failed, " : "Garden: ") + passed + " checks passed");
if (failed) process.exit(1);

// The garden's growth sums (js/world/features/garden/grow.js; docs/design/CORE_GARDEN_PRD.md): growing only while
// watered (a watering lasts a day), wilting and recovering, stages, fruit and fruit coming back, who may pick
import * as G from "../../js/world/features/garden/grow.js";

let failed = 0;
let passed = 0;
const check = (ok, what) => (ok ? passed++ : (failed++, console.log("FAIL " + what)));
const H = 3600 * 1000;
const carrot = { kind: "veg", stages: [300, 900, 1800], yield: 1, regrow: null };
const tomato = { kind: "fruit", stages: [1800, 7200, 14400], yield: 3, regrow: 7200 };
const apple = { kind: "tree", stages: [3600, 86400, 259200], yield: 5, regrow: 86400 };
const planted = (t) => ({ grown: 0, counted_at: t, watered_at: t, fruit: 0, fruit_since: null }); // (a new plant starts watered)

// ----- growing while watered -----
let p = G.bringUpToDate(planted(0), carrot, 10 * 60 * 1000);
check(p.grown === 600 && G.stageOf(p, carrot) === "sprout", "a carrot after 10 minutes: 600 s grown, a sprout");
p = G.bringUpToDate(p, carrot, 30 * 60 * 1000);
check(G.grown(p, carrot) && G.stageOf(p, carrot) === "grown", "after 30 minutes: grown");
check(G.bringUpToDate(G.bringUpToDate(planted(0), carrot, 5 * 60 * 1000), carrot, 30 * 60 * 1000).grown === G.bringUpToDate(planted(0), carrot, 30 * 60 * 1000).grown, "looked at often or once: the same growth");

// ----- a day's watering, then wilting, then watering again -----
let t = G.bringUpToDate(planted(0), tomato, 30 * H);
check(t.grown === 86400 && t.fruit === 3 && G.wilted(t, 30 * H), "a tomato left 30 hours: grew for the day its watering lasted (ripe at 4 hours, 3 fruit), then wilted");
const thirsty = { kind: "fruit", stages: [100000, 200000, 300000], yield: 3, regrow: 1000 }; // (a slow one: to see it stop)
let s = G.bringUpToDate(planted(0), thirsty, 50 * H);
check(s.grown === 86400 && G.wilted(s, 50 * H), "unwatered after a day: it stopped growing at a day's worth (86,400 s), wilted");
s = G.water(s, thirsty, 50 * H);
check(!G.wilted(s, 50 * H) && Math.round(G.wateredFor(s, 50 * H)) === 86400, "watered: not wilted, a day's water");
s = G.bringUpToDate(s, thirsty, 52 * H);
check(s.grown === 86400 + 7200, "two hours later: grown on from where it stopped (nothing lost, nothing gained while wilted)");
check(G.wilted({ grown: 0, counted_at: 0, watered_at: null }, 1), "never watered: wilted");

// ----- fruit: ripe, the owner's hour, picks, the owner keeps half, harvest, fruit again -----
t = G.bringUpToDate(planted(0), tomato, 5 * H);
check(t.fruit === 3 && t.fruit_since === 4 * H, "a tomato ripe at 4 hours: 3 fruit, since then");
check(!G.canPick(t, tomato, 4.5 * H), "in the owner's first hour: nobody else may pick");
check(G.canPick(t, tomato, 5.5 * H), "after it: a friend may pick");
check(!G.canPick(Object.assign({}, t, { fruit: 2 }), tomato, 5.5 * H), "…but not below half (3 fruit: one pick, the owner keeps 2)");
let a = G.bringUpToDate(planted(0), apple, 4 * 86400 * 1000);
a = G.water(a, apple, 1); // (the test's apple: watered all along)
const wateredApple = { grown: 0, counted_at: 0, watered_at: 0, fruit: 0, fruit_since: null };
let w = wateredApple;
for (let day = 1; day <= 3; day++) w = G.water(w, apple, day * 86400 * 1000);
check(w.fruit === 5 && G.canPick(w, apple, 3 * 86400 * 1000 + 2 * H) && G.canPick(Object.assign({}, w, { fruit: 4 }), apple, 3 * 86400 * 1000 + 2 * H) && !G.canPick(Object.assign({}, w, { fruit: 3 }), apple, 3 * 86400 * 1000 + 2 * H), "an apple tree watered daily: 5 apples at 3 days; friends may pick 2, the owner keeps 3");
const after = G.afterHarvest(t, tomato, 6 * H);
check(after && after.fruit === 0 && after.grown === 14400 - 7200 && G.stageOf(after, tomato) === "young", "harvested: no fruit; back to young, 2 hours of growing to fruit again");
const again = G.bringUpToDate(after, tomato, 8 * H);
check(again.fruit === 3 && again.fruit_since === 8 * H, "2 watered hours later: 3 fruit again");
check(G.afterHarvest(G.bringUpToDate(planted(0), carrot, H), carrot, H) === null, "a vegetable harvested: gone");
check(!G.canPick(G.bringUpToDate(planted(0), carrot, 2 * H), carrot, 3 * H), "a vegetable can't be picked by friends");

// ----- the server's clock -----
check(G.clockFrom(1000, 400) === 600, "the page's clock 600 ms behind the server's: drawn with the server's");

console.log((failed ? "Garden: " + failed + " failed, " : "Garden: ") + passed + " checks passed");
if (failed) process.exit(1);

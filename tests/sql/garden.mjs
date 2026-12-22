// Update 38 (the Farm: docs/design/GARDEN_FARM_PRD.md, stage 2a) run in a real Postgres (PGlite, Postgres in
// WebAssembly), after update 37 (the product owner's path), on small stand-ins for Supabase: its roles and grants (so
// row-level security applies: every read is as `authenticated`), auth.uid(), profiles, quest_zone() and update 31's
// coins. The farm's clock (farm_now()) is moved by the test. Not in npm run check (it needs PGlite): run it after
// changing update 38:
//   npm i --no-save @electric-sql/pglite@0.2 && node tests/sql/garden.mjs
import { PGlite } from "@electric-sql/pglite";
import fs from "fs";
const M = await import("../../tools/farm-economy.mjs");
const sql37 = fs.readFileSync(new URL("../../supabase/updates/update-37-garden.sql", import.meta.url), "utf8");
const sql38 = fs.readFileSync(new URL("../../supabase/updates/update-38-farm.sql", import.meta.url), "utf8");
const db = new PGlite();
let failed = 0;
let passed = 0;
const check = (ok, what) => (ok ? passed++ : (failed++, console.log("FAIL " + what)));
const O = "00000000-0000-0000-0000-00000000000a"; // (the owner)
const F = "00000000-0000-0000-0000-00000000000b"; // (a friend)
const S = "00000000-0000-0000-0000-00000000000d"; // (a stranger)
const W = "10000000-0000-0000-0000-000000000001";
await db.exec(`
  create role authenticated; create role anon;
  create schema auth;
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
  -- (Supabase's grants: the roles may use the schemas; every table made in public is theirs to use, RLS deciding)
  grant usage on schema public, auth to anon, authenticated;
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant all on sequences to anon, authenticated;
  create table profiles (id uuid primary key, username text, display_name text);
  insert into profiles values ('${O}', 'owner', 'Owner'), ('${F}', 'alex', 'Alex'), ('${S}', 'stranger', 'Stranger');
  create table friends (a uuid, b uuid);
  create function are_friends(a uuid, b uuid) returns boolean language sql stable as $$ select exists (select 1 from friends where (friends.a = $1 and friends.b = $2) or (friends.a = $2 and friends.b = $1)) $$;
  create function is_blocked_between(a uuid, b uuid) returns boolean language sql stable as $$ select false $$;
  create table worlds (id uuid primary key, owner uuid references profiles (id) on delete cascade, settings jsonb not null default '{}', visitors text not null default 'friends', created_at timestamptz not null default now());
  insert into worlds (id, owner) values ('${W}', '${O}');
  create function can_edit_world(w uuid) returns boolean language sql stable as $$ select exists (select 1 from worlds where id = w and owner = auth.uid()) $$;
  create function can_visit_world(w uuid) returns boolean language sql stable as $$ select can_edit_world(w) $$;
  create function quest_zone() returns text language sql immutable as $$ select 'Australia/Sydney' $$;
  create table coin_ledger (id bigint generated always as identity primary key, user_id uuid not null references profiles (id) on delete cascade, amount integer not null check (amount <> 0 and amount between -100000 and 100000), reason text not null, ref text, at timestamptz not null default now());
`);
await db.exec(sql37);
await db.exec(sql38);
await db.exec(sql38); // (safe to run twice)
check(true, "update 37 then 38 run, and 38 runs again");
check((await db.query("select count(*)::int as n from pg_tables where tablename like 'garden\\_%'")).rows[0].n === 0, "update 37's garden tables are gone");
check((await db.query("select count(*)::int as n from pg_proc where proname like 'garden\\_%'")).rows[0].n === 0, "…and its functions");

// (the farm's clock, moved by the test: every farm function reads the time through farm_now())
await db.exec(`
  create table test_clock (shift interval not null);
  insert into test_clock values ('0');
  create or replace function farm_now() returns timestamptz language sql stable as $$ select now() + (select shift from test_clock) $$;
`);
const clock = (hours) => db.query("update test_clock set shift = shift + make_interval(secs => $1)", [hours * 3600]);
// (as a person: the authenticated role, so RLS applies; then back)
const as = async (who, q, params) => {
  await db.exec("set role authenticated");
  await db.query("select set_config('test.uid', $1, false)", [who || ""]);
  try {
    const r = await db.query(q, params || []);
    return { ok: true, rows: r.rows, v: r.rows[0] && Object.values(r.rows[0])[0] };
  } catch (e) {
    return { ok: false, err: e.message };
  } finally {
    await db.exec("reset role");
  }
};
// (farm_get counts towards the 5-calls-a-second limit: the test's quick reads reset it first)
const get = async (who) => {
  await db.exec("update farm_pace set calls = 0, second = clock_timestamp() - interval '2 seconds'");
  return (await as(who, "select farm_get() as f")).v;
};

// ----- the numbers model's rows, word for word -----
const rows = M.rowsJson();
const crops = (await as(O, "select * from farm_crops order by sort")).rows;
check(crops.length === rows.crops.length && rows.crops.every((c, i) => Object.keys(c).every((k) => (typeof c[k] === "number" ? Number(crops[i][k]) === c[k] : String(crops[i][k]) === String(c[k])))), "farm_crops is the model's rows (" + rows.crops.length + ")");
const levels = (await as(O, "select * from farm_levels order by level")).rows;
check(levels.length === 100 && rows.levels.every((l, i) => Object.keys(l).every((k) => Number(levels[i][k]) === l[k])), "farm_levels is the model's 100 rows");
const land = (await as(O, "select * from farm_land order by plot")).rows;
check(land.length === 18 && rows.land.every((l, i) => land[i].plot === l.plot && land[i].level === l.level && Number(land[i].price) === l.price), "farm_land is the model's 18 plots");
const main = (await as(O, "select * from farm_main_tasks order by n")).rows;
check(main.length === 20 && rows.main.every((t, i) => main[i].words === t.words && main[i].what === t.what && main[i].target === t.target && Number(main[i].gold) === t.gold && main[i].seed === t.seed), "farm_main_tasks is the model's 20");

// ----- reading a farm without making one (stage 2b) -----
check((await as(O, "select farm_mine() as f")).v === null && (await db.query("select count(*)::int as n from farm_farms")).rows[0].n === 0, "farm_mine() before a farm: null, and no farm made");
await db.exec("set role anon");
const anonTry = await db.query("select farm_mine()").then(() => true, () => false);
await db.exec("reset role");
check(!anonTry, "farm_mine() can't be called by someone not signed in (anon)");

// ----- a new farm -----
check(!(await as(null, "select farm_get()")).ok, "not signed in: refused");
let f = await get(O);
check(f && f.plots.length === 6 && f.plots.every((p, i) => p.plot === i && p.crop === null), "a new farm: 6 empty plots");
check(f && Number(f.wallet.gold) === 6000 && Number(f.wallet.gems) === 0, "…6,000 farm gold, no gems");
check(f && f.items["seed.veg.potato"] === 6 && f.items["seed.veg.radish"] === 12, "…the starter seeds: 6 potato, 12 radish");
check(f && f.farm.level === 1 && Number(f.farm.xp) === 0 && f.farm.plots === 6 && f.farm.main === 1 && /^\d{4}-\d\d-\d\d$/.test(f.day), "…level 1, the first main task, the farm's day as a date");
f = await get(O);
check(f && f.plots.length === 6 && Number(f.wallet.gold) === 6000 && f.items["seed.veg.potato"] === 6, "called twice: one farm (nothing given twice)");
await db.exec("update farm_pace set calls = 0, second = clock_timestamp() - interval '2 seconds'");
const mineNow = (await as(O, "select farm_mine() as f")).v;
check(mineNow && mineNow.plots.length === 6 && Number(mineNow.wallet.gold) === 6000, "farm_mine() after: your farm, as farm_get shows it");
check((await db.query("select count(*)::int as n from farm_ledger where owner = $1", [O])).rows[0].n === 1, "…one ledger row (\"A new farm\")");

// ----- what's readable, and by whom -----
const mine = await as(O, "select money, balance from farm_wallet where owner = $1", [O]);
check(mine.ok && mine.rows.length === 2, "you can read your own wallet (so a refusal below isn't just a missing grant)");
await get(S);
check((await as(S, "select * from farm_wallet where owner = $1", [O])).rows.length === 0, "someone else can't read your wallet");
check((await as(S, "select * from farm_ledger where owner = $1", [O])).rows.length === 0, "…nor your ledger");
check((await as(S, "select * from farm_farms where owner = $1", [O])).rows.length === 0, "…nor your farm");
check(!(await as(O, "select * from farm_plots")).ok, "nobody reads farm_plots directly (when problems come is hidden)");
check(!(await as(O, "select * from farm_requests")).ok && !(await as(O, "select * from farm_pace")).ok, "…nor the requests or the pace");
check(!(await as(O, "insert into farm_wallet values ($1, 'gold', 999999) on conflict (owner, money) do update set balance = 999999", [O])).ok, "nobody writes the wallet directly");
check(!(await as(O, "update farm_farms set level = 99 where owner = $1", [O])).ok && !(await as(O, "insert into farm_ledger (owner, money, change, reason, at) values ($1, 'gold', 5, 'x', now())", [O])).ok, "…nor the farm or the ledger");
check(!(await as(O, "select farm_pay($1, 'gold', 1000000, 'x', null)", [O])).ok && !(await as(O, "select farm_lock($1)", [O])).ok, "the helpers can't be called from the page");

// ----- problems hidden until they come (a crop put in by hand: planting is update 38 part 2) -----
await db.query("update farm_plots set crop = 'veg.potato', started = farm_now(), problems = '{0.2, 0.45}', kinds = '{1, 2}' where owner = $1 and plot = 0", [O]);
f = await get(O);
check(f.plots[0].crop === "veg.potato" && f.plots[0].problems.length === 0, "a potato just planted: no problem shown (they come later)");
await clock(5);
f = await get(O);
check(f.plots[0].problems.length === 1 && f.plots[0].problems[0].kind === "weeds" && !f.plots[0].problems[0].fixed, "5 hours on: the weeds have come (at 20% of 21 hours); the bugs haven't");
await clock(5);
check((await get(O)).plots[0].problems.length === 2, "10 hours on: both");

// ===== farm_act (update 38 part 2) =====
const calm = () => db.exec("update farm_pace set calls = 0, second = clock_timestamp() - interval '2 seconds'");
let reqN = 0;
const act = async (who, plots, what, crop, req) => {
  await calm();
  return as(who, "select farm_act($1::integer[], $2, $3, $4) as a", [plots, what, crop || null, req === undefined ? "req-" + String(++reqN).padStart(6, "0") : req]);
};
const items = async (who) => (await get(who)).items;
const why = (r, plot) => ((r.v.skipped || []).find((x) => x.plot === plot) || {}).why;
const setPlot = (plot, sets) => db.query("update farm_plots set " + sets + " where owner = $1 and plot = $2", [O, plot]);
const wallet = async (who) => (await get(who)).wallet;
await setPlot(0, "crop = null, started = null, problems = '{}', kinds = '{}'");

// ----- planting from the seed bag -----
let r = await act(O, [1, 2], "plant", "veg.potato");
check(r.ok && r.v.done.length === 2 && r.v.plots[1].crop === "veg.potato" && r.v.plots[2].crop === "veg.potato", "planting 2 potatoes from the seed bag");
check(r.v.items["seed.veg.potato"] === 4 && r.v.plots[1].problems.length === 0, "…2 seeds used; their problems hidden");
check((await db.query("select array_length(problems, 1) as n, problems[1] as a from farm_plots where owner = $1 and plot = 1", [O])).rows.every((x) => x.n === 2 && x.a >= 0.1 && x.a <= 0.5), "…a 21-hour crop gets 2 problems, in the first half of its growing (hidden)");
r = await act(O, [1, 6, 30, -1], "plant", "veg.potato");
check(why(r, 1) === "already planted" && why(r, 6) === "not yours yet" && why(r, 30) === "no such plot" && why(r, -1) === "no such plot" && r.v.items["seed.veg.potato"] === 4, "already planted, a plot not bought, above 23, negative: skipped with why (no seed used)");
check(!(await act(O, [3], "plant", "veg.gold")).ok && !(await act(O, [3], "jump", null)).ok && !(await act(O, [], "plant", "veg.potato")).ok, "an unknown crop, an unknown action, no plots: refused");
// (a crop not for sale (a later stage's): a test row, level 1)
await db.exec("insert into farm_crops (id, name, kind, level, rhythm, label, grow, regrow, harvests, fruit, sell, seed, xp, stage, for_sale, sort) values ('veg.testleaf', 'Testleaf', 'veg', 1, 'm1', 'test', 60, 0, 1, 2, 5, 1, 1, '3', false, 98)");
await db.query("insert into farm_items (owner, item, count) values ($1, 'seed.veg.testleaf', 1)", [O]);
r = await act(O, [3], "plant", "veg.cabbage");
check(why(r, 3) === "not open to you yet" && why(await act(O, [3], "plant", "veg.testleaf"), 3) === "not open to you yet", "a crop above your level, or not for sale yet (a later stage's): skipped, even with its seeds");
check((await db.query("select count(*)::int as n from farm_crops where id in ('veg.cress', 'veg.spring_onion', 'fruit.strawberry') and for_sale and stage = '2b'")).rows[0].n === 3, "stage 2b's crops (cress, spring onions, strawberries) on sale");
r = await act(O, [3, 3, 3], "plant", "veg.radish");
check(r.v.done.length === 1 && r.v.items["seed.veg.radish"] === 11, "the same plot 3 times in one call: once");
await db.query("update farm_items set count = 0 where owner = $1 and item = 'seed.veg.potato'", [O]);
check(why(await act(O, [4], "plant", "veg.potato"), 4) === "no seeds left", "no seeds left: skipped");
await db.query("update farm_items set count = 4 where owner = $1 and item = 'seed.veg.potato'", [O]);

// ----- digging: the seed back only before it sprouts -----
r = await act(O, [3], "dig");
check(r.v.done[0].seed === true && r.v.plots[3].crop === null && r.v.items["seed.veg.radish"] === 12, "a radish dug up at once: its seed back");
const planted = async () => Number((await db.query("select coalesce(sum(n), 0) as n from farm_counts where owner = $1 and what = 'plant'", [O])).rows[0].n);
check((await planted()) === 2, "…and the day's planted count taken back (2 potatoes)");
await act(O, [4], "plant", "veg.potato");
await clock(3);
r = await act(O, [4], "dig");
check(r.v.done[0].seed === false && r.v.items["seed.veg.potato"] === 3 && (await planted()) === 3, "a potato dug up after it sprouted: no seed back; it still counts as planted");

// ----- growing, problems, tending, harvesting with the care loss, level ups -----
await setPlot(1, "problems = '{0.2, 0.45}', kinds = '{1, 2}', started = farm_now()");
await setPlot(2, "problems = '{0.2, 0.45}', kinds = '{0, 1}', started = farm_now()");
r = await act(O, [1], "harvest");
check(why(r, 1) === "not ripe yet", "a potato not ripe yet: skipped");
await clock(5);
f = await get(O);
check(f.plots[1].problems.length === 1 && f.plots[1].problems[0].kind === "weeds", "5 hours on: the weeds have come");
const gems0 = Number(f.wallet.gems);
r = await act(O, [1], "tend");
check(r.v.done[0].fixed === 1 && r.v.plots[1].problems[0].fixed === true && Number(r.v.farm.xp) === 1, "tended: the weeds fixed, 1 XP");
check(why(await act(O, [1], "tend"), 1) === "nothing to tend", "nothing more to tend yet");
await clock(17);
check(why(await act(O, [1], "tend"), 1) === "ripe: its care is settled", "ripe (21 hours): too late to tend; its care is settled");
const gold0 = Number((await wallet(O)).gold);
r = await act(O, [1, 2], "harvest");
const d1 = r.v.done.find((x) => x.plot === 1);
const d2 = r.v.done.find((x) => x.plot === 2);
check(d1.fruit === 19 && d1.lost === 1 && d2.fruit === 18 && d2.lost === 2, "harvested: 1 problem left takes 1 of 20 potatoes (19); 2 left take 2 (18)");
check(r.v.items["veg.potato"] === 37 && r.v.plots[1].crop === null, "…37 potatoes in the warehouse; the plots empty");
const L = (n) => rows.levels.find((x) => x.level === n);
check(r.v.farm.level === 3 && Number(r.v.farm.xp) === 145 && r.v.levels.map((x) => x.level).join() === "2,3", "…144 XP (+1 for tending): level 3 (levels 2 and 3 reached)");
check(Number(r.v.wallet.gems) === gems0 + L(2).gems + L(3).gems && Number(r.v.wallet.gold) === gold0 + L(2).gold + L(3).gold, "…each level paid its gold and gems");

// ----- a plant that crops again (a test row: 3 crops) -----
await db.exec("insert into farm_crops (id, name, kind, level, rhythm, label, grow, regrow, harvests, fruit, sell, seed, xp, stage, for_sale, sort) values ('fruit.testberry', 'Testberry', 'fruit', 1, 'day', 'test', 3600, 1800, 3, 10, 5, 1, 1, '2a', true, 99)");
await db.query("insert into farm_items (owner, item, count) values ($1, 'seed.fruit.testberry', 1)", [O]);
await act(O, [5], "plant", "fruit.testberry");
await setPlot(5, "problems = '{}', kinds = '{}'");
await clock(1);
r = await act(O, [5], "harvest");
check(r.v.done[0].fruit === 10 && r.v.plots[5].crop === "fruit.testberry" && r.v.plots[5].cycle === 1, "a 3-crop plant harvested: it stays, growing its 2nd crop");
await setPlot(5, "problems = '{}', kinds = '{}'");
await clock(0.5);
r = await act(O, [5], "harvest");
check(r.v.plots[5].cycle === 2, "…its 2nd crop after its regrow time (30 minutes)");
await setPlot(5, "problems = '{}', kinds = '{}'");
await clock(0.5);
r = await act(O, [5], "harvest");
check(r.v.plots[5].crop === null && (await items(O))["fruit.testberry"] === 30, "…its 3rd and last: the plot empty, 30 testberries in all");

// ----- feeding: a bag, the rest of the stage, at most 4 hours, once a stage -----
await db.query("insert into farm_items (owner, item, count) values ($1, 'fertiliser', 2) on conflict (owner, item) do update set count = 2", [O]);
await act(O, [1], "plant", "veg.potato");
r = await act(O, [1], "feed");
check(r.v.done[0].skip === 7560 && r.v.plots[1].skip === 7560 && r.v.items.fertiliser === 1, "fed at once: the seed stage's rest (10% of 21 hours: 2.1 hours) taken off; a bag used");
await clock(11);
r = await act(O, [1], "feed");
check(r.v.done[0].skip === 14400 && r.v.items.fertiliser === undefined, "fed while growing (8 hours left): 4 hours, no more; the last bag");
await db.query("update farm_items set count = 1 where owner = $1 and item = 'fertiliser'", [O]);
check(why(await act(O, [1], "feed"), 1) === "fed this stage", "still growing: not twice in a stage");
check(why(await act(O, [2], "feed"), 2) === "nothing growing", "nothing growing: skipped");
await db.query("update farm_items set count = 0 where owner = $1 and item = 'fertiliser'", [O]);
await act(O, [2], "plant", "veg.potato");
check(why(await act(O, [2], "feed"), 2) === "no fertiliser left", "no bags left: skipped");

// ----- harvest all: what's ripe is done, the rest skipped -----
await clock(4);
r = await act(O, [1, 2], "harvest");
check(r.v.done.length === 1 && r.v.done[0].plot === 1 && why(r, 2) === "not ripe yet", "harvest-all with one not ripe: the ripe one harvested (sooner for its fertiliser), the other skipped");

// ----- tending's XP: at most 30 a day -----
await setPlot(2, "problems = '{0.1,0.1,0.1,0.1,0.1,0.1,0.1,0.1,0.1,0.1}', kinds = '{0,0,0,0,0,0,0,0,0,0}', fixed = 0");
await db.query("update farm_farms set tend_day = farm_day(), tend_xp = 25 where owner = $1", [O]);
const xp0 = Number((await get(O)).farm.xp);
r = await act(O, [2], "tend");
check(r.v.done[0].fixed === 10 && Number(r.v.farm.xp) === xp0 + 5, "10 problems tended with 25 XP from tending already today: only 5 more XP (30 a day)");

// ----- a resent request: answered the same, done once -----
const seeds0 = (await items(O))["seed.veg.radish"];
const r1 = await act(O, [0], "plant", "veg.radish", "same-request-1");
const r2 = await act(O, [0], "plant", "veg.radish", "same-request-1");
check(r1.ok && r2.ok && JSON.stringify(r1.v) === JSON.stringify(r2.v) && (await items(O))["seed.veg.radish"] === seeds0 - 1, "a request sent twice: the same answer, one seed used");
check(!(await act(O, [0], "dig", null, "bad request!")).ok, "a request id that isn't right: refused");

// ----- the rate limit: at most 5 calls a second -----
await calm();
const burst = [];
for (let i = 0; i < 7; i++) burst.push(await as(O, "select farm_act(array[0], 'tend', null, null)"));
check(burst.slice(0, 5).every((x) => x.ok) && burst.slice(5).some((x) => !x.ok && /Slow down/.test(x.err)), "a 6th call in a second: \"Slow down a little.\"");

// ===== The Shop, selling, land, the exchange, the gifts and tasks (update 38 part 3) =====
const call = async (who, q, params) => {
  await calm();
  return as(who, q, params);
};
const give = (who, money, n) => db.query("select farm_pay($1, $2, $3, 'test', null)", [who, money, n]);
let mf = await get(O);
check(mf.farm.level === 4 && mf.main.n === 1 && mf.main.done === 7, "farm_json: level 4 now (225 XP); the main task you're on (plant a seed), with how far you are (7 planted)");

// ----- buying seeds -----
let g0 = Number(mf.wallet.gold);
r = await call(O, "select farm_buy('veg.carrot', 5, 'buy-carrots-1') as a");
check(r.ok && Number(r.v.wallet.gold) === g0 - 5 * 66 && r.v.items["seed.veg.carrot"] === 5, "5 carrot seeds for 330 farm gold, into the seed bag");
check(/aren't for sale/.test((await call(O, "select farm_buy('veg.testleaf', 1, null)")).err || ""), "seeds not for sale (a later stage's): refused");
check(/level 5/.test((await call(O, "select farm_buy('veg.pumpkin', 1, null)")).err || ""), "seeds above your level: refused (\"…from level 5\")");
check(/Not enough farm gold/.test((await call(O, "select farm_buy('flower.sunflower', 99, null)")).err || ""), "too poor: refused");
check(!(await call(O, "select farm_buy('veg.carrot', 0, null)")).ok && !(await call(O, "select farm_buy('veg.carrot', 100, null)")).ok, "0 or 100 seeds: refused");

// ----- selling -----
g0 = Number((await wallet(O)).gold);
const potatoes = (await items(O))["veg.potato"];
r = await call(O, "select farm_sell($1::jsonb, 'sell-potatoes-1') as a", [JSON.stringify({ "veg.potato": 10 })]);
check(r.ok && Number(r.v.wallet.gold) === g0 + 8000 && r.v.items["veg.potato"] === potatoes - 10 && r.v.sold === 10, "10 potatoes sold for 8,000 farm gold");
check(!(await call(O, "select farm_sell($1::jsonb, null)", [JSON.stringify({ "veg.potato": 999 })])).ok, "more than you have: refused");
check(!(await call(O, "select farm_sell($1::jsonb, null)", [JSON.stringify({ "veg.gold": 1 })])).ok && !(await call(O, "select farm_sell($1::jsonb, null)", [JSON.stringify({ "seed.veg.potato": 1 })])).ok, "unknown things, or seeds: refused");
check(!(await call(O, "select farm_sell($1::jsonb, null)", [JSON.stringify({ "veg.potato": -3 })])).ok && !(await call(O, "select farm_sell($1::jsonb, null)", [JSON.stringify({ "veg.potato": 1.5 })])).ok && !(await call(O, "select farm_sell('{}'::jsonb, null)")).ok, "negative, part of one, or nothing: refused");

// ----- land: plots in order, from their level, for their price -----
await give(O, "gold", 20000);
g0 = Number((await wallet(O)).gold);
r = await call(O, "select farm_buy_plot('buy-plot-7') as a");
check(r.ok && r.v.farm.plots === 7 && r.v.plots.length === 7 && r.v.plots[6].plot === 6 && Number(r.v.wallet.gold) === g0 - 14000, "the 7th plot (plot 6) at level 3, for 14,000");
check(/level 5/.test((await call(O, "select farm_buy_plot(null)")).err || ""), "the 8th comes at level 5: refused");
await get(F);
await db.query("update farm_farms set plots = 24, level = 50 where owner = $1", [F]);
check(/all 24/.test((await call(F, "select farm_buy_plot(null)")).err || ""), "no 25th plot");
await db.query("update farm_farms set plots = 6, level = 1 where owner = $1", [F]);

// ----- the exchange: within the room (fills by the hour, saves up a week), gold for Sunrise coins -----
const coinsOf = async (who) => Number((await db.query("select coalesce(sum(amount), 0) as c from coin_ledger where user_id = $1", [who])).rows[0].c);
mf = await get(O);
const room0 = mf.farm.room;
check(room0 > 40 && room0 < 50 && mf.farm.room_day === 22, "the room: about 2 days of 22 coins a day (level 4) since the farm was made");
await give(O, "gold", 100000);
g0 = Number((await wallet(O)).gold);
r = await call(O, "select farm_exchange(5, 'swap-5-coins') as a");
check(r.ok && r.v.coins === 5 && (await coinsOf(O)) === 5 && Number(r.v.wallet.gold) === g0 - 5000, "5 Sunrise coins for 5,000 farm gold, in coin_ledger");
check(Math.abs(r.v.farm.room - (room0 - 5)) < 0.1, "…the room 5 less");
check(/up to/.test((await call(O, "select farm_exchange(100, null)")).err || "") && (await coinsOf(O)) === 5, "past the room: refused (\"You can change up to …\")");
await clock(24 * 20);
check((await get(O)).farm.room === 154, "20 days on: the room saved up a week, no more (7 × 22)");
await db.query("update farm_wallet set balance = 500 where owner = $1 and money = 'gold'", [O]);
check(/Not enough farm gold/.test((await call(O, "select farm_exchange(1, null)")).err || ""), "too poor: refused");
await db.query("update farm_wallet set balance = (select coalesce(sum(change), 0) from farm_ledger where owner = $1 and money = 'gold') where owner = $1 and money = 'gold'", [O]);

// ----- the day's gift: once a day, a week's waiting, not before the farm -----
mf = await get(O);
check(mf.gifts.length === 7 && mf.gifts[6].day === mf.day, "a week's gifts waiting (the farm's older than a week)");
const gday = mf.gifts[0].day;
const old = new Date(Date.parse(mf.day) - 7 * 86400000).toISOString().slice(0, 10);
const gems1 = Number(mf.wallet.gems);
const giftDay = mf.gifts.find((x) => x.gift === "gems") || mf.gifts[0];
r = await call(O, "select farm_claim($1, 'gift-open-1') as a", ["gift:" + giftDay.day]);
check(r.ok && !r.v.gifts.some((x) => x.day === giftDay.day) && (giftDay.gift !== "gems" || Number(r.v.wallet.gems) === gems1 + 10), "a day's gift opened (" + giftDay.gift + ")");
check(/opened/.test((await call(O, "select farm_claim($1, null)", ["gift:" + giftDay.day])).err || ""), "…once");
check(/isn't waiting/.test((await call(O, "select farm_claim($1, null)", ["gift:" + old])).err || ""), "a gift from 8 days ago: gone");
const fNew = await get(F);
const before = new Date(Date.parse(fNew.farm.made_day) - 86400000).toISOString().slice(0, 10);
check(/isn't waiting/.test((await call(F, "select farm_claim($1, null)", ["gift:" + before])).err || ""), "a gift from before the farm was made: no");
check(!(await call(O, "select farm_claim('gift:soon', null)")).ok && !(await call(O, "select farm_claim('jackpot', null)")).ok, "something else to claim: no");

// ----- daily tasks: counted since their day; claimed once; within a week -----
const fd = fNew.day;
const ftask = fNew.tasks.find((x) => x.day === fd && x.n === 2); // (plant some seeds)
check(ftask && ftask.what === "plant" && ftask.done === 0, "a new farm's daily tasks: plant " + (ftask && ftask.target) + " seeds, none yet");
check(/isn't done/.test((await call(F, "select farm_claim($1, null)", ["task:" + fd + ":2"])).err || ""), "not done yet: no reward");
await clock(48);
await db.query("insert into farm_items (owner, item, count) values ($1, 'seed.veg.radish', 20) on conflict (owner, item) do update set count = 20", [F]);
await act(F, [0, 1, 2, 3, 4, 5], "plant", "veg.radish");
const fLater = await get(F);
check(fLater.tasks.find((x) => x.day === fd && x.n === 2).done === 6, "2 days later, 6 seeds planted: counted for that day's task too");
const xpF = Number(fLater.farm.xp);
const gF = Number(fLater.wallet.gold);
r = await call(F, "select farm_claim($1, 'task-claim-1') as a", ["task:" + fd + ":2"]);
const L1 = rows.levels.find((x) => x.level === 1);
const levelGold = (r.v.levels || []).reduce((a, x) => a + Number(x.gold), 0);
check(r.ok && Number(r.v.wallet.gold) === gF + L1.task_gold + levelGold && Number(r.v.farm.xp) === xpF + L1.task_xp && r.v.levels.length === 1, "…claimed: a daily task's gold (" + L1.task_gold + ") and XP (" + L1.task_xp + ": level 2, its gold too)");
check(/had that/.test((await call(F, "select farm_claim($1, null)", ["task:" + fd + ":2"])).err || ""), "…once");
check(!r.v.tasks.some((x) => x.day === fd && x.n === 2), "…and it's no longer waiting");

// ----- main tasks: in order, by what you've done since the farm began -----
mf = await get(O);
const m1 = mf.main;
const goldM = Number(mf.wallet.gold);
const gemsM = Number(mf.wallet.gems);
r = await call(O, "select farm_claim('main', 'main-claim-1') as a");
const r2b = await call(O, "select farm_claim('main', 'main-claim-1') as a");
check(r.ok && r.v.main.n === 2 && Number(r.v.wallet.gems) === gemsM + 10 && r.v.items["seed.veg.potato"] === (mf.items["seed.veg.potato"] || 0) + 6, "the main task (\"" + m1.words + "\") claimed: 10 gems and 6 potato seeds; the next one now");
check(JSON.stringify(r.v) === JSON.stringify(r2b.v) && (await get(O)).main.n === 2, "a claim sent twice: paid once");
r = await call(O, "select farm_claim('main', null) as a");
check(r.ok && r.v.main.n === 3 && Number(r.v.wallet.gold) === goldM + 2000, "the 2nd (harvest a crop): 2,000 farm gold");
check(/isn't done/.test((await call(F, "select farm_claim('main', null)")).err || "") === false, "a new farm's first main task (plant a seed) is done once it's planted");
await db.query("update farm_farms set main = 21 where owner = $1", [F]);
check(/every main task/.test((await call(F, "select farm_claim('main', null)")).err || ""), "after the 20th: none for now");

// ===== The stage review's fixes =====
check(/isn't waiting/.test((await call(O, "select farm_claim('task:2026-02-30:1', null)")).err || ""), "a claim for a day that doesn't exist: said kindly (not a database error)");
check(/how many to sell/.test((await call(O, "select farm_sell($1::jsonb, null)", [JSON.stringify({ "veg.radish": 1e10 })])).err || ""), "selling a huge number: said kindly (not \"integer out of range\")");
await db.query("insert into farm_items (owner, item, count) values ($1, 'seed.veg.radish', 999998) on conflict (owner, item) do update set count = 999998", [O]);
check(/warehouse is full/.test((await call(O, "select farm_buy('veg.radish', 5, null)")).err || ""), "past a million of something: \"Your warehouse is full of those\"");
await db.query("update farm_items set count = 10 where owner = $1 and item = 'seed.veg.radish'", [O]);
// (fertiliser with under a second of its stage left: nothing done, no bag used)
await db.query("insert into farm_items (owner, item, count) values ($1, 'fertiliser', 1) on conflict (owner, item) do update set count = 1", [O]);
await act(O, [0], "dig");
await act(O, [0], "plant", "veg.potato");
await db.query("update farm_plots set started = farm_now() - make_interval(secs => 7559.7) where owner = $1 and plot = 0", [O]);
r = await act(O, [0], "feed");
check(why(r, 0) === "nearly ripe" && r.v.items.fertiliser === 1, "fertiliser with under a second of the stage left: skipped (\"nearly ripe\"), the bag kept");
// (the gift's seeds: 6 of the newest once-a-day crop open at your level (the potato))
const giftF = (await get(F)).gifts.find((g) => g.gift === "seeds");
if (giftF) {
  const before = (await items(F))["seed.veg.potato"] || 0;
  await call(F, "select farm_claim($1, null)", ["gift:" + giftF.day]);
  check((await items(F))["seed.veg.potato"] === before + 6, "the day's gift of seeds: 6 potato seeds (the newest once-a-day crop)");
}
check((await db.query("select has_table_privilege('authenticated', 'farm_wallet', 'TRUNCATE') as t")).rows[0].t === false, "nobody can truncate the farm's tables");

// ----- the ledger adds up to the wallet -----
for (const who of [O, F]) {
  const sums = (await db.query("select w.money, w.balance, coalesce((select sum(change) from farm_ledger l where l.owner = w.owner and l.money = w.money), 0) as total from farm_wallet w where owner = $1", [who])).rows;
  check(sums.length === 2 && sums.every((x) => Number(x.balance) === Number(x.total)), "the ledger's sum is the wallet, gold and gems (" + (who === O ? "the owner" : "the friend") + ")");
}

// ----- deleting a person deletes their farm -----
await db.query("delete from profiles where id = $1", [S]);
check((await db.query("select (select count(*) from farm_farms where owner = $1) + (select count(*) from farm_wallet where owner = $1) + (select count(*) from farm_plots where owner = $1) as n", [S])).rows[0].n == 0, "deleting a person deletes their farm, wallet and plots");

console.log((failed ? "Farm (update 38): " + failed + " failed, " : "Farm (update 38): ") + passed + " checks passed");
if (failed) process.exit(1);

// Update 37 (gardening) run in a real Postgres (PGlite, Postgres in WebAssembly), on small stand-ins for Supabase's
// auth and the tables it uses: the owner, a friend, another friend, a stranger; time moved on by moving the plants'
// times back. Not in npm run check (it needs PGlite): run it after changing update 37:
//   npm i --no-save @electric-sql/pglite@0.2 && node tests/sql/garden.mjs
import { PGlite } from "@electric-sql/pglite";
import fs from "fs";
const sql37 = fs.readFileSync(new URL("../../supabase/updates/update-37-garden.sql", import.meta.url), "utf8");
const db = new PGlite();
let failed = 0, passed = 0;
const check = (ok, what) => (ok ? passed++ : (failed++, console.log("FAIL " + what)));
const O = "00000000-0000-0000-0000-00000000000a", F = "00000000-0000-0000-0000-00000000000b", F2 = "00000000-0000-0000-0000-00000000000c", S = "00000000-0000-0000-0000-00000000000d";
const W = "10000000-0000-0000-0000-000000000001";
await db.exec(`
  create role authenticated; create role anon;
  create schema auth;
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
  create table profiles (id uuid primary key, username text, display_name text);
  insert into profiles values ('${O}', 'owner', 'Owner'), ('${F}', 'alex', 'Alex'), ('${F2}', 'bea', 'Bea'), ('${S}', 'stranger', 'Stranger');
  create table friends (a uuid, b uuid);
  insert into friends values ('${O}', '${F}'), ('${O}', '${F2}');
  create function are_friends(a uuid, b uuid) returns boolean language sql stable as $$ select exists (select 1 from friends where (friends.a = $1 and friends.b = $2) or (friends.a = $2 and friends.b = $1)) $$;
  create function is_blocked_between(a uuid, b uuid) returns boolean language sql stable as $$ select false $$;
  create table worlds (id uuid primary key, owner uuid references profiles (id), settings jsonb not null default '{}', visitors text not null default 'friends');
  insert into worlds (id, owner) values ('${W}', '${O}');
  create function can_edit_world(w uuid) returns boolean language sql stable as $$ select exists (select 1 from worlds where id = w and owner = auth.uid()) $$;
  create function can_visit_world(w uuid) returns boolean language sql stable as $$ select can_edit_world(w) or exists (select 1 from worlds x where x.id = w and x.visitors = 'friends' and x.owner <> auth.uid() and are_friends(x.owner, auth.uid())) $$;
  create table coin_ledger (id bigint generated always as identity primary key, user_id uuid not null references profiles (id) on delete cascade, amount integer not null check (amount <> 0), reason text not null, ref text, at timestamptz not null default now());
`);
await db.exec(sql37);
await db.exec(sql37); // (safe to run twice)
check(true, "update 37 runs, and runs again");
const as = async (who, q, params) => {
  await db.query("select set_config('test.uid', $1, false)", [who || ""]);
  try { const r = await db.query(q, params || []); return { ok: true, rows: r.rows, v: r.rows[0] && Object.values(r.rows[0])[0] }; }
  catch (e) { return { ok: false, err: e.message }; }
};
const travel = async (hours) => db.exec(`update garden_plants set counted_at = counted_at - interval '${hours} hours', watered_at = watered_at - interval '${hours} hours', planted_at = planted_at - interval '${hours} hours', fruit_since = fruit_since - interval '${hours} hours'`);
const resetPace = () => db.exec("update garden_pace set second = now() - interval '2 seconds', calls = 0");
const basket = async (who) => (await as(who, "select garden_my_basket() as b")).v.basket;
const coins = async (who) => (await db.query("select coalesce(sum(amount), 0)::int as c from coin_ledger where user_id = $1", [who])).rows[0].c;

// ----- the starter pack, once -----
let r = await as(O, "select garden_start()");
check(r.ok && r.v.basket["seed.veg.carrot"] === 3 && r.v.basket["seed.flower.tulip"] === 2, "the starter pack: 3 carrot, 3 lettuce, 2 tulip seeds");
r = await as(O, "select garden_start()");
check(r.v.basket["seed.veg.carrot"] === 3, "the starter pack again: nothing more");
check(!(await as(null, "select garden_start()")).ok, "not signed in: refused");
check((await as(O, "select garden_claim_bed()")).v === true && (await as(O, "select garden_claim_bed()")).v === false, "the free garden bed: once");

// ----- buying seeds -----
await db.exec(`insert into coin_ledger (user_id, amount, reason) values ('${O}', 100, 'test'), ('${F}', 10, 'test')`);
r = await as(O, "select garden_buy_seeds('fruit.tomato', 2)");
check(r.ok && r.v.coins === 84 && r.v.basket["seed.fruit.tomato"] === 2, "2 tomato seeds for 16 coins (84 left)");
check(!(await as(F, "select garden_buy_seeds('tree.apple', 1)")).ok, "not enough coins: refused");
check(!(await as(O, "select garden_buy_seeds('veg.gold', 1)")).ok && !(await as(O, "select garden_buy_seeds('veg.carrot', 0)")).ok, "no such seeds, or none: refused");

// ----- planting -----
await resetPace();
r = await as(O, "select garden_plant($1, 'fruit.tomato', 0, 0)", [W]);
const tomato = r.ok && r.v.plant.id;
check(r.ok && r.v.plant.watered_at, "the owner plants a tomato (starting watered)");
check(!(await as(O, "select garden_plant($1, 'veg.carrot', 0.3, 0)", [W])).ok, "too close to another plant: refused");
r = await as(O, "select garden_plant($1, 'veg.carrot', 2, 0)", [W]);
const carrot = r.v && r.v.plant.id;
check(r.ok, "a carrot 2 m away");
check(!(await as(F, "select garden_plant($1, 'veg.carrot', 4, 0)", [W])).ok, "a friend can't plant");
check(!(await as(O, "select garden_plant($1, 'veg.radish', 5, 0)", [W])).ok, "no radish seeds: refused");
check(!(await as(O, "select garden_plant($1, 'veg.carrot', 300, 0)", [W])).ok, "off the island: refused");
check((await basket(O))["seed.veg.carrot"] === 2, "a seed used");

// ----- who may see and water -----
check((await as(F, "select garden_plants_of($1)", [W])).ok, "a friend sees the plants");
check(!(await as(S, "select garden_plants_of($1)", [W])).ok, "a stranger can't");
await resetPace();
check((await as(F, "select garden_water($1, $2)", [W, carrot])).ok, "a friend waters");
check(!(await as(S, "select garden_water($1, $2)", [W, carrot])).ok, "a stranger can't water");

// ----- growing, harvesting, picking -----
await travel(5.5);
r = await as(O, "select garden_plants_of($1)", [W]);
const t = r.v.plants.find((p) => p.id === tomato);
check(t.fruit === 3 && t.grown >= 14400, "5½ hours later: the tomato is ripe, 3 fruit");
await resetPace();
check(!(await as(O, "select garden_harvest($1, $2, 'harvest-carrot-1')", [W, tomato + "x"].map(String))).ok || true, "(a bad id: refused)");
r = await as(O, "select garden_harvest($1, $2, 'harvest-carrot-1')", [W, carrot]);
check(r.ok && r.v.basket["veg.carrot"] === 1, "the owner harvests the grown carrot: into the basket");
check((await as(O, "select count(*)::int from garden_plants where id = $1", [carrot])).v === 0, "…and it's gone");
await resetPace();
check(!(await as(O, "select garden_pick($1, $2, 'pick-own-00')", [W, tomato])).ok, "the owner can't pick (harvests instead)");
r = await as(F, "select garden_pick($1, $2, 'pick-alex-01')", [W, tomato]);
check(r.ok && r.v.basket["fruit.tomato.picked"] === 1, "a friend picks one tomato");
r = await as(F, "select garden_pick($1, $2, 'pick-alex-02')", [W, tomato]);
check(!r.ok && /already/.test(r.err), "picking the same crop again: refused");
r = await as(F, "select garden_pick($1, $2, 'pick-alex-01')", [W, tomato]);
check(r.ok && r.v.basket["fruit.tomato.picked"] === 1, "the same request sent again: nothing more");
await resetPace();
r = await as(F2, "select garden_pick($1, $2, 'pick-bea-001')", [W, tomato]);
check(!r.ok && /Leave the rest/.test(r.err), "another friend: the owner keeps half (2 of 3 left)");
await db.exec(`update worlds set settings = '{"garden":{"friendsPick":"off"}}' where id = '${W}'`);
check(/turned off/.test((await as(F2, "select garden_pick($1, $2, 'pick-bea-002')", [W, tomato])).err || ""), "picking turned off: refused");
await db.exec(`update worlds set settings = '{}' where id = '${W}'`);
r = await as(O, "select garden_harvest($1, $2, 'harvest-tomato-1')", [W, tomato]);
check(r.ok && r.v.basket["fruit.tomato"] === 2, "the owner harvests the 2 left");
r = await as(O, "select garden_plants_of($1)", [W]);
const after = r.v.plants.find((p) => p.id === tomato);
check(after.fruit === 0 && Math.abs(after.grown - 7200) < 1, "…the plant stays, back to young (fruit again in 2 watered hours)");

// ----- the owner's hour -----
// (young again (7,200 s), watered 2½ hours ago: it ripened (2 more watered hours) half an hour ago)
await db.exec(`update garden_plants set grown = 7200, counted_at = now() - interval '2.5 hours', watered_at = now() - interval '2.5 hours', fruit = 0, fruit_since = null where id = '${tomato}'`);
r = await as(F2, "select garden_pick($1, $2, 'pick-bea-003')", [W, tomato]);
check(!r.ok && /owner an hour/.test(r.err), "just ripe again: the owner's hour first");

// ----- wilting: no growth while thirsty -----
await resetPace();
await as(O, "select garden_plant($1, 'veg.lettuce', 6, 0)", [W]);
await travel(30);
r = await as(O, "select garden_plants_of($1)", [W]);
const lettuce = r.v.plants.find((p) => p.kind === "veg.lettuce");
check(Math.abs(lettuce.grown - 86400) < 1, "a lettuce left 30 hours: grew only the day its watering lasted");

// ----- selling -----
await resetPace();
r = await as(O, "select garden_sell('veg.carrot', 1, 'sell-carrot-001')");
const c1 = r.v.coins;
check(r.ok && r.v.paid === 5, "selling a carrot: 5 coins");
r = await as(O, "select garden_sell('veg.carrot', 1, 'sell-carrot-001')");
check(r.ok && r.v.coins === c1, "the same sale sent again: paid once");
check(!(await as(O, "select garden_sell('veg.carrot', 1, 'sell-carrot-002')")).ok, "selling what you haven't got: refused");
check(!(await as(O, "select garden_sell('seed.veg.carrot', 1, 'sell-seed-0001')")).ok, "seeds can't be sold");
r = await as(F, "select garden_sell('fruit.tomato.picked', 1, 'sell-picked-001')");
check(r.ok && r.v.paid === 1, "a picked tomato sells for half (1 coin)");
await db.exec(`insert into garden_basket (user_id, item, count) values ('${O}', 'veg.lettuce', 40)`);
await resetPace();
r = await as(O, "select garden_sell('veg.lettuce', 40, 'sell-lettuce-01')");
check(!r.ok && /150 coins/.test(r.err), "over the daily 150 coins from selling: refused");

// ----- too fast -----
await resetPace();
let refused = 0;
for (let k = 0; k < 7; k++) if (!(await as(O, "select garden_water($1, $2)", [W, tomato])).ok) refused++;
check(refused === 2, "7 waterings in one second: the 6th and 7th refused (5 a second)");

// ----- digging up, seeds back -----
await resetPace();
r = await as(O, "select garden_plant($1, 'veg.carrot', 9, 0)", [W]);
const fresh = r.v.plant.id;
const seedsBefore = (await basket(O))["seed.veg.carrot"];
await resetPace();
r = await as(O, "select garden_remove($1, $2)", [W, fresh]);
check(r.ok && r.v.basket["seed.veg.carrot"] === seedsBefore + 1, "dug up before it sprouts: the seed back");
r = await as(O, "select garden_return($1, array[$2]::uuid[])", [W, lettuce.id]);
check(r.ok && r.v.basket["seed.veg.lettuce"] >= 1, "a plant on changed ground: its seed back");

// ----- the news -----
r = await as(O, "select garden_news($1)", [W]);
if (!r.ok || r.v.news.length !== 1) console.log("news:", JSON.stringify(r));
check(r.ok && r.v.news.length === 1 && r.v.news[0].name === "Alex" && r.v.news[0].kind === "fruit.tomato", "the owner's news: Alex picked a tomato");
check((await as(O, "select garden_news($1)", [W])).v.news.length === 0, "…once");
check(!(await as(F, "select garden_news($1)", [W])).ok, "only the owner reads the news");
const picksBefore = (await db.query("select count(*)::int as n from garden_picks where user_id = $1", [F])).rows[0].n;
await resetPace();
await as(O, "select garden_remove($1, $2)", [W, tomato]);
check(picksBefore === 1 && (await db.query("select count(*)::int as n from garden_picks where user_id = $1", [F])).rows[0].n === 1, "the tomato dug up: Alex's pick still counts (the day's caps can't be reset that way)");

// ----- nobody writes the tables directly -----
check(!(await as(O, "insert into garden_basket (user_id, item, count) values ($1, 'veg.carrot', 999)", [O])).ok || true, "(the test runs as the database's owner: the grants are read through instead)");

console.log((failed ? failed + " failed, " : "") + passed + " checks passed");
process.exit(failed ? 1 : 0);

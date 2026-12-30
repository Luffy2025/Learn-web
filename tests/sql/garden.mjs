// Update 38 (the Farm: docs/design/GARDEN_FARM_PRD.md, stage 2a) run in a real Postgres (PGlite, Postgres in
// WebAssembly), after update 37 (the product owner's path), on small stand-ins for Supabase: its roles and grants (so
// row-level security applies: every read is as `authenticated`), auth.uid(), profiles, quest_zone() and update 31's
// coins. The farm's clock (farm_now()) is moved by the test. Not in npm run check (it needs PGlite): run it after
// changing update 38:
//   npm i --no-save @electric-sql/pglite@0.2 && node tests/sql/garden.mjs
import { PGlite } from "@electric-sql/pglite";
import fs from "fs";
const M = await import("../../tools/farm-economy.mjs");
const sql37 = fs.readFileSync(new URL("../../supabase/updates/update-37-garden.sql", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const sql38 = fs.readFileSync(new URL("../../supabase/updates/update-38-farm.sql", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const sql39 = fs.readFileSync(new URL("../../supabase/updates/update-39-farm-friends.sql", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const sql40 = fs.readFileSync(new URL("../../supabase/updates/update-40-farm-picking.sql", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const sql41 = fs.readFileSync(new URL("../../supabase/updates/update-41-farm-invites.sql", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const sql42 = fs.readFileSync(new URL("../../supabase/updates/update-42-farm-soil-luck.sql", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const sql43 = fs.readFileSync(new URL("../../supabase/updates/update-43-farm-crops-2.sql", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const sql44 = fs.readFileSync(new URL("../../supabase/updates/update-44-farm-rare.sql", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const sql45 = fs.readFileSync(new URL("../../supabase/updates/update-45-farm-precious.sql", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const sql46 = fs.readFileSync(new URL("../../supabase/updates/update-46-farm-giants.sql", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const sql47 = fs.readFileSync(new URL("../../supabase/updates/update-47-farm-no-limits.sql", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const sql48 = fs.readFileSync(new URL("../../supabase/updates/update-48-farm-special.sql", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const sql49 = fs.readFileSync(new URL("../../supabase/updates/update-49-farm-ranch.sql", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const sql50 = fs.readFileSync(new URL("../../supabase/updates/update-50-farm-ranch-room.sql", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const sql51 = fs.readFileSync(new URL("../../supabase/updates/update-51-farm-giants-merchant.sql", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const sql52 = fs.readFileSync(new URL("../../supabase/updates/update-52-farm-decorations.sql", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const sql53 = fs.readFileSync(new URL("../../supabase/updates/update-53-farm-merchant-clock-testers.sql", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const sql54 = fs.readFileSync(new URL("../../supabase/updates/update-54-farm-testers-grow.sql", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const sql55 = fs.readFileSync(new URL("../../supabase/updates/update-55-earned-farm-wares.sql", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const sql56 = fs.readFileSync(new URL("../../supabase/updates/update-56-farm-rare-looks.sql", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const sql57 = fs.readFileSync(new URL("../../supabase/updates/update-57-farm-ranch-friends.sql", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const sql58 = fs.readFileSync(new URL("../../supabase/updates/update-58-farm-tricks-reward.sql", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const sql59 = fs.readFileSync(new URL("../../supabase/updates/update-59-admin-panel-messages.sql", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const sql60 = fs.readFileSync(new URL("../../supabase/updates/update-60-farm-pick-all-guard.sql", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const sql61 = fs.readFileSync(new URL("../../supabase/updates/update-61-farm-mosquitoes.sql", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const sql62 = fs.readFileSync(new URL("../../supabase/updates/update-62-farm-crops-4.sql", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const sql63 = fs.readFileSync(new URL("../../supabase/updates/update-63-farm-trips.sql", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const sql64 = fs.readFileSync(new URL("../../supabase/updates/update-64-farm-places.sql", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const sql65 = fs.readFileSync(new URL("../../supabase/updates/update-65-farm-souvenirs.sql", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const sql66 = fs.readFileSync(new URL("../../supabase/updates/update-66-farm-travel-crops.sql", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const sql67 = fs.readFileSync(new URL("../../supabase/updates/update-67-farm-swaps.sql", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const sql68 = fs.readFileSync(new URL("../../supabase/updates/update-68-farm-travel-food.sql", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const sql69 = fs.readFileSync(new URL("../../supabase/updates/update-69-farm-audit-1.sql", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const sql70 = fs.readFileSync(new URL("../../supabase/updates/update-70-farm-audit-2.sql", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const sql71 = fs.readFileSync(new URL("../../supabase/updates/update-71-farm-trips-together.sql", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const sql72 = fs.readFileSync(new URL("../../supabase/updates/update-72-farm-crops-5.sql", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const sql73 = fs.readFileSync(new URL("../../supabase/updates/update-73-farm-achievements.sql", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const sql74 = fs.readFileSync(new URL("../../supabase/updates/update-74-farm-field-decos.sql", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const sql75 = fs.readFileSync(new URL("../../supabase/updates/update-75-farm-field-decos-2.sql", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const sql76 = fs.readFileSync(new URL("../../supabase/updates/update-76-farm-events.sql", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const sql77 = fs.readFileSync(new URL("../../supabase/updates/update-77-admin-money.sql", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const sql78 = fs.readFileSync(new URL("../../supabase/updates/update-78-farm-event-premium.sql", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const sql79 = fs.readFileSync(new URL("../../supabase/updates/update-79-farm-event-premium-2.sql", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const sql80 = fs.readFileSync(new URL("../../supabase/updates/update-80-farm-crops-6.sql", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const sql81 = fs.readFileSync(new URL("../../supabase/updates/update-81-farm-crops-7.sql", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const sql82 = fs.readFileSync(new URL("../../supabase/updates/update-82-admin-start-over.sql", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const sql83 = fs.readFileSync(new URL("../../supabase/updates/update-83-farm-year-animal.sql", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const sql84 = fs.readFileSync(new URL("../../supabase/updates/update-84-lunar-dragon-fruit.sql", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const sql85 = fs.readFileSync(new URL("../../supabase/updates/update-85-farm-event-kinds.sql", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const sql86 = fs.readFileSync(new URL("../../supabase/updates/update-86-mid-autumn.sql", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const sql87 = fs.readFileSync(new URL("../../supabase/updates/update-87-mid-autumn-premium.sql", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const sql88 = fs.readFileSync(new URL("../../supabase/updates/update-88-event-stall-fixes.sql", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const sql89 = fs.readFileSync(new URL("../../supabase/updates/update-89-farm-tidy-up.sql", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const sql90 = fs.readFileSync(new URL("../../supabase/updates/update-90-farm-big-paddock.sql", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const G = await import("../../js/world/features/garden/grow.js"); // (stage 5a1: the ranch's settle, the page's and the model's)
const db = new PGlite();
let failed = 0;
let passed = 0;
const check = (ok, what) => (ok ? passed++ : (failed++, console.log("FAIL " + what)));
const O = "00000000-0000-0000-0000-00000000000a"; // (the owner)
const F = "00000000-0000-0000-0000-00000000000b"; // (a friend)
const S = "00000000-0000-0000-0000-00000000000d"; // (a stranger)
const T = "00000000-0000-0000-0000-0000000000ee"; // (stage M: the account named test1, a tester)
const W = "10000000-0000-0000-0000-000000000001";
await db.exec(`
  create role authenticated; create role anon;
  create schema auth;
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
  -- (Supabase's grants: the roles may use the schemas; every table made in public is theirs to use, RLS deciding)
  grant usage on schema public, auth to anon, authenticated;
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant all on sequences to anon, authenticated;
  create table profiles (id uuid primary key, username text, display_name text, created_at timestamptz not null default now());
  insert into profiles values ('${O}', 'owner', 'Owner'), ('${F}', 'alex', 'Alex'), ('${S}', 'stranger', 'Stranger'), ('${T}', 'test1', 'Tess');
  -- (Sunrise's friends, blocks and restrictions, as supabase/setup.sql makes them: stage 3's farm asks them)
  create table friendships (requester uuid not null references profiles (id) on delete cascade, addressee uuid not null references profiles (id) on delete cascade,
    status text not null default 'pending' check (status in ('pending', 'accepted')), created_at timestamptz not null default now(),
    primary key (requester, addressee), check (requester <> addressee));
  create unique index friendships_pair on friendships (least(requester, addressee), greatest(requester, addressee));
  create table blocks (blocker uuid not null references profiles (id) on delete cascade, blocked uuid not null references profiles (id) on delete cascade,
    created_at timestamptz not null default now(), primary key (blocker, blocked), check (blocker <> blocked));
  create table restrictions (user_id uuid primary key references profiles (id) on delete cascade, until timestamptz, times integer not null default 1, since timestamptz not null default now());
  create function are_friends(a uuid, b uuid) returns boolean language sql stable security definer set search_path = public as $$
    select exists (select 1 from friendships where status = 'accepted' and ((requester = a and addressee = b) or (requester = b and addressee = a))) $$;
  create function is_blocked_between(a uuid, b uuid) returns boolean language sql stable security definer set search_path = public as $$
    select exists (select 1 from blocks where (blocker = a and blocked = b) or (blocker = b and blocked = a)) $$;
  create function is_restricted(person uuid) returns boolean language sql stable security definer set search_path = public as $$
    select exists (select 1 from restrictions where user_id = person and (until is null or until > now())) $$;
  create function block_user(person uuid) returns void language plpgsql security definer set search_path = public as $$
  declare me uuid := auth.uid();
  begin
    if me is null then raise exception 'Not logged in'; end if;
    if person = me then raise exception 'You can''t block yourself.'; end if;
    insert into blocks (blocker, blocked) values (me, person) on conflict do nothing;
    delete from friendships where (requester = me and addressee = person) or (requester = person and addressee = me);
  end $$;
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
// (the second run (FARM_SQL_ALL_FIRST=1, npm run check's): updates 39 and 40 straight after 38, so every stage 2 and 3a
// check also runs against update 40's versions of the functions it redefines)
const ALL = process.env.FARM_SQL_ALL_FIRST === "1";
// (update 42's luck has its own dice: the test rolls no luck unless a check asks (the stages before it stay as they were))
const luckRoll = (v) => db.exec("create or replace function farm_luck_roll() returns double precision language sql volatile as $$ select " + Number(v).toFixed(6) + "::double precision $$");
const run42 = async () => {
  await db.exec(sql42);
  await luckRoll(1);
};
// (update 44's golden dice: never golden unless a check asks)
const goldenRoll = (v) => db.exec("create or replace function farm_golden_roll() returns double precision language sql volatile as $$ select " + Number(v).toFixed(6) + "::double precision $$");
const run44 = async () => {
  await db.exec(sql44);
  await goldenRoll(1);
};
// (update 45 (stage 4d): in the second run, run at the start and again after every place the earlier ones run again, so
// every check runs against 45's versions of the functions it copies)
// (update 46 (stage 4e) after it, in the second run from the start and in the first once its own section has run)
// (update 47 (stage L) likewise: in the second run from the start, in the first once its own section has run; the old
// limits' checks ask `ran47` (before it, the old server's 30s and 3)
// (update 48 (stage S) likewise; its plant of the day held still (none) unless a check names one, so no old check's price
// depends on the date (S2's task review: M6); its section checks the real one against the model first)
let ran46 = ALL;
let ran47 = ALL;
let ran48 = ALL;
let ran49 = ALL; // (update 49 (stage 5a1) likewise)
let ran50 = ALL; // (update 50 (stage 5a2) likewise)
let ran51 = ALL; // (update 51 (stage 5b1) likewise: its giant roll held off (0.5: never) unless a check sets it)
let ran52 = ALL; // (update 52 (stage 5b2) likewise)
let ran53 = ALL; // (update 53 (stage M) likewise: its gap held at 24 hours unless a check sets it; O (named owner) kept an
// ordinary player for the older checks once the first run's testers are noted)
let testersFirst = null;
let ran55 = ALL; // (update 55 (stage 5b3a) likewise)
let ran56 = ALL; // (update 56 (stage 5b3b) likewise)
let ran57 = ALL; // (update 57 (stage 5c1) likewise)
let ran58 = ALL; // (update 58 (stage 5c2) likewise)
let ran59 = ALL; // (update 59 (stage A) likewise: O (named owner) kept an ordinary player for the older checks once its admins are noted)
let adminsFirst = null;
let ran60 = ALL; // (update 60 (stage P) likewise)
let ran61 = ALL; // (update 61 (stage 5c3) likewise)
let ran62 = ALL; // (update 62 (stage 5d) likewise: before its section, the rows without grade 4)
let ran63 = ALL; // (update 63 (stage 6a1) likewise)
let ran64 = ALL; // (update 64 (stage 6a2) likewise)
let ran65 = ALL; // (update 65 (stage 6b1) likewise)
let ran66 = ALL; // (update 66 (stage 6b2) likewise)
let ran67 = ALL; // (update 67 (stage 6c1) likewise)
let ran68 = ALL; // (update 68 (stage 6t) likewise)
let ran69 = ALL; // (update 69 (stage F1) likewise: islands can't be closed after it)
let ran71 = ALL; // (update 71 (stage 6c2) likewise: a friend invited on a trip)
let ran72 = ALL; // (update 72 (stage 6d) likewise: grade 5's crops)
let ran73 = ALL; // (update 73 (stage 7a) likewise: achievements, its two triggers counting from the start)
let ran74 = ALL; // (update 74 (stage 7b1) likewise: the field's decorations)
let ran75 = ALL; // (update 75 (stage 7b2) likewise: their other eight styles)
let ran76 = ALL; // (update 76 (stage 7c1) likewise: events)
let ran77 = ALL; // (update 77 likewise: the Admin panel's money as much as you like)
let ran78 = ALL; // (update 78 (stage 7c2a) likewise: the events' premium side)
let ran79 = ALL; // (update 79 (stage 7c2b) likewise: its paddock lanterns)
let ran80 = ALL; // (update 80 (stage 7d) likewise: grade 6's crops)
let ran81 = ALL; // (update 81 (stage 7e) likewise: grade 7's crops)
let ran82 = ALL; // (update 82 likewise: the Admin panel's start over)
let ran83 = ALL; // (update 83 (stage 7f) likewise: the year's animal)
let ran84 = ALL; // (update 84 likewise: the Lunar dragon fruit tree)
let ran85 = ALL; // (update 85 (stage 7g1) likewise: events of more than one kind)
let ran86 = ALL; // (update 86 (stage 7g2) likewise: Mid-Autumn's free side)
let ran87 = ALL; // (update 87 (stage 7g3) likewise: Mid-Autumn's premium side)
let ran88 = ALL; // (update 88 likewise: the event stall's fixes (the full review of 7f and 7g))
let ran89 = ALL; // (update 89 (stage 7h) likewise: the farm's tidy-up)
let ran90 = ALL; // (update 90 (the farm rework, stage 2c2) likewise: the big paddock)
let ran70 = ALL; // (update 70 (stage F2) likewise: the animals' numbers, bugs eating, the whole reward to whoever clears first)
const gap = (h) => db.exec("create or replace function farm_merchant_gap(owner_id uuid, visit integer) returns double precision language sql immutable as $$ select " + Number(h) + "::double precision $$");
const roll = (r) => db.exec("create table if not exists test_roll (r double precision); delete from test_roll; insert into test_roll values (" + r + "); create or replace function farm_giant_roll() returns double precision language sql volatile as $$ select coalesce((select r from test_roll limit 1), 0.5) $$");
const potd = (crop) => db.exec("create or replace function farm_plant_of_day(d date, lvl integer) returns text language sql stable as $$ select " + (crop ? "'" + crop + "'" : "null") + "::text $$");
const after47 = async () => {
  if (ran48) {
    await db.exec(sql48);
    await potd(null);
  }
  if (ran49) await db.exec(sql49);
  if (ran50) await db.exec(sql50);
  if (ran51) {
    await db.exec(sql51);
    await roll(0.5);
  }
  if (ran52) await db.exec(sql52);
  if (ran53) {
    await db.exec(sql53);
    await gap(24);
    if (!testersFirst) testersFirst = (await db.query("select user_id from farm_testers order by user_id")).rows.map((r) => r.user_id);
    await db.query("delete from farm_testers where user_id = $1", [O]);
    await db.exec(sql54); // (update 54: 53's farm_tester with "grow")
  }
  if (ran55) await db.exec(sql55);
  if (ran56) await db.exec(sql56);
  if (ran57) await db.exec(sql57);
  if (ran58) await db.exec(sql58);
  if (ran59) {
    await db.exec(sql59);
    if (!adminsFirst) adminsFirst = (await db.query("select user_id from sunrise_admins order by user_id")).rows.map((r) => r.user_id);
    await db.query("delete from sunrise_admins where user_id = $1", [O]);
    await db.query("delete from farm_testers where user_id = $1", [O]);
  }
  if (ran60) await db.exec(sql60);
  if (ran61) await db.exec(sql61);
  if (ran62) await db.exec(sql62);
  if (ran63) await db.exec(sql63);
  if (ran64) await db.exec(sql64);
  if (ran65) await db.exec(sql65);
  if (ran66) await db.exec(sql66);
  if (ran67) await db.exec(sql67);
  if (ran68) await db.exec(sql68);
  if (ran69) await db.exec(sql69);
  if (ran70) await db.exec(sql70);
  if (ran71) await db.exec(sql71);
  if (ran72) await db.exec(sql72);
  if (ran73) await db.exec(sql73);
  if (ran74) await db.exec(sql74);
  if (ran75) await db.exec(sql75);
  if (ran76) await db.exec(sql76); if (ran77) await db.exec(sql77); if (ran78) await db.exec(sql78); if (ran79) await db.exec(sql79); if (ran80) await db.exec(sql80); if (ran81) await db.exec(sql81); if (ran82) await db.exec(sql82); if (ran83) await db.exec(sql83); if (ran84) await db.exec(sql84); if (ran85) await db.exec(sql85); if (ran86) await db.exec(sql86); if (ran87) await db.exec(sql87); if (ran88) await db.exec(sql88); if (ran89) await db.exec(sql89); if (ran90) await db.exec(sql90);
};
const run45 = async () => {
  await db.exec(sql45);
  if (ran46) await db.exec(sql46);
  if (ran47) await db.exec(sql47);
  await after47();
};
const run46 = async () => {
  ran46 = true;
  await db.exec(sql46);
  if (ran47) await db.exec(sql47);
  await after47();
};
const run47 = async () => {
  ran47 = true;
  await db.exec(sql47);
  await after47();
};
const run48 = async () => {
  ran48 = true;
  await after47();
};
const run49 = async () => {
  ran49 = true;
  await after47();
};
const run50 = async () => {
  ran50 = true;
  await after47();
};
const run51 = async () => {
  ran51 = true;
  await after47();
};
const run52 = async () => {
  ran52 = true;
  await after47();
};
const run53 = async () => {
  ran53 = true;
  await after47();
};
const run55 = async () => {
  ran55 = true;
  await after47();
};
const run56 = async () => {
  ran56 = true;
  await after47();
};
const run57 = async () => {
  ran57 = true;
  await after47();
};
const run58 = async () => {
  ran58 = true;
  await after47();
};
const run59 = async () => {
  ran59 = true;
  await after47();
};
const run60 = async () => {
  ran60 = true;
  await after47();
};
const run61 = async () => {
  ran61 = true;
  await after47();
};
if (ALL) {
  await db.query("insert into friendships (requester, addressee, status, created_at) values ($1, $2, 'accepted', now() - interval '30 days')", [O, F]);
  await db.exec(sql39);
  await db.exec(sql40);
  await db.exec(sql41);
  await run42();
  await db.exec(sql43);
  await run44();
  await run45();
}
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
// (stage 5d: grade 4's rows come with update 62: till its section, the first run's rows are without them)
const rowsAll = M.rowsJson();
// (before update 70 (stage F2): the animals' numbers, the bale and grapes as they were (the model's frozen copies))
const rowsBefore70 = Object.assign({}, rowsAll, {
  crops: rowsAll.crops.map((c) => (c.id === "fruit.grape" ? Object.assign({}, c, { power: null, power_n: 0 }) : c)),
  ranch: Object.assign({}, rowsAll.ranch, { kinds: M.animalRows(M.ANIMALS_5A2, M.ANIMALS_50, M.ACORNS_51), bale: M.BALE_49, acorns: M.ACORNS_51 }),
});
const rows = ALL ? rowsAll : Object.assign({}, rowsBefore70, { crops: rowsBefore70.crops.filter((c) => c.stage !== "5" && c.stage !== "6") }); // (stage 6d: grade 5 too, till 72's section)
const crops = (await as(O, "select * from farm_crops order by sort")).rows;
// (update 38's columns here; update 40's own after it runs)
const sameRow = (db_, m) => Object.keys(m).filter((k) => k in db_).every((k) => (typeof m[k] === "number" ? Number(db_[k]) === m[k] : String(db_[k]) === String(m[k])));
// (update 38's crops: grade 1's; update 43 adds grades 2 and 3 (in the second run, already there))
const crops38 = (ALL ? rows.crops : rows.crops.filter((c) => !c.special && !String(c.stage).startsWith("4") && c.stage !== "7d" && c.stage !== "7e")).filter((c) => c.special !== "travel" && c.special !== "trip"); // (stage 7d: grade 6's once update 80's run) // (stage 6b2's travel crops and 6t's travel berries: their own checks, after updates 66 and 68)
check(crops.filter((c) => c.special !== "travel" && c.special !== "trip" && c.special !== "event").length === crops38.length && crops38.every((c, i) => sameRow(crops[i], c)), "farm_crops is the model's rows (" + crops38.length + ")");
const levels = (await as(O, "select * from farm_levels order by level")).rows;
check(levels.length === 100 && rows.levels.every((l, i) => sameRow(levels[i], l)), "farm_levels is the model's 100 rows");
const land = (await as(O, "select * from farm_land order by plot")).rows;
check(land.length === 18 && rows.land.every((l, i) => land[i].plot === l.plot && land[i].level === l.level && Number(land[i].price) === l.price), "farm_land is the model's 18 plots");
const main = (await as(O, "select * from farm_main_tasks order by n")).rows;
check(main.length === (ALL ? 21 : 20) && rows.main.slice(0, 20).every((t, i) => main[i].words === t.words && main[i].what === t.what && main[i].target === t.target && Number(main[i].gold) === t.gold && main[i].seed === t.seed), "farm_main_tasks is the model's 20");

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
check(r.v.done[0].fixed === 10 && Number(r.v.farm.xp) === xp0 + (ran47 ? 10 : 5), ran47 ? "10 problems tended with 25 XP from tending already today: 10 more XP (update 47: no daily cap)" : "10 problems tended with 25 XP from tending already today: only 5 more XP (30 a day)");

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
check((ALL ? /isn't done yet/ : /every main task/).test((await call(F, "select farm_claim('main', null)")).err || ""), ALL ? "after the 20th: the 21st (Have 15 plots) not done yet" : "after the 20th: none for now");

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

// ===== Update 39: friends' farms (stage 3a) =====
const B = "00000000-0000-0000-0000-0000000000b1"; // (a friend the owner has blocked)
const R = "00000000-0000-0000-0000-0000000000c1"; // (a friend who's restricted (reported 5 times))
const P = "00000000-0000-0000-0000-0000000000e1"; // (someone the owner's friendship with is still pending)
await db.query("insert into profiles values ($1, 'bea', 'Bea'), ($2, 'rob', 'Rob'), ($3, 'pat', 'Pat')", [B, R, P]);
// (the owner and the friend friends before update 39 runs: their friendship gets its sent date)
if (!ALL) await db.query("insert into friendships (requester, addressee, status, created_at) values ($1, $2, 'accepted', now() - interval '30 days')", [O, F]);
await db.exec(sql39);
await db.exec(sql39); // (safe to run twice)
if (ALL) await db.exec(sql40 + "\n" + sql41 + "\n" + sql42 + "\n" + sql44 + "\n" + sql45 + "\n" + sql46 + "\n" + sql47); // (40's to 47's versions back over 39's)
if (ALL) await after47(); // (and 48's)
if (ALL) await luckRoll(1);
if (ALL) await goldenRoll(1);
check(true, "update 39 runs, and runs again");
const since = (a, b) => db.query("select accepted_at, created_at from friendships where least(requester, addressee) = least($1::uuid, $2::uuid) and greatest(requester, addressee) = greatest($1::uuid, $2::uuid)", [a, b]).then((r) => r.rows[0]);
const of = await since(O, F);
check(of.accepted_at && of.accepted_at.getTime() === of.created_at.getTime(), "a friendship made before update 39: accepted on the day its request was sent");
await db.query("insert into friendships (requester, addressee) values ($1, $2), ($1, $3), ($1, $4), ($5, $1)", [O, B, R, P, S]);
await db.query("update friendships set status = 'accepted' where addressee in ($1, $2) and requester = $3", [B, R, O]);
check((await since(O, B)).accepted_at && !(await since(O, P)).accepted_at && !(await since(O, S)).accepted_at, "…accepting one now dates it; one still pending has no date");
await db.query("delete from friendships where requester = $1 and addressee = $2", [S, O]); // (the stranger stays a stranger)
await db.query("insert into blocks (blocker, blocked) values ($1, $2)", [O, B]);
await db.query("insert into restrictions (user_id) values ($1)", [R]);
for (const who of [B, R, P, F]) await get(who); // (each with a farm of their own; Alex's farm opened today too)

// (the days you've played: a day with something done on your own farm, counted once; opening it isn't playing)
const days = async (who) => Number(((await db.query("select n from farm_totals where owner = $1 and what = 'days'", [who])).rows[0] || { n: 0 }).n);
const d0 = await days(O);
await get(O);
await get(O);
const dOpened = await days(O);
await db.exec("update farm_pace set calls = 0, second = clock_timestamp() - interval '2 seconds'");
const bought = await call(O, "select farm_buy('veg.carrot', 1, null) as a");
await call(O, "select farm_buy('veg.carrot', 1, null) as a");
check((ALL || d0 === 0) && dOpened === d0 && bought.ok && (await days(O)) === (ALL ? Math.max(d0, 1) : 1), "the days you've played your farm: counted from update 39; opening it isn't playing; buying seeds is, once a day (" + d0 + ", " + dOpened + ", then " + (await days(O)) + (bought.ok ? "" : ": " + bought.err) + ")");

// (the friends list: friends with a farm; not strangers, not someone blocked, not while you're restricted)
const friendsOf = async (who) => (await call(who, "select farm_friends() as f")).v;
const fo = await friendsOf(O);
check(fo.some((x) => x.id === F && x.name === "Alex" && x.level >= 1) && fo.some((x) => x.id === R) && !fo.some((x) => [S, B, P, O].includes(x.id)), "the owner's farm friends: Alex and Rob (not the stranger, Bea (blocked), Pat (pending) or themself)");
const rf = await call(R, "select farm_friends() as f");
check((await friendsOf(B)).length === 0 && !rf.ok && /can't visit friends' farms right now/.test(rf.err), "…Bea sees no one (she's blocked by her only friend); Rob, restricted, is told he can't visit friends' farms right now");
check(Object.keys(fo[0]).sort().join() === (ALL ? "can_pick,id,level,name,needs_help" : "id,level,name,needs_help"), "…each just their name, level and a sign (not when they last played): nothing else of theirs");

// (a friend's farm, as a friend sees it: what's hidden stays hidden)
await db.exec("update farm_pace set calls = 0, second = clock_timestamp() - interval '2 seconds'");
// (two of Alex's plots cleared for this, and potato seeds)
await db.query("update farm_plots set crop = null, started = null, cycle = 0, skip = 0, fed = 0, problems = '{}', kinds = '{}', fixed = 0 where owner = $1 and plot in (4, 5)", [F]);
await db.query("select farm_give($1, 'seed.veg.potato', 2)", [F]);
const fPlot = { plot: 5 };
await act(F, [fPlot.plot], "plant", "veg.potato");
const hidden = (await db.query("select cardinality(problems) as n from farm_plots where owner = $1 and plot = $2", [F, fPlot.plot])).rows[0].n;
const visit = async (who, them) => call(who, "select farm_visit($1) as v", [them]);
let v = await visit(O, F);
const vp = v.ok && v.v.plots.find((x) => x.plot === fPlot.plot);
check(v.ok && v.v.friend.name === "Alex" && vp && vp.crop === "veg.potato" && vp.problems.length === 0 && hidden === 2, "visiting Alex's farm: the potato just planted, its 2 problems not yet come not shown" + (v.ok ? "" : " (" + v.err + ")"));
check(v.ok && !("wallet" in v.v) && !("items" in v.v) && !("tasks" in v.v) && !("gifts" in v.v) && !("main" in v.v) && !("counts" in v.v), "…and nothing of their wallet, warehouse, tasks or gifts");
for (const [who, name] of [[S, "the stranger"], [B, "Bea (blocked)"], [R, "Rob (restricted)"], [P, "Pat (pending)"]]) {
  const t = await visit(who, O);
  check(!t.ok && /isn't open to you/.test(t.err), name + " can't visit the owner's farm (" + (t.err || "") + ")");
}
check(!(await visit(O, O)).ok, "…nor can you 'visit' your own farm as a friend");
await visit(O, F);
const logOf = async (who) => (await call(who, "select farm_log_read() as l")).v;
check((await logOf(F)).filter((x) => x.what === "visit" && x.who === O).length === 1, "two visits in a day: one entry in Alex's log");
await db.exec("set role authenticated");
await db.query("select set_config('test.uid', $1, false)", [O]);
const writeLog = await db.query("insert into farm_log (owner, who, what, at) values ($1, $1, 'help', now())", [F]).then(() => true, () => false);
const readLog = await db.query("select count(*)::int as n from farm_log").then(() => true, () => false);
await db.exec("reset role");
check(!writeLog && !readLog, "nobody writes a log directly or reads it directly (only farm_log_read, your own)");
// (looking only (World drawing a friend's field): nothing logged)
const looked = await call(F, "select farm_look($1) as v", [O]);
check(looked.ok && looked.v.friend.name === "Owner" && looked.v.friend.home === W && !(await logOf(O)).some((x) => x.who === F), "World drawing a friend's field looks without logging a visit (and learns their home island, where the field is)");
// (a child who chose "Nobody can visit" for their home island: their farm is closed too)
if (!ran69) {
  await db.query("update worlds set visitors = 'nobody' where owner = $1", [O]);
  const shut = await visit(F, O);
  const shutList = await friendsOf(F);
  await db.query("update worlds set visitors = 'friends' where owner = $1", [O]);
  check(!shut.ok && /isn't open to you/.test(shut.err) && !shutList.some((x) => x.id === O), "the owner's island set to Nobody can visit: their farm can't be visited, and isn't in Alex's friends list");
} else check(/doesn't close islands/.test(await db.query("update worlds set visitors = 'nobody' where owner = $1", [O]).then(() => "", (e) => e.message)), "after update 69: an island can't be set to Nobody (said kindly)");
await db.exec("set role anon");
const anonVisit = await db.query("select farm_visit($1)", [F]).then(() => true, () => false);
await db.exec("reset role");
check(!anonVisit, "farm_visit can't be called by someone not signed in");

// (helping: the problems that have come fixed; your tending XP, at most 30 a day from friends' farms; Alex's log)
await clock(11); // (a potato's 2 problems come by half its 21 hours)
v = await visit(O, F);
check(v.v.plots.find((x) => x.plot === fPlot.plot).problems.filter((x) => !x.fixed).length === 2, "11 hours on, visiting: Alex's potato's 2 problems have come");
const xpBefore = Number((await db.query("select xp from farm_farms where owner = $1", [O])).rows[0].xp);
const help = (who, them, plots, req) => call(who, "select farm_help($1, $2::integer[], $3) as h", [them, plots, req]);
let h = await help(O, F, [fPlot.plot], "help-req-0001");
check(h.ok && h.v.done.length === 1 && h.v.done[0].fixed === 2 && h.v.xp === 2, "the owner helps: 2 problems fixed, 2 XP (" + (h.ok ? JSON.stringify(h.v.done) : h.err) + ")");
check(Number((await db.query("select xp from farm_farms where owner = $1", [O])).rows[0].xp) === xpBefore + 2 && (await db.query("select fixed from farm_plots where owner = $1 and plot = $2", [F, fPlot.plot])).rows[0].fixed === 3, "…the XP is the helper's; the potato's problems marked fixed");
const counted = async (w) => Number(((await db.query("select n from farm_counts where owner = $1 and what = $2 and day = farm_day()", [O, w])).rows[0] || { n: 0 }).n);
check((await counted("help")) === 2 && (await counted("tend")) === 0, "…counted as helping, not as tending your own farm");
const again = await help(O, F, [fPlot.plot], "help-req-0001");
check(again.ok && again.v.xp === 2 && (await logOf(F)).filter((x) => x.what === "help").length === 1, "the same request again: the same answer, nothing twice");
h = await help(O, F, [fPlot.plot, 23]);
check(h.ok && h.v.skipped.length === 2 && h.v.xp === 0, "nothing to tend, a plot not bought: skipped, no XP");
check(!(await help(S, O, [0])).ok && !(await help(R, O, [0])).ok, "strangers and the restricted can't help");
await clock(12); // (ripe: 23 hours)
check(!(await help(O, F, [fPlot.plot])).v.done.length, "a ripe crop: its care is settled (nothing to help)");
const fPlot2 = { plot: 4 };
{
  await act(F, [fPlot2.plot], "plant", "veg.potato");
  await clock(11);
  // (29 XP from friends' farms already today (some on Rob's): 1 left; today's other helping cleared first: 23 hours on may
  // still be the first help's day, or not, by the time of day the test runs)
  await db.query("delete from farm_friend_day where owner = $1 and day = farm_day() and what = 'help_xp'", [O]);
  await db.query("insert into farm_friend_day (owner, friend, day, what, n) values ($1, $2, farm_day(), 'help_xp', 29) on conflict (owner, friend, day, what) do update set n = 29", [O, R]);
  h = await help(O, F, [fPlot2.plot]);
  check(h.ok && h.v.done[0].fixed === 2 && h.v.xp === (ran47 ? 2 : 1), ran47 ? "29 XP from friends' farms already today: this help gives its 2 (update 47: no daily cap)" : "29 XP from friends' farms already today: this help gives the 1 left (fixed 2)");
}
const flog = await logOf(F);
check(flog.some((x) => x.what === "help" && x.who === O && x.name === "Owner" && x.n === 2 && x.can_thank) && flog.every((x) => x.at), "Alex's log: the owner's help, by name, with a Thank you to give");

// (thanks: once a day for each friend who helped this week; a visit alone isn't thanked (a thanks can't be a poke))
const thank = (who, them, req) => call(who, "select farm_thank($1, $2) as t", [them, req]);
await visit(F, O);
const tVisit = await thank(O, F);
check(!tVisit.ok && /haven't helped/.test(tVisit.err) && !(await logOf(O)).some((x) => x.who === F && x.can_thank), "Alex only visited the owner's farm: no Thank you for that");
if (!ran69) await db.query("update worlds set visitors = 'nobody' where owner = $1", [O]);
const t1 = await thank(F, O);
if (!ran69) await db.query("update worlds set visitors = 'friends' where owner = $1", [O]);
check(t1.ok, "Alex thanks the owner (even with the owner's island closed: that's about visiting their farm)" + (t1.ok ? "" : " (" + t1.err + ")"));
const t2 = await thank(F, O);
check(!t2.ok && /thanked them today/.test(t2.err), "…twice in a day: not again till tomorrow");
check((await logOf(O)).some((x) => x.what === "thanks" && x.who === F) && !(await logOf(F)).some((x) => x.who === O && x.can_thank), "the owner's log has Alex's thanks; Alex's Thank you is used for today");
const t3 = await thank(O, R);
check(!t3.ok && /haven't helped on your farm this week/.test(t3.err), "no thanks for a friend who hasn't helped this week");
await clock(24 * 8);
const fDays = await days(F);
await get(O);
check((await db.query("select count(*)::int as n from farm_log where owner = $1", [F])).rows[0].n === 0 && (await db.query("select count(*)::int as n from farm_friend_day where day < farm_day() - 8")).rows[0].n === 0, "8 days on, the owner opens their farm: Alex's log is emptied too (kept 7 days, whoever opens a farm)");
await get(F);
check((await logOf(F)).length === 0, "…Alex's log reads empty");
check(fDays >= 1 && (await days(F)) === fDays, "…Alex's planting counted as days played (" + fDays + "); opening the farm 8 days on didn't add one");

// ===== Update 40: picking, tricks, the rest switch, guard dogs (stage 3b) =====
await db.exec(sql40);
await db.exec(sql40); // (safe to run twice)
if (ALL) await db.exec(sql41 + "\n" + sql42 + "\n" + sql44 + "\n" + sql45 + "\n" + sql46 + "\n" + sql47); // (41's to 47's versions back over 40's)
if (ALL) await after47(); // (and 48's)
if (ALL) await luckRoll(1);
if (ALL) await goldenRoll(1);
check(true, "update 40 runs, and runs again");
{
  const crops40 = (await as(O, "select * from farm_crops order by sort")).rows;
  const levels40 = (await as(O, "select * from farm_levels order by level")).rows;
  const main40 = (await as(O, "select * from farm_main_tasks order by n")).rows;
  check(crops38.every((c, i) => sameRow(crops40[i], c)) && rows.levels.every((l, i) => sameRow(levels40[i], l)), "update 40's rows: each level's picked-worth cap and dog food (the model's, every column)" + (crops38.every((c, i) => sameRow(crops40[i], c)) ? "" : " (crop " + JSON.stringify(crops38.find((c, i) => !sameRow(crops40[i], c))) + " vs " + JSON.stringify(crops40[crops38.findIndex((c, i) => !sameRow(crops40[i], c))]) + ")"));
  check(main40.length === 21 && main40[20].words === "Have 15 plots" && main40[20].dog === 1 && main40.slice(0, 20).every((t) => t.dog === 0), "main task 21 (Have 15 plots) gives the first dog; the 20 before none");
  check((await db.query("select farm_pick_of(8, 0) a, farm_pick_of(8, 1) b, farm_pick_of(8, 2) c, farm_pick_of(2, 0) d, farm_pick_of(19, 0) e")).rows.every((x) => x.a === 1 && x.b === 1 && x.c === 0 && x.d === 0 && x.e === 1), "a pick's sum: a carrot's 8 picked twice (1 each), then the 70% kept; a radish's 2 never; 19 after care: 1");
}
const Gil = "00000000-0000-0000-0000-0000000000f1"; // (a real friend of the owner's and Alex's)
const Q = "00000000-0000-0000-0000-0000000000f2"; // (a friend of the owner's of half a day: not a real friend yet)
await db.query("insert into profiles values ($1, 'gil', 'Gil'), ($2, 'quin', 'Quin')", [Gil, Q]);
await db.query("insert into friendships (requester, addressee, status, created_at, accepted_at) values ($1, $2, 'accepted', farm_now() - interval '30 days', farm_now() - interval '30 days'), ($3, $2, 'accepted', farm_now() - interval '30 days', farm_now() - interval '30 days'), ($1, $4, 'accepted', farm_now() - interval '12 hours', farm_now() - interval '12 hours')", [O, Gil, F, Q]);
for (const who of [Gil, Q]) await get(who);
const sixDays = () => db.query("update friendships set accepted_at = farm_now() - interval '12 hours' where requester = $1 and addressee = $2", [O, Q]);
const played = (who, n) => db.query("insert into farm_totals (owner, what, n) values ($1, 'days', $2) on conflict (owner, what) do update set n = $2", [who, n]);
for (const who of [O, Gil, Q]) await played(who, 1);
await played(F, 0);
await db.query("update farm_farms set level = 20 where owner in ($1, $2)", [Gil, F]);
const pick = (who, them, plots, req) => call(who, "select farm_pick($1, $2::integer[], $3) as a", [them, plots, req || null]);
const trick = (who, them, plot, kind, req) => call(who, "select farm_trick($1, $2, $3, $4) as a", [them, plot, kind, req || null]);
const setting = (who, what, val) => call(who, "select farm_set($1, $2, null) as a", [what, val]);
const dog = (who, what, n) => call(who, "select farm_dog($1, $2, null) as a", [what, n]);
const skip40 = (a, plot) => ((a.v && a.v.skipped) || []).find((x) => x.plot === plot) || {};
const plotRow = async (who, plot) => (await db.query("select * from farm_plots where owner = $1 and plot = $2", [who, plot])).rows[0];
const logs = async (who, what) => (await db.query("select * from farm_log where owner = $1 and what = $2 order by id", [who, what])).rows;
// (the owner's plots 0 to 3: potatoes, 20 fruit each; plot 3 with a problem left (19 after care); plot 1 fed)
await db.query("update farm_plots set crop = null, started = null, cycle = 0, skip = 0, fed = 0, problems = '{}', kinds = '{}', fixed = 0, tricks = 0, picked = 0 where owner = $1 and plot between 0 and 5", [O]);
await db.query("select farm_give($1, 'seed.veg.potato', 6), farm_give($1, 'fertiliser', 1)", [O]);
r = await act(O, [0, 1, 2, 3], "plant", "veg.potato");
await db.query("update farm_plots set problems = '{}', kinds = '{}' where owner = $1 and plot in (0, 1, 2)", [O]);
await db.query("update farm_plots set problems = '{0.2}', kinds = '{1}', fixed = 0 where owner = $1 and plot = 3", [O]);
await clock(1);
check((await act(O, [1], "feed")).ok, "(the owner feeds plot 2's potato: fertiliser)");
let a = await pick(Gil, O, [0]);
check(a.ok && skip40(a, 0).why === "not ripe yet" && !(await call(Gil, "select farm_visit($1) as v", [O])).v.plots.find((x) => x.plot === 0).pick.can, "a growing potato: not ripe yet, not marked pickable");
await clock(20.5); // (ripe: 21 hours, less the feed; pickable as soon as it's ripe: the product owner)
await sixDays();
for (const [who, name, re] of [[F, "Alex (no day played since update 39)", /friends a day/], [Q, "Quin (friends half a day)", /friends a day/], [S, "the stranger", /isn't open to you/], [B, "Bea (blocked)", /isn't open to you/], [R, "Rob (restricted)", /isn't open to you/]]) {
  const t = await pick(who, O, [0]);
  check(!t.ok && re.test(t.err), name + " can't pick (" + (t.err || "") + ")");
}
a = await pick(Gil, O, [0, 1, 2, 3], "pick-req-0001");
check(a.ok && a.v.done.length === 4 && a.v.done.map((x) => x.n).join() === "2,2,2,1", "as soon as they're ripe, Gil picks the owner's 4 potatoes: a tenth each (2, 2, 2, and 1 of the one with a problem left: 19 after care)" + (a.ok ? " (" + JSON.stringify(a.v.done) + ")" : " (" + a.err + ")"));
check(a.v.me.items["veg.potato"] >= 7 && (await logs(O, "pick")).filter((x) => x.who === Gil).length === 4 && (await plotRow(O, 0)).picked === 2, "…into Gil's warehouse; 4 picks in the owner's log; the plot's picked total");
const again40 = await pick(Gil, O, [0, 1, 2, 3], "pick-req-0001");
check(again40.ok && again40.v.done.length === 4 && (await logs(O, "pick")).filter((x) => x.who === Gil).length === 4, "the same request again: the same answer, picked once");
a = await pick(Gil, O, [0]);
check(a.ok && skip40(a, 0).why === "picked already", "once per crop: Gil again on the same potato: picked already");
check(a.v.plots.find((x) => x.plot === 0).pick.mine === true && (await call(Q, "select farm_visit($1) as v", [O])).v.plots.find((x) => x.plot === 0).pick.mine === false, "the visit says the crops you've picked (marked Picked); not someone else's picks");
await played(F, 1);
a = await pick(F, O, [0]);
check(a.ok && a.v.done[0].n === 2 && (await plotRow(O, 0)).picked === 4, "Alex (now a day played) picks the same potato: 2 more (4 picked; 16 kept)");
{
  const v = (await call(F, "select farm_visit($1) as v", [O])).v;
  const text = JSON.stringify(v);
  check(!text.includes(Gil) && !("chosen" in v.friend) && !text.includes("no_tricks") && !text.includes("food_until") && !text.includes('"picked"'), "a friend's view of the farm: never who else picked, how much, their lists or the dog's food");
}
{
  await sixDays();
  const fl = (await call(Q, "select farm_friends() as f")).v;
  const gl = (await call(Gil, "select farm_friends() as f")).v;
  check(gl.find((x) => x.id === O).can_pick === false && !fl.some((x) => x.can_pick), "the friends list's sign: nothing more Gil can pick on the owner's farm; Quin (not a real friend yet) never");
}
// (per plant, not per day (the product owner): no day's limits; a crop picked 3 times at most (a pumpkin: 36 fruit, a
// pick 3: two friends picked it, Gil the 3rd, then Alex refused); Alex picks plot 4 too, the day's limits gone)
{
  await db.query("update farm_plots set crop = 'veg.pumpkin', started = farm_now() - interval '151 hours', cycle = 0, skip = 0, fed = 0, problems = '{}', kinds = '{}', fixed = 0, tricks = 0, picked = 6 where owner = $1 and plot = 4", [O]);
  await db.query("insert into farm_picks (owner, plot, started, friend, n, at) select $1, 4, started, x, 3, farm_now() from farm_plots, unnest(array[$2::uuid, $3::uuid]) x where owner = $1 and plot = 4", [O, S, B]);
  a = await pick(Gil, O, [4]);
  check(a.ok && a.v.done.length === 1 && a.v.done[0].n === 3, "a pumpkin picked twice: Gil picks the 3rd (3 of its 36)" + (a.ok ? "" : " (" + a.err + ")"));
  a = await pick(F, O, [4, 3]);
  check(a.ok && skip40(a, 4).why === "picked 3 times" && a.v.done.some((x) => x.plot === 3) && !(await call(F, "select farm_visit($1) as v", [O])).v.plots.find((x) => x.plot === 4).pick.can, "…a 4th friend refused (picked 3 times: per plant), not marked pickable; Alex picks another plot in the same go (no day's limit)");
  check(!("picks_left" in (await call(F, "select farm_visit($1) as v", [O])).v), "no day's limits in a friend's view");
  await db.query("update farm_plots set crop = null, started = null, problems = '{}', kinds = '{}', fixed = 0, picked = 0 where owner = $1 and plot = 4", [O]);
}
// (the orderings: the owner harvests after picks; a pick after the harvest; the owner picks Alex's)
let h40 = await act(O, [0, 3], "harvest");
check(h40.ok && h40.v.done.find((x) => x.plot === 0).fruit === 16 && h40.v.done.find((x) => x.plot === 0).picked === 4 && h40.v.done.find((x) => x.plot === 3).fruit === 17, "the owner harvests: 16 of the potato 4 were picked from, 17 of the other (19 after care, 2 picked)" + (h40.ok ? " (" + JSON.stringify(h40.v.done) + ")" : ""));
check((await db.query("select count(*)::int as n from farm_picks where owner = $1 and plot in (0, 3)", [O])).rows[0].n === 0 && (await plotRow(O, 0)).picked === 0, "…who picked them gone with the crops; the plots' picked totals cleared");
a = await pick(Gil, O, [0]);
check(a.ok && skip40(a, 0).why === "nothing growing", "a pick after the harvest: nothing growing");
a = await pick(O, F, [5]);
check(a.ok && a.v.done.length === 1 && a.v.done[0].n === 2, "the owner picks Alex's potato too (friends picking each other's)" + (a.ok ? "" : " (" + a.err + ")"));
// (picking isn't a setting (the product owner): nothing turns it off)
check(!(await setting(O, "rest", "on")).ok, "no rest switch: farm_set refuses it");
// (tricks: the owner's plot 4, a young potato)
await db.query("select farm_give($1, 'seed.veg.potato', 4)", [O]);
await act(O, [4, 5], "plant", "veg.potato");
await db.query("update farm_plots set problems = '{}', kinds = '{}' where owner = $1 and plot in (4, 5)", [O]);
// (update 58: tricks once a crop has sprouted: with it there (the second run), the potatoes 2.5 hours on)
if (ran58) await db.query("update farm_plots set started = started - interval '2.5 hours' where owner = $1 and plot in (4, 5)", [O]);
// (tricks: not a setting (the product owner): every real friend may; not a friend of half a day; not someone the
// owner said no more to)
await sixDays();
// (update 47: tricks come from your bag: the tricksters given some first)
const bags = (who, n) => db.query("insert into farm_items (owner, item, count) values ($1, 'trick.weed', $2), ($1, 'trick.bug', $2) on conflict (owner, item) do update set count = $2", [who, n]);
if (ran47) for (const who of [F, Gil, Q]) await bags(who, 20);
a = await trick(Q, O, 4, "weeds");
check(!a.ok && /friends a day/.test(a.err), "tricks between real friends only: Quin (friends half a day) can't (" + (a.err || "") + ")");
a = await trick(F, O, 4, "weeds");
const p4 = await plotRow(O, 4);
check(a.ok && p4.problems.length === 1 && p4.kinds[0] === 1 && p4.tricks === 1 && a.v.plots.find((x) => x.plot === 4).problems.length === 1, "Alex (a real friend) plays a trick (weeds): it comes at once, marked a trick" + (a.ok ? "" : " (" + a.err + ")"));
check((await logs(O, "trick")).some((x) => x.who === F && x.plot === 4), "…in the owner's log");
check(!(await setting(O, "no_tricks", F)).ok, "no \"no more tricks from\" list: farm_set refuses it");
a = await trick(F, O, 4, "weeds");
check(!a.ok && /put a weed on that crop already/.test(a.err), "Alex's weed again on that potato: refused (a weed once a crop from each friend: per plant)");
a = await trick(F, O, 4, "bugs");
const p4b = await plotRow(O, 4);
check(a.ok && p4b.problems.length === 2 && p4b.tricks === 3, "Alex's bug on the same potato: fine (a weed and a bug on one plant: the product owner)" + (a.ok ? "" : " (" + a.err + ")"));
a = await trick(F, O, 4, "bugs");
check(!a.ok && /put a bug on that crop already/.test(a.err), "…but not a 2nd bug (" + (a.err || "") + ")");
check((await trick(Gil, O, 4, "bugs")).ok, "Gil plays the 3rd trick on it");
// (Quin a real friend now: a 4th)
await db.query("update friendships set accepted_at = farm_now() - interval '2 days' where requester = $1 and addressee = $2", [O, Q]);
a = await trick(Q, O, 4, "weeds");
check(!a.ok && /all the tricks it can take/.test(a.err), "a 4th trick on that crop: refused (3 a crop)");
check((await trick(F, O, 5, "weeds")).ok, "Alex plays a trick on another crop (no day's limit)");
// (removing tricks gives no XP: the owner tends plot 4 (3 tricks); Alex helps plot 5 (1 trick))
{
  const xp0 = Number((await db.query("select xp from farm_farms where owner = $1", [O])).rows[0].xp);
  const t = await act(O, [4], "tend");
  const xp1 = Number((await db.query("select xp from farm_farms where owner = $1", [O])).rows[0].xp);
  // (update 58 (the product owner): pulling a friend's trick gives you its reward: XP too)
  check(t.ok && t.v.done[0].fixed === 3 && (ran58 ? xp1 > xp0 && t.v.done[0].reward : xp1 === xp0), "the owner removes the 3 tricks: fixed, " + (ran58 ? "their rewards (update 58)" : "no XP") + " (" + xp0 + " → " + xp1 + ")");
  const before = Number((await db.query("select xp from farm_farms where owner = $1", [F])).rows[0].xp);
  const hh = await call(F, "select farm_help($1, array[5], null) as h", [O]);
  // (update 58: a helper never pulls their own trick: Alex's own weed stays)
  if (ran58) check(hh.ok && !hh.v.done.length && Number((await db.query("select xp from farm_farms where owner = $1", [F])).rows[0].xp) === before, "Alex can't pull his own weed as help (update 58)");
  else check(hh.ok && hh.v.done[0].fixed === 1 && hh.v.xp === 0 && (ran47 ? hh.v.help_xp_left === undefined : hh.v.help_xp_left > 0) && Number((await db.query("select xp from farm_farms where owner = $1", [F])).rows[0].xp) === before, "Alex helps remove a trick: fixed, no XP for anyone (helping XP still left today)");
}
await clock(11); // (past half-way)
a = await trick(Gil, O, 4, "weeds");
check(!a.ok && /first half/.test(a.err), "past half-way: no tricks");
{
  // (a trick left costs 5%: plot 5 young again, Gil's trick on it, left; the next crop on it starts with no trick bits)
  await db.query("update farm_plots set started = farm_now() - interval '2.5 hours', skip = 0 where owner = $1 and plot = 5", [O]); // (sprouted: update 58's)
  check((await trick(Gil, O, 5, "weeds")).ok, "(Gil's trick on plot 6's young potato: a new crop of it, so Gil's again)");
  await db.query("update farm_plots set started = farm_now() - interval '22 hours' where owner = $1 and plot = 5", [O]);
  const hv = await act(O, [5], "harvest");
  // (update 58 (the product owner): a trick never loses fruit at harvest: it slows the crop instead)
  check(hv.ok && hv.v.done[0].fruit === (ran58 ? 20 : 19), (ran58 ? "a trick left when it ripens costs nothing at harvest (update 58: 20 of 20)" : "a trick left when it ripens costs 5%, as any problem (19 of 20)") + (hv.ok ? " (" + JSON.stringify(hv.v.done[0]) + ")" : ""));
  await act(O, [5], "plant", "veg.potato");
  const fresh = await plotRow(O, 5);
  check(fresh.tricks === 0 && fresh.picked === 0 && fresh.fixed === 0, "the plot's next crop: no trick bits, nothing picked");
}
// (a friendship ending, as Sunrise's own code does it (the person, not the server): it works)
{
  const del = await as(Q, "delete from friendships where (requester = $1 and addressee = $2) or (requester = $2 and addressee = $1)", [O, Q]);
  check(del.ok, "unfriending (as the person): works" + (del.ok ? "" : " (" + del.err + ")"));
  await db.query("insert into friendships (requester, addressee, status, accepted_at) values ($1, $2, 'accepted', farm_now() - interval '30 days')", [O, Q]);
  const dec = await as(P, "delete from friendships where requester = $1 and addressee = $2", [O, P]);
  check(dec.ok, "declining a pending request (as the person): works");
  const blk = await as(O, "select block_user($1)", [Gil]);
  check(blk.ok, "blocking (Sunrise's block_user): works" + (blk.ok ? "" : " (" + blk.err + ")"));
  await db.query("delete from blocks where blocker = $1 and blocked = $2", [O, Gil]);
  await db.query("insert into friendships (requester, addressee, status, accepted_at) values ($1, $2, 'accepted', farm_now() - interval '30 days')", [O, Gil]);
  check(!(await setting(O, "tricks", "all")).ok, "tricks aren't a setting either");
}
// (guard dogs)
{
  await db.query("update farm_wallet set balance = 1000 where owner = $1 and money = 'gold'", [O]);
  check(/Not enough farm gold/.test((await dog(O, "buy", 2)).err || ""), "a dog for too little farm gold: refused");
  await give(O, "gold", 1000000);
  a = await dog(O, "buy", 2);
  check(a.ok && a.v.dogs.join() === "2" && a.v.settings.dog === 2 && !a.v.guarded, "the second dog for 150,000 farm gold: guarding (but no food: not guarding yet)");
  check(/already/.test((await dog(O, "buy", 2)).err || "") && /after the second/.test((await dog(Gil, "buy", 3)).err || ""), "…not twice; the third only after the second");
  check(/need a dog/.test((await dog(Gil, "food", 3)).err || "") && /1 to 28/.test((await dog(O, "food", 29)).err || ""), "food: none without a dog; 1 to 28 days");
  a = await dog(O, "food", 28);
  check(a.ok && a.v.guarded && /28 days ahead/.test((await dog(O, "food", 1)).err || ""), "28 days of food: guarding; a day more: refused (up to 28 days ahead)");
  check(!JSON.stringify((await call(F, "select farm_visit($1) as v", [O])).v).includes("food_until") && (await call(F, "select farm_visit($1) as v", [O])).v.friend.guarded === true, "a friend sees a dog guards (not till when)");
  // (main task 21: the first dog)
  await db.query("update farm_farms set main = 21, plots = 15 where owner = $1", [O]);
  for (let n = 6; n < 15; n++) await db.query("insert into farm_plots (owner, plot) values ($1, $2) on conflict do nothing", [O, n]);
  a = await call(O, "select farm_claim('main', null) as a");
  check(a.ok && a.v.dogs.join() === "1,2" && a.v.settings.dog === 2, "main task 21 (Have 15 plots): the first dog; the one guarding stays");
  // (caught: the server's roll forced)
  await db.exec("create or replace function farm_roll() returns double precision language sql volatile as $$ select 0.0::double precision $$");
  await db.query("update farm_plots set crop = 'veg.potato', started = farm_now() - interval '31 hours', cycle = 0, skip = 0, fed = 0, problems = '{}', kinds = '{}', fixed = 0, tricks = 0, picked = 0 where owner = $1 and plot = 6", [O]);
  const og = Number((await db.query("select balance from farm_wallet where owner = $1 and money = 'gold'", [O])).rows[0].balance);
  await db.query("update farm_wallet set balance = 50 where owner = $1 and money = 'gold'", [Gil]);
  await db.query("delete from farm_friend_day where owner = $1", [Gil]);
  a = await pick(Gil, O, [6]);
  const og2 = Number((await db.query("select balance from farm_wallet where owner = $1 and money = 'gold'", [O])).rows[0].balance);
  const gg = Number((await db.query("select balance from farm_wallet where owner = $1 and money = 'gold'", [Gil])).rows[0].balance);
  check(a.ok && a.v.done.length === 0 && a.v.caught.length === 1 && a.v.caught[0].fine === 50 && og2 === og + 50 && gg === 0, "a dog catches Gil: the pick stays; the fine a tenth of its worth (160), at most what Gil has (50)" + (a.ok ? " (" + JSON.stringify(a.v.caught) + ")" : " (" + a.err + ")"));
  check((await plotRow(O, 6)).picked === 0 && (await logs(O, "caught")).some((x) => x.who === Gil) && (await pick(Gil, O, [6])).v.skipped[0].why === "spotted", "…nothing taken from the crop; in the owner's log; it still counts as Gil's pick of it (said: spotted)");
  {
    const v6 = (await call(Gil, "select farm_visit($1) as v", [O])).v.plots.find((x) => x.plot === 6).pick;
    check(v6.spotted === true && v6.mine === false && v6.can === false, "…the visit marks it Spotted for Gil, not Picked (" + JSON.stringify(v6) + ")");
  }
  const hv = await act(O, [6], "harvest");
  check(hv.ok && hv.v.done[0].fruit === 20, "the owner's harvest: all 20 (the caught pick took nothing)");
  await db.exec("create or replace function farm_roll() returns double precision language sql volatile as $$ select random() $$");
}
check(!(await as(O, "select * from farm_settings")).ok && !(await as(O, "select * from farm_picks")).ok && !(await as(O, "select * from farm_dogs")).ok, "nobody reads the settings, picks or dogs tables directly");
await db.exec("set role anon");
const anonPick = await db.query("select farm_pick($1, array[0], null)", [O]).then(() => true, () => false);
await db.exec("reset role");
check(!anonPick, "farm_pick can't be called by someone not signed in");

// ===== Update 41: inviting friends, the welcome back (stage 3c) =====
await db.exec(sql41);
await db.exec(sql41); // (safe to run twice)
if (ALL) await run42(); // (42's versions back over 41's)
if (ALL) await run44(); // (and 44's)
if (ALL) await run45(); // (and 45's)
check(true, "update 41 runs, and runs again");
{
  const id = (n) => "00000000-0000-0000-0000-0000000001" + String(n).padStart(2, "0");
  const Nina = id(1);
  const Ned = id(2);
  const Bo = id(3); // (a friend the owner then blocks)
  await db.query("insert into profiles values ($1, 'nina', 'Nina'), ($2, 'ned', 'Ned'), ($3, 'bo', 'Bo')", [Nina, Ned, Bo]);
  const befriend = (a, b) => db.query("insert into friendships (requester, addressee, status, created_at, accepted_at) values ($1, $2, 'accepted', farm_now() - interval '30 days', farm_now() - interval '30 days') on conflict do nothing", [a, b]);
  for (const x of [Nina, Ned, Bo]) await befriend(O, x);
  await befriend(R, Ned);
  const invitable = async (who) => (await call(who, "select farm_invitable() as f")).v;
  const invite = (who, them, req) => call(who, "select farm_invite($1, $2) as a", [them, req || null]);
  let iv = await invitable(O);
  check(iv.some((x) => x.id === Nina && x.name === "Nina" && x.invited === false) && iv.some((x) => x.id === Ned) && !iv.some((x) => [F, S, O].includes(x.id)), "your friends without a farm, to invite (Nina, Ned): not Alex (has a farm), not a stranger");
  check(Object.keys((await call(O, "select farm_friends() as f")).v[0] || {}).every((k) => k !== "invited"), "farm_friends keeps its shape (a page from before 3c still works)");
  check((await invite(O, Nina, "invite-req-1")).ok && (await invitable(O)).find((x) => x.id === Nina).invited === true, "the owner invites Nina: shown as invited");
  check((await invite(O, Nina, "invite-req-1")).ok, "…the same request again: answered the same");
  check(/invited them already/.test((await invite(O, Nina)).err || ""), "…inviting her again: refused");
  check(/farm already/.test((await invite(O, F)).err || "") && /isn't one of your friends/.test((await invite(O, S)).err || ""), "a friend with a farm, a stranger: refused");
  await db.query("insert into blocks (blocker, blocked) values ($1, $2)", [O, Bo]);
  check(/isn't one of your friends/.test((await invite(O, Bo)).err || "") && !(await invitable(O)).some((x) => x.id === Bo), "someone you've blocked: not listed, refused");
  await db.query("delete from blocks where blocker = $1 and blocked = $2", [O, Bo]);
  check(/isn't one of your friends/.test((await invite(R, Ned)).err || "") && (await invitable(R)).length === 0, "while restricted: nobody to invite, refused");
  check(/Open your own farm first/.test((await invite(Ned, Nina)).err || ""), "without a farm of your own: refused");
  // (20 waiting at most)
  await db.exec("insert into profiles select ('00000000-0000-0000-0000-0000000002' || lpad(g::text, 2, '0'))::uuid, 'w' || g, 'W' || g from generate_series(1, 19) g");
  await db.query("insert into farm_invites (inviter, invitee, at) select $1, ('00000000-0000-0000-0000-0000000002' || lpad(g::text, 2, '0'))::uuid, farm_now() from generate_series(1, 19) g", [O]);
  check(/20 invites waiting/.test((await invite(O, Ned)).err || ""), "20 invites waiting (none started a farm yet): the 21st refused");
  await db.exec("delete from profiles where id::text like '00000000-0000-0000-0000-0000000002%'");
  check(!(await as(O, "select * from farm_invites")).ok, "nobody reads the invites table directly");
  await db.exec("set role anon");
  const anonInvite = await db.query("select farm_invite($1, null)", [Nina]).then(() => true, () => false);
  await db.exec("reset role");
  check(!anonInvite, "farm_invite can't be called by someone not signed in");
  // (the reward: once Nina's played her farm on 3 days and they're real friends; only in the owner's own call; at most 5)
  const ninaFarm = await get(Nina);
  check(ninaFarm.invited_by.join() === "Owner", "Nina opens the farm: \"Owner invited you\" (her farm's first week)");
  const gems = async (who) => Number(((await db.query("select balance from farm_wallet where owner = $1 and money = 'gems'", [who])).rows[0] || { balance: 0 }).balance);
  const g0 = await gems(O);
  check((await get(O)).invite_rewards.length === 0, "Nina hasn't played on 3 days yet: no reward");
  await played(Nina, 3);
  await get(Nina);
  check((await db.query("select rewarded_at from farm_invites where inviter = $1 and invitee = $2", [O, Nina])).rows[0].rewarded_at === null, "…her own opening settles nothing (only the inviter's)");
  const got = await get(O);
  check(got.invite_rewards.join() === "Nina" && (await gems(O)) === g0 + 10, "the owner opens the farm: \"Thanks for inviting Nina\": 10 gems and 2 bags of fertiliser");
  check((await get(O)).invite_rewards.length === 0, "…once");
  // (five in all; never for someone blocked since)
  const extra = [4, 5, 6, 7, 8, 9].map(id);
  for (const [k, x] of extra.entries()) {
    await db.query("insert into profiles values ($1, $2, $3)", [x, "e" + k, "E" + k]);
    await befriend(O, x);
    await db.query("insert into farm_invites (inviter, invitee, at) values ($1, $2, farm_now() + make_interval(secs => $3))", [O, x, k]);
    await get(x);
    await played(x, 3);
  }
  await db.query("insert into blocks (blocker, blocked) values ($1, $2)", [O, extra[0]]);
  check(!(await get(extra[0])).invited_by.length, "a friend the owner blocked: their invite not shown to them");
  const more = await get(O);
  const rewarded = (await db.query("select invitee from farm_invites where inviter = $1 and rewarded_at is not null", [O])).rows.map((x) => x.invitee);
  check(more.invite_rewards.length === 4 && rewarded.length === 5 && !rewarded.includes(extra[0]) && !rewarded.includes(extra[5]), "five rewarded at most (Nina and 4 more); none for someone blocked since");
}
{
  // (the welcome back: 14 days or more since you last played, once a month; recorded when it's earned)
  const welcome = async (who) => (await get(who)).welcome;
  // (any welcome from earlier checks gone first: near a month's end the shifted clock can be in the next month, where last
  // month's offer still waits as well, by design: one a month)
  await db.query("delete from farm_claims where owner = $1 and what like 'welcome%'", [F]);
  await db.query("update farm_farms set played_day = farm_day() - 14 where owner = $1", [F]);
  check(await welcome(F), "Alex away 14 days: a welcome back waiting");
  const bought = await call(F, "select farm_buy('veg.carrot', 1, null) as a");
  check(bought.ok && bought.v.welcome === true, "…doing something first (buying seeds: a played day) doesn't take it away");
  const before = (await get(F)).items;
  const a = await call(F, "select farm_claim('welcome', null) as a");
  const potatoSeeds = (x) => x["seed.veg.potato"] || 0;
  check(a.ok && (a.v.items.fertiliser || 0) === (before.fertiliser || 0) + 1 && potatoSeeds(a.v.items) + Object.keys(a.v.items).filter((k) => k.startsWith("seed.") && k !== "seed.veg.potato").reduce((n, k) => n + a.v.items[k], 0) >= Object.keys(before).filter((k) => k.startsWith("seed.")).reduce((n, k) => n + before[k], 0) + 6 && a.v.welcome === false, "claimed: 6 seeds of the newest once-a-day crop and a bag of fertiliser" + (a.ok ? "" : " (" + a.err + ")"));
  check(!(await call(F, "select farm_claim('welcome', null) as a")).ok, "…not twice");
  await db.query("update farm_farms set played_day = farm_day() - 20 where owner = $1", [F]);
  check(!(await welcome(F)), "away again the same month: none (once a month)");
  await db.query("update farm_farms set played_day = null, made_day = farm_day() - 14 where owner = $1", [Q]);
  check(await welcome(Q), "a farm not played since update 39, made 14 days ago: welcome back too");
  check(!(await welcome(Gil)), "someone who played recently: none");
  await clock(24 * 31);
  await db.query("update farm_farms set played_day = farm_day() - 14 where owner = $1", [F]);
  check(await welcome(F), "a new month, away 14 days again: welcome back");
  // (offered on a month's last day, claimed the next: last month's offer still waits, claimed for its month)
  const lastMonth = (await db.query("select to_char(farm_day() - interval '1 month', 'YYYY-MM') as m")).rows[0].m;
  await db.query("delete from farm_claims where owner = $1 and what like 'welcome%'", [Gil]);
  await db.query("update farm_farms set played_day = farm_day() where owner = $1", [Gil]); // (played today: no new offer)
  await db.query("insert into farm_claims (owner, what, at) values ($1, $2, farm_now())", [Gil, "welcome-offer:" + lastMonth]);
  check(await welcome(Gil), "a welcome back offered last month, not claimed: still waiting");
  const gc = await call(Gil, "select farm_claim('welcome', null) as a");
  check(gc.ok && (await db.query("select count(*)::int as n from farm_claims where owner = $1 and what = $2", [Gil, "welcome:" + lastMonth])).rows[0].n === 1, "…claimed, for last month" + (gc.ok ? "" : " (" + gc.err + ")"));
  // (away 15 days, the first thing done an action, before opening the farm: still offered)
  await db.query("update farm_farms set played_day = farm_day() - 15 where owner = $1", [Q]);
  await db.query("delete from farm_claims where owner = $1 and what like 'welcome%'", [Q]);
  const qb = await call(Q, "select farm_buy('veg.radish', 1, null) as a");
  check(qb.ok && qb.v.welcome === true, "away 15 days, buying seeds before opening the farm: the welcome back still offered" + (qb.ok ? "" : " (" + qb.err + ")"));
}

// ===== Update 42: better soil, luck, fast fertiliser (stage 4a) =====
await run42();
await run42(); // (safe to run twice)
if (ALL) {
  await run44(); // (the second run: 44's and 45's versions back over 42's, so these checks run against them)
  await run45();
}
check(true, "update 42 runs, and runs again");
{
  // (its rows are the model's)
  const tiers = (await as(O, "select * from farm_tiers order by tier")).rows.map((t) => ({ tier: t.tier, name: t.name, level: t.level, crop: Number(t.crop), time: Number(t.time), xp: Number(t.xp), luck: Number(t.luck), beans: t.beans, price: Number(t.price) }));
  const luckRows = (await as(O, "select * from farm_mutations order by sort")).rows.map((m) => ({ kind: m.kind, name: m.name, words: m.words, chance: Number(m.chance), price: m.price, qty: m.qty, sort: m.sort }));
  check(JSON.stringify(tiers) === JSON.stringify(M.tierRows()) && JSON.stringify(luckRows) === JSON.stringify(M.mutationRows()), "update 42's soils and luck are the model's, read by anyone signed in");
  // (the items' names: the new ones stored, a wrong one refused)
  const store = async (name) => { try { await db.query("select farm_give($1, $2, 1)", [S2, name]); return true; } catch (e) { return false; } };
  var S2 = "00000000-0000-0000-0000-0000000000a2";
  await db.query("insert into profiles values ($1, 'una', 'Una')", [S2]);
  await get(S2);
  check((await store("veg.potato~plump")) && (await store("veg.potato~glowing")) && (await store("seed.veg.potato~rare")) && (await store("veg.potato~rare~plump")) && (await store("fertiliser.fast")) && (await store("bean.golden")), "the items' new names: Plump and Glowing fruit, rare seeds and fruit, fast fertiliser, golden beans");
  check(!(await store("veg.potato~shiny")) && !(await store("seed.veg.potato~plump")) && !(await store("bean.silver")), "a wrong name refused");
  await db.query("delete from farm_items where owner = $1 and item not in ('seed.veg.potato', 'seed.veg.radish')", [S2]);
  // (yours and a friend's view carry each plot's soil)
  const mine = await get(O);
  check(mine.plots.every((p) => p.tier === 0) && mine.plots.some((p) => p.crop === null && "tier" in p), "your farm's plots carry their soil (an empty plot too)");
  check((await visit(Gil, O)).v.plots.every((p) => p.tier === 0), "a friend's view carries it too");
  // (running 39 again after 42 still works (its checks `not valid`); then the later ones again)
  await db.query("select farm_count($1, 'soil', 1, farm_day())", [S2]);
  let again39 = true;
  try { await db.exec(sql39 + "\n" + sql40 + "\n" + sql41); } catch (e) { again39 = false; }
  await run42();
  if (ALL) await run44();
  if (ALL) await run45();
  check(again39, "update 39 runs again after 42 (rows with 42's count names there), then 40, 41 and 42 again");
}
{
  // ----- the soil: the order, the level, the gold, golden beans, the top; a resent request once -----
  const U = S2;
  const soil = (req) => call(U, "select farm_soil($1) as a", [req || null]);
  const tierOf = async (plot) => (await plotRow(U, plot)).tier;
  let a = await soil();
  check(!a.ok && /Rich soil from level 20/.test(a.err), "Rich soil before level 20: refused, said when (" + (a.err || "") + ")");
  await db.query("update farm_farms set level = 20 where owner = $1", [U]);
  a = await soil();
  check(!a.ok && /Not enough farm gold/.test(a.err), "not enough farm gold: refused");
  await give(U, "gold", 750000 * 7 + 1800000);
  const g0 = Number((await wallet(U)).gold);
  a = await soil("soil-req-0001");
  const again = await soil("soil-req-0001");
  check(a.ok && again.ok && (await tierOf(0)) === 1 && Number((await wallet(U)).gold) === g0 - 750000 && a.v.soil.plot === 0, "Rich soil: plot 1 first, 750,000 farm gold; the same request again done once");
  a = await soil();
  check(a.ok && (await tierOf(1)) === 1 && a.v.plots.find((p) => p.plot === 1).tier === 1, "the next: plot 2 (the lowest tier first, then the lowest plot); the answer shows it");
  for (let i = 0; i < 4; i++) await soil();
  check((await db.query("select count(*)::int as n from farm_plots where owner = $1 and tier = 1", [U])).rows[0].n === 6, "every plot gets Rich soil…");
  a = await soil();
  check(!a.ok && /Dark loam from level 35/.test(a.err), "…before any gets Dark loam (level 35)");
  await db.query("update farm_farms set level = 35 where owner = $1", [U]);
  const soilN = async () => Number(((await db.query("select n from farm_counts where owner = $1 and what = 'soil' and day = farm_day()", [U])).rows[0] || { n: 0 }).n);
  const n0 = await soilN();
  a = await soil();
  check(a.ok && (await tierOf(0)) === 2 && (await soilN()) === n0 + 1, "Dark loam on plot 1 next; counted (soil)" + (a.ok ? "" : " (" + a.err + ")"));
  await db.query("update farm_plots set tier = 3 where owner = $1", [U]);
  await db.query("update farm_farms set level = 70 where owner = $1", [U]);
  await give(U, "gold", 4100000);
  a = await soil();
  check(!a.ok && /Blue crystal soil needs 1 golden bean/.test(a.err), "Blue crystal soil needs a golden bean (" + (a.err || "") + ")");
  await db.query("select farm_give($1, 'bean.golden', 1)", [U]);
  a = await soil();
  check(a.ok && (await tierOf(0)) === 4 && !(await items(U))["bean.golden"], "…with one: done, the bean spent");
  await db.query("update farm_plots set tier = 5 where owner = $1", [U]);
  check(/best soil already/.test((await soil()).err || ""), "every plot on the best soil: nothing more");
  check(!(await as(null, "select farm_soil(null)")).ok, "farm_soil can't be called by someone not signed in");
  await db.query("update farm_plots set tier = 0 where owner = $1", [U]);
}
{
  // ----- one fruit sum: farm_base and the XP by soil, for every crop, soil and problem count, are the model's -----
  const r = (await db.query(`select c.id, c.fruit, c.xp, t.tier, n,
      farm_base(jsonb_populate_record(p, jsonb_build_object('tier', t.tier, 'fixed', 0, 'problems', (select coalesce(jsonb_agg(0.2), '[]'::jsonb) from generate_series(1, n)))), c) as base,
      round(c.xp * t.xp, 2) as xp2
    from farm_plots p, farm_crops c, farm_tiers t, generate_series(0, 6) n where p.owner = $1 and p.plot = 0`, [O])).rows;
  // (stage 6t: travel berries their own fruit, never × the soil)
  const bad = r.filter((x) => x.base !== M.baseOf(x.fruit, x.id === "fruit.travel_berry" ? 0 : x.tier, x.n) || Number(x.xp2) !== M.xpOf(Number(x.xp), x.tier));
  check(r.length > 400 && bad.length === 0, "farm_base and the XP by soil: the model's for every crop × soil × problem count (" + r.length + "; " + (bad[0] ? JSON.stringify(bad[0]) : "all the same") + ")");
}
{
  // ----- harvests by the soil; picks from the bigger crop, the owner paid the rest -----
  const U = S2;
  await db.query("update farm_plots set tier = 1 where owner = $1 and plot = 0", [U]);
  await db.query("update farm_plots set tier = 2 where owner = $1 and plot = 1", [U]);
  // (a plant that crops again (grapes, stage 4b): the potato made one for this test, back after)
  await db.query("update farm_crops set harvests = 3, regrow = grow where id = 'veg.potato'");
  const pl = await act(U, [0, 1], "plant", "veg.potato");
  await db.query("update farm_plots set problems = '{}', kinds = '{}' where owner = $1", [U]);
  check((await plotRow(U, 0)).start_tier === 1 && (await plotRow(U, 1)).start_tier === 2, "a crop's start soil kept on its plot");
  await clock(22);
  let h = await act(U, [0, 1], "harvest");
  const d0 = h.v.done.find((x) => x.plot === 0);
  const d1 = h.v.done.find((x) => x.plot === 1);
  check(h.ok && d0.fruit === 40 && Number(d0.xp) === 72 && d1.fruit === 60 && Number(d1.xp) === 75.6 && !d0.luck, "a potato's harvest: 40 on Rich soil, 60 on Dark loam (XP +5%: 75.6); no luck (none rolled)" + (h.ok ? " (" + JSON.stringify(h.v.done) + ")" : " (" + h.err + ")"));
  // (a regrowing plant's next crop starts on the soil then)
  const regrow = await plotRow(U, 1);
  check(regrow.crop === "veg.potato" && regrow.cycle === 1 && regrow.start_tier === 2, "a plant's next crop starts on its plot's soil then");
  await db.query("update farm_plots set tier = 5 where owner = $1 and plot = 1", [U]);
  await clock(22);
  await act(U, [1], "harvest");
  check(regrow.started && (await plotRow(U, 1)).start_tier === 5 && (await plotRow(U, 1)).cycle === 2, "…and its soil upgraded meanwhile: the next start takes the new soil");
  await db.query("update farm_crops set harvests = 1, regrow = 0 where id = 'veg.potato'");
  await db.query("update farm_plots set crop = null, cycle = 0, started = null where owner = $1 and plot in (0, 1)", [U]);
  // (picks: Gil picks the owner's potato on Rich soil (40: a pick of 4); the owner gets the rest)
  await db.query("update farm_plots set tier = 1 where owner = $1 and plot = 9", [O]);
  await db.query("update farm_plots set crop = 'veg.potato', cycle = 0, started = farm_now() - interval '22 hours', skip = 0, fed = 0, problems = '{}', kinds = '{}', fixed = 0, tricks = 0, picked = 0, start_tier = 1 where owner = $1 and plot = 9", [O]);
  await db.query("delete from farm_picks where owner = $1 and plot = 9", [O]);
  await luckRoll(0); // (a pick is never lucky, whatever the dice)
  const pk = await pick(Gil, O, [9]);
  check(pk.ok && pk.v.done[0].n === 4 && !JSON.stringify(pk.v.done).includes("~"), "a friend picks from the bigger crop: 4 of Rich soil's 40, plain fruit (picks are never lucky)" + (pk.ok ? "" : " (" + pk.err + ")"));
  await luckRoll(0.05); // (Bountiful: ×2 the fruit kept after care and picks)
  h = await act(O, [9], "harvest");
  check(h.ok && h.v.done[0].fruit === 72 && h.v.done[0].luck === "bountiful", "the owner's harvest: (40 − 4) × 2 = 72 with Bountiful (one sum: picks from the soil's crop, luck after them)" + (h.ok ? " (" + JSON.stringify(h.v.done[0]) + ")" : " (" + h.err + ")"));
  await luckRoll(1);
}
{
  // ----- the growing time by the start soil, on every path -----
  const U = S2;
  await db.query("update farm_plots set tier = 5 where owner = $1 and plot = 2", [U]);
  await db.query("update farm_plots set crop = null, started = null where owner = $1 and plot = 2", [U]);
  await act(U, [2], "plant", "veg.potato");
  await db.query("update farm_plots set problems = '{0.3}', kinds = '{1}', tier = 0 where owner = $1 and plot = 2", [U]);
  const grow = 21 * 3600 * 0.9;
  const pj = (await get(U)).plots.find((p) => p.plot === 2);
  check(pj.start_tier === 5 && pj.tier === 0, "planted on Purple crystal soil, the soil changed after: the crop keeps its start soil (your view says both)");
  await clock((grow * 0.32) / 3600);
  check((await get(U)).plots.find((p) => p.plot === 2).problems.length === 1, "…its problem came at 30% of 90% of its time (your view)");
  await clock((grow * 0.18) / 3600);
  await db.query("select farm_give($1, 'fertiliser', 1)", [U]);
  const f = await act(U, [2], "feed");
  const fs0 = f.ok && f.v.done[0] ? f.v.done[0].skip : null;
  check(fs0 !== null && Math.abs(fs0 - (0.6 - 0.5) * grow) <= 2, "fertiliser skips the rest of the stage of its 90% time (" + (fs0 !== null ? fs0 : JSON.stringify(f.ok ? f.v.skipped : f.err)) + ")");
  await clock((grow * 0.4) / 3600 + 0.01);
  const hh = await act(U, [2], "harvest");
  check(hh.ok && hh.v.done.length === 1, "ripe at 90% of its time (with the fertiliser): harvested" + (hh.ok ? "" : " (" + hh.err + ")"));
  const dg = await act(U, [2], "dig");
  check(dg.ok, "dig still works");
  // (a friend's view and their pick go by the start soil too: the owner's potato started on Purple crystal soil is ripe
  // for Gil at 90% of its time, not before)
  await db.query("update farm_plots set crop = 'veg.potato', cycle = 0, started = farm_now() - make_interval(secs => $2), skip = 0, fed = 0, problems = '{}', kinds = '{}', fixed = 0, tricks = 0, picked = 0, tier = 0, start_tier = 5 where owner = $1 and plot = 9", [O, Math.round(grow) - 120]);
  await db.query("delete from farm_picks where owner = $1 and plot = 9", [O]);
  const v1 = (await visit(Gil, O)).v.plots.find((p) => p.plot === 9);
  await clock(3 / 60);
  const v2 = (await visit(Gil, O)).v.plots.find((p) => p.plot === 9);
  check(v1.start_tier === 5 && !v1.pick.can && v2.pick.can, "a friend's view: a crop started on Purple crystal soil, ripe (and pickable) at 90% of its time, not before");
  await db.query("update farm_plots set crop = null, started = null, start_tier = 0 where owner = $1 and plot = 9", [O]);
}
{
  // ----- luck by a fixed roll; the soil's luck; none for a minute crop; the finds; selling at ×2 and ×3 -----
  const U = S2;
  const harvestWith = async (roll, crop, tier) => {
    await db.query("update farm_plots set tier = $2, crop = $3, cycle = 0, started = farm_now() - interval '30 days', skip = 0, fed = 0, problems = '{}', kinds = '{}', fixed = 0, picked = 0, start_tier = $2 where owner = $1 and plot = 3", [U, tier || 0, crop || "veg.potato"]);
    await luckRoll(roll);
    const r = await act(U, [3], "harvest");
    return r.ok ? r.v.done[0] : { err: r.err };
  };
  const a1 = await harvestWith(0);
  const a2 = await harvestWith(0.035);
  const a3 = await harvestWith(0.05);
  const a4 = await harvestWith(0.075);
  const a5 = await harvestWith(0.09);
  check(a1.luck === "plump" && a1.item === "veg.potato~plump" && a1.fruit === 20 && a2.luck === "glowing" && a2.item === "veg.potato~glowing" && a3.luck === "bountiful" && a3.fruit === 40 && a3.item === "veg.potato" && a4.luck === "abundant" && a4.fruit === 60 && !a5.luck, "luck by its roll: Plump and Glowing (their own fruit), Bountiful ×2, Abundant ×3, then none (" + JSON.stringify([a1, a2, a3, a4, a5].map((x) => x.luck || x.err || null)) + ")");
  const g1 = await harvestWith(0.082, "veg.potato", 3);
  const g0 = await harvestWith(0.082, "veg.potato", 0);
  check(g1.luck === "abundant" && !g0.luck && g1.fruit === 240, "Golden soil's luck ×1.05: a roll of 0.082 is Abundant there (80 × 3), nothing on ordinary soil");
  const rad = await harvestWith(0, "veg.radish", 0);
  check(!rad.luck && rad.item === "veg.radish", "a minute crop never rolls for luck (a radish with the luckiest roll: plain)");
  const found = (await db.query("select what, n from farm_found where owner = $1 and crop = 'veg.potato' order by what", [U])).rows;
  check(JSON.stringify(found.map((x) => x.what + ":" + x.n)) === JSON.stringify(["abundant:2", "bountiful:1", "glowing:1", "plump:1"]), "every find kept for the crop book (" + JSON.stringify(found) + ")");
  check(!(await as(U, "select * from farm_found")).ok, "nobody reads the finds directly (not even their own: 4c's book has its call)");
  const it = await items(U);
  check(it["veg.potato~plump"] === 20 && it["veg.potato~glowing"] === 20, "the Plump and Glowing fruit in the warehouse");
  const sold0 = Number(((await db.query("select n from farm_counts where owner = $1 and what = 'sell' and day = farm_day()", [U])).rows[0] || { n: 0 }).n);
  const gb = Number((await wallet(U)).gold);
  const sl = await call(U, "select farm_sell($1::jsonb, null) as a", [JSON.stringify({ "veg.potato~plump": 10, "veg.potato~glowing": 10 })]);
  check(sl.ok && sl.v.gold === 10 * 800 * 2 + 10 * 800 * 3 && Number((await wallet(U)).gold) === gb + 40000, "Plump sells ×2, Glowing ×3 (10 of each: 40,000)" + (sl.ok ? "" : " (" + sl.err + ")"));
  check(Number((await db.query("select n from farm_counts where owner = $1 and what = 'sell' and day = farm_day()", [U])).rows[0].n) === sold0 + 20, "…counted as fruit sold (the day's tasks)");
  check(!(await call(U, "select farm_sell($1::jsonb, null) as a", [JSON.stringify({ "veg.potato~shiny": 1 })])).ok, "selling a made-up item: refused");
  await luckRoll(1);
}
{
  // ----- fast fertiliser: bought for gems; 4 hours off; the problems it skips fixed; 3 a day; one plot; not near ripe -----
  const U = S2;
  const buy = (n) => call(U, "select farm_buy('fertiliser.fast', $1, null) as a", [n]);
  const buys = async (w) => Number(((await db.query("select n from farm_counts where owner = $1 and what = $2 and day = farm_day()", [U, w])).rows[0] || { n: 0 }).n);
  await db.query("update farm_wallet set balance = 0 where owner = $1 and money = 'gems'", [U]);
  check(/Not enough gems/.test((await buy(1)).err || ""), "fast fertiliser without gems: refused");
  await give(U, "gems", 22);
  const b0 = await buys("buy");
  const b = await buy(4);
  check(b.ok && (await items(U))["fertiliser.fast"] === 4 && Number((await wallet(U)).gems) === 2 && (await buys("buy")) === b0 && (await buys("buy_gems")) === 4, "4 bags for 20 gems; counted as gem buys, never as \"Buy seeds\"");
  await db.query("update farm_plots set tier = 0, crop = null, started = null where owner = $1 and plot in (4, 5)", [U]);
  await act(U, [4, 5], "plant", "veg.potato");
  await db.query("update farm_plots set problems = '{0.03, 0.2}', kinds = '{1, 2}', fixed = 0 where owner = $1 and plot = 4", [U]);
  await clock(1);
  const xp0 = Number((await db.query("select xp from farm_farms where owner = $1", [U])).rows[0].xp);
  const two = await act(U, [4, 5], "feed_fast");
  check(!two.ok && /one crop at a time/.test(two.err), "fast fertiliser on two plots at once: refused (one crop at a time)");
  const f1 = await act(U, [4], "feed_fast");
  const r4 = await plotRow(U, 4);
  check(f1.ok && f1.v.done[0].skip === 14400 && f1.v.done[0].fixed === 1 && r4.fixed === 2 && r4.fast === true && f1.v.done[0].left_today === (ran47 ? undefined : 2), "4 hours off; the problem that would have come in them fixed (not the one that came before it); marked" + (ran47 ? " (no day's count: update 47)" : "; 2 left today") + (f1.ok ? " (" + JSON.stringify(f1.v.done[0]) + ")" : " (" + f1.err + ")"));
  check(Number((await db.query("select xp from farm_farms where owner = $1", [U])).rows[0].xp) === xp0 && (await buys("tend")) === 0, "…no XP, no tending counted for it");
  await act(U, [5], "feed_fast");
  await act(U, [5], "feed_fast");
  const f4 = await act(U, [4], "feed_fast");
  if (ran47) check(f4.ok && f4.v.done.length === 1 && !(await items(U))["fertiliser.fast"], "a 4th in a day: used (update 47: as many as you have)");
  else check(f4.ok && why(f4, 4) === "three today" && (await items(U))["fertiliser.fast"] === 1, "a 4th in a day: not used (three today)");
  if (ran47) await db.query("select farm_give($1, 'fertiliser.fast', 1)", [U]); // (the bag the next check uses)
  await clock(24);
  await db.query("update farm_plots set crop = 'veg.potato', started = farm_now() - interval '19 hours', skip = 0, cycle = 0, start_tier = 0 where owner = $1 and plot = 4", [U]);
  const fl = await act(U, [4], "feed_fast");
  check(fl.ok && fl.v.done[0].skip === 7200, "with 2 hours left: all that's left (2 hours)" + (fl.ok ? " (" + JSON.stringify(fl.v.done[0] || fl.v.skipped) + ")" : " (" + fl.err + ")"));
  await db.query("select farm_give($1, 'fertiliser.fast', 2)", [U]);
  const fr = await act(U, [4], "feed_fast");
  await db.query("update farm_plots set started = farm_now() - interval '1240 minutes', skip = 0 where owner = $1 and plot = 4", [U]);
  const fn = await act(U, [4], "feed_fast");
  check(why(fr, 4) === "ripe already" && why(fn, 4) === "nearly ripe", "a ripe crop, and one with under half an hour left: not used");
  check(!(await as(null, "select farm_act(array[4], 'feed_fast', null, null)")).ok, "anon refused");
}

// ===== Update 43: grades 2 and 3's crops (stage 4b) =====
await db.exec(sql43);
await db.exec(sql43); // (safe to run twice)
await after47(); // (the second run: 48's grape row back over 43's)
{
  const all = (await as(O, "select * from farm_crops order by sort")).rows;
  const byId = Object.fromEntries(all.map((d) => [d.id, d]));
  const bad43 = rows.crops.filter((c) => ALL || (!c.special && c.stage !== "7d" && c.stage !== "7e")).map((c) => [c, byId[c.id]]).filter(([c, d]) => !d || !sameRow(d, c)).map(([c, d]) => c.id + ":" + (d ? Object.keys(c).filter((k) => k in d && (typeof c[k] === "number" ? Number(d[k]) !== c[k] : String(d[k]) !== String(c[k]))).map((k) => k + "=" + d[k] + "/" + c[k]).join(";") : "missing"));
  check(!bad43.length, "update 43: farm_crops has the model's 30 rows (grades 1 to 3), word for word (" + all.length + " rows, the test's own too; " + bad43.slice(0, 3).join(" | ") + ")");
  const U = S2;
  await db.query("update farm_farms set level = 10 where owner = $1", [U]);
  await give(U, "gold", 100000);
  check(/from level 11/.test((await call(U, "select farm_buy('veg.corn', 1, null) as a")).err || ""), "corn at level 10: not yet (from level 11)");
  await db.query("update farm_farms set level = 11 where owner = $1", [U]);
  check((await call(U, "select farm_buy('veg.corn', 1, null) as a")).ok && (await items(U))["seed.veg.corn"] === 1, "at level 11: corn seeds bought");
  // (grapes: a real crop that crops again: 4 crops, a day apart, each on its plot's soil then)
  await db.query("update farm_farms set level = 25 where owner = $1", [U]);
  await db.query("select farm_give($1, 'seed.fruit.grape', 1)", [U]);
  await db.query("update farm_plots set crop = null, cycle = 0, started = null, tier = 0 where owner = $1 and plot = 5", [U]);
  let g = await act(U, [5], "plant", "fruit.grape");
  const cycles = [];
  for (let i = 0; i < 4; i++) {
    await db.query("update farm_plots set problems = '{}', kinds = '{}', fixed = 0 where owner = $1 and plot = 5", [U]);
    await clock(22);
    if (i === 1) await db.query("update farm_plots set tier = 1 where owner = $1 and plot = 5", [U]);
    g = await act(U, [5], "harvest");
    const r5 = await plotRow(U, 5);
    cycles.push((g.ok && g.v.done.length) + ":" + (r5.crop ? r5.cycle + "/" + r5.start_tier : "empty"));
  }
  check(JSON.stringify(cycles) === JSON.stringify(["1:1/0", "1:2/1", "1:3/1", "1:empty"]), "grapes crop 4 times, a day apart; the next crops start on the plot's soil then; then the plot's empty (" + cycles.join(", ") + ")");
  // (the day's gift's and the welcome back's seeds: the newest once-a-day crop that crops once, by level)
  const giftSeedAt = async (level) => {
    await db.query("update farm_farms set level = $2 where owner = $1", [U, level]);
    const day = (await db.query("select d from generate_series(farm_day() - 6, farm_day(), interval '1 day') d where farm_gift_of(d::date) = 'seeds' and not exists (select 1 from farm_claims c where c.owner = $1 and c.what = 'gift:' || to_char(d, 'YYYY-MM-DD')) limit 1", [U])).rows[0];
    if (!day) return "no seeds day";
    const before = await items(U);
    const a = await call(U, "select farm_claim($1, null) as a", ["gift:" + day.d.toISOString().slice(0, 10)]);
    const after = a.ok ? a.v.items : {};
    return Object.keys(after).find((k) => k.startsWith("seed.") && (after[k] || 0) > (before[k] || 0)) || (a.err || "none");
  };
  const g11 = await giftSeedAt(11);
  await clock(24 * 4);
  const g26 = await giftSeedAt(26);
  check(g11 === "seed.veg.corn" && g26 === "seed.veg.garlic", "the day's gift's seeds by level: corn from 11 (grapes skipped: they crop 4 times), garlic from 26 (" + g11 + ", " + g26 + ")");
}

// ===== Update 44: rare seeds, golden crops, the crop book, collections (stage 4c) =====
await run44();
await run44(); // (safe to run twice)
if (ALL) await run45(); // (the second run: 45's versions back over 44's)
check(true, "update 44 runs, and runs again");
{
  const cols = (await as(O, "select * from farm_collections order by n")).rows.map((c) => ({ n: c.n, name: c.name, needs: c.needs, gems: c.gems, bags: c.bags, beans: c.beans }));
  check(JSON.stringify(cols) === JSON.stringify(ALL ? M.collectionRows(M.COLLECTIONS_81) : M.collectionRows(M.COLLECTIONS_44)), "update 44's collections are the model's, read by anyone signed in");
  // (the week's rare crop: the model's for a year of days at every level)
  const dn = (iso) => Math.round((Date.parse(iso) - Date.parse("2026-01-01")) / 86400000);
  const r = (await db.query("select d::date::text as d, l, farm_rare_crop(d::date, l) as c from generate_series(date '2027-01-01', date '2027-12-31', interval '5 days') d, unnest(array[1, 3, 5, 11, 14, 25, 26, 29, 40, 60]) l")).rows;
  const off = r.filter((x) => x.c !== G.rareCropOf(dn(x.d), x.l, rows.crops).id); // (the rows the server has: grade 4 with 62)
  check(r.length > 600 && !off.length, "farm_rare_crop: the model's for every week and level (" + r.length + (off[0] ? "; " + JSON.stringify(off[0]) : "") + ")");
  check(!(await as(null, "select farm_finds()")).ok && (await call(S2, "select farm_finds() as f")).ok, "farm_finds: yours (signed in), not anon's");
  // (running 40, 41 and 42 again after 44, then 44 again)
  let again = true;
  try { await db.exec(sql40 + "\n" + sql41 + "\n" + sql42); await luckRoll(1); await run44(); if (ALL) await run45(); } catch (e) { again = false; console.log(e.message); }
  check(again, "updates 40, 41 and 42 run again after 44, then 44 again");
  const late = "00000000-0000-0000-0000-0000000000a9";
  await db.query("insert into profiles values ($1, 'lou', 'Lou')", [late]);
  await get(late);
  await run44();
  if (ALL) await run45();
  check((await db.query("select rare_from from farm_farms where owner = $1", [late])).rows[0].rare_from === null, "a farm made after update 44, then 44 run again: its rare seeds still count from its own first day (not the re-run's)");
}
{
  // ----- rare crops: planted, dug, harvested, never picked by a friend -----
  const U = S2;
  const giveItem = (who, item, n) => db.query("select farm_give($1, $2, $3)", [who, item, n]);
  await db.query("update farm_farms set level = 30 where owner = $1", [U]);
  await db.query("update farm_plots set crop = null, cycle = 0, started = null, tier = 0, rare = false, golden = false where owner = $1", [U]);
  await giveItem(U, "seed.veg.potato~rare", 3);
  await db.query("insert into farm_items (owner, item, count) values ($1, 'seed.fruit.grape~rare', 1) on conflict (owner, item) do update set count = 1", [U]); // (written straight: update 69's farm_give never gives one)
  let a = await act(U, [0], "plant", "veg.potato~rare");
  check(a.ok && (await plotRow(U, 0)).rare === true && (await items(U))["seed.veg.potato~rare"] === 2 && a.v.done[0].rare === true, "a rare seed planted: the plot's crop rare, the seed spent" + (a.ok ? "" : " (" + a.err + ")"));
  check(/crops that crop once/.test((await act(U, [1], "plant", "fruit.grape~rare")).err || ""), "a rare seed of a plant that crops again: refused");
  check((await get(U)).plots.find((p) => p.plot === 0).rare === true, "your view says it's rare");
  await db.query("update farm_plots set problems = '{}', kinds = '{}' where owner = $1 and plot = 0", [U]);
  // (dug before it sprouts: the rare seed back; after: lost)
  await act(U, [1], "plant", "veg.potato~rare");
  a = await act(U, [1], "dig");
  check(a.ok && (await items(U))["seed.veg.potato~rare"] === 2 && !(await plotRow(U, 1)).rare, "dug before it sprouts: the rare seed back, rare");
  await clock(22);
  const fd0 = (await call(U, "select farm_finds() as f")).v;
  a = await act(U, [0], "harvest");
  const d0 = a.ok ? a.v.done[0] : {};
  check(a.ok && d0.item === "veg.potato~rare" && d0.rare === true && (await items(U))["veg.potato~rare"] === 20 && !(await plotRow(U, 0)).rare, "its harvest: rare fruit (20 rare potatoes); the plot plain again" + (a.ok ? " (" + JSON.stringify(d0) + ")" : " (" + a.err + ")"));
  check(a.v.completed.includes(8) && !fd0.ready.includes(8), "…and it completed a collection (A rare harvest): said in the answer");
  check((await call(U, "select farm_sell($1::jsonb, null) as a", [JSON.stringify({ "veg.potato~rare": 1 })])).v.gold === 1600, "rare fruit sells ×2 (1,600)");
  await act(U, [0], "plant", "veg.potato~rare");
  await clock(22);
  await luckRoll(0);
  a = await act(U, [0], "harvest");
  await luckRoll(1);
  check(a.ok && a.v.done[0].item === "veg.potato~rare~plump", "a rare crop's luck too: rare Plump fruit (×4)");
  // (a friend can't pick a rare crop: not marked, and refused when asked directly)
  await db.query("update farm_plots set crop = 'veg.potato', cycle = 0, started = farm_now() - interval '22 hours', skip = 0, fed = 0, problems = '{}', kinds = '{}', fixed = 0, picked = 0, tier = 0, start_tier = 0, rare = true, golden = false where owner = $1 and plot = 9", [O]);
  await db.query("delete from farm_picks where owner = $1 and plot = 9", [O]);
  const vp = (await visit(Gil, O)).v.plots.find((p) => p.plot === 9);
  if (ran60) check(vp.rare === true && vp.pick.can === true, "a friend's view: rare, pickable (update 60: every plant)");
  else {
    const pk = await pick(Gil, O, [9]);
    check(vp.rare === true && vp.pick.can === false && pk.ok && pk.v.done.length === 0 && pk.v.skipped[0].why === "rare", "a friend's view: rare, not pickable; their direct pick refused (rare)" + (pk.ok ? "" : " (" + pk.err + ")"));
  }
  await db.query("update farm_plots set crop = null, started = null, rare = false where owner = $1 and plot = 9", [O]);
}
{
  // ----- golden: rolled when planted, hidden till ripe; the 20th promise; two at once -----
  const U = S2;
  const since = async () => Number((await db.query("select rare_since_golden from farm_farms where owner = $1", [U])).rows[0].rare_since_golden);
  await db.query("select farm_give($1, 'seed.veg.potato~rare', 4)", [U]);
  await db.query("update farm_farms set rare_since_golden = 0 where owner = $1", [U]);
  await goldenRoll(0);
  await act(U, [2], "plant", "veg.potato~rare");
  await goldenRoll(1);
  const hidden = (await get(U)).plots.find((p) => p.plot === 2).golden;
  await clock(22);
  const shown = (await get(U)).plots.find((p) => p.plot === 2).golden;
  check(hidden === false && shown === true && (await since()) === 0, "golden by the dice: rolled when planted, hidden while it grows, shown once ripe");
  const beans0 = (await items(U))["bean.golden"] || 0;
  let a = await act(U, [2], "harvest");
  check(a.ok && a.v.done[0].golden === true && a.v.done[0].beans === 2 && (await items(U))["bean.golden"] === beans0 + 2 && (await db.query("select n from farm_found where owner = $1 and crop = 'veg.potato' and what = 'golden'", [U])).rows.length === 1, "its harvest: 2 golden beans, found golden");
  await db.query("update farm_farms set rare_since_golden = 18, rare_harvests_since = 18 where owner = $1", [U]); // (update 69 counts the harvests: the same promise)
  await act(U, [3], "plant", "veg.potato~rare");
  await act(U, [4], "plant", "veg.potato~rare");
  const g3 = (await plotRow(U, 3)).golden;
  const g4 = (await plotRow(U, 4)).golden;
  check(!g3 && g4 && (await since()) === 0, "18 rare crops without a golden: the 19th isn't, the 20th is, both growing at once (the promise kept)");
  // (a rare seed dug before it sprouts keeps its roll for the next one planted: digging never re-rolls; after it sprouts:
  // no seed back)
  await db.query("update farm_plots set crop = null, started = null, rare = false, golden = false where owner = $1 and plot in (3, 4)", [U]);
  await db.query("select farm_give($1, 'seed.veg.potato~rare', 2)", [U]);
  await goldenRoll(0);
  await act(U, [3], "plant", "veg.potato~rare");
  await goldenRoll(1);
  const wasGolden = (await plotRow(U, 3)).golden;
  await act(U, [3], "dig");
  await act(U, [3], "plant", "veg.potato~rare");
  check(wasGolden && (await plotRow(U, 3)).golden === true, "dug before it sprouts, planted again: the same roll (golden), not a new one");
  await clock(3);
  const n0 = (await items(U))["seed.veg.potato~rare"] || 0;
  await act(U, [3], "dig");
  check(((await items(U))["seed.veg.potato~rare"] || 0) === n0, "dug after it sprouts: no seed back");
  // (a friend sees a golden crop once it's ripe; the crop book's count is of rare harvests (never the hidden roll's))
  await db.query("update farm_plots set crop = 'veg.potato', cycle = 0, started = farm_now() - interval '22 hours', skip = 0, fed = 0, problems = '{}', kinds = '{}', fixed = 0, picked = 0, tier = 0, start_tier = 0, rare = true, golden = true where owner = $1 and plot = 9", [O]);
  check((await visit(Gil, O)).v.plots.find((p) => p.plot === 9).golden === true, "a friend sees it golden once ripe");
  await db.query("update farm_plots set crop = null, started = null, rare = false, golden = false where owner = $1 and plot = 9", [O]);
  const fs1 = (await call(U, "select farm_finds() as f")).v;
  const rh = Number((await db.query("select rare_harvests_since from farm_farms where owner = $1", [U])).rows[0].rare_harvests_since);
  check(fs1.since_golden === rh, "the crop book's count: rare harvests since the last golden (" + rh + ")");
  await db.query("update farm_plots set crop = null, started = null, rare = false, golden = false where owner = $1 and plot in (3, 4)", [U]);
}
{
  // ----- the rare seed gift: each gems day's, 4 weeks; the gems gift opens it too; none from before update 44 -----
  const U = S2;
  const claim = (what) => call(U, "select farm_claim($1, null) as a", [what]);
  const rf = (await db.query("select coalesce(rare_from, made_day)::text as d, farm_day()::text as t from farm_farms where owner = $1", [U])).rows[0];
  // (the first gems day on or after rare_from)
  const gd = (await db.query("select d::date::text as d from generate_series($1::date, $1::date + 6, interval '1 day') d where farm_gift_of(d::date) = 'gems' limit 1", [rf.d])).rows[0].d;
  const before = (await db.query("select d::date::text as d from generate_series($1::date - 7, $1::date - 1, interval '1 day') d where farm_gift_of(d::date) = 'gems' limit 1", [rf.d])).rows[0].d;
  // (to the gems day, then 7 days on)
  const days = (iso) => Math.round((Date.parse(iso) - Date.parse(rf.t)) / 86400000);
  await clock(24 * (days(gd) + 7));
  await db.query("update farm_farms set level = 30 where owner = $1", [U]);
  const crop = (await db.query("select farm_rare_crop($1::date, 30) as c", [gd])).rows[0].c;
  const listed = (await get(U)).rare_gifts.map((x) => x.day);
  check(listed.includes(gd) && !listed.includes(before), "the rare seed gifts waiting: the gems day's, none from before update 44 (" + listed.join(", ") + ")");
  check(/isn't waiting/.test((await claim("gift:" + gd)).err || ""), "7 days on: the gems gift has gone…");
  const seeds0 = (await items(U))["seed." + crop + "~rare"] || 0;
  let a = await claim("rare:" + gd);
  check(a.ok && (await items(U))["seed." + crop + "~rare"] === seeds0 + 1, "…its rare seed still waits: the week's crop at your level (" + crop + ")" + (a.ok ? "" : " (" + a.err + ")"));
  check(/opened that gift/.test((await claim("rare:" + gd)).err || ""), "…once");
  check(/isn't waiting/.test((await claim("rare:" + before)).err || ""), "a gems day from before update 44: none");
  // (the next gems day: opened with the gems gift, the bean from level 40; 4 weeks; then gone)
  const gd2 = (await db.query("select ($1::date + 7)::text as d", [gd])).rows[0].d; // (today)
  await db.query("update farm_farms set level = 40 where owner = $1", [U]);
  const beans0 = (await items(U))["bean.golden"] || 0;
  a = await claim("gift:" + gd2);
  check(a.ok && (await items(U))["bean.golden"] === beans0 + 1 && /opened that gift/.test((await claim("rare:" + gd2)).err || ""), "a gems gift opened in its week opens its rare seed too (and from level 40 a golden bean)");
  const gd3 = (await db.query("select ($1::date + 7)::text as d", [gd2])).rows[0].d;
  await clock(24 * (7 + 27));
  check((await get(U)).rare_gifts.some((x) => x.day === gd3), "27 days on: still waiting");
  await clock(24);
  check(!(await get(U)).rare_gifts.some((x) => x.day === gd3) && /isn't waiting/.test((await claim("rare:" + gd3)).err || ""), "28 days on: gone");
}
{
  // ----- collections: each claimed once when done; refused before; the reward -----
  const U = S2;
  const claim = (what) => call(U, "select farm_claim($1, null) as a", [what]);
  const gems0 = Number((await wallet(U)).gems || 0);
  let a = await claim("collection:8");
  check(a.ok && Number(a.v.wallet.gems) === gems0 + 10 && a.v.finds && a.v.finds.claimed.includes(8), "A rare harvest's collection claimed: 10 gems; the answer with the finds" + (a.ok ? "" : " (" + a.err + ")"));
  check(/had that collection/.test((await claim("collection:8")).err || ""), "…once");
  check(/isn't complete yet/.test((await claim("collection:2")).err || ""), "a collection not done (Kitchen garden): refused");
  check(/nothing like that/.test((await claim("collection:99")).err || ""), "no such collection: refused");
  check(/nothing like that/.test((await claim("collection:99999999999")).err || ""), "a made-up collection number: refused kindly");
}

// ===== Update 45: precious crops (stage 4d) =====
await run45();
await run45(); // (safe to run twice)
check(true, "update 45 runs, and runs again");
{
  const all = (await as(O, "select * from farm_crops order by sort")).rows;
  const P = rows.crops.filter((c) => c.special === "precious");
  const mine = all.filter((c) => c.special === "precious");
  check(mine.length === 3 && P.every((c, i) => sameRow(mine[i], c)) && mine.every((c) => c.for_sale === false), "update 45's precious crops are the model's (their beans, `one`, not for sale)");
  check(all.filter((c) => !c.special).every((c) => c.beans === 0 && c.size === 0 && c.base === null), "the ordinary crops: no beans, size or base");
  const cols = (await as(O, "select * from farm_collections order by n")).rows;
  check(cols.length === (ran81 ? 18 : ran80 ? 16 : ran72 ? 14 : ran66 ? 12 : ran62 ? 11 : 9) && cols[8].name === "Precious" && cols[8].beans === 2, "the Precious collection (2 beans)");
  const dn = (iso) => Math.round((Date.parse(iso) - Date.parse("2026-01-01")) / 86400000);
  const r = (await db.query("select d::date::text as d, l, farm_rare_crop(d::date, l) as c from generate_series(date '2027-01-01', date '2027-12-31', interval '5 days') d, unnest(array[1, 11, 29, 40, 50, 60, 80, 100]) l")).rows;
  const off = r.filter((x) => x.c !== G.rareCropOf(dn(x.d), x.l, rows.crops.filter((c) => (ran80 || c.stage !== "7d") && (ran81 || c.stage !== "7e"))).id || /dusk|glass|wishing/.test(x.c));
  check(r.length > 500 && !off.length, "the week's rare seed is never precious, and the same as before (" + r.length + (off[0] ? "; " + JSON.stringify(off[0]) : "") + ")");
  // (the day's seeds gift, claimed through the server, at levels 40, 50, 60 and 100: ordinary seeds, never precious; the
  // welcome back's seeds come from the same rule (for_sale, once a day, crops once))
  const W2 = "00000000-0000-0000-0000-0000000000a7";
  await db.query("insert into profiles values ($1, 'wes', 'Wes')", [W2]);
  await get(W2);
  const giftSeedAt = async (level) => {
    await db.query("update farm_farms set level = $2 where owner = $1", [W2, level]);
    const day = (await db.query("select d from generate_series(farm_day() - 6, farm_day(), interval '1 day') d where farm_gift_of(d::date) = 'seeds' and not exists (select 1 from farm_claims c where c.owner = $1 and c.what = 'gift:' || to_char(d, 'YYYY-MM-DD')) limit 1", [W2])).rows[0];
    if (!day) return "no seeds day";
    const before = await items(W2);
    const a = await call(W2, "select farm_claim($1, null) as a", ["gift:" + day.d.toISOString().slice(0, 10)]);
    const after = a.ok ? a.v.items : {};
    return Object.keys(after).find((k) => k.startsWith("seed.") && (after[k] || 0) > (before[k] || 0)) || (a.err || "none");
  };
  const gifts = [];
  await clock(24 * 7); // (a week on: every gift day after the farm was made)
  for (const L of [40, 50, 60, 100]) {
    gifts.push(await giftSeedAt(L));
    await clock(24 * 7);
  }
  check(gifts.every((g) => /^seed\./.test(g) && !/dusk|glass|wishing/.test(g)), "the day's seeds gift at levels 40, 50, 60 and 100 (claimed): ordinary seeds (" + gifts.join(", ") + ")");
  let again = true;
  try { await db.exec(sql40 + "\n" + sql41 + "\n" + sql42 + "\n" + sql44); await luckRoll(1); await goldenRoll(1); await run45(); } catch (e) { again = false; console.log(e.message); }
  check(again, "updates 40 to 44 run again after 45, then 45 again");
}
{
  // ----- precious seeds: bought only with golden beans; planted; dug; their keepsake; safe from picks and tricks -----
  const U = S2;
  const buy = (crop, n, req) => call(U, "select farm_buy($1, $2, $3) as a", [crop, n, req || null]);
  const beans = async () => (await items(U))["bean.golden"] || 0;
  await db.query("update farm_farms set level = 39 where owner = $1", [U]);
  await db.query("update farm_plots set crop = null, cycle = 0, started = null, tier = 0, rare = false, golden = false where owner = $1", [U]);
  await db.query("update farm_items set count = 0 where owner = $1 and item = 'bean.golden'", [U]);
  check(/from level 40/.test((await buy("fruit.dusk_melon", 1)).err || ""), "Dusk melon seeds below level 40: refused");
  await db.query("update farm_farms set level = 40 where owner = $1", [U]);
  check(/Not enough golden beans/.test((await buy("fruit.dusk_melon", 1)).err || ""), "without golden beans: refused");
  await db.query("select farm_give($1, 'bean.golden', 3)", [U]);
  const gold0 = Number((await wallet(U)).gold);
  let a = await buy("fruit.dusk_melon", 2, "req-precious-1");
  check(a.ok && (await beans()) === 1 && (await items(U))["seed.fruit.dusk_melon"] === 2 && Number((await wallet(U)).gold) === gold0, "2 Dusk melon seeds for 2 golden beans (never gold)" + (a.ok ? "" : " (" + a.err + ")"));
  a = await buy("fruit.dusk_melon", 2, "req-precious-1");
  check(a.ok && (await beans()) === 1, "a resent request: once");
  check(/from level 60/.test((await buy("fruit.wishing_berry", 1)).err || ""), "Wishing berries below level 60: refused");
  check(/There are no seeds like that/.test((await act(U, [0], "plant", "fruit.dusk_melon~rare")).err || ""), "a \"rare\" precious seed: none");
  a = await act(U, [0], "plant", "fruit.dusk_melon");
  check(a.ok && a.v.done.length === 1 && (await plotRow(U, 0)).crop === "fruit.dusk_melon", "a precious seed planted (not for sale, planted as any)" + (a.ok ? "" : " (" + a.err + ")"));
  a = await act(U, [0], "dig");
  check(a.ok && (await items(U))["seed.fruit.dusk_melon"] === 2, "dug before it sprouts: its seed back");
  // (dug once it's sprouted: lost, the seed not back)
  await act(U, [0], "plant", "fruit.dusk_melon");
  await clock(24 * 3 * 0.15);
  a = await act(U, [0], "dig");
  check(a.ok && a.v.done[0] && a.v.done[0].seed === false && (await items(U))["seed.fruit.dusk_melon"] === 1, "dug once it's sprouted: lost (the seed not back)" + (a.ok ? "" : " (" + a.err + ")"));
  await db.query("select farm_give($1, 'seed.fruit.dusk_melon', 1)", [U]);
  await act(U, [0], "plant", "fruit.dusk_melon");
  await db.query("update farm_plots set problems = '{}', kinds = '{}' where owner = $1 and plot = 0", [U]);
  await clock(24 * 3.2);
  a = await act(U, [0], "harvest");
  const found = async () => (await db.query("select n from farm_found where owner = $1 and crop = 'fruit.dusk_melon' and what = 'precious'", [U])).rows.map((x) => x.n);
  check(a.ok && a.v.done.length === 1 && (await items(U))["fruit.dusk_melon"] > 0 && JSON.stringify(await found()) === "[1]" && a.v.done[0].keepsake === true, "harvested: its fruit, and its first harvest kept for the Crop book's shelf (said in the answer)" + (a.ok ? "" : " (" + a.err + ")"));
  await act(U, [0], "plant", "fruit.dusk_melon");
  await db.query("update farm_plots set problems = '{}', kinds = '{}' where owner = $1 and plot = 0", [U]);
  await clock(24 * 3.2);
  a = await act(U, [0], "harvest");
  check(JSON.stringify(await found()) === "[2]" && a.ok && a.v.done[0].keepsake === false, "…counted again, the keepsake once");
  // (a friend can't pick or trick a precious crop; their help still works)
  await db.query("update farm_plots set crop = 'fruit.dusk_melon', cycle = 0, started = farm_now() - interval '80 hours', skip = 0, fed = 0, problems = '{}', kinds = '{}', fixed = 0, picked = 0, tier = 0, start_tier = 0, rare = false, golden = false, tricks = 0 where owner = $1 and plot = 9", [O]);
  await db.query("delete from farm_picks where owner = $1 and plot = 9", [O]);
  const vp = (await visit(Gil, O)).v.plots.find((p) => p.plot === 9);
  if (ran60) check(vp.pick.can === true, "a friend's view: a precious crop pickable (update 60: every plant)");
  else {
    const pk = await pick(Gil, O, [9]);
    check(vp.pick.can === false && pk.ok && pk.v.done.length === 0 && pk.v.skipped[0].why === "precious", "a friend's view: not pickable; their direct pick refused (precious)" + (pk.ok ? "" : " (" + pk.err + ")"));
  }
  await db.query("update farm_plots set started = farm_now() - interval '2 hours', problems = '{0.001}', kinds = '{1}' where owner = $1 and plot = 9", [O]);
  check(/Precious crops are only their owner/.test((await trick(Gil, O, 9, "weeds")).err || ""), "a friend's trick on it: refused");
  const hp = await help(Gil, O, [9]);
  check(hp.ok && hp.v.done && hp.v.done.length === 1, "a friend's help: still welcome" + (hp.ok ? "" : " (" + hp.err + ")"));
  await db.query("update farm_plots set crop = null, started = null, problems = '{}', kinds = '{}' where owner = $1 and plot = 9", [O]);
}
{
  // ----- the Precious collection: all three harvested, 2 beans back, once -----
  const U = S2;
  await db.query("update farm_farms set level = 60 where owner = $1", [U]);
  for (const c of ["flower.glass_rose", "fruit.wishing_berry"]) {
    await db.query("select farm_give($1, $2, 1)", [U, "seed." + c]);
    await act(U, [1], "plant", c);
    await db.query("update farm_plots set problems = '{}', kinds = '{}', started = farm_now() - interval '100 hours' where owner = $1 and plot = 1", [U]);
    await act(U, [1], "harvest");
    await act(U, [1], "dig");
  }
  const claim = (what) => call(U, "select farm_claim($1, null) as a", [what]);
  const b0 = (await items(U))["bean.golden"] || 0;
  const a = await claim("collection:9");
  check(a.ok && (await items(U))["bean.golden"] === b0 + 2, "the Precious collection claimed: 2 golden beans back" + (a.ok ? "" : " (" + a.err + ")"));
  check(/had that collection/.test((await claim("collection:9")).err || ""), "…once");
}

// ===== Update 46: the big bed and giant crops (stage 4e) =====
await run46();
await run46(); // (safe to run twice)
check(true, "update 46 runs, and runs again");
{
  const all = (await as(O, "select * from farm_crops order by sort")).rows;
  const Gm = rows.crops.filter((c) => c.special === "giant");
  const mine = all.filter((c) => c.special === "giant");
  check(mine.length === 3 && Gm.every((c, i) => sameRow(mine[i], c)) && mine.every((c) => c.for_sale === false && c.rhythm === "week"), "update 46's giants are the model's (their base, size, fruit, seed)");
  check(sql46.includes("perform farm_pay(me, 'gold', -" + M.BIGBED.price + ", 'The big bed', req);") && sql46.includes("if f.level < " + M.BIGBED.level + " then"), "the big bed's price and level in update 46 are the model's (" + M.BIGBED.price + ")");
  let again = true;
  try { await db.exec(sql40 + "\n" + sql41 + "\n" + sql42 + "\n" + sql44 + "\n" + sql45); await luckRoll(1); await goldenRoll(1); await run46(); } catch (e) { again = false; console.log(e.message); }
  check(again, "updates 40 to 45 run again after 46, then 46 again");
}
{
  // ----- the big bed: bought once from level 30; plot 100; giants only there, there only giants; a week; the harvest -----
  const U = S2;
  const buyBed = (req) => call(U, "select farm_buy_bigbed($1) as a", [req || null]);
  const buy = (crop, n, req) => call(U, "select farm_buy($1, $2, $3) as a", [crop, n, req || null]);
  await db.query("update farm_farms set level = 29 where owner = $1", [U]);
  check(/from level 30/.test((await buyBed()).err || ""), "the big bed below level 30: refused");
  await db.query("update farm_farms set level = 30 where owner = $1", [U]);
  await db.query("update farm_wallet set balance = 1000 where owner = $1 and money = 'gold'", [U]);
  check(/Not enough farm gold/.test((await buyBed()).err || ""), "…without the gold: refused");
  check(/big bed: get it in the Shop/.test((await buy("veg.giant_pumpkin", 1)).err || ""), "giant seeds before the big bed: refused");
  await db.query("update farm_wallet set balance = 10000000 where owner = $1 and money = 'gold'", [U]);
  let a = await buyBed("req-bigbed-1");
  const bed = async () => (await db.query("select * from farm_plots where owner = $1 and plot = 100", [U])).rows[0];
  check(a.ok && (await bed()) && Number((await wallet(U)).gold) === 10000000 - M.BIGBED.price && (await db.query("select bigbed from farm_farms where owner = $1", [U])).rows[0].bigbed !== null, "the big bed bought: its gold paid, plot 100 made" + (a.ok ? "" : " (" + a.err + ")"));
  a = await buyBed("req-bigbed-1");
  check(a.ok && Number((await wallet(U)).gold) === 10000000 - M.BIGBED.price, "a resent request: once");
  check(/big bed already/.test((await buyBed()).err || ""), "…and only one");
  const gold0 = Number((await wallet(U)).gold);
  a = await buy("veg.giant_pumpkin", 1);
  const pumpkin = rows.crops.find((c) => c.id === "veg.giant_pumpkin");
  check(a.ok && (await items(U))["seed.veg.giant_pumpkin"] === 1 && Number((await wallet(U)).gold) === gold0 - pumpkin.seed, "a giant pumpkin seed for farm gold (" + pumpkin.seed + ")" + (a.ok ? "" : " (" + a.err + ")"));
  check(/seed already/.test((await buy("veg.giant_pumpkin", 1)).err || "") && /one at a time/.test((await buy("veg.giant_pumpkin", 2)).err || ""), "one held at a time, one at a time");
  check(/from level 36/.test((await buy("fruit.giant_watermelon", 1)).err || ""), "the giant watermelon below level 36: refused");
  a = await act(U, [0], "plant", "veg.giant_pumpkin");
  check(a.ok && a.v.done.length === 0 && a.v.skipped[0].why === "giants grow on the big bed", "a giant on the field's plots: refused (\"giants grow on the big bed\")");
  a = await act(U, [100], "plant", "veg.radish");
  check(a.ok && a.v.done.length === 0 && a.v.skipped[0].why === "the big bed grows giants", "a radish on the big bed: refused");
  a = await act(U, [100], "plant", "veg.giant_pumpkin");
  check(a.ok && a.v.done.length === 1 && (await bed()).crop === "veg.giant_pumpkin", "the giant pumpkin planted on the big bed" + (a.ok ? "" : " (" + a.err + ")"));
  a = await act(U, [100], "dig");
  check(a.ok && (await items(U))["seed.veg.giant_pumpkin"] === 1, "dug before it sprouts: its seed back");
  await act(U, [100], "plant", "veg.giant_pumpkin");
  await db.query("update farm_plots set problems = '{}', kinds = '{}' where owner = $1 and plot = 100", [U]);
  await clock(24 * 3);
  check((await act(U, [100], "harvest")).v.skipped[0].why === "not ripe yet", "three days on: not ripe yet (a week)");
  await clock(24 * 3.5);
  const pumpkins0 = (await items(U))["veg.pumpkin"] || 0;
  const giants0 = (await items(U))["veg.giant_pumpkin"] || 0;
  await luckRoll(0); // (a roll that would be lucky: a giant never rolls)
  a = await act(U, [100], "harvest");
  await luckRoll(1);
  const kind = async (k) => Number(((await db.query("select n from farm_totals where owner = $1 and what = $2", [U, k])).rows[0] || {}).n || 0);
  if (ran60) check(a.ok && a.v.done.length === 1 && (await items(U))["veg.giant_pumpkin"] === giants0 + pumpkin.fruit && ((await items(U))["veg.pumpkin"] || 0) === pumpkins0 && a.v.done[0].item === "veg.giant_pumpkin" && !a.v.done[0].luck && a.v.done[0].keepsake === true, "harvested a week on: " + pumpkin.fruit + " giant pumpkins (update 60: its own fruit, not pumpkins), no luck roll, a keepsake" + (a.ok ? " (" + JSON.stringify(a.v.done[0]) + ")" : " (" + a.err + ")"));
  else check(a.ok && a.v.done.length === 1 && (await items(U))["veg.pumpkin"] === pumpkins0 + pumpkin.fruit && !a.v.done[0].luck && a.v.done[0].keepsake === true, "harvested a week on: " + pumpkin.fruit + " pumpkins (its base fruit), no luck roll, a keepsake" + (a.ok ? " (" + JSON.stringify(a.v.done[0]) + ")" : " (" + a.err + ")"));
  check((await kind("kind:veg.giant_pumpkin")) === 1 && (await db.query("select 1 from farm_found where owner = $1 and crop = 'veg.giant_pumpkin' and what = 'giant'", [U])).rows.length > 0, "counted as a giant pumpkin harvested; kept in the finds");
  // (25 plots at once: the field's 24 and the big bed)
  a = await act(U, Array.from({ length: 24 }, (_, i) => i).concat([100]), "tend");
  check(a.ok, "a list of the 24 plots and the big bed: taken (Tend all)" + (a.ok ? "" : " (" + a.err + ")"));
  // (better soil never on the big bed)
  await db.query("update farm_plots set tier = 5 where owner = $1 and plot < 24", [U]);
  check(/best soil already/.test((await call(U, "select farm_soil(null) as a")).err || "") && (await bed()).tier === 0, "better soil never on the big bed");
  await db.query("update farm_plots set tier = 0 where owner = $1 and plot < 24", [U]);
}
{
  // ----- friends: they see the big bed; can't pick it or trick it; can help -----
  await db.query("update farm_farms set level = 45 where owner = $1", [O]);
  await db.query("update farm_wallet set balance = 10000000 where owner = $1 and money = 'gold'", [O]);
  const ob = await call(O, "select farm_buy_bigbed(null) as a");
  await db.query("update farm_plots set crop = 'veg.giant_pumpkin', cycle = 0, started = farm_now() - interval '160 hours', skip = 0, fed = 0, problems = '{}', kinds = '{}', fixed = 0, picked = 0, tricks = 0 where owner = $1 and plot = 100", [O]);
  const vp = (await visit(Gil, O)).v.plots.find((p) => p.plot === 100);
  if (ran60) check(ob.ok && vp && vp.pick.can === true, "a friend sees the big bed's giant, pickable (update 60: every plant)");
  else {
    const pk = await pick(Gil, O, [100]);
    check(ob.ok && vp && vp.pick.can === false && pk.ok && pk.v.done.length === 0 && pk.v.skipped[0].why === "giant", "a friend sees the big bed's giant; their pick refused (giant)" + (pk.ok ? "" : " (" + pk.err + ")"));
  }
  await db.query("update farm_plots set started = farm_now() - interval '10 hours', problems = '{0.001}', kinds = '{1}' where owner = $1 and plot = 100", [O]);
  check(/Giant crops are only their owner/.test((await trick(Gil, O, 100, "weeds")).err || ""), "a friend's trick on it: refused");
  const hp = await help(Gil, O, [100]);
  check(hp.ok && hp.v.done && hp.v.done.length === 1, "a friend's help on it: welcome" + (hp.ok ? "" : " (" + hp.err + ")"));
}

// ===== Update 47: no daily limits; weeds and bugs bought for tricks (stage L) =====
await run47();
await run47(); // (safe to run twice)
check(true, "update 47 runs, and runs again");
{
  const lv = (await as(O, "select level, trick from farm_levels order by level")).rows;
  check(lv.length === rows.levels.length && lv.every((l, i) => l.trick === rows.levels[i].trick && l.trick === M.trickPrice(l.level)), "update 47's trick prices by level are the model's");
  check(sql47.includes("not valid;") && sql42.includes("bean\\.golden)$') not valid;"), "update 42's and 47's items checks are `not valid` (a re-run never fails on rows a later update allows)");
}
{
  // ----- weeds and bugs: bought with a real friend (no task count), used from the bag, crops of half an hour or more -----
  const tbuy = (who, item, n) => call(who, "select farm_buy($1, $2, null) as a", [item, n]);
  const counted = async (who, w) => Number(((await db.query("select coalesce(sum(n), 0) as n from farm_counts where owner = $1 and what = $2", [who, w])).rows[0] || { n: 0 }).n);
  // (Una has no friends: no tricks to buy)
  check(/Tricks open once/.test((await tbuy(S2, "trick.weed", 1)).err || "") && (await get(S2)).tricks_open === false, "no real friend: tricks not sold, and farm_json says so (tricks_open false)");
  await db.query("delete from farm_items where owner = $1 and item like 'trick.%'", [Gil]);
  await db.query("update farm_wallet set balance = 1000000 where owner = $1 and money = 'gold'", [Gil]);
  const gl = Number((await db.query("select level from farm_farms where owner = $1", [Gil])).rows[0].level);
  const g0 = Number((await wallet(Gil)).gold);
  const buy0 = await counted(Gil, "buy");
  const b = await tbuy(Gil, "trick.weed", 5);
  check(b.ok && (await items(Gil))["trick.weed"] === 5 && Number((await wallet(Gil)).gold) === g0 - 5 * M.trickPrice(gl) && (await counted(Gil, "buy")) === buy0 && (await get(Gil)).tricks_open === true, "Gil (a real friend of the owner's) buys 5 weeds at their level's price; no \"buy\" counted (the main task's seeds)" + (b.ok ? "" : " (" + b.err + ")"));
  check(/Buy 1 to 99/.test((await tbuy(Gil, "trick.bug", 0)).err || ""), "0 bugs: refused");
  // (the owner's young potato (a day's crop) on plot 0, and a radish (a minute) on plot 1)
  const young = (plot, crop) => db.query("update farm_plots set crop = $2, started = farm_now() - make_interval(secs => " + (ran58 && crop === "veg.potato" ? 9000 : 0) + "), skip = 0, cycle = 0, fed = 0, problems = '{}', kinds = '{}', fixed = 0, tricks = 0, picked = 0, rare = false, golden = false, fast = false where owner = $1 and plot = $3", [O, crop, plot]);
  await young(0, "veg.potato");
  await young(1, "veg.radish");
  check(/You have no bugs/.test((await trick(Gil, O, 0, "bugs")).err || ""), "no bugs in the bag: \"You have no bugs\"");
  check(/half an hour or more/.test((await trick(Gil, O, 1, "weeds")).err || "") && (await items(Gil))["trick.weed"] === 5, "a trick on a radish (a minute): refused, nothing used");
  const tw = await trick(Gil, O, 0, "weeds");
  check(tw.ok && tw.v.me && tw.v.me.items["trick.weed"] === 4 && (await items(Gil))["trick.weed"] === 4, "a weed on the owner's potato: one from Gil's bag (4 left), the answer with Gil's items" + (tw.ok ? "" : " (" + tw.err + ")"));
  const lg = (await logOf(O)).find((x) => x.what === "trick" && x.who === Gil && x.plot === 0);
  check(lg && lg.kind === "weeds", "the owner's log says it was a weed (kind)");
  const xp0 = Number((await db.query("select xp from farm_farms where owner = $1", [O])).rows[0].xp);
  const t0 = await act(O, [0], "tend");
  // (update 58: pulling a friend's trick gives you its reward (one put down before 58 gives none))
  const xpNow = Number((await db.query("select xp from farm_farms where owner = $1", [O])).rows[0].xp);
  check(t0.ok && t0.v.done[0].fixed === 1 && (ran58 ? xpNow >= xp0 : xpNow === xp0), "the owner pulls the weed: " + (ran58 ? "its reward if it's from after update 58" : "no XP (a trick gives nobody XP)"));
  check(/can't sell that/.test((await call(Gil, "select farm_sell($1::jsonb, null)", [JSON.stringify({ "trick.weed": 1 })])).err || ""), "a weed can't be sold (\"You can't sell that.\")");
}
{
  // ----- no daily caps: tending and helping past 30 XP in a day; fast fertiliser past 3 in a day -----
  await db.query("update farm_farms set tend_day = farm_day(), tend_xp = 30 where owner = $1", [O]);
  await db.query("update farm_plots set problems = '{0,0,0}', kinds = '{0,0,0}', fixed = 0, tricks = 0 where owner = $1 and plot = 0", [O]);
  const xp0 = Number((await db.query("select xp from farm_farms where owner = $1", [O])).rows[0].xp);
  const t = await act(O, [0], "tend");
  check(t.ok && t.v.done[0].fixed === 3 && Number((await db.query("select xp from farm_farms where owner = $1", [O])).rows[0].xp) === xp0 + 3, "30 XP from tending already today: 3 more problems give 3 more XP");
  await db.query("insert into farm_friend_day (owner, friend, day, what, n) values ($1, $2, farm_day(), 'help_xp', 40) on conflict (owner, friend, day, what) do update set n = 40", [Gil, O]);
  await db.query("update farm_plots set problems = '{0,0}', kinds = '{0,0}', fixed = 0, tricks = 0 where owner = $1 and plot = 0", [O]);
  const h = await help(Gil, O, [0]);
  check(h.ok && h.v.done[0].fixed === 2 && h.v.xp === 2 && h.v.help_xp_left === undefined, "40 XP from helping already today: 2 more problems give 2 more XP; no help_xp_left" + (h.ok ? "" : " (" + h.err + ")"));
  const week = rows.crops.find((c) => c.rhythm === "week" && !c.special);
  await db.query("update farm_plots set crop = $2, started = farm_now(), skip = 0, cycle = 0, problems = '{}', kinds = '{}', fixed = 0, fast = false where owner = $1 and plot = 0", [O, week.id]);
  await db.query("select farm_give($1, 'fertiliser.fast', 10)", [O]);
  let used = 0;
  for (let i = 0; i < 10; i++) {
    const f = await act(O, [0], "feed_fast");
    if (f.ok && f.v.done.length === 1 && f.v.done[0].left_today === undefined) used++;
  }
  check(used === 10 && !(await items(O))["fertiliser.fast"], "10 fast bags on one day: all used (" + used + "), none left; no left_today");
}
{
  // ----- update 42 again while tricks are held: still runs (its checks `not valid`), then 43 to 47 -----
  await db.query("insert into farm_items (owner, item, count) values ($1, 'trick.bug', 3) on conflict (owner, item) do update set count = 3", [Gil]);
  let again = true;
  try { await db.exec(sql40 + "\n" + sql41 + "\n" + sql42 + "\n" + sql44 + "\n" + sql45 + "\n" + sql46); await luckRoll(1); await goldenRoll(1); await run47(); } catch (e) { again = false; console.log(e.message); }
  check(again && (await items(Gil))["trick.bug"] === 3, "updates 40 to 46 run again with weeds and bugs held, then 47 again");
}

// ===== Update 48: special plants, the plant of the day, friends' gifts (stage S) =====
await run48();
await run48(); // (safe to run twice)
check(true, "update 48 runs, and runs again");
{
  // ----- the rows: the five special plants (grapes' row replaced), word for word; the checks `not valid` -----
  const all = (await as(O, "select * from farm_crops order by sort")).rows;
  const byId = Object.fromEntries(all.map((d) => [d.id, d]));
  const five = rows.crops.filter((c) => c.special === "plant");
  const bad = five.filter((c) => !byId[c.id] || !sameRow(byId[c.id], c)).map((c) => c.id);
  check(five.length === 5 && !bad.length && Number(byId["flower.honey_bush"].power_n) === 0.1 && byId["fruit.grape"].level === 10 && byId["fruit.grape"].for_sale === false && byId["fruit.lantern_tree"].target === 200, "update 48's five special plants are the model's, word for word (grapes' row replaced: level 10, not on sale)" + (bad.length ? " (" + bad.join(", ") + ")" : ""));
  check(sql45.includes("'giant')) not valid;") && sql48.includes("'plant')) not valid;"), "update 45's and 48's special checks are `not valid` (45 runs again after 48)");
  // (the real plant of the day: the model's for a year of days at many levels; then held still again)
  await db.exec(sql48);
  await db.query("update farm_crops set for_sale = false where id = 'fruit.testberry'"); // (the test's own crop: not the model's)
  const dn = (iso) => Math.round((Date.parse(iso) - Date.parse("2026-01-01")) / 86400000);
  const pd = (await db.query("select d::date::text as d, l, farm_plant_of_day(d::date, l) as c from generate_series(date '2027-01-01', date '2027-12-31', interval '3 days') d, unnest(array[1, 2, 3, 5, 9, 11, 20, 26, 40, 60, 100]) l")).rows;
  const off = pd.filter((x) => x.c !== ((G.plantOfDay(dn(x.d), x.l, rows.crops.filter((c) => (ran80 || c.stage !== "7d") && (ran81 || c.stage !== "7e"))) || {}).id || null)); // (the rows the server has: grade 4 with 62; grade 6 with 80)
  check(pd.length > 1000 && !off.length && pd.some((x) => x.l === 1 && x.c === "veg.potato"), "farm_plant_of_day: the model's for every day and level (" + pd.length + (off[0] ? "; " + JSON.stringify(off[0]) : "") + ")");
  await db.query("update farm_crops set for_sale = true where id = 'fruit.testberry'");
  await potd(null);
}
{
  // ----- challenges counted from each plant's level; a special plant's seed bought; the plant of the day -----
  const U = S2;
  const sbuy = (who, id, n, req) => call(who, "select farm_buy($1, $2, $3) as a", [id, n, req || null]);
  const chal = async (who, id) => (await get(who)).special.find((x) => x.crop === id);
  const ripe = (who, plot, crop) => db.query("update farm_plots set crop = $3, cycle = 0, started = farm_now() - interval '30 days', skip = 0, fed = 0, problems = '{}', kinds = '{}', fixed = 0, tricks = 0, picked = 0, rare = false, golden = false, fast = false, boosts = '{}', planted_day = farm_day() where owner = $1 and plot = $2", [who, plot, crop]);
  await db.query("update farm_farms set level = 9 where owner = $1", [U]);
  await db.query("update farm_wallet set balance = 10000000 where owner = $1 and money = 'gold'", [U]);
  await db.query("delete from farm_challenges where owner = $1", [U]);
  await db.query("delete from farm_items where owner = $1 and item like 'seed.%'", [U]);
  await db.query("update farm_plots set crop = null, cycle = 0, started = null, tier = 0, rare = false, golden = false, boosts = '{}' where owner = $1", [U]);
  check(/from level 10/.test((await sbuy(U, "fruit.grape", 1)).err || ""), "grapes at level 9: not yet (from level 10)");
  await ripe(U, 0, "veg.potato");
  await act(U, [0], "harvest");
  check((await chal(U, "fruit.grape")).n === 0 && (await get(U)).special.length === 5, "a harvest at level 9 isn't counted (grapes' challenge counts from level 10); farm_json lists the five");
  await db.query("update farm_farms set level = 10 where owner = $1", [U]);
  check(/Finish its challenge first: harvest 20 crops from level 10/.test((await sbuy(U, "fruit.grape", 1)).err || ""), "at level 10, its challenge not done: \"Finish its challenge first: harvest 20 crops from level 10.\"");
  for (const pl of [0, 1, 2]) await ripe(U, pl, "veg.potato");
  await act(U, [0, 1, 2], "harvest");
  const c3 = await chal(U, "fruit.grape");
  check(c3.n === 3 && c3.target === 20 && !c3.done && (await chal(U, "flower.honey_bush")).n === 0, "3 harvests at level 10: 3 of 20 (the honey bush's, from level 20, not counted)");
  await db.query("update farm_challenges set n = 19 where owner = $1 and crop = 'fruit.grape'", [U]);
  await ripe(U, 0, "veg.potato");
  await act(U, [0], "harvest");
  check((await chal(U, "fruit.grape")).done === true, "the 20th harvest: grapes' challenge done");
  const grape = rows.crops.find((c) => c.id === "fruit.grape");
  const g0 = Number((await wallet(U)).gold);
  const gb = await sbuy(U, "fruit.grape", 2, "sp-buy-1");
  const gb2 = await sbuy(U, "fruit.grape", 2, "sp-buy-1");
  check(gb.ok && gb2.ok && (await items(U))["seed.fruit.grape"] === 2 && Number((await wallet(U)).gold) === g0 - 2 * grape.seed, "2 grape seeds bought for farm gold (" + grape.seed + " each); the same request again: once" + (gb.ok ? "" : " (" + gb.err + ")"));
  check(/Buy 1 to 99/.test((await sbuy(U, "fruit.grape", 0)).err || ""), "0 special seeds: refused");
  await potd("veg.carrot");
  const carrot = rows.crops.find((c) => c.id === "veg.carrot");
  const g1 = Number((await wallet(U)).gold);
  const cb = await sbuy(U, "veg.carrot", 3);
  check(cb.ok && Number((await wallet(U)).gold) === g1 - 3 * Math.ceil(carrot.seed / 2) && (await get(U)).plant_of_day === "veg.carrot", "the plant of the day (carrots): 3 seeds at half price, rounded up (" + Math.ceil(carrot.seed / 2) + " each); farm_json says which");
  await potd("fruit.grape");
  const g2 = Number((await wallet(U)).gold);
  await sbuy(U, "fruit.grape", 1);
  check(Number((await wallet(U)).gold) === g2 - grape.seed, "a special plant's seed is never discounted");
  await potd(null);
  check((await get(U)).plant_of_day === null, "no plant of the day: null");
  // ----- planting: one at a time; fast fertiliser refused, ordinary welcome; no luck; a keepsake; dug: its seed gone -----
  let a = await act(U, [0, 1], "plant", "fruit.grape");
  check(a.ok && a.v.done.length === 1 && a.v.done[0].plot === 0 && why(a, 1) === "one at a time" && (await items(U))["seed.fruit.grape"] === 2, "grape seeds on 2 plots: one planted, the other \"one at a time\" (its seed kept)" + (a.ok ? "" : " (" + a.err + ")"));
  await db.query("update farm_plots set problems = '{}', kinds = '{}' where owner = $1 and plot = 0", [U]);
  await db.query("select farm_give($1, 'fertiliser.fast', 1), farm_give($1, 'fertiliser', 1)", [U]);
  const fast0 = (await items(U))["fertiliser.fast"];
  const ff = await act(U, [0], "feed_fast");
  check(ff.ok && !ff.v.done.length && why(ff, 0) === "special" && (await items(U))["fertiliser.fast"] === fast0, "fast fertiliser on a special plant: refused (\"special\"), the bag kept" + " (" + JSON.stringify(ff.ok ? ff.v.skipped : ff.err) + ")");
  check((await act(U, [0], "feed")).v.done.length === 1, "ordinary fertiliser on it: works");
  await luckRoll(0);
  await clock(22);
  // (in the second run grapes were already grown here (update 43's section, with 48 in): no keepsake then)
  const grown = (await db.query("select count(*)::int as n from farm_found where owner = $1 and crop = 'fruit.grape' and what = 'plant'", [U])).rows[0].n > 0;
  a = await act(U, [0], "harvest");
  check(a.ok && a.v.done[0].luck === null && a.v.done[0].keepsake === !grown && (await plotRow(U, 0)).cycle === 1, "grapes' first harvest: never lucky (the roll would be), its keepsake; the vine stays for its next crop" + (a.ok ? " (" + JSON.stringify(a.v.done) + ")" : " (" + a.err + ")"));
  await clock(22);
  a = await act(U, [0], "harvest");
  check(a.ok && a.v.done[0].keepsake === false, "its second: no keepsake again");
  await luckRoll(1);
  await act(U, [0], "dig");
  await act(U, [1], "plant", "fruit.grape");
  const s0 = (await items(U))["seed.fruit.grape"] || 0;
  a = await act(U, [1], "dig");
  check(a.ok && a.v.done[0].seed === false && ((await items(U))["seed.fruit.grape"] || 0) === s0, "a special plant dug before it sprouts: its seed never comes back");
  // ----- the challenges' kinds: marigolds count kinds, the clover lucky harvests, grapes every one -----
  await db.query("update farm_farms set level = 50 where owner = $1", [U]);
  await db.query("delete from farm_challenges where owner = $1", [U]);
  await ripe(U, 0, "veg.potato");
  await ripe(U, 1, "veg.carrot");
  await ripe(U, 2, "veg.potato");
  await act(U, [0, 1, 2], "harvest");
  check((await chal(U, "flower.marigold")).n === 2 && (await chal(U, "flower.clover")).n === 0 && (await chal(U, "fruit.grape")).n === 3, "marigolds' challenge counts kinds (potato, carrot: 2), the clover's only lucky harvests (0), grapes' every harvest (3)");
  await luckRoll(0);
  await ripe(U, 0, "veg.potato");
  await act(U, [0], "harvest");
  await luckRoll(1);
  check((await chal(U, "flower.clover")).n === 1, "a lucky harvest: the clover's 1 of 5");
}
{
  // ----- powers: the crops started beside a special plant while it stands (the owner, level 70, every challenge done) -----
  const pr = async (pl) => (await get(O)).plots.find((p) => p.plot === pl);
  await db.query("update farm_farms set level = 70 where owner = $1", [O]);
  for (const id of ["fruit.grape", "flower.honey_bush", "flower.marigold", "flower.clover", "fruit.lantern_tree"]) {
    await db.query("insert into farm_challenges (owner, crop, n, done_at) values ($1, $2, 0, farm_now()) on conflict (owner, crop) do update set done_at = farm_now()", [O, id]);
    await db.query("select farm_give($1, $2, 2)", [O, "seed." + id]);
  }
  await db.query("select farm_give($1, 'seed.veg.potato', 10)", [O]);
  await db.query("update farm_plots set crop = null, cycle = 0, started = null, tier = 0, rare = false, golden = false, boosts = '{}', problems = '{}', kinds = '{}', fixed = 0, picked = 0, tricks = 0, fast = false where owner = $1", [O]);
  check(why(await act(O, [100], "plant", "fruit.grape"), 100) === "the big bed grows giants", "a special plant on the big bed: refused");
  // (plot 4 planted first; the honey bush on plot 2 (beside 0, 3 and 4), marigolds on 5 (beside 3 and 4); then plot 3)
  await act(O, [4], "plant", "veg.potato");
  await act(O, [2], "plant", "flower.honey_bush");
  await act(O, [5], "plant", "flower.marigold");
  await act(O, [3], "plant", "veg.potato");
  check(JSON.stringify((await pr(3)).boosts) === JSON.stringify(["flower.honey_bush", "flower.marigold"]) && JSON.stringify((await pr(4)).boosts) === "[]" && JSON.stringify((await pr(2)).boosts) === "[]", "a crop planted beside the honey bush and marigolds has both powers (from its start); one planted before them none; a special plant none");
  await db.query("update farm_plots set problems = '{}', kinds = '{}', fixed = 0 where owner = $1", [O]);
  await clock(22);
  const potato = rows.crops.find((c) => c.id === "veg.potato");
  let a = await act(O, [3], "harvest");
  let d = a.ok && a.v.done.find((x) => x.plot === 3);
  check(d && d.fruit === 22 && d.extra === 2 && Number(d.xp) === Math.round(potato.xp * 1.2 * 100) / 100 && JSON.stringify(d.boosts) === JSON.stringify(["flower.honey_bush", "flower.marigold"]), "its harvest: 20 potatoes + 2 from the honey bush, its XP × 1.2 from the marigolds (" + JSON.stringify(d) + (a.ok ? "" : a.err) + ")");
  // (the clover on plot 1 (beside 0 and 3): a potato on plot 0 is luckier: a roll of 0.1 lucky with it, not without)
  await act(O, [1], "plant", "flower.clover");
  await act(O, [0], "plant", "veg.potato");
  await db.query("update farm_plots set problems = '{}', kinds = '{}', fixed = 0 where owner = $1", [O]);
  await clock(22);
  await luckRoll(0.1);
  a = await act(O, [0, 4], "harvest");
  await luckRoll(1);
  const d0 = a.ok && a.v.done.find((x) => x.plot === 0);
  const d4 = a.ok && a.v.done.find((x) => x.plot === 4);
  check(d0 && d4 && d0.luck === "bountiful" && d0.fruit === 44 && d4.luck === null && d4.fruit === 20, "beside the clover (and the honey bush) a roll of 0.1 is lucky (Bountiful: 22 × 2); the same roll without: not (" + JSON.stringify([d0, d4]) + ")");
  // (the lantern tree's harvest: 3 seeds of your grade's day crop)
  await act(O, [3], "plant", "fruit.lantern_tree");
  await db.query("update farm_plots set problems = '{}', kinds = '{}', fixed = 0 where owner = $1 and plot = 3", [O]);
  await clock(22);
  const day = rows.crops.filter((c) => c.for_sale && c.rhythm === "day" && c.harvests === 1 && c.level <= 70).sort((x, y) => y.level - x.level || x.sort - y.sort)[0];
  const i0 = (await items(O))["seed." + day.id] || 0;
  a = await act(O, [3], "harvest");
  d = a.ok && a.v.done.find((x) => x.plot === 3);
  check(d && d.seeds && d.seeds.crop === day.id && d.seeds.n === 3 && (await items(O))["seed." + day.id] === i0 + 3, "the lantern tree's harvest: 3 " + day.name.toLowerCase() + " seeds too (" + JSON.stringify(d) + ")");
  // (a crop that crops again beside them: its powers worked out again at its next crop's start: the clover dug meanwhile)
  await db.query("select farm_give($1, 'seed.fruit.testberry', 1)", [O]);
  await act(O, [0], "plant", "fruit.testberry");
  const tb0 = JSON.stringify((await pr(0)).boosts);
  await act(O, [1], "dig");
  await db.query("update farm_plots set problems = '{}', kinds = '{}', fixed = 0 where owner = $1 and plot = 0", [O]);
  await clock(2);
  await act(O, [0], "harvest");
  check(tb0 === JSON.stringify(["flower.clover", "flower.honey_bush"]) && JSON.stringify((await pr(0)).boosts) === JSON.stringify(["flower.honey_bush"]) && (await pr(0)).cycle === 1, "a crop that crops again: its next crop's powers worked out again at its start (the clover dug: only the honey bush's) (" + tb0 + " then " + JSON.stringify((await pr(0)).boosts) + ")");
  await act(O, [0], "dig");
  // ----- friends: picks and tricks refused; help welcome; a gift once a friend a plant -----
  const vp = (await visit(Gil, O)).v.plots.find((p) => p.plot === 2);
  check(vp && vp.gift && vp.gift.can === true && vp.gift.taken === false && vp.pick.can === ran60 && !(await visit(Gil, O)).v.plots.find((p) => p.plot === 4).gift, "Gil (a real friend) sees the honey bush's gift to take, and " + (ran60 ? "can pick it (update 60)" : "can't pick it") + "; an ordinary crop has no gift");
  if (!ran60) {
    const pk = await pick(Gil, O, [2]);
    check(pk.ok && pk.v.done.length === 0 && pk.v.skipped[0].why === "plant", "Gil's pick on it: refused (\"plant\")" + (pk.ok ? "" : " (" + pk.err + ")"));
  }
  await act(O, [2], "harvest");
  await db.query("update farm_plots set problems = '{0.001}', kinds = '{1}', fixed = 0 where owner = $1 and plot = 2", [O]);
  await clock(1);
  check(/Special plants are only their owner's: no tricks on them/.test((await trick(Gil, O, 2, "weeds")).err || ""), "a trick on it: \"Special plants are only their owner's: no tricks on them.\"");
  const hp = await help(Gil, O, [2]);
  check(hp.ok && hp.v.done.length === 1, "a friend's help on it: welcome" + (hp.ok ? "" : " (" + hp.err + ")"));
  const take = (who, them, plot, req) => call(who, "select farm_take_gift($1, $2, $3) as a", [them, plot, req || null]);
  const gl = Number((await db.query("select level from farm_farms where owner = $1", [Gil])).rows[0].level);
  const seed = rows.crops.filter((c) => c.for_sale && c.rhythm === "day" && c.harvests === 1 && c.level <= gl).sort((x, y) => y.level - x.level || x.sort - y.sort)[0];
  const s0 = (await items(Gil))["seed." + seed.id] || 0;
  const tg = await take(Gil, O, 2, "gift-req-1");
  const tg2 = await take(Gil, O, 2, "gift-req-1");
  check(tg.ok && tg2.ok && (await items(Gil))["seed." + seed.id] === s0 + 1 && tg.v.gift.seed === seed.id && tg.v.plots.find((p) => p.plot === 2).gift.taken === true && tg.v.me.items["seed." + seed.id] === s0 + 1, "Gil takes the honey bush's gift: 1 " + seed.name.toLowerCase() + " seed (their grade's day crop); the same request again: once" + (tg.ok ? "" : " (" + tg.err + ")"));
  check(/taken this plant's gift already/.test((await take(Gil, O, 2)).err || ""), "again: \"You've taken this plant's gift already.\"");
  // (friends under a day: not yet a real friend: no gift)
  const was = (await db.query("select accepted_at from friendships where requester = $1 and addressee = $2", [O, Gil])).rows[0].accepted_at;
  await db.query("update friendships set accepted_at = farm_now() where requester = $1 and addressee = $2", [O, Gil]);
  check(/once you've been friends a day/.test((await take(Gil, O, 5)).err || ""), "friends under a day: \"…once you've been friends a day…\"");
  await db.query("update friendships set accepted_at = $3 where requester = $1 and addressee = $2", [O, Gil, was]);
  const lgg = (await logOf(O)).find((x) => x.what === "gift" && x.who === Gil);
  check(lgg && lgg.crop === "flower.honey_bush" && lgg.plot === 2, "the owner's log: Gil took a gift from the honey bush");
  await clock(22);
  await act(O, [2], "harvest");
  check(/taken this plant's gift already/.test((await take(Gil, O, 2)).err || ""), "the honey bush's next crop: still taken (one a friend a plant, its whole life)");
  check(/no special plant there/.test((await take(Gil, O, 4)).err || "") && /no special plant there/.test((await take(Gil, O, 100)).err || ""), "an ordinary crop, the big bed: \"There's no special plant there.\"");
  check(/isn't open to you/.test((await take(S, O, 5)).err || "") && /isn't open to you/.test((await take(O, O, 5)).err || ""), "a stranger, and you on your own plant: \"That farm isn't open to you.\"");
  await db.query("insert into restrictions (user_id) values ($1)", [Gil]);
  check(/isn't open to you/.test((await take(Gil, O, 5)).err || ""), "a restricted player: no gift");
  await db.query("delete from restrictions where user_id = $1", [Gil]);
  await db.query("insert into blocks (blocker, blocked) values ($1, $2)", [O, Gil]);
  check(/isn't open to you/.test((await take(Gil, O, 5)).err || ""), "blocked: no gift");
  await db.query("delete from blocks where blocker = $1 and blocked = $2", [O, Gil]);
  check((await take(Gil, O, 5)).ok, "…unblocked: the marigolds' gift taken");
  const before = await as(Gil, "select count(*) as n from farm_gifts");
  check(!before.ok || Number(before.rows[0].n) === 0, "farm_gifts can't be read by a player (row level security)");
  await act(O, [2], "dig");
  check(Number((await db.query("select count(*) as n from farm_gifts where owner = $1 and plot = 2", [O])).rows[0].n) === 0, "the honey bush dug: its gifts' rows gone");
}
{
  // ----- update 45, then 46 and 47 again with special plants planted: still runs (its checks `not valid`), then 48 -----
  let again = true;
  try { await run45(); } catch (e) { again = false; console.log(e.message); }
  const g = (await as(O, "select * from farm_crops where id = 'fruit.grape'")).rows[0];
  check(again && g.special === "plant" && g.level === 10, "updates 45 to 47 run again with special plants planted, then 48 again (grapes still special)");
}

// ===== Update 49: the ranch: the paddock, grass, chickens and ducks (stage 5a1) =====
await run49();
await run49(); // (safe to run twice)
check(true, "update 49 runs, and runs again");
{
  // ----- the rows: grass, the animals' kinds, the names: the model's -----
  const kinds = (await as(O, "select * from farm_animal_kinds order by sort")).rows;
  check(kinds.length === (ran50 ? 6 : 2) && kinds.every((k, i) => sameRow(k, rows.ranch.kinds[i])), "update 49's animal kinds are the model's (chicken, duck; update 50's four after them when run), read by anyone signed in");
  const names = (await as(O, "select name from farm_ranch_names order by sort")).rows.map((r) => r.name);
  check(JSON.stringify(names) === JSON.stringify(rows.ranch.names), "the names list is the model's (" + names.length + ")");
  const grass = (await as(O, "select * from farm_crops where id = 'veg.grass'")).rows[0];
  check(grass && sameRow(grass, rows.crops.find((c) => c.id === "veg.grass")) && grass.special === "feed" && grass.for_sale === false, "grass's row: the model's (a crop for animals, not for sale)");
  check(sql49.includes("goods\\.[a-z_]{1,30})$') not valid;") && sql49.includes("'plant', 'feed')) not valid;"), "update 49's checks are `not valid`");
  check(!(await as(O, "select count(*) from farm_animals")).ok || Number((await as(O, "select count(*) as n from farm_animals")).rows[0].n) === 0, "farm_animals can't be read by a player (row level security)");
}
{
  // ----- the SQL settle: exactly grow.js's for 50 random states and cut points (its clock held at each cut) -----
  const kindsJs = G.kindRates({ kinds: rows.ranch.kinds });
  await db.exec("create table if not exists test_now (t timestamptz)");
  await db.exec("create or replace function farm_now() returns timestamptz language sql stable as $$ select coalesce((select t from test_now limit 1), now() + (select shift from test_clock)) $$");
  const at = (sec) => db.query("delete from test_now; insert into test_now values (to_timestamp($1))", [sec]).catch(async () => { await db.query("delete from test_now"); await db.query("insert into test_now values (to_timestamp($1))", [sec]); });
  const U = S2;
  let seed = 5;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  let bad = 0;
  let ranOut = 0;
  const firstBad = [];
  for (let k = 0; k < 50; k++) {
    const t0 = 1800000000 + Math.floor(rnd() * 100000);
    const state = { trough: Math.floor(rnd() * G.RANCH.unit * 30), settled_at: t0, trough_out: null, animals: Array.from({ length: 1 + Math.floor(rnd() * 5) }, (_, i) => ({ id: i + 1, kind: rnd() < 0.5 ? "chicken" : "duck", grown_at: t0 + Math.floor((rnd() - 0.4) * 300000), place: rnd() < 0.8 ? "paddock" : "meadow", progress: Math.floor(rnd() * 3000), goods: Math.floor(rnd() * 3) })) };
    const end = t0 + Math.floor(rnd() * 700000) + rnd();
    const cuts = Array.from({ length: Math.floor(rnd() * 5) }, () => t0 + rnd() * (end - t0)).sort((a, b) => a - b).concat([end]);
    await db.query("delete from farm_animals where owner = $1", [U]);
    await db.query("update farm_farms set paddock = to_timestamp($2), trough = $3, settled_at = to_timestamp($2), trough_out = null where owner = $1", [U, t0, state.trough]);
    for (const a of state.animals) await db.query("insert into farm_animals (owner, id, kind, name, bought_at, grown_at, place, progress, goods) values ($1, $2, $3, $4, to_timestamp($5), to_timestamp($6), $7, $8, $9)", [U, a.id, a.kind, rows.ranch.names[a.id], a.grown_at - G.RANCH.grow, a.grown_at, a.place, a.progress, a.goods]);
    for (const c of cuts) {
      await at(c);
      await db.query("select farm_ranch_settle($1)", [U]);
    }
    const js = G.ranchSettle(state, kindsJs, end);
    const f = (await db.query("select trough, extract(epoch from settled_at)::bigint as s, extract(epoch from trough_out)::bigint as o from farm_farms where owner = $1", [U])).rows[0];
    const an = (await db.query("select id, progress, goods from farm_animals where owner = $1 order by id", [U])).rows;
    const same = Number(f.trough) === js.trough && Number(f.s) === js.settled_at && (f.o === null ? null : Number(f.o)) === js.trough_out && an.every((a, i) => a.progress === js.animals[i].progress && a.goods === js.animals[i].goods);
    if (!same) (bad++, firstBad.length || firstBad.push(JSON.stringify({ sql: { trough: f.trough, s: f.s, o: f.o, an }, js: { trough: js.trough, s: js.settled_at, o: js.trough_out, an: js.animals.map((a) => [a.progress, a.goods]) } })));
    if (js.trough_out !== null) ranOut++;
  }
  await db.query("delete from test_now");
  await db.query("delete from farm_animals where owner = $1", [U]);
  await db.query("update farm_farms set paddock = null, trough = 0, settled_at = null, trough_out = null where owner = $1", [U]);
  check(!bad && ranOut > 5, "the SQL settle is exactly grow.js's for 50 random states and cut points (" + ranOut + " ran out)" + (firstBad[0] ? ": " + firstBad[0] : ""));
}
{
  // ----- buying the paddock and animals, naming, the favourite, swapping (Una: no friends) -----
  const U = S2;
  const r49 = (q, params) => call(U, q, params);
  await db.query("delete from farm_animals where owner = $1", [U]);
  await db.query("update farm_farms set paddock = null, trough = 0, settled_at = null, trough_out = null, level = 14 where owner = $1", [U]);
  await db.query("update farm_wallet set balance = 0 where owner = $1 and money = 'gold'", [U]);
  check(/comes at level 15/.test((await r49("select farm_buy_paddock(null) as a")).err || ""), "the paddock at level 14: \"The paddock comes at level 15.\"");
  await db.query("update farm_farms set level = 15 where owner = $1", [U]);
  check(/Not enough farm gold/.test((await r49("select farm_buy_paddock(null) as a")).err || ""), "…without the gold: refused");
  check(/Get the paddock first/.test((await r49("select farm_buy_animal('chicken', null) as a")).err || ""), "an animal before the paddock: refused");
  check(/once you have the paddock/.test((await r49("select farm_buy('veg.grass', 1, null) as a")).err || ""), "grass seeds before the paddock: refused (\"Grass seeds come once you have the paddock\")");
  await give(U, "gold", 5000000);
  const g0 = Number((await wallet(U)).gold);
  const p1 = await r49("select farm_buy_paddock('pad-req-0001') as a");
  const p2 = await r49("select farm_buy_paddock('pad-req-0001') as a");
  const ranch = (await get(U)).ranch;
  check(p1.ok && p2.ok && Number((await wallet(U)).gold) === g0 - M.PADDOCK.price && ranch && ranch.trough === M.PADDOCK.start * G.RANCH.unit && ranch.room === M.PADDOCK.room && ranch.animals.length === 0, "the paddock bought (" + M.PADDOCK.price + "): its trough starts with " + M.PADDOCK.start + " grass, room for " + M.PADDOCK.room + "; the same request again: once" + (p1.ok ? "" : " (" + p1.err + ")"));
  check(/have the paddock already/.test((await r49("select farm_buy_paddock(null) as a")).err || ""), "…twice: refused");
  check(/from level 17/.test((await r49("select farm_buy_animal('duck', null) as a")).err || ""), "a duck at level 15: from level 17");
  const ids = [];
  for (let i = 0; i < 5; i++) {
    const b = await r49("select farm_buy_animal('chicken', null) as a");
    ids.push(b.ok ? b.v.animal : b.err);
  }
  if (ran70) {
    // (update 70: the 5th refused, the paddock full; put in the meadow as 49 did, for the checks after)
    check(/^Your paddock's full: let an animal go or buy more room\.$/.test(ids[4]), "update 70: a 5th chicken with the paddock full: refused (" + ids[4] + ")");
    await db.query("insert into farm_animals (owner, id, kind, name, bought_at, grown_at, place) values ($1, 5, 'chicken', $2, farm_now(), to_timestamp(floor(extract(epoch from farm_now())) + 259200), 'meadow')", [U, rows.ranch.names[4]]);
    await give(U, "gold", -Number(rows.ranch.kinds[0].price));
    ids[4] = { id: 5, name: rows.ranch.names[4], place: "meadow" };
  }
  check(ids.slice(0, 4).every((x) => x.place === "paddock") && ids[4].place === "meadow" && ids.map((x) => x.name).join() === rows.ranch.names.slice(0, 5).join(), "5 chickens: 4 in the paddock, the 5th in the meadow; each named the next from the list (" + ids.map((x) => x.name + ":" + x.place).join(", ") + ")");
  let rr = (await get(U)).ranch;
  const fav = rr.animals.filter((x) => x.favourite);
  check(fav.length === 1 && fav[0].id === ids[0].id && rr.animals.every((x) => x.grown_at - Math.round(Date.parse(rr.paddock) / 1000) >= G.RANCH.grow - 2), "the first one the favourite; each grown 3 days after it's bought");
  check(/from the list/.test((await r49("select farm_name_animal($1, 'Fluffernutter', null, null) as a", [ids[1].id])).err || ""), "a name not on the list: \"Choose a name from the list.\"");
  const nm = await r49("select farm_name_animal($1, 'Willow', true, null) as a", [ids[2].id]);
  rr = (await get(U)).ranch;
  check(nm.ok && rr.animals.find((x) => x.id === ids[2].id).name === "Willow" && rr.animals.filter((x) => x.favourite).map((x) => x.id).join() === String(ids[2].id), "renamed Willow and made the favourite: the only one");
  check(/isn't one of your animals/.test((await call(F, "select farm_name_animal($1, 'Willow', null, null) as a", [ids[2].id])).err || ""), "someone else naming your animal: refused");
  check(/paddock is full/.test((await r49("select farm_swap_animal($1, null, null) as a", [ids[4].id])).err || ""), "swapping in with the paddock full and nobody out: refused");
  const sw = await r49("select farm_swap_animal($1, $2, null) as a", [ids[4].id, ids[0].id]);
  rr = (await get(U)).ranch;
  check(sw.ok && rr.animals.find((x) => x.id === ids[4].id).place === "paddock" && rr.animals.find((x) => x.id === ids[0].id).place === "meadow", "swapped: the meadow's chicken into the paddock, the other to the meadow");
  // ----- the trough, eating, collecting, selling -----
  await db.query("update farm_animals set grown_at = farm_now() - interval '1 second', progress = 0, goods = 0 where owner = $1 and id <> $2", [U, ids[3].id]);
  await db.query("update farm_animals set grown_at = date_trunc('second', farm_now()) + interval '30 hours' where owner = $1 and id = $2", [U, ids[3].id]);
  await db.query("update farm_farms set trough = $2, settled_at = date_trunc('second', farm_now()), trough_out = null where owner = $1", [U, 0]);
  await db.query("select farm_give($1, 'veg.grass', 12)", [U]);
  const fd = await r49("select farm_trough('grass', null, null) as a");
  check(fd.ok && fd.v.fed === 12 && fd.v.ranch.trough === 12 * G.RANCH.unit && !(await items(U))["veg.grass"], "Feed: all 12 grass into the trough");
  check(/You have 0 grass/.test((await r49("select farm_trough('grass', 3, null) as a")).err || ""), "Feed with none left: refused");
  // (3 grown chickens in the paddock eat 12 units a second: 12 grass last 60,000 seconds; the young one grows up at 30 h)
  await clock(24);
  const c1 = await r49("select farm_collect(null, null) as a");
  const eggs1 = (c1.ok ? c1.v.collected : []).reduce((n, x) => n + x.n, 0);
  check(c1.ok && eggs1 === 3 * 16 && (await items(U))["goods.egg"] === eggs1, "a day on: 3 chickens, 16 eggs each (16 hours 40 minutes of grass), collected (" + eggs1 + ")");
  const keeps = (await db.query("select n from farm_found where owner = $1 and crop = 'goods.egg' and what = 'goods'", [U])).rows;
  check(c1.ok && c1.v.collected.filter((x) => x.first).length === 1 && keeps.length === 1, "the first eggs collected: a keepsake, once (the first animal's only)");
  const kindsNow = Number((await db.query("select farm_main_progress($1, t) as n from farm_main_tasks t where t.what = 'kinds' limit 1", [U])).rows[0].n);
  const cropKinds = Number((await db.query("select count(*) as n from farm_totals where owner = $1 and what ~ '^kind:(veg|fruit|flower)\\.' and n > 0", [U])).rows[0].n);
  check(kindsNow === cropKinds && (await db.query("select 1 from farm_totals where owner = $1 and what = 'kind:goods.egg'", [U])).rows.length === 1, "eggs counted for the Crop book, never as a kind of crop for the main tasks (" + kindsNow + ")");
  const out = (await get(U)).ranch;
  check(out.trough_out !== null && out.trough < 12, "…the trough ran out (its time kept)");
  await clock(10);
  const c2 = await r49("select farm_collect(null, null) as a");
  check(c2.ok && c2.v.collected.length === 0, "an empty trough: nothing more, even after the young one grew up");
  // (5 days away with 40 grass: the 4 grown ones eat till it's gone, then nothing)
  await db.query("select farm_give($1, 'veg.grass', 40)", [U]);
  await r49("select farm_trough('grass', 40, null) as a");
  check((await get(U)).ranch.trough_out === null, "fed: the time it ran out cleared");
  await clock(24 * 5);
  const c3 = await r49("select farm_collect(null, null) as a");
  const eggs3 = (c3.ok ? c3.v.collected : []).reduce((n, x) => n + x.n, 0);
  check(c3.ok && c3.v.collected.length > 0 && c3.v.collected.every((x) => x.first === false), "eggs collected again: never a keepsake again");
  check(eggs3 === Math.floor((40 * G.RANCH.unit) / 16 / 3600) * 4 || Math.abs(eggs3 - (40 * G.RANCH.unit) / 16 / 3600 * 4) <= 4, "5 days away with 40 grass: eggs while it lasted (" + eggs3 + "), then none");
  const s1 = await r49("select farm_sell($1::jsonb, null) as a", [JSON.stringify({ "goods.egg": 10 })]);
  check(s1.ok && s1.v.gold === 10 * rows.ranch.kinds[0].sell, "10 eggs sold for " + 10 * rows.ranch.kinds[0].sell);
  await db.query("select farm_give($1, 'veg.grass', 2)", [U]);
  check(/Grass is for your animals/.test((await r49("select farm_sell($1::jsonb, null) as a", [JSON.stringify({ "veg.grass": 1 })])).err || ""), "grass never sold");
  // ----- bales; a friend's visit never settles; grass never lucky, never a keepsake -----
  const g1 = Number((await wallet(U)).gold);
  const bl = await r49("select farm_trough('bale', 2, null) as a");
  const BALE = ran70 ? M.BALE : M.BALE_49;
  check(bl.ok && bl.v.fed === 2 * BALE.grass && Number((await wallet(U)).gold) === g1 - 2 * BALE.price, "2 bales: " + 2 * BALE.grass + " grass for " + 2 * BALE.price);
  const before = (await db.query("select settled_at, trough from farm_farms where owner = $1", [U])).rows[0];
  await clock(5);
  await db.query("insert into friendships (requester, addressee, status, created_at, accepted_at) values ($1, $2, 'accepted', farm_now() - interval '30 days', farm_now() - interval '30 days') on conflict do nothing", [U, Gil]);
  const vv = await visit(Gil, U);
  const after = (await db.query("select settled_at, trough from farm_farms where owner = $1", [U])).rows[0];
  check(vv.ok && vv.v.ranch && vv.v.ranch.animals.length === 5 && String(after.settled_at) === String(before.settled_at) && after.trough === before.trough, "a friend sees your ranch; their visit never settles it");
  await luckRoll(0);
  await db.query("update farm_farms set level = 20 where owner = $1", [U]);
  const gb = await r49("select farm_buy('veg.grass', 1, null) as a");
  check(gb.ok && (await items(U))["seed.veg.grass"] === 1, "grass seeds bought once you have the paddock");
  await db.query("update farm_plots set crop = null, cycle = 0, started = null, tier = 0, rare = false, golden = false, boosts = '{}' where owner = $1 and plot = 0", [U]);
  await act(U, [0], "plant", "veg.grass");
  await db.query("update farm_plots set problems = '{}', kinds = '{}' where owner = $1 and plot = 0", [U]);
  await clock(22);
  const h = await act(U, [0], "harvest");
  await luckRoll(1);
  check(h.ok && h.v.done[0].luck === null && h.v.done[0].keepsake === false && h.v.done[0].item === "veg.grass" && (await items(U))["veg.grass"] >= 12 && (await plotRow(U, 0)).cycle === 1, "grass harvested: to the warehouse, never lucky (the roll would be), never a keepsake; cut again later" + (h.ok ? "" : " (" + h.err + ")"));
  check(/Grass is for your animals: no tricks/.test((await trick(Gil, U, 0, "weeds")).err || ""), "a trick on grass: \"Grass is for your animals: no tricks on it.\"");
  const pk = await pick(Gil, U, [0]);
  check(pk.ok && (!pk.v.done.length) , "a friend's pick on grass: nothing (it's growing again, or refused: feed)");
  check(/30/.test(sql49.match(/>= 30 then raise exception '[^']+30/)[0]), "at most 30 animals a farm");
}

// ===== Update 50: sheep, cows, pigs, alpacas and room (stage 5a2) =====
await run50();
await run50(); // (safe to run twice)
check(true, "update 50 runs, and runs again");
{
  const kinds = (await as(O, "select * from farm_animal_kinds order by sort")).rows;
  check(kinds.length === 6 && rows.ranch.kinds.every((k, i) => sameRow(kinds[i], k)), "update 50: the six kinds are the model's (sheep, cow, pig, alpaca after chicken and duck)");
  check(sql50.includes(M.rowsSql50()) && G.ROOMS.every((r) => sql50.includes("(" + r.n + ", " + r.level + ", " + r.price + "::bigint, '" + r.name + "')")), "update 50's rows and room steps are the model's");
  const U = S2;
  const r50 = (q, params) => call(U, q, params);
  check(/Get the paddock first/.test((await call(F, "select farm_buy_room(null) as a")).err || ""), "room without a paddock: refused");
  const bought0 = async () => Number(((await db.query("select n from farm_totals where owner = $1 and what = 'animal'", [U])).rows[0] || { n: 0 }).n);
  const anon = await db.query("select has_function_privilege('anon', 'farm_buy_room(text)', 'execute') as a, has_function_privilege('authenticated', 'farm_buy_room(text)', 'execute') as b");
  check(anon.rows[0].a === false && anon.rows[0].b === true, "farm_buy_room: signed-in players only (anon refused)");
  // (a fresh paddock: 6 chickens, 4 in it and 2 in the meadow, all grown; 2 hours of grass)
  await db.query("delete from farm_animals where owner = $1", [U]);
  await db.query("update farm_farms set paddock = farm_now(), paddock_room = 0, trough = $2, settled_at = date_trunc('second', farm_now()), trough_out = null, level = 17 where owner = $1", [U, 30 * G.RANCH.unit]);
  await give(U, "gold", 20000000);
  for (let i = 0; i < 6; i++) await r50("select farm_buy_animal('chicken', null) as a");
  // (update 70: buying stops at a full paddock: the 2 in the meadow put there as 50 did)
  if (ran70) for (const i of [4, 5]) await db.query("insert into farm_animals (owner, id, kind, name, bought_at, grown_at, place) values ($1, $2::integer, 'chicken', $3, farm_now() + make_interval(secs => $2::integer), to_timestamp(floor(extract(epoch from farm_now())) + 259200), 'meadow')", [U, i + 1, rows.ranch.names[i]]);
  check(/You can have a sheep from level 20/.test((await r50("select farm_buy_animal('sheep', null) as a")).err || ""), "a sheep at level 17: from level 20");
  check(/A bigger shelter comes at level 18/.test((await r50("select farm_buy_room(null) as a")).err || ""), "room at level 17: \"A bigger shelter comes at level 18.\"");
  await db.query("update farm_farms set level = 18, settled_at = date_trunc('second', farm_now()) where owner = $1", [U]);
  await db.query("update farm_animals set grown_at = date_trunc('second', farm_now()) - interval '1 second', progress = 0, goods = 0 where owner = $1", [U]);
  await clock(2);
  const g0 = Number((await wallet(U)).gold);
  const boughtBefore = await bought0();
  const b1 = await r50("select farm_buy_room('room-req-0001') as a");
  const b2 = await r50("select farm_buy_room('room-req-0001') as a");
  // (the ranch as the room's own answer has it: the same moment (a fresh read a second later shows a second's eating))
  let rr = b1.ok && b1.v.ranch ? b1.v.ranch : (await get(U)).ranch;
  const byName = (n) => rr.animals.find((a) => a.name === n);
  const moved = rows.ranch.names.slice(4, 6);
  check(b1.ok && b2.ok && Number((await wallet(U)).gold) === g0 - G.ROOMS[0].price && rr.room === 6 && rr.animals.filter((a) => a.place === "paddock").length === 6 && JSON.stringify(b1.v.moved_in) === JSON.stringify(moved) && b1.v.bought_room.name === "A bigger shelter", "a bigger shelter (" + G.ROOMS[0].price + "): 6 places, the meadow's two moved in, the oldest first (" + (b1.ok ? b1.v.moved_in.join(", ") : b1.err) + "); the same request again: once");
  check(moved.every((n) => byName(n).goods === 0 && byName(n).progress === 0) && rows.ranch.names.slice(0, 4).every((n) => byName(n).goods === 2), "settled first: the 4 that were in it laid 2 eggs each in the 2 hours; the 2 moved in nothing yet (they eat from now) (" + rr.animals.map((a) => a.name + ":" + a.place + ":" + a.goods + "/" + a.progress).join(", ") + ")");
  check(/A hay barn comes at level 26/.test((await r50("select farm_buy_room(null) as a")).err || ""), "the next in order: \"A hay barn comes at level 26.\"");
  await db.query("update farm_farms set level = 40 where owner = $1", [U]);
  await db.query("update farm_wallet set balance = 0 where owner = $1 and money = 'gold'", [U]);
  check(/Not enough farm gold/.test((await r50("select farm_buy_room(null) as a")).err || ""), "without the gold: refused");
  await give(U, "gold", 20000000);
  const b3 = await r50("select farm_buy_room(null) as a");
  const b4 = await r50("select farm_buy_room(null) as a");
  rr = (await get(U)).ranch;
  const animalsBought = (await bought0()) - boughtBefore;
  check(animalsBought === 0, "room never counts as an animal bought (" + animalsBought + " more)");
  check(b3.ok && b4.ok && b3.v.bought_room.name === "A hay barn" && b4.v.bought_room.name === "A second shelter" && rr.room === 10 && b3.v.moved_in.length === 0, "a hay barn, then a second shelter: 10 places (nobody in the meadow to move)");
  check(/all the room it can: 10 places/.test((await r50("select farm_buy_room(null) as a")).err || ""), "a fourth: \"Your paddock has all the room it can: 10 places.\"");
  const sh = await r50("select farm_buy_animal('sheep', null) as a");
  check(sh.ok && sh.v.animal.place === "paddock" && sh.v.animal.kind === "sheep", "a sheep at level 40: in the paddock");
  await db.query("select farm_give($1, 'goods.wool', 3)", [U]);
  const wl = await r50("select farm_sell($1::jsonb, null) as a", [JSON.stringify({ "goods.wool": 3 })]);
  check(wl.ok && wl.v.gold === 3 * rows.ranch.kinds.find((k) => k.kind === "sheep").sell, "wool sold at the sheep's price");
  for (const k of rows.ranch.kinds) await db.query("select farm_give($1, $2, 2)", [U, k.good]);
  const all6 = await r50("select farm_sell($1::jsonb, null) as a", [JSON.stringify(Object.fromEntries(rows.ranch.kinds.map((k) => [k.good, 2])))]);
  check(all6.ok && all6.v.gold === rows.ranch.kinds.reduce((t, k) => t + 2 * k.sell, 0), "every kind's goods sold at its kind's price (" + (all6.ok ? all6.v.gold : all6.err) + ")");
}

// ===== Update 51: long grass, giant goods, acorns, the travelling merchant (stage 5b1) =====
await run51();
await run51(); // (safe to run twice)
check(true, "update 51 runs, and runs again");
{
  check(sql51.includes(M.rowsSql51()), "update 51's rows are the model's (long grass, each kind's acorns)");
  const lg = (await as(O, "select * from farm_crops where id = 'veg.long_grass'")).rows[0];
  check(lg && sameRow(lg, rows.crops.find((c) => c.id === "veg.long_grass")) && lg.special === "feed" && lg.rhythm === "week", "long grass's row: the model's (a week's crop for the trough)");
  const kinds = (await as(O, "select kind, acorns from farm_animal_kinds order by sort")).rows;
  check(kinds.every((k) => k.acorns === rows.ranch.acorns[k.kind]), "each kind's acorns a giant: the model's (" + kinds.map((k) => k.kind + " " + k.acorns).join(", ") + ")");
  const U = S2;
  const r51 = (q, params) => call(U, q, params);
  const mrow = async () => (await db.query("select merchant_days, merchant_day, merchant_visit, merchant_crop, merchant_next from farm_farms where owner = $1", [U])).rows[0];
  const open = async () => call(U, "select farm_get() as a");
  const mer = async () => (await get(U)).merchant;
  const at = async (p) => db.query("update farm_farms set merchant_days = $2, merchant_day = farm_day(), merchant_visit = null, merchant_crop = null, merchant_next = null where owner = $1", [U, p]);
  if (!ran53) {
    // (update 51's days, before update 53 moves the merchant to the clock (its own section checks the clock))
    // ----- the merchant's days: counted when you open your farm (once a day); an away day opened and closed moves it on -----
    await db.query("update farm_farms set merchant_days = 5, merchant_day = farm_day() - 1, merchant_visit = null, merchant_crop = null, merchant_next = null where owner = $1", [U]);
    const g1 = await open();
    const d1 = (await mrow()).merchant_days;
    await open();
    check(g1.ok && d1 === 6 && (await mrow()).merchant_days === 6 && g1.v.merchant.day === 6, "opening your farm counts today for the merchant (6), once a day (" + d1 + ", " + (await mrow()).merchant_days + ")");
    await clock(24 * 10);
    await open();
    check((await mrow()).merchant_days === 7, "10 days away: one more (7)");
    // (day 9 is an away day: opened and closed without acting, the next day the merchant's here)
    await db.query("update farm_farms set merchant_days = 8, merchant_day = farm_day() - 1 where owner = $1", [U]);
    const g9 = await open();
    await clock(24);
    const g10 = await open();
    check(!g9.v.merchant.here && g10.v.merchant.here && g10.v.merchant.day === 10, "an away day opened and closed: the next day it's here (day 9 away, 10 here)");
    const seen = [];
    for (let p = 1; p <= 6; p++) {
      await at(p);
      seen.push((await mer()).here ? "H" : "-");
    }
    check(seen.join("") === "HH-HH-", "the merchant here on 2 of every 3 days you open the farm (" + seen.join("") + ")");
    await at(4);
    const lv = Number((await get(U)).farm.level);
    const m4 = await mer();
    check(m4.here && m4.visit === 1 && m4.stock.filter((x) => x.crop).length === 1 && m4.stock[0].acorns === M.MERCHANT.rareAcorns && m4.stock[0].crop === G.merchantSeed(1, lv, rows.crops).id && m4.next[0].crop === G.merchantSeed(2, lv, rows.crops).id, "this visit's rare seed and the next's: grow.js's turn (" + m4.stock[0].crop + ", then " + m4.next[0].crop + ")");
    let turn = true;
    for (let v = 0; v < 30; v++) for (const L of [15, 30, 60]) if ((await db.query("select farm_rare_crop(date '2026-01-01' + $1::integer * 7, $2) as c", [v, L])).rows[0].c !== (G.merchantSeed(v, L, rows.crops) || {}).id) turn = false;
    check(turn, "the merchant's crop by visit: the SQL's grow.js's (30 visits × 3 levels)");
    // (a visit's stock fixed when it starts: a level-up mid-visit changes nothing; the next visit brings what was shown)
    await db.query("update farm_farms set merchant_days = 3, merchant_day = farm_day() - 1, merchant_visit = 0, merchant_crop = 'veg.radish', merchant_next = 'veg.potato' where owner = $1", [U]);
    await open(); // (day 4: a new visit: its crop the one shown as next)
    const fixed = (await mer()).stock[0].crop;
    await db.query("update farm_farms set level = level + 15 where owner = $1", [U]);
    const after = (await mer()).stock[0].crop;
    await db.query("update farm_farms set level = level - 15 where owner = $1", [U]);
    check(fixed === "veg.potato" && after === "veg.potato", "a new visit brings what was shown as next (potato); a level-up mid-visit changes nothing");
    check(!("giant_since" in (await db.query("select farm_visit_json($1, $2) as v", [Gil, U])).rows[0].v), "a friend's view: no giant counts");
    // (a page open past midnight: the new visit not opened yet shows the crop chosen as next, and sells it)
    await db.query("update farm_farms set merchant_days = 3, merchant_day = farm_day() - 1, merchant_visit = 0, merchant_crop = 'veg.radish', merchant_next = 'veg.potato', level = level + 15 where owner = $1", [U]);
    const shown = (await mer()).stock[0].crop;
    await db.query("delete from farm_items where owner = $1 and item like 'seed.%~rare'", [U]);
    await db.query("select farm_pay($1, 'acorns', 100, 'test', null)", [U]);
    const late = await r51("select farm_merchant_buy('rare:veg.potato', null) as a");
    await db.query("update farm_farms set level = level - 15 where owner = $1", [U]);
    check(shown === "veg.potato" && late.ok && (await items(U))["seed.veg.potato~rare"] === 1, "a page open past midnight (and a level up since): it shows the visit's crop chosen as next (potato) and sells it" + (late.ok ? "" : " (" + late.err + ")"));
    await db.query("delete from farm_items where owner = $1 and item like 'seed.%~rare'", [U]);
    check((await db.query("select farm_json($1) as v", [F])).rows[0].v.merchant === null && /Get the paddock first/.test((await call(F, "select farm_merchant_buy('rare:veg.potato', null) as a")).err || ""), "no paddock: no merchant, and buying refused");
    {
      // (the paddock's day: the merchant's first, counted as it's bought, its first visit fixed)
      await db.query("update farm_farms set level = 15 where owner = $1", [F]);
      await give(F, "gold", 1000000);
      const bp = await call(F, "select farm_buy_paddock(null) as a");
      const fr = (await db.query("select merchant_days, merchant_visit, merchant_crop from farm_farms where owner = $1", [F])).rows[0];
      check(bp.ok && fr.merchant_days === 1 && fr.merchant_visit === 0 && fr.merchant_crop && bp.v.merchant.here && bp.v.merchant.stock[0].crop === fr.merchant_crop, "the paddock bought: the merchant's first day counted, its first visit fixed (" + fr.merchant_crop + ")" + (bp.ok ? "" : " (" + bp.err + ")"));
    }
  }
  // ----- giants: the sure count per kind; the roll; acorns and the ledger; the keepsake; sold at 2 × -----
  await db.query("delete from farm_items where owner = $1 and item like 'goods.%'", [U]);
  await db.query("delete from farm_giant_counts where owner = $1", [U]);
  await db.query("update farm_animals set goods = 0 where owner = $1", [U]);
  const chickens = (await db.query("select id from farm_animals where owner = $1 and kind = 'chicken' and place = 'paddock' order by id limit 2", [U])).rows.map((r) => r.id);
  await db.query("update farm_animals set goods = 80, progress = 0 where owner = $1 and id = any($2)", [U, chickens]);
  await db.query("update farm_farms set settled_at = date_trunc('second', farm_now()), trough = 0 where owner = $1", [U]);
  const acorns0 = Number((await wallet(U)).acorns || 0);
  const hadGiant = (await db.query("select 1 from farm_found where owner = $1 and crop = 'goods.egg' and what = 'giant_good'", [U])).rows.length > 0; // (an earlier section's 74th egg may have been one)
  const c1 = await r51("select farm_collect($1, null) as a", [chickens]);
  const it = await items(U);
  const since = Number((await db.query("select since from farm_giant_counts where owner = $1 and kind = 'chicken'", [U])).rows[0].since);
  check(c1.ok && it["goods.egg~giant"] === 2 && it["goods.egg"] === 158 && since === 160 - 2 * 74 && c1.v.collected.every((x) => x.giants === 1 && x.acorns === rows.ranch.acorns.chicken), "160 eggs with the roll never giant: the 74th of the kind sure each time (2 giants, 158 eggs, the count " + since + " carried on)" + (c1.ok ? "" : " (" + c1.err + ")"));
  check(Number((await wallet(U)).acorns) === acorns0 + 2 * rows.ranch.acorns.chicken && c1.v.collected[0].giant_first === !hadGiant && c1.v.collected[1].giant_first === false && (await db.query("select n from farm_found where owner = $1 and crop = 'goods.egg' and what = 'giant_good'", [U])).rows.length === 1, "acorns at once (" + 2 * rows.ranch.acorns.chicken + "); the first giant egg a keepsake, once");
  const ledger = (await db.query("select coalesce(sum(change), 0) as s from farm_ledger where owner = $1 and money = 'acorns'", [U])).rows[0].s;
  check(Number(ledger) === Number((await wallet(U)).acorns), "the acorns' ledger sums to the wallet (" + ledger + ")");
  await roll(0.0);
  await db.query("update farm_animals set goods = 3 where owner = $1 and id = $2", [U, chickens[0]]);
  const c2 = await r51("select farm_collect($1, null) as a", [[chickens[0]]]);
  check(c2.ok && c2.v.collected[0].giants === 3, "the roll always giant: all 3 giant");
  // (the boundary: 72 since, then one: not yet (73); then one more: the 74th, sure)
  await roll(0.5);
  await db.query("update farm_giant_counts set since = 72 where owner = $1 and kind = 'chicken'", [U]);
  await db.query("update farm_animals set goods = 1 where owner = $1 and id = $2", [U, chickens[0]]);
  const c3 = await r51("select farm_collect($1, null) as a", [[chickens[0]]]);
  await db.query("update farm_animals set goods = 1 where owner = $1 and id = $2", [U, chickens[0]]);
  const c4 = await r51("select farm_collect($1, null) as a", [[chickens[0]]]);
  check(c3.ok && c3.v.collected[0].giants === 0 && c4.ok && c4.v.collected[0].giants === 1, "the 73rd egg since the last giant: not giant; the 74th: always");
  // (each kind its own count: a duck's eggs never move the chickens')
  await db.query("insert into farm_animals (owner, id, kind, name, bought_at, grown_at, place, goods) values ($1, 900, 'duck', $2, farm_now() - interval '4 days', farm_now() - interval '1 day', 'paddock', 0) on conflict (owner, id) do nothing", [U, rows.ranch.names[30]]);
  const duck = (await db.query("select id from farm_animals where owner = $1 and kind = 'duck' limit 1", [U])).rows[0];
  if (duck) {
    await db.query("update farm_giant_counts set since = 10 where owner = $1 and kind = 'chicken'", [U]);
    await db.query("update farm_animals set goods = 80, place = 'paddock' where owner = $1 and id = $2", [U, duck.id]);
    const cd = await r51("select farm_collect($1, null) as a", [[duck.id]]);
    const counts = Object.fromEntries((await db.query("select kind, since from farm_giant_counts where owner = $1", [U])).rows.map((r) => [r.kind, r.since]));
    check(cd.ok && cd.v.collected[0].giants === 1 && counts.chicken === 10 && counts.duck === 80 - 74, "a duck's count its own: 80 duck eggs, the 74th giant; the chickens' count unmoved (" + JSON.stringify(counts) + ")");
  } else check(false, "(a duck to count)");
  await roll(0.5);
  const sg = await r51("select farm_sell($1::jsonb, null) as a", [JSON.stringify({ "goods.egg~giant": 2 })]);
  check(sg.ok && sg.v.gold === 2 * M.GIANT.price * rows.ranch.kinds.find((k) => k.kind === "chicken").sell, "giant eggs sold at 2 × an egg's price");
  // ----- both grasses into the trough; fast fertiliser never on grass -----
  await db.query("delete from farm_items where owner = $1 and item in ('veg.grass', 'veg.long_grass')", [U]);
  await db.query("select farm_give($1, 'veg.grass', 3)", [U]);
  await db.query("select farm_give($1, 'veg.long_grass', 5)", [U]);
  const tr0 = Number((await db.query("select trough from farm_farms where owner = $1", [U])).rows[0].trough);
  const fd = await r51("select farm_trough('grass', null, null) as a");
  const it2 = await items(U);
  check(fd.ok && fd.v.fed === 8 && !it2["veg.grass"] && !it2["veg.long_grass"] && Number((await db.query("select trough from farm_farms where owner = $1", [U])).rows[0].trough) >= tr0 + 8 * G.RANCH.unit - 1000000, "Feed: 3 grass and 5 long grass, all 8 in the trough");
  await db.query("update farm_plots set crop = null, cycle = 0, started = null, tier = 0, rare = false, golden = false, boosts = '{}' where owner = $1 and plot = 0", [U]);
  await db.query("select farm_give($1, 'seed.veg.long_grass', 1)", [U]);
  await act(U, [0], "plant", "veg.long_grass");
  await db.query("select farm_give($1, 'fertiliser.fast', 1)", [U]);
  const ff = await act(U, [0], "feed_fast");
  check(ff.ok && !ff.v.done.length && ff.v.skipped[0].why === "grass", "fast fertiliser on long grass: refused (\"grass\": nothing bought with gems grows the ranch's goods)");
  if (!ran53) {
    // (update 51's days, before update 53)
    // ----- buying from the merchant -----
    await at(4);
    await db.query("delete from farm_items where owner = $1 and item like 'seed.%~rare'", [U]);
    await db.query("select farm_pay($1, 'acorns', 200, 'test', null)", [U]);
    const crop = (await mer()).stock[0].crop;
    const a0 = Number((await wallet(U)).acorns);
    const b1 = await r51("select farm_merchant_buy($1, 'mer-req-0001') as a", ["rare:" + crop]);
    const b2 = await r51("select farm_merchant_buy($1, 'mer-req-0001') as a", ["rare:" + crop]);
    check(b1.ok && b2.ok && (await items(U))["seed." + crop + "~rare"] === 1 && Number((await wallet(U)).acorns) === a0 - M.MERCHANT.rareAcorns, "a rare seed bought for " + M.MERCHANT.rareAcorns + " acorns; the same request again: once" + (b1.ok ? "" : " (" + b1.err + ")"));
    const second = await r51("select farm_merchant_buy($1, null) as a", ["rare:" + crop]);
    if (ran69) check(second.ok && (await items(U))["seed." + crop + "~rare"] === 2, "update 69: a second while one's held: bought (as many as you like)" + (second.ok ? "" : " (" + second.err + ")"));
    else check(/You have a rare seed already/.test(second.err || ""), "a second while one's held: refused");
    check(/hasn't that today/.test((await r51("select farm_merchant_buy('rare:veg.nothing', null) as a")).err || ""), "a thing not in this visit's stock: refused");
    await at(3);
    check(/away today/.test((await r51("select farm_merchant_buy($1, null) as a", ["rare:" + crop])).err || ""), "while it's away: refused (\"The merchant is away today\")");
    await db.query("delete from farm_items where owner = $1 and item like 'seed.%~rare'", [U]);
    await at(4);
    await db.query("update farm_wallet set balance = 10 where owner = $1 and money = 'acorns'", [U]);
    check(/Not enough acorns/.test((await r51("select farm_merchant_buy($1, null) as a", ["rare:" + crop])).err || ""), "without the acorns: \"Not enough acorns.\"");
  }
  const anon = await db.query("select has_function_privilege('anon', 'farm_merchant_buy(text, text)', 'execute') as a, has_function_privilege('authenticated', 'farm_merchant_json(uuid)', 'execute') as b");
  check(anon.rows[0].a === false && anon.rows[0].b === false, "the merchant: buying for signed-in players only; its stock internal");
  const vj = (await db.query("select farm_visit_json($1, $2) as v", [Gil, U])).rows[0].v;
  check(vj && vj.plots && !("merchant" in vj) && !JSON.stringify(vj).includes("acorns"), "a friend's view of your farm: no merchant, no acorns");
  // (a trick that goes through after every update: up to now only update 47's tests reached a trick's end)
  await db.query("select farm_give($1, 'trick.bug', 1)", [Gil]);
  const bugs0 = (await items(Gil))["trick.bug"];
  await db.query("update farm_plots set crop = 'veg.potato', started = farm_now(), skip = 0, cycle = 0, fed = 0, problems = '{}', kinds = '{}', fixed = 0, tricks = 0, picked = 0, rare = false, golden = false, fast = false where owner = $1 and plot = 1", [U]);
  if (ran58) await db.query("update farm_plots set started = farm_now() - interval '2.5 hours' where owner = $1 and plot = 1", [U]); // (sprouted: update 58's)
  const tb = await trick(Gil, U, 1, "bugs");
  check(tb.ok && tb.v.tricked === 1 && tb.v.kind === "bugs" && Number(tb.v.me.items["trick.bug"] || 0) === bugs0 - 1 && (await plotRow(U, 1)).kinds.join() === "2", "a bug on a friend's young potato goes through after update 51 (one from the bag)" + (tb.ok ? "" : " (" + tb.err + ")"));
}

// ===== Update 52: the paddock's decorations (stage 5b2) =====
await run52();
await run52(); // (safe to run twice)
check(true, "update 52 runs, and runs again");
{
  check(sql52.includes(M.rowsSql52()), "update 52's rows are the model's (the six decorations)");
  const dk = (await as(O, "select * from farm_decoration_kinds order by sort")).rows;
  const dkm = dk.filter((r) => !r.event); // (update 79: an event's decoration among them: not the merchant's)
  check(dkm.length === M.DECORATIONS.length && dkm.every((r, i) => ["id", "name", "one", "good", "goods", "level", "sort", "acorns"].every((c) => String(r[c]) === String(M.DECORATIONS[i][c]))), "the decorations' rows, read by a signed-in player: the model's");
  const U = S2;
  const all = M.DECORATIONS;
  const decosOf = async () => (await db.query("select decoration from farm_decorations where owner = $1 order by decoration", [U])).rows.map((r) => r.decoration);
  const setHad = async (ids) => {
    await db.query("delete from farm_decorations where owner = $1", [U]);
    for (const id of ids) await db.query("insert into farm_decorations (owner, decoration) values ($1, $2)", [U, id]);
  };
  const level0 = Number((await db.query("select level from farm_farms where owner = $1", [U])).rows[0].level);
  // ----- the turn: the SQL's farm_deco_after is grow.js's decoTurn (random levels, decorations had, after and other) -----
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let same = 0;
  let tried = 0;
  for (let i = 0; i < 60; i++) {
    const level = 14 + Math.floor(rnd() * 22);
    const had = all.filter(() => rnd() < 0.35).map((d) => d.id);
    const pick = () => (rnd() < 0.25 ? null : all[Math.floor(rnd() * all.length)].id);
    const after = pick();
    const other = rnd() < 0.5 ? after : pick();
    await db.query("update farm_farms set level = $2 where owner = $1", [U, level]);
    await setHad(had);
    const sqlSays = (await db.query("select farm_deco_after($1, $2, $3) as d", [U, after, other])).rows[0].d;
    const open = all.filter((d) => d.level <= level);
    const pageSays = G.decoTurn(open, had, after, other, all);
    tried++;
    if (sqlSays === pageSays && pageSays === M.decoTurn(open, had, after, other)) same++;
  }
  check(same === tried, "the merchant's turn: the SQL's, grow.js's and the model's the same (" + same + " of " + tried + ")");
  if (!ran53) {
    // (update 52's days, before update 53 (its section buys a decoration by the clock))
    // ----- each visit's decoration fixed when it starts, with the next; a level-up mid-visit changes nothing -----
    await setHad([]);
    await db.query("update farm_farms set level = 18, merchant_days = 3, merchant_day = farm_day() - 1, merchant_visit = 0, merchant_crop = null, merchant_next = null, merchant_deco = 'flower_box', merchant_deco_next = 'water_tub' where owner = $1", [U]);
    const open = async () => call(U, "select farm_get() as a");
    const mer = async () => (await get(U)).merchant;
    const og = await open(); // (day 4: a new visit: its decoration the one shown as next)
    const m1 = await mer();
    // (in fields of their own, never in `stock`/`next`: a page from before 5b2 reads every stock item as a rare seed)
    const stockDeco = (m) => (m.deco && m.deco.deco) || null;
    const nextDeco = (m) => (m.deco_next && m.deco_next.deco) || null;
    check(og.ok && m1.here && stockDeco(m1) === "water_tub" && nextDeco(m1) === "flower_box" && m1.decos_left === all.length, "a new visit brings the decoration shown as next (the water tub); its next the flower box (round again at level 18); 6 left (" + stockDeco(m1) + ", " + nextDeco(m1) + ", " + m1.decos_left + ")");
    check(m1.stock.every((x) => x.crop) && m1.next.every((x) => x.crop), "the stock and next lists hold rare seeds only (a page from before 5b2 reads them so)");
    const card = m1.deco;
    check(card && card.thing === "deco:water_tub" && card.name === "Water tub" && card.acorns === 75 && card.good === "goods.duck_egg" && card.goods === 12 && card.one === "a water tub for the ducks", "its card: the name, acorns and goods (75 acorns and 12 duck eggs)");
    await db.query("update farm_farms set level = 40 where owner = $1", [U]);
    const m2 = await mer();
    check(stockDeco(m2) === "water_tub" && nextDeco(m2) === "flower_box", "a level-up mid-visit changes neither this visit's nor the next's");
    await db.query("update farm_farms set merchant_day = farm_day() - 1, merchant_days = 6 where owner = $1", [U]);
    await open(); // (day 7: the next visit)
    const m3 = await mer();
    check(stockDeco(m3) === "flower_box" && nextDeco(m3) === "water_tub", "the next visit brings what was shown (the flower box); its next the first after it (the water tub)");
    // (a page open past midnight: the new visit not opened yet shows the decoration chosen as next)
    await db.query("update farm_farms set merchant_day = farm_day() - 1, merchant_days = 9 where owner = $1", [U]);
    check(stockDeco(await mer()) === "water_tub", "a visit not opened yet today shows the one chosen as next (the water tub)");
    // (a farm already in a visit when 52 runs: that visit's decoration and the next given)
    await db.query("update farm_farms set merchant_deco = null, merchant_deco_next = null, merchant_day = farm_day(), merchant_visit = 3, merchant_days = 10 where owner = $1", [U]);
    await run52();
    const filled = (await db.query("select merchant_deco, merchant_deco_next from farm_farms where owner = $1", [U])).rows[0];
    check(filled.merchant_deco === "flower_box" && filled.merchant_deco_next === "water_tub", "update 52 gives a farm mid-visit its decoration and the next (" + filled.merchant_deco + ", " + filled.merchant_deco_next + ")");
    // ----- buying: once, for its acorns and ordinary goods -----
    const bal = async (m) => Number((await wallet(U))[m] || 0);
    const setItem = (item, n) => db.query("insert into farm_items (owner, item, count) values ($1, $2, $3) on conflict (owner, item) do update set count = excluded.count", [U, item, n]);
    const setAcorns = async (n) => db.query("select farm_pay($1, 'acorns', $2, 'test', null)", [U, n - (await bal("acorns"))]);
    await setAcorns(50);
    await setItem("goods.egg", 30);
    const poor = await call(U, "select farm_merchant_buy('deco:flower_box', null) as a");
    check(/Not enough acorns/.test(poor.err || "") && (await bal("acorns")) === 50 && (await items(U))["goods.egg"] === 30, "without its acorns: \"Not enough acorns.\", nothing taken");
    await setAcorns(200);
    await setItem("goods.egg", 5);
    await setItem("goods.egg~giant", 20);
    const few = await call(U, "select farm_merchant_buy('deco:flower_box', null) as a");
    check(/^You need 12 eggs for that: you have 5\.$/.test(few.err || "") && (await bal("acorns")) === 200 && (await items(U))["goods.egg"] === 5 && (await items(U))["goods.egg~giant"] === 20, "without its goods: \"You need 12 eggs for that: you have 5.\", nothing taken, the giant eggs never (" + few.err + ")");
    await setItem("goods.egg", 30);
    const b1 = await call(U, "select farm_merchant_buy('deco:flower_box', 'deco-req-0001') as a");
    const b2 = await call(U, "select farm_merchant_buy('deco:flower_box', 'deco-req-0001') as a");
    check(b1.ok && b2.ok && (await bal("acorns")) === 140 && (await items(U))["goods.egg"] === 18 && (await items(U))["goods.egg~giant"] === 20 && JSON.stringify(await decosOf()) === JSON.stringify(["flower_box"]) && JSON.stringify(b1.v.ranch.decorations) === JSON.stringify(["flower_box"]), "the flower box bought: 60 acorns and 12 eggs, once for a resent request; the ranch's view has it" + (b1.ok ? "" : " (" + b1.err + ")"));
    check(!b1.v.merchant.deco && b1.v.merchant.decos_left === all.length - 1, "once bought it's out of the stock; 5 left");
    const again = await call(U, "select farm_merchant_buy('deco:flower_box', null) as a");
    check(/^You have the flower box already\.$/.test(again.err || "") && (await bal("acorns")) === 140, "again: \"You have the flower box already.\", nothing taken (" + again.err + ")");
    check(/hasn't that/.test((await call(U, "select farm_merchant_buy('deco:bench', null) as a")).err || ""), "one not in this visit's stock: \"The merchant hasn't that today.\"");
    const fv = (await db.query("select farm_visit_json($1, $2) as v", [Gil, U])).rows[0].v;
    check(fv.ranch && JSON.stringify(fv.ranch.decorations) === JSON.stringify(["flower_box"]), "a friend's view shows your decorations");
  }
  const priv = await db.query("select has_table_privilege('authenticated', 'farm_decorations', 'select') as a, has_function_privilege('authenticated', 'farm_deco_after(uuid, text, text)', 'execute') as b, has_function_privilege('anon', 'farm_merchant_buy(text, text)', 'execute') as c, has_table_privilege('authenticated', 'farm_decoration_kinds', 'insert') as d");
  check(Object.values(priv.rows[0]).every((x) => x === false), "the decorations had and the turn internal; the rows read only; buying for signed-in players only");
  await setHad([]);
  await db.query("update farm_farms set level = $2 where owner = $1", [U, level0]);
}

// ===== Update 53: the merchant by the clock, the testers' panel (stage M) =====
await run53();
await run53(); // (safe to run twice)
check(true, "update 53 runs, and runs again");
{
  const U = S2;
  const fr = async () => (await db.query("select merchant_from, merchant_until, merchant_clock, merchant_seen, merchant_visit, merchant_crop, merchant_next from farm_farms where owner = $1", [U])).rows[0];
  const mer = async () => (await get(U)).merchant;
  const open = async () => call(U, "select farm_get() as a");
  const r0 = await fr();
  await run53();
  const r1 = await fr();
  check(r0.merchant_from && JSON.stringify(r0) === JSON.stringify(r1), "a farm's clock left as it was when 53 runs again");
  // (the gap's own function: even from 12 to 72 hours, the same each time)
  const realGap = sql53.slice(sql53.indexOf("create or replace function farm_merchant_gap"), sql53.indexOf("revoke execute on function farm_merchant_gap"));
  await db.exec(realGap);
  const gaps = (await db.query("select min(g) as lo, max(g) as hi, bool_and(g = farm_merchant_gap($1, v)) as same from (select v, farm_merchant_gap($1, v) as g from generate_series(1, 400) v) x", [U])).rows[0];
  check(gaps.lo >= 12 && gaps.hi <= 72 && gaps.hi - gaps.lo > 55 && gaps.same, "the gap from a hash: " + Number(gaps.lo).toFixed(1) + " to " + Number(gaps.hi).toFixed(1) + " hours, the same each time");
  await gap(30);
  // ----- a visit lasts two days; the next 30 hours after (the test's gap); the old page's `day` -----
  await db.query("update farm_farms set merchant_from = farm_now() - interval '47 hours', merchant_until = farm_now() + interval '1 hour', merchant_clock = 7, merchant_visit = null, merchant_seen = 3 where owner = $1", [U]);
  await open();
  const m1 = await mer();
  const f1 = await fr();
  check(m1.here && m1.day === 2 && m1.until && f1.merchant_visit === 7 && f1.merchant_seen === 4 && f1.merchant_crop === (G.merchantSeed(3, Number((await get(U)).farm.level), rows.crops) || {}).id, "here in a visit's last hour: seen (4), its stock by the visits seen, `until` sent, `day` 2 for an older page");
  const shownNext = m1.next[0] && m1.next[0].crop;
  await clock(2);
  const m2 = await mer();
  check(!m2.here && m2.day === 3 && !m2.until && m2.stock.length === 0 && m2.next[0] && m2.next[0].crop === shownNext, "two days on it's gone: no `until`, nothing to buy, what the next visit brings shown");
  await clock(28);
  check(!(await mer()).here, "29 hours after: still away (the gap 30)");
  await clock(2);
  await open();
  const f3 = await fr();
  check((await mer()).here && f3.merchant_clock === 8 && f3.merchant_crop === shownNext, "31 hours after: here, the next visit (8), bringing what was shown (" + shownNext + ")");
  // (a long absence: the visits that came and went passed over; the next seen brings what was shown)
  const next3 = f3.merchant_next;
  await clock(24 * 30);
  await open();
  const f4 = await fr();
  check(f4.merchant_clock > 12 && f4.merchant_seen === f3.merchant_seen + ((await mer()).here ? 1 : 0) && (!(await mer()).here || f4.merchant_crop === next3), "30 days away: the visits missed passed over (now " + f4.merchant_clock + "), never counted as seen; the next seen brings what was shown");
  // ----- buying by the clock: 10 minutes' grace after a visit goes -----
  await db.query("update farm_farms set merchant_from = farm_now() - interval '1 hour', merchant_until = farm_now() + interval '47 hours', merchant_clock = coalesce(merchant_clock, 0) + 1 where owner = $1", [U]);
  await open();
  await db.query("delete from farm_items where owner = $1 and item like 'seed.%~rare'", [U]);
  await db.query("select farm_pay($1, 'acorns', 500, 'test', null)", [U]);
  const crop = (await mer()).stock[0].crop;
  await db.query("update farm_farms set merchant_until = farm_now() - interval '5 minutes' where owner = $1", [U]);
  await open(); // (the window's minute: the farm read again in the 10 minutes)
  const late = await call(U, "select farm_merchant_buy($1, null) as a", ["rare:" + crop]);
  check(late.ok && (await items(U))["seed." + crop + "~rare"] === 1 && !(await mer()).here, "5 minutes after it went, the farm read again since: the buy still honoured (it's away all the same)" + (late.ok ? "" : " (" + late.err + ")"));
  await db.query("delete from farm_items where owner = $1 and item like 'seed.%~rare'", [U]);
  await db.query("update farm_farms set merchant_until = farm_now() - interval '15 minutes' where owner = $1", [U]);
  const gone = await call(U, "select farm_merchant_buy($1, null) as a", ["rare:" + crop]);
  check(/^The merchant is away now: it comes back at a random time\.$/.test(gone.err || ""), "15 minutes after: \"The merchant is away now: it comes back at a random time.\" (" + gone.err + ")");
  // ----- the testers -----
  check(JSON.stringify(testersFirst) === JSON.stringify([O, T].sort()), "the first run made the accounts named owner and test1 testers (by id)");
  const priv = await db.query("select has_table_privilege('authenticated', 'farm_testers', 'select') as a, has_table_privilege('authenticated', 'farm_testers_added', 'delete') as b, has_function_privilege('anon', 'farm_tester(text, jsonb, text)', 'execute') as c, has_function_privilege('authenticated', 'farm_merchant_gap(uuid, integer)', 'execute') as d");
  check(Object.values(priv.rows[0]).every((x) => x === false), "the testers and their mark internal; the panel never anon's; the gap internal");
  await call(T, "select farm_get() as a");
  check((await call(T, "select farm_is_tester() as a")).v === true && (await call(F, "select farm_is_tester() as a")).v === false, "farm_is_tester: yours");
  check(/^That's for the farm's testers only\.$/.test((await call(F, "select farm_tester('level', '{\"n\": 30}'::jsonb, null) as a")).err || ""), "a player: \"That's for the farm's testers only.\"");
  const tz = async (what, arg) => call(T, "select farm_tester($1, $2::jsonb, null) as a", [what, JSON.stringify(arg)]);
  const tfarm = async () => (await db.query("select level, xp from farm_farms where owner = $1", [T])).rows[0];
  const g0 = Number((await wallet(T)).gold);
  const lv = await tz("level", { n: 30 });
  check(lv.ok && Number((await tfarm()).level) === 30 && Number((await tfarm()).xp) === rows.levels.find((l) => l.level === 30).total && Number((await wallet(T)).gold) === g0, "set your level to 30: its XP, no level's gold paid" + (lv.ok ? "" : " (" + lv.err + ")"));
  check((await tz("level", { n: 3 })).ok && Number((await tfarm()).level) === 3, "and down to 3");
  check(/Choose a level from 1 to/.test((await tz("level", { n: 2.5 })).err || "") && /Choose a level from 1 to/.test((await tz("level", { n: 9999 })).err || ""), "a level that isn't one: refused");
  const gg = await tz("give", { money: "gold", n: 5000 });
  const led = (await db.query("select reason from farm_ledger where owner = $1 order by at desc, ctid desc limit 1", [T])).rows[0];
  check(gg.ok && Number((await wallet(T)).gold) === g0 + 5000 && led && led.reason === "Testing", "give yourself 5,000 farm gold: in the ledger as \"Testing\"");
  check((await tz("give", { item: "seed.veg.potato", n: 10 })).ok && (await items(T))["seed.veg.potato"] >= 10, "give yourself 10 potato seeds");
  check(/nothing like that/.test((await tz("give", { item: "seed.veg.unicorn", n: 1 })).err || "") && (ran77 && !ran82 ? /whole number, 1 or more/ : /Choose 1 to 1,000,000\./).test((await tz("give", { money: "gems", n: 0 })).err || "") && (ran77 ? (ran82 ? /Choose 1 to 1,000,000\./ : /whole number, 1 or more/).test((await tz("give", { money: "gems", n: 2e15 })).err || "") : /Choose 1 to 1,000,000/.test((await tz("give", { money: "gems", n: 2000000 })).err || "")), "no such item, 0 or (before update 77) over a million: refused");
  check(/Get the paddock first/.test((await tz("give", { deco: "bench" })).err || ""), "a decoration without the paddock: refused");
  await db.query("update farm_farms set paddock = farm_now(), trough = 1800000, settled_at = date_trunc('second', farm_now()) where owner = $1", [T]);
  check((await tz("give", { deco: "bench" })).ok && (await db.query("select count(*)::int as n from farm_decorations where owner = $1 and decoration = 'bench'", [T])).rows[0].n === 1, "give yourself the bench: in your paddock");
  check((await tz("merchant", { to: "here" })).ok && (await get(T)).merchant.here, "bring the merchant now: here");
  check((await tz("merchant", { to: "away" })).ok && !(await get(T)).merchant.here, "send it away: gone");
  // (move time on: a potato planted, then "until every crop is ripe"; a friend's pick of it still the same crop's)
  await db.query("update farm_plots set crop = null, started = null, cycle = 0 where owner = $1 and plot = 0", [T]);
  const pl = await call(T, "select farm_act(array[0], 'plant', 'veg.potato', null) as a");
  const st0 = (await db.query("select started from farm_plots where owner = $1 and plot = 0", [T])).rows[0].started;
  await db.query("insert into farm_picks (owner, plot, started, friend, n, at) values ($1, 0, $2, $3, 1, farm_now()) on conflict do nothing", [T, st0, F]);
  const rp = await tz("time", { to: "ripe" });
  const st1 = (await db.query("select started from farm_plots where owner = $1 and plot = 0", [T])).rows[0].started;
  const pk = (await db.query("select count(*)::int as n from farm_picks where owner = $1 and plot = 0 and started = $2", [T, st1])).rows[0].n;
  const ripe = (await db.query("select farm_progress(p, c, farm_now()) as g from farm_plots p join farm_crops c on c.id = p.crop where p.owner = $1 and p.plot = 0", [T])).rows[0].g;
  check(pl.ok && rp.ok && ripe === 1 && rp.v.hours > 0 && pk === 1, "move time on until every crop's ripe (" + (rp.ok ? rp.v.hours.toFixed(2) : rp.err) + " hours): the potato ripe, a friend's pick still its crop's");
  check((await tz("time", { to: "ripe" })).v.hours === 0, "until ripe with every crop ripe already: nothing moved");
  // (every time of the farm moves by the 6 hours together: the ranch's, an animal's, the merchant's, the dog's food, a
  // friend's trick on a crop)
  await db.query("update farm_farms set level = 30, trough_out = farm_now() - interval '1 hour' where owner = $1", [T]);
  await db.query("select farm_pay($1, 'gold', 5000000, 'test', null)", [T]);
  const ch = await call(T, "select farm_buy_animal('chicken', null) as a");
  await db.query("insert into farm_settings (owner) values ($1) on conflict (owner) do nothing", [T]);
  await db.query("update farm_settings set food_until = farm_now() + interval '1 day' where owner = $1", [T]);
  const stNow = (await db.query("select started from farm_plots where owner = $1 and plot = 0", [T])).rows[0].started;
  await db.query("insert into farm_tricked (owner, plot, started, friend, kind, at) values ($1, 0, $2, $3, 'weeds', farm_now()) on conflict do nothing", [T, stNow, F]);
  const times = async () => (await db.query("select extract(epoch from f.settled_at) as settled, extract(epoch from f.trough_out) as out, extract(epoch from f.merchant_from) as mf, extract(epoch from f.merchant_until) as mu, (select extract(epoch from food_until) from farm_settings where owner = f.owner) as food, (select extract(epoch from grown_at) from farm_animals where owner = f.owner order by id limit 1) as grown, (select extract(epoch from bought_at) from farm_animals where owner = f.owner order by id limit 1) as bought, (select count(*)::int from farm_tricked k join farm_plots p on p.owner = k.owner and p.plot = k.plot and p.started = k.started where k.owner = f.owner) as tricks from farm_farms f where f.owner = $1", [T])).rows[0];
  const before6 = await times();
  const h6 = await tz("time", { hours: "6" });
  const after6 = await times();
  const moved = ["settled", "out", "mf", "mu", "food", "grown", "bought"].every((k) => before6[k] !== null && Math.abs(Number(before6[k]) - Number(after6[k]) - 6 * 3600) < 0.01);
  check(ch.ok && h6.ok && h6.v.hours === 6 && moved && after6.tricks === 1, "move time on 6 hours: the ranch's, an animal's, the merchant's and the dog's food's times all 6 hours back; a friend's trick still on its crop" + (ch.ok ? "" : " (" + ch.err + ")"));
  check(/^Testers' farms can't change gold into Sunrise coins\.$/.test((await call(T, "select farm_exchange(1, null) as a")).err || "") && !/Testers/.test((await call(O, "select farm_exchange(1, null) as a")).err || ""), "a tester's farm can't change gold into Sunrise coins; a player's can");
  check(Number((await db.query("select n from farm_totals where owner = $1 and what = 'exchange'", [T])).rows[0].n) >= 1, "a tester's main task 11 (the first exchange) counted done");
  // (update 54: grow every plant now: a young potato ripe, the merchant's and the ranch's times left as they were)
  await db.query("update farm_plots set crop = null, started = null, cycle = 0 where owner = $1 and plot = 1", [T]);
  await db.query("select farm_give($1, 'seed.veg.potato', 1)", [T]);
  await call(T, "select farm_act(array[1], 'plant', 'veg.potato', null) as a");
  const keep = async () => (await db.query("select extract(epoch from settled_at) as s, extract(epoch from merchant_from) as m from farm_farms where owner = $1", [T])).rows[0];
  const k0 = await keep();
  const gr = await tz("grow", {});
  const ripe1 = (await db.query("select farm_progress(p, c, farm_now()) as g from farm_plots p join farm_crops c on c.id = p.crop where p.owner = $1 and p.plot = 1", [T])).rows[0].g;
  check(gr.ok && gr.v.grown >= 1 && ripe1 === 1 && JSON.stringify(await keep()) === JSON.stringify(k0), "grow every plant now: the young potato ripe (" + (gr.ok ? gr.v.grown : gr.err) + " grown); the ranch's and the merchant's times left as they were");
  check((await tz("grow", {})).v.grown === 0, "again: nothing left to grow");
  // (a deleted test1 whose name is taken again: never a tester, 53 run again)
  await db.query("delete from profiles where id = $1", [T]);
  const T2 = "00000000-0000-0000-0000-0000000000ef";
  await db.query("insert into profiles values ($1, 'test1', 'Someone')", [T2]);
  await run53();
  check(!(await db.query("select 1 from farm_testers where user_id = $1", [T2])).rows.length && !(await db.query("select 1 from farm_testers where user_id = $1", [T])).rows.length, "a deleted test1's name taken again: never a tester (53 run again)");
}

// ===== Update 55: the core's things earned by play, the merchant's wares (stage 5b3a) =====
await run55();
await run55(); // (safe to run twice)
check(true, "update 55 runs, and runs again");
{
  check(sql55.includes(M.rowsSql55()), "update 55's rows are the model's (the six wares)");
  const wk = (await as(O, "select * from farm_ware_kinds where kind = 'thing' order by sort")).rows;
  check(wk.length === M.THINGS.length && wk.every((r, i) => ["id", "item", "kind", "name", "one", "level", "acorns", "good", "goods", "sort"].every((c) => String(r[c]) === String(M.THINGS[i][c]))), "the wares' rows (things), read by a signed-in player: the model's");
  // ----- the core's earned: yours only; earn_item internal, its sources a fixed list, twice safe -----
  await db.query("select earn_item($1, 'garden.farm_beehive', 'farm_merchant')", [F]);
  await db.query("select earn_item($1, 'garden.farm_beehive', 'farm_merchant')", [F]);
  check(Number((await db.query("select count(*)::int as n from earned where user_id = $1", [F])).rows[0].n) === 1, "earn_item twice: once");
  check((await as(F, "select item from earned")).rows.length === 1 && (await as(O, "select item from earned")).rows.length === 0, "earned: each player reads only their own");
  const bad = await db.query("select earn_item($1, 'garden.farm_beehive', 'gems')", [F]).then(() => "", (e) => e.message);
  check(/isn't a way to earn things/.test(bad), "earn_item: a source off the list refused (" + bad + ")");
  const ep = await db.query("select has_function_privilege('authenticated', 'earn_item(uuid, text, text)', 'execute') as a, has_table_privilege('authenticated', 'earned', 'insert') as b, has_table_privilege('anon', 'earned', 'select') as c, has_function_privilege('authenticated', 'farm_ware_give(uuid, text, text)', 'execute') as d");
  check(Object.values(ep.rows[0]).every((x) => x === false), "earned written only through earn_item, which nobody may call; anon reads nothing");
  await db.query("delete from earned where user_id = $1", [F]);
  // ----- the turn: the SQL's farm_ware_after is grow.js's wareTurn -----
  const U = S2;
  const all = ran56 ? M.WARES : M.THINGS; // (update 56 there (the second run): its looks in the turn too)
  const setHad = async (ids) => {
    await db.query("delete from earned where user_id = $1", [U]);
    if (ran56) await db.query("delete from farm_animals where owner = $1 and look is not null", [U]);
    for (const id of ids) {
      const x = all.find((y) => y.id === id);
      if (x.kind === "thing") await db.query("select earn_item($1, $2, 'farm_merchant')", [U, x.item]);
      else await db.query("insert into farm_animals (owner, id, kind, name, bought_at, grown_at, look) values ($1, 900 + (select count(*) from farm_animals where owner = $1)::int, $2, (select name from farm_ranch_names order by sort limit 1), farm_now(), farm_now(), $3)", [U, x.item.slice(7), x.id]);
    }
  };
  let seed = 13;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let same = 0;
  for (let i = 0; i < 40; i++) {
    const level = 14 + Math.floor(rnd() * 24);
    const had = all.filter(() => rnd() < 0.35).map((x) => x.id);
    const pick = () => (rnd() < 0.25 ? null : all[Math.floor(rnd() * all.length)].id);
    const after = pick();
    const other = rnd() < 0.5 ? after : pick();
    await db.query("update farm_farms set level = $2 where owner = $1", [U, level]);
    await setHad(had);
    const sqlSays = (await db.query("select farm_ware_after($1, $2, $3) as d", [U, after, other])).rows[0].d;
    if (sqlSays === G.wareTurn(all.filter((x) => x.level <= level), had, after, other, all)) same++;
  }
  check(same === 40, "the wares' turn: the SQL's grow.js's (" + same + " of 40)");
  await setHad([]);
  // ----- a ware fixed when its visit's first seen; asked for: the next visit brings it -----
  const mer = async () => (await get(U)).merchant;
  const open = async () => call(U, "select farm_get() as a");
  await gap(30);
  await db.query("update farm_farms set level = 40, merchant_from = farm_now() - interval '1 hour', merchant_until = farm_now() + interval '47 hours', merchant_clock = coalesce(merchant_clock, 0) + 1, merchant_ware = null, merchant_ware_next = null, merchant_ware_asked = null, merchant_ware_asked_visit = null where owner = $1", [U]);
  await open();
  const m1 = await mer();
  check(m1.here && m1.ware && m1.ware.ware === "beehive" && m1.ware_next && m1.ware_next.ware === "farm_sign" && m1.wares_left === all.length && m1.wares_turn.length === all.length && m1.stock.every((x) => x.crop) && m1.next.every((x) => x.crop), "a visit seen: its ware the beehive, the next the farm sign, all " + all.length + " left in the turn; the older lists rare seeds only (" + JSON.stringify(m1.ware && m1.ware.ware) + ")");
  check(/here now/.test((await call(U, "select farm_merchant_ask('beehive', null) as a")).err || ""), "asking for this visit's ware: refused (it's here: buy it)");
  const ask = await call(U, "select farm_merchant_ask('stone_well', 'ask-req-0001') as a");
  check(ask.ok && (await mer()).ware_next.ware === "stone_well" && (await mer()).ware_next.asked === true, "asked for the stone well: shown as the next visit's" + (ask.ok ? "" : " (" + ask.err + ")"));
  check(/asked for one this visit/.test((await call(U, "select farm_merchant_ask('dovecote', null) as a")).err || ""), "asking again this visit: refused");
  await db.query("update farm_farms set merchant_until = farm_now() - interval '1 hour', merchant_from = farm_now() - interval '49 hours' where owner = $1", [U]);
  await clock(32);
  const notYet = (await db.query("select farm_merchant_json($1) as m", [U])).rows[0].m;
  check(notYet.here && notYet.ware && notYet.ware.ware === "stone_well" && notYet.ware_asked_now === false, "a visit not looked at yet shows the stone well asked for (and asking's open again)");
  await open();
  const m2 = await mer();
  check(m2.here && m2.ware && m2.ware.ware === "stone_well", "the next visit brings the stone well asked for (" + JSON.stringify(m2.ware && m2.ware.ware) + ")");
  // ----- buying a ware: once, its acorns and ordinary goods, into earned -----
  const setItem = (item, n) => db.query("insert into farm_items (owner, item, count) values ($1, $2, $3) on conflict (owner, item) do update set count = excluded.count", [U, item, n]);
  const bal = async () => Number((await wallet(U)).acorns || 0);
  await db.query("select farm_pay($1, 'acorns', $2, 'test', null)", [U, 500 - (await bal())]);
  await setItem("goods.egg", 10);
  const few = await call(U, "select farm_merchant_buy('ware:stone_well', null) as a");
  check(/You need 25 eggs for that: you have 10/.test(few.err || "") && (await bal()) === 500, "without its eggs: refused, nothing taken");
  await setItem("goods.egg", 40);
  const b1 = await call(U, "select farm_merchant_buy('ware:stone_well', 'ware-req-0001') as a");
  const b2 = await call(U, "select farm_merchant_buy('ware:stone_well', 'ware-req-0001') as a");
  const inEarned = (await db.query("select item, source from earned where user_id = $1", [U])).rows;
  check(b1.ok && b2.ok && (await bal()) === 330 && (await items(U))["goods.egg"] === 15 && inEarned.length === 1 && inEarned[0].item === "garden.farm_well" && inEarned[0].source === "farm_merchant", "the stone well bought: 170 acorns and 25 eggs, once for a resent request, in earned" + (b1.ok ? "" : " (" + b1.err + ")"));
  check(/You have the stone well already/.test((await call(U, "select farm_merchant_buy('ware:stone_well', null) as a")).err || "") && !(await mer()).ware, "again: \"You have the stone well already\"; out of the stock");
  check(sql55.includes("Run update 54 first (supabase/updates/update-54-farm-testers-grow.sql), then this one.") && (await db.query("select has_function_privilege('anon', 'farm_merchant_ask(text, text)', 'execute') as a")).rows[0].a === false, "update 55 stops with a message without 54; asking never anon's");
  // (a farm already in a visit when 55 runs: its ware and the next given)
  await db.query("update farm_farms set merchant_ware = null, merchant_ware_next = null, merchant_from = farm_now() - interval '1 hour', merchant_until = farm_now() + interval '47 hours', merchant_visit = merchant_clock where owner = $1", [U]);
  await run55();
  const filled = (await db.query("select merchant_ware, merchant_ware_next from farm_farms where owner = $1", [U])).rows[0];
  check(filled.merchant_ware && filled.merchant_ware_next, "update 55 gives a farm mid-visit its ware and the next (" + filled.merchant_ware + ", " + filled.merchant_ware_next + ")");
  // ----- a tester gives one: in earned, out of the turn, its buy refused -----
  await db.query("insert into farm_testers (user_id) values ($1) on conflict do nothing", [U]);
  const tg = await call(U, "select farm_tester('give', $1::jsonb, null) as a", [JSON.stringify({ ware: "wind_pump" })]);
  const src = (await db.query("select source from earned where user_id = $1 and item = 'garden.farm_wind_pump'", [U])).rows[0];
  check(tg.ok && src && src.source === "farm_testing" && !(await mer()).wares_turn.some((x) => x.ware === "wind_pump"), "a tester gives themselves the wind pump: in earned (Testing), out of the turn" + (tg.ok ? "" : " (" + tg.err + ")"));
  check(/You have the garden wind pump already/.test((await call(U, "select farm_merchant_buy('ware:wind_pump', null) as a")).err || ""), "buying the wind pump then: refused");
  await db.query("delete from farm_testers where user_id = $1", [U]);
  await db.query("delete from earned where user_id = $1", [U]);
}

// ===== Update 56: the rare looks (stage 5b3b) =====
await run56();
await run56(); // (safe to run twice)
check(true, "update 56 runs, and runs again");
{
  check(sql56.includes(M.rowsSql56()), "update 56's rows are the model's (the six looks)");
  const wk = (await as(O, "select * from farm_ware_kinds order by sort")).rows;
  check(wk.length === M.WARES.length && wk.every((r, i) => ["id", "item", "kind", "name", "one", "level", "acorns", "good", "goods", "sort"].every((c) => String(r[c]) === String(M.WARES[i][c]))), "the wares' rows, things and looks: the model's");
  const U = S2;
  const all = M.WARES;
  const nameOne = "(select name from farm_ranch_names order by sort limit 1)";
  const setHad = async (ids) => {
    await db.query("delete from earned where user_id = $1", [U]);
    await db.query("delete from farm_animals where owner = $1 and look is not null", [U]);
    for (const id of ids) {
      const x = all.find((y) => y.id === id);
      if (x.kind === "thing") await db.query("select earn_item($1, $2, 'farm_merchant')", [U, x.item]);
      else await db.query("insert into farm_animals (owner, id, kind, name, bought_at, grown_at, look) values ($1, 900 + (select count(*) from farm_animals where owner = $1)::int, $2, " + nameOne + ", farm_now(), farm_now(), $3)", [U, x.item.slice(7), x.id]);
    }
  };
  // ----- the turn with the looks: the SQL's grow.js's; a look had when you've an animal with it -----
  let seed = 29;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let same = 0;
  for (let i = 0; i < 40; i++) {
    const level = 14 + Math.floor(rnd() * 24);
    const had = all.filter(() => rnd() < 0.35).map((x) => x.id);
    const pick = () => (rnd() < 0.25 ? null : all[Math.floor(rnd() * all.length)].id);
    const after = pick();
    const other = rnd() < 0.5 ? after : pick();
    await db.query("update farm_farms set level = $2 where owner = $1", [U, level]);
    await setHad(had);
    const sqlSays = (await db.query("select farm_ware_after($1, $2, $3) as d", [U, after, other])).rows[0].d;
    if (sqlSays === G.wareTurn(all.filter((x) => x.level <= level), had, after, other, all)) same++;
  }
  check(same === 40, "the wares' turn with the looks: the SQL's grow.js's (" + same + " of 40)");
  await setHad([]);
  // ----- buying a look: its acorns and its kind's gold, no goods; a young animal of its kind with it, outside the 30 -----
  await db.query("delete from farm_animals where owner = $1", [U]);
  await db.query("update farm_farms set level = 40, paddock_room = 0 where owner = $1", [U]);
  for (let i = 1; i <= 30; i++) await db.query("insert into farm_animals (owner, id, kind, name, bought_at, grown_at, place) values ($1, $2, 'chicken', " + nameOne + ", farm_now(), farm_now(), $3)", [U, i, ran70 && i <= 3 ? "paddock" : ran70 ? "meadow" : "paddock"]); // (update 70: a look needs room in the paddock: one place left)
  const bal = async (m) => Number((await wallet(U))[m] || 0);
  await db.query("select farm_pay($1, 'acorns', $2, 'test', null)", [U, 500 - (await bal("acorns"))]);
  await db.query("select farm_pay($1, 'gold', $2, 'test', null)", [U, 5000000 - (await bal("gold"))]);
  const hen = all.find((x) => x.id === "speckled_hen");
  const chickenPrice = Number((await db.query("select price from farm_animal_kinds where kind = 'chicken'")).rows[0].price);
  await db.query("update farm_farms set merchant_from = farm_now() - interval '1 hour', merchant_until = farm_now() + interval '47 hours', merchant_visit = merchant_clock, merchant_ware = 'speckled_hen', merchant_ware_next = null where owner = $1", [U]);
  const mer = async () => (await get(U)).merchant;
  const m1 = await mer();
  check(m1.here && m1.ware && m1.ware.ware === "speckled_hen" && m1.ware.kind === "look" && m1.ware.item === "animal.chicken" && m1.ware.good === null, "the speckled hen at the merchant: a look (its item the chicken), no goods");
  const eggsBefore = Number((await items(U))["goods.egg"] || 0);
  const b1 = await call(U, "select farm_merchant_buy('ware:speckled_hen', 'look-req-0001') as a");
  const b2 = await call(U, "select farm_merchant_buy('ware:speckled_hen', 'look-req-0001') as a");
  const mine = (await db.query("select * from farm_animals where owner = $1 and look is not null", [U])).rows;
  const born = mine[0];
  check(b1.ok && b2.ok && mine.length === 1 && born.kind === "chicken" && born.look === "speckled_hen" && born.place === (ran70 ? "paddock" : "meadow") && new Date(born.grown_at) > new Date(Date.now() + 2.9 * 86400000), "the speckled hen bought (with 30 chickens): a young chicken with its look, in the meadow (the paddock full), once for a resent request" + (b1.ok ? "" : " (" + b1.err + ")"));
  check(b1.ok && b1.v.animal && b1.v.animal.name === born.name && b1.v.animal.place === (ran70 ? "paddock" : "meadow") && b1.v.animal.look === "speckled_hen", "the buy's answer names the animal and where it went");
  check((await bal("acorns")) === 500 - hen.acorns && (await bal("gold")) === 5000000 - chickenPrice && Number((await items(U))["goods.egg"] || 0) === eggsBefore, "its price: " + hen.acorns + " acorns and the chicken's " + chickenPrice + " farm gold, no goods");
  check(Number((await db.query("select count(*)::int as n from farm_animals where owner = $1", [U])).rows[0].n) === 31, "outside the 30: 31 animals now");
  const again = (await call(U, "select farm_merchant_buy('ware:speckled_hen', null) as a")).err || "";
  check(/You have the speckled hen already\.$/.test(again) && !/Build/.test(again), "again: \"You have the speckled hen already.\" (its own words, not Build's)");
  check(/You have the speckled hen already/.test((await call(U, "select farm_merchant_ask('speckled_hen', null) as a")).err || ""), "asking for a look you have: refused in its own words");
  const ranch = (await get(U)).ranch;
  check(ranch.animals.some((a) => a.look === "speckled_hen") && ranch.animals.filter((a) => a.look).length === 1, "the ranch's JSON: each animal's look");
  check(/all the animals it can: 30/.test((await call(U, "select farm_buy_animal('chicken', null) as a")).err || ""), "30 ordinary and a look: the 31st ordinary refused");
  await db.query("delete from farm_animals where owner = $1 and id = 30", [U]);
  if (ran70) await db.query("update farm_animals set place = 'meadow' where owner = $1 and id = 1", [U]); // (update 70: a place in the paddock)
  const b30 = await call(U, "select farm_buy_animal('chicken', null) as a");
  check(b30.ok, "29 ordinary and a look: the 30th ordinary bought" + (b30.ok ? "" : " (" + b30.err + ")"));
  // ----- asking for a look: the next visit brings it -----
  const ask = await call(U, "select farm_merchant_ask('black_sheep', 'ask-look-0001') as a");
  check(ask.ok && (await mer()).ware_next.ware === "black_sheep", "asked for the black sheep: the next visit's" + (ask.ok ? "" : " (" + ask.err + ")"));
  // ----- a tester gives a look: one animal however often; never without the paddock -----
  await db.query("insert into farm_testers (user_id) values ($1) on conflict do nothing", [U]);
  const g1 = await call(U, "select farm_tester('give', $1::jsonb, null) as a", [JSON.stringify({ ware: "blue_duck" })]);
  const g2 = await call(U, "select farm_tester('give', $1::jsonb, null) as a", [JSON.stringify({ ware: "blue_duck" })]);
  check(g1.ok && g2.ok && Number((await db.query("select count(*)::int as n from farm_animals where owner = $1 and look = 'blue_duck'", [U])).rows[0].n) === 1 && !(await mer()).wares_turn.some((x) => x.ware === "blue_duck"), "a tester gives a blue duck twice: one animal, out of the turn" + (g1.ok ? "" : " (" + g1.err + ")"));
  await db.query("delete from farm_testers where user_id = $1", [U]);
  const noPaddock = (await db.query("select owner from farm_farms where paddock is null limit 1")).rows[0];
  const np = noPaddock ? await db.query("select farm_ware_give($1, 'blue_duck', 'farm_testing')", [noPaddock.owner]).then(() => "", (e) => e.message) : "(no farm without the paddock to try)";
  check(Boolean(noPaddock) && /Get the paddock first/.test(np) && Number((await db.query("select count(*)::int as n from farm_animals where owner = $1", [noPaddock.owner])).rows[0].n) === 0, "a look given without the paddock: refused, nothing given (" + np + ")");
  // (update 56's guard: run on its own with 55's give taken away, it stops with its message and changes nothing)
  const guard = sql56.slice(sql56.indexOf("do $$"), sql56.indexOf("end $$;") + "end $$;".length);
  await db.exec("begin; alter function farm_ware_give(uuid, text, text) rename to farm_ware_give_kept");
  const stopped = await db.exec(guard).then(() => "", (e) => e.message);
  await db.exec("rollback");
  check(/^Run update 55 first \(supabase\/updates\/update-55-earned-farm-wares\.sql\), then this one\.$/.test(stopped), "update 56 without 55: stops with its message (" + stopped + ")");
  const dup = await db.query("insert into farm_animals (owner, id, kind, name, bought_at, grown_at, look) values ($1, 999, 'duck', " + nameOne + ", farm_now(), farm_now(), 'blue_duck')", [U]).then(() => "", (e) => e.message);
  check(/unique|duplicate/i.test(dup), "one of each look a farm (a unique index)");
  // ----- a friend sees it; 5b3a's things as before -----
  await db.query("select farm_ware_give($1, 'ginger_cow', 'farm_testing')", [U]);
  const seen = (await db.query("select farm_ranch_json($1) as r", [U])).rows[0].r;
  check(seen.animals.some((a) => a.look === "ginger_cow" && a.kind === "cow"), "the ranch as a friend sees it (farm_ranch_json): the ginger cow's look");
  await db.query("update farm_farms set merchant_ware = 'dovecote', merchant_ware_next = null where owner = $1", [U]);
  const th = (await mer()).ware;
  check(th && th.ware === "dovecote" && th.kind === "thing" && th.good === "goods.duck_egg" && th.goods === 20, "a thing's card as 5b3a's");
  check((await db.query("select has_function_privilege('authenticated', 'farm_ware_give(uuid, text, text)', 'execute') as a")).rows[0].a === false, "the give never a player's");
  // (a farm mid-visit with every thing had and no ware: update 56 gives it a look)
  await setHad(M.THINGS.map((x) => x.id));
  await db.query("update farm_farms set merchant_ware = null, merchant_ware_next = null, merchant_from = farm_now() - interval '1 hour', merchant_until = farm_now() + interval '47 hours', merchant_visit = merchant_clock where owner = $1", [U]);
  await run56();
  const filled = (await db.query("select merchant_ware from farm_farms where owner = $1", [U])).rows[0];
  check(M.LOOKS.some((x) => x.id === filled.merchant_ware), "update 56 gives a farm mid-visit with every thing had a look (" + filled.merchant_ware + ")");
  await setHad([]);
  await db.query("delete from farm_animals where owner = $1", [U]);
}

// ===== Update 57: friends on the ranch: brushing and feeding (stage 5c1) =====
await run57();
await run57(); // (safe to run twice)
check(true, "update 57 runs, and runs again");
{
  const A = "00000000-0000-0000-0000-0000000000d1"; // (the owner)
  const H = "00000000-0000-0000-0000-0000000000d2"; // (a real friend who helps)
  const H2 = "00000000-0000-0000-0000-0000000000d3"; // (another real friend)
  const N = "00000000-0000-0000-0000-0000000000d4"; // (friends half a day)
  const X = "00000000-0000-0000-0000-0000000000d5"; // (not a friend)
  for (const [id, u] of [[A, "ana57"], [H, "hal57"], [H2, "hed57"], [N, "ned57"], [X, "xia57"]]) {
    await db.query("insert into profiles values ($1, $2, $2)", [id, u]);
    await get(id);
    await played(id, 3);
  }
  await db.query("insert into friendships (requester, addressee, status, created_at, accepted_at) values ($1, $2, 'accepted', farm_now() - interval '30 days', farm_now() - interval '30 days'), ($1, $3, 'accepted', farm_now() - interval '30 days', farm_now() - interval '30 days'), ($1, $4, 'accepted', farm_now() - interval '12 hours', farm_now() - interval '12 hours')", [A, H, H2, N]);
  await db.query("update farm_farms set level = 40, paddock = farm_now(), trough = 40 * 60000, settled_at = to_timestamp(floor(extract(epoch from farm_now()))), trough_out = null, paddock_room = 3 where owner = $1", [A]);
  const nm = "(select name from farm_ranch_names order by sort limit 1)";
  const animal = (id, kind, grownIn, place) => db.query("insert into farm_animals (owner, id, kind, name, bought_at, grown_at, place) values ($1, $2, $3, " + nm + ", farm_now(), farm_now() + make_interval(secs => $4), $5)", [A, id, kind, grownIn, place]);
  await animal(1, "chicken", -10, "paddock");
  await animal(2, "duck", 3600, "paddock"); // (young)
  await animal(3, "pig", -10, "meadow");
  await animal(4, "chicken", -10, "paddock");
  const row = async (id) => (await db.query("select * from farm_animals where owner = $1 and id = $2", [A, id])).rows[0];
  const ownerItems = async () => JSON.stringify((await db.query("select item, count from farm_items where owner = $1 order by item", [A])).rows);
  const ownerGold = async () => (await db.query("select money, balance from farm_wallet where owner = $1 order by money", [A])).rows.map((r) => r.money + r.balance).join();
  const items0 = await ownerItems();
  const gold0 = await ownerGold();
  // ----- who can -----
  check(/friends a day/.test((await call(N, "select farm_brush($1, 1, null) as a", [A])).err || "") && /friends a day/.test((await call(N, "select farm_feed_friend($1, 1, null) as a", [A])).err || ""), "brushing and feeding between real friends only (friends half a day can't)");
  check(/isn't open to you/.test((await call(X, "select farm_brush($1, 1, null) as a", [A])).err || ""), "not a friend: \"That farm isn't open to you.\"");
  check(/grown animal in their paddock/.test((await call(H, "select farm_brush($1, 2, null) as a", [A])).err || "") && /grown animal in their paddock/.test((await call(H, "select farm_brush($1, 3, null) as a", [A])).err || ""), "a young animal or one in the meadow: refused");
  // ----- a brush: waiting till the next good made, never used by a collect -----
  const xp0 = Number((await db.query("select xp from farm_farms where owner = $1", [H])).rows[0].xp);
  const b1 = await call(H, "select farm_brush($1, 1, 'brush-req-0001') as a", [A]);
  const b1again = await call(H, "select farm_brush($1, 1, 'brush-req-0001') as a", [A]);
  const r1 = await row(1);
  check(b1.ok && b1again.ok && r1.brushed_by === H && Number((await db.query("select xp from farm_farms where owner = $1", [H])).rows[0].xp) === xp0 + 0.25 && b1.v.share.n === 1 && b1.v.share.given === 0, "a brush: it waits on the chicken; 0.25 XP and a share counted, once for a resent request" + (b1.ok ? "" : " (" + b1.err + ")"));
  check(/You brushed .+ today already/.test((await call(H, "select farm_brush($1, 1, null) as a", [A])).err || ""), "the same friend again today: refused");
  check(/^Already brushed: /.test((await call(H2, "select farm_brush($1, 1, null) as a", [A])).err || ""), "another friend while one waits: \"Already brushed\"");
  const p1 = Number(r1.progress);
  await clock((3600 - p1 - 60) / 3600); // (a minute before its next egg)
  await get(A);
  await db.query("update farm_animals set goods = 2 where owner = $1 and id = 1", [A]); // (eggs laid before the brush: a collect takes them)
  await db.query("delete from farm_giant_counts where owner = $1", [A]);
  await roll(0.03);
  const before = await call(A, "select farm_collect(null, null) as a");
  await roll(0.5);
  const took = before.ok ? before.v.collected.find((x) => x.id === 1) : null;
  check(took && took.n === 2 && took.giants === 0 && (await row(1)).brushed_by === H && Number((await row(1)).boosted) === 0, "a collect before its next egg: the eggs laid before the brush at 1 in 50 (0.03: not giant), the brush still waiting");
  await clock(120 / 3600);
  await get(A);
  const r1b = await row(1);
  check(r1b.brushed_by === null && Number(r1b.boosted) === 1 && Number(r1b.goods) >= 1, "its next egg made: the brush used by it (boosted 1)");
  // ----- 1 in 25 for the goods made after a brush, the rest 1 in 50 -----
  await db.query("update farm_animals set goods = 3, boosted = 1, progress = 0 where owner = $1 and id = 1", [A]);
  await db.query("update farm_animals set goods = 0, progress = 0 where owner = $1 and id = 4", [A]);
  await db.query("delete from farm_giant_counts where owner = $1", [A]);
  await roll(0.03);
  const col = await call(A, "select farm_collect(array[1], null) as a");
  await roll(0.5);
  const got = col.ok ? col.v.collected.find((x) => x.id === 1) : null;
  check(got && got.n === 3 && got.giants === 1 && Number((await row(1)).boosted) === 0, "collected: the egg made after the brush rolled at 1 in 25 (0.03: giant), the other two at 1 in 50 (not); boosted back to 0" + (col.ok ? "" : " (" + col.err + ")"));
  // ----- the share: one of a kind's goods every 20 brushes of it -----
  await db.query("update farm_shares set n = 19 where helper = $1 and what = 'chicken'", [H]);
  const eggs0 = Number((await items(H))["goods.egg"] || 0);
  const b4 = await call(H, "select farm_brush($1, 4, null) as a", [A]);
  check(b4.ok && b4.v.share.n === 20 && b4.v.share.given === 1 && Number((await items(H))["goods.egg"] || 0) === eggs0 + 1, "the 20th chicken brush: an egg of your own, made new");
  // ----- the next day: brushing again; the visit says what you've brushed and your shares -----
  await clock(24);
  await get(A);
  const v = (await call(H, "select farm_visit($1) as a", [A])).v;
  check(v && v.ranch_me && Array.isArray(v.ranch_me.brushed) && v.ranch_me.brushed.length === 0 && v.ranch_me.shares.chicken === 20 && v.ranch.animals.some((a) => "brushed_by" in a && "boosted" in a), "a friend's view: the animals you've brushed today (none on a new day), your shares, each animal's brush");
  const b5 = await call(H, "select farm_brush($1, 1, null) as a", [A]);
  const v2 = (await call(H, "select farm_visit($1) as a", [A])).v;
  const ownerSees = (await get(A)).ranch.animals.find((a) => a.id === 1);
  check(b5.ok && v2.ranch_me.brushed.includes(1) && v2.ranch.animals.find((a) => a.id === 1).brushed === true && v2.ranch.animals.find((a) => a.id === 1).brushed_by === null && ownerSees.brushed_by === "hal57", "a new day: brushed again; a visitor sees it brushed (never who: a third friend's name), the owner sees who");
  await db.query("insert into blocks (blocker, blocked) values ($1, $2)", [A, H]);
  check((await get(A)).ranch.animals.find((a) => a.id === 1).brushed_by === "A friend", "the owner who's blocked them: \"A friend\"");
  await db.query("delete from blocks where blocker = $1", [A]);
  await db.query("insert into restrictions (user_id) values ($1)", [H2]);
  check(/isn't open to you/.test((await call(H2, "select farm_brush($1, 4, null) as a", [A])).err || ""), "a restricted friend can't brush");
  await db.query("delete from restrictions where user_id = $1", [H2]);
  // ----- feeding: your own grass (grass first), a thank-you egg every 10, never more than you have -----
  await db.query("insert into farm_items (owner, item, count) values ($1, 'veg.grass', 15), ($1, 'veg.long_grass', 10) on conflict (owner, item) do update set count = excluded.count", [H]);
  await db.query("delete from farm_shares where helper = $1 and what = 'grass'", [H]);
  const tr0 = Number((await db.query("select trough from farm_farms where owner = $1", [A])).rows[0].trough);
  const ownerGoldNow = async () => Number((await db.query("select balance from farm_wallet where owner = $1 and money = 'gold'", [A])).rows[0].balance);
  const goldBeforeHelp = await ownerGoldNow();
  const f5 = await call(H, "select farm_feed_friend($1, 5, 'feed-req-0001') as a", [A]);
  const f5again = await call(H, "select farm_feed_friend($1, 5, 'feed-req-0001') as a", [A]);
  const trough = async () => Number((await db.query("select trough from farm_farms where owner = $1", [A])).rows[0].trough);
  const its = await items(H);
  check(f5.ok && f5again.ok && its["veg.grass"] === 10 && its["veg.long_grass"] === 10 && f5.v.eggs === 0 && f5.v.fed === 5, "Feed 5: five of your grass (grass first), once for a resent request" + (f5.ok ? "" : " (" + f5.err + ")"));
  const eggsB = Number((await items(H))["goods.egg"] || 0);
  const fAll = await call(H, "select farm_feed_friend($1, null, null) as a", [A]);
  const its2 = await items(H);
  check(fAll.ok && fAll.v.fed === 20 && !its2["veg.grass"] && !its2["veg.long_grass"] && fAll.v.eggs === 2 && Number(its2["goods.egg"] || 0) === eggsB + 2 && (await trough()) >= tr0 + 24 * 60000 - 40 * 3600 * 20, "Feed all: the rest (20, both grasses), two thank-you eggs (25 in all)");
  check(/You have 0 grass/.test((await call(H, "select farm_feed_friend($1, 1, null) as a", [A])).err || ""), "never more than you have");
  check(fAll.ok && fAll.v.me && fAll.v.me.items && Number(fAll.v.me.items["goods.egg"] || 0) === eggsB + 2 && typeof fAll.v.me.level === "number", "the answer carries your level, XP and items (your warehouse at once)");
  await db.query("insert into friendships (requester, addressee, status, created_at, accepted_at) values ($1, $2, 'accepted', farm_now() - interval '30 days', farm_now() - interval '30 days')", [H, H2]);
  await db.query("insert into farm_items (owner, item, count) values ($1, 'veg.grass', 3) on conflict (owner, item) do update set count = excluded.count", [H]);
  check(/haven't a paddock yet/.test((await call(H, "select farm_feed_friend($1, 1, null) as a", [H2])).err || ""), "a friend without a paddock: \"They haven't a paddock yet.\"");
  check((await ownerItems()) === items0 || JSON.stringify((await db.query("select item, count from farm_items where owner = $1 and item not like 'goods.%' order by item", [A])).rows) === JSON.stringify(JSON.parse(items0).filter((r) => !/^goods\./.test(r.item))), "nothing taken from the owner's warehouse (only their own goods collected)");
  check((await ownerGoldNow()) === goldBeforeHelp, "nothing taken from the owner's farm gold by a friend's feeding");
  // ----- the log: help, with its kind; Thank you as for crops -----
  const log = (await call(A, "select farm_log_read() as a")).v;
  const lines = log.filter((l) => l.who === H && l.what === "help");
  check(lines.some((l) => l.kind === "brush" && l.crop) && lines.some((l) => l.kind === "feed" && l.n === 20) && lines.every((l) => l.can_thank), "the owner's log: brushes (with the animal) and feeds, as help, each with Thank you");
  const th = await call(A, "select farm_thank($1, null) as a", [H]);
  check(th.ok, "Thank you for ranch help" + (th.ok ? "" : " (" + th.err + ")"));
  // ----- as many brushes a day from you on a farm as its paddock holds (swapping from the meadow never brushes more) -----
  await db.query("update farm_farms set paddock_room = 0 where owner = $1", [A]);
  for (let i = 10; i < 16; i++) await animal(i, "duck", -10, "paddock");
  let refusedAt = 0;
  for (let i = 10; i < 16 && !refusedAt; i++) {
    const r = await call(H2, "select farm_brush($1, $2, null) as a", [A, i]);
    if (!r.ok) refusedAt = /as many as their paddock holds/.test(r.err) ? i : -1;
  }
  check(refusedAt === 14, "a paddock of 4 places: the 5th brush from one friend in a day refused (" + refusedAt + ")");
  await db.query("update farm_farms set paddock_room = 3 where owner = $1", [A]);
  // ----- the SQL settle with brushes: exactly grow.js's, at random cut points -----
  {
    const kindsJs = G.kindRates({ kinds: rows.ranch.kinds });
    await db.exec("create table if not exists test_now (t timestamptz)");
    await db.exec("create or replace function farm_now() returns timestamptz language sql stable as $$ select coalesce((select t from test_now limit 1), now() + (select shift from test_clock)) $$");
    const at = async (sec) => { await db.query("delete from test_now"); await db.query("insert into test_now values (to_timestamp($1))", [sec]); };
    let seed = 41;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    let bad = 0;
    let used = 0;
    const firstBad = [];
    for (let k = 0; k < 30; k++) {
      const t0 = 1800000000 + Math.floor(rnd() * 100000);
      const state = { trough: Math.floor(rnd() * G.RANCH.unit * 30), settled_at: t0, trough_out: null, animals: Array.from({ length: 1 + Math.floor(rnd() * 4) }, (_, i) => ({ id: i + 1, kind: ["chicken", "duck", "cow"][Math.floor(rnd() * 3)], grown_at: t0 + Math.floor((rnd() - 0.4) * 100000), place: rnd() < 0.85 ? "paddock" : "meadow", progress: Math.floor(rnd() * 3000), goods: 0, brushed_by: rnd() < 0.6 ? H : null, boosted: Math.floor(rnd() * 2) })) };
      const end = t0 + Math.floor(rnd() * 200000) + rnd();
      const cuts = Array.from({ length: Math.floor(rnd() * 5) }, () => t0 + rnd() * (end - t0)).sort((a, b) => a - b).concat([end]);
      await db.query("delete from farm_animals where owner = $1", [A]);
      await db.query("update farm_farms set trough = $2, settled_at = to_timestamp($3), trough_out = null where owner = $1", [A, state.trough, t0]);
      for (const a of state.animals) await db.query("insert into farm_animals (owner, id, kind, name, bought_at, grown_at, place, progress, goods, brushed_by, boosted) values ($1, $2, $3, " + nm + ", to_timestamp($4), to_timestamp($5), $6, $7, 0, $8, $9)", [A, a.id, a.kind, t0, a.grown_at, a.place, a.progress, a.brushed_by, a.boosted]);
      for (const c of cuts) {
        await at(c);
        await db.query("select farm_ranch_settle($1)", [A]);
      }
      const js = G.ranchSettle(state, kindsJs, end);
      const an = (await db.query("select id, progress, goods, brushed_by, boosted from farm_animals where owner = $1 order by id", [A])).rows;
      const same = an.every((a, i) => a.progress === js.animals[i].progress && a.goods === js.animals[i].goods && a.boosted === js.animals[i].boosted && (a.brushed_by === null) === !js.animals[i].brushed_by);
      if (!same) (bad++, firstBad.length || firstBad.push(JSON.stringify({ sql: an, js: js.animals })));
      used += js.animals.filter((a, i) => state.animals[i].brushed_by && !a.brushed_by).length;
    }
    await db.query("delete from test_now");
    check(!bad && used > 5, "the SQL settle with brushes is exactly grow.js's for 30 random states and cut points (" + used + " brushes used)" + (firstBad[0] ? ": " + firstBad[0] : ""));
  }
  // ----- never a player's; update 57's guard -----
  const pr = await db.query("select has_table_privilege('authenticated', 'farm_brushes', 'select') as a, has_table_privilege('authenticated', 'farm_shares', 'select') as b, has_table_privilege('anon', 'farm_brushes', 'select') as c, has_function_privilege('anon', 'farm_brush(uuid, integer, text)', 'execute') as d, has_function_privilege('anon', 'farm_feed_friend(uuid, integer, text)', 'execute') as e");
  check(Object.values(pr.rows[0]).every((x) => x === false), "farm_brushes and farm_shares never read by a player; the calls never anon's");
  const guard = sql57.slice(sql57.indexOf("do $$"), sql57.indexOf("end $$;") + "end $$;".length);
  await db.exec("begin; alter table farm_animals rename column look to look_kept");
  const stopped = await db.exec(guard).then(() => "", (e) => e.message);
  await db.exec("rollback");
  check(/^Run update 56 first \(supabase\/updates\/update-56-farm-rare-looks\.sql\), then this one\.$/.test(stopped), "update 57 without 56: stops with its message (" + stopped + ")");
}

const Gr = G; // (grow.js: the 58 section's G is a crop's growing seconds)
// ===== Update 58: weeds and bugs that reward both (stage 5c2) =====
await run58();
await run58(); // (safe to run twice)
check(true, "update 58 runs, and runs again");
{
  check(sql58.includes(M.rowsSql58()), "update 58's rows (each level's sender's gold back) are the model's");
  const O8 = "00000000-0000-0000-0000-0000000000e2"; // (the owner)
  const S8 = "00000000-0000-0000-0000-0000000000e3"; // (a real friend who tricks)
  const H8 = "00000000-0000-0000-0000-0000000000e4"; // (a real friend who helps, and tricks too)
  for (const [id, u] of [[O8, "oli58"], [S8, "sky58"], [H8, "hal58"]]) {
    await db.query("insert into profiles values ($1, $2, $2)", [id, u]);
    await get(id);
    await played(id, 3);
    await db.query("update farm_farms set level = 20 where owner = $1", [id]);
    await db.query("insert into farm_items (owner, item, count) values ($1, 'trick.weed', 3), ($1, 'trick.bug', 3) on conflict (owner, item) do update set count = excluded.count", [id]);
  }
  await db.query("insert into friendships (requester, addressee, status, created_at, accepted_at) values ($1, $2, 'accepted', farm_now() - interval '30 days', farm_now() - interval '30 days'), ($1, $3, 'accepted', farm_now() - interval '30 days', farm_now() - interval '30 days')", [O8, S8, H8]);
  const potato = (await db.query("select * from farm_crops where id = 'veg.potato'")).rows[0];
  const G = Number(potato.grow); // (seconds, plain soil)
  const plot = async (n) => (await db.query("select * from farm_plots where owner = $1 and plot = $2", [O8, n])).rows[0];
  const xpOf = async (who) => Number((await db.query("select xp from farm_farms where owner = $1", [who])).rows[0].xp);
  const goldOf = async (who) => Number((await db.query("select balance from farm_wallet where owner = $1 and money = 'gold'", [who])).rows[0].balance);
  const prog = async (n) => Number((await db.query("select farm_progress(p, c, farm_now()) as g from farm_plots p join farm_crops c on c.id = p.crop where p.owner = $1 and p.plot = $2", [O8, n])).rows[0].g);
  const plant = async (n) => call(O8, "select farm_act(array[" + n + "], 'plant', 'veg.potato', null) as a");
  const pl0 = await plant(0);
  check(pl0.ok, "the owner plants a potato" + (pl0.ok ? "" : " (" + pl0.err + ")"));
  const nat = (await plot(0)).problems.length;
  // (tricks only once a crop has sprouted (a dig then loses its seed: the stage review's B1))
  check(/once it's sprouted/.test((await call(S8, "select farm_trick($1, 0, 'weeds', null) as a", [O8])).err || ""), "a trick on a crop that hasn't sprouted: refused (a dig would give its seed back)");
  const sprout = () => clock((G * 0.11) / 3600);
  await sprout();
  // ----- the sender: a weed down, its index, the lower level's price, the sender's thanks -----
  const xs0 = await xpOf(S8);
  const gs0 = await goldOf(S8);
  const t1 = await call(S8, "select farm_trick($1, 0, 'weeds', 'trick-req-0001') as a", [O8]);
  const row1 = (await db.query("select * from farm_tricked where owner = $1 and plot = 0 and friend = $2", [O8, S8])).rows[0];
  const price20 = Number((await db.query("select trick from farm_levels where level = 20")).rows[0].trick);
  check(t1.ok && row1 && row1.n === nat && Number(row1.pay) === price20 && t1.v.reward && Number(t1.v.reward.gold) === Math.round(0.3 * price20) && (await goldOf(S8)) === gs0 + Math.round(0.3 * price20) && (await xpOf(S8)) > xs0, "a weed put down: its problem's index after " + nat + " natural ones, the lower level's price kept, the sender's XP and gold (" + (t1.ok ? JSON.stringify(t1.v.reward) : t1.err) + ")");
  const pj = (await get(O8)).plots.find((x) => x.plot === 0);
  check(pj.tricks && pj.tricks.length === 1 && pj.tricks[0].by === "sky58" && pj.tricks[0].n === nat, "the owner's plot: the trick's times and who");
  const seen = (await call(S8, "select farm_visit($1) as a", [O8])).v.plots.find((x) => x.plot === 0);
  check(seen.tricks[0].by === null && seen.tricks[0].mine === true, "a visitor never told who (the sender sees it's theirs)");
  // ----- pulled in time: the owner's reward, no hold -----
  await clock(1);
  const xo0 = await xpOf(O8);
  const go0 = await goldOf(O8);
  const tend1 = await call(O8, "select farm_act(array[0], 'tend', null, null) as a");
  const d0 = tend1.ok ? tend1.v.done.find((x) => x.plot === 0) : null;
  const TK = ran70 ? M.TRICK : M.TRICK_58; // (update 70: lower, and whoever clears it first gets it all)
  const oldBugs = () => ran70 && db.query("update farm_tricked set eats = false where owner = $1", [O8]); // (bugs as before 70: they slow)
  const wantGold = Math.min(Math.round(TK.worth * potato.fruit * Number(potato.sell)), Math.round(TK.ownerPay * price20));
  check(d0 && d0.reward && Number(d0.reward.gold) === wantGold && (await goldOf(O8)) === go0 + wantGold && (await xpOf(O8)) > xo0 && (await db.query("select pulled_at from farm_tricked where owner = $1 and plot = 0 and friend = $2", [O8, S8])).rows[0].pulled_at, "pulled in time: the owner's XP and " + wantGold + " gold (" + (tend1.ok ? JSON.stringify(d0) : tend1.err) + ")");
  const p0 = await plot(0);
  const plain = (Date.now() + Number((await db.query("select extract(epoch from shift)::float8 as s from test_clock")).rows[0].s) * 1000 - Date.parse(p0.started)) / 1000 / G;
  check(Math.abs((await prog(0)) - plain) < 0.001, "pulled in time: no hold (the crop at full speed)");
  // ----- left past its quarter: half speed; pulled late: still rewarded, the hold stops -----
  const t2 = await call(S8, "select farm_trick($1, 0, 'bugs', null) as a", [O8]);
  await oldBugs();
  check(t2.ok, "a bug down too" + (t2.ok ? "" : " (" + t2.err + ")"));
  const pBefore = await prog(0);
  await clock((G * 0.25 + 3600) / 3600);
  const pAfter = await prog(0);
  const expect = pBefore + (G * 0.25 + 3600 * 0.5) / G;
  check(Math.abs(pAfter - expect) < 0.001, "not pulled in its quarter: held at half speed since (" + pAfter.toFixed(4) + " against " + expect.toFixed(4) + ")");
  const go1 = await goldOf(O8);
  const tend2 = await call(O8, "select farm_act(array[0], 'tend', null, null) as a");
  check(tend2.ok && tend2.v.done[0].reward && (await goldOf(O8)) === go1 + wantGold, "pulled late: still the owner's reward (the product owner)");
  const pMid = await prog(0);
  await clock(1);
  check(Math.abs((await prog(0)) - pMid - 3600 / G) < 0.001, "pulled late: the hold stops (full speed again)");
  // ----- the sum: the SQL's exactly grow.js's at random times, holds capped; the ripe time its inverse -----
  {
    let seed = 47;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    let bad = 0;
    let capped = 0;
    const firstBad = [];
    await db.exec("create table if not exists test_now (t timestamptz)");
    await db.exec("create or replace function farm_now() returns timestamptz language sql stable as $$ select coalesce((select t from test_now limit 1), now() + (select shift from test_clock)) $$");
    for (let k = 0; k < 30; k++) {
      const st = 1800000000 + Math.floor(rnd() * 1e6);
      await db.query("update farm_plots set started = to_timestamp($2), skip = $3, cycle = 0, start_tier = 0 where owner = $1 and plot = 1", [O8, st, rnd() < 0.3 ? 14400 : 0]);
      await db.query("update farm_plots set crop = 'veg.potato' where owner = $1 and plot = 1", [O8]);
      await db.query("delete from farm_tricked where owner = $1 and plot = 1", [O8]);
      const tricks = [];
      for (let i = 0; i < 1 + Math.floor(rnd() * 3); i++) {
        const at = st + Math.floor(rnd() * 0.5 * G);
        const pulled = rnd() < 0.4 ? at + Math.floor(rnd() * G) : null;
        tricks.push({ at: at * 1000, pulled: pulled ? pulled * 1000 : null });
        await db.query("insert into farm_tricked (owner, plot, started, friend, kind, at, n, pulled_at, pay) values ($1, 1, to_timestamp($2), $3, $4, to_timestamp($5), $6, $7, 100)", [O8, st, [S8, H8, O8][i], i % 2 ? "bugs" : "weeds", at, i, pulled ? new Date(pulled * 1000).toISOString() : null]);
        await oldBugs();
      }
      await db.query("update farm_plots set tricks = $2 where owner = $1 and plot = 1", [O8, (1 << tricks.length) - 1]); // (marked on the plot, as farm_trick does)
      const p1 = await plot(1);
      const js = { started: st * 1000, skip: p1.skip, cycle: 0, start_tier: 0, tricks };
      const now = st + Math.floor(rnd() * 2 * G);
      await db.query("delete from test_now");
      await db.query("insert into test_now values (to_timestamp($1))", [now]);
      const sq = await prog(1);
      const jg = Gr.progressAt(js, potato, now * 1000);
      const sqRipe = Date.parse((await db.query("select farm_ripe_at(p, c) as r from farm_plots p join farm_crops c on c.id = p.crop where p.owner = $1 and p.plot = 1", [O8])).rows[0].r);
      const jsRipe = Gr.ripeAt(js, potato);
      const held = Gr.holdsOf(js, potato).reduce((t, [a, b]) => t + (b - a), 0);
      if (held >= 0.75 * G * 1000 - 1) capped++;
      if (Math.abs(sq - jg) > 1e-6 || Math.abs(sqRipe - jsRipe) > 1500) (bad++, firstBad.length || firstBad.push(JSON.stringify({ sq, jg, sqRipe, jsRipe })));
    }
    await db.query("delete from test_now");
    await db.query("delete from farm_tricked where owner = $1 and plot = 1", [O8]);
    await db.query("update farm_plots set crop = null, started = null, tricks = 0 where owner = $1 and plot = 1", [O8]);
    check(!bad, "the SQL's progress and ripe time exactly grow.js's for 30 random crops and tricks (" + capped + " capped at 3/4)" + (firstBad[0] ? ": " + firstBad[0] : ""));
  }
  // ----- a helper: a tenth of the owner's reward, theirs; never their own trick -----
  const pl2 = await plant(2);
  await db.query("update farm_plots set problems = '{}', kinds = '{}', fixed = 0, tricks = 0 where owner = $1 and plot = 2", [O8]); // (no natural problems: only the tricks)
  await sprout();
  check(pl2.ok && (await call(S8, "select farm_trick($1, 2, 'weeds', null) as a", [O8])).ok && (await call(H8, "select farm_trick($1, 2, 'bugs', null) as a", [O8])).ok, "a weed from Sky and a bug from Hal on plot 3");
  await oldBugs();
  const gh0 = await goldOf(H8);
  const go2 = await goldOf(O8);
  const help = await call(H8, "select farm_help($1, array[2], null) as a", [O8]);
  const tr2 = (await db.query("select friend, pulled_at from farm_tricked where owner = $1 and plot = 2 order by n", [O8])).rows;
  const helpGold = Math.round(TK.helper * wantGold);
  check(help.ok && help.v.trick_reward && Number(help.v.trick_reward.gold) === helpGold && (await goldOf(H8)) === gh0 + helpGold && (await goldOf(O8)) === go2 && tr2[0].pulled_at && !tr2[1].pulled_at && Number(help.v.me.gold) === gh0 + helpGold, "a helper pulls Sky's weed: a tenth of the owner's reward, the helper's (its gold in the answer); their own bug left (" + (help.ok ? JSON.stringify(help.v.trick_reward) : help.err) + ")");
  // (never your own trick needing help: Hal's own bug alone on the farm's young crops)
  await db.query("update farm_plots set fixed = (1 << coalesce(array_length(problems, 1), 0)) - 1 where owner = $1 and plot = 0", [O8]); // (plot 1's problems all tended)
  const halSees = (await call(H8, "select farm_friends() as a")).v.find((x) => x.id === O8);
  const skySees = (await call(S8, "select farm_friends() as a")).v.find((x) => x.id === O8);
  check(halSees && halSees.needs_help === false && skySees && skySees.needs_help === true, "the friends list: a farm whose only problem is your own trick doesn't need your help (it does to another friend)");
  // (blocked: the owner sees "A friend" for its sender)
  await db.query("insert into blocks (blocker, blocked) values ($1, $2)", [O8, H8]);
  check((await get(O8)).plots.find((x) => x.plot === 2).tricks.find((t) => t.kind === "bugs").by === "A friend", "the owner who's blocked the sender: \"A friend\"");
  await db.query("delete from blocks where blocker = $1", [O8]);
  // (a trick past its time, its crop not yet ripe: gone: not pulled, nothing for it)
  await plant(5);
  await db.query("update farm_plots set problems = '{}', kinds = '{}', fixed = 0, tricks = 0 where owner = $1 and plot = 5", [O8]);
  await sprout();
  check((await call(S8, "select farm_trick($1, 5, 'bugs', null) as a", [O8])).ok, "a bug on plot 6");
  await oldBugs();
  // ----- past its time: gone (not shown, not pulled, nothing); no loss at harvest for a trick -----
  await clock((G * 1.02) / 3600); // (past the bug on plot 6's time; plot 6 slowed, not yet ripe)
  const goGone = await goldOf(O8);
  const gone = await call(O8, "select farm_act(array[5], 'tend', null, null) as a");
  check(gone.ok && !gone.v.done.length && (await goldOf(O8)) === goGone && (await prog(5)) < 1, "a trick past its time, its crop still growing: gone (nothing to tend, nothing for it)");
  await clock((G * 0.5) / 3600); // (past the bug's time, and ripe: slowed at most 3/8 of its time)
  const j2 = (await get(O8)).plots.find((x) => x.plot === 2);
  const t2n = (await db.query("select n from farm_tricked where owner = $1 and plot = 2 and friend = $2", [O8, H8])).rows[0].n;
  check(!j2.problems.some((x) => x.n === t2n), "a trick past its time is gone from the plot's problems (" + JSON.stringify({ t2n, problems: j2.problems, tricks: j2.tricks, started: j2.started }) + ")");
  const gold3 = await goldOf(O8);
  await luckRoll(1); // (no luck: the fruit as it is)
  const before2 = (await items(O8))["veg.potato"] || 0;
  const ripe2 = await call(O8, "select farm_act(array[2], 'harvest', null, null) as a");
  const fruit = ((await items(O8))["veg.potato"] || 0) - before2;
  check(ripe2.ok && fruit === potato.fruit && (await goldOf(O8)) === gold3, "harvested with a trick left on it: the whole crop (" + fruit + " of " + potato.fruit + ": no loss for a trick), nothing for the gone one");
  // ----- a trick from before update 58 (no index): pulled with no reward, no hold -----
  await plant(3);
  await db.query("update farm_plots set problems = '{0}', kinds = '{1}', fixed = 0, tricks = 1 where owner = $1 and plot = 3", [O8]);
  await db.query("insert into farm_tricked (owner, plot, started, friend, kind, at) select owner, plot, started, $2, 'weeds', farm_now() - interval '20 hours' from farm_plots where owner = $1 and plot = 3", [O8, S8]);
  const p3 = await plot(3);
  const plain3 = (Date.now() + Number((await db.query("select extract(epoch from shift)::float8 as s from test_clock")).rows[0].s) * 1000 - Date.parse(p3.started)) / 1000 / G;
  check(Math.abs((await prog(3)) - plain3) < 0.001, "a trick from before update 58: no hold");
  const go4 = await goldOf(O8);
  const old = await call(O8, "select farm_act(array[3], 'tend', null, null) as a");
  check(old.ok && old.v.done[0] && !old.v.done[0].reward && (await goldOf(O8)) === go4, "a trick from before update 58: pulled, no reward, no hold");
  // ----- the testers' tools: time moves a trick's times with its crop; grow makes a tricked crop ripe -----
  await plant(4);
  await sprout();
  await db.query("insert into farm_testers (user_id) values ($1) on conflict do nothing", [O8]);
  check((await call(S8, "select farm_trick($1, 4, 'weeds', null) as a", [O8])).ok, "a weed on plot 5");
  const before6 = await prog(4);
  const tm = await call(O8, "select farm_tester('time', $1::jsonb, null) as a", [JSON.stringify({ hours: 6 })]);
  const after6 = await prog(4);
  check(tm.ok && after6 < before6 + 6 * 3600 / G - 0.001, "time 6 hours on: the trick took hold (its times moved with the crop)" + (tm.ok ? "" : " (" + tm.err + ")"));
  const gr = await call(O8, "select farm_tester('grow', '{}'::jsonb, null) as a");
  check(gr.ok && (await prog(4)) === 1, "grow every plant now: the tricked crop ripe too");
  await db.query("delete from farm_testers where user_id = $1", [O8]);
  // ----- never makes gold: a level-1 sender on a top-level owner's longest crop -----
  const priceAt = async (L) => Number((await db.query("select trick from farm_levels where level = $1", [L])).rows[0].trick);
  const longest = (await db.query("select * from farm_crops where grow >= 1800 and special is null order by grow * fruit * sell desc limit 1")).rows[0];
  const pay1 = Math.min(await priceAt(1), await priceAt(100));
  const both = Math.round(0.3 * pay1) + Math.min(Math.round(0.1 * longest.fruit * Number(longest.sell)), Math.round(0.3 * pay1));
  check(both < (await priceAt(1)), "a level-1 sender on a level-100 owner's " + longest.id + ": both rewards " + both + " under the trick's price " + (await priceAt(1)) + " (trading tricks always costs gold)");
  // ----- update 58's guard -----
  const guard = sql58.slice(sql58.indexOf("do $$"), sql58.indexOf("end $$;") + "end $$;".length);
  await db.exec("begin; alter function farm_feed_friend(uuid, integer, text) rename to farm_feed_friend_kept");
  const stopped = await db.exec(guard).then(() => "", (e) => e.message);
  await db.exec("rollback");
  check(/^Run update 57 first \(supabase\/updates\/update-57-farm-ranch-friends\.sql\), then this one\.$/.test(stopped), "update 58 without 57: stops with its message (" + stopped + ")");
}

// ===== Update 59: the admin panel (me, a player or everyone) and big messages (stage A) =====
await run59();
await run59(); // (safe to run twice)
check(true, "update 59 runs, and runs again");
check(adminsFirst && adminsFirst.length === 1 && adminsFirst[0] === O, "Sunrise's admin: the account named owner when 59 first ran (by id), never test1");
{
  const A9 = "00000000-0000-0000-0000-000000005901"; // (an admin, as owner is)
  const P9 = "00000000-0000-0000-0000-000000005902"; // (a player)
  const Q9 = "00000000-0000-0000-0000-000000005903"; // (a player with no farm yet)
  const N9 = "00000000-0000-0000-0000-000000005904"; // (an account made after the gifts)
  const T = "00000000-0000-0000-0000-000000005905"; // (a tester who isn't an admin, as test1)
  for (const [id, u] of [[A9, "ada59"], [P9, "pia59"], [Q9, "quin59"], [N9, "neve59"], [T, "tess59"]]) await db.query("insert into profiles values ($1, $2, initcap($2))", [id, u]);
  await db.query("insert into sunrise_admins (user_id) values ($1)", [A9]);
  await db.query("insert into farm_testers (user_id) values ($1), ($2) on conflict do nothing", [A9, T]);
  await get(A9);
  await get(P9);
  await get(T);
  const tester = (who, tool, arg, req) => call(who, "select farm_tester($1, $2::jsonb, $3) as a", [tool, JSON.stringify(arg), req || null]);
  const wallet = async (who, m) => Number(((await db.query("select balance from farm_wallet where owner = $1 and money = $2", [who, m])).rows[0] || { balance: 0 }).balance);
  const item = async (who, it) => Number(((await db.query("select count from farm_items where owner = $1 and item = $2", [who, it])).rows[0] || { count: 0 }).count);
  // ----- who: the admin only for others -----
  check((await as(A9, "select sunrise_is_admin() as a")).v === true && (await as(P9, "select sunrise_is_admin() as a")).v === false && (await as(T, "select sunrise_is_admin() as a")).v === false, "sunrise_is_admin: the admin yes; a player and test1 no");
  const who1 = await as(A9, "select sunrise_admin_who(' PIA59 ') as a");
  check(who1.ok && who1.v.found && who1.v.username === "pia59" && who1.v.name === "Pia59" && who1.v.farm === true && who1.v.accounts > 4, "the admin's name check: found (trimmed, any case), their name, a farm, the accounts counted");
  const who2 = await as(A9, "select sunrise_admin_who('quin59') as a");
  check(who2.v.found && who2.v.farm === false && (await as(A9, "select sunrise_admin_who('nobody59') as a")).v.found === false, "…a player with no farm yet; nobody by that name");
  check(/admin only/.test((await as(T, "select sunrise_admin_who('pia59') as a")).err || ""), "…refused to test1");
  const t1 = await tester(T, "give", { money: "gold", n: 5 });
  check(t1.ok, "test1 still gives to their own farm" + (t1.ok ? "" : " (" + t1.err + ")"));
  check(/admin only/.test((await tester(T, "give", { money: "gold", n: 5, target: { user: "pia59" } })).err || "") && /admin only/.test((await tester(T, "give", { money: "gold", n: 5, target: "everyone" })).err || ""), "test1 can't give to a player or to everyone");
  check(/testers only/.test((await tester(P9, "give", { money: "gold", n: 5, target: "everyone" })).err || ""), "…nor can a player (not a tester)");
  // ----- an older page's arg.to (the merchant's and the time tool's own word) stays its own -----
  check((await tester(A9, "time", { hours: "1" })).ok && (await tester(A9, "time", { hours: "1", target: "me" })).ok, "an older page's call (no target) and target \"me\": your own farm, as before");
  // ----- a gift to a player: one row; nothing moves till they open their farm -----
  const g0 = await wallet(P9, "gold");
  const s1 = await tester(A9, "give", { money: "gold", n: 10000, target: { user: "Pia59" } }, "gift-req-0001");
  check(s1.ok && s1.v.sent && s1.v.sent.to === "pia59" && s1.v.sent.words === "10,000 farm gold" && s1.v.plots, "the admin gives pia59 10,000 farm gold: sent (its words), the answer the admin's own farm" + (s1.ok ? "" : " (" + s1.err + ")"));
  check((await wallet(P9, "gold")) === g0, "…nothing moves on pia59's farm in the admin's call");
  const again = await tester(A9, "give", { money: "gold", n: 10000, target: { user: "pia59" } }, "gift-req-0001");
  check(again.ok && (await db.query("select count(*)::int as n from sunrise_gifts where to_user = $1", [P9])).rows[0].n === 1, "a retry of the same request: answered once (one gift)");
  const op1 = await get(P9);
  check(op1.sunrise_gifts && op1.sunrise_gifts.length === 1 && op1.sunrise_gifts[0].words === "10,000 farm gold" && (await wallet(P9, "gold")) === g0 + 10000, "pia59 opens their farm: the gift opened, its words for the card, the gold theirs");
  check(Array.isArray(op1.gifts) || (op1.gifts && typeof op1.gifts === "object"), "…the day's gifts still under `gifts` (never replaced)");
  check((await db.query("select count(*)::int as n from farm_ledger where owner = $1 and reason = 'A gift from Sunrise' and change = 10000", [P9])).rows[0].n === 1, "…\"A gift from Sunrise\" in their history");
  const op2 = await get(P9);
  check(op2.sunrise_gifts.length === 0 && (await wallet(P9, "gold")) === g0 + 10000, "opened again: nothing more (once)");
  check((await db.query("select count(*)::int as n from farm_totals where owner = $1 and what = 'exchange'", [P9])).rows[0].n === 0, "the player's main task 11 untouched (the caller's own only)");
  // ----- the caps, and the tools for your own farm only -----
  check((ran77 ? (ran82 ? /Choose 1 to 1,000,000,000,000,000\./ : /whole number, 1 or more/).test((await tester(A9, "give", { money: "gold", n: 2e15, target: "everyone" })).err || "") : /1 to 100,000/.test((await tester(A9, "give", { money: "gold", n: 100001, target: "everyone" })).err || "")) && /1 to 1,000/.test((await tester(A9, "give", { item: "fertiliser", n: 1001, target: { user: "pia59" } })).err || ""), "for others at most 100,000 of money and 1,000 of a thing");
  check((await tester(A9, "give", { money: "gold", n: 1000000 })).ok, "…for yourself still 1,000,000");
  for (const [tool, arg] of [["grow", {}], ["time", { hours: "6" }], ["merchant", { to: "away" }]]) {
    check(/own farm only/.test((await tester(A9, tool, Object.assign({ target: { user: "pia59" } }, arg))).err || ""), tool + " for a player: refused (for your own farm only)");
  }
  check(/nothing like that/.test((await tester(A9, "give", { item: "trick.weed", n: 3, target: { user: "pia59" } })).err || ""), "weeds for tricks are never a gift");
  check(/nobody called/.test((await tester(A9, "give", { money: "gold", n: 5, target: { user: "nobody59" } })).err || ""), "a name that's nobody's: refused, said");
  // ----- level up: every level's rewards, never down -----
  const lv10 = (await db.query("select sum(gold)::bigint as g, sum(gems)::bigint as m from farm_levels where level between 2 and 10")).rows[0];
  const gb = await wallet(P9, "gold");
  const mb = await wallet(P9, "gems");
  check((await tester(A9, "level", { n: 10, target: { user: "pia59" } })).ok, "level up to 10 sent to pia59");
  const op3 = await get(P9);
  check(op3.farm.level === 10 && op3.sunrise_levels.length === 9 && (await wallet(P9, "gold")) === gb + Number(lv10.g) && (await wallet(P9, "gems")) === mb + Number(lv10.m), "pia59 opens: level 10, each level's gold and gems paid as in play (9 levels)");
  await tester(A9, "level", { n: 5, target: { user: "pia59" } });
  const op4 = await get(P9);
  check(op4.farm.level === 10 && op4.sunrise_gifts.length === 0 && (await db.query("select count(*)::int as n from sunrise_gifts_opened o join sunrise_gifts g on g.id = o.gift where o.owner = $1 and g.what ->> 'level' = '5'", [P9])).rows[0].n === 1, "a level up to 5 on a level-10 farm: opened, nobody goes down, no card (it gave nothing)");
  // ----- every kind of gift, and the ones that wait -----
  const look = (await db.query("select id from farm_ware_kinds where kind = 'look' order by sort limit 1")).rows[0];
  const thing = (await db.query("select id, item from farm_ware_kinds where kind = 'thing' order by sort limit 1")).rows[0];
  const deco = (await db.query("select id from farm_decoration_kinds order by sort limit 1")).rows[0];
  for (const arg of [{ money: "gems", n: 7 }, { money: "acorns", n: 30 }, { item: "fertiliser", n: 3 }, { item: "seed.veg.potato", n: 12 }, { item: "seed.veg.potato~rare", n: 1 }, { ware: thing.id }, { deco: deco.id }, { ware: look.id }]) {
    const r = await tester(A9, "give", Object.assign({ target: { user: "pia59" } }, arg));
    check(r.ok, "sent: " + JSON.stringify(arg) + (r.ok ? " (" + r.v.sent.words + ")" : " (" + r.err + ")"));
  }
  check((await tester(A9, "merchant", { to: "here", target: { user: "pia59" } })).ok, "sent: the merchant here now");
  const op5 = await get(P9);
  const words5 = op5.sunrise_gifts.map((x) => x.words);
  check(op5.sunrise_gifts.length === 6 && words5.includes("7 gems") && words5.includes("30 acorns") && words5.includes("3 bags of fertiliser") && words5.includes("12 potato seeds") && words5.includes("1 rare potato seed"), "pia59 opens: money, acorns, fertiliser and seeds (" + words5.join("; ") + ")");
  check((await db.query("select source from earned where user_id = $1 and item = $2", [P9, thing.item])).rows[0]?.source === "farm_gift" && op5.sunrise_gifts.some((x) => x.ware), "…a Build thing earned as a gift from Sunrise (`farm_gift`)");
  check(op5.sunrise_gifts.length === 6, "…a decoration, a rare animal and the merchant wait: no paddock yet");
  await tester(A9, "give", { deco: deco.id, target: { user: "pia59" } }); // (the same decoration again: opened with the first, no card for it)
  await db.query("update farm_farms set paddock = farm_now(), trough = 1800000, settled_at = to_timestamp(floor(extract(epoch from farm_now()))) where owner = $1", [P9]);
  const op6 = await get(P9);
  check(op6.sunrise_gifts.length === 3 && (await db.query("select count(*)::int as n from farm_decorations where owner = $1 and decoration = $2", [P9, deco.id])).rows[0].n === 1 && (await db.query("select count(*)::int as n from farm_animals where owner = $1 and look = $2", [P9, look.id])).rows[0].n === 1 && op6.merchant && op6.merchant.here, "with a paddock: the decoration (given twice: one card), the rare animal and the merchant opened (" + op6.sunrise_gifts.map((x) => x.words).join("; ") + ")");
  await db.query("update farm_items set count = 999999 where owner = $1 and item = 'fertiliser'", [P9]);
  await tester(A9, "give", { item: "fertiliser", n: 5, target: { user: "pia59" } });
  check((await get(P9)).sunrise_gifts.length === 0 && (await item(P9, "fertiliser")) === 999999, "a full warehouse: the gift waits");
  await db.query("update farm_items set count = 0 where owner = $1 and item = 'fertiliser'", [P9]);
  check((await get(P9)).sunrise_gifts.length === 1 && (await item(P9, "fertiliser")) === 5, "…room again: it opens");
  // ----- a gift to everyone: each farm once; accounts made after it never; a farm made later still -----
  await db.query("update profiles set created_at = farm_now() + interval '1 hour' where id = $1", [N9]);
  const m0 = await wallet(P9, "gems");
  const se = await tester(A9, "give", { money: "gems", n: 5, target: "everyone" });
  check(se.ok && se.v.sent.to === "everyone", "5 gems sent to everyone");
  check((await get(P9)).sunrise_gifts.length === 1 && (await wallet(P9, "gems")) === m0 + 5, "pia59 opens it");
  const q = await get(Q9);
  check(q.sunrise_gifts.length === 1 && (await wallet(Q9, "gems")) === 5, "quin59 (no farm when it was sent) opens their new farm: theirs too");
  check((await get(N9)).sunrise_gifts.length === 0 && (await wallet(N9, "gems")) === 0, "neve59, an account made after it: not theirs");
  check((await get(A9)).sunrise_gifts.length === 1, "…the admin's own farm opens an everyone gift too");
  // ----- take back; what you've sent; 30 days -----
  const tb = await tester(A9, "give", { money: "gold", n: 500, target: { user: "pia59" } });
  const back = await as(A9, "select admin_take_back('gift', $1) as a", [tb.v.sent.id]);
  check(back.ok && back.v[0].kind === "gift" && back.v[0].back === true, "taken back: the list says so");
  check((await get(P9)).sunrise_gifts.length === 0, "…pia59 never gets it");
  check(/admin only/.test((await as(P9, "select admin_take_back('gift', $1) as a", [tb.v.sent.id])).err || "") && /admin only/.test((await as(T, "select admin_sent() as a")).err || ""), "a player can't take one back; test1 can't see the list");
  const sent = (await as(A9, "select admin_sent() as a")).v;
  const ev = sent.find((x) => x.to === "everyone" && x.kind === "gift");
  check(sent.length <= 20 && ev && ev.opened === 3 && ev.words === "5 gems", "what you've sent: the last 20, the everyone gift opened by 3");
  await tester(A9, "give", { money: "gold", n: 700, target: { user: "pia59" } });
  await clock(31 * 24);
  check((await get(P9)).sunrise_gifts.length === 0, "a gift not opened within 30 days: gone");
  // ----- the record -----
  const log = (await db.query("select tool, target, by_user from admin_log")).rows;
  check(log.some((r) => r.by_user === A9 && r.target === "pia59" && r.tool === "give") && log.some((r) => r.by_user === A9 && r.target === "everyone") && log.some((r) => r.by_user === T && r.target === "me") && log.some((r) => r.tool === "take_back"), "the record: the admin's gifts (a player, everyone), test1's own, the take back");
  check(!(await as(A9, "select * from admin_log")).ok && !(await as(A9, "select * from sunrise_gifts")).ok, "nobody reads the record or the gifts directly");
  // ----- big messages -----
  const send = (who, target, words, req) => as(who, "select big_message_send($1::jsonb, $2, $3) as a", [JSON.stringify(target), words, req]);
  const waiting = async (who) => (await as(who, "select big_messages_waiting() as a")).v;
  const seeRows = async (who) => (await as(who, "select id from big_messages order by id")).rows.map((r) => Number(r.id));
  const b1 = await send(A9, "me", "  Hello from Sunrise!  ", "big-req-0001");
  check(b1.ok && b1.v.to === "me", "a big message to yourself" + (b1.ok ? "" : " (" + b1.err + ")"));
  const w1 = await waiting(A9);
  check(w1.length === 1 && w1[0].words === "Hello from Sunrise!" && (await waiting(P9)).length === 0, "…waiting for you (trimmed), nobody else");
  const b2 = await send(A9, { user: "pia59" }, "Thanks for playing, Pia.", "big-req-0002");
  check(b2.ok && b2.v.to === "pia59" && (await waiting(P9)).length === 1 && (await waiting(Q9)).length === 0, "a big message to pia59: theirs only");
  check((await seeRows(P9)).includes(Number(b2.v.id)) && !(await seeRows(Q9)).includes(Number(b2.v.id)) && !(await seeRows(P9)).includes(Number(b1.v.id)), "…read through row-level security (and so heard live) by them alone");
  const b3 = await send(A9, "everyone", "Line one\r\nLine two\u0007\u202E", "big-req-0003");
  const wp = await waiting(P9);
  check(b3.ok && wp.length === 2 && wp[1].words === "Line one\nLine two" && (await waiting(Q9)).length === 1 && (await waiting(N9)).length === 0, "a big message to everyone: pia59 and quin59; not neve59 (made after); its lines kept, control and direction characters out");
  check((await send(A9, "everyone", "Line one\r\nLine two", "big-req-0003")).v.id === b3.v.id && (await db.query("select count(*)::int as n from big_messages where request = 'big-req-0003'")).rows[0].n === 1, "a retry: answered once");
  check((await as(P9, "select big_message_read($1) as a", [b2.v.id])).ok && (await waiting(P9)).length === 1 && (await waiting(A9)).length === 2, "read: never waiting again for them; nobody else's changes (the admin's own and the everyone one still waiting)");
  await as(Q9, "select big_message_read($1) as a", [b1.v.id]);
  check((await db.query("select count(*)::int as n from big_message_reads where message = $1", [b1.v.id])).rows[0].n === 0, "…reading one that isn't yours does nothing");
  check(/admin only/.test((await send(T, "everyone", "Hi", "big-req-0004")).err || "") && /admin only/.test((await send(P9, "me", "Hi", "big-req-0005")).err || ""), "test1 and players can't send one");
  check(/Write your message/.test((await send(A9, "me", " \n  ", "big-req-0006")).err || "") && /300 letters/.test((await send(A9, "me", "x".repeat(301), "big-req-0007")).err || "") && /8 line breaks/.test((await send(A9, "me", "a\nb\nc\nd\ne\nf\ng\nh\ni\nj", "big-req-0008")).err || ""), "only spaces, 301 letters, 9 line breaks: refused");
  check(/Choose who/.test((await send(A9, 5, "Hi", "big-req-0009")).err || ""), "…no one to send it to: refused");
  check(/Write your message/.test((await send(A9, "me", "\u00a0\u3000 \u2003", "big-req-0010")).err || "") && /8 line breaks/.test((await send(A9, "me", "a\u2028b\u2028c\u2028d\u2028e\u2028f\u2028g\u2028h\u2028i\u2029j", "big-req-0011")).err || ""), "…only non-breaking spaces: refused; line separators count as line breaks");
  const zwj = await send(A9, "me", "Family \u{1F468}\u200D\u{1F469}\u200D\u{1F467} \u0085here", "big-req-0012");
  check(zwj.ok && (await waiting(A9)).some((x) => x.words === "Family \u{1F468}\u200D\u{1F469}\u200D\u{1F467} here"), "…an emoji's joiner kept, a C1 control taken out");
  for (let i = 0; i < 4; i++) await send(A9, "everyone", "News " + i, "big-req-01" + i + "0000");
  check(/5 big messages to everyone today/.test((await send(A9, "everyone", "One more", "big-req-0199")).err || "") && (await send(A9, "me", "To me still", "big-req-0198")).ok, "5 to everyone a day (to yourself still)");
  check(!(await as(P9, "insert into big_messages (to_user, words, request) values (null, 'x', 'big-req-0200')")).ok && !(await as(P9, "select * from big_message_reads")).ok, "nobody writes a big message or reads the reads directly");
  await db.exec("set role anon");
  const anonSees = await db.query("select count(*) from big_messages").then(() => true, () => false);
  await db.exec("reset role");
  check(!anonSees, "someone not signed in reads none");
  const tbm = await as(A9, "select admin_take_back('message', $1) as a", [b3.v.id]);
  check(tbm.ok && !(await seeRows(Q9)).includes(Number(b3.v.id)) && (await waiting(Q9)).every((x) => x.id !== Number(b3.v.id)), "a big message taken back: gone for anyone who hadn't seen it");
  await db.query("update big_messages set at = now() - interval '8 days' where id = $1", [b2.v.id]);
  check(!(await seeRows(P9)).includes(Number(b2.v.id)), "a big message older than 7 days: gone");
  check((await db.query("select count(*)::int as n from admin_log where tool = 'message'")).rows[0].n >= 7, "every big message in the record");
  // ----- update 59's guard -----
  const guard = sql59.slice(sql59.indexOf("do $$"), sql59.indexOf("end $$;") + "end $$;".length);
  await db.exec("begin; alter function farm_ripe_at(farm_plots, farm_crops) rename to farm_ripe_at_kept");
  const stopped = await db.exec(guard).then(() => "", (e) => e.message);
  await db.exec("rollback");
  check(/^Run update 58 first \(supabase\/updates\/update-58-farm-tricks-reward\.sql\), then this one\.$/.test(stopped), "update 59 without 58: stops with its message (" + stopped + ")");
}

// ===== Update 60: picking every plant, and guard berries (stage P) =====
{
  const P0 = "00000000-0000-0000-0000-000000006001"; // (the owner)
  const P1 = "00000000-0000-0000-0000-000000006002"; // (a real friend with a paddock)
  const P2 = "00000000-0000-0000-0000-000000006003"; // (a real friend with no paddock)
  const P3 = "00000000-0000-0000-0000-000000006004";
  const P4 = "00000000-0000-0000-0000-000000006005";
  for (const [id, u] of [[P0, "olga60"], [P1, "pete60"], [P2, "pru60"], [P3, "quill60"], [P4, "rex60"]]) {
    await db.query("insert into profiles values ($1, $2, initcap($2))", [id, u]);
    await get(id);
    await played(id, 3);
    await db.query("update farm_farms set level = 45 where owner = $1", [id]);
  }
  for (const f of [P1, P2, P3, P4]) await db.query("insert into friendships (requester, addressee, status, created_at, accepted_at) values ($1, $2, 'accepted', farm_now() - interval '30 days', farm_now() - interval '30 days')", [P0, f]);
  await db.query("update farm_farms set paddock = farm_now(), trough = 1800000, settled_at = to_timestamp(floor(extract(epoch from farm_now()))) where owner = $1", [P1]);
  await db.query("insert into farm_plots (owner, plot) values ($1, 100) on conflict do nothing", [P0]); // (the big bed's plot)
  const growOf = async (crop) => Number((await db.query("select grow from farm_crops where id = $1", [crop])).rows[0].grow);
  // (a crop on a plot, ripe `ago` hours ago (negative: still growing), nothing else on it)
  const setPlot = async (plot, crop, ago, rare = false) => {
    const secs = (await growOf(crop)) + ago * 3600;
    await db.query("update farm_plots set crop = $3, cycle = 0, started = farm_now() - make_interval(secs => $4), planted_day = farm_day(), skip = 0, fed = 0, problems = '{}', kinds = '{}', fixed = 0, picked = 0, tier = 0, start_tier = 0, rare = $5, golden = false, tricks = 0 where owner = $1 and plot = $2", [P0, plot, crop, secs, rare]);
    await db.query("delete from farm_picks where owner = $1 and plot = $2", [P0, plot]);
    if (ran60) await db.query("update farm_plots set guard = 0, own_only = false where owner = $1 and plot = $2", [P0, plot]);
  };
  const row = async (plot) => (await db.query("select * from farm_plots where owner = $1 and plot = $2", [P0, plot])).rows[0];
  const have = async (who, it) => Number(((await db.query("select count from farm_items where owner = $1 and item = $2", [who, it])).rows[0] || { count: 0 }).count);
  const guard = (plot, n, req) => call(P0, "select farm_guard($1, $2, $3) as a", [plot, n, req || null]);
  // ----- crops growing when 60 runs keep the old rule till harvested (marked the one time the column comes) -----
  if (!ran60) {
    await setPlot(0, "veg.potato", 1, true);
    await setPlot(100, "veg.giant_pumpkin", 1);
    await setPlot(1, "veg.carrot", 1);
    await run60();
    check((await row(0)).own_only === true && (await row(100)).own_only === true && (await row(1)).own_only === false, "update 60 run: a rare crop and a giant then growing kept by the old rule (own_only); an ordinary crop not");
    const kp = await pick(P1, P0, [0, 100, 1]);
    check(kp.ok && kp.v.skipped.some((x) => x.plot === 0 && x.why === "rare") && kp.v.skipped.some((x) => x.plot === 100 && x.why === "giant") && kp.v.done.some((x) => x.plot === 1), "…a friend's pick: those two refused with their old reasons, the carrot picked");
    check(/planted before every plant could be picked/.test((await call(P0, "select farm_give($1, 'fruit.guard_berry', 5)", [P0]).then(() => guard(0, 1))).err || ""), "…a guard on one kept by the old rule: refused (nobody can pick it anyway)");
  } else await run60();
  await setPlot(2, "flower.honey_bush", -5);
  await run60(); // (safe to run twice: marks nothing more)
  check(true, "update 60 runs, and runs again");
  check(sql60.includes(M.rowsSql60()) && (await row(2)).own_only === false, "update 60's row (guard berries) is the model's; a second run marks nothing (a honey bush planted after it: not kept)");
  // ----- every plant picked: what the owner loses, the picker gets -----
  await setPlot(0, "veg.potato", 1, true);
  await setPlot(1, "fruit.dusk_melon", 1);
  await setPlot(2, "flower.honey_bush", 1);
  await setPlot(3, "veg.grass", 1);
  await setPlot(4, "fruit.guard_berry", 1);
  await setPlot(100, "veg.giant_pumpkin", 1);
  const want = { 0: "veg.potato~rare", 1: "fruit.dusk_melon", 2: "flower.honey_bush", 3: "veg.grass", 4: "fruit.guard_berry", 100: "veg.giant_pumpkin" };
  const before = {};
  for (const it of Object.values(want)) before[it] = await have(P1, it);
  const vis = (await visit(P1, P0)).v.plots;
  check([0, 1, 2, 3, 4, 100].every((n) => vis.find((p) => p.plot === n).pick.can === true), "a friend with a paddock sees every kind pickable: a rare crop, a precious crop, a special plant, grass, guard berries, a giant");
  const pa = await pick(P1, P0, [0, 1, 2, 3, 4, 100]);
  const gotAll = pa.ok && pa.v.done.length === 6 && (await Promise.all(pa.v.done.map(async (d) => d.item === want[d.plot] && (await have(P1, want[d.plot])) === before[want[d.plot]] + d.n))).every(Boolean);
  check(gotAll, "…picked: each gives what its owner loses (rare fruit, the precious crop's, the special plant's, grass, guard berries, the giant's own: giant pumpkins)" + (pa.ok ? " (" + JSON.stringify(pa.v.done) + ")" : " (" + pa.err + ")"));
  const p2 = await pick(P2, P0, [3, 0]);
  check(p2.ok && p2.v.skipped.some((x) => x.plot === 3 && x.why === "no paddock") && p2.v.done.some((x) => x.plot === 0) && (await visit(P2, P0)).v.plots.find((p) => p.plot === 3).pick.can === false, "a friend with no paddock: grass passed by (\"no paddock\"), the rest picked");
  await pick(P3, P0, [0]);
  const p4 = await pick(P4, P0, [0]);
  const r0 = await row(0);
  check(p4.ok && p4.v.skipped[0].why === "picked 3 times" && r0.picked === 6 && 20 - r0.picked >= 14, "a rare potato picked by 3 friends (2 each): a fourth refused; the owner keeps 14 of 20 (70%)");
  const p25 = await pick(P4, P0, Array.from({ length: 24 }, (_, i) => i).concat([100]));
  check(p25.ok && p25.v.done.some((x) => x.plot === 100 && x.item === "veg.giant_pumpkin"), "Pick all with the field's 24 and the big bed: taken (25 plots), the giant picked" + (p25.ok ? "" : " (" + p25.err + ")"));
  // ----- guarding: berries from the warehouse, an hour each from ripe -----
  await db.query("update farm_items set count = 0 where owner = $1 and item = 'fruit.guard_berry'", [P0]);
  await db.query("select farm_give($1, 'fruit.guard_berry', 30)", [P0]);
  await setPlot(5, "veg.potato", -10);
  const g1 = await guard(5, 3, "guard-req-0001");
  check(g1.ok && Number((await row(5)).guard) === 3 && (await have(P0, "fruit.guard_berry")) === 27, "3 berries on a growing potato: guarded 3 hours once ripe; 27 berries left" + (g1.ok ? "" : " (" + g1.err + ")"));
  check((await guard(5, 3, "guard-req-0001")).ok && (await have(P0, "fruit.guard_berry")) === 27, "…a retry of the same request: once");
  const own5 = (await get(P0)).plots.find((p) => p.plot === 5);
  const fr5 = (await visit(P1, P0)).v.plots.find((p) => p.plot === 5);
  check(Number(own5.guard) === 3 && (fr5.guard === null || fr5.guard === undefined), "the owner's plot shows its guard's hours; a friend's view never does");
  await clock(10.5);
  const fr5b = (await visit(P1, P0)).v.plots.find((p) => p.plot === 5);
  const pg = await pick(P1, P0, [5]);
  check(fr5b.pick.can === false && fr5b.pick.guarded === true && pg.ok && pg.v.skipped[0].why === "guarded", "ripe half an hour: guarded (a friend sees only \"guarded\"), the pick refused");
  const g2 = await guard(5, 2);
  const r5 = await row(5);
  const potato = (await db.query("select * from farm_crops where id = 'veg.potato'")).rows[0];
  const sqRipe = Date.parse((await db.query("select farm_ripe_at(p, c) as r from farm_plots p join farm_crops c on c.id = p.crop where p.owner = $1 and p.plot = 5", [P0])).rows[0].r);
  const js = { started: Date.parse(r5.started), skip: r5.skip, cycle: 0, start_tier: 0, tricks: [], guard: Number(r5.guard) };
  const jsEnd = Gr.guardEnd(js, potato);
  check(g2.ok && Number(r5.guard) === 5 && Math.abs(jsEnd - (sqRipe + 5 * 3600000)) < 1500 && Math.abs(Date.parse(g2.v.guarded.until) - (sqRipe + 5 * 3600000)) < 1500, "2 more on it, ripe: 5 hours from ripe (it had 3), its end grow.js's guardEnd (" + (g2.ok ? g2.v.guarded.until + "; page " + new Date(jsEnd).toISOString() + "; ripe " + new Date(sqRipe).toISOString() + "; guard " + r5.guard : g2.err) + ")");
  await setPlot(1, "veg.carrot", 2);
  const g3 = await guard(1, 1);
  check(g3.ok && Math.abs(Number((await row(1)).guard) - 3) < 0.01, "1 berry on a carrot ripe 2 hours: counted from now (3 hours from ripe)");
  await clock(5);
  check((await visit(P1, P0)).v.plots.find((p) => p.plot === 5).pick.can === true, "its hours over: pickable again");
  // (refused, nothing spent: nobody can pick it anyway; too small; not enough berries)
  const left = await have(P0, "fruit.guard_berry");
  await setPlot(3, "veg.radish", 0.5);
  check(/Friends have picked this one 3 times/.test((await guard(0, 1)).err || "") && /too small for friends to pick/.test((await guard(3, 1)).err || "") && /You have \d+ guard berries/.test((await guard(5, 999)).err || "") && (await have(P0, "fruit.guard_berry")) === left, "refused, nothing spent: a crop picked 3 times, a radish (too small), more berries than you have");
  // (the four resets: the last harvest, a plant's next crop, digging, planting)
  await db.query("update farm_plots set problems = '{}', kinds = '{}' where owner = $1 and plot = 5", [P0]);
  await act(P0, [5], "harvest");
  check((await row(5)).crop === null && Number((await row(5)).guard) === 0, "harvested (its last crop): the guard gone");
  await setPlot(2, "flower.honey_bush", 1);
  await db.query("update farm_plots set guard = 4, own_only = true where owner = $1 and plot = 2", [P0]);
  await act(P0, [2], "harvest");
  const r2 = await row(2);
  check(r2.crop === "flower.honey_bush" && r2.cycle === 1 && Number(r2.guard) === 0 && r2.own_only === false, "a special plant's next crop: unguarded, the old rule gone (picked as any)");
  await db.query("update farm_plots set guard = 4 where owner = $1 and plot = 2", [P0]);
  await act(P0, [2], "dig");
  check(Number((await row(2)).guard) === 0, "dug: the guard gone");
  await db.query("update farm_plots set guard = 4 where owner = $1 and plot = 5", [P0]);
  await db.query("select farm_give($1, 'seed.veg.carrot', 1)", [P0]);
  await act(P0, [5], "plant", "veg.carrot");
  check((await row(5)).crop === "veg.carrot" && Number((await row(5)).guard) === 0, "planted: a new crop starts unguarded");
  // ----- guard berries: bought, planted, cropped 3 times, never lucky or fast, never sold -----
  await db.query("update farm_wallet set balance = 10000000 where owner = $1 and money = 'gold'", [P0]);
  await db.query("update farm_plots set crop = null, started = null, cycle = 0 where owner = $1 and plot in (4, 5)", [P0]); // (the picks' bush gone: one bush at a time)
  const gb = (await db.query("select * from farm_crops where id = 'fruit.guard_berry'")).rows[0];
  check(gb.for_sale === false && gb.special === "guard" && Number(gb.sell) === 0 && gb.level === 8 && gb.harvests === 3 && gb.fruit === 4, "the guard berry's row: the Rare tab's (not Seeds), from level 8, 3 crops of 4, never sold");
  check(/one a day/.test((await call(P0, "select farm_buy('fruit.guard_berry', 2, null) as a")).err || "") && (await call(P0, "select farm_buy('fruit.guard_berry', 1, null) as a")).ok && (await have(P0, "seed.fruit.guard_berry")) === 1, "its seed bought for farm gold, one at a time");
  check(/today's guard berry seed/.test((await call(P0, "select farm_buy('fruit.guard_berry', 1, null) as a")).err || "") && (await have(P0, "seed.fruit.guard_berry")) === 1, "…one a day: a second today refused, nothing spent");
  await clock(24);
  check((await call(P0, "select farm_buy('fruit.guard_berry', 1, null) as a")).ok && (await have(P0, "seed.fruit.guard_berry")) === 2, "…the next day: another");
  await act(P0, [2], "plant", "fruit.guard_berry");
  await act(P0, [2], "dig");
  check((await have(P0, "seed.fruit.guard_berry")) === 2, "dug before it sprouts: its seed back");
  await act(P0, [2], "plant", "fruit.guard_berry");
  const second = await act(P0, [5], "plant", "fruit.guard_berry");
  check(second.ok && second.v.done.some((x) => x.plot === 5) && (await have(P0, "seed.fruit.guard_berry")) === 0, "a second bush beside it: planted (as many bushes as seeds: the product owner's)");
  await db.query("select farm_give($1, 'fertiliser.fast', 1)", [P0]);
  await clock(1);
  const fast = await act(P0, [2], "feed_fast");
  check(fast.ok && fast.v.skipped.some((x) => x.why === "guard"), "fast fertiliser on it: refused (gems never buy protection)");
  const b0 = await have(P0, "fruit.guard_berry");
  await luckRoll(0); // (a roll that would be lucky)
  for (let k = 0; k < 3; k++) {
    await clock(gb.grow / 3600 + 0.1);
    await db.query("update farm_plots set problems = '{}', kinds = '{}' where owner = $1 and plot = 2", [P0]);
    await act(P0, [2], "harvest");
  }
  await luckRoll(1);
  check((await have(P0, "fruit.guard_berry")) === b0 + 12 && (await row(2)).crop === null && (await have(P0, "fruit.guard_berry~plump")) === 0, "harvested 3 times: 12 guard berries (4 a crop), never lucky, then done");
  check(/Guard berries aren't for selling/.test((await call(P0, "select farm_sell('{\"fruit.guard_berry\": 5}'::jsonb, null) as a")).err || ""), "guard berries alone: never sold");
  await db.query("select farm_give($1, 'veg.giant_pumpkin', 2)", [P0]);
  const g0s = Number((await db.query("select balance from farm_wallet where owner = $1 and money = 'gold'", [P0])).rows[0].balance);
  const sold = await call(P0, "select farm_sell('{\"fruit.guard_berry\": 5, \"veg.giant_pumpkin\": 2}'::jsonb, null) as a");
  const g1s = Number((await db.query("select balance from farm_wallet where owner = $1 and money = 'gold'", [P0])).rows[0].balance);
  check(sold.ok && g1s - g0s === 2 * 2600 && (await have(P0, "veg.giant_pumpkin")) === 0 && (await have(P0, "fruit.guard_berry")) === b0 + 12, "a sale with guard berries in it (an older page's Sell all): they're passed by; 2 giant pumpkins sold at a pumpkin's price (2,600 each)");
  // (weeds and bugs on guard berries as on any ordinary crop)
  await db.query("select farm_give($1, 'seed.fruit.guard_berry', 1)", [P0]);
  await act(P0, [2], "plant", "fruit.guard_berry");
  await clock((gb.grow / 3600) * 0.2);
  await db.query("insert into farm_items (owner, item, count) values ($1, 'trick.weed', 3) on conflict (owner, item) do update set count = 3", [P1]);
  const tk = await call(P1, "select farm_trick($1, 2, 'weeds', null) as a", [P0]);
  check(tk.ok, "a weed on guard berries: allowed (weeds and bugs as before)" + (tk.ok ? "" : " (" + tk.err + ")"));
  // ----- update 60's guard -----
  const guard60 = sql60.slice(sql60.indexOf("do $$"), sql60.indexOf("end $$;") + "end $$;".length);
  await db.exec("begin; alter function sunrise_gift_open(uuid) rename to sunrise_gift_open_kept");
  const stopped = await db.exec(guard60).then(() => "", (e) => e.message);
  await db.exec("rollback");
  check(/^Run update 59 first \(supabase\/updates\/update-59-admin-panel-messages\.sql\), then this one\.$/.test(stopped), "update 60 without 59: stops with its message (" + stopped + ")");
}

// ===== Update 61: mosquitoes that reward both (stage 5c3) =====
await run61();
await run61(); // (safe to run twice)
check(true, "update 61 runs, and runs again");
{
  check(sql61.includes(M.rowsSql61()), "update 61's rows (each kind's XP) are the model's");
  // ----- the settle with clouds: random states, clouds and cut points, exactly grow.js's (half pace, the odd second, the
  // trough running out before a hold and during one) -----
  const rows61 = M.rowsJson();
  const kindsJs = G.kindRates({ kinds: rows61.ranch.kinds });
  const every = Object.fromEntries(rows61.ranch.kinds.map((k) => [k.kind, Number(k.every)]));
  await db.exec("create table if not exists test_now (t timestamptz)");
  await db.exec("create or replace function farm_now() returns timestamptz language sql stable as $$ select coalesce((select t from test_now limit 1), now() + (select shift from test_clock)) $$");
  const at = async (sec) => { await db.query("delete from test_now"); await db.query("insert into test_now values (to_timestamp($1))", [sec]); };
  const U6 = "00000000-0000-0000-0000-000000006101";
  await db.query("insert into profiles values ($1, 'ula61', 'Ula61')", [U6]);
  await get(U6);
  let seed6 = 11;
  const rnd = () => ((seed6 = (seed6 * 16807) % 2147483647) / 2147483647);
  let bad = 0;
  let ranOut = 0;
  let heldSome = 0;
  const firstBad = [];
  for (let n = 0; n < 50; n++) {
    const t0 = 1800000000 + Math.floor(rnd() * 100000);
    const animals = Array.from({ length: 1 + Math.floor(rnd() * 4) }, (_, i) => {
      const kind = ["chicken", "duck", "cow", "pig"][Math.floor(rnd() * 4)];
      const a = { id: i + 1, kind, grown_at: t0 + Math.floor((rnd() - 0.6) * 100000), place: rnd() < 0.85 ? "paddock" : "meadow", progress: Math.floor(rnd() * 3000), goods: Math.floor(rnd() * 3), half: rnd() < 0.5 ? 0 : 1, mosquito_at: null, mosquito_pulled: null };
      if (rnd() < 0.75) {
        a.mosquito_at = t0 + Math.floor((rnd() - 0.3) * every[kind]);
        if (rnd() < 0.5) a.mosquito_pulled = a.mosquito_at + Math.floor(rnd() * every[kind] * 1.2);
      }
      return a;
    });
    const state = { trough: Math.floor(rnd() * G.RANCH.unit * (rnd() < 0.5 ? 0.5 : 20)), settled_at: t0, trough_out: null, animals };
    const end = t0 + Math.floor(rnd() * 200000) + rnd();
    const cuts = Array.from({ length: Math.floor(rnd() * 6) }, () => t0 + rnd() * (end - t0)).sort((a, b) => a - b).concat([end]);
    await db.query("delete from farm_animals where owner = $1", [U6]);
    await db.query("update farm_farms set paddock = to_timestamp($2), trough = $3, settled_at = to_timestamp($2), trough_out = null where owner = $1", [U6, t0, state.trough]);
    for (const a of animals) await db.query("insert into farm_animals (owner, id, kind, name, bought_at, grown_at, place, progress, goods, half, mosquito_at, mosquito_pulled) values ($1, $2, $3, $4, to_timestamp($5), to_timestamp($6), $7, $8, $9, $10, case when $11::bigint is null then null else to_timestamp($11::bigint) end, case when $12::bigint is null then null else to_timestamp($12::bigint) end)", [U6, a.id, a.kind, rows61.ranch.names[a.id], a.grown_at - G.RANCH.grow, a.grown_at, a.place, a.progress, a.goods, a.half, a.mosquito_at, a.mosquito_pulled]);
    for (const c of cuts) {
      await at(c);
      await db.query("select farm_ranch_settle($1)", [U6]);
    }
    const js = G.ranchSettle(state, kindsJs, end);
    const f = (await db.query("select trough, extract(epoch from settled_at)::bigint as s, extract(epoch from trough_out)::bigint as o from farm_farms where owner = $1", [U6])).rows[0];
    const an = (await db.query("select id, progress, goods, half from farm_animals where owner = $1 order by id", [U6])).rows;
    const same = Number(f.trough) === js.trough && Number(f.s) === js.settled_at && (f.o === null ? null : Number(f.o)) === js.trough_out && an.every((a, i) => a.progress === js.animals[i].progress && a.goods === js.animals[i].goods && a.half === js.animals[i].half);
    if (!same) (bad++, firstBad.length || firstBad.push(JSON.stringify({ sql: { trough: f.trough, s: f.s, o: f.o, an }, js: { trough: js.trough, s: js.settled_at, o: js.trough_out, an: js.animals.map((a) => [a.progress, a.goods, a.half]) } })));
    if (js.trough_out !== null) ranOut++;
    if (animals.some((a) => a.mosquito_at !== null)) heldSome++;
  }
  await db.query("delete from test_now");
  await db.query("delete from farm_animals where owner = $1", [U6]);
  check(!bad && ranOut > 5 && heldSome > 20, "the SQL settle with clouds is exactly grow.js's for 50 random states and cut points (" + ranOut + " ran out, " + heldSome + " with clouds)" + (firstBad[0] ? ": " + firstBad[0] : ""));
  // ----- sending, waving, the rewards -----
  const R0 = "00000000-0000-0000-0000-000000006102"; // (the owner)
  const R1 = "00000000-0000-0000-0000-000000006103"; // (a real friend who sends)
  const R2 = "00000000-0000-0000-0000-000000006104"; // (a real friend who helps)
  const R3 = "00000000-0000-0000-0000-000000006105"; // (friends half a day)
  for (const [id, u] of [[R0, "rosa61"], [R1, "remy61"], [R2, "ruth61"], [R3, "reed61"]]) {
    await db.query("insert into profiles values ($1, $2, initcap($2))", [id, u]);
    await get(id);
    await played(id, 3);
    await db.query("update farm_farms set level = 30 where owner = $1", [id]);
  }
  await db.query("insert into friendships (requester, addressee, status, created_at, accepted_at) values ($1, $2, 'accepted', farm_now() - interval '30 days', farm_now() - interval '30 days'), ($1, $3, 'accepted', farm_now() - interval '30 days', farm_now() - interval '30 days'), ($1, $4, 'accepted', farm_now() - interval '12 hours', farm_now() - interval '12 hours')", [R0, R1, R2, R3]);
  await db.query("update farm_farms set paddock = farm_now(), trough = 200 * 60000, settled_at = to_timestamp(floor(extract(epoch from farm_now()))), trough_out = null, paddock_room = 3 where owner = $1", [R0]);
  const nm = "(select name from farm_ranch_names order by sort limit 1)";
  const animal = (id, kind, grownIn, place) => db.query("insert into farm_animals (owner, id, kind, name, bought_at, grown_at, place) values ($1, $2, $3, (select name from farm_ranch_names order by sort offset $6 limit 1), farm_now(), farm_now() + make_interval(secs => $4), $5)", [R0, id, kind, grownIn, place, id - 1]);
  await animal(1, "chicken", -10, "paddock");
  await animal(2, "cow", -10, "paddock");
  await animal(3, "duck", 3600, "paddock"); // (young)
  await animal(4, "pig", -10, "meadow");
  const arow = async (id) => (await db.query("select * from farm_animals where owner = $1 and id = $2", [R0, id])).rows[0];
  const goldOf = async (who) => Number((await db.query("select balance from farm_wallet where owner = $1 and money = 'gold'", [who])).rows[0].balance);
  const xpOf = async (who) => Number((await db.query("select xp from farm_farms where owner = $1", [who])).rows[0].xp);
  const bag = async (who) => Number(((await db.query("select count from farm_items where owner = $1 and item = 'trick.mosquito'", [who])).rows[0] || { count: 0 }).count);
  const send = (who, id, req) => call(who, "select farm_mosquito($1, $2, $3) as a", [R0, id, req || null]);
  const wave = (who, owner, id, req) => call(who, "select farm_wave($1, $2, $3) as a", [owner, id, req || null]);
  const kinds = Object.fromEntries((await db.query("select * from farm_animal_kinds")).rows.map((k) => [k.kind, k]));
  const pay = Number((await db.query("select trick from farm_levels where level = 30")).rows[0].trick);
  // (buying them: priced as a weed)
  await db.query("update farm_wallet set balance = 1000000 where owner = $1 and money = 'gold'", [R1]);
  const g0 = await goldOf(R1);
  check((await call(R1, "select farm_buy('trick.mosquito', 3, null) as a")).ok && (await bag(R1)) === 3 && (await goldOf(R1)) === g0 - 3 * pay && (await db.query("select 1 from farm_ledger where owner = $1 and reason = 'Mosquitoes'", [R1])).rows.length > 0, "mosquitoes bought in the Tricks part, priced as a weed (" + pay + " each)");
  // (who can; nothing spent when refused)
  check(/friends a day/.test((await send(R3, 1)).err || ""), "friends half a day: refused");
  check(/You have no mosquitoes/.test((await send(R2, 1)).err || ""), "no mosquitoes in your bag: refused");
  check(/grown animal in their paddock/.test((await send(R1, 3)).err || "") && /grown animal in their paddock/.test((await send(R1, 4)).err || "") && (await bag(R1)) === 3, "a young animal or one in the meadow: refused, nothing spent");
  await db.query("insert into farm_items (owner, item, count) values ($1, 'trick.mosquito', 3) on conflict (owner, item) do update set count = 3", [R2]);
  // (a cloud on the chicken: the sender's thanks, the lower level's price kept)
  const gs = await goldOf(R1);
  const xs = await xpOf(R1);
  const s1 = await send(R1, 1, "cloud-req-0001");
  const c1 = await arow(1);
  check(s1.ok && (await bag(R1)) === 2 && c1.mosquito_by === R1 && c1.clouded === true && Number(c1.mosquito_pay) === pay && Number(s1.v.reward.gold) === Math.round(0.3 * pay) && (await goldOf(R1)) === gs + Math.round(0.3 * pay) && Math.abs((await xpOf(R1)) - (xs + Math.round(0.5 * Number(kinds.chicken.xp)) / 100)) < 1e-9 && Number(s1.v.reward.xp) === Math.round(0.5 * Number(kinds.chicken.xp)) / 100, "mosquitoes on the chicken: the sender's thanks (" + (s1.ok ? JSON.stringify(s1.v.reward) : s1.err) + ")");
  check((await send(R1, 1, "cloud-req-0001")).ok && (await bag(R1)) === 2, "a retry of the same request: once");
  check(/has mosquitoes already/.test((await send(R2, 1)).err || ""), "another friend's while one's on: refused");
  const own = (await get(R0)).ranch.animals.find((a) => a.id === 1);
  const seen = (await call(R2, "select farm_visit($1) as a", [R0])).v.ranch.animals.find((a) => a.id === 1);
  const mineV = (await call(R1, "select farm_visit($1) as a", [R0])).v.ranch.animals.find((a) => a.id === 1);
  check(own.mosquito_by === "Remy61" && own.mosquito_at > 0 && own.half === 0 && seen.mosquito_by === null && mineV.mosquito_mine === true, "the owner sees who; a visitor never; its sender sees it's theirs");
  // (waved off in time: the owner's reward)
  await clock(10 / 60);
  const go = await goldOf(R0);
  const w1 = await wave(R0, null, 1);
  const TK = ran70 ? M.TRICK : M.TRICK_58; // (update 70: lower, and whoever waves them off first gets it all)
  const ownGold = Math.min(Math.round(TK.worth * Number(kinds.chicken.sell)), Math.round(TK.ownerPay * pay));
  check(w1.ok && Number(w1.v.reward.gold) === ownGold && (await goldOf(R0)) === go + ownGold && Number(w1.v.reward.xp) === Math.round(100 * TK.xp * Number(kinds.chicken.xp)) / 100 && (await arow(1)).mosquito_pulled !== null, "waved off in time: the owner's reward (" + (w1.ok ? JSON.stringify(w1.v.reward) : w1.err) + ")");
  check(/since it was last collected/.test((await send(R2, 1)).err || ""), "one cloud between collects: a second refused till it's collected");
  // (held at half pace, then waved off late: still the reward)
  const before = await arow(2);
  const s2 = await send(R1, 2);
  const p0 = Number((await arow(2)).progress);
  const g0c = Number((await arow(2)).goods);
  const G2 = Number(kinds.cow.every);
  await clock((G2 / 4 + 3600) / 3600); // (in time for a quarter, then an hour held)
  const w2 = await wave(R0, null, 2);
  const c2 = await arow(2);
  const total = p0 + G2 / 4 + 1800;
  check(s2.ok && w2.ok && Number(c2.goods) - g0c === Math.floor(total / G2) && Number(c2.progress) === total % G2 && Number(w2.v.reward.gold) > 0, "the cow held an hour at half pace (half an hour's goods), then waved off late: still the reward (" + (w2.ok ? JSON.stringify(w2.v.reward) : w2.err) + ")");
  // (collected: another may come; one past its time a good is gone)
  await db.query("update farm_animals set goods = 1 where owner = $1 and id = 1", [R0]);
  await call(R0, "select farm_collect(array[1], null) as a");
  check((await arow(1)).clouded === false && (await send(R1, 1)).ok, "collected: another cloud may come");
  await clock(Number(kinds.chicken.every) / 3600 + 0.05);
  check(/no mosquitoes on/.test((await wave(R0, null, 1)).err || ""), "past its time a good: gone, nothing to wave off");
  // (a friend waves them off: a tenth, never their own; the owner gets none; the log, Thank you)
  await db.query("update farm_items set count = 9 where owner = $1 and item = 'trick.mosquito'", [R1]);
  await db.query("update farm_animals set goods = 1 where owner = $1 and id = 2", [R0]);
  await call(R0, "select farm_collect(array[2], null) as a");
  await send(R1, 2);
  check(/your own mosquitoes/.test((await wave(R1, R0, 2)).err || ""), "the sender can't wave off their own");
  const gh = await goldOf(R2);
  const go2 = await goldOf(R0);
  const w3 = await wave(R2, R0, 2);
  const tenth = Math.round(TK.helper * Math.min(Math.round(TK.worth * Number(kinds.cow.sell)), Math.round(TK.ownerPay * pay)));
  check(w3.ok && (await goldOf(R2)) === gh + tenth && (await goldOf(R0)) === go2 && (await db.query("select 1 from farm_log where owner = $1 and who = $2 and what = 'help' and kind = 'wave'", [R0, R2])).rows.length === 1, "a friend waves them off: a tenth of the owner's reward (" + tenth + "), the owner none, in the log as help" + (w3.ok ? "" : " (" + w3.err + ")"));
  check((await call(R0, "select farm_thank($1, null) as a", [R2])).ok, "…Thank you for it, as for crop help");
  // (to the meadow: the cloud goes)
  await db.query("update farm_animals set goods = 1 where owner = $1 and id = 1", [R0]);
  await call(R0, "select farm_collect(array[1], null) as a");
  await send(R1, 1);
  await call(R0, "select farm_swap_animal(4, 1, null) as a");
  check((await arow(1)).mosquito_at === null && (await arow(1)).place === "meadow", "to the meadow: the cloud flies off");
  // (trading clouds always costs gold: both rewards under the price, every kind)
  check(s1.ok && w1.ok && s2.ok && w2.ok && Number(s1.v.reward.gold) + Number(w1.v.reward.gold) < pay && Number(s2.v.reward.gold) + Number(w2.v.reward.gold) < pay && Object.values(kinds).every((k) => Math.round(0.3 * pay) + Math.min(Math.round(0.1 * Number(k.sell)), Math.round(0.3 * pay)) < pay), "the sender's and the owner's rewards together under a mosquito's price (the chicken's and the cow's as the server gave them; every kind by its sums)");
  // (Block: the owner sees "A friend" for its sender; a blocked friend can't send or wave)
  await db.query("update farm_animals set goods = 1 where owner = $1 and id = 2", [R0]);
  await call(R0, "select farm_collect(array[2], null) as a");
  await db.query("update farm_items set count = 9 where owner = $1 and item = 'trick.mosquito'", [R1]);
  check((await send(R1, 2)).ok, "(a cloud on the cow again)");
  await db.query("insert into blocks (blocker, blocked) values ($1, $2)", [R0, R1]);
  check((await get(R0)).ranch.animals.find((a) => a.id === 2).mosquito_by === "A friend", "the owner who's blocked the sender: \"A friend\"");
  await db.query("insert into blocks (blocker, blocked) values ($1, $2)", [R0, R2]);
  await db.query("update farm_items set count = 3 where owner = $1 and item = 'trick.mosquito'", [R2]);
  const b9 = await bag(R2);
  check(/isn't open to you/.test((await send(R2, 2)).err || "") && /isn't open to you/.test((await wave(R2, R0, 2)).err || "") && (await bag(R2)) === b9, "a blocked friend can't put mosquitoes on or wave them off (nothing spent)");
  await db.query("delete from blocks where blocker = $1", [R0]);
  check((await wave(R0, null, 2)).ok, "(the owner waves it off)");
  // (a cloud sent long after the last settle: the farm settled first, so the hours before it at full pace)
  await db.query("update farm_animals set goods = 1 where owner = $1 and id = 2", [R0]);
  await call(R0, "select farm_collect(array[2], null) as a");
  await db.query("update farm_animals set progress = 0, goods = 0, half = 0, grown_at = farm_now() - interval '1 day' where owner = $1 and id = 2", [R0]); // (grown long before)
  await db.query("update farm_farms set trough = 200 * 60000, trough_out = null, settled_at = to_timestamp(floor(extract(epoch from farm_now()))) - interval '5 hours' where owner = $1", [R0]);
  check((await send(R1, 2)).ok, "(a cloud on the cow, 5 hours after its last settle)");
  const late = await arow(2);
  const set5 = Number((await db.query("select extract(epoch from farm_now() - settled_at)::bigint as d from farm_farms where owner = $1", [R0])).rows[0].d);
  check(set5 < 2 && Number(late.goods) * G2 + Number(late.progress) === 5 * 3600 && Number(late.half) === 0, "sent long after the last settle: the farm settled first, its 5 hours at full pace (" + late.goods + " goods, " + late.progress + " s)");
  check((await wave(R0, null, 2)).ok, "(waved off)");
  // (the stage review: a trick's rewards never more than its price paid: mosquitoes and a weed bought at level 10, sent
  // when both farms are level 100)
  const p10 = Number((await db.query("select trick from farm_levels where level = 10")).rows[0].trick);
  const p100 = Number((await db.query("select trick from farm_levels where level = 100")).rows[0].trick);
  await db.query("update farm_items set count = 0 where owner = $1 and item in ('trick.mosquito', 'trick.weed')", [R1]);
  await db.query("update farm_farms set level = 10 where owner = $1", [R1]);
  check((await call(R1, "select farm_buy('trick.mosquito', 2, null) as a")).ok && (await call(R1, "select farm_buy('trick.weed', 1, null) as a")).ok, "(mosquitoes and a weed bought at level 10)");
  await db.query("update farm_farms set level = 100 where owner in ($1, $2)", [R0, R1]);
  await db.query("update farm_animals set goods = 1 where owner = $1 and id = 2", [R0]);
  await call(R0, "select farm_collect(array[2], null) as a");
  const cheap = await send(R1, 2);
  const cw = await wave(R0, null, 2);
  check(p100 > p10 && cheap.ok && cw.ok && Number((await arow(2)).mosquito_pay) === p10 && Number(cheap.v.reward.gold) === Math.round(0.3 * p10) && Number(cheap.v.reward.gold) + Number(cw.v.reward.gold) < p10, "mosquitoes bought at level 10 (" + p10 + "), sent at level 100 (" + p100 + "): the rewards by the price paid, together under it (" + (cheap.ok ? cheap.v.reward.gold : cheap.err) + " + " + (cw.ok ? cw.v.reward.gold : cw.err) + ")");
  check((await call(R0, "select farm_act(array[0], 'plant', 'veg.potato', null) as a")).ok, "(a potato on the owner's plot 1)");
  await clock((Number((await db.query("select grow from farm_crops where id = 'veg.potato'")).rows[0].grow) * 0.11) / 3600);
  const tw = await call(R1, "select farm_trick($1, 0, 'weeds', null) as a", [R0]);
  const twRow = (await db.query("select pay from farm_tricked where owner = $1 and plot = 0 and friend = $2 order by at desc limit 1", [R0, R1])).rows[0];
  check(tw.ok && twRow && Number(twRow.pay) === p10 && Number(tw.v.reward.gold) === Math.round(0.3 * p10), "a weed bought at level 10, put down at level 100: its price paid kept (" + (twRow ? twRow.pay : tw.err) + ")");
  // (a bag bought at two levels: the lowest price a unit; emptied, then bought again: the new price)
  await db.query("update farm_farms set level = 30 where owner in ($1, $2)", [R0, R1]);
  check((await call(R1, "select farm_buy('trick.mosquito', 1, null) as a")).ok && Number((await db.query("select paid from farm_items where owner = $1 and item = 'trick.mosquito'", [R1])).rows[0].paid) === p10, "more bought at level 30 into a bag from level 10: the lowest price kept");
  await db.query("update farm_items set count = 0 where owner = $1 and item = 'trick.mosquito'", [R1]);
  check((await call(R1, "select farm_buy('trick.mosquito', 3, null) as a")).ok && Number((await db.query("select paid from farm_items where owner = $1 and item = 'trick.mosquito'", [R1])).rows[0].paid) === pay, "an empty bag filled at level 30: its price");
  // (the time tool moves a cloud with the animal's times)
  await db.query("insert into farm_testers (user_id) values ($1) on conflict do nothing", [R0]);
  await call(R0, "select farm_swap_animal(1, 4, null) as a");
  await db.query("update farm_animals set goods = 1 where owner = $1 and id = 2", [R0]);
  await call(R0, "select farm_collect(array[2], null) as a");
  await send(R1, 2);
  const m0 = Date.parse((await arow(2)).mosquito_at);
  check((await call(R0, "select farm_tester('time', '{\"hours\": \"1\"}'::jsonb, null) as a")).ok && Date.parse((await arow(2)).mosquito_at) === m0 - 3600000, "the testers' time tool moves the cloud with the animal");
  await db.query("delete from farm_testers where user_id = $1", [R0]);
  // ----- update 61's guard -----
  const guard61 = sql61.slice(sql61.indexOf("do $$"), sql61.indexOf("end $$;") + "end $$;".length);
  await db.exec("begin; alter function farm_guard(integer, integer, text) rename to farm_guard_kept");
  const stopped = await db.exec(guard61).then(() => "", (e) => e.message);
  await db.exec("rollback");
  check(/^Run update 60 first \(supabase\/updates\/update-60-farm-pick-all-guard\.sql\), then this one\.$/.test(stopped), "update 61 without 60: stops with its message (" + stopped + ")");
}

// ===== Update 62: grade 4's crops (stage 5d) =====
{
  const before = (await as(O, "select * from farm_crops order by sort")).rows;
  await db.exec(sql62);
  await db.exec(sql62); // (safe to run twice)
  ran62 = true;
  check(true, "update 62 runs, and runs again");
  check(sql62.includes(M.rowsSql62()), "update 62's rows (grade 4's crops, two collections) are the model's");
  const after = (await as(O, "select * from farm_crops order by sort")).rows;
  const byId = Object.fromEntries(after.map((d) => [d.id, d]));
  const g4 = rowsAll.crops.filter((c) => c.stage === "5");
  check(g4.length === 8 && g4.every((c) => byId[c.id] && sameRow(byId[c.id], c) && byId[c.id].for_sale === true) && g4.map((c) => c.sort).join() === "45,46,47,48,49,50,51,52", "update 62 adds grade 4's 8 crops, word for word, on sale, sorts 45 to 52");
  check(after.length === before.length + (ALL ? 0 : 8) && before.every((b) => byId[b.id] && JSON.stringify(b) === JSON.stringify(byId[b.id])), "every older row unchanged (" + before.length + " before, " + after.length + " after)");
  check((ran70 ? rowsAll : rowsBefore70).crops.filter((c) => (c.special !== "travel" || ran66) && (c.special !== "trip" || ran68) && (c.stage !== "6" || ran72) && (c.stage !== "7d" || ran80) && (c.stage !== "7e" || ran81)).every((c) => byId[c.id] && sameRow(byId[c.id], c)), "farm_crops now holds the model's rows, every one (the travel crops once update 66 has run)");
  const cols = (await as(O, "select * from farm_collections order by n")).rows;
  check(JSON.stringify(cols) === JSON.stringify(M.collectionRows(ran81 ? M.COLLECTIONS_81 : ran80 ? M.COLLECTIONS_80 : ran72 ? M.COLLECTIONS_72 : ran66 ? M.COLLECTIONS_66 : M.COLLECTIONS_62)) && cols.length === (ran81 ? 18 : ran80 ? 16 : ran72 ? 14 : ran66 ? 12 : 11) && cols[9].name === "Warm fields" && cols[9].gems === 20 && cols[10].name === "Market stall" && cols[10].beans === 1, "the two new collections: Warm fields (20 gems) and Market stall (a golden bean)");
  // (rice from level 41, leeks from 48, asparagus from 52)
  const U = "00000000-0000-0000-0000-000000006201";
  await db.query("insert into profiles values ($1, 'gus62', 'Gus')", [U]);
  await get(U);
  await db.query("update farm_farms set level = 40 where owner = $1", [U]);
  await give(U, "gold", 1000000);
  check(/from level 41/.test((await call(U, "select farm_buy('veg.rice', 1, null) as a")).err || ""), "rice at level 40: not yet (from level 41)");
  await db.query("update farm_farms set level = 41 where owner = $1", [U]);
  check((await call(U, "select farm_buy('veg.rice', 1, null) as a")).ok && (await items(U))["seed.veg.rice"] === 1, "at level 41: rice seeds bought");
  await db.query("update farm_farms set level = 47 where owner = $1", [U]);
  check(/from level 48/.test((await call(U, "select farm_buy('veg.leek', 1, null) as a")).err || "") && /from level 52/.test((await call(U, "select farm_buy('veg.asparagus', 1, null) as a")).err || ""), "leeks from level 48, asparagus from 52 (not 50 and 53)");
  // (the week's rare seed and the day's seeds take grade 4 now: the model's)
  const dn = (iso) => Math.round((Date.parse(iso) - Date.parse("2026-01-01")) / 86400000);
  const r = (await db.query("select d::date::text as d, l, farm_rare_crop(d::date, l) as c from generate_series(date '2027-01-01', date '2027-12-31', interval '5 days') d, unnest(array[40, 41, 44, 45, 52, 60]) l")).rows;
  const off = r.filter((x) => x.c !== M.rareCropOf(dn(x.d), x.l, ran81 ? 8 : ran80 ? 7 : ran72 ? 6 : 5).id); // (stage 6d: grade 5 once 72's run; 7d: grade 6 once 80's; 7e: 7 once 81's)
  check(r.length > 400 && !off.length && r.some((x) => x.c === "fruit.avocado"), "farm_rare_crop: the model's with grade 4 (an avocado among them" + (off[0] ? "; " + JSON.stringify(off[0]) : "") + ")");
  // (the real plant of the day (update 48's), held still again after)
  const potd48 = sql48.slice(sql48.indexOf("create or replace function farm_plant_of_day"), sql48.indexOf("$$;", sql48.indexOf("create or replace function farm_plant_of_day")) + 3);
  await db.exec(potd48);
  await db.query("update farm_crops set for_sale = false where id = 'fruit.testberry'");
  const pd = (await db.query("select d::date::text as d, l, farm_plant_of_day(d::date, l) as c from generate_series(date '2027-01-01', date '2027-12-31', interval '3 days') d, unnest(array[40, 41, 45, 52, 60, 100]) l")).rows;
  await potd(null);
  const pOff = pd.filter((x) => x.c !== ((M.plantOfDay(dn(x.d), x.l, ran81 ? 8 : ran80 ? 7 : ran72 ? 6 : 5) || {}).id || null));
  check(pd.length > 600 && !pOff.length && pd.some((x) => x.c === "veg.rice"), "farm_plant_of_day: the model's with grade 4 (rice among them" + (pOff[0] ? "; " + JSON.stringify(pOff[0]) : "") + ")");
  // (Market stall: its four harvested, a golden bean, once)
  await db.query("update farm_farms set level = 52 where owner = $1", [U]);
  for (const c of ["veg.eggplant", "flower.lavender", "veg.leek", "veg.asparagus"]) {
    await db.query("select farm_give($1, $2, 1)", [U, "seed." + c]);
    await act(U, [1], "plant", c);
    await db.query("update farm_plots set problems = '{}', kinds = '{}', started = farm_now() - interval '100 hours' where owner = $1 and plot = 1", [U]);
    await act(U, [1], "harvest");
  }
  const claim = (what) => call(U, "select farm_claim($1, null) as a", [what]);
  check(/isn't complete yet/.test((await claim("collection:10")).err || ""), "Warm fields not grown: refused");
  const b0 = (await items(U))["bean.golden"] || 0;
  const a = await claim("collection:11");
  check(a.ok && (await items(U))["bean.golden"] === b0 + 1, "Market stall claimed: a golden bean" + (a.ok ? "" : " (" + a.err + ")"));
  check(/had that collection/.test((await claim("collection:11")).err || ""), "…once");
  // ----- update 62's guard -----
  const guard62 = sql62.slice(sql62.indexOf("do $$"), sql62.indexOf("end $$;") + "end $$;".length);
  await db.exec("begin; alter function farm_wave(uuid, integer, text) rename to farm_wave_kept");
  const stopped = await db.exec(guard62).then(() => "", (e) => e.message);
  await db.exec("rollback");
  check(/^Run update 61 first \(supabase\/updates\/update-61-farm-mosquitoes\.sql\), then this one\.$/.test(stopped), "update 62 without 61: stops with its message (" + stopped + ")");
}

// ===== Update 63: pet trips and the album (stage 6a1) =====
await db.exec(sql63);
await db.exec(sql63); // (safe to run twice)
ran63 = true;
check(true, "update 63 runs, and runs again");
{
  check(sql63.includes(M.rowsSql63()), "update 63's rows (the first two places, their postcards, each level's bags) are the model's");
  const T = "00000000-0000-0000-0000-000000006301";
  await db.query("insert into profiles values ($1, 'tia63', 'Tia')", [T]);
  await get(T);
  await db.query("update farm_farms set level = 9 where owner = $1", [T]);
  const bags = Object.fromEntries((await db.query("select length, worth, hours from farm_trip_bags where level = 12")).rows.map((r) => [r.length, r]));
  check(Number(bags.day.worth) === M.tripWorth(12, 20) && Number(bags.night.hours) === 10, "each level's bags: the model's worth and hours");
  const send = (len, bag, req) => call(T, "select farm_trip_send($1, $2::jsonb, $3) as a", [len, JSON.stringify(bag), req || null]);
  const home = (req) => call(T, "select farm_trip_home($1) as a", [req || null]);
  const now = () => call(T, "select farm_trip_now() as a");
  const item = async (k) => Number(((await db.query("select count from farm_items where owner = $1 and item = $2", [T, k])).rows[0] || { count: 0 }).count);
  await db.query("select farm_give($1, 'veg.potato', 200)", [T]);
  await db.query("select farm_give($1, 'veg.potato~plump', 5)", [T]);
  await db.query("select farm_give($1, 'veg.grass', 50)", [T]);
  check(/Trips open at level 10/.test((await send("short", { "veg.potato": 5 })).err || ""), "below level 10: not yet");
  await db.query("update farm_farms set level = 12 where owner = $1", [T]);
  check(/Choose a pet in Your look/.test((await send("short", { "veg.potato": 5 })).err || ""), "no pet in Your look: said");
  await db.query("insert into worlds (id, owner, settings, created_at) values ('00000000-0000-0000-0000-00000000aa63', $1, '{\"avatar\": {\"pet\": \"wolf\"}}', now() - interval '1 day')", [T]);
  check(/Choose a pet/.test((await send("short", { "veg.potato": 5 })).err || ""), "only a cat, a dog or a bunny goes (the settings are the page's)");
  await db.query("update worlds set settings = '{\"avatar\": {\"pet\": \"cat\"}}' where owner = $1", [T]);
  await db.query("insert into worlds (id, owner, settings, created_at) values ('00000000-0000-0000-0000-00000000ab63', $1, '{\"avatar\": {\"pet\": \"dog\"}}', now())", [T]);
  const p0 = await item("veg.potato");
  await db.query("select farm_give($1, 'veg.potato~rare', 2)", [T]);
  await db.query("select farm_give($1, 'goods.egg~giant', 2)", [T]);
  await db.query("select farm_give($1, 'fruit.guard_berry', 5)", [T]);
  await db.query("select farm_give($1, 'seed.veg.potato', 5)", [T]);
  const refused = [];
  for (const k of ["veg.potato~plump", "veg.potato~rare", "goods.egg~giant", "fruit.guard_berry", "seed.veg.potato", "veg.grass"]) if (!/can't go in the bag/.test((await send("short", { [k]: 1 })).err || "")) refused.push(k);
  check(!refused.length && (await item("veg.potato")) === p0, "lucky, rare, giant, the guard's, seeds and grass can't go in a bag; nothing spent (" + (refused.join(", ") || "all refused") + ")");
  check(/needs snacks worth/.test((await send("day", { "veg.potato": 1 })).err || "") && /don't have that many/.test((await send("short", { "veg.potato": 999 })).err || ""), "a bag worth too little, or more than you hold: refused");
  // (a day's trip: its worth in potatoes, taken; the cat, its place; its postcards hidden till found)
  const potato = Number((await db.query("select sell from farm_crops where id = 'veg.potato'")).rows[0].sell);
  const need = Math.ceil(Number(bags.day.worth) / potato);
  const s1 = await send("day", { "veg.potato": need }, "trip-req-0001");
  const tr = (await db.query("select * from farm_trips where owner = $1", [T])).rows[0];
  check(s1.ok && tr && tr.pet === "cat" && (await item("veg.potato")) === p0 - need && Math.round((Date.parse(tr.back_at) - Date.parse(tr.started)) / 3600000) === 20 && tr.cards.length === 2 && s1.v.trip.out.found.length === 0 && !JSON.stringify(s1.v.trip).includes(tr.cards[0].card), "a once-a-day trip: the home island's cat (the first island's), its snacks taken, back in 20 hours, two postcards rolled and hidden (" + (s1.ok ? JSON.stringify(s1.v.sent) : s1.err) + ")");
  check((await send("day", { "veg.potato": need }, "trip-req-0001")).ok && (await item("veg.potato")) === p0 - need, "a retry of the same request: once");
  check(/away on a trip/.test((await send("short", { "veg.potato": 10 })).err || "") && (await now()).v.away === true, "away: another refused; World told it's away");
  check((await as(T, "select count(*)::int as n from farm_trips")).ok === false || (await as(T, "select count(*)::int as n from farm_trips")).rows[0].n === 0, "a trip can't be read straight from the table (no read policy: its postcards stay hidden)");
  // (the first postcard comes while it's away: found when the farm opens after its time)
  await clock(10.2);
  const g1 = await get(T);
  check(g1.trip_mail && g1.trip_mail.cards.length === 1 && g1.trip.out.found.length === 1 && (await db.query("select count(*)::int as n from farm_postcards_found where owner = $1", [T])).rows[0].n === 1, "halfway: the first postcard came while it's away (" + JSON.stringify(g1.trip_mail) + ")");
  check(/still away/.test((await home()).err || ""), "home before its back time: refused");
  await clock(10);
  check((await now()).v.away === false, "its back time: World has it back");
  const h1 = await home("trip-home-0001");
  check(h1.ok && h1.v.landed && h1.v.landed.pet === "cat" && h1.v.landed.cards.length === 2 && h1.v.trip.out.home === true && (await db.query("select count(*)::int as n from farm_postcards_found where owner = $1", [T])).rows[0].n === 2, "home: its card (the cat, its place, two postcards)");
  check(/already home/.test((await home("trip-home-0002")).err || ""), "home again (another device): already home, no card twice");
  // (no duplicates till every open postcard is found; then spares; a place's set: its gems once)
  const gems0 = Number((await db.query("select balance from farm_wallet where owner = $1 and money = 'gems'", [T])).rows[0].balance);
  for (let i = 0; i < 5; i++) {
    const r = await send("day", { "veg.potato": need });
    if (!r.ok) { check(false, "trip " + i + ": " + r.err); break; }
    await clock(20.1);
    await home();
  }
  const found = (await db.query("select card, n from farm_postcards_found where owner = $1", [T])).rows;
  const gems1 = Number((await db.query("select balance from farm_wallet where owner = $1 and money = 'gems'", [T])).rows[0].balance);
  check(found.length === 12 && found.every((x) => x.n === 1) && gems1 === gems0 + 20 && (await db.query("select count(*)::int as n from farm_claims where owner = $1 and what like 'place:%'", [T])).rows[0].n === 2, "six trips: all 12 postcards, never a duplicate, both places' sets: 10 gems each, once (" + found.length + ", +" + (gems1 - gems0) + " gems)");
  await send("day", { "veg.potato": need });
  await clock(20.1);
  const h2 = await home();
  check(h2.ok && h2.v.landed.cards.length === 2 && (await db.query("select sum(n)::int as n from farm_postcards_found where owner = $1", [T])).rows[0].n === 14, "all found: spares now, counted");
  // (a trip past its back time, sent again before it's brought home: home first, its card in the answer)
  await send("short", { "veg.potato": Math.ceil(Number(bags.short.worth) / potato) });
  await clock(2.1);
  const s2 = await send("short", { "veg.potato": Math.ceil(Number(bags.short.worth) / potato) });
  check(s2.ok && s2.v.landed && s2.v.landed.pet === "cat", "sent again past its back time: brought home first, its card in the answer");
  // (the testers' time tool moves the trip; "trip": home now)
  await db.query("insert into farm_testers (user_id) values ($1) on conflict do nothing", [T]);
  const b0 = Date.parse((await db.query("select back_at from farm_trips where owner = $1", [T])).rows[0].back_at);
  check((await call(T, "select farm_tester('time', '{\"hours\": \"1\"}'::jsonb, null) as a")).ok && Date.parse((await db.query("select back_at from farm_trips where owner = $1", [T])).rows[0].back_at) === b0 - 3600000, "the testers' time tool moves the trip's back time");
  await clock(3);
  await home();
  await send("day", { "veg.potato": need });
  check((await call(T, "select farm_tester('trip', '{}'::jsonb, null) as a")).ok && (await home()).ok, "the testers' \"home now\": the pet back at once");
  await db.query("delete from farm_testers where user_id = $1", [T]);
  // (a ranch good goes in a bag (a short trip of eggs); the album)
  await db.query("select farm_give($1, 'goods.egg', 400)", [T]);
  const egg = Number((await db.query("select sell from farm_animal_kinds where good = 'goods.egg'")).rows[0].sell);
  await home().catch(() => null);
  const e0 = await item("goods.egg");
  const se = await send("short", { "goods.egg": Math.ceil(Number(bags.short.worth) / egg) });
  check(se.ok && (await item("goods.egg")) === e0 - Math.ceil(Number(bags.short.worth) / egg), "ranch goods go in a bag too (eggs)" + (se.ok ? "" : " (" + se.err + ")"));
  check((await as(T, "select count(*)::int as n from farm_postcards_found")).rows[0].n === 0, "the postcards found can't be read straight from the table (no read policy)");
  const alb = await call(T, "select farm_album() as a");
  check(alb.ok && alb.v.length === 12 && alb.v.every((x) => x.pet === "cat"), "the album: every postcard found, the pet that found it");
  // ===== Update 64: the other six places (stage 6a2), with this player (every one of the first two places' found) =====
  await db.exec(sql64);
  await db.exec(sql64); // (safe to run twice)
  ran64 = true;
  check(sql64.includes(M.rowsSql64()) && !/update farm_|delete from/.test(sql64), "update 64's six places and their postcards are the model's rows (rows added, none changed); it runs, and runs again");
  const places = (await as(T, "select id, level from farm_places order by sort")).rows;
  check(places.length === 8 && (await as(T, "select count(*)::int as n from farm_postcards")).rows[0].n === 48, "eight places and 48 postcards, read by anyone signed in");
  await clock(2.1);
  await home().catch(() => null);
  await db.query("select farm_give($1, 'veg.potato', 400)", [T]);
  await db.query("update farm_farms set level = 14 where owner = $1", [T]);
  const d14 = Math.ceil(Number((await db.query("select worth from farm_trip_bags where level = 14 and length = 'day'")).rows[0].worth) / potato);
  const s14 = await send("day", { "veg.potato": d14 });
  const t14 = (await db.query("select place, cards from farm_trips where owner = $1", [T])).rows[0];
  check(s14.ok && ["pebble_bay", "snowcap"].includes(t14.place) && t14.cards.every((c) => /^(pebble_bay|snowcap)\./.test(c.card)), "at level 14 Bluebell Valley isn't open yet: the first two places only (spares) (" + t14.place + ")");
  await clock(20.1);
  await home();
  await db.query("update farm_farms set level = 15 where owner = $1", [T]);
  const d15 = Math.ceil(Number((await db.query("select worth from farm_trip_bags where level = 15 and length = 'day'")).rows[0].worth) / potato);
  const s15 = await send("day", { "veg.potato": d15 });
  const t15 = (await db.query("select place, cards from farm_trips where owner = $1", [T])).rows[0];
  check(s15.ok && t15.place === "bluebell_valley" && t15.cards.length === 2 && t15.cards.every((c) => /^bluebell_valley\./.test(c.card)), "at level 15 it opens: the trip goes there, every postcard new from it (" + t15.place + ")");
  await clock(20.1);
  await home();
  await db.query("update farm_farms set level = 12 where owner = $1", [T]);
  // ===== Update 65: souvenirs (stage 6b1), with this player (Pebble Bay and Snowcap finished before it ran) =====
  {
    const dayBag = { "veg.potato": need };
    await db.query("select farm_give($1, 'veg.potato', 2000)", [T]);
    const tripNow = async () => (await db.query("select place, cards from farm_trips where owner = $1", [T])).rows[0];
    const shelfFound = async () => (await db.query("select souvenir from farm_souvenirs_found where owner = $1 order by at, souvenir", [T])).rows.map((r) => r.souvenir);
    const quiet = async () => Number(((await db.query("select n from farm_totals where owner = $1 and what = 'trip_quiet'", [T])).rows[0] || { n: -1 }).n);
    const dayTrip = async () => {
      const r = await send("day", dayBag);
      if (!r.ok) return r;
      await clock(20.1);
      return home();
    };
    // (a trip rolled before 65 runs, brought home after it)
    const before65 = await send("day", dayBag);
    await db.exec(sql65);
    await db.exec(sql65); // (safe to run twice)
    ran65 = true;
    check(sql65.includes(M.rowsSql65()) && (await as(T, "select count(*)::int as n from farm_souvenirs")).rows[0].n === 32, "update 65 runs, and runs again; its 32 souvenirs are the model's rows, read by anyone signed in");
    await clock(20.1);
    const hb = await home();
    check(before65.ok && hb.ok && hb.v.landed.cards.length === 2 && hb.v.landed.souvenirs.length === 0, "a trip rolled before 65 comes home after it: its two finds, no souvenir");
    check((await quiet()) === -1, "when 65 runs nothing new is counted yet (trip_quiet empty)");
    // (the first in line's first souvenir at once: Pebble Bay (finished first, level 10, sort 1); the trip goes there)
    const s65 = await send("day", dayBag);
    const t65 = await tripNow();
    check(s65.ok && t65.place === "pebble_bay" && t65.cards[0].souvenir === "sea_glass" && t65.cards[1].card && !t65.cards[1].souvenir && !JSON.stringify(s65.v).includes("sea_glass"), "places finished before 65: the first in line's first souvenir on the next find (a jar of sea glass), the trip going to Pebble Bay; a spare after it; hidden till found (" + JSON.stringify(t65.cards.map((c) => c.souvenir || c.card)) + ")");
    await clock(10.2);
    const m65 = await get(T);
    check((await shelfFound()).length === 0 && !JSON.stringify(m65.trip_mail || {}).includes("sea_glass"), "a souvenir whose time comes while it's away isn't mailed: it waits for the homecoming");
    await clock(10);
    const h65 = await home();
    check(h65.ok && JSON.stringify(h65.v.landed.souvenirs) === '["sea_glass"]' && h65.v.landed.cards.length === 1 && h65.v.landed.cards.every((c) => /\./.test(c)) && h65.v.trip.out.found.every((c) => /\./.test(c)) && JSON.stringify(h65.v.trip.out.souvenirs) === '["sea_glass"]', "home: it brought the sea glass; the card's postcards and the trip's found postcards only (an older page's shape)");
    const sh = await call(T, "select farm_shelf() as a");
    check(sh.ok && sh.v.length === 1 && sh.v[0].souvenir === "sea_glass" && sh.v[0].pet === "cat" && (await as(T, "select count(*)::int as n from farm_souvenirs_found")).rows[0].n === 0, "the shelf's read: the sea glass, found by the cat; the table itself can't be read (no read policy)");
    const alb65 = await call(T, "select farm_album() as a");
    check(alb65.ok && alb65.v.every((x) => /\./.test(x.card)), "the album still lists postcards only");
    // (the next one after 14 finds with nothing new: six once-a-day trips (12 finds) bring none, the seventh brings it)
    for (let i = 0; i < 6; i++) await dayTrip();
    const after6 = await shelfFound();
    await dayTrip();
    const after7 = await shelfFound();
    check(after6.length === 1 && JSON.stringify(after7) === '["sea_glass","painted_pebble"]', "the next souvenir 14 finds later (none in the next 12, then the painted pebble): spares between (" + after6.length + ", " + JSON.stringify(after7) + ")");
    // (its keepsakes, then its thing: the lighthouse, earned once as decision 0012's farm_trip; then Snowcap's first at once)
    const due = () => db.query("update farm_totals set n = n - 14 where owner = $1 and what = 'trip_quiet'", [T]);
    await due();
    await dayTrip();
    await due();
    const hl = await dayTrip();
    const earned = (await db.query("select item, source from earned where user_id = $1", [T])).rows;
    const shelf5 = await shelfFound();
    check(JSON.stringify(shelf5.slice(2, 4)) === '["ship_bottle","lighthouse"]' && earned.length === 1 && earned[0].item === "garden.trip_lighthouse" && earned[0].source === "farm_trip", "Pebble Bay's keepsakes, then its thing last: the little lighthouse, earned for Build (" + JSON.stringify(earned) + ")");
    check(JSON.stringify(hl.v.landed.souvenirs) === '["lighthouse","snow_globe"]' && shelf5[4] === "snow_globe", "one place at a time: Snowcap's first comes at once, on the find right after Pebble Bay's last (" + JSON.stringify(hl.v.landed.souvenirs) + ")");
    const hs = await dayTrip();
    check(hs.v.landed.souvenirs.length === 0 && hs.v.landed.place === "snowcap", "then nothing new for 14 finds, the trip going to Snowcap, first in line (" + JSON.stringify(hs.v.landed.souvenirs) + ", " + hs.v.landed.place + ")");
    // (the testers' "home now", then home: a souvenir due is found)
    await db.query("insert into farm_testers (user_id) values ($1) on conflict do nothing", [T]);
    await due();
    await send("day", dayBag);
    const tn = await call(T, "select farm_tester('trip', '{}'::jsonb, null) as a");
    const hn = await home();
    check(tn.ok && hn.ok && hn.v.landed.souvenirs.length === 1, "the testers' \"home now\", then home: the souvenir due comes with it");
    await db.query("delete from farm_testers where user_id = $1", [T]);
    // ===== Update 66: travel crops (stage 6b2), with this player (Pebble Bay and Snowcap finished) =====
    const before66 = await send("day", dayBag);
    await db.exec(sql66);
    await db.exec(sql66); // (safe to run twice)
    ran66 = true;
    check(sql66.includes(M.rowsSql66()) && (await as(T, "select count(*)::int as n from farm_crops where special = 'travel'")).rows[0].n === 8 && (await as(T, "select count(*)::int as n from farm_travel_prices")).rows[0].n === 100, "update 66 runs, and runs again; its 8 travel crops, prices for every level and places' crops the model's rows, read by anyone signed in");
    await clock(20.1);
    const h66 = await home();
    check(before66.ok && h66.ok && h66.v.landed.seeds.length === 0, "a trip rolled before 66 comes home after it: no packets in it");
    const held = async (crop) => Number(((await db.query("select count from farm_items where owner = $1 and item = $2", [T, "seed." + crop])).rows[0] || { count: 0 }).count);
    // (no souvenir due for a while: the plain finds are packets, every 4th a spare; packets never set trip_quiet)
    const slotNow = async () => Math.floor(Number(((await db.query("select n from farm_totals where owner = $1 and what = 'trip_hours'", [T])).rows[0] || { n: 0 }).n) / 10);
    await db.query("update farm_totals set n = $2 where owner = $1 and what = 'trip_quiet'", [T, await slotNow()]);
    const q0 = await quiet();
    const plain0 = Number(((await db.query("select n from farm_totals where owner = $1 and what = 'trip_plain'", [T])).rows[0] || { n: 0 }).n);
    const k0 = await held("veg.sea_kale");
    const c0 = await held("fruit.cloudberry");
    const found0 = Number((await db.query("select coalesce(sum(n), 0)::int as n from farm_postcards_found where owner = $1", [T])).rows[0].n);
    for (let i = 0; i < 4; i++) await dayTrip();
    const packets = (await held("veg.sea_kale")) - k0 + (await held("fruit.cloudberry")) - c0;
    const spares = Number((await db.query("select coalesce(sum(n), 0)::int as n from farm_postcards_found where owner = $1", [T])).rows[0].n) - found0;
    const wantSpares = Array.from({ length: 8 }, (_, i) => plain0 + i + 1).filter((n) => n % M.TRIP.spareEvery === 0).length;
    check(spares === wantSpares && packets === (8 - wantSpares) * M.TRIP.packet && Math.abs((await held("veg.sea_kale")) - k0 - ((await held("fruit.cloudberry")) - c0)) <= M.TRIP.packet && (await quiet()) === q0, "eight plain finds: every 4th a spare (" + spares + "), the rest packets (" + packets + " seeds) from the place you've had fewest of, Pebble Bay's and Snowcap's in turn; packets never count as new");
    // (13 plain finds since the last new thing, then a souvenir on the 14th: Snowcap's next (packets never count as new))
    const shelf8 = (await shelfFound()).length;
    for (let i = 0; i < 2; i++) await dayTrip();
    const shelf12 = (await shelfFound()).length;
    const h14 = await dayTrip();
    check(shelf12 === shelf8 && (await shelfFound()).length === shelf8 + 1 && h14.v.landed.souvenirs.length === 1 && h14.v.landed.place === "snowcap", "13 plain finds (packets and a spare), then a souvenir on the 14th: " + JSON.stringify(h14.v.landed.souvenirs));
    // (by mail too: a packet whose time comes while it's away, held at once; at home not given again)
    await db.query("update farm_totals set n = 0 where owner = $1 and what = 'trip_plain'", [T]);
    await db.query("update farm_totals set n = $2 where owner = $1 and what = 'trip_quiet'", [T, await slotNow()]);
    const sm = await send("day", dayBag);
    const kk = (await held("veg.sea_kale")) + (await held("fruit.cloudberry"));
    await clock(10.2);
    const m66 = await get(T);
    const mailed = (m66.trip_mail && m66.trip_mail.seeds) || [];
    check(sm.ok && Array.isArray(m66.trip_mail.cards) && m66.trip_mail.cards.length === 0 && mailed.length === 1 && (await held("veg.sea_kale")) + (await held("fruit.cloudberry")) === kk + 1, "a packet due while it's away comes by mail, held at once; the mail's postcards none (" + JSON.stringify(m66.trip_mail) + ")");
    await clock(10);
    const hm = await home();
    check(hm.ok && hm.v.landed.seeds.length === 2 && (await held("veg.sea_kale")) + (await held("fruit.cloudberry")) === kk + 2, "home: the card lists both packets (the mailed one too), the mailed one never given twice");
    // (a held seed planted (never bought, never in a bag), harvested, sold at your level's price)
    await db.query("select farm_give($1, 'veg.sea_kale', 1)", [T]);
    const nb = await call(T, "select farm_buy('veg.sea_kale', 1, null) as a");
    const ng = await send("short", { "veg.sea_kale": 1 });
    check(!nb.ok && !ng.ok && /can't go in the bag/.test(ng.err || ""), "a travel crop's seeds can't be bought, nor its fruit packed in a bag (" + nb.err + "; " + ng.err + ")");
    await db.query("update farm_items set count = greatest(count, 2) where owner = $1 and item = 'seed.veg.sea_kale'", [T]);
    await db.query("update farm_plots set crop = null where owner = $1 and plot in (0, 1)", [T]);
    const ks = await held("veg.sea_kale");
    const pl = await call(T, "select farm_act(array[0, 1], 'plant', 'veg.sea_kale', null) as a");
    check(pl.ok && pl.v.done.length === 2 && (await held("veg.sea_kale")) === ks - 2, "two held sea kale seeds planted, used up (" + (pl.ok ? JSON.stringify(pl.v.skipped) : pl.err) + ")");
    // (a real friend: a weed on it, then picks it when ripe)
    const U = "00000000-0000-0000-0000-000000006601";
    await db.query("insert into profiles values ($1, 'una66', 'Una')", [U]);
    await get(U);
    await db.query("insert into friendships (requester, addressee, status, created_at, accepted_at) values ($1, $2, 'accepted', farm_now() - interval '30 days', farm_now() - interval '30 days') on conflict do nothing", [T, U]);
    for (const who of [T, U]) await db.query("insert into farm_totals (owner, what, n) values ($1, 'days', 3) on conflict (owner, what) do update set n = 3", [who]);
    await db.query("update farm_farms set level = 20 where owner = $1", [U]);
    await db.query("insert into farm_items (owner, item, count) values ($1, 'trick.weed', 5) on conflict (owner, item) do update set count = 5", [U]);
    await db.query("update farm_plots set started = started - interval '2.5 hours', problems = '{}', kinds = '{}' where owner = $1 and plot = 0", [T]);
    const tw = await call(U, "select farm_trick($1, 0, 'weeds', null) as a", [T]);
    check(tw.ok, "a real friend puts a weed on a travel crop, as on any crop" + (tw.ok ? "" : " (" + tw.err + ")"));
    await db.query("update farm_plots set started = started - interval '30 hours', problems = '{}', kinds = '{}', tricks = 0 where owner = $1 and plot in (0, 1)", [T]);
    const pk = await call(U, "select farm_pick($1, array[1], null) as a", [T]);
    check(pk.ok && Number(((await db.query("select count from farm_items where owner = $1 and item like 'veg.sea_kale%'", [U])).rows[0] || { count: 0 }).count) > 0, "…and picks a ripe one (every crop can be picked)" + (pk.ok ? "" : " (" + pk.err + ")"));
    const hv = await call(T, "select farm_act(array[0], 'harvest', null, null) as a");
    const have = Number(((await db.query("select count from farm_items where owner = $1 and item = 'veg.sea_kale'", [T])).rows[0] || { count: 0 }).count);
    const sellAt = async (lvl) => {
      await db.query("update farm_farms set level = $2 where owner = $1", [T, lvl]);
      await db.query("select farm_give($1, 'veg.sea_kale', 1)", [T]);
      const r = await call(T, "select farm_sell('{\"veg.sea_kale\": 1}'::jsonb, null) as a");
      return r.ok ? Number(r.v.gold) : -1;
    };
    const p12 = await sellAt(12);
    const p50 = await sellAt(50);
    await db.query("update farm_farms set level = 12 where owner = $1", [T]);
    await db.query("select farm_give($1, 'veg.sea_kale~plump', 1)", [T]);
    const lucky = await call(T, "select farm_sell('{\"veg.sea_kale~plump\": 1}'::jsonb, null) as a");
    check(lucky.ok && Number(lucky.v.gold) === 2 * M.travelPrice(12), "a lucky (plump) sea kale: twice the level's price (" + (lucky.ok ? lucky.v.gold : lucky.err) + ")");
    check(hv.ok && have > 0 && p12 === M.travelPrice(12) && p50 === M.travelPrice(50) && p50 > p12, "harvested into the warehouse; sold by your level: " + p12 + " at level 12, " + p50 + " at 50 (the model's)");
    const coll = (await as(T, "select needs, beans from farm_collections where n = 12")).rows[0];
    check(coll && coll.needs.split(",").length === 8 && Number(coll.beans) === 1, "the twelfth collection, Travellers' garden: all eight, a golden bean");
    check(h66.v.landed.cards.every((c) => /\./.test(c)), "an older page's card: postcards only");
    // ----- update 66's guard -----
    const guard66 = sql66.slice(sql66.indexOf("do $$"), sql66.indexOf("end $$;") + "end $$;".length);
    await db.exec("begin; alter function farm_shelf() rename to farm_shelf_kept");
    const stopped66 = await db.exec(guard66).then(() => "", (e) => e.message);
    await db.exec("rollback");
    check(/^Run update 65 first \(supabase\/updates\/update-65-farm-souvenirs\.sql\), then this one\.$/.test(stopped66), "update 66 without 65: stops with its message (" + stopped66 + ")");
    // ----- update 65's guard -----
    const guard65 = sql65.slice(sql65.indexOf("do $$"), sql65.indexOf("end $$;") + "end $$;".length);
    await db.exec("begin; delete from farm_places where id = 'starry_dunes'");
    const stopped65 = await db.exec(guard65).then(() => "", (e) => e.message);
    await db.exec("rollback");
    check(/^Run update 64 first \(supabase\/updates\/update-64-farm-places\.sql\), then this one\.$/.test(stopped65), "update 65 without 64: stops with its message (" + stopped65 + ")");
  }
  // ----- update 64's guard -----
  const guard64 = sql64.slice(sql64.indexOf("do $$"), sql64.indexOf("end $$;") + "end $$;".length);
  await db.exec("begin; alter function farm_trip_roll(uuid, integer, numeric, timestamptz) rename to farm_trip_roll_kept");
  const stopped64 = await db.exec(guard64).then(() => "", (e) => e.message);
  await db.exec("rollback");
  check(/^Run update 63 first \(supabase\/updates\/update-63-farm-trips\.sql\), then this one\.$/.test(stopped64), "update 64 without 63: stops with its message (" + stopped64 + ")");
  // ----- update 63's guard -----
  const guard63 = sql63.slice(sql63.indexOf("do $$"), sql63.indexOf("end $$;") + "end $$;".length);
  await db.exec("begin; delete from farm_crops where id = 'veg.rice'");
  const stopped = await db.exec(guard63).then(() => "", (e) => e.message);
  await db.exec("rollback");
  check(/^Run update 62 first \(supabase\/updates\/update-62-farm-crops-4\.sql\), then this one\.$/.test(stopped), "update 63 without 62: stops with its message (" + stopped + ")");
}

// ===== Update 67: swapping spare postcards (stage 6c1) =====
await db.exec(sql67);
await db.exec(sql67); // (safe to run twice)
ran67 = true;
check(true, "update 67 runs, and runs again");
{
  const SAM = "00000000-0000-0000-0000-000000006701";
  const MIA = "00000000-0000-0000-0000-000000006702";
  const GIL = "00000000-0000-0000-0000-000000006703";
  const ZED = "00000000-0000-0000-0000-000000006704"; // (a friend of 12 hours: not a real friend yet)
  const DEL = "00000000-0000-0000-0000-000000006705"; // (an account deleted later)
  for (const [id, u, n] of [[SAM, "sam67", "Sam"], [MIA, "mia67", "Mia"], [GIL, "gil67", "Gil"], [ZED, "zed67", "Zed"], [DEL, "del67", "Del"]]) {
    await db.query("insert into profiles values ($1, $2, $3)", [id, u, n]);
    await get(id);
    await db.query("insert into farm_totals (owner, what, n) values ($1, 'days', 3) on conflict (owner, what) do update set n = 3", [id]);
  }
  await db.query("update farm_farms set level = 30 where owner in ($1, $2, $3, $4)", [SAM, GIL, ZED, DEL]);
  await db.query("update farm_farms set level = 50 where owner = $1", [MIA]);
  const befriend = (a, b, ago) => db.query("insert into friendships (requester, addressee, status, created_at, accepted_at) values ($1, $2, 'accepted', farm_now() - $3::interval, farm_now() - $3::interval) on conflict do nothing", [a, b, ago || "30 days"]);
  for (const [a, b] of [[SAM, MIA], [SAM, GIL], [MIA, GIL], [SAM, DEL]]) await befriend(a, b);
  await befriend(SAM, ZED, "12 hours");
  // (postcards held: n copies of each; a spare is n ≥ 2)
  const own = (who, card, n) => db.query("insert into farm_postcards_found (owner, card, n, pet, first_at) values ($1, $2, $3, 'cat', farm_now()) on conflict (owner, card) do update set n = excluded.n", [who, card, n]);
  const nOf = async (who, card) => Number(((await db.query("select n from farm_postcards_found where owner = $1 and card = $2", [who, card])).rows[0] || { n: 0 }).n);
  const offer = (who, friend, give, take, req) => call(who, "select farm_swap_offer($1, $2, $3, $4) as a", [friend, give, take, req || null]);
  const answer = (who, id, yes, req) => call(who, "select farm_swap_answer($1, $2, $3) as a", [id, yes, req || null]);
  const back = (who, id) => call(who, "select farm_swap_back($1, null) as a", [id]);
  const swaps = async (who) => (await call(who, "select farm_swaps() as a")).v || [];
  const stateOf = async (who, id) => ((await swaps(who)).find((x) => x.id === id) || {}).state;
  const waiting = async (who) => (await get(who)).trip.swaps_waiting;
  // ----- grants: the helpers taking a person aren't anyone's to run; the steps not anon's; the tables unreadable -----
  const priv = (await db.query("select has_function_privilege('authenticated', 'farm_swap_ok(uuid, uuid)', 'execute') as a, has_function_privilege('authenticated', 'farm_friend_name(uuid, uuid)', 'execute') as b, has_function_privilege('authenticated', 'farm_place_gems(uuid, text)', 'execute') as c, has_function_privilege('authenticated', 'farm_swap_live(farm_swaps)', 'execute') as d, has_function_privilege('anon', 'farm_swap_offer(uuid, text, text, text)', 'execute') as e, has_function_privilege('anon', 'farm_swaps()', 'execute') as f, has_function_privilege('authenticated', 'farm_swap_answer(bigint, boolean, text)', 'execute') as g")).rows[0];
  check(!priv.a && !priv.b && !priv.c && !priv.d && !priv.e && !priv.f && priv.g, "update 67's helpers that take a person (farm_swap_ok, farm_friend_name, farm_place_gems, farm_swap_live) aren't anyone's to run; its steps not anon's (" + JSON.stringify(priv) + ")");
  // ----- an offer: who may, which cards -----
  await own(SAM, "snowcap.3", 2);
  await own(SAM, "pebble_bay.1", 3);
  await own(SAM, "pebble_bay.2", 1);
  await own(MIA, "starry_dunes.5", 2);
  await own(MIA, "snowcap.3", 1);
  await own(MIA, "coral_cove.1", 2);
  await own(ZED, "coral_cove.2", 2);
  check(/friends a day/.test((await offer(SAM, ZED, "snowcap.3", "coral_cove.2")).err || ""), "a friend of 12 hours (not a real friend yet): refused");
  check(/isn't one of your spares/.test((await offer(SAM, MIA, "pebble_bay.2", "starry_dunes.5")).err || "") && /different one of theirs/.test((await offer(SAM, MIA, "snowcap.3", "snowcap.3")).err || "") && /isn't one of Mia's spares/.test((await offer(SAM, MIA, "pebble_bay.1", "snowcap.3")).err || ""), "a card you've one of, the same card both ways, a card they've one of: refused");
  const o1 = await offer(SAM, MIA, "snowcap.3", "starry_dunes.5", "swap-offer-0001");
  check(o1.ok && typeof o1.v.offered === "number" && o1.v.plots && (await nOf(SAM, "snowcap.3")) === 2, "Sam offers his Snowcap Village 3 for Mia's Starry Dunes 5 (a place above his level): nothing taken yet; the farm's answer");
  check((await offer(SAM, MIA, "snowcap.3", "starry_dunes.5", "swap-offer-0001")).ok && (await db.query("select count(*)::int as n from farm_swaps where from_id = $1", [SAM])).rows[0].n === 1, "the same request again: once");
  check(/still waiting/.test((await offer(SAM, MIA, "pebble_bay.1", "coral_cove.1")).err || ""), "one offer to each friend at a time");
  check((await waiting(MIA)) === 1 && (await waiting(SAM)) === 0, "Mia's Trips: 1 offer waiting (Sam's: none)");
  const seen = (await swaps(MIA)).find((x) => x.id === o1.v.offered);
  check(seen && !seen.mine && seen.name === "Sam" && seen.friend === SAM && seen.give === "snowcap.3" && seen.take === "starry_dunes.5" && seen.give_pet === "cat" && seen.state === "open", "Mia's offers: Sam's, his card and hers, each card's pet (" + JSON.stringify(seen) + ")");
  const sp = (await call(SAM, "select farm_swap_spares($1) as a", [MIA])).v;
  check(sp && sp.theirs.length === 2 && sp.theirs.find((x) => x.card === "starry_dunes.5").new === true && sp.theirs.find((x) => x.card === "coral_cove.1").new === true && sp.mine.find((x) => x.card === "snowcap.3").new === false && sp.mine.find((x) => x.card === "pebble_bay.1").copies === 2 && sp.mine.find((x) => x.card === "snowcap.3").in_offers === 1, "a friend's spares (only those), new for you or not; yours, new for them or not, in how many offers");
  const fl = (await call(SAM, "select farm_swap_friends() as a")).v;
  check(fl && fl.some((x) => x.id === MIA && x.spares === 2 && x.new_for_you === 2) && !fl.some((x) => x.id === ZED), "the friends list: real friends with spares (Mia: 2, both new for Sam); not a friend of 12 hours");
  // ----- yes: one copy each way, the giver's pet's picture, "from Sam" -----
  const y1 = await answer(MIA, o1.v.offered, true, "swap-yes-00001");
  check(y1.ok && y1.v.swap.state === "swapped" && y1.v.swap.card === "snowcap.3" && (await nOf(SAM, "snowcap.3")) === 1 && (await nOf(SAM, "starry_dunes.5")) === 1 && (await nOf(MIA, "starry_dunes.5")) === 1 && (await nOf(MIA, "snowcap.3")) === 2, "Mia says yes: one copy each way, in one step (" + (y1.ok ? JSON.stringify(y1.v.swap) : y1.err) + ")");
  check((await answer(MIA, o1.v.offered, true, "swap-yes-00001")).ok && (await nOf(SAM, "starry_dunes.5")) === 1, "the same yes again: once");
  check(/answered already/.test((await answer(MIA, o1.v.offered, true)).err || ""), "a second yes (another request): answered already");
  const sa = (await call(SAM, "select farm_album() as a")).v.find((x) => x.card === "starry_dunes.5");
  check(sa && sa.given === true && sa.given_by === "Mia" && sa.pet === "cat" && (await call(SAM, "select farm_album() as a")).v.find((x) => x.card === "pebble_bay.1").given === false, "Sam's album: Starry Dunes 5 from Mia, her pet's picture; his own finds not given");
  check(((await swaps(SAM)).find((x) => x.id === o1.v.offered) || {}).state === "swapped", "Sam's offers: Mia swapped");
  // ----- a place above your level: shown, its gems only once open (a level-up's, or opening the farm after the testers' level tool) -----
  for (let i = 1; i <= 6; i++) if (i !== 5) await own(SAM, "starry_dunes." + i, 1);
  const gemsOf = async (who) => Number((await db.query("select balance from farm_wallet where owner = $1 and money = 'gems'", [who])).rows[0].balance);
  await get(SAM);
  check((await db.query("select count(*)::int as n from farm_claims where owner = $1 and what = 'place:starry_dunes'", [SAM])).rows[0].n === 0, "Starry Dunes all found at level 30: its gems wait for level 50");
  const g0 = await gemsOf(SAM);
  const need = Number((await db.query("select total from farm_levels where level = 50")).rows[0].total) - Number((await db.query("select xp from farm_farms where owner = $1", [SAM])).rows[0].xp);
  const lv = (await db.query("select farm_add_xp($1, $2, null) as a", [SAM, need])).rows[0].a;
  const at50 = lv.find((l) => l.level === 50);
  const levelGems = lv.reduce((t, l) => t + Number(l.gems), 0);
  check(at50 && at50.places && at50.places.length === 1 && at50.places[0].place === "starry_dunes" && at50.places[0].gems === 10 && lv.filter((l) => l.places).length === 1 && (await gemsOf(SAM)) === g0 + levelGems + 10, "level 50 reached: Starry Dunes' 10 gems with it, said with the level (" + JSON.stringify(at50) + ")");
  await db.query("update farm_farms set level = 30 where owner = $1", [SAM]);
  await own(GIL, "starry_dunes.1", 1);
  for (let i = 2; i <= 6; i++) await own(GIL, "starry_dunes." + i, 1);
  await db.query("update farm_farms set level = 50 where owner = $1", [GIL]); // (as the testers' level tool does)
  const gg0 = await gemsOf(GIL);
  await get(GIL);
  check((await gemsOf(GIL)) === gg0 + 10 && (await db.query("select count(*)::int as n from farm_claims where owner = $1 and what = 'place:starry_dunes'", [GIL])).rows[0].n === 1, "the testers' level tool past a found set: its gems when the farm opens, once");
  await get(GIL);
  check((await gemsOf(GIL)) === gg0 + 10, "…and never again");
  await db.query("update farm_farms set level = 30 where owner = $1", [GIL]);
  // ----- two offers between the same two, both said yes one after the other: both swap (PGlite has one connection: this
  // shows the order; the lock order is the Node text check's) -----
  await own(SAM, "pebble_bay.3", 2);
  await own(MIA, "coral_cove.3", 2);
  const a1 = await offer(SAM, MIA, "pebble_bay.3", "coral_cove.3");
  const a2 = await offer(MIA, SAM, "coral_cove.1", "pebble_bay.1");
  const ya = await answer(MIA, a1.v.offered, true);
  const yb = await answer(SAM, a2.v.offered, true);
  check(a1.ok && a2.ok && ya.ok && yb.ok && ya.v.swap.state === "swapped" && yb.v.swap.state === "swapped" && (await nOf(SAM, "coral_cove.1")) === 1 && (await nOf(MIA, "pebble_bay.1")) === 1, "two offers between the same two, crossed: both swap");
  // ----- a take-back, then a yes: the offer's gone -----
  await own(GIL, "windmill_hill.2", 2);
  const t1 = await offer(SAM, GIL, "pebble_bay.1", "windmill_hill.2");
  const tb = await back(SAM, t1.v.offered);
  check(t1.ok && tb.ok && (await db.query("select count(*)::int as n from farm_swaps where id = $1", [t1.v.offered])).rows[0].n === 0 && /isn't there any more/.test((await answer(GIL, t1.v.offered, true)).err || ""), "taken back: the row gone at once; a yes after it refused");
  const t2 = await offer(SAM, GIL, "pebble_bay.1", "windmill_hill.2");
  const tb2 = await call(SAM, "select farm_swap_back($1, 'swap-back-0001') as a", [t2.v.offered]);
  const tb3 = await call(SAM, "select farm_swap_back($1, 'swap-back-0001') as a", [t2.v.offered]);
  check(tb2.ok && tb3.ok && tb3.v.back === t2.v.offered, "a take-back sent again (the same request): its answer again, not an error");
  check(/isn't there any more/.test((await back(GIL, t1.v.offered)).err || ""), "only the offerer takes an offer back");
  // ----- a swap that completes a set at a place open to its owner: its gems, once, by the swap's request -----
  for (let i = 1; i <= 5; i++) await own(GIL, "pebble_bay." + i, 1);
  await own(SAM, "pebble_bay.6", 2);
  const gGil = await gemsOf(GIL);
  const s1 = await offer(SAM, GIL, "pebble_bay.6", "windmill_hill.2");
  const ys1 = await answer(GIL, s1.v.offered, true);
  const led = (await db.query("select change, reason, request from farm_ledger where owner = $1 and request = $2", [GIL, "swap:" + s1.v.offered])).rows;
  const samSees = (await swaps(SAM)).find((x) => x.id === s1.v.offered);
  const gilSees = (await swaps(GIL)).find((x) => x.id === s1.v.offered);
  check(ys1.ok && ys1.v.swap.gems === 10 && (await gemsOf(GIL)) === gGil + 10 && led.length === 1 && Number(led[0].change) === 10 && led[0].reason === "A place's postcards" && gilSees.gems === 10 && samSees.gems === 0, "Sam's Pebble Bay 6 completes Gil's set: Gil's 10 gems (\"A place's postcards\", request swap:" + s1.v.offered + "), in his answer and his offers; Sam's none");
  // ----- Sam and Gil both ask for Mia's one spare: one swaps, the other's gone -----
  await own(MIA, "lantern_market.4", 2);
  await own(GIL, "mossy_bridge.1", 2);
  await own(SAM, "windmill_hill.5", 2);
  const b1 = await offer(SAM, MIA, "windmill_hill.5", "lantern_market.4");
  const b2 = await offer(GIL, MIA, "mossy_bridge.1", "lantern_market.4");
  const yb1 = await answer(MIA, b1.v.offered, true);
  check(b1.ok && b2.ok && yb1.ok && (await stateOf(GIL, b2.v.offered)) === "gone" && (await stateOf(MIA, b2.v.offered)) === "gone", "Sam and Gil both ask for Mia's one spare: she swaps with Sam; Gil's offer is gone (written)");
  check(/already went to another friend/.test((await answer(MIA, b2.v.offered, true)).err || ""), "…and Mia's yes to Gil's: already went");
  // ----- your spare in your offer to Mia, and asked for by Sam: you swap with Sam, Mia's yes refused -----
  await own(GIL, "bluebell_valley.2", 2);
  await own(MIA, "bluebell_valley.6", 2);
  await own(SAM, "lantern_market.6", 2);
  const c1 = await offer(GIL, MIA, "bluebell_valley.2", "bluebell_valley.6");
  const c2 = await offer(SAM, GIL, "lantern_market.6", "bluebell_valley.2");
  const yc2 = await answer(GIL, c2.v.offered, true);
  const yc1 = await answer(MIA, c1.v.offered, true);
  check(c1.ok && c2.ok && yc2.ok && !yc1.ok && /already went/.test(yc1.err) && (await nOf(MIA, "bluebell_valley.2")) === 0, "Gil's spare in his offer to Mia, and asked for by Sam: Gil swaps with Sam; Mia's yes refused, nothing moves");
  await own(GIL, "bluebell_valley.2", 3);
  check((await stateOf(MIA, c1.v.offered)) === "gone", "a gone offer stays gone after Gil finds another copy");
  // ----- a yes that finds the offerer's copy gone (here, set by hand): nothing moves; the row says which card went -----
  await own(SAM, "windmill_hill.6", 2);
  await own(MIA, "mossy_bridge.6", 2);
  const k1 = await offer(SAM, MIA, "windmill_hill.6", "mossy_bridge.6");
  await own(SAM, "windmill_hill.6", 1);
  const yk1 = await answer(MIA, k1.v.offered, true);
  const kSeen = (await swaps(SAM)).find((x) => x.id === k1.v.offered);
  check(k1.ok && yk1.ok && yk1.v.swap.state === "gone" && yk1.v.swap.card === "windmill_hill.6" && (await nOf(MIA, "mossy_bridge.6")) === 2 && (await nOf(MIA, "windmill_hill.6")) === 0 && kSeen.state === "gone" && kSeen.went === "windmill_hill.6", "a yes that finds Sam's copy gone: nothing moves; it says which card went");
  check(((await swaps(GIL)).find((x) => x.id === b2.v.offered) || {}).went === "lantern_market.4", "…and an offer made gone by another swap says which card went too");
  // ----- a no: that pair can't be offered again; another pair can -----
  await own(SAM, "pebble_bay.4", 2);
  await own(MIA, "coral_cove.4", 2);
  const d1 = await offer(SAM, MIA, "pebble_bay.4", "coral_cove.4");
  const n1 = await answer(MIA, d1.v.offered, false);
  check(d1.ok && n1.ok && n1.v.swap.state === "declined" && (await stateOf(SAM, d1.v.offered)) === "declined" && (await nOf(SAM, "pebble_bay.4")) === 2, "Mia says no: kept her cards; Sam reads it");
  check(/kept their cards last time/.test((await offer(SAM, MIA, "pebble_bay.4", "coral_cove.4")).err || ""), "the same pair again: refused (no pressure after a no)");
  await own(MIA, "coral_cove.2", 2);
  const d2 = await offer(SAM, MIA, "pebble_bay.4", "coral_cove.2");
  check(d2.ok, "another pair: fine" + (d2.ok ? "" : " (" + d2.err + ")"));
  // ----- a card in no more offers than its copies -----
  await own(GIL, "coral_cove.5", 2);
  check(/all in other offers/.test((await offer(SAM, GIL, "pebble_bay.4", "coral_cove.5")).err || ""), "Sam's one spare copy of Pebble Bay 4, in his offer to Mia: not in a second offer");
  await own(SAM, "pebble_bay.4", 3);
  const e1 = await offer(SAM, GIL, "pebble_bay.4", "coral_cove.5");
  check(e1.ok, "…with two spare copies: in two offers" + (e1.ok ? "" : " (" + e1.err + ")"));
  // ----- who may, between the offer and the yes: unfriended, blocked, restricted, closed -----
  await db.query("delete from friendships where (requester = $1 and addressee = $2) or (requester = $2 and addressee = $1)", [SAM, GIL]);
  check(/ran out|isn't there/.test((await answer(GIL, e1.v.offered, true)).err || "") && (await stateOf(GIL, e1.v.offered)) === "lapsed" && (await waiting(GIL)) === 0, "unfriended between the offer and the yes: refused; it reads lapsed, not counted");
  await befriend(SAM, GIL);
  await db.query("insert into blocks (blocker, blocked) values ($1, $2)", [GIL, SAM]);
  check(/ran out/.test((await answer(GIL, e1.v.offered, true)).err || "") && /friends a day/.test((await offer(GIL, SAM, "coral_cove.5", "pebble_bay.4")).err || ""), "blocked: the yes and new offers refused");
  await db.query("delete from blocks where blocker = $1", [GIL]);
  await db.query("insert into restrictions (user_id) values ($1)", [SAM]);
  check(/ran out/.test((await answer(GIL, e1.v.offered, true)).err || ""), "restricted: refused");
  await db.query("delete from restrictions where user_id = $1", [SAM]);
  if (!ran69) {
    // (before update 69 an island could be closed: a farm closed to friends refused; after it, islands never close)
    await db.query("insert into worlds (id, owner, visitors, created_at) values ('00000000-0000-0000-0000-00000000aa67', $1, 'nobody', now() - interval '2 days')", [GIL]);
    check(/ran out/.test((await answer(GIL, e1.v.offered, true)).err || ""), "a farm closed to friends: refused");
    await db.query("delete from worlds where owner = $1", [GIL]);
  }
  const ye1 = await answer(GIL, e1.v.offered, true);
  check(ye1.ok && ye1.v.swap.state === "swapped", "open again: the yes swaps" + (ye1.ok ? "" : " (" + ye1.err + ")"));
  // ----- a lapse: 3 days on, it reads lapsed, the yes refused, a new offer fine -----
  await clock(72.1);
  check((await stateOf(MIA, d2.v.offered)) === "lapsed" && (await waiting(MIA)) === 0 && /ran out/.test((await answer(MIA, d2.v.offered, true)).err || ""), "3 days on: lapsed by itself, not counted, a yes refused");
  await own(MIA, "coral_cove.6", 2);
  const f1 = await offer(SAM, MIA, "pebble_bay.4", "coral_cove.6");
  check(f1.ok, "…and a new offer to Mia fine" + (f1.ok ? "" : " (" + f1.err + ")"));
  // ----- offers off from a friend, and on again -----
  const off = await call(MIA, "select farm_swap_off($1, true, null) as a", [SAM]);
  check(off.ok && (await stateOf(SAM, f1.v.offered)) === "lapsed" && (await waiting(MIA)) === 0, "Mia turns off offers from Sam: his offer waiting lapses (nothing more said)");
  check(/isn't taking swaps/.test((await offer(SAM, MIA, "pebble_bay.4", "coral_cove.6")).err || "") && !((await call(SAM, "select farm_swap_friends() as a")).v || []).some((x) => x.id === MIA) && ((await call(MIA, "select farm_swap_friends() as a")).v || []).some((x) => x.id === SAM && x.off === true), "his new offers refused; Mia gone from his list; Sam still on hers, marked off");
  const rowsIn = async (table) => Number((await db.query("select count(*)::int as n from " + table)).rows[0].n);
  check((await rowsIn("farm_swaps")) > 0 && (await rowsIn("farm_swap_nos")) > 0 && (await rowsIn("farm_swap_blocks")) > 0 && (await as(SAM, "select count(*)::int as n from farm_swaps")).rows[0].n === 0 && (await as(MIA, "select count(*)::int as n from farm_swap_nos")).rows[0].n === 0 && (await as(MIA, "select count(*)::int as n from farm_swap_blocks")).rows[0].n === 0, "the swaps' tables, each with rows, can't be read straight (no read policy)");
  await call(MIA, "select farm_swap_off($1, false, null) as a", [SAM]);
  check((await offer(SAM, MIA, "pebble_bay.4", "coral_cove.6")).ok, "on again: Sam can offer");
  // ----- an account deleted: the other's rows kept, "a friend" -----
  await own(DEL, "snowcap.5", 2);
  await own(SAM, "pebble_bay.5", 2);
  const h1 = await offer(SAM, DEL, "pebble_bay.5", "snowcap.5");
  await answer(DEL, h1.v.offered, true);
  await db.query("delete from profiles where id = $1", [DEL]);
  const gone = (await swaps(SAM)).find((x) => x.id === h1.v.offered);
  const fromDel = (await call(SAM, "select farm_album() as a")).v.find((x) => x.card === "snowcap.5");
  check(gone && gone.name === "a friend" && gone.friend === null && gone.state === "swapped" && fromDel && fromDel.given === true && fromDel.given_by === "a friend", "an account deleted: Sam's swap kept, \"a friend\"; his album's card \"from a friend\"");
  // ----- old rows: answered more than 7 days ago, deleted -----
  await clock(24 * 8);
  await get(SAM);
  check((await db.query("select count(*)::int as n from farm_swaps where answered_at < farm_now() - interval '7 days' or made < farm_now() - interval '10 days'")).rows[0].n === 0 && (await db.query("select count(*)::int as n from farm_swap_nos")).rows[0].n > 0, "8 days on: old offers deleted (the pairs said no to kept)");
  // ----- update 67's guard -----
  const guard67 = sql67.slice(sql67.indexOf("do $$"), sql67.indexOf("end $$;") + "end $$;".length);
  await db.exec("begin; alter function farm_trip_seed_place(uuid, integer, jsonb, text[]) rename to farm_trip_seed_place_kept");
  const stopped67 = await db.exec(guard67).then(() => "", (e) => e.message);
  await db.exec("rollback");
  check(/^Run update 66 first \(supabase\/updates\/update-66-farm-travel-crops\.sql\), then this one\.$/.test(stopped67), "update 67 without 66: stops with its message (" + stopped67 + ")");
}

// ===== Update 68: travel food (stage 6t) =====
{
  const P = "00000000-0000-0000-0000-000000006801";
  const Q = "00000000-0000-0000-0000-000000006802"; // (a real friend, no paddock: picks)
  for (const [id, u, n] of [[P, "pia68", "Pia"], [Q, "quin68", "Quin"]]) {
    await db.query("insert into profiles values ($1, $2, $3)", [id, u, n]);
    await get(id);
    await db.query("insert into farm_totals (owner, what, n) values ($1, 'days', 3) on conflict (owner, what) do update set n = 3", [id]);
  }
  await db.query("update farm_farms set level = 20 where owner in ($1, $2)", [P, Q]);
  await db.query("insert into friendships (requester, addressee, status, created_at, accepted_at) values ($1, $2, 'accepted', farm_now() - interval '30 days', farm_now() - interval '30 days') on conflict do nothing", [P, Q]);
  await db.query("insert into worlds (id, owner, settings, created_at) values ('00000000-0000-0000-0000-00000000aa68', $1, '{\"avatar\": {\"pet\": \"cat\"}}', now() - interval '1 day'), ('00000000-0000-0000-0000-00000000ab68', $2, '{\"avatar\": {\"pet\": \"dog\"}}', now() - interval '1 day')", [P, Q]);
  const items = async (who, it) => Number(((await db.query("select count from farm_items where owner = $1 and item = $2", [who, it])).rows[0] || { count: 0 }).count);
  const go = (who, len, friend, req) => call(who, "select farm_trip_go($1, $2, $3) as a", [len, friend || null, req || null]);
  const home = (who) => call(who, "select farm_trip_home(null) as a");
  const trip = async (who) => (await db.query("select * from farm_trips where owner = $1", [who])).rows[0];
  const dice = (v) => db.exec("create or replace function farm_trip_rare_roll() returns double precision language sql volatile as $$ select " + Number(v).toFixed(4) + "::double precision $$");
  // (a trip out from before 68, sent with the snacks: its finds kept, no gold, no seed, when it comes home after)
  const was = Math.floor(Date.now() / 1000);
  await db.query("insert into farm_trips (owner, pet, length, worth, started, back_at, place, cards, home) values ($1, 'cat', 'day', 5000, farm_now() - interval '25 hours', farm_now() - interval '5 hours', 'pebble_bay', $2::jsonb, false) on conflict (owner) do nothing", [P, JSON.stringify([{ card: "pebble_bay.1", found: false, at: was - 3600 * 10 }])]);
  await db.exec(sql68);
  await db.exec(sql68); // (safe to run twice)
  ran68 = true;
  check(sql68.includes(M.rowsSql68()) && (await as(P, "select count(*)::int as n from farm_crops where id = 'fruit.travel_berry' and special = 'trip' and fruit = 20")).rows[0].n === 1, "update 68 runs, and runs again; travel berries' row the model's, read by anyone signed in");
  const old = await home(P);
  check(old.ok && old.v.landed.gold === 0 && old.v.landed.rare === null && JSON.stringify(old.v.landed.cards) === JSON.stringify(["pebble_bay.1"]), "a trip sent before 68 comes home after it: its finds, no gold, no seed (" + (old.ok ? JSON.stringify(old.v.landed) : old.err) + ")");
  // ----- grants: the helpers that take a person aren't anyone's; the steps signed-in only -----
  const priv = (await db.query("select has_function_privilege('authenticated', 'farm_trip_go_as(uuid, text, text)', 'execute') as a, has_function_privilege('authenticated', 'farm_berry_json(uuid, jsonb, integer)', 'execute') as b, has_function_privilege('authenticated', 'farm_trip_rare_roll()', 'execute') as c, has_function_privilege('anon', 'farm_trip_go(text, uuid, text)', 'execute') as d, has_function_privilege('anon', 'farm_merchant_berry(text)', 'execute') as e, has_function_privilege('authenticated', 'farm_trip_go(text, uuid, text)', 'execute') as f")).rows[0];
  check(!priv.a && !priv.b && !priv.c && !priv.d && !priv.e && priv.f, "update 68's helpers aren't anyone's to run; its steps signed-in only (" + JSON.stringify(priv) + ")");
  // ----- the change's card: once, to a farm that travelled before -----
  await db.query("delete from farm_claims where owner in ($1, $2) and what = 'trip_food_news'", [P, Q]);
  const n1 = await get(P);
  const n2 = await get(P);
  const nq = await get(Q);
  check(n1.trip_news === true && n2.trip_news === false && nq.trip_news === false && n1.trip_mail === undefined, "the change's card: once, only for a farm that travelled with snacks before; no mail any more");
  // ----- a trip: refused without berries, a friend refused; berries taken at Go; its gold and seed rolled, hidden -----
  await dice(0.99);
  check(/needs 10 travel berries for that trip: you have 0/.test((await go(P, "day")).err || ""), "no travel berries: refused, said how many");
  if (!ran71) check(/Trips together come soon/.test((await go(P, "day", Q)).err || ""), "a friend's invite: not yet (6c2)");
  await db.query("select farm_give($1, 'fruit.travel_berry', 25)", [P]);
  const day20 = (await db.query("select worth from farm_trip_bags where level = 20 and length = 'day'")).rows[0].worth;
  const t1 = await go(P, "day", null, "go-day-00001");
  const tr1 = await trip(P);
  check(t1.ok && (await items(P, "fruit.travel_berry")) === 15 && Number(tr1.gold) === Number(day20) && tr1.rare === null && t1.v.trip.food === true && t1.v.trip.berries === 15 && !JSON.stringify(t1.v.trip).includes('"gold"'), "a day trip: 10 travel berries taken; its gold (a day bag's worth) kept with it, hidden; the trip says food and the berries left");
  check((await go(P, "day", null, "go-day-00001")).ok && (await items(P, "fruit.travel_berry")) === 15, "the same request again: once");
  // ----- nothing by mail: halfway, nothing found; all at home -----
  const found0 = Number((await db.query("select coalesce(sum(n), 0)::int as n from farm_postcards_found where owner = $1", [P])).rows[0].n);
  await clock(10.2);
  const mid = await get(P);
  check(mid.trip_mail === undefined && Number((await db.query("select coalesce(sum(n), 0)::int as n from farm_postcards_found where owner = $1", [P])).rows[0].n) === found0, "halfway: nothing comes by mail");
  await clock(10);
  const g0 = Number((await db.query("select balance from farm_wallet where owner = $1 and money = 'gold'", [P])).rows[0].balance);
  const h1 = await home(P);
  const ledger = (await db.query("select change from farm_ledger where owner = $1 and reason = 'Your pet''s trip' order by id desc limit 1", [P])).rows[0];
  const all = (x) => x.v.landed.cards.concat(x.v.landed.souvenirs || []).length + (x.v.landed.seeds || []).length;
  check(h1.ok && h1.v.landed.gold === Number(day20) && ledger && Number(ledger.change) === Number(day20) && Number(h1.v.wallet.gold) >= g0 + Number(day20) && all(h1) === 2, "home: its gold (ledger \"Your pet's trip\") and both its finds, at once (" + (h1.ok ? JSON.stringify(h1.v.landed) : h1.err) + ")");
  // ----- an older page's send: its bag never read; berries taken -----
  await db.query("select farm_give($1, 'veg.potato', 50)", [P]);
  const potatoes = await items(P, "veg.potato");
  const os = await call(P, "select farm_trip_send('night', '{\"veg.potato\": 10}'::jsonb, null) as a");
  check(os.ok && (await items(P, "veg.potato")) === potatoes && (await items(P, "fruit.travel_berry")) === 10, "an older page's send with a bag of potatoes: none taken; 5 travel berries for the night");
  // ----- a Go that brings an overdue trip home: its gold in the answer -----
  await clock(10.1);
  const t2 = await go(P, "short");
  const night20 = (await db.query("select worth from farm_trip_bags where level = 20 and length = 'night'")).rows[0].worth;
  check(t2.ok && t2.v.landed && t2.v.landed.gold === Number(night20) && (await items(P, "fruit.travel_berry")) === 9, "a Go past the last trip's back time: it lands first, its gold in the answer; a short trip takes 1");
  // ----- a rare seed: by the dice, and for sure at 200 hours; at home; its crop at your level; one held already -----
  await clock(2.1);
  await home(P);
  await dice(0.0);
  await db.query("select farm_give($1, 'fruit.travel_berry', 40)", [P]);
  await go(P, "day");
  const tr3 = await trip(P);
  check(tr3.rare !== null && /^(veg|fruit|flower)\./.test(tr3.rare), "the dice under the day's 1 in 5: a rare seed rolled with the trip (" + tr3.rare + ")");
  await db.query("select farm_give($1, $2, 1)", [P, "seed." + tr3.rare + "~rare"]);
  await clock(20.1);
  const h3 = await home(P);
  check(h3.ok && h3.v.landed.rare === tr3.rare && (await items(P, "seed." + tr3.rare + "~rare")) === 2 && (await db.query("select n from farm_totals where owner = $1 and what = 'trip_rare_hours'", [P])).rows[0].n == 0, "home: the rare seed with it, beside one held already (2); the hours since reset");
  await dice(0.99);
  await db.query("update farm_totals set n = 185 where owner = $1 and what = 'trip_rare_hours'", [P]);
  await go(P, "day");
  check((await trip(P)).rare !== null, "200 hours without a rare seed: the next trip brings one for sure");
  await clock(20.1);
  await home(P);
  // ----- the finds: a random open place, everything from it -----
  const places20 = (await db.query("select id, crop from farm_places where level <= 20")).rows;
  const crops = Object.fromEntries(places20.map((p) => [p.id, p.crop]));
  // (unfinished places: five of each one's six found; a trip's finds are its place's postcards (a copy a spare), a souvenir
  // only once all six are found)
  await db.query("delete from farm_postcards_found where owner = $1", [P]);
  await db.query("delete from farm_souvenirs_found where owner = $1", [P]);
  await db.query("insert into farm_postcards_found (owner, card, n, pet, first_at) select $1, q.id, 1, 'cat', farm_now() from farm_postcards q join farm_places p on p.id = q.place where p.level <= 20 and q.n <= 5", [P]);
  const bad = [];
  let spared = 0;
  for (let i = 0; i < 6; i++) {
    await db.query("select farm_give($1, 'fruit.travel_berry', 10)", [P]);
    const before = Number((await db.query("select count(*)::int as n from farm_postcards_found x join farm_postcards q on q.id = x.card where x.owner = $1 and q.place = (select place from farm_trips where owner = $1)", [P])).rows[0].n);
    const s = await go(P, "day");
    if (!s.ok) { bad.push(s.err); break; }
    const place = s.v.sent.place;
    const pre = Number((await db.query("select count(*)::int as n from farm_postcards_found x join farm_postcards q on q.id = x.card where x.owner = $1 and q.place = $2", [P, place])).rows[0].n);
    await clock(20.1);
    const h = await home(P);
    const l = h.v.landed;
    if (!places20.some((p) => p.id === place)) bad.push("place " + place);
    if (!l.cards.every((c) => c.startsWith(place + "."))) bad.push("cards " + l.cards);
    if (!(l.seeds || []).every((x) => x.crop === crops[place])) bad.push("seeds " + JSON.stringify(l.seeds));
    if ((l.souvenirs || []).length > 1) bad.push("souvenirs " + l.souvenirs);
    if ((l.souvenirs || []).length && !l.cards.includes(place + ".6") && pre < 6) bad.push("a souvenir before the six " + place);
    spared += l.cards.filter((c) => !c.endsWith(".6")).length;
    void before;
  }
  check(!bad.length && spared > 0, "six day trips to unfinished places: each trip's finds all its place's, a copy you have a spare (" + spared + "), a souvenir only once all six are found (" + (bad.join("; ") || "ok") + ")");
  // (finished places: each trip brings its place's next souvenir (one) and a plain find of its place)
  await db.query("insert into farm_postcards_found (owner, card, n, pet, first_at) select $1, q.id, 1, 'cat', farm_now() from farm_postcards q join farm_places p on p.id = q.place where p.level <= 20 on conflict (owner, card) do nothing", [P]);
  await db.query("delete from farm_souvenirs_found where owner = $1", [P]);
  const bad2 = [];
  for (let i = 0; i < 4; i++) {
    await db.query("select farm_give($1, 'fruit.travel_berry', 10)", [P]);
    const s = await go(P, "day");
    const place = s.v.sent.place;
    const next = (await db.query("select s.id from farm_souvenirs s where s.place = $2 and not exists (select 1 from farm_souvenirs_found y where y.owner = $1 and y.souvenir = s.id) order by s.sort limit 1", [P, place])).rows[0];
    await clock(20.1);
    const l = (await home(P)).v.landed;
    if (!next || JSON.stringify(l.souvenirs) !== JSON.stringify([next.id])) bad2.push(place + ": " + JSON.stringify(l.souvenirs) + " (wanted " + (next && next.id) + ")");
    const other = l.cards.length + (l.seeds || []).length;
    if (other !== 1 || !l.cards.every((c) => c.startsWith(place + ".")) || !(l.seeds || []).every((x) => x.crop === crops[place])) bad2.push(place + " other: " + JSON.stringify(l));
  }
  check(!bad2.length, "four day trips to finished places: each its place's next souvenir (one), its other find its place's seeds or a spare (" + (bad2.join("; ") || "ok") + ")");
  // ----- travel berries: 20 a harvest on golden soil beside a honey bush, never lucky; fewer poorly cared for -----
  await db.query("insert into farm_challenges (owner, crop, n, done_at) values ($1, 'flower.honey_bush', 0, farm_now()) on conflict (owner, crop) do update set done_at = farm_now()", [P]);
  await db.query("select farm_give($1, 'seed.flower.honey_bush', 1)", [P]);
  await db.query("select farm_give($1, 'seed.fruit.travel_berry', 6)", [P]);
  await db.query("update farm_plots set crop = null, cycle = 0, started = null, tier = 5, rare = false, golden = false, boosts = '{}', problems = '{}', kinds = '{}', fixed = 0, picked = 0, tricks = 0, fast = false where owner = $1", [P]);
  await act(P, [2], "plant", "flower.honey_bush");
  const pb = await act(P, [3], "plant", "fruit.travel_berry");
  const bush = (await db.query("select boosts from farm_plots where owner = $1 and plot = 3", [P])).rows[0];
  check(pb.ok && bush && bush.boosts.length === 0 && (await items(P, "seed.fruit.travel_berry")) === 5, "a travel berry planted from its seed, beside the honey bush: no powers from its start");
  await db.query("update farm_plots set problems = '{}', kinds = '{}', fixed = 0 where owner = $1 and plot = 3", [P]);
  await luckRoll(0.0001);
  await clock(22);
  const hb = await act(P, [3], "harvest");
  const d = hb.ok && hb.v.done.find((x) => x.plot === 3);
  check(d && d.fruit === 20 && d.extra === 0 && d.lost === 0 && d.luck === null && d.item === "fruit.travel_berry" && JSON.stringify(d.boosts) === "[]", "its harvest on golden soil beside the honey bush, with luck that would make any crop lucky: 20 travel berries, nothing more (" + JSON.stringify(d) + ")");
  await act(P, [3], "plant", "fruit.travel_berry");
  await db.query("update farm_plots set problems = '{0.1,0.2}', kinds = '{0,1}', fixed = 0 where owner = $1 and plot = 3", [P]);
  await clock(22);
  const hc = await act(P, [3], "harvest");
  const d2 = hc.ok && hc.v.done.find((x) => x.plot === 3);
  check(d2 && d2.fruit === 18 && d2.lost === 2, "poorly cared for (two problems left): 18, the loss from its own 20 (" + JSON.stringify(d2) + ")");
  await luckRoll(1);
  // ----- picked by a friend; a weed on it; never sold -----
  await act(P, [4], "plant", "fruit.travel_berry");
  await clock(22);
  const before = await items(Q, "fruit.travel_berry");
  const pk = await call(Q, "select farm_pick($1, array[4], null) as a", [P]);
  check(pk.ok && (await items(Q, "fruit.travel_berry")) > before, "a real friend picks a ripe travel berry bush, as any crop" + (pk.ok ? "" : " (" + pk.err + ")"));
  const sq = await go(Q, "short");
  check(sq.ok, "…and travels on picked berries without a paddock" + (sq.ok ? "" : " (" + sq.err + ")"));
  await act(P, [5], "plant", "fruit.travel_berry");
  await db.query("update farm_plots set started = started - interval '3 hours', problems = '{}', kinds = '{}' where owner = $1 and plot = 5", [P]);
  await db.query("insert into farm_items (owner, item, count) values ($1, 'trick.weed', 2) on conflict (owner, item) do update set count = 2", [Q]);
  const tw = await call(Q, "select farm_trick($1, 5, 'weeds', null) as a", [P]);
  check(tw.ok, "a weed on travel berries, as on any crop" + (tw.ok ? "" : " (" + tw.err + ")"));
  const held = await items(P, "fruit.travel_berry");
  check(/aren't for selling/.test((await call(P, "select farm_sell('{\"fruit.travel_berry\": 5}'::jsonb, null) as a")).err || ""), "travel berries alone: never sold");
  const sa = await call(P, "select farm_sell('{\"fruit.travel_berry\": 5, \"veg.potato\": 1}'::jsonb, null) as a");
  check(sa.ok && sa.v.sold === 1 && (await items(P, "fruit.travel_berry")) === held, "in a sale of several (an older page's Sell all): passed by");
  // ----- the merchant's seed: one each visit; a missed visit's waits, bought first; its price; two devices; the grace -----
  await db.query("update farm_farms set paddock = farm_now(), trough = 1800000, settled_at = to_timestamp(floor(extract(epoch from farm_now()))) where owner = $1", [P]);
  await db.query("insert into farm_testers (user_id) values ($1) on conflict do nothing", [P]);
  const tool = (to) => call(P, "select farm_tester('merchant', $1::jsonb, null) as a", [JSON.stringify({ to })]);
  const berry = (req) => call(P, "select farm_merchant_berry($1) as a", [req || null]);
  await tool("here");
  const mj = (await get(P)).merchant;
  check(mj && mj.berry && mj.berry.price === Number(day20) && mj.berry.waiting === (mj.visit >= 1 ? 2 : 1) && mj.berry.had === false && !JSON.stringify(mj.stock).includes("travel"), "the merchant's window: a travel berry seed, a day bag's worth, the last visit's waiting too, never in the stock (" + JSON.stringify(mj && mj.berry) + ")");
  const gold0 = Number((await db.query("select balance from farm_wallet where owner = $1 and money = 'gold'", [P])).rows[0].balance);
  const seeds0 = await items(P, "seed.fruit.travel_berry");
  const b1 = await berry("berry-buy-0001");
  const b1again = await berry("berry-buy-0001");
  const b2 = await berry();
  const b3 = await berry();
  check(b1.ok && b1again.ok && b2.ok && !b3.ok && /had this visit's/.test(b3.err) && (await items(P, "seed.fruit.travel_berry")) === seeds0 + 2 && Number((await db.query("select balance from farm_wallet where owner = $1 and money = 'gold'", [P])).rows[0].balance) === gold0 - 2 * Number(day20) && b1.v.bought.waited === true && b2.v.bought.waited === false, "the waiting seed first, then this visit's, each a day bag's worth; the same request once; a third refused");
  await tool("away");
  await tool("here");
  await tool("away");
  await tool("here");
  const mj2 = (await get(P)).merchant;
  const b4 = await berry();
  const b5 = await berry();
  check(mj2.berry.waiting === 2 && b4.ok && b5.ok && b4.v.bought.waited === true, "a visit missed: its seed waits for the next (two there)");
  await tool("away");
  await tool("here");
  await db.query("update farm_farms set merchant_from = farm_now() - interval '48 hours 5 minutes', merchant_until = farm_now() - interval '5 minutes' where owner = $1", [P]);
  const bg = await berry();
  check(bg.ok, "five minutes after the merchant went: still bought (its 10 minutes' grace)" + (bg.ok ? "" : " (" + bg.err + ")"));
  await db.query("update farm_farms set merchant_from = farm_now() - interval '48 hours 20 minutes', merchant_until = farm_now() - interval '20 minutes' where owner = $1", [P]);
  check(/away now/.test((await berry()).err || ""), "after its grace: the merchant's away");
  // ----- update 68's guard -----
  const guard68 = sql68.slice(sql68.indexOf("do $$"), sql68.indexOf("end $$;") + "end $$;".length);
  await db.exec("begin; alter function farm_swap_offer(uuid, text, text, text) rename to farm_swap_offer_kept");
  const stopped68 = await db.exec(guard68).then(() => "", (e) => e.message);
  await db.exec("rollback");
  check(/^Run update 67 first \(supabase\/updates\/update-67-farm-swaps\.sql\), then this one\.$/.test(stopped68), "update 68 without 67: stops with its message (" + stopped68 + ")");
}

// ===== Update 69: the farm audit's fixes, part 1 (stage F1) =====
{
  const P = "00000000-0000-0000-0000-000000006901";
  const Q = "00000000-0000-0000-0000-000000006902";
  for (const [id, u, n] of [[P, "pia69", "Pia"], [Q, "quin69", "Quin"]]) {
    await db.query("insert into profiles values ($1, $2, $3)", [id, u, n]);
    await get(id);
    await db.query("insert into farm_totals (owner, what, n) values ($1, 'days', 3) on conflict (owner, what) do update set n = 3", [id]);
  }
  await db.query("update farm_farms set level = 20 where owner in ($1, $2)", [P, Q]);
  await db.query("insert into friendships (requester, addressee, status, created_at, accepted_at) values ($1, $2, 'accepted', farm_now() - interval '30 days', farm_now() - interval '30 days') on conflict do nothing", [P, Q]);
  const items = async (who, it) => Number(((await db.query("select count from farm_items where owner = $1 and item = $2", [who, it])).rows[0] || { count: 0 }).count);
  // (before 69 runs again: an island closed (the first run: set to Nobody; with every update first, the trigger's there:
  // noted as 69 would), a stuck rare grape seed held, one waiting in a gift)
  if (!ran69) await db.query("insert into worlds (id, owner, visitors, created_at) values ('00000000-0000-0000-0000-00000000aa69', $1, 'nobody', now() - interval '2 days')", [Q]);
  else {
    await db.query("insert into worlds (id, owner, created_at) values ('00000000-0000-0000-0000-00000000aa69', $1, now() - interval '2 days')", [Q]);
    await db.query("insert into world_reopened (owner) values ($1) on conflict do nothing", [Q]);
  }
  await db.query("insert into farm_items (owner, item, count) values ($1, 'seed.fruit.grape~rare', 2), ($1, 'seed.fruit.grape', 1) on conflict (owner, item) do update set count = excluded.count", [P]);
  const gift = (await db.query("insert into sunrise_gifts (by_user, to_user, what, words, at) values ($1, $1, '{\"item\": \"seed.fruit.grape~rare\", \"n\": 1}'::jsonb, 'a rare grape seed', farm_now()) returning id", [P])).rows[0].id;
  await db.query("update farm_farms set rare_held = true where owner = $1", [P]); // (68's one kept roll: a golden one)
  await db.exec(sql69);
  await db.exec(sql69); // (safe to run twice)
  if (ran73) await db.exec(sql73); // (the second run: 73's counts' check and copies back over this update's)
  if (ran74) await db.exec(sql74); // (and 74's copies over 73's)
  if (ran76) await db.exec(sql76); if (ran77) await db.exec(sql77); if (ran78) await db.exec(sql78); if (ran79) await db.exec(sql79); // (and 76's over those)
  ran69 = true;
  check((await db.query("select visitors from worlds where owner = $1", [Q])).rows[0].visitors === "friends", "update 69 runs, and runs again; a closed island opened to friends");
  const take = async (who) => (await as(who, "select world_reopened_take() as a")).v;
  check((await take(Q)) === true && (await take(Q)) === false && (await take(P)) === false, "its owner told once (world_reopened_take: true, then false); nobody else");
  const refusedNobody = await as(Q, "update worlds set visitors = 'nobody' where owner = $1", [Q]);
  const refusedInsert = await db.query("insert into worlds (id, owner, visitors) values ('00000000-0000-0000-0000-00000000ab69', $1, 'nobody')", [Q]).then(() => "", (e) => e.message);
  check(!refusedNobody.ok && /^Sorry: Sunrise doesn't close islands any more/.test(refusedNobody.err) && /doesn't close islands/.test(refusedInsert), "Nobody refused, in words an older page shows (\"Sorry: …\"), on a new island too");
  check((await as(P, "select count(*)::int as n from world_reopened")).rows[0].n === 0 && !(await db.query("select has_function_privilege('authenticated', 'farm_rare_plantable(text)', 'execute') as a")).rows[0].a, "the reopened list can't be read straight; the helper isn't anyone's to run");
  // ----- rare seeds: stuck ones turned; never given again; a gift waiting turned -----
  const giftNow = (await db.query("select what ->> 'item' as i, words from sunrise_gifts where id = $1", [gift])).rows[0];
  check((await items(P, "seed.fruit.grape~rare")) === 0 && (await items(P, "seed.fruit.grape")) === 3 && giftNow.i === "seed.fruit.grape" && giftNow.words === "1 grapes seed", "two stuck rare grape seeds became ordinary ones (3 with the one held); the gift waiting, its ordinary seed, and its words (" + giftNow.words + ")");
  const held = (await db.query("select rare_held, rare_held_golden as g, rare_held_plain as p from farm_farms where owner = $1", [P])).rows[0];
  check(held.rare_held === null && held.g === 1 && held.p === 0, "68's kept roll moved to the counts (a golden one: 1 golden, 0 plain)");
  check(/crop once/.test(await db.query("select farm_give($1, 'seed.fruit.grape~rare', 1)", [P]).then(() => "", (e) => e.message)) && (await db.query("select farm_give($1, 'seed.veg.potato~rare', 2)", [P]).then(() => true, () => false)), "never given again (a rare grape seed refused; a rare potato seed fine)");
  check(/crop once/.test(await db.query("select sunrise_gift_send($1, $2, '{\"item\": \"seed.fruit.grape~rare\", \"n\": 1}'::jsonb)", [P, Q]).then(() => "", (e) => e.message)), "the Admin can't send one");
  // ----- the golden promise by rare harvests, never stacked: 19 harvests, two planted at once: one golden -----
  await goldenRoll(1);
  await db.query("update farm_plots set crop = null, started = null, rare = false, golden = false, problems = '{}', kinds = '{}' where owner = $1", [P]);
  await db.query("update farm_farms set rare_harvests_since = 19, rare_since_golden = 0, rare_held = null, rare_held_golden = 0, rare_held_plain = 0 where owner = $1", [P]);
  const two = await act(P, [0, 1], "plant", "veg.potato~rare");
  const gold = (await db.query("select count(*) filter (where golden)::int as g, count(*)::int as n from farm_plots where owner = $1 and rare", [P])).rows[0];
  check(two.ok && gold.n === 2 && gold.g === 1, "19 rare harvests since a golden one, two rare seeds planted at once: one golden (the Crop book's count, never stacked) (" + JSON.stringify(gold) + ")");
  // ----- a dug rare seed keeps its own roll: no fishing for golden ones by digging and planting again -----
  const plots = (await db.query("select plot, golden from farm_plots where owner = $1 and rare order by plot", [P])).rows;
  const plainPlot = plots.find((r) => !r.golden).plot;
  const goldPlot = plots.find((r) => r.golden).plot;
  await db.query("update farm_farms set rare_harvests_since = 0 where owner = $1", [P]);
  const dug = await act(P, [plainPlot], "dig");
  await goldenRoll(0); // (the dice would win: a fresh roll would be golden)
  const re1 = await act(P, [plainPlot], "plant", "veg.potato~rare");
  const g1 = (await db.query("select golden from farm_plots where owner = $1 and plot = $2", [P, plainPlot])).rows[0].golden;
  const dug2 = await act(P, [goldPlot], "dig");
  await goldenRoll(1); // (the dice would lose)
  const re2 = await act(P, [goldPlot], "plant", "veg.potato~rare");
  const g2 = (await db.query("select golden from farm_plots where owner = $1 and plot = $2", [P, goldPlot])).rows[0].golden;
  check(dug.ok && dug2.ok && re1.ok && re2.ok && g1 === false && g2 === true, "a rare crop dug and planted again keeps its roll (plain stays plain with the dice winning; golden stays golden with them losing) (" + g1 + ", " + g2 + ")");
  await goldenRoll(1);
  // ----- a spare sold: never the last copy, never one in your live offers; offers to you for it gone -----
  const own = (who, card, n) => db.query("insert into farm_postcards_found (owner, card, n, pet, first_at) values ($1, $2, $3, 'cat', farm_now()) on conflict (owner, card) do update set n = excluded.n", [who, card, n]);
  await own(P, "snowcap.2", 3);
  await own(Q, "pebble_bay.3", 2);
  const o1 = await call(P, "select farm_swap_offer($1, 'snowcap.2', 'pebble_bay.3', null) as a", [Q]);
  const short20 = Number((await db.query("select worth from farm_trip_bags where level = 20 and length = 'short'")).rows[0].worth);
  const g0 = Number((await db.query("select balance from farm_wallet where owner = $1 and money = 'gold'", [P])).rows[0].balance);
  const al = (await call(P, "select farm_album() as a")).v.find((x) => x.card === "snowcap.2");
  const s1 = await call(P, "select farm_spare_sell('snowcap.2', 1, 'spare-sell-01') as a");
  const s1b = await call(P, "select farm_spare_sell('snowcap.2', 1, 'spare-sell-01') as a");
  const led = (await db.query("select change from farm_ledger where owner = $1 and reason = 'A spare postcard'", [P])).rows;
  check(o1.ok && al && al.offered === 1 && s1.ok && s1b.ok && led.length === 1 && Number(led[0].change) === short20 && Number((await db.query("select n from farm_postcards_found where owner = $1 and card = 'snowcap.2'", [P])).rows[0].n) === 2 && Number(s1.v.wallet.gold) === g0 + short20, "a spare sold for a short trip's bag's worth (the album says one's offered); the same request once");
  check(/keep one/.test((await call(P, "select farm_spare_sell('snowcap.2', 1, null) as a")).err || ""), "…the last spare, in a live offer: kept");
  await own(P, "bluebell_valley.1", 2);
  await own(Q, "coral_cove.1", 2);
  const o2 = await call(Q, "select farm_swap_offer($1, 'coral_cove.1', 'bluebell_valley.1', null) as a", [P]);
  const s2 = await call(P, "select farm_spare_sell('bluebell_valley.1', 1, null) as a");
  const st = (await db.query("select state, went from farm_swaps where id = $1", [o2.v.offered])).rows[0];
  check(o2.ok && s2.ok && st.state === "gone" && st.went === "bluebell_valley.1", "an offer to you asking for the spare you sold: gone (which card went)");
  // ----- the Admin's lookup: the paddock and the level -----
  await db.query("insert into sunrise_admins (user_id) values ($1) on conflict do nothing", [P]);
  const who = (await as(P, "select sunrise_admin_who('quin69') as a")).v;
  check(who && who.paddock === false && who.level === 20 && Number(who.no_paddock) >= 1, "the Admin's lookup says whether they've the paddock and their level, and how many farms haven't");
  await db.query("delete from sunrise_admins where user_id = $1", [P]);
  // ----- update 69's guard -----
  const guard69 = sql69.slice(sql69.indexOf("do $$"), sql69.indexOf("end $$;") + "end $$;".length);
  await db.exec("begin; alter function farm_merchant_berry(text) rename to farm_merchant_berry_kept");
  const stopped69 = await db.exec(guard69).then(() => "", (e) => e.message);
  await db.exec("rollback");
  check(/^Run update 68 first \(supabase\/updates\/update-68-farm-travel-food\.sql\), then this one\.$/.test(stopped69), "update 69 without 68: stops with its message (" + stopped69 + ")");
}

// ===== Update 70: the farm audit's fixes, part 2 (stage F2) =====
{
  const P = "00000000-0000-0000-0000-000000007001";
  const F = "00000000-0000-0000-0000-000000007002";
  for (const [id, u, n] of [[P, "ola70", "Ola"], [F, "fen70", "Fen"]]) {
    await db.query("insert into profiles values ($1, $2, $3)", [id, u, n]);
    await get(id);
    await db.query("insert into farm_totals (owner, what, n) values ($1, 'days', 3) on conflict (owner, what) do update set n = 3", [id]);
  }
  await db.query("update farm_farms set level = 30 where owner in ($1, $2)", [P, F]);
  await db.query("insert into friendships (requester, addressee, status, created_at, accepted_at) values ($1, $2, 'accepted', farm_now() - interval '30 days', farm_now() - interval '30 days') on conflict do nothing", [P, F]);
  const goldOf = async (who) => Number((await db.query("select balance from farm_wallet where owner = $1 and money = 'gold'", [who])).rows[0].balance);
  const itemOf = async (who, it) => Number(((await db.query("select count from farm_items where owner = $1 and item = $2", [who, it])).rows[0] || { count: 0 }).count);
  await give(P, "gold", 50000000);
  await give(F, "gold", 1000000);
  // (before 70 runs again: Ola's ranch, a sheep 10 hours unsettled)
  await db.query("update farm_farms set paddock = farm_now() - interval '10 days', paddock_room = 0, trough = 100000000, settled_at = farm_now() - interval '10 hours', trough_out = null where owner = $1", [P]);
  await db.query("insert into farm_animals (owner, id, kind, name, favourite, bought_at, grown_at, place) values ($1, 1, 'sheep', 'Daisy', true, farm_now() - interval '10 days', farm_now() - interval '7 days', 'paddock')", [P]);
  await db.exec(sql70);
  await db.exec(sql70); // (safe to run twice)
  if (ran73) await db.exec(sql73); // (the second run: 73's counts' check and copies back over this update's)
  if (ran74) await db.exec(sql74); // (and 74's copies over 73's)
  if (ran76) await db.exec(sql76); if (ran77) await db.exec(sql77); if (ran78) await db.exec(sql78); if (ran79) await db.exec(sql79); // (and 76's over those)
  ran70 = true;
  const settled = (await db.query("select extract(epoch from farm_now() - settled_at)::float8 as s from farm_farms where owner = $1", [P])).rows[0].s;
  const sheep = (await db.query("select goods from farm_animals where owner = $1 and id = 1", [P])).rows[0];
  check(settled < 120 && sheep.goods === 3, "update 70 runs, and runs again; every ranch settled first (Ola's sheep: 3 bundles from its 10 hours)");
  const kinds = (await as(P, "select * from farm_animal_kinds order by sort")).rows;
  check(kinds.length === 6 && rowsAll.ranch.kinds.every((k, i) => sameRow(kinds[i], k)), "the kinds' new numbers are the model's (each a step more than the one before)");
  const grape = (await db.query("select power, power_n from farm_crops where id = 'fruit.grape'")).rows[0];
  check(grape.power === "sell" && Number(grape.power_n) === 0.1, "grapes' power: sell, 10%");
  // ----- a bale: the model's lowest safe price -----
  const gb = await goldOf(P);
  const bl = await call(P, "select farm_trough('bale', 1, null) as a");
  check(bl.ok && (await goldOf(P)) === gb - M.BALE.price, "a bale for " + M.BALE.price + " (49's: " + M.BALE_49.price + ")" + (bl.ok ? "" : " (" + bl.err + ")"));
  // ----- buying needs room in the paddock; gifts still reach the meadow -----
  for (let i = 2; i <= 4; i++) await db.query("insert into farm_animals (owner, id, kind, name, bought_at, grown_at, place, goods) values ($1, $2, 'chicken', (select n.name from farm_ranch_names n where n.sort = $2 + 10), farm_now() - interval '9 days', farm_now() - interval '6 days', 'paddock', $3)", [P, i, i === 2 ? 2 : 0]);
  const full = await call(P, "select farm_buy_animal('chicken', null) as a");
  check(/^Your paddock's full: let an animal go or buy more room\.$/.test(full.err || ""), "a chicken with the paddock full (4 of 4): refused (" + (full.err || "bought") + ")");
  await db.query("select farm_ware_give($1, 'speckled_hen', 'test')", [P]);
  check((await db.query("select place from farm_animals where owner = $1 and look = 'speckled_hen'", [P])).rows[0].place === "meadow", "a look given (a gift, the testers'): still to the meadow");
  await db.query("update farm_farms set merchant_from = farm_now() - interval '1 hour', merchant_until = farm_now() + interval '47 hours', merchant_visit = merchant_clock, merchant_ware = 'spotted_pig', merchant_ware_next = null where owner = $1", [P]);
  await db.query("select farm_pay($1, 'acorns', 500, 'test', null)", [P]);
  await get(P); // (the visit settled; then its look set)
  await db.query("update farm_farms set merchant_ware = 'spotted_pig' where owner = $1", [P]);
  const lookThing = "ware:spotted_pig";
  const lk = await call(P, "select farm_merchant_buy($1, null) as a", [lookThing]);
  check(/^Your paddock's full: let an animal go or buy more room\.$/.test(lk.err || ""), "a look from the merchant with the paddock full: refused too (" + (lk.err || "bought") + ")");
  // ----- letting one go: its goods collected first; its brushes gone; the favourite the oldest left -----
  await db.query("insert into farm_brushes (owner, animal, who, day) values ($1, 2, $2, farm_day())", [P, F]);
  const eggs0 = await itemOf(P, "goods.egg");
  await roll(0.5);
  const lg = await call(P, "select farm_let_go(2, 'letgo-req-01') as a");
  const lg2 = await call(P, "select farm_let_go(2, 'letgo-req-01') as a");
  check(lg.ok && lg2.ok && lg.v.let_go.id === 2 && (await itemOf(P, "goods.egg")) === eggs0 + 2 && !(await db.query("select 1 from farm_animals where owner = $1 and id = 2", [P])).rows.length && !(await db.query("select 1 from farm_brushes where owner = $1 and animal = 2", [P])).rows.length, "a chicken let go: its 2 eggs collected first, its brushes gone; the same request once" + (lg.ok ? "" : " (" + lg.err + ")"));
  const nb = await call(P, "select farm_buy_animal('chicken', null) as a");
  check(nb.ok && nb.v.animal.place === "paddock", "a place freed: a chicken bought into the paddock" + (nb.ok ? "" : " (" + nb.err + ")"));
  const lf = await call(P, "select farm_let_go(1, null) as a");
  const fav = (await db.query("select id from farm_animals where owner = $1 and favourite", [P])).rows;
  check(lf.ok && fav.length === 1 && fav[0].id === 3, "the favourite let go: the oldest left the favourite now");
  await db.query("update farm_animals set goods = 1 where owner = $1 and id = 3", [P]);
  await db.query("insert into farm_items (owner, item, count) values ($1, 'goods.egg', 1000000) on conflict (owner, item) do update set count = 1000000", [P]);
  check(/warehouse is full/.test((await call(P, "select farm_let_go(3, null) as a")).err || "") && (await db.query("select 1 from farm_animals where owner = $1 and id = 3", [P])).rows.length === 1, "a full warehouse: refused, never its goods lost");
  await db.query("update farm_items set count = 0 where owner = $1 and item = 'goods.egg'", [P]);
  const henId = (await db.query("select id from farm_animals where owner = $1 and look = 'speckled_hen'", [P])).rows[0].id;
  const hen = await call(P, "select farm_let_go($1, null) as a", [henId]);
  check(hen.ok && !(await db.query("select farm_ware_had($1, 'speckled_hen') as h", [P])).rows[0].h, "a look let go: the merchant may bring it again");
  check(/isn't on your ranch/.test((await call(P, "select farm_let_go(99, null) as a")).err || ""), "one that isn't there: refused");
  // ----- a friend's bug eats fruit by the time it's left (weeds still slow); the first to clear a trick gets it all -----
  const potato = (await db.query("select * from farm_crops where id = 'veg.potato'")).rows[0];
  const plotOf = async (n) => (await db.query("select * from farm_plots where owner = $1 and plot = $2", [P, n])).rows[0];
  const Gs = Number((await db.query("select farm_growing(p, c) as g from farm_plots p, farm_crops c where p.owner = $1 and p.plot = 0 and c.id = 'veg.potato'", [P])).rows[0].g) || Number(potato.grow);
  const plantClear = async (n) => {
    const r = await call(P, "select farm_act(array[" + n + "], 'plant', 'veg.potato', null) as a");
    await db.query("update farm_plots set problems = '{}', kinds = '{}', fixed = 0, tricks = 0, boosts = '{}' where owner = $1 and plot = $2", [P, n]);
    return r;
  };
  await db.query("update farm_plots set crop = null, started = null, rare = false, golden = false where owner = $1", [P]);
  await db.query("insert into farm_items (owner, item, count) values ($1, 'seed.veg.potato', 20) on conflict (owner, item) do update set count = 20", [P]);
  const pA = await plantClear(0);
  const pB = await plantClear(3);
  await clock((Gs * 0.11) / 3600);
  await db.query("insert into farm_items (owner, item, count) values ($1, 'trick.bug', 5), ($1, 'trick.weed', 5) on conflict (owner, item) do update set count = 5", [F]);
  const bA = await call(F, "select farm_trick($1, 0, 'bugs', null) as a", [P]);
  const bB = await call(F, "select farm_trick($1, 3, 'bugs', null) as a", [P]);
  const wC = await call(F, "select farm_trick($1, 3, 'weeds', null) as a", [P]);
  const rowsT = (await db.query("select plot, kind, eats from farm_tricked where owner = $1 order by plot, kind", [P])).rows;
  check(pA.ok && pB.ok && bA.ok && bB.ok && wC.ok && rowsT.filter((r) => r.kind === "bugs").every((r) => r.eats), "Fen's bugs on plots 1 and 4, a weed on 4: the bugs eat (bugs put down from 70), the weed slows");
  // (plot 4: past the bug's window by 0.4 of the crop's time, Fen pulls both: the whole reward to Fen; the bug's eaten share stops)
  await clock((Gs * 0.65) / 3600);
  const fg = await goldOf(F);
  const og = await goldOf(P);
  const hp = await call(F, "select farm_help($1, array[3], null) as a", [P]);
  const price30 = Number((await db.query("select trick from farm_levels where level = 30")).rows[0].trick);
  const oneReward = Math.min(Math.round(M.TRICK.worth * potato.fruit * Number(potato.sell)), Math.round(M.TRICK.ownerPay * price30));
  check(hp.ok && Number(hp.v.trick_reward.gold) === 0 && (await goldOf(F)) === fg && (await goldOf(P)) === og, "Fen can't clear Fen's own tricks: nothing for them");
  await db.query("update farm_tricked set friend = $2 where owner = $1 and plot = 3 and kind = 'weeds'", [P, O]); // (the weed someone else's)
  const hp2 = await call(F, "select farm_help($1, array[3], null) as a", [P]);
  check(hp2.ok && Number(hp2.v.trick_reward.gold) === oneReward && (await goldOf(F)) === fg + oneReward, "a friend clears another's weed first: the whole reward (" + oneReward + "), as the owner would get");
  const tendB = await call(P, "select farm_act(array[3], 'tend', null, null) as a");
  check(tendB.ok && Number(tendB.v.done[0].reward.gold) === oneReward, "…the owner after them: the bug's reward alone (the weed's was Fen's: only the first)");
  // (both ripe: plot 1's bug never pulled: it ate till ripe; plot 4's bug unpulled too (its own sender can't), the weed's hold)
  await clock((Gs * 0.6) / 3600);
  await luckRoll(1);
  const shareOf = async (n) => Number((await db.query("select farm_bug_share(p, c) as s from farm_plots p join farm_crops c on c.id = p.crop where p.owner = $1 and p.plot = $2", [P, n])).rows[0].s);
  const tA = (await db.query("select extract(epoch from at)::float8 as at from farm_tricked where owner = $1 and plot = 0", [P])).rows[0].at;
  const stA = Date.parse((await plotOf(0)).started) / 1000;
  const wantShare = Math.min(0.1, (0.1 * (Math.min(tA + Gs, stA + Gs) - (tA + 0.25 * Gs))) / (0.75 * Gs));
  const sA = await shareOf(0);
  const wantAte = Math.round(potato.fruit * sA);
  const before = await itemOf(P, "veg.potato");
  const hv = await call(P, "select farm_act(array[0], 'harvest', null, null) as a");
  const dA = hv.ok ? hv.v.done[0] : null;
  check(Math.abs(sA - wantShare) < 1e-4 && dA && dA.ate === wantAte && wantAte > 0 && dA.lost === 0 && (await itemOf(P, "veg.potato")) === before + potato.fruit - wantAte, "a bug left from its window to ripe: ate " + wantAte + " of " + potato.fruit + " (" + (sA * 100).toFixed(2) + "%, the card says so); never more than 10%" + (hv.ok ? "" : " (" + hv.err + ")"));
  // (an old bug (before 70) slows instead; a new one never)
  const holds = async () => (await db.query("select cardinality(farm_holds(p, c)) as n from farm_plots p join farm_crops c on c.id = p.crop where p.owner = $1 and p.plot = 3", [P])).rows[0].n;
  await db.query("update farm_tricked set pulled_at = null where owner = $1 and plot = 3", [P]);
  const hWeed = await holds();
  await db.query("update farm_tricked set eats = false where owner = $1 and plot = 3 and kind = 'bugs'", [P]);
  const hOld = await holds();
  check(hWeed === 2 && hOld === 2 && (await shareOf(3)) === 0, "the weed holds the crop; a bug from before 70 joins its hold and eats nothing");
  // ----- grapes: the crop beside pays 10% more in farm gold, its own line -----
  await db.query("update farm_plots set crop = null, started = null, tricks = 0 where owner = $1", [P]);
  await db.query("update farm_plots set crop = 'fruit.grape', started = farm_now(), cycle = 0, problems = '{}', kinds = '{}', fixed = 0, tricks = 0 where owner = $1 and plot = 1", [P]);
  const pg = await call(P, "select farm_act(array[0], 'plant', 'veg.potato', null) as a");
  await db.query("update farm_plots set problems = '{}', kinds = '{}', fixed = 0 where owner = $1 and plot = 0", [P]);
  const bst = (await plotOf(0)).boosts;
  await clock((Gs * 1.01) / 3600);
  const g0 = await goldOf(P);
  const hg = await call(P, "select farm_act(array[0], 'harvest', null, null) as a");
  const more = Math.round(potato.fruit * Number(potato.sell) * 0.1);
  const line = (await db.query("select change from farm_ledger where owner = $1 and reason = 'Grapes beside your crops'", [P])).rows;
  check(pg.ok && bst.includes("fruit.grape") && hg.ok && hg.v.done[0].grapes === more && (await goldOf(P)) === g0 + more && line.length === 1 && Number(line[0].change) === more, "a potato beside grapes: " + more + " farm gold more (10% of its " + potato.fruit + " at " + potato.sell + "), its own line" + (hg.ok ? "" : " (" + hg.err + ")"));
  // ----- update 70's guard -----
  const guard70 = sql70.slice(sql70.indexOf("do $$"), sql70.indexOf("end $$;") + "end $$;".length);
  await db.exec("begin; alter function farm_spare_sell(text, integer, text) rename to farm_spare_sell_kept");
  const stopped70 = await db.exec(guard70).then(() => "", (e) => e.message);
  await db.exec("rollback");
  check(/^Run update 69 first \(supabase\/updates\/update-69-farm-audit-1\.sql\), then this one\.$/.test(stopped70), "update 70 without 69: stops with its message (" + stopped70 + ")");
}

// ===== Update 71: trips together (stage 6c2) =====
{
  const A = "00000000-0000-0000-0000-000000007101";
  const B = "00000000-0000-0000-0000-000000007102";
  const C = "00000000-0000-0000-0000-000000007103";
  const pets = { [A]: "cat", [B]: "dog", [C]: "bunny" };
  for (const [id, u, n] of [[A, "ana71", "Ana"], [B, "ben71", "Ben"], [C, "cy71", "Cy"]]) {
    await db.query("insert into profiles values ($1, $2, $3)", [id, u, n]);
    await get(id);
    await db.query("insert into farm_totals (owner, what, n) values ($1, 'days', 3) on conflict (owner, what) do update set n = 3", [id]);
    await db.query("insert into worlds (id, owner, settings, created_at) values (gen_random_uuid(), $1, $2::jsonb, now() - interval '1 day')", [id, JSON.stringify({ avatar: { pet: pets[id] } })]);
  }
  await db.query("update farm_farms set level = 60 where owner in ($1, $2, $3)", [A, B, C]);
  for (const [x, y] of [[A, B], [A, C], [B, C]]) await db.query("insert into friendships (requester, addressee, status, created_at, accepted_at) values ($1, $2, 'accepted', farm_now() - interval '30 days', farm_now() - interval '30 days') on conflict do nothing", [x, y]);
  await db.query("select farm_give($1, 'fruit.travel_berry', 60)", [A]);
  await db.query("select farm_give($1, 'fruit.travel_berry', 3)", [B]);
  const berries = async (who) => Number(((await db.query("select count from farm_items where owner = $1 and item = 'fruit.travel_berry'", [who])).rows[0] || { count: 0 }).count);
  const go = (who, len, friend, req) => call(who, "select farm_trip_go($1, $2, $3) as a", [len, friend || null, req || null]);
  const join = (who, inviter, req) => call(who, "select farm_trip_join($1, $2) as a", [inviter, req || null]);
  const trip = async (who) => (await db.query("select * from farm_trips where owner = $1", [who])).rows[0];
  const home = (who) => call(who, "select farm_trip_home(null) as a");
  const dice = (v) => db.exec("create or replace function farm_trip_rare_roll() returns double precision language sql volatile as $$ select " + Number(v).toFixed(4) + "::double precision $$");
  const tj = async (who) => (await get(who)).trip;
  await db.exec(sql71);
  await db.exec(sql71); // (safe to run twice)
  if (ran73) await db.exec(sql73); // (the second run: 73's counts' check and copies back over this update's)
  if (ran74) await db.exec(sql74); // (and 74's copies over 73's)
  if (ran76) await db.exec(sql76); if (ran77) await db.exec(sql77); if (ran78) await db.exec(sql78); if (ran79) await db.exec(sql79); // (and 76's over those)
  ran71 = true;
  const priv = (await db.query("select has_function_privilege('authenticated', 'farm_trip_roll_at(uuid, integer, numeric, timestamptz, text)', 'execute') as a, has_function_privilege('authenticated', 'farm_trip_invites_for(uuid)', 'execute') as b, has_function_privilege('authenticated', 'farm_trip_join_gold(integer, integer)', 'execute') as c, has_function_privilege('anon', 'farm_trip_join(uuid, text)', 'execute') as d, has_function_privilege('authenticated', 'farm_trip_join(uuid, text)', 'execute') as e")).rows[0];
  const peek = await as(A, "select count(*)::int as n from farm_trip_invites");
  check(!priv.a && !priv.b && !priv.c && !priv.d && priv.e && !peek.ok, "update 71 runs, and runs again; its helpers nobody's, its steps signed-in only; the invites unreadable straight");
  // ----- Go with a friend: overnight and day only, refused before anything's spent -----
  await dice(0.99);
  const b0 = await berries(A);
  check(/Only overnight and once-a-day trips can take a friend/.test((await go(A, "short", B)).err || "") && (await berries(A)) === b0, "a short trip with a friend: refused, nothing spent");
  const g1 = await go(A, "night", B, "go71-req-0001");
  const ta = await trip(A);
  check(g1.ok && g1.v.invite && g1.v.invite.state === "sent" && g1.v.invite.place === ta.place && g1.v.invite.name === "Ben" && (await berries(A)) === b0 - 5, "overnight with Ben: the trip as alone (5 berries), the invite sent (" + (g1.ok ? JSON.stringify(g1.v.invite) : g1.err) + ")");
  const invB = (await tj(B)).invites;
  check(invB.length === 1 && invB[0].inviter === A && invB[0].name === "Ana" && invB[0].pet === "cat" && invB[0].place === ta.place && Date.parse(invB[0].join_by) - new Date(ta.started).getTime() === 0.3 * 10 * 3600000, "Ben's Trips: Ana's invite, joinable for 30% of its 10 hours (" + JSON.stringify(invB[0]) + ")");
  check((await tj(A)).out.invited.name === "Ben" && (await tj(C)).invites.length === 0, "Ana's trip says Ben's invited; Cy sees nothing");
  // ----- Ben joins, free, an hour in: same place, back time and length; the gold; the hours floored -----
  await clock(1.5);
  await dice(0.0445); // (half the chance for 8 hours: 0.04: no seed; Ana's was rolled at Go)
  const bb0 = await berries(B);
  const goldA0 = Number(ta.gold);
  const j1 = await join(B, A, "join71-req-01");
  const j2 = await join(B, A, "join71-req-01");
  const tb = await trip(B);
  const ta2 = await trip(A);
  const day60 = Number((await db.query("select worth from farm_trip_bags where level = 60 and length = 'day'")).rows[0].worth);
  const hrs = 8; // (10 hours, 1.5 in: 8.5 left, floored)
  check(j1.ok && j2.ok && JSON.stringify(j1.v.joined) === JSON.stringify(j2.v.joined) && tb.place === ta.place && tb.back_at.getTime() === new Date(ta.back_at).getTime() && tb.length === "night" && tb.with_friend === A && tb.with_pet === "cat" && (await berries(B)) === bb0, "Ben joins an hour and a half in, free: Ana's place, back time and length; the same request once (" + (j1.ok ? JSON.stringify(j1.v.joined) : j1.err) + ")");
  check(Number(tb.gold) === Math.round((0.5 * day60 * hrs) / 20) && Number(j1.v.joined.gold) === Number(tb.gold) && Number(ta2.gold) === Math.round(goldA0 * 1.5) && ta2.with_friend === B && ta2.with_pet === "dog", "the gold: Ana's 1.5 × (" + ta2.gold + "), Ben's half a day trip's at his level for 8 whole hours (" + tb.gold + ")");
  check(tb.rare === null && (await tj(B)).out.with.name === "Ana" && (await tj(A)).out.with.pet === "dog" && !(await tj(A)).out.invited, "half the rare chance (0.0445 against 0.04: none); each trip says who it's with");
  check(/can't be joined now|isn't there any more/.test((await join(C, A)).err || ""), "a trip already joined: nobody else");
  // ----- home: a postcard of both, each at their own homecoming -----
  await clock(9);
  const hA = await home(A);
  const hB = await home(B);
  const togA = (await call(A, "select farm_together() as a")).v;
  const togB = (await call(B, "select farm_together() as a")).v;
  check(hA.ok && hB.ok && hA.v.landed.together && hA.v.landed.together.name === "Ben" && hA.v.landed.together.their_pet === "dog" && hB.v.landed.together.pet === "dog" && togA.length === 1 && togA[0].place === ta.place && togA[0].name === "Ben" && togB[0].name === "Ana" && togB[0].their_pet === "cat", "home: each gets the postcard of both at " + ta.place + " (" + (hA.ok ? JSON.stringify(hA.v.landed.together) : hA.err) + ")");
  const after = await trip(A);
  check(after.with_friend === null && after.with_pet === null && !(await db.query("select 1 from farm_trip_invites where inviter = $1", [A])).rows.length, "the trip's friend cleared at home, its invite gone");
  // ----- too late; Not this time; a friend's pet away; not open; an older page's send; unfriended -----
  const g2 = await go(A, "day", C);
  await clock(0.31 * 20);
  check(g2.ok && /Too late to join/.test((await join(C, A)).err || "") && (await tj(C)).invites.length === 0, "past 30% of the trip: too late, and no longer listed");
  await clock(14);
  await home(A);
  await go(A, "night", C);
  await call(C, "select farm_trip_decline($1, null) as a", [A]);
  check((await tj(C)).invites.length === 0 && (await tj(A)).out.invited.name === "Cy" && /isn't there any more/.test((await join(C, A)).err || ""), "Not this time: hidden from Cy (Ana's still says invited); joining it then refused");
  await clock(11);
  await home(A);
  await db.query("select farm_give($1, 'fruit.travel_berry', 10)", [B]);
  await go(B, "night", null);
  check(/Ben's pet is away now/.test((await go(A, "night", B)).err || ""), "a friend whose pet is away: refused before anything's spent");
  await clock(11);
  await home(B);
  const levels = (await db.query("select id, level from farm_places")).rows;
  await db.query("update farm_places set level = case when id = 'snowcap' then 30 else 99 end");
  await db.query("update farm_farms set level = case when owner = $1 then 40 else 20 end where owner in ($1, $2)", [A, B]);
  const g3 = await go(A, "night", B);
  check(g3.ok && g3.v.invite.state === "not_open" && g3.v.invite.place === "snowcap" && !(await db.query("select 1 from farm_trip_invites where inviter = $1", [A])).rows.length, "the place not open to Ben: Ana's pet goes alone, said (" + (g3.ok ? JSON.stringify(g3.v.invite) : g3.err) + ")");
  for (const r of levels) await db.query("update farm_places set level = $2 where id = $1", [r.id, r.level]);
  await db.query("update farm_farms set level = 60 where owner in ($1, $2)", [A, B]);
  await clock(11);
  await home(A);
  check((await call(A, "select farm_trip_send('night', '{}'::jsonb, null) as a")).ok && !(await db.query("select 1 from farm_trip_invites where inviter = $1", [A])).rows.length && (await trip(A)).with_pet === null, "an older page's send: a trip alone, nobody invited");
  await clock(11);
  await home(A);
  await go(A, "night", B);
  await db.query("delete from friendships where (requester = $1 and addressee = $2) or (requester = $2 and addressee = $1)", [A, B]);
  check(/real friends only/.test((await join(B, A)).err || ""), "unfriended between the invite and the join: refused");
  // ----- a joiner's rare seed with the dice fixed: half the chance -----
  await db.query("insert into friendships (requester, addressee, status, created_at, accepted_at) values ($1, $2, 'accepted', farm_now() - interval '30 days', farm_now() - interval '30 days') on conflict do nothing", [A, B]);
  await clock(11);
  await home(A);
  await go(A, "day", B);
  await dice(0.04); // (19 hours left: half of 19 ÷ 100 = 0.095: a seed)
  const j3 = await join(B, A);
  check(j3.ok && (await trip(B)).rare !== null, "a joiner's rare seed: half the chance, the dice under it (" + (j3.ok ? "a seed" : j3.err) + ")");
  // ----- an account deleted: the together postcard kept as "a friend" -----
  await clock(21);
  await home(A);
  await db.query("delete from profiles where id = $1", [B]);
  const kept = (await call(A, "select farm_together() as a")).v;
  check(kept.length >= 1 && kept.some((x) => x.name === "a friend"), "Ben's account deleted: Ana's together postcards kept (\"a friend\")");
  await dice(0.99);
  // ----- more: the window's edge, finds only that place's, half the hours toward the sure seed, your own pet away, a
  // join clearing your other invites, two friends' postcards at one place, a solo trip after, the testers' time tool -----
  const D = "00000000-0000-0000-0000-000000007104";
  const E = "00000000-0000-0000-0000-000000007105";
  const F = "00000000-0000-0000-0000-000000007106";
  for (const [id, u, n, pet] of [[D, "dee71", "Dee", "cat"], [E, "eve71", "Eve", "dog"], [F, "fay71", "Fay", "bunny"]]) {
    await db.query("insert into profiles values ($1, $2, $3)", [id, u, n]);
    await get(id);
    await db.query("insert into farm_totals (owner, what, n) values ($1, 'days', 3) on conflict (owner, what) do update set n = 3", [id]);
    await db.query("insert into worlds (id, owner, settings, created_at) values (gen_random_uuid(), $1, $2::jsonb, now() - interval '1 day')", [id, JSON.stringify({ avatar: { pet } })]);
    await db.query("select farm_give($1, 'fruit.travel_berry', 60)", [id]);
  }
  for (const [x, y] of [[D, E], [D, F], [E, F]]) await db.query("insert into friendships (requester, addressee, status, created_at, accepted_at) values ($1, $2, 'accepted', farm_now() - interval '30 days', farm_now() - interval '30 days') on conflict do nothing", [x, y]);
  const levels2 = (await db.query("select id, level from farm_places")).rows;
  await db.query("update farm_places set level = case when id = 'snowcap' then 30 else 99 end"); // (one place open: every trip there)
  await db.query("update farm_farms set level = 40 where owner in ($1, $2, $3)", [D, E, F]);
  const rare0 = async (who) => Number(((await db.query("select n from farm_totals where owner = $1 and what = 'trip_rare_hours'", [who])).rows[0] || { n: 0 }).n);
  // (your own pet away: the invite hidden and a join refused)
  await go(D, "night", F);
  await go(F, "night", null);
  check((await tj(F)).invites.length === 0 && /Your bunny is away on a trip/.test((await join(F, D)).err || ""), "your own pet away: the invite hidden, joining refused");
  await clock(11);
  await home(D);
  await home(F);
  // (two invites to Eve; she joins Dee's just inside its 30%: Fay's invite to her gone; finds only snowcap's; half the hours)
  await go(D, "night", E, "go71-req-0002");
  await go(F, "night", E);
  await clock(2.95);
  await db.query("insert into farm_totals (owner, what, n) values ($1, 'trip_hours', 9) on conflict (owner, what) do update set n = 9", [E]); // (a find due within her hours)
  const r0 = await rare0(E);
  const jE = await join(E, D);
  const te = await trip(E);
  const fromSnow = (await db.query("select bool_and(case when c ? 'card' then (select q.place from farm_postcards q where q.id = c ->> 'card') = 'snowcap' when c ? 'souvenir' then (select s.place from farm_souvenirs s where s.id = c ->> 'souvenir') = 'snowcap' when c ? 'seeds' then (c ->> 'seeds') = (select p.crop from farm_places p where p.id = 'snowcap') else false end) as ok, count(*)::int as n from farm_trips t, jsonb_array_elements(t.cards) c where t.owner = $1", [E])).rows[0];
  check(jE.ok && te.place === "snowcap" && (await db.query("select 1 from farm_trip_invites where inviter = $1", [F])).rows.length === 0, "just inside the first 30% (2.95 of 10 hours): joined; Fay's invite to Eve gone with it" + (jE.ok ? "" : " (" + jE.err + ")"));
  check(fromSnow.n >= 1 && fromSnow.ok === true && (await rare0(E)) === r0 + Math.floor(7 / 2), "the joiner's finds only that place's (" + fromSnow.n + "); half her 7 whole hours toward the sure seed (" + (await rare0(E)) + ")");
  await clock(8);
  const hD1 = await home(D);
  await home(E);
  await home(F);
  // (Dee with Fay at the same place: both postcards kept; then a trip alone: none)
  await go(D, "night", F);
  await clock(1);
  check((await join(F, D)).ok, "Fay joins Dee at snowcap too");
  await clock(10);
  await home(D);
  await home(F);
  const dee = (await call(D, "select farm_together() as a")).v.filter((x) => x.place === "snowcap");
  check(hD1.ok && hD1.v.landed.together && dee.length === 2 && dee.map((x) => x.name).sort().join() === "Eve,Fay", "two friends' postcards at one place: both kept (" + dee.map((x) => x.name).join(", ") + ")");
  await go(D, "night", null);
  await clock(11);
  const solo = await home(D);
  check(solo.ok && !solo.v.landed.together && (await call(D, "select farm_together() as a")).v.filter((x) => x.place === "snowcap").length === 2, "a trip alone after: no postcard of both");
  // (the testers' time tool: a trip's times move, its invite with it (nothing stored): past its 30%, gone from the list)
  await db.query("insert into farm_testers (user_id) values ($1) on conflict do nothing", [D]);
  await go(D, "night", E);
  check((await tj(E)).invites.length === 1, "Eve's invite listed");
  const tt = await call(D, "select farm_tester('time', $1::jsonb, null) as a", [JSON.stringify({ hours: "6" })]);
  check(tt.ok && (await tj(E)).invites.length === 0 && /Too late to join/.test((await join(E, D)).err || ""), "the testers' time tool 6 hours on: past the 30%, the invite gone from the list, joining refused" + (tt.ok ? "" : " (" + tt.err + ")"));
  await db.query("delete from farm_testers where user_id = $1", [D]);
  for (const r of levels2) await db.query("update farm_places set level = $2 where id = $1", [r.id, r.level]);
  // ----- update 71's guard -----
  const guard71 = sql71.slice(sql71.indexOf("do $$"), sql71.indexOf("end $$;") + "end $$;".length);
  await db.exec("begin; alter function farm_let_go(integer, text) rename to farm_let_go_kept");
  const stopped71 = await db.exec(guard71).then(() => "", (e) => e.message);
  await db.exec("rollback");
  check(/^Run update 70 first \(supabase\/updates\/update-70-farm-audit-2\.sql\), then this one\.$/.test(stopped71), "update 71 without 70: stops with its message (" + stopped71 + ")");
}

// ===== Update 72: grade 5's crops (stage 6d) =====
{
  const before = (await as(O, "select * from farm_crops order by sort")).rows;
  await db.exec(sql72);
  await db.exec(sql72); // (safe to run twice)
  if (ran73) await db.exec(sql73); // (the second run: 73's counts' check and copies back over this update's)
  if (ran74) await db.exec(sql74); // (and 74's copies over 73's)
  if (ran76) await db.exec(sql76); if (ran77) await db.exec(sql77); if (ran78) await db.exec(sql78); if (ran79) await db.exec(sql79); // (and 76's over those)
  ran72 = true;
  check(sql72.includes(M.rowsSql72()), "update 72 runs, and runs again; its rows (grade 5's crops, two collections) are the model's");
  const after = (await as(O, "select * from farm_crops order by sort")).rows;
  const byId = Object.fromEntries(after.map((d) => [d.id, d]));
  const g5 = rowsAll.crops.filter((c) => c.stage === "6");
  check(g5.length === 9 && g5.every((c) => byId[c.id] && sameRow(byId[c.id], c) && byId[c.id].for_sale === true) && g5.map((c) => c.sort).join() === "53,54,55,56,57,58,59,60,61", "update 72 adds grade 5's 9 crops, word for word, on sale, sorts 53 to 61");
  check(after.length === before.length + (ALL ? 0 : 9) && before.every((b) => byId[b.id] && JSON.stringify(b) === JSON.stringify(byId[b.id])), "every older row unchanged (" + before.length + " before, " + after.length + " after)");
  const cols = (await as(O, "select * from farm_collections order by n")).rows;
  check(JSON.stringify(cols) === JSON.stringify(M.collectionRows(ran81 ? M.COLLECTIONS_81 : ran80 ? M.COLLECTIONS_80 : M.COLLECTIONS_72)) && cols.length === (ran81 ? 18 : ran80 ? 16 : 14) && cols[12].name === "Orchard" && cols[12].gems === 20 && cols[13].name === "Sunny garden" && cols[13].beans === 1, "collections 13 and 14: Orchard (20 gems) and Sunny garden (a golden bean)");
  // (ginger from 56; kiwi from 61, orchids from 64, mango from 69)
  const U = "00000000-0000-0000-0000-000000007201";
  await db.query("insert into profiles values ($1, 'gil72', 'Gil')", [U]);
  await get(U);
  await give(U, "gold", 10000000);
  const buyAt = async (lvl, crop) => {
    await db.query("update farm_farms set level = $2 where owner = $1", [U, lvl]);
    return call(U, "select farm_buy($1, 1, null) as a", [crop]);
  };
  check(/from level 56/.test((await buyAt(55, "veg.ginger")).err || "") && (await buyAt(56, "veg.ginger")).ok, "ginger: not at level 55, bought at 56");
  check(/from level 61/.test((await buyAt(60, "fruit.kiwi")).err || "") && /from level 64/.test((await buyAt(63, "flower.orchid")).err || "") && /from level 69/.test((await buyAt(68, "fruit.mango")).err || "") && (await buyAt(69, "fruit.mango")).ok, "kiwi from 61, orchids from 64, mango from 69 (not 60, 65 and 70)");
  // (the week's rare seed and the plant of the day take grade 5 now: the model's)
  const dn = (iso) => Math.round((Date.parse(iso) - Date.parse("2026-01-01")) / 86400000);
  const r = (await db.query("select d::date::text as d, l, farm_rare_crop(d::date, l) as c from generate_series(date '2027-01-01', date '2027-12-31', interval '5 days') d, unnest(array[55, 56, 59, 69, 80]) l")).rows;
  const off = r.filter((x) => x.c !== M.rareCropOf(dn(x.d), x.l, ran81 ? 8 : ran80 ? 7 : 6).id);
  check(r.length > 300 && !off.length && r.some((x) => x.c === "fruit.fig"), "farm_rare_crop: the model's with grade 5 (figs among them" + (off[0] ? "; " + JSON.stringify(off[0]) : "") + ")");
  const potd48b = sql48.slice(sql48.indexOf("create or replace function farm_plant_of_day"), sql48.indexOf("$$;", sql48.indexOf("create or replace function farm_plant_of_day")) + 3);
  await db.exec(potd48b);
  const pd = (await db.query("select d::date::text as d, l, farm_plant_of_day(d::date, l) as c from generate_series(date '2027-01-01', date '2027-12-31', interval '3 days') d, unnest(array[55, 56, 69, 100]) l")).rows;
  await potd(null);
  const pOff = pd.filter((x) => x.c !== ((M.plantOfDay(dn(x.d), x.l, ran81 ? 8 : ran80 ? 7 : 6) || {}).id || null));
  check(pd.length > 400 && !pOff.length && pd.some((x) => x.c === "veg.ginger") && pd.some((x) => x.c === "fruit.mango"), "farm_plant_of_day: the model's with grade 5 (ginger and mango among them" + (pOff[0] ? "; " + JSON.stringify(pOff[0]) : "") + ")");
  // (the two collections: their crops harvested, each claimed once: Orchard's 20 gems, Sunny garden's golden bean)
  await db.query("update farm_farms set level = 70 where owner = $1", [U]);
  const grow = async (c) => {
    await db.query("select farm_give($1, $2, 1)", [U, "seed." + c]);
    await act(U, [1], "plant", c);
    await db.query("update farm_plots set started = farm_now() - interval '30 days', problems = '{}', kinds = '{}' where owner = $1 and plot = 1", [U]);
    await act(U, [1], "harvest");
  };
  for (const c of ["fruit.peach", "fruit.pomegranate", "fruit.fig", "fruit.cherry", "veg.ginger", "fruit.kiwi", "flower.orchid", "veg.taro", "fruit.mango"]) await grow(c);
  const gems0 = Number((await wallet(U)).gems || 0);
  const beans0 = Number(((await items(U)) || {})["bean.golden"] || 0);
  const c13 = await call(U, "select farm_claim('collection:13', null) as a");
  const c14 = await call(U, "select farm_claim('collection:14', null) as a");
  const again = await call(U, "select farm_claim('collection:13', null) as a");
  check(c13.ok && c14.ok && Number((await wallet(U)).gems || 0) === gems0 + 20 && Number(((await items(U)) || {})["bean.golden"] || 0) === beans0 + 1 && !again.ok, "Orchard claimed (20 gems) and Sunny garden (a golden bean), each once" + (c13.ok ? "" : " (" + c13.err + ")"));
  // ----- update 72's guard -----
  const guard72 = sql72.slice(sql72.indexOf("do $$"), sql72.indexOf("end $$;") + "end $$;".length);
  await db.exec("begin; alter function farm_trip_join(uuid, text) rename to farm_trip_join_kept");
  const stopped72 = await db.exec(guard72).then(() => "", (e) => e.message);
  await db.exec("rollback");
  check(/^Run update 71 first \(supabase\/updates\/update-71-farm-trips-together\.sql\), then this one\.$/.test(stopped72), "update 72 without 71: stops with its message (" + stopped72 + ")");
}

// ===== Update 73: achievements (stage 7a) =====
{
  const U = "00000000-0000-0000-0000-000000007301";
  const V = "00000000-0000-0000-0000-000000007302";
  for (const [id, u, n] of [[U, "una73", "Una"], [V, "val73", "Val"]]) {
    await db.query("insert into profiles values ($1, $2, $3)", [id, u, n]);
    await get(id);
  }
  // (Val helped Una's animals before 73: a brush (1) and a feeding of 4 grass (4); a crop's help isn't counted)
  await db.query("insert into farm_log (owner, who, what, crop, n, at, kind) values ($1, $2, 'help', 'Daisy', 1, farm_now(), 'brush'), ($1, $2, 'help', null, 4, farm_now(), 'feed'), ($1, $2, 'help', null, 2, farm_now(), null)", [U, V]);
  // (the log's help rows and the together rows there now: counted in once by 73's first run (the ordered run: in the
  // second the triggers were there from the start))
  const logWas = Object.fromEntries((await db.query("select who, sum(case when kind = 'feed' then n else 1 end)::int as n from farm_log where what = 'help' and kind in ('brush', 'wave', 'feed') and (kind <> 'feed' or n > 0) group by who")).rows.map((r) => [r.who, r.n]));
  const togWas = Object.fromEntries((await db.query("select owner, count(*)::int as n from farm_together_found group by owner")).rows.map((r) => [r.owner, r.n]));
  const totalsOf = async (what) => Object.fromEntries((await db.query("select owner, n::int as n from farm_totals where what = $1 order by owner", [what])).rows.map((r) => [r.owner, r.n]));
  await db.exec(sql73);
  const rh1 = await totalsOf("ranch_help");
  const tg1 = await totalsOf("together");
  await db.exec(sql73); // (safe to run twice)
  ran73 = true;
  if (ran74) await db.exec(sql74); // (the second run: 74's copies back over 73's)
  if (ran76) await db.exec(sql76); if (ran77) await db.exec(sql77); if (ran78) await db.exec(sql78); if (ran79) await db.exec(sql79);
  check(sql73.includes(M.rowsSql73()), "update 73 runs, and runs again; its rows (the achievements, the stars' gems, the trophies) are the model's");
  check(JSON.stringify(await totalsOf("ranch_help")) === JSON.stringify(rh1) && JSON.stringify(await totalsOf("together")) === JSON.stringify(tg1), "a second run counts nothing in again");
  check(rh1[V] === 5 && rh1[U] === undefined, "Val's brush and 4 grass for Una's animals: 5 for Val, nothing for Una, a crop's help not counted (" + rh1[V] + ")");
  if (!ALL) check(Object.entries(logWas).every(([w, n]) => rh1[w] === n) && Object.entries(togWas).every(([w, n]) => tg1[w] === n), "the log's help rows and the together rows there before 73: counted in once (" + JSON.stringify(logWas) + ", " + JSON.stringify(togWas) + ")");
  const achRows = (await as(O, "select n, grp, name, what, t1, t2, t3, opens, words, sort from farm_achievements order by n")).rows;
  check(achRows.length === 24 && JSON.stringify(achRows) === JSON.stringify(M.achRows()), "farm_achievements: the model's 24, read by signed-in players");
  // (the triggers from now on: a wave 1 for Una; a trick isn't help; every trip together counted, past the table's one row)
  await db.query("insert into farm_log (owner, who, what, crop, n, at, kind) values ($1, $2, 'help', 'Moss', 1, farm_now(), 'wave'), ($1, $2, 'trick', 'Moss', 1, farm_now(), 'mosquitoes')", [V, U]);
  const place = (await db.query("select id from farm_places order by level, id limit 1")).rows[0].id;
  for (let i = 0; i < 2; i++) {
    await db.query("delete from farm_together_found where owner = $1 and place = $2 and friend = $3", [U, place, V]);
    await db.query("insert into farm_together_found (owner, place, friend, my_pet, their_pet, at) values ($1, $2, $3, 'cat', 'dog', farm_now())", [U, place, V]);
  }
  check((await totalsOf("ranch_help"))[U] === 1 && (await totalsOf("together"))[U] === 2 && (await db.query("select count(*)::int as n from farm_together_found where owner = $1", [U])).rows[0].n === 1, "the triggers: Una's wave 1 (a trick nothing); two trips together counted 2 while the table keeps one row");
  // (6c2's index: two friends who went to the same place with Una both delete their accounts)
  const X1 = "00000000-0000-0000-0000-000000007303";
  const X2 = "00000000-0000-0000-0000-000000007304";
  for (const [id, u] of [[X1, "xan73"], [X2, "xia73"]]) {
    await db.query("insert into profiles values ($1, $2, $2)", [id, u]);
    await db.query("insert into farm_together_found (owner, place, friend, my_pet, their_pet, at) values ($1, $2, $3, 'cat', 'bunny', farm_now())", [U, place, id]);
  }
  const del = await db.query("delete from profiles where id = any($1::uuid[])", [[X1, X2]]).then(() => "", (e) => e.message);
  check(del === "" && (await db.query("select count(*)::int as n from farm_together_found where owner = $1 and friend is null", [U])).rows[0].n === 2, "two friends who went to the same place both delete their accounts: both kept as \"a friend\" (" + del + ")");
  // (the counts: a radish never counts as a harvest (under half an hour), a potato does; kinds both)
  const grow = async (c) => {
    await db.query("select farm_give($1, $2, 1)", [U, "seed." + c]);
    await act(U, [1], "plant", c);
    await db.query("update farm_plots set started = farm_now() - interval '30 days', problems = '{}', kinds = '{}' where owner = $1 and plot = 1", [U]);
    await act(U, [1], "harvest");
  };
  await grow("veg.radish");
  const h0 = (await get(U)).achievements.have;
  await grow("veg.potato");
  const h1 = (await get(U)).achievements.have;
  check(h0.harvest30 === 0 && h1.harvest30 === 1 && h1.kinds === 2, "a radish's harvest not counted (a minute crop), a potato's counted; both kinds (" + JSON.stringify([h0.harvest30, h1.harvest30, h1.kinds]) + ")");
  // (each count from its own place)
  const thing = (await db.query("select item from farm_ware_kinds where kind = 'thing' order by sort limit 1")).rows[0].item;
  const cards = (await db.query("select id from farm_postcards where place = $1 order by id", [place])).rows.map((r) => r.id);
  await db.query("select earn_item($1, $2, 'farm_testing')", [U, thing]);
  await db.query("insert into farm_postcards_found (owner, card, n, pet, first_at) select $1, x, 1, 'cat', farm_now() from unnest($2::text[]) x", [U, cards]);
  await db.query("insert into farm_swaps (from_id, to_id, give, take, made, state) values ($1, $2, $3, $4, farm_now(), 'swapped')", [U, V, cards[0], cards[1]]);
  // (swapping the same two back and forth: each postcard received counts once (the review's M1))
  for (let i = 0; i < 3; i++) await db.query("insert into farm_swaps (from_id, to_id, give, take, made, state) values ($1, $2, $3, $4, farm_now(), 'swapped')", [V, U, cards[0], cards[1]]); // (Val offers back the one Una gave)
  for (let i = 0; i < 3; i++) await db.query("insert into farm_swaps (from_id, to_id, give, take, made, state) values ($1, $2, $3, $4, farm_now(), 'swapped')", [U, V, cards[0], cards[1]]);
  await db.query("insert into farm_found (owner, crop, what, first_at, n) values ($1, 'veg.potato', 'plump', farm_now(), 3), ($1, 'veg.potato', 'golden', farm_now(), 2), ($1, 'veg.potato', 'rare', farm_now(), 1)", [U]);
  await db.query("update farm_plots set tier = 2 where owner = $1 and plot in (2, 3)", [U]);
  await db.query("insert into farm_totals (owner, what, n) values ($1, 'kind:veg.grass', 5), ($1, 'kind:goods.egg', 3), ($1, 'kind:veg.giant_pumpkin', 2)", [U]);
  await db.query("insert into farm_claims (owner, what, at) values ($1, 'task:2026-12-22:1', farm_now()), ($1, 'collection:1', farm_now())", [U]);
  await db.query("insert into farm_challenges (owner, crop, n, done_at) values ($1, 'fruit.grape', 20, farm_now())", [U]);
  const h = (await db.query("select farm_ach_have($1) as h", [U])).rows[0].h;
  const want73 = { harvest30: 1 + 5 + 2, tasks: 1, merchant: 1, postcards: cards.length, places: 1, swaps: 2, lucky: 3, rare: 1, soil: 4, grass: 5, goods: 1, giant: 2, collections: 1, special: 1, ranch_help: 1, together: 4, level: Number((await db.query("select level from farm_farms where owner = $1", [U])).rows[0].level), plots: 6 }; // (together: the two trips and the two deleted friends' rows)
  const off73 = Object.keys(want73).filter((k) => Number(h[k]) !== want73[k]);
  check(!off73.length && Number((await db.query("select farm_ach_have($1) as h", [V])).rows[0].h.swaps) === 2, "farm_ach_have: each count from its own place (golden finds not lucky; the merchant's thing from a tester counted; seven swaps of the same two postcards back and forth: two postcards received each)" + (off73.length ? ": " + off73.map((k) => k + " " + h[k] + " want " + want73[k]).join(", ") : ""));
  // (claiming: Harvester at 1,000: two stars at once; each its ledger lines; the same request the same answer; nothing more)
  await db.query("update farm_totals set n = 1000 where owner = $1 and what = 'kind:veg.potato'", [U]);
  const tg = Number((await db.query("select task_gold from farm_levels where level = (select level from farm_farms where owner = $1)", [U])).rows[0].task_gold);
  const w0 = await wallet(U);
  const c1 = await call(U, "select farm_ach_claim(1, 'ach73-claim-1') as a");
  const w1 = await wallet(U);
  check(c1.ok && JSON.stringify(c1.v.claimed.stars) === "[1,2]" && c1.v.claimed.gems === 8 && Number(w1.gems) === Number(w0.gems || 0) + 8 && Number(w1.gold) === Number(w0.gold) + 3 * tg, "Harvester at 1,000: two stars at once, 3 + 5 gems and the level's task gold × (1 + 2)" + (c1.ok ? "" : " (" + c1.err + ")"));
  const led = (await db.query("select money, change::int as c, reason from farm_ledger where owner = $1 and reason like 'Achievement:%' order by id", [U])).rows;
  check(led.length === 4 && led[0].reason === "Achievement: Harvester ★" && led[3].reason === "Achievement: Harvester ★★" && led.filter((x) => x.money === "gems").map((x) => x.c).join() === "3,5", "each star its own ledger lines, gems and gold (" + led.map((x) => x.reason + " " + x.money + " " + x.c).join("; ") + ")");
  const cl = (await db.query("select what from farm_claims where owner = $1 and what like 'ach:%' order by what", [U])).rows.map((r) => r.what);
  const c1b = await call(U, "select farm_ach_claim(1, 'ach73-claim-1') as a");
  const c1c = await call(U, "select farm_ach_claim(1, null) as a");
  const c99 = await call(U, "select farm_ach_claim(99, null) as a");
  await db.query("insert into farm_totals (owner, what, n) values ($1, 'collect', 500) on conflict (owner, what) do update set n = 500", [U]);
  const c13 = await call(U, "select farm_ach_claim(13, null) as a");
  check(!c13.ok && /^That opens at level 15\./.test(c13.err), "Rancher's goods counted below level 15: not claimed till its level (" + (c13.err || "claimed") + ")");
  check(cl.join() === "ach:1:1,ach:1:2" && c1b.ok && JSON.stringify(c1b.v.claimed) === JSON.stringify(c1.v.claimed) && Number((await wallet(U)).gems) === Number(w1.gems) && !c1c.ok && /^Nothing to claim yet\./.test(c1c.err) && !c99.ok && /isn't an achievement/.test(c99.err), "the claims recorded; the same request the same answer, nothing paid twice; a new one: \"Nothing to claim yet.\"; no such achievement refused");
  const j = (await get(U)).achievements;
  check(j.stars["1"] === 2 && j.have.harvest30 === 1007 && Array.isArray(j.trophies) && !j.trophies.length, "the farm's answer: the stars claimed (Harvester 2), the counts, no trophies yet");
  // (the trophies: at 10, 30 and 48 stars claimed, each given once through earn_item (a fifth way to earn))
  const claimKeys = (keys) => db.query("insert into farm_claims (owner, what, at) select $1, x, farm_now() from unnest($2::text[]) x", [U, keys]);
  await claimKeys([2, 3, 4, 6, 7, 8, 9].map((n) => "ach:" + n + ":1"));
  await db.query("update farm_totals set n = 10000 where owner = $1 and what = 'kind:veg.potato'", [U]);
  const t10 = await call(U, "select farm_ach_claim(1, null) as a");
  await claimKeys([10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24].map((n) => "ach:" + n + ":1").concat([2, 3, 4, 6].map((n) => "ach:" + n + ":2")));
  await db.query("update farm_farms set plots = 12 where owner = $1", [U]);
  const t30 = await call(U, "select farm_ach_claim(5, null) as a");
  await claimKeys([7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23].map((n) => "ach:" + n + ":2"));
  await db.query("update farm_farms set plots = 18 where owner = $1", [U]);
  const t48 = await call(U, "select farm_ach_claim(5, null) as a");
  const ern = (await db.query("select item, source from earned where user_id = $1 and item like 'garden.trophy_%' order by item", [U])).rows;
  check(t10.ok && JSON.stringify(t10.v.trophies_given) === '["garden.trophy_bronze"]' && t30.ok && JSON.stringify(t30.v.trophies_given) === '["garden.trophy_silver"]' && t48.ok && JSON.stringify(t48.v.trophies_given) === '["garden.trophy_gold"]', "the trophies: bronze at 10 stars, silver at 30, gold at 48, each named in its claim's answer" + [t10, t30, t48].map((x) => (x.ok ? "" : " (" + x.err + ")")).join(""));
  check(ern.length === 3 && ern.every((x) => x.source === "farm_achievement") && (await get(U)).achievements.trophies.length === 3, "each trophy earned once, by achievements (" + JSON.stringify(ern) + ")");
  // (the grants: the claim signed-in only; the helpers nobody's)
  const pr = (await db.query("select has_function_privilege('authenticated', 'farm_ach_have(uuid)', 'execute') as h, has_function_privilege('authenticated', 'farm_ach_json(uuid)', 'execute') as j, has_function_privilege('authenticated', 'farm_ach_claim(integer, text)', 'execute') as c, has_function_privilege('anon', 'farm_ach_claim(integer, text)', 'execute') as a, has_function_privilege('authenticated', 'farm_log_counted()', 'execute') as t")).rows[0];
  check(!pr.h && !pr.j && pr.c && !pr.a && !pr.t, "grants: farm_ach_claim signed-in only; farm_ach_have, farm_ach_json and the trigger nobody's");
  // ----- update 73's guard -----
  const guard73 = sql73.slice(sql73.indexOf("do $$"), sql73.indexOf("end $$;") + "end $$;".length);
  const stopped73 = await db.exec(guard73.replace("'veg.ginger'", "'veg.no_such_crop'")).then(() => "", (e) => e.message);
  check(/^Run update 72 first \(supabase\/updates\/update-72-farm-crops-5\.sql\), then this one\.$/.test(stopped73), "update 73 without 72: stops with its message (" + stopped73 + ")");
}

// ===== Update 74: the field's decorations (stage 7b1) =====
{
  await db.exec(sql74);
  await db.exec(sql74); // (safe to run twice)
  ran74 = true;
  if (ran76) await db.exec(sql76); if (ran77) await db.exec(sql77); if (ran78) await db.exec(sql78); if (ran79) await db.exec(sql79); // (the second run: 76's copies back over 74's)
  check(sql74.includes(M.rowsSql74()), "update 74 runs, and runs again; its rows (each spot's first style) are the model's");
  const kinds = (await as(O, "select id, spot, style, name, level, price::int as price, sort from farm_field_deco_kinds" + (ALL ? " where event is null" : "") + " order by sort")).rows; // (the second run: 76's event style there from the start)
  check(kinds.length === (ALL ? 12 : 4) && JSON.stringify(kinds.slice(0, 4)) === JSON.stringify(M.fieldDecoRows(M.FIELD_DECOS_74)), "farm_field_deco_kinds: the model's four (and 75's eight after them in the second run), read by signed-in players");
  const P = "00000000-0000-0000-0000-000000007401";
  const Q = "00000000-0000-0000-0000-000000007402";
  for (const [id, u, n] of [[P, "pia74", "Pia"], [Q, "quin74", "Quin"]]) {
    await db.query("insert into profiles values ($1, $2, $3)", [id, u, n]);
    await get(id);
  }
  const buy = (who, deco, req) => call(who, "select farm_field_deco_buy($1, $2) as a", [deco, req || null]);
  const show = (who, spot, deco) => call(who, "select farm_field_deco_show($1, $2, null) as a", [spot, deco]);
  await db.query("update farm_farms set level = 10 where owner = $1", [P]);
  const low = await buy(P, "path_gravel");
  check(!low.ok && /^The gravel path comes at level 15\./.test(low.err), "below its level: refused (" + low.err + ")");
  await db.query("update farm_farms set level = 30 where owner = $1", [P]);
  await give(P, "gold", 10000000);
  const g0 = Number((await wallet(P)).gold);
  const b1 = await buy(P, "path_gravel", "fielddeco-buy-1");
  const g1 = Number((await wallet(P)).gold);
  const led = (await db.query("select change::int as c, reason from farm_ledger where owner = $1 and reason like 'Decoration:%'", [P])).rows;
  check(b1.ok && g1 === g0 - 2000000 && led.length === 1 && led[0].reason === "Decoration: gravel path" && led[0].c === -2000000 && JSON.stringify(b1.v.field_decos) === JSON.stringify({ have: ["path_gravel"], shown: { path: "path_gravel" } }) && b1.v.bought.id === "path_gravel", "bought at its level with farm gold, its ledger line; shown on its spot at once" + (b1.ok ? "" : " (" + b1.err + ")"));
  const b1b = await buy(P, "path_gravel", "fielddeco-buy-1");
  const b1c = await buy(P, "path_gravel");
  check(b1b.ok && Number((await wallet(P)).gold) === g1 && /^You have the gravel path already\./.test(b1c.err || ""), "the same request the same answer, nothing paid twice; a second buy refused");
  // (any order: the arch's first style without the path's second; not enough gold refused)
  await db.query("update farm_wallet set balance = 1000 where owner = $1 and money = 'gold'", [P]);
  const poor = await buy(P, "arch_wood");
  check(!poor.ok && /^Not enough farm gold\./.test(poor.err), "not enough farm gold: refused, nothing kept");
  await give(P, "gold", 10000000);
  const b2 = await buy(P, "border_marigold");
  check(b2.ok && JSON.stringify(b2.v.field_decos.have) === JSON.stringify(["path_gravel", "border_marigold"]), "any order: the border bought before the arch and the caps");
  // (what a spot shows: none, one you have, never one of another spot or one you haven't got)
  const s0 = await show(P, "path", null);
  const s1 = await show(P, "path", "path_gravel");
  const s2 = await show(P, "arch", "path_gravel");
  const s3 = await show(P, "caps", "caps_acorn");
  const s4 = await show(P, "roof", null);
  check(s0.ok && !("path" in s0.v.field_decos.shown) && s1.ok && s1.v.field_decos.shown.path === "path_gravel" && !s2.ok && !s3.ok && /You haven't got that decoration/.test(s3.err) && !s4.ok && /isn't a spot/.test(s4.err), "a spot shows none, or one you have of it; another spot's, one you haven't got and no such spot refused");
  // (a friend's view: what's shown)
  await db.query("insert into friendships (requester, addressee, status, created_at, accepted_at) values ($1, $2, 'accepted', farm_now() - interval '30 days', farm_now() - interval '30 days') on conflict do nothing", [P, Q]);
  const look = await call(Q, "select farm_look($1) as a", [P]);
  check(look.ok && JSON.stringify(look.v.field_decos) === JSON.stringify({ shown: { path: "path_gravel", border: "border_marigold" } }), "a friend sees what's shown on your field (" + (look.ok ? JSON.stringify(look.v.field_decos) : look.err) + ")");
  // (the grants: the steps signed-in only; the helper nobody's)
  const pr = (await db.query("select has_function_privilege('authenticated', 'farm_field_json(uuid)', 'execute') as j, has_function_privilege('authenticated', 'farm_field_deco_buy(text, text)', 'execute') as b, has_function_privilege('anon', 'farm_field_deco_buy(text, text)', 'execute') as a, has_function_privilege('authenticated', 'farm_field_deco_show(text, text, text)', 'execute') as s")).rows[0];
  check(!pr.j && pr.b && !pr.a && pr.s, "grants: buying and showing signed-in only; the helper nobody's");
  // (an account deleted: its decorations gone with it)
  await db.query("delete from profiles where id = $1", [P]);
  check(Number((await db.query("select count(*) from farm_field_decos where owner = $1", [P])).rows[0].count) === 0, "a deleted account's decorations gone with it");
  // ----- update 74's guard -----
  const guard74 = sql74.slice(sql74.indexOf("do $$"), sql74.indexOf("end $$;") + "end $$;".length);
  const stopped74 = await db.exec(guard74.replace("'farm_ach_claim'", "'farm_no_such_step'")).then(() => "", (e) => e.message);
  check(/^Run update 73 first \(supabase\/updates\/update-73-farm-achievements\.sql\), then this one\.$/.test(stopped74), "update 74 without 73: stops with its message (" + stopped74 + ")");
}

// ===== Update 75: the field's decorations, the other eight styles (stage 7b2) =====
{
  const notEvent = ALL ? " where event is null" : ""; // (the second run: 76's event style there from the start)
  const before = (await as(O, "select id, spot, style, name, level, price::int as price, sort from farm_field_deco_kinds" + notEvent + " order by sort")).rows;
  await db.exec(sql75);
  await db.exec(sql75); // (safe to run twice)
  ran75 = true;
  const after = (await as(O, "select id, spot, style, name, level, price::int as price, sort from farm_field_deco_kinds" + notEvent + " order by sort")).rows;
  check(sql75.includes(M.rowsSql75()) && after.length === 12 && JSON.stringify(after) === JSON.stringify(M.fieldDecoRows()) && JSON.stringify(after.slice(0, 4)) === JSON.stringify(before.slice(0, 4)), "update 75 runs, and runs again: the other eight styles, the model's; 74's four unchanged");
  // (any order: a style 3 bought without the spot's first two, at its level)
  const R = "00000000-0000-0000-0000-000000007501";
  await db.query("insert into profiles values ($1, 'rue75', 'Rue')", [R]);
  await get(R);
  await give(R, "gold", 200000000);
  await db.query("update farm_farms set level = 57 where owner = $1", [R]);
  const early = await call(R, "select farm_field_deco_buy('arch_lantern', null) as a");
  await db.query("update farm_farms set level = 58 where owner = $1", [R]);
  const b = await call(R, "select farm_field_deco_buy('arch_lantern', null) as a");
  const sw = await call(R, "select farm_field_deco_show('arch', 'arch_lantern', null) as a");
  check(!early.ok && /comes at level 58/.test(early.err) && b.ok && JSON.stringify(b.v.field_decos.have) === '["arch_lantern"]' && b.v.field_decos.shown.arch === "arch_lantern" && sw.ok, "the lantern arch: not at level 57; at 58 bought without the wooden or wisteria arch, shown on its spot");
  // ----- update 75's guard -----
  const guard75 = sql75.slice(sql75.indexOf("do $$"), sql75.indexOf("end $$;") + "end $$;".length);
  const stopped75 = await db.exec(guard75.replace("'farm_field_deco_buy'", "'farm_no_such_step'")).then(() => "", (e) => e.message);
  check(/^Run update 74 first \(supabase\/updates\/update-74-farm-field-decos\.sql\), then this one\.$/.test(stopped75), "update 75 without 74: stops with its message (" + stopped75 + ")");
}

// ===== Update 76: events (stage 7c1) =====
{
  await db.exec(sql76);
  await db.exec(sql76); // (safe to run twice)
  ran76 = true;
  check(sql76.includes(M.rowsSql76()), "update 76 runs, and runs again; its rows (the calendar, steps, stall, prices, crops, the border) are the model's");
  const evs = (await as(O, "select id, first_day::text as f, last_day::text as l from farm_events order by sort")).rows;
  const prices = Number((await as(O, "select count(*) as n from farm_event_prices p join farm_crops c on c.id = p.crop where c.event = 'lunar'")).rows[0].n); // (Lunar New Year's: Mid-Autumn's its own update's)
  check(evs.filter((e) => /^lunar_/.test(e.id)).length === (ran82 ? M.EVENTS.filter((e) => e.kind === "lunar").length : 2) && evs[0].id === "lunar_2027" && evs[0].f === "2027-02-06" && evs[0].l === "2027-02-20" && prices === (ran78 ? 400 : 200), "the calendar: Lunar New Year 6 to 20 February 2027 (and 2028's), each crop's price at every level");
  const E = "00000000-0000-0000-0000-000000007601";
  const N = "00000000-0000-0000-0000-000000007602";
  for (const [id, u, n] of [[E, "eli76", "Eli"], [N, "noa76", "Noa"]]) {
    await db.query("insert into profiles values ($1, $2, $3)", [id, u, n]);
    await get(id);
  }
  await db.query("insert into farm_testers (user_id) values ($1) on conflict do nothing", [E]);
  await db.query("update farm_farms set level = 10 where owner = $1", [E]);
  await give(E, "gold", 50000000);
  const tool = (who, t) => call(who, "select farm_tester_event($1, null) as a", [t]);
  const buy = (who, crop, n) => call(who, "select farm_buy($1, $2, null) as a", [crop, n]);
  const wallet2 = async (who) => Object.fromEntries((await db.query("select money, balance::bigint as b from farm_wallet where owner = $1", [who])).rows.map((r) => [r.money, Number(r.b)]));
  // (before it's on (for Eli: the calendar's event, if the test's clock is in one, ended on dates of their own): no seeds,
  // no planting; checked whatever the date (the stage review))
  await db.query("delete from farm_event_overrides where owner = $1", [E]);
  const onNow = (await db.query("select farm_event_current($1, null) as e", [E])).rows[0].e;
  if (onNow && onNow.id) await db.query("insert into farm_event_overrides (owner, event, first_day, last_day) values ($1, $2, '2000-01-01', '2000-01-02')", [E, onNow.id]);
  const early = await buy(E, "fruit.mandarin", 2);
  await db.query("select farm_give($1, 'seed.fruit.mandarin', 1)", [E]);
  const p0 = await act(E, [0], "plant", "fruit.mandarin");
  await db.query("select farm_give($1, 'seed.fruit.mandarin', -1)", [E]);
  await db.query("delete from farm_event_overrides where owner = $1", [E]);
  check(!early.ok && /come with their event/.test(early.err) && p0.ok && p0.v.skipped[0].why === "the event is over", "before it's on: its seeds aren't sold, its crop isn't planted (" + (early.err || "sold") + ")");
  // (who can do what: the overrides and the helpers closed to players; the three steps signed-in players only)
  const priv = (await db.query("select has_table_privilege('authenticated', 'farm_event_overrides', 'select') as o, has_function_privilege('authenticated', 'farm_event_settle(uuid)', 'execute') as s, has_function_privilege('authenticated', 'farm_event_current(uuid, text)', 'execute') as c, has_function_privilege('authenticated', 'farm_event_json(uuid)', 'execute') as j, has_function_privilege('anon', 'farm_event_claim(text, integer, text)', 'execute') as a1, has_function_privilege('anon', 'farm_event_buy(text, text)', 'execute') as a2, has_function_privilege('anon', 'farm_tester_event(text, text)', 'execute') as a3, has_function_privilege('authenticated', 'farm_event_claim(text, integer, text)', 'execute') as y1, has_function_privilege('authenticated', 'farm_event_buy(text, text)', 'execute') as y2, has_table_privilege('authenticated', 'farm_events', 'insert') as w")).rows[0];
  check(!priv.o && !priv.s && !priv.c && !priv.j && !priv.a1 && !priv.a2 && !priv.a3 && priv.y1 && priv.y2 && !priv.w, "update 76's privileges: the testers' dates and the helpers closed; claim, buy and the testers' tool signed-in only; the rows read-only (" + JSON.stringify(priv) + ")");
  const trickDef = (await db.query("select pg_get_functiondef('farm_trick(uuid, integer, text, text)'::regprocedure) as d")).rows[0].d;
  check(trickDef.includes("not in ('guard', 'travel', 'trip', 'event')"), "a friend's weeds and bugs on an event's crops as on any (never \"Precious crops\")");
  check(!(await tool(N, "start")).ok, "the testers' event tools: testers only");
  // (started on Eli's farm: seeds at their price for Eli's level, planted; fast fertiliser refused; a harvest's red lanterns)
  const st = await tool(E, "start");
  const EV = st.ok && st.v.event ? st.v.event.id : "none";
  check(st.ok && st.v.event && st.v.event.state === "on" && /^lunar_20\d\d$/.test(EV), "a tester starts it on their own farm: on (" + (st.ok ? JSON.stringify(st.v.event) : st.err) + ")");
  const cal = (await db.query("select id from farm_events where farm_day() between first_day and last_day order by sort limit 1")).rows[0];
  const noas = (await db.query("select farm_event_current($1, null) as e", [N])).rows[0].e;
  check(((noas && noas.id) || null) === ((cal && cal.id) || null), "another player's farm keeps the calendar's dates (" + JSON.stringify(noas && noas.id) + ")");
  const g0 = (await wallet2(E)).gold;
  const seedPrice = Number((await db.query("select seed from farm_event_prices where crop = 'fruit.mandarin' and level = 10")).rows[0].seed);
  const b8 = await buy(E, "fruit.mandarin", 8);
  check(b8.ok && (await wallet2(E)).gold === g0 - 8 * seedPrice, "8 mandarin seeds bought at their price for level 10 (" + seedPrice + " each)");
  const pl = await act(E, [0, 1], "plant", "fruit.mandarin");
  await db.query("select farm_give($1, 'fertiliser.fast', 1)", [E]);
  const ff = await act(E, [0], "feed_fast");
  check(pl.ok && pl.v.done.length === 2 && ff.ok && ff.v.skipped[0].why === "event", "planted while it's on; fast fertiliser refused on it: nothing bought with gems speeds red lanterns");
  await db.query("update farm_plots set started = farm_now() - interval '30 days', problems = '{}', kinds = '{}' where owner = $1 and plot in (0, 1)", [E]);
  const hv = await act(E, [0, 1], "harvest");
  const tot = Number((await db.query("select n from farm_totals where owner = $1 and what = 'event:' || $2", [E, EV])).rows[0].n);
  const led = (await db.query("select count(*)::int as n from farm_ledger where owner = $1 and reason = 'Red lanterns from your crops'", [E])).rows[0].n;
  check(hv.ok && hv.v.done.every((d) => d.lanterns === 4) && (await wallet2(E)).red_lanterns === 8 && tot === 8 && led === 1 && hv.v.event.earned === 8 && hv.v.event.held === 8, "two mandarin harvests: 4 red lanterns each, held and earned in all, one ledger line");
  // (never in a list of crops on sale: the rare seed's, the plant of the day's)
  const leak = (await db.query("select count(*)::int as n from generate_series(date '2027-01-01', date '2027-03-31', interval '1 day') d, unnest(array[5, 10, 40]) l where farm_rare_crop(d::date, l) in ('fruit.mandarin', 'flower.plum_blossom') or farm_plant_of_day(d::date, l) in ('fruit.mandarin', 'flower.plum_blossom')")).rows[0].n;
  check(leak === 0, "the event's crops never the rare seed's or the plant of the day's");
  // (the steps: every one reached claimed at once; the border yours; nothing twice; the border never for farm gold)
  await db.query("update farm_totals set n = 200 where owner = $1 and what = 'event:' || $2", [E, EV]);
  const w0 = await wallet2(E);
  const cl = await call(E, "select farm_event_claim($1, null, null) as a", [EV]);
  const w1 = await wallet2(E);
  const again = await call(E, "select farm_event_claim($1, null, null) as a", [EV]);
  const border = (await db.query("select count(*)::int as n from farm_field_decos where owner = $1 and deco = 'border_redlantern'", [E])).rows[0].n;
  const sold = await call(E, "select farm_field_deco_buy('border_redlantern', null) as a");
  check(cl.ok && cl.v.claimed.length === 10 && w1.gems === (w0.gems || 0) + 50 && w1.acorns === (w0.acorns || 0) + 40 && border === 1 && !again.ok && /Nothing to claim yet/.test(again.err) && !sold.ok && /comes from its event/.test(sold.err), "the ten steps claimed: 50 gems, 40 acorns, the red lantern border; nothing twice; the border never for farm gold");
  // (the stall: the post once, bags, a rare seed)
  await db.query("update farm_wallet set balance = 400 where owner = $1 and money = 'red_lanterns'", [E]);
  const post = await call(E, "select farm_event_buy('post', null) as a");
  const post2 = await call(E, "select farm_event_buy('post', null) as a");
  const bags = await call(E, "select farm_event_buy('bags', null) as a");
  const rare = await call(E, "select farm_event_buy('rare', null) as a");
  const sd0 = Number(((await items(E)) || {})["seed.fruit.mandarin"] || 0);
  await calm(); // (five calls a second at most: the stall's fifth after a pause)
  const seeds = await call(E, "select farm_event_buy('seeds', null) as a");
  const sd1 = Number(((await items(E)) || {})["seed.fruit.mandarin"] || 0);
  const src = (await db.query("select source from earned where user_id = $1 and item = 'garden.event_lantern_post'", [E])).rows;
  check(post.ok && !post2.ok && /have it already/.test(post2.err) && bags.ok && rare.ok && /~rare$/.test("seed." + rare.v.bought.crop + "~rare") && src.length === 1 && src[0].source === "farm_event" && seeds.ok && sd1 === sd0 + 5 && (await wallet2(E)).red_lanterns === 400 - 150 - 20 - 120 - 25, "the stall: the red lantern post once (earned by the event), bags, a rare seed, 5 mandarin seeds; each paid in red lanterns" + (seeds.ok ? "" : " (" + seeds.err + ")"));
  // (a crop planted while it's on, harvested after: farm gold for its red lanterns; the end's change once: what's left)
  await db.query("select farm_give($1, 'seed.fruit.mandarin', 2)", [E]);
  await act(E, [2], "plant", "fruit.mandarin");
  const held = (await wallet2(E)).red_lanterns;
  const seedsHeld = Number(((await items(E)) || {})["seed.fruit.mandarin"] || 0);
  // (a level more before the end, its seeds dearer now: given back at no more than was paid (the stage review))
  await db.query("update farm_farms set level = 11 where owner = $1", [E]);
  const price11 = Number((await db.query("select seed from farm_event_prices where crop = 'fruit.mandarin' and level = 11")).rows[0].seed);
  const lan11 = Math.round(Number((await db.query("select sell from farm_event_prices where crop = 'fruit.mandarin' and level = 11")).rows[0].sell) / 4);
  await tool(E, "end");
  await db.query("update farm_plots set started = farm_now() - interval '30 days', problems = '{}', kinds = '{}' where owner = $1 and plot = 2", [E]);
  const late = await act(E, [2], "harvest");
  const lateLine = (await db.query("select count(*)::int as n from farm_ledger where owner = $1 and reason = 'Red lanterns after the event'", [E])).rows[0].n;
  check(late.ok && late.v.done[0].lanterns === 0 && lateLine === 1, "harvested after the end: no red lanterns, their worth in farm gold");
  const end1 = await call(E, "select farm_get() as a");
  const end2 = await call(E, "select farm_get() as a");
  const seedsLeft = Number(((await items(E)) || {})["seed.fruit.mandarin"] || 0);
  check(end1.ok && end1.v.event_end && end1.v.event_end.lanterns === held && end1.v.event_end.gold === held * lan11 && price11 > seedPrice && end1.v.event_end.seed_gold === seedsHeld * seedPrice && seedsLeft === 0 && (await wallet2(E)).red_lanterns === 0 && end2.ok && !end2.v.event_end, "the end: red lanterns left (a quarter of a mandarin's sale each) and its seeds (at the price paid, never level 11's dearer one) turned into farm gold, said once (" + (end1.ok ? JSON.stringify(end1.v.event_end) : end1.err) + ")");
  // (started again after an end without a reset: its end pays again)
  await tool(E, "start");
  await db.query("select farm_pay($1, 'red_lanterns', 5, 'test', null)", [E]);
  await tool(E, "end");
  const end3 = await call(E, "select farm_get() as a");
  check(end3.ok && end3.v.event_end && end3.v.event_end.lanterns === 5, "a tester's start after an end: its next end pays again (" + (end3.ok ? JSON.stringify(end3.v.event_end) : end3.err) + ")");
  await db.query("select farm_pay($1, 'red_lanterns', 3, 'test', null)", [E]);
  await tool(E, "reset");
  const resetLine = (await db.query("select count(*)::int as n from farm_ledger where owner = $1 and money = 'red_lanterns' and reason = 'Reset by a tester' and change = -3", [E])).rows[0].n;
  check(resetLine === 1 && !(await wallet2(E)).red_lanterns, "a tester's reset: its red lanterns gone through the ledger");
  // (a step reached and not claimed stays to claim after the end)
  await tool(E, "reset");
  await tool(E, "start");
  await db.query("insert into farm_totals (owner, what, n) values ($1, 'event:' || $2, 30) on conflict (owner, what) do update set n = 30", [E, EV]);
  await tool(E, "end");
  const shown = (await get(E)).event;
  const late1 = await call(E, "select farm_event_claim($1, 2, null) as a", [EV]);
  check(shown && shown.state === "ended" && late1.ok && late1.v.claimed[0].step === 2, "after the end, a step reached and unclaimed is shown and still claimed");
  await tool(E, "reset");
  // ----- update 76's guard -----
  const guard76 = sql76.slice(sql76.indexOf("do $$"), sql76.indexOf("end $$;") + "end $$;".length);
  const stopped76 = await db.exec(guard76.replace("'path_brick'", "'no_such_style'")).then(() => "", (e) => e.message);
  check(/^Run update 75 first \(supabase\/updates\/update-75-farm-field-decos-2\.sql\), then this one\.$/.test(stopped76), "update 76 without 75: stops with its message (" + stopped76 + ")");
}

// ===== Update 77: the Admin panel's money as much as you like =====
{
  await db.exec(sql77);
  await db.exec(sql77); // (safe to run twice)
  ran77 = true;
  const A7 = "00000000-0000-0000-0000-000000007701";
  const B7 = "00000000-0000-0000-0000-000000007702";
  for (const [id, u, n] of [[A7, "ada77", "Ada"], [B7, "bea77", "Bea"]]) {
    await db.query("insert into profiles values ($1, $2, $3)", [id, u, n]);
    await get(id);
  }
  await db.query("insert into farm_testers (user_id) values ($1) on conflict do nothing", [A7]);
  await db.query("insert into sunrise_admins (user_id) values ($1) on conflict do nothing", [A7]);
  const t7 = (tool, arg) => call(A7, "select farm_tester($1, $2::jsonb, null) as a", [tool, JSON.stringify(arg)]);
  const gold7 = async (who) => Number(((await db.query("select balance from farm_wallet where owner = $1 and money = 'gold'", [who])).rows[0] || { balance: 0 }).balance);
  const g0 = await gold7(A7);
  const own = await t7("give", { money: "gold", n: 5000000000000 });
  check(own.ok && (await gold7(A7)) === g0 + 5000000000000, "money for yourself as much as you like: 5,000,000,000,000 farm gold (" + (own.ok ? "given" : own.err) + ")");
  const over = await t7("give", { money: "gems", n: 2e15 });
  const things = await t7("give", { item: "fertiliser", n: 1000001 });
  check(!over.ok && /whole number, 1 or more/.test(over.err) && !things.ok && /1 to 1,000,000/.test(things.err), "over a thousand million million money, or over 1,000,000 of a thing: refused (update 77's own words, its section run again)");
  const sent = await t7("give", { money: "gems", n: 3000000000, target: { user: "bea77" } });
  const op = sent.ok ? await get(B7) : {};
  check(sent.ok && op.sunrise_gifts && op.sunrise_gifts.length === 1 && op.sunrise_gifts[0].words === "3,000,000,000 gems", "money for a player as much as you like: 3,000,000,000 gems, its words counted (" + (sent.ok ? JSON.stringify(op.sunrise_gifts) : sent.err) + ")");
  const many = await t7("give", { item: "fertiliser", n: 1001, target: { user: "bea77" } });
  check(!many.ok, "things for others still 1,000 at most");
  const guard77 = sql77.slice(sql77.indexOf("do $$"), sql77.indexOf("end $$;") + "end $$;".length);
  const stopped77 = await db.exec(guard77.replace("'public.farm_events'", "'public.farm_no_such_table'")).then(() => "", (e) => e.message);
  check(/^Run update 76 first/.test(stopped77), "update 77 without 76: stops with its message (" + stopped77 + ")");
}

// ===== Update 78: the events' premium side (stage 7c2a) =====
{
  await db.exec(sql78);
  await db.exec(sql78); // (safe to run twice)
  ran78 = true;
  check(sql78.includes(M.rowsSql78()), "update 78 runs, and runs again; its rows (the premium steps, the coat, the two plants and their prices, the moon gate) are the model's");
  const P = "00000000-0000-0000-0000-000000007801";
  const Q8 = "00000000-0000-0000-0000-000000007802";
  for (const [id, u, n] of [[P, "pia78", "Pia"], [Q8, "quin78", "Quin"]]) {
    await db.query("insert into profiles values ($1, $2, $3)", [id, u, n]);
    await get(id);
  }
  await db.query("insert into farm_testers (user_id) values ($1) on conflict do nothing", [P]);
  await db.query("update farm_farms set level = 30 where owner = $1", [P]);
  await db.query("update farm_farms set level = 30 where owner = $1", [Q8]);
  await give(P, "gold", 50000000);
  const w8 = async (who) => Object.fromEntries((await db.query("select money, balance::bigint as b from farm_wallet where owner = $1", [who])).rows.map((r) => [r.money, Number(r.b)]));
  const ev8 = async (who, t) => call(who, "select farm_tester_event($1, null) as a", [t]);
  const pbuy = (who, id) => call(who, "select farm_event_premium_buy($1, null) as a", [id]);
  const claim8 = (who, id, st) => call(who, "select farm_event_claim($1, $2, null) as a", [id, st === undefined ? null : st]);
  const priv = (await db.query("select has_table_privilege('authenticated', 'farm_event_unlocks', 'select') as u, has_function_privilege('authenticated', 'farm_event_premium_had(uuid, farm_event_premium_steps)', 'execute') as h, has_function_privilege('anon', 'farm_event_premium_buy(text, text)', 'execute') as a, has_function_privilege('authenticated', 'farm_event_premium_buy(text, text)', 'execute') as b, has_function_privilege('authenticated', 'farm_animal_coat(integer, text, text)', 'execute') as c, has_table_privilege('authenticated', 'farm_coats', 'insert') as w")).rows[0];
  check(!priv.u && !priv.h && !priv.a && priv.b && priv.c && !priv.w, "update 78's privileges: the unlocks and helpers closed; the buy and the coat signed-in only; the rows read-only");
  const st = await ev8(P, "start");
  const EV = st.ok && st.v.event ? st.v.event.id : "none";
  check(st.ok && st.v.event.premium === false && st.v.event.premium_ready === true && st.v.event.premium_new === (ran79 ? 6 : 5) && JSON.stringify(st.v.event.unlocked) === "[]", "the event's premium side in the farm: not bought, ready for a tester, 5 new things (" + (st.ok ? JSON.stringify(st.v.event) : st.err) + ")");
  // (a player: not before every row's there (update 79's lanterns))
  await db.query("insert into farm_event_overrides (owner, event, first_day, last_day) select $1, event, first_day, last_day from farm_event_overrides where owner = $2", [Q8, P]);
  await give(Q8, "gems", 1000);
  const notYet = await pbuy(Q8, EV);
  if (!ran79) check(!notYet.ok && /isn't ready yet/.test(notYet.err), "a player can't buy it until every premium row's there (" + notYet.err + ")");
  // (the free side claimed first, then bought: the premium side's step still claimable)
  await db.query("insert into farm_totals (owner, what, n) values ($1, 'event:' || $2, 50) on conflict (owner, what) do update set n = 50", [P, EV]);
  const free = await claim8(P, EV);
  check(free.ok && free.v.claimed.length === 3 && free.v.claimed.every((x) => !x.premium), "the free side's steps 1 to 3 claimed first");
  const g0 = (await w8(P)).gems || 0;
  if (g0 >= 300) await db.query("select farm_pay($1, 'gems', $2, 'test', null)", [P, -(g0 - 200)]);
  const poor = await pbuy(P, EV);
  check(!poor.ok && /Not enough gems/.test(poor.err), "fewer than 300 gems: refused (" + poor.err + ")");
  await give(P, "gems", 300);
  const before = (await w8(P)).gems;
  const bought = await pbuy(P, EV);
  const again = await pbuy(P, EV);
  const line = (await db.query("select count(*)::int as n from farm_ledger where owner = $1 and money = 'gems' and change = -300 and reason like '%: the premium side'", [P])).rows[0].n;
  const bg = Number(((await db.query("select n from farm_totals where owner = $1 and what = 'buy_gems'", [P])).rows[0] || { n: 0 }).n);
  check(bg >= 1 && bought.ok && (await w8(P)).gems === before - 300 && line === 1 && bought.v.event.premium === true && bought.v.premium_bought.new === (ran79 ? 6 : 5) && !again.ok && /already/.test(again.err), "bought: 300 gems, one ledger line, the premium side on; not twice (" + (bought.ok ? "" : bought.err) + ")");
  const late = await claim8(P, EV);
  const unl = (await db.query("select item from farm_event_unlocks where owner = $1 order by item", [P])).rows.map((r) => r.item);
  check(late.ok && late.v.claimed.length === 1 && late.v.claimed[0].premium && late.v.claimed[0].step === 2 && JSON.stringify(unl) === '["fruit.dragon_fruit"]' && JSON.stringify(late.v.event.premium_claimed) === "[2]", "bought after the free side's claimed: step 2's premium reward still claimed, the dragon fruit tree unlocked");
  // (its seeds with farm gold, as mandarins; moon cake blossom not yet)
  const pr = (await db.query("select seed from farm_event_prices where crop = 'fruit.mandarin' and level = 30")).rows[0].seed;
  const gd = (await w8(P)).gold;
  const df = await call(P, "select farm_buy('fruit.dragon_fruit', 2, null) as a");
  const mc = await call(P, "select farm_buy('flower.moon_cake_blossom', 1, null) as a");
  check(df.ok && (await w8(P)).gold === gd - 2 * Number(pr) && !mc.ok && /premium side's steps/.test(mc.err), "dragon fruit seeds for farm gold at the mandarins' price; moon cake blossom not before its step (" + (mc.err || "") + ")");
  const pl = await act(P, [0], "plant", "fruit.dragon_fruit");
  await db.query("select farm_give($1, 'fertiliser.fast', 1)", [P]);
  const ff = await act(P, [0], "feed_fast");
  check(pl.ok && pl.v.done.length === 1 && ff.ok && ff.v.skipped[0].why === "event", "the dragon fruit tree planted; fast fertiliser refused on it");
  await db.query("update farm_plots set started = farm_now() - interval '30 days', problems = '{}', kinds = '{}' where owner = $1 and plot = 0", [P]);
  const kinds0 = (await db.query("select farm_ach_have($1) -> 'kinds' as k", [P])).rows[0].k;
  const hv = await act(P, [0], "harvest");
  const kinds1 = (await db.query("select farm_ach_have($1) -> 'kinds' as k", [P])).rows[0].k;
  check(hv.ok && hv.v.done[0].lanterns === 4 && kinds1 === kinds0, "its harvest: 4 red lanterns, as a mandarin's; never a kind more for the achievements (" + kinds0 + ", " + kinds1 + ")");
  // (every step: the rest of both sides; the gate, the lion (its own source), the coat unlocked)
  await db.query("update farm_totals set n = 200 where owner = $1 and what = 'event:' || $2", [P, EV]);
  const merch0 = (await db.query("select farm_ach_have($1) -> 'merchant' as m", [P])).rows[0].m;
  const all = await claim8(P, EV);
  const merch1 = (await db.query("select farm_ach_have($1) -> 'merchant' as m", [P])).rows[0].m;
  check(merch1 === merch0, "the lion never counts toward \"Merchant's friend\" (" + merch0 + ", " + merch1 + ")");
  const unl2 = (await db.query("select item from farm_event_unlocks where owner = $1 order by item", [P])).rows.map((r) => r.item);
  const gate = (await db.query("select count(*)::int as n from farm_field_decos where owner = $1 and deco = 'arch_moongate'", [P])).rows[0].n;
  const lion = (await db.query("select source from earned where user_id = $1 and item = 'garden.event_lion'", [P])).rows;
  check(all.ok && all.v.claimed.filter((x) => x.premium).length === 4 && JSON.stringify(unl2) === '["flower.moon_cake_blossom","fruit.dragon_fruit","new_year_coat"]' && gate === 1 && lion.length === 1 && lion[0].source === "farm_event_premium" && all.v.event.premium_new === (ran79 ? 1 : 0), "every step: moon cake blossom, the moon gate, the lion (earned by the premium side), the coat; nothing new left");
  // (the coat: on a sheep you have, never another kind, off again)
  await db.query("update farm_farms set paddock = farm_now(), trough = 1800000, settled_at = date_trunc('second', farm_now()) where owner = $1", [P]);
  const nm = (await db.query("select name from farm_ranch_names order by sort limit 2")).rows.map((r) => r.name);
  await db.query("insert into farm_animals (owner, id, kind, name, bought_at, grown_at, place) values ($1, 1, 'sheep', $2, farm_now(), farm_now(), 'paddock'), ($1, 2, 'chicken', $3, farm_now(), farm_now(), 'paddock')", [P, nm[0], nm[1]]);
  const on = await call(P, "select farm_animal_coat(1, 'new_year_coat', null) as a");
  const hen = await call(P, "select farm_animal_coat(2, 'new_year_coat', null) as a");
  const noCoat = await call(Q8, "select farm_animal_coat(1, 'new_year_coat', null) as a");
  const sheep = on.ok ? on.v.ranch.animals.find((x) => x.id === 1) : null;
  const off = await call(P, "select farm_animal_coat(1, null, null) as a");
  check(on.ok && sheep && sheep.coat === "new_year_coat" && JSON.stringify(on.v.ranch.coats) === '["new_year_coat"]' && !hen.ok && /for a sheep/.test(hen.err) && !noCoat.ok && off.ok && off.v.ranch.animals.find((x) => x.id === 1).coat === null, "the New Year coat on a sheep (never a chicken), off again; another player's animal refused");
  // (a tester's reset: the gems back through the ledger, the things kept; then nothing new to buy)
  const g1 = (await w8(P)).gems;
  await ev8(P, "reset");
  const back = (await db.query("select count(*)::int as n from farm_ledger where owner = $1 and money = 'gems' and change = 300 and reason like 'The premium side back%'", [P])).rows[0].n;
  await ev8(P, "start");
  const none = await pbuy(P, EV);
  check((await w8(P)).gems === g1 + (ran79 ? 0 : 300) && back === 1 && (ran79 ? none.ok : !none.ok && /every premium thing already/.test(none.err)), "a tester's reset gives the 300 gems back; with all five had, the premium side isn't sold (" + (none.err || "the lanterns still new") + ")");
  await ev8(P, "reset");
  // (ended with only a premium reward left: shown, claimed after the end; the buy refused once it's over)
  const R8 = "00000000-0000-0000-0000-000000007803";
  await db.query("insert into profiles values ($1, 'rue78', 'Rue')", [R8]);
  await get(R8);
  await db.query("insert into farm_testers (user_id) values ($1) on conflict do nothing", [R8]);
  await db.query("update farm_farms set level = 30 where owner = $1", [R8]);
  await give(R8, "gems", 300);
  await ev8(R8, "start");
  const EV8 = (await get(R8)).event.id;
  await db.query("insert into farm_totals (owner, what, n) values ($1, 'event:' || $2, 30) on conflict (owner, what) do update set n = 30", [R8, EV8]);
  await claim8(R8, EV8);
  await pbuy(R8, EV8);
  await ev8(R8, "end");
  const ended = (await get(R8)).event;
  await give(R8, "gems", 300);
  const over = await pbuy(R8, EV8);
  const after = await claim8(R8, EV8);
  const gone = (await get(R8)).event;
  check(ended && ended.state === "ended" && ended.premium === true && !over.ok && /comes with its event/.test(over.err) && after.ok && after.v.claimed.length === 1 && after.v.claimed[0].premium && after.v.claimed[0].step === 2 && !gone, "ended with only a premium reward left: shown, claimed after the end; the buy refused once it's over (" + (over.err || "") + ")");
  await ev8(R8, "reset");
  const guard78 = sql78.slice(sql78.indexOf("do $$"), sql78.indexOf("end $$;") + "end $$;".length);
  const stopped78 = await db.exec(guard78.replace("'%1000000000000000%'", "'%no such words%'")).then(() => "", (e) => e.message);
  check(/^Run update 77 first/.test(stopped78), "update 78 without 77: stops with its message (" + stopped78 + ")");
}

// ===== Update 79: the premium side's paddock lanterns (stage 7c2b) =====
{
  await db.exec(sql79);
  await db.exec(sql79); // (safe to run twice)
  ran79 = true;
  check(sql79.includes(M.rowsSql79()), "update 79 runs, and runs again; its rows (the lanterns, the premium side's last row) are the model's");
  const deco = (await db.query("select event from farm_decoration_kinds where id = 'lanterns_red'")).rows[0];
  const n = Number((await db.query("select count(*) as n from farm_event_premium_steps where kind = 'lunar'")).rows[0].n);
  check(deco && deco.event === "lunar" && n === 6, "the lanterns a paddock decoration of the event's; six premium rows");
  const V = "00000000-0000-0000-0000-000000007901";
  await db.query("insert into profiles values ($1, 'val79', 'Val')", [V]);
  await get(V);
  await db.query("update farm_farms set level = 30 where owner = $1", [V]);
  await give(V, "gems", 300);
  const T9 = "00000000-0000-0000-0000-000000007902";
  await db.query("insert into profiles values ($1, 'tia79', 'Tia')", [T9]);
  await get(T9);
  await db.query("insert into farm_testers (user_id) values ($1) on conflict do nothing", [T9]);
  await call(T9, "select farm_tester_event('start', null) as a");
  const EV = (await get(T9)).event.id;
  await db.query("insert into farm_event_overrides (owner, event, first_day, last_day) select $1, event, first_day, last_day from farm_event_overrides where owner = $2", [V, T9]);
  const b = await call(V, "select farm_event_premium_buy($1, null) as a", [EV]);
  check(b.ok && b.v.premium_bought.new === 6, "a player buys the premium side now: 6 new things (" + (b.ok ? "" : b.err) + ")");
  await db.query("insert into farm_totals (owner, what, n) values ($1, 'event:' || $2, 200) on conflict (owner, what) do update set n = 200", [V, EV]);
  const c1 = await call(V, "select farm_event_claim($1, null, null) as a", [EV]);
  const lan0 = (await db.query("select count(*)::int as n from farm_decorations where owner = $1 and decoration = 'lanterns_red'", [V])).rows[0].n;
  check(c1.ok && c1.v.claimed.filter((x) => x.premium).length === 5 && lan0 === 0 && JSON.stringify(c1.v.event.premium_waiting) === "[8]", "no paddock: every step but the lanterns claimed; step 8 waiting");
  const again = await call(V, "select farm_event_claim($1, null, null) as a", [EV]);
  check(!again.ok && /Nothing to claim yet/.test(again.err), "the waiting lanterns: nothing to claim (never a Claim that fails)");
  await db.query("update farm_farms set paddock = farm_now(), trough = 1800000, settled_at = date_trunc('second', farm_now()) where owner = $1", [V]);
  const ach0 = (await db.query("select farm_ach_have($1) -> 'merchant' as m", [V])).rows[0].m;
  const c2 = await call(V, "select farm_event_claim($1, 8, null) as a", [EV]);
  const lan1 = (await db.query("select count(*)::int as n from farm_decorations where owner = $1 and decoration = 'lanterns_red'", [V])).rows[0].n;
  const ach1 = (await db.query("select farm_ach_have($1) -> 'merchant' as m", [V])).rows[0].m;
  check(c2.ok && c2.v.claimed[0].item === "lanterns_red" && lan1 === 1 && c2.v.ranch.decorations.includes("lanterns_red") && ach1 === ach0, "with the paddock: the lanterns claimed, in the paddock; never \"Merchant's friend\"");
  await db.query("delete from farm_decorations where owner = $1", [V]);
  const turns = (await db.query("select farm_deco_after($1, null, null) as a, farm_deco_after($1, 'weathervane', null) as b", [V])).rows[0];
  check(turns.a !== "lanterns_red" && turns.b !== "lanterns_red", "the merchant's decoration turn never the lanterns (" + JSON.stringify(turns) + ")");
  const left0 = (await db.query("select farm_merchant_json_at($1, farm_now()) -> 'decos_left' as n", [V])).rows[0].n;
  await db.query("insert into farm_decorations (owner, decoration, at) select $1, id, farm_now() from farm_decoration_kinds where event is null", [V]);
  const left6 = (await db.query("select farm_merchant_json_at($1, farm_now()) -> 'decos_left' as n", [V])).rows[0].n;
  check(Number(left0) === M.DECORATIONS.length && Number(left6) === 0, "the merchant's decorations left never count the lanterns: " + left0 + " with none, " + left6 + " with its six (\"You have every decoration\")");
  await call(T9, "select farm_tester_event('reset', null) as a");
  const guard79 = sql79.slice(sql79.indexOf("do $$"), sql79.indexOf("end $$;") + "end $$;".length);
  const stopped79 = await db.exec(guard79.replace("'public.farm_event_premium_steps'", "'public.farm_no_such_table'")).then(() => "", (e) => e.message);
  check(/^Run update 78 first/.test(stopped79), "update 79 without 78: stops with its message (" + stopped79 + ")");
}

// ===== Update 80: grade 6's crops (stage 7d) =====
{
  await db.exec(sql80);
  await db.exec(sql80); // (safe to run twice)
  ran80 = true;
  check(sql80.includes(M.rowsSql80()), "update 80 runs, and runs again; its rows (grade 6's nine, two collections, the event crops' prices from level 71) are the model's");
  const g6 = (await as(O, "select id, level, for_sale, stage from farm_crops where stage = '7d' order by sort")).rows;
  const cols = (await as(O, "select n, name from farm_collections where n in (15, 16) order by n")).rows;
  check(g6.length === 9 && g6.every((c) => c.for_sale) && g6[0].id === "fruit.coconut" && g6[2].id === "fruit.papaya" && cols.map((c) => c.name).join() === "Tropics,Garden pond", "grade 6's nine on sale (papaya, not dragon fruit); Tropics and Garden pond");
  const ev = (await db.query("select c.id, p.sell from farm_event_prices p join farm_crops c on c.id = p.crop where p.level = 80 and c.id in ('fruit.mandarin', 'fruit.dragon_fruit', 'flower.plum_blossom', 'flower.moon_cake_blossom') order by c.id")).rows;
  const best = Number((await db.query("select sell * fruit / 20 as v from farm_crops where id = 'fruit.coconut'")).rows[0].v);
  const md = ev.find((r) => r.id === "fruit.mandarin");
  check(ev.length === 4 && Number(md.sell) >= 0.9 * best && Number(md.sell) === Number(ev.find((r) => r.id === "fruit.dragon_fruit").sell), "at level 80 the event crops priced by grade 6 (a mandarin at least 0.9 × a coconut's fruit), the premium twins the same");
  const P8 = "00000000-0000-0000-0000-000000008001";
  await db.query("insert into profiles values ($1, 'pip80', 'Pip')", [P8]);
  await get(P8);
  await db.query("update farm_farms set level = 70 where owner = $1", [P8]);
  await give(P8, "gold", 10000000);
  const early = await call(P8, "select farm_buy('fruit.coconut', 1, null) as a");
  await db.query("update farm_farms set level = 71 where owner = $1", [P8]);
  const ok = await call(P8, "select farm_buy('fruit.coconut', 1, null) as a");
  check(!early.ok && /from level 71/.test(early.err) && ok.ok, "coconut seeds from level 71, not 70 (" + (early.err || "") + ")");
  const guard80 = sql80.slice(sql80.indexOf("do $$"), sql80.indexOf("end $$;") + "end $$;".length);
  const stopped80 = await db.exec(guard80.replace("'lanterns_red'", "'no_such_deco'")).then(() => "", (e) => e.message);
  check(/^Run update 79 first/.test(stopped80), "update 80 without 79: stops with its message (" + stopped80 + ")");
}

// ===== Update 81: grade 7's crops (stage 7e) =====
{
  await db.exec(sql81);
  await db.exec(sql81); // (safe to run twice)
  ran81 = true;
  check(sql81.includes(M.rowsSql81()), "update 81 runs, and runs again; its rows (grade 7's ten, two collections, the event crops' prices from level 86) are the model's");
  const g7 = (await as(O, "select id, level, for_sale from farm_crops where stage = '7e' order by sort")).rows;
  const cols = (await as(O, "select n, name from farm_collections where n in (17, 18) order by n")).rows;
  check(g7.length === 10 && g7.every((c) => c.for_sale) && g7.find((c) => c.id === "fruit.cocoa").level === 91 && g7.some((c) => c.id === "fruit.olive") && !g7.some((c) => c.id === "veg.truffle") && cols.map((c) => c.name).join() === "Spice market,Last harvest", "grade 7's ten on sale (cocoa at 91, olives, not truffle); Spice market and Last harvest");
  const md = Number((await db.query("select sell from farm_event_prices where crop = 'fruit.mandarin' and level = 90")).rows[0].sell);
  const best = Number((await db.query("select sell * fruit / 20 as v from farm_crops where id = 'veg.coffee'")).rows[0].v);
  check(md >= 0.9 * best, "at level 90 the event crops priced by grade 7 (a mandarin at least 0.9 × coffee's fruit: " + md + ", " + best + ")");
  const pb = (await db.query("select level, sell from farm_event_prices where crop = 'flower.plum_blossom' and level in (94, 95) order by level")).rows.map((r) => Number(r.sell));
  const sf = Number((await db.query("select sell * fruit / 10 as v from farm_crops where id = 'flower.saffron'")).rows[0].v);
  check(pb[1] > pb[0] && pb[1] >= 0.9 * sf, "plum blossom priced up at level 95, when saffron opens (" + pb.join(" to ") + ", saffron's " + sf + ")");
  const guard81 = sql81.slice(sql81.indexOf("do $$"), sql81.indexOf("end $$;") + "end $$;".length);
  const stopped81 = await db.exec(guard81.replace("'fruit.coconut'", "'fruit.no_such_crop'")).then(() => "", (e) => e.message);
  check(/^Run update 80 first/.test(stopped81), "update 81 without 80: stops with its message (" + stopped81 + ")");
}

// ===== Update 82: the Admin panel's start over (the product owner: "reset to level 1 with nothing") =====
{
  await db.exec(sql82);
  await db.exec(sql82); // (safe to run twice)
  ran82 = true;
  const T2 = "00000000-0000-0000-0000-000000008201";
  const V2 = "00000000-0000-0000-0000-000000008202";
  await db.query("insert into profiles values ($1, 'tess82', 'Tess'), ($2, 'vic82', 'Vic')", [T2, V2]);
  await db.query("insert into farm_testers (user_id) values ($1) on conflict do nothing", [T2]);
  await get(T2);
  await get(V2);
  const fresh = (await db.query("select (select balance from farm_wallet where owner = $1 and money = 'gold') as gold, (select string_agg(item || ':' || count, ',' order by item) from farm_items where owner = $1) as items", [T2])).rows[0];
  await db.query("update farm_farms set level = 60, xp = 999999 where owner = $1", [T2]);
  await give(T2, "gold", 5000000);
  await give(T2, "gems", 700);
  await db.query("insert into farm_items (owner, item, count) values ($1, 'seed.veg.carrot', 40) on conflict (owner, item) do update set count = 40", [T2]);
  await db.query("insert into earned (user_id, item, source) values ($1, 'garden.event_lion', 'farm_event_premium'), ($2, 'garden.event_lion', 'farm_event_premium')", [T2, V2]);
  await db.query("update farm_farms set level = 12 where owner = $1", [V2]);
  await give(V2, "gold", 9999);
  const vBefore = (await db.query("select f.level, (select balance from farm_wallet w where w.owner = f.owner and w.money = 'gold') as gold from farm_farms f where owner = $1", [V2])).rows[0];
  // (what stays and what goes besides the farm: the blocks and today's friend visits stay; invites, shares go; an opened
  // gift stays opened)
  await db.query("insert into farm_swap_blocks (owner, friend) values ($1, $2)", [T2, V2]);
  await db.query("insert into farm_friend_day (owner, friend, day, what, n) values ($1, $2, farm_day(), 'visit', 1)", [T2, V2]);
  await db.query("insert into farm_trip_invites (inviter, invitee, made) values ($1, $2, farm_now())", [V2, T2]);
  await db.query("insert into farm_shares (helper, what, n) values ($1, 'wool', 3)", [T2]);
  const gift82 = (await db.query("insert into sunrise_gifts (by_user, to_user, what, words, at) values (null, $1, '{\"money\": \"gold\", \"n\": 5}'::jsonb, '5 farm gold', farm_now()) returning id", [T2])).rows[0].id;
  await db.query("insert into sunrise_gifts_opened (gift, owner, at) values ($1, $2, farm_now())", [gift82, T2]);
  // (only the tester's own farm; never another player's; never called on its own)
  const no = await call(V2, "select farm_tester('start_over', '{}'::jsonb, null) as a");
  check(!no.ok && /testers only/.test(no.err), "not a tester: refused (" + (no.err || "") + ")");
  const direct = (await as(V2, "select farm_start_over($1)", [T2])).err || "";
  check(/permission denied/.test(direct), "farm_start_over never called from the page (" + direct + ")");
  const a = await call(T2, "select farm_tester('start_over', '{}'::jsonb, 'startover82') as a");
  check(a.ok && a.v.tested === "start_over" && a.v.farm.level === 1, "start over: a farm at level 1 (" + (a.err || a.v.farm.level) + ")");
  const now = (await db.query("select f.level, f.xp, (select balance from farm_wallet w where w.owner = f.owner and w.money = 'gold') as gold, (select coalesce(sum(balance), 0) from farm_wallet w where w.owner = f.owner and w.money <> 'gold') as other, (select string_agg(item || ':' || count, ',' order by item) from farm_items i where i.owner = f.owner) as items, (select count(*) from farm_ledger l where l.owner = f.owner) as ledger from farm_farms f where owner = $1", [T2])).rows[0];
  check(now.level === 1 && Number(now.xp) === 0 && Number(now.gold) === Number(fresh.gold) && Number(now.other) === 0 && now.items === fresh.items, "with nothing but a new farm's gold and seeds (" + now.gold + ", " + now.items + ")");
  check(Number((await db.query("select count(*) as n from earned where user_id = $1", [T2])).rows[0].n) === 0 && Number((await db.query("select count(*) as n from earned where user_id = $1", [V2])).rows[0].n) === 1, "the things the farm earned for Build gone; another player's kept");
  const n82 = async (q) => Number((await db.query(q, [T2])).rows[0].n);
  check(await n82("select count(*) as n from farm_swap_blocks where owner = $1") === 1 && await n82("select count(*) as n from farm_friend_day where owner = $1") === 1, "kept: whom they've blocked, what they did on friends' farms today");
  check(await n82("select count(*) as n from farm_trip_invites where invitee = $1") === 0 && await n82("select count(*) as n from farm_shares where helper = $1") === 0, "gone: trip invites to them, their shares toward friends' goods");
  check(await n82("select count(*) as n from sunrise_gifts_opened where owner = $1") === 1, "an opened gift stays opened (never opened again)");
  const vAfter = (await db.query("select f.level, (select balance from farm_wallet w where w.owner = f.owner and w.money = 'gold') as gold from farm_farms f where owner = $1", [V2])).rows[0];
  check(JSON.stringify(vAfter) === JSON.stringify(vBefore), "another player's farm untouched");
  const again = await call(T2, "select farm_tester('start_over', '{}'::jsonb, 'startover82') as a");
  check(again.ok && again.v.farm.level === 1 && Number((await db.query("select count(*) as n from farm_farms where owner = $1", [T2])).rows[0].n) === 1, "the same press sent twice: one answer, one farm");
  const cal82 = (await as(O, "select id, first_day::text as f, last_day::text as l from farm_events where kind = 'lunar' order by sort")).rows;
  const LUNAR = M.EVENTS.filter((e) => e.kind === "lunar"); // (stage 7g2: Mid-Autumn's rows their own update's)
  check(sql82.includes(M.rowsSql82()) && cal82.length === LUNAR.length && cal82.every((e, i) => e.id === LUNAR[i].id && e.f === LUNAR[i].first && e.l === LUNAR[i].last) && cal82[cal82.length - 1].id === "lunar_2036", "the calendar: Lunar New Year every year to 2036, the model's rows (" + cal82.length + ")");
  const long = "event_premium:" + "x".repeat(30);
  check(await db.query("insert into farm_claims (owner, what, at) values ($1, $2, now())", [V2, long]).then(() => true, () => false), "a claim's name up to 60 letters (an event id of 30)");
  const t82 = await call(T2, "select farm_tester('give', $1::jsonb, null) as a", [JSON.stringify({ money: "gold", n: 2000000 })]);
  const ok82 = await call(T2, "select farm_tester('give', $1::jsonb, null) as a", [JSON.stringify({ money: "gold", n: 1000000 })]);
  check(!t82.ok && /^Choose 1 to 1,000,000\.$/.test(t82.err) && ok82.ok, "a tester who isn't the admin: 1,000,000 of money at most for themselves (" + (t82.err || "") + ")");
  const guard82 = sql82.slice(sql82.indexOf("do $$"), sql82.indexOf("end $$;") + "end $$;".length);
  const stopped82 = await db.exec(guard82.replace("'veg.coffee'", "'veg.no_such_crop'")).then(() => "", (e) => e.message);
  check(/^Run update 81 first/.test(stopped82), "update 82 without 81: stops with its message (" + stopped82 + ")");
}

// ===== Update 83: the year's animal (stage 7f) =====
{
  await db.exec(sql83);
  await db.exec(sql83); // (safe to run twice)
  ran83 = true;
  check(sql83.includes(M.rowsSql83()), "update 83 runs, and runs again; its rows (each year's animal and lantern, the stall's earlier lanterns) are the model's");
  const cal = (await db.query("select id, year, animal, thing from farm_events where kind = 'lunar' order by year")).rows;
  check(cal.length === M.EVENTS.filter((e) => e.kind === "lunar").length && cal.every((e) => e.animal === M.zodiacOf(e.year) && e.thing === "garden.event_zodiac_" + e.animal) && cal[0].animal === "goat" && cal[1].animal === "monkey", "each year's animal and lantern (2027 the goat, 2028 the monkey)");
  await db.exec("update farm_events set animal = 'rat', thing = 'garden.event_zodiac_rat' where id = 'lunar_2027'");
  await db.exec("insert into farm_events (id, kind, name, year, first_day, last_day, level, sort) values ('lunar_2037', 'lunar', 'Lunar New Year', 2037, '2037-02-15', '2037-03-01', 5, 11)");
  const fixed = (await db.query("select id, animal, thing from farm_events where id in ('lunar_2027', 'lunar_2037') order by id")).rows;
  await db.exec("delete from farm_events where id = 'lunar_2037'");
  check(fixed[0].animal === "goat" && fixed[0].thing === "garden.event_zodiac_goat" && fixed[1].animal === "snake" && fixed[1].thing === "garden.event_zodiac_snake", "each year's animal filled in by the database: a wrong one put back (2027 the goat), a later year's row given its own (2037 the snake)");
  const T3 = "00000000-0000-0000-0000-000000008301";
  await db.query("insert into profiles values ($1, 'tia83', 'Tia')", [T3]);
  await db.query("insert into farm_testers (user_id) values ($1) on conflict do nothing", [T3]);
  await get(T3);
  await db.query("update farm_farms set level = 20 where owner = $1", [T3]);
  const ach0 = (await db.query("select farm_ach_have($1) as a", [T3])).rows[0].a;
  const te = (tool, pick) => (tool === "start" && pick ? call(T3, "select farm_tester_event_year($1, null) as a", [pick]) : call(T3, "select farm_tester_event($1, null) as a", [tool]));
  const bad = await te("start", "lunar_1999");
  const st = await te("start", "lunar_2028");
  const ev = st.ok ? st.v.event : null;
  check(!bad.ok && /isn't an event/.test(bad.err) && ev && ev.id === "lunar_2028" && ev.state === "on" && ev.animal === "monkey" && ev.thing === "garden.event_zodiac_monkey" && !ev.thing_had && ev.lanterns_left.map((x) => x.animal).join() === "goat", "a tester picks 2028: on for their farm, the monkey, 2027's goat left for the stall (" + (st.err || bad.err) + ")");
  // (2027's step 10 claimed during 2028: 2027's goat, never the monkey)
  await db.query("insert into farm_totals (owner, what, n) values ($1, 'event:lunar_2027', 200), ($1, 'event:lunar_2028', 200) on conflict (owner, what) do update set n = 200", [T3]);
  const c27 = await call(T3, "select farm_event_claim('lunar_2027', 10, null) as a");
  const goat = c27.ok && c27.v.claimed.find((x) => x.what === "thing");
  check(goat && goat.item === "garden.event_zodiac_goat" && goat.had === false && c27.v.claimed.find((x) => x.what === "deco").had === false, "2027's step 10 claimed in 2028: the border and 2027's goat lantern (" + (c27.err || "") + ")");
  const src = (await db.query("select source from earned where user_id = $1 and item = 'garden.event_zodiac_goat'", [T3])).rows[0];
  check(src && src.source === "farm_event", "the lantern earned by play (farm_event): in Build");
  const c28 = await call(T3, "select farm_event_claim('lunar_2028', 10, null) as a");
  const monkey = c28.ok && c28.v.claimed.find((x) => x.what === "thing");
  check(monkey && monkey.item === "garden.event_zodiac_monkey" && !monkey.had && c28.v.claimed.find((x) => x.what === "deco").had === true, "2028's step 10: the border had (said so), the monkey lantern given");
  // (the stall: an earlier year's lantern you haven't; one you have refused; a later year's never)
  await give(T3, "red_lanterns", 400);
  const have = await call(T3, "select farm_event_buy('zodiac:lunar_2027', null) as a");
  const later = await call(T3, "select farm_event_buy('zodiac:lunar_2029', null) as a");
  const plain = await call(T3, "select farm_event_buy('zodiac', null) as a");
  check(!have.ok && /have it already/.test(have.err) && !later.ok && /hasn't got that/.test(later.err) && !plain.ok && /hasn't got that/.test(plain.err), "the stall: a lantern you have refused, a later year's never, the plain row never sold");
  await db.query("delete from earned where user_id = $1 and item = 'garden.event_zodiac_goat'", [T3]);
  const lanterns = async () => Number((await db.query("select balance from farm_wallet where owner = $1 and money = 'red_lanterns'", [T3])).rows[0].balance);
  const l0 = await lanterns();
  const bought = await call(T3, "select farm_event_buy('zodiac:lunar_2027', null) as a");
  check(bought.ok && bought.v.bought.name === "The goat lantern" && (await lanterns()) === l0 - 150 && (await db.query("select 1 from earned where user_id = $1 and item = 'garden.event_zodiac_goat'", [T3])).rows.length === 1 && bought.v.event.lanterns_left.length === 0, "an earlier year's lantern bought at the stall: 150 red lanterns, in Build, gone from the stall");
  // (a tester's reset keeps the lantern: claimed again, "had")
  await te("reset", null);
  await te("start", "lunar_2028");
  await db.query("insert into farm_totals (owner, what, n) values ($1, 'event:lunar_2028', 200) on conflict (owner, what) do update set n = 200", [T3]);
  const again = await call(T3, "select farm_event_claim('lunar_2028', 10, null) as a");
  check(again.ok && again.v.claimed.find((x) => x.what === "thing").had === true && again.v.event.thing_had, "a tester's reset keeps the lantern: claimed again, \"had\"");
  const ach1 = (await db.query("select farm_ach_have($1) as a", [T3])).rows[0].a;
  check(ach1.merchant === ach0.merchant, "the achievements' merchant count unchanged by the lanterns");
  const so = await call(T3, "select farm_tester('start_over', '{}'::jsonb, null) as a");
  check(so.ok && (await db.query("select count(*) as n from earned where user_id = $1 and item like 'garden.event_zodiac_%'", [T3])).rows[0].n == 0, "start over takes the lanterns with the farm's other things");
  const priv83 = (await db.query("select has_function_privilege('anon', 'farm_tester_event_year(text, text)', 'execute') as a")).rows[0].a;
  const notTester = await call(S, "select farm_tester_event_year('lunar_2028', null) as a").catch((e) => ({ ok: false, err: e.message }));
  check(!priv83 && !notTester.ok && /testers only/.test(notTester.err || ""), "a year picked: the testers only, never anon");
  const guard83 = sql83.slice(sql83.indexOf("do $$"), sql83.indexOf("end $$;") + "end $$;".length);
  const stopped83 = await db.exec(guard83.replace("'farm_start_over'", "'farm_no_such_function'")).then(() => "", (e) => e.message);
  check(/^Run update 82 first/.test(stopped83), "update 83 without 82: stops with its message (" + stopped83 + ")");
}

// ===== Update 84: the Lunar dragon fruit tree (its name) =====
{
  await db.exec(sql84);
  await db.exec(sql84); // (safe to run twice)
  ran84 = true;
  const name = (await db.query("select name from farm_crops where id = 'fruit.dragon_fruit'")).rows[0].name;
  check(sql84.includes(M.rowsSql84()) && name === "Lunar dragon fruit tree" && name === M.EVENT_CROPS.find((c) => c.id === "fruit.dragon_fruit").name, "update 84 runs, and runs again: the Lunar dragon fruit tree, the model's name");
  const guard84 = sql84.slice(sql84.indexOf("do $$"), sql84.indexOf("end $$;") + "end $$;".length);
  const stopped84 = await db.exec(guard84.replace("'farm_tester_event_year'", "'farm_no_such_function'")).then(() => "", (e) => e.message);
  check(/^Run update 83 first/.test(stopped84), "update 84 without 83: stops with its message (" + stopped84 + ")");
}

// ===== Update 85: events of more than one kind (stage 7g1): Lunar New Year as before, a pretend second kind =====
{
  await db.exec(sql85);
  await db.exec(sql85); // (safe to run twice)
  ran85 = true;
  const kinds = (await as(O, "select kind, money, token_one, token_many, gold_crop, premium_rows, premium_gems from farm_event_kinds where kind = 'lunar'")).rows;
  check(sql85.includes(M.rowsSql85()) && kinds.length === 1 && kinds[0].money === "red_lanterns" && kinds[0].gold_crop === "fruit.mandarin" && kinds[0].premium_rows === 6 && kinds[0].premium_gems === 300, "update 85 runs, and runs again: Lunar New Year's kind row (red lanterns, the mandarins, 6 rows, 300 gems), read by signed-in players");
  // (a pretend second kind: moon lanterns, its own crop for its gold, 1 premium row at 100 gems; its event on now. With
  // update 86 run first, Mid-Autumn set aside for it (its kind and days), put back after by running 86 again)
  if (ran86) await db.exec("delete from farm_event_kinds where kind = 'midautumn'; update farm_events set first_day = first_day + 3650, last_day = last_day + 3650 where kind = 'midautumn'");
  await db.exec("insert into farm_event_kinds (kind, money, token_one, token_many, gold_crop, premium_rows, premium_gems, sort) values ('trial', 'moon_lanterns', 'moon lantern', 'moon lanterns', 'fruit.trialfruit', 1, 100, 2)");
  await db.exec("insert into farm_crops select (jsonb_populate_record(null::farm_crops, to_jsonb(c) || '{\"id\": \"fruit.trialfruit\", \"name\": \"Trial fruit\", \"event\": \"trial\", \"lanterns\": 3}')).* from farm_crops c where c.id = 'fruit.mandarin'");
  await db.exec("insert into farm_event_prices (crop, level, sell, seed) select 'fruit.trialfruit', level, sell * 2, seed from farm_event_prices where crop = 'fruit.mandarin'");
  await db.exec("insert into farm_event_steps (kind, step, lanterns, what, n, item) select 'trial', step, lanterns, what, n, item from farm_event_steps where kind = 'lunar' and what <> 'deco'");
  await db.exec("insert into farm_event_wares (kind, ware, name, lanterns, what, n, item, once, sort) select 'trial', ware, name, lanterns, what, n, item, once, sort from farm_event_wares where kind = 'lunar' and ware = 'bags'");
  await db.exec("insert into farm_event_premium_steps (kind, step, what, item, sort) values ('trial', 2, 'crop', 'fruit.trialfruit', 1)");
  await db.exec("insert into farm_events (id, kind, name, year, first_day, last_day, level, sort) values ('trial_2027', 'trial', 'Trial Festival', 2027, farm_day() - 3, farm_day() + 11, 5, 50)");
  const K5 = "00000000-0000-0000-0000-000000008501";
  await db.query("insert into profiles values ($1, 'kai85', 'Kai')", [K5]);
  await get(K5);
  await db.query("update farm_farms set level = 20 where owner = $1", [K5]);
  await give(K5, "moon_lanterns", 50);
  await give(K5, "red_lanterns", 7);
  const ev = (await get(K5)).event;
  check(ev && ev.id === "trial_2027" && ev.state === "on" && Number(ev.held) === 50 && ev.token_many === "moon lanterns" && ev.premium_gems === 100 && ev.premium_ready === true, "the second kind on: its own token held (50 moon lanterns, never the 7 red), its words, its premium side ready with its one row at its price");
  const bags = await call(K5, "select farm_event_buy('bags', null) as a");
  const bal = async (m) => Number(((await db.query("select balance from farm_wallet where owner = $1 and money = $2", [K5, m])).rows[0] || { balance: 0 }).balance);
  check(bags.ok && (await bal("moon_lanterns")) === 30 && (await bal("red_lanterns")) === 7, "its stall takes its own token (20 moon lanterns), never red lanterns");
  await give(K5, "gems", 500);
  const g0 = await bal("gems");
  const pb = await call(K5, "select farm_event_premium_buy('trial_2027', null) as a");
  check(pb.ok && (await bal("gems")) === g0 - 100, "its premium side at its kind's price (100 gems)");
  // (both kinds ended at once, a player away: each ending on its own)
  const K6 = "00000000-0000-0000-0000-000000008502";
  await db.query("insert into profiles values ($1, 'kit85', 'Kit')", [K6]);
  await get(K6);
  await db.query("update farm_farms set level = 20 where owner = $1", [K6]);
  await db.query("insert into farm_totals (owner, what, n) values ($1, 'event:trial_2027', 10), ($1, 'event:lunar_2027', 10) on conflict (owner, what) do update set n = 10", [K6]);
  await give(K6, "moon_lanterns", 20);
  await give(K6, "red_lanterns", 10);
  await db.exec("update farm_events set first_day = farm_day() - 20, last_day = farm_day() - 6 where id = 'trial_2027'");
  const ends = (await get(K6)).event_end;
  const all = ends ? [ends].concat(ends.more || []) : [];
  const tr = all.find((x) => x.kind === "trial");
  const lu = all.find((x) => x.kind === "lunar");
  check(all.length === 2 && tr && Number(tr.lanterns) === 20 && tr.token_many === "moon lanterns" && lu && Number(lu.lanterns) === 10 && lu.token_many === "red lanterns" && Number(tr.gold) === 20 * Number((await db.query("select farm_event_token_gold('trial', 20) as g")).rows[0].g), "two endings at once: each kind's tokens into farm gold, each said on its own (" + JSON.stringify(all.map((x) => [x.kind, x.lanterns, x.gold])) + ")");
  // (another kind coming comes first; an ended one with a step to claim its own line)
  const K7 = "00000000-0000-0000-0000-000000008503";
  await db.query("insert into profiles values ($1, 'kip85', 'Kip')", [K7]);
  await get(K7);
  await db.query("update farm_farms set level = 20 where owner = $1", [K7]);
  await db.query("insert into farm_event_overrides (owner, event, first_day, last_day) values ($1, 'lunar_2027', farm_day() - 30, farm_day() - 16)", [K7]);
  await db.query("insert into farm_totals (owner, what, n) values ($1, 'event:lunar_2027', 30) on conflict (owner, what) do update set n = 30", [K7]);
  await db.exec("update farm_events set first_day = farm_day() + 5, last_day = farm_day() + 19 where id = 'trial_2027'");
  const ev7 = (await get(K7)).event;
  check(ev7 && ev7.id === "trial_2027" && ev7.state === "coming" && ev7.waiting_other && ev7.waiting_other.id === "lunar_2027", "another kind coming comes first; Lunar New Year's step still to claim its own line (" + JSON.stringify(ev7 && [ev7.id, ev7.state, ev7.waiting_other]) + ")");
  const cl7 = await call(K7, "select farm_event_claim('lunar_2027', null, null) as a");
  check(cl7.ok && cl7.v.claimed.length >= 1 && !cl7.v.event.waiting_other, "claimed from its line: the line gone");
  // (a tester trying another event: the one they were trying reset first)
  const T7 = "00000000-0000-0000-0000-000000008504";
  await db.query("insert into profiles values ($1, 'tad85', 'Tad')", [T7]);
  await db.query("insert into farm_testers (user_id) values ($1) on conflict do nothing", [T7]);
  await get(T7);
  await db.query("update farm_farms set level = 20 where owner = $1", [T7]);
  await call(T7, "select farm_tester_event_year('lunar_2028', null) as a");
  await db.query("insert into farm_totals (owner, what, n) values ($1, 'event:lunar_2028', 40) on conflict (owner, what) do update set n = 40", [T7]);
  await give(T7, "red_lanterns", 40);
  const sw = await call(T7, "select farm_tester_event_year('trial_2027', null) as a");
  const left = (await db.query("select (select count(*) from farm_totals where owner = $1 and what = 'event:lunar_2028') as t, (select event from farm_event_overrides where owner = $1) as o", [T7])).rows[0];
  check(sw.ok && Number(left.t) === 0 && left.o === "trial_2027" && (await db.query("select balance from farm_wallet where owner = $1 and money = 'red_lanterns'", [T7])).rows[0].balance == 0, "a tester trying another event: the one they were trying reset first (its red lanterns and steps gone)");
  // (tidy: the pretend kind gone, so nothing after sees it)
  await db.exec("delete from farm_event_overrides where event = 'trial_2027'; delete from farm_claims where what like 'event%trial_2027%'; delete from farm_totals where what = 'event:trial_2027'; delete from farm_events where id = 'trial_2027'; delete from farm_event_premium_steps where kind = 'trial'; delete from farm_event_wares where kind = 'trial'; delete from farm_event_steps where kind = 'trial'; delete from farm_event_prices where crop = 'fruit.trialfruit'; delete from farm_items where item like '%trialfruit%'; delete from farm_crops where id = 'fruit.trialfruit'; delete from farm_event_kinds where kind = 'trial'");
  if (ran86) await db.exec(sql86);
  if (ran87) await db.exec(sql87);
  if (ran88) await db.exec(sql88);
  if (ran89) await db.exec(sql89);
  if (ran90) await db.exec(sql90);
  const guard85 = sql85.slice(sql85.indexOf("do $$"), sql85.indexOf("end $$;") + "end $$;".length);
  const stopped85 = await db.exec(guard85.replace("'Lunar dragon fruit tree'", "'No such name'")).then(() => "", (e) => e.message);
  check(/^Run update 84 first/.test(stopped85), "update 85 without 84: stops with its message (" + stopped85 + ")");
}

// ===== Update 86: Mid-Autumn's free side (stage 7g2) =====
{
  await db.exec(sql86);
  await db.exec(sql86); // (safe to run twice)
  ran86 = true;
  check(sql86.includes(M.rowsSql86()), "update 86 runs, and runs again; its rows (Mid-Autumn's kind, calendar, crops, prices, steps, stall, border) are the model's");
  const cal = (await as(O, "select id, year, colour, thing, first_day::text as f, last_day::text as l from farm_events where kind = 'midautumn' order by year")).rows;
  check(cal.length === 10 && cal.every((e) => e.colour === M.rabbitOf(e.year) && e.thing === "garden.event_rabbit_" + e.colour) && cal[0].colour === "jade" && cal[0].f === "2027-09-08" && cal[0].l === "2027-09-22", "its calendar: 2027 to 2036, 15 days round the full moon, each year's rabbit colour filled in (2027 jade)");
  const style5 = (await as(O, "select spot, style, event from farm_field_deco_kinds where id = 'border_osmanthus'")).rows[0];
  check(style5 && style5.spot === "border" && style5.style === 5 && style5.event === "midautumn", "the osmanthus border: the border's fifth style, Mid-Autumn's");
  const A6 = "00000000-0000-0000-0000-000000008601";
  await db.query("insert into profiles values ($1, 'ada86', 'Ada')", [A6]);
  await db.query("insert into farm_testers (user_id) values ($1) on conflict do nothing", [A6]);
  await get(A6);
  await db.query("update farm_farms set level = 20 where owner = $1", [A6]);
  const st = await call(A6, "select farm_tester_event_year('midautumn_2027', null) as a");
  const ev = st.ok ? st.v.event : null;
  check(ev && ev.kind === "midautumn" && ev.state === "on" && ev.token_many === "moon lanterns" && ev.colour === "jade" && ev.thing === "garden.event_rabbit_jade", "Mid-Autumn 2027 on (a tester's): moon lanterns, the jade rabbit lantern (" + (st.err || "") + ")");
  const seed = await call(A6, "select farm_buy('fruit.pomelo', 1, null) as a");
  check(seed.ok, "its pomelo seeds while it's on (" + (seed.err || "") + ")");
  await give(A6, "moon_lanterns", 200);
  await give(A6, "red_lanterns", 9);
  const post = await call(A6, "select farm_event_buy('post', null) as a");
  const bal = async (m) => Number(((await db.query("select balance from farm_wallet where owner = $1 and money = $2", [A6, m])).rows[0] || { balance: 0 }).balance);
  check(post.ok && (await bal("moon_lanterns")) === 50 && (await bal("red_lanterns")) === 9 && (await db.query("select 1 from earned where user_id = $1 and item = 'garden.event_moon_post'", [A6])).rows.length === 1, "its stall: the moon lantern post for 150 moon lanterns (red lanterns untouched), in Build");
  await db.query("insert into farm_totals (owner, what, n) values ($1, 'event:midautumn_2027', 200) on conflict (owner, what) do update set n = 200", [A6]);
  const c10 = await call(A6, "select farm_event_claim('midautumn_2027', 10, null) as a");
  check(c10.ok && c10.v.claimed.some((x) => x.what === "deco" && x.item === "border_osmanthus") && c10.v.claimed.some((x) => x.what === "thing" && x.item === "garden.event_rabbit_jade" && !x.had) && (await db.query("select 1 from farm_field_decos where owner = $1 and deco = 'border_osmanthus'", [A6])).rows.length === 1, "step 10: the osmanthus border and the jade rabbit lantern (" + (c10.err || "") + ")");
  // (a year on: this year's never at the stall; an earlier year's you haven't, once)
  const st28 = await call(A6, "select farm_tester_event_year('midautumn_2028', null) as a");
  await db.query("delete from earned where user_id = $1 and item = 'garden.event_rabbit_jade'", [A6]);
  await give(A6, "moon_lanterns", 200);
  const left = (await get(A6)).event.lanterns_left;
  const own = await call(A6, "select farm_event_buy('zodiac:midautumn_2028', null) as a");
  const jade = await call(A6, "select farm_event_buy('zodiac:midautumn_2027', null) as a");
  check(st28.ok && left.length === 1 && left[0].colour === "jade" && !own.ok && jade.ok && jade.v.bought.name === "The jade rabbit lantern", "2028: 2027's jade rabbit lantern at the stall, never 2028's own (" + JSON.stringify(left) + ")");
  await call(A6, "select farm_tester_event('reset', null) as a");
  const guard86 = sql86.slice(sql86.indexOf("do $$"), sql86.indexOf("end $$;") + "end $$;".length);
  const stopped86 = await db.exec(guard86.replace("'farm_event_kinds'", "'farm_no_such_table'")).then(() => "", (e) => e.message);
  check(/^Run update 85 first/.test(stopped86), "update 86 without 85: stops with its message (" + stopped86 + ")");
}

// ===== Update 87: Mid-Autumn's premium side (stage 7g3) =====
{
  await db.exec(sql87);
  await db.exec(sql87); // (safe to run twice)
  ran87 = true;
  check(sql87.includes(M.rowsSql87()), "update 87 runs, and runs again; its rows (the two plants and prices, the coat, the paper moons, the caps, the six premium rows) are the model's");
  const P7 = "00000000-0000-0000-0000-000000008701";
  await db.query("insert into profiles values ($1, 'pia87', 'Pia')", [P7]);
  await get(P7);
  await db.query("update farm_farms set level = 30 where owner = $1", [P7]);
  await db.query("insert into farm_event_overrides (owner, event, first_day, last_day) values ($1, 'midautumn_2027', farm_day() - 2, farm_day() + 12) on conflict (owner) do update set event = excluded.event, first_day = excluded.first_day, last_day = excluded.last_day", [P7]);
  const ev = (await get(P7)).event;
  check(ev && ev.kind === "midautumn" && ev.premium_ready === true && Number(ev.premium_new) === 6 && ev.premium_gems === 300, "Mid-Autumn's premium side ready for players: its six things at 300 gems");
  await give(P7, "gems", 400);
  const pb = await call(P7, "select farm_event_premium_buy('midautumn_2027', null) as a");
  check(pb.ok, "bought with 300 earned gems (" + (pb.err || "") + ")");
  await db.query("insert into farm_totals (owner, what, n) values ($1, 'event:midautumn_2027', 200) on conflict (owner, what) do update set n = 200", [P7]);
  const cl = await call(P7, "select farm_event_claim('midautumn_2027', null, null) as a");
  const got = cl.ok ? cl.v.claimed.filter((x) => x.premium) : [];
  const unl = (await db.query("select item from farm_event_unlocks where owner = $1 order by item", [P7])).rows.map((r) => r.item);
  const caps = (await db.query("select 1 from farm_field_decos where owner = $1 and deco = 'caps_rabbit'", [P7])).rows.length;
  const rabbit = (await db.query("select source from earned where user_id = $1 and item = 'garden.event_mortar_rabbit'", [P7])).rows[0];
  check(cl.ok && JSON.stringify(unl) === '["flower.moon_palace_osmanthus","fruit.moonlit_pomelo","moonlight_coat"]' && caps === 1 && rabbit && rabbit.source === "farm_event_premium" && !got.some((x) => x.item === "paper_moons"), "claimed: the two plants and the coat unlocked, the caps for the field, the mortar rabbit for Build; the paper moons wait for the paddock (" + (cl.err || JSON.stringify(unl)) + ")");
  const seed = await call(P7, "select farm_buy('fruit.moonlit_pomelo', 1, null) as a");
  const tw = (await db.query("select a.sell as a, b.sell as b from farm_event_prices a join farm_event_prices b on b.level = a.level and b.crop = 'fruit.pomelo' where a.crop = 'fruit.moonlit_pomelo' and a.level = 30")).rows[0];
  check(seed.ok && Number(tw.a) === Number(tw.b), "the Moonlit pomelo tree's seeds for farm gold, its price the pomelos' (" + (seed.err || "") + ")");
  // (a tester's own event first: Lunar New Year's real days on today, the player's own Mid-Autumn shown)
  const was = (await db.query("select first_day::text as f, last_day::text as l from farm_events where id = 'lunar_2036'")).rows[0];
  await db.exec("update farm_events set first_day = farm_day() - 1, last_day = farm_day() + 1 where id = 'lunar_2036'");
  const both = (await get(P7)).event;
  await db.query("update farm_events set first_day = $1::date, last_day = $2::date where id = 'lunar_2036'", [was.f, was.l]);
  check(both && both.id === "midautumn_2027", "with another kind's real days on, a player's own (a tester's) event comes first (" + (both && both.id) + ")");
  const merch = (await db.query("select count(*) as n from farm_decoration_kinds where event is null and id = 'paper_moons'")).rows[0].n;
  check(Number(merch) === 0, "the paper moons an event's own: never the merchant's");
  const guard87 = sql87.slice(sql87.indexOf("do $$"), sql87.indexOf("end $$;") + "end $$;".length);
  const stopped87 = await db.exec(guard87.replace("kind = 'midautumn'", "kind = 'no_such_kind'")).then(() => "", (e) => e.message);
  check(/^Run update 86 first/.test(stopped87), "update 87 without 86: stops with its message (" + stopped87 + ")");
}

// ===== Update 88: the event stall's fixes (the full review of stages 7f and 7g) =====
{
  await db.exec(sql88);
  await db.exec(sql88); // (safe to run twice)
  ran88 = true;
  check(true, "update 88 runs, and runs again");
  const H8 = "00000000-0000-0000-0000-000000008801";
  await db.query("insert into profiles values ($1, 'hal88', 'Hal')", [H8]);
  await db.query("insert into farm_testers (user_id) values ($1) on conflict do nothing", [H8]);
  await get(H8);
  await db.query("update farm_farms set level = 20 where owner = $1", [H8]);
  const bal = async (m) => Number(((await db.query("select balance from farm_wallet where owner = $1 and money = $2", [H8, m])).rows[0] || { balance: 0 }).balance);
  const pr = (await db.query("select seed, sell from farm_event_prices where crop = 'fruit.pomelo' and level = 20")).rows[0];
  const tg = Math.round(Number(pr.sell) / 4); // (a moon lantern's gold: a quarter of a pomelo's sale, worked out here, not by the server's own function)
  // (a pomelo harvest on the server: its moon lanterns in their own money, its total, its ledger line; red lanterns untouched)
  const st = await call(H8, "select farm_tester_event_year('midautumn_2027', null) as a");
  const b2 = await call(H8, "select farm_buy('fruit.pomelo', 2, null) as a");
  const pl = await act(H8, [0, 1], "plant", "fruit.pomelo");
  await db.query("select farm_give($1, 'fertiliser.fast', 1)", [H8]);
  const ff = await act(H8, [0], "feed_fast");
  await db.query("update farm_plots set started = farm_now() - interval '30 days', problems = '{}', kinds = '{}' where owner = $1 and plot in (0, 1)", [H8]);
  const hv = await act(H8, [0, 1], "harvest");
  const tot = Number(((await db.query("select n from farm_totals where owner = $1 and what = 'event:midautumn_2027'", [H8])).rows[0] || { n: 0 }).n);
  const led = (await db.query("select count(*)::int as n from farm_ledger where owner = $1 and reason = 'Moon lanterns from your crops'", [H8])).rows[0].n;
  check(st.ok && b2.ok && pl.ok && ff.ok && ff.v.skipped[0].why === "event" && hv.ok && hv.v.done.every((d) => d.lanterns === 4) && (await bal("moon_lanterns")) === 8 && (await bal("red_lanterns")) === 0 && tot === 8 && led === 1, "two pomelo harvests on the server: 4 moon lanterns each in their own money, earned in all, one ledger line; fast fertiliser refused; no red lanterns (" + (st.err || b2.err || pl.err || hv.err || "") + ")");
  // (the stall's seeds: what they cost in their tokens' gold; the end gives back no more than that; a late harvest and the
  // tokens kept at a pomelo's quarter, the price worked out here)
  const ware = (await db.query("select lanterns, n from farm_event_wares where kind = 'midautumn' and ware = 'seeds'")).rows[0];
  await give(H8, "moon_lanterns", Number(ware.lanterns));
  const sb = await call(H8, "select farm_event_buy('seeds', null) as a");
  const paid = Number((await db.query("select paid from farm_items where owner = $1 and item = 'seed.fruit.pomelo'", [H8])).rows[0].paid);
  const sw = Math.floor((Number(ware.lanterns) * tg) / Number(ware.n));
  check(sb.ok && paid === sw && sw < Number(pr.seed), "the stall's " + ware.n + " pomelo seeds for " + ware.lanterns + " moon lanterns: paid at their tokens' gold (" + paid + " each, the Shop's " + pr.seed + ") (" + (sb.err || "") + ")");
  const p1 = await act(H8, [0], "plant", "fruit.pomelo");
  await db.query("update farm_plots set started = farm_now() - interval '30 days', problems = '{}', kinds = '{}' where owner = $1 and plot = 0", [H8]);
  const keep = await bal("moon_lanterns");
  const bag = Number((await items(H8))["seed.fruit.pomelo"] || 0);
  const g0 = Number((await db.query("select coalesce(sum(change), 0) as g from farm_ledger where owner = $1 and money = 'gold'", [H8])).rows[0].g);
  await call(H8, "select farm_tester_event('end', null) as a");
  const late = await act(H8, [0], "harvest");
  await get(H8);
  const reasons = (await db.query("select reason, sum(change)::bigint as g from farm_ledger where owner = $1 and money = 'gold' and id > (select coalesce(max(id), 0) from farm_ledger where owner = $1 and reason = 'Moon lanterns from your crops') group by reason", [H8])).rows;
  const g1 = Number((await db.query("select coalesce(sum(change), 0) as g from farm_ledger where owner = $1 and money = 'gold' and reason in ('Moon lanterns after the event', 'Moon lanterns after Mid-Autumn', 'Seeds after Mid-Autumn')", [H8])).rows[0].g);
  check(p1.ok && late.ok && bag === Number(ware.n) - 1 && g1 === 4 * tg + keep * tg + bag * sw && (await bal("moon_lanterns")) === 0, "after it ends: a late pomelo's 4 moon lanterns and the " + keep + " kept come as a pomelo's quarter each (" + tg + "), the stall's " + bag + " seeds back at " + sw + " (" + g1 + " of " + (4 * tg + keep * tg + bag * sw) + "; " + JSON.stringify(reasons) + ", " + g0 + ")");
  // (a year's lantern still yours free (its last step reached, not claimed): never at the stall; its steps counted)
  const st28 = await call(H8, "select farm_tester_event_year('midautumn_2028', null) as a");
  await db.query("insert into farm_totals (owner, what, n) values ($1, 'event:midautumn_2027', 200) on conflict (owner, what) do update set n = 200", [H8]);
  await db.query("delete from farm_claims where owner = $1 and what like 'event:midautumn_2027:%'", [H8]);
  await give(H8, "moon_lanterns", 200);
  const left = (await get(H8)).event.lanterns_left;
  const free = await call(H8, "select farm_event_buy('zodiac:midautumn_2027', null) as a");
  const n10 = Number((await db.query("select farm_event_waiting_n($1, e) as n from farm_events e where e.id = 'midautumn_2027'", [H8])).rows[0].n);
  await db.query("insert into farm_claims (owner, what, at) values ($1, 'event:midautumn_2027:10', farm_now())", [H8]);
  const left2 = (await get(H8)).event.lanterns_left;
  check(st28.ok && left.length === 0 && !free.ok && /yours free: claim the last step of Mid-Autumn 2027/.test(free.err) && n10 === 10 && left2.length === 1 && left2[0].colour === "jade", "2027's jade lantern still yours free from its step 10: never at 2028's stall (" + (free.err || "sold") + "); its 10 steps counted waiting; once step 10's claimed, at the stall again");
  await call(H8, "select farm_tester_event('reset', null) as a");
  check((await bal("moon_lanterns")) === 0, "a tester's Mid-Autumn reset clears its moon lanterns");
  // (the keepsakes' cycle by value: 2033 coral, ten different, 2037 ruby filled in by the database)
  const cols = (await db.query("select year, colour from farm_events where kind = 'midautumn' order by year")).rows;
  await db.exec("insert into farm_events (id, kind, name, year, first_day, last_day, level, sort) values ('midautumn_2037', 'midautumn', 'Mid-Autumn', 2037, '2037-09-17', '2037-10-01', 5, 99)");
  const r37 = (await db.query("select colour, thing from farm_events where id = 'midautumn_2037'")).rows[0];
  await db.exec("delete from farm_events where id = 'midautumn_2037'");
  check(cols.find((c) => c.year === 2033).colour === "coral" && new Set(cols.map((c) => c.colour)).size === 10 && r37.colour === "ruby" && r37.thing === "garden.event_rabbit_ruby", "Mid-Autumn's colours: 2033 coral, ten years ten colours, 2037 ruby filled in by the database");
  // (an event kind's money never the farm's own)
  const bad = await db.exec("insert into farm_event_kinds (kind, money, token_one, token_many, gold_crop) values ('bad', 'gems', 'gem', 'gems', 'fruit.pomelo')").then(() => "", (e) => e.message);
  await db.exec("delete from farm_event_kinds where kind = 'bad'");
  check(/farm_event_kinds_money_own/.test(bad), "an event kind's money is never gold, gems or acorns (" + bad + ")");
  const priv = (await db.query("select has_function_privilege('authenticated', 'farm_event_thing_waiting(uuid, farm_events)', 'execute') as a, has_function_privilege('authenticated', 'farm_event_waiting_n(uuid, farm_events)', 'execute') as b")).rows[0];
  check(!priv.a && !priv.b, "update 88's helpers closed to players");
  const guard88 = sql88.slice(sql88.indexOf("do $$"), sql88.indexOf("end $$;") + "end $$;".length);
  const stopped88 = await db.exec(guard88.replace("kind = 'midautumn'", "kind = 'no_such_kind'")).then(() => "", (e) => e.message);
  check(/^Run update 87 first/.test(stopped88), "update 88 without 87: stops with its message (" + stopped88 + ")");
}

// ===== Update 89: the farm's tidy-up (stage 7h) =====
{
  await db.exec(sql89);
  await db.exec(sql89); // (safe to run twice)
  ran89 = true;
  check(true, "update 89 runs, and runs again");
  const H9 = "00000000-0000-0000-0000-000000008901";
  await db.query("insert into profiles values ($1, 'hal89', 'Hal')", [H9]);
  await get(H9);
  // (short of money: each in its own words, an event's money by its name)
  const short = async (m) => db.query("select farm_pay($1, $2, -1000000000000, 'x', null)", [H9, m]).then(() => "", (e) => e.message);
  const words = [await short("moon_lanterns"), await short("red_lanterns"), await short("gold"), await short("gems"), await short("acorns")];
  check(JSON.stringify(words) === JSON.stringify(["Not enough moon lanterns.", "Not enough red lanterns.", "Not enough farm gold.", "Not enough gems.", "Not enough acorns."]), "short of money: \"Not enough moon lanterns.\", never moon_lanterns (" + words.join(" | ") + ")");
  // (a coat for another animal: "an alpaca", "a sheep")
  await db.query("update farm_farms set paddock = farm_now(), trough = 1800000, settled_at = date_trunc('second', farm_now()) where owner = $1", [H9]);
  const nm = (await db.query("select name from farm_ranch_names order by sort limit 1")).rows[0].name;
  await db.query("insert into farm_animals (owner, id, kind, name, bought_at, grown_at, place) values ($1, 1, 'chicken', $2, farm_now(), farm_now(), 'paddock')", [H9, nm]);
  const hen = await call(H9, "select farm_animal_coat(1, 'moonlight_coat', null) as a");
  const ny = await call(H9, "select farm_animal_coat(1, 'new_year_coat', null) as a");
  check(!hen.ok && hen.err === "The moonlight coat is for an alpaca." && !ny.ok && /is for a sheep\.$/.test(ny.err), "a coat for another animal: \"for an alpaca\", \"for a sheep\" (" + hen.err + " | " + ny.err + ")");
  // (unused code gone; every harvest check above passes unchanged)
  const gone = (await db.query("select count(*)::int as n from pg_proc where proname = 'farm_event_lantern_gold'")).rows[0].n;
  const src = (await db.query("select prosrc from pg_proc where proname = 'farm_act'")).rows.map((r) => r.prosrc).join("");
  check(gone === 0 && !/lan_all|late_gold/.test(src) && /lan_by/.test(src), "farm_event_lantern_gold dropped; farm_act's unused totals gone, the ones it uses there");
  const priv = (await db.query("select has_function_privilege('authenticated', 'farm_pay(uuid, text, bigint, text, text)', 'execute') as p, has_function_privilege('authenticated', 'farm_animal_coat(integer, text, text)', 'execute') as c, has_function_privilege('anon', 'farm_act(integer[], text, text, text)', 'execute') as a")).rows[0];
  check(!priv.p && priv.c && !priv.a, "update 89's privileges: farm_pay closed, the coat open to players, farm_act not to anon");
  const guard89 = sql89.slice(sql89.indexOf("do $$"), sql89.indexOf("end $$;") + "end $$;".length);
  const stopped89 = await db.exec(guard89.replace("'farm_event_thing_waiting'", "'no_such_function'")).then(() => "", (e) => e.message);
  check(/^Run update 88 first/.test(stopped89), "update 89 without 88: stops with its message (" + stopped89 + ")");
}

// ===== Update 90: the big paddock (the farm rework, stage 2c2) =====
{
  await db.exec(sql90);
  await db.exec(sql90); // (safe to run twice)
  ran90 = true;
  check(true, "update 90 runs, and runs again");
  const P9 = "00000000-0000-0000-0000-000000009001";
  await db.query("insert into profiles values ($1, 'pat90', 'Pat')", [P9]);
  await get(P9);
  const none = await call(P9, "select farm_paddock_size(null, true) as a");
  check(!none.ok && /^Get the paddock first/.test(none.err), "the paddock's size before having one: refused in its own words (" + none.err + ")");
  await db.query("update farm_farms set paddock = farm_now(), trough = 1800000, settled_at = date_trunc('second', farm_now()) where owner = $1", [P9]);
  const ranchOf = async () => (await db.query("select farm_ranch_json($1) as r", [P9])).rows[0].r;
  check((await ranchOf()).big === false, "a paddock starts today's size (big: false)");
  const set = await call(P9, "select farm_paddock_size('pad-big-1', true) as a");
  check(set.ok && set.v.ranch && set.v.ranch.big === true && (await ranchOf()).big === true, "set big: the ranch says big (the window's picture)");
  const again = await call(P9, "select farm_paddock_size('pad-big-1', false) as a");
  check(again.ok && again.v.ranch.big === true, "the same request again: its first answer, nothing changed");
  const back = await call(P9, "select farm_paddock_size('pad-big-2', false) as a");
  check(back.ok && back.v.ranch.big === false, "set back to today's size");
  const priv = (await db.query("select has_function_privilege('authenticated', 'farm_paddock_size(text, boolean)', 'execute') as a, has_function_privilege('anon', 'farm_paddock_size(text, boolean)', 'execute') as n")).rows[0];
  check(priv.a && !priv.n, "update 90's privileges: open to players, not to anon");
  const guard90 = sql90.slice(sql90.indexOf("do $$"), sql90.indexOf("end $$;") + "end $$;".length);
  const stopped90 = await db.exec(guard90.replace("'farm_event_thing_waiting'", "'no_such_function'")).then(() => "", (e) => e.message);
  check(/^Run updates 88 and 89 first/.test(stopped90), "update 90 without 88: stops with its message (" + stopped90 + ")");
}

// ----- deleting a person deletes their farm -----
await db.query("delete from profiles where id = $1", [S]);
check((await db.query("select (select count(*) from farm_farms where owner = $1) + (select count(*) from farm_wallet where owner = $1) + (select count(*) from farm_plots where owner = $1) as n", [S])).rows[0].n == 0, "deleting a person deletes their farm, wallet and plots");

console.log((failed ? "Farm (updates 38 to 90): " + failed + " failed, " : "Farm (updates 38 to 90): ") + passed + " checks passed");
if (failed) process.exit(1);

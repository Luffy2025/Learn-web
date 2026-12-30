// A pretend Supabase, kept in memory, for testing the page without the internet
const log = (...a) => (document.getElementById("out").textContent += a.join(" ") + "\n");
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let n = 0;
const uid = () => "00000000-0000-4000-8000-" + String(++n).padStart(12, "0");
const FB = { users: [], me: null, drawings: {}, friendships: [], chats: [], members: [], messages: [], handlers: null, saves: [] };
// Coins, quests and the shop, like supabase/updates/update-31-coins.sql
// (prices and quests copied from there; the counting from FB's own data)
const FAKE_COINS = {
  shop: [["furniture.couch", "thing", "Sofa", 60], ["furniture.couch_pillows", "thing", "Sofa with cushions", 75], ["furniture.armchair", "thing", "Armchair", 40], ["furniture.armchair_pillows", "thing", "Armchair with cushions", 50], ["furniture.bed_single_A", "thing", "Single bed", 50], ["furniture.bed_double_A", "thing", "Double bed", 80], ["furniture.lamp_standing", "thing", "Standing lamp", 30], ["furniture.rug_oval_A", "thing", "Round rug", 25], ["furniture.rug_rectangle_stripes_A", "thing", "Striped rug", 30], ["furniture.cabinet_medium_decorated", "thing", "Cabinet with things", 45], ["furniture.shelf_B_large_decorated", "thing", "Shelf with things", 45], ["city.car_taxi", "thing", "Taxi", 120], ["city.car_police", "thing", "Police car", 120], ["city.watertower", "thing", "Water tower", 150], ["cape.gold", "outfit", "Gold cape", 40], ["cape.red", "outfit", "Red cape", 30], ["cape.mint", "outfit", "Mint cape", 30], ["cape.navy", "outfit", "Navy cape", 30], ["cape.white", "outfit", "White cape", 30], ["cape.rainbow", "outfit", "Rainbow cape", 80], ["hat.gold", "outfit", "Gold hat", 40], ["hat.pink", "outfit", "Pink hat", 30], ["hat.sky", "outfit", "Sky blue hat", 30], ["hat.green", "outfit", "Green hat", 30]].map(([id, kind, name, price]) => ({ id, kind, name, price })),
  quests: [["q.island", "Your own island", "Open My World: your island is made for you.", 25, "once", "worlds", 1], ["q.name_island", "Name your island", "Give it a name of your own (tap its name at the top).", 10, "once", "island_named", 1], ["q.build_island", "Build it up", "Have 50 things on your island (trees count!).", 30, "once", "island_things", 50], ["q.first_drawing", "Your first drawing", "Draw something and save it.", 20, "once", "drawings", 1], ["q.five_drawings", "Five drawings", "Have 5 drawings saved.", 50, "once", "drawings", 5], ["q.first_game", "Make a game", "Make a game of your own in Maker.", 30, "once", "games", 1], ["q.share_game", "Share a game", "Share one of your games with your friends.", 40, "once", "shared_games", 1], ["q.first_friend", "A friend", "Make a friend on Sunrise.", 20, "once", "friends", 1], ["q.three_friends", "Three friends", "Have 3 friends on Sunrise.", 40, "once", "friends", 3], ["q.day_drawing", "Draw today", "Draw something (or change a drawing) today.", 10, "day", "drawn", 1], ["q.day_message", "Say hi today", "Send a message today.", 5, "day", "messages", 1], ["q.day_build", "Build today", "Change something on your island today.", 10, "day", "island_changed", 1], ["q.day_play", "Play a friend's game", "Play one of your friends' games today.", 10, "day", "played_games", 1], ["q.week_drawings", "Three this week", "Make 3 new drawings this week.", 30, "week", "drawings", 3], ["q.week_games", "Game week", "Play 3 of your friends' games this week.", 25, "week", "played_games", 3]].map(([id, name, about, reward, period, measure, goal]) => ({ id, name, about, reward, period, measure, goal })),
  me: () => FB.me.id,
  balance() { return (FB.ledger || []).filter((r) => r.user === FAKE_COINS.me()).reduce((a, r) => a + r.amount, 0); },
  period(p) {
    const d = new Date();
    if (p === "day") { d.setHours(0, 0, 0, 0); return { since: d.getTime(), key: d.toDateString() }; }
    if (p === "week") { d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return { since: d.getTime(), key: "week " + d.toDateString() }; }
    return { since: -Infinity, key: "ever" };
  },
  measure(m, since) {
    const me = FAKE_COINS.me();
    const after = (t) => Date.parse(t || 0) >= since;
    const worlds = (FB.worlds || []).filter((w) => w.owner === me);
    const chunks = (FB.chunks || []).filter((c) => worlds.some((w) => w.id === c.world));
    const drawings = Object.values(FB.drawings).filter((d) => d.owner === me && !d.deleted_at);
    if (m === "worlds") return worlds.length;
    if (m === "island_named") return worlds.filter((w) => w.name !== "My island").length;
    if (m === "island_things") return Math.max(0, ...worlds.map((w) => chunks.filter((c) => c.world === w.id).reduce((a, c) => a + ((c.data && c.data.objects) || []).length, 0)));
    if (m === "island_changed") return chunks.filter((c) => after(c.updated_at)).length;
    if (m === "drawings") return drawings.filter((d) => (d.kind || "drawing") === "drawing" && d.thumbnail && after(d.created_at || d.updated_at)).length;
    if (m === "drawn") return drawings.filter((d) => (d.kind || "drawing") === "drawing" && d.thumbnail && after(d.updated_at)).length;
    if (m === "games") return drawings.filter((d) => d.kind === "maker" && after(d.created_at || d.updated_at)).length;
    if (m === "friends") return FB.friendships.filter((f) => f.status === "accepted" && (f.requester === me || f.addressee === me)).length;
    if (m === "messages") return FB.messages.filter((x) => x.sender === me && after(x.created_at)).length;
    return 0;
  },
  board() {
    return FAKE_COINS.quests.map(function (q) {
      const p = FAKE_COINS.period(q.period);
      return { id: q.id, name: q.name, about: q.about, reward: q.reward, period: q.period, goal: q.goal, progress: Math.min(q.goal, FAKE_COINS.measure(q.measure, p.since)), claimed: (FB.claims || []).some((c) => c.user === FAKE_COINS.me() && c.quest === q.id && c.key === p.key) };
    });
  },
  claim(id) {
    const q = FAKE_COINS.quests.find((x) => x.id === id);
    if (!q) throw new Error("No such quest.");
    const p = FAKE_COINS.period(q.period);
    if (FAKE_COINS.measure(q.measure, p.since) < q.goal) throw new Error("Not done yet.");
    FB.claims = FB.claims || [];
    if (FB.claims.some((c) => c.user === FAKE_COINS.me() && c.quest === id && c.key === p.key)) throw new Error("You've had those coins already.");
    FB.claims.push({ user: FAKE_COINS.me(), quest: id, key: p.key });
    (FB.ledger = FB.ledger || []).push({ user: FAKE_COINS.me(), amount: q.reward, reason: "Quest", ref: id, at: new Date().toISOString() });
    return FAKE_COINS.balance();
  },
  buy(id) {
    const s = FAKE_COINS.shop.find((x) => x.id === id);
    if (!s) throw new Error("That isn't in the shop.");
    FB.inventory = FB.inventory || [];
    if (FB.inventory.some((r) => r.user === FAKE_COINS.me() && r.item === id)) throw new Error("You already have it.");
    const have = FAKE_COINS.balance();
    if (have < s.price) throw new Error("Not enough coins (it costs " + s.price + ", you have " + have + ").");
    (FB.ledger = FB.ledger || []).push({ user: FAKE_COINS.me(), amount: -s.price, reason: "Bought", ref: id, at: new Date().toISOString() });
    FB.inventory.push({ user: FAKE_COINS.me(), item: id });
    return have - s.price;
  },
  // (a shop thing or colour that's new in the saved JSON must be yours)
  refs(j) { const n = {}; const walk = (v) => { if (typeof v === "string") { if (FAKE_COINS.shop.some((s) => s.id === v)) n[v] = (n[v] || 0) + 1; } else if (v && typeof v === "object") Object.values(v).forEach(walk); }; walk(j); return n; },
  check(before, after) {
    const a = FAKE_COINS.refs(after);
    const b = FAKE_COINS.refs(before);
    for (const id of Object.keys(a)) if (a[id] > (b[id] || 0) && !(FB.inventory || []).some((r) => r.user === FAKE_COINS.me() && r.item === id)) throw new Error("That's from the shop (" + id + "): buy it first.");
  },
};

// The farm, like supabase/updates/update-38-farm.sql (tests/sql/garden.mjs tests the real one in Postgres): its sums
// are grow.js's (loaded by a dynamic import: this is a classic script), its rows the numbers model's
// (tests/pages/farm-rows.json: node tools/farm-economy.mjs --json; tests/node/garden.mjs checks it's up to date).
// FB.farmOff: as if update 38 weren't on the server yet; FB.farmShift: the pretend clock moved on (ms); FB.farms[user]
const FAKE_FARM = {
  G: null,
  rows: null,
  async load() {
    if (FB.farmOff) throw new Error("Could not find the function public.farm_get in the schema cache");
    if (!FAKE_FARM.G) FAKE_FARM.G = await import(new URL("js/world/features/garden/grow.js", location.href).href);
    if (!FAKE_FARM.rows) FAKE_FARM.rows = await (await fetch("farm-rows.json")).json();
  },
  now: () => Date.now() + (FB.farmShift || 0),
  day: () => FAKE_FARM.G.farmDay(FAKE_FARM.now()),
  crop: (id) => (id === "fruit.grape" && FAKE_FARM.specialOff() ? FAKE_FARM.rows.special.grape43 : FAKE_FARM.liveCrops().find((c) => c.id === id)), // (before update 48: grapes' old row)
  level: (n) => FAKE_FARM.rows.levels.find((l) => l.level === n),
  farm() {
    FB.farms = FB.farms || {};
    const f = FB.farms[FB.me.id];
    if (!f) throw new Error("Your farm isn't made yet: open it first.");
    return f;
  },
  pay(f, money, change, reason) {
    if (!change) return;
    if ((f.wallet[money] || 0) + change < 0) throw new Error("Not enough " + (money === "gold" ? "farm gold" : ((FAKE_FARM.rows.eventKinds || []).find((k) => k.money === money) || {}).token_many || String(money).replace(/_/g, " ")) + "."); // (update 89: its own word, as the server)
    f.wallet[money] = (f.wallet[money] || 0) + change;
    f.ledger.push({ money, change, reason, at: new Date(FAKE_FARM.now()).toISOString() });
  },
  give(f, item, n) {
    if (n < 0 && (f.items[item] || 0) < -n) throw new Error("You haven't got enough of those.");
    f.items[item] = (f.items[item] || 0) + n;
  },
  count(f, what, n, day) {
    if (day && day >= FAKE_FARM.G.addDays(FAKE_FARM.day(), -7)) {
      f.counts[day] = f.counts[day] || {};
      f.counts[day][what] = (f.counts[day][what] || 0) + n;
    }
    f.totals[what] = (f.totals[what] || 0) + n;
    // (something done on your own farm today: a played day (update 39); opening it, or helping a friend, isn't)
    if (n > 0 && day === FAKE_FARM.day() && ["plant", "tend", "harvest", "feed", "buy", "sell", "exchange", "soil", "feed_fast", "buy_gems", "collect", "trough", "animal"].includes(what)) FAKE_FARM.markDay(f);
  },
  answered: (f, req) => (req && f.requests[req] ? JSON.parse(JSON.stringify(f.requests[req])) : null),
  answer(f, req, a) { if (req) f.requests[req] = JSON.parse(JSON.stringify(a)); return a; },
  growing: (p, c) => (p.cycle > 0 && c.regrow ? c.regrow : c.grow),
  // (a crop started: its problems chosen now, hidden until they come)
  start(p, c, cycle, f) {
    const n = FAKE_FARM.G.problemsFor(cycle > 0 && c.regrow ? c.regrow : c.grow);
    const at = Array.from({ length: n }, () => 0.1 + 0.4 * Math.random()).sort((a, b) => a - b);
    Object.assign(p, { crop: c.id, cycle, started: FAKE_FARM.now(), skip: 0, fed: 0, picked: 0, start_tier: p.tier || 0, fast: false, tricks: [], problems: at.map((x) => ({ at: x, kind: ["dry", "weeds", "bugs"][Math.floor(Math.random() * 3)], fixed: false })) });
    // (update 48: the special plants beside it now give it their powers (never to a special plant))
    p.boosts = f && !FAKE_FARM.specialOff() && c.special !== "plant" && c.special !== "trip" ? FAKE_FARM.boostsAt(f, p.plot) : []; // (update 68: nor travel berries)
  },
  // ----- special plants (update 48: stage S): FB.farmSpecialOff: as if it weren't there (the rows as before: grapes an
  // ordinary crop again, no new columns; no challenges, powers, gifts or plant of the day); FB.farmPlantOfDay: the plant
  // of the day (a crop id, or "real" for grow.js's turn; none by default, so no old test's price depends on the date);
  // f.challenges { crop: { n, kinds, done } }; FB.farmGifts [{ owner, plot, crop, planted_day, friend }] -----
  specialOff: () => Boolean(FB.farmSpecialOff || FAKE_FARM.limitsOn()),
  // ----- the ranch (update 49: stage 5a1): FB.farmRanchOff: as if it weren't there (also with every older switch); f.ranch:
  // { paddock (ms), trough, settled_at, trough_out, animals: [{ id, kind, name, favourite, grown_at, place, progress,
  // goods }] } or null; settled with grow.js's ranchSettle, as update 49's farm_ranch_settle -----
  ranchOff: () => Boolean(FB.farmRanchOff || FAKE_FARM.specialOff()),
  paddockSizeOff: () => Boolean(FB.farmPaddockSizeOff || FAKE_FARM.ranchOff()), // (update 90: the big paddock's flag and call)
  ranchCheck() {
    if (FAKE_FARM.ranchOff()) throw new Error("Could not find the function public.farm_buy_paddock in the schema cache");
  },
  // (update 50 (stage 5a2): FB.farmRanch2Off: before it, only 49's two kinds and no room (also with every older switch);
  // f.ranch.room: the room steps bought (0 to 3))
  ranch2Off: () => Boolean(FB.farmRanch2Off || FAKE_FARM.ranchOff()),
  // (update 51 (stage 5b1): FB.farmAcornsOff: before it, no long grass, no `acorns` in the rows, no giants, no merchant (also
  // with every older switch); FB.farmGiantRoll: the giant roll fixed (0: always, 1: never; none: Math.random); f.giantSince
  // { kind: n }; f.merchant { days, day, visit, crop, next })
  acornsOff: () => Boolean(FB.farmAcornsOff || FAKE_FARM.ranch2Off()),
  // (update 52 (stage 5b2): FB.farmDecosOff: before it, no decorations (also with every older switch); f.decos: the ids
  // had; f.merchant's deco and decoNext: each visit's, fixed when it starts)
  decosOff: () => Boolean(FB.farmDecosOff || FAKE_FARM.acornsOff()),
  decoRows: () => (FAKE_FARM.decosOff() ? [] : FAKE_FARM.rows.ranch.decorations.concat(FAKE_FARM.premium2Off() ? [] : (FAKE_FARM.rows.eventPaddockDecos || []).filter((d) => FAKE_FARM.notMidPrem(d.id)))), // (update 79: and an event's)
  decoAfter(f, after, other) {
    const all = FAKE_FARM.decoRows().filter((d) => !d.event); // (update 79: an event's never the merchant's)
    return FAKE_FARM.G.decoTurn(all.filter((d) => d.level <= f.level), f.decos || [], after, other, all);
  },
  decoCard(f, id) {
    const d = id && !(f.decos || []).includes(id) && FAKE_FARM.decoRows().find((x) => x.id === id);
    return d ? { thing: "deco:" + d.id, deco: d.id, name: d.name, one: d.one, acorns: d.acorns, good: d.good, goods: d.goods } : null;
  },
  // (update 53 (stage M): FB.farmClockOff: before it, 5b1's days (also with every older switch); the merchant by the clock:
  // here 48 hours from `from`, the next FB.merchantGap(visit) hours after it goes (30 when not set); f.merchant's from and
  // until (ms), clock (the visits counted), seen (the visits looked at), visit (the last looked at: its stock fixed);
  // testers: the pretend users named test1 and owner)
  clockOff: () => Boolean(FB.farmClockOff || FAKE_FARM.decosOff()),
  gapOf: (visit) => (typeof FB.merchantGap === "function" ? FB.merchantGap(visit) : 30) * 3600000,
  clockAt(m, at) {
    let from = m.from;
    let until = m.until;
    let clock = m.clock || 0;
    for (let i = 0; at >= until && i < 2000; i++) (from = until + FAKE_FARM.gapOf(clock + 1)), (until = from + 48 * 3600000), clock++;
    return { from, until, clock, here: at >= from && at < until };
  },
  clockStart(f, m) {
    if (m.from !== undefined) return;
    m.from = FAKE_FARM.now();
    m.until = m.from + 48 * 3600000;
    m.clock = m.visit === null || m.visit === undefined ? 0 : m.visit;
    m.seen = m.visit === null || m.visit === undefined ? 0 : m.visit + 1;
  },
  isTester: (u) => Boolean(u && ["test1", "owner"].includes(u.username)),
  // (update 59 (stage A): FB.adminOff before it (implied by the older switches); Sunrise's admin the account named owner;
  // gifts (FB.sunriseGifts: { id, by, to (a user id or null: everyone), what, words, at, back, opened [ids] }) each farm
  // opens at farm_get; big messages (FB.bigMessages: { id, by, to_user, words, at, taken_back, request }; FB.bigReads))
  adminOff: () => Boolean(FB.adminOff || FAKE_FARM.trickRewardsOff()),
  // (update 60 (stage P): FB.farmPickAllOff before it (implied by the older switches): rare, precious, giant and special
  // crops their owner's, giants giving their base, no guard berries; after it every plant picked, guarded ones not)
  pickAllOff: () => Boolean(FB.farmPickAllOff || FAKE_FARM.adminOff()),
  guarded: (p, c, now) => Boolean(!FAKE_FARM.pickAllOff() && p.crop && c && Number(p.guard) > 0 && now < FAKE_FARM.G.ripeAt(p, c) + Number(p.guard) * 3600000),
  hasPaddock: (id) => Boolean(FB.farms && FB.farms[id] && FB.farms[id].ranch),
  isAdmin: (u) => Boolean(u && u.username === "owner" && !FAKE_FARM.adminOff()),
  giftWords(w) {
    const n = w.n || 1;
    const full = (x) => Number(x).toLocaleString("en");
    if (w.money) return full(n) + " " + (w.money === "gold" ? "farm gold" : w.money === "gems" ? (n === 1 ? "gem" : "gems") : n === 1 ? "acorn" : "acorns");
    if (w.item) {
      const it = w.item;
      const base = it.replace(/^seed\./, "").split("~")[0];
      const crop = FAKE_FARM.rows.crops.find((c) => c.id === base);
      const kind = FAKE_FARM.kindsNow().find((k) => k.good === base);
      const nm = it === "bean.golden" ? (n === 1 ? "golden bean" : "golden beans") : it === "fertiliser" ? (n === 1 ? "bag of fertiliser" : "bags of fertiliser") : it === "fertiliser.fast" ? (n === 1 ? "bag of fast fertiliser" : "bags of fast fertiliser") : it.startsWith("goods.") ? (it.endsWith("~giant") ? "giant " : "") + (kind ? kind.good_name.toLowerCase() : it) : it.startsWith("seed.") ? (it.endsWith("~rare") ? "rare " : "") + (crop ? crop.name.toLowerCase() : it) + " seeds" : (it.endsWith("~rare") ? "rare " : "") + (crop ? crop.name.toLowerCase() : it);
      return /^(seed\.|bean\.|fertiliser)/.test(it) ? full(n) + " " + (it.startsWith("seed.") && n === 1 ? nm.replace(/ seeds$/, " seed") : nm) : full(n) + " × " + nm;
    }
    if (w.deco) return (FAKE_FARM.decoRows().find((d) => d.id === w.deco) || { one: "a decoration" }).one;
    if (w.ware) return (FAKE_FARM.wareRows().find((x) => x.id === w.ware) || { one: "a thing for Build" }).one;
    if (w.level) return "up to level " + w.level;
    if (w.merchant) return "the travelling merchant, here now";
    return "a gift";
  },
  openGifts(f, u) {
    const out = { gifts: [], levels: [] };
    const now = FAKE_FARM.now();
    const paddock = () => {
      if (!f.ranch) throw new Error("Get the paddock first: it's in the Shop's Ranch part.");
    };
    for (const g of (FB.sunriseGifts || []).slice().sort((a, b) => a.at - b.at || a.id - b.id)) {
      if (g.back || now - g.at > 30 * 86400000 || (g.opened || []).includes(u.id)) continue;
      if (g.to ? g.to !== u.id : u.made && u.made > g.at) continue;
      const w = g.what;
      let gave = true;
      try {
        if (w.money) FAKE_FARM.pay(f, w.money, w.n, "A gift from Sunrise");
        else if (w.item) {
          if ((f.items[w.item] || 0) + w.n > 1000000) throw new Error("Your warehouse is full of those: sell or use some first.");
          FAKE_FARM.give(f, w.item, w.n);
        } else if (w.deco) {
          paddock();
          gave = !(f.decos || []).includes(w.deco);
          if (gave) f.decos = (f.decos || []).concat(w.deco);
        } else if (w.ware) {
          gave = !FAKE_FARM.wareHad(w.ware) && !(f.ranch && f.ranch.animals.some((a) => a.look === w.ware));
          FAKE_FARM.wareGive(w.ware, "farm_gift");
        } else if (w.level) {
          const need = FAKE_FARM.level(w.level).total - f.xp;
          gave = need > 0;
          if (need > 0) out.levels.push(...FAKE_FARM.addXp(f, need));
        } else if (w.merchant) {
          paddock();
          FAKE_FARM.merchantOpen(f);
          Object.assign(f.merchant, { from: FAKE_FARM.now(), until: FAKE_FARM.now() + 48 * 3600000, clock: (f.merchant.clock || 0) + 1 });
          FAKE_FARM.merchantOpen(f);
        }
        g.opened = (g.opened || []).concat(u.id);
        if (gave) out.gifts.push({ id: g.id, words: g.words, ware: Boolean(w.ware) });
      } catch (e) {
        if (!/warehouse is full|paddock first/.test(e.message)) g.opened = (g.opened || []).concat(u.id); // (else it waits)
      }
    }
    return out;
  },
  bigFor: (m, u) => Boolean(u && !m.taken_back && Date.now() - m.at < 7 * 86400000 && (m.to_user === u.id || (!m.to_user && !(u.made && u.made > m.at)))),
  adminCheck() {
    if (FAKE_FARM.adminOff()) throw new Error("Could not find the function public.sunrise_admin_who in the schema cache");
    if (!FAKE_FARM.isAdmin(FB.me)) throw new Error("That's for Sunrise's admin only.");
  },
  whoOf(target) {
    if (target === "everyone") return { to: null, name: "everyone" };
    if (target && typeof target === "object" && typeof target.user === "string") {
      const u = FB.users.find((x) => x.username === target.user.trim().toLowerCase());
      if (!u) throw new Error("There's nobody called " + target.user.trim().slice(0, 20) + ".");
      return { to: u.id, name: u.username };
    }
    return { to: FB.me.id, name: "me" };
  },
  // (update 55 (stage 5b3a): FB.farmWaresOff before it (implied by the older switches); FB.earned [{ user, item, source }];
  // the merchant's wares (things) in turn, asked for, given through one helper)
  waresOff: () => Boolean(FB.farmWaresOff || FAKE_FARM.clockOff()),
  // (update 56 (stage 5b3b): FB.farmLooksOff before it (implied by farmWaresOff and the older switches): the rare looks,
  // wares of kind `look`: had when an animal has it; given as a young animal of its kind, outside the 30)
  looksOff: () => Boolean(FB.farmLooksOff || FAKE_FARM.waresOff()),
  wareRows: () => (FAKE_FARM.waresOff() ? [] : FAKE_FARM.rows.ranch.wares.filter((x) => x.kind === "thing" || !FAKE_FARM.looksOff())),
  wareHad: (id) => {
    const x = FAKE_FARM.wareRows().find((y) => y.id === id);
    if (x && x.kind === "look") {
      const f = (FB.farms || {})[FB.me.id];
      return Boolean(f && f.ranch && f.ranch.animals.some((a) => a.look === x.id));
    }
    return Boolean(x && (FB.earned || []).some((r) => r.user === FB.me.id && r.item === x.item));
  },
  wareGive(id, source) {
    const x = FAKE_FARM.wareRows().find((y) => y.id === id);
    if (!x) throw new Error("There's nothing like that.");
    if (x.kind === "look") {
      if (FAKE_FARM.wareHad(x.id)) return; // (given twice: still one)
      const f = FAKE_FARM.farm();
      if (!f.ranch) throw new Error("Get the paddock first: it's in the Shop's Ranch part.");
      FAKE_FARM.settle(f);
      const place = f.ranch.animals.filter((a) => a.place === "paddock").length < FAKE_FARM.placesOf(f) ? "paddock" : "meadow";
      const nid = f.ranch.animals.reduce((m, a) => Math.max(m, a.id), 0) + 1;
      const names = FAKE_FARM.rows.ranch.names;
      const name = names.find((n) => !f.ranch.animals.some((a) => a.name === n)) || names[0];
      f.ranch.animals.push({ id: nid, kind: x.item.replace(/^animal\./, ""), name, favourite: !f.ranch.animals.length, grown_at: Math.floor(FAKE_FARM.now() / 1000) + FAKE_FARM.G.RANCH.grow, place, progress: 0, goods: 0, look: x.id });
      return;
    }
    FB.earned = FB.earned || [];
    if (!FB.earned.some((r) => r.user === FB.me.id && r.item === x.item)) FB.earned.push({ user: FB.me.id, item: x.item, source });
  },
  wareAfter(f, after, other) {
    const all = FAKE_FARM.wareRows();
    const had = all.filter((x) => FAKE_FARM.wareHad(x.id)).map((x) => x.id);
    return FAKE_FARM.G.wareTurn(all.filter((x) => x.level <= f.level), had, after, other, all);
  },
  hadWords: (x) => (x.kind === "look" ? FAKE_FARM.G.lookHadWords(x) : "You have the " + x.name.toLowerCase() + " already: it's in Build."),
  wareCard(id, extra) {
    const x = id && !FAKE_FARM.wareHad(id) && FAKE_FARM.wareRows().find((y) => y.id === id);
    return x ? Object.assign({ thing: "ware:" + x.id, ware: x.id, item: x.item, kind: x.kind, name: x.name, one: x.one, acorns: x.acorns, good: x.good, goods: x.goods }, extra || {}) : null;
  },
  // (as update 52 when it runs: a farm already in a visit given that visit's decoration and the next)
  decoFill(f, m) {
    if (FAKE_FARM.decosOff() || m.visit === null || m.visit === undefined || m.deco !== undefined) return;
    m.deco = FAKE_FARM.decoAfter(f, null, null);
    m.decoNext = m.deco ? FAKE_FARM.decoAfter(f, m.deco, m.deco) : null;
  },
  merchantOpen(f) {
    if (FAKE_FARM.acornsOff() || !f.ranch) return;
    const m = (f.merchant = f.merchant || { days: 0, day: null, visit: null, crop: null, next: null });
    FAKE_FARM.decoFill(f, m);
    if (!FAKE_FARM.clockOff()) {
      // (update 53: the clock moved on; a visit looked at for the first time has its stock fixed, the next's too)
      const G = FAKE_FARM.G;
      FAKE_FARM.clockStart(f, m);
      const c = FAKE_FARM.clockAt(m, FAKE_FARM.now());
      if (c.here && m.visit !== c.clock) {
        const k = m.seen || 0;
        m.crop = (m.visit !== null && m.visit !== undefined && m.next) || (G.merchantSeed(k, f.level, FAKE_FARM.liveCrops()) || {}).id || null;
        m.next = (G.merchantSeed(k + 1, f.level, FAKE_FARM.liveCrops()) || {}).id || null;
        m.deco = m.decoNext && !(f.decos || []).includes(m.decoNext) ? m.decoNext : FAKE_FARM.decoAfter(f, m.deco || null, null);
        m.decoNext = m.deco ? FAKE_FARM.decoAfter(f, m.deco, m.deco) : null;
        if (!FAKE_FARM.waresOff()) {
          const askedOk = m.wareAsked && !FAKE_FARM.wareHad(m.wareAsked);
          m.ware = askedOk ? m.wareAsked : m.wareNext && !FAKE_FARM.wareHad(m.wareNext) ? m.wareNext : FAKE_FARM.wareAfter(f, m.ware || null, null);
          m.wareNext = m.ware ? FAKE_FARM.wareAfter(f, m.ware, m.ware) : null;
          m.wareAsked = null;
        }
        m.visit = c.clock;
        m.seen = k + 1;
      }
      // (the 10 minutes after a visit you saw went: kept as it was, so a buy then is still honoured)
      const grace = FAKE_FARM.now() >= m.until && FAKE_FARM.now() < m.until + 600000 && m.visit === m.clock;
      if (!grace) Object.assign(m, { from: c.from, until: c.until, clock: c.clock });
      return;
    }
    if (m.day === FAKE_FARM.day()) return;
    const G = FAKE_FARM.G;
    m.days += 1;
    m.day = FAKE_FARM.day();
    const v = G.merchantVisit(m.days).visit;
    if (m.visit !== v) {
      m.crop = (m.visit === v - 1 && m.next) || (G.merchantSeed(v, f.level, FAKE_FARM.liveCrops()) || {}).id || null;
      m.next = (G.merchantSeed(v + 1, f.level, FAKE_FARM.liveCrops()) || {}).id || null;
      if (!FAKE_FARM.decosOff()) {
        m.deco = m.visit === v - 1 && m.decoNext && !(f.decos || []).includes(m.decoNext) ? m.decoNext : FAKE_FARM.decoAfter(f, m.deco || null, null);
        m.decoNext = m.deco ? FAKE_FARM.decoAfter(f, m.deco, m.deco) : null;
      }
      m.visit = v;
    }
  },
  // (update 68: the merchant's travel berry seed: one each visit, a missed visit's waiting (the visit before by the clock))
  withBerry(f, m) {
    if (!m || FAKE_FARM.tripFoodOff()) return m;
    const bag = FAKE_FARM.rowsNow().tripBags.find((x) => x.level === f.level && x.length === "day");
    const v = Number(m.visit);
    return Object.assign({}, m, { berry: { price: bag ? Number(bag.worth) : 0, had: f.claims.has("berry:" + v), waiting: (v >= 1 && !f.claims.has("berry:" + (v - 1)) ? 1 : 0) + (f.claims.has("berry:" + v) ? 0 : 1) } });
  },
  merchantJson(f, atMs) {
    if (FAKE_FARM.acornsOff()) return undefined;
    if (!f.ranch) return null;
    if (!FAKE_FARM.clockOff()) {
      const G = FAKE_FARM.G;
      const m = f.merchant || { visit: null, seen: 0 };
      const now = atMs === undefined ? FAKE_FARM.now() : atMs;
      const c = m.from === undefined ? { from: now, until: now + 48 * 3600000, clock: m.clock || 0, here: true } : FAKE_FARM.clockAt(m, now);
      const had = f.decos || [];
      const k = m.seen || 0;
      const seenBefore = m.visit !== null && m.visit !== undefined;
      const nextOk = m.decoNext && !had.includes(m.decoNext);
      let crop = null;
      let next = null;
      let deco = null;
      let decoNext = null;
      if (c.here && m.visit === c.clock) (crop = m.crop), (next = m.next), (deco = m.deco), (decoNext = m.decoNext);
      else if (c.here) {
        crop = (seenBefore && m.next) || (G.merchantSeed(k, f.level, FAKE_FARM.liveCrops()) || {}).id;
        next = (G.merchantSeed(k + 1, f.level, FAKE_FARM.liveCrops()) || {}).id;
        deco = nextOk ? m.decoNext : FAKE_FARM.decoAfter(f, m.deco || null, null);
        decoNext = deco ? FAKE_FARM.decoAfter(f, deco, deco) : null;
      } else {
        next = (seenBefore && m.next) || (G.merchantSeed(k, f.level, FAKE_FARM.liveCrops()) || {}).id;
        decoNext = nextOk ? m.decoNext : FAKE_FARM.decoAfter(f, m.deco || null, null);
      }
      const card = (x) => (x ? [{ thing: "rare:" + x, crop: x, acorns: G.MERCHANT.rareAcorns }] : []);
      const out = { day: c.here ? 2 : 3, visit: c.clock, here: c.here, until: c.here ? new Date(c.until).toISOString() : null, stock: card(crop), next: card(next), deco: FAKE_FARM.decoCard(f, deco), deco_next: FAKE_FARM.decoCard(f, decoNext), decos_left: FAKE_FARM.decoRows().filter((d) => !d.event && !had.includes(d.id)).length };
      if (FAKE_FARM.waresOff()) return out;
      // (update 55: the ware, this visit's and the next's (the one asked for first), in fields of their own)
      const asked = m.wareAsked && !FAKE_FARM.wareHad(m.wareAsked) ? m.wareAsked : null;
      const nextOkW = m.wareNext && !FAKE_FARM.wareHad(m.wareNext) ? m.wareNext : null;
      let ware = null;
      let wareNext = null;
      if (c.here && m.visit === c.clock) (ware = m.ware), (wareNext = asked || m.wareNext);
      else if (c.here) (ware = asked || nextOkW || FAKE_FARM.wareAfter(f, m.ware || null, null)), (wareNext = ware ? FAKE_FARM.wareAfter(f, ware, ware) : null);
      else wareNext = asked || nextOkW || FAKE_FARM.wareAfter(f, m.ware || null, null);
      const rowsW = FAKE_FARM.wareRows();
      return Object.assign(out, { ware: FAKE_FARM.wareCard(ware), ware_next: FAKE_FARM.wareCard(wareNext, { asked: wareNext === asked && Boolean(asked) }), wares_left: rowsW.filter((x) => !FAKE_FARM.wareHad(x.id)).length, wares_turn: rowsW.filter((x) => !FAKE_FARM.wareHad(x.id)).map((x) => ({ ware: x.id, name: x.name, level: x.level, kind: x.kind })), ware_asked_now: Boolean(m.wareAsked) && m.wareAskedVisit === m.visit && !(c.here && m.visit !== c.clock) });
    }
    const G = FAKE_FARM.G;
    const m = f.merchant || { days: 0, day: null, visit: null };
    const p = G.merchantDay(m.days, m.day, FAKE_FARM.day());
    const at = G.merchantVisit(p);
    const crop = m.visit === at.visit ? m.crop : m.visit === at.visit - 1 && m.next ? m.next : (G.merchantSeed(at.visit, f.level, FAKE_FARM.liveCrops()) || {}).id; // (a visit not opened yet: the one chosen as next)
    const next = m.visit === at.visit ? m.next : (G.merchantSeed(at.visit + 1, f.level, FAKE_FARM.liveCrops()) || {}).id;
    const card = (c) => (c ? [{ thing: "rare:" + c, crop: c, acorns: G.MERCHANT.rareAcorns }] : []);
    if (FAKE_FARM.decosOff()) return { day: p, visit: at.visit, here: at.here, stock: card(crop), next: card(next) };
    // (update 52: this visit's decoration and the next's, as merchantOpen fixes them; while you haven't got them; in
    // fields of their own (a page from before 5b2 reads every stock item as a rare seed))
    FAKE_FARM.decoFill(f, m);
    const had = f.decos || [];
    const deco = m.visit === at.visit ? m.deco : m.visit === at.visit - 1 && m.decoNext && !had.includes(m.decoNext) ? m.decoNext : FAKE_FARM.decoAfter(f, m.deco || null, null);
    const decoNext = m.visit === at.visit ? m.decoNext : deco ? FAKE_FARM.decoAfter(f, deco, deco) : null;
    return { day: p, visit: at.visit, here: at.here, stock: card(crop), next: card(next), deco: FAKE_FARM.decoCard(f, deco), deco_next: FAKE_FARM.decoCard(f, decoNext), decos_left: FAKE_FARM.decoRows().filter((d) => !d.event && !had.includes(d.id)).length };
  },
  kindsNow: () => (FAKE_FARM.ranchOff() ? [] : (FAKE_FARM.ranch2Off() ? FAKE_FARM.rows.ranch.kinds.slice(0, 2) : FAKE_FARM.rows.ranch.kinds).map((k) => Object.fromEntries(Object.entries(k).filter(([key]) => !(key === "acorns" && FAKE_FARM.acornsOff()) && !(key === "xp" && FAKE_FARM.mosquitoOff()))))), // (update 61: each kind's xp)
  // (update 61 (stage 5c3): FB.farmMosquitoOff before it (implied by the older switches): mosquitoes on friends' animals,
  // each cloud's times on the animal (mosquito_at, mosquito_pulled: whole seconds), a held one at half pace)
  mosquitoOff: () => Boolean(FB.farmMosquitoOff || FAKE_FARM.pickAllOff()),
  grade4Off: () => Boolean(FB.farmGrade4Off || FAKE_FARM.mosquitoOff()), // (update 62 (stage 5d): before it, no grade 4 rows)
  grade5Off: () => Boolean(FB.farmGrade5Off || FAKE_FARM.togetherOff()), // (update 72 (stage 6d): before it, no grade 5 rows)
  // (update 73 (stage 7a): FB.farmAchOff before it (implied by the older switches): no achievements' rows, none in the
  // farm, no claim; each count from the fake's own state, as farm_ach_have; ranch_help and together counted as the
  // server's triggers count them (a friend's brush or wave 1, a feeding its grass; each trip together's landing 1))
  achOff: () => Boolean(FB.farmAchOff || FAKE_FARM.grade5Off()),
  // (update 74 (stage 7b1): FB.farmFieldDecoOff before it (implied by the older switches): no decorations' rows, none in
  // the farm or a friend's view, no buying or showing; f.fieldDecos (ids had), f.fieldShown (spot -> id))
  fieldDecoOff: () => Boolean(FB.farmFieldDecoOff || FAKE_FARM.achOff()),
  // (update 75 (stage 7b2): FB.farmFieldDeco2Off before it (implied by fieldDecoOff): only each spot's first style)
  fieldDeco2Off: () => Boolean(FB.farmFieldDeco2Off || FAKE_FARM.fieldDecoOff()),
  fieldDecoRows: () => (FAKE_FARM.fieldDecoOff() ? [] : (FAKE_FARM.rows.fieldDecos || []).slice(0, FAKE_FARM.fieldDeco2Off() ? 4 : 12).concat(FAKE_FARM.eventOff() ? [] : (FAKE_FARM.rows.eventDecos || []).slice(0, FAKE_FARM.premiumOff() ? 1 : 9).filter((d) => FAKE_FARM.notMid({ event: d.event }) && FAKE_FARM.notMidPrem(d.id)))),
  // (update 76 (stage 7c1): FB.farmEventOff before it (implied by farmFieldDeco2Off): no events' rows, none in the farm,
  // no event crops, steps, stall or testers' dates. The calendar's days by FB.farmShift (the pretend clock moved on);
  // f.eventDays { event, first, last }: a tester's own; f.totals["event:<id>"]: red lanterns earned; f.wallet.red_lanterns)
  eventOff: () => Boolean(FB.farmEventOff || FAKE_FARM.fieldDeco2Off()),
  // (update 78 (stage 7c2a): FB.farmPremiumOff before it (implied by farmEventOff): no premium side, its plants, gate or
  // coats; f.unlocks (items, for good); f.claims "event_premium:<id>", "event:<id>:<step>:p"; FB.farmPremiumReady: as if
  // update 79's last row were there (players may buy it))
  premiumOff: () => Boolean(FB.farmPremiumOff || FAKE_FARM.eventOff()),
  premiumRows: (kind) => (FAKE_FARM.premiumOff() ? [] : (FAKE_FARM.rows.eventPremiumSteps || []).filter((p) => (!kind || p.kind === kind) && !(p.what === "deco" && FAKE_FARM.premium2Off()) && !(p.kind === "midautumn" && FAKE_FARM.midPremOff()))),
  // (update 79 (stage 7c2b): FB.farmPremium2Off before it (implied by farmPremiumOff): no paddock lanterns, the premium
  // side's step 8 row missing (players can't buy it))
  premium2Off: () => Boolean(FB.farmPremium2Off || FAKE_FARM.premiumOff()),
  // (update 80 (stage 7d): FB.farmGrade6Off before it (implied by farmPremium2Off): no grade 6 rows (stage "7d"), no
  // collections 15 and 16 (the event crops' prices above level 70 the model's either way: no test reads them there))
  grade6Off: () => Boolean(FB.farmGrade6Off || FAKE_FARM.premium2Off()),
  // (update 81 (stage 7e): FB.farmGrade7Off before it (implied by farmGrade6Off): no grade 7 rows (stage "7e"), no
  // collections 17 and 18 (the event crops' prices above level 85 the model's either way: no test reads them there))
  grade7Off: () => Boolean(FB.farmGrade7Off || FAKE_FARM.grade6Off()),
  premiumHad(f, p) {
    if (p.what === "crop" || p.what === "coat") return (f.unlocks || []).includes(p.item);
    if (p.what === "field") return (f.fieldDecos || []).includes(p.item);
    if (p.what === "deco") return (f.decos || []).includes(p.item);
    if (p.what === "thing") return (FB.earned || []).some((r) => r.user === FB.me.id && r.item === p.item);
    return false;
  },
  premiumBlocked: (f, kind, step) => FAKE_FARM.premiumRows(kind).some((p) => p.step === step && p.what === "deco" && !(f.ranch && f.ranch.paddock) && !FAKE_FARM.premiumHad(f, p)),
  premiumReady: (kind) => Boolean(FB.farmPremiumReady || FAKE_FARM.isTester(FB.me) || FAKE_FARM.premiumRows(kind).length >= (FAKE_FARM.kindsOff() ? (FAKE_FARM.rows.eventPremium || {}).rows || 6 : FAKE_FARM.eventKindOf(kind).premium_rows)),
  // (update 83 (stage 7f): FB.farmYearOff before it (implied by farmGrade7Off): no animal or lantern on the calendar's
  // rows, none at the last step or the stall, Start it now never takes a year)
  yearOff: () => Boolean(FB.farmYearOff || FAKE_FARM.grade7Off()),
  eventRows: () => (FAKE_FARM.eventOff() ? [] : (FAKE_FARM.rows.events || []).filter(FAKE_FARM.notMid).map((e) => Object.assign({ id: e.id, kind: e.kind, name: e.name, year: e.year, first_day: e.first, last_day: e.last, level: e.level, sort: e.sort }, FAKE_FARM.yearOff() ? {} : { animal: e.animal || null, colour: e.colour || null, thing: e.thing || null }))),
  hasThing: (item) => (FB.earned || []).some((r) => r.user === FB.me.id && r.item === item),
  eventFirst: (f, e) => (f.eventDays && f.eventDays.event === e.id ? f.eventDays.first : e.first_day),
  eventLast: (f, e) => (f.eventDays && f.eventDays.event === e.id ? f.eventDays.last : e.last_day),
  // (farm_event_current: the event on for you today, a tester's own dates first)
  eventNow(f, kind) {
    const d = FAKE_FARM.day();
    const own = (e) => (f.eventDays && f.eventDays.event === e.id && !FAKE_FARM.midPremOff() ? 0 : 1); // (update 87: a tester's own first)
    return FAKE_FARM.eventRows().filter((e) => (!kind || e.kind === kind) && FAKE_FARM.eventFirst(f, e) <= d && d <= FAKE_FARM.eventLast(f, e)).sort((a, b) => own(a) - own(b) || a.sort - b.sort)[0] || null;
  },
  eventPrice: (crop, level) => (FAKE_FARM.rows.eventPrices || []).find((r) => r.crop === crop && r.level === level) || null,
  lanternGold: (level, kind) => Math.round((FAKE_FARM.eventPrice(FAKE_FARM.eventKindOf(kind).gold_crop, level) || { sell: 800 }).sell / 4), // (a quarter of its kind's crop's sale: the mandarin's for Lunar New Year)
  // (update 85 (stage 7g1): FB.farmKindsOff before it (implied by farmYearOff): no kinds' rows, Lunar New Year's words)
  kindsOff: () => Boolean(FB.farmKindsOff || FAKE_FARM.yearOff()),
  // (update 86 (stage 7g2): FB.farmMidAutumnOff before it (implied by farmKindsOff): no Mid-Autumn rows of any sort)
  midOff: () => Boolean(FB.farmMidAutumnOff || FAKE_FARM.kindsOff()),
  notMid: (x) => !FAKE_FARM.midOff() || (x.kind !== "midautumn" && x.event !== "midautumn"),
  // (update 87 (stage 7g3): FB.farmMidPremiumOff before it (implied by farmMidAutumnOff): no Mid-Autumn premium rows,
  // twins, coat, paper moons or caps)
  midPremOff: () => Boolean(FB.farmMidPremiumOff || FAKE_FARM.midOff()),
  MID_PREM: ["fruit.moonlit_pomelo", "flower.moon_palace_osmanthus", "moonlight_coat", "paper_moons", "caps_rabbit"],
  notMidPrem: (id) => !FAKE_FARM.midPremOff() || !FAKE_FARM.MID_PREM.includes(id),
  eventKindOf: (kind) => (FAKE_FARM.rows.eventKinds || []).find((k) => k.kind === kind) || { kind: "lunar", money: "red_lanterns", token_one: "red lantern", token_many: "red lanterns", gold_crop: "fruit.mandarin", premium_rows: 6, premium_gems: 300 },
  moneyOf: (kind) => FAKE_FARM.eventKindOf(kind).money,
  tokenTitle: (kind) => { const t = FAKE_FARM.eventKindOf(kind).token_many; return t.charAt(0).toUpperCase() + t.slice(1); },
  // (update 88: a year's thing still yours free: its last step reached, not claimed (never sold at the stall))
  thingWaiting(f, y) {
    if (FAKE_FARM.stall88Off() || !y.thing) return false;
    const ks = (FAKE_FARM.rows.eventSteps || []).filter((s) => s.kind === y.kind);
    const last = ks.find((s) => s.step === Math.max(...ks.map((x) => x.step)));
    return Boolean(last) && last.lanterns <= (f.totals["event:" + y.id] || 0) && !f.claims.has("event:" + y.id + ":" + last.step);
  },
  stall88Off: () => Boolean(FB.farmStall88Off), // (a server before update 88)
  eventSeeds: (f, kind) => Object.keys(f.items).filter((k) => f.items[k] > 0 && k.startsWith("seed.") && (FAKE_FARM.crop(k.slice(5)) || {}).event === kind).sort(),
  // (farm_event_json: the event on, else coming (14 days ahead), else the newest with a step reached and unclaimed)
  eventJson(f) {
    if (FAKE_FARM.eventOff()) return undefined;
    const d = FAKE_FARM.day();
    const all = FAKE_FARM.eventRows();
    const steps = (k) => (FAKE_FARM.rows.eventSteps || []).filter((s) => s.kind === k);
    let state = "on";
    let e = FAKE_FARM.eventNow(f, null);
    const waitingStep = (x) => (s) => s.lanterns <= (f.totals["event:" + x.id] || 0) && (!f.claims.has("event:" + x.id + ":" + s.step) || (f.claims.has("event_premium:" + x.id) && FAKE_FARM.premiumRows(x.kind).some((p) => p.step === s.step) && !f.claims.has("event:" + x.id + ":" + s.step + ":p") && !FAKE_FARM.premiumBlocked(f, x.kind, s.step)));
    const waiting = (x) => steps(x.kind).some(waitingStep(x));
    // (update 85: another kind coming comes first; one of the same kind waits behind the step still to claim, as before)
    const comeOne = all.filter((x) => x.first_day > d && x.first_day <= FAKE_FARM.G.addDays(d, 14) && !(f.eventDays && f.eventDays.event === x.id)).sort((a, b) => (a.first_day < b.first_day ? -1 : 1))[0] || null;
    const waits = all.filter((x) => FAKE_FARM.eventLast(f, x) < d && waiting(x)).sort((a, b) => (a.first_day < b.first_day ? 1 : -1));
    const waitOne = (comeOne && waits.find((x) => x.kind === comeOne.kind)) || waits[0] || null; // (the coming one's kind first)
    if (!e && waitOne && (!comeOne || comeOne.kind === waitOne.kind || FAKE_FARM.kindsOff())) (state = "ended"), (e = waitOne);
    else if (!e && comeOne) (state = "coming"), (e = comeOne);
    if (!e) return null;
    const mine = (FB.earned || []).filter((r) => r.user === FB.me.id).map((r) => r.item);
    const out = { id: e.id, kind: e.kind, name: e.name, year: e.year, first_day: FAKE_FARM.eventFirst(f, e), last_day: FAKE_FARM.eventLast(f, e), level: e.level, state, open: f.level >= e.level, earned: f.totals["event:" + e.id] || 0, held: f.wallet[FAKE_FARM.moneyOf(e.kind)] || 0, claimed: steps(e.kind).filter((s) => f.claims.has("event:" + e.id + ":" + s.step)).map((s) => s.step), bought: (FAKE_FARM.rows.eventWares || []).filter((w) => w.kind === e.kind && w.once && mine.includes(w.item)).map((w) => w.ware), ...(FAKE_FARM.premiumOff() ? {} : FAKE_FARM.premiumJson(f, e)) };
    if (!FAKE_FARM.kindsOff()) {
      // (update 85: its kind's token words and premium price; another kind's ended one with a step to claim)
      const k = FAKE_FARM.eventKindOf(e.kind);
      const other = all.filter((x) => x.kind !== e.kind && FAKE_FARM.eventLast(f, x) < d && waiting(x)).sort((a, b) => (a.first_day < b.first_day ? 1 : -1))[0] || null;
      Object.assign(out, { token_one: k.token_one, token_many: k.token_many, premium_gems: k.premium_gems, waiting_other: other ? Object.assign({ id: other.id, name: other.name, year: other.year }, FAKE_FARM.stall88Off() ? {} : { waiting: steps(other.kind).filter(waitingStep(other)).length }) : null }); // (update 88: its steps waiting, counted)
    }
    if (FAKE_FARM.yearOff()) return out;
    // (update 83: the year's animal and lantern (had or not); the earlier years' lanterns you haven't, the newest first)
    return Object.assign(out, { animal: e.animal, colour: e.colour || null, thing: e.thing, thing_had: Boolean(e.thing && FAKE_FARM.hasThing(e.thing)), lanterns_left: all.filter((y) => y.kind === e.kind && y.year < e.year && y.thing && y.thing !== e.thing && !FAKE_FARM.hasThing(y.thing) && !FAKE_FARM.thingWaiting(f, y)).sort((a, b) => b.year - a.year).map((y) => ({ id: y.id, year: y.year, animal: y.animal, colour: y.colour || null, thing: y.thing })) });
  },
  premiumJson(f, e) {
    const rows = FAKE_FARM.premiumRows(e.kind);
    return { premium_waiting: [...new Set(rows.filter((p) => FAKE_FARM.premiumBlocked(f, e.kind, p.step)).map((p) => p.step))], premium: f.claims.has("event_premium:" + e.id), premium_claimed: [...new Set(rows.filter((p) => f.claims.has("event:" + e.id + ":" + p.step + ":p")).map((p) => p.step))], premium_had: rows.filter((p) => FAKE_FARM.premiumHad(f, p)).map((p) => p.item), premium_ready: FAKE_FARM.premiumReady(e.kind), premium_new: rows.filter((p) => !FAKE_FARM.premiumHad(f, p)).length, unlocked: (f.unlocks || []).slice().sort() };
  },
  // (farm_event_settle, from farm_get: each ended event you took part in, once: red lanterns left and its seeds into farm gold)
  eventSettle(f) {
    if (FAKE_FARM.eventOff()) return undefined;
    const d = FAKE_FARM.day();
    const all = FAKE_FARM.eventRows();
    const ended = (x) => FAKE_FARM.eventLast(f, x) < d;
    const said = null;
    const byKind = {};
    let lastKind = null;
    for (const e of all.filter(ended).sort((a, b) => (a.first_day < b.first_day ? -1 : 1))) {
      const newest = all.filter((y) => y.kind === e.kind && ended(y)).sort((a, b) => (a.first_day < b.first_day ? 1 : -1))[0];
      if (!((f.totals["event:" + e.id] || 0) > 0 || (FAKE_FARM.eventSeeds(f, e.kind).length && newest.id === e.id))) continue;
      if (FAKE_FARM.eventNow(f, e.kind) || f.claims.has("event_end:" + e.id)) continue; // (the next of its kind on: carried into it)
      f.claims.add("event_end:" + e.id);
      const km = FAKE_FARM.moneyOf(e.kind); // (update 85: its kind's token)
      const held = f.wallet[km] || 0;
      let gold = 0;
      if (held > 0) {
        FAKE_FARM.pay(f, km, -held, FAKE_FARM.tokenTitle(e.kind) + " into farm gold");
        gold = held * FAKE_FARM.lanternGold(f.level, e.kind);
        FAKE_FARM.pay(f, "gold", gold, FAKE_FARM.tokenTitle(e.kind) + " after " + e.name);
      }
      let sgold = 0;
      const seeds = [];
      for (const k of FAKE_FARM.eventSeeds(f, e.kind)) {
        const n = f.items[k];
        FAKE_FARM.give(f, k, -n);
        const now = (FAKE_FARM.eventPrice(k.slice(5), f.level) || { seed: 0 }).seed;
        sgold += n * Math.min((f.paid || {})[k] === undefined ? now : f.paid[k], now); // (no more than was paid)
        seeds.push({ crop: k.slice(5), n });
      }
      if (sgold > 0) FAKE_FARM.pay(f, "gold", sgold, "Seeds after " + e.name);
      // (update 85: each kind's ending on its own; the newest first, another kind's in `more`)
      const o = (byKind[e.kind] = byKind[e.kind] || { lanterns: 0, gold: 0, seeds: [], seed_gold: 0 });
      Object.assign(o, { id: e.id, name: e.name, kind: e.kind, lanterns: o.lanterns + held, gold: o.gold + gold, seeds: o.seeds.concat(seeds), seed_gold: o.seed_gold + sgold }, FAKE_FARM.kindsOff() ? {} : { token_many: FAKE_FARM.eventKindOf(e.kind).token_many, token_one: FAKE_FARM.eventKindOf(e.kind).token_one });
      lastKind = e.kind;
    }
    if (!lastKind) return said;
    const main = byKind[lastKind];
    if (FAKE_FARM.kindsOff()) { delete main.kind; return main; }
    return Object.assign({}, main, { more: Object.keys(byKind).filter((k) => k !== lastKind).map((k) => byKind[k]) });
  },
  // (farm_event_reset (update 85): the premium side's gems back, its kind's tokens, steps, end and dates gone; things kept)
  eventReset(f, e) {
    if (f.claims.has("event_premium:" + e.id)) f.claims.delete("event_premium:" + e.id), FAKE_FARM.pay(f, "gems", FAKE_FARM.eventKindOf(e.kind).premium_gems, "The premium side back (a tester's reset)"); // (update 78)
    delete f.totals["event:" + e.id];
    for (const k of [...f.claims]) if (k.startsWith("event:" + e.id + ":") || k === "event_end:" + e.id) f.claims.delete(k);
    const km = FAKE_FARM.moneyOf(e.kind);
    if (f.wallet[km] > 0) FAKE_FARM.pay(f, km, -f.wallet[km], "Reset by a tester");
    delete f.eventDays;
  },
  fieldJson: (f) => ({ have: FAKE_FARM.fieldDecoRows().filter((k) => (f.fieldDecos || []).includes(k.id)).map((k) => k.id), shown: Object.assign({}, f.fieldShown || {}) }),
  achHave(f, id) {
    const crops = FAKE_FARM.rows.crops;
    const tot = f.totals || {};
    const sumKinds = (ok) => Object.entries(tot).filter(([k]) => k.startsWith("kind:")).reduce((n, [k, v]) => { const c = crops.find((x) => x.id === k.slice(5)); return n + (c && ok(c) ? v : 0); }, 0);
    const found = (ws) => Object.entries(f.found || {}).filter(([k]) => ws.includes(k.split(":")[1])).reduce((n, [, v]) => n + v, 0);
    const things = FAKE_FARM.wareRows().filter((w) => w.kind === "thing").map((w) => w.item);
    const r = FAKE_FARM.rowsNow();
    const places = (r.places || []).filter((pl) => { const cs = (r.postcards || []).filter((q) => q.place === pl.id); return cs.length && cs.every((q) => (f.postcards || {})[q.id]); }).length;
    return {
      harvest30: sumKinds((c) => c.grow >= 1800),
      tasks: [...f.claims].filter((k) => k.startsWith("task:")).length,
      feed: tot.feed || 0,
      kinds: Object.entries(tot).filter(([k, n]) => /^kind:(veg|fruit|flower)\./.test(k) && n > 0).length,
      plots: f.plots,
      soil: f.plotRows.reduce((n, q) => n + (q.tier || 0), 0),
      level: f.level,
      special: Object.values(f.challenges || {}).filter((h) => h.done).length,
      lucky: found(["plump", "glowing", "bountiful", "abundant"]),
      rare: found(["rare"]),
      collections: [...f.claims].filter((k) => /^collection:\d+$/.test(k)).length,
      giant: sumKinds((c) => c.special === "giant"),
      collect: tot.collect || 0,
      grass: (tot["kind:veg.grass"] || 0) + (tot["kind:veg.long_grass"] || 0),
      goods: Object.entries(tot).filter(([k, n]) => k.startsWith("kind:goods.") && n > 0).length,
      merchant: (f.decos || []).filter((id) => !(FAKE_FARM.rows.eventPaddockDecos || []).some((d) => d.id === id)).length + (FB.earned || []).filter((e) => e.user === id && things.includes(e.item)).length,
      trip_hours: tot.trip_hours || 0,
      postcards: Object.keys(f.postcards || {}).length,
      souvenirs: Object.keys(f.souvenirs || {}).length,
      places,
      help: tot.help || 0,
      ranch_help: tot.ranch_help || 0,
      // (different postcards received by swap: the one offering gets `take`, the one asked gets `give`)
      swaps: new Set((FB.farmSwaps || []).filter((w) => w.state === "swapped" && (w.from === id || w.to === id)).map((w) => (w.to === id ? w.give : w.take))).size,
      together: tot.together || 0,
    };
  },
  achJson(f, id) {
    const stars = {};
    for (const k of f.claims) {
      const m = /^ach:(\d+):(\d)$/.exec(k);
      if (m) stars[m[1]] = Math.max(stars[m[1]] || 0, Number(m[2]));
    }
    return { have: FAKE_FARM.achHave(f, id), stars, trophies: (FB.earned || []).filter((e) => e.user === id && /^garden\.trophy_/.test(e.item)).map((e) => e.item).sort() };
  },
  achCount(f, what, n) {
    if (!FAKE_FARM.achOff() && f) f.totals[what] = (f.totals[what] || 0) + n;
  },
  tripsOff: () => Boolean(FB.farmTripsOff || FAKE_FARM.grade4Off()), // (update 63 (stage 6a1): before it, no trips)
  shelfOff: () => Boolean(FB.farmShelfOff || FAKE_FARM.tripsOff()), // (update 65 (stage 6b1): before it, no souvenirs)
  travelOff: () => Boolean(FB.farmTravelOff || FAKE_FARM.shelfOff()), // (update 66 (stage 6b2): before it, no travel crops)
  swapsOff: () => Boolean(FB.farmSwapsOff || FAKE_FARM.travelOff()), // (update 67 (stage 6c1): before it, no swaps)
  tripFoodOff: () => Boolean(FB.farmTripFoodOff || FAKE_FARM.swapsOff()), // (update 68 (stage 6t): before it, the bag and the old finds)
  // (update 52's collect: each animal's goods (giant rolls, acorns, counts); update 70: let go uses it too)
  collectGoods(f, animals) {
    const got = [];
    let total = 0;
    for (const a of (f.ranch ? f.ranch.animals : []).slice().sort((x, y) => x.id - y.id)) {
      if (!a.goods || (animals && !animals.includes(a.id))) continue;
      const kind = FAKE_FARM.kindOf(a.kind);
      const good = kind.good;
      // (update 51: each good rolled giant (1 in 50, the 74th of a kind without one always), its kind's acorns)
      let giants = 0;
      if (!FAKE_FARM.acornsOff()) {
        f.giantSince = f.giantSince || {};
        let since = f.giantSince[a.kind] || 0;
        for (let i = 0; i < a.goods; i++) {
          since += 1;
          const r = typeof FB.farmGiantRoll === "number" ? FB.farmGiantRoll : Math.random();
          const chance = !FAKE_FARM.brushOff() && i < (a.boosted || 0) ? FAKE_FARM.G.BRUSH.chance : FAKE_FARM.G.GIANT_GOOD.chance; // (update 57: the goods made after a brush first, 1 in 25)
          if (since >= FAKE_FARM.G.GIANT_GOOD.sure || r < chance) (giants += 1), (since = 0);
        }
        f.giantSince[a.kind] = since;
      }
      if (a.goods > giants) FAKE_FARM.give(f, good, a.goods - giants);
      let giantFirst = false;
      if (giants) {
        FAKE_FARM.give(f, good + "~giant", giants);
        const each = kind.acorns === undefined || kind.acorns === null ? 1 : Number(kind.acorns);
        if (each > 0) FAKE_FARM.pay(f, "acorns", giants * each, "Giant goods");
        giantFirst = !(f.found || {})[good + ":giant_good"];
        for (let i = 0; i < giants; i++) FAKE_FARM.find(f, good, "giant_good");
      }
      FAKE_FARM.count(f, "kind:" + good, a.goods, null);
      total += a.goods;
      const first = !(f.found || {})[good + ":goods"]; // (each kind of goods' first: a keepsake)
      FAKE_FARM.find(f, good, "goods");
      got.push(Object.assign({ id: a.id, name: a.name, good, n: a.goods, first }, FAKE_FARM.acornsOff() ? {} : { giants, acorns: giants * (kind.acorns === undefined || kind.acorns === null ? 1 : Number(kind.acorns)), giant_first: giantFirst }));
      a.goods = 0;
      a.boosted = 0;
      a.clouded = false; // (update 61: collected: another cloud may come)
    }
    FAKE_FARM.count(f, "collect", total, FAKE_FARM.day());
    return got;
  },
  f1Off: () => Boolean(FB.farmF1Off || FAKE_FARM.tripFoodOff()), // (update 69 (stage F1): before it, one rare seed held at the merchant, the golden promise by plantings, no spare sold)
  // (update 70 (stage F2): before it, buying into the meadow, no Let go, bugs slow, a friend's pull a tenth, the old bale,
  // grapes with no power)
  f2Off: () => Boolean(FB.farmF2Off || FAKE_FARM.f1Off()),
  TK: () => (FAKE_FARM.f2Off() ? FAKE_FARM.G.TRICK_58 : FAKE_FARM.G.TRICK), // (the trick rewards' numbers then)
  // (update 71 (stage 6c2): before it, no trips together: FB.farmTripInvites [{ inviter, invitee, made, declined }],
  // FB.farmTogetherFound [{ owner, place, friend, my_pet, their_pet, at }])
  togetherOff: () => Boolean(FB.farmTogetherOff || FAKE_FARM.f2Off()),
  awayNow: (id) => { const t = ((FB.farms || {})[id] || {}).trip; return Boolean(t && !t.home && t.back > FAKE_FARM.now()); },
  joinBy: (t) => t.started + FAKE_FARM.G.TRIP.joinShare * (t.back - t.started),
  joinGoldOf(f, hours) {
    const day = FAKE_FARM.rowsNow().tripBags.find((x) => x.level === f.level && x.length === "day");
    return FAKE_FARM.G.joinGold(day ? Number(day.worth) : 0, hours);
  },
  invitesFor(me) {
    const now = FAKE_FARM.now();
    const mine = FB.farms[me];
    const r = FAKE_FARM.rowsNow();
    if (!mine || mine.level < FAKE_FARM.G.TRIP.level || !FAKE_FARM.homePet(me) || FAKE_FARM.awayNow(me)) return [];
    return (FB.farmTripInvites || []).filter((i) => i.invitee === me && !i.declined).map((i) => {
      const t = ((FB.farms || {})[i.inviter] || {}).trip;
      const place = t && r.places.find((p) => p.id === t.place);
      if (!t || t.home || t.back <= now || t.with_pet || now > FAKE_FARM.joinBy(t) || !FAKE_FARM.swapOk(me, i.inviter) || !place || place.level > mine.level) return null;
      return { inviter: i.inviter, name: FAKE_FARM.friendName(me, i.inviter), pet: t.pet, place: t.place, place_name: place.name, back_at: new Date(t.back).toISOString(), join_by: new Date(FAKE_FARM.joinBy(t)).toISOString(), gold: FAKE_FARM.joinGoldOf(mine, Math.floor((t.back - now) / 3600000)) };
    }).filter(Boolean);
  },
  liveCrops: () => FAKE_FARM.liveCrops6().filter((c) => !(c.stage === "7d" && FAKE_FARM.grade6Off()) && !(c.stage === "7e" && FAKE_FARM.grade7Off())),
  liveCrops6: () => (FAKE_FARM.grade4Off() ? FAKE_FARM.rows.crops.filter((c) => c.stage !== "5" && c.stage !== "6") : FAKE_FARM.grade5Off() ? FAKE_FARM.rows.crops.filter((c) => c.stage !== "6") : FAKE_FARM.eventOff() ? FAKE_FARM.rows.crops : FAKE_FARM.rows.crops.concat(FAKE_FARM.eventCropRows())), // (update 76: the events' crops)
  eventCropRows: () => (FAKE_FARM.rows.eventCrops || []).filter((c) => (!c.premium || !FAKE_FARM.premiumOff()) && FAKE_FARM.notMid(c) && FAKE_FARM.notMidPrem(c.id)), // (update 78: and the premium plants) // (the crops the server has now: every list and seed chosen from them)
  kindOf: (kind) => FAKE_FARM.kindsNow().find((k) => k.kind === kind),
  placesOf: (f) => FAKE_FARM.G.roomOf(FAKE_FARM.ranch2Off() ? 0 : (f.ranch && f.ranch.room) || 0),
  settle(f) {
    if (!f.ranch || FAKE_FARM.ranchOff()) return;
    const kept = { paddock: f.ranch.paddock, room: f.ranch.room || 0, big: Boolean(f.ranch.big) }; // (the settle's state has no paddock, room or size (update 90): kept)
    if (!FAKE_FARM.mosquitoOff()) for (const a of f.ranch.animals) if (a.half === undefined) Object.assign(a, { half: 0, mosquito_at: null, mosquito_pulled: null, clouded: false }); // (update 61's columns)
    f.ranch = Object.assign(kept, FAKE_FARM.G.ranchSettle(f.ranch, FAKE_FARM.G.kindRates({ kinds: FAKE_FARM.rows.ranch.kinds }), FAKE_FARM.now() / 1000));
  },
  // (update 57: each animal's waiting brush (`brushed`; who only to the owner, "A friend" when they've blocked them) and the
  // goods made after one (`boosted`); before it (FB.farmBrushOff) neither)
  ranchJson: (f, owner, viewer) => (FAKE_FARM.ranchOff() ? undefined : f.ranch ? JSON.parse(JSON.stringify({ paddock: new Date(f.ranch.paddock).toISOString(), trough: f.ranch.trough, settled_at: f.ranch.settled_at, trough_out: f.ranch.trough_out, room: FAKE_FARM.placesOf(f), ...(FAKE_FARM.premiumOff() ? {} : { coats: (f.unlocks || []).filter((u) => (FAKE_FARM.rows.coats || []).some((c) => c.id === u)).sort() }), animals: f.ranch.animals.slice().sort((a, b) => Number(b.favourite) - Number(a.favourite) || a.id - b.id).map((a) => (FAKE_FARM.brushOff() ? Object.fromEntries(Object.entries(a).filter(([k]) => !["brushed_by", "boosted", "brushed"].includes(k))) : Object.assign({}, a, { brushed: Boolean(a.brushed_by), brushed_by: a.brushed_by && (viewer || FB.me.id) === (owner || FB.me.id) ? (FAKE_FARM.blockedBetween(owner || FB.me.id, a.brushed_by) ? "A friend" : FAKE_FARM.name(a.brushed_by)) : null, boosted: a.boosted || 0 }, FAKE_FARM.mosquitoOff() ? {} : { mosquito_at: a.mosquito_at === undefined ? null : a.mosquito_at, mosquito_pulled: a.mosquito_pulled === undefined ? null : a.mosquito_pulled, mosquito_by: a.mosquito_friend && (viewer || FB.me.id) === (owner || FB.me.id) ? (FAKE_FARM.blockedBetween(owner || FB.me.id, a.mosquito_friend) ? "A friend" : FAKE_FARM.name(a.mosquito_friend)) : null, mosquito_mine: Boolean(a.mosquito_friend && a.mosquito_friend === (viewer || FB.me.id)), clouded: Boolean(a.clouded), half: a.half || 0 }))).map((a) => (delete a.mosquito_friend, delete a.mosquito_pay, a)), decorations: FAKE_FARM.decosOff() ? undefined : FAKE_FARM.decoRows().map((d) => d.id).filter((id) => (f.decos || []).includes(id)), brushes: FAKE_FARM.brushOff() ? undefined : true, big: FAKE_FARM.paddockSizeOff() ? undefined : Boolean(f.ranch.big) })) : null),
  brushOff: () => Boolean(FB.farmBrushOff || FAKE_FARM.looksOff()),
  // (update 58 (stage 5c2): FB.farmTrickRewardsOff before it (implied by the older switches): tricks that reward both,
  // their times on the plot (p.tricks: [{ n, at, pulled (ms), kind, friend, pay }]), a held crop slowed)
  trickRewardsOff: () => Boolean(FB.farmTrickRewardsOff || FAKE_FARM.brushOff()),
  cropXp: (c, tier) => Math.round(100 * Number(c.xp) * FAKE_FARM.G.TIERS[Math.max(0, Math.min(FAKE_FARM.G.TIERS.length - 1, tier || 0))].xp) / 100,
  ownerXp: (c, tier) => Math.round(100 * FAKE_FARM.TK().xp * FAKE_FARM.cropXp(c, tier)) / 100,
  ownerGold: (c, pay) => Math.min(Math.round(FAKE_FARM.TK().worth * c.fruit * Number(c.sell)), Math.round(FAKE_FARM.TK().ownerPay * pay)),
  trickGone: (p, x, now) => { const t = x.trick && (p.tricks || []).find((y) => y.n === x.n); return Boolean(t && FAKE_FARM.G.trickState(t, p, FAKE_FARM.crop(p.crop), now) === "gone"); },
  blockedBetween: (a, b) => (FB.blocks || []).some((x) => (x.blocker === a && x.blocked === b) || (x.blocker === b && x.blocked === a)),
  // (update 57: what you've brushed on a farm today, your shares toward a good of your own)
  ranchMe: (me, them) => ({ brushed: (FB.farmBrushes || []).filter((b) => b.owner === them && b.who === me && b.day === FAKE_FARM.day()).map((b) => b.animal).sort((x, y) => x - y), shares: Object.assign({}, (FB.farmShares || {})[me] || {}) }),
  boostsAt(f, plot) {
    const owned = f.plotRows.map((q) => q.plot);
    return FAKE_FARM.G.neighboursOf(plot, owned).map((n) => f.plotRows.find((q) => q.plot === n)).filter((q) => q && q.crop && (FAKE_FARM.f2Off() ? ["fruit", "xp", "luck"] : ["fruit", "xp", "luck", "sell"]).includes((FAKE_FARM.crop(q.crop) || {}).power) && FAKE_FARM.crop(q.crop).special === "plant").map((q) => q.crop);
  },
  plantOfDay(f) {
    if (FAKE_FARM.specialOff() || !FB.farmPlantOfDay) return null;
    if (FB.farmPlantOfDay !== "real") return FB.farmPlantOfDay;
    const c = FAKE_FARM.G.plantOfDay(FAKE_FARM.G.dayNumber(FAKE_FARM.day()), f.level, FAKE_FARM.liveCrops());
    return c ? c.id : null;
  },
  challenge(f, id) {
    f.challenges = f.challenges || {};
    return (f.challenges[id] = f.challenges[id] || { n: 0, kinds: [], done: false });
  },
  // (a harvest counted toward each special plant's challenge open at your level, not done)
  challengeStep(f, c, lucky) {
    for (const k of FAKE_FARM.rows.crops.filter((x) => x.special === "plant" && x.level <= f.level)) {
      const h = FAKE_FARM.challenge(f, k.id);
      if (h.done) continue;
      if (k.challenge === "harvest") h.n++;
      else if (k.challenge === "lucky" && lucky) h.n++;
      else if (k.challenge === "kinds" && !h.kinds.includes(c.id)) (h.kinds.push(c.id), (h.n = h.kinds.length));
      if (h.n >= k.target) h.done = true;
    }
  },
  giftKey: (p) => p.crop + "|" + (p.planted_day || "2000-01-01"),
  giftTaken: (owner, p, me) => (FB.farmGifts || []).some((g) => g.owner === owner && g.plot === p.plot && g.key === FAKE_FARM.giftKey(p) && g.friend === me),
  giftOk: (me, owner, p) => Boolean(p && p.crop && p.plot >= 0 && p.plot <= 23 && owner !== me && (FAKE_FARM.crop(p.crop) || {}).special === "plant" && FAKE_FARM.realFriends(me, owner) && !FAKE_FARM.giftTaken(owner, p, me)),
  // (the day's gift's crop: the newest "once a day" crop that crops once, open at a level)
  daySeed: (level) => FAKE_FARM.liveCrops().filter((c) => c.for_sale && c.rhythm === "day" && c.harvests === 1 && c.level <= level).sort((a, b) => b.level - a.level || a.sort - b.sort)[0],
  empty: (p) => Object.assign(p, { tier: p.tier || 0, start_tier: p.start_tier || 0, crop: null, cycle: 0, started: null, planted_day: null, skip: 0, fed: 0, picked: 0, fast: false, rare: false, golden: false, problems: [], tricks: [], boosts: [] }),
  // (update 44 (stage 4c): FB.farmRareOff: as if it weren't there; FB.farmGolden: golden's roll at planting (a number;
  // none: never golden, so the tests before it stay as they were))
  rare() {
    if (FB.farmRareOff) throw new Error("Could not find the function public.farm_finds in the schema cache");
  },
  rareFrom: (f) => (f.rare_from && f.rare_from > f.made_day ? f.rare_from : f.made_day),
  // (the collections ready to claim: needs met, not claimed)
  // (update 45 (stage 4d): FB.farmPreciousOff: as if it weren't there: the rows without the precious crops and the crops'
  // new columns (special, beans, base, size, one), so the page shows nothing precious and the ninth collection hides)
  // (update 47 (stage L): FAKE_FARM.limitsOn(): as if it weren't there: the old server's daily limits (its own numbers, not
  // grow.js's: tending's and helping's 30 XP a day, 3 fast bags a day), no weeds or bugs sold, no trick prices in the levels)
  OLD: { tendXp: 30, helpXp: 30, fast: 3 },
  // (the old limits: FAKE_FARM.limitsOn(), or any switch playing a server from before update 47 (it needs 39 to 46 first))
  limitsOn: () => Boolean(FB.farmLimitsOn || FB.farmFriendsOff || FB.farmPickingOff || FB.farmInvitesOff || FB.farmSoilOff || FB.farmRareOff || FB.farmPreciousOff || FB.farmGiantsOff),
  // ----- update 63: pet trips (as update 63's functions) -----
  homePet(id) {
    const w = (FB.worlds || []).filter((x) => x.owner === id).sort((a, b) => String(a.created_at || "").localeCompare(String(b.created_at || "")))[0]; // (the oldest: the home island)
    const p = w && w.settings && w.settings.avatar && w.settings.avatar.pet;
    return ["cat", "dog", "bunny"].includes(p) ? p : null;
  },
  tripJson(f, id) {
    const t = f.trip;
    const inv = (FB.farmTripInvites || []).find((i) => i.inviter === id);
    return Object.assign(FAKE_FARM.swapsOff() ? {} : { swaps: true, swaps_waiting: (FB.farmSwaps || []).filter((s) => s.to === id && FAKE_FARM.swapLive(s)).length }, FAKE_FARM.tripFoodOff() ? {} : { food: true, berries: Number(f.items[FAKE_FARM.G.TRIP_FOOD] || 0) }, FAKE_FARM.togetherOff() ? {} : { together: true, invites: FAKE_FARM.invitesFor(id) }, { pet: FAKE_FARM.homePet(id), level: FAKE_FARM.G.TRIP.level, out: t ? { pet: t.pet, length: t.length, started: new Date(t.started).toISOString(), back_at: new Date(t.back).toISOString(), place: t.place, home: t.home, ...(FAKE_FARM.togetherOff() ? {} : { with: t.with_pet && !t.home ? { name: FAKE_FARM.friendName(id, t.with_friend), pet: t.with_pet } : null, invited: inv && !t.home && !t.with_pet && FAKE_FARM.now() <= FAKE_FARM.joinBy(t) ? { name: FAKE_FARM.friendName(id, inv.invitee) } : null }), found: t.cards.filter((c) => c.found && c.card).map((c) => c.card), souvenirs: FAKE_FARM.shelfOff() ? undefined : t.cards.filter((c) => c.found && c.souvenir).map((c) => c.souvenir), seeds: FAKE_FARM.travelOff() ? undefined : t.cards.filter((c) => c.found && c.seeds).map((c) => ({ crop: c.seeds, n: c.n })) } : null });
  },
  snackWorth(it) {
    const r = FAKE_FARM.rowsNow();
    if (/^goods\.[a-z_]{1,30}$/.test(it)) return Number((FAKE_FARM.kindsNow().find((k) => k.good === it && k.sell > 0) || {}).sell || 0) || null;
    if (/^(veg|fruit|flower)\.[a-z_]{1,30}$/.test(it)) { const c = r.crops.find((x) => x.id === it && !x.special && x.sell > 0); return c ? Number(c.sell) : null; }
    return null;
  },
  // (the place and finds rolled at sending: an open place with postcards to find; never a duplicate till all; then spares.
  // Update 65: the finds' rule (GARDEN_FARM_TASKS.md, stage 6b1): a postcard; else a souvenir when one's due (the line:
  // finished places with souvenirs left, by level then sort; the first in line's first at once, then every TRIP.quiet
  // slots with nothing new between); else a spare)
  // (update 68: the product owner's rule: a random open place, everything from it: a random one of its six till all are
  // found (a copy: a spare); then one souvenir a trip; then plain finds (every 4th a spare, the rest its seeds))
  tripRollAt(f, hours, started, atPlace) {
    const r = FAKE_FARM.rowsNow();
    const per = FAKE_FARM.G.TRIP.card;
    const before = f.totals.trip_hours || 0;
    const due = Math.floor((before + hours) / per) - Math.floor(before / per);
    const found = f.postcards || {};
    const sfound = f.souvenirs || {};
    const openPlaces = r.places.filter((p) => p.level <= f.level);
    const place = atPlace ? r.places.find((p) => p.id === atPlace) : FB.farmTripPlace ? openPlaces.find((p) => p.id === FB.farmTripPlace) : openPlaces[Math.floor(Math.random() * openPlaces.length)]; // (a page test may name the place; update 71: a friend's trip's place given)
    if (!place) return { place: null, cards: [] };
    const mine = r.postcards.filter((q) => q.place === place.id);
    const taken = [];
    let souvenir = false;
    let plain = f.totals.trip_plain || 0;
    const cards = [];
    for (let k = 1; k <= due; k++) {
      const slot = Math.floor(before / per) + k;
      const at = started + (slot * per - before) * 3600000;
      if (mine.some((q) => !found[q.id] && !taken.includes(q.id))) {
        const c = mine[Math.floor(Math.random() * mine.length)];
        if (!found[c.id] && !taken.includes(c.id)) taken.push(c.id);
        cards.push({ card: c.id, found: false, at });
        continue;
      }
      const sv = souvenir ? null : (r.souvenirs || []).filter((x) => x.place === place.id && !sfound[x.id]).sort((a, b) => a.sort - b.sort)[0];
      if (sv) {
        souvenir = true;
        cards.push({ souvenir: sv.id, found: false, at });
        continue;
      }
      plain++;
      if (plain % FAKE_FARM.G.TRIP.spareEvery !== 0 && place.crop) {
        f.totals["seeds:" + place.id] = (f.totals["seeds:" + place.id] || 0) + 1;
        cards.push({ seeds: place.crop, n: FAKE_FARM.G.TRIP.packet, found: false, at });
      } else cards.push({ card: mine[Math.floor(Math.random() * mine.length)].id, found: false, at });
    }
    f.totals.trip_plain = plain;
    return { place: place.id, cards };
  },
  tripRoll(f, hours, started) {
    if (!FAKE_FARM.tripFoodOff()) return FAKE_FARM.tripRollAt(f, hours, started);
    const r = FAKE_FARM.rowsNow();
    const per = FAKE_FARM.G.TRIP.card;
    const before = f.totals.trip_hours || 0;
    const due = Math.floor((before + hours) / per) - Math.floor(before / per);
    const found = f.postcards || {};
    const sfound = f.souvenirs || {};
    const openPlaces = r.places.filter((p) => p.level <= f.level);
    const open = r.postcards.filter((q) => openPlaces.some((p) => p.id === q.place));
    const left = open.filter((q) => !found[q.id]);
    const pick = (list) => list[Math.floor(Math.random() * list.length)];
    const shelf = !FAKE_FARM.shelfOff();
    const taken = [];
    const stook = [];
    const line = () => openPlaces.slice().sort((a, b) => a.level - b.level || a.sort - b.sort).find((p) =>
      open.filter((q) => q.place === p.id).every((q) => found[q.id] || taken.includes(q.id)) && (r.souvenirs || []).some((x) => x.place === p.id && !sfound[x.id] && !stook.includes(x.id)));
    // (update 66: the finished place whose seeds you've had fewest of (this trip's too), by level on a tie)
    const had = Object.fromEntries(Object.entries(f.totals).filter(([k]) => /^seeds:/.test(k)).map(([k, n]) => [k.slice(6), n]));
    const seedPlace = () => openPlaces.filter((p) => p.crop && open.filter((q) => q.place === p.id).every((q) => found[q.id] || taken.includes(q.id))).sort((a, b) => (had[a.id] || 0) - (had[b.id] || 0) || a.level - b.level || a.sort - b.sort)[0] || null;
    let place = left.length ? pick(left).place : null;
    if (!place && shelf) place = (line() || {}).id || null;
    if (!place && !FAKE_FARM.travelOff()) place = (seedPlace() || {}).id || null;
    if (!place) place = (pick(open) || {}).place || null;
    let quiet = f.totals.trip_quiet === undefined ? null : f.totals.trip_quiet;
    let plain = f.totals.trip_plain || 0;
    const cards = [];
    for (let k = 1; k <= due; k++) {
      const slot = Math.floor(before / per) + k;
      const at = started + (slot * per - before) * 3600000;
      const fresh = left.filter((q) => !taken.includes(q.id));
      if (fresh.length) {
        const here = fresh.filter((q) => q.place === place);
        const c = pick(here.length ? here : fresh);
        taken.push(c.id);
        quiet = slot;
        cards.push({ card: c.id, found: false, at });
        continue;
      }
      const lp = shelf ? line() : null;
      const none = lp && !(r.souvenirs || []).some((x) => x.place === lp.id && (sfound[x.id] || stook.includes(x.id)));
      if (lp && (quiet === null || slot - quiet >= FAKE_FARM.G.TRIP.quiet || none)) {
        const sv = (r.souvenirs || []).filter((x) => x.place === lp.id && !sfound[x.id] && !stook.includes(x.id)).sort((a, b) => a.sort - b.sort)[0];
        stook.push(sv.id);
        quiet = slot;
        cards.push({ souvenir: sv.id, found: false, at });
        continue;
      }
      plain++;
      // (update 66: every TRIP.spareEvery-th plain find a spare, the rest a packet from the finished place with fewest)
      const sp = !FAKE_FARM.travelOff() && plain % FAKE_FARM.G.TRIP.spareEvery !== 0 ? seedPlace() : null;
      if (sp) {
        had[sp.id] = (had[sp.id] || 0) + 1;
        cards.push({ seeds: sp.crop, n: FAKE_FARM.G.TRIP.packet, found: false, at });
        continue;
      }
      const here = open.filter((q) => q.place === place);
      const c = pick(here.length ? here : open);
      if (!c) break;
      cards.push({ card: c.id, found: false, at });
    }
    if (shelf) {
      if (quiet !== null) f.totals.trip_quiet = quiet;
      f.totals.trip_plain = plain;
    }
    if (!FAKE_FARM.travelOff()) for (const [k, n] of Object.entries(had)) f.totals["seeds:" + k] = n;
    return { place, cards };
  },
  tripFind(f, id, upto, mail) {
    const t = f.trip;
    if (!t || t.home || (mail && t.back <= FAKE_FARM.now())) return { cards: [], souvenirs: [], seeds: [], gems: 0 };
    const r = FAKE_FARM.rowsNow();
    f.postcards = f.postcards || {};
    f.souvenirs = f.souvenirs || {};
    const got = [];
    const sgot = [];
    const pgot = [];
    for (const c of t.cards) if (!c.found && c.at <= upto && !(mail && c.souvenir)) {
      if (c.seeds) {
        // (update 66: a packet: its seeds held, as bought seeds are)
        f.items["seed." + c.seeds] = (f.items["seed." + c.seeds] || 0) + c.n;
        pgot.push({ crop: c.seeds, n: c.n });
      } else if (c.souvenir) {
        // (update 65: a souvenir found (never by mail); a thing earned for Build, decision 0012's farm_trip)
        if (!f.souvenirs[c.souvenir]) f.souvenirs[c.souvenir] = { souvenir: c.souvenir, pet: t.pet, at: new Date(FAKE_FARM.now()).toISOString() };
        const x = (r.souvenirs || []).find((y) => y.id === c.souvenir);
        if (x && x.item) {
          FB.earned = FB.earned || [];
          if (!FB.earned.some((e) => e.user === id && e.item === x.item)) FB.earned.push({ user: id, item: x.item, source: "farm_trip" });
        }
        sgot.push(c.souvenir);
      } else {
        const x = f.postcards[c.card];
        f.postcards[c.card] = x ? Object.assign(x, { n: x.n + 1 }) : { card: c.card, n: 1, pet: t.pet, first_at: new Date(FAKE_FARM.now()).toISOString() };
        got.push(c.card);
      }
      c.found = true;
    }
    let gems = 0;
    if (!FAKE_FARM.swapsOff()) gems = FAKE_FARM.placeGems(f).reduce((n, x) => n + x.gems, 0); // (update 67: every open set, once)
    else for (const p of r.places.filter((pl) => got.some((g) => g.startsWith(pl.id + ".")))) {
      const all = r.postcards.filter((q) => q.place === p.id).every((q) => f.postcards[q.id]);
      if (all && !f.claims.has("place:" + p.id)) {
        f.claims.add("place:" + p.id);
        if (p.gems) FAKE_FARM.pay(f, "gems", p.gems, "A place's postcards"), (gems += p.gems);
      }
    }
    return FAKE_FARM.shelfOff() ? { cards: got, gems } : FAKE_FARM.travelOff() ? { cards: got, souvenirs: sgot, gems } : { cards: got, souvenirs: sgot, seeds: pgot, gems };
  },
  tripLand(f, id) {
    const t = f.trip;
    if (!t || t.home || t.back > FAKE_FARM.now()) return null;
    const r = FAKE_FARM.tripFind(f, id, t.back, false);
    // (update 68: its gold and its rare seed, at home)
    if (t.gold) FAKE_FARM.pay(f, "gold", t.gold, "Your pet's trip");
    if (t.rare) FAKE_FARM.give(f, "seed." + t.rare + "~rare", 1);
    // (update 71: a trip together: the postcard of both, one a place a friend, the newest kept)
    let together = null;
    if (t.with_pet && t.place) {
      FB.farmTogetherFound = (FB.farmTogetherFound || []).filter((g) => !(g.owner === id && g.place === t.place && g.friend === (t.with_friend || null)));
      FB.farmTogetherFound.push({ owner: id, place: t.place, friend: t.with_friend || null, my_pet: t.pet, their_pet: t.with_pet, at: t.back });
      FAKE_FARM.achCount(f, "together", 1);
      together = { place: t.place, name: FAKE_FARM.friendName(id, t.with_friend), pet: t.pet, their_pet: t.with_pet };
    }
    FB.farmTripInvites = (FB.farmTripInvites || []).filter((i) => i.inviter !== id);
    t.home = true;
    t.with_friend = null;
    t.with_pet = null;
    const place = FAKE_FARM.rowsNow().places.find((p) => p.id === t.place);
    return Object.assign({ pet: t.pet, place: t.place, place_name: place ? place.name : null, cards: t.cards.filter((c) => c.card).map((c) => c.card), gems: r.gems }, FAKE_FARM.shelfOff() ? {} : { souvenirs: t.cards.filter((c) => c.souvenir).map((c) => c.souvenir) }, FAKE_FARM.travelOff() ? {} : { seeds: t.cards.filter((c) => c.seeds).map((c) => ({ crop: c.seeds, n: c.n })) }, FAKE_FARM.tripFoodOff() ? {} : { gold: t.gold || 0, rare: t.rare || null }, FAKE_FARM.togetherOff() ? {} : { together });
  },
  // ----- update 67: swaps (as update 67's functions): FB.farmSwaps [{ id, from, to, give, take, made, state, answered,
  // gems_from, gems_to }], FB.farmSwapNos [{ offerer, friend, give, take }], FB.farmSwapBlocks [{ owner, friend }] -----
  swapsCheck(name) {
    if (FAKE_FARM.swapsOff()) throw new Error("Could not find the function public." + name + " in the schema cache");
  },
  swapOk(me, them) {
    const blocked = (FB.blocks || []).some((b) => (b.blocker === me && b.blocked === them) || (b.blocker === them && b.blocked === me));
    const r = FB.restricted || [];
    return Boolean(me && them && me !== them && areFriends(me, them) && FAKE_FARM.realFriends(me, them) && !blocked && !r.includes(me) && !r.includes(them) && (FB.farms || {})[me] && (FB.farms || {})[them] && FAKE_FARM.openToFriends(me) && FAKE_FARM.openToFriends(them));
  },
  friendName(me, them) {
    const blocked = (FB.blocks || []).some((b) => (b.blocker === me && b.blocked === them) || (b.blocker === them && b.blocked === me));
    return them && areFriends(me, them) && !blocked ? FAKE_FARM.name(them) : "a friend";
  },
  swapLive: (s) => s.state === "open" && s.made > FAKE_FARM.now() - FAKE_FARM.G.SWAP.days * 86400000 && FAKE_FARM.swapOk(s.from, s.to) && !(FB.farmSwapBlocks || []).some((b) => b.owner === s.to && b.friend === s.from),
  nOf: (id, card) => Number((((FB.farms[id] || {}).postcards || {})[card] || { n: 0 }).n),
  // (a place's gems: every open place whose postcards are all found and not paid yet)
  placeGems(f) {
    const r = FAKE_FARM.rowsNow();
    const paid = [];
    f.postcards = f.postcards || {};
    for (const p of r.places.filter((pl) => pl.level <= f.level).sort((a, b) => a.level - b.level || a.sort - b.sort)) {
      const cards = r.postcards.filter((q) => q.place === p.id);
      if (!cards.length || !cards.every((q) => f.postcards[q.id]) || f.claims.has("place:" + p.id)) continue;
      f.claims.add("place:" + p.id);
      if (p.gems) FAKE_FARM.pay(f, "gems", p.gems, "A place's postcards");
      paid.push({ place: p.id, gems: p.gems });
    }
    return paid;
  },
  rowsNow() {
    const r00000000000 = FAKE_FARM.grade7Off() ? Object.assign({}, FAKE_FARM.rows, { crops: FAKE_FARM.rows.crops.filter((c) => c.stage !== "7e"), collections: (FAKE_FARM.rows.collections || []).filter((c) => c.n <= 16) }) : FAKE_FARM.rows; // (update 81: grade 7)
    const r0000000000 = FAKE_FARM.grade6Off() ? Object.assign({}, r00000000000, { crops: r00000000000.crops.filter((c) => c.stage !== "7d"), collections: (r00000000000.collections || []).filter((c) => c.n <= 14) }) : r00000000000; // (update 80: grade 6)
    const r000000000 = FAKE_FARM.eventOff() ? r0000000000 : Object.assign({}, r0000000000, { crops: r0000000000.crops.concat(FAKE_FARM.eventCropRows()) }); // (update 76: the events' crops; 78: the premium plants)
    const r00000000 = FAKE_FARM.tripFoodOff() ? Object.assign({}, r000000000, { crops: r000000000.crops.filter((c) => c.special !== "trip") }) : r000000000; // (update 68: travel berries)
    const r0000000 = FAKE_FARM.travelOff() ? Object.assign({}, r00000000, { travelPrices: [], crops: r00000000.crops.filter((c) => c.special !== "travel"), places: (r00000000.places || []).map((p) => Object.assign({}, p, { crop: null })) }) : r00000000; // (update 66: the travel crops)
    const r000000 = FAKE_FARM.shelfOff() ? Object.assign({}, r0000000, { souvenirs: [] }) : r0000000; // (update 65: the souvenirs)
    const r00000 = FAKE_FARM.tripsOff() ? Object.assign({}, r000000, { places: [], postcards: [], tripBags: [] }) : r000000; // (update 63: the trips' rows)
    const r00000g5 = FAKE_FARM.grade5Off() ? Object.assign({}, r00000, { crops: r00000.crops.filter((c) => c.stage !== "6"), collections: (r00000.collections || []).filter((c) => c.n <= 12) }) : r00000; // (update 72: grade 5's crops and collections)
    const r0000 = FAKE_FARM.grade4Off() ? Object.assign({}, r00000g5, { crops: r00000g5.crops.filter((c) => c.stage !== "5") }) : r00000g5; // (update 62: grade 4's crops)
    const r000 = FAKE_FARM.pickAllOff() ? Object.assign({}, r0000, { crops: r0000.crops.filter((c) => c.special !== "guard") }) : r0000; // (update 60: guard berries)
    // (update 49: before it, no grass row)
    const r00 = FAKE_FARM.ranchOff() ? Object.assign({}, r000, { crops: r000.crops.filter((c) => c.special !== "feed") }) : FAKE_FARM.acornsOff() ? Object.assign({}, r000, { crops: r000.crops.filter((c) => c.id !== "veg.long_grass") }) : r000; // (update 51: before it, no long grass)
    // (update 70: before it, grapes with no power)
    const r00f2 = FAKE_FARM.f2Off() ? Object.assign({}, r00, { crops: r00.crops.map((c) => (c.id === "fruit.grape" && c.power === "sell" ? Object.assign({}, c, { power: null, power_n: 0 }) : c)) }) : r00;
    // (update 48: before it, grapes' old row (update 43's) back in its place, no special plants, no new columns)
    const r0 = FAKE_FARM.specialOff() ? Object.assign({}, r00f2, { crops: r00f2.crops.filter((c) => c.special !== "plant").concat([r00f2.special.grape43]).sort((a, b) => a.sort - b.sort).map((c) => Object.fromEntries(Object.entries(c).filter(([k]) => !["power", "power_n", "challenge", "target"].includes(k)))) }) : r00f2;
    const r = FAKE_FARM.limitsOn() ? Object.assign({}, r0, { levels: r0.levels.map((l) => Object.fromEntries(Object.entries(l).filter(([k]) => k !== "trick" && k !== "trick_back"))) }) : FAKE_FARM.trickRewardsOff() ? Object.assign({}, r0, { levels: r0.levels.map((l) => Object.fromEntries(Object.entries(l).filter(([k]) => k !== "trick_back"))) }) : r0; // (update 58: each level's sender's gold back)
    // (update 46 (stage 4e): FB.farmGiantsOff: as if it weren't there: no giants' rows)
    if (!FB.farmPreciousOff) return FB.farmGiantsOff ? Object.assign({}, r, { crops: r.crops.filter((c) => c.special !== "giant") }) : r;
    const crops = r.crops.filter((c) => !c.special).map((c) => Object.fromEntries(Object.entries(c).filter(([k]) => !["special", "beans", "base", "size", "one"].includes(k))));
    return Object.assign({}, r, { crops });
  },
  ready(f) {
    const G = FAKE_FARM.G;
    const harvested = Object.fromEntries(Object.entries(f.totals).filter(([k]) => k.startsWith("kind:")).map(([k, n]) => [k.slice(5), n]));
    const found = [...new Set(Object.keys(f.found || {}).map((k) => k.split(":")[1]))];
    return G.collectionsOf(FAKE_FARM.rowsNow()).filter((c) => G.collectionDone(c, harvested, found).done && !f.claims.has("collection:" + c.n)).map((c) => c.n);
  },
  find(f, crop, what) {
    f.found = f.found || {};
    f.foundAt = f.foundAt || {};
    const k = crop + ":" + what;
    f.found[k] = (f.found[k] || 0) + 1;
    f.foundAt[k] = f.foundAt[k] || new Date(FAKE_FARM.now()).toISOString();
  },
  openRare(f, day) {
    if (f.claims.has("rare:" + day)) return;
    f.claims.add("rare:" + day);
    const c = FAKE_FARM.G.rareCropOf(FAKE_FARM.G.dayNumber(day), f.level, FAKE_FARM.liveCrops());
    FAKE_FARM.give(f, "seed." + c.id + "~rare", 1);
    if (f.level >= FAKE_FARM.G.GOLDEN.beansFrom) FAKE_FARM.give(f, "bean.golden", 1);
  },
  // (update 42 (stage 4a): FB.farmSoilOff: as if it weren't there (no soil, luck or fast fertiliser); FB.farmLuck: luck's
  // roll (a number; none: no luck, so the tests before it stay as they were))
  soil() {
    if (FB.farmSoilOff) throw new Error("Could not find the function public.farm_soil in the schema cache");
  },
  room(f) { return FAKE_FARM.G.roomNow(f.room, f.room_at, FAKE_FARM.level(f.level).room, FAKE_FARM.now()); },
  // ----- friends (update 39): FB.blocks [{ blocker, blocked }], FB.restricted [ids] -----
  // (their home island (their first) not set to "Nobody can visit"; no island: open)
  openToFriends(them) {
    const home = (FB.worlds || []).find((w) => w.owner === them);
    return !home || (home.visitors || "friends") === "friends";
  },
  friendOk(me, them) {
    const blocked = (FB.blocks || []).some((b) => (b.blocker === me && b.blocked === them) || (b.blocker === them && b.blocked === me));
    return Boolean(them) && them !== me && areFriends(me, them) && !blocked && !(FB.restricted || []).includes(me) && FAKE_FARM.openToFriends(them);
  },
  checkFriend(me, them) {
    if (!FAKE_FARM.friendOk(me, them)) throw new Error("That farm isn't open to you.");
    if (!(FB.farms || {})[them]) throw new Error("They haven't started a farm yet.");
    return FB.farms[them];
  },
  name: (id) => { const u = FB.users.find((x) => x.id === id); return u ? u.display_name || u.username : "A friend"; },
  needsHelp(p, now, me) {
    if (!p.crop) return false;
    const prog = FAKE_FARM.G.progressAt(p, FAKE_FARM.crop(p.crop), now);
    const on = !FAKE_FARM.trickRewardsOff();
    return prog < 1 && p.problems.some((x, n) => !x.fixed && x.at <= prog + 1e-9 && (!on || (!FAKE_FARM.trickGone(p, Object.assign({ n }, x), now) && !(x.trick && ((p.tricks || []).find((t) => t.n === n) || {}).friend === me)))); // (update 58: never your own trick; one past its time gone)
  },
  markDay(f) {
    const today = FAKE_FARM.day();
    if (f.played_day === today) return;
    f.played_day = today;
    f.totals.days = (f.totals.days || 0) + 1;
  },
  // (what I did on a friend's farm today: FB.farmFriendDay["me|them|day|what"])
  friendDay(me, them, what, n) {
    FB.farmFriendDay = FB.farmFriendDay || {};
    const k = me + "|" + them + "|" + FAKE_FARM.day() + "|" + what;
    if (n) FB.farmFriendDay[k] = (FB.farmFriendDay[k] || 0) + n;
    return FB.farmFriendDay[k] || 0;
  },
  helpXpLeft(me) {
    const today = FAKE_FARM.day();
    const used = Object.entries(FB.farmFriendDay || {}).filter(([k]) => k.startsWith(me + "|") && k.endsWith("|" + today + "|help_xp")).reduce((a, [, n]) => a + n, 0);
    return Math.max(0, FAKE_FARM.OLD.helpXp - used);
  },
  log(f, who, what, n) {
    f.log = (f.log || []).filter((x) => Date.parse(x.at) > FAKE_FARM.now() - 7 * 86400000);
    f.log.push({ who, what, plot: null, crop: null, n: n || 1, at: new Date(FAKE_FARM.now()).toISOString(), kind: null });
  },
  // (update 47: you have a real friend (not blocked): the Shop sells weeds and bugs)
  anyRealFriend(me) {
    const blocked = (id) => (FB.blocks || []).some((b) => (b.blocker === me && b.blocked === id) || (b.blocker === id && b.blocked === me));
    return FB.friendships.some((x) => x.status === "accepted" && (x.requester === me || x.addressee === me) && !blocked(x.requester === me ? x.addressee : x.requester) && FAKE_FARM.realFriends(me, x.requester === me ? x.addressee : x.requester));
  },
  // (a friend's farm as a friend sees it: as farm_visit_json)
  visitJson(me, them) {
    const f = FB.farms[them];
    const full = FAKE_FARM.json(f);
    const now = FAKE_FARM.now();
    const s = FAKE_FARM.settingsOf(them);
    const open = FAKE_FARM.realFriends(me, them);
    const plots = full.plots.map((q) => {
      const p = f.plotRows.find((x) => x.plot === q.plot);
      const gift = !FAKE_FARM.specialOff() && p.crop && (FAKE_FARM.crop(p.crop) || {}).special === "plant" ? { gift: { can: FAKE_FARM.giftOk(me, them, p), taken: FAKE_FARM.giftTaken(them, p, me) } } : {}; // (update 48)
      return p.crop ? Object.assign({}, q, { pick: { can: open && FAKE_FARM.pickable(me, them, p, now), mine: (FB.farmPicks || []).some((k) => k.owner === them && k.plot === p.plot && k.started === p.started && k.friend === me && k.n > 0), spotted: (FB.farmPicks || []).some((k) => k.owner === them && k.plot === p.plot && k.started === p.started && k.friend === me && !k.n), guarded: FAKE_FARM.guarded(p, FAKE_FARM.crop(p.crop), now) } }, gift) : q;
    });
    if (FB.farmPickingOff) return JSON.parse(JSON.stringify({ now: full.now, day: full.day, friend: { id: them, name: FAKE_FARM.name(them), level: f.level, plots: f.plots, home: ((FB.worlds || []).find((w) => w.owner === them) || {}).id || null }, plots: full.plots, help_xp_left: FAKE_FARM.helpXpLeft(me), thanked: FAKE_FARM.friendDay(me, them, "thanks", 0) > 0 }));
    return JSON.parse(JSON.stringify({ now: full.now, day: full.day, friend: { id: them, name: FAKE_FARM.name(them), level: f.level, plots: f.plots, home: ((FB.worlds || []).find((w) => w.owner === them) || {}).id || null, guarded: FAKE_FARM.dogGuards(them), tricks_ok: FAKE_FARM.tricksOk(me, them) }, plots, help_xp_left: FAKE_FARM.limitsOn() ? FAKE_FARM.helpXpLeft(me) : undefined, thanked: FAKE_FARM.friendDay(me, them, "thanks", 0) > 0, real: FAKE_FARM.realFriends(me, them), ranch: FAKE_FARM.ranchJson(f, them, me), ranch_me: FAKE_FARM.brushOff() ? undefined : FAKE_FARM.ranchMe(me, them), field_decos: FAKE_FARM.fieldDecoOff() ? undefined : { shown: Object.assign({}, f.fieldShown || {}) } }));
  },
  addXp(f, gained) {
    const reached = [];
    if (gained <= 0) return reached;
    f.xp = Math.round((f.xp + gained) * 100) / 100;
    for (const l of FAKE_FARM.rows.levels) {
      if (l.level <= f.level || l.total > f.xp) continue;
      FAKE_FARM.pay(f, "gold", l.gold, "Level " + l.level);
      FAKE_FARM.pay(f, "gems", l.gems, "Level " + l.level);
      f.level = l.level;
      const sets = FAKE_FARM.swapsOff() ? [] : FAKE_FARM.placeGems(f); // (update 67: a place whose postcards were all found already)
      reached.push(Object.assign({ level: l.level, gold: l.gold, gems: l.gems }, sets.length ? { places: sets } : {}));
    }
    return reached;
  },
  mainProgress(f, t) {
    if (t.what === "level") return f.level;
    if (t.what === "plots") return f.plots;
    if (t.what === "kinds") return Object.keys(f.totals).filter((k) => /^kind:(veg|fruit|flower)\./.test(k) && f.totals[k] > 0).length; // (update 49: crops only, never an animal's goods)
    return f.totals[t.what] || 0;
  },
  // ----- picking, tricks, the rest switch, dogs (update 40): FB.farmPicks [{ owner, plot, started, friend, n }];
  // FB.farmRoll: the dog's roll (a number; none: Math.random()); FB.farmPickingOff: as if update 40 weren't there. A
  // friendship without an accepted_at counts as an old one -----
  settingsOf(id) {
    const f = FB.farms[id];
    f.settings = f.settings || { dog: 0, food_until: null };
    f.dogs = f.dogs || [];
    return f.settings;
  },
  realFriends(me, them) {
    const fr = FB.friendships.find((x) => x.status === "accepted" && ((x.requester === me && x.addressee === them) || (x.requester === them && x.addressee === me)));
    const at = fr && fr.accepted_at ? Date.parse(fr.accepted_at) : 0;
    const days = (id) => ((FB.farms[id] && FB.farms[id].totals.days) || 0);
    return Boolean(fr) && at <= FAKE_FARM.now() - FAKE_FARM.G.REAL_FRIEND_DAYS * 86400000 && days(me) >= FAKE_FARM.G.REAL_PLAYED_DAYS && days(them) >= FAKE_FARM.G.REAL_PLAYED_DAYS;
  },
  dogGuards(id) {
    const s = FAKE_FARM.settingsOf(id);
    return s.dog > 0 && Boolean(s.food_until > FAKE_FARM.now()) && FB.farms[id].dogs.includes(s.dog);
  },
  tricksOk(me, them) {
    return FAKE_FARM.realFriends(me, them);
  },
  cared: (p, c) => FAKE_FARM.G.cropBase(c, FB.farmSoilOff ? 0 : p.tier || 0, p.problems.filter((x) => !x.fixed && !(x.trick && !FAKE_FARM.trickRewardsOff())).length), // (update 58: a trick never loses fruit)
  ate: (p, c) => (FAKE_FARM.f2Off() ? 0 : FAKE_FARM.G.bugAte(FAKE_FARM.cared(p, c), FAKE_FARM.G.bugShareOf(p, c))), // (update 70: eating bugs)
  base: (p, c) => FAKE_FARM.cared(p, c) - FAKE_FARM.ate(p, c),
  // (picks a crop has had: at most PICKS_CROP (per plant, not per day: the product owner))
  timesPicked: (owner, p) => (FB.farmPicks || []).filter((k) => k.owner === owner && k.plot === p.plot && k.started === p.started).length,
  pickable(me, owner, p, now) {
    const all = !FAKE_FARM.pickAllOff(); // (update 60: every plant, but one kept by the old rule, a guarded one, grass for a picker with no paddock)
    if (!all && p.rare && !FB.farmRareOff) return false; // (update 44: a rare crop is never picked)
    if (!all && !FB.farmPreciousOff && (FAKE_FARM.crop(p.crop) || {}).special) return false; // (update 45: nor a precious one)
    if (!p.crop) return false;
    const c = FAKE_FARM.crop(p.crop);
    if (all && (p.own_only || FAKE_FARM.guarded(p, c, now) || (c.special === "feed" && !FAKE_FARM.hasPaddock(me)))) return false;
    const n = FAKE_FARM.G.pickOf(FAKE_FARM.base(p, c), p.picked || 0);
    return FAKE_FARM.G.progressAt(p, c, now) >= 1 && !(FB.farmPicks || []).some((k) => k.owner === owner && k.plot === p.plot && k.started === p.started && k.friend === me) && FAKE_FARM.timesPicked(owner, p) < FAKE_FARM.G.PICKS_CROP && n > 0;
  },
  daySum(me, what) {
    const today = FAKE_FARM.day();
    return Object.entries(FB.farmFriendDay || {}).filter(([k]) => k.startsWith(me + "|") && k.endsWith("|" + today + "|" + what)).reduce((a, [, n]) => a + n, 0);
  },
  settingsJson(me) {
    const s = FAKE_FARM.settingsOf(me);
    return { dog: s.dog, food_until: s.food_until ? new Date(s.food_until).toISOString() : null };
  },
  picking() {
    if (FB.farmPickingOff) throw new Error("Could not find the function public.farm_pick in the schema cache");
  },
  // (the farm as the page sees it: as farm_json)
  json(f) {
    const G = FAKE_FARM.G;
    const now = FAKE_FARM.now();
    const today = FAKE_FARM.day();
    const days = G.savedDays(f.made_day, today);
    const t = FAKE_FARM.rows.main.find((m) => m.n === f.main);
    const id = Object.keys(FB.farms).find((k) => FB.farms[k] === f);
    FAKE_FARM.settingsOf(id);
    const iso = (ms) => (ms === null || ms === undefined ? null : new Date(ms).toISOString());
    return JSON.parse(JSON.stringify({
      now: iso(now), day: today,
      farm: { level: f.level, xp: f.xp, plots: f.plots, main: f.main, made_day: f.made_day, room: Math.floor(FAKE_FARM.room(f) * 100) / 100, room_day: FAKE_FARM.level(f.level).room },
      wallet: Object.assign({}, f.wallet),
      items: Object.fromEntries(Object.entries(f.items).filter(([, n]) => n > 0)),
      plots: f.plotRows.map((p) => {
        const soil = FB.farmSoilOff ? {} : { tier: p.tier || 0 };
        if (!p.crop) return Object.assign({ plot: p.plot, crop: null }, soil);
        const c = FAKE_FARM.crop(p.crop);
        const prog = G.progressAt(p, c, now);
        const owner = Object.keys(FB.farms).find((k) => FB.farms[k] === f);
        const viewer = FB.me && FB.me.id;
        return Object.assign({ plot: p.plot, crop: p.crop, cycle: p.cycle, started: iso(p.started), skip: p.skip, fed: p.fed, problems: p.problems.map((x, n) => Object.assign({ n }, x)).filter((x) => x.at <= prog + 1e-9 && (FAKE_FARM.trickRewardsOff() || !FAKE_FARM.trickGone(p, x, now))) }, FB.farmSoilOff ? {} : { tier: p.tier || 0, start_tier: p.start_tier || 0, fast: Boolean(p.fast) }, FB.farmRareOff ? {} : { rare: Boolean(p.rare), golden: Boolean(p.rare && p.golden && prog >= 1) }, FAKE_FARM.specialOff() ? {} : { boosts: (p.boosts || []).slice() }, FAKE_FARM.trickRewardsOff() ? {} : { tricks: (p.tricks || []).map((t) => ({ n: t.n, kind: t.kind, at: iso(t.at), pulled: iso(t.pulled), ...(FAKE_FARM.f2Off() ? {} : { eats: Boolean(t.eats) }), by: viewer === owner ? (FAKE_FARM.blockedBetween(owner, t.friend) ? "A friend" : FAKE_FARM.name(t.friend)) : null, mine: t.friend === viewer })) }, FAKE_FARM.pickAllOff() ? {} : { guard: viewer === owner ? Number(p.guard) || 0 : null, own_only: Boolean(p.own_only) }); // (update 60: the guard's hours to its owner only)
      }),
      gifts: days.filter((d) => !f.claims.has("gift:" + d)).map((d) => ({ day: d, gift: G.giftOf(d) })),
      tasks: [].concat(...days.map((d) => G.tasksOf(d).filter((k) => !f.claims.has("task:" + d + ":" + k.n)).map((k) => ({ day: d, n: k.n, what: k.what, target: k.target, done: G.taskProgress(k, d, f.counts) })))),
      main: t ? Object.assign({}, t, { done: FAKE_FARM.mainProgress(f, t) }) : null,
      counts: Object.fromEntries(Object.entries(f.counts).filter(([d]) => d >= G.addDays(today, -6))),
      // (update 40: your settings, dogs, what friends picked, your level's dog food; none before it)
      settings: FB.farmPickingOff ? undefined : FAKE_FARM.settingsJson(id),
      dogs: f.dogs.slice().sort(),
      guarded: FAKE_FARM.dogGuards(id),
      dog_food: FAKE_FARM.level(f.level).dog_food,
      tricks_open: FAKE_FARM.limitsOn() ? undefined : FAKE_FARM.anyRealFriend(id), // (update 47)
      picked: Object.fromEntries(f.plotRows.filter((p) => p.picked > 0).map((p) => [p.plot, p.picked])),
      // (update 41: who invited you (your farm's first week; real Sunrise friends, not blocked); a welcome back waiting;
      // none before it)
      invited_by: FB.farmInvitesOff ? undefined : (FB.farmInvites || []).filter((i) => i.invitee === id && f.made_day >= G.addDays(today, -6) && areFriends(id, i.inviter) && !(FB.blocks || []).some((b) => (b.blocker === id && b.blocked === i.inviter) || (b.blocker === i.inviter && b.blocked === id))).map((i) => FAKE_FARM.name(i.inviter)),
      // (update 44: the rare seed gifts waiting: each gems day's, 4 weeks, none from before it)
      rare_gifts: FB.farmRareOff ? undefined : Array.from({ length: 28 }, (_, i) => G.addDays(today, -i)).reverse().filter((d) => d >= FAKE_FARM.rareFrom(f) && G.giftOf(d) === "gems" && !f.claims.has("rare:" + d)).map((d) => ({ day: d, crop: (G.rareCropOf(G.dayNumber(d), f.level, FAKE_FARM.liveCrops()) || {}).id, bean: f.level >= G.GOLDEN.beansFrom })),
      welcome: FB.farmInvitesOff ? undefined : f.claims.has("welcome-offer:" + today.slice(0, 7)) && !f.claims.has("welcome:" + today.slice(0, 7)),
      // (update 48: each special plant's challenge; the plant of the day at your level)
      special: FAKE_FARM.specialOff() ? undefined : FAKE_FARM.rows.crops.filter((c) => c.special === "plant").map((c) => { const h = FAKE_FARM.challenge(f, c.id); return { crop: c.id, n: h.n, target: c.target, done: h.done }; }),
      plant_of_day: FAKE_FARM.specialOff() ? undefined : FAKE_FARM.plantOfDay(f),
      // (update 51: the travelling merchant; each kind's goods since its last giant)
      merchant: FAKE_FARM.withBerry(f, FAKE_FARM.merchantJson(f)), // (update 68: and its travel berry seed)
      giant_since: FAKE_FARM.acornsOff() ? undefined : Object.assign({}, f.giantSince || {}),
      trip: FAKE_FARM.tripsOff() ? undefined : FAKE_FARM.tripJson(f, id), // (update 63: your pet's trip)
      achievements: FAKE_FARM.achOff() ? undefined : FAKE_FARM.achJson(f, id), // (update 73: the counts, the stars claimed, the trophies)
      field_decos: FAKE_FARM.fieldDecoOff() ? undefined : FAKE_FARM.fieldJson(f), // (update 74: the field's decorations had and shown)
      event: FAKE_FARM.eventJson(f), // (update 76: the event on, coming or waiting; null: none)
      ranch: FAKE_FARM.ranchJson(f), // (update 49)
    }));
  },
};

const userBy = (f) => FB.users.find(f);
function addUser(username, email, pw) {
  const u = { id: uid(), username: username.toLowerCase(), display_name: username, email, pw };
  FB.users.push(u);
  return u;
}
const areFriends = (a, b) => FB.friendships.some((f) => f.status === "accepted" && ((f.requester === a && f.addressee === b) || (f.requester === b && f.addressee === a)));
Object.assign(Server, {
  uploadDrawingFile: undefined, // (no file storage: pictures stay inside, as before update 12)
  async iAmOnline() {}, async iAmOffline() {},
  async markDelivered() {}, async setMuted() {}, async editMessage() {}, joinChat() { return { send() {}, stop() {} }; },
  async oldChatFiles() { return []; },
  isSetUp: () => true,
  start() {},
  async currentAuthUser() { return FB.me ? { id: FB.me.id, email: FB.me.email } : null; },
  async usernameAvailable(name) { return !userBy((u) => u.username === name.toLowerCase()); },
  async signUp(email, pw, username) { FB.me = addUser(username, email, pw); return true; },
  async logIn(email, pw) { const u = userBy((u) => u.email === email && u.pw === pw); if (!u) throw new Error("Invalid login credentials"); FB.me = u; },
  async logOut() { FB.me = null; },
  async sendPasswordReset() {},
  async changePassword(pw) { FB.me.pw = pw; },
  async changeEmail(email) { if (FB.users.some((u) => u.email === email)) throw new Error("A user with this email address has already been registered"); FB.me.email = email; return true; },
  async deleteAccount() { FB.users = FB.users.filter((u) => u !== FB.me); FB.me = null; },
  async setDisplayName(n) { FB.me.display_name = n; },
  async mySettings() { FB.settings = FB.settings || {}; return FB.settings[FB.me.id] || null; },
  async saveSettings(look) { FB.settings = FB.settings || {}; FB.settings[FB.me.id] = JSON.parse(JSON.stringify(look)); },
  async myProfile() { return FB.me && { id: FB.me.id, username: FB.me.username, displayName: FB.me.display_name, email: FB.me.email, avatar: null }; },
  // Profiles (update 17)
  async profileOf(id) { const u = FB.users.find((x) => x.id === id); return u ? { id: u.id, username: u.username, display_name: u.display_name, avatar: null, bio: u.bio || "", created_at: "2026-12-01T09:00:00Z" } : null; },
  async setBio(bio) { FB.me.bio = bio; },
  async profileArt(id) { FB.art = FB.art || []; return JSON.parse(JSON.stringify(FB.art.filter((a) => a.owner === id).sort((a, b) => a.slot - b.slot))); },
  async setProfileArt(slot, drawingId, title, picture) { FB.art = (FB.art || []).filter((a) => !(a.owner === FB.me.id && a.slot === slot)); FB.art.push({ owner: FB.me.id, slot, drawing_id: drawingId, title, picture }); },
  async removeProfileArt(slot) { FB.art = (FB.art || []).filter((a) => !(a.owner === FB.me.id && a.slot === slot)); },
  // Folders (each person's own) and palettes (update 8)
  async listFolders() { FB.folders = FB.folders || {}; const me = (typeof ME !== "undefined" && ME ? ME.id : FB.me && FB.me.id); return Object.assign({}, FB.folders[me] || {}); },
  async setFolder(drawingId, folder) { FB.folders = FB.folders || {}; const me = (typeof ME !== "undefined" && ME ? ME.id : FB.me && FB.me.id); const mine = (FB.folders[me] = FB.folders[me] || {}); if (folder === null) delete mine[drawingId]; else mine[drawingId] = folder; },
  async getPalettes() { FB.palettes = FB.palettes || {}; const me = (typeof ME !== "undefined" && ME ? ME.id : FB.me && FB.me.id); return JSON.parse(JSON.stringify(FB.palettes[me] || [])); },
  async savePalettes(list) { FB.palettes = FB.palettes || {}; const me = (typeof ME !== "undefined" && ME ? ME.id : FB.me && FB.me.id); FB.palettes[me] = JSON.parse(JSON.stringify(list)); },
  // Sunrise World
  async myWorlds() { FB.worlds = FB.worlds || []; return JSON.parse(JSON.stringify(FB.worlds.filter((w) => w.owner === FB.me.id))); },
  async createWorld(name, chunks) {
    FB.worlds = FB.worlds || []; FB.chunks = FB.chunks || [];
    if (FB.worlds.filter((w) => w.owner === FB.me.id).length >= 5) throw new Error("new row violates row-level security policy");
    const id = crypto.randomUUID();
    FB.worlds.push({ id, owner: FB.me.id, name, theme: "meadow", settings: {}, updated_at: new Date().toISOString() });
    for (const c of chunks) FB.chunks.push({ world: id, cx: c.cx, cz: c.cz, data: JSON.parse(JSON.stringify(c.data)), updated_at: new Date().toISOString() });
    return id;
  },
  async worldChunks(id) { return JSON.parse(JSON.stringify((FB.chunks || []).filter((c) => c.world === id && (FB.worlds.find((w) => w.id === id) || {}).owner === FB.me.id).map(({ cx, cz, data, updated_at }) => ({ cx, cz, data, updated_at })))); },
  // Coins, quests and the shop (update 31): the same rules as the server
  async myCoins() { if (FB.coinsBroken) throw new Error("The coins test error"); return FAKE_COINS.balance(); }, // (FB.coinsBroken: as if coins failed to load)
  async removeChunk(id, cx, cz) {
    FB.chunks = (FB.chunks || []).filter((c) => !(c.world === id && c.cx === cx && c.cz === cz));
  },
  async addChunk(id, cx, cz, data) {
    FB.chunks = FB.chunks || [];
    if (FB.chunks.some((c) => c.world === id && c.cx === cx && c.cz === cz)) return { ok: false };
    if (FB.chunks.filter((c) => c.world === id).length + 1 > 400 || Math.abs(cx) > 2048 || Math.abs(cz) > 2048) throw new Error("new row violates row-level security policy");
    FAKE_COINS.check(null, data);
    const at = new Date().toISOString();
    FB.chunks.push({ world: id, cx, cz, data: JSON.parse(JSON.stringify(data)), updated_at: at });
    return { ok: true, updated_at: at };
  },
  async addChunks(id, chunks) {
    FB.chunks = FB.chunks || [];
    if (FB.chunks.filter((c) => c.world === id).length + chunks.length > 400) throw new Error("new row violates row-level security policy");
    for (const c of chunks) FAKE_COINS.check(null, c.data); // (like the server: shop things have to be yours)
    for (const c of chunks) FB.chunks.push({ world: id, cx: c.cx, cz: c.cz, data: JSON.parse(JSON.stringify(c.data)), updated_at: new Date().toISOString() });
  },
  // Visiting and building together (update 33): one window here, so nobody else comes
  async friendWorlds() { return []; },
  async worldInfo(id) { const w = (FB.worlds || []).find((x) => x.id === id); return w ? JSON.parse(JSON.stringify(w)) : null; },
  async worldPictures() { return []; },
  async worldDrawing() { return null; },
  async worldGame() { return null; },
  async worldModels(id) { return JSON.parse(JSON.stringify((FB.worldModels && FB.worldModels[id]) || [])); }, // (a friend's island's models, with their parts (update 33))
  async worldStickers() { return []; },
  async worldBadges() { return []; },
  async cleanTexts(texts) { return texts.map((t) => String(t).replace(/poopyhead/gi, "*********")); },
  async worldBuilders(id) { return (FB.worldMembers || []).filter((m) => m.world === id).map((m) => m.member); },
  async addBuilder(id, member) { (FB.worldMembers = FB.worldMembers || []).push({ world: id, member }); },
  async removeBuilder(id, member) { FB.worldMembers = (FB.worldMembers || []).filter((m) => !(m.world === id && m.member === member)); },
  joinWorld(id, me, handlers) {
    FB.worldJoins = (FB.worldJoins || []).concat([{ id, me: JSON.parse(JSON.stringify(me)) }]);
    setTimeout(() => (handlers.status && handlers.status("SUBSCRIBED"), handlers.people([])), 5);
    const sent = (FB.worldSent = FB.worldSent || []);
    return { move: (p) => sent.push(["move", p]), gesture: (g) => sent.push(["gesture", g]), changed: () => sent.push(["changed"]), setBuilding: (on) => sent.push(["building", on]), stop() {} };
  },
  // Your models (Model Maker, update 32)
  async myModels() { return (FB.models || []).filter((m) => m.owner === FB.me.id).map((m) => ({ id: m.id, name: m.name, thumbnail: m.thumbnail || null, updated_at: m.updated_at, cat: (m.parts && m.parts.cat) || null, tags: (m.parts && m.parts.tags) || null })).reverse(); },
  async modelParts(ids) { (FB.modelPartsCalls = FB.modelPartsCalls || []).push(ids.slice()); return JSON.parse(JSON.stringify((FB.models || []).filter((m) => m.owner === FB.me.id && ids.includes(m.id)).map((m) => ({ id: m.id, parts: m.parts })))); },
  async saveModel(id, changes) {
    FB.models = FB.models || [];
    const c = JSON.parse(JSON.stringify(changes));
    if (!c.parts || !Array.isArray(c.parts.parts) || !c.parts.parts.length || c.parts.parts.length > 200 || JSON.stringify(c.parts).replace(/([:,])/g, "$1 ").length >= 250000) throw new Error("new row violates check constraint"); // (update 36: under 250,000 bytes)
    if (id) { const m = FB.models.find((x) => x.id === id && x.owner === FB.me.id); if (m) Object.assign(m, c, { updated_at: new Date().toISOString() }); return id; }
    if (FB.models.filter((x) => x.owner === FB.me.id).length >= 30) throw new Error("new row violates row-level security policy");
    const m = Object.assign({ id: crypto.randomUUID(), owner: FB.me.id, name: "My model", updated_at: new Date().toISOString() }, c);
    FB.models.push(m);
    return m.id;
  },
  async deleteModel(id) { FB.models = (FB.models || []).filter((m) => !(m.id === id && m.owner === FB.me.id)); },
  // Stickers, badges, friends' games (for World's Sunrise things, phase 5)
  async myStickers() { return (FB.stickers || []).filter((s) => s.owner === FB.me.id).map(({ id, picture }) => ({ id, picture })); },
  async myFunStats() { return [{ badges: (FB.badges || []).filter((b) => b.user === FB.me.id).map((b) => ({ badge: b.badge, earned_at: b.at || new Date().toISOString() })), days: [], challenges: 0 }]; },
  async friendGames() { return JSON.parse(JSON.stringify(FB.sharedGames || [])); },
  async sharedGame(id) { const g = (FB.sharedGames || []).find((x) => x.game === id); return g ? JSON.parse(JSON.stringify(g)) : null; },
  async playedGame(id) { (FB.played = FB.played || []).push(id); },
  async questBoard() { return FAKE_COINS.board(); },
  async claimQuest(id) { return FAKE_COINS.claim(id); },
  async shopItems() { return JSON.parse(JSON.stringify(FAKE_COINS.shop)); },
  async myInventory() { return (FB.inventory || []).filter((r) => r.user === FB.me.id).map((r) => r.item); },
  // (update 55: the things earned by play you have (decision 0012); before it, the table isn't there)
  async myEarned() { if (FAKE_FARM.waresOff()) throw new Error("relation \"public.earned\" does not exist"); return (FB.earned || []).filter((r) => r.user === FB.me.id).map((r) => r.item); },
  async buyItem(id) { return FAKE_COINS.buy(id); },
  // The farm (update 38): as the SQL (FB.coinsBroken: Sunrise's coins failing, so the exchange fails)
  async farmRows() { await FAKE_FARM.load(); const r = FAKE_FARM.rowsNow(); return JSON.parse(JSON.stringify({ crops: r.crops, levels: r.levels, land: r.land, main: r.main, kinds: FAKE_FARM.kindsNow(), names: FAKE_FARM.ranchOff() ? [] : FAKE_FARM.rows.ranch.names, decorations: FAKE_FARM.decoRows(), wares: FAKE_FARM.wareRows(), places: r.places || [], postcards: r.postcards || [], tripBags: r.tripBags || [], souvenirs: r.souvenirs || [], travelPrices: r.travelPrices || [], achievements: FAKE_FARM.achOff() ? [] : FAKE_FARM.rows.achievements || [], fieldDecos: FAKE_FARM.fieldDecoRows(), events: FAKE_FARM.eventRows(), eventSteps: FAKE_FARM.eventOff() ? [] : FAKE_FARM.rows.eventSteps.filter(FAKE_FARM.notMid), eventWares: FAKE_FARM.eventOff() ? [] : FAKE_FARM.rows.eventWares.filter(FAKE_FARM.notMid), eventPrices: FAKE_FARM.eventOff() ? [] : FAKE_FARM.rows.eventPrices.filter((r) => (!FAKE_FARM.premiumOff() && !FAKE_FARM.midOff()) || FAKE_FARM.eventCropRows().some((c) => c.id === r.crop)), eventPremiumSteps: FAKE_FARM.premiumRows(), coats: FAKE_FARM.premiumOff() ? [] : (FAKE_FARM.rows.coats || []).filter((c) => FAKE_FARM.notMidPrem(c.id)), eventKinds: FAKE_FARM.kindsOff() ? [] : (FAKE_FARM.rows.eventKinds || []).filter(FAKE_FARM.notMid) })); }, // (update 50: four more kinds; 52: the decorations; 55: the wares; 73: the achievements; 74: the field's decorations; 76: the events)
  async farmNow() { await FAKE_FARM.load(); return new Date(FAKE_FARM.now()).toISOString(); },
  async farmGet() {
    await FAKE_FARM.load();
    FB.farms = FB.farms || {};
    if (!FB.farms[FB.me.id]) {
      const now = FAKE_FARM.now();
      const f = { level: 1, xp: 0, plots: 6, room: 0, room_at: now, main: 1, tend_day: null, tend_xp: 0, made_at: now, made_day: FAKE_FARM.day(), plotRows: Array.from({ length: 6 }, (_, plot) => FAKE_FARM.empty({ plot })), items: {}, wallet: { gold: 0, gems: 0 }, ledger: [], counts: {}, totals: {}, claims: new Set(), requests: {} };
      FAKE_FARM.pay(f, "gold", FAKE_FARM.G.START_GOLD, "A new farm");
      for (const [k, n] of Object.entries(FAKE_FARM.G.START_SEEDS)) FAKE_FARM.give(f, "seed." + k, n);
      FB.farms[FB.me.id] = f;
    }
    // (update 41: invite rewards settled in the inviter's own call; a welcome back offered when it's earned)
    const f = FAKE_FARM.farm();
    FAKE_FARM.settle(f); // (update 49: the ranch's goods built up since)
    FAKE_FARM.merchantOpen(f); // (update 51: the merchant's days counted on opening)
    const me = FB.me.id;
    const rewards = [];
    if (!FB.farmInvitesOff) {
      const blocked = (id) => (FB.blocks || []).some((b) => (b.blocker === me && b.blocked === id) || (b.blocker === id && b.blocked === me));
      for (const i of (FB.farmInvites || []).filter((x) => x.inviter === me && !x.rewarded_at).sort((a, b) => a.at - b.at)) {
        if ((FB.farmInvites || []).filter((x) => x.inviter === me && x.rewarded_at).length >= FAKE_FARM.G.INVITES_MAX) break;
        const them = FB.farms[i.invitee];
        if (!them || (them.totals.days || 0) < FAKE_FARM.G.INVITE_DAYS || !FAKE_FARM.realFriends(me, i.invitee) || blocked(i.invitee)) continue;
        i.rewarded_at = FAKE_FARM.now();
        FAKE_FARM.give(f, "fertiliser", FAKE_FARM.G.INVITE_BAGS);
        FAKE_FARM.pay(f, "gems", FAKE_FARM.G.INVITE_GEMS, "Thanks for inviting a friend");
        rewards.push(FAKE_FARM.name(i.invitee));
      }
      const last = f.played_day || f.made_day;
      if (last <= FAKE_FARM.G.addDays(FAKE_FARM.day(), -FAKE_FARM.G.WELCOME_AWAY)) f.claims.add("welcome-offer:" + FAKE_FARM.day().slice(0, 7));
    }
    const opened = FAKE_FARM.adminOff() ? null : FAKE_FARM.openGifts(f, FB.me); // (update 59: gifts from Sunrise)
    const mail = FAKE_FARM.tripsOff() || !FAKE_FARM.tripFoodOff() ? null : FAKE_FARM.tripFind(f, me, FAKE_FARM.now(), true); // (update 63: postcards come while it's away; update 68: no more: everything at home)
    // (update 68: the change's card, once, to a farm that travelled with snacks before)
    let news;
    if (!FAKE_FARM.tripFoodOff() && !f.claims.has("trip_food_news")) (f.claims.add("trip_food_news"), (news = Boolean(f.trip)));
    else if (!FAKE_FARM.tripFoodOff()) news = false;
    if (!FAKE_FARM.swapsOff()) {
      // (update 67: old offers deleted, everyone's; a set whose place opened by the testers' level tool: its gems)
      FB.farmSwaps = (FB.farmSwaps || []).filter((s) => !((s.state !== "open" && s.answered < FAKE_FARM.now() - 7 * 86400000) || s.made < FAKE_FARM.now() - 10 * 86400000));
      FAKE_FARM.placeGems(f);
    }
    const ended = FAKE_FARM.eventSettle(f); // (update 76: an event ended: its change into farm gold, said once)
    return Object.assign(FAKE_FARM.json(f), FB.farmInvitesOff ? {} : { invite_rewards: rewards }, opened ? { sunrise_gifts: opened.gifts, sunrise_levels: opened.levels } : {}, mail ? { trip_mail: mail } : {}, news === undefined ? {} : { trip_news: news }, ended === undefined ? {} : { event_end: ended });
  },
  // (update 63: your pet's trips)
  async farmTripSend(len, bag, req) {
    await FAKE_FARM.load();
    if (FAKE_FARM.tripsOff()) throw new Error("Could not find the function public.farm_trip_send in the schema cache");
    const f = FAKE_FARM.farm();
    const me = FB.me.id;
    const a = FAKE_FARM.answered(f, req);
    if (a) return a;
    if (f.level < FAKE_FARM.G.TRIP.level) throw new Error("Trips open at level " + FAKE_FARM.G.TRIP.level + ".");
    const pet = FAKE_FARM.homePet(me);
    if (!pet) throw new Error("Choose a pet in Your look first: it's the one that goes travelling.");
    const now = FAKE_FARM.now();
    if (f.trip && !f.trip.home && f.trip.back > now) throw new Error("Your " + f.trip.pet + " is away on a trip.");
    // (update 68: short of berries refused before an overdue trip lands, as the server's refusal rolls its landing back)
    const bb = FAKE_FARM.rowsNow().tripBags.find((x) => x.level === f.level && x.length === len);
    if (!FAKE_FARM.tripFoodOff() && bb && Number(f.items[FAKE_FARM.G.TRIP_FOOD] || 0) < FAKE_FARM.G.foodOf(Number(bb.hours))) throw new Error("Your pet needs " + FAKE_FARM.G.foodOf(Number(bb.hours)) + " travel berries for that trip: you have " + Number(f.items[FAKE_FARM.G.TRIP_FOOD] || 0) + ".");
    const landed = f.trip && !f.trip.home ? FAKE_FARM.tripLand(f, me) : null;
    const b = FAKE_FARM.rowsNow().tripBags.find((x) => x.level === f.level && x.length === len);
    if (!b) throw new Error("The farm can't do that.");
    if (!FAKE_FARM.tripFoodOff()) {
      // (update 68: no bag (an older page's never read): a travel berry for each 2 hours away; its gold and its rare seed
      // rolled now (hours ÷ 100, sure at 200 hours: FB.farmRareRoll the dice), kept with it)
      const G = FAKE_FARM.G;
      const need = G.foodOf(Number(b.hours));
      const have = Number(f.items[G.TRIP_FOOD] || 0);
      if (have < need) throw new Error("Your pet needs " + need + " travel berries for that trip: you have " + have + ".");
      const roll = FAKE_FARM.tripRoll(f, Number(b.hours), now);
      let hours = (f.totals.trip_rare_hours || 0) + Number(b.hours);
      let rare = null;
      const dice = typeof FB.farmRareRoll === "number" ? FB.farmRareRoll : Math.random();
      if (dice < Number(b.hours) / G.TRIP.rareEvery || hours >= G.TRIP.rareSure) {
        rare = (G.rareCropOf(G.dayNumber(FAKE_FARM.day()), f.level, FAKE_FARM.liveCrops()) || {}).id || null;
        if (rare) hours = 0;
      }
      f.totals.trip_rare_hours = hours;
      f.items[G.TRIP_FOOD] = have - need;
      FB.farmTripInvites = (FB.farmTripInvites || []).filter((i) => i.inviter !== me); // (update 71: a new trip: its old invite gone)
      f.trip = { pet, length: len, worth: 0, started: now, back: now + Number(b.hours) * 3600000, place: roll.place, cards: roll.cards, home: false, gold: Number(b.worth), rare };
      f.totals.trip_hours = (f.totals.trip_hours || 0) + Number(b.hours);
      const place = FAKE_FARM.rowsNow().places.find((p) => p.id === roll.place);
      return FAKE_FARM.answer(f, req, Object.assign(FAKE_FARM.json(f), { sent: { length: len, back_at: new Date(f.trip.back).toISOString(), place: roll.place, place_name: place ? place.name : null }, landed }));
    }
    const keys = Object.keys(bag || {});
    if (!keys.length || keys.length > 12) throw new Error("Pack something in the bag first.");
    let worth = 0;
    for (const k of keys) {
      const n = bag[k];
      if (!Number.isInteger(n) || n < 1 || n > 9999) throw new Error("The farm can't do that.");
      const w = FAKE_FARM.snackWorth(k);
      if (w === null) throw new Error("That can't go in the bag.");
      if ((f.items[k] || 0) < n) throw new Error("You don't have that many.");
      worth += w * n;
    }
    if (worth < b.worth) throw new Error("That bag needs snacks worth " + b.worth + " farm gold.");
    const roll = FAKE_FARM.tripRoll(f, Number(b.hours), now);
    for (const k of keys) f.items[k] -= bag[k];
    f.trip = { pet, length: len, worth, started: now, back: now + Number(b.hours) * 3600000, place: roll.place, cards: roll.cards, home: false };
    f.totals.trip_hours = (f.totals.trip_hours || 0) + Number(b.hours);
    const place = FAKE_FARM.rowsNow().places.find((p) => p.id === roll.place);
    return FAKE_FARM.answer(f, req, Object.assign(FAKE_FARM.json(f), { sent: { length: len, back_at: new Date(f.trip.back).toISOString(), place: roll.place, place_name: place ? place.name : null }, landed }));
  },
  // (update 68: the new step: a friend's invite comes with trips together (6c2))
  async farmTripGo(len, friend, req) {
    await FAKE_FARM.load();
    if (FAKE_FARM.tripFoodOff()) throw new Error("Could not find the function public.farm_trip_go in the schema cache");
    if (!friend) return Server.farmTripSend(len, {}, req);
    if (FAKE_FARM.togetherOff()) throw new Error("Trips together come soon.");
    // (update 71: a friend invited: checked before anything's spent; the trip as alone; the invite if its place is open to them)
    const f = FAKE_FARM.farm();
    const me = FB.me.id;
    const a = FAKE_FARM.answered(f, req);
    if (a) return a;
    if (len !== "night" && len !== "day") throw new Error("Only overnight and once-a-day trips can take a friend.");
    if (!FAKE_FARM.swapOk(me, friend)) throw new Error("You can invite real friends only: friends for a day who've both played their farms.");
    const ff = FB.farms[friend];
    if (!ff || ff.level < FAKE_FARM.G.TRIP.level) throw new Error(FAKE_FARM.name(friend) + " can travel from level " + FAKE_FARM.G.TRIP.level + ".");
    if (!FAKE_FARM.homePet(friend)) throw new Error(FAKE_FARM.name(friend) + " hasn't a pet to bring.");
    if (FAKE_FARM.awayNow(friend)) throw new Error(FAKE_FARM.name(friend) + "'s pet is away now.");
    const sent = await Server.farmTripSend(len, {}, null);
    const place = FAKE_FARM.rowsNow().places.find((p) => p.id === f.trip.place);
    let invite;
    if (place && place.level <= ff.level) {
      FB.farmTripInvites = (FB.farmTripInvites || []).filter((i) => i.inviter !== me).concat([{ inviter: me, invitee: friend, made: FAKE_FARM.now(), declined: false }]);
      invite = { state: "sent", place: f.trip.place, name: FAKE_FARM.name(friend) };
    } else invite = { state: "not_open", place: f.trip.place, name: FAKE_FARM.name(friend) };
    return FAKE_FARM.answer(f, req, Object.assign(sent, FAKE_FARM.json(f), { invite })); // (the farm read again: its trip says who's invited)
  },
  // (update 71: joining a friend's trip: free, in its first 30%: its place and back time, half a trip's gold at your level
  // for the whole hours, half the rare chance; theirs 1.5 ×)
  async farmTripJoin(inviter, req) {
    await FAKE_FARM.load();
    if (FAKE_FARM.togetherOff()) throw new Error("Could not find the function public.farm_trip_join in the schema cache");
    const G = FAKE_FARM.G;
    const f = FAKE_FARM.farm();
    const me = FB.me.id;
    const a = FAKE_FARM.answered(f, req);
    if (a) return a;
    const inv = (FB.farmTripInvites || []).find((i) => i.inviter === inviter && i.invitee === me);
    if (!inv || inv.declined) throw new Error("That invite isn't there any more.");
    const it = ((FB.farms || {})[inviter] || {}).trip;
    const now = FAKE_FARM.now();
    if (!it || it.home || it.back <= now || it.with_pet) throw new Error("That trip can't be joined now.");
    if (now > FAKE_FARM.joinBy(it)) throw new Error("Too late to join: friends join in the first part of a trip.");
    if (!FAKE_FARM.swapOk(me, inviter)) throw new Error("You can join real friends only: friends for a day who've both played their farms.");
    if (f.level < G.TRIP.level) throw new Error("Trips open at level " + G.TRIP.level + ".");
    const place = FAKE_FARM.rowsNow().places.find((p) => p.id === it.place);
    if (!place || place.level > f.level) throw new Error("That place opens at level " + (place ? place.level : 0) + ".");
    const pet = FAKE_FARM.homePet(me);
    if (!pet) throw new Error("Choose a pet in Your look first: it's the one that goes travelling.");
    if (f.trip && !f.trip.home && f.trip.back > now) throw new Error("Your " + f.trip.pet + " is away on a trip.");
    const landed = f.trip && !f.trip.home ? FAKE_FARM.tripLand(f, me) : null;
    const hours = Math.floor((it.back - now) / 3600000);
    if (hours < 1) throw new Error("Too late to join: friends join in the first part of a trip.");
    const roll = FAKE_FARM.tripRollAt(f, hours, now, it.place);
    const gold = FAKE_FARM.joinGoldOf(f, hours);
    let rh = (f.totals.trip_rare_hours || 0) + Math.floor(hours / 2);
    let rare = null;
    const dice = typeof FB.farmRareRoll === "number" ? FB.farmRareRoll : Math.random();
    if (dice < (G.TRIP.joinerRare * hours) / G.TRIP.rareEvery || rh >= G.TRIP.rareSure) {
      rare = (G.rareCropOf(G.dayNumber(FAKE_FARM.day()), f.level, FAKE_FARM.liveCrops()) || {}).id || null;
      if (rare) rh = 0;
    }
    f.totals.trip_rare_hours = rh;
    f.trip = { pet, length: it.length, worth: 0, started: now, back: it.back, place: it.place, cards: roll.cards, home: false, gold, rare, with_friend: inviter, with_pet: it.pet };
    f.totals.trip_hours = (f.totals.trip_hours || 0) + hours;
    Object.assign(it, { gold: Math.round((it.gold || 0) * G.TRIP.inviterGold), with_friend: me, with_pet: pet });
    FB.farmTripInvites = (FB.farmTripInvites || []).filter((i) => i.invitee !== me);
    return FAKE_FARM.answer(f, req, Object.assign(FAKE_FARM.json(f), { joined: { place: it.place, place_name: place.name, back_at: new Date(it.back).toISOString(), gold, name: FAKE_FARM.friendName(me, inviter), pet: it.pet }, landed }));
  },
  async farmTripDecline(inviter, req) {
    await FAKE_FARM.load();
    if (FAKE_FARM.togetherOff()) throw new Error("Could not find the function public.farm_trip_decline in the schema cache");
    const f = FAKE_FARM.farm();
    const a = FAKE_FARM.answered(f, req);
    if (a) return a;
    for (const i of FB.farmTripInvites || []) if (i.inviter === inviter && i.invitee === FB.me.id) i.declined = true;
    return FAKE_FARM.answer(f, req, FAKE_FARM.json(f));
  },
  async farmTripFriends() {
    await FAKE_FARM.load();
    if (FAKE_FARM.togetherOff()) throw new Error("Could not find the function public.farm_trip_friends in the schema cache");
    const me = FB.me.id;
    return Object.keys(FB.farms || {}).filter((id) => id !== me && areFriends(me, id) && FAKE_FARM.swapOk(me, id) && FB.farms[id].level >= FAKE_FARM.G.TRIP.level && FAKE_FARM.homePet(id) && !FAKE_FARM.awayNow(id)).map((id) => ({ id, name: FAKE_FARM.name(id), pet: FAKE_FARM.homePet(id), level: FB.farms[id].level })).sort((x, y) => x.name.toLowerCase().localeCompare(y.name.toLowerCase()));
  },
  async farmTogether() {
    await FAKE_FARM.load();
    if (FAKE_FARM.togetherOff()) throw new Error("Could not find the function public.farm_together in the schema cache");
    const me = FB.me.id;
    return (FB.farmTogetherFound || []).filter((g) => g.owner === me).sort((x, y) => y.at - x.at).map((g) => ({ place: g.place, name: FAKE_FARM.friendName(me, g.friend), my_pet: g.my_pet, their_pet: g.their_pet, at: new Date(g.at).toISOString() }));
  },
  async farmTripHome(req) {
    await FAKE_FARM.load();
    if (FAKE_FARM.tripsOff()) throw new Error("Could not find the function public.farm_trip_home in the schema cache");
    const f = FAKE_FARM.farm();
    const a = FAKE_FARM.answered(f, req);
    if (a) return a;
    if (!f.trip || f.trip.home) throw new Error("Your pet's already home.");
    if (f.trip.back > FAKE_FARM.now()) throw new Error("Your " + f.trip.pet + " is still away on its trip.");
    const landed = FAKE_FARM.tripLand(f, FB.me.id);
    return FAKE_FARM.answer(f, req, Object.assign(FAKE_FARM.json(f), { landed }));
  },
  async farmTripNow() {
    await FAKE_FARM.load();
    if (FAKE_FARM.tripsOff()) throw new Error("Could not find the function public.farm_trip_now in the schema cache");
    const f = (FB.farms || {})[FB.me.id];
    const t = f && f.trip;
    return t ? { away: !t.home && t.back > FAKE_FARM.now(), back_at: new Date(t.back).toISOString(), pet: t.pet, now: new Date(FAKE_FARM.now()).toISOString() } : { away: false, now: new Date(FAKE_FARM.now()).toISOString() };
  },
  // (update 65: the shelf: the souvenirs you've found)
  async farmShelf() {
    await FAKE_FARM.load();
    if (FAKE_FARM.shelfOff()) throw new Error("Could not find the function public.farm_shelf in the schema cache");
    if (FB.farmShelfFail) throw new Error("Failed to fetch"); // (steps108: a read that fails)
    const f = (FB.farms || {})[FB.me.id];
    return JSON.parse(JSON.stringify(Object.values((f && f.souvenirs) || {}).sort((a, b) => (a.at < b.at ? -1 : 1))));
  },
  async farmAlbum() {
    await FAKE_FARM.load();
    if (FAKE_FARM.tripsOff()) throw new Error("Could not find the function public.farm_album in the schema cache");
    const f = (FB.farms || {})[FB.me.id];
    const me = FB.me.id;
    const list = Object.values((f && f.postcards) || {}).sort((a, b) => (a.first_at < b.first_at ? -1 : 1));
    // (update 67: a postcard a friend gave says so, their name while you're still friends)
    return JSON.parse(JSON.stringify(FAKE_FARM.swapsOff() ? list.map((x) => ({ card: x.card, n: x.n, pet: x.pet, first_at: x.first_at })) : list.map((x) => Object.assign({ card: x.card, n: x.n, pet: x.pet, first_at: x.first_at, given: Boolean(x.given), given_by: x.given ? FAKE_FARM.friendName(me, x.given_by) : null }, FAKE_FARM.f1Off() ? {} : { offered: (FB.farmSwaps || []).filter((s) => s.from === me && s.give === x.card && FAKE_FARM.swapLive(s)).length }))));
  },
  // (update 69: a spare postcard sold: never the last copy, never one in your live offers; a short trip's bag's worth each)
  async farmSpareSell(card, copies, req) {
    await FAKE_FARM.load();
    if (FAKE_FARM.f1Off()) throw new Error("Could not find the function public.farm_spare_sell in the schema cache");
    const f = FAKE_FARM.farm();
    const me = FB.me.id;
    const a = FAKE_FARM.answered(f, req);
    if (a) return a;
    const x = (f.postcards || {})[card];
    const offered = (FB.farmSwaps || []).filter((s) => s.from === me && s.give === card && FAKE_FARM.swapLive(s)).length;
    if (!x || x.n - 1 - offered < copies) throw new Error("You can sell only spare copies you haven't offered to a friend: you keep one.");
    const bag = FAKE_FARM.rowsNow().tripBags.find((b) => b.level === f.level && b.length === "short");
    const price = Number(bag.worth);
    x.n -= copies;
    FAKE_FARM.pay(f, "gold", price * copies, "A spare postcard");
    if (x.n < 2) for (const s of FB.farmSwaps || []) if (s.state === "open" && s.to === me && s.take === card) Object.assign(s, { state: "gone", answered: FAKE_FARM.now(), went: card });
    return FAKE_FARM.answer(f, req, Object.assign(FAKE_FARM.json(f), { sold: { card, copies, gold: price * copies } }));
  },
  // ----- update 67: swapping spare postcards -----
  async farmSwapFriends() {
    await FAKE_FARM.load();
    FAKE_FARM.swapsCheck("farm_swap_friends");
    const me = FB.me.id;
    const mine = FB.farms[me];
    const blocks = FB.farmSwapBlocks || [];
    return JSON.parse(JSON.stringify(Object.keys(FB.farms || {}).filter((id) => FAKE_FARM.swapOk(me, id) && !blocks.some((b) => b.owner === id && b.friend === me)).map((id) => {
      const sp = Object.values(FB.farms[id].postcards || {}).filter((x) => x.n >= 2);
      return { id, name: FAKE_FARM.name(id), level: FB.farms[id].level, spares: sp.reduce((n, x) => n + x.n - 1, 0), new_for_you: sp.filter((x) => !((mine.postcards || {})[x.card])).length, off: blocks.some((b) => b.owner === me && b.friend === id) };
    }).filter((x) => x.spares > 0 || x.off).sort((a, b) => Number(a.off) - Number(b.off) || b.new_for_you - a.new_for_you || a.name.toLowerCase().localeCompare(b.name.toLowerCase()))));
  },
  async farmSwapSpares(friend) {
    await FAKE_FARM.load();
    FAKE_FARM.swapsCheck("farm_swap_spares");
    const me = FB.me.id;
    if (!FAKE_FARM.swapOk(me, friend)) throw new Error("You can swap postcards with a friend once you've been friends a day and you've both played your farms.");
    if ((FB.farmSwapBlocks || []).some((b) => b.owner === friend && b.friend === me)) throw new Error(FAKE_FARM.name(friend) + " isn't taking swaps right now.");
    const sp = (id, other) => Object.values(FB.farms[id].postcards || {}).filter((x) => x.n >= 2).sort((a, b) => (a.card < b.card ? -1 : 1)).map((x) => Object.assign({ card: x.card, copies: x.n - 1, pet: x.pet, new: !((FB.farms[other].postcards || {})[x.card]) }, id === me ? { in_offers: (FB.farmSwaps || []).filter((s) => s.from === me && s.give === x.card && FAKE_FARM.swapLive(s)).length } : {}));
    return JSON.parse(JSON.stringify({ theirs: sp(friend, me), mine: sp(me, friend) }));
  },
  async farmSwaps() {
    await FAKE_FARM.load();
    FAKE_FARM.swapsCheck("farm_swaps");
    const me = FB.me.id;
    const now = FAKE_FARM.now();
    const pet = (id, card) => ((((FB.farms[id] || {}).postcards || {})[card]) || {}).pet || null;
    return JSON.parse(JSON.stringify((FB.farmSwaps || []).filter((s) => (s.from === me || s.to === me) && (FAKE_FARM.swapLive(s) || (s.answered || s.made + FAKE_FARM.G.SWAP.days * 86400000) > now - 7 * 86400000)).sort((a, b) => b.made - a.made || b.id - a.id).map((s) => {
      const them = s.from === me ? s.to : s.from;
      return { id: s.id, mine: s.from === me, friend: FAKE_FARM.swapOk(me, them) ? them : null, name: FAKE_FARM.friendName(me, them), give: s.give, take: s.take, new: !FAKE_FARM.nOf(me, s.from === me ? s.take : s.give), give_pet: pet(s.from, s.give), take_pet: pet(s.to, s.take), made: new Date(s.made).toISOString(), state: s.state === "open" && !FAKE_FARM.swapLive(s) ? "lapsed" : s.state, went: s.went || null, answered_at: s.answered ? new Date(s.answered).toISOString() : null, gems: s.from === me ? s.gems_from : s.gems_to };
    })));
  },
  async farmSwapOffer(friend, give, take, req) {
    await FAKE_FARM.load();
    FAKE_FARM.swapsCheck("farm_swap_offer");
    const f = FAKE_FARM.farm();
    const me = FB.me.id;
    const a = FAKE_FARM.answered(f, req);
    if (a) return a;
    if (!FAKE_FARM.swapOk(me, friend)) throw new Error("You can swap postcards with a friend once you've been friends a day and you've both played your farms.");
    if ((FB.farmSwapBlocks || []).some((b) => b.owner === friend && b.friend === me)) throw new Error(FAKE_FARM.name(friend) + " isn't taking swaps right now.");
    if (!give || !take || give === take) throw new Error("Choose one of your spares and a different one of theirs.");
    const copies = FAKE_FARM.nOf(me, give) - 1;
    if (copies < 1) throw new Error("That isn't one of your spares.");
    if (FAKE_FARM.nOf(friend, take) < 2) throw new Error("That isn't one of " + FAKE_FARM.name(friend) + "'s spares.");
    FB.farmSwaps = FB.farmSwaps || [];
    if (FB.farmSwaps.some((s) => s.from === me && s.to === friend && FAKE_FARM.swapLive(s))) throw new Error("Your offer to " + FAKE_FARM.name(friend) + " is still waiting: take it back first to offer another.");
    if (FB.farmSwaps.filter((s) => s.from === me && s.give === give && FAKE_FARM.swapLive(s)).length >= copies) throw new Error("Your spare copies of that postcard are all in other offers.");
    if ((FB.farmSwapNos || []).some((n) => n.offerer === me && n.friend === friend && n.give === give && n.take === take)) throw new Error(FAKE_FARM.name(friend) + " kept their cards last time: offer another pair.");
    FB.farmSwapId = (FB.farmSwapId || 0) + 1;
    FB.farmSwaps.push({ id: FB.farmSwapId, from: me, to: friend, give, take, made: FAKE_FARM.now(), state: "open", answered: null, gems_from: 0, gems_to: 0 });
    return FAKE_FARM.answer(f, req, Object.assign(FAKE_FARM.json(f), { offered: FB.farmSwapId }));
  },
  async farmSwapAnswer(id, yes, req) {
    await FAKE_FARM.load();
    FAKE_FARM.swapsCheck("farm_swap_answer");
    const f = FAKE_FARM.farm();
    const me = FB.me.id;
    const s = (FB.farmSwaps || []).find((x) => x.id === id && x.to === me);
    if (!s || !s.from) throw new Error("That offer isn't there any more.");
    const a = FAKE_FARM.answered(f, req);
    if (a) return a;
    if (s.state === "gone") throw new Error("One of those postcards already went to another friend.");
    if (s.state !== "open") throw new Error("That offer's been answered already.");
    if (!FAKE_FARM.swapLive(s)) throw new Error("That offer ran out.");
    const now = FAKE_FARM.now();
    const them = s.from;
    if (!yes) {
      Object.assign(s, { state: "declined", answered: now });
      FB.farmSwapNos = FB.farmSwapNos || [];
      FB.farmSwapNos.push({ offerer: them, friend: me, give: s.give, take: s.take });
      return FAKE_FARM.answer(f, req, Object.assign(FAKE_FARM.json(f), { swap: { id, state: "declined" } }));
    }
    const nf = FAKE_FARM.nOf(them, s.give);
    const nt = FAKE_FARM.nOf(me, s.take);
    if (nf < 2 || nt < 2) {
      Object.assign(s, { state: "gone", answered: now, went: nf < 2 ? s.give : s.take });
      return FAKE_FARM.answer(f, req, Object.assign(FAKE_FARM.json(f), { swap: { id, state: "gone", card: nf < 2 ? s.give : s.take } }));
    }
    const tf = FB.farms[them];
    const at = new Date(now).toISOString();
    const petFrom = tf.postcards[s.give].pet;
    const petTo = f.postcards[s.take].pet;
    tf.postcards[s.give].n--;
    f.postcards[s.take].n--;
    const add = (g, card, pet, by) => (g.postcards[card] ? g.postcards[card].n++ : (g.postcards[card] = { card, n: 1, pet, first_at: at, given: true, given_by: by }));
    add(f, s.give, petFrom, them);
    add(tf, s.take, petTo, me);
    for (const x of FB.farmSwaps) if (x.state === "open" && x.id !== id && x.made > now - FAKE_FARM.G.SWAP.days * 86400000) {
      if (nf - 1 < 2 && ((x.from === them && x.give === s.give) || (x.to === them && x.take === s.give))) Object.assign(x, { state: "gone", answered: now, went: s.give });
      else if (nt - 1 < 2 && ((x.from === me && x.give === s.take) || (x.to === me && x.take === s.take))) Object.assign(x, { state: "gone", answered: now, went: s.take });
    }
    const gf = FAKE_FARM.placeGems(tf).reduce((n, x) => n + x.gems, 0);
    const gt = FAKE_FARM.placeGems(f).reduce((n, x) => n + x.gems, 0);
    Object.assign(s, { state: "swapped", answered: now, gems_from: gf, gems_to: gt });
    return FAKE_FARM.answer(f, req, Object.assign(FAKE_FARM.json(f), { swap: { id, state: "swapped", card: s.give, gems: gt } }));
  },
  async farmSwapBack(id, req) {
    await FAKE_FARM.load();
    FAKE_FARM.swapsCheck("farm_swap_back");
    const f = FAKE_FARM.farm();
    const me = FB.me.id;
    const s = (FB.farmSwaps || []).find((x) => x.id === id && x.from === me);
    const a = FAKE_FARM.answered(f, req);
    if (a) return a;
    if (!s) throw new Error("That offer isn't there any more.");
    if (s.state !== "open") throw new Error("That offer's been answered already.");
    FB.farmSwaps = FB.farmSwaps.filter((x) => x !== s);
    return FAKE_FARM.answer(f, req, Object.assign(FAKE_FARM.json(f), { back: id }));
  },
  async farmSwapOff(friend, off, req) {
    await FAKE_FARM.load();
    FAKE_FARM.swapsCheck("farm_swap_off");
    const f = FAKE_FARM.farm();
    const me = FB.me.id;
    const a = FAKE_FARM.answered(f, req);
    if (a) return a;
    if (!friend || friend === me) throw new Error("Choose a friend.");
    FB.farmSwapBlocks = FB.farmSwapBlocks || [];
    if (off) {
      if (!areFriends(me, friend)) throw new Error("Choose a friend.");
      if (!FB.farmSwapBlocks.some((b) => b.owner === me && b.friend === friend)) FB.farmSwapBlocks.push({ owner: me, friend });
      for (const s of FB.farmSwaps || []) if (s.to === me && s.from === friend && s.state === "open") Object.assign(s, { state: "lapsed", answered: FAKE_FARM.now() });
    } else FB.farmSwapBlocks = FB.farmSwapBlocks.filter((b) => !(b.owner === me && b.friend === friend));
    return FAKE_FARM.answer(f, req, Object.assign(FAKE_FARM.json(f), { swaps_off: off }));
  },
  async farmMine() {
    await FAKE_FARM.load();
    // (a blip: the first FB.farmMineFails reads fail (steps109: the island's farm read tried again))
    FB.farmMineCalls = (FB.farmMineCalls || 0) + 1;
    if (FB.farmMineFails > 0) {
      FB.farmMineFails--;
      throw new Error("Failed to fetch");
    }
    FB.farms = FB.farms || {};
    return FB.farms[FB.me.id] ? FAKE_FARM.json(FB.farms[FB.me.id]) : null;
  },
  async farmAct(plots, what, cropId, req) {
    await FAKE_FARM.load();
    const G = FAKE_FARM.G;
    const f = FAKE_FARM.farm();
    const old = FAKE_FARM.answered(f, req);
    if (old) return old;
    if (!["plant", "tend", "harvest", "dig", "feed"].concat(FB.farmSoilOff ? [] : ["feed_fast"]).includes(what)) throw new Error("The farm can't do that.");
    if (!Array.isArray(plots) || !plots.length || plots.length > (FB.farmGiantsOff ? 24 : 25)) throw new Error(FB.farmGiantsOff ? "Choose 1 to 24 plots." : "Choose 1 to 25 plots."); // (update 46: and the big bed)
    if (what === "feed_fast" && plots.length > 1) throw new Error("Fast fertiliser goes on one crop at a time.");
    const base = String(cropId || "").split("~")[0];
    const pick = what === "plant" ? FAKE_FARM.crop(base) : null;
    if (what === "plant" && (!pick || (cropId.includes("~") && (cropId !== base + "~rare" || FB.farmRareOff || pick.special)) || (pick.special && FB.farmPreciousOff))) throw new Error("There are no seeds like that.");
    const plantRare = what === "plant" && cropId === base + "~rare";
    if (plantRare && pick.harvests > 1) throw new Error("Rare seeds are for crops that crop once.");
    const ready0 = what === "harvest" && !FB.farmRareOff ? FAKE_FARM.ready(f) : [];
    const now = FAKE_FARM.now();
    const today = FAKE_FARM.day();
    const done = [];
    const skipped = [];
    const skip = (plot, why) => skipped.push({ plot, why });
    let gained = 0;
    let grapesGold = 0; // (update 70: grapes' farm gold, one line for the whole harvest)
    const lanBy = {}; // (update 76: tokens from event crops, one line a kind (update 85); after the event, their worth in farm gold)
    const lateBy = {};
    let tendUsed = f.tend_day === today ? f.tend_xp : 0;
    for (const pl of [...new Set(plots)]) {
      const p = f.plotRows.find((x) => x.plot === pl);
      if (!p) { skip(pl, (pl >= 0 && pl <= 23) || pl === 100 ? "not yours yet" : "no such plot"); continue; }
      if (what === "plant") {
        if (p.crop) { skip(pl, "already planted"); continue; }
        // (update 46: the big bed grows giants only, and giants only grow there)
        if (!FB.farmGiantsOff && (pl === 100) !== (pick.special === "giant")) { skip(pl, pl === 100 ? "the big bed grows giants" : "giants grow on the big bed"); continue; }
        if ((!pick.for_sale && !["precious", "giant", "plant", "feed", "guard", "travel", "trip", "event"].includes(pick.special)) || pick.level > f.level) { skip(pl, "not open to you yet"); continue; } // (update 45, 46, 48: precious seeds, giants and special plants planted as any)
        if (pick.special === "event" && !FAKE_FARM.eventNow(f, pick.event)) { skip(pl, "the event is over"); continue; } // (update 76: only while it's on)
        // (update 48: one of each special plant planted at a time, so powers never stack)
        if (pick.special === "plant" && f.plotRows.some((q) => q.crop === pick.id)) { skip(pl, "one at a time"); continue; }
        if (!(f.items["seed." + cropId] >= 1)) { skip(pl, "no seeds left"); continue; }
        f.items["seed." + cropId]--;
        FAKE_FARM.start(p, pick, 0, f);
        p.planted_day = today;
        p.rare = plantRare;
        p.golden = false;
        if (plantRare && !FAKE_FARM.f1Off() && ((f.rare_held_golden || 0) > 0 || (f.rare_held_plain || 0) > 0)) {
          // (update 69: each dug rare seed's roll kept, counted: a golden one's first, then a plain one's)
          p.golden = (f.rare_held_golden || 0) > 0;
          if (p.golden) f.rare_held_golden--; else f.rare_held_plain--;
        } else if (plantRare && typeof f.rare_held === "boolean") {
          p.golden = f.rare_held; // (a dug rare seed's roll kept: never rolled again)
          f.rare_held = null;
        } else if (plantRare) {
          f.rare_since = f.rare_since || 0;
          // (update 69: the promise by rare harvests (the Crop book's), the rare crops growing counted, none golden growing)
          const growingRare = f.plotRows.filter((q) => q !== p && q.crop && q.rare);
          p.golden = (typeof FB.farmGolden === "number" ? FB.farmGolden : 1) < G.GOLDEN.chance || (FAKE_FARM.f1Off() ? f.rare_since + 1 >= G.GOLDEN.sure : (f.rare_harvests_since || 0) + growingRare.filter((q) => !q.golden).length + 1 >= G.GOLDEN.sure && !growingRare.some((q) => q.golden));
          f.rare_since = p.golden ? 0 : f.rare_since + 1;
        }
        FAKE_FARM.count(f, "plant", 1, today);
        done.push({ plot: pl, crop: pick.id, rare: plantRare });
        continue;
      }
      if (!p.crop) { skip(pl, "nothing growing"); continue; }
      const c = FAKE_FARM.crop(p.crop);
      const prog = G.progressAt(p, c, now);
      if (what === "tend") {
        if (prog >= 1) { skip(pl, "ripe: its care is settled"); continue; }
        const come = p.problems.map((x, n) => Object.assign(x, { n })).filter((x) => !x.fixed && x.at <= prog + 1e-9 && (FAKE_FARM.trickRewardsOff() || !FAKE_FARM.trickGone(p, x, now)));
        if (!come.length) { skip(pl, "nothing to tend"); continue; }
        come.forEach((x) => (x.fixed = true));
        const plain = come.filter((x) => !x.trick).length; // (a friend's trick: no XP, not counted)
        const give = FAKE_FARM.limitsOn() ? Math.min(plain, Math.max(FAKE_FARM.OLD.tendXp - tendUsed, 0)) : plain; // (update 47: no daily cap)
        // (update 58: a friend's trick pulled, in time or late: your reward; its hold stops now)
        let rxp = 0;
        let rgold = 0;
        if (!FAKE_FARM.trickRewardsOff()) for (const x of come.filter((y) => y.trick)) {
          const t = (p.tricks || []).find((y) => y.n === x.n);
          if (!t) continue;
          t.pulled = now;
          rxp += FAKE_FARM.ownerXp(c, p.tier);
          rgold += FAKE_FARM.ownerGold(c, t.pay);
        }
        rxp = Math.round(rxp * 100) / 100;
        if (rgold) FAKE_FARM.pay(f, "gold", rgold, "A trick pulled");
        gained += give + rxp;
        tendUsed += give;
        FAKE_FARM.count(f, "tend", plain, today);
        done.push(Object.assign({ plot: pl, fixed: come.length }, rxp || rgold ? { reward: { xp: rxp, gold: rgold } } : {}));
      } else if (what === "harvest") {
        if (prog < 1) { skip(pl, "not ripe yet"); continue; }
        // (one sum (update 42): the fruit × the soil, rounded, after care, less what friends picked; then luck)
        const tier = FB.farmSoilOff ? 0 : p.tier || 0;
        const base = FAKE_FARM.base(p, c);
        const ate = FAKE_FARM.ate(p, c); // (update 70: in base already)
        let kept = Math.max(0, base - (p.picked || 0));
        // (update 48: the special plants beside it at its start: the honey bush's more fruit (before luck), marigolds'
        // XP, the clover's luck)
        const bs = (p.boosts || []).map((id) => FAKE_FARM.crop(id)).filter(Boolean);
        const sum = (what) => bs.filter((k) => k.power === what).reduce((t, k) => t + Number(k.power_n), 0);
        const sellMore = !FAKE_FARM.f2Off() && !c.special ? Math.round(kept * Number(c.sell) * sum("sell")) : 0; // (update 70: grapes beside it, before honey and luck)
        grapesGold += sellMore;
        const extra = G.honeyExtra(kept, sum("fruit"));
        kept += extra;
        const moreLuck = bs.filter((k) => k.power === "luck").reduce((t, k) => Math.max(t, Number(k.power_n)), 1);
        const luck = !FB.farmSoilOff && typeof FB.farmLuck === "number" && c.special !== "giant" && c.special !== "plant" && c.special !== "feed" && c.special !== "guard" && c.special !== "trip" ? G.luckOf(FB.farmLuck, tier, c.grow, moreLuck) : null; // (update 68: nor travel berries) // (update 49: nor grass) // (update 46: a giant never rolls; 48: nor a special plant)
        let item = (c.special === "giant" && FAKE_FARM.pickAllOff() ? c.base : c.id) + (p.rare ? "~rare" : ""); // (update 46: a giant's harvest is its base crop's fruit; update 60: its own)
        if (luck) {
          kept *= luck.qty;
          if (luck.price > 1) item = item + "~" + luck.id;
          f.found = f.found || {};
          f.found[c.id + ":" + luck.id] = (f.found[c.id + ":" + luck.id] || 0) + 1;
        }
        if (kept) FAKE_FARM.give(f, item, kept);
        const golden = Boolean(p.rare && p.golden);
        const keeps = Boolean(c.special) && c.special !== "feed" && c.special !== "event"; // (update 49: grass's never a keepsake; 76: nor an event's crop)
        const keepsake = keeps && !FB.farmPreciousOff && !(f.found || {})[c.id + ":" + c.special]; // (update 45, 46: its first harvest a keepsake)
        if (keeps) FAKE_FARM.find(f, c.id, c.special);
        if (p.rare) (FAKE_FARM.find(f, c.id, "rare"), (f.rare_harvests_since = p.golden ? 0 : (f.rare_harvests_since || 0) + 1));
        if (golden) (FAKE_FARM.give(f, "bean.golden", G.GOLDEN.beans), FAKE_FARM.find(f, c.id, "golden"));
        const xp = FB.farmSoilOff ? c.xp : Math.round(100 * c.xp * G.TIERS[tier].xp * (1 + sum("xp"))) / 100; // (update 48: marigolds' XP)
        gained += xp;
        FAKE_FARM.count(f, "harvest", 1, today);
        FAKE_FARM.count(f, "kind:" + c.id, 1, null);
        // (update 48: the lantern tree's seeds with each harvest; each harvest toward the challenges)
        let seeds = null;
        if (!FAKE_FARM.specialOff()) {
          if (c.power === "seeds") {
            const sd = FAKE_FARM.daySeed(f.level);
            if (sd) (FAKE_FARM.give(f, "seed." + sd.id, Number(c.power_n)), (seeds = { crop: sd.id, n: Number(c.power_n) }));
          }
          FAKE_FARM.challengeStep(f, c, Boolean(luck));
        }
        // (update 76: an event crop's red lanterns, fixed (never by luck), counted toward its steps while it's on)
        let lan = 0;
        if (c.special === "event") {
          const ev = FAKE_FARM.eventNow(f, c.event);
          if (ev) (lan = c.lanterns), (lanBy[c.event] = (lanBy[c.event] || 0) + lan), (f.totals["event:" + ev.id] = (f.totals["event:" + ev.id] || 0) + lan);
          else lateBy[c.event] = (lateBy[c.event] || 0) + c.lanterns * FAKE_FARM.lanternGold(f.level, c.event);
        }
        done.push(Object.assign({ plot: pl, crop: c.id, fruit: kept, picked: p.picked || 0, lost: Math.round(c.fruit * (c.special === "trip" ? 1 : G.TIERS[tier].crop)) - base - ate, xp }, FAKE_FARM.f2Off() ? {} : { ate, grapes: sellMore }, FB.farmSoilOff ? {} : { luck: luck ? luck.id : null, item }, FB.farmRareOff ? {} : { rare: Boolean(p.rare), golden, beans: golden ? G.GOLDEN.beans : 0 }, FB.farmPreciousOff ? {} : { keepsake }, FAKE_FARM.specialOff() ? {} : { extra, boosts: (p.boosts || []).slice(), seeds }, FAKE_FARM.eventOff() ? {} : { lanterns: lan }));
        if (p.cycle + 1 < c.harvests) FAKE_FARM.start(p, c, p.cycle + 1, f);
        else FAKE_FARM.empty(p);
      } else if (what === "dig") {
        const seed = p.cycle === 0 && prog < G.STAGE_AT[1] && !(c.special === "plant" && !FAKE_FARM.specialOff()); // (update 48: a special plant's seed never comes back)
        if (seed) { FAKE_FARM.give(f, "seed." + c.id + (p.rare ? "~rare" : ""), 1); FAKE_FARM.count(f, "plant", -1, p.planted_day); }
        if (seed && p.rare && !FAKE_FARM.f1Off()) { if (p.golden) f.rare_held_golden = (f.rare_held_golden || 0) + 1; else f.rare_held_plain = (f.rare_held_plain || 0) + 1; } // (update 69: each one's roll kept, counted)
        else if (seed && p.rare) f.rare_held = Boolean(p.golden); // (its roll kept for the next rare one planted)
        done.push({ plot: pl, crop: c.id, seed });
        FAKE_FARM.empty(p);
      } else if (what === "feed") {
        if (prog >= 1) { skip(pl, "ripe already"); continue; }
        const s = G.feedSkip(p, c, now);
        if ((p.fed || 0) & (1 << s.stage)) { skip(pl, "fed this stage"); continue; }
        const add = Math.round(s.skip);
        if (add < 1) { skip(pl, "nearly ripe"); continue; }
        if (!(f.items.fertiliser >= 1)) { skip(pl, "no fertiliser left"); continue; }
        f.items.fertiliser--;
        p.skip += add;
        p.fed |= 1 << s.stage;
        FAKE_FARM.count(f, "feed", 1, today);
        done.push({ plot: pl, skip: add });
      } else if (what === "feed_fast") {
        // (update 42: 4 hours off, any stage, the problems it skips fixed (no XP); not under half an hour; 3 a day before
        // update 47 (FAKE_FARM.limitsOn()), as many as you have after)
        if (prog >= 1) { skip(pl, "ripe already"); continue; }
        if (c.special === "plant" && !FAKE_FARM.specialOff()) { skip(pl, "special"); continue; } // (update 48)
        if (c.special === "feed" && !FAKE_FARM.acornsOff()) { skip(pl, "grass"); continue; } // (update 51: never on grass)
        if (c.special === "guard") { skip(pl, "guard"); continue; } // (update 60: gems never buy protection)
        if (c.special === "event") { skip(pl, "event"); continue; } // (update 76: nothing bought with gems speeds red lanterns)
        const add = G.fastSkip(p, c, now);
        if (!add) { skip(pl, "nearly ripe"); continue; }
        const used = ((f.counts[today] || {}).feed_fast || 0);
        if (FAKE_FARM.limitsOn() && used >= FAKE_FARM.OLD.fast) { skip(pl, "three today"); continue; }
        if (!(f.items["fertiliser.fast"] >= 1)) { skip(pl, "no fast fertiliser left"); continue; }
        f.items["fertiliser.fast"]--;
        const ahead = Math.min(1, prog + add / ((p.cycle > 0 && c.regrow ? c.regrow : c.grow) * G.TIERS[p.start_tier || 0].time));
        let fixed = 0;
        for (const x of p.problems) if (!x.fixed && x.at > prog + 1e-9 && x.at <= ahead + 1e-9) (x.fixed = true), fixed++;
        p.skip += add;
        p.fast = true;
        FAKE_FARM.count(f, "feed_fast", 1, today);
        done.push(Object.assign({ plot: pl, skip: add, fixed }, FAKE_FARM.limitsOn() ? { left_today: FAKE_FARM.OLD.fast - used - 1 } : {}));
      }
    }
    if (what === "tend") { f.tend_day = today; f.tend_xp = tendUsed; }
    // (update 48: the gifts friends took from a special plant that's gone)
    // (update 60: the guard and the old rule gone with the crop: planted, harvested (its next crop too), dug)
    if (!FAKE_FARM.pickAllOff() && ["plant", "harvest", "dig"].includes(what)) for (const d of done) { const q = f.plotRows.find((x) => x.plot === d.plot); if (q) (q.guard = 0), (q.own_only = false); }
    if (what === "harvest" || what === "dig") FB.farmGifts = (FB.farmGifts || []).filter((g) => { if (g.owner !== FB.me.id) return true; const q = f.plotRows.find((x) => x.plot === g.plot); return q && q.crop && FAKE_FARM.giftKey(q) === g.key; });
    if (grapesGold) FAKE_FARM.pay(f, "gold", grapesGold, "Grapes beside your crops");
    for (const k of Object.keys(lanBy)) FAKE_FARM.pay(f, FAKE_FARM.moneyOf(k), lanBy[k], FAKE_FARM.tokenTitle(k) + " from your crops");
    for (const k of Object.keys(lateBy)) FAKE_FARM.pay(f, "gold", lateBy[k], FAKE_FARM.tokenTitle(k) + " after the event");
    const levels = FAKE_FARM.addXp(f, gained);
    const completed = what === "harvest" && !FB.farmRareOff ? FAKE_FARM.ready(f).filter((n) => !ready0.includes(n)) : [];
    return FAKE_FARM.answer(f, req, Object.assign(FAKE_FARM.json(f), { done, skipped, levels }, FB.farmRareOff ? {} : { completed }));
  },
  // (update 44: the crop book's call)
  async farmFinds() {
    FAKE_FARM.rare();
    await FAKE_FARM.load();
    const f = FAKE_FARM.farm();
    return JSON.parse(JSON.stringify({
      found: Object.entries(f.found || {}).map(([k, n]) => ({ crop: k.split(":")[0], what: k.split(":")[1], n, first_at: (f.foundAt || {})[k] || new Date(FAKE_FARM.now()).toISOString() })),
      harvested: Object.fromEntries(Object.entries(f.totals).filter(([k]) => k.startsWith("kind:")).map(([k, n]) => [k.slice(5), n])),
      since_golden: f.rare_harvests_since || 0, // (rare harvests since the last golden: never the hidden roll's count)
      claimed: [...f.claims].filter((k) => k.startsWith("collection:")).map((k) => Number(k.slice(11))),
      ready: FAKE_FARM.ready(f),
    }));
  },
  async farmBuy(cropId, n, req) {
    await FAKE_FARM.load();
    const f = FAKE_FARM.farm();
    const old = FAKE_FARM.answered(f, req);
    if (old) return old;
    if (cropId === "fertiliser.fast" && !FB.farmSoilOff) {
      if (!(n >= 1 && n <= 99)) throw new Error("Buy 1 to 99 bags at a time.");
      FAKE_FARM.pay(f, "gems", -(FAKE_FARM.G.FAST.gems * n), "Fast fertiliser");
      FAKE_FARM.give(f, "fertiliser.fast", n);
      FAKE_FARM.count(f, "buy_gems", n, FAKE_FARM.day());
      return FAKE_FARM.answer(f, req, FAKE_FARM.json(f));
    }
    // (update 47: a weed or a bug for tricks: farm gold by your level, only with a real friend; no task's count)
    if ((cropId === "trick.weed" || cropId === "trick.bug" || (cropId === "trick.mosquito" && !FAKE_FARM.mosquitoOff())) && !FAKE_FARM.limitsOn()) {
      if (!(n >= 1 && n <= 99)) throw new Error("Buy 1 to 99 at a time.");
      if (!FAKE_FARM.anyRealFriend(FB.me.id)) throw new Error("Tricks open once you've been friends a day with someone who plays their farm.");
      FAKE_FARM.pay(f, "gold", -(FAKE_FARM.level(f.level).trick * n), cropId === "trick.weed" ? "Weeds" : cropId === "trick.mosquito" ? "Mosquitoes" : "Bugs");
      // (update 61: the lowest price a unit paid for what's in the bag (a trick's rewards never more than it))
      if (!FAKE_FARM.mosquitoOff()) {
        const price = FAKE_FARM.level(f.level).trick;
        f.paid = f.paid || {};
        f.paid[cropId] = !(f.items[cropId] > 0) || f.paid[cropId] === undefined ? price : Math.min(f.paid[cropId], price);
      }
      FAKE_FARM.give(f, cropId, n);
      return FAKE_FARM.answer(f, req, FAKE_FARM.json(f));
    }
    const c = FAKE_FARM.crop(cropId);
    // (update 45: a precious seed: golden beans, never gold or gems)
    if (c && c.special === "precious" && !FB.farmPreciousOff) {
      if (c.level > f.level) throw new Error("You can buy " + (c.one || c.name) + " seeds from level " + c.level + ".");
      if (!(n >= 1 && n <= 99)) throw new Error("Buy 1 to 99 seeds at a time.");
      if (!((f.items["bean.golden"] || 0) >= c.beans * n)) throw new Error("Not enough golden beans.");
      f.items["bean.golden"] -= c.beans * n;
      FAKE_FARM.give(f, "seed." + c.id, n);
      FAKE_FARM.count(f, "buy", n, FAKE_FARM.day());
      return FAKE_FARM.answer(f, req, FAKE_FARM.json(f));
    }
    // (update 46: a giant's seed: farm gold, one held at a time, only with the big bed)
    if (c && c.special === "giant" && !FB.farmGiantsOff) {
      if (!f.bigbed) throw new Error("Giant seeds grow on the big bed: get it in the Shop first.");
      if (c.level > f.level) throw new Error("You can buy " + c.name + " seeds from level " + c.level + ".");
      if (n !== 1) throw new Error("Giant seeds: one at a time.");
      if ((f.items["seed." + c.id] || 0) >= 1) throw new Error("You have a " + c.name.toLowerCase() + " seed already: plant it on the big bed.");
      FAKE_FARM.pay(f, "gold", -c.seed, "Giant seeds");
      FAKE_FARM.give(f, "seed." + c.id, 1);
      FAKE_FARM.count(f, "buy", 1, FAKE_FARM.day());
      return FAKE_FARM.answer(f, req, FAKE_FARM.json(f));
    }
    // (update 48: a special plant's seed: farm gold (never discounted), from its level, once its challenge is done)
    if (c && c.special === "plant" && !FAKE_FARM.specialOff()) {
      if (c.level > f.level) throw new Error("You can buy " + (c.one || c.name) + " seeds from level " + c.level + ".");
      if (!FAKE_FARM.challenge(f, c.id).done) throw new Error("Finish its challenge first: " + FAKE_FARM.G.challengeWords(c).replace(/^\w/, (x) => x.toLowerCase()) + ".");
      if (!(n >= 1 && n <= 99)) throw new Error("Buy 1 to 99 seeds at a time.");
      FAKE_FARM.pay(f, "gold", -(c.seed * n), "Special plants");
      FAKE_FARM.give(f, "seed." + c.id, n);
      FAKE_FARM.count(f, "buy", n, FAKE_FARM.day());
      return FAKE_FARM.answer(f, req, FAKE_FARM.json(f));
    }
    // (update 49: grass seeds, only once you have the paddock)
    if (c && c.special === "feed" && !FAKE_FARM.ranchOff()) {
      if (!f.ranch) throw new Error("Grass seeds come once you have the paddock: grass is food for your animals.");
      if (c.level > f.level) throw new Error("You can buy " + c.name + " seeds from level " + c.level + ".");
      if (!(n >= 1 && n <= 99)) throw new Error("Buy 1 to 99 seeds at a time.");
      FAKE_FARM.pay(f, "gold", -(c.seed * n), "Grass seeds");
      FAKE_FARM.give(f, "seed." + c.id, n);
      FAKE_FARM.count(f, "buy", n, FAKE_FARM.day());
      return FAKE_FARM.answer(f, req, FAKE_FARM.json(f));
    }
    // (update 60: guard berry seeds, the Rare tab's: one at a time, one a day (today's by the ledger))
    if (c && c.special === "guard" && !FAKE_FARM.pickAllOff()) {
      if (c.level > f.level) throw new Error("You can buy guard berry seeds from level " + c.level + ".");
      if (n !== 1) throw new Error("Guard berry seeds: one a day.");
      if (f.ledger.some((l) => l.reason === "Guard berry seeds" && FAKE_FARM.G.farmDay(Date.parse(l.at)) === FAKE_FARM.day())) throw new Error("You've bought today's guard berry seed: the next one tomorrow.");
      FAKE_FARM.pay(f, "gold", -c.seed, "Guard berry seeds");
      FAKE_FARM.give(f, "seed." + c.id, 1);
      FAKE_FARM.count(f, "buy", 1, FAKE_FARM.day());
      return FAKE_FARM.answer(f, req, FAKE_FARM.json(f));
    }
    // (update 76: an event's seeds while it's on, from its level, at their price for your level)
    if (c && c.special === "event") {
      if (!FAKE_FARM.eventNow(f, c.event)) throw new Error("Those seeds come with their event.");
      if (c.level > f.level) throw new Error("You can buy " + c.name + " seeds from level " + c.level + ".");
      if (c.premium && !(f.unlocks || []).includes(c.id)) throw new Error("The " + c.name.toLowerCase() + " comes from the premium side's steps."); // (update 78)
      if (!(n >= 1 && n <= 99)) throw new Error("Buy 1 to 99 seeds at a time.");
      const price = (FAKE_FARM.eventPrice(c.id, f.level) || c).seed;
      FAKE_FARM.pay(f, "gold", -(price * n), "Seeds");
      const k = "seed." + c.id;
      const had = f.items[k] || 0;
      FAKE_FARM.give(f, k, n);
      f.paid = f.paid || {};
      f.paid[k] = !had || f.paid[k] === undefined ? price : Math.min(f.paid[k], price); // (the lowest price paid: what the end gives back)
      FAKE_FARM.count(f, "buy", n, FAKE_FARM.day());
      return FAKE_FARM.answer(f, req, FAKE_FARM.json(f));
    }
    if (!c || !c.for_sale) throw new Error("Those seeds aren't for sale.");
    if (c.level > f.level) throw new Error("You can buy " + c.name + " seeds from level " + c.level + ".");
    if (!(n >= 1 && n <= 99)) throw new Error("Buy 1 to 99 seeds at a time.");
    FAKE_FARM.pay(f, "gold", -((c.id === FAKE_FARM.plantOfDay(f) ? FAKE_FARM.G.halfPrice(c.seed) : c.seed) * n), "Seeds"); // (update 48: the plant of the day at half price)
    FAKE_FARM.give(f, "seed." + c.id, n);
    FAKE_FARM.count(f, "buy", n, FAKE_FARM.day());
    return FAKE_FARM.answer(f, req, FAKE_FARM.json(f));
  },
  async farmSell(items, req) {
    await FAKE_FARM.load();
    const f = FAKE_FARM.farm();
    const old = FAKE_FARM.answered(f, req);
    if (old) return old;
    if (!items || typeof items !== "object" || !Object.keys(items).length) throw new Error("Choose something to sell.");
    let total = 0;
    let all = 0;
    const G = FAKE_FARM.G;
    const what = (k) => (FB.farmSoilOff ? (FAKE_FARM.crop(k) ? { crop: k, price: 1, kind: "produce" } : null) : G.itemOf(k));
    const goodsPrice = (k) => { const giant = /~giant$/.test(k) && !FAKE_FARM.acornsOff(); const kd = !FAKE_FARM.ranchOff() && FAKE_FARM.rows.ranch.kinds.find((x) => x.good === k.replace(/~giant$/, "")); return kd ? kd.sell * (giant ? G.GIANT_GOOD.price : 1) : null; }; // (update 51: a giant good 2 ×)
    if (Object.keys(items).length === 1 && what(Object.keys(items)[0]) && what(Object.keys(items)[0]).kind === "guard") throw new Error("Guard berries aren't for selling: use them to guard a crop.");
    for (const k of Object.keys(items)) if (what(k) && what(k).kind === "guard") delete items[k]; // (update 60: passed by in a sale of several)
    // (update 68: travel berries never sold: refused alone, passed by in a sale of several)
    if (Object.keys(items).length === 1 && Object.keys(items)[0] === G.TRIP_FOOD && !FAKE_FARM.tripFoodOff()) throw new Error("Travel berries aren't for selling: they take your pet travelling.");
    if (!FAKE_FARM.tripFoodOff()) delete items[G.TRIP_FOOD];
    for (const [k, n] of Object.entries(items)) {
      const it = what(k);
      if (it && it.kind === "feed") throw new Error("Grass is for your animals: put it in the trough."); // (update 49)
      if (it && it.kind === "goods" && goodsPrice(k) !== null) {
        if (!(Number.isInteger(n) && n >= 1)) throw new Error("Choose how many to sell.");
        if ((f.items[k] || 0) < n) throw new Error("You haven't got enough of those.");
        continue;
      }
      const c = it && it.kind === "produce" ? FAKE_FARM.crop(it.crop) : null;
      if (!c) throw new Error("You can't sell that.");
      if (!(Number.isInteger(n) && n >= 1)) throw new Error("Choose how many to sell.");
      if ((f.items[k] || 0) < n) throw new Error("You haven't got enough of those.");
    }
    // (update 66: a travel crop at its price for your level)
    const sellOf = (c) => (c.special === "travel" ? FAKE_FARM.G.travelPrice(FAKE_FARM.rowsNow(), f.level, c) : c.special === "event" ? (FAKE_FARM.eventPrice(c.id, f.level) || c).sell : c.sell); // (update 76: an event crop's by your level)
    for (const [k, n] of Object.entries(items)) (f.items[k] -= n), (total += (what(k).kind === "goods" ? goodsPrice(k) : sellOf(FAKE_FARM.crop(what(k).crop)) * what(k).price) * n), (all += n);
    FAKE_FARM.pay(f, "gold", total, "Sold");
    FAKE_FARM.count(f, "sell", all, FAKE_FARM.day());
    return FAKE_FARM.answer(f, req, Object.assign(FAKE_FARM.json(f), { sold: all, gold: total }));
  },
  // (update 42: the next plot's soil one tier better: the lowest tier first, then the lowest plot)
  async farmSoil(req) {
    FAKE_FARM.soil();
    await FAKE_FARM.load();
    const G = FAKE_FARM.G;
    const f = FAKE_FARM.farm();
    const old = FAKE_FARM.answered(f, req);
    if (old) return old;
    const p = f.plotRows.filter((x) => x.plot < 24).sort((a, b) => (a.tier || 0) - (b.tier || 0) || a.plot - b.plot)[0]; // (update 46: never the big bed)
    const t = G.TIERS[(p.tier || 0) + 1];
    if (!t) throw new Error("Every plot has the best soil already.");
    if (f.level < t.level) throw new Error("You can get " + t.name + " from level " + t.level + ".");
    if (t.beans && !((f.items["bean.golden"] || 0) >= t.beans)) throw new Error(t.name + " needs " + t.beans + " golden bean" + (t.beans === 1 ? "" : "s") + ".");
    FAKE_FARM.pay(f, "gold", -t.price, t.name);
    if (t.beans) f.items["bean.golden"] -= t.beans;
    p.tier = (p.tier || 0) + 1;
    FAKE_FARM.count(f, "soil", 1, FAKE_FARM.day());
    return FAKE_FARM.answer(f, req, Object.assign(FAKE_FARM.json(f), { soil: { plot: p.plot, tier: p.tier } }));
  },
  // (update 46: the big bed: from level 30, once, its price; plot 100 made)
  async farmBuyBigBed(req) {
    await FAKE_FARM.load();
    if (FB.farmGiantsOff) throw new Error("Could not find the function public.farm_buy_bigbed in the schema cache");
    const G = FAKE_FARM.G;
    const f = FAKE_FARM.farm();
    const old = FAKE_FARM.answered(f, req);
    if (old) return old;
    if (f.bigbed) throw new Error("You have the big bed already.");
    if (f.level < G.BIGBED.level) throw new Error("You can get the big bed from level " + G.BIGBED.level + ".");
    FAKE_FARM.pay(f, "gold", -G.BIGBED.price, "The big bed");
    f.bigbed = FAKE_FARM.day();
    if (!f.plotRows.some((x) => x.plot === 100)) f.plotRows.push(FAKE_FARM.empty({ plot: 100 }));
    return FAKE_FARM.answer(f, req, FAKE_FARM.json(f));
  },
  async farmBuyPlot(req) {
    await FAKE_FARM.load();
    const f = FAKE_FARM.farm();
    const old = FAKE_FARM.answered(f, req);
    if (old) return old;
    if (f.plots >= 24) throw new Error("Your farm has all 24 plots.");
    const l = FAKE_FARM.rows.land.find((x) => x.plot === f.plots);
    if (l.level > f.level) throw new Error("Your next plot comes at level " + l.level + ".");
    FAKE_FARM.pay(f, "gold", -l.price, "Plot " + (l.plot + 1));
    f.plotRows.push(FAKE_FARM.empty({ plot: l.plot }));
    f.plots++;
    return FAKE_FARM.answer(f, req, FAKE_FARM.json(f));
  },
  async farmExchange(n, req) {
    await FAKE_FARM.load();
    const f = FAKE_FARM.farm();
    const old = FAKE_FARM.answered(f, req);
    if (old) return old;
    if (!FAKE_FARM.clockOff() && FAKE_FARM.isTester(FB.me)) throw new Error("Testers' farms can't change gold into Sunrise coins."); // (update 53)
    if (!(n >= 1 && n <= 1000)) throw new Error("Choose how many Sunrise coins.");
    const space = FAKE_FARM.room(f);
    if (n > Math.floor(space)) throw new Error("You can change up to " + Math.floor(space) + " Sunrise coins now: the room fills up again over time.");
    if (FB.coinsBroken) throw new Error("The coins test error");
    FAKE_FARM.pay(f, "gold", -n * FAKE_FARM.G.EXCHANGE, "Sunrise coins");
    f.room = space - n;
    f.room_at = FAKE_FARM.now();
    (FB.ledger = FB.ledger || []).push({ user: FB.me.id, amount: n, reason: "From your farm", at: new Date().toISOString() });
    FAKE_FARM.count(f, "exchange", n, FAKE_FARM.day());
    return FAKE_FARM.answer(f, req, Object.assign(FAKE_FARM.json(f), { coins: FAKE_COINS.balance() }));
  },
  // The farm's friends (update 39, stage 3a): as farm_friends, farm_visit, farm_look, farm_help, farm_log_read, farm_thank
  async farmFriends() {
    if (FB.farmFriendsOff) throw new Error("Could not find the function public.farm_friends in the schema cache");
    await FAKE_FARM.load();
    const me = FB.me.id;
    if ((FB.restricted || []).includes(me)) throw new Error("You can't visit friends' farms right now.");
    const now = FAKE_FARM.now();
    return Object.entries(FB.farms || {}).filter(([id]) => FAKE_FARM.friendOk(me, id)).map(([id, f]) => ({ id, name: FAKE_FARM.name(id), level: f.level, needs_help: f.plotRows.some((p) => FAKE_FARM.needsHelp(p, now, me)), can_pick: !FB.farmPickingOff && FAKE_FARM.realFriends(me, id) && f.plotRows.some((p) => FAKE_FARM.pickable(me, id, p, now)) }))
      .sort((a, b) => Number(b.needs_help) - Number(a.needs_help) || a.name.toLowerCase().localeCompare(b.name.toLowerCase()));
  },
  async farmVisit(friend) {
    await FAKE_FARM.load();
    const me = FB.me.id;
    const f = FAKE_FARM.checkFriend(me, friend);
    if (!FAKE_FARM.friendDay(me, friend, "visit", 0)) {
      FAKE_FARM.friendDay(me, friend, "visit", 1);
      FAKE_FARM.log(f, me, "visit");
    }
    return FAKE_FARM.visitJson(me, friend);
  },
  async farmLook(friend) {
    await FAKE_FARM.load();
    FAKE_FARM.checkFriend(FB.me.id, friend);
    return FAKE_FARM.visitJson(FB.me.id, friend);
  },
  async farmHelp(friend, plots, req) {
    await FAKE_FARM.load();
    const G = FAKE_FARM.G;
    const me = FB.me.id;
    const f = FAKE_FARM.checkFriend(me, friend);
    const mine = FAKE_FARM.farm();
    const old = FAKE_FARM.answered(mine, req);
    if (old) return old;
    if (!Array.isArray(plots) || !plots.length || plots.length > (FB.farmGiantsOff ? 24 : 25)) throw new Error(FB.farmGiantsOff ? "Choose 1 to 24 plots." : "Choose 1 to 25 plots.");
    const now = FAKE_FARM.now();
    const done = [];
    const skipped = [];
    let fixedAll = 0;
    let plainAll = 0;
    let hxp = 0;
    let hgold = 0;
    for (const pl of [...new Set(plots)]) {
      const p = f.plotRows.find((x) => x.plot === pl);
      if (!p || !p.crop) { skipped.push({ plot: pl, why: "nothing growing" }); continue; }
      const prog = G.progressAt(p, FAKE_FARM.crop(p.crop), now);
      if (prog >= 1) { skipped.push({ plot: pl, why: "ripe: its care is settled" }); continue; }
      const on = !FAKE_FARM.trickRewardsOff();
      const come = p.problems.map((x, n) => Object.assign(x, { n })).filter((x) => !x.fixed && x.at <= prog + 1e-9 && (!on || (!FAKE_FARM.trickGone(p, x, now) && !(x.trick && ((p.tricks || []).find((t) => t.n === x.n) || {}).friend === me)))); // (update 58: never your own trick; one past its time gone)
      if (!come.length) { skipped.push({ plot: pl, why: "nothing to tend" }); continue; }
      come.forEach((x) => (x.fixed = true));
      fixedAll += come.length;
      plainAll += come.filter((x) => !x.trick).length;
      // (update 58: a friend's trick pulled as help: a tenth of the owner's reward, the helper's)
      if (on) for (const x of come.filter((y) => y.trick)) {
        const t = (p.tricks || []).find((y) => y.n === x.n);
        if (!t) continue;
        t.pulled = now;
        const c = FAKE_FARM.crop(p.crop);
        hxp += Math.round(100 * FAKE_FARM.TK().helper * FAKE_FARM.ownerXp(c, p.tier)) / 100; // (update 70: helper 1: the whole reward)
        hgold += Math.round(FAKE_FARM.TK().helper * FAKE_FARM.ownerGold(c, t.pay));
      }
      done.push({ plot: pl, fixed: come.length });
    }
    let give = 0;
    if (fixedAll) {
      give = FAKE_FARM.limitsOn() ? Math.min(plainAll, FAKE_FARM.helpXpLeft(me)) : plainAll; // (update 47: no daily cap)
      FAKE_FARM.friendDay(me, friend, "help_xp", give);
      FAKE_FARM.count(mine, "help", plainAll, FAKE_FARM.day());
      FAKE_FARM.log(f, me, "help", fixedAll);
    }
    hxp = Math.round(hxp * 100) / 100;
    if (hgold) FAKE_FARM.pay(mine, "gold", hgold, "A trick pulled for a friend");
    const levels = FAKE_FARM.addXp(mine, give + hxp);
    return FAKE_FARM.answer(mine, req, Object.assign(FAKE_FARM.visitJson(me, friend), { done, skipped, xp: give + hxp, levels, me: { level: mine.level, xp: mine.xp, gold: mine.wallet.gold } }, FAKE_FARM.trickRewardsOff() ? {} : { trick_reward: { xp: hxp, gold: hgold } }));
  },
  async farmLog() {
    await FAKE_FARM.load();
    const me = FB.me.id;
    const f = FAKE_FARM.farm();
    const week = FAKE_FARM.now() - 7 * 86400000;
    const blocked = (id) => (FB.blocks || []).some((b) => (b.blocker === me && b.blocked === id) || (b.blocker === id && b.blocked === me));
    return (f.log || []).filter((x) => Date.parse(x.at) > week && !blocked(x.who)).slice().reverse().map((x) => Object.assign({}, x, { name: FAKE_FARM.name(x.who), can_thank: x.what === "help" && areFriends(me, x.who) && !(FB.restricted || []).includes(me) && !FAKE_FARM.friendDay(me, x.who, "thanks", 0) }));
  },
  // Inviting friends (update 41, stage 3c): as farm_invitable, farm_invite; FB.farmInvites [{ inviter, invitee, at,
  // rewarded_at }]; FB.farmInvitesOff: as if update 41 weren't there
  async farmInvitable() {
    if (FB.farmInvitesOff) throw new Error("Could not find the function public.farm_invitable in the schema cache");
    await FAKE_FARM.load();
    const me = FB.me.id;
    if ((FB.restricted || []).includes(me)) return [];
    const blocked = (id) => (FB.blocks || []).some((b) => (b.blocker === me && b.blocked === id) || (b.blocker === id && b.blocked === me));
    return FB.users.filter((u) => u.id !== me && areFriends(me, u.id) && !(FB.farms || {})[u.id] && !blocked(u.id)).map((u) => ({ id: u.id, name: FAKE_FARM.name(u.id), invited: (FB.farmInvites || []).some((i) => i.inviter === me && i.invitee === u.id) })).sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()));
  },
  async farmInvite(friend, req) {
    if (FB.farmInvitesOff) throw new Error("Could not find the function public.farm_invite in the schema cache");
    await FAKE_FARM.load();
    const me = FB.me.id;
    const f = FAKE_FARM.farm();
    const old = FAKE_FARM.answered(f, req);
    if (old) return old;
    const blocked = (FB.blocks || []).some((b) => (b.blocker === me && b.blocked === friend) || (b.blocker === friend && b.blocked === me));
    if (!friend || friend === me || (FB.restricted || []).includes(me) || !areFriends(me, friend) || blocked) throw new Error("That isn't one of your friends.");
    if ((FB.farms || {})[friend]) throw new Error("They've a farm already.");
    FB.farmInvites = FB.farmInvites || [];
    if (FB.farmInvites.some((i) => i.inviter === me && i.invitee === friend)) throw new Error("You've invited them already.");
    if (FB.farmInvites.filter((i) => i.inviter === me && !(FB.farms || {})[i.invitee]).length >= FAKE_FARM.G.INVITES_OPEN) throw new Error("That's 20 invites waiting: when some start a farm, invite more.");
    FB.farmInvites.push({ inviter: me, invitee: friend, at: FAKE_FARM.now(), rewarded_at: null });
    return FAKE_FARM.answer(f, req, { invited: friend });
  },
  // (blocking, as Sunrise's block_user: the block, and the friendship ended)
  async blockUser(id) {
    FB.blocks = FB.blocks || [];
    FB.blocks.push({ blocker: FB.me.id, blocked: id });
    FB.friendships = FB.friendships.filter((f) => !((f.requester === FB.me.id && f.addressee === id) || (f.requester === id && f.addressee === FB.me.id)));
  },
  // Picking, tricks, settings, dogs (update 40, stage 3b): as farm_pick, farm_trick, farm_set, farm_dog
  async farmPick(friend, plots, req) {
    FAKE_FARM.picking();
    await FAKE_FARM.load();
    const G = FAKE_FARM.G;
    const me = FB.me.id;
    const f = FAKE_FARM.checkFriend(me, friend);
    const mine = FAKE_FARM.farm();
    const old = FAKE_FARM.answered(mine, req);
    if (old) return old;
    const all = !FAKE_FARM.pickAllOff();
    if (!Array.isArray(plots) || !plots.length || plots.length > (all ? 25 : 24)) throw new Error(all ? "Choose 1 to 25 plots." : "Choose 1 to 24 plots.");
    if (!FAKE_FARM.realFriends(me, friend)) throw new Error("You can pick on a friend's farm once you've been friends a day and you've both played your farms.");
    const theirs = FAKE_FARM.settingsOf(friend);
    const now = FAKE_FARM.now();
    const chance = FAKE_FARM.dogGuards(friend) ? G.DOG_CATCH[theirs.dog] : 0;
    const done = [];
    const skipped = [];
    const caught = [];
    FB.farmPicks = FB.farmPicks || [];
    for (const pl of [...new Set(plots)]) {
      const p = f.plotRows.find((x) => x.plot === pl);
      if (!p || !p.crop) { skipped.push({ plot: pl, why: "nothing growing" }); continue; }
      const c = FAKE_FARM.crop(p.crop);
      if (G.progressAt(p, c, now) < 1) { skipped.push({ plot: pl, why: "not ripe yet" }); continue; }
      if (!all && p.rare && !FB.farmRareOff) { skipped.push({ plot: pl, why: "rare" }); continue; } // (update 44: a rare crop is its owner's own)
      if (!all && !FB.farmPreciousOff && (FAKE_FARM.crop(p.crop) || {}).special) { skipped.push({ plot: pl, why: FAKE_FARM.crop(p.crop).special }); continue; } // (update 45: nor a precious one: the reason its kind)
      if (all && p.own_only) { skipped.push({ plot: pl, why: p.rare ? "rare" : c.special || "rare" }); continue; } // (update 60: planted before it: the old rule)
      if (all && FAKE_FARM.guarded(p, c, now)) { skipped.push({ plot: pl, why: "guarded" }); continue; }
      if (all && c.special === "feed" && !FAKE_FARM.hasPaddock(me)) { skipped.push({ plot: pl, why: "no paddock" }); continue; }
      const had = FB.farmPicks.find((k) => k.owner === friend && k.plot === pl && k.started === p.started && k.friend === me);
      if (had) { skipped.push({ plot: pl, why: had.n > 0 ? "picked already" : "spotted" }); continue; }
      if (FAKE_FARM.timesPicked(friend, p) >= G.PICKS_CROP) { skipped.push({ plot: pl, why: "picked 3 times" }); continue; }
      const n = G.pickOf(FAKE_FARM.base(p, c), p.picked || 0);
      if (!n) { skipped.push({ plot: pl, why: (p.picked || 0) ? "they keep the rest" : "too small to pick" }); continue; }
      const worth = n * c.sell;
      const roll = typeof FB.farmRoll === "number" ? FB.farmRoll : Math.random();
      if (chance > 0 && roll < chance) {
        FB.farmPicks.push({ owner: friend, plot: pl, started: p.started, friend: me, n: 0 });
        const fine = Math.min(Math.floor(worth / 10), mine.wallet.gold || 0);
        if (fine > 0) { FAKE_FARM.pay(mine, "gold", -fine, "Caught by a guard dog"); FAKE_FARM.pay(f, "gold", fine, "Your guard dog caught a picker"); }
        FAKE_FARM.log(f, me, "caught", fine);
        Object.assign(f.log[f.log.length - 1], { plot: pl, crop: c.id });
        caught.push({ plot: pl, crop: c.id, fine });
      } else {
        FB.farmPicks.push({ owner: friend, plot: pl, started: p.started, friend: me, n });
        p.picked = (p.picked || 0) + n;
        const item = c.id + (all && p.rare ? "~rare" : ""); // (update 60: what the owner loses: a rare crop's rare fruit)
        FAKE_FARM.give(mine, item, n);
        FAKE_FARM.log(f, me, "pick", n);
        Object.assign(f.log[f.log.length - 1], { plot: pl, crop: c.id });
        done.push(Object.assign({ plot: pl, crop: c.id, n }, all ? { item } : {}));
      }
    }
    return FAKE_FARM.answer(mine, req, Object.assign(FAKE_FARM.visitJson(me, friend), { done, skipped, caught, me: { gold: mine.wallet.gold || 0, items: Object.fromEntries(Object.entries(mine.items).filter(([, n]) => n > 0)) } }));
  },
  async farmTrick(friend, plot, kind, req) {
    FAKE_FARM.picking();
    await FAKE_FARM.load();
    const G = FAKE_FARM.G;
    const me = FB.me.id;
    const f = FAKE_FARM.checkFriend(me, friend);
    const mine = FAKE_FARM.farm();
    const old = FAKE_FARM.answered(mine, req);
    if (old) return old;
    if (!["weeds", "bugs"].includes(kind)) throw new Error("The farm can't do that.");
    if (!FAKE_FARM.realFriends(me, friend)) throw new Error("You can play tricks on a friend's farm once you've been friends a day and you've both played your farms.");
    const p = f.plotRows.find((x) => x.plot === plot);
    if (!p || !p.crop) throw new Error("Nothing's growing there.");
    if (!FAKE_FARM.ranchOff() && FAKE_FARM.crop(p.crop).special === "feed") throw new Error("Grass is for your animals: no tricks on it."); // (update 49)
    if (!FB.farmPreciousOff && FAKE_FARM.crop(p.crop).special && FAKE_FARM.crop(p.crop).special !== "guard" && FAKE_FARM.crop(p.crop).special !== "travel" && FAKE_FARM.crop(p.crop).special !== "trip" && FAKE_FARM.crop(p.crop).special !== "event") throw new Error(({ giant: "Giant crops", plant: "Special plants" }[FAKE_FARM.crop(p.crop).special] || "Precious crops") + " are only their owner's: no tricks on them."); // (update 45, 46, 48)
    const prog = G.progressAt(p, FAKE_FARM.crop(p.crop), FAKE_FARM.now());
    if (prog >= 0.5) throw new Error("Tricks only on a crop in the first half of its growing.");
    // (a weed and a bug, once each a crop from each friend; at most 3 a crop: per plant, not per day (the product owner))
    FB.farmTricked = FB.farmTricked || [];
    if (FB.farmTricked.some((k) => k.owner === friend && k.plot === plot && k.started === p.started && k.friend === me && k.kind === kind)) throw new Error("You've put a " + (kind === "weeds" ? "weed" : "bug") + " on that crop already.");
    if (p.problems.filter((x) => x.trick).length >= G.TRICKS_CROP) throw new Error("That crop has had all the tricks it can take.");
    // (update 47: crops of half an hour or more; then one from your bag, last of all)
    if (!FAKE_FARM.limitsOn()) {
      if (FAKE_FARM.crop(p.crop).grow < G.TRICK_FROM) throw new Error("Tricks only on crops that grow for half an hour or more.");
      if (!FAKE_FARM.trickRewardsOff() && prog < G.STAGE_AT[1]) throw new Error("Tricks only on a crop once it's sprouted."); // (update 58)
      const item = G.TRICK_ITEMS[kind];
      if (!((mine.items[item] || 0) >= 1)) throw new Error("You have no " + kind + ".");
      mine.items[item]--;
    }
    let reward = null;
    let levels = [];
    if (!FAKE_FARM.trickRewardsOff()) {
      // (update 58: its index and times on the plot, the lower of the two levels' prices, the sender's thanks)
      const lvl = (L) => Number((FAKE_FARM.rows.levels.find((l) => l.level === L) || {}).trick || 0);
      let pay = Math.min(lvl(mine.level), lvl(f.level));
      if (!FAKE_FARM.mosquitoOff() && mine.paid && mine.paid[G.TRICK_ITEMS[kind]] !== undefined) pay = Math.min(pay, mine.paid[G.TRICK_ITEMS[kind]]); // (update 61: never more than you paid)
      const c = FAKE_FARM.crop(p.crop);
      (p.tricks = p.tricks || []).push({ n: p.problems.length, at: FAKE_FARM.now(), pulled: null, kind, friend: me, pay, eats: kind === "bugs" && !FAKE_FARM.f2Off() }); // (update 70: a bug eats)
      const xp = Math.round(100 * G.TRICK.senderXp * FAKE_FARM.cropXp(c, p.tier)) / 100;
      const gold = Math.round(G.TRICK.senderPay * pay);
      if (gold) FAKE_FARM.pay(mine, "gold", gold, "A trick's thanks");
      levels = FAKE_FARM.addXp(mine, xp);
      reward = { xp, gold, until: new Date(FAKE_FARM.now() + G.TRICK.window * c.grow * 1000 * G.TIERS[p.start_tier || 0].time).toISOString() };
    }
    p.problems.push({ at: Math.max(0, prog - 0.00001), kind, fixed: false, trick: true });
    FB.farmTricked.push({ owner: friend, plot, started: p.started, friend: me, kind });
    FAKE_FARM.log(f, me, "trick", 1);
    Object.assign(f.log[f.log.length - 1], { plot, crop: p.crop, kind: FAKE_FARM.limitsOn() ? null : kind });
    return FAKE_FARM.answer(mine, req, Object.assign(FAKE_FARM.visitJson(me, friend), { tricked: plot, kind }, reward ? { reward, levels } : {}, FAKE_FARM.limitsOn() ? {} : { me: Object.assign({ items: Object.fromEntries(Object.entries(mine.items).filter(([, n]) => n > 0)) }, reward ? { level: mine.level, xp: mine.xp, gold: mine.wallet.gold } : {}) }));
  },
  // ----- the ranch's calls (update 49), as its SQL -----
  async farmBuyPaddock(req) {
    FAKE_FARM.ranchCheck();
    await FAKE_FARM.load();
    const f = FAKE_FARM.farm();
    const old = FAKE_FARM.answered(f, req);
    if (old) return old;
    const P = FAKE_FARM.rows.ranch.paddock;
    if (f.ranch) throw new Error("You have the paddock already.");
    if (f.level < P.level) throw new Error("The paddock comes at level " + P.level + ".");
    FAKE_FARM.pay(f, "gold", -P.price, "The paddock");
    f.ranch = { paddock: FAKE_FARM.now(), trough: P.start * FAKE_FARM.G.RANCH.unit, settled_at: Math.floor(FAKE_FARM.now() / 1000), trough_out: null, animals: [] };
    FAKE_FARM.merchantOpen(f); // (update 51: the merchant's first day counted, its first visit fixed)
    return FAKE_FARM.answer(f, req, FAKE_FARM.json(f));
  },
  // (update 90: whether your paddock is the big one: set by the page when it puts the paddock down or grows it)
  async farmPaddockSize(big, req) {
    if (FAKE_FARM.paddockSizeOff()) throw new Error("Could not find the function public.farm_paddock_size(big, req) in the schema cache");
    FB.calls = (FB.calls || []).concat([["farmPaddockSize", Boolean(big)]]);
    await FAKE_FARM.load();
    const f = FAKE_FARM.farm();
    const old = FAKE_FARM.answered(f, req);
    if (old) return old;
    if (!f.ranch) throw new Error("Get the paddock first: it comes from the Shop's Ranch tab.");
    f.ranch.big = Boolean(big);
    return FAKE_FARM.answer(f, req, FAKE_FARM.json(f));
  },
  async farmBuyAnimal(kind, req) {
    FAKE_FARM.ranchCheck();
    await FAKE_FARM.load();
    const f = FAKE_FARM.farm();
    const old = FAKE_FARM.answered(f, req);
    if (old) return old;
    if (!f.ranch) throw new Error("Get the paddock first: it's in the Shop's Ranch part.");
    const k = FAKE_FARM.kindOf(kind);
    if (!k) throw new Error("There's no animal like that.");
    if (k.level > f.level) throw new Error("You can have a " + k.name.toLowerCase() + " from level " + k.level + ".");
    const G = FAKE_FARM.G;
    if (G.ordinaryCount(f.ranch.animals) >= G.ANIMAL_CAP) throw new Error("Your ranch has all the animals it can: 30."); // (update 56: a rare look's outside the 30)
    if (!FAKE_FARM.f2Off() && f.ranch.animals.filter((a) => a.place === "paddock").length >= FAKE_FARM.placesOf(f)) throw new Error("Your paddock's full: let an animal go or buy more room."); // (update 70)
    FAKE_FARM.settle(f);
    FAKE_FARM.pay(f, "gold", -k.price, "A " + k.name.toLowerCase());
    const room = FAKE_FARM.placesOf(f);
    const place = f.ranch.animals.filter((a) => a.place === "paddock").length < room ? "paddock" : "meadow";
    const id = f.ranch.animals.reduce((m, a) => Math.max(m, a.id), 0) + 1;
    const names = FAKE_FARM.rows.ranch.names;
    const name = names.find((n) => !f.ranch.animals.some((a) => a.name === n)) || names[0];
    const now = Math.floor(FAKE_FARM.now() / 1000);
    f.ranch.animals.push({ id, kind: k.kind, name, favourite: !f.ranch.animals.length, grown_at: now + FAKE_FARM.G.RANCH.grow, place, progress: 0, goods: 0 });
    FAKE_FARM.count(f, "animal", 1, FAKE_FARM.day());
    return FAKE_FARM.answer(f, req, Object.assign(FAKE_FARM.json(f), { animal: { id, kind: k.kind, name, place } }));
  },
  async farmNameAnimal(animal, name, favourite, req) {
    FAKE_FARM.ranchCheck();
    await FAKE_FARM.load();
    const f = FAKE_FARM.farm();
    const old = FAKE_FARM.answered(f, req);
    if (old) return old;
    const a = f.ranch && f.ranch.animals.find((x) => x.id === animal);
    if (!a) throw new Error("That isn't one of your animals.");
    if (name !== undefined && name !== null) {
      if (!FAKE_FARM.rows.ranch.names.includes(name)) throw new Error("Choose a name from the list.");
      a.name = name;
    }
    if (favourite === true) for (const x of f.ranch.animals) x.favourite = x === a;
    else if (favourite === false) a.favourite = false;
    return FAKE_FARM.answer(f, req, FAKE_FARM.json(f));
  },
  async farmSwapAnimal(comeIn, goOut, req) {
    FAKE_FARM.ranchCheck();
    await FAKE_FARM.load();
    const f = FAKE_FARM.farm();
    const old = FAKE_FARM.answered(f, req);
    if (old) return old;
    const inn = f.ranch && f.ranch.animals.find((x) => x.id === comeIn && x.place === "meadow");
    if (!inn) throw new Error("That animal isn't in the meadow.");
    const room = FAKE_FARM.placesOf(f);
    const out = goOut === undefined || goOut === null ? null : f.ranch.animals.find((x) => x.id === goOut && x.place === "paddock");
    if (goOut !== undefined && goOut !== null && !out) throw new Error("That animal isn't in the paddock.");
    if (!out && f.ranch.animals.filter((x) => x.place === "paddock").length >= room) throw new Error("The paddock is full: choose who goes to the meadow.");
    FAKE_FARM.settle(f);
    const now = f.ranch.animals;
    if (out) Object.assign(now.find((x) => x.id === out.id), { place: "meadow" }, FAKE_FARM.mosquitoOff() ? {} : { mosquito_at: null, mosquito_pulled: null, mosquito_friend: null, mosquito_pay: null }); // (update 61: the cloud flies off)
    now.find((x) => x.id === inn.id).place = "paddock";
    return FAKE_FARM.answer(f, req, FAKE_FARM.json(f));
  },
  async farmTrough(what, n, req) {
    FAKE_FARM.ranchCheck();
    await FAKE_FARM.load();
    const f = FAKE_FARM.farm();
    const old = FAKE_FARM.answered(f, req);
    if (old) return old;
    if (!f.ranch) throw new Error("Get the paddock first: it's in the Shop's Ranch part.");
    if (!["grass", "bale"].includes(what)) throw new Error("The farm can't do that.");
    FAKE_FARM.settle(f);
    const U = FAKE_FARM.G.RANCH.unit;
    let put;
    if (what === "grass") {
      // (update 51: both grasses, grass first)
      const short = f.items["veg.grass"] || 0;
      const have = short + (FAKE_FARM.acornsOff() ? 0 : f.items["veg.long_grass"] || 0);
      put = n === undefined || n === null ? have : n;
      if (put < 1 || put > have) throw new Error("You have " + have + " grass: grow some on your field.");
      const fromShort = Math.min(put, short);
      f.items["veg.grass"] = short - fromShort;
      if (put > fromShort) f.items["veg.long_grass"] -= put - fromShort;
    } else {
      if (!(n >= 1 && n <= 20)) throw new Error("Buy 1 to 20 bales at a time.");
      const B = FAKE_FARM.f2Off() ? { grass: 12, price: 59000 } : FAKE_FARM.rows.ranch.bale; // (update 70: the lowest safe price)
      FAKE_FARM.pay(f, "gold", -(B.price * n), "Bales of grass");
      put = B.grass * n;
    }
    f.ranch.trough += put * U;
    f.ranch.trough_out = null;
    FAKE_FARM.count(f, "trough", 1, FAKE_FARM.day());
    return FAKE_FARM.answer(f, req, Object.assign(FAKE_FARM.json(f), { fed: put }));
  },
  // (update 57: friends on the ranch, as farm_brush and farm_feed_friend: real friends; their ranch settled first; nothing
  // taken from them; your XP and a share made new; logged as help with its kind)
  async farmBrush(friend, animal, req) {
    if (FAKE_FARM.brushOff()) throw new Error("Could not find the function public.farm_brush in the schema cache");
    await FAKE_FARM.load();
    const me = FB.me.id;
    const f = FAKE_FARM.checkFriend(me, friend);
    const mine = FAKE_FARM.farm();
    const old = FAKE_FARM.answered(mine, req);
    if (old) return old;
    if (!FAKE_FARM.realFriends(me, friend)) throw new Error("You can brush a friend's animals once you've been friends a day and you've both played your farms.");
    FAKE_FARM.settle(f);
    const a = f.ranch && f.ranch.animals.find((x) => x.id === animal);
    if (!a) throw new Error("That animal isn't on their ranch.");
    if (a.place !== "paddock" || a.grown_at > Math.floor(FAKE_FARM.now() / 1000)) throw new Error("You can brush a grown animal in their paddock.");
    FB.farmBrushes = (FB.farmBrushes || []).filter((b) => b.owner !== friend || b.day >= FAKE_FARM.day());
    if (FB.farmBrushes.some((b) => b.owner === friend && b.animal === a.id && b.who === me && b.day === FAKE_FARM.day())) throw new Error("You brushed " + a.name + " today already.");
    if (a.brushed_by) throw new Error("Already brushed: " + a.name + " has a better chance with its next good.");
    if (FB.farmBrushes.filter((b) => b.owner === friend && b.who === me && b.day === FAKE_FARM.day()).length >= FAKE_FARM.placesOf(f)) throw new Error("You brushed as many as their paddock holds today.");
    a.brushed_by = me;
    FB.farmBrushes.push({ owner: friend, animal: a.id, who: me, day: FAKE_FARM.day() });
    const shares = ((FB.farmShares = FB.farmShares || {})[me] = FB.farmShares[me] || {});
    shares[a.kind] = (shares[a.kind] || 0) + 1;
    const kind = FAKE_FARM.kindOf(a.kind);
    const given = shares[a.kind] % FAKE_FARM.G.BRUSH.shareEvery === 0 ? 1 : 0;
    if (given) FAKE_FARM.give(mine, kind.good, 1);
    FAKE_FARM.log(f, me, "help", 1);
    Object.assign(f.log[f.log.length - 1], { crop: a.name, kind: "brush" });
    FAKE_FARM.achCount(mine, "ranch_help", 1);
    const levels = FAKE_FARM.addXp(mine, FAKE_FARM.G.BRUSH.xp);
    return FAKE_FARM.answer(mine, req, Object.assign(FAKE_FARM.visitJson(me, friend), { brushed: { id: a.id, name: a.name, kind: a.kind }, share: { what: a.kind, n: shares[a.kind], given, good: kind.good }, xp: FAKE_FARM.G.BRUSH.xp, levels, me: { level: mine.level, xp: mine.xp, items: mine.items } }));
  },
  // (update 61: mosquitoes on a real friend's grown paddock animal; waving them off yours or a friend's: as the SQL's)
  async farmMosquito(friend, animal, req) {
    if (FAKE_FARM.mosquitoOff()) throw new Error("Could not find the function public.farm_mosquito in the schema cache");
    await FAKE_FARM.load();
    const G = FAKE_FARM.G;
    const me = FB.me.id;
    const f = FAKE_FARM.checkFriend(me, friend);
    const mine = FAKE_FARM.farm();
    const old = FAKE_FARM.answered(mine, req);
    if (old) return old;
    if (!FAKE_FARM.realFriends(me, friend)) throw new Error("You can put mosquitoes on a friend's animals once you've been friends a day and you've both played your farms.");
    if (!((mine.items["trick.mosquito"] || 0) >= 1)) throw new Error("You have no mosquitoes: they're in the Shop's Tricks part.");
    FAKE_FARM.settle(f);
    const a = f.ranch && f.ranch.animals.find((x) => x.id === animal);
    if (!a) throw new Error("That animal isn't on their ranch.");
    const now = Math.floor(FAKE_FARM.now() / 1000);
    if (a.place !== "paddock" || a.grown_at > now) throw new Error("Mosquitoes go on a grown animal in their paddock.");
    const k = FAKE_FARM.kindOf(a.kind);
    const st = G.cloudState(a, k, now);
    if (st === "time" || st === "held") throw new Error(a.name + " has mosquitoes already.");
    if (a.clouded) throw new Error(a.name + " has had mosquitoes since it was last collected.");
    const pay = Math.min(FAKE_FARM.level(Math.min(mine.level, f.level)).trick, mine.paid && mine.paid["trick.mosquito"] !== undefined ? mine.paid["trick.mosquito"] : Infinity); // (never more than you paid)
    Object.assign(a, { mosquito_at: now, mosquito_pulled: null, mosquito_friend: me, mosquito_pay: pay, clouded: true });
    mine.items["trick.mosquito"] -= 1;
    FAKE_FARM.log(f, me, "trick", 1);
    Object.assign(f.log[f.log.length - 1], { crop: a.name, kind: "mosquitoes" });
    const xp = Math.round(100 * G.TRICK.senderXp * Number(k.xp || 0)) / 100;
    const gold = Math.round(G.TRICK.senderPay * pay);
    FAKE_FARM.pay(mine, "gold", gold, "A trick's thanks");
    const levels = FAKE_FARM.addXp(mine, xp);
    return FAKE_FARM.answer(mine, req, Object.assign(FAKE_FARM.visitJson(me, friend), { clouded: { id: a.id, name: a.name, kind: a.kind }, reward: { xp, gold, until: new Date((now + Math.floor(Number(k.every) * G.MOSQUITO.window)) * 1000).toISOString() }, levels, me: { level: mine.level, xp: mine.xp, gold: mine.wallet.gold, items: mine.items } }));
  },
  async farmWave(owner, animal, req) {
    if (FAKE_FARM.mosquitoOff()) throw new Error("Could not find the function public.farm_wave in the schema cache");
    await FAKE_FARM.load();
    const G = FAKE_FARM.G;
    const me = FB.me.id;
    const them = owner || me;
    const f = them === me ? FAKE_FARM.farm() : FAKE_FARM.checkFriend(me, them);
    const mine = FAKE_FARM.farm();
    const old = FAKE_FARM.answered(mine, req);
    if (old) return old;
    FAKE_FARM.settle(f);
    const a = f.ranch && f.ranch.animals.find((x) => x.id === animal);
    if (!a) throw new Error("That animal isn't on the ranch.");
    const now = Math.floor(FAKE_FARM.now() / 1000);
    const k = FAKE_FARM.kindOf(a.kind);
    const st = G.cloudState(a, k, now);
    if (st !== "time" && st !== "held") throw new Error("There are no mosquitoes on " + a.name + " now.");
    if (them !== me && a.mosquito_friend === me) throw new Error("Those are your own mosquitoes: only " + FAKE_FARM.name(them) + " can wave them off.");
    a.mosquito_pulled = now;
    const TK = FAKE_FARM.TK();
    let xp = Math.round(100 * TK.xp * Number(k.xp || 0)) / 100;
    let gold = Math.min(Math.round(TK.worth * Number(k.sell)), Math.round(TK.ownerPay * (a.mosquito_pay || 0)));
    if (them !== me) (xp = Math.round(100 * TK.helper * xp) / 100), (gold = Math.round(TK.helper * gold));
    if (gold > 0) FAKE_FARM.pay(mine, "gold", gold, them === me ? "A trick pulled" : "A trick pulled for a friend");
    const levels = FAKE_FARM.addXp(mine, xp);
    if (them !== me) {
      FAKE_FARM.log(f, me, "help", 1);
      Object.assign(f.log[f.log.length - 1], { crop: a.name, kind: "wave" });
      FAKE_FARM.achCount(mine, "ranch_help", 1);
      return FAKE_FARM.answer(mine, req, Object.assign(FAKE_FARM.visitJson(me, them), { waved: { id: a.id, name: a.name }, reward: { xp, gold }, levels, me: { level: mine.level, xp: mine.xp, gold: mine.wallet.gold } }));
    }
    return FAKE_FARM.answer(mine, req, Object.assign(FAKE_FARM.json(mine), { waved: { id: a.id, name: a.name }, reward: { xp, gold }, levels }));
  },
  async farmFeedFriend(friend, n, req) {
    if (FAKE_FARM.brushOff()) throw new Error("Could not find the function public.farm_feed_friend in the schema cache");
    await FAKE_FARM.load();
    const me = FB.me.id;
    const f = FAKE_FARM.checkFriend(me, friend);
    const mine = FAKE_FARM.farm();
    const old = FAKE_FARM.answered(mine, req);
    if (old) return old;
    if (!FAKE_FARM.realFriends(me, friend)) throw new Error("You can feed a friend's animals once you've been friends a day and you've both played your farms.");
    if (!f.ranch) throw new Error("They haven't a paddock yet.");
    const short = mine.items["veg.grass"] || 0;
    const have = short + (mine.items["veg.long_grass"] || 0);
    const put = n === null || n === undefined ? have : n;
    if (!(put >= 1 && put <= have)) throw new Error("You have " + have + " grass: grow some on your field.");
    FAKE_FARM.settle(f);
    const fromShort = Math.min(put, short);
    if (fromShort) FAKE_FARM.give(mine, "veg.grass", -fromShort);
    if (put > fromShort) FAKE_FARM.give(mine, "veg.long_grass", -(put - fromShort));
    f.ranch.trough += put * FAKE_FARM.G.RANCH.unit;
    f.ranch.trough_out = null;
    const shares = ((FB.farmShares = FB.farmShares || {})[me] = FB.farmShares[me] || {});
    const was = shares.grass || 0;
    shares.grass = was + put;
    const eggs = Math.floor(shares.grass / FAKE_FARM.G.BRUSH.eggEvery) - Math.floor(was / FAKE_FARM.G.BRUSH.eggEvery);
    if (eggs) FAKE_FARM.give(mine, "goods.egg", eggs);
    FAKE_FARM.log(f, me, "help", put);
    Object.assign(f.log[f.log.length - 1], { kind: "feed" });
    FAKE_FARM.achCount(mine, "ranch_help", put);
    const xp = Math.round(put * FAKE_FARM.G.BRUSH.feedXp * 100) / 100;
    const levels = FAKE_FARM.addXp(mine, xp);
    return FAKE_FARM.answer(mine, req, Object.assign(FAKE_FARM.visitJson(me, friend), { fed: put, eggs, grass_n: shares.grass, xp, levels, me: { level: mine.level, xp: mine.xp, items: mine.items } }));
  },
  async farmCollect(animals, req) {
    FAKE_FARM.ranchCheck();
    await FAKE_FARM.load();
    const f = FAKE_FARM.farm();
    const old = FAKE_FARM.answered(f, req);
    if (old) return old;
    FAKE_FARM.settle(f);
    const got = FAKE_FARM.collectGoods(f, animals);
    return FAKE_FARM.answer(f, req, Object.assign(FAKE_FARM.json(f), { collected: got }));
  },
  // (update 74: a field decoration bought (its level, farm gold, once; shown at once) and what a spot shows)
  async farmFieldDecoBuy(deco, req) {
    if (FAKE_FARM.fieldDecoOff()) throw new Error("Could not find the function public.farm_field_deco_buy in the schema cache");
    await FAKE_FARM.load();
    const f = FAKE_FARM.farm();
    const old = FAKE_FARM.answered(f, req);
    if (old) return old;
    const k = FAKE_FARM.fieldDecoRows().find((x) => x.id === deco);
    if (!k) throw new Error("That isn't a decoration for your field.");
    if (k.event) throw new Error("The " + k.name.toLowerCase() + " comes from its event, never for farm gold."); // (update 76)
    if (f.level < k.level) throw new Error("The " + k.name.toLowerCase() + " comes at level " + k.level + ".");
    f.fieldDecos = f.fieldDecos || [];
    if (f.fieldDecos.includes(k.id)) throw new Error("You have the " + k.name.toLowerCase() + " already.");
    if ((f.wallet.gold || 0) < k.price) throw new Error("Not enough farm gold.");
    FAKE_FARM.pay(f, "gold", -k.price, "Decoration: " + k.name.toLowerCase());
    f.fieldDecos.push(k.id);
    f.fieldShown = Object.assign({}, f.fieldShown || {}, { [k.spot]: k.id });
    return FAKE_FARM.answer(f, req, Object.assign(FAKE_FARM.json(f), { bought: { id: k.id, name: k.name, price: k.price } }));
  },
  // (update 76: an event's step claimed (null: every one reached), once, after the end too; the stall while it's on; the
  // testers' own dates)
  async farmEventClaim(eventId, step, req) {
    if (FAKE_FARM.eventOff()) throw new Error("Could not find the function public.farm_event_claim in the schema cache");
    await FAKE_FARM.load();
    const f = FAKE_FARM.farm();
    const old = FAKE_FARM.answered(f, req);
    if (old) return old;
    const e = FAKE_FARM.eventRows().find((x) => x.id === eventId);
    if (!e) throw new Error("That isn't an event.");
    if (f.level < e.level) throw new Error(e.name + " opens at level " + e.level + ".");
    const earned = f.totals["event:" + e.id] || 0;
    const got = [];
    const premium = !FAKE_FARM.premiumOff() && f.claims.has("event_premium:" + e.id);
    for (const s of FAKE_FARM.rows.eventSteps.filter((x) => x.kind === e.kind && (step === null || step === undefined || x.step === step) && x.lanterns <= earned)) {
      // (update 78: the premium side, bought: its own key; one waiting for the paddock stays unclaimed; one had: said so)
      const prows = premium ? FAKE_FARM.premiumRows(e.kind).filter((p) => p.step === s.step) : [];
      const pkey = "event:" + e.id + ":" + s.step + ":p";
      if (prows.length && !f.claims.has(pkey) && !prows.some((p) => p.what === "deco" && !(f.ranch && f.ranch.paddock) && !FAKE_FARM.premiumHad(f, p))) {
        f.claims.add(pkey);
        for (const p of prows) {
          const had = FAKE_FARM.premiumHad(f, p);
          if (!had) {
            if (p.what === "crop" || p.what === "coat") (f.unlocks = f.unlocks || []).push(p.item);
            else if (p.what === "field") (f.fieldDecos = f.fieldDecos || []).push(p.item);
            else if (p.what === "deco") (f.decos = f.decos || []).push(p.item);
            else if (p.what === "thing") (FB.earned = FB.earned || []).push({ user: FB.me.id, item: p.item, source: "farm_event_premium" });
          }
          got.push({ step: s.step, premium: true, what: p.what, item: p.item, had });
        }
      }
      const key = "event:" + e.id + ":" + s.step;
      if (f.claims.has(key)) continue;
      f.claims.add(key);
      let crop = null;
      if (s.what === "seeds") (crop = FAKE_FARM.daySeed(f.level).id), FAKE_FARM.give(f, "seed." + crop, s.n);
      else if (s.what === "bags") FAKE_FARM.give(f, "fertiliser", s.n);
      else if (s.what === "gold") FAKE_FARM.pay(f, "gold", FAKE_FARM.level(f.level).task_gold * s.n, e.name + ": step " + s.step);
      else if (s.what === "gems" || s.what === "acorns") FAKE_FARM.pay(f, s.what, s.n, e.name + ": step " + s.step);
      const hadDeco = s.what === "deco" && (f.fieldDecos || []).includes(s.item);
      if (s.what === "deco") (f.fieldDecos = f.fieldDecos || []), f.fieldDecos.includes(s.item) || f.fieldDecos.push(s.item);
      got.push(Object.assign({ step: s.step, what: s.what, n: s.n, item: s.item, crop }, FAKE_FARM.yearOff() ? {} : { had: s.what === "deco" ? hadDeco : null }));
      // (update 83: the last step also gives the year's lantern, once: had already, said so)
      if (!FAKE_FARM.yearOff() && e.thing && s.step === Math.max(...FAKE_FARM.rows.eventSteps.filter((x) => x.kind === e.kind).map((x) => x.step))) {
        const had = FAKE_FARM.hasThing(e.thing);
        if (!had) (FB.earned = FB.earned || []).push({ user: FB.me.id, item: e.thing, source: "farm_event" });
        got.push({ step: s.step, what: "thing", n: 1, item: e.thing, had });
      }
    }
    if (!got.length) throw new Error("Nothing to claim yet.");
    return FAKE_FARM.answer(f, req, Object.assign(FAKE_FARM.json(f), { claimed: got }));
  },
  async farmEventBuy(ware, req) {
    if (FAKE_FARM.eventOff()) throw new Error("Could not find the function public.farm_event_buy in the schema cache");
    await FAKE_FARM.load();
    const f = FAKE_FARM.farm();
    const old = FAKE_FARM.answered(f, req);
    if (old) return old;
    const e = FAKE_FARM.eventNow(f, null);
    if (!e) throw new Error("The stall comes with its event.");
    if (f.level < e.level) throw new Error(e.name + " opens at level " + e.level + ".");
    // (update 83: an earlier year's lantern you haven't, once each, at the stall's price)
    if (/^zodiac:/.test(ware) && !FAKE_FARM.yearOff()) {
      const zw = FAKE_FARM.rows.eventWares.find((x) => x.kind === e.kind && x.what === "zodiac");
      const y = FAKE_FARM.eventRows().find((x) => x.id === ware.slice(7) && x.kind === e.kind && x.year < e.year && x.thing && x.thing !== e.thing);
      if (!zw || !y) throw new Error("The stall hasn't got that.");
      if (FAKE_FARM.hasThing(y.thing)) throw new Error("You have it already.");
      if (FAKE_FARM.thingWaiting(f, y)) throw new Error("It's yours free: claim the last step of " + y.name + " " + y.year + ", after this event.");
      const lname = (y.animal || y.colour + " rabbit") + " lantern"; // (update 86: Mid-Autumn's rabbit lanterns)
      FAKE_FARM.pay(f, FAKE_FARM.moneyOf(e.kind), -zw.lanterns, e.name + ": the " + lname);
      (FB.earned = FB.earned || []).push({ user: FB.me.id, item: y.thing, source: "farm_event" });
      return FAKE_FARM.answer(f, req, Object.assign(FAKE_FARM.json(f), { bought: { ware, name: "The " + lname, crop: null } }));
    }
    const w = FAKE_FARM.rows.eventWares.find((x) => x.kind === e.kind && x.ware === ware && x.what !== "zodiac");
    if (!w) throw new Error("The stall hasn't got that.");
    FB.earned = FB.earned || [];
    if (w.once && FB.earned.some((r) => r.user === FB.me.id && r.item === w.item)) throw new Error("You have it already.");
    FAKE_FARM.pay(f, FAKE_FARM.moneyOf(e.kind), -w.lanterns, e.name + ": " + w.name);
    let crop = null;
    if (w.what === "bags") FAKE_FARM.give(f, "fertiliser", w.n);
    else if (w.what === "acorns") FAKE_FARM.pay(f, "acorns", w.n, e.name + ": " + w.name);
    else if (w.what === "rare") (crop = (FAKE_FARM.G.rareCropOf(FAKE_FARM.G.dayNumber(FAKE_FARM.day()), f.level, FAKE_FARM.liveCrops()) || {}).id), FAKE_FARM.give(f, "seed." + crop + "~rare", 1);
    else if (w.what === "thing") FB.earned.push({ user: FB.me.id, item: w.item, source: "farm_event" });
    else if (w.what === "seeds") {
      const had = f.items["seed." + w.item] > 0;
      FAKE_FARM.give(f, "seed." + w.item, w.n);
      if (!FAKE_FARM.stall88Off()) {
        // (update 88: their tokens' worth in gold: the end gives back no more)
        const sw = Math.floor((w.lanterns * FAKE_FARM.lanternGold(f.level, e.kind)) / Math.max(w.n, 1));
        f.paid = f.paid || {};
        f.paid["seed." + w.item] = !had || f.paid["seed." + w.item] === undefined ? sw : Math.min(f.paid["seed." + w.item], sw);
      }
    }
    return FAKE_FARM.answer(f, req, Object.assign(FAKE_FARM.json(f), { bought: { ware: w.ware, name: w.name, crop } }));
  },
  // (update 78: the premium side: 300 gems, once an event, while it's on, from its level, not with all its things; for
  // players once every row's there (FB.farmPremiumReady); a coat on one of your animals, or off)
  async farmEventPremiumBuy(eventId, req) {
    if (FAKE_FARM.premiumOff()) throw new Error("Could not find the function public.farm_event_premium_buy in the schema cache");
    await FAKE_FARM.load();
    const f = FAKE_FARM.farm();
    const old = FAKE_FARM.answered(f, req);
    if (old) return old;
    const e = FAKE_FARM.eventNow(f, null);
    if (!e || e.id !== eventId) throw new Error("The premium side comes with its event.");
    if (f.level < e.level) throw new Error(e.name + " opens at level " + e.level + ".");
    if (f.claims.has("event_premium:" + e.id)) throw new Error("You have the premium side already.");
    if (!FAKE_FARM.premiumReady(e.kind)) throw new Error("The premium side isn't ready yet: it comes before its event.");
    const fresh = FAKE_FARM.premiumRows(e.kind).filter((p) => !FAKE_FARM.premiumHad(f, p)).length;
    if (!fresh) throw new Error("You have every premium thing already.");
    FAKE_FARM.pay(f, "gems", -FAKE_FARM.eventKindOf(e.kind).premium_gems, e.name + ": the premium side"); // (update 85: its kind's price)
    FAKE_FARM.count(f, "buy_gems", 1, FAKE_FARM.day()); // (gems spent, as fast fertiliser)
    f.claims.add("event_premium:" + e.id);
    return FAKE_FARM.answer(f, req, Object.assign(FAKE_FARM.json(f), { premium_bought: { event: e.id, new: fresh } }));
  },
  async farmAnimalCoat(animal, coat, req) {
    if (FAKE_FARM.premiumOff()) throw new Error("Could not find the function public.farm_animal_coat in the schema cache");
    await FAKE_FARM.load();
    const f = FAKE_FARM.farm();
    const old = FAKE_FARM.answered(f, req);
    if (old) return old;
    const a = f.ranch && f.ranch.animals.find((x) => x.id === animal);
    if (!a) throw new Error("That isn't one of your animals.");
    if (coat) {
      const c = (FAKE_FARM.rows.coats || []).find((x) => x.id === coat);
      if (!c) throw new Error("There's no coat like that.");
      if (c.animal !== a.kind) throw new Error("The " + c.name.toLowerCase() + " is for " + (/^[aeiou]/.test(c.animal) ? "an " : "a ") + c.animal + "."); // (update 89)
      if (!(f.unlocks || []).includes(c.id)) throw new Error("The " + c.name.toLowerCase() + " comes from the premium side's steps.");
    }
    a.coat = coat || null;
    return FAKE_FARM.answer(f, req, FAKE_FARM.json(f));
  },
  async farmTesterEvent(tool, req, pick) {
    if (FAKE_FARM.eventOff()) throw new Error("Could not find the function public.farm_tester_event in the schema cache");
    await FAKE_FARM.load();
    if (!FAKE_FARM.isTester(FB.me)) throw new Error("That's for the farm's testers only.");
    const f = FAKE_FARM.farm();
    const old = FAKE_FARM.answered(f, req);
    if (old) return old;
    const G = FAKE_FARM.G;
    const d = FAKE_FARM.day();
    const all = FAKE_FARM.eventRows();
    // (update 83: Start it now with a year picked: that year's event)
    const picked = tool === "start" && pick && !FAKE_FARM.yearOff() ? all.find((x) => x.id === pick) || "none" : null;
    if (picked === "none") throw new Error("That isn't an event.");
    const tried = f.eventDays && all.find((x) => x.id === f.eventDays.event);
    if (picked && !FAKE_FARM.kindsOff() && tried && tried.kind !== picked.kind) FAKE_FARM.eventReset(f, tried); // (update 85: another kind's being tried reset first)
    const e = picked || all.find((x) => f.eventDays && x.id === f.eventDays.event) || all.filter((y) => y.last_day >= d).sort((a, b) => (a.first_day < b.first_day ? -1 : 1))[0];
    if (!e) throw new Error("No event to try.");
    const len = Math.round((Date.parse(e.last_day) - Date.parse(e.first_day)) / 86400000);
    if (tool === "start") (f.eventDays = { event: e.id, first: d, last: G.addDays(d, len) }), f.claims.delete("event_end:" + e.id); // (started again: its end pays again)
    else if (tool === "end") {
      if (!f.eventDays) throw new Error("Start it first.");
      f.eventDays = { event: f.eventDays.event, first: f.eventDays.first < G.addDays(d, -1) ? f.eventDays.first : G.addDays(d, -1), last: G.addDays(d, -1) };
    } else if (tool === "reset") {
      FAKE_FARM.eventReset(f, e);
    } else throw new Error("The testers can start, end or reset an event.");
    return FAKE_FARM.answer(f, req, FAKE_FARM.json(f));
  },
  async farmFieldDecoShow(spot, deco, req) {
    if (FAKE_FARM.fieldDecoOff()) throw new Error("Could not find the function public.farm_field_deco_show in the schema cache");
    await FAKE_FARM.load();
    const f = FAKE_FARM.farm();
    const old = FAKE_FARM.answered(f, req);
    if (old) return old;
    if (!["path", "arch", "caps", "border"].includes(spot)) throw new Error("That isn't a spot on your field.");
    f.fieldShown = Object.assign({}, f.fieldShown || {});
    if (deco === null || deco === undefined) delete f.fieldShown[spot];
    else {
      const k = FAKE_FARM.fieldDecoRows().find((x) => x.id === deco);
      if (!k || k.spot !== spot || !(f.fieldDecos || []).includes(deco)) throw new Error("You haven't got that decoration.");
      f.fieldShown[spot] = deco;
    }
    return FAKE_FARM.answer(f, req, FAKE_FARM.json(f));
  },
  // (update 73: an achievement's stars claimed (every one reached and not yet claimed), a trophy when the stars reach it)
  async farmAchClaim(n, req) {
    if (FAKE_FARM.achOff()) throw new Error("Could not find the function public.farm_ach_claim in the schema cache");
    await FAKE_FARM.load();
    const f = FAKE_FARM.farm();
    const old = FAKE_FARM.answered(f, req);
    if (old) return old;
    const r = (FAKE_FARM.rows.achievements || []).find((x) => x.n === n);
    if (!r) throw new Error("That isn't an achievement.");
    if (f.level < r.opens) throw new Error("That opens at level " + r.opens + ".");
    const have = Number(FAKE_FARM.achHave(f, FB.me.id)[r.what] || 0);
    const tg = Number(FAKE_FARM.level(f.level).task_gold);
    const got = [];
    let gems = 0;
    let gold = 0;
    [r.t1, r.t2, r.t3].forEach((t, i) => {
      const k = i + 1;
      if (have < t || f.claims.has("ach:" + r.n + ":" + k)) return;
      f.claims.add("ach:" + r.n + ":" + k);
      const why = "Achievement: " + r.name + " " + "★".repeat(k);
      FAKE_FARM.pay(f, "gems", FAKE_FARM.rows.achGems[i], why);
      FAKE_FARM.pay(f, "gold", tg * k, why);
      got.push(k);
      gems += FAKE_FARM.rows.achGems[i];
      gold += tg * k;
    });
    if (!got.length) throw new Error("Nothing to claim yet.");
    const stars = [...f.claims].filter((k) => /^ach:\d+:\d$/.test(k)).length;
    FB.earned = FB.earned || [];
    const given = [];
    for (const t of FAKE_FARM.rows.trophies || []) {
      if (stars < t.stars || FB.earned.some((e) => e.user === FB.me.id && e.item === t.item)) continue;
      FB.earned.push({ user: FB.me.id, item: t.item, source: "farm_achievement" });
      given.push(t.item);
    }
    return FAKE_FARM.answer(f, req, Object.assign(FAKE_FARM.json(f), { claimed: { n: r.n, name: r.name, stars: got, gems, gold }, trophies_given: given }));
  },
  // (update 70: an animal let go, as farm_let_go: its goods collected first (the pretend warehouse has no limit), its
  // brushes gone, the favourite the oldest left (by number: the pretend animals keep no time bought))
  async farmLetGo(animal, req) {
    if (FAKE_FARM.f2Off()) throw new Error("Could not find the function public.farm_let_go in the schema cache");
    await FAKE_FARM.load();
    const f = FAKE_FARM.farm();
    const old = FAKE_FARM.answered(f, req);
    if (old) return old;
    if (!(f.ranch && f.ranch.animals.some((x) => x.id === animal))) throw new Error("That animal isn't on your ranch.");
    FAKE_FARM.settle(f);
    const a = f.ranch.animals.find((x) => x.id === animal); // (after the settle: its goods now)
    const got = a.goods ? FAKE_FARM.collectGoods(f, [a.id]) : [];
    f.ranch.animals = f.ranch.animals.filter((x) => x.id !== a.id);
    FB.farmBrushes = (FB.farmBrushes || []).filter((b) => !(b.owner === FB.me.id && b.animal === a.id));
    if (a.favourite && f.ranch.animals.length) f.ranch.animals.slice().sort((x, y) => x.id - y.id)[0].favourite = true;
    return FAKE_FARM.answer(f, req, Object.assign(FAKE_FARM.json(f), { let_go: { id: a.id, name: a.name, kind: a.kind, look: a.look || null }, collected: got }));
  },
  // (update 50: room, as farm_buy_room: in order from its level, settled first, the meadow's oldest moved in; a played
  // day, never an animal bought)
  async farmBuyRoom(req) {
    if (FAKE_FARM.ranch2Off()) throw new Error("Could not find the function public.farm_buy_room in the schema cache");
    await FAKE_FARM.load();
    const f = FAKE_FARM.farm();
    const old = FAKE_FARM.answered(f, req);
    if (old) return old;
    if (!f.ranch) throw new Error("Get the paddock first: it's in the Shop's Ranch part.");
    const step = FAKE_FARM.G.nextRoom(f.ranch.room || 0);
    if (!step) throw new Error("Your paddock has all the room it can: 10 places.");
    if (f.level < step.level) throw new Error(step.name + " comes at level " + step.level + ".");
    FAKE_FARM.settle(f);
    FAKE_FARM.pay(f, "gold", -step.price, step.name);
    f.ranch.room = step.n;
    const free = FAKE_FARM.placesOf(f) - f.ranch.animals.filter((a) => a.place === "paddock").length;
    const moved = f.ranch.animals.filter((a) => a.place === "meadow").sort((a, b) => a.id - b.id).slice(0, Math.max(0, free));
    for (const a of moved) a.place = "paddock";
    FAKE_FARM.markDay(f);
    return FAKE_FARM.answer(f, req, Object.assign(FAKE_FARM.json(f), { bought_room: { n: step.n, name: step.name }, moved_in: moved.map((a) => a.name) }));
  },
  // (update 51: buying from the merchant, as farm_merchant_buy: only this visit's stock, while it's here, for acorns; a rare
  // seed only while you hold none)
  // (update 68: the travel berry seed: the waiting one first, then this visit's; a day bag's worth)
  async farmMerchantBerry(req) {
    await FAKE_FARM.load();
    if (FAKE_FARM.tripFoodOff()) throw new Error("Could not find the function public.farm_merchant_berry in the schema cache");
    const f = FAKE_FARM.farm();
    const old = FAKE_FARM.answered(f, req);
    if (old) return old;
    if (!f.ranch) throw new Error("Get the paddock first: it's in the Shop's Ranch part.");
    const mm = f.merchant || {};
    const grace = mm.until !== undefined && FAKE_FARM.now() >= mm.until && FAKE_FARM.now() < mm.until + 600000 && mm.visit === mm.clock;
    if (!grace) FAKE_FARM.merchantOpen(f);
    const m = grace ? FAKE_FARM.merchantJson(f, mm.until - 1000) : FAKE_FARM.merchantJson(f);
    if (!m || !m.here) throw new Error("The merchant is away now: it comes back at a random time.");
    const v = Number(m.visit);
    const pick = v >= 1 && !f.claims.has("berry:" + (v - 1)) ? v - 1 : !f.claims.has("berry:" + v) ? v : null;
    if (pick === null) throw new Error("You've had this visit's travel berry seed: the merchant brings another next time.");
    const bag = FAKE_FARM.rowsNow().tripBags.find((x) => x.level === f.level && x.length === "day");
    const price = Number(bag.worth);
    if ((f.wallet.gold || 0) < price) throw new Error("Not enough farm gold.");
    FAKE_FARM.pay(f, "gold", -price, "The merchant: a travel berry seed");
    f.claims.add("berry:" + pick);
    FAKE_FARM.give(f, "seed." + FAKE_FARM.G.TRIP_FOOD, 1);
    FAKE_FARM.markDay(f);
    return FAKE_FARM.answer(f, req, Object.assign(FAKE_FARM.json(f), { bought: { seed: FAKE_FARM.G.TRIP_FOOD, price, waited: pick < v } }));
  },
  async farmMerchantBuy(thing, req) {
    if (FAKE_FARM.acornsOff()) throw new Error("Could not find the function public.farm_merchant_buy in the schema cache");
    await FAKE_FARM.load();
    const f = FAKE_FARM.farm();
    const old = FAKE_FARM.answered(f, req);
    if (old) return old;
    if (!f.ranch) throw new Error("Get the paddock first: it's in the Shop's Ranch part.");
    // (as the SQL: a refusal leaves nothing changed, the day counted on the way rolled back too)
    const before = f.merchant ? Object.assign({}, f.merchant) : undefined;
    const refuse = (words) => {
      f.merchant = before;
      throw new Error(words);
    };
    // (update 55: a ware you have: said so first)
    const wareHad = /^ware:/.test(thing) && FAKE_FARM.wareRows().find((x) => "ware:" + x.id === thing && FAKE_FARM.wareHad(x.id));
    if (wareHad) refuse(FAKE_FARM.hadWords(wareHad));
    // (update 52: a decoration you have: said so, before anything else)
    const had = /^deco:/.test(thing) && FAKE_FARM.decoRows().find((x) => "deco:" + x.id === thing && (f.decos || []).includes(x.id));
    if (had) refuse("You have the " + had.name.toLowerCase() + " already.");
    // (update 53: a buy honoured for 10 minutes after the visit went: its stock as it was)
    const mm = f.merchant || {};
    const grace = !FAKE_FARM.clockOff() && mm.until !== undefined && FAKE_FARM.now() >= mm.until && FAKE_FARM.now() < mm.until + 600000 && mm.visit === mm.clock;
    if (!grace) FAKE_FARM.merchantOpen(f);
    const m = grace ? FAKE_FARM.merchantJson(f, mm.until - 1000) : FAKE_FARM.merchantJson(f);
    if (!m.here) refuse(FAKE_FARM.clockOff() ? "The merchant is away today: back the next day you play." : "The merchant is away now: it comes back at a random time.");
    const it = m.stock.concat(m.deco ? [m.deco] : [], m.ware ? [m.ware] : []).find((x) => x.thing === thing);
    if (!it) refuse(FAKE_FARM.clockOff() ? "The merchant hasn't that today." : "The merchant hasn't that now.");
    if (it.ware && it.kind === "look") {
      // (update 56: a look: once; its acorns and its kind's own farm-gold price, no goods; a young animal of its kind)
      const x = FAKE_FARM.wareRows().find((y) => y.id === it.ware);
      const k = FAKE_FARM.kindOf(x.item.replace(/^animal\./, ""));
      if (!k) refuse("There's nothing like that.");
      if ((f.wallet.acorns || 0) < x.acorns) refuse("Not enough acorns.");
      if ((f.wallet.gold || 0) < k.price) refuse("Not enough farm gold.");
      if (!FAKE_FARM.f2Off() && f.ranch.animals.filter((y) => y.place === "paddock").length >= FAKE_FARM.placesOf(f)) refuse("Your paddock's full: let an animal go or buy more room."); // (update 70)
      FAKE_FARM.pay(f, "acorns", -x.acorns, "The merchant: " + x.one);
      FAKE_FARM.pay(f, "gold", -k.price, "The merchant: " + x.one);
      FAKE_FARM.wareGive(x.id, "farm_merchant"); // (the ranch settled first, in there)
      FAKE_FARM.count(f, "animal", 1, FAKE_FARM.day());
      FAKE_FARM.markDay(f);
      const a = f.ranch.animals.find((y) => y.look === x.id);
      return FAKE_FARM.answer(f, req, Object.assign(FAKE_FARM.json(f), { bought: thing, animal: { id: a.id, kind: a.kind, name: a.name, place: a.place, look: a.look } }));
    }
    if (it.ware) {
      // (update 55: a ware: once; its acorns, then its ordinary goods; given as the testers' give is)
      const x = FAKE_FARM.wareRows().find((y) => y.id === it.ware);
      if ((f.wallet.acorns || 0) < x.acorns) refuse("Not enough acorns.");
      const have = f.items[x.good] || 0;
      if (have < x.goods) refuse("You need " + x.goods + " " + FAKE_FARM.kindsNow().find((k) => k.good === x.good).good_name.toLowerCase() + " for that: you have " + have + ".");
      FAKE_FARM.pay(f, "acorns", -x.acorns, "The merchant: " + x.one);
      FAKE_FARM.give(f, x.good, -x.goods);
      FAKE_FARM.wareGive(x.id, "farm_merchant");
      FAKE_FARM.markDay(f);
      return FAKE_FARM.answer(f, req, Object.assign(FAKE_FARM.json(f), { bought: thing }));
    }
    if (it.deco) {
      // (update 52: a decoration: once; its acorns, then its ordinary goods (a giant good never taken))
      const d = FAKE_FARM.decoRows().find((x) => x.id === it.deco);
      if ((f.wallet.acorns || 0) < d.acorns) refuse("Not enough acorns.");
      const have = f.items[d.good] || 0;
      if (have < d.goods) refuse("You need " + d.goods + " " + FAKE_FARM.kindsNow().find((k) => k.good === d.good).good_name.toLowerCase() + " for that: you have " + have + ".");
      FAKE_FARM.pay(f, "acorns", -d.acorns, "The merchant: " + d.one);
      FAKE_FARM.give(f, d.good, -d.goods);
      f.decos = (f.decos || []).concat(d.id);
      FAKE_FARM.markDay(f);
      return FAKE_FARM.answer(f, req, Object.assign(FAKE_FARM.json(f), { bought: thing }));
    }
    if (FAKE_FARM.f1Off() && Object.entries(f.items).some(([k, n]) => /^seed\..*~rare$/.test(k) && n > 0)) refuse("You have a rare seed already: plant it first."); // (update 69: as many as you like)
    if ((f.wallet.acorns || 0) < it.acorns) refuse("Not enough acorns.");
    FAKE_FARM.pay(f, "acorns", -it.acorns, "The merchant: a rare seed");
    FAKE_FARM.give(f, "seed." + it.crop + "~rare", 1);
    FAKE_FARM.markDay(f);
    return FAKE_FARM.answer(f, req, Object.assign(FAKE_FARM.json(f), { bought: thing }));
  },
  // (update 55: asking the merchant for a ware next: any open ware you haven't got but this visit's, once a visit)
  async farmMerchantAsk(ware, req) {
    if (FAKE_FARM.waresOff()) throw new Error("Could not find the function public.farm_merchant_ask in the schema cache");
    await FAKE_FARM.load();
    const f = FAKE_FARM.farm();
    const old = FAKE_FARM.answered(f, req);
    if (old) return old;
    if (!f.ranch) throw new Error("Get the paddock first: it's in the Shop's Ranch part.");
    FAKE_FARM.merchantOpen(f);
    const x = FAKE_FARM.wareRows().find((y) => y.id === ware);
    if (!x) throw new Error("There's nothing like that.");
    if (FAKE_FARM.wareHad(x.id)) throw new Error(FAKE_FARM.hadWords(x));
    if (x.level > f.level) throw new Error("The " + x.name.toLowerCase() + " comes from level " + x.level + ".");
    const m = FAKE_FARM.merchantJson(f);
    if (m.here && m.ware && m.ware.ware === x.id) throw new Error("The " + x.name.toLowerCase() + " is here now: buy it in the Merchant tab.");
    const mm = f.merchant;
    if (mm.wareAsked && mm.wareAskedVisit === mm.visit) throw new Error("You've asked for one this visit already: the next visit brings it.");
    mm.wareAsked = x.id;
    mm.wareAskedVisit = mm.visit;
    FAKE_FARM.markDay(f);
    return FAKE_FARM.answer(f, req, Object.assign(FAKE_FARM.json(f), { asked: x.id }));
  },
  // (update 60: guard berries on a crop: as the SQL's farm_guard)
  async farmGuard(plot, n, req) {
    if (FAKE_FARM.pickAllOff()) throw new Error("Could not find the function public.farm_guard in the schema cache");
    await FAKE_FARM.load();
    const G = FAKE_FARM.G;
    const f = FAKE_FARM.farm();
    const old = FAKE_FARM.answered(f, req);
    if (old) return old;
    if (!(Number.isInteger(n) && n >= 1 && n <= 1000)) throw new Error("Choose 1 to 1,000 hours.");
    const p = f.plotRows.find((x) => x.plot === plot);
    if (!p || !p.crop) throw new Error("There's nothing growing there.");
    const c = FAKE_FARM.crop(p.crop);
    if (p.own_only) throw new Error("Friends can't pick this one anyway: it was planted before every plant could be picked.");
    if (FAKE_FARM.timesPicked(FB.me.id, p) >= G.PICKS_CROP) throw new Error("Friends have picked this one 3 times already: nobody else can pick it.");
    if (!G.pickOf(FAKE_FARM.base(p, c), p.picked || 0)) throw new Error((p.picked || 0) ? "Friends have taken all they can of this one: no need to guard it." : "This one is too small for friends to pick: no need to guard it.");
    const have = f.items[G.GUARD_ITEM] || 0;
    if (have < n) throw new Error("You have " + have + " guard " + (have === 1 ? "berry" : "berries") + ".");
    f.items[G.GUARD_ITEM] = have - n;
    p.guard = G.guardAfter(p, c, n, FAKE_FARM.now());
    return FAKE_FARM.answer(f, req, Object.assign(FAKE_FARM.json(f), { guarded: { plot, n, hours: p.guard, until: new Date(G.guardEnd(p, c)).toISOString() } }));
  },
  // ----- update 59 (stage A): Sunrise's admin; big messages (none waiting unless a test sends one) -----
  async sunriseIsAdmin() {
    return FAKE_FARM.isAdmin(FB.me);
  },
  async adminWho(name) {
    FAKE_FARM.adminCheck();
    const n = String(name || "").trim().toLowerCase();
    const u = n ? FB.users.find((x) => x.username === n) : null;
    const fu = u && FB.farms && FB.farms[u.id];
    return Object.assign({ found: Boolean(u), username: u ? u.username : null, name: u ? u.display_name : null, farm: Boolean(fu), accounts: FB.users.length }, FAKE_FARM.f1Off() ? {} : { paddock: fu ? Boolean(fu.ranch) : null, level: fu ? fu.level : null, no_paddock: Object.values(FB.farms || {}).filter((x) => !x.ranch).length });
  },
  async adminSent() {
    FAKE_FARM.adminCheck();
    const to = (id) => (id === null || id === undefined ? "everyone" : id === FB.me.id ? "me" : (FB.users.find((u) => u.id === id) || {}).username);
    const gifts = (FB.sunriseGifts || []).filter((g) => g.by === FB.me.id).map((g) => ({ kind: "gift", id: g.id, at: new Date(g.at).toISOString(), words: g.words, back: g.back, to: to(g.to), opened: (g.opened || []).length }));
    const msgs = (FB.bigMessages || []).filter((m) => m.by === FB.me.id).map((m) => ({ kind: "message", id: m.id, at: new Date(m.at).toISOString(), words: m.words, back: Boolean(m.taken_back), to: to(m.to_user), opened: (FB.bigReads || []).filter((r) => r.message === m.id).length }));
    return gifts.concat(msgs).sort((a, b) => b.at.localeCompare(a.at) || b.id - a.id).slice(0, 20);
  },
  async adminTakeBack(kind, id) {
    FAKE_FARM.adminCheck();
    const x = kind === "gift" ? (FB.sunriseGifts || []).find((g) => g.id === id && g.by === FB.me.id) : (FB.bigMessages || []).find((m) => m.id === id && m.by === FB.me.id);
    if (!x) throw new Error("There's nothing like that.");
    if (kind === "gift") x.back = true;
    else x.taken_back = Date.now();
    return Server.adminSent();
  },
  async bigMessageSend(target, words, req) {
    if (FAKE_FARM.adminOff()) throw new Error("Could not find the function public.big_message_send in the schema cache");
    if (!FAKE_FARM.isAdmin(FB.me)) throw new Error("That's for Sunrise's admin only.");
    FB.bigMessages = FB.bigMessages || [];
    const was = FB.bigMessages.find((m) => m.by === FB.me.id && m.request === req);
    if (was) return { id: was.id, to: was.to_user === null ? "everyone" : was.to_user === FB.me.id ? "me" : (FB.users.find((u) => u.id === was.to_user) || {}).username };
    const who = FAKE_FARM.whoOf(target);
    const w = String(words || "").replace(/\r\n?|[\u2028\u2029]/g, "\n").replace(/[\u0001-\u0009\u000B-\u001F\u007F-\u009F\u200B\u200C\u200E\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, "").replace(/^[\s\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]+|[\s\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]+$/g, "");
    if (!w) throw new Error("Write your message first.");
    if (Array.from(w).length > 300) throw new Error("A big message is at most 300 letters.");
    if ((w.match(/\n/g) || []).length > 8) throw new Error("A big message has at most 8 line breaks.");
    if (!who.to && FB.bigMessages.filter((m) => !m.to_user && Date.now() - m.at < 86400000).length >= 5) throw new Error("That's 5 big messages to everyone today: send the next tomorrow.");
    const m = { id: FB.bigMessages.length + 1, by: FB.me.id, to_user: who.to, words: w, at: Date.now(), taken_back: null, request: req };
    FB.bigMessages.push(m);
    for (const h of FB.bigListeners || []) if (FAKE_FARM.bigFor(m, h.user)) setTimeout(() => h.onNew({ id: m.id, words: m.words, at: new Date(m.at).toISOString(), to_user: m.to_user }), 50); // (heard live, as row-level security sends it)
    return { id: m.id, to: who.name };
  },
  async bigMessagesWaiting() {
    if (FAKE_FARM.adminOff()) throw new Error("Could not find the function public.big_messages_waiting in the schema cache");
    if (!FB.me) return [];
    return (FB.bigMessages || []).filter((m) => FAKE_FARM.bigFor(m, FB.me) && !(FB.bigReads || []).some((r) => r.message === m.id && r.user === FB.me.id)).sort((a, b) => a.at - b.at || a.id - b.id).map((m) => ({ id: m.id, words: m.words, at: new Date(m.at).toISOString() }));
  },
  async bigMessageRead(id) {
    if (FAKE_FARM.adminOff()) throw new Error("Could not find the function public.big_message_read in the schema cache");
    const m = (FB.bigMessages || []).find((x) => x.id === id);
    if (!m || !FAKE_FARM.bigFor(m, FB.me)) return;
    FB.bigReads = FB.bigReads || [];
    if (!FB.bigReads.some((r) => r.message === id && r.user === FB.me.id)) FB.bigReads.push({ message: id, user: FB.me.id });
  },
  listenBigMessages(onNew) {
    FB.bigListeners = FB.bigListeners || [];
    const h = { user: FB.me, onNew };
    FB.bigListeners.push(h);
    return () => (FB.bigListeners = FB.bigListeners.filter((x) => x !== h));
  },
  // (update 53: are you a tester? before it, the function isn't there)
  async farmIsTester() {
    if (FAKE_FARM.clockOff()) throw new Error("Could not find the function public.farm_is_tester in the schema cache");
    return FAKE_FARM.isTester(FB.me);
  },
  // (update 53: the testers' panel, as the SQL's farm_tester)
  async farmTester(tool, arg, req) {
    if (FAKE_FARM.clockOff()) throw new Error("Could not find the function public.farm_tester in the schema cache");
    await FAKE_FARM.load();
    if (!FAKE_FARM.isTester(FB.me)) throw new Error("That's for the farm's testers only.");
    const f = FAKE_FARM.farm();
    const old = FAKE_FARM.answered(f, req);
    if (old) return old;
    f.totals.exchange = Math.max(1, f.totals.exchange || 0); // (as the SQL: a tester's main task 11 counted done)
    const G = FAKE_FARM.G;
    const whole = (n, lo, hi) => typeof n === "number" && Number.isInteger(n) && n >= lo && n <= hi;
    const tgt = arg && arg.target;
    if (tool === "start_over" && !FB.farmStartOverOff && (!tgt || tgt === "me")) {
      // (update 82: start over: the tester's own farm only, back to level 1 with nothing but a new farm's gold and seeds)
      const me = FB.me.id;
      delete FB.farms[me];
      FB.earned = (FB.earned || []).filter((r) => !(r.user === me && String(r.source || "").startsWith("farm_")));
      FB.farmSwaps = (FB.farmSwaps || []).filter((s) => !(s.state === "open" && (s.from === me || s.to === me)));
      FB.farmTripInvites = (FB.farmTripInvites || []).filter((i) => i.inviter !== me && i.invitee !== me);
      if (FB.farmShares) delete FB.farmShares[me];
      await Server.farmGet();
      const nf = FAKE_FARM.farm();
      nf.totals.exchange = Math.max(1, nf.totals.exchange || 0);
      return FAKE_FARM.answer(nf, req, Object.assign(FAKE_FARM.json(nf), { tested: tool, hours: 0, grown: 0 }));
    }
    if (!FAKE_FARM.adminOff() && tgt && tgt !== "me") {
      // (update 59: for a player or everyone: the admin only; the adding tools only; one gift each farm opens itself)
      if (!FAKE_FARM.isAdmin(FB.me)) throw new Error("That's for Sunrise's admin only.");
      const who = FAKE_FARM.whoOf(tgt);
      let what = null;
      if (tool === "give") {
        const n = arg.deco || arg.ware ? 1 : arg.n;
        const cap = arg.money ? 1e15 : 1000; // (update 77: money as much as you like)
        if (!whole(n, 1, cap)) throw new Error(arg.money ? (FB.farmStartOverOff ? "Choose a whole number, 1 or more." : "Choose 1 to 1,000,000,000,000,000.") : "For others, choose 1 to " + cap.toLocaleString("en") + ".");
        if (arg.money) {
          if (!["gold", "gems", "acorns"].includes(arg.money)) throw new Error("The farm can't do that.");
          what = { money: arg.money, n };
        } else if (arg.item) {
          const it = arg.item;
          const ok = ["fertiliser", "fertiliser.fast", "bean.golden"].includes(it) || FAKE_FARM.liveCrops().some((c) => [`seed.${c.id}`, c.id, `${c.id}~rare`, `seed.${c.id}~rare`].includes(it)) || FAKE_FARM.kindsNow().some((k) => [k.good, k.good + "~giant"].includes(it));
          if (!ok) throw new Error("There's nothing like that.");
          what = { item: it, n };
        } else if (arg.ware) {
          if (!FAKE_FARM.wareRows().some((x) => x.id === arg.ware)) throw new Error("There's nothing like that.");
          what = { ware: arg.ware };
        } else if (arg.deco) {
          if (!FAKE_FARM.decoRows().some((d) => d.id === arg.deco)) throw new Error("There's nothing like that.");
          what = { deco: arg.deco };
        } else throw new Error("The farm can't do that.");
      } else if (tool === "level") {
        const top = Math.max(...FAKE_FARM.rows.levels.map((l) => l.level));
        if (!whole(arg.n, 1, top)) throw new Error("Choose a level from 1 to " + top + ".");
        what = { level: arg.n };
      } else if (tool === "merchant" && arg.to === "here") what = { merchant: "here" };
      else throw new Error("That's for your own farm only.");
      FB.sunriseGifts = FB.sunriseGifts || [];
      const g = { id: FB.sunriseGifts.length + 1, by: FB.me.id, to: who.to, what, words: FAKE_FARM.giftWords(what), at: FAKE_FARM.now(), back: false, opened: [] };
      FB.sunriseGifts.push(g);
      return FAKE_FARM.answer(f, req, Object.assign(FAKE_FARM.json(f), { tested: tool, hours: 0, grown: 0, sent: { id: g.id, words: g.words, to: who.name } }));
    }
    let hours = 0;
    let grown = 0;
    if (tool === "level") {
      const top = Math.max(...FAKE_FARM.rows.levels.map((l) => l.level));
      if (!whole(arg && arg.n, 1, top)) throw new Error("Choose a level from 1 to " + top + ".");
      f.level = arg.n;
      f.xp = FAKE_FARM.level(arg.n).total;
    } else if (tool === "give") {
      const n = arg && (arg.deco || arg.ware) ? 1 : arg && arg.n;
      const big = arg && arg.money && (FB.farmStartOverOff || FAKE_FARM.isAdmin(FB.me)); // (update 82: as much as you like the admin's only)
      if (!whole(n, 1, big ? 1e15 : 1000000)) throw new Error(big ? (FB.farmStartOverOff ? "Choose a whole number, 1 or more." : "Choose 1 to 1,000,000,000,000,000.") : "Choose 1 to 1,000,000."); // (update 77: money as much as you like)
      if (arg.money) {
        if (!["gold", "gems", "acorns"].includes(arg.money)) throw new Error("The farm can't do that.");
        FAKE_FARM.pay(f, arg.money, n, "Testing");
      } else if (arg.item) {
        const it = arg.item;
        const crops = FAKE_FARM.liveCrops();
        const ok = ["fertiliser", "fertiliser.fast", "bean.golden", "trick.weed", "trick.bug"].concat(FAKE_FARM.mosquitoOff() ? [] : ["trick.mosquito"]).includes(it) || crops.some((c) => [`seed.${c.id}`, c.id, `${c.id}~rare`, `seed.${c.id}~rare`].includes(it)) || FAKE_FARM.kindsNow().some((k) => [k.good, k.good + "~giant"].includes(it));
        if (!ok) throw new Error("There's nothing like that.");
        FAKE_FARM.give(f, it, n);
      } else if (arg.ware && !FAKE_FARM.waresOff()) {
        FAKE_FARM.wareGive(arg.ware, "farm_testing"); // (update 55: as the merchant gives it: in Build)
      } else if (arg.deco) {
        if (!FAKE_FARM.decoRows().some((d) => d.id === arg.deco)) throw new Error("There's nothing like that.");
        if (!f.ranch) throw new Error("Get the paddock first: it's in the Shop's Ranch part.");
        if (!(f.decos || []).includes(arg.deco)) f.decos = (f.decos || []).concat(arg.deco);
      } else throw new Error("The farm can't do that.");
    } else if (tool === "merchant") {
      if (!f.ranch) throw new Error("Get the paddock first: it's in the Shop's Ranch part.");
      FAKE_FARM.merchantOpen(f);
      const m = f.merchant;
      if (arg && arg.to === "here") Object.assign(m, { from: FAKE_FARM.now(), until: FAKE_FARM.now() + 48 * 3600000, clock: (m.clock || 0) + 1 }), FAKE_FARM.merchantOpen(f);
      else if (arg && arg.to === "away") Object.assign(m, { until: Math.min(m.until, FAKE_FARM.now()), from: Math.min(m.from, FAKE_FARM.now()) });
      else throw new Error("The farm can't do that.");
    } else if (tool === "time") {
      if (arg && ["1", "6", "24"].includes(String(arg.hours))) hours = Number(arg.hours);
      else if (arg && arg.to === "ripe") {
        const now = FAKE_FARM.now();
        const need = (p) => {
          const c = p.crop && FAKE_FARM.rows.crops.find((x) => x.id === p.crop);
          if (!c || !p.started) return 0;
          let lo = 0;
          let hi = 168;
          for (let i = 0; i < 16; i++) {
            const mid = (lo + hi) / 2;
            if (G.progressAt(Object.assign({}, p, { started: p.started - mid * 3600000 }), c, now) < 1) lo = mid;
            else hi = mid;
          }
          return hi;
        };
        const most = Math.max(0, ...f.plotRows.map(need));
        hours = most > 0.0001 ? Math.ceil(most * 60) / 60 : 0; // (every crop ripe already: nothing moved)
      } else throw new Error("The farm can't do that.");
      const ms = hours * 3600000;
      const me = FB.me.id;
      for (const p of f.plotRows) if (p.started) {
        for (const k of (FB.farmPicks || []).concat(FB.farmTricked || [])) if (k.owner === me && k.plot === p.plot && k.started === p.started) k.started -= ms;
        p.started -= ms;
        for (const t of p.tricks || []) (t.at -= ms), t.pulled && (t.pulled -= ms); // (update 58: its times too)
      }
      if (f.ranch) {
        for (const a of f.ranch.animals) (a.grown_at -= ms / 1000), a.bought_at !== undefined && (a.bought_at -= ms / 1000), typeof a.mosquito_at === "number" && (a.mosquito_at -= ms / 1000), typeof a.mosquito_pulled === "number" && (a.mosquito_pulled -= ms / 1000); // (update 61: a cloud's times too)
        f.ranch.settled_at -= ms / 1000;
        if (f.ranch.trough_out !== null && f.ranch.trough_out !== undefined) f.ranch.trough_out -= ms / 1000;
      }
      if (f.merchant && f.merchant.from !== undefined) (f.merchant.from -= ms), (f.merchant.until -= ms);
      if (f.settings && f.settings.food_until) f.settings.food_until -= ms;
      if (f.trip) (f.trip.started -= ms), (f.trip.back -= ms), f.trip.cards.forEach((c) => (c.at -= ms)); // (update 63: a trip's times too)
    } else if (tool === "trip" && !FAKE_FARM.tripsOff()) {
      // (update 63: your pet home now)
      const now = FAKE_FARM.now();
      if (f.trip && !f.trip.home) (f.trip.back = Math.min(f.trip.back, now)), f.trip.cards.forEach((c) => (c.at = Math.min(c.at, now)));
    } else if (tool === "grow" && !FB.farmGrowOff) {
      // (update 54: every plant grown now: each plot's own start moved back by what it had left (its picks and tricks
      // with it); nothing else moves)
      const now = FAKE_FARM.now();
      for (const p of f.plotRows) {
        const c = p.crop && p.started && FAKE_FARM.rows.crops.find((x) => x.id === p.crop);
        if (!c || G.progressAt(p, c, now) >= 1) continue;
        // (update 58: by its ripe time (its holds too): every time on the plot moved back so it's ripe now)
        const ms = (Math.ceil((G.ripeAt(p, c) - now) / 1000) + 1) * 1000;
        for (const k of (FB.farmPicks || []).concat(FB.farmTricked || [])) if (k.owner === FB.me.id && k.plot === p.plot && k.started === p.started) k.started -= ms;
        p.started -= ms;
        for (const t of p.tricks || []) (t.at -= ms), t.pulled && (t.pulled -= ms);
        grown++;
      }
    } else throw new Error("The farm can't do that.");
    return FAKE_FARM.answer(f, req, Object.assign(FAKE_FARM.json(f), { tested: tool, hours, grown }));
  },
  // (update 48: a gift from a friend's special plant: once a friend a plant (its whole life), a seed of your grade's day
  // crop, given by the game; their log says so; no XP, no count)
  async farmTakeGift(friend, plot, req) {
    if (FAKE_FARM.specialOff()) throw new Error("Could not find the function public.farm_take_gift in the schema cache");
    await FAKE_FARM.load();
    const me = FB.me.id;
    const f = FAKE_FARM.checkFriend(me, friend);
    const mine = FAKE_FARM.farm();
    const old = FAKE_FARM.answered(mine, req);
    if (old) return old;
    if (!FAKE_FARM.realFriends(me, friend)) throw new Error("You can take gifts from a friend's special plants once you've been friends a day and you've both played your farms.");
    const p = f.plotRows.find((x) => x.plot === plot);
    if (!(plot >= 0 && plot <= 23) || !p || !p.crop || (FAKE_FARM.crop(p.crop) || {}).special !== "plant") throw new Error("There's no special plant there.");
    if (!FAKE_FARM.giftOk(me, friend, p)) throw new Error("You've taken this plant's gift already.");
    const sd = FAKE_FARM.daySeed(mine.level);
    (FB.farmGifts = FB.farmGifts || []).push({ owner: friend, plot, key: FAKE_FARM.giftKey(p), friend: me });
    FAKE_FARM.give(mine, "seed." + sd.id, FAKE_FARM.G.GIFT_SPECIAL);
    FAKE_FARM.log(f, me, "gift", FAKE_FARM.G.GIFT_SPECIAL);
    Object.assign(f.log[f.log.length - 1], { plot, crop: p.crop });
    return FAKE_FARM.answer(mine, req, Object.assign(FAKE_FARM.visitJson(me, friend), { gift: { plot, crop: p.crop, seed: sd.id, n: FAKE_FARM.G.GIFT_SPECIAL }, me: { items: Object.fromEntries(Object.entries(mine.items).filter(([, n]) => n > 0)) } }));
  },
  async farmSet(what, val, req) {
    FAKE_FARM.picking();
    await FAKE_FARM.load();
    const me = FB.me.id;
    const f = FAKE_FARM.farm();
    const old = FAKE_FARM.answered(f, req);
    if (old) return old;
    const s = FAKE_FARM.settingsOf(me);
    if (what === "dog") {
      const d = Number(val);
      if (!/^[0-3]$/.test(String(val))) throw new Error("The farm can't do that.");
      if (d > 0 && !f.dogs.includes(d)) throw new Error("You haven't got that dog.");
      s.dog = d;
    } else throw new Error("The farm can't do that.");
    return FAKE_FARM.answer(f, req, FAKE_FARM.json(f));
  },
  async farmDog(what, n, req) {
    FAKE_FARM.picking();
    await FAKE_FARM.load();
    const G = FAKE_FARM.G;
    const f = FAKE_FARM.farm();
    const old = FAKE_FARM.answered(f, req);
    if (old) return old;
    const s = FAKE_FARM.settingsOf(FB.me.id);
    const now = FAKE_FARM.now();
    if (what === "buy") {
      if (![2, 3].includes(n)) throw new Error("The farm can't do that.");
      if (f.dogs.includes(n)) throw new Error("You've got that dog already.");
      if (n === 3 && !f.dogs.includes(2)) throw new Error("The third dog comes after the second.");
      if ((f.wallet.gold || 0) < G.DOG_PRICES[n]) throw new Error("Not enough farm gold.");
      FAKE_FARM.pay(f, "gold", -G.DOG_PRICES[n], "A guard dog");
      f.dogs.push(n);
      if (!s.dog) s.dog = n;
    } else if (what === "food") {
      if (!s.dog || !f.dogs.includes(s.dog)) throw new Error("You need a dog guarding to buy its food.");
      if (!(n >= 1 && n <= G.DOG_FOOD_DAYS)) throw new Error("Dog food: 1 to 28 days.");
      const until = Math.max(s.food_until || now, now) + n * 86400000;
      if (until > now + G.DOG_FOOD_DAYS * 86400000 + 60000) throw new Error("Dog food can be bought up to 28 days ahead.");
      const price = n * FAKE_FARM.level(f.level).dog_food;
      if ((f.wallet.gold || 0) < price) throw new Error("Not enough farm gold.");
      FAKE_FARM.pay(f, "gold", -price, "Dog food");
      s.food_until = until;
    } else throw new Error("The farm can't do that.");
    return FAKE_FARM.answer(f, req, FAKE_FARM.json(f));
  },
  async farmThank(friend, req) {
    await FAKE_FARM.load();
    const me = FB.me.id;
    // (a friend, not blocked, you not restricted: their farm's being open is about visiting it)
    const blocked = (FB.blocks || []).some((b) => (b.blocker === me && b.blocked === friend) || (b.blocker === friend && b.blocked === me));
    if (!friend || friend === me || !areFriends(me, friend) || blocked || (FB.restricted || []).includes(me) || !(FB.farms || {})[friend]) throw new Error("That farm isn't open to you.");
    const f = FB.farms[friend];
    const mine = FAKE_FARM.farm();
    const old = FAKE_FARM.answered(mine, req);
    if (old) return old;
    const week = FAKE_FARM.now() - 7 * 86400000;
    if (!(mine.log || []).some((x) => x.who === friend && x.what === "help" && Date.parse(x.at) > week)) throw new Error("They haven't helped on your farm this week.");
    if (FAKE_FARM.friendDay(me, friend, "thanks", 0)) throw new Error("You've thanked them today: tomorrow again.");
    FAKE_FARM.friendDay(me, friend, "thanks", 1);
    FAKE_FARM.log(f, me, "thanks");
    return FAKE_FARM.answer(mine, req, { thanked: friend });
  },
  async farmClaim(what, req) {
    await FAKE_FARM.load();
    const G = FAKE_FARM.G;
    const f = FAKE_FARM.farm();
    const old = FAKE_FARM.answered(f, req);
    if (old) return old;
    const today = FAKE_FARM.day();
    const lv = FAKE_FARM.level(f.level);
    let levels = [];
    const m = /^(gift|task):(\d{4}-\d\d-\d\d)(?::([1-3]))?$/.exec(what || "");
    if (m && (m[2] > today || m[2] < G.addDays(today, -6) || m[2] < f.made_day)) throw new Error("That one isn't waiting any more.");
    if (m && m[1] === "gift" && !m[3]) {
      if (f.claims.has(what)) throw new Error("You've opened that gift.");
      f.claims.add(what);
      const gift = G.giftOf(m[2]);
      if (gift === "seeds") {
        const c = FAKE_FARM.liveCrops().filter((x) => x.for_sale && x.rhythm === "day" && x.harvests === 1 && x.level <= f.level).sort((a, b) => b.level - a.level || a.sort - b.sort)[0];
        FAKE_FARM.give(f, "seed." + c.id, G.GIFT_SEEDS);
      } else if (gift === "fertiliser") FAKE_FARM.give(f, "fertiliser", G.GIFT_BAGS);
      else if (gift === "gold") FAKE_FARM.pay(f, "gold", lv.task_gold, "The day's gift");
      else {
        FAKE_FARM.pay(f, "gems", G.GIFT_GEMS, "The day's gift");
        if (!FB.farmRareOff && m[2] >= FAKE_FARM.rareFrom(f)) FAKE_FARM.openRare(f, m[2]); // (update 44: its rare seed too)
      }
    } else if (/^rare:\d{4}-\d\d-\d\d$/.test(what || "") && !FB.farmRareOff) {
      const d = what.slice(5);
      if (d > today || d < G.addDays(today, -(G.GOLDEN.wait - 1)) || d < FAKE_FARM.rareFrom(f) || G.giftOf(d) !== "gems") throw new Error("That one isn't waiting any more.");
      if (f.claims.has(what)) throw new Error("You've opened that gift.");
      FAKE_FARM.openRare(f, d);
    } else if (/^collection:\d+$/.test(what || "") && !FB.farmRareOff) {
      const c = G.collectionsOf(FAKE_FARM.rowsNow()).find((x) => x.n === Number(what.slice(11)));
      if (!c) throw new Error("There's nothing like that to claim.");
      if (f.claims.has(what)) throw new Error("You've had that collection's reward.");
      if (!FAKE_FARM.ready(f).includes(c.n)) throw new Error("That collection isn't complete yet.");
      f.claims.add(what);
      if (c.gems) FAKE_FARM.pay(f, "gems", c.gems, c.name);
      if (c.bags) FAKE_FARM.give(f, "fertiliser", c.bags);
      if (c.beans) FAKE_FARM.give(f, "bean.golden", c.beans);
      return FAKE_FARM.answer(f, req, Object.assign(FAKE_FARM.json(f), { levels, finds: await Server.farmFinds() }));
    } else if (m && m[1] === "task" && m[3]) {
      const t = G.tasksOf(m[2]).find((x) => x.n === Number(m[3]));
      if (G.taskProgress(t, m[2], f.counts) < t.target) throw new Error("That task isn't done yet.");
      if (f.claims.has(what)) throw new Error("You've had that task's reward.");
      f.claims.add(what);
      FAKE_FARM.pay(f, "gold", lv.task_gold, "A daily task");
      levels = FAKE_FARM.addXp(f, lv.task_xp);
    } else if (what === "main") {
      const t = FAKE_FARM.rows.main.find((x) => x.n === f.main);
      if (!t) throw new Error("You've done every main task for now.");
      if (FAKE_FARM.mainProgress(f, t) < t.target) throw new Error("That task isn't done yet.");
      f.claims.add("main:" + t.n);
      f.main++;
      FAKE_FARM.pay(f, "gold", t.gold, "Main task " + t.n);
      FAKE_FARM.pay(f, "gems", t.gems, "Main task " + t.n);
      if (t.seed && t.seeds) FAKE_FARM.give(f, "seed." + t.seed, t.seeds);
      if (t.bags) FAKE_FARM.give(f, "fertiliser", t.bags);
      if (t.dog) {
        const s = FAKE_FARM.settingsOf(FB.me.id);
        if (!f.dogs.includes(t.dog)) f.dogs.push(t.dog);
        if (!s.dog) s.dog = t.dog;
      }
    } else if (what === "welcome") {
      // (update 41: the welcome back offered this month: 6 of the newest once-a-day seed open to you and a bag)
      const month = today.slice(0, 7);
      if (FB.farmInvitesOff || !f.claims.has("welcome-offer:" + month) || f.claims.has("welcome:" + month)) throw new Error("There's nothing like that to claim.");
      f.claims.add("welcome:" + month);
      const c = FAKE_FARM.liveCrops().filter((x) => x.for_sale && x.rhythm === "day" && x.harvests === 1 && x.level <= f.level).sort((a, b) => b.level - a.level || a.sort - b.sort)[0];
      FAKE_FARM.give(f, "seed." + c.id, G.WELCOME_SEEDS);
      FAKE_FARM.give(f, "fertiliser", G.WELCOME_BAGS);
    } else throw new Error("There's nothing like that to claim.");
    return FAKE_FARM.answer(f, req, Object.assign(FAKE_FARM.json(f), { levels }));
  },
  async coinHistory() { return (FB.ledger || []).filter((r) => r.user === FB.me.id).slice().reverse(); },
  async worldReopened() { const yes = Boolean(FB.worldReopened); FB.worldReopened = false; return yes; }, // (update 69: your island opened by the update: once)
  async saveWorld(id, changes) { const w = (FB.worlds || []).find((x) => x.id === id && x.owner === FB.me.id); if (w && changes.settings) FAKE_COINS.check(w.settings, changes.settings); if (w) Object.assign(w, JSON.parse(JSON.stringify(changes)), { updated_at: new Date().toISOString() }); },
  async saveChunk(id, cx, cz, data, since) {
    const c = (FB.chunks || []).find((x) => x.world === id && x.cx === cx && x.cz === cz);
    if (!c || (since && c.updated_at !== since)) return { ok: false };
    FAKE_COINS.check(c.data, data);
    c.data = JSON.parse(JSON.stringify(data)); c.updated_at = new Date(Math.max(Date.now(), Date.parse(c.updated_at) + 1)).toISOString();
    return { ok: true, updated_at: c.updated_at };
  },
  async saveGame(id, changes, since) {
    const d = FB.drawings[id];
    if (!d || (since && d.updated_at !== since)) return { ok: false };
    const before = d.updated_at;
    await Server.saveDrawing(Object.assign({ id }, changes));
    // (a new time each save, always later than the last)
    FB.drawings[id].updated_at = new Date(Math.max(Date.now(), Date.parse(before || 0) + 1)).toISOString();
    return { ok: true, updated_at: FB.drawings[id].updated_at };
  },
  async listCreations() { return Object.values(FB.drawings).filter((d) => d.owner === FB.me.id && d.kind === "maker").map(({ id, owner, title, thumbnail, updated_at }) => ({ id, owner, title, thumbnail, updated_at })); },
  async addCreation(r) { if (Object.values(FB.drawings).filter((d) => d.owner === FB.me.id && d.kind === "maker").length >= 20) throw new Error("You can have up to 20 games. Delete one to make a new one."); return Server.saveDrawing(Object.assign({}, r, { kind: "maker" })); },
  async listDrawings() { return Object.values(FB.drawings).filter((d) => d.owner === FB.me.id && d.kind !== "maker").map(({ id, owner, title, thumbnail, updated_at, deleted_at }) => ({ id, owner, title, thumbnail, updated_at, deleted_at: deleted_at || null })); },
  // Recently deleted (update 19)
  async binDrawing(id) { const d = FB.drawings[id]; if (!d || d.owner !== FB.me.id) throw new Error("Only the person who made a drawing can delete it."); d.deleted_at = new Date().toISOString(); },
  async restoreDrawing(id) { const d = FB.drawings[id]; if (!d || !d.deleted_at) throw new Error("That drawing isn't in your Recently deleted."); if (Object.values(FB.drawings).filter((x) => x.owner === FB.me.id && !x.deleted_at).length >= 20) throw new Error("You have 20 drawings already. Delete one to bring this one back."); d.deleted_at = null; },
  async getDrawing(id) { const d = FB.drawings[id]; return d && d.owner === FB.me.id ? JSON.parse(JSON.stringify(d)) : null; },
  async addDrawing(r) { return Server.saveDrawing(r); },
  async updateDrawing(id, ch) { if (!FB.drawings[id]) return false; await Server.saveDrawing(Object.assign({ id }, ch)); return true; },
  async profiles(ids) { return FB.users.filter((u) => ids.includes(u.id)).map(({ id, username, display_name, frame, name_style }) => ({ id, username, display_name, avatar: null, frame: frame || "", name_style: name_style || "" })); },
  async myNicknames() { return {}; }, async myBlocked() { return []; }, async myInbox() { return []; },
  joinDrawing() { return { send() {}, stop() {} }; },
  async saveDrawing(r) {
    FB.saves.push(Object.keys(r).sort().join(","));
    const old = FB.drawings[r.id];
    FB.drawings[r.id] = Object.assign({ pictures: {} }, old || { owner: FB.me.id }, JSON.parse(JSON.stringify(r)), { updated_at: new Date().toISOString() });
  },
  async renameDrawing(id, title) { FB.drawings[id].title = title; },
  async deleteDrawing(id) { delete FB.drawings[id]; },
  async myFriends() {
    return FB.friendships.filter((f) => [f.requester, f.addressee].includes(FB.me.id)).map((f) => {
      const other = userBy((u) => u.id === (f.requester === FB.me.id ? f.addressee : f.requester));
      return { id: other.id, username: other.username, display_name: other.display_name, online: f.status === "accepted" ? other.username === "alex" : null, state: f.status === "accepted" ? "friends" : f.addressee === FB.me.id ? "incoming" : "outgoing" };
    });
  },
  async sendFriendRequest(name) {
    const them = userBy((u) => u.username === name.toLowerCase());
    if (!them) return "not-found";
    if (them === FB.me) return "yourself";
    FB.friendships.push({ requester: FB.me.id, addressee: them.id, status: "pending" });
    return "sent";
  },
  async acceptFriend(id) { FB.friendships.find((f) => f.requester === id && f.addressee === FB.me.id).status = "accepted"; },
  async removeFriend(id) { FB.friendships = FB.friendships.filter((f) => !([f.requester, f.addressee].includes(id) && [f.requester, f.addressee].includes(FB.me.id))); },
  async myChats() {
    return FB.members.filter((m) => m.user === FB.me.id).map((me) => {
      const c = FB.chats.find((c) => c.id === me.chat);
      const msgs = FB.messages.filter((m) => m.chat_id === c.id);
      const last = msgs[msgs.length - 1];
      return { id: c.id, is_group: c.is_group, name: c.name, created_by: null, last_kind: null,
        members: FB.members.filter((m) => m.chat === c.id).map((m) => { const u = userBy((u) => u.id === m.user); return { id: u.id, username: u.username, display_name: u.display_name, last_read_at: m.read, last_delivered_at: m.read }; }),
        last_body: last ? last.body : null, last_sender: last ? last.sender : null, last_at: last ? last.created_at : null, last_read_at: me.read, last_delivered_at: me.read, unread_count: msgs.filter((m) => m.sender !== FB.me.id && m.created_at > me.read).length, muted: false };
    });
  },
  async startDirectChat(friend) {
    if (!areFriends(FB.me.id, friend)) throw new Error("You can only chat with friends.");
    const c = { id: uid(), is_group: false, name: null };
    FB.chats.push(c);
    FB.members.push({ chat: c.id, user: FB.me.id, read: new Date().toISOString() }, { chat: c.id, user: friend, read: new Date().toISOString() });
    return c.id;
  },
  async createGroup(name, ids) {
    const c = { id: uid(), is_group: true, name };
    FB.chats.push(c);
    for (const u of [FB.me.id, ...ids]) FB.members.push({ chat: c.id, user: u, read: new Date().toISOString() });
    return c.id;
  },
  async addToGroup(chat, friend) { FB.members.push({ chat, user: friend, read: new Date().toISOString() }); },
  async leaveGroup(chat) { FB.members = FB.members.filter((m) => !(m.chat === chat && m.user === FB.me.id)); },
  async messages(chat) { return FB.messages.filter((m) => m.chat_id === chat); }, async leaveGroup(chat) { FB.members = FB.members.filter((m) => !(m.chat === chat && m.user === FB.me.id)); },
  async sendMessage(chat, body) {
    const m = { id: FB.messages.length + 1, chat_id: chat, sender: FB.me.id, body, created_at: new Date().toISOString() };
    FB.messages.push(m);
    return m;
  },
  async markRead(chat) { FB.members.find((m) => m.chat === chat && m.user === FB.me.id).read = new Date().toISOString(); },
  listen(h) { FB.handlers = h; return () => (FB.handlers = null); },
});
// Someone else sends a message (and the server tells us live)
async function incoming(fromName, chat, body) {
  await wait(5);
  const from = userBy((u) => u.username === fromName);
  const m = { id: FB.messages.length + 1, chat_id: chat, sender: from.id, body, created_at: new Date().toISOString() };
  FB.messages.push(m);
  FB.handlers && FB.handlers.message(m);
}
const $ = (id) => document.getElementById(id);
function fill(id, v) { $(id).value = v; }
function submit(id) { $(id).requestSubmit(); }

// The old tests answer the browser's prompt/confirm. Sunrise now asks with
// its own panel (ask.js), so pass its questions to them. (steps23 tests the
// real panel: it puts realAsk back.)
window.realAsk = { askText, askYesNo, tellUser };
askText = async function (title, o) { o = o || {}; const t = window.prompt(title, o.value || ""); if (t === null || t === undefined) return null; const v = String(t).trim(); return v || o.allowEmpty ? v : null; };
askYesNo = async function (title) { return !!window.confirm(title); };
tellUser = async function () {};

// No welcome tour or "What's new" in the old tests (steps25 tests them)
window.sunriseNoTour = true;

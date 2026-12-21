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

// The garden, like supabase/updates/update-37-garden.sql (its kinds and rules copied; tests/sql/garden.mjs tests the
// real one in Postgres). FB.gardenOff: as if update 37 weren't on the server yet; FB.gardenShift: the pretend clock
// moved on (ms); FB.plants, FB.basket[user][item]
const FAKE_GARDEN = {
  kinds: [["veg.radish", "Radish", "veg", [60, 180, 300], 1, null, 2, 3], ["veg.carrot", "Carrot", "veg", [300, 900, 1800], 1, null, 3, 5], ["veg.lettuce", "Lettuce", "veg", [600, 1800, 3600], 1, null, 3, 6], ["fruit.tomato", "Tomato", "fruit", [1800, 7200, 14400], 3, 7200, 8, 2], ["flower.tulip", "Tulip", "flower", [1800, 3600, 7200], 0, null, 4, 0], ["tree.apple", "Apple tree", "tree", [3600, 86400, 259200], 5, 86400, 40, 3]].map(([id, name, kind, stages, yieldN, regrow, seed_price, sell_price]) => ({ id, name, kind, stages, yield: yieldN, regrow, seed_price, sell_price })),
  now: () => Date.now() + (FB.gardenShift || 0),
  on() { if (FB.gardenOff) throw new Error("Could not find the function public.garden_plants_of in the schema cache"); },
  me: () => FB.me.id,
  kind: (id) => FAKE_GARDEN.kinds.find((k) => k.id === id),
  basket(user) { FB.basket = FB.basket || {}; return (FB.basket[user || FAKE_GARDEN.me()] = FB.basket[user || FAKE_GARDEN.me()] || {}); },
  add(item, n) { const b = FAKE_GARDEN.basket(); if (n < 0 && (b[item] || 0) < -n) throw new Error("You haven't got enough of those."); b[item] = (b[item] || 0) + n; },
  mine: () => ({ now: new Date(FAKE_GARDEN.now()).toISOString(), basket: Object.fromEntries(Object.entries(FAKE_GARDEN.basket()).filter(([, n]) => n > 0)) }),
  owner: (w) => (FB.worlds || []).some((x) => x.id === w && x.owner === FAKE_GARDEN.me()),
  done(req) { FB.gardenRequests = FB.gardenRequests || new Set(); const k = FAKE_GARDEN.me() + ":" + req; if (!req) return false; if (FB.gardenRequests.has(k)) return true; FB.gardenRequests.add(k); return false; },
  // (the growth sum: as garden_bring)
  bring(p, now) {
    const k = FAKE_GARDEN.kind(p.kind);
    const ms = (t) => (t ? Date.parse(t) : null);
    const from = ms(p.counted_at);
    const w = ms(p.watered_at);
    const before = p.grown;
    if (w !== null) p.grown = before + Math.max(0, Math.min(now, w + 86400000) - Math.max(from, w)) / 1000;
    p.counted_at = new Date(now).toISOString();
    const ripe = k.stages[2];
    if ((k.kind === "fruit" || k.kind === "tree") && !p.fruit && before < ripe && p.grown >= ripe) {
      p.fruit = k.yield;
      p.fruit_since = new Date(Math.max(from, w) + (ripe - before) * 1000).toISOString();
    }
    return p;
  },
  plant(id, w) { const p = (FB.plants || []).find((x) => x.id === id && x.world === w); if (!p) throw new Error("That plant isn't there any more."); return p; },
  json: (p) => JSON.parse(JSON.stringify(p)),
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
  async buyItem(id) { return FAKE_COINS.buy(id); },
  async gardenKinds() { FAKE_GARDEN.on(); return JSON.parse(JSON.stringify(FAKE_GARDEN.kinds)); },
  async gardenPlants(w) {
    FAKE_GARDEN.on();
    if (!FAKE_GARDEN.owner(w)) throw new Error("You can't see that island.");
    const now = FAKE_GARDEN.now();
    const pick = !(((FB.worlds || []).find((x) => x.id === w) || {}).settings || {}).garden || ((FB.worlds.find((x) => x.id === w).settings.garden || {}).friendsPick !== "off");
    return { now: new Date(now).toISOString(), pick, plants: (FB.plants || []).filter((p) => p.world === w).map((p) => FAKE_GARDEN.json(FAKE_GARDEN.bring(FAKE_GARDEN.json(p), now))) };
  },
  async gardenBasket() { FAKE_GARDEN.on(); return FAKE_GARDEN.mine(); },
  async gardenStart() {
    FAKE_GARDEN.on();
    FB.gardenClaims = FB.gardenClaims || [];
    if (!FB.gardenClaims.includes(FAKE_GARDEN.me())) { FB.gardenClaims.push(FAKE_GARDEN.me()); FAKE_GARDEN.add("seed.veg.carrot", 3); FAKE_GARDEN.add("seed.veg.lettuce", 3); FAKE_GARDEN.add("seed.flower.tulip", 2); }
    return FAKE_GARDEN.mine();
  },
  // (the free bed: only in the garden's own tests (FB.freeBed), so other features' tests keep their island as it was)
  async gardenClaimBed() { FAKE_GARDEN.on(); FB.gardenBeds = FB.gardenBeds || []; if (!FB.freeBed || FB.gardenBeds.includes(FAKE_GARDEN.me())) return false; FB.gardenBeds.push(FAKE_GARDEN.me()); return true; },
  async gardenBuySeeds(k, n) {
    FAKE_GARDEN.on();
    const kind = FAKE_GARDEN.kind(k);
    if (!(n >= 1 && n <= 50)) throw new Error("Between 1 and 50 at a time.");
    if (!kind) throw new Error("There are no seeds like that.");
    const cost = kind.seed_price * n;
    const have = FAKE_COINS.balance();
    if (have < cost) throw new Error("Not enough coins (they cost " + cost + ", you have " + have + ").");
    if (cost > 0) (FB.ledger = FB.ledger || []).push({ user: FAKE_GARDEN.me(), amount: -cost, reason: "Seeds", ref: k, at: new Date().toISOString() });
    FAKE_GARDEN.add("seed." + k, n);
    return Object.assign(FAKE_GARDEN.mine(), { coins: have - cost });
  },
  async gardenPlant(w, k, x, z) {
    FAKE_GARDEN.on();
    if (!FAKE_GARDEN.owner(w)) throw new Error("Only the island's owner plants.");
    if (Math.abs(x) > 128 || Math.abs(z) > 128) throw new Error("That's not on your island.");
    if (!FAKE_GARDEN.kind(k)) throw new Error("There are no seeds like that.");
    if ((FB.plants || []).some((p) => p.world === w && (p.x - x) ** 2 + (p.z - z) ** 2 < 0.36)) throw new Error("Too close to another plant.");
    FAKE_GARDEN.add("seed." + k, -1);
    const now = new Date(FAKE_GARDEN.now()).toISOString();
    const p = { id: crypto.randomUUID(), world: w, owner: FAKE_GARDEN.me(), kind: k, x, z, planted_at: now, grown: 0, counted_at: now, watered_at: now, fruit: 0, fruit_since: null };
    (FB.plants = FB.plants || []).push(p);
    return { now, plant: FAKE_GARDEN.json(p) };
  },
  async gardenWater(w, id) {
    FAKE_GARDEN.on();
    if (!FAKE_GARDEN.owner(w)) throw new Error("You can't water that island's plants.");
    const p = FAKE_GARDEN.plant(id, w);
    const now = FAKE_GARDEN.now();
    FAKE_GARDEN.bring(p, now);
    p.watered_at = new Date(now).toISOString();
    return { now: p.watered_at, plant: FAKE_GARDEN.json(p) };
  },
  async gardenHarvest(w, id, req) {
    FAKE_GARDEN.on();
    if (!FAKE_GARDEN.owner(w)) throw new Error("Only the island's owner harvests.");
    if (FAKE_GARDEN.done(req)) return FAKE_GARDEN.mine();
    const p = FAKE_GARDEN.plant(id, w);
    const k = FAKE_GARDEN.kind(p.kind);
    FAKE_GARDEN.bring(p, FAKE_GARDEN.now());
    if (k.kind === "veg") {
      if (p.grown < k.stages[2]) throw new Error("It isn't grown yet.");
      FAKE_GARDEN.add(k.id, k.yield);
      FB.plants = FB.plants.filter((x) => x !== p);
    } else if (k.kind === "fruit" || k.kind === "tree") {
      if (p.fruit < 1) throw new Error("There's no fruit on it yet.");
      FAKE_GARDEN.add(k.id, p.fruit);
      Object.assign(p, { grown: k.stages[2] - k.regrow, fruit: 0, fruit_since: null });
    } else throw new Error("Flowers stay: there's nothing to harvest.");
    return FAKE_GARDEN.mine();
  },
  async gardenRemove(w, id) {
    FAKE_GARDEN.on();
    if (!FAKE_GARDEN.owner(w)) throw new Error("Only the island's owner digs up plants.");
    const p = (FB.plants || []).find((x) => x.id === id && x.world === w);
    if (!p) return FAKE_GARDEN.mine();
    FAKE_GARDEN.bring(p, FAKE_GARDEN.now());
    if (p.grown < FAKE_GARDEN.kind(p.kind).stages[0]) FAKE_GARDEN.add("seed." + p.kind, 1);
    FB.plants = FB.plants.filter((x) => x !== p);
    return FAKE_GARDEN.mine();
  },
  async gardenReturn(w, ids) {
    FAKE_GARDEN.on();
    if (!FAKE_GARDEN.owner(w)) throw new Error("Only the island's owner.");
    for (const p of (FB.plants || []).filter((x) => x.world === w && ids.includes(x.id))) FAKE_GARDEN.add("seed." + p.kind, 1);
    FB.plants = (FB.plants || []).filter((x) => !(x.world === w && ids.includes(x.id)));
    return FAKE_GARDEN.mine();
  },
  async gardenSell(it, n, req) {
    FAKE_GARDEN.on();
    if (!(n >= 1 && n <= 1000)) throw new Error("Between 1 and 1000 at a time.");
    if (FAKE_GARDEN.done(req)) return Object.assign(FAKE_GARDEN.mine(), { coins: FAKE_COINS.balance() });
    const k = FAKE_GARDEN.kind(it.replace(/\.picked$/, ""));
    if (!k || k.kind === "flower" || k.sell_price < 1 || it.startsWith("seed.")) throw new Error("That can't be sold.");
    const price = it.endsWith(".picked") ? Math.max(1, Math.floor(k.sell_price / 2)) : k.sell_price;
    const pay = price * n;
    const day = new Date().toDateString();
    FB.gardenSold = FB.gardenSold && FB.gardenSold.day === day ? FB.gardenSold : { day, n: 0 };
    if (FB.gardenSold.n + pay > 150) throw new Error("That's more than today's 150 coins from selling (" + Math.max(0, 150 - FB.gardenSold.n) + " left).");
    FAKE_GARDEN.add(it, -n);
    (FB.ledger = FB.ledger || []).push({ user: FAKE_GARDEN.me(), amount: pay, reason: "Sold", ref: it, at: new Date().toISOString() });
    FB.gardenSold.n += pay;
    return Object.assign(FAKE_GARDEN.mine(), { coins: FAKE_COINS.balance(), paid: pay });
  },
  async gardenNews(w) { FAKE_GARDEN.on(); if (!FAKE_GARDEN.owner(w)) throw new Error("Only the island's owner."); return { now: new Date(FAKE_GARDEN.now()).toISOString(), news: [] }; },
  async coinHistory() { return (FB.ledger || []).filter((r) => r.user === FB.me.id).slice().reverse(); },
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

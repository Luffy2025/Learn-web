// A pretend Supabase, kept in memory, for testing the page without the internet
const log = (...a) => (document.getElementById("out").textContent += a.join(" ") + "\n");
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let n = 0;
const uid = () => "00000000-0000-4000-8000-" + String(++n).padStart(12, "0");
const FB = { users: [], me: null, drawings: {}, friendships: [], chats: [], members: [], messages: [], handlers: null, saves: [] };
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
  async saveWorld(id, changes) { const w = (FB.worlds || []).find((x) => x.id === id && x.owner === FB.me.id); if (w) Object.assign(w, JSON.parse(JSON.stringify(changes)), { updated_at: new Date().toISOString() }); },
  async saveChunk(id, cx, cz, data, since) {
    const c = (FB.chunks || []).find((x) => x.world === id && x.cx === cx && x.cz === cz);
    if (!c || (since && c.updated_at !== since)) return { ok: false };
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

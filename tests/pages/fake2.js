// A pretend Supabase shared by two Drawlab windows (iframes) in one test page.
// The data lives in the parent page (S); each window has its own logged-in person (ME).
const S = window.parent.S;
let ME = null;
const clone = (x) => JSON.parse(JSON.stringify(x));
const later = (fn) => setTimeout(fn, 5);
const uid = () => "00000000-0000-4000-8000-" + String(++S.n).padStart(12, "0");
const user = (id) => S.users.find((u) => u.id === id);
const friendsWith = (a, b) => S.friendships.some((f) => f.status === "accepted" && ((f.requester === a && f.addressee === b) || (f.requester === b && f.addressee === a)));
const isMember = (chat, u) => S.cm.some((m) => m.chat === chat && m.user === u);
const canEdit = (d, u) => (S.drawings[d] && S.drawings[d].owner === u) || S.members.some((m) => m.drawing_id === d && m.user_id === u && m.status === "accepted");
function tell(userIds, what, arg) {
  for (const l of S.listeners) if (userIds.includes(l.userId)) later(() => l.handlers[what](arg === undefined ? undefined : clone(arg)));
}
const chatUsers = (chat) => S.cm.filter((m) => m.chat === chat).map((m) => m.user);
function presence(drawingId) {
  const list = S.channels[drawingId] || [];
  for (const c of list) {
    const others = list.filter((o) => o.userId !== c.userId).map((o) => Object.assign({ id: o.userId, name: o.name }, o.at ? { at: o.at } : {}));
    later(() => c.handlers.people(others));
  }
}
function needAuth() { if (!ME) throw new Error("JWT expired"); }
// Sunrise World (update 33): who can visit or build an island
const worldTeam = (id) => { const w = (S.worlds || []).find((x) => x.id === id); return w ? [w.owner].concat((S.worldMembers || []).filter((m) => m.world === id).map((m) => m.member)) : []; };
const canEditWorld = (id, u) => { const w = (S.worlds || []).find((x) => x.id === id); return Boolean(w) && (w.owner === u || ((S.worldMembers || []).some((m) => m.world === id && m.member === u) && friendsWith(w.owner, u))); };
const canVisitWorld = (id, u) => { const w = (S.worlds || []).find((x) => x.id === id); return Boolean(w) && (canEditWorld(id, u) || (w.visitors !== "nobody" && friendsWith(w.owner, u))); };

Object.assign(Server, {
  uploadDrawingFile: undefined, // (no file storage: pictures stay inside, as before update 12)
  async iAmOnline() { S.online = S.online || {}; S.online[ME.id] = ME.show_online !== false; if (ME.show_online !== false) ME.last_active = new Date().toISOString(); },
  async iAmOffline() { S.online = S.online || {}; if (ME) S.online[ME.id] = false; },
  async oldChatFiles() { return []; },
  isSetUp: () => true,
  start() {},
  async currentAuthUser() { return ME ? { id: ME.id, email: ME.email } : null; },
  async usernameAvailable(name) { return !S.users.some((u) => u.username === name.toLowerCase()); },
  async signUp(email, pw, username) { ME = { id: uid(), username: username.toLowerCase(), display_name: username, email, pw, avatar: null }; S.users.push(ME); return true; },
  async logIn(email, pw) { const u = S.users.find((u) => u.email === email && u.pw === pw); if (!u) throw new Error("Invalid login credentials"); ME = u; },
  async logOut() { ME = null; },
  async changeEmail(email) { ME.email = email; return true; },
  async sendPasswordReset() {},
  async changePassword(pw) { ME.pw = pw; },
  async deleteAccount() { S.users = S.users.filter((u) => u !== ME); ME = null; },
  async myProfile() { return ME && { id: ME.id, username: ME.username, displayName: ME.display_name, avatar: ME.avatar, email: ME.email }; },
  async profiles(ids) { needAuth(); return clone(S.users.filter((u) => ids.includes(u.id)).map(({ id, username, display_name, avatar, frame, name_style, level }) => ({ id, username, display_name, avatar, frame: frame || "", name_style: name_style || "", level: level || 1 }))); },
  async setAvatar(a) { ME.avatar = a; },
  // Profiles (update 17)
  async profileOf(id) { needAuth(); const u = user(id); return u ? clone({ id: u.id, username: u.username, display_name: u.display_name, avatar: u.avatar, bio: u.bio || "", created_at: u.created_at || "2026-12-01T09:00:00Z" }) : null; },
  async setBio(bio) { needAuth(); if (bio.length > 160) throw new Error("new row violates check constraint"); ME.bio = bio; },
  async profileArt(id) { needAuth(); S.art = S.art || []; return clone(S.art.filter((a) => a.owner === id).sort((a, b) => a.slot - b.slot)); },
  async setProfileArt(slot, drawingId, title, picture) {
    needAuth(); S.art = S.art || [];
    if (!S.drawings[drawingId] || S.drawings[drawingId].owner !== ME.id) throw new Error("new row violates row-level security policy");
    if (!String(picture).startsWith("data:image/")) throw new Error("new row violates check constraint");
    S.art = S.art.filter((a) => !(a.owner === ME.id && a.slot === slot)); S.art.push({ owner: ME.id, slot, drawing_id: drawingId, title, picture });
  },
  async removeProfileArt(slot) { needAuth(); S.art = (S.art || []).filter((a) => !(a.owner === ME.id && a.slot === slot)); },
  // More on profiles (update 18: the same rules as profile_card and the rest in the database)
  async profileCard(id) {
    needAuth();
    const p = user(id);
    if (!p) return null;
    const me = ME.id;
    const friendIds = (x) => S.friendships.filter((f) => f.status === "accepted" && [f.requester, f.addressee].includes(x)).map((f) => (f.requester === x ? f.addressee : f.requester));
    const mutual = friendIds(me).filter((x) => friendIds(id).includes(x));
    const blockedBetween = S.blocks.some((b) => (b.blocker === me && b.blocked === id) || (b.blocker === id && b.blocked === me));
    const sees = p.who_sees || "everyone";
    const adds = p.who_adds || "everyone";
    const canSee = id === me || (!blockedBetween && (sees === "everyone" || friendsWith(me, id) || (sees === "friends-of-friends" && mutual.length > 0)));
    const card = { id, username: p.username, display_name: p.display_name, avatar: p.avatar, level: p.level || 1, can_add: id !== me && !blockedBetween && (adds === "everyone" || (adds === "friends-of-friends" && mutual.length > 0)) };
    if (!canSee) return clone(Object.assign(card, { hidden: true, blocked: S.blocks.some((b) => b.blocker === me && b.blocked === id) }));
    S.likes = S.likes || [];
    const friendsNow = id !== me && friendsWith(me, id);
    const shown = p.show_online !== false;
    Object.assign(card, {
      hidden: false,
      created_at: p.created_at || "2026-12-01T09:00:00Z",
      bio: p.bio || "",
      status: p.status_close && id !== me && !(S.close || []).some((c) => c.owner === id && c.friend === me) ? "" : p.status || "",
      colour: p.colour || "",
      background: p.background || "",
      banner: p.banner || null,
      art: (S.art || []).filter((a) => a.owner === id).sort((a, b) => a.slot - b.slot).map((a) => Object.assign({}, a, { likes: S.likes.filter((l) => l.drawing_id === a.drawing_id).length, liked: S.likes.some((l) => l.drawing_id === a.drawing_id && l.liker === me) })),
      badges: (S.badges || []).filter((b) => b.user === id).map((b) => b.badge),
      games: (S.games || []).filter((g) => g.user === id).sort((a, b) => b.played - a.played).map(({ game, played, won }) => ({ game, played, won })),
      mutual: id === me ? [] : mutual,
      online: id === me ? true : friendsNow && shown ? !!(S.online || {})[id] : null,
      last_active: friendsNow && shown ? p.last_active || null : null,
    });
    if (id === me) Object.assign(card, { who_sees: sees, who_adds: adds, show_online: shown, status_close: Boolean(p.status_close) });
    return clone(card);
  },
  async setProfileChoices(choices) {
    needAuth();
    const ok = { status: (v) => typeof v === "string" && v.length <= 60, colour: (v) => ["", "coral", "sky", "mint", "grape", "sun", "night", "gold"].includes(v), background: (v) => ["", "coral", "sky", "mint", "grape", "sun", "night", "sunrise", "sunset", "night-sky", "ocean", "forest", "candy", "galaxy", "gold"].includes(v), frame: (v) => ["", "sunrise", "rainbow", "ocean", "forest", "candy", "fire", "gold", "galaxy", "sparkle", "shimmer", "spin", "christmas", "halloween", "easter", "valentines", "newyear"].includes(v), status_close: (v) => typeof v === "boolean", name_style: (v) => ["", "sunrise", "rainbow", "ocean", "forest", "candy", "fire", "gold", "galaxy"].includes(v), who_sees: (v) => ["everyone", "friends-of-friends", "friends"].includes(v), who_adds: (v) => ["everyone", "friends-of-friends", "nobody"].includes(v) };
    for (const [k, v] of Object.entries(choices)) if (!ok[k] || !ok[k](v)) throw new Error("new row violates check constraint");
    Object.assign(ME, choices);
  },
  async setShowOnline(show) { needAuth(); ME.show_online = show; S.online = S.online || {}; S.online[ME.id] = show; },
  async friendStatuses() { needAuth(); return clone(S.users.filter((u) => u.status && friendsWith(ME.id, u.id)).map((u) => ({ id: u.id, status: u.status }))); },
  async likeArt(drawing, liked) {
    needAuth();
    S.likes = S.likes || [];
    const piece = (S.art || []).find((a) => a.drawing_id === drawing);
    if (!piece || (await Server.profileCard(piece.owner)).hidden) throw new Error("That drawing isn't on a profile you can see.");
    if (piece.owner === ME.id) throw new Error("You can't like your own art.");
    S.likes = S.likes.filter((l) => !(l.drawing_id === drawing && l.liker === ME.id));
    if (liked) S.likes.push({ drawing_id: drawing, liker: ME.id });
    return S.likes.filter((l) => l.drawing_id === drawing).length;
  },
  // ----- Update 19: the friends' feed, leaderboard, streaks with friends -----
  async friendFeed() {
    needAuth();
    S.posts = S.posts || []; S.postLikes = S.postLikes || []; S.postComments = S.postComments || [];
    const sees = (p) => p.author === ME.id || (friendsWith(ME.id, p.author) && !S.blocks.some((b) => (b.blocker === ME.id && b.blocked === p.author) || (b.blocker === p.author && b.blocked === ME.id)) && (!p.close_only || (S.close || []).some((c) => c.owner === p.author && c.friend === ME.id)));
    return clone(S.posts.filter(sees).sort((a, b) => b.id - a.id).map((p) => Object.assign({}, p, { likes: S.postLikes.filter((l) => l.post === p.id).length, liked: S.postLikes.some((l) => l.post === p.id && l.liker === ME.id), comments: S.postComments.filter((c) => c.post === p.id).length })));
  },
  async postToFeed(title, picture, closeOnly) {
    needAuth(); S.posts = S.posts || [];
    if (!String(picture).startsWith("data:image/")) throw new Error("new row violates check constraint");
    if (S.posts.filter((p) => p.author === ME.id).length >= 5) throw new Error('new row violates row-level security policy for table "feed_posts"');
    S.posts.push({ id: ++S.n, author: ME.id, title, picture, created_at: new Date().toISOString(), close_only: Boolean(closeOnly) });
  },
  async deletePost(id) { needAuth(); S.posts = (S.posts || []).filter((p) => !(p.id === id && p.author === ME.id)); },
  async likePost(id, liked) {
    needAuth(); S.postLikes = (S.postLikes || []).filter((l) => !(l.post === id && l.liker === ME.id));
    if (!(await Server.friendFeed()).some((p) => p.id === id)) throw new Error("That post isn't there any more.");
    if (liked) S.postLikes.push({ post: id, liker: ME.id });
    return S.postLikes.filter((l) => l.post === id).length;
  },
  async postComments(id) { needAuth(); if (!(await Server.friendFeed()).some((p) => p.id === id)) return []; return clone((S.postComments || []).filter((c) => c.post === id)); },
  async addPostComment(id, body) {
    needAuth(); S.postComments = S.postComments || [];
    if (!(await Server.friendFeed()).some((p) => p.id === id) || !body || body.length > 200) throw new Error('new row violates row-level security policy for table "feed_comments"');
    S.postComments.push({ id: ++S.n, post: id, author: ME.id, body, created_at: new Date().toISOString() });
  },
  async deletePostComment(id) {
    needAuth();
    const c = (S.postComments || []).find((x) => x.id === id); if (!c) return;
    const post = (S.posts || []).find((p) => p.id === c.post);
    if (c.author === ME.id || (post && post.author === ME.id)) S.postComments = S.postComments.filter((x) => x.id !== id);
  },
  async friendLeaderboard() {
    needAuth();
    const people = [ME.id].concat(S.users.filter((u) => friendsWith(ME.id, u.id)).map((u) => u.id));
    const games = S.gameLog || [];
    return clone(people.map((id) => ({ id, wins: games.filter((g) => g.user === id && g.won).length, played: games.filter((g) => g.user === id).length })).sort((a, b) => b.wins - a.wins || b.played - a.played));
  },
  async friendChallengeStreaks() { needAuth(); return clone((S.streaks || []).filter((r) => r.me === ME.id && friendsWith(ME.id, r.id)).map(({ id, streak, last_both, their_last }) => ({ id, streak, last_both, their_last }))); },
  async countGame(game, won) {
    needAuth();
    S.gameLog = S.gameLog || [];
    S.gameLog.push({ user: ME.id, game, won: Boolean(won) });
    S.games = S.games || [];
    let row = S.games.find((g) => g.user === ME.id && g.game === game);
    if (!row) S.games.push((row = { user: ME.id, game, played: 0, won: 0 }));
    row.played++;
    if (won) row.won++;
    return S.games.filter((g) => g.user === ME.id).reduce((n, g) => n + g.won, 0);
  },
  async setDisplayName(n) { needAuth(); if (!n || n.length > 30) throw new Error("new row violates check constraint"); ME.display_name = n; },
  async mySettings() { needAuth(); S.settings = S.settings || {}; return S.settings[ME.id] ? clone(S.settings[ME.id]) : null; },
  async saveSettings(look) { needAuth(); S.settings = S.settings || {}; S.settings[ME.id] = clone(look); S.settingSaves = (S.settingSaves || 0) + 1; },

  // Folders (each person's own) and palettes (update 8)
  async listFolders() { S.folders = S.folders || {}; const me = (typeof ME !== "undefined" && ME ? ME.id : S.me && S.me.id); return Object.assign({}, S.folders[me] || {}); },
  async setFolder(drawingId, folder) { S.folders = S.folders || {}; const me = (typeof ME !== "undefined" && ME ? ME.id : S.me && S.me.id); const mine = (S.folders[me] = S.folders[me] || {}); if (folder === null) delete mine[drawingId]; else mine[drawingId] = folder; },
  async getPalettes() { S.palettes = S.palettes || {}; const me = (typeof ME !== "undefined" && ME ? ME.id : S.me && S.me.id); return JSON.parse(JSON.stringify(S.palettes[me] || [])); },
  async savePalettes(list) { S.palettes = S.palettes || {}; const me = (typeof ME !== "undefined" && ME ? ME.id : S.me && S.me.id); S.palettes[me] = JSON.parse(JSON.stringify(list)); },
  async listCreations() { needAuth(); return clone(Object.values(S.drawings).filter((d) => canEdit(d.id, ME.id) && d.kind === "maker").map(({ id, owner, title, thumbnail, updated_at }) => ({ id, owner, title, thumbnail, updated_at }))); },
  // Sharing Maker games (update 28)
  async shareGame(id, remix) {
    needAuth(); const d = S.drawings[id];
    if (!d || d.owner !== ME.id || d.kind !== "maker") throw new Error("Only the person who made a game can share it.");
    S.shared = S.shared || {};
    const was = S.shared[id];
    S.shared[id] = { game: id, owner: ME.id, title: d.title.replace(/poopyhead/gi, "*********"), state: JSON.parse(JSON.stringify(d.state).replace(/poopyhead/gi, "*********")), pictures: clone(d.pictures || {}), thumbnail: d.thumbnail || null, allow_remix: Boolean(remix), remixed_from: d.remixed_from || null, remixed_from_owner: d.remixed_from_owner || null, remixed_from_title: d.remixed_from_title || null, shared_at: was ? was.shared_at : new Date().toISOString(), updated_at: new Date().toISOString() };
  },
  async unshareGame(id) { needAuth(); S.shared = S.shared || {}; if (S.shared[id] && S.shared[id].owner === ME.id) { delete S.shared[id]; S.gameHearts = (S.gameHearts || []).filter((h) => h.game !== id); S.gameComments = (S.gameComments || []).filter((c) => c.game !== id); } },
  async friendGames() {
    needAuth(); S.shared = S.shared || {}; const hearts = S.gameHearts || [], comments = S.gameComments || [], plays = S.gamePlays || [];
    return clone(Object.values(S.shared).filter((g) => g.owner === ME.id || friendsWith(ME.id, g.owner)).sort((a, b) => (a.updated_at < b.updated_at ? 1 : -1)).map((g) => ({ game: g.game, owner: g.owner, title: g.title, thumbnail: g.thumbnail, allow_remix: g.allow_remix, remixed_from_owner: g.remixed_from_owner, remixed_from_title: g.remixed_from_title, updated_at: g.updated_at, hearts: hearts.filter((h) => h.game === g.game).length, my_heart: hearts.some((h) => h.game === g.game && h.user === ME.id), comments: comments.filter((c) => c.game === g.game).length, played_at: (plays.find((p) => p.game === g.game && p.user === ME.id) || {}).at || null })));
  },
  async sharedGame(id) { needAuth(); const g = (S.shared || {})[id]; return g && (g.owner === ME.id || friendsWith(ME.id, g.owner)) ? clone(g) : null; },
  async heartGame(id, on) { needAuth(); S.gameHearts = (S.gameHearts || []).filter((h) => !(h.game === id && h.user === ME.id)); if (on) S.gameHearts.push({ game: id, user: ME.id }); },
  async gameComments(id) { needAuth(); return clone((S.gameComments || []).filter((c) => c.game === id).map(({ id, author, body, created_at }) => ({ id, author, body, created_at }))); },
  async addGameComment(id, body) { needAuth(); S.gameComments = S.gameComments || []; S.gameComments.push({ id: ++S.n, game: id, author: ME.id, body: body.replace(/poopyhead/gi, "*********"), created_at: new Date().toISOString() }); },
  async deleteGameComment(cid) { needAuth(); S.gameComments = (S.gameComments || []).filter((c) => !(c.id === cid && (c.author === ME.id || (S.shared[c.game] || {}).owner === ME.id))); },
  async playedGame(id) { needAuth(); S.gamePlays = (S.gamePlays || []).filter((p) => !(p.game === id && p.user === ME.id)); S.gamePlays.push({ game: id, user: ME.id, at: new Date().toISOString() }); },
  async remixGame(id) {
    needAuth(); const g = (S.shared || {})[id];
    if (!g || !(g.owner === ME.id || friendsWith(ME.id, g.owner))) throw new Error("That game isn't shared with you.");
    if (!g.allow_remix && g.owner !== ME.id) throw new Error("Its maker hasn't said it can be remixed.");
    if (Object.values(S.drawings).filter((d) => d.owner === ME.id && d.kind === "maker").length >= 20) throw new Error("You can have up to 20 games. Delete one to make a new one.");
    const nid = uid();
    S.drawings[nid] = { id: nid, owner: ME.id, title: ("Remix of " + g.title).slice(0, 60), state: clone(g.state), pictures: clone(g.pictures), thumbnail: g.thumbnail, kind: "maker", remixed_from: g.game, remixed_from_owner: g.owner, remixed_from_title: g.title, updated_at: new Date().toISOString() };
    return nid;
  },
  async saveGame(id, changes, since) {
    needAuth(); const d = S.drawings[id];
    if (!d || !canEdit(id, ME.id) || (since && d.updated_at !== since)) return { ok: false };
    S.saves.push("game:" + Object.keys(changes).sort().join(","));
    Object.assign(d, clone(changes));
    // (a new time each save, always later than the last)
    d.updated_at = new Date(Math.max(Date.now(), Date.parse(d.updated_at || 0) + 1)).toISOString();
    return { ok: true, updated_at: d.updated_at };
  },
  async addCreation(r) { needAuth(); if (Object.values(S.drawings).filter((d) => d.owner === ME.id && d.kind === "maker").length >= 20) throw new Error("You can have up to 20 games. Delete one to make a new one."); if (S.drawings[r.id]) throw new Error("duplicate key"); S.drawings[r.id] = Object.assign(clone(r), { kind: "maker", owner: ME.id, updated_at: new Date().toISOString() }); },
  async listDrawings() { needAuth(); return clone(Object.values(S.drawings).filter((d) => canEdit(d.id, ME.id) && d.kind !== "maker").map(({ id, owner, title, thumbnail, updated_at }) => ({ id, owner, title, thumbnail, updated_at }))); },
  async getDrawing(id) { needAuth(); return canEdit(id, ME.id) ? clone(S.drawings[id]) : null; },
  async addDrawing(r) { if (Object.values(S.drawings).filter((d) => d.owner === ME.id).length >= 20) throw new Error("You can have up to 20 drawings. Delete one to make a new one."); S.saves.push("add"); if (S.drawings[r.id]) throw new Error("duplicate key"); S.drawings[r.id] = Object.assign(clone(r), { owner: ME.id, updated_at: new Date().toISOString() }); },
  async updateDrawing(id, ch) { S.saves.push("update:" + Object.keys(ch).sort().join(",")); if (!canEdit(id, ME.id)) return false; Object.assign(S.drawings[id], clone(ch), { updated_at: new Date().toISOString() }); return true; },
  async renameDrawing(id, title) { if (canEdit(id, ME.id)) S.drawings[id].title = title; },
  async deleteDrawing(id) { if (S.drawings[id] && S.drawings[id].owner === ME.id) { delete S.drawings[id]; S.members = S.members.filter((m) => m.drawing_id !== id); } },
  async shareDrawing(d, ids) {
    if (S.drawings[d].owner !== ME.id) throw new Error("Only the owner can share this drawing.");
    for (const f of ids) { if (!friendsWith(ME.id, f)) throw new Error("You can only share with your friends."); if (!S.members.some((m) => m.drawing_id === d && m.user_id === f)) S.members.push({ drawing_id: d, user_id: f, invited_by: ME.id, status: "pending", created_at: new Date().toISOString() }); }
    tell(ids, "share");
  },
  async drawingMembers(d) { return clone(S.members.filter((m) => m.drawing_id === d).map(({ user_id, status }) => ({ user_id, status }))); },
  async removeDrawingMember(d, u) { S.members = S.members.filter((m) => !(m.drawing_id === d && m.user_id === u)); },
  async recentNotices() { needAuth(); const since = Date.now() - 3 * 864e5; return clone(S.messages.filter((m) => isMember(m.chat_id, ME.id) && Date.parse(m.created_at) > since && /^(🎮|📞|🎥) /u.test(m.body || "")).sort((a, b) => b.id - a.id).slice(0, 80).map(({ id, chat_id, sender, body, created_at }) => ({ id, chat_id, sender, body, created_at }))); },
  async myInbox() { return clone(S.members.filter((m) => m.user_id === ME.id && m.status === "pending").map((m) => { const d = S.drawings[m.drawing_id]; const p = user(m.invited_by); return { drawing_id: d.id, title: d.title, thumbnail: d.thumbnail, from_id: p.id, from_name: p.display_name, from_username: p.username, sent_at: m.created_at, kind: d.kind || "drawing" }; })); },
  async answerShare(d, yes) { const m = S.members.find((m) => m.drawing_id === d && m.user_id === ME.id); if (!m) return; if (yes) m.status = "accepted"; else S.members.splice(S.members.indexOf(m), 1); },

  async myFriends() {
    needAuth();
    return clone(S.friendships.filter((f) => [f.requester, f.addressee].includes(ME.id)).map((f) => {
      const o = user(f.requester === ME.id ? f.addressee : f.requester);
      return { id: o.id, username: o.username, display_name: o.display_name, state: f.status === "accepted" ? "friends" : f.addressee === ME.id ? "incoming" : "outgoing", online: f.status === "accepted" ? !!(S.online || {})[o.id] : null };
    }));
  },
  async sendFriendRequest(name) {
    const them = S.users.find((u) => u.username === name.toLowerCase());
    if (!them) return "not-found";
    if (them === ME) return "yourself";
    if (S.blocks.some((b) => b.blocker === ME.id && b.blocked === them.id)) return "blocked";
    if (S.blocks.some((b) => b.blocker === them.id && b.blocked === ME.id)) return "not-found";
    if ((them.who_adds === "nobody" || them.who_adds === "friends-of-friends") && !(await Server.profileCard(them.id)).can_add) return "not-allowed";
    S.friendships.push({ requester: ME.id, addressee: them.id, status: "pending" });
    tell([them.id], "friendship");
    return "sent";
  },
  async acceptFriend(id) { S.friendships.find((f) => f.requester === id && f.addressee === ME.id).status = "accepted"; tell([id], "friendship"); },
  async removeFriend(id) { S.friendships = S.friendships.filter((f) => !([f.requester, f.addressee].includes(id) && [f.requester, f.addressee].includes(ME.id))); },
  // ----- Update 14: reports and the weekly challenge (like the database rules) -----
  async report(person, message, why, more) {
    S.reports = S.reports || [];
    if (!person || person === ME.id) throw new Error("Pick someone to report.");
    if (!["bullying", "inappropriate", "spam", "pretending", "other"].includes(why)) throw new Error("Pick a reason.");
    if (S.reports.filter((r) => r.reporter === ME.id).length >= 10) throw new Error("You've sent a lot of reports today. Thank you! Try again tomorrow.");
    let copy = null;
    if (message !== null) {
      const m = S.messages.find((x) => x.id === message);
      if (!m || !isMember(m.chat_id, ME.id) || m.sender !== person) throw new Error("You can only report messages in your own chats.");
      if (S.reports.some((r) => r.reporter === ME.id && r.message_id === message)) throw new Error("You've already reported that message. Thank you!");
      copy = m.body;
    }
    S.reports.push({ reporter: ME.id, reported_user: person, message_id: message, message_text: copy, reason: why, details: more });
  },
  async challengeBoard(week) {
    S.entries = S.entries || []; S.votes = S.votes || [];
    const w = week || S.thisWeek;
    return clone(S.entries.filter((e) => e.week === w && (e.author === ME.id || friendsWith(ME.id, e.author))).map((e) => ({
      id: e.id, week: e.week, author: e.author, title: e.title, picture: e.picture,
      votes: S.votes.filter((v) => v.entry_id === e.id).length,
      my_vote: S.votes.some((v) => v.entry_id === e.id && v.voter === ME.id), mine: e.author === ME.id,
    })));
  },
  async enterChallenge(title, picture) {
    S.entries = S.entries || [];
    if (!/^data:image\/(webp|jpeg|png);base64,/.test(picture) || picture.length > 80000) throw new Error("Sorry, that picture can't be posted.");
    const old = S.entries.find((e) => e.week === S.thisWeek && e.author === ME.id);
    if (old) Object.assign(old, { title, picture });
    else S.entries.push({ id: ++S.n, week: S.thisWeek, author: ME.id, title, picture });
  },
  async voteFor(entry) {
    S.votes = S.votes || [];
    S.votes = S.votes.filter((v) => !(v.week === S.thisWeek && v.voter === ME.id));
    if (entry === null) return;
    const e = S.entries.find((x) => x.id === entry);
    if (!e || e.week !== S.thisWeek) throw new Error("You can only vote for this week's drawings.");
    if (e.author === ME.id) throw new Error("You can't vote for your own drawing!");
    if (!friendsWith(ME.id, e.author)) throw new Error("You can only vote for your friends' drawings.");
    S.votes.push({ week: S.thisWeek, voter: ME.id, entry_id: entry });
  },
  async takeOutEntry() {
    const e = (S.entries || []).find((x) => x.week === S.thisWeek && x.author === ME.id);
    if (!e) return;
    S.entries = S.entries.filter((x) => x !== e);
    S.votes = (S.votes || []).filter((v) => v.entry_id !== e.id);
  },
  async blockUser(id) { S.blocks.push({ blocker: ME.id, blocked: id }); await Server.removeFriend(id); },
  async unblockUser(id) { S.blocks = S.blocks.filter((b) => !(b.blocker === ME.id && b.blocked === id)); },
  async myBlocked() { return clone(S.blocks.filter((b) => b.blocker === ME.id).map((b) => { const u = user(b.blocked); return { id: u.id, username: u.username, display_name: u.display_name }; })); },
  async myNicknames() { const n = {}; for (const x of S.nick.filter((x) => x.owner === ME.id)) n[x.target] = x.nickname; return n; },
  async setNickname(id, name) { S.nick = S.nick.filter((x) => !(x.owner === ME.id && x.target === id)); if (name !== null) S.nick.push({ owner: ME.id, target: id, nickname: name }); },

  async myChats() {
    needAuth();
    return clone(S.cm.filter((m) => m.user === ME.id).map((me) => {
      const c = S.chats.find((c) => c.id === me.chat);
      const msgs = S.messages.filter((m) => m.chat_id === c.id);
      const last = msgs[msgs.length - 1];
      return { id: c.id, is_group: c.is_group, name: c.name, created_by: c.created_by, description: c.description || null,
        members: S.cm.filter((m) => m.chat === c.id).map((m) => { const u = user(m.user); return { id: u.id, username: u.username, display_name: u.display_name, last_read_at: m.read, last_delivered_at: m.delivered || new Date(0).toISOString(), online: u.id === ME.id ? true : friendsWith(ME.id, u.id) ? !!(S.online || {})[u.id] : null }; }),
        last_body: last ? last.body : null, last_kind: last ? last.file_kind : null, last_sender: last ? last.sender : null, last_at: last ? last.created_at : null, last_read_at: me.read, last_delivered_at: me.delivered || new Date(0).toISOString(), unread_count: msgs.filter((m) => m.sender !== ME.id && m.created_at > me.read).length, muted: !!me.muted };
    }));
  },
  async startDirectChat(friend) {
    if (!friendsWith(ME.id, friend)) throw new Error("You can only chat with friends.");
    const found = S.chats.find((c) => !c.is_group && isMember(c.id, ME.id) && isMember(c.id, friend));
    if (found) return found.id;
    const c = { id: uid(), is_group: false, name: null, created_by: ME.id };
    S.chats.push(c);
    const now = new Date(0).toISOString();
    S.cm.push({ chat: c.id, user: ME.id, read: now }, { chat: c.id, user: friend, read: now });
    tell([friend], "chatMember");
    return c.id;
  },
  async createGroup(name, ids) {
    const c = { id: uid(), is_group: true, name, created_by: ME.id };
    S.chats.push(c);
    for (const u of [ME.id, ...ids]) S.cm.push({ chat: c.id, user: u, read: new Date(0).toISOString() });
    tell(ids, "chatMember");
    return c.id;
  },
  async addToGroup(chat, friend) { S.cm.push({ chat, user: friend, read: new Date(0).toISOString() }); tell([friend], "chatMember"); },
  async leaveGroup(chat) {
    S.cm = S.cm.filter((m) => !(m.chat === chat && m.user === ME.id));
    if (!S.cm.some((m) => m.chat === chat)) await deleteChatRows(chat);
  },
  async deleteChat(chat) {
    const c = S.chats.find((c) => c.id === chat);
    if (c.is_group && c.created_by !== ME.id) throw new Error("Only the person who made the group can delete it.");
    const who = chatUsers(chat);
    await deleteChatRows(chat);
    tell(who, "unsent", { id: -1 });
  },
  async messages(chat) { if (!isMember(chat, ME.id)) return []; return clone(S.messages.filter((m) => m.chat_id === chat)); },
  async sendMessage(chat, body, file, replyTo, forwarded) {
    const c = S.chats.find((c) => c.id === chat);
    const ok = isMember(chat, ME.id) && (c.is_group || chatUsers(chat).some((u) => u !== ME.id && friendsWith(ME.id, u)));
    if (!ok) throw new Error('new row violates row-level security policy for table "messages"');
    const m = { id: ++S.n, chat_id: chat, sender: ME.id, body, file_path: file ? file.path : null, file_kind: file ? file.kind : null, created_at: new Date().toISOString(), reply_to: replyTo || null, forwarded: Boolean(forwarded) };
    if (replyTo && !S.messages.some((x) => x.id === replyTo && x.chat_id === chat)) throw new Error("You can only reply to a message in the same chat.");
    S.messages.push(m);
    tell(chatUsers(chat).filter((u) => u !== ME.id), "message", m);
    return clone(m);
  },
  // Update 25: stories, send later, your status
  async friendStories() {
    needAuth(); const sees = (s) => s.author === ME.id || friendsWith(ME.id, s.author);
    return clone((S.stories || []).filter((s) => sees(s) && Date.now() - Date.parse(s.created_at) < 864e5).map((s) => ({ id: s.id, author: s.author, picture: s.picture, created_at: s.created_at, seen: (S.storyViews || []).some((v) => v.story === s.id && v.viewer === ME.id) })));
  },
  async postStory(picture) { needAuth(); (S.stories = S.stories || []).push({ id: ++S.n, author: ME.id, picture, created_at: new Date().toISOString() }); },
  async deleteStory(id) { S.stories = (S.stories || []).filter((s) => !(s.id === id && s.author === ME.id)); },
  async storySeen(id) { needAuth(); const s = (S.stories || []).find((x) => x.id === id); if (s && (s.author === ME.id || friendsWith(ME.id, s.author)) && !(S.storyViews || []).some((v) => v.story === id && v.viewer === ME.id)) (S.storyViews = S.storyViews || []).push({ story: id, viewer: ME.id, seen_at: new Date().toISOString() }); },
  async storyViewers(id) { const s = (S.stories || []).find((x) => x.id === id); return s && s.author === ME.id ? clone((S.storyViews || []).filter((v) => v.story === id)) : []; },
  async laterMessages(chat) { needAuth(); return clone((S.later || []).filter((l) => l.chat_id === chat && l.sender === ME.id)); },
  async sendLater(chat, body, when) { needAuth(); if (!isMember(chat, ME.id)) throw new Error("new row violates row-level security policy"); (S.later = S.later || []).push({ id: ++S.n, sender: ME.id, chat_id: chat, body, send_at: when.toISOString() }); },
  async cancelLater(id) { S.later = (S.later || []).filter((l) => !(l.id === id && l.sender === ME.id)); },
  async setPresence(p) { needAuth(); if (!["online", "busy", "dnd"].includes(p)) throw new Error("new row violates check constraint"); ME.presence = p; },
  async myPresence() { needAuth(); return ME.presence || "online"; },
  async friendPresence() { needAuth(); return clone(S.users.filter((u) => u.id !== ME.id && friendsWith(ME.id, u.id) && u.presence && u.presence !== "online").map((u) => ({ id: u.id, presence: u.presence }))); },
  // Update 23: banners, levels, close friends, stickers, Family view
  async setBanner(picture) { needAuth(); ME.banner = picture; },
  async friendBanners() { needAuth(); return clone(S.users.filter((u) => u.banner && u.id !== ME.id && friendsWith(ME.id, u.id)).map((u) => ({ id: u.id, banner: u.banner }))); },
  async updateMyLevel() { needAuth(); const pts = (S.points || {})[ME.id] || 0; const lvl = Math.floor(Math.sqrt(pts / 40)) + 1; ME.level = Math.max(ME.level || 1, lvl); return { points: pts, level: ME.level }; },
  async closeFriends() { needAuth(); return (S.close || []).filter((c) => c.owner === ME.id).map((c) => c.friend); },
  async setCloseFriend(id, close) {
    needAuth(); S.close = (S.close || []).filter((c) => !(c.owner === ME.id && c.friend === id));
    if (close) { if (!friendsWith(ME.id, id)) throw new Error("new row violates row-level security policy"); S.close.push({ owner: ME.id, friend: id }); }
  },
  async myStickers() { needAuth(); return clone((S.stickers || []).filter((s) => s.owner === ME.id).slice().reverse()); },
  async addSticker(picture) { needAuth(); if (!/^data:image\/(webp|png);base64,/.test(picture) || picture.length > 60000) throw new Error("new row violates check constraint"); (S.stickers = S.stickers || []).push({ id: ++S.n, owner: ME.id, picture }); },
  async removeSticker(id) { S.stickers = (S.stickers || []).filter((s) => !(s.id === id && s.owner === ME.id)); },
  async makeFamilyCode() { needAuth(); const code = "ABC" + (100 + (S.n++ % 800)); S.familyCodes = (S.familyCodes || []).filter((c) => c.child !== ME.id); S.familyCodes.push({ child: ME.id, code }); return code; },
  async linkChild(code) {
    needAuth(); const c = (S.familyCodes || []).find((x) => x.code === String(code).toUpperCase().trim());
    if (!c) throw new Error("That code isn't right, or it's too old. Ask for a new one.");
    if (c.child === ME.id) throw new Error("That's your own code: the grown-up types it on their account.");
    (S.family = S.family || []).push({ parent: ME.id, child: c.child, created_at: new Date().toISOString() });
    S.familyCodes = S.familyCodes.filter((x) => x !== c);
    return c.child;
  },
  async myFamily() { needAuth(); return clone((S.family || []).filter((f) => f.parent === ME.id || f.child === ME.id)); },
  async familyChild(id) {
    needAuth(); if (!(S.family || []).some((f) => f.parent === ME.id && f.child === id)) throw new Error("You can only see your own family.");
    const friendIds = S.friendships.filter((f) => f.status === "accepted" && [f.requester, f.addressee].includes(id)).map((f) => (f.requester === id ? f.addressee : f.requester));
    return clone({ usage: (S.usage || []).filter((u) => u.user === id), friends: S.users.filter((u) => friendIds.includes(u.id)).map(({ id, username, display_name }) => ({ id, username, display_name })), rules: (S.rules || {})[id] || null });
  },
  async setFamilyRules(id, r) { needAuth(); if (!(S.family || []).some((f) => f.parent === ME.id && f.child === id)) throw new Error("You can only change your own family's rules."); S.rules = S.rules || {}; S.rules[id] = { break_after: r.breakAfter, quiet: r.quiet, quiet_from: r.quietFrom, quiet_to: r.quietTo }; },
  async myFamilyRules() { needAuth(); return clone((S.rules || {})[ME.id] || null); },
  async unlinkChild(id) { needAuth(); if (!(S.family || []).some((f) => f.parent === ME.id && f.child === id)) throw new Error("Only the grown-up can unlink."); S.family = S.family.filter((f) => !(f.parent === ME.id && f.child === id)); if (!S.family.some((f) => f.child === id) && S.rules) delete S.rules[id]; },
  async addUsage(day, minutes) { needAuth(); S.usage = S.usage || []; const u = S.usage.find((x) => x.user === ME.id && x.day === day); if (u) u.minutes += minutes; else S.usage.push({ user: ME.id, day, minutes }); },
  // Update 21: friend suggestions, comics, drawing requests
  async friendSuggestions() {
    const mine = S.users.filter((u) => u.id !== ME.id && friendsWith(ME.id, u.id)).map((u) => u.id);
    const counts = {};
    for (const f of mine) for (const u of S.users) if (u.id !== ME.id && u.id !== f && friendsWith(f, u.id) && !mine.includes(u.id)) counts[u.id] = (counts[u.id] || 0) + 1;
    return clone(Object.entries(counts).filter(([id]) => !S.friendships.some((f) => (f.requester === ME.id && f.addressee === id) || (f.requester === id && f.addressee === ME.id))).map(([id, n]) => { const u = S.users.find((x) => x.id === id); return { id, username: u.username, display_name: u.display_name, avatar: null, mutual: n }; }));
  },
  async myComics() {
    return clone((S.comics || []).filter((c) => c.panels.some((p) => p.artist === ME.id)).map((c) => {
      const next = c.panels.find((p) => !p.picture);
      return { id: c.id, creator: c.creator, title: c.title, created_at: c.created_at, panels: c.panels.length, drawn: c.panels.filter((p) => p.picture).length, people: [...new Set(c.panels.map((p) => p.artist))], turn: next ? next.n : null, turn_artist: next ? next.artist : null };
    }).reverse());
  },
  async comicStrip(id) { const c = (S.comics || []).find((c) => c.id === id); return c && c.panels.some((p) => p.artist === ME.id) ? clone(c.panels) : []; },
  async startComic(title, panels, people) {
    if (!title.trim()) throw new Error("A title is 1 to 60 characters.");
    if (panels < 3 || panels > 6) throw new Error("A comic has 3 to 6 panels.");
    const artists = [ME.id, ...people.filter((p) => p !== ME.id && friendsWith(ME.id, p)).slice(0, 5)];
    if (artists.length < 2) throw new Error("Pick at least one friend.");
    const c = { id: ++S.n, creator: ME.id, title: title.trim(), created_at: new Date().toISOString(), panels: [] };
    for (let n = 0; n < panels; n++) c.panels.push({ n, artist: artists[n % artists.length], picture: null, drawn_at: null });
    (S.comics = S.comics || []).push(c);
    return c.id;
  },
  async drawComicPanel(id, n, picture) {
    const c = (S.comics || []).find((c) => c.id === id);
    const next = c && c.panels.find((p) => !p.picture);
    if (!next) throw new Error("That comic is finished.");
    if (next.n !== n || next.artist !== ME.id) throw new Error("It's not your turn in that comic.");
    if (!/^data:image\/(webp|jpeg|png);base64,/.test(picture) || picture.length > 80000) throw new Error("Sorry, that picture can't be posted.");
    next.picture = picture; next.drawn_at = new Date().toISOString();
  },
  async deleteComic(id) { const c = (S.comics || []).find((c) => c.id === id); if (!c || c.creator !== ME.id) throw new Error("Only the person who started it can delete it."); S.comics = S.comics.filter((x) => x !== c); },
  async myRequests() { return clone((S.requests || []).filter((r) => r.asker === ME.id || r.artist === ME.id).slice().reverse()); },
  async askForDrawing(friend, what) {
    if (!friendsWith(ME.id, friend)) throw new Error("You can only ask your friends.");
    if (!what.trim()) throw new Error("Say what to draw (up to 80 characters).");
    const r = { id: ++S.n, asker: ME.id, artist: friend, prompt: what.trim(), picture: null, created_at: new Date().toISOString(), drawn_at: null };
    (S.requests = S.requests || []).push(r);
    return r.id;
  },
  async answerRequest(id, picture) {
    const r = (S.requests || []).find((r) => r.id === id && r.artist === ME.id && !r.picture);
    if (!r) throw new Error("That request isn't waiting for you.");
    r.picture = picture; r.drawn_at = new Date().toISOString();
  },
  async removeRequest(id) { S.requests = (S.requests || []).filter((r) => !(r.id === id && (r.asker === ME.id || r.artist === ME.id))); },
  // Contests with friends, and your month (update 20)
  async myContests() {
    const now = Date.now();
    return clone((S.contests || []).filter((c) => c.people.includes(ME.id) && Date.parse(c.ends_at) > now - 7 * 864e5).map((c) => {
      const entries = (S.contestEntries || []).filter((e) => e.contest === c.id);
      const votes = (e) => (S.contestVotes || []).filter((v) => v.entry === e.id).length;
      const top = Math.max(0, ...entries.map(votes));
      const ended = Date.parse(c.ends_at) <= now;
      return { ...c, entries: entries.length, entered: entries.some((e) => e.author === ME.id), winners: ended && top > 0 ? entries.filter((e) => votes(e) === top).map((e) => e.author) : [] };
    }).reverse());
  },
  async contestBoard(id) {
    const c = (S.contests || []).find((c) => c.id === id);
    if (!c || !c.people.includes(ME.id)) return [];
    return clone((S.contestEntries || []).filter((e) => e.contest === id).map((e) => ({ ...e, votes: (S.contestVotes || []).filter((v) => v.entry === e.id).length, my_vote: (S.contestVotes || []).some((v) => v.entry === e.id && v.voter === ME.id), mine: e.author === ME.id })));
  },
  async startContest(theme, days, people) {
    if (!theme.trim()) throw new Error("A theme is 1 to 60 characters.");
    const friendsIn = people.filter((p) => p !== ME.id && friendsWith(ME.id, p)).slice(0, 10);
    if (!friendsIn.length) throw new Error("Pick at least one friend.");
    const c = { id: ++S.n, creator: ME.id, prompt: theme.trim(), ends_at: new Date(Date.now() + days * 864e5).toISOString(), created_at: new Date().toISOString(), people: [ME.id, ...friendsIn], days };
    (S.contests = S.contests || []).push(c);
    return c.id;
  },
  async enterContest(id, title, picture) {
    const c = (S.contests || []).find((c) => c.id === id);
    if (!c || !c.people.includes(ME.id)) throw new Error("You're not in that contest.");
    if (Date.parse(c.ends_at) <= Date.now()) throw new Error("That contest has ended.");
    if (!/^data:image\/(webp|jpeg|png);base64,/.test(picture) || picture.length > 80000) throw new Error("Sorry, that picture can't be posted.");
    S.contestEntries = (S.contestEntries || []).filter((e) => !(e.contest === id && e.author === ME.id));
    S.contestEntries.push({ id: ++S.n, contest: id, author: ME.id, title, picture });
  },
  async voteContest(id, entry) {
    const c = (S.contests || []).find((c) => c.id === id);
    if (!c || !c.people.includes(ME.id)) throw new Error("You're not in that contest.");
    if (Date.parse(c.ends_at) <= Date.now()) throw new Error("That contest has ended.");
    S.contestVotes = (S.contestVotes || []).filter((v) => !(v.contest === id && v.voter === ME.id));
    if (entry === null) return;
    const e = (S.contestEntries || []).find((e) => e.id === entry && e.contest === id);
    if (!e) throw new Error("Pick one of the drawings.");
    if (e.author === ME.id) throw new Error("You can't vote for your own drawing!");
    S.contestVotes.push({ contest: id, voter: ME.id, entry });
  },
  async deleteContest(id) {
    const c = (S.contests || []).find((c) => c.id === id);
    if (!c || c.creator !== ME.id) throw new Error("Only the person who started it can delete it.");
    S.contests = S.contests.filter((x) => x !== c);
    S.contestEntries = (S.contestEntries || []).filter((e) => e.contest !== id);
    S.contestVotes = (S.contestVotes || []).filter((v) => v.contest !== id);
  },
  async myMonth(from, to) { S.monthAsked = { from, to, who: ME.id }; return clone(S.month || { drawings: 0, games: 0, wins: 0, posts: 0, hearts: 0 }); },
  // Pinned messages and polls (update 20)
  async pinnedMessage(chat) { if (!isMember(chat, ME.id)) return null; const c = S.chats.find((c) => c.id === chat); return c && c.pinned_message ? c.pinned_message : null; },
  async pinMessage(chat, id) { if (!isMember(chat, ME.id)) throw new Error("You can't pin messages in this chat."); if (id !== null && !S.messages.some((m) => m.id === id && m.chat_id === chat)) throw new Error("That message isn't in this chat."); S.chats.find((c) => c.id === chat).pinned_message = id; },
  async newPoll(chat, question, choices) {
    choices = choices.map((c) => c.trim()).filter(Boolean);
    if (choices.length < 2 || choices.length > 4) throw new Error("A poll has 2 to 4 choices.");
    const m = await this.sendMessage(chat, "📊 Poll: " + question.trim(), null, null);
    (S.polls = S.polls || []).push({ message_id: m.id, chat_id: chat, question: question.trim(), choices });
    return m;
  },
  async listPolls(ids) { return clone((S.polls || []).filter((p) => ids.includes(p.message_id) && isMember(p.chat_id, ME.id) && S.messages.some((m) => m.id === p.message_id)).map((p) => ({ message_id: p.message_id, question: p.question, choices: p.choices, votes: (S.pollVotes || []).filter((v) => v.message_id === p.message_id) }))); },
  async votePoll(id, choice) {
    const p = (S.polls || []).find((p) => p.message_id === id);
    if (!p || !isMember(p.chat_id, ME.id)) throw new Error("That poll isn't in your chats.");
    S.pollVotes = (S.pollVotes || []).filter((v) => !(v.message_id === id && v.user_id === ME.id));
    if (choice !== null) { if (choice < 0 || choice >= p.choices.length) throw new Error("Pick one of the choices."); S.pollVotes.push({ message_id: id, user_id: ME.id, choice }); }
  },
  async searchMessages(words) { const w = words.toLowerCase(); return clone(S.messages.filter((m) => isMember(m.chat_id, ME.id) && m.body && m.body.toLowerCase().includes(w)).slice().reverse().slice(0, 30)); },
  // Notifications (update 9)
  async savePushDevice(d) { needAuth(); S.push = (S.push || []).filter((x) => x.endpoint !== d.endpoint); S.push.push({ endpoint: d.endpoint, user: ME.id, key: d.keys.p256dh, secret: d.keys.auth }); },
  async removePushDevice(endpoint) { needAuth(); S.push = (S.push || []).filter((x) => !(x.endpoint === endpoint && x.user === ME.id)); },
  // Reactions (update 8)
  async listReactions(ids) { S.reactions = S.reactions || []; return clone(S.reactions.filter((r) => ids.includes(r.message_id) && S.messages.some((m) => m.id === r.message_id && isMember(m.chat_id, ME.id)))); },
  async addReaction(id, emoji) { S.reactions = S.reactions || []; const m = S.messages.find((m) => m.id === id); if (!m || !isMember(m.chat_id, ME.id)) throw new Error("row-level security"); if (S.reactions.some((r) => r.message_id === id && r.user_id === ME.id && r.emoji === emoji)) throw new Error("duplicate key"); S.reactions.push({ message_id: id, user_id: ME.id, emoji }); },
  async removeReaction(id, emoji) { S.reactions = (S.reactions || []).filter((r) => !(r.message_id === id && r.user_id === ME.id && r.emoji === emoji)); },
  async unsendMessage(id) {
    const m = S.messages.find((m) => m.id === id && m.sender === ME.id);
    if (!m) return;
    S.messages.splice(S.messages.indexOf(m), 1);
    S.reactions = (S.reactions || []).filter((r) => r.message_id !== id);
    for (const x of S.messages) if (x.reply_to === id) x.reply_to = null;
    for (const c of S.chats) if (c.pinned_message === id) c.pinned_message = null; // (update 20)
    S.polls = (S.polls || []).filter((p) => p.message_id !== id);
    tell(chatUsers(m.chat_id), "unsent", { id });
  },
  async markRead(chat) { const m = S.cm.find((m) => m.chat === chat && m.user === ME.id); if (m) { m.read = m.delivered = new Date().toISOString(); tell(chatUsers(chat).filter((u) => u !== ME.id), "chatMember"); } },
  async markDelivered(chat) { const m = S.cm.find((m) => m.chat === chat && m.user === ME.id); if (m) { m.delivered = new Date().toISOString(); tell(chatUsers(chat).filter((u) => u !== ME.id), "chatMember"); } },
  async setMuted(chat, mute) { const m = S.cm.find((m) => m.chat === chat && m.user === ME.id); if (m) m.muted = mute; },
  async editMessage(id, body) { const m = S.messages.find((m) => m.id === id); if (!m || m.sender !== ME.id) throw new Error("You can only edit your own messages."); m.body = body; m.edited_at = new Date().toISOString(); tell(chatUsers(m.chat_id).filter((u) => u !== ME.id), "edited", m); },
  joinChat(chatId, handlers) {
    S.chatChannels = S.chatChannels || {};
    const c = { userId: ME.id, handlers };
    (S.chatChannels[chatId] = S.chatChannels[chatId] || []).push(c);
    return { send(p) { for (const o of S.chatChannels[chatId]) if (o !== c) later(() => o.handlers.typing(clone(p))); },
      sendReactionsChanged() { for (const o of S.chatChannels[chatId]) if (o !== c && o.handlers.reactions) later(() => o.handlers.reactions()); },
      sendChanged(what) { for (const o of S.chatChannels[chatId]) if (o !== c && o.handlers.changed) later(() => o.handlers.changed({ what })); },
      stop() { S.chatChannels[chatId] = S.chatChannels[chatId].filter((o) => o !== c); } };
  },
  async uploadChatFile(chat, file, ending) {
    const path = chat + "/" + uid() + "." + ending;
    const url = await new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(file); });
    S.files[path] = { url, owner: ME.id, type: file.type };
    return path;
  },
  async downloadChatFile(path) { if (!S.files[path]) throw new Error("Object not found"); return await (await fetch(S.files[path].url)).blob(); },
  async fileReceived(id) {
    const m = S.messages.find((m) => m.id === id);
    if (!m || m.sender === ME.id || !isMember(m.chat_id, ME.id)) return false;
    S.receipts = S.receipts || [];
    if (!S.receipts.includes(id + ":" + ME.id)) S.receipts.push(id + ":" + ME.id);
    return chatUsers(m.chat_id).filter((u) => u !== m.sender).every((u) => S.receipts.includes(id + ":" + u));
  },
  async chatFileAddress(path) { if (!S.files[path]) throw new Error("Object not found"); return S.files[path].url; },
  async removeChatFiles(paths) { for (const p of paths) delete S.files[p]; },
  async chatFiles(chat) { return Object.keys(S.files).filter((p) => p.startsWith(chat + "/")); },
  async setChatDescription(chatId, words) {
    needAuth(); const c = S.chats.find((c) => c.id === chatId);
    if (!c || !c.is_group || !isMember(chatId, ME.id)) throw new Error("Only people in a group can change its description.");
    c.description = words.trim().slice(0, 300) || null; tell(chatUsers(chatId), "chatMember");
  },
  async sendCallSignal(chatId, receiver, callId, kind, data) {
    needAuth(); const c = S.chats.find((c) => c.id === chatId);
    if (!c || c.is_group || !isMember(chatId, ME.id) || !isMember(chatId, receiver) || !friendsWith(ME.id, receiver)) throw new Error("new row violates row-level security policy");
    const row = { id: ++S.n, chat_id: chatId, sender: ME.id, receiver, call_id: callId, kind, data: data || null, created_at: new Date().toISOString() };
    (S.calls = S.calls || []).push(row);
    for (const l of S.callListeners || []) if (l.userId === receiver) later(() => l.fn(clone(row)));
  },
  joinGame(chatId, me, handlers) {
    if (!isMember(chatId, ME.id)) { later(() => handlers.status("CHANNEL_ERROR")); return { send() {}, stop() {} }; }
    S.gameRooms = S.gameRooms || {};
    const room = (S.gameRooms[chatId] = S.gameRooms[chatId] || []);
    const c = { userId: me.id, name: me.name, at: me.at || Date.now(), kind: me.kind || "", handlers };
    room.push(c);
    const who = () => { for (const o of room) later(() => o.handlers.people(room.map((x) => ({ id: x.userId, name: x.name, at: x.at, kind: x.kind })))); };
    later(() => handlers.status("SUBSCRIBED")); who();
    return {
      send(p) { S.gameSent = (S.gameSent || 0) + 1; for (const o of room) if (o !== c) later(() => o.handlers.news(clone(p))); },
      stop() { room.splice(room.indexOf(c), 1); who(); },
    };
  },
  async callNotes(id) { needAuth(); return clone((S.calls || []).filter((r) => r.call_id === id && (r.receiver === ME.id || r.sender === ME.id))); },
  async ringingCall() { needAuth(); const r = (S.calls || []).filter((r) => r.receiver === ME.id && r.kind === "ring" && Date.now() - Date.parse(r.created_at) < 60000).pop(); return r ? clone({ call_id: r.call_id, created_at: r.created_at }) : null; },
  // (update 59: big messages from Sunrise: none waiting here)
  async bigMessagesWaiting() { return []; },
  async bigMessageRead() {},
  listenBigMessages() { return () => {}; },
  async sunriseIsAdmin() { return false; },
  listenCalls(myId, fn) { const l = { userId: myId, fn }; (S.callListeners = S.callListeners || []).push(l); return () => S.callListeners.splice(S.callListeners.indexOf(l), 1); },
  listen(handlers) { const l = { userId: ME.id, handlers }; S.listeners.push(l); later(() => handlers.status("SUBSCRIBED")); return () => S.listeners.splice(S.listeners.indexOf(l), 1); },
  // ----- Comments + versions (Phase 4) -----
  async listComments(d) { needAuth(); S.comments = S.comments || []; return canEdit(d, ME.id) ? clone(S.comments.filter((c) => c.drawing_id === d)) : []; },
  async addComment(d, x, y, body) { S.comments = S.comments || []; if (!canEdit(d, ME.id)) throw new Error("new row violates row-level security policy"); if (S.comments.filter((c) => c.drawing_id === d).length >= 100) throw new Error("This drawing has 100 comments already. Delete some first."); S.comments.push({ id: ++S.n, drawing_id: d, author: ME.id, x, y, body, created_at: new Date().toISOString() }); },
  async deleteComment(id) { S.comments = (S.comments || []).filter((c) => !(c.id === id && (c.author === ME.id || (S.drawings[c.drawing_id] && S.drawings[c.drawing_id].owner === ME.id)))); },
  async listVersions(d) { S.versions = S.versions || []; return canEdit(d, ME.id) ? clone(S.versions.filter((v) => v.drawing_id === d).map(({ id, saved_by, thumbnail, created_at }) => ({ id, saved_by, thumbnail, created_at })).reverse()) : []; },
  async getVersion(id) { const v = (S.versions || []).find((v) => v.id === id); return v && canEdit(v.drawing_id, ME.id) ? clone({ state: v.state, pictures: v.pictures }) : null; },
  async addVersion(r) {
    S.versions = S.versions || [];
    if (!canEdit(r.drawing_id, ME.id)) throw new Error("You can only save versions of drawings you can edit.");
    if (S.versions.some((v) => v.drawing_id === r.drawing_id && Date.now() - v.at < 60000)) return; // one a minute
    S.versions.push(Object.assign(clone(r), { id: ++S.n, saved_by: ME.id, at: Date.now(), created_at: new Date().toISOString() }));
    const mine = S.versions.filter((v) => v.drawing_id === r.drawing_id);
    while (mine.length > 10) S.versions.splice(S.versions.indexOf(mine.shift()), 1);
  },
  // ----- Sunrise World: islands, visiting, building together (updates 30, 33) -----
  async myWorlds() { needAuth(); S.worlds = S.worlds || []; return clone(S.worlds.filter((w) => w.owner === ME.id)); },
  async createWorld(name, chunks) {
    needAuth(); S.worlds = S.worlds || []; S.chunks = S.chunks || [];
    const id = uid();
    S.worlds.push({ id, owner: ME.id, name, theme: "meadow", settings: {}, visitors: "friends", updated_at: new Date().toISOString() });
    for (const c of chunks) S.chunks.push({ world: id, cx: c.cx, cz: c.cz, data: clone(c.data), updated_at: new Date().toISOString() });
    return id;
  },
  async worldChunks(id) { needAuth(); return clone((S.chunks || []).filter((c) => c.world === id && canVisitWorld(id, ME.id))); },
  async saveWorld(id, changes) { needAuth(); const w = (S.worlds || []).find((x) => x.id === id && x.owner === ME.id); if (w) Object.assign(w, clone(changes)); },
  async saveChunk(id, cx, cz, data, since) {
    needAuth();
    if (!canEditWorld(id, ME.id)) throw new Error("new row violates row-level security policy");
    const c = (S.chunks || []).find((x) => x.world === id && x.cx === cx && x.cz === cz);
    if (!c || (since && c.updated_at !== since)) return { ok: false };
    c.data = clone(data);
    c.updated_at = new Date(Math.max(Date.now(), Date.parse(c.updated_at) + 1)).toISOString();
    return { ok: true, updated_at: c.updated_at };
  },
  async addChunk(id, cx, cz, data) {
    needAuth();
    if (!canEditWorld(id, ME.id)) throw new Error("new row violates row-level security policy");
    S.chunks = S.chunks || [];
    if (S.chunks.some((c) => c.world === id && c.cx === cx && c.cz === cz)) return { ok: false };
    if (S.chunks.filter((c) => c.world === id).length >= 400) throw new Error("new row violates row-level security policy");
    const at = new Date().toISOString();
    S.chunks.push({ world: id, cx, cz, data: clone(data), updated_at: at });
    return { ok: true, updated_at: at };
  },
  async removeChunk(id, cx, cz) { needAuth(); if (!canEditWorld(id, ME.id)) return; S.chunks = S.chunks.filter((c) => !(c.world === id && c.cx === cx && c.cz === cz)); },
  async addChunks(id, chunks) { needAuth(); if (!canEditWorld(id, ME.id)) throw new Error("new row violates row-level security policy"); for (const c of chunks) S.chunks.push({ world: id, cx: c.cx, cz: c.cz, data: clone(c.data), updated_at: new Date().toISOString() }); },
  async friendWorlds() { needAuth(); return clone((S.worlds || []).filter((w) => w.owner !== ME.id && canVisitWorld(w.id, ME.id)).map((w) => ({ id: w.id, owner: w.owner, name: w.name, updated_at: w.updated_at, can_build: canEditWorld(w.id, ME.id) }))); },
  async worldInfo(id) { needAuth(); const w = (S.worlds || []).find((x) => x.id === id && canVisitWorld(id, ME.id)); return w ? clone(w) : null; },
  async worldPictures(id) {
    needAuth(); if (!canVisitWorld(id, ME.id)) return [];
    const refs = (S.chunks || []).filter((c) => c.world === id).flatMap((c) => (c.data.objects || []).map((o) => o.ref || ""));
    const team = worldTeam(id);
    return clone(Object.values(S.drawings).filter((d) => team.includes(d.owner) && refs.includes("d:" + d.id)).map((d) => ({ id: d.id, title: d.title, thumbnail: d.thumbnail })));
  },
  async worldDrawing() { return null; },
  async worldGame() { return null; },
  async worldModels() { return []; },
  async worldStickers() { return []; },
  async worldBadges() { return []; },
  async cleanTexts(texts) { return texts.map((t) => String(t).replace(/poopyhead/gi, "*********")); },
  async worldBuilders(id) { return (S.worldMembers || []).filter((m) => m.world === id).map((m) => m.member); },
  async addBuilder(id, member) {
    needAuth();
    const w = (S.worlds || []).find((x) => x.id === id && x.owner === ME.id);
    if (!w || !friendsWith(ME.id, member)) throw new Error("new row violates row-level security policy");
    (S.worldMembers = S.worldMembers || []).push({ world: id, member });
  },
  async removeBuilder(id, member) { S.worldMembers = (S.worldMembers || []).filter((m) => !(m.world === id && m.member === member)); },
  joinWorld(worldId, me, handlers) {
    S.worldChannels = S.worldChannels || {};
    // (the big world's channels: anyone)
    if (!/^big:-?\d+:-?\d+$/.test(worldId) && !canVisitWorld(worldId, me.id)) { later(() => handlers.status && handlers.status("CHANNEL_ERROR")); return { move() {}, gesture() {}, changed() {}, setBuilding() {}, stop() {} }; }
    const list = (S.worldChannels[worldId] = S.worldChannels[worldId] || []);
    const c = { me: Object.assign({ building: false }, clone(me)), handlers };
    list.push(c);
    const sync = () => { for (const o of list) { const others = list.filter((x) => x !== o).map((x) => clone(x.me)); later(() => o.handlers.people(others)); } };
    later(() => handlers.status && handlers.status("SUBSCRIBED"));
    sync();
    const send = (what, payload) => { for (const o of list) if (o !== c && o.handlers[what]) later(() => o.handlers[what](clone(payload))); };
    return {
      move: (p) => send("move", Object.assign({ id: me.id }, p)),
      gesture: (g) => send("gesture", { id: me.id, g }),
      changed: () => send("changed", { id: me.id }),
      setBuilding(on) { c.me.building = Boolean(on); sync(); },
      stop() { const n = list.indexOf(c); if (n >= 0) list.splice(n, 1); sync(); },
    };
  },
  joinDrawing(drawingId, me, handlers) {
    if (!canEdit(drawingId, me.id)) { later(() => handlers.status("CHANNEL_ERROR")); return { send() {}, stop() {} }; }
    const c = { userId: me.id, name: me.displayName, at: me.at, handlers };
    (S.channels[drawingId] = S.channels[drawingId] || []).push(c);
    later(() => handlers.status("SUBSCRIBED"));
    presence(drawingId);
    return {
      send(payload) { S.sent.push(Object.keys(payload).join(",")); for (const o of S.channels[drawingId] || []) if (o !== c) later(() => o.handlers.change(clone(payload))); },
      sendCursor(payload) { for (const o of S.channels[drawingId] || []) if (o !== c && o.handlers.cursor) later(() => o.handlers.cursor(clone(payload))); },
      sendCommentsChanged() { for (const o of S.channels[drawingId] || []) if (o !== c && o.handlers.comments) later(() => o.handlers.comments()); },
      stop() { S.channels[drawingId] = (S.channels[drawingId] || []).filter((o) => o !== c); presence(drawingId); },
    };
  },
});
async function deleteChatRows(chat) {
  S.chats = S.chats.filter((c) => c.id !== chat);
  S.cm = S.cm.filter((m) => m.chat !== chat);
  S.messages = S.messages.filter((m) => m.chat_id !== chat);
}
window.getMe = () => ME;

// The old tests answer the browser's prompt/confirm. Sunrise now asks with
// its own panel (ask.js), so pass its questions to them. (steps23 tests the
// real panel: it puts realAsk back.)
window.realAsk = { askText, askYesNo, tellUser };
askText = async function (title, o) { o = o || {}; const t = window.prompt(title, o.value || ""); if (t === null || t === undefined) return null; const v = String(t).trim(); return v || o.allowEmpty ? v : null; };
askYesNo = async function (title) { return !!window.confirm(title); };
tellUser = async function () {};

// No welcome tour or "What's new" in the old tests (steps25 tests them)
window.sunriseNoTour = true;

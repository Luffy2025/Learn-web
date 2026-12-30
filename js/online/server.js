// Online settings, and every conversation with the Supabase server

// ===== Online settings =====
// Paste your Supabase project's two details here (docs/SETUP-ONLINE.md
// shows where to find them). Both are meant to be public: they only
// say WHERE the database is. What anyone can see or change is decided
// by the rules in supabase/setup.sql, which the database checks every
// single time, so nobody can get round them by changing this code.
const SUPABASE_URL = "https://ejlgrhqjxvkcekfuepjb.supabase.co";
const SUPABASE_KEY = "sb_publishable_zY8RH3cIz8k7iFCww3mJWA_56TX0K7g"; // the public key (never the secret one)
// For notifications: the PUBLIC notification key (docs/SETUP-ONLINE.md,
// step 6). Empty = notifications aren't set up yet. (Its private half is
// only ever in Supabase's secrets, never here.)
const PUSH_PUBLIC_KEY = "BNb3wLS3vxA-TFEZ8-mkdfEPMPxL15TmySJJ_tWABeJZSEFZSBW4GYipa5Vk9x_c_xzDaDCabljoDEnbG8oRPKg";

let currentScreen = "editor"; // "login", "home", "editor" or "chat"
// Sunrise has two apps in this one file: Draw (the normal one) and
// Chat (hello.html?app=chat). You pick one on the apps page, after logging in
// The address remembers which app you're in (?app=draw or ?app=chat),
// so refreshing keeps you there. No ?app = the apps page
// Opened by tapping a notification? (hello.html?app=chat&chat=…): that chat
let chatToOpen = new URLSearchParams(location.search).get("chat");
// Opened from a call notification? (…&call=…&answer=1 if you pressed
// Answer). Read now: setAppMode tidies the address straight after
function callLinkFrom(search) {
  const here = new URLSearchParams(search);
  const id = here.get("call");
  return id && /^[A-Za-z0-9-]{8,40}$/.test(id) ? { id, answer: here.get("answer") === "1" } : null;
}
let callFromAlert = callLinkFrom(location.search); // (calls.js answers it after you log in)
let appMode = ["draw", "dashboard", "chat", "games"].includes(new URLSearchParams(location.search).get("app"))
  ? new URLSearchParams(location.search).get("app")
  : "apps";
function setAppMode(mode) {
  appMode = mode;
  document.title = { apps: "Sunrise", draw: "Sunrise Draw", dashboard: "Sunrise Dashboard", chat: "Sunrise Chat", games: "Sunrise Games" }[mode];
  // (keep the part after # : links in emails, like "choose a new password", use it)
  // (a development link into World (worldlink.js): kept, so a refresh opens it again)
  const link = typeof worldLinkQuery === "function" ? worldLinkQuery(worldLinkToOpen) : "";
  history.replaceState(null, "", pageAddress() + (mode === "apps" ? (link ? "?" + link : "") : "?app=" + mode + (link ? "&" + link : "")) + location.hash);
}
setAppMode(appMode);
let currentUser = null; // { id, username, displayName, email } of whoever is logged in
let currentDrawing = null; // { id, title, savedPictures } of the open drawing

// ===== Talking to the server =====
// Everything that goes to or from the internet is in here, in one
// place. Each one waits for the server's answer ("await"), and if the
// server says something went wrong, it "throws" the problem so the
// code that asked can show a message.
let makerWorks = true; // false = the server doesn't have update 27 (Maker) yet
let binWorks = true; // false = the server doesn't have update 19 (Recently deleted) yet
function answer(result) {
  if (result.error) throw result.error;
  return result.data;
}

// The address of this page, for the links in emails
function pageAddress() {
  return location.origin + location.pathname;
}

const Server = {
  client: null,

  isSetUp() {
    return (
      SUPABASE_URL !== "" &&
      SUPABASE_KEY !== "" &&
      window.supabase !== undefined
    );
  },
  start(onAuthChange) {
    this.client = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
    this.client.auth.onAuthStateChange(function (event) {
      // setTimeout: Supabase asks us not to talk to the server
      // from inside this, so do it a moment later
      setTimeout(function () {
        onAuthChange(event);
      }, 0);
    });
  },

  // ----- Logging in -----
  async currentAuthUser() {
    const data = answer(await this.client.auth.getSession());
    return data.session ? data.session.user : null;
  },
  async usernameAvailable(name) {
    return answer(await this.client.rpc("username_available", { name }));
  },
  // Gives back true if you're logged in straight away, or false if
  // Supabase is waiting for you to click a link in an email
  async signUp(email, password, username) {
    const data = answer(
      await this.client.auth.signUp({
        email,
        password,
        options: { data: { username }, emailRedirectTo: pageAddress() },
      }),
    );
    return data.session !== null;
  },
  async logIn(email, password) {
    answer(
      await this.client.auth.signInWithPassword({ email, password }),
    );
  },
  async logOut() {
    await this.client.auth.signOut();
  },
  // Add or change your email. Gives back true if it changed straight
  // away, or false if you need to click a link in an email first
  async changeEmail(email) {
    const data = answer(
      await this.client.auth.updateUser(
        { email },
        { emailRedirectTo: pageAddress() },
      ),
    );
    return data.user.email === email;
  },
  async sendPasswordReset(email) {
    answer(
      await this.client.auth.resetPasswordForEmail(email, {
        redirectTo: pageAddress(),
      }),
    );
  },
  async changePassword(password) {
    answer(await this.client.auth.updateUser({ password }));
  },
  async deleteAccount() {
    answer(await this.client.rpc("delete_my_account"));
    await this.client.auth.signOut();
  },

  // ----- Profiles -----
  async myProfile() {
    const user = await this.currentAuthUser();
    if (!user) return null;
    const rows = answer(
      await this.client
        .from("profiles")
        .select("id, username, display_name, avatar")
        .eq("id", user.id),
    );
    if (!rows[0]) return null;
    return {
      id: rows[0].id,
      username: rows[0].username,
      displayName: rows[0].display_name,
      avatar: rows[0].avatar,
      email: user.email,
    };
  },
  // Names and pictures of some people (and their picture frame and name
  // colour: update 22; before it, just the names and pictures)
  async profiles(ids) {
    let result = await this.client.from("profiles").select("id, username, display_name, avatar, frame, name_style, level").in("id", ids);
    if (result.error && /level/.test(result.error.message || "")) {
      result = await this.client.from("profiles").select("id, username, display_name, avatar, frame, name_style").in("id", ids); // (before update 23)
    }
    if (result.error && /frame|name_style/.test(result.error.message || "")) {
      return answer(await this.client.from("profiles").select("id, username, display_name, avatar").in("id", ids));
    }
    return answer(result);
  },
  // Your colour palettes (needs update 8: until then this fails, and
  // Sunrise keeps them in the browser instead)
  // Notifications on this device (see notify.js)
  async savePushDevice(device) {
    answer(await this.client.rpc("save_push_device", { device: device.endpoint, key: device.keys.p256dh, secret: device.keys.auth }));
  },
  async removePushDevice(endpoint) {
    answer(await this.client.from("push_subscriptions").delete().eq("endpoint", endpoint));
  },
  async getPalettes() {
    return answer(await this.client.rpc("my_palettes")) || [];
  },
  async savePalettes(palettes) {
    answer(await this.client.rpc("save_palettes", { list: palettes }));
  },
  // Your display name (what everyone sees; your username stays the same)
  async setDisplayName(name) {
    answer(
      await this.client
        .from("profiles")
        .update({ display_name: name })
        .eq("id", currentUser.id),
    );
  },
  // Your settings (Account -> Settings), kept with your account (update 16).
  // null = none saved yet
  async mySettings() {
    const rows = answer(await this.client.from("user_settings").select("look").eq("user_id", currentUser.id));
    return rows && rows[0] ? rows[0].look : null;
  },
  async saveSettings(look) {
    answer(await this.client.from("user_settings").upsert({ user_id: currentUser.id, look }, { onConflict: "user_id" }));
  },
  async setAvatar(avatar) {
    answer(
      await this.client
        .from("profiles")
        .update({ avatar })
        .eq("id", currentUser.id),
    );
  },
  // ----- Profiles: a few words about you, and your best art (update 17) -----
  // Someone's profile (or null). Before update 17 there are no words
  // (bio: null), so the rest still shows
  async profileOf(id) {
    let result = await this.client.from("profiles").select("id, username, display_name, avatar, bio, created_at").eq("id", id);
    if (result.error && /bio/.test(result.error.message || "")) {
      result = await this.client.from("profiles").select("id, username, display_name, avatar, created_at").eq("id", id);
      const rows = answer(result);
      return rows[0] ? Object.assign(rows[0], { bio: null }) : null;
    }
    const rows = answer(result);
    return rows[0] || null;
  },
  async setBio(bio) {
    answer(await this.client.from("profiles").update({ bio }).eq("id", currentUser.id));
  },
  // Their best art: [{ slot, drawing_id, title, picture }] (up to 3)
  async profileArt(id) {
    return answer(await this.client.from("profile_art").select("slot, drawing_id, title, picture").eq("owner", id).order("slot"));
  },
  async setProfileArt(slot, drawingId, title, picture) {
    answer(
      await this.client
        .from("profile_art")
        .upsert({ owner: currentUser.id, slot, drawing_id: drawingId, title, picture }, { onConflict: "owner,slot" }),
    );
  },
  async removeProfileArt(slot) {
    answer(await this.client.from("profile_art").delete().eq("owner", currentUser.id).eq("slot", slot));
  },
  // ----- The friends' feed (update 19) -----
  // Your posts and your friends' (newest first): [{ id, author, title,
  // picture, created_at, likes, liked, comments }]
  async friendFeed() {
    return answer(await this.client.rpc("friend_feed")) || [];
  },
  // closeOnly: only your close friends see it (update 23)
  async postToFeed(title, picture, closeOnly) {
    const post = { title, picture };
    if (closeOnly) post.close_only = true;
    answer(await this.client.from("feed_posts").insert(post));
  },
  async deletePost(id) {
    answer(await this.client.from("feed_posts").delete().eq("id", id));
  },
  async likePost(id, liked) {
    return answer(await this.client.rpc("like_post", { post: id, liked }));
  },
  async postComments(id) {
    return answer(await this.client.from("feed_comments").select("id, author, body, created_at").eq("post", id).order("created_at")) || [];
  },
  async addPostComment(id, body) {
    answer(await this.client.from("feed_comments").insert({ post: id, body }));
  },
  async deletePostComment(id) {
    answer(await this.client.from("feed_comments").delete().eq("id", id));
  },
  // You and your friends: wins and games this week [{ id, wins, played }]
  async friendLeaderboard() {
    return answer(await this.client.rpc("friend_leaderboard")) || [];
  },
  // Days in a row you and each friend drew the daily challenge
  // [{ id, streak, last_both, their_last }]
  async friendChallengeStreaks() {
    return answer(await this.client.rpc("friend_challenge_streaks")) || [];
  },

  // ----- More on profiles (update 18) -----
  // Someone's whole profile, as they let you see it (profile_card in
  // update 18). undefined = the server doesn't have update 18 yet
  async profileCard(id) {
    const { data, error } = await this.client.rpc("profile_card", { person: id });
    if (error) {
      if (error.code === "PGRST202" || /profile_card/.test(error.message || "")) return undefined;
      throw error;
    }
    return data;
  },
  // Your status line, colour, who can see your profile and who can add you
  async setProfileChoices(choices) {
    answer(await this.client.from("profiles").update(choices).eq("id", currentUser.id));
  },
  async setShowOnline(show) {
    answer(await this.client.rpc("set_show_online", { show }));
  },
  // Your friends' status lines: [{ id, status }]
  async friendStatuses() {
    return answer(await this.client.rpc("friend_statuses")) || [];
  },
  // A heart on a drawing on someone's profile. Gives back its hearts
  async likeArt(drawingId, liked) {
    return answer(await this.client.rpc("like_art", { drawing: drawingId, liked }));
  },
  // "I played a game" (and won). Gives back all your wins
  async countGame(game, won) {
    return answer(await this.client.rpc("count_game", { game_id: game, did_win: Boolean(won) }));
  },

  // ----- Drawings -----
  // The list leaves out the big parts (the drawing itself and its
  // photos), so the home page loads fast. It has your own drawings
  // and the ones friends shared with you.
  // (with deleted_at: when it went in Recently deleted, or null. Before
  // update 19 there's no bin, so none are in it)
  async listDrawings() {
    // (games made in Maker aren't drawings: update 27. Before it, there
    // are no games, so every row is a drawing)
    let result = await this.client
      .from("drawings")
      .select("id, owner, title, thumbnail, updated_at, deleted_at")
      .neq("kind", "maker")
      .order("updated_at", { ascending: false });
    if (result.error && /kind/.test(result.error.message || "")) {
      makerWorks = false;
      result = await this.client
        .from("drawings")
        .select("id, owner, title, thumbnail, updated_at, deleted_at")
        .order("updated_at", { ascending: false });
    }
    if (result.error && /deleted_at/.test(result.error.message || "")) {
      binWorks = false;
      return answer(
        await this.client
          .from("drawings")
          .select("id, owner, title, thumbnail, updated_at")
          .order("updated_at", { ascending: false }),
      );
    }
    binWorks = true;
    return answer(result);
  },
  // Your folders: drawing id → folder name (needs update 8: until then, no
  // folders, and nothing else breaks)
  async listFolders() {
    const result = await this.client.from("drawing_folders").select("drawing_id, folder");
    if (result.error) return {};
    const folders = {};
    for (const row of result.data) folders[row.drawing_id] = row.folder;
    return folders;
  },
  // folder = null: take it out of its folder
  async setFolder(drawingId, folder) {
    if (folder === null) {
      answer(await this.client.from("drawing_folders").delete().eq("drawing_id", drawingId).eq("user_id", currentUser.id));
    } else {
      answer(
        await this.client
          .from("drawing_folders")
          .upsert({ user_id: currentUser.id, drawing_id: drawingId, folder }, { onConflict: "user_id,drawing_id" }),
      );
    }
  },
  // ----- Maker (update 27): your games, and making one -----
  async listCreations() {
    const result = await this.client
      .from("drawings")
      .select("id, owner, title, thumbnail, updated_at")
      .eq("kind", "maker")
      .is("deleted_at", null)
      .order("updated_at", { ascending: false });
    makerWorks = !(result.error && /kind/.test(result.error.message || ""));
    return answer(result);
  },
  async addCreation(record) {
    answer(await this.client.from("drawings").insert(Object.assign({}, record, { kind: "maker" })));
  },
  // ----- Sharing games with friends (update 28) -----
  async shareGame(id, remix) {
    answer(await this.client.rpc("share_game", { game: id, remix: Boolean(remix) }));
  },
  async unshareGame(id) {
    answer(await this.client.rpc("unshare_game", { game: id }));
  },
  // Shared games you can play (yours too): [{ game, owner, title, thumbnail, allow_remix, hearts, my_heart, comments, played_at, … }]
  async friendGames() {
    return answer(await this.client.rpc("friend_games")) || [];
  },
  // One shared game, to play it
  async sharedGame(id) {
    const rows = answer(await this.client.from("maker_shared").select("*").eq("game", id));
    return rows[0] || null;
  },
  async heartGame(id, on) {
    if (on) answer(await this.client.from("maker_hearts").insert({ game: id }));
    else answer(await this.client.from("maker_hearts").delete().eq("game", id).eq("user_id", currentUser.id));
  },
  async gameComments(id) {
    return answer(await this.client.from("maker_comments").select("id, author, body, created_at").eq("game", id).order("created_at"));
  },
  async addGameComment(id, body) {
    answer(await this.client.from("maker_comments").insert({ game: id, body }));
  },
  async deleteGameComment(commentId) {
    answer(await this.client.from("maker_comments").delete().eq("id", commentId));
  },
  async playedGame(id) {
    answer(await this.client.from("maker_plays").upsert({ user_id: currentUser.id, game: id, played_at: new Date().toISOString() }, { onConflict: "user_id,game" }));
  },
  // ----- Sunrise World (update 30): your worlds and their pieces -----
  // (only yours: update 33's "friends' worlds" policy lets you read friends' islands too, and the first of these is
  // your home island (World opens it; the farm's field goes on it))
  async myWorlds() {
    return answer(await this.client.from("worlds").select("id, name, theme, settings, updated_at").eq("owner", currentUser.id).order("created_at"));
  },
  // A new world with its first pieces ([{ cx, cz, data }]). Gives back its id
  async createWorld(name, chunks) {
    const rows = answer(await this.client.from("worlds").insert({ name }).select("id"));
    const id = rows[0].id;
    answer(await this.client.from("world_chunks").insert(chunks.map((c) => ({ world: id, cx: c.cx, cz: c.cz, data: c.data }))));
    return id;
  },
  async worldChunks(id) {
    return answer(await this.client.from("world_chunks").select("cx, cz, data, updated_at").eq("world", id));
  },
  // A room of your home taken away (its piece of the world)
  async removeChunk(id, cx, cz) {
    answer(await this.client.from("world_chunks").delete().eq("world", id).eq("cx", cx).eq("cz", cz));
  },
  // The big world (update 34): a piece of the open land you changed, saved for
  // the first time: { ok, updated_at }; ok false: it's there already (saved
  // somewhere else just now)
  async addChunk(id, cx, cz, data) {
    const got = await this.client.from("world_chunks").insert({ world: id, cx, cz, data }).select("updated_at");
    if (got.error && got.error.code === "23505") return { ok: false };
    const rows = answer(got);
    return rows[0] ? { ok: true, updated_at: rows[0].updated_at } : { ok: false };
  },
  // New pieces: your home's rooms
  async addChunks(id, chunks) {
    answer(await this.client.from("world_chunks").insert(chunks.map((c) => ({ world: id, cx: c.cx, cz: c.cz, data: c.data }))));
  },
  // Visiting and building together (update 33)
  // Friends' islands you can visit: [{ id, owner, name, updated_at, can_build }]
  async friendWorlds() {
    return answer(await this.client.rpc("friend_worlds")) || [];
  },
  // One island (yours, or a friend's you can visit): { id, owner, name, settings, visitors }
  async worldInfo(id) {
    const rows = answer(await this.client.from("worlds").select("id, owner, name, settings, visitors").eq("id", id));
    return rows[0] || null;
  },
  // What's on an island, for its visitors: only what's on it
  async worldPictures(id) {
    return answer(await this.client.rpc("world_pictures", { w: id })) || [];
  },
  async worldDrawing(id, drawing) {
    return answer(await this.client.rpc("world_drawing", { w: id, d: drawing }));
  },
  async worldGame(id, game) {
    return (answer(await this.client.rpc("world_game", { w: id, g: game })) || [])[0] || null;
  },
  async worldModels(id) {
    return answer(await this.client.rpc("world_models", { w: id })) || [];
  },
  async worldStickers(id) {
    return answer(await this.client.rpc("world_stickers", { w: id })) || [];
  },
  async worldBadges(id) {
    return (answer(await this.client.rpc("world_badges", { w: id })) || []).map((r) => r.badge);
  },
  // Words through the rude-word filter (what a visitor sees)
  async cleanTexts(texts) {
    return answer(await this.client.rpc("clean_texts", { texts })) || texts;
  },
  // Builders: friends you let build on your island
  async worldBuilders(id) {
    return (answer(await this.client.from("world_members").select("member").eq("world", id)) || []).map((r) => r.member);
  },
  async addBuilder(id, member) {
    answer(await this.client.from("world_members").insert({ world: id, member }));
  },
  async removeBuilder(id, member) {
    answer(await this.client.from("world_members").delete().eq("world", id).eq("member", member));
  },
  // Being on an island together: where everyone is, gestures, whose turn it
  // is to build, "it changed". handlers: { people(list), move(p), gesture(p), changed(), status(s) }
  joinWorld(worldId, me, handlers) {
    const channel = this.client.channel("world:" + worldId, {
      config: { private: true, broadcast: { self: false }, presence: { key: me.id } },
    });
    let mine = { id: me.id, name: me.name, look: me.look, at: me.at, building: false, spot: me.spot || null };
    channel
      .on("broadcast", { event: "move" }, (m) => handlers.move && handlers.move(m.payload))
      .on("broadcast", { event: "gesture" }, (m) => handlers.gesture && handlers.gesture(m.payload))
      .on("broadcast", { event: "changed" }, (m) => handlers.changed && handlers.changed(m.payload))
      .on("presence", { event: "sync" }, function () {
        const state = channel.presenceState();
        const people = [];
        for (const key in state) if (key !== me.id && state[key][0]) people.push(state[key][0]);
        handlers.people(people);
      })
      .subscribe(function (status, problem) {
        if (status === "SUBSCRIBED") channel.track(mine);
        if (handlers.status) handlers.status(status, problem);
      });
    const send = (event, payload) => channel.send({ type: "broadcast", event, payload });
    return {
      move: (p) => send("move", Object.assign({ id: me.id }, p)),
      gesture: (g) => send("gesture", { id: me.id, g }),
      changed: () => send("changed", { id: me.id }),
      setBuilding(on) {
        mine = Object.assign({}, mine, { building: Boolean(on) });
        channel.track(mine);
      },
      stop: () => this.client.removeChannel(channel),
    };
  },
  // Your models (Model Maker, update 32)
  async myModels() {
    // (names, pictures, and each one's kind and tags (Build groups and searches by them); not their parts, which can be
    // big once edited (docs/design/CORE_MODEL_EDIT_MODE_PRD.md): modelParts loads those when they're needed)
    return answer(await this.client.from("custom_models").select("id, name, thumbnail, updated_at, cat:parts->>cat, tags:parts->tags").order("updated_at", { ascending: false })) || [];
  },
  // some of your models' parts, in one request: [{ id, parts }]
  async modelParts(ids) {
    return ids.length ? answer(await this.client.from("custom_models").select("id, parts").in("id", ids)) || [] : [];
  },
  // a new one (id null) or a change; gives back its id
  async saveModel(id, changes) {
    if (id) {
      answer(await this.client.from("custom_models").update(changes).eq("id", id));
      return id;
    }
    const rows = answer(await this.client.from("custom_models").insert(changes).select("id"));
    return rows[0].id;
  },
  async deleteModel(id) {
    answer(await this.client.from("custom_models").delete().eq("id", id));
  },
  // Coins, quests and the shop (update 31): the server counts and pays;
  // the app only shows them
  async myCoins() {
    return Number(answer(await this.client.rpc("my_coins"))) || 0;
  },
  async questBoard() {
    return answer(await this.client.rpc("quest_board")) || [];
  },
  // gives back your coins after
  async claimQuest(id) {
    return Number(answer(await this.client.rpc("claim_quest", { p_quest: id })));
  },
  async shopItems() {
    return answer(await this.client.from("shop_items").select("id, kind, name, price").eq("active", true).order("sort")) || [];
  },
  // (decision 0012: the things earned by play you have; before update 55 the table isn't there: the core says none)
  async myEarned() {
    return (answer(await this.client.from("earned").select("item")) || []).map((r) => r.item);
  },
  async myInventory() {
    return (answer(await this.client.from("inventory").select("item")) || []).map((r) => r.item);
  },
  // gives back your coins after
  async buyItem(id) {
    return Number(answer(await this.client.rpc("buy_item", { p_item: id })));
  },
  // The farm (update 38: docs/design/GARDEN_FARM_PRD.md, decision 0011): every change by a checked server function; each
  // answer is the whole farm as the page sees it (with what was done and skipped), with the server's time ("now")
  async farmRows() {
    // (update 74: the field's decorations, on their own: none before it (no Field tab), never an error)
    const fieldDecos = this.client
      .from("farm_field_deco_kinds")
      .select("*")
      .order("sort")
      .then((d) => (d.error ? [] : d.data || []), () => []);
    // (update 76: the events' calendar, steps, stall and crops' prices, on their own: none before it (no Event place))
    const events = this.farmEventRows();
    // (update 73: the achievements, on their own: none before it (no Achievements tab), never an error)
    const achievements = this.client
      .from("farm_achievements")
      .select("*")
      .order("sort")
      .then((d) => (d.error ? [] : d.data || []), () => []);
    const [crops, levels, land, main, ranch, trips] = await Promise.all([
      this.client.from("farm_crops").select("*").order("sort"),
      this.client.from("farm_levels").select("*").order("level"),
      this.client.from("farm_land").select("*").order("plot"),
      this.client.from("farm_main_tasks").select("*").order("n"),
      this.farmRanchRows(),
      this.farmTripRows(),
    ]);
    return { crops: answer(crops) || [], levels: answer(levels) || [], land: answer(land) || [], main: answer(main) || [], kinds: ranch.kinds, names: ranch.names, decorations: ranch.decorations, wares: ranch.wares, places: trips.places, postcards: trips.postcards, tripBags: trips.bags, souvenirs: trips.souvenirs, travelPrices: trips.travelPrices, achievements: await achievements, fieldDecos: await fieldDecos, ...(await events) };
  },
  // (stage 7c1, update 76: the events' rows, each read on its own: before 76, none (no Event place), never an error)
  async farmEventRows() {
    const read = (table, order) => this.client.from(table).select("*").order(order).then((d) => (d.error ? [] : d.data || []), () => []);
    // (update 78: the premium side's steps and its coats, on their own too: none before it)
    // (stage 7g1, update 85: each kind of event's token words and premium price: none before it, Lunar New Year's words then)
    const [events, eventSteps, eventWares, eventPrices, eventPremiumSteps, coats, eventKinds] = await Promise.all([read("farm_events", "first_day"), read("farm_event_steps", "step"), read("farm_event_wares", "sort"), read("farm_event_prices", "level"), read("farm_event_premium_steps", "sort"), read("farm_coats", "id"), read("farm_event_kinds", "sort")]);
    return { events, eventSteps, eventWares, eventPrices, eventPremiumSteps, coats, eventKinds };
  },
  // (update 63: the trips' rows, each read on its own: before 63, none (no Trips shown), never an error)
  async farmTripRows() {
    const read = (table, order) => this.client.from(table).select("*").order(order).then((d) => (d.error ? [] : d.data || []), () => []);
    // (update 65: the souvenirs, on their own too: none before it)
    // (update 66: the travel crops' prices by level, on their own: none before it)
    const [places, postcards, bags, souvenirs, travelPrices] = await Promise.all([read("farm_places", "sort"), read("farm_postcards", "id"), read("farm_trip_bags", "level"), read("farm_souvenirs", "sort"), read("farm_travel_prices", "level")]);
    return { places, postcards, bags, souvenirs, travelPrices };
  },
  // The ranch's rows (update 49): the animals' kinds and the names to choose from; empty lists when the tables aren't there
  // (a server before update 49: no ranch shown), never an error. Stage 5b2: the paddock's decorations (update 52), read on
  // their own: before 52, none (never blanking the ranch)
  async farmRanchRows() {
    const decorations = this.client
      .from("farm_decoration_kinds")
      .select("*")
      .order("sort")
      .then((d) => (d.error ? [] : d.data || []), () => []);
    // (update 55: the merchant's wares, on their own too: none before it)
    const wares = this.client
      .from("farm_ware_kinds")
      .select("*")
      .order("sort")
      .then((d) => (d.error ? [] : d.data || []), () => []);
    try {
      const [kinds, names] = await Promise.all([this.client.from("farm_animal_kinds").select("*").order("sort"), this.client.from("farm_ranch_names").select("*").order("sort")]);
      if (kinds.error || names.error) return { kinds: [], names: [], decorations: await decorations, wares: await wares };
      return { kinds: kinds.data || [], names: (names.data || []).map((n) => n.name), decorations: await decorations, wares: await wares };
    } catch (e) {
      return { kinds: [], names: [], decorations: await decorations, wares: await wares };
    }
  },
  async farmGet() {
    return answer(await this.client.rpc("farm_get"));
  },
  // (your farm, or null if you have none: makes nothing)
  async farmMine() {
    return answer(await this.client.rpc("farm_mine"));
  },
  async farmAct(plots, what, crop, request) {
    return answer(await this.client.rpc("farm_act", { plot_list: plots, what, crop_id: crop || null, req: request || null }));
  },
  async farmBuy(crop, n, request) {
    return answer(await this.client.rpc("farm_buy", { crop_id: crop, n, req: request || null }));
  },
  async farmSell(items, request) {
    return answer(await this.client.rpc("farm_sell", { items, req: request || null }));
  },
  // (update 42: the next plot's soil one tier better)
  // (update 44: the crop book's call: your finds, harvests by crop, the golden promise's count, the collections)
  async farmFinds() {
    return answer(await this.client.rpc("farm_finds"));
  },
  async farmSoil(request) {
    return answer(await this.client.rpc("farm_soil", { req: request || null }));
  },
  async farmBuyPlot(request) {
    return answer(await this.client.rpc("farm_buy_plot", { req: request || null }));
  },
  // (update 46: the big bed, beside the field: from level 30, once)
  async farmBuyBigBed(request) {
    return answer(await this.client.rpc("farm_buy_bigbed", { req: request || null }));
  },
  // (update 53: are you one of the farm's testers? false before the update, never an error)
  async farmIsTester() {
    try {
      const r = await this.client.rpc("farm_is_tester");
      return !r.error && r.data === true;
    } catch (e) {
      return false;
    }
  },
  // (update 53: the testers' panel: level, give, merchant or time (your own farm only; refused to everyone else); update
  // 59: `arg.target` ("me", {user}, "everyone") for Sunrise's admin: a gift each farm opens itself)
  async farmTester(tool, arg, request) {
    return answer(await this.client.rpc("farm_tester", { tool, arg, req: request || null }));
  },
  // (update 61: mosquitoes on a friend's grown paddock animal; waving them off yours (owner null) or a friend's)
  async farmMosquito(friend, animal, request) {
    return answer(await this.client.rpc("farm_mosquito", { friend_id: friend, animal, req: request || null }));
  },
  async farmWave(owner, animal, request) {
    return answer(await this.client.rpc("farm_wave", { owner_id: owner || null, animal, req: request || null }));
  },
  // (update 63: your pet's trips: send it with a bag ({ item: count }), bring it home, is it away (for World), the album)
  async farmTripSend(length, bag, request) {
    return answer(await this.client.rpc("farm_trip_send", { len: length, bag, req: request || null }));
  },
  // (update 68: the new step (no bag; a friend's invite comes with trips together); the merchant's travel berry seed)
  // (update 69: your island opened by the update: true once; a spare postcard sold)
  async worldReopened() {
    try {
      const r = await this.client.rpc("world_reopened_take");
      return !r.error && r.data === true;
    } catch (e) {
      return false;
    }
  },
  async farmSpareSell(card, copies, request) {
    return answer(await this.client.rpc("farm_spare_sell", { card_id: card, copies, req: request || null }));
  },
  async farmTripGo(length, friend, request) {
    return answer(await this.client.rpc("farm_trip_go", { len: length, invite_friend: friend || null, req: request || null }));
  },
  // (stage 6c2, update 71: trips together: joining a friend's trip (free), Not this time, Go's friends, your together postcards)
  async farmTripJoin(inviter, request) {
    return answer(await this.client.rpc("farm_trip_join", { inviter, req: request || null }));
  },
  async farmTripDecline(inviter, request) {
    return answer(await this.client.rpc("farm_trip_decline", { inviter, req: request || null }));
  },
  async farmTripFriends() {
    return answer(await this.client.rpc("farm_trip_friends"));
  },
  async farmTogether() {
    return answer(await this.client.rpc("farm_together"));
  },
  async farmMerchantBerry(request) {
    return answer(await this.client.rpc("farm_merchant_berry", { req: request || null }));
  },
  async farmTripHome(request) {
    return answer(await this.client.rpc("farm_trip_home", { req: request || null }));
  },
  async farmTripNow() {
    return answer(await this.client.rpc("farm_trip_now"));
  },
  async farmAlbum() {
    return answer(await this.client.rpc("farm_album"));
  },
  // (update 65: the shelf: the souvenirs you've found, each its pet and when)
  async farmShelf() {
    return answer(await this.client.rpc("farm_shelf"));
  },
  // (update 67: swapping spare postcards with real friends: who has spares, a friend's and yours, your offers; offer one of
  // yours for one of theirs, answer one made to you, take yours back, turn off offers from one friend)
  async farmSwapFriends() {
    return answer(await this.client.rpc("farm_swap_friends"));
  },
  async farmSwapSpares(friend) {
    return answer(await this.client.rpc("farm_swap_spares", { friend_id: friend }));
  },
  async farmSwaps() {
    return answer(await this.client.rpc("farm_swaps"));
  },
  async farmSwapOffer(friend, give, take, request) {
    return answer(await this.client.rpc("farm_swap_offer", { friend_id: friend, give_card: give, take_card: take, req: request || null }));
  },
  async farmSwapAnswer(id, yes, request) {
    return answer(await this.client.rpc("farm_swap_answer", { swap_id: id, yes: Boolean(yes), req: request || null }));
  },
  async farmSwapBack(id, request) {
    return answer(await this.client.rpc("farm_swap_back", { swap_id: id, req: request || null }));
  },
  async farmSwapOff(friend, off, request) {
    return answer(await this.client.rpc("farm_swap_off", { friend_id: friend, off: Boolean(off), req: request || null }));
  },
  // (update 60: guard berries on one of your crops: n hours friends can't pick it, from when it's ripe)
  async farmGuard(plot, n, request) {
    return answer(await this.client.rpc("farm_guard", { plot_n: plot, n, req: request || null }));
  },
  // ----- Sunrise's admin (update 59): false before the update, never an error -----
  async sunriseIsAdmin() {
    try {
      const r = await this.client.rpc("sunrise_is_admin");
      return !r.error && r.data === true;
    } catch (e) {
      return false;
    }
  },
  // (the admin's name check: { found, username, name, farm, accounts })
  async adminWho(name) {
    return answer(await this.client.rpc("sunrise_admin_who", { name: name || "" }));
  },
  // (what you've sent: the last 20 gifts and big messages)
  async adminSent() {
    return answer(await this.client.rpc("admin_sent")) || [];
  },
  async adminTakeBack(kind, id) {
    return answer(await this.client.rpc("admin_take_back", { kind, id })) || [];
  },
  // ----- Big messages from Sunrise (update 59) -----
  async bigMessageSend(target, words, request) {
    return answer(await this.client.rpc("big_message_send", { target, words, req: request }));
  },
  async bigMessagesWaiting() {
    return answer(await this.client.rpc("big_messages_waiting")) || [];
  },
  async bigMessageRead(id) {
    answer(await this.client.rpc("big_message_read", { id }));
  },
  // (heard live: its own channel, as calls have: if the server has no big messages yet, everything else still works;
  // row-level security sends each person only theirs)
  listenBigMessages(onNew) {
    const channel = this.client
      .channel("sunrise-big-messages")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "big_messages" }, function (change) {
        onNew(change.new);
      })
      .subscribe();
    const client = this.client;
    return function () {
      client.removeChannel(channel);
    };
  },
  // (update 55: ask the merchant for a ware next)
  async farmMerchantAsk(ware, request) {
    return answer(await this.client.rpc("farm_merchant_ask", { ware, req: request || null }));
  },
  async farmExchange(n, request) {
    return answer(await this.client.rpc("farm_exchange", { n, req: request || null }));
  },
  // The farm's friends (update 39: stage 3a): your friends who have a farm open to friends; a friend's farm as a friend
  // sees it (or only looked at, for World's 3D); helping (tending their crops); your farm's log; thanking a friend
  async farmFriends() {
    return answer(await this.client.rpc("farm_friends"));
  },
  async farmVisit(friend) {
    return answer(await this.client.rpc("farm_visit", { friend_id: friend }));
  },
  // (only looking: World drawing a friend's field; no visit logged)
  async farmLook(friend) {
    return answer(await this.client.rpc("farm_look", { friend_id: friend }));
  },
  async farmHelp(friend, plots, request) {
    return answer(await this.client.rpc("farm_help", { friend_id: friend, plot_list: plots, req: request || null }));
  },
  async farmLog() {
    return answer(await this.client.rpc("farm_log_read"));
  },
  async farmThank(friend, request) {
    return answer(await this.client.rpc("farm_thank", { friend_id: friend, req: request || null }));
  },
  // Picking, tricks, your settings, guard dogs (update 40: stage 3b)
  async farmPick(friend, plots, request) {
    return answer(await this.client.rpc("farm_pick", { friend_id: friend, plot_list: plots, req: request || null }));
  },
  async farmTrick(friend, plot, kind, request) {
    return answer(await this.client.rpc("farm_trick", { friend_id: friend, plot_n: plot, kind, req: request || null }));
  },
  // (update 57: friends on the ranch: brushing a real friend's animal, feeding their trough with your grass)
  async farmBrush(friend, animal, request) {
    return answer(await this.client.rpc("farm_brush", { friend_id: friend, animal, req: request || null }));
  },
  async farmFeedFriend(friend, n, request) {
    return answer(await this.client.rpc("farm_feed_friend", { friend_id: friend, n: n === undefined ? null : n, req: request || null }));
  },
  // The ranch (update 49: stage 5a1): the paddock, animals, names, swapping, the trough, collecting
  async farmBuyPaddock(request) {
    return answer(await this.client.rpc("farm_buy_paddock", { req: request || null }));
  },
  // (update 90: the farm rework's stage 2c2: whether your paddock is the big one, set when it's put down or grown)
  async farmPaddockSize(big, request) {
    return answer(await this.client.rpc("farm_paddock_size", { req: request || null, big: Boolean(big) }));
  },
  // (update 50: room in the paddock: the next step, the meadow's oldest moved into its new places)
  async farmBuyRoom(request) {
    return answer(await this.client.rpc("farm_buy_room", { req: request || null }));
  },
  // (update 51: buying from the travelling merchant: only this visit's stock, while it's here, for acorns)
  async farmMerchantBuy(thing, request) {
    return answer(await this.client.rpc("farm_merchant_buy", { thing, req: request || null }));
  },
  async farmBuyAnimal(kind, request) {
    return answer(await this.client.rpc("farm_buy_animal", { kind_id: kind, req: request || null }));
  },
  // (stage 7b1, update 74: a field decoration bought; what a spot shows (null: none))
  async farmFieldDecoBuy(deco, request) {
    return answer(await this.client.rpc("farm_field_deco_buy", { deco, req: request || null }));
  },
  async farmFieldDecoShow(spot, deco, request) {
    return answer(await this.client.rpc("farm_field_deco_show", { spot, deco: deco || null, req: request || null }));
  },
  // (stage 7c1, update 76: an event's step claimed (step null: every one reached), the stall, the testers' own dates)
  async farmEventClaim(event, step, request) {
    return answer(await this.client.rpc("farm_event_claim", { event_id: event, step: step === undefined ? null : step, req: request || null }));
  },
  async farmEventBuy(ware, request) {
    return answer(await this.client.rpc("farm_event_buy", { ware, req: request || null }));
  },
  // (stage 7c2a, update 78: the premium side bought; a coat put on one of your animals (null: off))
  async farmEventPremiumBuy(event, request) {
    return answer(await this.client.rpc("farm_event_premium_buy", { event_id: event, req: request || null }));
  },
  async farmAnimalCoat(animal, coat, request) {
    return answer(await this.client.rpc("farm_animal_coat", { animal, coat: coat || null, req: request || null }));
  },
  async farmTesterEvent(tool, request, pick) {
    // (stage 7f, update 83: Start it now with a year picked (an event's id): its own function; none picked, as before)
    if (tool === "start" && pick) return answer(await this.client.rpc("farm_tester_event_year", { event_id: pick, req: request || null }));
    return answer(await this.client.rpc("farm_tester_event", { tool, req: request || null }));
  },
  // (stage 7a, update 73: an achievement's stars claimed (every one reached and not yet claimed), a trophy when due)
  async farmAchClaim(n, request) {
    return answer(await this.client.rpc("farm_ach_claim", { n, req: request || null }));
  },
  // (stage F2, update 70: an animal let go, its goods collected first)
  async farmLetGo(animal, request) {
    return answer(await this.client.rpc("farm_let_go", { animal, req: request || null }));
  },
  async farmNameAnimal(animal, name, favourite, request) {
    return answer(await this.client.rpc("farm_name_animal", { animal, new_name: name === undefined ? null : name, make_favourite: favourite === undefined ? null : favourite, req: request || null }));
  },
  async farmSwapAnimal(comeIn, goOut, request) {
    return answer(await this.client.rpc("farm_swap_animal", { come_in: comeIn, go_out: goOut === undefined ? null : goOut, req: request || null }));
  },
  async farmTrough(what, n, request) {
    return answer(await this.client.rpc("farm_trough", { what, n: n === undefined ? null : n, req: request || null }));
  },
  async farmCollect(animals, request) {
    return answer(await this.client.rpc("farm_collect", { animals: animals || null, req: request || null }));
  },
  // A gift from a friend's special plant: once a friend a plant (update 48: stage S)
  async farmTakeGift(friend, plot, request) {
    return answer(await this.client.rpc("farm_take_gift", { friend_id: friend, plot_n: plot, req: request || null }));
  },
  async farmSet(what, value, request) {
    return answer(await this.client.rpc("farm_set", { what, val: value === null || value === undefined ? null : String(value), req: request || null }));
  },
  async farmDog(what, n, request) {
    return answer(await this.client.rpc("farm_dog", { what, n, req: request || null }));
  },
  // Inviting friends to the farm (update 41: stage 3c)
  async farmInvitable() {
    return answer(await this.client.rpc("farm_invitable"));
  },
  async farmInvite(friend, request) {
    return answer(await this.client.rpc("farm_invite", { friend_id: friend, req: request || null }));
  },
  async farmClaim(what, request) {
    return answer(await this.client.rpc("farm_claim", { what, req: request || null }));
  },
  async farmNow() {
    return answer(await this.client.rpc("farm_now"));
  },
  async coinHistory() {
    return answer(await this.client.from("coin_ledger").select("amount, reason, ref, at").order("at", { ascending: false }).limit(30)) || [];
  },
  async saveWorld(id, changes) {
    answer(await this.client.from("worlds").update(changes).eq("id", id));
  },
  // A piece, but only if nobody saved it since (since = its updated_at): { ok, updated_at }
  async saveChunk(id, cx, cz, data, since) {
    let query = this.client.from("world_chunks").update({ data }).eq("world", id).eq("cx", cx).eq("cz", cz);
    if (since) query = query.eq("updated_at", since);
    const rows = answer(await query.select("updated_at"));
    return rows[0] ? { ok: true, updated_at: rows[0].updated_at } : { ok: false };
  },
  // Save a game, but only if nobody else saved it since (since = its
  // updated_at when you last had it). Gives back { ok, updated_at }:
  // ok false = someone else changed it (or it's gone)
  async saveGame(id, changes, since) {
    let query = this.client.from("drawings").update(changes).eq("id", id);
    if (since) query = query.eq("updated_at", since);
    const rows = answer(await query.select("id, updated_at"));
    return rows[0] ? { ok: true, updated_at: rows[0].updated_at } : { ok: false };
  },
  // Gives back the new game's id
  async remixGame(id) {
    return answer(await this.client.rpc("remix_game", { shared: id }));
  },
  async getDrawing(id) {
    const rows = answer(
      await this.client.from("drawings").select("*").eq("id", id),
    );
    return rows[0] || null;
  },
  async addDrawing(record) {
    answer(await this.client.from("drawings").insert(record));
  },
  // Gives back false if the drawing wasn't there to change (it was
  // deleted, or isn't shared with you any more)
  async updateDrawing(id, changes) {
    const rows = answer(
      await this.client
        .from("drawings")
        .update(changes)
        .eq("id", id)
        .select("id"),
    );
    return rows.length > 0;
  },
  async renameDrawing(id, title) {
    answer(
      await this.client.from("drawings").update({ title }).eq("id", id),
    );
  },
  async deleteDrawing(id) {
    answer(await this.client.from("drawings").delete().eq("id", id));
  },
  // Recently deleted (update 19): in the bin for 7 days, and back out
  async binDrawing(id) {
    answer(await this.client.rpc("bin_drawing", { drawing: id }));
  },
  async restoreDrawing(id) {
    answer(await this.client.rpc("restore_drawing", { drawing: id }));
  },

  // ----- A drawing's pictures, kept as files (update 12, see files.js) -----
  // "<drawing id>/<name>" in the private "drawing-files" storage
  async uploadDrawingFile(drawingId, name, file) {
    const { error } = await this.client.storage
      .from("drawing-files")
      .upload(drawingId + "/" + name, file, { contentType: file.type, cacheControl: "31536000", upsert: false });
    // (already there = fine: the same name always means the same picture)
    if (error && !/exists|duplicate/i.test(String(error.message)) && String(error.statusCode) !== "409") throw error;
  },
  // Download one
  async downloadDrawingFile(drawingId, name) {
    return answer(await this.client.storage.from("drawing-files").download(drawingId + "/" + name));
  },
  // Web addresses (that work for an hour) for some files: path → address
  async drawingFileAddresses(paths) {
    if (paths.length === 0) return {};
    const rows = answer(await this.client.storage.from("drawing-files").createSignedUrls(paths, 3600));
    const addresses = {};
    for (const row of rows) if (row.signedUrl && !row.error) addresses[row.path] = row.signedUrl;
    return addresses;
  },
  // All of a drawing's files: [{ name, created_at }]
  async listDrawingFiles(drawingId) {
    const all = [];
    for (let from = 0; ; from += 1000) {
      const page = answer(await this.client.storage.from("drawing-files").list(drawingId, { limit: 1000, offset: from }));
      all.push(...page);
      if (page.length < 1000) return all;
    }
  },
  async removeDrawingFiles(drawingId, names) {
    for (let i = 0; i < names.length; i += 100)
      answer(await this.client.storage.from("drawing-files").remove(names.slice(i, i + 100).map((n) => drawingId + "/" + n)));
  },
  // A drawing's versions, as saved (to see which files they use)
  async versionsAsSaved(drawingId) {
    return answer(await this.client.from("drawing_versions").select("state, pictures, thumbnail").eq("drawing_id", drawingId));
  },
  // How much drawing space you're using, and how much you can (update 13):
  // { used, most } in bytes
  async myDrawingSpace() {
    const rows = answer(await this.client.rpc("my_drawing_space"));
    return rows[0] ? { used: Number(rows[0].used), most: Number(rows[0].most) } : null;
  },
  // The drawings you own (when deleting your account)
  async myOwnDrawingIds() {
    const user = await this.currentAuthUser();
    if (!user) return [];
    return answer(await this.client.from("drawings").select("id").eq("owner", user.id)).map((r) => r.id);
  },

  // ----- Sharing drawings -----
  async shareDrawing(drawingId, friendIds) {
    answer(
      await this.client.rpc("share_drawing", {
        drawing: drawingId,
        friend_ids: friendIds,
      }),
    );
  },
  // Who a drawing is shared with: [{ user_id, status }]
  async drawingMembers(drawingId) {
    return answer(
      await this.client
        .from("drawing_members")
        .select("user_id, status")
        .eq("drawing_id", drawingId),
    );
  },
  // Stop sharing with someone (owner), or leave (yourself)
  async removeDrawingMember(drawingId, userId) {
    answer(
      await this.client
        .from("drawing_members")
        .delete()
        .eq("drawing_id", drawingId)
        .eq("user_id", userId),
    );
  },
  // The call and game-invite messages of the last 3 days, in your chats
  // (for the notifications: notices.js)
  async recentNotices() {
    const since = new Date(Date.now() - 3 * 86400000).toISOString();
    return answer(
      await this.client
        .from("messages")
        .select("id, chat_id, sender, body, created_at")
        .gte("created_at", since)
        .or("body.like.🎮*,body.like.📞*,body.like.🎥*")
        .order("id", { ascending: false })
        .limit(80),
    );
  },
  async myInbox() {
    return answer(await this.client.rpc("my_inbox"));
  },
  async answerShare(drawingId, accept) {
    answer(
      await this.client.rpc("answer_share", {
        drawing: drawingId,
        accept,
      }),
    );
  },

  // ----- Friends -----
  async myFriends() {
    return answer(await this.client.rpc("my_friends"));
  },
  async sendFriendRequest(name) {
    return answer(
      await this.client.rpc("send_friend_request", { name }),
    );
  },
  async acceptFriend(friendId) {
    answer(
      await this.client
        .from("friendships")
        .update({ status: "accepted" })
        .eq("requester", friendId)
        .eq("addressee", currentUser.id),
    );
  },
  // Decline, cancel or unfriend: whoever asked first
  async removeFriend(friendId) {
    for (const [a, b] of [
      [friendId, currentUser.id],
      [currentUser.id, friendId],
    ]) {
      answer(
        await this.client
          .from("friendships")
          .delete()
          .eq("requester", a)
          .eq("addressee", b),
      );
    }
  },
  // Safety (update 15): automatic blocks after many reports, and the
  // admin's alerts. (The database decides who the admin is: the first account)
  async amIAdmin() {
    return answer(await this.client.rpc("am_i_admin")) === true;
  },
  async myRestriction() {
    const rows = answer(await this.client.from("restrictions").select("until, times").eq("user_id", currentUser.id));
    return rows && rows[0] ? rows[0] : null;
  },
  async adminAlerts() {
    return answer(await this.client.from("admin_alerts").select("*").order("created_at", { ascending: false }).limit(50)) || [];
  },
  async adminRestrictions() {
    return answer(await this.client.from("restrictions").select("*")) || [];
  },
  // ----- Contests with friends (update 20) -----
  async myContests() {
    return answer(await this.client.rpc("my_contests")) || [];
  },
  async contestBoard(contestId) {
    return answer(await this.client.rpc("contest_board", { c: contestId })) || [];
  },
  // Gives back the new contest's id
  async startContest(theme, days, people) {
    return answer(await this.client.rpc("start_contest", { theme, days, people }));
  },
  async enterContest(contestId, title, picture) {
    answer(await this.client.rpc("enter_contest", { c: contestId, entry_title: title, entry_picture: picture }));
  },
  // entryId = null takes your vote back
  async voteContest(contestId, entryId) {
    answer(await this.client.rpc("vote_contest", { c: contestId, pick: entryId }));
  },
  async deleteContest(contestId) {
    answer(await this.client.rpc("delete_contest", { c: contestId }));
  },
  // Your numbers for a month (update 20): drawings, games, wins, posts, hearts
  async myMonth(fromDay, toDay) {
    const rows = answer(await this.client.rpc("my_month", { from_day: fromDay, to_day: toDay })) || [];
    return rows[0] || null;
  },
  // ----- Update 23: banners, levels, close friends, stickers, Family view -----
  // ----- Update 25: stories, send later, your status -----
  async friendStories() {
    return answer(await this.client.rpc("friend_stories")) || [];
  },
  async postStory(picture) {
    answer(await this.client.from("stories").insert({ picture }));
  },
  async deleteStory(id) {
    answer(await this.client.from("stories").delete().eq("id", id));
  },
  async storySeen(id) {
    answer(await this.client.rpc("story_seen", { s: id }));
  },
  async storyViewers(id) {
    return answer(await this.client.rpc("story_viewers", { s: id })) || [];
  },
  async laterMessages(chatId) {
    return answer(await this.client.from("later_messages").select("id, chat_id, body, send_at").eq("chat_id", chatId).order("send_at")) || [];
  },
  async sendLater(chatId, body, when) {
    answer(await this.client.from("later_messages").insert({ chat_id: chatId, body, send_at: when.toISOString() }));
  },
  async cancelLater(id) {
    answer(await this.client.from("later_messages").delete().eq("id", id));
  },
  async setPresence(presence) {
    answer(await this.client.from("profiles").update({ presence }).eq("id", currentUser.id));
  },
  async myPresence() {
    return answer(await this.client.rpc("my_presence")) || "online";
  },
  // Friends who are Busy or on Do not disturb: [{ id, presence }]
  async friendPresence() {
    return answer(await this.client.rpc("friend_presence")) || [];
  },
  // Your friends' banners: [{ id, banner }] (update 24)
  async friendBanners() {
    return answer(await this.client.rpc("friend_banners")) || [];
  },
  async setBanner(picture) {
    answer(await this.client.from("profiles").update({ banner: picture }).eq("id", currentUser.id));
  },
  // Works out your points and level again: { points, level }
  async updateMyLevel() {
    const rows = answer(await this.client.rpc("update_my_level")) || [];
    return rows[0] || null;
  },
  async closeFriends() {
    return (answer(await this.client.from("close_friends").select("friend")) || []).map((r) => r.friend);
  },
  async setCloseFriend(friendId, close) {
    if (close) answer(await this.client.from("close_friends").insert({ friend: friendId }));
    else answer(await this.client.from("close_friends").delete().eq("owner", currentUser.id).eq("friend", friendId));
  },
  async myStickers() {
    return answer(await this.client.from("my_stickers").select("id, picture").order("created_at", { ascending: false })) || [];
  },
  async addSticker(picture) {
    answer(await this.client.from("my_stickers").insert({ picture }));
  },
  async removeSticker(id) {
    answer(await this.client.from("my_stickers").delete().eq("id", id));
  },
  async makeFamilyCode() {
    return answer(await this.client.rpc("make_family_code"));
  },
  async linkChild(code) {
    return answer(await this.client.rpc("link_child", { family_code: code }));
  },
  async myFamily() {
    return answer(await this.client.rpc("my_family")) || [];
  },
  async familyChild(childId) {
    return answer(await this.client.rpc("family_child", { child_id: childId }));
  },
  async setFamilyRules(childId, rules) {
    answer(await this.client.rpc("set_family_rules", { child_id: childId, breaks: rules.breakAfter, quiet_on: rules.quiet, quiet_start: rules.quietFrom, quiet_end: rules.quietTo }));
  },
  async myFamilyRules() {
    return answer(await this.client.rpc("my_family_rules"));
  },
  async unlinkChild(childId) {
    answer(await this.client.rpc("unlink_child", { child_id: childId }));
  },
  async addUsage(day, minutes) {
    answer(await this.client.rpc("add_usage", { on_day: day, more: minutes }));
  },
  // ----- Update 21: blocked words, friend suggestions, comics, requests -----
  async modWords() {
    return (answer(await this.client.rpc("mod_words")) || []).map((r) => (typeof r === "string" ? r : r.mod_words));
  },
  async modAddWord(word) {
    answer(await this.client.rpc("mod_add_word", { new_word: word }));
  },
  async modRemoveWord(word) {
    answer(await this.client.rpc("mod_remove_word", { old_word: word }));
  },
  // Friends of your friends: [{ id, username, display_name, avatar, mutual }]
  async friendSuggestions() {
    return answer(await this.client.rpc("friend_suggestions")) || [];
  },
  async myComics() {
    return answer(await this.client.rpc("my_comics")) || [];
  },
  async comicStrip(comicId) {
    return answer(await this.client.rpc("comic_strip", { c: comicId })) || [];
  },
  async startComic(title, panels, people) {
    return answer(await this.client.rpc("start_comic", { comic_title: title, panels, people }));
  },
  async drawComicPanel(comicId, panel, picture) {
    answer(await this.client.rpc("draw_comic_panel", { c: comicId, panel, panel_picture: picture }));
  },
  async deleteComic(comicId) {
    answer(await this.client.rpc("delete_comic", { c: comicId }));
  },
  async myRequests() {
    return answer(await this.client.rpc("my_requests")) || [];
  },
  async askForDrawing(friendId, what) {
    return answer(await this.client.rpc("ask_for_drawing", { friend: friendId, what }));
  },
  async answerRequest(requestId, picture) {
    answer(await this.client.rpc("answer_request", { request: requestId, answer_picture: picture }));
  },
  async removeRequest(requestId) {
    answer(await this.client.rpc("remove_request", { request: requestId }));
  },
  // The moderator page (update 20): every report, warnings and blocks
  async modReports() {
    return answer(await this.client.rpc("mod_reports")) || [];
  },
  async modHandled(reportId, done) {
    answer(await this.client.rpc("mod_handled", { report_id: reportId, done }));
  },
  async modWarn(personId, words) {
    answer(await this.client.rpc("mod_warn", { person: personId, words }));
  },
  // days = null: until you unblock them
  async modBlock(personId, days) {
    answer(await this.client.rpc("mod_block", { person: personId, days }));
  },
  // Your warnings you haven't seen yet, newest first
  async myWarnings() {
    return answer(await this.client.from("warnings").select("id, words, created_at").eq("user_id", currentUser.id).eq("seen", false).order("created_at", { ascending: false })) || [];
  },
  async warningsSeen() {
    answer(await this.client.rpc("warnings_seen"));
  },
  async adminUnblock(personId) {
    answer(await this.client.rpc("admin_unblock", { person: personId }));
  },
  async adminAlertsSeen() {
    answer(await this.client.rpc("admin_alerts_seen"));
  },
  // The weekly challenge (update 14)
  async challengeBoard(week) {
    return answer(await this.client.rpc("challenge_board", { which_week: week || null })) || [];
  },
  async enterChallenge(title, picture) {
    answer(await this.client.rpc("enter_challenge", { entry_title: title, entry_picture: picture }));
  },
  async voteFor(entryId) {
    answer(await this.client.rpc("vote_for", { entry: entryId }));
  },
  async takeOutEntry() {
    answer(await this.client.from("challenge_entries").delete().eq("author", currentUser.id));
  },
  // Report someone (and maybe one of their messages): update 14
  async report(personId, messageId, reason, details) {
    answer(await this.client.rpc("report", { person: personId, message: messageId, why: reason, more: details }));
  },
  async blockUser(personId) {
    answer(await this.client.rpc("block_user", { person: personId }));
  },
  async unblockUser(personId) {
    answer(
      await this.client
        .from("blocks")
        .delete()
        .eq("blocker", currentUser.id)
        .eq("blocked", personId),
    );
  },
  async myBlocked() {
    return answer(await this.client.rpc("my_blocked"));
  },
  // Your private names for people: { personId: "nickname" }
  async myNicknames() {
    const rows = answer(
      await this.client.from("nicknames").select("target, nickname"),
    );
    const names = {};
    for (const row of rows) names[row.target] = row.nickname;
    return names;
  },
  // nickname = null removes it
  async setNickname(personId, nickname) {
    if (nickname === null) {
      answer(
        await this.client
          .from("nicknames")
          .delete()
          .eq("owner", currentUser.id)
          .eq("target", personId),
      );
    } else {
      answer(
        await this.client
          .from("nicknames")
          .upsert({ owner: currentUser.id, target: personId, nickname }),
      );
    }
  },

  // ----- Chats -----
  async myChats() {
    return answer(await this.client.rpc("my_chats"));
  },
  // A group's description (anyone in the group can change it)
  async setChatDescription(chatId, words) {
    answer(await this.client.rpc("set_chat_description", { chat: chatId, words }));
  },
  async startDirectChat(friendId) {
    return answer(
      await this.client.rpc("start_direct_chat", { friend: friendId }),
    );
  },
  async createGroup(name, friendIds) {
    return answer(
      await this.client.rpc("create_group_chat", {
        chat_name: name,
        friend_ids: friendIds,
      }),
    );
  },
  async addToGroup(chatId, friendId) {
    answer(
      await this.client.rpc("add_to_group", {
        chat: chatId,
        friend: friendId,
      }),
    );
  },
  async leaveGroup(chatId) {
    answer(await this.client.rpc("leave_group", { chat: chatId }));
  },
  async deleteChat(chatId) {
    answer(await this.client.rpc("delete_chat", { chat: chatId }));
  },
  // The newest 100 messages, oldest first
  async messages(chatId) {
    const rows = answer(
      await this.client
        .from("messages")
        .select("*") // (every column: so newer ones, like reply_to, come too)
        .eq("chat_id", chatId)
        .order("id", { ascending: false })
        .limit(100),
    );
    return rows.reverse();
  },
  // file = { path, kind } of an uploaded photo or video (or null)
  // replyTo = the message it answers (or nothing)
  // forwarded: passed on from another chat (update 25)
  async sendMessage(chatId, body, file, replyTo, forwarded) {
    const message = { chat_id: chatId, body };
    if (replyTo) message.reply_to = replyTo; // (only when replying: needs update 8)
    if (forwarded) message.forwarded = true;
    if (file) {
      message.file_path = file.path;
      message.file_kind = file.kind;
    }
    const rows = answer(
      await this.client.from("messages").insert(message).select(),
    );
    return rows[0];
  },
  // Search your messages (only chats you're in: the database checks)
  async searchMessages(words) {
    // (so % and _ are just letters, not "anything")
    const safe = words.replace(/[\\%_]/g, (c) => "\\" + c);
    return answer(
      await this.client
        .from("messages")
        .select("id, chat_id, sender, body, created_at")
        .ilike("body", "%" + safe + "%")
        .order("id", { ascending: false })
        .limit(30),
    );
  },
  // Reactions (👍 ❤️ 😂 😮 😢 🎉) on messages (needs update 8)
  async listReactions(messageIds) {
    if (messageIds.length === 0) return [];
    return answer(
      await this.client.from("message_reactions").select("message_id, user_id, emoji").in("message_id", messageIds),
    );
  },
  async addReaction(messageId, emoji) {
    answer(await this.client.from("message_reactions").insert({ message_id: messageId, emoji }));
  },
  async removeReaction(messageId, emoji) {
    answer(
      await this.client
        .from("message_reactions")
        .delete()
        .eq("message_id", messageId)
        .eq("emoji", emoji)
        .eq("user_id", currentUser.id),
    );
  },
  // ----- Pinned messages and polls (update 20) -----
  // The chat's pinned message's id (or null)
  async pinnedMessage(chatId) {
    const rows = answer(await this.client.from("chats").select("pinned_message").eq("id", chatId));
    return rows && rows[0] ? rows[0].pinned_message : null;
  },
  async pinMessage(chatId, messageId) {
    answer(await this.client.rpc("pin_message", { chat: chatId, message: messageId }));
  },
  // Ask a question: gives back the poll's message
  async newPoll(chatId, question, choices) {
    const id = answer(await this.client.rpc("new_poll", { chat: chatId, question, choices }));
    const rows = answer(await this.client.from("messages").select("*").eq("id", id));
    return rows[0];
  },
  // The polls for these messages: [{ message_id, question, choices, votes: [{ user_id, choice }] }]
  async listPolls(messageIds) {
    if (!messageIds.length) return [];
    const polls = answer(await this.client.from("polls").select("message_id, question, choices").in("message_id", messageIds)) || [];
    const votes = answer(await this.client.from("poll_votes").select("message_id, user_id, choice").in("message_id", messageIds)) || [];
    return polls.map((p) => ({ ...p, votes: votes.filter((v) => v.message_id === p.message_id) }));
  },
  // Vote (choice = null takes your vote back)
  async votePoll(messageId, choice) {
    answer(await this.client.rpc("vote_poll", { message: messageId, pick: choice }));
  },
  async unsendMessage(messageId) {
    answer(
      await this.client.from("messages").delete().eq("id", messageId),
    );
  },
  async markRead(chatId) {
    answer(await this.client.rpc("mark_read", { chat: chatId }));
  },
  // "My device has got this chat's messages" (for "Delivered")
  // "I'm here" (every minute while Sunrise is open) / "I'm leaving"
  async iAmOnline() {
    answer(await this.client.rpc("i_am_online"));
  },
  async iAmOffline() {
    answer(await this.client.rpc("i_am_offline"));
  },
  async markDelivered(chatId) {
    answer(await this.client.rpc("mark_delivered", { chat: chatId }));
  },
  async setMuted(chatId, mute) {
    answer(await this.client.rpc("set_muted", { chat: chatId, mute }));
  },
  async editMessage(messageId, body) {
    answer(
      await this.client.rpc("edit_message", {
        message: messageId,
        new_body: body,
      }),
    );
  },

  // ----- Chat photos and videos (Supabase Storage) -----
  // Each chat's files are in a folder named after the chat
  async uploadChatFile(chatId, file, ending) {
    const path = chatId + "/" + newDrawingId() + "." + ending;
    answer(
      await this.client.storage
        .from("chat-files")
        .upload(path, file, { contentType: file.type }),
    );
    return path;
  },
  // Download a chat file (gives back the file itself)
  async downloadChatFile(path) {
    return answer(
      await this.client.storage.from("chat-files").download(path),
    );
  },
  // "I've got this photo or video now". Gives back true when everyone
  // in the chat has it, so it can be deleted from the server
  async fileReceived(messageId) {
    return answer(
      await this.client.rpc("file_received", { message: messageId }),
    );
  },
  // A web address for a file, that works for an hour
  async chatFileAddress(path) {
    const data = answer(
      await this.client.storage
        .from("chat-files")
        .createSignedUrl(path, 3600),
    );
    return data.signedUrl;
  },
  async removeChatFiles(paths) {
    if (paths.length === 0) return;
    answer(await this.client.storage.from("chat-files").remove(paths));
  },
  // A chat's photos and videos that are over 7 days old (their
  // messages have been deleted, so the files aren't needed any more)
  async oldChatFiles(chatId) {
    const files = answer(
      await this.client.storage
        .from("chat-files")
        .list(chatId, { limit: 1000 }),
    );
    const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    return files
      .filter(function (file) {
        return file.created_at && new Date(file.created_at).getTime() < weekAgo;
      })
      .map(function (file) {
        return chatId + "/" + file.name;
      });
  },
  // Every file in a chat's folder (to delete them with the chat)
  async chatFiles(chatId) {
    const files = answer(
      await this.client.storage
        .from("chat-files")
        .list(chatId, { limit: 1000 }),
    );
    return files.map(function (file) {
      return chatId + "/" + file.name;
    });
  },

  // Live updates: the server tells us straight away about new and
  // unsent messages, friend requests, chats and shared drawings.
  // Gives back a function that stops listening.
  listen(handlers) {
    const channel = this.client
      .channel("drawlab-live")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages" },
        function (change) {
          handlers.message(change.new);
        },
      )
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "messages" },
        function (change) {
          handlers.unsent(change.old);
        },
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "friendships" },
        handlers.friendship,
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "friendships" },
        handlers.friendship,
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "messages" },
        function (change) {
          handlers.edited(change.new);
        },
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "chat_members" },
        handlers.chatMember,
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "chat_members" },
        handlers.chatMember, // someone got or read messages
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "drawing_members" },
        handlers.share,
      )
      .subscribe(handlers.status);
    const client = this.client;
    return function () {
      client.removeChannel(channel);
    };
  },

  // ----- Fun: streaks and badges (update 10) -----
  // "I drew today" (today = the date where you are)
  async iDrewToday(day, challenge) {
    answer(await this.client.rpc("i_drew_today", { today: day, challenge }));
  },
  // Your numbers: messages sent, friends, the days you drew, your badges
  async myFunStats() {
    return answer(await this.client.rpc("my_fun_stats"));
  },
  async earnBadge(badge) {
    const { error } = await this.client.from("badges").insert({ badge });
    if (error && error.code !== "23505") throw error; // (23505 = you already have it)
  },

  // ----- Calls -----
  // The short notes two browsers swap to connect a call ("ring",
  // "answer", "ice"...). Only to a friend, in your 1-to-1 chat
  async sendCallSignal(chatId, receiver, callId, kind, data) {
    answer(
      await this.client.from("call_signals").insert({
        chat_id: chatId,
        receiver,
        call_id: callId,
        kind,
        data: data || null,
      }),
    );
  },
  // All the notes of one call, to you and from you (opening Sunrise from a
  // call notification: the call started before Sunrise was listening).
  // (The database only gives you notes you sent or were sent)
  async callNotes(callId) {
    return answer(
      await this.client
        .from("call_signals")
        .select("id, chat_id, sender, receiver, call_id, kind, data, created_at")
        .eq("call_id", callId)
        .order("id"),
    );
  },
  // A friend's call ringing for you right now (the newest "ring" of the
  // last minute), or null
  async ringingCall() {
    const rows = answer(
      await this.client
        .from("call_signals")
        .select("call_id, created_at")
        .eq("receiver", currentUser.id)
        .eq("kind", "ring")
        .gt("created_at", new Date(Date.now() - 60000).toISOString())
        .order("id", { ascending: false })
        .limit(1),
    );
    return rows && rows[0] ? rows[0] : null;
  },
  // Hear call notes sent to you. (Its own channel: if the server doesn't
  // have calls yet, everything else still works)
  listenCalls(myId, onSignal) {
    const channel = this.client
      .channel("sunrise-calls")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "call_signals", filter: "receiver=eq." + myId },
        function (change) {
          onSignal(change.new);
        },
      )
      .subscribe();
    const client = this.client;
    return function () {
      client.removeChannel(channel);
    };
  },

  // ----- Comments on a drawing -----
  async listComments(drawingId) {
    return answer(
      await this.client
        .from("drawing_comments")
        .select("id, author, x, y, body, created_at")
        .eq("drawing_id", drawingId)
        .order("id"),
    );
  },
  async addComment(drawingId, x, y, body) {
    answer(await this.client.from("drawing_comments").insert({ drawing_id: drawingId, x, y, body }));
  },
  async deleteComment(id) {
    answer(await this.client.from("drawing_comments").delete().eq("id", id));
  },
  // ----- Version history -----
  async listVersions(drawingId) {
    return answer(
      await this.client
        .from("drawing_versions")
        .select("id, saved_by, thumbnail, created_at")
        .eq("drawing_id", drawingId)
        .order("id", { ascending: false }),
    );
  },
  async getVersion(id) {
    const rows = answer(
      await this.client.from("drawing_versions").select("state, pictures").eq("id", id),
    );
    return rows[0] || null;
  },
  async addVersion(record) {
    answer(await this.client.from("drawing_versions").insert(record));
  },

  // "Alex is typing…": a private channel for one chat. Only people in
  // the chat can join (the database checks). Gives back { send, stop }
  joinChat(chatId, handlers) {
    const client = this.client;
    const channel = client.channel("chat:" + chatId, {
      config: { private: true, broadcast: { self: false } },
    });
    channel
      .on("broadcast", { event: "typing" }, function (message) {
        handlers.typing(message.payload);
      })
      // "Reactions changed: load them again"
      .on("broadcast", { event: "reactions" }, function () {
        if (handlers.reactions) handlers.reactions();
      })
      // "The pin or a poll changed: load it again" (update 20)
      .on("broadcast", { event: "changed" }, function (message) {
        if (handlers.changed) handlers.changed(message.payload);
      })
      .subscribe();
    return {
      send(payload) {
        return channel.send({ type: "broadcast", event: "typing", payload });
      },
      sendReactionsChanged() {
        return channel.send({ type: "broadcast", event: "reactions", payload: {} });
      },
      sendChanged(what) {
        return channel.send({ type: "broadcast", event: "changed", payload: { what } });
      },
      stop() {
        client.removeChannel(channel);
      },
    };
  },

  // Games: a private channel for a chat, "game:<chat id>" (update 11).
  // Only people in the chat can join. Everyone says who they are
  // (presence), and sends game news to the others.
  //   handlers.news(payload) = something happened in the game
  //   handlers.people(list)  = who's here changed: [{ id, name }]
  //   handlers.status(text)  = "SUBSCRIBED", "CHANNEL_ERROR"...
  joinGame(chatId, me, handlers) {
    const client = this.client;
    const channel = client.channel("game:" + chatId, {
      config: { private: true, broadcast: { self: false }, presence: { key: me.id } },
    });
    channel
      .on("broadcast", { event: "g" }, function (message) {
        handlers.news(message.payload);
      })
      .on("presence", { event: "sync" }, function () {
        const here = [];
        for (const [id, list] of Object.entries(channel.presenceState()))
          here.push({ id, name: (list[0] && list[0].name) || "Someone", at: (list[0] && list[0].at) || 0, kind: (list[0] && list[0].kind) || "" });
        handlers.people(here);
      })
      .subscribe(function (status) {
        if (status === "SUBSCRIBED") channel.track({ name: me.name, at: me.at || Date.now(), kind: me.kind || "" });
        handlers.status(status);
      });
    return {
      send(payload) {
        return channel.send({ type: "broadcast", event: "g", payload });
      },
      stop() {
        client.removeChannel(channel);
      },
    };
  },

  // Drawing together: a private channel for one drawing. Only people
  // who can edit the drawing can join (the database checks).
  //   handlers.change(payload) = someone changed the drawing
  //   handlers.people(list)    = who has it open changed
  // Gives back { send(payload), stop() }
  joinDrawing(drawingId, me, handlers) {
    const client = this.client;
    const channel = client.channel("drawing:" + drawingId, {
      config: {
        private: true,
        broadcast: { self: false },
        presence: { key: me.id },
      },
    });
    channel
      .on("broadcast", { event: "change" }, function (message) {
        handlers.change(message.payload);
      })
      // Where a friend's pointer is (live cursors)
      .on("broadcast", { event: "cursor" }, function (message) {
        if (handlers.cursor) handlers.cursor(message.payload);
      })
      // "The comments changed, load them again"
      .on("broadcast", { event: "comments" }, function () {
        if (handlers.comments) handlers.comments();
      })
      .on("presence", { event: "sync" }, function () {
        const state = channel.presenceState();
        const people = [];
        for (const key in state) {
          if (key !== me.id && state[key][0]) people.push(state[key][0]);
        }
        handlers.people(people);
      })
      .subscribe(function (status) {
        // (at: when they opened it, for Maker: the first one changes it, the others watch)
        if (status === "SUBSCRIBED")
          channel.track(Object.assign({ id: me.id, name: me.displayName }, me.at ? { at: me.at } : {}));
        handlers.status(status);
      });
    return {
      send(payload) {
        return channel.send({
          type: "broadcast",
          event: "change",
          payload,
        });
      },
      sendCursor(payload) {
        return channel.send({ type: "broadcast", event: "cursor", payload });
      },
      sendCommentsChanged() {
        return channel.send({ type: "broadcast", event: "comments", payload: {} });
      },
      stop() {
        client.removeChannel(channel);
      },
    };
  },
};

// Turn the server's problems into words a person understands
function friendlyError(problem) {
  const text = String((problem && problem.message) || problem);
  // Our own messages from supabase/setup.sql are already friendly
  if (/^(You |Too many messages|Group|Pick |Not logged in|Only |Sorry|Photos can|Videos can|Upload the|This drawing has)/.test(text))
    return text;
  if (/already has 10 chats/.test(text)) return text;
  // (coins, quests and the shop: update 31)
  if (/^(Not enough coins|That isn't in the shop|That's from the shop|Not done yet|No such quest|Sign in first)/.test(text)) return text;
  // (the farm: update 38's own words, already kind)
  if (/^(Slow down|Not enough farm gold|Not enough gems|That one isn't waiting|Your |Choose |Those seeds|There are no seeds|There's nothing like that|That task isn't done|The farm can't|Buy 1 to 99|Tricks open|That request isn't right|Please sign in|That farm isn't open|They haven't|You've thanked|You've put a|Open your own farm|You can't visit|You can pick|Nothing's growing|Tricks only|That crop has had|That's 3 tricks|That's all your tricks|That isn't one of your friends|You haven't got that dog|You've got that dog|The third dog|You need a dog|Dog food|Picking and tricks aren't ready|Inviting isn't ready|They've a farm already|You've invited them already|That's 20 invites waiting|You can play tricks|You can get |Rare seeds are for|That collection isn't|Precious crops are only|Giant crops are only|Not enough golden beans|You can buy |You have the big bed|Giant seeds|You have a |Choose 1 to 25|You've had that collection|Every plot has the best soil|Blue crystal soil|Purple crystal soil|Fast fertiliser goes|Friends' farms aren't ready|Finish its challenge first|Special plants are only|There's no special plant|You've taken this plant's gift|The paddock |Get the paddock first|There's no animal like that|Your ranch has all|That isn't one of your animals|Choose a name from the list|That animal isn't|Buy 1 to 20 bales|Grass seeds come|Grass is for your animals|A bigger shelter comes|A hay barn comes|A second shelter comes|Not enough acorns|The merchant is away|The merchant hasn't that|You have a rare seed already|That's for the farm's testers|Testers' farms can't)/.test(text)) return text;
  if (/^The [a-z ]+ (comes from level \d+|is here now: buy it in the Merchant tab)\.$/.test(text)) return text; // (update 55: the wares)
  if (/^(Already brushed: |That animal isn't on their ranch\.|They haven't a paddock yet\.)/.test(text)) return text; // (update 57: friends on the ranch)
  if (/^Not enough [a-z ]+\.$/.test(text)) return text; // (update 89: an event's money by its own word, "Not enough moon lanterns.")
  if (/^The [a-z ]+ (is for an? [a-z]+|comes from the premium side's steps)\.$/.test(text)) return text; // (update 78's coats; 89's "an alpaca")
  if (/maximum allowed size|too large|Payload too large/i.test(text))
    return "That file is too big. Videos can be up to 5 MB.";
  if (/mime type/i.test(text))
    return "That kind of file can't be sent. Try a JPG or PNG photo, or an MP4 video.";
  // The server is missing something this version of Sunrise needs
  if (/Could not find the function|schema cache|does not exist/i.test(text))
    return "The server needs updating: run the newest update file (in supabase/updates) in Supabase (see docs/SETUP-ONLINE.md).";
  if (/fetch|network|Load failed/i.test(text))
    return "Can't reach the server. Check your internet connection.";
  if (/Invalid login credentials/i.test(text))
    return "Wrong username or password. (If you added an email to your account, log in with your email instead.)";
  if (/Email not confirmed/i.test(text))
    return "Please click the link in the email we sent you first, then log in.";
  if (/already registered|already been registered|email_exists/i.test(text))
    return "Another account already uses that email.";
  if (/invalid/i.test(text) && /email/i.test(text))
    return "That email doesn't look right. Check it and try again.";
  if (/Database error saving new user/i.test(text))
    return "That username is taken. Pick another.";
  if (/rate limit|too many/i.test(text))
    return "Too many tries. Wait a minute, then try again.";
  if (/row-level security/i.test(text))
    return "You're not allowed to do that. (Are you still friends?)";
  if (/JWT|session/i.test(text))
    return "You've been logged out. Please log in again.";
  if (/password/i.test(text)) return text; // like "Password should be..."
  return "Something went wrong: " + text;
}

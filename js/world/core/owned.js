// Sunrise World's core: your coins and what you own (update 31). Build, your
// look and the coins feature all ask here, so none of them depends on another.
// The server counts and pays: this only keeps what it said. (If update 31
// isn't on the server yet, there's nothing: no coins, and everything is free.)
// The data is World's shared state (state.owned; the old name: worldCoins):
//   { coins, owned: Set of ids, shop: [{ id, kind, name, price }], board: [quests] }
// Things earned by play (decision 0012; docs/design/CORE_EARNED_THINGS_PRD.md): a registry entry marked
// `"earned": "<feature>"` with `"from": "<where, in words>"` is locked until the server says you have it (`earned`, read
// on its own after the rest: a missing table (before its update) gives none, another failure keeps the last list; it
// never touches the coins, the Shop or their locks). Only a marked id is ever locked by it.
//   earnedFrom(id) → { feature, words } | null   earnedReady (a promise: the marks and the list read once)
//   refreshEarned() → reads the list again; says `owned:changed`

/**
 * @param {{ owned: any }} state World's state
 * @param {{ myCoins(): Promise<number>, myInventory(): Promise<string[]>, shopItems(): Promise<any[]>, questBoard(): Promise<any[]>, myEarned?(): Promise<string[]> }} server
 * @param {{ emit?: (name: string, detail?: any) => void, marks?: () => Promise<any[]> }} [earning] World's events, and the registry's items (the page's module loader: never a static import)
 */
export function createOwned(state, server, earning = {}) {
  /** @type {Map<string, { feature: string, words: string }>} */
  let marks = new Map(); // (registry id → where it's earned)
  /** @type {Set<string>} */
  let earned = new Set(); // (the earned things you have)
  let marksRead = false;
  let readyNow = null;
  let ready = new Promise((r) => (readyNow = r));
  const missingTable = (problem) => /schema cache|does not exist|PGRST20[0-9]|42P01|42883/i.test(String((problem && (problem.message || problem.code)) || problem));
  async function readMarks() {
    if (marksRead || !earning.marks) return;
    const items = await earning.marks();
    marks = new Map((items || []).filter((i) => i && i.earned && i.from).map((i) => [i.id, { feature: String(i.earned), words: String(i.from) }]));
    marksRead = true;
  }
  async function readEarned() {
    if (!server || !server.myEarned) return false;
    try {
      const ids = await server.myEarned();
      const next = new Set(ids || []);
      const changed = next.size !== earned.size || [...next].some((id) => !earned.has(id));
      earned = next;
      owned.earnedProblem = null;
      return changed;
    } catch (problem) {
      if (missingTable(problem)) {
        const changed = earned.size > 0;
        earned = new Set();
        return changed;
      }
      owned.earnedProblem = problem; // (the last list kept: still locked, never free)
      return false;
    }
  }
  // (the marks first, at once, beside the coins' calls: once they're read every earned thing is locked (the list not read
  // yet: none had), so Build may draw; then the list, and `owned:changed`)
  const ready_ = () => readyNow && (readyNow(), (readyNow = null));
  const startMarks = () =>
    readMarks().then(ready_, (problem) => {
      owned.earnedProblem = problem;
      ready_();
    });
  async function loadEarned(marksNow) {
    await marksNow;
    await readEarned();
    if (earning.emit) earning.emit("owned:changed", {});
  }
  const owned = {
    get data() {
      return state.owned;
    },
    /** @type {any} */ problem: null, // (the last load's error, if it failed)
    /** @type {any} */ earnedProblem: null, // (the earned list's or the marks' last error: their own, never `problem`)
    // Ask the server (nothing, if it can't say); then, on their own, the things earned by play
    async load() {
      const marksNow = startMarks();
      try {
        const [coins, ids, shop, board] = await Promise.all([server.myCoins(), server.myInventory(), server.shopItems(), server.questBoard()]);
        state.owned = { coins, owned: new Set(ids), shop, board };
        owned.problem = null;
      } catch (problem) {
        state.owned = null;
        owned.problem = problem; // (why: the coins feature says so, rather than the Shop just not being there)
      }
      await loadEarned(marksNow);
    },
    // (the marks and the earned list read once: Build draws its tray and hotbar after)
    get earnedReady() {
      return ready;
    },
    // Where an earned thing comes from (null: not one)
    earnedFrom: (id) => marks.get(id) || null,
    // The earned list read again (a feature gave one): `owned:changed` when it changed
    async refreshEarned() {
      if (await readEarned()) {
        if (earning.emit) earning.emit("owned:changed", {});
        return true;
      }
      return false;
    },
    // The quests again (true if it could)
    async refreshQuests() {
      if (!state.owned) return false;
      try {
        state.owned.board = await server.questBoard();
        return true;
      } catch (problem) {
        return false;
      }
    },
    // A thing the shop sells (null: not for sale, or no shop)
    item: (id) => (state.owned && state.owned.shop.find((s) => s.id === id)) || null,
    // Yours to use: not for sale, or bought; and not earned by play, or earned (only a marked id is locked by that)
    owns: (id) => (!owned.item(id) || state.owned.owned.has(id)) && (!marks.has(id) || earned.has(id)),
    // The coins the server just said you have (after a sale or a purchase: the server's answer, never worked out here)
    setCoins(n) {
      if (state.owned && Number.isFinite(n)) state.owned.coins = n;
    },
    // Quests done but not collected yet
    questsReady: () => (state.owned ? state.owned.board.filter((q) => q.progress >= q.goal && !q.claimed).length : 0),
  };
  return owned;
}

// Sunrise World's core: your coins and what you own (update 31). Build, your
// look and the coins feature all ask here, so none of them depends on another.
// The server counts and pays: this only keeps what it said. (If update 31
// isn't on the server yet, there's nothing: no coins, and everything is free.)
// The data is World's shared state (state.owned; the old name: worldCoins):
//   { coins, owned: Set of ids, shop: [{ id, kind, name, price }], board: [quests] }

/**
 * @param {{ owned: any }} state World's state
 * @param {{ myCoins(): Promise<number>, myInventory(): Promise<string[]>, shopItems(): Promise<any[]>, questBoard(): Promise<any[]> }} server
 */
export function createOwned(state, server) {
  const owned = {
    get data() {
      return state.owned;
    },
    /** @type {any} */ problem: null, // (the last load's error, if it failed)
    // Ask the server (nothing, if it can't say)
    async load() {
      try {
        const [coins, ids, shop, board] = await Promise.all([server.myCoins(), server.myInventory(), server.shopItems(), server.questBoard()]);
        state.owned = { coins, owned: new Set(ids), shop, board };
        owned.problem = null;
      } catch (problem) {
        state.owned = null;
        owned.problem = problem; // (why: the coins feature says so, rather than the Shop just not being there)
      }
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
    // Yours to use: not for sale, or bought
    owns: (id) => !owned.item(id) || state.owned.owned.has(id),
    // The coins the server just said you have (after a sale or a purchase: the server's answer, never worked out here)
    setCoins(n) {
      if (state.owned && Number.isFinite(n)) state.owned.coins = n;
    },
    // Quests done but not collected yet
    questsReady: () => (state.owned ? state.owned.board.filter((q) => q.progress >= q.goal && !q.claimed).length : 0),
  };
  return owned;
}

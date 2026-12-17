// Sunrise World's core: saving (docs/WORLD-ARCHITECTURE.md → Saved data).
// Only the pieces (16 × 16 tiles) that changed are saved, one at a time and
// carefully: if another device changed a piece since, the server says no and
// this says "clash" (the newest is then shown). Features never save pieces
// themselves: they change the 3D view and call game.save.soon().
// When everything is saved: the event "world:saved".

const SOON_MS = 1200; // (a moment after a change: many changes, one save)
const AGAIN_MS = 5000; // (it couldn't reach the server: try again)

/**
 * @param {any} game the game (game.world, game.shown, game.emit)
 * @param {any} server Sunrise's Server (addChunk, saveChunk)
 * @param {{ status?: (words: string) => void, problem?: (words: string) => void, friendly?: (problem: any) => string, clash?: (id: string) => Promise<void> | void }} [hooks] what to show; clash: show the newest (another device changed a piece)
 */
export function createSave(game, server, hooks) {
  const status = (hooks && hooks.status) || (() => {});
  const problem = (hooks && hooks.problem) || (() => {});
  const friendly = (hooks && hooks.friendly) || ((p) => String(p && p.message));
  let timer = null;
  let saving = null; // (a save going on: a Promise)

  const save = {
    // A change: save it in a moment
    soon() {
      status("Not saved yet…");
      clearTimeout(timer);
      timer = setTimeout(save.now, SOON_MS);
    },
    // Save now (however it started: now, or a moment after a change); → { clash, shown }.
    // A clash (another device changed a piece) while the same world is still on
    // screen: hooks.clash shows the newest, before this finishes; but not while
    // going somewhere (game.go: it takes the newest itself, with no second show
    // inside the first).
    async now() {
      clearTimeout(timer);
      if (saving) await saving;
      const shown = game.shown;
      const world = game.world;
      if (!shown || !world || !shown.changed()) return { clash: false, shown };
      if (game.map && game.map.preview) {
        // (a preview: changes stay while you're there, never saved)
        shown.takeChanges();
        status("Not saved (preview)");
        return { clash: false, shown };
      }
      const id = world.id;
      saving = (async function () {
        status("Saving…");
        let clash = false;
        let failed = false;
        let refused = false;
        for (const c of shown.takeChanges()) {
          try {
            // (a piece of the open land changed for the first time: added; the others: saved carefully)
            const done = c.fresh ? await server.addChunk(id, c.cx, c.cz, c.data) : await server.saveChunk(id, c.cx, c.cz, c.data, c.since);
            if (done && done.ok) shown.saved(c.cx, c.cz, done.updated_at);
            else clash = true;
          } catch (p) {
            if (c.fresh && /row-level security|check constraint/.test(String(p && p.message))) {
              // (too many changed pieces, or a server from before the big world: trying again won't help)
              problem("This piece can't be saved: your world keeps changes in up to 400 pieces of land (or the server needs update 34, supabase/updates/update-34-big-world.sql). Undo it, or build nearer your other things.");
              shown.unsaved(c.cx, c.cz);
              refused = true;
              continue;
            }
            if (/buy it first/.test(String(p && p.message))) {
              // (a shop thing that isn't yours: trying again won't help)
              problem(friendly(p) + " Undo it, or buy it (the coin button).");
              shown.unsaved(c.cx, c.cz);
              refused = true;
              continue;
            }
            failed = true;
            shown.unsaved(c.cx, c.cz);
          }
        }
        if (failed) {
          status("Not saved: trying again soon");
          clearTimeout(timer);
          timer = setTimeout(save.now, AGAIN_MS);
        } else if (refused) status("Not saved");
        else {
          status("Saved");
          game.emit("world:saved", {}); // (quests can be done by building; anyone else here: the new island)
        }
        return clash;
      })();
      const clash = await saving;
      saving = null;
      if (clash && game.shown === shown && !game.opening && hooks && hooks.clash) await hooks.clash(id);
      return { clash, shown };
    },
    // Leaving a world on screen: keep its pieces (with your changes) in game.world,
    // unless what comes next is the newest from the server (state.showingNewest)
    keep() {
      if (game.shown && game.world && !game.showingNewest) {
        const now = game.shown.allChunks();
        game.world.chunks = game.world.chunks.filter((c) => !now.some((n) => n.cx === c.cx && n.cz === c.cz)).concat(now);
      }
      game.showingNewest = false;
    },
  };
  return save;
}

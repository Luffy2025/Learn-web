// Sunrise World's core: events (docs/WORLD-ARCHITECTURE.md → Talking between parts).
// Only for news anyone may hear, in no particular order ("the map opened",
// "your look changed"). Anything that must happen in order goes through the
// lifecycle (open, close, tick, mode) instead.
// Every event is in the list below: a name that isn't is an error, not silence.
// A feature's listeners are taken away together (offOwner) when it closes.

export const EVENTS = Object.freeze([
  "map:opened", // { map }
  "map:closing", // { map }
  "mode:changed", // { mode }
  "piece:changed", // { cx, cz }
  "world:saved", // {}
  "look:changed", // { avatar }
  "people:changed", // { count }
  "thing:used", // { thing }
  "vehicle:left", // { e, from }: you got out of a boat or a go-kart (walk.js), here: e, where you got in: from
]);

export function createEvents() {
  const lists = new Map(); // event → [{ fn, owner }]
  const known = function (event) {
    if (!EVENTS.includes(event)) throw new Error("World has no event called " + JSON.stringify(event) + " (js/world/core/events.js)");
  };
  return {
    // Listen; owner: who's listening (a feature's name), so its listeners can go together
    on(event, fn, owner) {
      known(event);
      if (typeof fn !== "function") throw new Error("World event " + event + ": a listener must be a function");
      const entry = { fn, owner: owner || null };
      if (!lists.has(event)) lists.set(event, []);
      lists.get(event).push(entry);
      return function off() {
        const list = lists.get(event);
        const i = list ? list.indexOf(entry) : -1;
        if (i >= 0) list.splice(i, 1);
      };
    },
    // Tell everyone listening. One listener going wrong doesn't stop the others.
    emit(event, data) {
      known(event);
      for (const entry of (lists.get(event) || []).slice()) {
        try {
          entry.fn(data);
        } catch (problem) {
          console.error("World event " + event + (entry.owner ? " (" + entry.owner + ")" : "") + ":", problem);
        }
      }
    },
    // Take away all of one owner's listeners (when a feature closes)
    offOwner(owner) {
      for (const list of lists.values())
        for (let i = list.length - 1; i >= 0; i--) if (list[i].owner === owner) list.splice(i, 1);
    },
    // How many are listening (for checks, and to spot leaks)
    count(event) {
      if (event) return (lists.get(event) || []).length;
      let n = 0;
      for (const list of lists.values()) n += list.length;
      return n;
    },
  };
}

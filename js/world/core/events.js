// Sunrise World's core: events (docs/WORLD-ARCHITECTURE.md → Talking between parts;
// docs/decisions/0006-broadcasts-are-events-requests-are-asks.md).
// Only for news anyone may hear ("the map opened", "your look changed"):
// nobody answers, and no listener depends on another's order. Anything that
// must happen in order goes through the lifecycle (open, close, tick, mode);
// a request that needs an answer is game.ask(name).method().
//
// How emitting works: the listeners run now, in the order they were added,
// each in its own try (one that goes wrong doesn't stop the others); an emit
// from inside a listener runs at once too (no queue: nothing in World emits in
// a loop). Set `events.trace = true` (game.events.trace) to log each event and
// how many heard it. A feature's listeners are taken away together when it
// closes. An event that describes something that stays true (the mode, who's
// here) has a value to read too, so a feature that opens late reads that.
//
// The catalogue: every event and its data. A name that isn't here is an error.

/** @typedef {{ map: any }} MapNews the map (a description, maps/*.js) */
/** @typedef {{ mode: string }} ModeNews "play" or "build" (to read: game.mode) */
/** @typedef {{ avatar: any }} LookNews your new look (features/look) */
/** @typedef {{ people: any[] }} PeopleNews who's here now (features/together; to read: game.ask("together").peopleHere()) */
/** @typedef {{ use: any }} UseNews the thing near you that you used (core/screen.js; one listener: features/adventures) */
/** @typedef {{ e: any, from: any }} VehicleNews you got out of a boat or a go-kart: here (e), where you got in (from) */
/** @typedef {{ away: boolean, back: string | null, now?: string }} TripNews your pet's trip (the farm's stage 6a1): away or not, back when (the server's clock), its now (features/garden on a send, a homecoming or the testers' time; features/pets when its own read or timer flips it; to read: game.ask("pets").away()) */

export const EVENTS = Object.freeze([
  "map:opened", // MapNews: a map opened and you're there (after the features opened)
  "map:closing", // MapNews: the map is going (before the features close)
  "mode:changed", // ModeNews: play ⇄ build (after each open feature's mode hook)
  "world:saved", // {}: your changes were saved (quests can be done by building; the others here: the newest)
  "look:changed", // LookNews (each change, while you choose)
  "look:saved", // LookNews: your new look is saved (features/together: the others here see it)
  "people:changed", // PeopleNews
  "thing:used", // UseNews
  "vehicle:left", // VehicleNews
  "owned:changed", // {}: your coins or what you own changed (features/coins; the core: things earned by play read: the Build tray's and hotbar's locks)
  "quests:changed", // {}: this island's quests changed (features/adventures: the quest list redraws)
  "models:changed", // {}: one of your own models was saved or deleted (features/model-maker: Build's Models tray)
  "trip:changed", // TripNews: your pet went on a trip or came home (features/pets: no pet out while it's away; together: the others see none)
]);

export function createEvents() {
  const lists = new Map(); // event → [{ fn, owner }]
  /** @type {any} */
  let events;
  const known = function (event) {
    if (!EVENTS.includes(event)) throw new Error("World has no event called " + JSON.stringify(event) + " (js/world/core/events.js)");
  };
  events = {
    trace: false, // (true: each event logged, with how many heard it)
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
      const list = (lists.get(event) || []).slice();
      if (events.trace) console.log("World event " + event, data, "→ " + list.length + " heard it" + (list.length ? " (" + list.map((e) => e.owner || "the core").join(", ") + ")" : ""));
      for (const entry of list) {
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
  return events;
}

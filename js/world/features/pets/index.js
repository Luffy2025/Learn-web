// Sunrise World's feature: your pet, following you about (the first feature
// in the feature shape: docs/WORLD-ARCHITECTURE.md → Features). Which pet is
// part of your look (look.pet); its 3D model is shared with Together, which
// shows other people's pets (people/pet-model.js).
// Stage 6a1 (the farm's pet trips): while your pet's away on a trip, no pet
// follows you anywhere: it asks the server itself when each map opens
// (Server.farmTripNow: the farm runs only on your home island), hears
// trip:changed from the farm, and sees it home at its back time.
import { makePet } from "../../people/pet-model.js";

let pet = null; // (your pet while it's out, else null)
let trip = { away: false, back: null, offset: 0 }; // (your pet's trip as last known: away, back when (the server's clock))
let tripTimer = null;
let tripFor = null; // (whose: a new user starts afresh)
let tripNews = 0; // (each piece of news counted: a read begun before the latest news is dropped, never undoing it)

// Your pet out (or a different one): the one in your look, or kind if given; none while it's away on a trip
function start(game, kind) {
  stop();
  if (!game.shown || !game.me || trip.away) return;
  const want = kind === undefined ? game.me.avatar().look().pet : kind;
  if (!want) return;
  pet = makePet(want);
  game.shown.view.scene.add(pet.object);
}
function stop() {
  if (pet) pet.stop();
  pet = null;
}
// (the trip's state set: the pet hidden or shown; its back time watched; told: World hears it (only when its own read or
// timer flips it: the farm's news is heard, never sent back))
function setTrip(game, news, tell) {
  tripNews++;
  const was = trip.away;
  const offset = news.now ? Date.parse(news.now) - Date.now() : trip.offset;
  trip = { away: Boolean(news.away), back: news.away ? news.back : null, offset };
  clearTimeout(tripTimer);
  tripTimer = null;
  if (trip.away && trip.back) {
    const ms = Date.parse(trip.back) - offset - Date.now();
    tripTimer = setTimeout(() => setTrip(game, { away: false, back: null }, true), Math.max(0, Math.min(ms, 2147483000)) + 500);
  }
  if (was !== trip.away) {
    start(game);
    if (tell) game.emit("trip:changed", { away: trip.away, back: trip.back });
  }
}
async function readTrip(game) {
  const S = game.app && game.app.Server;
  const me = typeof currentUser !== "undefined" && currentUser ? currentUser.id : null; // (the page's signed-in person, as Together reads it)
  if (me !== tripFor) (tripFor = me), setTrip(game, { away: false, back: null }, false);
  if (!S || typeof S.farmTripNow !== "function" || !me) return;
  const asked = tripNews;
  try {
    const t = await S.farmTripNow();
    if (tripFor !== me || asked !== tripNews) return; // (another user since, or newer news: this answer's stale)
    setTrip(game, { away: Boolean(t && t.away), back: t && t.away ? t.back_at : null, now: t && t.now }, true);
  } catch (problem) {
    // (no farm, a server before update 63, no connection: what was known kept)
  }
}
// ("Away on a trip: back about 6:10 pm", "back tomorrow about 7:00 am": as the farm's grow.js tripWords says it (a Node
// check), for Your look)
export function awayWords(backMs, nowMs, off = 0) {
  const round = Math.round(backMs / 600000) * 600000;
  const shown = round - off;
  const time = new Date(shown).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  const day = (x) => Math.floor((x - new Date(x).getTimezoneOffset() * 60000) / 86400000);
  const d = day(round) - day(nowMs);
  return "Away on a trip: back " + (d <= 0 ? "about " + time : d === 1 ? "tomorrow about " + time : new Date(shown).toLocaleDateString([], { weekday: "long" }) + " about " + time);
}

export default {
  name: "pets",
  // (on every map: it goes where you go)
  open(game) {
    start(game);
    readTrip(game);
    // (you picked another pet, or none: never while it's away)
    game.on("look:changed", ({ avatar }) => {
      if (!trip.away) start(game, avatar && avatar.pet);
    });
    game.on("trip:changed", (news) => setTrip(game, news, false)); // (the farm's news: sent, home, the testers' time)
  },
  tick(game, dt) {
    if (!pet || !game.me || !game.shown) return;
    const s = game.me.spot();
    pet.tick(dt || 0, { x: s.x, y: s.y, z: s.z, face: s.face, sitting: s.mode !== "move" }, game.shown.groundAt);
  },
  close() {
    stop();
    clearTimeout(tripTimer);
    tripTimer = null;
  },
  // (stage 6a1: your pet away on a trip? { away, back, words } (Your look and Together ask))
  away() {
    const nowMs = Date.now() + trip.offset;
    return { away: trip.away, back: trip.back, words: trip.away && trip.back ? awayWords(Date.parse(trip.back), nowMs, trip.offset) : "" };
  },
  // (your pet now: the tests read it as worldPet, through core/compat.js)
  get pet() {
    return pet;
  },
};

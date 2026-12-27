// Sunrise World: the farm window's Trips place (docs/design/GARDEN_FARM_PRD.md, "The contract: stage 6", 6a1): your
// pet (your farm's home island's, from Your look) sent travelling with a bag packed from your warehouse; away, its words
// (no countdown); the album of the postcards it has found; stage 6c1: Swaps (spare postcards swapped with real friends). The farm window's own module (it opens from the Dashboard
// too): its kit from panels.js (button, say, run), its server calls from the context (tripSend, tripHome, album).
//   tripsPanel(box, ctx, kit)
import * as G from "./grow.js";

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
};
// (what's chosen, kept while the window is open: the length, the bag, the tab)
const chosen = { length: "day", bag: null, bagFor: "", tab: "trip", album: null, shelf: null, shelfFailed: false, albumFailed: false, focusLength: false, at: null, focus: null };
// (stage 6c1: the Swaps tab's reads and what's chosen in it: read when the tab opens and again after each step)
const swap = { list: null, friends: null, failed: false, reading: false, stale: false, after: null, view: null, friend: null, spares: null, sparesFor: null, sparesFailed: false, sparesReading: false, give: null, take: null };
// (stage 6c2: trips together: Go's friends (read when a long trip's chosen), the friend chosen, the together postcards
// (read with the album))
const tog = { friends: null, reading: false, failed: false, friend: null, list: null };
const forgetTogether = () => Object.assign(tog, { friends: null, reading: false, failed: false, friend: null, list: null });
const forgetSwaps = () => Object.assign(swap, { list: null, friends: null, failed: false, reading: false, stale: false, after: null, view: null, friend: null, spares: null, sparesFor: null, sparesFailed: false, sparesReading: false, give: null, take: null });
// (after a redraw (drawn at once): focus on what was pressed, or what it opened, found by its selector)
const focusAgain = () => {
  const sel = chosen.focus;
  chosen.focus = null;
  const b = sel ? /** @type {HTMLElement} */ (document.querySelector("#worldFarm " + sel)) : null;
  if (b) b.focus();
};
// (each length's words in Go's question)
const BACK_WORDS = { short: "it's back in a couple of hours", night: "it's away overnight", day: "it's away about a day" };
// (opened at a tab: "album", "swaps" (stage 6c1) or "trip")
export function setTripsTab(t) {
  chosen.tab = t === "album" || t === "swaps" ? t : "trip";
  chosen.album = null;
  chosen.shelf = null;
  chosen.shelfFailed = false;
  chosen.albumFailed = false;
  chosen.at = null;
  forgetSwaps();
  forgetTogether();
}
export function forgetTrips() {
  chosen.length = "day";
  chosen.bag = null;
  chosen.bagFor = "";
  chosen.tab = "trip";
  chosen.album = null;
  chosen.shelf = null;
  chosen.albumFailed = false;
  forgetSwaps();
  forgetTogether();
}
const nameOf = (ctx, item) => {
  const it = G.itemOf(item);
  if (!it) return item;
  const rows = ctx.state().rows;
  if (it.kind === "goods") {
    const k = (rows.kinds || []).find((x) => x.good === "goods." + it.good);
    return k ? k.good_name : it.good;
  }
  const c = (rows.crops || []).find((x) => x.id === it.crop);
  return c ? c.name : item;
};
const placeName = (rows, id) => ((rows.places || []).find((p) => p.id === id) || {}).name || "a faraway place";
const petPic = (ctx, kind) => {
  const img = /** @type {HTMLImageElement} */ (el("img", "farmTripPet"));
  img.alt = "";
  img.setAttribute("aria-hidden", "true");
  const src = ctx.picture ? ctx.picture("pets/" + (G.PET_WORDS[kind] ? kind : "cat") + ".webp") : null;
  if (src) img.src = src;
  else img.hidden = true;
  return img;
};

export function tripsPanel(box, ctx, kit) {
  const s = ctx.state();
  const rows = s.rows;
  const data = s.data;
  const trip = data.trip || {};
  const out = trip.out;
  const now = ctx.now();
  // (the tabs: your pet's trip, the album; stage 6c1: Swaps once update 67's there, its offers waiting counted)
  const swaps = G.hasSwaps(data);
  if (chosen.tab === "swaps" && !swaps) chosen.tab = "trip";
  const waiting = swaps ? Number(trip.swaps_waiting || 0) : 0;
  const tabs = el("div", "farmTripTabs");
  tabs.setAttribute("role", "group");
  tabs.setAttribute("aria-label", "Trips");
  for (const [k, words] of [["trip", "Your pet's trip"], ["album", "The album"]].concat(swaps ? [["swaps", waiting ? "Swaps (" + waiting + ")" : "Swaps"]] : [])) {
    const b = kit.button(words, () => {
      chosen.tab = k;
      kit.redraw();
    }, "farmTripTab");
    b.dataset.tab = k; // (its own focus key: panels.js's keyOf)
    b.setAttribute("aria-pressed", String(chosen.tab === k));
    tabs.append(b);
  }
  box.append(tabs);
  if (chosen.tab === "album") return album(box, ctx, kit);
  if (chosen.tab === "swaps") return swapsTab(box, ctx, kit);
  if (data.farm.level < G.TRIP.level) {
    box.append(el("p", "farmEmpty", G.hasFood(data) ? "Trips open at level " + G.TRIP.level + ": your pet travels on travel berries, and brings back postcards and farm gold." : "Trips open at level " + G.TRIP.level + ": your pet goes travelling with snacks from your farm, and sends you postcards."));
    return;
  }
  if (!trip.pet && !(out && !out.home)) {
    const p = el("p", "farmEmpty", "Choose a cat, a dog or a bunny in Your look: it's the one that goes travelling.");
    box.append(p);
    // (Your look only on your home island in World: its look is the one that goes; elsewhere, where it is)
    if (ctx.openLook && ctx.canOpenLook && ctx.canOpenLook()) box.append(kit.button("Your look", () => ctx.openLook(), "farmTripLook"));
    else box.append(el("p", "farmItemNote", "Your look is on your home island in Sunrise World (its Avatar button)."));
    return;
  }
  // (away: where and till when; it comes home by itself)
  if (out && !out.home && Date.parse(out.back_at) > now) {
    const head = el("div", "farmTripHead");
    head.append(petPic(ctx, out.pet), el("p", "farmTripAway", G.tripWords(out, now, rows.places, now - Date.now())));
    box.append(head);
    // (stage 6c2: with a friend's pet, or a friend invited)
    if (G.hasTogether(data) && out.with) box.append(el("p", "farmItemNote farmTripWith", G.awayWithWords(out.pet, placeName(rows, out.place), out.with.name, out.with.pet)));
    else if (G.hasTogether(data) && out.invited) box.append(el("p", "farmItemNote farmTripWith", G.invitedWords(out.invited.name)));
    box.append(el("p", "farmItemNote", G.hasFood(data) ? "It'll be home by itself, however late you come, with everything it found." : "It'll be home by itself, however late you come. Its postcards wait for you here."));
    if (!G.hasFood(data) && out.found && out.found.length) box.append(el("p", "farmItemNote", out.found.length === 1 ? "A postcard's come already: it's in the album." : out.found.length + " postcards have come already: they're in the album."));
    // (stage 6b2: seed packets come by mail too: said here, as the postcards are)
    const packets = G.hasFood(data) ? [] : G.packetWords(rows, out.seeds || []); // (stage 6t: nothing by mail)
    if (packets.length) box.append(el("p", "farmItemNote", packets.join(" and ").replace(/^a/, "A") + (packets.length === 1 && /^a /.test(packets[0]) ? " has" : " have") + " come already: with your seeds."));
    return;
  }
  // (back, not yet welcomed home: the farm window's card does it, by itself)
  if (out && !out.home) {
    box.append(el("p", "farmTripAway", G.backWords(out.pet, placeName(rows, out.place)) + " Welcoming it home…"));
    return;
  }
  // (home: choose how long, the bag filled for you, Go)
  const head = el("div", "farmTripHead");
  head.append(petPic(ctx, trip.pet), el("p", "farmTripAway", "Your " + (G.PET_WORDS[trip.pet] || "pet") + " is home. " + (G.hasFood(data) ? "Choose how long and send it off: it brings back postcards and farm gold." : "Pack it a bag and send it off: it brings back postcards.")));
  box.append(head);
  if (G.hasTogether(data)) invitesList(box, ctx, kit, trip);
  if (G.hasFood(data)) return foodHome(box, ctx, kit, trip);
  const bags = Object.fromEntries((rows.tripBags || []).filter((b) => b.level === data.farm.level).map((b) => [b.length, b]));
  const set = el("fieldset", "farmAdminWho farmTripLengths");
  set.append(el("legend", "farmAdminLegend", "How long"));
  const line = el("p", "farmAdminFor");
  line.setAttribute("aria-live", "polite");
  for (const l of G.TRIP.lengths) {
    const wrap = el("div", "farmAdminChoice" + (chosen.length === l.id ? " chosen" : ""));
    const label = el("label", "farmAdminPick");
    const r = /** @type {HTMLInputElement} */ (el("input"));
    r.type = "radio";
    r.name = "farmTripLength";
    r.value = l.id;
    r.checked = chosen.length === l.id;
    r.addEventListener("change", () => {
      if (!r.checked) return;
      chosen.length = l.id;
      chosen.bag = null;
      chosen.focusLength = true; // (focus back on the chosen box after the redraw)
      kit.redraw();
      const b = (ctx.state().rows.tripBags || []).find((x) => x.level === ctx.state().data.farm.level && x.length === l.id);
      if (b) kit.say(l.words[0].toUpperCase() + l.words.slice(1) + ": snacks worth " + G.full(Number(b.worth)) + " farm gold.");
    });
    label.append(r, el("span", "", l.words[0].toUpperCase() + l.words.slice(1)));
    wrap.append(label);
    set.append(wrap);
  }
  box.append(set);
  if (chosen.focusLength) {
    chosen.focusLength = false;
    const r = /** @type {HTMLInputElement} */ (set.querySelector("input:checked"));
    if (r) setTimeout(() => r.focus(), 0);
  }
  const bag = bags[chosen.length];
  if (!bag) {
    box.append(el("p", "farmEmpty", "Trips aren't ready on the server yet."));
    return;
  }
  const need = Number(bag.worth);
  const held = data.items || {};
  const key = chosen.length + ":" + need + ":" + JSON.stringify(held);
  if (!chosen.bag || chosen.bagFor !== key) {
    chosen.bag = G.fillBag(need, held, rows.crops, rows.kinds).bag;
    chosen.bagFor = key;
  }
  const worth = G.bagWorth(chosen.bag, rows.crops, rows.kinds);
  line.textContent = "Snacks worth " + G.full(need) + " farm gold for this bag: you've packed " + G.full(worth) + ".";
  box.append(line);
  const list = el("ul", "farmTripBag");
  const items = Object.keys(chosen.bag);
  if (!items.length) box.append(el("p", "farmEmpty", "Nothing to pack yet: harvest some crops or collect your animals' goods first (plain ones: lucky fruit, rare fruit and grass stay home)."));
  for (const item of items) {
    const li = el("li", "farmTripItem");
    li.dataset.item = item;
    const n = chosen.bag[item];
    const name = nameOf(ctx, item);
    const count = el("output", "farmTripCount", String(n));
    count.setAttribute("aria-live", "polite");
    count.setAttribute("aria-label", name + ": " + n);
    // (− down to none keeps its line, so + can put it back; each change said in the farm's own words line)
    const less = kit.button("−", () => {
      chosen.bag[item] = Math.max(0, n - 1);
      kit.redraw();
      kit.say(name + ": " + chosen.bag[item] + " in the bag.");
    }, "farmTripLess");
    less.disabled = n <= 0;
    less.setAttribute("aria-label", "One " + name + " less");
    less.title = "One less";
    const more = kit.button("+", () => {
      chosen.bag[item] = n + 1;
      kit.redraw();
      kit.say(name + ": " + chosen.bag[item] + " in the bag.");
    }, "farmTripMore");
    more.setAttribute("aria-label", "One " + name + " more");
    more.title = "One more";
    more.disabled = n >= Number(held[item] || 0);
    li.append(el("span", "farmTripName", name), less, count, more, el("span", "farmItemNote", "of " + G.full(Number(held[item] || 0))));
    list.append(li);
  }
  if (items.length) box.append(list);
  const go = kit.button("Go", async () => {
    const packed = items.filter((k) => chosen.bag[k] > 0);
    const what = packed.map((k) => chosen.bag[k] + " × " + nameOf(ctx, k)).join(", ");
    const ok = await ctx.askYesNo("Send your " + (G.PET_WORDS[trip.pet] || "pet") + " off?", { words: "It takes " + what + " (used up), and " + BACK_WORDS[chosen.length] + ".", yes: "Go", no: "Not now" });
    if (!ok) return;
    const sent = Object.fromEntries(packed.map((k) => [k, chosen.bag[k]]));
    await kit.run(() => ctx.tripSend(chosen.length, sent), (a) => {
      chosen.bag = null;
      const land = a && a.landed ? cardWords(rows, a.landed) + " " : "";
      return land + "Your " + (G.PET_WORDS[trip.pet] || "pet") + "'s off to " + ((a && a.sent && a.sent.place_name) || "somewhere new") + "!";
    });
  }, "primary farmTripGo");
  go.disabled = worth < need;
  if (worth < need) go.setAttribute("aria-describedby", "farmTripShort");
  box.append(go);
  if (worth < need) {
    const short = el("p", "farmItemNote", "Pack a little more: " + G.full(need - worth) + " farm gold of snacks to go.");
    short.id = "farmTripShort";
    box.append(short);
  }
}
// (stage 6t: home, with travel food: the three lengths (each its berries), the berries you hold, the rare seed's chance,
// Go (asked first); short: Go waits, saying why and where berries come from)
function foodHome(box, ctx, kit, trip) {
  const s = ctx.state();
  const data = s.data;
  const rows = s.rows;
  const have = Number(trip.berries || 0);
  const set = el("fieldset", "farmAdminWho farmTripLengths");
  set.append(el("legend", "farmAdminLegend", "How long"));
  for (const l of G.TRIP.lengths) {
    const wrap = el("div", "farmAdminChoice" + (chosen.length === l.id ? " chosen" : ""));
    const label = el("label", "farmAdminPick");
    const r = /** @type {HTMLInputElement} */ (el("input"));
    r.type = "radio";
    r.name = "farmTripLength";
    r.value = l.id;
    r.checked = chosen.length === l.id;
    r.addEventListener("change", () => {
      if (!r.checked) return;
      chosen.length = l.id;
      chosen.focusLength = true;
      kit.redraw();
      kit.say(l.words[0].toUpperCase() + l.words.slice(1) + ": " + G.berriesWords(G.foodOf(l.hours)) + ".");
    });
    label.append(r, el("span", "", l.words[0].toUpperCase() + l.words.slice(1)), el("span", "farmItemNote", " " + G.berriesWords(G.foodOf(l.hours))));
    wrap.append(label);
    set.append(wrap);
  }
  box.append(set);
  if (chosen.focusLength) {
    chosen.focusLength = false;
    const r = /** @type {HTMLInputElement} */ (set.querySelector("input:checked"));
    if (r) setTimeout(() => r.focus(), 0);
  }
  const L = G.TRIP.lengths.find((x) => x.id === chosen.length) || G.TRIP.lengths[2];
  const need = G.foodOf(L.hours);
  const line = el("p", "farmAdminFor", G.heldBerriesWords(have) + " " + G.rareChanceWords(L.id));
  line.setAttribute("aria-live", "polite");
  box.append(line);
  // (stage 6c2: on an overnight or once-a-day trip, a friend's pet may be invited: none chosen at first)
  const together = G.hasTogether(data) && G.canInvite(L.id) && ctx.tripFriends;
  const friend = together && tog.friend ? (tog.friends || []).find((x) => x.id === tog.friend) : null;
  if (together) inviteChooser(box, ctx, kit);
  const go = kit.button("Go", async () => {
    const ok = await ctx.askYesNo("Send your " + (G.PET_WORDS[trip.pet] || "pet") + " off?", { words: "It takes " + G.berriesWords(need) + ", and " + BACK_WORDS[L.id] + "." + (friend ? " " + G.goWithWords(friend.name) : ""), yes: "Go", no: "Not now" });
    if (!ok) return;
    tog.friends = null; // (read again after Go, whatever its answer: a refused friend never stays chosen)
    tog.friend = null;
    await kit.run(() => ctx.tripGo(L.id, friend ? friend.id : null), (a) => {
      const land = a && a.landed ? cardWords(rows, a.landed) + " " : "";
      const placeN = (a && a.sent && a.sent.place_name) || "somewhere new";
      const inv = a && a.invite;
      const invited = !inv ? "" : inv.state === "not_open" ? " " + G.notOpenWords(placeN, inv.name, trip.pet) : " " + G.invitedWords(inv.name);
      return land + "Your " + (G.PET_WORDS[trip.pet] || "pet") + "'s off to " + placeN + "!" + invited;
    });
  }, "primary farmTripGo");
  go.disabled = have < need;
  box.append(go);
  if (have < need) {
    go.setAttribute("aria-describedby", "farmTripShort");
    const short = el("p", "farmItemNote", G.shortBerriesWords(need, have) + " " + G.whereBerriesWords(Boolean(data.ranch), G.hasTogether(data)));
    short.id = "farmTripShort";
    box.append(short);
  }
}
// (stage 6c2: the invites waiting for you: each Join (free, asked first) and Not this time)
function invitesList(box, ctx, kit, trip) {
  const s = ctx.state();
  const list = (s.data.trip && s.data.trip.invites) || [];
  if (!list.length) return;
  const now = ctx.now();
  const ul = el("ul", "farmList farmTripInvites");
  ul.setAttribute("aria-label", "Invites from friends");
  for (const x of list) {
    const li = el("li", "farmRowItem farmTripInvite");
    li.dataset.item = "invite:" + x.inviter;
    const back = Date.parse(x.back_at);
    li.append(el("span", "farmItemAbout", G.inviteWords(x.name, x.pet, trip.pet, x.place_name, Date.parse(x.join_by), back, now)));
    const join = kit.button("Join", async () => {
      const ok = await ctx.askYesNo("Join " + x.name + "'s trip to " + x.place_name + "?", { words: G.joinWords(trip.pet, x.name, x.pet, back, Number(x.gold), now), yes: "Join", no: "Not now" });
      if (!ok) return;
      await kit.run(() => ctx.tripJoin(x.inviter), (a) => {
        const land = a && a.landed ? cardWords(s.rows, a.landed) + " " : "";
        return land + "Your " + (G.PET_WORDS[trip.pet] || "pet") + "'s off to " + x.place_name + " with " + x.name + "'s " + (G.PET_WORDS[x.pet] || "pet") + "!";
      });
    }, "primary farmTripJoin");
    join.setAttribute("aria-label", "Join " + x.name + "'s trip to " + x.place_name);
    const no = kit.button("Not this time", () => kit.run(() => ctx.tripDecline(x.inviter), "Maybe next time."), "farmTripDecline");
    no.setAttribute("aria-label", "Not this time: " + x.name + "'s trip");
    li.append(join, no);
    ul.append(li);
  }
  box.append(el("h4", "", "Invites from friends"), ul);
}
// (stage 6c2: Go's friends: read once when a long trip's chosen; none chosen at first; a failure said with Try again)
function inviteChooser(box, ctx, kit) {
  if (tog.failed) {
    box.append(el("p", "farmItemNote", "Your friends couldn't be read."));
    box.append(kit.button("Try again", () => {
      tog.failed = false;
      kit.redraw();
    }, "farmTripFriendsAgain"));
    return;
  }
  if (!tog.friends) {
    box.append(el("p", "farmItemNote", "Looking for friends who can come…"));
    if (tog.reading) return;
    tog.reading = true;
    ctx.tripFriends().then((list) => {
      tog.reading = false;
      tog.friends = Array.isArray(list) ? list : [];
      kit.redraw();
    }, (problem) => {
      tog.reading = false;
      tog.failed = true;
      kit.say(ctx.words(problem));
      kit.redraw();
    });
    return;
  }
  const set = el("fieldset", "farmAdminWho farmTripFriends");
  set.append(el("legend", "farmAdminLegend", "Invite a friend's pet"));
  if (!tog.friends.length) {
    set.append(el("p", "farmItemNote", "None of your real friends can come now (their pet's away, or they're below level " + G.TRIP.level + ")."));
    box.append(set);
    return;
  }
  for (const f of [{ id: null, name: "No one this time", pet: null }].concat(tog.friends)) {
    const wrap = el("div", "farmAdminChoice" + (tog.friend === f.id ? " chosen" : ""));
    const label = el("label", "farmAdminPick");
    const r = /** @type {HTMLInputElement} */ (el("input"));
    r.type = "radio";
    r.name = "farmTripFriend";
    r.value = f.id || "";
    r.checked = tog.friend === f.id;
    r.addEventListener("change", () => {
      if (!r.checked) return;
      tog.friend = f.id;
      chosen.focus = 'input[name="farmTripFriend"]:checked';
      kit.redraw();
      setTimeout(focusAgain, 0);
      kit.say(f.id ? G.goWithWords(f.name) : "Your pet goes on its own.");
    });
    label.append(r, el("span", "", f.id ? f.name + " (" + (G.PET_WORDS[f.pet] || "pet") + ")" : f.name));
    wrap.append(label);
    set.append(wrap);
  }
  box.append(set);
}
// (the homecoming's words: "Your cat's back from Pebble Bay! It brought 2 postcards (and 10 gems: Pebble Bay's all found)";
// stage 6t: "+1,200 farm gold", "And a rare seed: carrot!")
export function cardWords(rows, landed) {
  if (!landed) return "";
  const gems = Number(landed.gems || 0);
  // (stage 6b1: its souvenirs first: "It brought a snow globe and a postcard.")
  return G.backWords(landed.pet, landed.place_name || placeName(rows, landed.place)) + G.broughtWords(rows, landed.cards, landed.souvenirs, landed.seeds) + (Number(landed.gold) > 0 ? G.tripGoldWords(landed.gold) + "." : "") + G.rareSeedWords(rows, landed.rare) + (gems ? " And " + gems + " gems: a place's postcards all found!" : "") + (landed.together ? G.TOGETHER_HOME_WORDS : "");
}

// ----- The album: every place's postcards, the found ones their picture (the pet that found it) -----
function album(box, ctx, kit) {
  const rows = ctx.state().rows;
  if (chosen.albumFailed) {
    box.append(el("p", "farmEmpty", "The album couldn't open."));
    box.append(kit.button("Try again", () => {
      chosen.albumFailed = false;
      kit.redraw();
    }, "farmAlbumAgain"));
    return;
  }
  if (!chosen.album) {
    box.append(el("p", "farmEmpty", "Opening the album…"));
    if (chosen.albumReading) return;
    chosen.albumReading = true;
    // (stage 6b1: the shelf read with it, once update 65's there. A failed shelf read: the album still opens, the shelf
    // said with Try again (never every souvenir shown as not found))
    const withTog = G.hasTogether(ctx.state().data) && ctx.together; // (stage 6c2: the together postcards read with it)
    Promise.all([ctx.album(), G.hasShelf(rows) && ctx.shelf ? ctx.shelf().catch(() => null) : [], withTog ? ctx.together().catch(() => null) : null]).then(([a, sh, tg]) => {
      chosen.albumReading = false;
      tog.list = Array.isArray(tg) ? tg : null;
      chosen.album = Array.isArray(a) ? a : [];
      chosen.shelf = Array.isArray(sh) ? sh : null;
      chosen.shelfFailed = !Array.isArray(sh);
      kit.redraw();
      // (opened at a place (Build's "where is it"): that place's section in view)
      const at = chosen.at && document.querySelector('#worldFarm .farmAlbumPlace[data-place="' + chosen.at + '"]');
      if (at) at.scrollIntoView({ block: "start" });
      chosen.at = null;
    }, (problem) => {
      chosen.albumReading = false;
      chosen.albumFailed = true; // (said once, with Try again: never read again on every redraw)
      kit.say(ctx.words(problem));
      kit.redraw();
    });
    return;
  }
  const found = Object.fromEntries(chosen.album.map((x) => [x.card, x]));
  const kept = Object.fromEntries((chosen.shelf || []).map((x) => [x.souvenir, x])); // (stage 6b1: the souvenirs found)
  if (chosen.shelfFailed) {
    box.append(el("p", "farmEmpty", "The souvenirs couldn't be read."));
    box.append(kit.button("Try again", () => {
      chosen.album = null; // (read again, the shelf with it)
      chosen.shelfFailed = false;
      kit.redraw();
    }, "farmShelfAgain"));
  }
  const level = ctx.state().data.farm.level;
  const pet = (ctx.state().data.trip || {}).pet;
  for (const p of rows.places || []) {
    const cards = (rows.postcards || []).filter((c) => c.place === p.id).sort((a, b) => a.n - b.n);
    const got = cards.filter((c) => found[c.id]).length;
    // (a place above your level: one line, as the Shop's locked seeds: never six blank tiles you can't fill yet. Stage
    // 6c1: postcards swapped from friends there shown under it (a peek), its gems when you reach it)
    if (level < p.level) {
      const sec = el("section", "farmAlbumPlace locked");
      sec.dataset.place = p.id;
      sec.append(el("p", "farmAlbumLocked", G.peekWords(p)));
      if (got) {
        sec.append(el("p", "farmItemNote", G.peekGemsWords(p, got, cards.length)));
        const peek = el("ul", "farmAlbumTiles farmAlbumPeek");
        for (const c of cards.filter((x) => found[x.id])) peek.append(postcardTile(ctx, p, c, found[c.id], kit));
        sec.append(peek);
      }
      box.append(sec);
      continue;
    }
    const sec = el("section", "farmAlbumPlace");
    sec.dataset.place = p.id; // (so the album can open at a place)
    sec.append(el("h3", "farmAlbumName", p.name), el("p", "farmItemNote", got === cards.length ? "All " + cards.length + " found: its " + p.gems + " gems given." : got + " of " + cards.length + " found."));
    const tiles = el("ul", "farmAlbumTiles");
    for (const c of cards) {
      const f = found[c.id];
      if (f) {
        tiles.append(postcardTile(ctx, p, c, f, kit));
        continue;
      }
      const li = el("li", "farmAlbumTile blank");
      li.dataset.card = c.id;
      li.setAttribute("aria-label", p.name + ", postcard " + c.n + ": not found yet");
      li.append(el("span", "farmPostcardBlank", "Not found yet"));
      tiles.append(li);
    }
    // (stage 6c2: the seventh tile: the newest postcard of your pet with a friend's there (a tap lists who with); never
    // counted toward the place's six)
    if (Array.isArray(tog.list)) tiles.append(togetherTile(ctx, p, tog.list.filter((x) => x.place === p.id), kit));
    sec.append(tiles);
    // (stage 6b1: the shelf: its three keepsakes, then its decoration (found: its picture, name and line; the decoration
    // where it is; not found: said kindly))
    const mine = G.hasShelf(rows) && Array.isArray(chosen.shelf) ? G.souvenirsOf(rows, p.id) : [];
    if (mine.length) {
      const shelf = el("ul", "farmAlbumTiles farmShelf");
      shelf.setAttribute("aria-label", p.name + ": souvenirs");
      for (const x of mine) {
        const k = kept[x.id];
        const li = el("li", "farmAlbumTile farmShelfTile" + (k ? "" : " blank"));
        li.dataset.souvenir = x.id;
        if (k) {
          const img = /** @type {HTMLImageElement} */ (el("img", "farmSouvenir"));
          img.alt = x.name + ", from " + p.name + " (your " + (G.PET_WORDS[k.pet] || "pet") + " brought it)";
          const src = ctx.picture ? ctx.picture(G.souvenirPicture(x.id)) : null;
          if (src) img.src = src;
          li.append(img, el("span", "farmSouvenirName", x.name), el("span", "farmPostcardWords", x.line));
          if (x.kind === "thing") li.append(el("span", "farmItemNote", G.SHELF_THING_WORDS));
        } else {
          const words = G.shelfBlankWords(pet);
          li.setAttribute("aria-label", p.name + ", a souvenir: " + words.toLowerCase());
          li.append(el("span", "farmPostcardBlank", words));
        }
        shelf.append(li);
      }
      sec.append(el("h4", "farmShelfHead", "Souvenirs"), shelf);
    }
    box.append(sec);
  }
}
// (stage 6c2: a place's together tile: the newest together picture and its words, a tap saying who with; not found: kindly)
function togetherTile(ctx, p, mine, kit) {
  const li = el("li", "farmAlbumTile farmTogetherTile" + (mine.length ? "" : " blank"));
  li.dataset.item = "together:" + p.id;
  if (!mine.length) {
    li.setAttribute("aria-label", p.name + ", a postcard with a friend: " + G.TOGETHER_NOT_FOUND.toLowerCase());
    li.append(el("span", "farmPostcardBlank", G.TOGETHER_NOT_FOUND));
    return li;
  }
  const x = mine[0];
  const words = G.togetherTileWords(x.my_pet, x.name, x.their_pet, p.name);
  const img = /** @type {HTMLImageElement} */ (el("img", "farmPostcard"));
  img.alt = ""; // (its words are beside it: never read twice)
  const src = ctx.picture ? ctx.picture(G.togetherPicture(p.id, x.my_pet, x.their_pet)) : null;
  if (src) img.src = src;
  const who = [...new Set(mine.map((y) => y.name))];
  const b = kit.button("Who with", () => kit.say(G.beenWithWords(p.name, who) + "."), "farmTogetherWho");
  b.setAttribute("aria-label", "Who with at " + p.name);
  li.append(img, el("span", "farmPostcardWords", words), b);
  return li;
}
// (a found postcard's tile: its picture (the pet that found it), its words, how many; stage 6c1: a friend's gift says so)
function postcardTile(ctx, p, c, f, kit) {
  const li = el("li", "farmAlbumTile");
  li.dataset.card = c.id;
  li.dataset.item = "card:" + c.id; // (its buttons' focus key)
  const img = /** @type {HTMLImageElement} */ (el("img", "farmPostcard"));
  img.alt = p.name + ", postcard " + c.n + ": " + c.words + (f.given ? " (" + G.givenWords(f) + ")" : " (your " + (G.PET_WORDS[f.pet] || "pet") + ")");
  const src = ctx.picture ? ctx.picture(G.postcardPicture(c.id, f.pet)) : null;
  if (src) img.src = src;
  li.append(img, el("span", "farmPostcardWords", c.words), el("span", "farmItemNote", (f.given ? G.givenWords(f) + (f.n > 1 ? ", " : "") : "") + (f.n > 1 ? "× " + f.n : "")));
  // (stage F1: a spare sold for a little farm gold (update 69: its entry says how many are in your offers): asked first,
  // never the last copy, never one you've offered)
  if (kit && "offered" in f && Number(f.n) >= 2) {
    const s = ctx.state();
    const bag = (s.rows.tripBags || []).find((b) => b.level === s.data.farm.level && b.length === "short");
    const price = bag ? Number(bag.worth) : 0;
    const free = Number(f.n) - 1 - Number(f.offered || 0);
    const b = kit.button("Sell a spare", async () => {
      if (!(await ctx.askYesNo("Sell your spare " + G.cardName(s.rows, c.id) + " for " + G.full(price) + " farm gold?", { words: "You keep one." + (Number(f.offered) ? " The ones in your offers stay." : ""), yes: "Sell it", no: "Not now" }))) return;
      await kit.run(() => ctx.spareSell(c.id, 1), (a) => {
        const mine = (chosen.album || []).find((x) => x.card === c.id);
        if (mine) mine.n = Number(mine.n) - 1;
        return "Sold a spare " + G.cardName(s.rows, c.id) + " for " + G.full((a && a.sold && a.sold.gold) || price) + " farm gold.";
      });
    }, "farmSpareSell");
    b.setAttribute("aria-label", "Sell a spare " + G.cardName(s.rows, c.id) + " for " + G.full(price) + " farm gold");
    b.disabled = free < 1;
    li.append(b);
    if (free < 1) li.append(el("span", "farmItemNote", "Your spares are in your offers.")); // (said, not only on hover)
  }
  return li;
}

// ----- Stage 6c1: Swaps: offers to you (View, then Swap or No), your offers (Take back), your real friends with spares
// (choose one of theirs and one of yours, Offer). Read when the tab opens and after each step; nothing counts down -----
function swapsTab(box, ctx, kit) {
  const rows = ctx.state().rows;
  if (swap.failed) {
    box.append(el("p", "farmEmpty", "The swaps couldn't be read."));
    box.append(kit.button("Try again", () => {
      swap.failed = false;
      kit.redraw();
    }, "farmSwapsAgain"));
    return;
  }
  // (read when the tab opens; after a step read again while the old lists stay on screen, so focus stays where it was;
  // a step's row (or its section) takes focus if its button went)
  if (!swap.list || swap.stale) {
    if (!swap.reading) {
      swap.reading = true;
      Promise.all([ctx.swaps(), ctx.swapFriends()]).then(([l, f]) => {
        swap.reading = false;
        swap.stale = false;
        swap.list = Array.isArray(l) ? l : [];
        swap.friends = Array.isArray(f) ? f : [];
        const after = swap.after;
        swap.after = null;
        kit.redraw();
        const panel = document.querySelector("#worldFarm .farmPanel");
        if (after && panel && !panel.contains(document.activeElement)) chosen.focus = after;
        focusAgain();
        if (panel && !panel.contains(document.activeElement) && document.activeElement === document.body) {
          const t = /** @type {HTMLElement} */ (panel.querySelector('.farmTripTab[data-tab="swaps"]'));
          if (t && after) t.focus();
        }
      }, (problem) => {
        swap.reading = false;
        swap.stale = false;
        swap.failed = true; // (said once, with Try again: never read again on every redraw)
        kit.say(ctx.words(problem));
        kit.redraw();
      });
    }
    if (!swap.list) {
      box.append(el("p", "farmEmpty", "Reading the swaps…"));
      return;
    }
  }
  // (after a step, refused too: the lists read again; `after` the row or section to focus if the pressed button goes)
  const again = (after) => {
    swap.stale = true;
    swap.spares = null;
    swap.after = after || null;
  };
  // (a step: its words; read again whatever the answer (a refusal too: the lists may be out of date))
  const step = async (call, words, after) => {
    const a = await kit.run(call, (x) => (again(after), words(x)));
    if (a === null) {
      again(after);
      kit.redraw();
    }
  };
  // (offers to you: open ones first, each View, then the two cards with Swap and No)
  const toYou = swap.list.filter((o) => !o.mine).sort((a, b) => Number(b.state === "open") - Number(a.state === "open"));
  const head = (words, id) => {
    const h = el("h3", "farmAlbumName", words);
    h.id = id;
    h.tabIndex = -1; // (focus after a step whose row went)
    return h;
  };
  box.append(head("Offers to you", "farmSwapsToYou"));
  if (!toYou.length) box.append(el("p", "farmItemNote", "No offers waiting. When a friend offers you a swap, it shows here."));
  const got = el("ul", "farmSwapList");
  for (const o of toYou) {
    const li = el("li", "farmSwapItem");
    li.dataset.item = "swap:" + o.id;
    li.tabIndex = -1; // (focus after its step: its words say what happened)
    const row = "#farmSwapsToYou ~ .farmSwapList [data-item=\"swap:" + o.id + "\"]";
    li.append(el("p", "farmSwapWords", G.swapWords(rows, o)));
    if (o.state === "open" && swap.view !== o.id) {
      li.append(kit.button("View", () => {
        swap.view = o.id;
        chosen.focus = '[data-item="swap:' + o.id + '"] .farmSwapYes';
        kit.redraw();
        focusAgain();
      }, "farmSwapView"));
    } else if (o.state === "open") {
      const pair = el("div", "farmSwapPair");
      pair.append(cardBox(ctx, rows, o.give, o.give_pet, "You get", o.new ? G.NEW_FOR_YOU : ""), cardBox(ctx, rows, o.take, o.take_pet, "You give", ""));
      li.append(pair);
      const buttons = el("div", "farmSwapButtons");
      buttons.append(kit.button("Swap", () => step(() => ctx.swapAnswer(o.id, true), (a) => {
        const s = (a && a.swap) || {};
        return G.swapWords(rows, Object.assign({}, o, { state: s.state || "swapped", gems: s.gems || 0, went: s.card || null }));
      }, row), "primary farmSwapYes"), kit.button("No", () => step(() => ctx.swapAnswer(o.id, false), () => "You kept your " + G.cardName(rows, o.take) + ".", row), "farmSwapNo"));
      if (o.friend) buttons.append(kit.button("Turn off offers from " + o.name, async () => {
        if (!(await ctx.askYesNo("Turn off swap offers from " + o.name + "?", { words: "Their offers waiting for you go, and they can't send more till you turn them on again (in Swaps). They aren't told.", yes: "Turn off", no: "Not now" }))) return;
        await step(() => ctx.swapOff(o.friend, true), () => "Swap offers from " + o.name + " are off.", row);
      }, "farmSwapOff"));
      li.append(buttons);
    }
    got.append(li);
  }
  if (toYou.length) box.append(got);
  // (your offers: those waiting can be taken back)
  const mine = swap.list.filter((o) => o.mine);
  box.append(head("Your offers", "farmSwapsMine"));
  if (!mine.length) box.append(el("p", "farmItemNote", "None yet."));
  const made = el("ul", "farmSwapList");
  for (const o of mine) {
    const li = el("li", "farmSwapItem");
    li.dataset.item = "swap:" + o.id;
    li.append(el("p", "farmSwapWords", G.swapWords(rows, o)));
    if (o.state === "open") li.append(kit.button("Take back", () => step(() => ctx.swapBack(o.id), () => "Your offer to " + o.name + " is taken back.", "#farmSwapsMine"), "farmSwapBack"));
    made.append(li);
  }
  if (mine.length) box.append(made);
  // (your real friends with spares: a friend chosen, their spares and yours)
  box.append(head("Swap with a friend", "farmSwapsFriends"));
  if (!swap.friends.length) box.append(el("p", "farmItemNote", "None of your friends has spare postcards yet. Spares come once a pet has found every postcard it can reach: its later trips bring extra copies."));
  const list = el("ul", "farmSwapList");
  for (const fr of swap.friends) {
    const li = el("li", "farmSwapItem");
    li.dataset.friend = fr.id;
    if (fr.off) {
      li.append(el("p", "farmSwapWords", "Swap offers from " + fr.name + " are off."), kit.button("Turn on", () => step(() => ctx.swapOff(fr.id, false), () => "Swap offers from " + fr.name + " are on again.", '[data-friend="' + fr.id + '"] .farmSwapFriend'), "farmSwapOn"));
      list.append(li);
      continue;
    }
    const open = swap.friend === fr.id;
    const b = kit.button(fr.name + ": " + fr.spares + (fr.spares === 1 ? " spare" : " spares") + (fr.new_for_you ? " (" + fr.new_for_you + " " + G.NEW_FOR_YOU + ")" : ""), () => {
      swap.friend = open ? null : fr.id;
      swap.give = swap.take = null;
      chosen.focus = '[data-friend="' + fr.id + '"] .farmSwapFriend';
      kit.redraw();
      focusAgain();
    }, "farmSwapFriend");
    b.setAttribute("aria-expanded", String(open));
    li.append(b);
    if (open) chooser(li, ctx, kit, rows, fr, step);
    list.append(li);
  }
  if (swap.friends.length) box.append(list);
}
// (a card in a swap: its picture (the pet in it), its name, what it is to you)
function cardBox(ctx, rows, card, pet, head, mark) {
  const box = el("figure", "farmSwapCard");
  const img = /** @type {HTMLImageElement} */ (el("img", "farmPostcard"));
  img.alt = G.cardName(rows, card);
  const src = ctx.picture ? ctx.picture(G.postcardPicture(card, pet)) : null;
  if (src) img.src = src;
  const cap = el("figcaption", "farmPostcardWords", head + ": " + G.cardName(rows, card));
  if (mark) cap.append(" ", el("span", "farmSwapNew", mark));
  box.append(img, cap);
  return box;
}
// (a friend's spares and yours: one of each chosen, then Offer (asked first))
function chooser(li, ctx, kit, rows, fr, step) {
  if (swap.sparesFailed && swap.sparesFor === fr.id) {
    li.append(el("p", "farmItemNote", "Their spares couldn't be read."), kit.button("Try again", () => {
      swap.sparesFailed = false;
      swap.spares = null;
      kit.redraw();
    }, "farmSwapSparesAgain"));
    return;
  }
  if (!swap.spares || swap.sparesFor !== fr.id) {
    li.append(el("p", "farmItemNote", "Reading " + fr.name + "'s spares…"));
    if (swap.sparesFor === fr.id && swap.spares === null && swap.sparesReading) return;
    swap.sparesFor = fr.id;
    swap.sparesReading = true;
    // (an answer for a friend no longer chosen is dropped)
    ctx.swapSpares(fr.id).then((s) => {
      if (swap.sparesFor !== fr.id) return;
      swap.sparesReading = false;
      swap.spares = s || { theirs: [], mine: [] };
      kit.redraw();
    }, (problem) => {
      if (swap.sparesFor !== fr.id) return;
      swap.sparesReading = false;
      swap.sparesFailed = true;
      kit.say(ctx.words(problem));
      kit.redraw();
    });
    return;
  }
  const pick = (side, x, words, disabled) => {
    const b = /** @type {HTMLButtonElement} */ (el("button", "farmSwapPick"));
    b.type = "button";
    b.dataset.n = side + ":" + x.card; // (its own focus key)
    b.setAttribute("aria-pressed", String(swap[side] === x.card));
    b.disabled = Boolean(disabled);
    const img = /** @type {HTMLImageElement} */ (el("img", "farmPostcard"));
    img.alt = "";
    const src = ctx.picture ? ctx.picture(G.postcardPicture(x.card, x.pet)) : null;
    if (src) img.src = src;
    b.append(img, el("span", "farmSwapCardName", G.cardName(rows, x.card)));
    if (words) b.append(el("span", x.new ? "farmSwapNew" : "farmItemNote", words));
    b.addEventListener("click", () => {
      swap[side] = swap[side] === x.card ? null : x.card;
      chosen.focus = '[data-friend="' + fr.id + '"] [data-n="' + side + ":" + x.card + '"]';
      kit.redraw();
      focusAgain();
    });
    return b;
  };
  const theirs = swap.spares.theirs.slice().sort((a, b) => Number(b.new) - Number(a.new));
  const mine = swap.spares.mine.slice().sort((a, b) => Number(b.new) - Number(a.new));
  const part = (head, items) => {
    const g = el("div", "farmSwapSide");
    g.setAttribute("role", "group");
    g.setAttribute("aria-label", head);
    g.append(el("h4", "farmShelfHead", head));
    const tiles = el("div", "farmSwapPicks");
    tiles.append(...items);
    g.append(tiles);
    return g;
  };
  li.append(part(fr.name + "'s spares", theirs.map((x) => pick("take", x, x.new ? G.NEW_FOR_YOU : ""))));
  if (!mine.length) li.append(el("p", "farmItemNote", "You've no spares yet: once your pet has found every postcard it can reach, its trips bring extra copies."));
  else li.append(part("Your spares", mine.map((x) => pick("give", x, x.in_offers >= x.copies ? "In your other offers" : x.new ? G.newForWords(fr.name) : G.hasItWords(fr.name), x.in_offers >= x.copies))));
  const row = el("div", "farmSwapButtons");
  const offer = kit.button("Offer", async () => {
    if (!swap.give || !swap.take) return;
    if (!(await ctx.askYesNo(G.offerWords(rows, swap.give, swap.take, fr.name), { words: fr.name + " can say yes or no. It lasts " + G.SWAP.days + " days; nothing is taken till they say yes.", yes: "Offer", no: "Not now" }))) return;
    const give = swap.give;
    const take = swap.take;
    await step(() => ctx.swapOffer(fr.id, give, take), () => {
      swap.friend = null;
      return "Offered to " + fr.name + ": " + G.cardName(rows, give) + " for " + G.cardName(rows, take) + ".";
    }, "#farmSwapsMine");
  }, "primary farmSwapOffer");
  offer.disabled = !swap.give || !swap.take;
  if (offer.disabled) {
    // (why it waits, seen on a phone too: not only in its title)
    offer.title = "Choose one of " + fr.name + "'s spares and one of yours";
    const why = el("span", "farmItemNote", "Choose one of each.");
    why.id = "farmSwapWhy";
    offer.setAttribute("aria-describedby", "farmSwapWhy");
    row.append(offer, why);
  } else row.append(offer);
  row.append(kit.button("Turn off offers from " + fr.name, async () => {
    if (!(await ctx.askYesNo("Turn off swap offers from " + fr.name + "?", { words: "Their offers waiting for you go, and they can't send more till you turn them on again (in Swaps). They aren't told.", yes: "Turn off", no: "Not now" }))) return;
    await step(() => ctx.swapOff(fr.id, true), () => {
      swap.friend = null;
      return "Swap offers from " + fr.name + " are off.";
    }, '[data-friend="' + fr.id + '"] .farmSwapOn');
  }, "farmSwapOff"));
  li.append(row);
}
// (stage 6b1: the album opened at a place: Build's "where is it" for a souvenir decoration)
export function albumAt(place) {
  chosen.tab = "album";
  chosen.at = place || null;
}

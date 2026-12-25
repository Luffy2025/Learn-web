// Sunrise World: the farm window's Trips place (docs/design/GARDEN_FARM_PRD.md, "The contract: stage 6", 6a1): your
// pet (your farm's home island's, from Your look) sent travelling with a bag packed from your warehouse; away, its words
// (no countdown); the album of the postcards it has found. The farm window's own module (it opens from the Dashboard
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
const chosen = { length: "day", bag: null, bagFor: "", tab: "trip", album: null, shelf: null, shelfFailed: false, albumFailed: false, focusLength: false, at: null };
// (each length's words in Go's question)
const BACK_WORDS = { short: "it's back in a couple of hours", night: "it's away overnight", day: "it's away about a day" };
// (opened at a tab: "album" or "trip")
export function setTripsTab(t) {
  chosen.tab = t === "album" ? "album" : "trip";
  chosen.album = null;
  chosen.shelf = null;
  chosen.shelfFailed = false;
  chosen.albumFailed = false;
  chosen.at = null;
}
export function forgetTrips() {
  chosen.length = "day";
  chosen.bag = null;
  chosen.bagFor = "";
  chosen.tab = "trip";
  chosen.album = null;
  chosen.shelf = null;
  chosen.albumFailed = false;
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
  // (the two tabs: your pet's trip, and the album)
  const tabs = el("div", "farmTripTabs");
  tabs.setAttribute("role", "group");
  tabs.setAttribute("aria-label", "Trips");
  for (const [k, words] of [["trip", "Your pet's trip"], ["album", "The album"]]) {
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
  if (data.farm.level < G.TRIP.level) {
    box.append(el("p", "farmEmpty", "Trips open at level " + G.TRIP.level + ": your pet goes travelling with snacks from your farm, and sends you postcards."));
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
    box.append(el("p", "farmItemNote", "It'll be home by itself, however late you come. Its postcards wait for you here."));
    if (out.found && out.found.length) box.append(el("p", "farmItemNote", out.found.length === 1 ? "A postcard's come already: it's in the album." : out.found.length + " postcards have come already: they're in the album."));
    // (stage 6b2: seed packets come by mail too: said here, as the postcards are)
    const packets = G.packetWords(rows, out.seeds || []);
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
  head.append(petPic(ctx, trip.pet), el("p", "farmTripAway", "Your " + (G.PET_WORDS[trip.pet] || "pet") + " is home. Pack it a bag and send it off: it brings back postcards."));
  box.append(head);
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
// (the homecoming's words: "Your cat's back from Pebble Bay! It brought 2 postcards (and 10 gems: Pebble Bay's all found)")
export function cardWords(rows, landed) {
  if (!landed) return "";
  const gems = Number(landed.gems || 0);
  // (stage 6b1: its souvenirs first: "It brought a snow globe and a postcard.")
  return G.backWords(landed.pet, landed.place_name || placeName(rows, landed.place)) + G.broughtWords(rows, landed.cards, landed.souvenirs, landed.seeds) + (gems ? " And " + gems + " gems: a place's postcards all found!" : "");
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
    Promise.all([ctx.album(), G.hasShelf(rows) && ctx.shelf ? ctx.shelf().catch(() => null) : []]).then(([a, sh]) => {
      chosen.albumReading = false;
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
    // (a place above your level: one line, as the Shop's locked seeds: never six blank tiles you can't fill yet)
    if (level < p.level) {
      const sec = el("section", "farmAlbumPlace locked");
      sec.dataset.place = p.id;
      sec.append(el("p", "farmAlbumLocked", p.name + ": opens at level " + p.level + "."));
      box.append(sec);
      continue;
    }
    const cards = (rows.postcards || []).filter((c) => c.place === p.id).sort((a, b) => a.n - b.n);
    const got = cards.filter((c) => found[c.id]).length;
    const sec = el("section", "farmAlbumPlace");
    sec.dataset.place = p.id; // (so the album can open at a place)
    sec.append(el("h3", "farmAlbumName", p.name), el("p", "farmItemNote", got === cards.length ? "All " + cards.length + " found: its " + p.gems + " gems given." : got + " of " + cards.length + " found."));
    const tiles = el("ul", "farmAlbumTiles");
    for (const c of cards) {
      const f = found[c.id];
      const li = el("li", "farmAlbumTile" + (f ? "" : " blank"));
      li.dataset.card = c.id;
      if (f) {
        const img = /** @type {HTMLImageElement} */ (el("img", "farmPostcard"));
        img.alt = p.name + ", postcard " + c.n + ": " + c.words + " (your " + (G.PET_WORDS[f.pet] || "pet") + ")";
        const src = ctx.picture ? ctx.picture(G.postcardPicture(c.id, f.pet)) : null;
        if (src) img.src = src;
        li.append(img, el("span", "farmPostcardWords", c.words), el("span", "farmItemNote", f.n > 1 ? "× " + f.n : ""));
      } else {
        li.setAttribute("aria-label", p.name + ", postcard " + c.n + ": not found yet");
        li.append(el("span", "farmPostcardBlank", "Not found yet"));
      }
      tiles.append(li);
    }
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
// (stage 6b1: the album opened at a place: Build's "where is it" for a souvenir decoration)
export function albumAt(place) {
  chosen.tab = "album";
  chosen.at = place || null;
}

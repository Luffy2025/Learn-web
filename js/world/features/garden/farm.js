// Sunrise World: the farm screen (docs/design/GARDEN_FARM_PRD.md, R1; decision 0011): a large window (a sheet on
// phones) of plain buttons. It takes a context from the garden feature (the farm's calls, the farm state, saying
// things, icons, the server's clock) and never World's `game`, so Sunrise's main menu can open it later (stage 3c).
// A friend's farm (stage 3a) opens in the same window (`seeing`): their field, Help all, Back to my farm.
//   openFarm(ctx): opens it (or draws it again from ctx.state()); closeFarm(): closes it
// ctx.state(): { rows, data, ready, problem } (data: the server's farm, as farm_get answers)
// The field: 4 plots across, 6 deep, in four beds of 6 (grow.js's cellOf), drawn slantwise (stage 2c: below); one Tab
// stop, arrow keys between plots (WAI-ARIA's grid). Each plot's name says what's growing, what it needs, when it's ready;
// on it, its picture and a short time or Ripe, a need's badge, a price tag, a padlock. Tap a plot (or Enter) and it does
// the obvious thing: empty: the seed picker; a problem: tend; ripe: harvest; growing: how it's
// doing. What you did shows at once; taps within 0.3 s go to the server together; what happened is said politely.
// The tools (seeds, trowel, fertiliser): tap the tool, then tap plots, or drag it across plots (WCAG 2.5.7: dragging is
// never the only way); Tend all and Harvest all (keys T and H).

import { drawPanel, claimable, forgetFriends, forgetBook, DOG_NAMES, setShopTab, setTasksTab, forgetShop, triedDeco } from "./panels.js";
import { ranchView, ranchStatus, ranchOf, troughCard, forgetRanch } from "./ranch-window.js";
import { forgetAdmin } from "./tester-window.js";
import { forgetTrips, cardWords, setTripsTab, albumAt } from "./trips-window.js";

let ctx = null;
let dialog = null;
let panel = null; // (the panel showing instead of the field: "warehouse", "shop", "coins", "tasks", "friends"; null: the field)
let timers = [];
let focusPlot = 0; // (the plot the grid's Tab stop is on)
// (a plot's button: the field's, or the big bed's (stage 4e))
const plotButton = (n) => dialog && dialog.querySelector(n === 100 ? ".farmBedPlot" : '.farmPlot[data-plot="' + n + '"]');
let pending = null; // (taps waiting to go together: { what, crop, plots, timer })
let lastSeed = null; // (the seeds you chose last: first in the picker, and in the hotbar by your field (stage H))
const busy = new Set(); // (plots acted on, waiting for the server's answer: drawn as done already)
const helpBusy = new Set(); // (a friend's plots being helped, waiting for the server's answer)
const helpNext = new Set(); // (a friend's plots tapped while a help is on its way: helped next)
const pickBusy = new Set(); // (a friend's plots being picked)
const isBusy = (n) => (seeing ? helpBusy.has(n) || helpNext.has(n) || pickBusy.has(n) : busy.has(n));
let visits = 0; // (each Visit's number: an older one's answer, or one for a window since closed, is dropped)
let held = null; // (the tool you're holding: { what: "plant" | "dig" | "feed", crop })
let bedView = false; // (stage 4e: the big bed shown instead of the field (Field / Big bed))
let ranchOn = false; // (stage 5a1: the ranch shown instead of the field (Field / Big bed / Ranch); never with bedView)
let seeIt = false; // (stage 4e: a giant just harvested: See it offered (in World only))
const BED = 100; // (the big bed's plot on the server)
// (the farm shown (yours, or a friend's) has the big bed: its plot's row there)
// (stage 5a1: the farm shown (yours or a friend's) has a paddock)
const hasRanchView = () => Boolean(ctx && ctx.state() && ctx.state().ready && ranchOf(seeing ? seeing.data : ctx.state().data));
const hasBed = () => Boolean(ctx && ctx.state() && ctx.state().ready && (seeing ? seeing.data : ctx.state().data).plots.some((p) => p.plot === BED));
let dragging = null; // (a drag with a tool: the plots it has crossed)
let seeing = null; // (a friend's farm open in the window (stage 3a): { id, name, data: farm_visit's answer }; null: yours)
let helping = false; // (a help on its way to the server)

const NEEDS = { dry: ["droplet", "Dry"], weeds: ["leaf", "Weeds"], bugs: ["bug", "Bugs"] };
const ms = (t) => (t ? Date.parse(t) : null);

// (a ✕ in the top corner, as js/ask.js makes them for the windows in hello.html: this one's made here)
function closeX(d) {
  const x = document.createElement("button");
  x.type = "button";
  x.className = "dialogX";
  x.title = "Close";
  x.setAttribute("aria-label", "Close");
  x.appendChild(ctx.icon("x"));
  x.addEventListener("click", () => {
    if (d.dispatchEvent(new Event("cancel", { cancelable: true }))) d.close();
  });
  return x;
}
const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
};

// (the rework, stage 1: a card that arrives (a gift, a trip home, news, a welcome back, a level up) goes at the top of the
// place's content, under the top bar)
function addCard(card) {
  const main = dialog && dialog.querySelector(".farmMain");
  if (main) main.prepend(card);
  else if (dialog) dialog.querySelector(".farmTop").after(card);
}

function make() {
  const d = el("dialog", "worldFarm");
  d.id = "worldFarm";
  d.setAttribute("aria-labelledby", "worldFarmTitle");
  const head = el("div", "farmTop");
  const title = el("h3", "farmTitle");
  title.id = "worldFarmTitle";
  title.append(ctx.icon("sprout"), document.createTextNode(" Your farm"));
  // (the rework, stage 1: whose farm it is, and the place you're on under it (its own element: .farmTitle stays exactly
  // "Your farm"); the numbers; the ✕ in the bar, so it stays in reach when the window scrolls)
  const heading = el("div", "farmHeading");
  heading.append(title, el("p", "farmWhere"));
  head.append(heading, el("div", "farmStats"));
  // (the slanted field (stage 2c, R1a): its picture, the plants standing on it, the plots' grid turned onto its soil, and
  // the marks on top; the line under it says the plot you're on)
  const land = el("div", "farmSlant noSheetPull");
  const landPic = /** @type {HTMLImageElement} */ (el("img", "farmSlantPic"));
  landPic.alt = "";
  landPic.setAttribute("aria-hidden", "true");
  landPic.draggable = false;
  landPic.addEventListener("error", () => land.classList.add("plain")); // (no picture: plain soil diamonds)
  landPic.addEventListener("load", () => land.classList.remove("plain"));
  // (stage 4a: each plot's soil, under the plants: a tinted diamond for a better soil)
  const soilLayer = el("div", "farmSoil");
  soilLayer.setAttribute("aria-hidden", "true");
  const plants = el("div", "farmPlants");
  plants.setAttribute("aria-hidden", "true");
  const marks = el("div", "farmMarks");
  marks.setAttribute("aria-hidden", "true");
  const field = el("div", "farmField");
  field.setAttribute("role", "grid");
  field.setAttribute("aria-label", "Your field: 4 plots across and 6 deep, seen slantwise: the arrow keys go along its rows (down to the right) and its columns (down to the left)");
  land.append(landPic, soilLayer, plants, field, marks);
  const about = el("p", "farmOn");
  field.addEventListener("keydown", keys);
  field.addEventListener("click", (event) => {
    const b = event.target.closest && event.target.closest(".farmPlot");
    // (a held tool's press was already handled by the pointer (on the finger's lift): its click isn't a second tap)
    if (liftHandled) return void (liftHandled = false);
    if (!b) return;
    // (a pointer's click: the plot you see there (a crop in front of the soil); a key's (Enter): the focused plot)
    const seen = event.detail ? plotSeen(event.clientX, event.clientY) : null;
    tap(seen === null ? Number(b.dataset.plot) : seen);
  });
  // (the plot you're on: focused, or pointed at with a mouse; the line under the field says it)
  field.addEventListener("focusin", (event) => {
    const b = event.target.closest && event.target.closest(".farmPlot");
    if (b) setOn(Number(b.dataset.plot));
  });
  field.addEventListener("focusout", (event) => {
    if (!field.contains(/** @type {Node} */ (event.relatedTarget))) setOn(null);
  });
  field.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse" || dragging) return;
    const seen = plotSeen(event.clientX, event.clientY);
    if (seen !== null) setOn(seen);
  });
  field.addEventListener("pointerleave", (event) => {
    // (the mouse gone: back to the focused plot, if the focus is in the field)
    if (event.pointerType !== "mouse") return;
    const f = document.activeElement && document.activeElement.closest ? document.activeElement.closest(".farmPlot") : null;
    setOn(f && field.contains(f) ? Number(/** @type {HTMLElement} */ (f).dataset.plot) : null);
  });
  field.addEventListener("pointerdown", dragStart);
  field.addEventListener("pointermove", dragMove);
  field.addEventListener("pointerup", dragEnd);
  field.addEventListener("pointercancel", dragEnd);
  const picker = el("div", "farmPicker");
  picker.hidden = true;
  const nav = el("div", "farmNav noSheetPull"); // (the rework: a swipe that starts on the dock or More's sheet never pulls the sheet shut)
  nav.setAttribute("role", "group");
  nav.setAttribute("aria-label", "The farm's places");
  const box = el("div", "farmPanel");
  box.hidden = true;
  const tools = el("div", "farmTools");
  tools.setAttribute("role", "toolbar");
  tools.setAttribute("aria-label", "Farm tools");
  const note = el("p", "farmNote");
  const said = el("div", "farmSaid");
  said.setAttribute("role", "status");
  said.setAttribute("aria-live", "polite");
  // (stage 4e: Field / Big bed, and the big bed's own view: its picture, its giant, one button for it, its words)
  const bedSwitch = el("div", "farmBedSwitch");
  bedSwitch.setAttribute("role", "group");
  bedSwitch.setAttribute("aria-label", "Field, big bed or ranch");
  bedSwitch.hidden = true;
  const bed = el("div", "farmBigBed noSheetPull");
  bed.hidden = true;
  const bedPic = /** @type {HTMLImageElement} */ (el("img", "farmBedPic"));
  const giantPic = /** @type {HTMLImageElement} */ (el("img", "farmGiantPic"));
  for (const im of [bedPic, giantPic]) (im.alt = ""), im.setAttribute("aria-hidden", "true"), (im.draggable = false);
  const bedPlot = el("button", "farmBedPlot");
  bedPlot.type = "button";
  bedPlot.dataset.plot = String(BED);
  bedPlot.addEventListener("click", () => tap(BED));
  const bedWords = el("p", "farmBedWords");
  bed.append(bedPic, giantPic, bedPlot);
  // (stage 5a1: the ranch's view (ranch-window.js))
  const ranch = el("div", "farmRanch noSheetPull");
  ranch.hidden = true;
  // (the rework, stage 1: the places (a rail beside the content on a wide window, a dock under it on a narrow one: css)
  // and the place's content: cards that arrive at its top, then the switch, the field, its tools, the line and the panel)
  const main = el("div", "farmMain");
  main.append(note, bedSwitch, land, bed, bedWords, ranch, tools, picker, about, box, said);
  const body = el("div", "farmBody");
  body.append(nav, main);
  head.append(closeX(d));
  d.append(head, body);
  // (the keyboard order follows what's seen: a narrow window's dock comes after the content (under it); the rail before it)
  const short = window.matchMedia("(max-height: 560px)");
  const placeNav = () => {
    // (the window's own content width, as its CSS container measures it (the final review: not the padded box))
    const cs = getComputedStyle(d);
    const inner = d.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
    const dock = d.clientWidth > 0 && inner < 600 && !short.matches;
    if (dock && body.firstElementChild === nav) body.append(nav);
    else if (!dock && body.firstElementChild !== nav) body.prepend(nav);
  };
  const watch = new ResizeObserver(placeNav);
  watch.observe(d);
  short.addEventListener("change", placeNav);
  d.addEventListener("close", () => (watch.disconnect(), short.removeEventListener("change", placeNav)));
  // (a tap outside More's sheet closes it, as the app's other sheets)
  d.addEventListener("pointerdown", (event) => {
    if (!moreOpen) return;
    const t = /** @type {Element} */ (event.target);
    if (t.closest && (t.closest(".farmMoreSheet") || t.closest(".farmMore"))) return;
    moreOpen = false;
    nav.classList.remove("moreOpen");
    const m = nav.querySelector(".farmMore");
    if (m) m.setAttribute("aria-expanded", "false");
  });
  // (keys: T tend all, H harvest all; Escape puts down what you're holding before it closes the window)
  d.addEventListener("keydown", (event) => {
    if (event.target.closest && event.target.closest("input, textarea, select")) return;
    if (event.ctrlKey || event.metaKey || event.altKey || panel || ranchOn) return; // (the keys are the field's)
    // (on a friend's farm, T is Help all; H harvests nothing there: never your own farm's plots by their numbers)
    if (seeing) return void ((event.key === "t" || event.key === "T") && (event.preventDefault(), helpAll()));
    if (event.key === "t" || event.key === "T") (event.preventDefault(), tendAll());
    if (event.key === "h" || event.key === "H") (event.preventDefault(), harvestAll());
  });
  let escapeAt = -1e9; // (when Escape was last pressed: a "cancel" from the key, not the ✕)
  d.addEventListener("keydown", (event) => event.key === "Escape" && (escapeAt = performance.now()), true);
  d.addEventListener("cancel", (event) => {
    // (Escape: More's sheet closes first, then the seed picker, then what you're holding goes down, then the plot's time
    // hides, then the window closes)
    if (moreOpen) {
      moreOpen = false;
      nav.classList.remove("moreOpen");
      const m = /** @type {HTMLElement} */ (nav.querySelector(".farmMore"));
      if (m) m.setAttribute("aria-expanded", "false");
      // (only when More's sheet was there to see (a narrow window): else on down the Escape order)
      if (m && m.offsetParent !== null) {
        event.preventDefault();
        m.focus();
        return;
      }
    }
    if (!picker.hidden) {
      event.preventDefault();
      picker.hidden = true;
      const back = bedView ? d.querySelector(".farmBedPlot") : d.querySelector('.farmPlot[data-plot="' + focusPlot + '"]');
      if (back) /** @type {HTMLElement} */ (back).focus();
      return;
    }
    if (held) {
      event.preventDefault();
      hold(null);
      return;
    }
    // (the final review: the time shown for the plot you're on (R5: WCAG 1.4.13) hidden by Escape before the window closes;
    // only the key: the ✕ sends the same "cancel", and always closes)
    if (performance.now() - escapeAt < 300 && onPlot !== null && !timesOn()) {
      event.preventDefault();
      setOn(null);
    }
  });
  d.addEventListener("close", () => {
    if (pending) flush();
    held = null;
    pestsOf = null; // (the next window's first drawing pops none)
    panel = null;
    timers.forEach(clearInterval);
    timers = [];
    d.remove();
    if (dialog === d) dialog = null;
    const was = ctx;
    if (was) was.closed();
  });
  document.body.appendChild(d);
  // (while it's open: times and stages move on; problems that have come show (the server says when). Only the field and
  // the top bar are drawn again, never an open panel (what you're typing or where you are stays))
  timers.push(setInterval(() => dialog === d && refreshField(), 15000));
  timers.push(setInterval(() => {
    if (dialog !== d || !ctx.state() || !ctx.state().ready) return;
    // (a friend's farm read again too: their crops grow and are tended while you look)
    const who = seeing;
    if (who && helping) return; // (a help on its way brings the farm with its answer)
    const was = !who && ctx.state().data && ctx.state().data.merchant ? Boolean(ctx.state().data.merchant.here) : null;
    const again = who ? ctx.visitFarm(who.id).then((data) => (seeing && seeing.id === who.id && !helping && !(seeing.data && seeing.data.now && data && data.now && Date.parse(data.now) < Date.parse(seeing.data.now)) ? (seeing = Object.assign({}, seeing, { data })) : null)) : ctx.reload(); // (stage 5c1: never older than what a brush's or a feed's answer brought)
    again.then(() => {
      if (dialog !== d) return;
      refreshField();
      if (!who) giftCard(); // (stage A: a gift opened by this reading: its card now)
      // (stage M: the merchant came or went (by the clock) while the Shop's open: it's drawn again)
      const m = !who && ctx.state().data && ctx.state().data.merchant;
      if (panel === "shop" && m && was !== null && Boolean(m.here) !== was && dialog.querySelector('.farmShopTab[data-tab="merchant"][aria-pressed="true"]')) draw();
    }, () => null);
  }, 60000));
  return d;
}

// ----- What a plot shows and says -----
function plotInfo(n) {
  const s = ctx.state();
  const d = seeing ? seeing.data : s.data;
  const G = ctx.G;
  const row = d.plots.find((p) => p.plot === n);
  // (a friend's plot not bought: theirs to buy, nothing for you to do)
  if (!row && seeing) return { plot: n, state: "locked", name: "Not bought", line: "", price: "", label: G.plotName(n, true) + ": not part of " + seeing.name + "'s farm yet" };
  if (!row) {
    // (not bought: the next one is for sale; the rest wait for their level)
    const land = s.rows.land.find((l) => l.plot === n);
    const next = n === d.farm.plots;
    const words = next ? "For sale: " + G.full(land.price) + " farm gold, from level " + land.level : "From level " + (land ? land.level : "?");
    return { plot: n, state: next ? "sale" : "locked", name: next ? "For sale" : "Locked", line: next ? G.short(land.price) + " · level " + land.level : "Level " + (land ? land.level : "?"), price: next ? G.short(land.price) : "", label: "Plot " + (n + 1) + ": " + words };
  }
  // (stage 4a: its soil, said after its other words when it's better than ordinary)
  const tier = row.tier || 0;
  const soilWords = tier ? ", " + G.TIERS[tier].name : "";
  if (!row.crop) return { plot: n, state: "empty", tier, name: "Empty", line: seeing ? "" : "Plant", label: G.plotName(n, true) + ": empty" + soilWords };
  const crop = s.rows.crops.find((c) => c.id === row.crop) || { name: row.crop, grow: 1, regrow: 0 };
  const p = Object.assign({}, row, { started: ms(row.started) });
  const now = ctx.now();
  const stage = G.stageAt(p, crop, now);
  const ripe = stage === "ripe";
  // (what it needs, each kind once; a ripe crop's problems are settled (they took their share): it just says Ripe)
  const mineN = new Set(seeing ? (row.tricks || []).filter((t) => t.mine).map((t) => t.n) : []); // (stage 5c2: your own tricks on a friend's crop)
  const needs = ripe ? [] : [...new Set((row.problems || []).filter((x) => !x.fixed && !mineN.has(x.n)).map((x) => x.kind))];
  const at = G.ripeAt(p, crop);
  const clock = new Date(at - (now - Date.now())).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  const when = ripe ? "Ripe" : "ready at " + clock + ", " + G.readyIn(at - now);
  const needWords = needs.map((k) => (NEEDS[k] || [null, k])[1]);
  // (a plant that crops more than once (grapes): which crop this is)
  const whichCrop = crop.harvests > 1 ? ", crop " + ((row.cycle || 0) + 1) + " of " + crop.harvests : "";
  // (a friend's ripe crop (stage 3b): you can pick some now (as soon as it's ripe: the product owner))
  const pickNow = Boolean(seeing && ripe && row.pick && row.pick.can);
  // (picked by you already (the product owner: "there is no anything told you if you picked or not"): marked so)
  const pickedMine = Boolean(seeing && ripe && row.pick && row.pick.mine);
  // (spotted there by its guard dog: nothing picked, and not again (a caught pick counts as your one): marked so)
  const spotted = Boolean(seeing && ripe && row.pick && row.pick.spotted);
  // (its weeds and bugs, drawn on it: one picture each (a weed and a bug may be on one plant: the product owner))
  const left = ripe ? [] : (row.problems || []).filter((x) => !x.fixed);
  // (stage S2: a special plant (its owner's own); the powers a crop got from the special plants beside it at its start;
  // on a friend's farm, a gift you can take from their special plant)
  const special = crop.special === "plant";
  const boostWords = (row.boosts || []).map((id) => s.rows.crops.find((c) => c.id === id)).filter(Boolean).map((c) => G.boostWords(c));
  const gift = Boolean(seeing && special && row.gift && row.gift.can);
  const giftTaken = Boolean(seeing && special && row.gift && row.gift.taken);
  const helps = special && !seeing && G.NEAR_POWERS.includes(crop.power) ? G.helpsWords(G.neighboursOf(n, d.plots.map((q) => q.plot)).length) : "";
  // (stage 5c2: each weed or bug from a friend on it, in words (its time to pull it, or that it's slowing the crop))
  const tricks = ripe ? [] : (row.tricks || []).map((t) => G.trickWords(t, p, crop, now)).filter(Boolean);
  // (stage P (update 60): every plant picked; "only its owner picks it" only before it, or for a crop planted before it;
  // the guard: its owner's words (for how long once ripe, till when), a friend's only "Guarded")
  const ownersOnly = Boolean(seeing) && (!G.hasPickAll(s.rows) || Boolean(row.own_only));
  const theirs = ownersOnly ? ": only its owner picks it" : "";
  const guardSaid = seeing ? (row.pick && row.pick.guarded ? G.GUARD_FRIEND_WORDS : "") : G.guardWords(p, crop, now);
  return {
    plot: n,
    state: ripe ? "ripe" : "growing",
    crop,
    stage,
    needs,
    pick: pickNow,
    picked: pickedMine,
    // (a plant that crops again, between its crops (grapes): drawn as its plant alone, full size, till ripe)
    between: Boolean(row.cycle > 0 && !ripe && crop.harvests > 1),
    // (stage S3: a special plant's first crop, young or growing: its plant alone (no lanterns or blooms yet), smaller; the
    // farm rework's stage 3e1: only the fallback now, its `:leafy` / `:bloom` cell drawn instead when the sheet has it)
    bare: Boolean(special && !(row.cycle > 0) && (stage === "young" || stage === "growing")),
    // (stage 4c: a rare crop (its owner's own: friends can't pick it); golden once ripe)
    rare: Boolean(row.rare),
    golden: Boolean(row.golden),
    // (stage 4d: a precious crop (bought with golden beans): its owner's own too)
    precious: crop.special === "precious",
    special,
    gift,
    boosts: row.boosts || [],
    spotted,
    tier,
    fast: Boolean(row.fast),
    weeds: left.filter((x) => x.kind === "weeds").length,
    bugs: left.filter((x) => x.kind === "bugs").length,
    started: row.started,
    name: crop.name,
    line: ripe ? (pickNow ? "Pick" : pickedMine ? "Picked" : spotted ? "Spotted" : "Ripe") : G.readyIn(at - now),
    short: ripe ? "" : G.shortTime(at - now),
    tricks,
    label: G.plotName(n, true) + ": " + crop.name.toLowerCase() + whichCrop + ", " + (ripe ? "ripe" : stage + ", " + when) + (needWords.length ? ", " + needWords.join(", ").toLowerCase() : "") + (row.golden ? ", golden" : row.rare ? ", rare" + theirs : crop.special === "precious" ? ", precious" + theirs : crop.special === "giant" ? theirs : special ? ", special plant" + theirs : "") + (helps ? ". " + helps : "") + (boostWords.length ? ", " + boostWords.join(", ") : "") + (gift ? ", a gift for you to take" : giftTaken ? ", you've taken its gift" : "") + (pickNow ? ", you can pick some" : pickedMine ? ", you've picked some" : spotted ? ", its guard dog spotted you here" : "") + (guardSaid ? ". " + guardSaid : "") + soilWords,
    guardSaid,
  };
}

// ----- The top bar: level and XP, farm gold, gems -----
function drawStats(box) {
  const s = ctx.state();
  const d = s.data;
  const G = ctx.G;
  box.textContent = "";
  // (a friend's farm: their level; your gold and gems aren't theirs to show)
  if (seeing) {
    box.append(el("span", "farmLevel", seeing.name + " · level " + seeing.data.friend.level));
    // (stage 3b: said before you pick)
    // (the final review: its words always shown here, as before the rework (R6b): the warning to read before you pick)
    if (seeing.data.friend.guarded) box.append(sign("farmDogSign farmSignKeep", "dog", "A dog guards this farm"));
    return;
  }
  const lv = G.levelOf(Number(d.farm.xp), s.rows.levels);
  // (the rework, stage 1: the level in a round badge, its XP as a ring round it (--xp); "Level N" still its words)
  const level = el("span", "farmLevel");
  level.append(el("span", "farmHidden", "Level "), el("b", "farmLevelN", String(lv.level)));
  level.style.setProperty("--xp", String(lv.toNext ? Math.min(100, (100 * lv.into) / lv.toNext) : 100));
  const bar = el("span", "farmXp");
  bar.setAttribute("role", "progressbar");
  bar.setAttribute("aria-label", "XP to level " + (lv.level + 1));
  bar.setAttribute("aria-valuemin", "0");
  bar.setAttribute("aria-valuemax", String(Math.round(lv.toNext)));
  bar.setAttribute("aria-valuenow", String(Math.floor(lv.into)));
  const fill = el("span");
  fill.style.width = (lv.toNext ? Math.min(100, (100 * lv.into) / lv.toNext) : 100) + "%";
  bar.append(fill);
  // (the short number shown, the full one read: a screen reader reads the hidden words, not "2.7M")
  const money = (cls, icon, n, words, title) => {
    const m = el("span", cls);
    m.title = title;
    const shown = el("span", "", " " + G.short(n));
    shown.setAttribute("aria-hidden", "true");
    m.append(ctx.icon(icon), shown, el("span", "farmHidden", G.full(n) + " " + words));
    m.dataset.full = G.full(n) + " " + words;
    return m;
  };
  const goldN = Number(d.wallet.gold || 0);
  const gemsN = Number(d.wallet.gems || 0);
  const gold = money("farmGold", "coins", goldN, "farm gold", G.full(goldN) + " farm gold");
  const gems = money("farmGems", "gem", gemsN, "gems", "Gems: earned by playing, for later");
  box.append(level, bar, gold, gems);
  // (stage 5b1: acorns, once you've had any (from giant goods: spent at the merchant))
  if (d.wallet.acorns !== undefined) box.append(money("farmAcorns", "acorn", Number(d.wallet.acorns || 0), "acorns", "Acorns: from giant goods, for the travelling merchant"));
  // (your guard dog (stage 3b), while it guards: its name; nothing when it doesn't (no standing nudge to buy food))
  const st = d.settings;
  if (st && st.dog && d.guarded) box.append(sign("farmDogSign", "dog", DOG_NAMES[st.dog] + ": guarding"));
}
// (a sign: its icon and words; on a narrow window just the icon shows, its words kept for the screen reader; the final
// review: a button, so a tap shows its words there (and a hold its bubble, tips.js), never an icon you can't read)
function sign(cls, icon, words) {
  const m = el("button", "farmSign " + cls);
  m.type = "button";
  m.title = words;
  m.setAttribute("aria-label", words);
  m.append(ctx.icon(icon), el("span", "farmSignWords", words));
  m.addEventListener("click", () => m.classList.toggle("farmSignOpen"));
  return m;
}

// ----- The slanted field (stage 2c: GARDEN_FARM_PRD.md R1a and "The slanted field (stage 2c)") -----
// Four layers in `.farmSlant` (its size the picture's; 1 m of the field is `--m`): the field's picture; the plants,
// upright, each standing by its foot point on its plot, drawn bigger than life so a ripe crop fills its plot (BIG), front
// ones over back ones; the plots: 2a's grid
// (rows of gridcells with their buttons) laid out in the field's metres and turned onto the soil by one transform (the
// camera's map of the ground: each button an exact diamond, none overlapping, so the browser's own hit test picks the soil
// you touch; their outlines diamonds too, above the plants); the marks on top (a short time or Ripe, a need, a price tag,
// a padlock). Only the plots can be pressed; the rest are hidden from screen readers (the plots' names say it all).
const SIZE = { young: 0.55, growing: 0.8 }; // (young and growing: the crop's picture smaller, from its foot (as the 3D))
// (the product owner: "make the crops bigger": every picture on the field drawn 1.7 times its real size, so a ripe crop
// fills its plot as in a farm game; the tallest (a tomato on its frame, a sunflower) less, so none stands much over
// 1.6 m in the picture (a cell's metres are its picture's width: about the model's size). Straw lies on its plot as it is)
const BIG = { most: 1.7, tallest: 3 };
const bigness = (name, metres) => (name === "straw" ? 1 : Math.min(BIG.most, BIG.tallest / metres));
const pct = (v) => (v * 100).toFixed(3) + "%";
// (weeds and bugs on a crop (the product owner: "weed should have a small weed, bugs should have a small bug on it"):
// each a little picture from their models (farm_weed, farm_bug); weeds on the soil about its foot (its front half, clear of
// its mark), bugs on the plant (across, and up its height, from its foot). Their sizes: as the crops', bigger than life)
// (grow.js WEED_AT and BUG_AT: where; a bug up and across the part of its plant's picture that shows (the sprite sheet's
// boxes), never its cell's empty corners)
const PEST = { weed: 1.25, bug: 1.9 };
// (the weeds and bugs seen before on this farm: a new one pops in; none pop on a farm's first drawing)
const pestsSeen = new Set();
let pestsOf = null;
// (a plot's picture: the seed mound, the sprout, the crop; straw on a plot not bought)
const pictureOf = (info) => (info.state === "sale" || info.state === "locked" ? "straw" : !info.crop ? null : info.between || info.bare ? info.crop.id + ":vine" : info.stage === "seed" ? "mound" : info.stage === "sprout" ? "sprout" : info.crop.id);

function drawField(field) {
  const G = ctx.G;
  const V = G.FIELD_VIEW;
  const land = /** @type {HTMLElement} */ (field.closest(".farmSlant"));
  const look = ctx.field ? ctx.field() : { picture: null, metres: null, feet: null, sprites: false };
  land.style.setProperty("--fw", String(V.w));
  land.style.setProperty("--fh", String(V.h));
  land.style.aspectRatio = V.w + " / " + V.h;
  const pic = /** @type {HTMLImageElement} */ (land.querySelector(".farmSlantPic"));
  if (look.picture && pic.getAttribute("src") !== look.picture) {
    land.classList.add("plain"); // (plain soil diamonds till the picture has come: a slow network)
    pic.src = look.picture;
  }
  if (!look.picture) land.classList.add("plain");
  // (the plots' grid: made once, its middle on the field's middle at the soil's height, turned by the camera's map)
  if (!field.firstChild) {
    // (the grid: from the back-left plot's corner to the front-right one's, in metres; its middle the field's)
    const grid = { w: 2 * (G.spotOf(23).x + G.FIELD.plot / 2), d: 2 * (G.spotOf(23).z + G.FIELD.plot / 2) };
    const byCell = {};
    for (let p = 0; p < 24; p++) byCell[G.cellOf(p).row + "," + G.cellOf(p).col] = p;
    for (let r = 0; r < 6; r++) {
      const row = el("div", "farmRow");
      row.setAttribute("role", "row");
      for (let c = 0; c < 4; c++) {
        const cell = el("div", "farmCell");
        cell.setAttribute("role", "gridcell");
        cell.dataset.col = String(c);
        cell.dataset.row = String(r);
        // (its place in the grid: its plot's middle (spotOf), in metres from the grid's back-left corner)
        const at = G.spotOf(byCell[r + "," + c]);
        cell.style.left = "calc(" + (at.x - G.FIELD.plot / 2 + grid.w / 2).toFixed(4) + " * var(--m))";
        cell.style.top = "calc(" + (at.z - G.FIELD.plot / 2 + grid.d / 2).toFixed(4) + " * var(--m))";
        cell.style.width = cell.style.height = "calc(" + G.FIELD.plot + " * var(--m))";
        const b = el("button", "farmPlot");
        b.type = "button";
        b.dataset.plot = String(byCell[r + "," + c]);
        cell.append(b);
        row.append(cell);
      }
      field.append(row);
    }
    const mid = G.slantAt(0, 0, G.FIELD.soil);
    const a = (V.az * Math.PI) / 180;
    const e = (V.el * Math.PI) / 180;
    field.style.left = pct(mid.u);
    field.style.top = pct(mid.v);
    field.style.width = "calc(" + grid.w.toFixed(4) + " * var(--m))";
    field.style.height = "calc(" + grid.d.toFixed(4) + " * var(--m))";
    const m = [Math.cos(a), Math.sin(e) * Math.sin(a), -Math.sin(a), Math.sin(e) * Math.cos(a)].map((v) => v.toFixed(6));
    field.style.transform = "translate(-50%, -50%) matrix(" + m.join(", ") + ", 0, 0)";
    // (the soil layer: the same grid, turned the same way, under the plants)
    const soilGrid = /** @type {HTMLElement} */ (land.querySelector(".farmSoil"));
    for (const k of ["left", "top", "width", "height", "transform"]) soilGrid.style[k] = field.style[k];
    for (const cell of field.querySelectorAll(".farmCell")) {
      const sc = el("span", "farmSoilCell");
      const c = /** @type {HTMLElement} */ (cell);
      sc.dataset.plot = /** @type {HTMLElement} */ (c.firstChild).dataset.plot;
      for (const k of ["left", "top", "width", "height"]) sc.style[k] = c.style[k];
      soilGrid.append(sc);
    }
  }
  for (const sc of land.querySelectorAll(".farmSoilCell")) {
    const t = plotInfo(Number(/** @type {HTMLElement} */ (sc).dataset.plot)).tier || 0;
    sc.className = "farmSoilCell" + (t ? " t" + t : "");
  }
  const infos = Array.from({ length: 24 }, (_, n) => plotInfo(n));
  // (the plots: the same buttons, changed in place (one never replaced between a finger's down and up))
  for (const info of infos) {
    const b = /** @type {HTMLElement} */ (field.querySelector('.farmPlot[data-plot="' + info.plot + '"]'));
    b.className = "farmPlot " + info.state + (info.tier ? " soil" + info.tier : "") + (isBusy(info.plot) ? " busy" : "") + (info.plot === onPlot ? " on" : "");
    if (isBusy(info.plot)) b.setAttribute("aria-busy", "true");
    else b.removeAttribute("aria-busy");
    b.tabIndex = info.plot === focusPlot ? 0 : -1;
    b.setAttribute("aria-label", info.label + (info.tricks && info.tricks.length ? ". " + info.tricks.join(" ") : ""));
  }
  // (the plants, each by its foot point, bigger than life (BIG); front over back by its foot's height on the screen)
  const plants = land.querySelector(".farmPlants");
  plants.textContent = "";
  const pests = Boolean(ctx.paint && look.metres && look.metres.weed && look.metres.bug && look.feet && look.feet.weed && look.feet.bug);
  const farmKey = seeing ? seeing.id : "mine";
  const first = pestsOf !== farmKey;
  if (first) pestsSeen.clear();
  pestsOf = farmKey;
  // (stage 7b1: the field's decorations shown (a friend's too; on yours, a style being tried), as pieces with their feet,
  // as the plants: the path under every plant, the far sides' border runs behind them all, the near sides' by their
  // nearest end, the rest by their foot. None covers a plot's foot (the pictures' script checks it); weeds and bugs over
  // a piece are drawn above it, and the marks stay above them all)
  const fdata = seeing ? seeing.data : ctx.state().data;
  const decoPieces = [];
  if (look.decos && fdata && fdata.field_decos) {
    const shown = G.fieldShown(fdata, seeing ? null : triedDeco());
    for (const id of Object.values(shown)) {
      for (const piece of look.decos.pieces[id] || []) {
        const [x, y, w, h] = piece.at;
        const border = /^border_/.test(id);
        const far = border && /^[bl]/.test(piece.key); // (the back runs and the left side's: behind every plant at the farm's slant)
        const z = /^path_/.test(id) ? 1 : far ? 2 : border ? Math.round((y + h) * 10000) : Math.round(G.slantAt(piece.foot[0], piece.foot[1], 0).v * 10000);
        decoPieces.push({ id, piece, x, y, w, h, z });
      }
    }
  }
  // (a weed or a bug over a piece: above it)
  const overPiece = (u, v, z) => decoPieces.reduce((top, p) => (p.z > 2 && u >= p.x && u <= p.x + p.w && v >= p.y && v <= p.y + p.h ? Math.max(top, p.z + 1) : top), z);
  for (const info of infos) {
    let name = pictureOf(info);
    if (!name) continue;
    // (a plant between its crops with no picture of its own in the sheet: the crop's, full size)
    if (/:vine$/.test(name) && !(look.metres && look.metres[name])) name = info.crop.id;
    // (the farm rework, stage 3a1: a growing crop's own stage look (young leafy, growing in bud) when its picture is there;
    // else its ripe one smaller, as before; stage 3e1: a special plant's first crop too, before its bare plant)
    if (info.state === "growing" && !info.between && (info.stage === "young" || info.stage === "growing")) {
      const own = info.crop.id + (info.stage === "young" ? ":leafy" : ":bloom");
      if (look.metres && look.metres[own]) name = own;
    }
    const s = G.spotOf(info.plot);
    const foot = G.slantAt(s.x, s.z, G.FIELD.soil);
    const z = String(Math.round(foot.v * 10000));
    const sized = look.metres && look.metres[name] && look.feet && look.feet[name];
    if (name !== "straw") {
      const shade = el("span", "farmShade");
      shade.style.left = pct(foot.u);
      shade.style.top = pct(foot.v);
      shade.style.zIndex = z;
      plants.append(shade);
    }
    const p = el("span", "farmPlant" + (isBusy(info.plot) ? " busy" : "") + (info.golden ? " golden" : info.rare ? " rare" : info.precious ? " precious" : info.special ? " special" : ""));
    p.dataset.plot = String(info.plot);
    p.dataset.picture = name;
    p.style.left = pct(foot.u);
    p.style.top = pct(foot.v);
    p.style.zIndex = z;
    if (sized && ctx.paint) {
      const [fx, fy] = look.feet[name];
      // (stage 3a1: a stage's own picture sized as its ripe one, so it never jumps between stages)
      const ripeName = /:(leafy|bloom)$/.test(name) && look.metres[info.crop.id] ? info.crop.id : name;
      const k = ((info.state === "growing" && !info.between && SIZE[info.stage]) || 1) * bigness(ripeName, look.metres[ripeName]);
      p.style.width = p.style.height = "calc(" + look.metres[name] + " * var(--m))";
      p.style.transformOrigin = pct(fx) + " " + pct(fy);
      p.style.transform = "translate(-" + pct(fx) + ", -" + pct(fy) + ")" + (k !== 1 ? " scale(" + k + ")" : "");
      ctx.paint(p, name === "straw" || /:(vine|leafy|bloom)$/.test(name) ? name : info.crop ? info.crop.id : name, name === "straw" || info.between || info.bare || /:(leafy|bloom)$/.test(name) ? "ripe" : info.stage);
      // (its sheet's see-through-ness read now, ready for the first tap on it (stage 6b2: either sheet); once a sheet in the
      // page's life: one canvas read of each (the first about 400 KB), never again on a redraw)
      readSheet(urlOf(p));
    } else {
      // (no pictures: a coloured round by the crop's kind, as 2a's)
      p.classList.add("round");
      p.dataset.kind = info.crop ? info.crop.kind || "veg" : "straw";
    }
    plants.append(p);
    if (pests && info.state === "growing" && (info.weeds || info.bugs)) {
      const k = ((!info.between && SIZE[info.stage]) || 1) * (sized ? bigness(name, look.metres[name]) : 1);
      // (the part of its picture that shows: from its foot up to its top, from its left to its right, in metres)
      const box = (sized && look.boxes && look.boxes[name]) || [0.25, 0.3, 0.75, 1];
      const fx = sized ? look.feet[name][0] : 0.5;
      const fy = sized ? look.feet[name][1] : 1;
      const m = sized ? look.metres[name] * k : 0.3;
      const tall = Math.max(0, fy - box[1]) * m;
      const mid = ((box[0] + box[2]) / 2 - fx) * m;
      const half = ((box[2] - box[0]) / 2) * m;
      for (let i = 0; i < info.weeds; i++) {
        const [dx, dz] = G.WEED_AT[i % G.WEED_AT.length];
        const at = G.slantAt(s.x + dx, s.z + dz, G.FIELD.soil);
        const w = pest("weed", info, i, look);
        w.style.left = pct(at.u);
        w.style.top = pct(at.v);
        w.style.zIndex = String(overPiece(at.u, at.v, Math.round(at.v * 10000)));
        plants.append(w);
      }
      for (let i = 0; i < info.bugs; i++) {
        const [across, , up] = G.BUG_AT[i % G.BUG_AT.length];
        const b = pest("bug", info, i, look);
        b.style.left = "calc(" + pct(foot.u) + " + " + (mid + across * half).toFixed(4) + " * var(--m))";
        b.style.top = "calc(" + pct(foot.v) + " - " + (up * tall).toFixed(4) + " * var(--m))";
        b.style.zIndex = String(overPiece(foot.u, foot.v - (up * tall) / G.FIELD_VIEW.h, Number(z) + 1));
        plants.append(b);
      }
    }
  }
  for (const p of decoPieces) {
    const d = el("span", "farmFieldDeco");
    d.dataset.deco = p.id;
    d.setAttribute("aria-hidden", "true");
    d.style.left = pct(p.x);
    d.style.top = pct(p.y);
    d.style.width = pct(p.w);
    d.style.height = pct(p.h);
    const st = G.pieceStyle(look.decos.px, p.piece.cell);
    d.style.backgroundImage = "url(" + JSON.stringify(look.decos.url) + ")";
    d.style.backgroundSize = st.size;
    d.style.backgroundPosition = st.position;
    d.style.zIndex = String(p.z);
    plants.append(d);
  }
  // (the marks: a short time or Ripe (with its need, if any), a price tag for sale, a padlock when locked)
  const marks = land.querySelector(".farmMarks");
  marks.textContent = "";
  for (const info of infos) {
    const words = info.state === "ripe" ? (info.pick ? "Pick" : info.picked ? "Picked" : info.spotted ? "Spotted" : "Ripe") : info.state === "growing" ? info.short : info.state === "sale" ? info.price : "";
    const need = (info.needs || []).find((k) => k === "dry" || !pests);
    const icon = info.state === "ripe" ? (info.pick ? "hand" : info.picked ? "circle-check" : info.spotted ? "dog" : "sparkles") : info.state === "sale" ? "tag" : info.state === "locked" ? "lock" : need && NEEDS[need] ? NEEDS[need][0] : null;
    if (!words && !icon && !info.gift) continue;
    const s = G.spotOf(info.plot);
    const at = G.slantAt(s.x + 0.27, s.z + 0.27, G.FIELD.soil); // (toward the plot's front corner: clear of its plant's middle)
    const bare = info.state === "growing" && !icon && !info.rare && !info.precious && !info.special && !info.gift; // (just a time)
    const plainRipe = info.state === "ripe" && !info.pick && !info.picked && !info.spotted;
    const m = el("span", "farmMark " + info.state + (bare ? " bare" : "") + (plainRipe ? " plainRipe" : "") + (info.plot === onPlot ? " onPlot" : "") + (info.needs && info.needs.length ? " needs" : "") + (info.picked ? " picked" : "") + (info.golden ? " golden" : info.rare ? " rare" : info.precious ? " precious" : info.special ? " special" : "") + (info.gift ? " gift" : ""));
    m.dataset.plot = String(info.plot);
    m.style.left = pct(at.u);
    m.style.top = pct(at.v);
    m.style.zIndex = String(Math.round(at.v * 10000));
    if (icon) m.append(ctx.icon(icon));
    if (info.rare) m.append(info.golden ? document.createTextNode("★ ") : ctx.icon("sparkles")); // (no emoji: UI.md)
    else if (info.precious) m.append(ctx.icon("star")); // (stage 4d: precious)
    else if (info.special) m.append(ctx.icon("flower")); // (stage S2: a special plant)
    if (info.gift) m.append(ctx.icon("gift")); // (a friend's special plant: a gift to take, during a visit only)
    // (the rework, stage 1: the words in their own span: a growing plot's time shows on the plot you're on, or on every plot by
    // the switch; "Ripe" kept in its text (the plot's own name says it to a screen reader) and shown as the sparkle alone;
    // Pick, prices and the rest always shown)
    if (words) m.append(el("span", "farmMarkWords" + (info.state === "growing" ? " time" : ""), words));
    marks.append(m);
  }
  // (this drawing's weeds and bugs: seen now; a farm's first drawing pops none)
  if (first) for (const e of plants.querySelectorAll(".pop")) e.classList.remove("pop");
  markHelped();
  about();
}
// (stage S2: the plots a special plant helps, outlined: the one you're on (pointed at, focused or tapped), or, holding
// its seed, the empty plot you're on (where it would go); none on a friend's farm or for a plant with no power on them)
let helpedNow = [];
let planting = null; // (a special plant's seed about to go in: { plot, crop }, asked first: its plots outlined meanwhile)
function helpedPlots() {
  if (planting && !seeing && ctx.state() && ctx.state().ready) return { plots: ctx.G.neighboursOf(planting.plot, ctx.state().data.plots.map((q) => q.plot)), crop: planting.crop };
  if (seeing || onPlot === null || onPlot >= 24 || !ctx.state() || !ctx.state().ready) return { plots: [], crop: null };
  const G = ctx.G;
  const info = plotInfo(onPlot);
  const heldCrop = held && held.what === "plant" && info.state === "empty" ? cropOf(held.crop) : null;
  const c = heldCrop || (info.special ? info.crop : null);
  if (!c || c.special !== "plant" || !ctx.G.NEAR_POWERS.includes(c.power)) return { plots: [], crop: null };
  return { plots: G.neighboursOf(onPlot, ctx.state().data.plots.map((q) => q.plot)), crop: c };
}
function markHelped() {
  if (!dialog) return;
  const { plots, crop } = helpedPlots();
  helpedNow = plots;
  for (const b of dialog.querySelectorAll(".farmPlot")) {
    const on = plots.includes(Number(/** @type {HTMLElement} */ (b).dataset.plot));
    b.classList.toggle("helped", on);
    if (on) /** @type {HTMLElement} */ (b).dataset.helper = crop.id;
    else delete /** @type {HTMLElement} */ (b).dataset.helper;
  }
}
// (one weed or bug picture on a crop; a new one pops in)
function pest(name, info, i, look) {
  const e = el("span", "farmPest " + name);
  e.dataset.plot = String(info.plot);
  const [fx, fy] = look.feet[name];
  e.style.width = e.style.height = "calc(" + look.metres[name] + " * var(--m))";
  e.style.transformOrigin = pct(fx) + " " + pct(fy);
  e.style.transform = "translate(-" + pct(fx) + ", -" + pct(fy) + ") scale(" + PEST[name] + ")";
  ctx.paint(e, name, "ripe");
  const key = info.plot + ":" + info.started + ":" + name + ":" + i;
  if (!pestsSeen.has(key)) {
    pestsSeen.add(key);
    e.classList.add("pop");
  }
  return e;
}

// ----- What just happened, shown on the field (the product owner: "there is no anything told you if you picked or not";
// "now it is all text"): a picture rising from the plot with a few words, and a card over the field. Both for the eye
// only: the live region says it in words (sayInFarm). Each goes by itself (a timer, so calm motion still sees it) -----
// (stage S3: `later`: a second or third rise from one plot (the honey's fruit, the marigolds' XP, a luck) starts a moment
// after the one before, so they never sit on top of each other)
function rise(plot, picture, icon, words, later = 0) {
  if (plot === 100) return; // (stage 4e: the big bed's words are said in its line, never over a field plot)
  const land = dialog && dialog.querySelector(".farmSlant");
  if (!land) return;
  const G = ctx.G;
  const s = G.spotOf(plot);
  const at = G.slantAt(s.x, s.z, G.FIELD.soil);
  const f = el("span", "farmRise");
  f.setAttribute("aria-hidden", "true");
  f.style.left = pct(at.u);
  f.style.top = pct(at.v);
  f.append(picOrIcon(picture, icon, "farmRisePic"));
  if (words) f.append(el("span", "farmRiseWords", words));
  if (later) f.style.animationDelay = later * 0.45 + "s";
  land.append(f);
  setTimeout(() => f.remove(), 1700 + later * 450);
}
function toast(picture, icon, words, more) {
  const land = dialog && dialog.querySelector(bedView ? ".farmBigBed" : ranchOn ? ".farmRanch" : ".farmSlant"); // (stage 4e: over the big bed when it's shown; 5a1: the ranch)
  if (!land) return;
  for (const t of land.querySelectorAll(".farmToast")) t.remove();
  const t = el("div", "farmToast");
  t.setAttribute("aria-hidden", "true");
  const text = el("span", "farmToastWords");
  text.append(el("strong", "", words));
  if (more) text.append(el("span", "farmToastMore", more));
  t.append(picOrIcon(picture, icon, "farmToastPic"), text);
  land.append(t);
  setTimeout(() => t.remove(), more ? 4200 : 2800);
}
// (another farm shown: what happened on the last one's field goes)
function clearShown() {
  if (dialog) for (const e of dialog.querySelectorAll(".farmToast, .farmRise")) e.remove();
}
// (a picture from the sheet (a crop, a weed, a bug); its icon when the sheet isn't there)
function picOrIcon(picture, icon, cls) {
  const p = el("span", cls);
  if (picture && ctx.paint) ctx.paint(p, picture, "ripe");
  if (!p.classList.contains("sprite")) {
    p.classList.add("icon");
    p.append(ctx.icon(icon || "sparkles"));
  }
  return p;
}

// (the line under the field: the plot you're on (in focus, pointed at or held), or what's next; not a live region (the
// plot's own name is said when it's focused))
let onPlot = null;
function about() {
  const line = dialog && dialog.querySelector(".farmOn");
  if (!line) return;
  const s = ctx.state();
  if (!s || !s.ready) return void (line.textContent = "");
  if (onPlot !== null) {
    // (stage S2: holding a special plant's seed over an empty plot: the plots it would help there)
    const h = helpedPlots();
    const holding = h.crop && plotInfo(onPlot).state === "empty" ? " " + h.crop.name + " here: " + ctx.G.helpsWords(h.plots.length).replace(/^./, (x) => x.toLowerCase()) + "." : "";
    return void (line.textContent = plotInfo(onPlot).label + "." + holding);
  }
  const now = ctx.now();
  const items = [];
  for (const row of (seeing ? seeing.data : s.data).plots) {
    if (!row.crop) continue;
    const crop = s.rows.crops.find((c) => c.id === row.crop);
    if (crop) items.push({ plot: row.plot, name: crop.name, ripeAt: ctx.G.ripeAt(Object.assign({}, row, { started: ms(row.started) }), crop) });
  }
  line.textContent = ctx.G.nextUp(items, now);
}
function setOn(n) {
  if (onPlot === n) return;
  onPlot = n;
  if (!dialog) return;
  for (const b of dialog.querySelectorAll(".farmPlot")) b.classList.toggle("on", Number(/** @type {HTMLElement} */ (b).dataset.plot) === n);
  // (the rework, stage 1: the plot you're on shows its time on the field (times on the other plots by the player's switch))
  for (const m of dialog.querySelectorAll(".farmMark")) m.classList.toggle("onPlot", Number(/** @type {HTMLElement} */ (m).dataset.plot) === n);
  markHelped();
  about();
}

// (the grid's keys: arrows between plots, Home and End along a row; one Tab stop)
function keys(event) {
  const b = event.target.closest && event.target.closest(".farmPlot");
  if (!b) return;
  const G = ctx.G;
  const at = G.cellOf(Number(b.dataset.plot));
  let row = at.row;
  let col = at.col;
  if (event.key === "ArrowUp") row--;
  else if (event.key === "ArrowDown") row++;
  else if (event.key === "ArrowLeft") col--;
  else if (event.key === "ArrowRight") col++;
  else if (event.key === "Home") col = 0;
  else if (event.key === "End") col = 3;
  else return;
  event.preventDefault();
  event.stopPropagation();
  row = Math.max(0, Math.min(5, row));
  col = Math.max(0, Math.min(3, col));
  const field = b.closest(".farmField");
  const next = field.querySelector('.farmCell[data-row="' + row + '"][data-col="' + col + '"] .farmPlot');
  if (!next) return;
  b.tabIndex = -1;
  /** @type {HTMLElement} */ (next).tabIndex = 0;
  focusPlot = Number(/** @type {HTMLElement} */ (next).dataset.plot);
  /** @type {HTMLElement} */ (next).focus();
}

// ----- Tapping: the obvious thing -----
// (a crop by its id; a rare seed's (veg.potato~rare) is its crop's (stage 4c))
const cropOf = (id) => ctx.state().rows.crops.find((c) => c.id === String(id).split("~")[0]) || { id, name: id };
function tap(n) {
  const s = ctx.state();
  if (!s || !s.ready) return;
  if (n < 24) focusPlot = n; // (the big bed isn't the field's Tab stop)
  const info = plotInfo(n);
  if (seeing) {
    if (held && held.what === "trick") {
      // (stage L, once update 47's there: only on crops growing half an hour or more: said here, no call)
      if (info.state === "growing" && info.crop && ctx.G.noDayLimits(ctx.state().rows.levels) && Number(info.crop.grow) < ctx.G.TRICK_FROM) return sayInFarm("Tricks only on crops that grow for half an hour or more.");
      if (info.state === "growing") return trickOn(n, held.kind);
      toast(null, "ban", "Only on a growing crop", "Tricks go on young growing crops.");
      return sayInFarm("Tricks go on young growing crops.");
    }
    if (info.pick) return pickOut([n]);
    if (info.needs && info.needs.length) return helpOut([n]);
    if (info.gift) return takeGift(n); // (stage S2: a gift from their special plant, after any help it needs)
    // (a ripe crop you can't pick: the server says why (too small, picked already…))
    if (info.state === "ripe" && seeing.data.real) return pickOut([n]);
    return sayInFarm(info.label.replace(/^(Plot \d+|The big bed): /, seeing.name + "'s " + ctx.G.plotName(n).replace(/^Plot/, "plot").replace(/^the /, "") + ": ") + ".");
  }
  if (busy.has(n)) return;
  // (holding seeds, a plot that isn't empty acts as without them: a ripe one harvested, one that needs it tended, else how
  // it's doing (the product owner, 25 December 2026: a plot's seed stays in your hand))
  if (held && !(held.what === "plant" && info.state !== "empty")) return useHeld(n, info);
  if (info.state === "sale") return showPanel("shop:items");
  if (info.state === "locked") return sayInFarm(info.label.replace(/^Plot \d+: /, "This plot comes ").replace("From level", "at level") + ".");
  if (info.state === "empty") return pick(n);
  if (info.state === "ripe") return queue("harvest", null, n);
  if (info.needs && info.needs.length) return queue("tend", null, n);
  sayInFarm(info.crop.name + ": " + info.stage + ", " + info.label.split(", ").slice(2).join(", ") + "." + (info.tricks && info.tricks.length ? " " + info.tricks.join(" ") : ""));
}
// ----- A friend's farm (stage 3a): visiting, helping -----
// (their farm opened in the window: their field drawn as yours is, with only Help to do on it)
async function visitFriend(id) {
  if (pending) flush(); // (your own taps still waiting: sent first)
  const d = dialog;
  const me = ++visits;
  try {
    const data = await ctx.visitFarm(id);
    if (dialog !== d || me !== visits || !dialog) return;
    seeing = { id, name: data.friend.name, data };
    ranchOn = false; // (a friend's field first: its crops to help)
    forgetRanch();
    clearShown();
    helpBusy.clear();
    helpNext.clear();
    panel = null;
    onPlot = null;
    if (held) hold(null);
    draw();
    const gifts = (data.plots || []).some((q) => q.gift && q.gift.can); // (stage S2)
    sayInFarm("You're visiting " + seeing.name + "'s farm. Tap a crop that needs a hand to help" + ("real" in data && data.real ? ", or a ripe one marked Pick to pick some." : ".") + (gifts ? " A special plant with the gift sign has a gift for you: tap it." : ""));
    const first = dialog && dialog.querySelector('.farmPlot[tabindex="0"]');
    if (first) /** @type {HTMLElement} */ (first).focus();
  } catch (problem) {
    if (dialog !== d || me !== visits || !dialog) return;
    sayInFarm(ctx.words(problem));
    draw(); // (still your farm: drawn, if the window was waiting on this visit)
  }
}
function leaveFriend() {
  if (!seeing) return;
  visits++;
  if (held) hold(null);
  const was = seeing.name;
  seeing = null;
  forgetRanch();
  clearShown();
  onPlot = null;
  forgetFriends(); // (the signs may have changed: read again)
  showPanel("friends");
  sayInFarm("Back from " + was + "'s farm.");
}
// (helping: their crops' problems that have come fixed by the server; your tending XP, within the day's limit)
async function helpOut(plots) {
  if (!seeing || !plots.length) return;
  // (a help on its way: these wait their turn, marked)
  if (helping) {
    plots.forEach((n) => helpNext.add(n));
    return void refreshField();
  }
  helping = true;
  const who = seeing;
  plots.forEach((n) => helpBusy.add(n));
  refreshField();
  try {
    const a = await ctx.help(who.id, plots);
    if (!seeing || seeing.id !== who.id) return;
    seeing = Object.assign({}, seeing, { data: a });
    const fixed = (a.done || []).reduce((n, x) => n + x.fixed, 0);
    const tr = a.trick_reward && (a.trick_reward.xp || a.trick_reward.gold) ? " Pulling a friend's weed or bug: " + ctx.G.trickPulledWords(a.trick_reward.xp, a.trick_reward.gold) + "." : ""; // (stage 5c2)
    const plainXp = a.trick_reward ? Math.round((Number(a.xp || 0) - Number(a.trick_reward.xp || 0)) * 100) / 100 : a.xp;
    sayInFarm(fixed ? "You helped " + who.name + ": " + fixed + (fixed === 1 ? " problem" : " problems") + " fixed" + (plainXp ? " (+" + plainXp + " XP)." : a.help_xp_left === 0 ? " (no more helping XP today)." : a.trick_reward ? "." : " (friends' tricks give no XP).") + tr : "Nothing there needs a hand right now.");
    for (const x of a.done || []) if (x.fixed) rise(x.plot, null, "hand-heart", "Fixed!");
    if (fixed) toast(null, "hand-heart", "You helped " + who.name + "!", fixed + (fixed === 1 ? " problem" : " problems") + " fixed" + (a.xp ? ": +" + a.xp + " XP." : "."));
    if (a.levels && a.levels.length) {
      levelUp(a.levels);
      ctx.reload().catch(() => null); // (a level up's gold and gems: your farm read again)
    }
  } catch (problem) {
    sayInFarm(ctx.words(problem));
    toast(null, "ban", "Couldn't help", ctx.words(problem));
  } finally {
    helping = false;
    helpBusy.clear();
    if (dialog) draw();
    const next = seeing && seeing.id === who.id ? [...helpNext] : [];
    helpNext.clear();
    if (next.length) helpOut(next);
  }
}
// (picking (stage 3b): their ripe crops past their pick time, a tenth each; a guard dog may catch you)
let picking = false;
let tricking = false;
const PICK_WHY = {
  "picked already": "you've picked it already",
  spotted: "its guard dog spotted you there: the crop stays with its owner",
  rare: "it's rare: only its owner picks it",
  precious: "it's precious: only its owner picks it",
  giant: "it's a giant: only its owner picks it",
  "too small to pick": "it's too small to pick: its owner keeps at least 70%",
  "they keep the rest": "friends have picked all they can: its owner keeps the rest",
  "picked 3 times": "it's been picked 3 times: its owner keeps the rest",
  plant: "it's a special plant: only its owner picks it", // (stage S2)
  feed: "it's grass for their animals: only its owner cuts it", // (stage 5a1)
  guarded: "guard berries keep friends from picking it for now", // (stage P)
  "no paddock": "it's grass: you'll need a paddock (from level 15) to pick it", // (stage P)
};
async function pickOut(plots, note = "") {
  if (!seeing || picking || !plots.length) return;
  picking = true;
  const who = seeing;
  plots.forEach((n) => pickBusy.add(n));
  refreshField();
  try {
    const a = await ctx.pick(who.id, plots);
    if (!seeing || seeing.id !== who.id) return;
    seeing = Object.assign({}, seeing, { data: a });
    const said = [];
    const got = {};
    for (const x of a.done || []) got[x.item || x.crop] = (got[x.item || x.crop] || 0) + x.n;
    // (stage P: "2 × rare potato", "25 giant pumpkins")
    const names = Object.entries(got).map(([item, n]) => {
      const c = cropOf(item.split("~")[0]);
      return c.special === "giant" ? ctx.G.giantFruitWords(n, c) : n + " × " + (/~rare$/.test(item) ? "rare " + c.name.toLowerCase() : c.name);
    });
    if (names.length) said.push("You picked " + names.join(", ") + " from " + who.name + "'s farm.");
    const fines = (a.caught || []).reduce((t, x) => t + Number(x.fine), 0);
    const dogWords = who.name + "'s guard dog spotted you picking! The crop stays with them" + (fines ? ", and you gave them " + ctx.G.full(fines) + " farm gold." : ".");
    if ((a.caught || []).length) said.push(dogWords);
    // (seen: each crop's picture rising from its plot with its count; a card over the field)
    const picOf = (id) => (cropOf(id).special === "giant" ? cropOf(id).base : id); // (a giant's picture: its base's, as the harvest's)
    for (const x of a.done || []) rise(x.plot, picOf(x.crop), "hand", "+" + x.n);
    for (const x of a.caught || []) rise(x.plot, null, "dog", "Spotted!");
    const first = (a.done || [])[0];
    if ((a.caught || []).length) toast(null, "dog", "Spotted by the guard dog!", (names.length ? "You picked " + names.join(", ") + ". " : "") + "The crop stays with " + who.name + (fines ? ": you gave them " + ctx.G.full(fines) + " farm gold." : "."));
    else if (first) toast(picOf(first.crop), "hand", "You picked " + names.join(", ") + "!", "It's in your warehouse.");
    // (nothing picked: why, crop by crop (the server says))
    if (!said.length) {
      const whys = (a.skipped || []).map((x) => plotInfo(x.plot).name + ": " + (PICK_WHY[x.why] || x.why));
      const why = [...new Set(whys)];
      said.push(whys.length ? "Nothing picked. " + why.join(". ") + "." : "Nothing picked.");
      toast(null, "hand", "Nothing picked", why.length === 1 ? why[0].replace(/^[^:]+: /, "").replace(/^./, (c) => c.toUpperCase()) + "." : why.length ? "See why below the field." : "");
    }
    if (note) said.push(note);
    sayInFarm(said.join(" "));
  } catch (problem) {
    sayInFarm(ctx.words(problem));
    toast(null, "ban", "Nothing picked", ctx.words(problem));
  } finally {
    picking = false;
    pickBusy.clear();
    if (dialog) draw();
  }
}
function pickAll() {
  if (!seeing) return;
  const infos = Array.from({ length: 24 }, (_, n) => plotInfo(n));
  // (stage P: the big bed's giant too)
  if (ctx.G.hasPickAll(ctx.state().rows) && seeing.data.plots.some((p) => p.plot === 100)) infos.push(plotInfo(100));
  const can = infos.filter((i) => i.pick).map((i) => i.plot);
  // (stage P: ripe grass left for a picker with no paddock: said, beside what's picked)
  const grassLeft = ctx.G.hasPickAll(ctx.state().rows) && !ctx.state().data.ranch && infos.some((i) => i.state === "ripe" && i.crop && i.crop.special === "feed");
  const note = grassLeft ? "Grass left: " + PICK_WHY["no paddock"] + "." : "";
  if (can.length) return pickOut(can, note); // (with nothing else to pick, the ripe ones below: the server says why for each, grass too)
  // (ripe crops none of which you can pick: the server says why (too small, picked already…))
  const ripe = infos.filter((i) => i.state === "ripe").map((i) => i.plot);
  if (ripe.length) return pickOut(ripe);
  sayInFarm("Nothing on " + seeing.name + "'s farm is ripe yet.");
}
// (a trick: a weed or bug on their young crop, where they've said yes)
async function trickOn(n, kind) {
  if (!seeing || helping || picking || tricking) return; // (a quick double tap: one trick)
  tricking = true;
  const who = seeing;
  try {
    const a = await ctx.trick(who.id, n, kind);
    if (!seeing || seeing.id !== who.id) return;
    seeing = Object.assign({}, seeing, { data: a });
    const one = kind === "weeds" ? "weed" : "bug";
    const crop = plotInfo(n).name.toLowerCase();
    // (stage 5c2: what you got for it, and how long they have)
    sayInFarm("You put a " + one + " on " + who.name + "'s " + crop + "." + (a.reward ? " " + ctx.G.trickSentWords(a.reward.xp, a.reward.gold, who.name, Date.parse(a.reward.until), ctx.now(), kind === "bugs" && ctx.G.hasF2(ctx.state().rows)) : ""));
    if (a.levels && a.levels.length) levelUp(a.levels);
    if (a.reward && a.me && ctx.state() && ctx.state().data) {
      const d = ctx.state().data;
      if (d.farm) Object.assign(d.farm, { level: a.me.level, xp: a.me.xp });
      if (a.me.gold !== undefined) d.wallet = Object.assign({}, d.wallet, { gold: a.me.gold });
    }
    toast(one, kind === "weeds" ? "leaf" : "bug", "You put a " + one + " on " + who.name + "'s " + crop + "!");
    // (stage L: the bag's last one used: the tool let go)
    const st = ctx.state();
    if (st && ctx.G.noDayLimits(st.rows.levels) && !(Number(st.data.items[ctx.G.TRICK_ITEMS[kind]]) > 0)) hold(null);
  } catch (problem) {
    sayInFarm(ctx.words(problem));
    toast(null, "ban", "No trick there", ctx.words(problem));
  } finally {
    tricking = false;
  }
  if (dialog) draw();
}
// (stage S2: a gift from a friend's special plant: a seed of your grade's day crop, once a friend a plant; given by the
// game, so they lose nothing)
let gifting = false;
async function takeGift(n) {
  if (!seeing || gifting) return;
  gifting = true;
  const who = seeing;
  const plant = plotInfo(n).name.toLowerCase();
  try {
    const a = await ctx.takeGift(who.id, n);
    if (!seeing || seeing.id !== who.id) return;
    seeing = Object.assign({}, seeing, { data: a });
    const g = a.gift || {};
    const seedWords = g.n + " " + (cropOf(g.seed).one || cropOf(g.seed).name).toLowerCase() + (g.n === 1 ? " seed" : " seeds");
    sayInFarm("A gift from " + who.name + "'s " + plant + ": " + seedWords + ". It's in your seed bag; " + who.name + " loses nothing.");
    toast(g.seed, "gift", "A gift from " + who.name + "'s " + plant + "!", seedWords + ", in your seed bag.");
    rise(n, g.seed, "gift", "+" + g.n);
  } catch (problem) {
    sayInFarm(ctx.words(problem));
    toast(null, "ban", "No gift", ctx.words(problem));
  } finally {
    gifting = false;
  }
  if (dialog) draw();
}
// (Help all: every crop of theirs that needs a hand)
function helpAll() {
  if (!seeing) return;
  const needing = Array.from({ length: 24 }, (_, n) => plotInfo(n)).concat(hasBed() ? [plotInfo(BED)] : []).filter((i) => i.needs && i.needs.length).map((i) => i.plot);
  if (!needing.length) return sayInFarm("Nothing on " + seeing.name + "'s farm needs a hand right now.");
  helpOut(needing);
}

// (the seed picker: your seed bag, the last seed first; "Buy seeds" when it's empty)
function pick(n) {
  const picker = dialog.querySelector(".farmPicker");
  const s = ctx.state();
  const holding = n === null; // (the Seeds tool: choose the seeds to hold)
  const words = holding ? "Hold seeds:" : "Plant in " + ctx.G.plotName(n).replace(/^Plot/, "plot") + ":";
  picker.textContent = "";
  picker.hidden = false;
  picker.setAttribute("role", "group");
  picker.setAttribute("aria-label", words.replace(":", ""));
  picker.append(el("span", "farmPickerTitle", words));
  // (stage 4c: rare seeds listed after the others, never first by "last seed"; planted as <crop>~rare)
  // (stage 4e: the big bed's picker giants only; the field's never a giant)
  const forBed = n === BED || (n === null && bedView);
  const seeds = Object.entries(s.data.items).filter(([k, c]) => c > 0 && ctx.G.itemOf(k) && ctx.G.itemOf(k).kind === "seed").map(([k, c]) => ({ crop: cropOf(ctx.G.itemOf(k).crop), rare: ctx.G.itemOf(k).rare, count: c })).filter((x) => (x.crop.special === "giant") === forBed);
  // (stage 4d: precious seeds after the ordinary ones, before the rare: never first by "last seed")
  const late = (x) => ctx.G.seedRank(x.crop, x.rare);
  seeds.sort((a, b) => late(a) - late(b) || Number(!late(b) && b.crop.id === lastSeed) - Number(!late(a) && a.crop.id === lastSeed) || (a.crop.sort || 0) - (b.crop.sort || 0));
  for (const { crop, rare, count } of seeds) {
    const b = el("button", "farmSeed" + (rare ? " rare" : ""));
    b.type = "button";
    const id = crop.id + (rare ? "~rare" : "");
    b.dataset.seed = id;
    b.append(el("span", "farmPic" + (rare ? " rare" : "")), el("span", "", (rare ? "Rare " + crop.name.toLowerCase() : crop.name) + " × " + count));
    if (rare) b.append(ctx.icon("sparkles"));
    else if (crop.special === "precious") b.append(ctx.icon("star")); // (stage 4d: as in the hotbar)
    else if (crop.special === "plant") b.append(ctx.icon("flower")); // (stage S2: a special plant, as in the hotbar)
    else if (crop.special === "travel" || crop.special === "trip") b.append(ctx.icon("map")); // (stage 6b2: a travel seed, from your pet's trips; 6t: travel berries' seed, the merchant's)
    b.querySelector(".farmPic").dataset.stage = "ripe";
    b.querySelector(".farmPic").dataset.kind = crop.kind || "veg";
    if (ctx.paint) ctx.paint(b.querySelector(".farmPic"), crop.id, "ripe");
    b.setAttribute("aria-label", "Plant " + (rare ? "rare " : "") + crop.name.toLowerCase() + " (" + (rare ? count + " rare seeds: " + ctx.G.goldenWords().replace(/\.$/, "") : crop.special === "travel" ? ctx.G.travelSeedWords(ctx.state().rows, crop, count) + ", " + crop.label : crop.special === "trip" ? count + (count === 1 ? " seed" : " seeds") + ": its berries take your pet travelling, " + crop.label : count + " seeds, " + crop.label) + ")");
    if (crop.level > ctx.state().data.farm.level) {
      // (seeds you can't plant yet (a reward ahead of your level): shown, waiting)
      b.disabled = true;
      b.append(el("span", "farmItemPrice", " · from level " + crop.level));
      b.setAttribute("aria-label", crop.name + " seeds: from level " + crop.level);
    }
    b.addEventListener("click", () => {
      picker.hidden = true;
      if (!rare && crop.special !== "precious" && crop.special !== "plant" && crop.special !== "travel" && crop.special !== "trip") lastSeed = crop.id; // (stage 6b2: nor a travel seed; 6t: nor travel berries')
      if (holding) {
        hold({ what: "plant", crop: id });
        const tool = dialog && dialog.querySelector('[data-tool="plant"]');
        if (tool) /** @type {HTMLElement} */ (tool).focus();
      } else {
        // (the product owner, 25 December 2026: a plot's seed stays in your hand, so you can tap or drag across more empty
        // plots (as the Seeds tool's); not the big bed's giant, nor your last seed)
        if (n !== BED && count > 1) hold({ what: "plant", crop: id });
        queue("plant", id, n);
        const back = plotButton(n);
        if (back) /** @type {HTMLElement} */ (back).focus();
      }
    });
    picker.append(b);
  }
  if (!seeds.length) {
    const buy = el("button", "farmBuySeeds", "Buy seeds");
    buy.type = "button";
    buy.addEventListener("click", () => {
      picker.hidden = true;
      if (ctx.openPanel) ctx.openPanel(forBed ? "shop:items" : "shop:seeds"); // (giant seeds are in the Items tab)
      else sayInFarm("Buy seeds in the Shop.");
    });
    picker.append(el("span", "", forBed ? "No giant seeds: buy one in the Shop. " : "Your seed bag is empty. "), buy);
  }
  const cancel = el("button", "farmCancel", "Cancel");
  cancel.type = "button";
  cancel.addEventListener("click", () => {
    picker.hidden = true;
    const back = holding ? dialog.querySelector('[data-tool="plant"]') : plotButton(n);
    if (back) /** @type {HTMLElement} */ (back).focus();
  });
  picker.append(cancel);
  const first = picker.querySelector("button");
  if (first) /** @type {HTMLElement} */ (first).focus();
}
// (taps of the same kind within 0.3 s go to the server together; shown at once)
function queue(what, crop, n) {
  if (pending && (pending.what !== what || pending.crop !== crop)) flush();
  if (!pending) pending = { what, crop, plots: [], timer: 0 };
  if (!pending.plots.includes(n)) pending.plots.push(n);
  busy.add(n);
  clearTimeout(pending.timer);
  pending.timer = setTimeout(flush, 300);
  if (dialog) drawField(dialog.querySelector(".farmField"));
}
async function flush() {
  const p = pending;
  pending = null;
  if (!p) return;
  clearTimeout(p.timer);
  if (!ctx.state() || !ctx.state().ready) {
    // (the farm closed meanwhile: nothing sent, nothing left waiting)
    p.plots.forEach((n) => busy.delete(n));
    return;
  }
  // (digging up anything planted: asked first (R1a's safeguard: the plots are small); a crop that's sprouted doesn't give
  // its seed back)
  const planted = p.what === "dig" ? p.plots.filter((n) => plotInfo(n).crop) : [];
  if (planted.length) {
    const sprouted = planted.some((n) => plotInfo(n).stage !== "seed");
    const one = plotInfo(planted[0]).crop.name.toLowerCase();
    const fastFed = planted.some((n) => plotInfo(n).fast);
    const regrows = planted.filter((n) => (plotInfo(n).crop.harvests || 1) > 1 && (plotInfo(n).stage !== "seed" || plotInfo(n).between));
    const again = regrows.length ? (planted.length === 1 ? " It won't crop again, and no seed comes back." : " Plants that crop again won't, once dug up.") : "";
    const rareOnes = planted.filter((n) => plotInfo(n).rare);
    // (stage 4d: a precious crop sprouted and dug up: lost, its golden beans with it, said first)
    const preciousLost = planted.filter((n) => plotInfo(n).precious && plotInfo(n).stage !== "seed").map((n) => plotInfo(n).crop);
    const giantLost = planted.filter((n) => plotInfo(n).crop.special === "giant" && plotInfo(n).stage !== "seed").map((n) => plotInfo(n).crop.name.toLowerCase());
    const giantWords = giantLost.length ? " Your " + giantLost[0] + " will be lost." : ""; // (stage 4e)
    // (stage S2: a special plant's seed never comes back, even before it sprouts: said with the crops it had to come)
    const specials = planted.filter((n) => plotInfo(n).special);
    // (its crops still to come, the one growing or ripe now among them: crop 3 of 4 has 2)
    const leftOf = (n) => plotInfo(n).crop.harvests - ((ctx.state().data.plots.find((q) => q.plot === n) || {}).cycle || 0);
    const leftWords = (n) => (leftOf(n) === 1 ? "its last crop is lost." : "its " + leftOf(n) + " crops to come are lost.");
    const specialWords = specials.length ? " A special plant's seed never comes back: " + (specials.length === 1 ? leftWords(specials[0]) : "their crops to come are lost.") : "";
    const lostBeans = preciousLost.reduce((t, c) => t + (c.beans || 0), 0);
    const lostNames = [...new Set(preciousLost.map((c) => c.name))];
    const preciousWords = preciousLost.length ? " Your " + (lostNames.length === 1 ? lostNames[0] : lostNames.slice(0, -1).join(", ") + " and " + lostNames[lostNames.length - 1]) + " will be lost (" + lostBeans + (lostBeans === 1 ? " golden bean)." : " golden beans).") : "";
    const rareWords = rareOnes.length ? (rareOnes.some((n) => plotInfo(n).stage !== "seed") ? " A rare crop dug up is lost" + (rareOnes.some((n) => plotInfo(n).golden) ? ", and its 2 golden beans" : "") + "." : " A rare seed comes back rare.") : "";
    const onlySpecial = specials.length === planted.length;
    const words = (onlySpecial ? "" : sprouted ? "Seeds come back only before they sprout." : "The seed goes back in your bag.") + (onlySpecial ? "" : again) + rareWords + preciousWords + giantWords + specialWords + (fastFed ? (planted.length === 1 ? " The fast fertiliser used on it is lost." : " Fast fertiliser used on them is lost.") : "") + (planted.some((n) => /^Guarded/.test(plotInfo(n).guardSaid || "")) ? (planted.length === 1 ? " The guard berries on it are lost." : " The guard berries on any of them are lost.") : ""); // (stage P)
    const ok = await ctx.askYesNo(planted.length === 1 ? "Dig up the " + one + " on " + ctx.G.plotName(planted[0]).replace(/^Plot/, "plot") + "?" : "Dig up " + planted.length + " crops?", { words, yes: "Dig up", no: "Keep it", danger: true });
    if (!ok) {
      p.plots.forEach((n) => busy.delete(n));
      if (dialog) draw();
      return;
    }
  }
  // (stage S2: a special plant's seed (never back, one at a time): asked first, the plots it will help outlined)
  const sp = p.what === "plant" ? cropOf(p.crop) : null;
  if (sp && sp.special === "plant") {
    const n = p.plots[0];
    const powered = ctx.G.NEAR_POWERS.includes(sp.power);
    planting = powered ? { plot: n, crop: sp } : null;
    markHelped();
    const near = ctx.G.neighboursOf(n, ctx.state().data.plots.map((q) => q.plot));
    const seedCrop = ctx.G.daySeedOf(ctx.state().data.farm.level, ctx.state().rows.crops);
    const helps = powered ? ctx.G.helpsWords(near.length) + (near.length ? " (" + near.map((x) => "plot " + (x + 1)).join(", ") + "): " + ctx.G.powerWords(sp) : "") + ". " : sp.power === "seeds" && seedCrop ? "Each harvest also gives " + Number(sp.power_n) + " " + ctx.G.seedName(seedCrop).toLowerCase() + ". " : "";
    const ok = await ctx.askYesNo("Plant the " + sp.name.toLowerCase() + " on " + ctx.G.plotName(n).replace(/^Plot/, "plot") + "?", { words: helps + sp.harvests + " crops, each a day apart, then it's done. Its seed never comes back if you dig it up.", yes: "Plant it", no: "Not here" });
    planting = null;
    markHelped();
    if (!ok) {
      p.plots.forEach((x) => busy.delete(x));
      if (dialog) draw();
      return;
    }
  }
  try {
    const answer = await ctx.act(p.plots, p.what, p.crop);
    report(p, answer);
  } catch (problem) {
    sayInFarm(ctx.words(problem));
    await ctx.reload().catch(() => null);
  } finally {
    p.plots.forEach((n) => busy.delete(n));
  }
  if (dialog && ctx.state() && ctx.state().ready) draw();
}
// (fast fertiliser's refusals, in words)
const FAST_WHY = {
  "three today": "you've used 3 fast bags today: more tomorrow",
  "nearly ripe": "under half an hour left: a fast bag would save only minutes",
  "ripe already": "it's ripe already",
  "no fast fertiliser left": "no fast fertiliser left",
  special: "no fast fertiliser on special plants (ordinary fertiliser is fine)", // (stage S2)
  "one at a time": "one of each special plant at a time: this one's growing already", // (stage S2)
  grass: "fast fertiliser isn't for grass (the ranch's grass grows at its own pace)", // (stage 5b1)
  guard: "fast fertiliser isn't for guard berries: they grow at their own pace", // (stage P: gems never buy protection)
  "the event is over": "its event is over: its seeds come back with it next year", // (stage 7c1)
};
// (stage 7c1: nothing bought with gems speeds an event's crops; its token in words by the plot's crop's kind ("their
// moon lanterns come at their own pace"))
function eventFastWhy(n) {
  const row = ((seeing ? seeing.data : ctx.state().data).plots || []).find((p) => p.plot === n);
  return "fast fertiliser isn't for an event's crops: their " + ctx.G.kindTokens(ctx.state().rows, row ? cropOf(row.crop).event : null).token_many + " come at their own pace";
}
// (what happened, in words: said in the live region)
function report(p, a) {
  const G = ctx.G;
  const done = (a && a.done) || [];
  const said = [];
  if (p.what === "plant" && done.length) said.push("Planted " + done.length + " × " + (/~rare$/.test(p.crop || "") ? "rare " + cropOf(p.crop).name.toLowerCase() : cropOf(p.crop).name) + ".");
  if (p.what === "harvest" && done.length) {
    const by = {};
    let xp = 0;
    for (const x of done) (by[x.crop] = (by[x.crop] || 0) + x.fruit), (xp += Number(x.xp || 0));
    // (stage 4e: a giant's harvest said first, its own way: "A giant pumpkin! 253 pumpkins")
    const giants = done.filter((x) => cropOf(x.crop).special === "giant");
    for (const x of giants) {
      const c = cropOf(x.crop);
      const base = cropOf(c.base);
      // (stage P: its own fruit ("make the big fruit a separate fruit"): "A giant pumpkin! 253 giant pumpkins")
      const fruitWords = G.hasPickAll(ctx.state().rows) ? G.giantFruitWords(x.fruit, c) : x.fruit + " × " + base.name.toLowerCase();
      said.push("A " + c.name.toLowerCase() + "! " + fruitWords + " (+" + Math.round(Number(x.xp || 0) * 100) / 100 + " XP).");
      bedView = true; // (its See it is there)
      toast(c.base, "sparkles", "A " + c.name.toLowerCase() + "! " + fruitWords, ctx.seeIt ? "See it on your island, and take a photo with Photo." : "It's in your warehouse.");
      if (ctx.seeIt) seeItOffer();
    }
    const rest = Object.entries(by).filter(([id]) => cropOf(id).special !== "giant");
    if (rest.length) said.push("Harvested " + rest.map(([id, n]) => n + " × " + G.goodsName(cropOf(id))).join(", ") + " (+" + Math.round(xp * 100) / 100 + " XP).");
    // (a plant that crops again (grapes): how many more crops it has, or that it was its last: one line for them all)
    const again = [];
    for (const x of done) {
      const row = ((a && a.plots) || []).find((q) => q.plot === x.plot);
      const c = cropOf(x.crop);
      if (!(c.harvests > 1)) continue;
      if (row && row.crop === x.crop && row.cycle > 0) {
        const more = c.harvests - row.cycle;
        again.push(c.name + " on plot " + (x.plot + 1) + ": " + more + (more === 1 ? " more crop" : " more crops") + " to come");
      } else again.push(c.name + " on plot " + (x.plot + 1) + ": that was its last crop");
    }
    if (again.length) said.push(again.join("; ") + ".");
    // (stage S2: what the special plants beside a crop gave it; the lantern tree's seeds)
    for (const x of done) {
      const by = (x.boosts || []).map((id) => cropOf(id)).filter(Boolean);
      const honey = by.filter((c) => c.power === "fruit").map((c) => c.name.toLowerCase());
      if (x.extra > 0 && honey.length) {
        said.push(cropOf(x.crop).name + " on plot " + (x.plot + 1) + ": +" + x.extra + " from the " + honey.join(" and the ") + ".");
        rise(x.plot, x.crop, "flower", "+" + x.extra);
      }
      // (stage S3: marigolds' gain named: "+14.4 XP from the marigolds", rising as the honey's fruit)
      const marig = by.filter((c) => c.power === "xp");
      if (marig.length) {
        const gain = G.xpExtra(Number(cropOf(x.crop).xp), plotInfo(x.plot).tier || 0, marig.reduce((t, c) => t + Number(c.power_n), 0));
        said.push(cropOf(x.crop).name + " on plot " + (x.plot + 1) + ": +" + gain + " XP from the " + marig.map((c) => c.name.toLowerCase()).join(" and the ") + ".");
        rise(x.plot, null, "flower", "+" + gain + " XP", x.extra > 0 ? 1 : 0);
      }
      if (x.seeds && x.seeds.n) said.push("The " + cropOf(x.crop).name.toLowerCase() + " gave " + x.seeds.n + " " + (cropOf(x.seeds.crop).one || cropOf(x.seeds.crop).name).toLowerCase() + " seeds too.");
    }
    const picked = done.reduce((n, x) => n + (x.picked || 0), 0);
    if (picked) said.push("Friends picked " + picked + " of them first.");
    const lost = done.reduce((n, x) => n + (x.lost || 0), 0);
    if (lost) said.push(lost + " lost to weeds, bugs or dry soil: tend crops while they grow.");
    // (update 70: what friends' bugs ate; grapes' farm gold)
    const ate = done.reduce((n, x) => n + (x.ate || 0), 0);
    if (ate) said.push("Friends' bugs ate " + ate + ": pull bugs early to save the rest.");
    const grapes = done.reduce((n, x) => n + (Number(x.grapes) || 0), 0);
    if (grapes) said.push("+" + G.full(grapes) + " farm gold from the grapes beside them.");
    // (stage 7c1: an event's crops: their red lanterns; after the event, their worth in farm gold, in the ledger)
    const lanterns = done.reduce((n, x) => n + (Number(x.lanterns) || 0), 0);
    // (stage 7g1: each crop's kind's token: "+4 red lanterns", "+4 moon lanterns")
    const tok = (x) => G.kindTokens(ctx.state().rows, cropOf(x.crop).event);
    if (lanterns) {
      // (each kind's tokens their own sum: a tester's two events at once)
      const sums = new Map();
      for (const x of done.filter((y) => Number(y.lanterns) > 0)) {
        const t = tok(x);
        const was = sums.get(t.token_many) || { t, n: 0 };
        sums.set(t.token_many, { t, n: was.n + Number(x.lanterns) });
      }
      said.push([...sums.values()].map((v) => "+" + G.tokenWord(v.n, v.t)).join(", ") + ".");
      for (const x of done.filter((y) => Number(y.lanterns) > 0)) rise(x.plot, null, "sparkles", "+" + G.tokenWord(x.lanterns, tok(x)), 1);
    } else if (done.some((x) => cropOf(x.crop).special === "event")) said.push("Its event is over: its " + tok(done.find((x) => cropOf(x.crop).special === "event")).token_many + " came as farm gold.");
    // (stage 5a1: grass cut, with a paddock: Put it in the trough, in a small card)
    if (!seeing && done.some((x) => cropOf(x.crop).special === "feed")) troughCard(dialog, ctx, sayInFarm, () => dialog && draw());
  }
  // (stage 4a: lucky harvests, in one calm card (never a reel), said in the live region too; each rising from its plot)
  // (stage 4c: golden and rare harvests, said first; a collection a harvest completed)
  const golden = p.what === "harvest" ? done.filter((x) => x.golden) : [];
  const rareOnes = p.what === "harvest" ? done.filter((x) => x.rare && !x.golden) : [];
  if (golden.length) {
    said.push(golden.map((x) => "Golden " + cropOf(x.crop).name.toLowerCase() + "! " + x.beans + " golden beans").join("; ") + ".");
    toast(golden[0].crop, "sparkles", "Golden " + cropOf(golden[0].crop).name.toLowerCase() + "! " + golden[0].beans + " golden beans", "Golden beans are for Blue and Purple crystal soil.");
    for (const x of golden) rise(x.plot, x.crop, "sparkles", "★ +" + x.beans);
  }
  if (rareOnes.length) said.push("Rare " + rareOnes.map((x) => cropOf(x.crop).name.toLowerCase()).join(", ") + ": rare fruit sells for twice as much.");
  const completed = ((a && a.completed) || []).map((n) => ctx.G.COLLECTIONS.find((c) => c.n === n)).filter(Boolean);
  if (completed.length) said.push(completed.map((c) => c.name).join(", ") + (completed.length === 1 ? " is" : " are") + " complete: claim it in the Crop book.");
  // (stage 4d: a precious crop's first harvest: kept on the Crop book's shelf)
  const kept = p.what === "harvest" ? done.filter((x) => x.keepsake) : [];
  if (kept.length) said.push("Kept on the Crop book's shelf: your first " + kept.map((x) => cropOf(x.crop).name).join(" and your first ") + ".");
  const lucky = p.what === "harvest" ? done.filter((x) => x.luck) : [];
  if (lucky.length) {
    const L = (x) => G.MUTATIONS.find((m) => m.id === x.luck) || { name: x.luck, words: "" };
    const line = (x) => (L(x).price > 1 ? L(x).name + " " + cropOf(x.crop).name.toLowerCase() + ": " + L(x).words : cropOf(x.crop).name + ": " + L(x).words.replace(/!$/, "").toLowerCase());
    said.push("Lucky! " + lucky.map(line).join("; ") + ".");
    // (stage S3: beside a clover patch the odds are its × 1.5: said so)
    const cloverOf = (x) => (x.boosts || []).map((id) => cropOf(id)).find((c) => c.power === "luck");
    const clover = cloverOf(lucky[0]);
    const odds = G.luckWords(plotInfo(lucky[0].plot).tier || 0, clover ? Number(clover.power_n) : 1).replace(" harvests is lucky", " harvests is lucky" + (clover ? " beside the " + clover.name.toLowerCase() : ""));
    if (lucky.some(cloverOf)) said.push("Luckier beside the " + cloverOf(lucky.find(cloverOf)).name.toLowerCase() + ".");
    if (!golden.length) toast(lucky[0].crop, "sparkles", lucky.length === 1 ? "Lucky! " + line(lucky[0]) : "Lucky harvests! " + lucky.map(line).join("; "), odds); // (a golden card first)
    for (const x of lucky) rise(x.plot, x.crop, "sparkles", "★".repeat(L(x).stars || 1) + " " + L(x).name, (x.extra > 0 ? 1 : 0) + ((x.boosts || []).some((id) => cropOf(id).power === "xp") ? 1 : 0));
  }
  if (p.what === "feed_fast" && done.length) {
    const x = done[0];
    said.push("Fast fertiliser: ready " + G.readyIn(x.skip * 1000).replace("in ", "") + " sooner" + (x.fixed ? ", and the " + (x.fixed === 1 ? "problem" : "problems") + " it skipped fixed" : "") + (x.left_today !== undefined ? " (" + x.left_today + " more today)." : "."));
    rise(x.plot, null, "zap", "−" + G.shortTime(x.skip * 1000));
  }
  if (p.what === "tend" && done.length) said.push("Tended " + done.length + (done.length === 1 ? " plot." : " plots."));
  // (stage 5c2: a friend's weed or bug pulled: your reward)
  const pulled = p.what === "tend" ? done.filter((x) => x.reward).reduce((t, x) => ({ xp: Math.round((t.xp + Number(x.reward.xp)) * 100) / 100, gold: t.gold + Number(x.reward.gold) }), { xp: 0, gold: 0 }) : null;
  if (pulled && (pulled.xp || pulled.gold)) said.push("Pulling a friend's weed or bug: " + ctx.G.trickPulledWords(pulled.xp, pulled.gold) + ".");
  if (p.what === "dig" && done.length) said.push(done.every((x) => x.seed) ? "Dug up: the seed's back in your bag." : "Dug up.");
  if (p.what === "feed" && done.length) said.push("Fertilised: " + done.map((x) => G.readyIn(x.skip * 1000).replace("in ", "")).join(", ") + " sooner.");
  for (const x of (a && a.skipped) || []) said.push(G.plotName(x.plot, true) + ": " + (x.why === "event" ? eventFastWhy(x.plot) : FAST_WHY[x.why] || x.why) + ".");
  for (const l of (a && a.levels) || []) said.push("Level " + l.level + "! +" + G.full(l.gold) + " farm gold, +" + l.gems + " gems.");
  if (said.length) sayInFarm(said.join(" "));
  if (a && a.levels && a.levels.length) levelUp(a.levels);
}

// ----- The tools: hold one, then tap or drag across plots -----
function hold(tool) {
  held = tool;
  if (!dialog) return;
  if (!(held && held.what === "guard")) {
    const gc = dialog.querySelector(".farmGuardCard");
    if (gc) gc.remove(); // (stage P: the guard berries put down: their card too)
  }
  dialog.querySelector(".farmSlant").classList.toggle("holding", Boolean(held));
  drawTools(dialog.querySelector(".farmTools"));
  if (held) {
    const what = held.what === "plant" ? (/~rare$/.test(held.crop) ? "rare " + cropOf(held.crop).name.toLowerCase() + " seeds" : ctx.G.seedName(cropOf(held.crop))) + ": tap or drag across empty plots" : held.what === "dig" ? "the trowel: tap or drag across crops to dig them up" : held.what === "trick" ? "a " + (held.kind === "weeds" ? "weed" : "bug") + ": tap one of " + (seeing ? seeing.name + "'s" : "their") + " young crops to put it there" : held.what === "fast" ? "fast fertiliser: tap one growing crop (it asks first)" : held.what === "guard" ? "guard berries: tap one of your crops to guard it (it asks how many hours)" : "fertiliser: tap growing crops";
    sayInFarm("Holding " + what + ". Tap the tool again (or Escape) to put it down.");
  }
}
function useHeld(n, info) {
  if (held.what === "plant") {
    if (info.state !== "empty") return;
    const left = (ctx.state().data.items["seed." + held.crop] || 0) - (pending && pending.what === "plant" && pending.crop === held.crop ? pending.plots.length : 0);
    if (left < 1) return sayInFarm("No " + cropOf(held.crop).name.toLowerCase() + " seeds left.");
    return queue("plant", held.crop, n);
  }
  if (held.what === "dig" && info.crop) return queue("dig", null, n);
  if (held.what === "feed" && info.state === "growing") return queue("feed", null, n);
  if (held.what === "fast") return fastOne(n, info);
  if (held.what === "guard") return guardOne(n, info);
}
// ----- Guard berries (stage P, update 60): one crop at a time, never by dragging; "How many hours?" with − and + (your
// last choice, first 4; at most the berries you have), then Guard; you keep holding them for the next crop. Each berry
// an hour friends can't pick it once it's ripe (from now on a ripe one); refusals (nobody can pick it anyway, too small)
// are the server's, nothing spent -----
let guardHours = 4;
let guarding = false;
function guardOne(n, info) {
  if (guarding || busy.has(n) || !dialog) return;
  const G = ctx.G;
  const s = ctx.state();
  if (!info.crop) return sayInFarm("Guard berries go on a crop: plant something first.");
  const have = Number(s.data.items[G.GUARD_ITEM] || 0);
  if (!have) {
    hold(null);
    return sayInFarm("No guard berries left: grow them from seeds in the Shop.");
  }
  let hours = Math.max(1, Math.min(have, guardHours));
  const old = dialog.querySelector(".farmGuardCard");
  if (old) old.remove();
  const card = el("div", "farmGuardCard");
  card.setAttribute("role", "group");
  const where = info.crop.name.toLowerCase() + " on " + G.plotName(n).replace(/^Plot/, "plot");
  card.setAttribute("aria-label", "Guard the " + where);
  const count = el("output", "farmGuardCount");
  count.setAttribute("aria-live", "polite");
  const less = el("button", "farmGuardLess", "−");
  const more = el("button", "farmGuardMore", "+");
  less.type = more.type = "button";
  less.setAttribute("aria-label", "An hour less");
  more.setAttribute("aria-label", "An hour more");
  less.title = "An hour less";
  more.title = "An hour more";
  const show = () => {
    count.textContent = hours + (hours === 1 ? " hour" : " hours");
    less.disabled = hours <= 1;
    more.disabled = hours >= have;
  };
  less.addEventListener("click", () => ((hours = Math.max(1, hours - 1)), show()));
  more.addEventListener("click", () => ((hours = Math.min(have, hours + 1)), show()));
  const go = el("button", "farmGuardGo", "Guard");
  const no = el("button", "farmGuardNo", "Cancel");
  go.type = no.type = "button";
  const close = () => {
    card.remove();
    const back = dialog && dialog.querySelector('.farmTool[data-tool="guard"]');
    if (back) /** @type {HTMLElement} */ (back).focus();
  };
  no.addEventListener("click", close);
  go.addEventListener("click", async () => {
    if (guarding) return;
    guarding = true;
    go.disabled = true;
    guardHours = hours;
    try {
      busy.add(n);
      const a = await ctx.guard(n, hours);
      const g = a && a.guarded;
      const until = g && g.until ? Date.parse(g.until) : null;
      const ripe = info.state === "ripe";
      sayInFarm("Guarded with " + hours + (hours === 1 ? " berry" : " berries") + ": " + (ripe && until ? "friends can't pick the " + info.crop.name.toLowerCase() + " till " + G.clockWords(until, ctx.now()) + "." : "friends can't pick the " + info.crop.name.toLowerCase() + " for " + G.hoursOf(g ? Number(g.hours) : hours) + " once it's ripe."));
    } catch (problem) {
      sayInFarm(ctx.words(problem));
    } finally {
      guarding = false;
      busy.delete(n);
      card.remove();
      if (dialog && ctx.state() && ctx.state().ready) draw();
      const back = dialog && (plotButton(n) || dialog.querySelector('.farmTool[data-tool="guard"]'));
      if (back) /** @type {HTMLElement} */ (back).focus(); // (focus never left on nothing)
    }
  });
  card.append(ctx.icon("shield"), el("b", "", " Guard the " + where + ": how many hours?"), el("span", "farmAbout", " " + G.GUARD_TOOL_WORDS), less, count, more, go, no);
  show();
  addCard(card);
  go.focus();
}
// (fast fertiliser (stage 4a): one crop at a time, never by dragging, always asked first with what it does: the new ripe
// time ("friends can pick from then") and the bags left (stage L: as many as you have; before update 47, 3 a day))
let fasting = false;
async function fastOne(n, info) {
  if (fasting || busy.has(n)) return;
  const G = ctx.G;
  const s = ctx.state();
  if (info.state !== "growing") return sayInFarm("Fast fertiliser goes on a growing crop.");
  // (stage 5b1: never on grass (once update 51's there): said before asking)
  if (info.crop && info.crop.special === "feed" && G.hasGiantGoods(s.rows)) return sayInFarm("Fast fertiliser isn't for grass: the ranch's grass grows at its own pace.");
  if (info.crop && info.crop.special === "guard") return sayInFarm("Fast fertiliser isn't for guard berries: they grow at their own pace.");
  const row = s.data.plots.find((p) => p.plot === n);
  const p = Object.assign({}, row, { started: ms(row.started) });
  const now = ctx.now();
  const skip = G.fastSkip(p, info.crop, now);
  if (!skip) return sayInFarm("Under half an hour left: a fast bag would save only minutes.");
  if (!(s.data.items["fertiliser.fast"] > 0)) return sayInFarm("No fast fertiliser left: it's in the Shop's Items.");
  // (before update 47: 3 a day, today by the farm's clock (the window may have stayed open past the day's change))
  const old = !G.noDayLimits(s.rows.levels);
  const today = G.farmDay(ctx.now());
  const used = today === s.data.day ? ((s.data.counts || {})[today] || {}).feed_fast || 0 : 0;
  if (old && used >= G.OLD_FAST_A_DAY) return sayInFarm("You've used 3 fast bags today: more tomorrow.");
  const left = old ? G.OLD_FAST_A_DAY - used - 1 + " more left today after this." : s.data.items["fertiliser.fast"] - 1 + " left after this.";
  const off = now - Date.now();
  const clock = (t) => new Date(t - off).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  const was = G.ripeAt(p, info.crop);
  fasting = true;
  try {
    const ok = await ctx.askYesNo("Use fast fertiliser on the " + info.crop.name.toLowerCase() + " on " + ctx.G.plotName(n).replace(/^Plot/, "plot") + "?", {
      words: "Ripe at " + clock(G.ripeAt(Object.assign({}, p, { skip: (p.skip || 0) + skip }), info.crop)) + " instead of " + clock(was) + ": friends can pick from then. " + left, // (stage 5c2: by the ripe time's sum, holds and all)
      yes: "Use it",
      no: "Not now",
    });
    if (!ok) return;
    busy.add(n);
    refreshField();
    const answer = await ctx.act([n], "feed_fast", null);
    report({ what: "feed_fast", plots: [n] }, answer);
  } catch (problem) {
    sayInFarm(ctx.words(problem));
    await ctx.reload().catch(() => null);
  } finally {
    fasting = false;
    busy.delete(n);
    if (dialog && ctx.state() && ctx.state().ready) draw();
  }
}
// ----- Picking a plot: what you see (stage 2c, R1a) -----
// As isometric games pick: a crop's picture, front to back, where it's solid (its pixel in the sprite sheet isn't
// see-through), else the soil under the pointer. The crops are drawn bigger than life, so a ripe one covers the soil of
// the plot behind it: tapping the crop acts on its own plot. Keys act on the focused plot; a drag goes by the soil
// (each sprite sheet's see-through-ness, read once, by its address: { w, h, a } (stage 6b2: a second sheet, the travel
// crops'))
const sheetAlpha = new Map();
const urlOf = (el_) => (/url\("?([^")]+)"?\)/.exec(el_.style.backgroundImage) || [])[1] || null;
function readSheet(url) {
  if (!url || sheetAlpha.has(url) || !ctx.field || !ctx.field().sprites) return;
  sheetAlpha.set(url, { w: 0, h: 0, a: null });
  const img = new Image();
  img.onload = () => {
    try {
      const c = document.createElement("canvas");
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      const g = c.getContext("2d", { willReadFrequently: true });
      g.drawImage(img, 0, 0);
      const d = g.getImageData(0, 0, c.width, c.height).data;
      const a = new Uint8Array(c.width * c.height);
      for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3];
      sheetAlpha.set(url, { w: c.width, h: c.height, a });
    } catch (problem) {
      sheetAlpha.set(url, { w: 0, h: 0, a: null }); // (can't read it: the soil alone picks)
    }
  };
  img.src = url;
}
// (the plot whose crop's picture is solid at this point on the screen, front to back; else the soil's; else null)
function plotSeen(x, y) {
  if (!dialog) return null;
  const plants = [...dialog.querySelectorAll(".farmPlant.sprite")].sort((p, q) => Number(/** @type {HTMLElement} */ (q).style.zIndex) - Number(/** @type {HTMLElement} */ (p).style.zIndex));
  for (const p of plants) {
    const el_ = /** @type {HTMLElement} */ (p);
    if (el_.dataset.picture === "straw") continue; // (straw lies flat on its own plot)
    const url = urlOf(el_);
    readSheet(url);
    const sa = url && sheetAlpha.get(url);
    if (!sa || !sa.a) continue;
    const r = el_.getBoundingClientRect();
    if (x < r.left || x >= r.right || y < r.top || y >= r.bottom) continue;
    const [bx, by] = el_.style.backgroundPosition.split(" ").map(parseFloat); // (its cell, as the sheet's shares)
    const cols = Math.round(parseFloat(el_.style.backgroundSize.split(" ")[0]) / 100);
    const rows = Math.round(parseFloat(el_.style.backgroundSize.split(" ")[1]) / 100);
    const cw = sa.w / cols;
    const ch = sa.h / rows;
    const col = cols > 1 ? Math.round((bx / 100) * (cols - 1)) : 0;
    const row = rows > 1 ? Math.round((by / 100) * (rows - 1)) : 0;
    const sx = Math.floor(col * cw + ((x - r.left) / r.width) * cw);
    const sy = Math.floor(row * ch + ((y - r.top) / r.height) * ch);
    if (sa.a[sy * sa.w + sx] > 60) return Number(el_.dataset.plot);
  }
  const under = plotUnder({ clientX: x, clientY: y });
  return under ? under.plot : null;
}

// (a drag with a tool, the safeguards for small plots (R1a): the plot the finger goes down on (the one you see there) is
// outlined and named at once, and acted on when the finger lifts there, or when the drag reaches another plot's middle
// part (then both, and each one after); lifted off the field or away from it first: nothing (WCAG 2.5.2). A drag takes a
// plot only in the inner part of its diamond (by the soil), so a drag along a row never picks up its neighbours)
const INNER = 0.7;
let liftHandled = false; // (a held tool's press handled by the pointer: the click that follows isn't a second tap)
let clearOn = 0; // (a touch's naming of its plot kept a moment after the finger lifts)
function plotUnder(event) {
  const land = dialog && /** @type {HTMLElement} */ (dialog.querySelector(".farmSlant"));
  if (!land) return null;
  const r = land.getBoundingClientRect();
  if (!r.width || !r.height) return null;
  const at = ctx.G.fieldAt((event.clientX - r.left) / r.width, (event.clientY - r.top) / r.height);
  return ctx.G.plotAt(at.x, at.z);
}
function dragStart(event) {
  if (event.button > 0 || dragging) return; // (a right click, or a second finger while one drags: nothing)
  const b = event.target.closest && event.target.closest(".farmPlot");
  if (!b) return;
  liftHandled = false;
  clearTimeout(clearOn);
  const seen = plotSeen(event.clientX, event.clientY);
  const n = seen === null ? Number(b.dataset.plot) : seen;
  setOn(n);
  if (!held) return;
  dragging = { first: n, done: new Set() };
  try {
    event.currentTarget.setPointerCapture(event.pointerId);
  } catch (problem) {
    // (no capture: the drag still works over the plots)
  }
}
function dragMove(event) {
  if (!dragging || !held || held.what === "fast" || held.what === "guard") return; // (fast fertiliser and guard berries: one crop at a time, never by dragging)
  const under = plotUnder(event);
  if (!under || under.near > INNER) return;
  setOn(under.plot);
  if (under.plot === dragging.first && !dragging.done.size) return;
  for (const n of [dragging.first, under.plot]) {
    if (dragging.done.has(n)) continue;
    dragging.done.add(n);
    tap(n);
  }
}
function dragEnd(event) {
  const d = dragging;
  dragging = null;
  // (a finger: its plot stays named a moment (no flicker on a quick tap), then what's next)
  if (event && event.pointerType && event.pointerType !== "mouse") clearOn = setTimeout(() => setOn(null), 1200);
  if (!d || !held || event.type === "pointercancel") return;
  // (a real finger or mouse lifting is followed by the browser's click; a made-up event isn't)
  liftHandled = event.isTrusted;
  if (liftHandled) setTimeout(() => (liftHandled = false), 400); // (no click came (a drag): the next one counts)
  // (lifted on the plot it went down on (the one you see there), and nothing taken yet: that one now)
  const seen = plotSeen(event.clientX, event.clientY);
  if (!d.done.size && seen === d.first) tap(d.first);
}
// (Tend all and Harvest all: one call each)
function allWhere(test) {
  const out = [];
  for (let n = 0; n < 24; n++) if (!busy.has(n) && test(plotInfo(n))) out.push(n);
  if (hasBed() && !busy.has(BED) && test(plotInfo(BED))) out.push(BED); // (stage 4e: Tend all and Harvest all include the big bed)
  return out;
}
function tendAll() {
  if (!ctx.state() || !ctx.state().ready || seeing) return;
  const plots = allWhere((i) => i.state === "growing" && i.needs && i.needs.length > 0);
  if (!plots.length) return sayInFarm("Nothing needs tending.");
  if (pending) flush();
  plots.forEach((n) => queue("tend", null, n));
  flush();
}
function harvestAll() {
  if (!ctx.state() || !ctx.state().ready || seeing) return;
  const plots = allWhere((i) => i.state === "ripe");
  if (!plots.length) return sayInFarm("Nothing's ripe yet.");
  if (pending) flush();
  plots.forEach((n) => queue("harvest", null, n));
  flush();
}
function toolButton(key, icon, words, run, isPressed, count, picture) {
  const b = el("button", "farmTool");
  b.type = "button";
  b.dataset.tool = key;
  // (on a narrow short screen only its picture (and a count) shows: its words are still its name)
  b.setAttribute("aria-label", words + (count !== undefined ? " × " + count : ""));
  b.title = b.getAttribute("aria-label");
  b.append(picture ? picOrIcon(picture, icon, "farmToolPic") : ctx.icon(icon), el("span", "farmToolWord", words));
  if (count !== undefined) b.append(el("span", "farmCount", " × " + count));
  if (isPressed !== undefined) b.setAttribute("aria-pressed", String(isPressed));
  b.addEventListener("click", run);
  return b;
}
function drawTools(box) {
  if (!box) return;
  const s = ctx.state();
  const had = document.activeElement && box.contains(document.activeElement) ? /** @type {HTMLElement} */ (document.activeElement).dataset.tool : null;
  box.textContent = "";
  if (!s || !s.ready) return;
  // (a friend's farm: Help all, every crop of theirs that needs a hand)
  if (seeing) {
    box.append(toolButton("helpAll", "hand-heart", "Help all", helpAll));
    const f = seeing.data.friend;
    // (stage 3b, once update 40's there: Pick all and the tricks between real friends: not settings, a game feature)
    if ("real" in seeing.data) {
      if (seeing.data.real) box.append(toolButton("pickAll", "hand", "Pick all", pickAll));
      if (f.tricks_ok) {
        const holding = (kind) => Boolean(held && held.what === "trick" && held.kind === kind);
        // (stage L, once update 47's there: weeds and bugs from your bag, their counts on the tools; with none, a tap says
        // so (no pop-up to buy))
        const bag = ctx.G.noDayLimits(s.rows.levels);
        const count = (kind) => (bag ? Number(s.data.items[ctx.G.TRICK_ITEMS[kind]] || 0) : undefined);
        const tool = (kind) => () => (holding(kind) ? hold(null) : bag && !count(kind) ? sayInFarm("You have no " + kind + ".") : hold({ what: "trick", kind }));
        box.append(
          toolButton("trickWeeds", "leaf", "Put a weed", tool("weeds"), holding("weeds"), count("weeds"), "weed"),
          toolButton("trickBugs", "bug", "Put a bug", tool("bugs"), holding("bugs"), count("bugs"), "bug")
        );
      }
    }
    const again = had && box.querySelector('[data-tool="' + had + '"]');
    if (again) /** @type {HTMLElement} */ (again).focus();
    return;
  }
  const bags = s.data.items.fertiliser || 0;
  // (fast fertiliser: once update 42's there (the plots carry their soil))
  const fastBags = s.data.plots.length && "tier" in s.data.plots[0] ? s.data.items["fertiliser.fast"] || 0 : 0;
  const berries = ctx.G.hasPickAll(s.rows) ? Number(s.data.items[ctx.G.GUARD_ITEM] || 0) : 0;
  const holding = (what) => Boolean(held && held.what === what);
  box.append(
    toolButton("plant", "sprout", holding("plant") ? ctx.G.seedName(cropOf(held.crop)) : "Seeds", () => (holding("plant") ? hold(null) : pick(null)), holding("plant")),
    toolButton("dig", "shovel", "Trowel", () => hold(holding("dig") ? null : { what: "dig" }), holding("dig")),
    toolButton("feed", "sparkle", "Fertiliser", () => (bags || holding("feed") ? hold(holding("feed") ? null : { what: "feed" }) : sayInFarm("No fertiliser: it comes in the day's gift and from tasks.")), holding("feed"), bags),
    // (stage 4a: fast fertiliser, shown when you have a bag: one crop at a time, asked first)
    ...(fastBags || holding("fast") ? [toolButton("fast", "zap", "Fast fertiliser", () => hold(holding("fast") ? null : { what: "fast" }), holding("fast"), fastBags)] : []),
    // (stage P: guard berries, shown when you have some: one crop at a time, asked how many hours)
    ...(berries || holding("guard") ? [toolButton("guard", "shield", "Guard berries", () => hold(holding("guard") ? null : { what: "guard" }), holding("guard"), berries)] : []),
    toolButton("tendAll", "hand-heart", "Tend all", tendAll),
    toolButton("harvestAll", "sparkles", "Harvest all", harvestAll)
  );
  const again = had && box.querySelector('[data-tool="' + had + '"]');
  if (again) /** @type {HTMLElement} */ (again).focus();
}

// ----- A level up: a small card (its gold, gems and the new seeds), said in the live region too -----
export function levelUp(levels) {
  if (!dialog || !levels.length) return;
  const last = levels[levels.length - 1];
  const from = levels[0].level;
  // (stage 4d: a precious crop opening is named as such: its seeds are in the Shop's Precious part)
  const opens = (n) => n >= from && n <= last.level;
  const fresh = ctx.G.newSeedsAt(ctx.state().rows, from, last.level); // (stage 6b2: grow.js's, never a travel crop)
  // (stage 5a1: the paddock, its grass seeds and the animals opening at this level: in the Shop's Ranch tab)
  const rows = ctx.state().rows;
  const ranchNew = ctx.G.hasRanch(rows) ? (opens(ctx.G.RANCH.level) ? ["the paddock"] : []).concat(rows.crops.filter((c) => c.special === "feed" && opens(c.level)).map((c) => c.name.toLowerCase() + " seeds"), ctx.G.animalsOf(rows).filter((k) => opens(k.level)).map((k) => ctx.G.animalsWord(k)), ctx.G.hasRoom(rows) && ctx.state().data.ranch ? ctx.G.ROOMS.filter((r) => opens(r.level)).map((r) => r.name.toLowerCase() + " (" + r.add + " more places)") : []) : []; // (stage 5a2: and room)
  // (stage S2: a special plant's challenge opening at this level: said, so it's known what to do for it)
  const challenges = ctx.G.specialOf(ctx.state().rows).filter((c) => c.level >= from && c.level <= last.level).map((c) => c.name + ": " + ctx.G.challengeWords(c).replace(/^\w/, (x) => x.toLowerCase()) + ", then buy its seed in the Shop's Rare tab");
  let card = dialog.querySelector(".farmLevelUp");
  if (!card) {
    card = el("div", "farmLevelUp");
    card.setAttribute("role", "group");
    card.setAttribute("aria-label", "Level up");
    addCard(card);
  }
  card.textContent = "";
  const gold = levels.reduce((n, l) => n + Number(l.gold), 0);
  const gems = levels.reduce((n, l) => n + Number(l.gems), 0);
  // (stage 6c1: a place opening whose postcards were all found already (swapped from friends): its gems, said)
  const sets = levels.flatMap((l) => l.places || []).map((s) => " " + ctx.G.placeOpenWords(rows, s));
  card.append(ctx.icon("party-popper"), el("b", "", " Level " + last.level + "!"), el("span", "", " +" + ctx.G.full(gold) + " farm gold, +" + gems + " gems." + sets.join("") + (fresh.length ? " New seeds in the Shop: " + fresh.join(", ") + "." : "") + (challenges.length ? " A special plant's challenge: " + challenges.join("; ") + "." : "") + (ranchNew.length ? " New in the Shop's Ranch tab: " + names(ranchNew) + "." : "")));
  const ok = el("button", "farmLevelOk", "Lovely");
  ok.type = "button";
  ok.addEventListener("click", () => card.remove());
  card.append(ok);
}

// ----- A welcome back (update 41): a small card, like a level up's; its words never name the days away or what was missed -----
const names = (list) => (list.length === 1 ? list[0] : list.slice(0, -1).join(", ") + " and " + list[list.length - 1]);
function welcomeCard(d) {
  let card = dialog.querySelector(".farmWelcome");
  if (!d.welcome || seeing) {
    if (card) card.remove();
    return;
  }
  if (card) return;
  const s = ctx.state();
  const G = ctx.G;
  const seed = s.rows.crops.filter((c) => c.for_sale && c.rhythm === "day" && c.harvests === 1 && c.level <= d.farm.level).sort((a, b) => b.level - a.level || a.sort - b.sort)[0];
  const gift = G.WELCOME_SEEDS + " × " + (seed ? seed.name : "") + " seeds and a bag of fertiliser";
  card = el("div", "farmWelcome"); // (its own class: a level up's card never takes it over)
  card.setAttribute("role", "group");
  card.setAttribute("aria-label", "Welcome back");
  card.append(ctx.icon("gift"), el("b", "", " Welcome back!"), el("span", "", " A little gift: " + gift + "."));
  const b = el("button", "farmWelcomeClaim", "Claim");
  b.type = "button";
  b.addEventListener("click", async () => {
    b.disabled = true;
    let claimed = false;
    try {
      await ctx.claim("welcome");
      claimed = true;
      sayInFarm("Claimed: " + gift + ", in your warehouse.");
    } catch (problem) {
      sayInFarm(ctx.words(problem));
      b.disabled = false;
    }
    if (dialog) draw();
    // (the card's gone with its button: focus on the field's plot)
    const plot = claimed && dialog && dialog.querySelector('.farmPlot[tabindex="0"]');
    if (plot) /** @type {HTMLElement} */ (plot).focus();
  });
  card.append(b);
  addCard(card);
}

// ----- Gifts from Sunrise (stage A, update 59): opened with your farm (in World too, with no window open: kept till now);
// one card, like the welcome's, every gift in it till it's closed; the levels they reached as a level up's card -----
function giftCard() {
  const was = dialog.querySelector(".farmSunriseGift");
  if (was) was.hidden = Boolean(seeing); // (a friend's farm: never your gifts' card over it; back on yours, it's there again)
  if (seeing || !ctx.takeGifts) return;
  const got = ctx.takeGifts();
  if (!got) return;
  if (got.levels.length) levelUp(got.levels);
  let card = dialog.querySelector(".farmSunriseGift");
  if (!card) {
    card = el("div", "farmSunriseGift");
    card.setAttribute("role", "group");
    card.setAttribute("aria-label", "A gift from Sunrise");
    card.dataset.words = "";
    addCard(card);
  }
  const all = (card.dataset.words ? card.dataset.words.split("\n") : []).concat(got.gifts);
  card.dataset.words = all.join("\n");
  card.textContent = "";
  card.append(ctx.icon("gift"), el("b", "", " A gift from Sunrise:"), el("span", "", " " + all.join("; ") + "."));
  const ok = el("button", "farmGiftClose", "Close");
  ok.type = "button";
  ok.addEventListener("click", () => {
    card.remove();
    const back = dialog && (dialog.querySelector('.farmNav [aria-pressed="true"]') || dialog.querySelector(".farmPlace"));
    if (back) /** @type {HTMLElement} */ (back).focus(); // (focus never left on nothing)
  });
  card.append(ok);
  sayInFarm("A gift from Sunrise: " + got.gifts.join("; ") + ".");
}

// (stage 6a1: your pet back from its trip: welcomed home once (its card: what it brought); a postcard come while it's
// away said once, in the same card)
let welcoming = false;
let welcomeFailed = 0; // (when a welcome last failed: tried again a minute on, never in a loop)
function tripCard() {
  if (seeing || !ctx || !ctx.tripHome) return;
  const d = ctx.state().data;
  const out = d && d.trip && d.trip.out;
  // (stage 6t: the change's card, once: trips need travel berries now)
  if (ctx.takeNews && ctx.takeNews()) showNewsCard(ctx.G.TRIP_NEWS_WORDS);
  // (stage 7c1: an event's end: what turned into farm gold, said once)
  const end = ctx.takeEventEnd ? ctx.takeEventEnd() : null;
  if (end) showNewsCard(ctx.G.eventEndWords(end, ctx.state().rows), { cls: "farmEventEnd", label: end.name, icon: "sparkles" });
  const mail = ctx.takeMail ? ctx.takeMail() : null;
  if (mail) {
    const n = mail.cards.length;
    // (stage 6b2: seed packets come by mail too: "A packet of sea kale seeds came from your pet's trip: it's with your seeds.")
    const packets = ctx.G.packetWords(ctx.state().rows, mail.seeds || []);
    const cardsSaid = n ? (n === 1 ? "A postcard came from your pet's trip: it's in the album." : n + " postcards came from your pet's trip: they're in the album.") : "";
    const one = packets.length === 1 && /^a /.test(packets[0]);
    const seedsSaid = packets.length ? packets.join(" and ").replace(/^a/, "A") + " came from your pet's trip: " + (one ? "it's" : "they're") + " with your seeds." : "";
    showTripCard([cardsSaid, seedsSaid].filter(Boolean).join(" ") + (mail.gems ? " And " + mail.gems + " gems: a place's postcards all found!" : ""));
  }
  if (!out || out.home || Date.parse(out.back_at) > ctx.now() || welcoming || Date.now() - welcomeFailed < 60000) return;
  welcoming = true;
  ctx.tripHome().then((a) => {
    welcoming = false;
    if (a && a.landed) showTripCard(cardWords(ctx.state().rows, a.landed), a.landed.souvenirs, a.landed.rare, a.landed.together);
    draw();
  }, () => {
    // (another device welcomed it, or a blip: the farm read again once (its trip home, so no call again), then drawn)
    welcomeFailed = Date.now();
    if (ctx.earnedAgain) ctx.earnedAgain(); // (stage 6b1: it may have brought a decoration: Build reads it again)
    ctx.reload().then(() => ((welcoming = false), draw()), () => (welcoming = false));
  });
}
// (stage 6t: the change's card, once: on its own (a homecoming card never wipes it), Close only)
// (stage 7c1: an event's end's card too: its own class, name and picture)
function showNewsCard(words, opts) {
  const o = Object.assign({ cls: "farmTripNews", label: "Trips have changed", icon: "map" }, opts || {});
  if (!dialog || dialog.querySelector("." + o.cls)) return;
  const card = el("div", o.cls + " farmSunriseGift");
  card.setAttribute("role", "group");
  card.setAttribute("aria-label", o.label);
  card.append(ctx.icon(o.icon), el("span", "", " " + words));
  const ok = el("button", "farmGiftClose", "Close");
  ok.type = "button";
  ok.addEventListener("click", () => {
    card.remove();
    const back = dialog && (dialog.querySelector('.farmNav [aria-pressed="true"]') || dialog.querySelector(".farmPlace"));
    if (back) /** @type {HTMLElement} */ (back).focus();
  });
  card.append(ok);
  addCard(card);
  sayInFarm(words);
}
function showTripCard(words, souvenirs, rare, together) {
  if (!dialog) return;
  let card = dialog.querySelector(".farmTripCard");
  if (!card) {
    card = el("div", "farmTripCard farmSunriseGift");
    card.setAttribute("role", "group");
    card.setAttribute("aria-label", "Your pet's trip");
    addCard(card);
  }
  card.textContent = "";
  card.append(ctx.icon("map"), el("span", "", " " + words));
  // (stage 6b1: what it brought, its picture: a souvenir's (the words say it, so the pictures are only for the eye))
  for (const id of souvenirs || []) {
    const src = ctx.picture ? ctx.picture(ctx.G.souvenirPicture(id)) : null;
    if (!src) continue;
    const img = /** @type {HTMLImageElement} */ (el("img", "farmTripCardPic"));
    img.alt = "";
    img.setAttribute("aria-hidden", "true");
    img.src = src;
    card.append(img);
  }
  // (stage 6c2: a trip together: the postcard of both pets (the words say it))
  if (together && ctx.picture) {
    const src = ctx.picture(ctx.G.togetherPicture(together.place, together.pet, together.their_pet));
    if (src) {
      const img = /** @type {HTMLImageElement} */ (el("img", "farmTripCardPic farmTripCardTogether"));
      img.alt = "";
      img.setAttribute("aria-hidden", "true");
      img.src = src;
      card.append(img);
    }
  }
  // (stage 6t: a rare seed it brought: its crop's picture, rare (the words say it))
  if (rare && ctx.paint) {
    const pic = el("span", "farmPic rare farmTripCardSeed");
    pic.setAttribute("aria-hidden", "true");
    pic.dataset.stage = "ripe";
    ctx.paint(pic, rare, "ripe");
    card.append(pic);
  }
  const see = el("button", "farmGiftClose", "See the album");
  see.type = "button";
  see.addEventListener("click", () => {
    card.remove();
    showPanel("trips:album");
  });
  const ok = el("button", "farmGiftClose", "Close");
  ok.type = "button";
  ok.addEventListener("click", () => {
    card.remove();
    const back = dialog && (dialog.querySelector('.farmNav [aria-pressed="true"]') || dialog.querySelector(".farmPlace"));
    if (back) /** @type {HTMLElement} */ (back).focus();
  });
  card.append(see, ok);
  sayInFarm(words);
}

// ----- The places: the field, or a panel (panels.js) -----
const PLACES = [
  ["field", "sprout", "Field"],
  ["warehouse", "package", "Warehouse"],
  ["shop", "store", "Shop"],
  ["coins", "arrow-left-right", "Sunrise coins"],
  ["tasks", "list-checks", "Tasks"],
  ["friends", "users", "Friends"],
  ["trips", "map", "Trips"], // (stage 6a1: your pet's trips and the album, once update 63's there)
  ["event", "sparkles", "Event"], // (stage 7c1: while an event's on or coming, or a step waits: its name the word)
  ["book", "bookmark", "Crop book"],
  ["testing", "sliders-horizontal", "Admin"], // (stage M: the farm's testers only; stage A: its word "Admin", the product owner's)
];
// (stage S1: "shop:items" opens the Shop at its Items tab (a link into the Shop says which tab it means))
function showPanel(name) {
  const [which, tab, at] = String(name || "").split(":");
  name = which;
  if (name === "shop") setShopTab(tab || null);
  if (name === "tasks" && tab) setTasksTab(tab); // (stage 7a: "tasks:achievements", Build's trophy tiles)
  panel = name && name !== "field" ? name : null;
  moreOpen = false; // (a place chosen: More's sheet closes)
  if (panel === "book") forgetBook(); // (read again each time it's opened: harvests since)
  if (panel === "testing") forgetAdmin(); // (stage A: opened again: Me chosen, as at first)
  if (panel === "trips") forgetTrips(), tab && setTripsTab(tab), at && albumAt(at); // (stage 6a1: opened again: the album read again; 6b1: at a place)
  if (!dialog) return;
  const picker = dialog.querySelector(".farmPicker");
  if (picker) picker.hidden = true;
  if (panel && held) hold(null);
  draw();
  // (a link naming the Shop's tab: focus on that tab; else the place pressed)
  const pressed = [...dialog.querySelectorAll('.farmNav [aria-pressed="true"]')].find((b) => /** @type {HTMLElement} */ (b).offsetParent !== null); // (the one you can see: More on a narrow window)
  const now = (tab && dialog.querySelector('.farmShopTab[aria-pressed="true"]')) || pressed;
  if (now) /** @type {HTMLElement} */ (now).focus();
}
function drawNav(nav) {
  // (focus kept across a redraw (stage S1: a window drawn again after 3D starts): the same place's button)
  const was = /** @type {HTMLElement} */ (document.activeElement);
  const had = was && nav.contains(was) ? was.dataset.place || (was.classList.contains("farmBack") ? "back" : was.classList.contains("farmTimesInput") ? "times" : null) : null;
  nav.textContent = "";
  if (had) queueMicrotask(() => {
    if (nav.contains(document.activeElement)) return;
    const again = nav.querySelector(had === "back" ? ".farmBack" : had === "times" ? ".farmTimesInput" : '[data-place="' + had + '"]');
    if (again && document.activeElement === document.body) /** @type {HTMLElement} */ (again).focus();
  });
  // (a friend's farm: just the way back to yours)
  if (seeing) {
    const back = el("button", "farmPlace farmBack");
    back.type = "button";
    back.setAttribute("aria-label", "Back to my farm");
    back.title = "Back to my farm";
    back.append(ctx.icon("arrow-left"), el("span", "", "Back to my farm"));
    back.addEventListener("click", leaveFriend);
    nav.append(back);
    return;
  }
  // (the rework, stage 1: on a narrow window the dock shows Field, Shop, Friends, Tasks and More (the product owner's five);
  // More's sheet holds the rest, always in the window (each place once: a test's click finds it), shown as a sheet over
  // the dock when More is pressed; on a wide window (css) the sheet's places stand in the rail with the others and More
  // hides. The switch for times on the plots is at the sheet's foot (the rail's foot on a wide window))
  const docked = [];
  const sheet = el("div", "farmMoreSheet");
  sheet.id = "farmMoreSheet";
  sheet.setAttribute("role", "group");
  sheet.setAttribute("aria-label", "More places");
  let inSheet = 0;
  let sheetPressed = false;
  for (const [key, icon, word] of PLACES) {
    let words = word;
    // (the Crop book once update 44's there: its rare seed gifts in the farm's answer say so)
    if (key === "book" && ctx.state().data.rare_gifts === undefined) continue;
    if (key === "testing" && !(ctx.isTester && ctx.isTester())) continue;
    if (key === "trips" && !ctx.G.hasTrips(ctx.state().rows)) continue;
    const ev = key === "event" && ctx.G.hasEvents(ctx.state().data, ctx.state().rows) ? ctx.state().data.event : null;
    if (key === "event" && !ev) continue;
    if (ev) words = ev.name;
    const b = el("button", "farmPlace");
    b.type = "button";
    b.dataset.place = key;
    b.setAttribute("aria-pressed", String((panel || "field") === key));
    b.setAttribute("aria-label", words); // (on a short screen only its picture shows: its name is still its word)
    b.title = words;
    b.append(ctx.icon(icon), el("span", "", words));
    if (key === "tasks") {
      // (a coral dot: something to claim (inside the farm only: nothing calls you back from outside))
      const n = claimable(ctx);
      if (n) {
        const dot = el("span", "farmDot", String(n));
        b.append(dot);
        b.setAttribute("aria-label", "Tasks: " + n + " to claim");
      }
    }
    // (stage 7c1: steps reached and not claimed: the event's dot (inside the farm only))
    const steps = ev && ev.open ? ctx.G.eventSteps(ctx.state().rows, ev).filter((x) => (x.reached && !x.claimed) || (ctx.G.hasPremium(ev, ctx.state().rows) && ctx.G.premiumStep(ctx.state().rows, ev, x).ready)).length : 0; // (stage 7c2a: a premium reward too)
    const waiting = steps + (ev && ev.waiting_other ? 1 : 0); // (stage 7g1: another kind's step still to claim, counted too)
    if (waiting) {
      b.append(el("span", "farmDot", String(waiting)));
      b.setAttribute("aria-label", words + ": " + waiting + (waiting === 1 ? " step" : " steps") + " to claim");
    }
    // (stage 6c1: swap offers waiting for you: the Trips place's dot, and it opens at Swaps; no countdown, nothing outside)
    const offers = key === "trips" && ctx.G.hasSwaps(ctx.state().data) ? Number(ctx.state().data.trip.swaps_waiting || 0) : 0;
    // (stage 6c2: invites from friends' trips waiting too, counted with them: the trip tab shows them)
    const invites = key === "trips" && ctx.G.hasTogether(ctx.state().data) ? (ctx.state().data.trip.invites || []).length : 0;
    if (offers + invites) {
      b.append(el("span", "farmDot", String(offers + invites)));
      b.setAttribute("aria-label", "Trips: " + [offers ? offers + (offers === 1 ? " swap offer" : " swap offers") : "", invites ? invites + (invites === 1 ? " trip invite" : " trip invites") : ""].filter(Boolean).join(" and "));
    }
    b.addEventListener("click", () => showPanel(offers && panel !== "trips" ? "trips:swaps" : key));
    if (DOCK.includes(key)) docked.push(b);
    else {
      sheet.append(b);
      const dot = b.querySelector(".farmDot");
      inSheet += dot ? Number(dot.textContent) || 0 : 0;
      if ((panel || "field") === key) sheetPressed = true;
    }
  }
  const more = el("button", "farmPlace farmMore");
  more.type = "button";
  more.dataset.place = "more"; // (its focus kept across a redraw, as the places')
  more.setAttribute("aria-expanded", String(moreOpen));
  more.setAttribute("aria-controls", sheet.id);
  more.setAttribute("aria-pressed", String(sheetPressed));
  more.setAttribute("aria-label", inSheet ? "More: " + inSheet + " to see" : "More places");
  more.title = "More places";
  more.append(ctx.icon("ellipsis"), el("span", "", "More"));
  if (inSheet) more.append(el("span", "farmDot", String(inSheet)));
  more.addEventListener("click", () => {
    moreOpen = !moreOpen;
    nav.classList.toggle("moreOpen", moreOpen);
    more.setAttribute("aria-expanded", String(moreOpen));
    if (moreOpen) {
      const first = /** @type {HTMLElement} */ (sheet.querySelector("button"));
      if (first) first.focus();
    }
  });
  // (the switch: times on every plot, or only on the plot you point at or tap (the product owner's choice: off to start))
  const times = el("label", "farmTimesSwitch");
  times.title = "Show times on plots";
  const box = /** @type {HTMLInputElement} */ (el("input", "farmTimesInput"));
  box.type = "checkbox";
  box.setAttribute("role", "switch");
  box.checked = timesOn();
  box.addEventListener("change", () => {
    timesNow = box.checked;
    try {
      localStorage.setItem(TIMES_KEY, box.checked ? "on" : "off");
    } catch (e) {
      // (a browser that keeps nothing: on for now only (timesNow))
    }
    if (dialog) dialog.classList.toggle("showTimes", box.checked);
  });
  times.append(box, ctx.icon("clock"), el("span", "", "Show times on plots"));
  sheet.append(times);
  nav.classList.toggle("moreOpen", moreOpen);
  docked.sort((x, y) => DOCK.indexOf(x.dataset.place) - DOCK.indexOf(y.dataset.place)); // (the dock's own order: Field, Shop, Friends, Tasks)
  nav.append(...docked, more, sheet);
}
// (the rework, stage 1: the dock's five on a narrow window; times on the plots, kept on this device)
const DOCK = ["field", "shop", "friends", "tasks"];
const TIMES_KEY = "sunrise-farm-times";
let moreOpen = false;
let timesNow = null; // (the switch's last choice this visit: what counts if the device can't keep it)
function timesOn() {
  try {
    const kept = localStorage.getItem(TIMES_KEY);
    if (kept === "on" || kept === "off") return kept === "on";
  } catch (e) {
    // (nothing kept: this visit's choice)
  }
  return Boolean(timesNow);
}

// (the timers' redraw: the field's times and stages and the top bar, only while the field shows)
function refreshField() {
  const farm = ctx.state();
  if (!dialog || !farm || !farm.ready || panel) return;
  drawStats(dialog.querySelector(".farmStats"));
  if ((bedView && hasBed()) || (ranchOn && hasRanchView())) drawBed(dialog.querySelector(".farmSlant"), dialog.querySelector(".farmOn"));
  else drawField(dialog.querySelector(".farmField"));
}

// Draws the window from the farm state
function draw() {
  const farm = ctx.state() || {};
  const note = dialog.querySelector(".farmNote");
  const field = dialog.querySelector(".farmField");
  const land = /** @type {HTMLElement} */ (dialog.querySelector(".farmSlant"));
  const aboutLine = /** @type {HTMLElement} */ (dialog.querySelector(".farmOn"));
  const stats = dialog.querySelector(".farmStats");
  const nav = dialog.querySelector(".farmNav");
  const tools = dialog.querySelector(".farmTools");
  const box = dialog.querySelector(".farmPanel");
  note.textContent = "";
  note.removeAttribute("role");
  // (stage 4e: the big bed's switch, view and words hidden till drawBed shows them (a panel, loading: never))
  for (const sel of [".farmBedSwitch", ".farmBigBed", ".farmBedWords", ".farmRanch"]) /** @type {HTMLElement} */ (dialog.querySelector(sel)).hidden = true;
  if (farm.problem || !farm.ready) {
    note.textContent = farm.problem || "Loading the farm…";
    if (farm.problem) note.setAttribute("role", "alert");
    land.hidden = true;
    aboutLine.hidden = true;
    dialog.classList.remove("fieldShown");
    box.hidden = true;
    nav.textContent = "";
    tools.textContent = "";
    stats.textContent = "";
    return;
  }
  const title = dialog.querySelector(".farmTitle");
  title.lastChild.textContent = seeing ? " " + seeing.name + "'s farm" : " Your farm";
  // (the rework, stage 1: the place you're on, under whose farm it is; times on the plots by the player's own switch)
  const where = dialog.querySelector(".farmWhere");
  const placeWord = (PLACES.find(([k]) => k === (panel || "field")) || [])[2] || "";
  if (where) where.textContent = seeing ? "" : panel === "event" && farm.data.event ? farm.data.event.name : placeWord;
  dialog.classList.toggle("showTimes", timesOn());
  field.setAttribute("aria-label", (seeing ? seeing.name + "'s field" : "Your field") + ": 4 plots across and 6 deep, seen slantwise: the arrow keys go along its rows (down to the right) and its columns (down to the left)");
  drawStats(stats);
  drawNav(nav);
  // (no level, clear place for the field by the cottage: what to do)
  if (farm.noRoom && !seeing) note.textContent = "Your farm's field needs a level, clear space about 6 × 7 m near your cottage. Make room in Build: when you're back to playing, it will appear.";
  // (stage 4e: the big bed bought but no room for it beside the field: what to do)
  else if (farm.noBedRoom && !seeing) note.textContent = "Your big bed needs a clear space about 4 × 4 m beside your field. Make room in Build: when you're back to playing, it goes there by itself.";
  // (stage 5a1: the paddock bought but no room for it beside the field (another device, an old save): what to do)
  else if (farm.noPaddockRoom && !seeing) note.textContent = "Your paddock needs a clear space about 5 × 4 m beside your field. Make room in Build: when you're back to playing, it goes there by itself, with your animals.";
  // (who invited you (update 41), your farm's first week: plain words)
  else if (!seeing && (farm.data.invited_by || []).length) note.textContent = names(farm.data.invited_by) + " invited you to the farm.";
  welcomeCard(farm.data);
  giftCard();
  tripCard(); // (stage 6a1: your pet back from its trip, or a postcard come while it's away)
  land.hidden = Boolean(panel);
  aboutLine.hidden = Boolean(panel);
  // (a short screen lays the field out beside the rest: farm.css; stage 5a1: the Ranch view scrolls as a panel does, its
  // own picture beside its cards)
  dialog.classList.toggle("fieldShown", !panel && !(ranchOn && hasRanchView()));
  tools.hidden = Boolean(panel);
  box.hidden = !panel;
  if (panel) {
    drawPanel(panel, box, ctx, sayInFarm, () => dialog && draw());
    return;
  }
  drawTools(tools);
  drawBed(land, aboutLine);
  if (!(bedView && hasBed()) && !(ranchOn && hasRanchView())) drawField(field);
}

// ----- The big bed (stage 4e): Field / Big bed; its view: the bed's picture (its own camera), its giant laid over it the
// same size (scaled round its foot while it grows), one button for it (plot 100), its words ("1.8 m tall, ripe Saturday") -----
function drawBed(land, aboutLine) {
  const sw = dialog.querySelector(".farmBedSwitch");
  const bed = /** @type {HTMLElement} */ (dialog.querySelector(".farmBigBed"));
  const words = /** @type {HTMLElement} */ (dialog.querySelector(".farmBedWords"));
  const has = hasBed();
  const hasR = hasRanchView(); // (stage 5a1)
  if (!has) bedView = false;
  if (!hasR) ranchOn = false;
  sw.hidden = !has && !hasR;
  if (has || hasR) {
    const views = [["field", "Field"]];
    if (has) {
      const info = plotInfo(BED);
      views.push(["bed", "Big bed: " + (!info.crop ? "empty" : info.state === "ripe" ? "ripe" : info.needs && info.needs.length ? "needs a hand" : "growing")]);
    }
    if (hasR) views.push(["ranch", ranchStatus(ctx, seeing ? seeing.data : ctx.state().data)]);
    const shown = bedView ? "bed" : ranchOn ? "ranch" : "field";
    const focused = /** @type {HTMLElement} */ (document.activeElement);
    const had = focused && sw.contains(focused) ? focused.dataset.view : null;
    sw.textContent = "";
    for (const [key, label] of views) {
      const b = el("button", "farmBedTab", label);
      b.type = "button";
      b.dataset.view = key;
      b.setAttribute("aria-pressed", String(key === shown));
      b.addEventListener("click", () => {
        bedView = key === "bed";
        ranchOn = key === "ranch";
        if (held && (held.what === "plant" || ranchOn)) hold(null); // (seeds for the field aren't the bed's; the ranch holds no tools)
        draw();
        const now = dialog && dialog.querySelector('.farmBedTab[data-view="' + key + '"]');
        if (now) /** @type {HTMLElement} */ (now).focus();
      });
      sw.append(b);
    }
    // (the timer's redraw: focus stays on its tab)
    const again = had && /** @type {HTMLElement} */ (sw.querySelector('[data-view="' + had + '"]'));
    if (again) again.focus();
  }
  // (stage 5a1: the ranch's view in place of the field; the field's tools hidden)
  const ranch = /** @type {HTMLElement} */ (dialog.querySelector(".farmRanch"));
  const showRanch = hasR && ranchOn;
  ranch.hidden = !showRanch;
  if (showRanch) {
    land.hidden = true;
    aboutLine.hidden = true;
    bed.hidden = true;
    words.hidden = true;
    /** @type {HTMLElement} */ (dialog.querySelector(".farmTools")).hidden = true;
    ranchView(ranch, ctx, sayInFarm, () => dialog && draw(), seeing);
    return;
  }
  const showBed = has && bedView;
  bed.hidden = !showBed;
  words.hidden = !showBed;
  if (!showBed) return;
  land.hidden = true;
  aboutLine.hidden = true;
  const G = ctx.G;
  const f = ctx.field().bigbed;
  const bedPic = /** @type {HTMLImageElement} */ (bed.querySelector(".farmBedPic"));
  const giantPic = /** @type {HTMLImageElement} */ (bed.querySelector(".farmGiantPic"));
  if (f && bedPic.getAttribute("src") !== f.picture) bedPic.src = f.picture;
  const info = plotInfo(BED);
  const row = (seeing ? seeing.data : ctx.state().data).plots.find((p) => p.plot === BED);
  const url = info.crop && f && f.giants[info.crop.id];
  giantPic.hidden = !url;
  if (url) {
    if (giantPic.getAttribute("src") !== url) giantPic.src = url;
    const k = G.giantScale(Object.assign({}, row, { started: ms(row.started) }), info.crop, ctx.now());
    giantPic.style.transformOrigin = f.foot[0] * 100 + "% " + f.foot[1] * 100 + "%";
    giantPic.style.transform = "scale(" + k + ")";
  }
  const bedPlot = bed.querySelector(".farmBedPlot");
  bedPlot.setAttribute("aria-label", info.label);
  bedPlot.classList.toggle("ripe", info.state === "ripe");
  words.textContent = !info.crop ? (seeing ? "The big bed: empty." : "The big bed: empty. Hold giant seeds and tap it to plant one.") : info.crop.name + ": " + G.giantWords(Object.assign({}, row, { started: ms(row.started) }), info.crop, ctx.now()) + (info.needs && info.needs.length ? " · needs " + info.needs.join(", ") : "") + (info.pick ? " · you can pick some" : "") + "." + (info.guardSaid ? " " + info.guardSaid : "");
  if (info.crop) seeIt = false; // (planted again: the last one's moment is over)
  if (seeIt && ctx.seeIt && !seeing) {
    const b = el("button", "farmSeeIt", "See it on your island");
    b.type = "button";
    b.addEventListener("click", () => {
      seeIt = false;
      ctx.seeIt();
    });
    words.append(document.createTextNode(" "), b);
  }
}
// (a giant's harvest: See it (in World: the window closes, the camera stays yours: the pile's on your big bed))
function seeItOffer() {
  seeIt = true;
}

// (said in the window's live region, politely: focus stays where it is)
export function sayInFarm(words) {
  const said = dialog && dialog.querySelector(".farmSaid");
  if (said) said.textContent = words;
}

// (stage H: the seeds you chose last, shared with the hotbar by your field: choosing there moves it too)
export const lastSeedOf = () => lastSeed;
export function chooseSeed(crop) {
  lastSeed = crop;
}
export function openFarm(context) {
  ctx = context;
  ctx.openPanel = showPanel;
  // (stage H: the hotbar's More seeds: the field with the seed picker open)
  ctx.openPicker = () => {
    showPanel(null);
    if (dialog && ctx.state() && ctx.state().ready) pick(null);
  };
  // (stage 4a: a plot's new soil, shown on the field after the Shop's Better soil)
  ctx.showSoil = (plot, name) => {
    showPanel(null);
    rise(plot, null, "sparkles", name + "!");
    toast(null, "sparkles", "Plot " + (plot + 1) + " has " + name + "!", "Its crops give more fruit when they're harvested.");
  };
  ctx.levelUp = levelUp;
  ctx.toast = toast; // (stage 5b1: the ranch's giant goods' card, over the Ranch view)
  ctx.visit = visitFriend;
  if (!dialog) {
    // (a new window: nothing left over from the last one)
    busy.clear();
    if (pending) clearTimeout(pending.timer);
    pending = null;
    held = null;
    panel = null;
    onPlot = null;
    seeing = null;
    bedView = false;
    ranchOn = false;
    forgetRanch();
    seeIt = false;
    visits++;
    helpBusy.clear();
    helpNext.clear();
    forgetFriends();
    forgetShop();
    moreOpen = false; // (the rework, stage 1: More's sheet closed in a new window)
    setTasksTab("today"); // (stage 7a: a new window opens Tasks at Today)
    forgetAdmin();
    dialog = make();
  }
  draw();
  if (!dialog.open) /** @type {HTMLDialogElement} */ (dialog).showModal();
}

export function closeFarm() {
  if (dialog && dialog.open) /** @type {HTMLDialogElement} */ (dialog).close();
}

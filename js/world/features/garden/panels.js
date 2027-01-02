// Sunrise World: the farm screen's panels (docs/design/GARDEN_FARM_PRD.md R1, R4, R8, R9, R16, R20, R20a): the
// warehouse (your seed bag, produce and fertiliser; selling), the Shop (stage S1: tabs: Seeds as cards, Pets (guard
// dogs), Items (land, soil, fast fertiliser, the big bed, tricks), Rare (precious seeds; stage S2: special plants), Ranch
// (stage 5a1: ranch-window.js)), Sunrise
// coins (changing farm gold into them, within the room), Tasks (the main task, the daily tasks waiting a week, the day's
// gift), Friends (stage 3a, R21, R25: your friends' farms to visit, your farm's log and a Thank you). Drawn inside the
// farm window (farm.js) from the same context (never World's `game`); every change is the server's (updates 38, 39), and
// what happened is said in the farm's live region.
//   drawPanel(name, box, ctx, say, redraw): fills box with the panel `name`
import { ranchShop, merchantShop } from "./ranch-window.js";
import { testerPanel } from "./tester-window.js";
import { tripsPanel } from "./trips-window.js";
import { eventPanel } from "./event-window.js";

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
};
let calling = false; // (a call in flight: the panel's buttons wait, so a double tap can't buy or change twice)
let pressed = null; // (the button pressed: focus goes back to it (or its twin, drawn again) after the answer)
function button(words, action, cls) {
  const b = el("button", cls || "", words);
  b.type = "button";
  b.addEventListener("click", () => {
    if (calling) return;
    pressed = b;
    action();
  });
  return b;
}
// (a button's place in its panel, the same when the panel's drawn again: its kind, its number, its row)
function keyOf(b) {
  const row = /** @type {HTMLElement} */ (b.closest("[data-item],[data-seed],[data-day],[data-task],[data-friend],[data-log],[data-tab],[data-crop]"));
  const r = row ? row.dataset.item || row.dataset.seed || row.dataset.day || row.dataset.task || row.dataset.friend || row.dataset.log || row.dataset.tab || row.dataset.crop : "";
  return b.className + "|" + (b.dataset.n || "") + "|" + r;
}
// (the row or card a button is in: its data's name and value, to find a button near it after a redraw)
function placeOf(b) {
  const row = /** @type {HTMLElement} */ (b.closest("[data-item],[data-seed],[data-day],[data-task],[data-friend],[data-log],[data-crop]"));
  if (!row) return null;
  const k = Object.keys(row.dataset).find((x) => ["item", "seed", "day", "task", "friend", "log", "crop"].includes(x));
  return k ? '[data-' + k + '="' + row.dataset[k] + '"]' : null;
}
const cropOf = (ctx, id) => ctx.state().rows.crops.find((c) => c.id === id) || { id, name: id, kind: "veg" };
let paintWith = null; // (the context's paint: the crop's picture from the sprite sheet)
// (stage 4e: a giant has no cell of its own in the sheet: its base crop's picture)
let baseOfGiant = null;
const pic = (crop) => {
  if (crop && crop.special === "giant" && baseOfGiant) crop = baseOfGiant(crop);
  const p = el("span", "farmPic");
  p.dataset.stage = "ripe";
  p.dataset.kind = crop.kind || "veg";
  if (crop.id) p.dataset.crop = crop.id;
  if (paintWith && crop.id) paintWith(p, crop.id, "ripe");
  return p;
};
const hours = (seconds) => (seconds < 3600 ? Math.round(seconds / 60) + " min" : seconds < 86400 ? Math.round(seconds / 360) / 10 + " h" : Math.round(seconds / 8640) / 10 + " days");

// (a call to the server, one at a time: the panel's buttons wait; what happened said; a refusal said in its own words;
// then the panel drawn again, focus back on the button pressed (or the panel's first, if it's gone))
async function run(ctx, say, redraw, call, words) {
  if (calling) return;
  calling = true;
  const from = pressed;
  const key = from ? keyOf(from) : null;
  const place = from ? placeOf(from) : null;
  const box = from && from.closest(".farmPanel");
  // (its place among the buttons like it: after a Claim's gone, the one now at that place is the next)
  const at = box ? [...box.querySelectorAll("button")].filter((b) => b.className === from.className).indexOf(from) : -1;
  if (box) box.querySelectorAll("button").forEach((b) => (/** @type {HTMLButtonElement} */ (b).disabled = true));
  let answer = null;
  try {
    answer = await call();
    say(typeof words === "function" ? words(answer) : words);
    if (answer && answer.levels && answer.levels.length && ctx.levelUp) ctx.levelUp(answer.levels);
  } catch (problem) {
    answer = null;
    say(ctx.words(problem));
  } finally {
    calling = false;
  }
  redraw();
  const now = document.querySelector("#worldFarm .farmPanel");
  if (!now || !key) return answer;
  const all = /** @type {HTMLButtonElement[]} */ ([...now.querySelectorAll("button")]);
  // (the pressed button; else the nearest one in its row or card; else one like it; else the Shop's pressed tab; else the
  // panel's first)
  const inPlace = place ? /** @type {HTMLButtonElement[]} */ ([...now.querySelectorAll(place + " button")]).filter((b) => !b.disabled) : [];
  const near = inPlace.find((b) => from && b.className === from.className) || inPlace[0] || null;
  // (the full review: a button gone after its press (a Claim, Claim all, a once-only buy): the next of its kind in the
  // panel, never a jump to the panel's top)
  const likes = from ? all.filter((b) => b.className === from.className && !b.disabled) : [];
  const like = likes[Math.min(Math.max(at, 0), likes.length - 1)] || null;
  const back = all.find((b) => keyOf(b) === key && !b.disabled) || near || like || now.querySelector('.farmShopTab[aria-pressed="true"]') || all.find((b) => !b.disabled) || document.querySelector('#worldFarm .farmNav [aria-pressed="true"]');
  if (back) /** @type {HTMLElement} */ (back).focus();
  return answer;
}

// ----- The warehouse: produce (sell), the seed bag, fertiliser -----
function warehouse(box, ctx, say, redraw) {
  const G = ctx.G;
  const d = ctx.state().data;
  // (only items it knows (stage 4's names: G.itemOf); anything else skipped, never shown wrongly)
  const items = Object.entries(d.items).filter(([k, n]) => n > 0 && G.itemOf(k));
  const produce = items.filter(([k]) => G.itemOf(k).kind === "produce");
  const seeds = items.filter(([k]) => G.itemOf(k).kind === "seed");
  // (stage 5a1: the animals' goods, sold as produce (their kinds' prices); a kind the page doesn't know: skipped)
  const kindOfGood = (k) => (ctx.state().rows.kinds || []).find((x) => x.good === String(k).replace(/~giant$/, "")); // (stage 5b1: a giant good's kind its good's)
  const goods = items.filter(([k]) => G.itemOf(k).kind === "goods" && kindOfGood(k));
  box.append(el("h4", "", "Produce"));
  if (!produce.length && !goods.length) box.append(el("p", "farmEmpty", "Nothing to sell yet: harvest your crops."));
  const list = el("div", "farmList");
  for (const [id, n] of produce) {
    const it = G.itemOf(id);
    const crop = cropOf(ctx, it.crop);
    // (lucky fruit (stage 4a): its luck's name first, stars beside it (Plump ★, Glowing ★★), a glow on its picture)
    const luck = it.luck ? G.MUTATIONS.find((m) => m.id === it.luck) : null;
    const cname = G.goodsName(crop); // (stage S: a special plant's goods by their own name: the honey bush's "Honey")
    const name = (it.rare ? "Rare " : "") + (luck ? (it.rare ? luck.name.toLowerCase() : luck.name) + " " + cname.toLowerCase() : it.rare ? cname.toLowerCase() : cname);
    const c = Object.assign({}, crop, { name });
    const giantFruit = crop.special === "giant"; // (stage P: a giant's own fruit: its base's picture with the gold ring, as giant goods)
    const row = el("div", "farmRowItem" + (luck ? " lucky" : "") + (giantFruit ? " farmGoodsItem giant" : ""));
    row.dataset.item = id;
    const picture = pic(crop);
    if (luck) picture.classList.add("lucky");
    if (giantFruit) picture.classList.add("giantGood");
    const label = el("span", "farmItemName", name + " × " + n);
    if (it.rare) label.append(ctx.icon("sparkles"));
    if (luck) {
      const stars = el("span", "farmStars", " " + "★".repeat(luck.stars || 1));
      stars.setAttribute("aria-hidden", "true");
      label.append(stars);
    }
    row.append(picture, label, el("span", "farmItemPrice", G.full(G.sellPriceOf(crop, ctx.state().rows, d.farm.level) * it.price) + " each")); // (stage 6b2: a travel crop's by your level)
    row.append(
      button("Sell 1", () => run(ctx, say, redraw, () => ctx.sell({ [id]: 1 }), (a) => "Sold 1 × " + c.name + " for " + G.full(a.gold) + " farm gold."), "farmSellOne"),
      button("Sell all " + n, () => run(ctx, say, redraw, () => ctx.sell({ [id]: n }), (a) => "Sold " + n + " × " + c.name + " for " + G.full(a.gold) + " farm gold."), "farmSellKind")
    );
    list.append(row);
  }
  for (const [id, n] of goods) {
    const k = kindOfGood(id);
    // (stage 5b1: a giant good: "Giant eggs", its good's picture with a gold ring, at 2 × its price)
    const giant = G.itemOf(id).giant;
    const names = giant ? "Giant " + k.good_name.toLowerCase() : k.good_name;
    const one = giant ? "giant " + G.goodWord(k, 1) : G.goodWord(k, 1);
    const row = el("div", "farmRowItem farmGoodsItem" + (giant ? " giant" : ""));
    row.dataset.item = id;
    const picture = pic({ id: k.good, kind: "animal", name: names });
    if (giant) picture.classList.add("giantGood");
    row.append(picture, el("span", "farmItemName", names + " × " + n), el("span", "farmItemPrice", G.full(Number(k.sell) * G.itemOf(id).price) + " each"));
    row.append(
      button("Sell 1", () => run(ctx, say, redraw, () => ctx.sell({ [id]: 1 }), (a) => "Sold 1 × " + one.toLowerCase() + " for " + G.full(a.gold) + " farm gold."), "farmSellOne"),
      button("Sell all " + n, () => run(ctx, say, redraw, () => ctx.sell({ [id]: n }), (a) => "Sold " + n + " × " + names.toLowerCase() + " for " + G.full(a.gold) + " farm gold."), "farmSellKind")
    );
    list.append(row);
  }
  box.append(list);
  // (stage F1: Sell all: crops only (animals' goods by their own rows: some are kept for the merchant's wares), asked first)
  if (produce.length > 1) {
    const all = Object.fromEntries(produce);
    const count = produce.reduce((t, [, n]) => t + Number(n), 0);
    const worth = produce.reduce((t, [id, n]) => t + G.sellPriceOf(cropOf(ctx, G.itemOf(id).crop), ctx.state().rows, d.farm.level) * G.itemOf(id).price * Number(n), 0);
    box.append(button("Sell all crops", async () => {
      if (!(await ctx.askYesNo("Sell " + G.full(count) + " crops for " + G.full(worth) + " farm gold?", { words: "Your animals' goods stay: sell them on their own rows.", yes: "Sell them", no: "Not now" }))) return;
      await run(ctx, say, redraw, () => ctx.sell(all), (a) => "Sold " + a.sold + " crops for " + G.full(a.gold) + " farm gold.");
    }, "primary farmSellAll"));
  }
  box.append(el("h4", "", "Seed bag"));
  if (!seeds.length) box.append(el("p", "farmEmpty", "No seeds: buy some in the Shop."));
  const bag = el("div", "farmList");
  for (const [k, n] of seeds) {
    const c = cropOf(ctx, G.itemOf(k).crop);
    const row = el("div", "farmRowItem");
    row.dataset.item = k;
    const rare = G.itemOf(k).rare;
    row.append(pic(c), el("span", "farmItemName", (rare ? "Rare " + c.name.toLowerCase() + " seeds" : G.seedName(c)) + " × " + n), el("span", "farmItemPrice", rare ? G.goldenWords() : (c.special === "precious" ? "Precious · " : c.special === "plant" ? "Special · " : "") + (c.label || "")));
    bag.append(row);
  }
  box.append(bag);
  box.append(el("p", "farmBags", "Fertiliser: " + (d.items.fertiliser || 0) + (d.items.fertiliser === 1 ? " bag" : " bags") + " (from the day's gift and tasks)."));
  // (stage 5a1: grass, for the trough: never sold; put in the trough from here with the paddock; stage 5b1: long grass too)
  const short = Number(d.items["veg.grass"] || 0);
  const long = Number(d.items["veg.long_grass"] || 0);
  const grass = short + long;
  if (grass) {
    const line = el("p", "farmBags farmGrass", (long ? (short ? "Grass: " + short + ", long grass: " + long : "Long grass: " + long) : "Grass: " + short) + " (for your paddock's trough; never sold). ");
    line.dataset.item = "veg.grass";
    if (d.ranch) line.append(button("Put it in the trough", () => run(ctx, say, redraw, () => ctx.trough("grass", null), (a) => a.fed + " grass in the trough."), "farmGrassTrough"));
    box.append(line);
  }
  // (stage 4c: golden beans: what they're for; never sold)
  const beans = d.items["bean.golden"] || 0;
  if (beans) box.append(el("p", "farmBags farmBeans", "Golden beans: " + beans + " (for Blue and Purple crystal soil, from level 70" + (G.hasPrecious(ctx.state().rows) ? ", and precious seeds" : "") + "; never sold)."));
  // (stage 6t: travel berries: what they're for; never sold)
  const food = Number(d.items[G.TRIP_FOOD] || 0);
  if (food) box.append(el("p", "farmBags farmTravelBerries", "Travel berries: " + food + " (each takes your pet travelling for " + G.TRIP.berryHours + " hours: a day trip takes " + G.foodOf(20) + "; never sold)."));
  // (stage P: guard berries: what they're for; never sold)
  const berries = Number(d.items[G.GUARD_ITEM] || 0);
  if (berries) box.append(el("p", "farmBags farmGuardBerries", "Guard berries: " + berries + " (with the Guard tool on the field, each keeps friends from picking one of your crops for an hour once it's ripe; never sold)."));
  const fast = d.items["fertiliser.fast"] || 0;
  // (stage L: "3 a day" only from the server before update 47)
  const aDay = G.noDayLimits(ctx.state().rows.levels) ? "" : "; 3 a day";
  if (fast) box.append(el("p", "farmBags farmFastBags", "Fast fertiliser: " + fast + (fast === 1 ? " bag" : " bags") + " (takes 4 hours off a growing crop" + aDay + ")."));
}

// ----- The Shop (stage S1, the product owner: "see how they do it much better"): its tabs, Seeds (the crop cards),
// Pets (guard dogs), Items (land, soil, fast fertiliser, tricks, the big bed), Rare (precious seeds; stage S2: special
// plants), Ranch (stage 5a1: the paddock, animals, grass; ranch-window.js); each tab shows once the server has what it sells. The tab and an open buy card are kept while the window's
// open. Stage S2: the plant of the day on the Seeds tab (half price).
let shopTab = "seeds";
let buyCard = null; // (the crop whose buy card is open in the Seeds tab)
// (a link into the Shop naming its tab ("shop:items"): that tab, no buy card open)
export function setShopTab(tab) {
  if (tab) shopTab = tab;
  buyCard = null;
}
// (stage 7b1: a field decoration being tried: { spot, id } shown on your field's picture till you choose again or the
// window closes; never bought by trying)
let tried = null;
export const triedDeco = () => tried;
export function forgetShop() {
  shopTab = "seeds";
  buyCard = null;
  tried = null;
}
const TABS = [
  ["seeds", "sprout", "Seeds"],
  ["pets", "dog", "Pets"],
  ["items", "package", "Items"],
  ["rare", "sparkles", "Rare"],
  ["ranch", "egg", "Ranch"], // (stage 5a1)
  ["merchant", "store", "Merchant"], // (stage 5b1: the travelling merchant, once you have the paddock)
  ["field", "flower-2", "Field"], // (stage 7b1: the field's decorations, once update 74's there)
];
function shop(box, ctx, say, redraw) {
  const G = ctx.G;
  const s = ctx.state();
  const d = s.data;
  const has = {
    seeds: true,
    pets: Boolean(d.settings), // (update 40's guard dogs)
    items: true,
    rare: G.hasPrecious(s.rows) || G.specialOf(s.rows).length > 0 || G.hasPickAll(s.rows), // (update 45's precious seeds; 48's special plants; 60's guard berries)
    ranch: G.hasRanch(s.rows), // (update 49's paddock and animals)
    merchant: Boolean(d.merchant), // (update 51's, once you have the paddock)
    field: G.hasFieldDecos(d, s.rows), // (update 74's)
  };
  if (!has[shopTab]) shopTab = "seeds";
  const row = el("div", "farmShopTabs");
  row.setAttribute("role", "group");
  row.setAttribute("aria-label", "Shop");
  for (const [key, icon, words] of TABS) {
    if (!has[key]) continue;
    const b = el("button", "farmShopTab");
    b.type = "button";
    b.dataset.tab = key;
    b.setAttribute("aria-pressed", String(shopTab === key));
    b.append(ctx.icon(icon), el("span", "", words));
    b.addEventListener("click", () => {
      if (calling) return;
      shopTab = key;
      buyCard = null;
      redraw();
      const again = document.querySelector('#worldFarm .farmShopTab[data-tab="' + key + '"]');
      if (again) /** @type {HTMLElement} */ (again).focus();
    });
    row.append(b);
  }
  box.append(row);
  const pressedTab = /** @type {HTMLElement} */ (row.querySelector('[aria-pressed="true"]'));
  if (pressedTab) requestAnimationFrame(() => pressedTab.isConnected && pressedTab.scrollIntoView({ inline: "nearest", block: "nearest" }));
  if (shopTab === "seeds") seedsTab(box, ctx, say, redraw);
  else if (shopTab === "pets") settingsPart(box, ctx, say, redraw);
  else if (shopTab === "items") itemsTab(box, ctx, say, redraw);
  else if (shopTab === "rare") {
    if (specialPart(box, ctx, say, redraw, true)) return; // (a special plant's buy card open: only it)
    if (G.hasPrecious(s.rows)) preciousPart(box, ctx, say, redraw);
    specialPart(box, ctx, say, redraw, false);
    guardPart(box, ctx, say, redraw);
  } else if (shopTab === "ranch") ranchShop(box, ctx, { button, pic, run: (call, words) => run(ctx, say, redraw, call, words) });
  else if (shopTab === "merchant") merchantShop(box, ctx, { button, pic, run: (call, words) => run(ctx, say, redraw, call, words) });
  else if (shopTab === "field") fieldTab(box, ctx, say, redraw);
}

// ----- Stage 7b1: the Field tab: a card a spot, each style with its picture, name and price (or its level, or Yours);
// Buy (asked first), Try it (on your field's picture, never bought by trying); what the spot shows as radio buttons
// (UI.md's "Choosing one of a few": None and the styles you have), a live line saying it -----
function fieldTab(box, ctx, say, redraw) {
  const G = ctx.G;
  const s = ctx.state();
  const d = s.data;
  const have = (d.field_decos && d.field_decos.have) || [];
  const shown = (d.field_decos && d.field_decos.shown) || {};
  const gold = Number((d.wallet && d.wallet.gold) || 0);
  const look = ctx.field ? ctx.field() : null;
  box.append(el("p", "farmAbout", "Decorations for your field, each in its own place round it: bought once with farm gold and yours for good. Choose what each spot shows. Friends see them too."));
  const nameOf = (id) => ((s.rows.fieldDecos.find((k) => k.id === id) || {}).name || id).toLowerCase();
  for (const [spot, spotName] of G.FIELD_SPOTS) {
    const styles = s.rows.fieldDecos.filter((k) => k.spot === spot && (!k.event || have.includes(k.id))).sort((a, b) => a.style - b.style); // (stage 7c1: an event's style only once you have it: never sold)
    if (!styles.length) continue;
    const card = el("div", "farmFieldSpot");
    card.dataset.item = "spot:" + spot;
    card.append(el("h4", "", spotName));
    const list = el("div", "farmList");
    for (const k of styles) {
      const row = el("div", "farmRowItem farmFieldStyle");
      row.dataset.item = "deco:" + k.id;
      const mine = have.includes(k.id);
      const piece = look && look.decos && (look.decos.pieces[k.id] || [])[0];
      const thumb = el("span", "farmFieldThumb");
      thumb.setAttribute("aria-hidden", "true");
      if (piece) {
        const st = G.pieceStyle(look.decos.px, piece.cell);
        const k = 56 / Math.max(piece.cell[2], piece.cell[3]); // (its own shape, at most 56 px either way)
        thumb.style.width = Math.round(piece.cell[2] * k) + "px";
        thumb.style.height = Math.round(piece.cell[3] * k) + "px";
        thumb.style.backgroundImage = "url(" + JSON.stringify(look.decos.url) + ")";
        thumb.style.backgroundSize = st.size;
        thumb.style.backgroundPosition = st.position;
      }
      const words = mine ? "Yours" + (k.event ? ": from " + eventName(s.rows, k.event) : "") : d.farm.level < k.level ? "From level " + k.level : G.full(k.price) + " farm gold";
      const about = el("span", "farmItemAbout");
      about.append(el("b", "", k.name), document.createTextNode(" · " + words));
      row.append(thumb, about);
      if (!mine) {
        const isTried = tried && tried.id === k.id;
        const t = button(isTried ? "Stop trying" : "Try it", () => {
          tried = isTried ? null : { spot, id: k.id };
          if (isTried) return void (say("Back to how your field is."), redraw());
          // (to see it: the field, the style on it; the Shop's Field tab kept for buying it)
          if (ctx.openPanel) ctx.openPanel("field");
          else redraw();
          say("Trying the " + k.name.toLowerCase() + " on your field. To keep it, buy it in the Shop's Field tab.");
        }, "farmFieldTry");
        t.setAttribute("aria-pressed", String(Boolean(isTried)));
        const b = button("Buy", async () => {
          const ok = await ctx.askYesNo("Buy the " + k.name.toLowerCase() + " for " + G.full(k.price) + " farm gold?", { words: "You'll have " + G.full(gold - k.price) + " farm gold left. It shows on your field at once, and it's yours for good.", yes: "Buy it", no: "Not now" });
          if (!ok) return;
          await run(ctx, say, redraw, () => ctx.fieldDecoBuy(k.id), () => ((tried = null), "The " + k.name.toLowerCase() + " is yours: it shows on your field now."));
        }, "primary farmFieldBuy");
        b.disabled = d.farm.level < k.level || gold < k.price;
        b.setAttribute("aria-label", "Buy the " + k.name.toLowerCase());
        if (d.farm.level >= k.level) row.append(t);
        row.append(b);
      }
      list.append(row);
    }
    card.append(list);
    // (what it shows: None and the styles you have)
    const owned = styles.filter((k) => have.includes(k.id));
    if (owned.length) {
      const group = el("fieldset", "farmFieldChoice");
      group.append(el("legend", "", spotName + " shows"));
      for (const opt of [null].concat(owned.map((k) => k.id))) {
        const label = el("label", "farmFieldOption");
        const r = document.createElement("input");
        r.type = "radio";
        r.name = "farm-field-" + spot;
        r.value = opt || "";
        r.checked = (shown[spot] || null) === opt;
        r.addEventListener("change", async () => {
          if (!r.checked) return;
          group.disabled = true; // (one choice at a time: the next waits for this one's answer)
          await run(ctx, say, redraw, () => ctx.fieldDecoShow(spot, opt), opt ? "The " + spotName.toLowerCase() + " shows the " + nameOf(opt) + "." : "The " + spotName.toLowerCase() + " shows nothing.");
          const again = /** @type {HTMLInputElement} */ (document.querySelector('#worldFarm input[name="farm-field-' + spot + '"][value="' + (opt || "") + '"]'));
          if (again) again.focus();
        });
        label.append(r, document.createTextNode(opt ? s.rows.fieldDecos.find((k) => k.id === opt).name : "None"));
        group.append(label);
      }
      const live = el("p", "farmFieldLive", shown[spot] ? "The " + spotName.toLowerCase() + " shows the " + nameOf(shown[spot]) + "." : "The " + spotName.toLowerCase() + " shows nothing.");
      group.append(live);
      card.append(group);
    }
    box.append(card);
  }
}

const eventName = (rows, kind) => ((rows.events || []).find((e) => e.kind === kind) || { name: "its event" }).name;

// ----- Stage P: guard berries, in the Rare tab (the product owner: "move the guard berries to the rare seed place"): one
// seed a day, one bush growing at a time, 4 berries a crop, never sold -----
function guardPart(box, ctx, say, redraw) {
  const G = ctx.G;
  const s = ctx.state();
  const d = s.data;
  const c = G.hasPickAll(s.rows) && (s.rows.crops || []).find((x) => x.id === G.GUARD_ITEM);
  if (!c) return;
  box.append(el("h4", "", "Guard berries"));
  const row = el("div", "farmRowItem farmGuardItem" + (c.level > d.farm.level ? " locked" : ""));
  row.dataset.seed = c.id;
  const about = el("span", "farmItemAbout");
  about.append(el("b", "", c.name), document.createTextNode(" · " + c.fruit + " berries a crop, " + c.harvests + " crops · each keeps friends from picking one of your crops for an hour once it's ripe · one seed a day · never sold"));
  row.append(pic(c), about);
  if (c.level > d.farm.level) row.append(el("span", "farmItemPrice", "From level " + c.level));
  else {
    row.append(el("span", "farmItemPrice", G.full(c.seed) + " farm gold"));
    const b = button("Buy 1", () => run(ctx, say, redraw, () => ctx.buy(c.id, 1), "Bought 1 guard berry seed: plant it on a plot of your field. The next one tomorrow."), "farmBuyGuard");
    b.disabled = c.seed > Number(d.wallet.gold || 0);
    b.setAttribute("aria-label", "Buy 1 guard berry seed for " + G.full(c.seed) + " farm gold");
    row.append(b);
  }
  const have = Number(d.items["seed." + c.id] || 0);
  if (have) row.append(el("span", "farmCardHave", "You have " + have));
  box.append(row);
}

// ----- Seeds: the crop cards (open ones, then the next 4 locked), a card's buy card -----
function seedsTab(box, ctx, say, redraw) {
  const G = ctx.G;
  const s = ctx.state();
  const d = s.data;
  const gold = Number(d.wallet.gold || 0);
  const level = d.farm.level;
  const price = (n) => (n >= 10000 ? G.short(n) : G.full(n));
  const have = (c) => Number(d.items["seed." + c.id] || 0);
  box.append(el("h4", "", "Seeds"));
  const sorted = s.rows.crops.filter((c) => c.for_sale).sort((a, b) => a.level - b.level || a.sort - b.sort);
  // (stage S2: the plant of the day: one ordinary crop open to you at half price today (none before update 48); said
  // plainly, no countdown or badge)
  // (only on the farm's day it was read for: past midnight the page's is yesterday's, and the server's price today's)
  const potd = d.plant_of_day && G.farmDay(ctx.now()) === d.day ? sorted.find((c) => c.id === d.plant_of_day && c.level <= level) : null;
  const cost = (c) => (potd && c.id === potd.id ? G.halfPrice(c.seed) : c.seed);
  if (potd && !buyCard) {
    const line = el("p", "farmPlantOfDay");
    line.append(ctx.icon("sun"), el("span", "", "Plant of the day: " + G.seedName(potd) + ", half price (" + G.full(cost(potd)) + " farm gold a seed)."));
    box.append(line);
  }
  const card = buyCard && sorted.find((c) => c.id === buyCard && c.level <= level);
  if (card) {
    // (its buy card, in place of the cards: what it gives, Buy 1, 5, 10, Back)
    const c = card;
    const bc = el("div", "farmBuyCard");
    bc.dataset.seed = c.id;
    const back = el("button", "farmBuyBack");
    back.type = "button";
    back.append(ctx.icon("arrow-left"), el("span", "", "Back to the seeds"));
    back.addEventListener("click", () => {
      if (calling) return;
      buyCard = null;
      redraw();
      const t = document.querySelector('#worldFarm .farmSeedCard[data-seed="' + c.id + '"]');
      if (t) /** @type {HTMLElement} */ (t).focus();
    });
    const head = el("div", "farmBuyHead");
    head.append(pic(c), el("b", "", c.name));
    bc.append(back, head);
    bc.append(el("p", "", "Grade " + G.gradeOf(c.level) + " · " + c.label + " · grows in " + hours(c.grow)));
    bc.append(el("p", "", c.special === "guard" ? "One seed a day. Its berries are never sold: with the Guard tool, each keeps friends from picking one of your crops for an hour once it's ripe. " + c.fruit + " a crop, " + c.harvests + " crops · " + Number(c.xp) + " XP a crop" : "Sells for " + G.full(c.sell) + " each, " + c.fruit + " a crop · " + Number(c.xp) + " XP a crop"));
    const half = cost(c) < c.seed;
    bc.append(el("p", "farmBuyHave", (c.seed ? G.full(cost(c)) + " farm gold a seed" + (half ? " (the plant of the day: half price; usually " + G.full(c.seed) + ")" : "") : "Free") + " · you have " + have(c)));
    const buys = el("div", "farmBuyButtons");
    for (const n of [1, 5, 10]) {
      const b = button("Buy " + n, () => run(ctx, say, redraw, () => ctx.buy(c.id, n), "Bought " + n + " × " + c.name + " seeds."), "farmBuy");
      b.dataset.n = String(n);
      b.disabled = cost(c) * n > gold;
      b.setAttribute("aria-label", "Buy " + n + " " + c.name.toLowerCase() + " seeds" + (c.seed ? " for " + G.full(cost(c) * n) + " farm gold" : ", free"));
      buys.append(b);
    }
    bc.append(buys);
    bc.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      e.stopPropagation();
      back.click();
    });
    box.append(bc);
    return;
  }
  // (the cards: your open crops, then the next 4 locked (their level), then how many more are to come)
  const open = sorted.filter((c) => c.level <= level);
  const later = sorted.filter((c) => c.level > level);
  const grid = el("div", "farmGrid farmSeedCards");
  for (const c of open.concat(later.slice(0, 4))) {
    const locked = c.level > level;
    const t = el("button", "farmSeedCard" + (locked ? " locked" : ""));
    t.type = "button";
    t.dataset.seed = c.id;
    const picture = pic(c);
    t.append(picture, el("b", "farmCardName", c.name), el("span", "farmCardAbout", "Grade " + G.gradeOf(c.level) + " · " + c.label.replace(/, \d+ crops$/, "")));
    if (locked) {
      const lock = el("span", "farmCardLock");
      lock.append(ctx.icon("lock"), el("span", "", "Level " + c.level));
      t.append(el("span", "farmCardPrice", c.seed ? price(c.seed) + " gold" : "Free"), lock);
      t.setAttribute("aria-disabled", "true");
      t.setAttribute("aria-label", c.name + ", locked: from level " + c.level + ", " + G.full(c.seed) + " farm gold a seed");
      t.addEventListener("click", () => say(c.name + ": from level " + c.level + "."));
    } else {
      const half = cost(c) < c.seed;
      t.append(el("span", "farmCardPrice", c.seed ? price(cost(c)) + " gold" + (half ? ", half price" : "") : "Free"));
      if (half) t.classList.add("farmHalfPrice");
      if (have(c)) t.append(el("span", "farmCardHave", "You have " + have(c)));
      t.setAttribute("aria-label", c.name + ", grade " + G.gradeOf(c.level) + ", " + c.label + ", " + (c.seed ? G.full(cost(c)) + " farm gold" + (half ? ", the plant of the day: half price" : "") : "free") + (have(c) ? ", you have " + have(c) : ""));
      t.addEventListener("click", () => {
        if (calling) return;
        buyCard = c.id;
        redraw();
        const b = document.querySelector('#worldFarm .farmBuyCard .farmBuy:not([disabled])') || document.querySelector("#worldFarm .farmBuyBack");
        if (b) /** @type {HTMLElement} */ (b).focus();
      });
    }
    grid.append(t);
  }
  box.append(grid);
  gridKeys(grid);
  const more = later.length - 4;
  if (more > 0) box.append(el("p", "farmAbout farmMoreCrops", more + (more === 1 ? " more crop" : " more crops") + " to come."));
}

// ----- Items: the next plot, better soil, fast fertiliser, tricks, the big bed (each as before) -----
function itemsTab(box, ctx, say, redraw) {
  const G = ctx.G;
  const s = ctx.state();
  const d = s.data;
  const gold = Number(d.wallet.gold || 0);
  const level = d.farm.level;
  box.append(el("h4", "", "Land"));
  if (d.farm.plots >= 24) {
    box.append(el("p", "", "Your farm has all 24 plots."));
  } else {
    const land = s.rows.land.find((l) => l.plot === d.farm.plots);
    const row = el("div", "farmRowItem farmLand");
    row.append(el("span", "farmItemAbout", "Plot " + (land.plot + 1) + ": " + G.full(land.price) + " farm gold, from level " + land.level));
    const b = button("Buy it", () => run(ctx, say, redraw, () => ctx.buyPlot(), "Plot " + (land.plot + 1) + " is yours."), "farmBuyPlot");
    b.disabled = land.level > level || land.price > gold;
    if (land.level > level) row.append(el("span", "farmItemPrice", "At level " + land.level));
    row.append(b);
    box.append(row);
  }
  // (stage 4a, once update 42's there (the plots carry their soil): better soil and the gems' part)
  if (!d.plots.length || !("tier" in d.plots[0])) return;
  betterSoil(box, ctx, say, redraw);
  gemsPart(box, ctx, say, redraw);
  if (G.hasGiants(s.rows)) bigBedPart(box, ctx, say, redraw); // (stage 4e, once update 46's there)
  if (G.noDayLimits(s.rows.levels)) tricksPart(box, ctx, say, redraw); // (stage L, once update 47's there)
}

// (a grid of cards or tiles (stage S1: the seed cards, the Crop book's tiles): one Tab stop, the arrows across and down
// as laid out (its columns read from where the cards sit), Home and End; the Tab stop follows focus)
function gridKeys(grid) {
  const cards = () => /** @type {HTMLElement[]} */ ([...grid.children].filter((x) => x.tagName === "BUTTON"));
  const all = cards();
  if (!all.length) return;
  all.forEach((c, i) => (c.tabIndex = i === 0 ? 0 : -1));
  grid.addEventListener("focusin", (e) => {
    const at = /** @type {HTMLElement} */ (e.target);
    if (!all.includes(at)) return;
    all.forEach((c) => (c.tabIndex = c === at ? 0 : -1));
  });
  grid.addEventListener("keydown", (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const list = cards();
    const i = list.indexOf(/** @type {HTMLElement} */ (document.activeElement));
    if (i < 0) return;
    const top = list[0].offsetTop;
    const cols = Math.max(1, list.filter((c) => c.offsetTop === top).length);
    const to = { ArrowRight: i + 1, ArrowLeft: i - 1, ArrowDown: i + cols, ArrowUp: i - cols, Home: 0, End: list.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    // (past an edge: stay (up from the first row, down from the last, right from the last card, left from the first))
    if (to < 0 || to >= list.length) return;
    list[to].focus();
  });
}

// ----- Tricks (stage L): a weed or a bug for a joke on a real friend, for farm gold by your level, used from your bag;
// honest about what it does; only once you have a real friend (said when it opens) -----
function tricksPart(box, ctx, say, redraw) {
  const G = ctx.G;
  const s = ctx.state();
  const d = s.data;
  const price = G.trickPrice(s.rows.levels, d.farm.level);
  const gold = Number(d.wallet.gold || 0);
  box.append(el("h4", "", "Tricks"));
  box.append(el("p", "farmAbout", G.hasF2(ctx.state().rows) ? G.TRICK_SHOP_WORDS_70 : G.hasTrickRewards(ctx.state().rows) ? G.TRICK_SHOP_WORDS : "A joke on a friend: they'll see it was you, and they lose a little of that crop if they don't pull it.")); // (stage 5c2: update 58's)
  if (!d.tricks_open) {
    box.append(el("p", "farmEmpty farmTricksShut", "Tricks open once you've been friends a day with someone who plays their farm."));
    return;
  }
  // (stage 5c3: mosquitoes too, for a friend's animals, once update 61's there)
  const kinds = [["weeds", G.TRICK_ITEMS.weeds, "weed"], ["bugs", G.TRICK_ITEMS.bugs, "bug"]].concat(G.hasMosquitoes(s.rows) ? [["mosquitoes", G.TRICK_ITEMS.mosquitoes, "mosquito"]] : []);
  for (const [kind, item, one] of kinds) {
    const have = Number(d.items[item] || 0);
    const row = el("div", "farmRowItem farmTrickItem");
    row.dataset.item = item;
    const about = el("span", "farmItemAbout");
    about.append(el("b", "", one === "weed" ? "Weeds" : one === "bug" ? "Bugs" : "Mosquitoes"), document.createTextNode(" · you have " + have + (one === "mosquito" ? " · for a friend's animals: " + (G.hasF2(ctx.state().rows) ? G.MOSQUITO_SHOP_WORDS_70 : G.MOSQUITO_SHOP_WORDS).replace(/^A joke on a friend: /, "") : "")));
    row.append(ctx.icon(one === "weed" ? "leaf" : one === "bug" ? "bug" : "cloud"), about, el("span", "farmItemPrice", G.full(price) + " farm gold each"));
    for (const n of [1, 5]) {
      const cost = price * n;
      const b = button("Buy " + n, () => run(ctx, say, redraw, () => ctx.buy(item, n), "Bought " + n + " " + (n === 1 ? one : kind) + "."), "farmBuyTrick");
      b.dataset.n = String(n);
      b.disabled = cost > gold;
      b.setAttribute("aria-label", "Buy " + n + " " + (n === 1 ? one : kind) + " for " + G.full(cost) + " farm gold");
      row.append(b);
    }
    box.append(row);
  }
}

// ----- The big bed and giant seeds (stage 4e): the bed offered from level 30 with the giants it grows (what you're saving
// for), only when there's room beside your field (World says: on the Dashboard's window, buy it from the Garden); once
// it's yours, giant seeds for farm gold, one held at a time -----
function bigBedPart(box, ctx, say, redraw) {
  const G = ctx.G;
  const s = ctx.state();
  const d = s.data;
  const level = d.farm.level;
  const gold = Number(d.wallet.gold || 0);
  const giants = G.giantsOf(s.rows);
  const mine = d.plots.some((p) => p.plot === G.BIGBED.plot);
  if (!mine) {
    box.append(el("h4", "", "Big bed"));
    const row = el("div", "farmRowItem farmBigBedItem" + (level < G.BIGBED.level ? " locked" : ""));
    row.dataset.item = "bigbed";
    const about = el("span", "farmItemAbout");
    about.append(el("b", "", "The big bed"), document.createTextNode(" · beside your field, for one giant crop at a time: " + giants.map((c) => c.name.toLowerCase() + " (from level " + c.level + ")").join(", ")));
    const pics = el("span", "farmGiantPics");
    for (const c of giants) pics.append(pic(cropOf(ctx, c.base)));
    row.append(pics, about);
    const room = ctx.bedRoom();
    if (level < G.BIGBED.level) row.append(el("span", "farmItemPrice", "From level " + G.BIGBED.level));
    else {
      row.append(el("span", "farmItemPrice", G.full(G.BIGBED.price) + " farm gold"));
      const b = button("Buy it", async () => {
        const ok = await ctx.askYesNo("Buy the big bed for " + G.full(G.BIGBED.price) + " farm gold?", { words: "It goes beside your field, for one giant crop at a time.", yes: "Buy it", no: "Not now" });
        if (!ok) return;
        await run(ctx, say, redraw, () => ctx.buyBigBed(), "The big bed is yours: it's beside your field.");
      }, "farmBuyBigBed");
      b.disabled = room !== true || G.BIGBED.price > gold;
      b.setAttribute("aria-label", "Buy the big bed for " + G.full(G.BIGBED.price) + " farm gold");
      row.append(b);
      if (room === null) row.append(el("span", "farmItemNote", "Buy it from the Garden on your island."));
      else if (room === "checking") row.append(el("span", "farmItemNote", "Looking for room beside your field…"));
      else if (room === false) row.append(el("span", "farmItemNote", "Make room beside your field in Build first."));
    }
    box.append(row);
    return;
  }
  box.append(el("h4", "", "Giant seeds"));
  const list = el("div", "farmList");
  for (const c of giants) {
    const base = cropOf(ctx, c.base);
    const held = (d.items["seed." + c.id] || 0) >= 1;
    const row = el("div", "farmRowItem farmGiantItem" + (c.level > level ? " locked" : ""));
    row.dataset.seed = c.id;
    const about = el("span", "farmItemAbout");
    about.append(el("b", "", c.name), document.createTextNode(" · a week on the big bed · about " + (G.hasPickAll(ctx.state().rows) ? G.giantFruitWords(c.fruit, c) : c.fruit + " × " + base.name.toLowerCase())));
    row.append(pic(base), about);
    if (c.level > level) row.append(el("span", "farmItemPrice", "From level " + c.level));
    else {
      row.append(el("span", "farmItemPrice", held ? "You have one" : G.full(c.seed) + " a seed"));
      const b = button("Buy 1", () => run(ctx, say, redraw, () => ctx.buy(c.id, 1), "Bought 1 × " + c.name.toLowerCase() + " seed: plant it on the big bed."), "farmBuyGiant");
      b.dataset.n = "1";
      b.disabled = held || c.seed > gold;
      b.setAttribute("aria-label", "Buy 1 " + c.name.toLowerCase() + " seed for " + G.full(c.seed) + " farm gold");
      row.append(b);
    }
    list.append(row);
  }
  box.append(list);
}

// ----- Precious seeds (stage 4d): bought only with golden beans; each asked first, honestly (what you'll have left, and
// what else beans are for); never gold or gems; a fixed list (no timers, sales or "limited") -----
function preciousPart(box, ctx, say, redraw) {
  const G = ctx.G;
  const s = ctx.state();
  const d = s.data;
  const level = d.farm.level;
  const beans = Number(d.items["bean.golden"] || 0);
  const beanWords = (n) => n + (n === 1 ? " golden bean" : " golden beans");
  box.append(el("h4", "", "Precious"));
  box.append(el("p", "farmPreciousAbout", "Magical crops grown from seeds bought with golden beans. " + (G.hasPickAll(s.rows) ? "Friends may pick a little once they're ripe: guard berries keep them off." : "Only you pick them.") + " You have " + beanWords(beans) + "."));
  const list = el("div", "farmList");
  for (const c of G.preciousOf(s.rows)) {
    const row = el("div", "farmRowItem farmPreciousItem" + (c.level > level ? " locked" : ""));
    row.dataset.seed = c.id;
    const about = el("span", "farmItemAbout");
    about.append(el("b", "", c.name), document.createTextNode(" · " + c.label + " · grows in " + hours(c.grow)));
    row.append(pic(c), about);
    if (c.level > level) {
      row.append(el("span", "farmItemPrice", "From level " + c.level));
    } else {
      row.append(el("span", "farmItemPrice", beanWords(c.beans) + " a seed"));
      const b = button("Buy 1", async () => {
        const left = beans - c.beans;
        const ok = await ctx.askYesNo("Spend " + beanWords(c.beans) + " on " + G.seedName(c) + "?", { words: "You'll have " + left + " left. Golden beans also make Blue and Purple crystal soil, from level 70." + (G.hasPickAll(ctx.state().rows) ? " Friends may pick a little of it once it's ripe: guard berries keep them off." : ""), yes: "Spend " + c.beans, no: "Not now" });
        if (!ok) return;
        await run(ctx, say, redraw, () => ctx.buy(c.id, 1), "Bought 1 × " + G.seedName(c) + ".");
      }, "farmBuyPrecious");
      b.dataset.n = "1";
      b.disabled = c.beans > beans;
      b.setAttribute("aria-label", "Buy 1 " + G.seedName(c).toLowerCase() + " for " + beanWords(c.beans));
      row.append(b);
    }
    list.append(row);
  }
  box.append(list);
}

// ----- Special plants (stage S2: the product owner's "expensive and not common ... special in some ways"): each opens
// at its level once its challenge is done (its progress shown), then always on sale for farm gold (never discounted);
// one of each planted at a time, harvested a day apart, then done. A card each (a magical edge), its buy card in place.
// buyOnly: draw only an open buy card (true if it did) -----
function specialPart(box, ctx, say, redraw, buyOnly) {
  const G = ctx.G;
  const s = ctx.state();
  const d = s.data;
  const level = d.farm.level;
  const gold = Number(d.wallet.gold || 0);
  const list = G.specialOf(s.rows);
  const prog = (id) => (d.special || []).find((x) => x.crop === id) || { n: 0, done: false };
  const isOpen = (c) => c.level <= level && prog(c.id).done;
  const have = (c) => Number(d.items["seed." + c.id] || 0);
  const card = buyCard && list.find((c) => c.id === buyCard && isOpen(c));
  if (buyOnly) {
    if (!card) return false;
    const c = card;
    const bc = el("div", "farmBuyCard farmSpecialBuy");
    bc.dataset.seed = c.id;
    const back = el("button", "farmBuyBack");
    back.type = "button";
    back.append(ctx.icon("arrow-left"), el("span", "", "Back to the rare plants"));
    back.addEventListener("click", () => {
      if (calling) return;
      buyCard = null;
      redraw();
      const t = document.querySelector('#worldFarm .farmSpecialCard[data-seed="' + c.id + '"]');
      if (t) /** @type {HTMLElement} */ (t).focus();
    });
    const head = el("div", "farmBuyHead");
    head.append(pic(c), el("b", "", c.name));
    bc.append(back, head);
    bc.append(el("p", "farmSpecialPower", powerLine(G, c, G.daySeedOf(level, s.rows.crops))));
    bc.append(el("p", "", "Once a day: " + c.harvests + " crops, each a day apart, then it's done. Best if you come once a day."));
    bc.append(el("p", "", "Sells for " + G.full(c.sell) + " each, " + c.fruit + " a crop · " + Number(c.xp) + " XP a crop"));
    bc.append(el("p", "", "One planted at a time. Its seed never comes back if you dig it up. " + (G.hasPickAll(s.rows) ? "Friends may pick a little of each crop once it's ripe: guard berries keep them off." : "Friends can't pick it.")));
    bc.append(el("p", "farmBuyHave", G.full(c.seed) + " farm gold a seed · you have " + have(c)));
    const buys = el("div", "farmBuyButtons");
    const b = button("Buy 1", () => run(ctx, say, redraw, () => ctx.buy(c.id, 1), "Bought 1 × " + G.seedName(c) + "."), "farmBuy farmBuySpecial");
    b.dataset.n = "1";
    b.disabled = c.seed > gold;
    b.setAttribute("aria-label", "Buy 1 " + G.seedName(c).toLowerCase() + " for " + G.full(c.seed) + " farm gold");
    buys.append(b);
    bc.append(buys);
    bc.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      e.stopPropagation();
      back.click();
    });
    box.append(bc);
    return true;
  }
  if (!list.length) return false;
  box.append(el("h4", "", "Special plants"));
  box.append(el("p", "farmSpecialAbout", "Rare plants that crop again and again, each special in its own way. Each opens once you've done its challenge. One of each at a time."));
  const grid = el("div", "farmGrid farmSpecialCards");
  for (const c of list) {
    const p = prog(c.id);
    const open = isOpen(c);
    const t = el("button", "farmSeedCard farmSpecialCard" + (open ? "" : " locked"));
    t.type = "button";
    t.dataset.seed = c.id;
    t.append(pic(c), el("b", "farmCardName", c.name), el("span", "farmCardAbout", G.powerWords(c) + " · " + c.harvests + " crops"));
    if (open) {
      t.append(el("span", "farmCardPrice", (c.seed >= 10000 ? G.short(c.seed) : G.full(c.seed)) + " gold"));
      if (have(c)) t.append(el("span", "farmCardHave", "You have " + have(c)));
      t.setAttribute("aria-label", c.name + ", special plant: " + G.powerWords(c) + ", " + c.harvests + " crops, " + G.full(c.seed) + " farm gold a seed" + (have(c) ? ", you have " + have(c) : ""));
      t.addEventListener("click", () => {
        if (calling) return;
        buyCard = c.id;
        redraw();
        const b = document.querySelector('#worldFarm .farmBuyCard .farmBuy:not([disabled])') || document.querySelector("#worldFarm .farmBuyBack");
        if (b) /** @type {HTMLElement} */ (b).focus();
      });
    } else {
      // (still to open: its level, or its challenge and how far along)
      const why = G.challengeWords(c, p.n); // (its level, its challenge and how far along, before its level too)
      const lock = el("span", "farmCardLock");
      lock.append(ctx.icon("lock"), el("span", "", c.level > level ? "Level " + c.level : Math.min(p.n, c.target) + " of " + c.target));
      t.append(el("span", "farmCardChallenge", why), lock);
      t.setAttribute("aria-disabled", "true");
      t.setAttribute("aria-label", c.name + ", special plant, locked: " + why);
      t.addEventListener("click", () => say(c.name + ": " + why + "."));
    }
    grid.append(t);
  }
  box.append(grid);
  gridKeys(grid);
  return false;
}
// (a special plant's power, said in full on its buy card)
function powerLine(G, c, daySeed) {
  if (c.power === "fruit" || c.power === "xp" || c.power === "luck" || c.power === "sell") return "Its power: crops you plant beside it (in its bed, while it stands) get " + G.powerWords(c) + (c.power === "sell" ? " (not special or travel crops)" : "") + ".";
  if (c.power === "seeds") return "Its power: each harvest also gives " + Number(c.power_n) + " seeds of the newest once-a-day crop open to you" + (daySeed ? " (" + G.seedName(daySeed).toLowerCase() + " now)" : "") + ".";
  return "Its power: " + G.powerWords(c) + " than an ordinary crop's.";
}

// ----- Better soil (stage 4a): the next plot (the lowest tier first, then the lowest plot), what it gives in plain words
// and odds, its price; asked first; then the field, the plot's new soil shown on it -----
function soilGives(G, t, from) {
  const T = G.TIERS[t];
  const was = G.TIERS[from];
  const out = ["×" + String(T.crop).replace(".5", "½") + " fruit at harvest"];
  if (T.xp > 1) out.push("+" + Math.round((T.xp - 1) * 100) + "% XP");
  if (T.time < 1) out.push("crops planted there grow in " + Math.round(T.time * 100) + "% of the time");
  // (luck in words a child reads: "about 1 in 11 (was 1 in 12)", or a little more often when the words would match)
  if (T.luck > was.luck) {
    const now = G.oneIn(G.luckChance(t));
    const before = G.oneIn(G.luckChance(from));
    out.push(now === before ? "lucky harvests a little more often (" + now + ")" : "lucky harvests " + now + " (was " + before.replace("about ", "") + ")");
  }
  return out.join(", ");
}
function betterSoil(box, ctx, say, redraw) {
  const G = ctx.G;
  const d = ctx.state().data;
  box.append(el("h4", "", "Better soil"));
  const offer = G.nextSoil(d.plots, d.farm.level, Number(d.wallet.gold || 0), d.items["bean.golden"] || 0);
  if (!offer || offer.why === "top") {
    box.append(el("p", "", "Every plot has the best soil."));
    return;
  }
  const row = el("div", "farmRowItem farmSoilOffer");
  const swatch = el("span", "farmSoilSwatch t" + offer.to);
  swatch.setAttribute("aria-hidden", "true");
  const about = el("span", "farmItemAbout");
  about.append(el("b", "", "Plot " + (offer.plot + 1) + ": " + offer.name), document.createTextNode(" · " + soilGives(G, offer.to, offer.from)));
  const why = el("span", "farmSoilWhy", "Every plot gets " + offer.name + " before any gets better. " + offer.name + ": " + offer.done + " of " + offer.of + " plots. A crop growing there keeps its time and gets the soil's fruit when it's harvested.");
  about.append(el("br"), why);
  row.append(swatch, about);
  const price = G.full(offer.price) + " farm gold" + (offer.beans ? " and " + offer.beans + " golden bean" + (offer.beans === 1 ? "" : "s") : "");
  if (offer.why === "level") row.append(el("span", "farmItemPrice", "From level " + offer.level));
  else row.append(el("span", "farmItemPrice", price));
  const b = button("Get it", async () => {
    const ok = await ctx.askYesNo("Give plot " + (offer.plot + 1) + " " + offer.name + " for " + price + "?", { words: offer.name + ": " + soilGives(G, offer.to, offer.from) + ".", yes: "Get it", no: "Not now" });
    if (!ok) return;
    // (the plot the server chose, from its answer; nothing shown when it was refused)
    const a = await run(ctx, say, redraw, () => ctx.soil(), (x) => "Plot " + (x.soil.plot + 1) + " has " + G.TIERS[x.soil.tier].name + " now.");
    if (a && a.soil && ctx.showSoil) ctx.showSoil(a.soil.plot, G.TIERS[a.soil.tier].name);
  }, "farmGetSoil");
  b.disabled = Boolean(offer.why);
  b.setAttribute("aria-label", "Give plot " + (offer.plot + 1) + " " + offer.name + " for " + price);
  row.append(b);
  if (offer.why === "gold") row.append(el("span", "farmSoilNot", "Not enough farm gold yet."));
  if (offer.why === "beans") row.append(el("span", "farmSoilNot", "Needs golden beans."));
  box.append(row);
}

// ----- Gems (stage 4a: the Shop's first gem item): fast fertiliser; never random, never a chance -----
function gemsPart(box, ctx, say, redraw) {
  const G = ctx.G;
  const d = ctx.state().data;
  const gems = Number(d.wallet.gems || 0);
  box.append(el("h4", "", "Gems"));
  const row = el("div", "farmRowItem farmGemItem");
  row.dataset.item = "fertiliser.fast";
  const about = el("span", "farmItemAbout");
  const aDay = G.noDayLimits(ctx.state().rows.levels) ? "" : " (at most 3 a day)"; // (stage L: before update 47 only)
  about.append(el("b", "", "Fast fertiliser"), document.createTextNode(" · takes 4 hours off a growing crop" + aDay));
  row.append(ctx.icon("zap"), about, el("span", "farmItemPrice", G.FAST.gems + " gems a bag"));
  for (const n of [1, 5]) {
    const cost = G.FAST.gems * n;
    const b = button("Buy " + n, async () => {
      if (n > 1 && !(await ctx.askYesNo("Buy " + n + " bags of fast fertiliser for " + cost + " gems?", { words: "Each takes 4 hours off a growing crop" + (aDay ? "; at most 3 a day." : "."), yes: "Buy " + n, no: "Not now" }))) return;
      await run(ctx, say, redraw, () => ctx.buy("fertiliser.fast", n), "Bought " + n + (n === 1 ? " bag" : " bags") + " of fast fertiliser.");
    }, "farmBuyFast");
    b.dataset.n = String(n);
    b.disabled = cost > gems;
    b.setAttribute("aria-label", "Buy " + n + (n === 1 ? " bag" : " bags") + " of fast fertiliser for " + cost + " gems");
    row.append(b);
  }
  box.append(row);
}

// ----- Sunrise coins: farm gold into them, within the room (it fills by the hour, saves up a week) -----
function coins(box, ctx, say, redraw) {
  const G = ctx.G;
  const d = ctx.state().data;
  // (stage M: a tester's farm never makes Sunrise coins: said plainly, nothing to press)
  if (ctx.isTester && ctx.isTester()) {
    box.append(el("p", "farmAbout", "Testers' farms can't change gold into Sunrise coins (their gold may be the Testing place's)."));
    return;
  }
  const gold = Number(d.wallet.gold || 0);
  const room = Math.floor(d.farm.room);
  const most = Math.min(room, Math.floor(gold / G.EXCHANGE));
  const p = el("p", "farmRoom");
  p.textContent = "You can change up to " + room + " Sunrise coins now (1 for " + G.full(G.EXCHANGE) + " farm gold). The room fills by " + d.farm.room_day + " a day and saves up a week.";
  box.append(p);
  const form = el("div", "farmExchange");
  const label = el("label", "", "Sunrise coins ");
  const input = /** @type {HTMLInputElement} */ (el("input"));
  input.type = "number";
  input.min = "1";
  input.max = String(Math.max(1, most));
  input.value = String(Math.max(1, Math.min(most, 5)));
  input.className = "farmExchangeN";
  label.append(input);
  const go = button("Change", () => {
    const n = Math.floor(Number(input.value));
    run(ctx, say, redraw, () => ctx.exchange(n), (a) => "Changed " + G.full(n * G.EXCHANGE) + " farm gold into " + n + " Sunrise coins" + (typeof a.coins === "number" ? ": you have " + a.coins + " now." : "."));
  }, "primary farmExchangeGo");
  go.disabled = most < 1;
  form.append(label, go);
  box.append(form);
  if (most < 1) box.append(el("p", "farmEmpty", room < 1 ? "The room's full for now: it fills up again over time." : "Not enough farm gold yet."));
}

// ----- Tasks: the main task, the day's gifts (and the week ahead), the daily tasks (they wait a week) -----
const GIFT_WORDS = { seeds: "6 seeds of your newest once-a-day crop", fertiliser: "3 bags of fertiliser", gold: "farm gold", gems: "10 gems" };
function dayName(date, today, G) {
  if (date === today) return "Today";
  if (date === G.addDays(today, -1)) return "Yesterday";
  if (date === G.addDays(today, 1)) return "Tomorrow";
  return new Date(date + "T12:00:00Z").toLocaleDateString([], { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
}
// (what can be claimed now: gifts waiting, daily tasks done, the main task done: the Tasks button's dot; stage 7a: and
// the achievements with a star ready (`today` false: those alone; true: the rest alone, for the tabs' counts))
export function claimable(ctx, part) {
  const d = ctx.state() && ctx.state().data;
  if (!d) return 0;
  const main = d.main && d.main.done >= d.main.target ? 1 : 0;
  const rare = (d.rare_gifts || []).filter((g) => !(d.gifts || []).some((x) => x.day === g.day)).length; // (stage 4c)
  const today = (d.gifts || []).length + rare + (d.tasks || []).filter((t) => t.done >= t.target).length + main;
  const ach = ctx.G && ctx.G.achReady ? ctx.G.achReady(ctx.state().rows, d) : 0;
  return part === "today" ? today : part === "achievements" ? ach : today + ach;
}
// (stage 7a: the Tasks place's tabs: Today (the main task, the day's gift, daily tasks) and Achievements, once update
// 73's there; "tasks:achievements" opens it at Achievements (Build's trophy tiles))
let tasksTab = "today";
export function setTasksTab(tab) {
  tasksTab = tab === "achievements" ? "achievements" : "today";
}
function tasks(box, ctx, say, redraw) {
  const G = ctx.G;
  const s = ctx.state();
  const d = s.data;
  if (G.hasAch(d, s.rows)) {
    const row = el("div", "farmShopTabs farmTasksTabs");
    row.setAttribute("role", "group");
    row.setAttribute("aria-label", "Tasks");
    for (const [key, icon, words] of [["today", "list-checks", "Today"], ["achievements", "trophy", "Achievements"]]) {
      const b = el("button", "farmShopTab");
      b.type = "button";
      b.dataset.tab = key;
      b.setAttribute("aria-pressed", String(tasksTab === key));
      b.append(ctx.icon(icon), el("span", "", words));
      // (each tab its count of things to claim, so a star ready isn't hidden under Today)
      const n = claimable(ctx, key);
      if (n) {
        b.append(el("span", "farmDot", String(n)));
        b.setAttribute("aria-label", words + ": " + n + " to claim");
      }
      b.addEventListener("click", () => {
        if (calling) return;
        tasksTab = key;
        redraw();
        const again = document.querySelector('#worldFarm .farmTasksTabs [data-tab="' + key + '"]');
        if (again) /** @type {HTMLElement} */ (again).focus();
      });
      row.append(b);
    }
    box.append(row);
    if (tasksTab === "achievements") return achievements(box, ctx, say, redraw);
  }
  const today = d.day;
  const lv = s.rows.levels.find((l) => l.level === d.farm.level) || s.rows.levels[0];
  // (the main task)
  box.append(el("h4", "", "Main task"));
  if (d.main) {
    const m = d.main;
    const row = el("div", "farmRowItem farmMain");
    const done = Math.min(m.done, m.target);
    const reward = [m.gems + " gems"];
    if (Number(m.gold)) reward.push(G.full(m.gold) + " farm gold");
    if (m.seed && m.seeds) reward.push(m.seeds + " " + cropOf(ctx, m.seed).name.toLowerCase() + " seeds");
    if (m.bags) reward.push(m.bags + " bags of fertiliser");
    const about = el("span", "farmItemAbout");
    about.append(el("b", "", m.words), document.createTextNode(" · " + done + " / " + m.target + " · " + reward.join(", ")));
    row.append(about);
    const b = button("Claim", () => run(ctx, say, redraw, () => ctx.claim("main"), "Main task done: " + reward.join(", ") + "."), "primary farmClaimMain");
    b.disabled = m.done < m.target;
    row.append(b);
    box.append(row);
  } else box.append(el("p", "farmEmpty", "You've done every main task for now: more come with new crops."));
  // (the day's gifts waiting, and the week ahead)
  box.append(el("h4", "", "The day's gift"));
  const gifts = el("div", "farmList");
  for (const g of d.gifts || []) {
    const row = el("div", "farmRowItem farmGift");
    row.dataset.day = g.day;
    const rareToo = g.gift === "gems" && (d.rare_gifts || []).find((x) => x.day === g.day);
    row.append(ctx.icon("gift"), el("span", "farmItemAbout", dayName(g.day, today, G) + ": " + GIFT_WORDS[g.gift] + (rareToo ? ", and a rare " + cropOf(ctx, rareToo.crop).name.toLowerCase() + " seed" + (rareToo.bean ? " and a golden bean" : "") + ". " + G.goldenWords() : "")));
    row.append(button("Open", () => run(ctx, say, redraw, () => ctx.claim("gift:" + g.day), "Opened " + dayName(g.day, today, G).toLowerCase() + "'s gift: " + GIFT_WORDS[g.gift] + (rareToo ? ", and a rare " + cropOf(ctx, rareToo.crop).name.toLowerCase() + " seed" + (rareToo.bean ? " and a golden bean" : "") : "") + "."), "farmOpenGift"));
    gifts.append(row);
  }
  // (stage 4c: each gems day's rare seed: waiting 4 weeks; opening the gems gift opens it too)
  for (const g of d.rare_gifts || []) {
    if ((d.gifts || []).some((x) => x.day === g.day)) continue; // (opened with its gems gift)
    const crop = cropOf(ctx, g.crop);
    const row = el("div", "farmRowItem farmGift farmRareGift");
    row.dataset.day = "rare:" + g.day;
    row.append(ctx.icon("sparkles"), el("span", "farmItemAbout", dayName(g.day, today, G) + ": a rare " + crop.name.toLowerCase() + " seed" + (g.bean ? " and a golden bean" : "") + " (it waits 4 weeks). " + G.goldenWords()));
    row.append(button("Open", () => run(ctx, say, redraw, () => ctx.claim("rare:" + g.day), "Opened: a rare " + crop.name.toLowerCase() + " seed" + (g.bean ? " and a golden bean" : "") + "."), "farmOpenGift"));
    gifts.append(row);
  }
  if (!(d.gifts || []).length && !(d.rare_gifts || []).length) gifts.append(el("p", "farmEmpty", "No gifts waiting: one comes each day, and they wait a week."));
  box.append(gifts);
  const ahead = el("p", "farmAhead");
  const SHORT = { seeds: "seeds", fertiliser: "fertiliser", gold: "farm gold", gems: "10 gems" };
  // (stage 4c: a gems day ahead brings a rare seed too, its crop at your level now, its odds said)
  const rareAhead = d.rare_gifts !== undefined;
  ahead.textContent = "Coming: " + [1, 2, 3, 4, 5, 6].map((i) => {
    const day = G.addDays(today, i);
    const gift = G.giftOf(day);
    const rc = rareAhead && gift === "gems" ? G.rareCropOf(G.dayNumber(day), d.farm.level, ctx.state().rows.crops) : null;
    return dayName(day, today, G) + " " + SHORT[gift] + (rc ? " and a rare " + rc.name.toLowerCase() + " seed" : "");
  }).join(" · ") + (rareAhead ? ". " + G.goldenWords() : "");
  box.append(ahead);
  // (the daily tasks: each day's three, waiting a week; counted from their day on)
  box.append(el("h4", "", "Daily tasks"));
  box.append(el("p", "farmAbout", "Each is worth " + G.full(lv.task_gold) + " farm gold and " + Number(lv.task_xp) + " XP. Tasks wait a week."));
  const list = el("div", "farmList");
  for (const t of (d.tasks || []).slice().sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : a.n - b.n))) {
    const row = el("div", "farmRowItem farmTask");
    row.dataset.task = t.day + ":" + t.n;
    const words = { harvest: "Harvest " + t.target + " crops", plant: "Plant " + t.target + " seeds", sell: "Sell " + t.target + " things" }[t.what] || t.what;
    row.append(el("span", "farmItemAbout", dayName(t.day, today, G) + ": " + words + " · " + Math.min(t.done, t.target) + " / " + t.target));
    const b = button("Claim", () => run(ctx, say, redraw, () => ctx.claim("task:" + t.day + ":" + t.n), (a) => "Task done: +" + G.full(lv.task_gold) + " farm gold, +" + Number(lv.task_xp) + " XP." + ((a.levels || []).length ? " Level " + a.levels[a.levels.length - 1].level + "!" : "")), "farmClaimTask");
    b.disabled = t.done < t.target;
    row.append(b);
    list.append(row);
  }
  box.append(list);
}

// ----- Stage 7a: achievements: the stars and the trophies, then the six groups, each achievement a row: its name, what it
// counts and how far, its stars (in words for screen readers), the next star's reward, Claim when a star's ready -----
function achievements(box, ctx, say, redraw) {
  const G = ctx.G;
  const s = ctx.state();
  const d = s.data;
  const lv = s.rows.levels.find((l) => l.level === d.farm.level) || s.rows.levels[0];
  const all = s.rows.achievements;
  const got = (d.achievements && d.achievements.trophies) || [];
  const stars = G.achStars(d);
  box.append(el("p", "farmAchCount", stars + " of " + all.length * 3 + " stars"));
  const shelf = el("div", "farmTrophies");
  for (const t of G.TROPHIES) {
    const has = got.includes(t.item);
    const card = el("div", "farmTrophy" + (has ? " farmTrophyGot" : ""));
    card.dataset.item = t.item;
    const p = el("span", "farmPic farmTrophyPic");
    p.dataset.stage = "ripe";
    if (paintWith) paintWith(p, "trophy." + t.id, "ripe");
    card.append(p, el("b", "", t.name), el("span", "", has ? "Yours: it's in Build" : "At " + t.stars + " stars"));
    shelf.append(card);
  }
  box.append(shelf);
  for (const [grp, name] of G.ACH_GROUPS) {
    const rows = all.filter((r) => r.grp === grp).sort((a, b) => a.sort - b.sort);
    if (!rows.length) continue;
    box.append(el("h4", "", name));
    const list = el("div", "farmList");
    for (const r of rows) {
      const st = G.starsOf(r, d.achievements, d.farm.level);
      const row = el("div", "farmRowItem farmAch" + (st.open ? "" : " farmAchShut"));
      row.dataset.item = "ach:" + r.n;
      // (its stars: filled ones claimed, never by colour alone: the words are its name for screen readers)
      const shown = el("span", "farmAchStars", "★".repeat(st.claimed) + "☆".repeat(3 - st.claimed));
      shown.setAttribute("role", "img");
      shown.setAttribute("aria-label", st.claimed + " of 3 stars");
      const about = el("span", "farmItemAbout");
      let words;
      if (!st.open) words = "Opens at level " + r.opens;
      else if (st.next === null) words = r.words + ": " + G.full(st.have) + " · All 3 stars";
      else {
        const reward = G.starReward(st.claimed + 1, lv.task_gold);
        words = r.words + ": " + G.full(Math.min(st.have, st.next)) + " / " + G.full(st.next) + " · next star: " + reward.gems + " gems and " + G.full(reward.gold) + " farm gold";
      }
      about.append(el("b", "", r.name), document.createTextNode(" · " + words));
      row.append(shown, about);
      if (st.ready > 0) {
        const named = "Claim " + r.name + ", " + st.ready + (st.ready === 1 ? " star" : " stars");
        const b = button("Claim", () => run(ctx, say, redraw, () => ctx.achClaim(r.n), (a) => claimWords(a, G)), "primary farmClaimAch");
        b.setAttribute("aria-label", named);
        b.title = named;
        row.append(b);
      }
      list.append(row);
    }
    box.append(list);
  }
}
// (a claim's words: "Harvester, 2 stars: +8 gems and 36,000 farm gold."; a trophy too)
function claimWords(a, G) {
  const c = a && a.claimed;
  if (!c) return "Claimed.";
  const n = (c.stars || []).length;
  let words = c.name + ", " + n + (n === 1 ? " star" : " stars") + ": +" + c.gems + " gems and " + G.full(Number(c.gold)) + " farm gold.";
  for (const item of a.trophies_given || []) {
    const t = TROPHY_NAMES[item];
    if (t) words += " You've earned the " + t + ": it's in Build now.";
  }
  return words;
}
const TROPHY_NAMES = { "garden.trophy_bronze": "bronze trophy", "garden.trophy_silver": "silver trophy", "garden.trophy_gold": "gold trophy" };

// ----- Friends: your friends' farms (visit, and help there), your farm's log (7 days) and a Thank you for help -----
// (each read on its own: one failing never hides the other, nor your settings)
let friendsRead = null; // ({ list, log, listProblem, logProblem, at }: read when the place opens, and again after 20 seconds)
let friendsAsking = false;
const LOG_WORDS = { visit: "visited your farm", help: "helped with your crops", thanks: "said thank you for your help", pick: "picked some of your crops", caught: "was spotted by your guard dog" };
const problemWords = (ctx, problem) => (problem && problem.notReady ? problem.message : ctx.words(problem));
// (what a log entry says, with the crop's name when there is one)
// ("Clover", "Clover and Daisy", "Clover, Daisy and Pip")
const listOf = (xs) => (xs.length < 2 ? xs.join("") : xs.slice(0, -1).join(", ") + " and " + xs[xs.length - 1]);
function logWords(ctx, x) {
  // (stage 5c1: ranch help: a friend's brushes on one day on one line, their feeds summed)
  if (x.what === "help" && x.kind === "brush") return "brushed " + listOf(x.brushed || [x.crop || "an animal"]);
  if (x.what === "help" && x.kind === "feed") return "put " + x.n + " grass in your trough";
  if (x.what === "help" && x.kind === "wave") return "waved mosquitoes off " + (x.crop || "an animal") + " for you"; // (stage 5c3)
  const crop = x.crop ? cropOf(ctx, x.crop).name : "crops";
  if (x.what === "help" && x.n > 1) return "helped with your crops (" + x.n + " problems fixed)";
  if (x.what === "pick") return "picked " + x.n + " × " + crop + " from your farm";
  if (x.what === "gift") return "took a gift from your " + crop.toLowerCase() + " (given by the game: you lost nothing)"; // (stage S2)
  const one = (k) => (k === "weeds" ? ": a weed" : k === "bugs" ? ": a bug" : "");
  if (x.what === "trick" && x.kind === "mosquitoes" && x.tricks && x.tricks.weeds + x.tricks.bugs + x.tricks.other + (x.tricks.mosquitoes || 0) === 1) return "put mosquitoes on " + (x.crop || "an animal"); // (stage 5c3: the animal's name)
  if (x.what === "trick" && x.tricks && x.tricks.weeds + x.tricks.bugs + x.tricks.other + (x.tricks.mosquitoes || 0) === 1) return "played a trick on your " + crop.toLowerCase() + one(x.kind);
  if (x.what === "trick" && x.tricks) {
    // (stage L: a friend's tricks on one day, on one line: "6 weeds, 6 bugs" (entries before update 47 have no kind))
    const t = x.tricks;
    const part = (n, one, many) => (n ? n + " " + (n === 1 ? one : many) : "");
    return "played tricks on your " + (t.mosquitoes ? "farm" : "crops") + ": " + [part(t.weeds, "weed", "weeds"), part(t.bugs, "bug", "bugs"), part(t.mosquitoes || 0, "cloud of mosquitoes", "clouds of mosquitoes"), part(t.other, "trick", "tricks")].filter(Boolean).join(", ");
  }
  if (x.what === "caught") return "was spotted picking your " + crop.toLowerCase() + " by your guard dog" + (Number(x.n) ? " (you got " + ctx.G.full(Number(x.n)) + " farm gold)" : "");
  return LOG_WORDS[x.what] || x.what;
}
// (a person's safety tools, tucked under "More" on each friend and log entry (stage 3b): Block and Report, Sunrise's
// own. Each button's spoken name starts with its words (WCAG 2.5.3))
function safety(ctx, say, redraw, id, name, blockShown) {
  const box = el("details", "farmSafety");
  const more = el("summary", "", "More");
  more.setAttribute("aria-label", "More: " + name);
  box.append(more);
  const block = button("Block", async () => {
    try {
      if (await ctx.block(id, name)) {
        friendsRead = null;
        say(name + " is blocked.");
        redraw();
        const back = document.querySelector('#worldFarm .farmNav [aria-pressed="true"]');
        if (back) /** @type {HTMLElement} */ (back).focus();
      }
    } catch (problem) {
      say(ctx.words(problem));
    }
  }, "farmBlock danger");
  block.setAttribute("aria-label", "Block " + name);
  const report = button("Report", () => ctx.report(id), "farmReport");
  report.setAttribute("aria-label", "Report " + name);
  // (a trick line has Block on the line itself (stage L): here only Report, so no two buttons share a name)
  if (blockShown) box.append(report);
  else box.append(block, report);
  return box;
}
function friends(box, ctx, say, redraw) {
  const G = ctx.G;
  const today = ctx.state().data.day;
  if (!friendsRead || Date.now() - friendsRead.at > 20000) {
    if (!friendsRead) box.append(el("p", "farmEmpty", "Looking for your friends' farms…"));
    if (!friendsAsking) {
      friendsAsking = true;
      // (friends without a farm, to invite: none before update 41 (its call refused: nothing shown))
      Promise.allSettled([ctx.friends(), ctx.log(), ctx.invitable ? ctx.invitable() : Promise.resolve(null)]).then(([list, log, invitable]) => {
        friendsRead = {
          list: list.status === "fulfilled" ? list.value || [] : [],
          log: log.status === "fulfilled" ? log.value || [] : [],
          invitable: invitable.status === "fulfilled" ? invitable.value : null,
          listProblem: list.status === "rejected" ? problemWords(ctx, list.reason) : null,
          logProblem: log.status === "rejected" ? problemWords(ctx, log.reason) : null,
          at: Date.now(),
        };
        friendsAsking = false;
        if (box.isConnected) redraw();
      });
    }
    if (!friendsRead) {
      if (ctx.state().data.settings) dogsLine(box, ctx);
      return;
    }
  }
  const alert = (words) => {
    const p = el("p", "farmEmpty", words);
    p.setAttribute("role", "alert");
    return p;
  };
  // (their farms)
  box.append(el("h4", "", "Your friends' farms"));
  if (friendsRead.listProblem) box.append(alert(friendsRead.listProblem));
  else {
    box.append(el("p", "farmAbout", "Visit a friend's farm to help with their crops' weeds, bugs and dry patches (you get the XP). What you do there shows in their farm's log."));
    const list = el("div", "farmList");
    for (const f of friendsRead.list) {
      const row = el("div", "farmRowItem farmFriend");
      row.dataset.friend = f.id;
      const about = el("span", "farmItemAbout");
      about.append(el("b", "", f.name), document.createTextNode(" · level " + f.level));
      row.append(ctx.icon("sprout"), about);
      if (f.needs_help) {
        const sign = el("span", "farmSign");
        sign.append(ctx.icon("hand-heart"), el("span", "", "Needs a hand"));
        row.append(sign);
      }
      if (f.can_pick) {
        const sign = el("span", "farmSign pick");
        sign.append(ctx.icon("hand"), el("span", "", "Something to pick"));
        row.append(sign);
      }
      const b = button("Visit", () => ctx.visit && ctx.visit(f.id), "farmVisit");
      b.setAttribute("aria-label", "Visit " + f.name + "'s farm" + (f.needs_help ? ": it needs a hand" : "") + (f.can_pick ? ": something to pick" : ""));
      row.append(b, safety(ctx, say, redraw, f.id, f.name));
      list.append(row);
    }
    if (!friendsRead.list.length) list.append(el("p", "farmEmpty", "None of your Sunrise friends has a farm yet."));
    box.append(list);
  }
  // (friends without a farm (update 41): below, plain, no count: nothing asks you to invite (R24); once invited, said, and
  // never how they're getting on)
  if (friendsRead.invitable && friendsRead.invitable.length) {
    box.append(el("h4", "", "Friends without a farm"));
    const list = el("div", "farmList");
    for (const f of friendsRead.invitable) {
      const row = el("div", "farmRowItem farmInvitable");
      row.dataset.friend = f.id;
      row.append(el("span", "farmItemAbout", f.name));
      if (f.invited) {
        const done = el("span", "farmItemPrice farmInvited", "Invited: they'll see it when they open the farm");
        done.tabIndex = -1; // (focus comes here after Invite: its button's gone)
        row.append(done);
      } else {
        const b = button("Invite", async () => {
          await run(ctx, say, redraw, () => ctx.invite(f.id).then((a) => ((f.invited = true), a)), "You invited " + f.name + ": they'll see it when they open the farm.");
          const done = document.querySelector('#worldFarm .farmInvitable[data-friend="' + f.id + '"] .farmInvited');
          if (done) /** @type {HTMLElement} */ (done).focus();
        }, "farmInvite");
        b.setAttribute("aria-label", "Invite " + f.name + " to the farm");
        row.append(b);
      }
      list.append(row);
    }
    box.append(list);
  }
  // (your farm's log: the last 7 days)
  box.append(el("h4", "", "Your farm's log"));
  if (friendsRead.logProblem) box.append(alert(friendsRead.logProblem));
  else {
    const log = el("div", "farmList");
    // (stage L: a friend's tricks on one day grouped on one line, Block beside it; the line where their first was)
    const grouped = [];
    const at = {};
    for (const x of friendsRead.log) {
      // (stage 5c1: a friend's brushes on one day, one line naming them; their feeds on one day summed)
      if (x.what === "help" && (x.kind === "brush" || x.kind === "feed")) {
        const key = x.who + "|" + G.farmDay(Date.parse(x.at)) + "|" + x.kind;
        if (!at[key]) grouped.push((at[key] = Object.assign({}, x, { brushed: [], n: 0 })));
        if (x.kind === "brush" && x.crop) at[key].brushed.push(x.crop);
        at[key].n += Number(x.n || 0);
        at[key].can_thank = at[key].can_thank || x.can_thank;
        continue;
      }
      if (x.what !== "trick") {
        grouped.push(x);
        continue;
      }
      const key = x.who + "|" + G.farmDay(Date.parse(x.at));
      if (!at[key]) grouped.push((at[key] = Object.assign({}, x, { tricks: { weeds: 0, bugs: 0, mosquitoes: 0, other: 0 } })));
      at[key].tricks[x.kind === "weeds" || x.kind === "bugs" || x.kind === "mosquitoes" ? x.kind : "other"]++;
    }
    for (const x of grouped) {
      const row = el("div", "farmRowItem farmLog");
      row.dataset.log = x.who + ":" + x.what + ":" + x.at;
      const when = dayName(G.farmDay(Date.parse(x.at)), today, G);
      const about = el("span", "farmItemAbout");
      about.append(el("b", "", x.name), document.createTextNode(" " + logWords(ctx, x) + " · " + when));
      row.append(about);
      if (x.can_thank) {
        const b = button("Thank you", () => run(ctx, say, redraw, () => ctx.thank(x.who).then((a) => {
          friendsRead.log.forEach((y) => y.who === x.who && (y.can_thank = false));
          return a;
        }), "You thanked " + x.name + "."), "farmThank");
        b.setAttribute("aria-label", "Thank you, " + x.name + ", for helping");
        row.append(b);
      }
      // (a grouped trick line: Block on the line itself, not tucked under More)
      if (x.tricks) {
        const blockNow = button("Block", async () => {
          try {
            if (await ctx.block(x.who, x.name)) {
              friendsRead = null;
              say(x.name + " is blocked.");
              redraw();
            }
          } catch (problem) {
            say(ctx.words(problem));
          }
        }, "farmBlock farmBlockTricks danger");
        blockNow.setAttribute("aria-label", "Block " + x.name);
        row.append(blockNow);
      }
      row.append(safety(ctx, say, redraw, x.who, x.name, Boolean(x.tricks)));
      log.append(row);
    }
    if (!friendsRead.log.length) log.append(el("p", "farmEmpty", "Nobody's visited this week: when friends visit or help, it shows here for 7 days."));
    box.append(log);
  }
  if (ctx.state().data.settings) dogsLine(box, ctx);
}
// (stage S1: your guard dogs live in the Shop's Pets: a line and a way there)
function dogsLine(box, ctx) {
  const p = el("p", "farmAbout farmDogsLine", "Your guard dogs: in the Shop's Pets. ");
  const b = el("button", "farmToPets", "Open Pets");
  b.type = "button";
  b.addEventListener("click", () => ctx.openPanel && ctx.openPanel("shop:pets"));
  p.append(b);
  box.append(p);
}

// ----- Your farm's settings (stage 3b): your guard dogs. Picking and tricks aren't settings (the product owner: "it is
// game feature no one can turn it off"): every real friend may; a guard dog is your farm's defence -----
export const DOG_NAMES = ["", "Biscuit", "Pepper", "Juniper"];
function settingsPart(box, ctx, say, redraw) {
  const G = ctx.G;
  const d = ctx.state().data;
  const st = d.settings;
  box.append(el("h4", "", "Your guard dogs"));
  box.append(el("p", "farmAbout", "Real friends (friends for a day who've both played their farms) can pick a little of your crops once they're ripe, and play tricks: weeds or bugs on your young crops, for you to tend (" + (ctx.G.hasF2(ctx.state().rows) ? "whoever pulls one first, you or a friend, gets XP and farm gold; left past a quarter of the crop's time, a weed slows it and a bug eats a little of its fruit" : ctx.G.hasTrickRewards(ctx.state().rows) ? "pulling one gives you XP and farm gold; one left past a quarter of the crop's time slows it for a while" : "nobody gets XP for them") + "). A guard dog with food may spot a picker."));
  // (guard dogs: plain words; food you can buy (up to 4 weeks ahead) offered, nothing more; none guarding a choice)
  const dogs = el("div", "farmList farmDogs");
  if (!d.dogs.length) dogs.append(el("p", "farmEmpty", "No guard dog yet: your first comes with the main task \"Have 15 plots\"."));
  const left = st.food_until ? Math.max(0, (Date.parse(st.food_until) - ctx.now()) / 86400000) : 0;
  const room = Math.floor(G.DOG_FOOD_DAYS - left + 1 / 1440); // (days of food that can still be bought)
  for (const n of d.dogs) {
    const row = el("div", "farmRowItem farmDog");
    row.dataset.item = "dog" + n;
    const guarding = st.dog === n;
    const food = guarding ? (d.guarded ? "guarding, food till " + new Date(Date.parse(st.food_until)).toLocaleDateString([], { weekday: "short", day: "numeric", month: "short" }) : "not guarding: no food") : "at home";
    row.append(ctx.icon("dog"), el("span", "farmItemAbout", DOG_NAMES[n] + " · spots a picker " + Math.round(G.DOG_CATCH[n] * 100) + "% of the time · " + food));
    if (!guarding) {
      const b = button("Guard", () => run(ctx, say, redraw, () => ctx.set("dog", n), DOG_NAMES[n] + " guards your farm now."), "farmDogGuard");
      b.setAttribute("aria-label", "Guard: " + DOG_NAMES[n]);
      row.append(b);
    } else {
      for (const days of [7, room].filter((x, i, all) => x >= 1 && x <= room && all.indexOf(x) === i)) {
        const price = days * Number(d.dog_food);
        const words = days === room && days !== 7 ? "Food to 4 weeks (" + days + " days)" : days + " days of food";
        const b = button(words, () => run(ctx, say, redraw, () => ctx.dog("food", days), "Bought " + days + " days of food for " + DOG_NAMES[n] + "."), "farmDogFood");
        b.dataset.n = String(days === 7 ? 7 : "fill");
        b.title = G.full(price) + " farm gold";
        b.setAttribute("aria-label", words + " for " + DOG_NAMES[n] + ": " + G.full(price) + " farm gold");
        row.append(b);
      }
      const off = button("Home", () => run(ctx, say, redraw, () => ctx.set("dog", 0), DOG_NAMES[n] + " stays at home: no dog guards your farm."), "farmDogHome");
      off.setAttribute("aria-label", "Home: " + DOG_NAMES[n] + " stops guarding");
      row.append(off);
    }
    dogs.append(row);
  }
  for (const n of [2, 3]) {
    if (d.dogs.includes(n) || (n === 3 && !d.dogs.includes(2))) continue;
    const row = el("div", "farmRowItem farmDogBuy");
    row.dataset.item = "buy" + n;
    row.append(ctx.icon("dog"), el("span", "farmItemAbout", DOG_NAMES[n] + " · spots a picker " + Math.round(G.DOG_CATCH[n] * 100) + "% of the time"));
    const b = button(G.full(G.DOG_PRICES[n]) + " farm gold", () => run(ctx, say, redraw, () => ctx.dog("buy", n), DOG_NAMES[n] + " is yours."), "farmDogBuyGo");
    b.setAttribute("aria-label", G.full(G.DOG_PRICES[n]) + " farm gold: buy " + DOG_NAMES[n]);
    b.disabled = Number(d.wallet.gold || 0) < G.DOG_PRICES[n];
    row.append(b);
    dogs.append(row);
  }
  box.append(dogs);
}
// (the Friends place read again next time it opens: after a visit, the signs have changed)
export function forgetFriends() {
  friendsRead = null;
  bookRead = null;
}

// ----- The Crop book (stage 4c): every crop as a tile (dim till grown), a crop's page (only the luck found on it), one
// "How luck works", the keepsakes' shelf, the collections (claimed once, their reward said); no badge, no "complete" mark -----
let bookRead = null;
let bookAsking = false;
let bookGen = 0; // (each forget a new generation: a read already on its way from before it is dropped)
let bookPage = null; // (the crop whose page is open, or null: the tiles)
export function forgetBook() {
  bookRead = null;
  bookPage = null;
  bookGen++;
  bookAsking = false;
}
function book(box, ctx, say, redraw) {
  const G = ctx.G;
  const s = ctx.state();
  if (!bookRead) {
    box.append(el("p", "farmEmpty", "Opening your crop book…"));
    if (!bookAsking) {
      bookAsking = true;
      const gen = bookGen;
      ctx.finds().then((f) => gen === bookGen && (bookRead = f), (problem) => gen === bookGen && (bookRead = { problem: problemWords(ctx, problem) })).finally(() => {
        if (gen !== bookGen) return;
        bookAsking = false;
        if (box.isConnected) redraw();
      });
    }
    return;
  }
  if (bookRead.problem) return void box.append(el("p", "farmEmpty", bookRead.problem));
  const f = bookRead;
  const crops = s.rows.crops.filter((c) => c.for_sale).sort((a, b) => a.level - b.level || a.sort - b.sort);
  const precious = G.preciousOf(s.rows); // (stage 4d: their own row)
  const giants = G.giantsOf(s.rows); // (stage 4e: theirs too)
  const special = G.specialOf(s.rows); // (stage S2: special plants, a row of their own)
  const travel = G.hasTravel(s.rows) ? G.travelOf(s.rows) : []; // (stage 6b2: the travel crops, a row of their own (update 66 there): only from trips)
  const feed = G.hasRanch(s.rows) ? s.rows.crops.filter((c) => c.special === "feed") : []; // (stage 5a1: grass, in the Ranch row)
  const grown = (id) => (f.harvested[id] || 0) > 0;
  const foundOn = (id) => f.found.filter((x) => x.crop === id && x.what !== "precious" && x.what !== "giant" && x.what !== "plant" && x.what !== "goods" && x.what !== "giant_good"); // (a precious, giant or special plant's first harvest is a keepsake, not luck)
  const LUCK = (what) => G.MUTATIONS.find((m) => m.id === what);
  if (bookPage) {
    // (a crop's page: its picture, label, harvests, stages (the field's pictures, scaled as there), the luck found on it)
    const c = crops.concat(precious, giants, special, travel, feed).find((x) => x.id === bookPage);
    const back = button("Back to the crop book", () => {
      const was = bookPage;
      bookPage = null;
      redraw();
      const t = document.querySelector('#worldFarm .farmBookTile[data-crop="' + was + '"]');
      if (t) /** @type {HTMLElement} */ (t).focus();
    }, "farmBookBack");
    box.append(back);
    const head = el("div", "farmBookHead");
    head.append(pic(c), el("h4", "", c.name));
    box.append(head);
    box.append(el("p", "", c.label + " · harvested " + f.harvested[c.id] + (f.harvested[c.id] === 1 ? " time" : " times") + " · from level " + c.level));
    if (c.special === "plant") box.append(el("p", "farmSpecialPower", powerLine(G, c, G.daySeedOf(s.data.farm.level, s.rows.crops)) + " Its challenge: " + G.challengeWords(c).replace(/^\w/, (x) => x.toLowerCase()) + "."));
    const stages = el("div", "farmBookStages");
    stages.setAttribute("role", "img");
    stages.setAttribute("aria-label", "Its stages: seed, sprout, young, growing, ripe");
    for (const [stage, k] of [["seed", 1], ["sprout", 1], ["young", 0.55], ["growing", 0.8], ["ripe", 1]]) {
      const p = el("span", "farmPic farmBookStage");
      p.dataset.stage = stage;
      // (the final review: young and growing their own looks (the rework's stage 3: the leafy plant, its buds or flowers;
      // only ripe the produce), where the sheet has them; else the ripe one smaller, as before)
      if (paintWith && (stage === "young" || stage === "growing")) paintWith(p, c.id + (stage === "young" ? ":leafy" : ":bloom"), stage);
      if (paintWith && !p.dataset.sprite) paintWith(p, c.id, stage);
      p.style.transform = k !== 1 ? "scale(" + k + ")" : "";
      stages.append(p);
    }
    box.append(stages);
    const finds = foundOn(c.id);
    box.append(el("h4", "", "Found on it"));
    if (!finds.length) box.append(el("p", "farmEmpty", "Nothing lucky yet."));
    const list = el("ul", "farmBookFinds");
    for (const x of finds) {
      const l = LUCK(x.what);
      const words = l ? l.name + " " + "★".repeat(l.stars || 0) + " (" + l.words.replace(/!$/, "").toLowerCase() + ")" : x.what === "golden" ? "Golden ★ (2 golden beans)" : "Rare (its fruit sells for twice as much)";
      list.append(el("li", "", words + " × " + x.n + ", first " + new Date(x.first_at).toLocaleDateString()));
    }
    box.append(list);
    return;
  }
  const n = crops.filter((c) => grown(c.id)).length;
  box.append(el("p", "farmAbout", "Crops grown: " + n + " of " + crops.length + ". Tap one you've grown to see it."));
  // (the keepsakes' shelf: golden crops, Glowing finds)
  const keep = f.found.filter((x) => x.what === "golden" || x.what === "glowing" || x.what === "precious" || x.what === "giant" || x.what === "plant" || ((x.what === "goods" || x.what === "giant_good") && G.hasRanch(s.rows))); // (stage 4d, 4e, S2: a precious crop's, a giant's and a special plant's first harvest; 5a1: each kind of goods' first; 5b1: each kind's first giant)
  if (keep.length) {
    const shelf = el("div", "farmBookShelf");
    shelf.append(el("h4", "", "Your finest finds"));
    for (const x of keep) {
      const kind = x.what === "goods" || x.what === "giant_good" ? (s.rows.kinds || []).find((k) => k.good === x.crop) : null;
      const c = kind ? { id: x.crop, kind: "animal", name: (x.what === "giant_good" ? "giant " : "") + G.goodWord(kind, 1) } : crops.concat(precious, giants, special, travel, feed).find((k) => k.id === x.crop) || { id: x.crop, name: x.crop };
      const item = el("span", "farmBookKeep");
      item.append(pic(c), el("span", "", (x.what === "golden" ? "Golden " + c.name.toLowerCase() : x.what === "glowing" ? "Glowing " + c.name.toLowerCase() : "Your first " + c.name.toLowerCase()) + " · " + new Date(x.first_at).toLocaleDateString()));
      shelf.append(item);
    }
    box.append(shelf);
  }
  // (the tiles: in level order; dim with its level till grown; a grown one opens its page)
  const tiles = (list, more) => {
    const grid = el("div", "farmBookTiles farmGrid");
    for (const c of list) {
      const t = el("button", "farmBookTile" + (grown(c.id) ? "" : " dim"));
      t.type = "button";
      t.dataset.crop = c.id;
      const when = c.special === "travel" ? "from your pet's trips" : "from level " + c.level; // (stage 6b2: a travel crop's seeds only from trips)
      t.append(pic(c), el("span", "", grown(c.id) ? c.name : c.special === "travel" ? "From trips" : "From level " + c.level));
      t.setAttribute("aria-label", grown(c.id) ? c.name + ": open its page" : c.name + ": not grown yet (" + when + ")");
      if (grown(c.id)) t.addEventListener("click", () => {
        bookPage = c.id;
        redraw();
        const b = document.querySelector("#worldFarm .farmBookBack");
        if (b) /** @type {HTMLElement} */ (b).focus();
      });
      else {
        // (stage S1: focusable, so the grid's arrows reach every tile; a tap says why it won't open)
        t.setAttribute("aria-disabled", "true");
        t.addEventListener("click", () => say(c.name + ": " + when + ", not grown yet."));
      }
      grid.append(t);
    }
    if (more) more(grid);
    gridKeys(grid);
    return grid;
  };
  box.append(tiles(crops));
  // (stage 4d: the precious crops, a row of their own)
  if (precious.length) box.append(el("h4", "", "Precious"), tiles(precious));
  if (giants.length) box.append(el("h4", "", "Giants"), tiles(giants));
  if (special.length) box.append(el("h4", "", "Special plants"), tiles(special));
  if (travel.length) box.append(el("h4", "", "Travel crops"), el("p", "farmItemNote", "Their seeds come only from your pet's trips."), tiles(travel));
  // (stage 5a1: the ranch: grass (its page as a crop's) and each animal's goods, collected so far (never opened: no page))
  if (feed.length) {
    const goods = G.animalsOf(s.rows);
    box.append(el("h4", "", "Ranch"), tiles(feed, (grid) => {
      for (const k of goods) {
        const n = f.harvested[k.good] || 0;
        const t = el("button", "farmBookTile farmBookGoods" + (n ? "" : " dim"));
        t.type = "button";
        t.dataset.crop = k.good;
        t.setAttribute("aria-disabled", "true");
        t.append(pic({ id: k.good, kind: "animal", name: k.good_name }), el("span", "", n ? k.good_name + " × " + G.full(n) : "From level " + k.level));
        t.setAttribute("aria-label", n ? k.good_name + ": " + G.full(n) + " collected from your " + G.animalsWord(k) : k.good_name + ": none yet (" + G.animalsWord(k) + " from level " + k.level + ")");
        t.addEventListener("click", () => say(n ? k.good_name + ": " + G.full(n) + " collected from your " + G.animalsWord(k) + "." : k.good_name + ": from your " + G.animalsWord(k) + ", from level " + k.level + "."));
        grid.append(t);
      }
    }));
  }
  // (one "How luck works": every chance once, the golden promise and how near it is)
  const how = el("details", "farmBookHow");
  how.append(el("summary", "", "How luck works"));
  how.append(el("p", "", G.luckWords(0)), el("p", "", "Better soil (Golden soil and up) makes luck a little more likely."), el("p", "", G.goldenWords(f.since_golden)));
  // (stage 5b1: giant goods' odds, and rare seeds now for acorns at the travelling merchant too (never gold or gems))
  if (G.hasGiantGoods(s.rows)) how.append(el("p", "", "Giant goods: " + G.giantGoodWords(G.hasBrushes(s.data && s.data.ranch)).replace(/^E/, "e") + " A giant gives acorns."), el("p", "", "Rare seeds: one a week as a gift, and for acorns from the travelling merchant (never for farm gold or gems)."));
  box.append(how);
  // (the collections: progress, the reward said first, claimed once)
  box.append(el("h4", "", "Collections"));
  const cl = el("div", "farmList");
  for (const c of G.collectionsOf(s.rows)) {
    const pr = G.collectionDone(c, f.harvested, [...new Set(f.found.map((x) => x.what))]);
    const reward = [c.gems ? c.gems + " gems" : "", c.bags ? c.bags + " bags of fertiliser" : "", c.beans ? c.beans + (c.beans === 1 ? " golden bean" : " golden beans") : ""].filter(Boolean).join(", ");
    const row = el("div", "farmRowItem farmCollection");
    row.dataset.item = "collection:" + c.n;
    row.append(el("span", "farmItemAbout", c.name + " · " + pr.met + " of " + pr.of + " · " + reward));
    if (f.claimed.includes(c.n)) row.append(el("span", "farmItemPrice", "Claimed"));
    else {
      const b = button("Claim", () => run(ctx, say, redraw, async () => {
        const a = await ctx.claim("collection:" + c.n);
        if (a && a.finds) bookRead = a.finds; // (the book drawn again with its claim, focus kept by run)
        return a;
      }, c.name + " claimed: " + reward + "."), "farmClaimCollection");
      b.disabled = !f.ready.includes(c.n);
      row.append(b);
    }
    cl.append(row);
  }
  box.append(cl);
}

// (stage M: the testers' place: its own module)
const testing = (box, ctx, say, redraw) => (ctx.isTester && ctx.isTester() ? testerPanel(box, ctx, { button, say, run: (call, words) => run(ctx, say, redraw, call, words) }) : null);
// (stage 6a1: your pet's trips: its own module (trips-window.js), with the panels' kit)
const trips = (box, ctx, say, redraw) => tripsPanel(box, ctx, { button, say, redraw, run: (call, words) => run(ctx, say, redraw, call, words) });
// (stage 7c1: an event's place: its own module (event-window.js), with the panels' kit)
const event = (box, ctx, say, redraw) => eventPanel(box, ctx, { button, say, run: (call, words) => run(ctx, say, redraw, call, words) });
const PANELS = { warehouse, shop, coins, tasks, friends, book, testing, trips, event };
export function drawPanel(name, box, ctx, say, redraw) {
  paintWith = ctx.paint || null;
  baseOfGiant = (c) => cropOf(ctx, c.base);
  // (focus kept across a redraw (stage S1: a tab, a card, a buy button): found again by its key)
  const was = /** @type {HTMLElement} */ (document.activeElement);
  const had = was && box.contains(was) && was.tagName === "BUTTON" ? keyOf(was) : null;
  box.textContent = "";
  if (PANELS[name]) PANELS[name](box, ctx, say, redraw);
  if (had && !box.contains(document.activeElement)) {
    const again = /** @type {HTMLButtonElement[]} */ ([...box.querySelectorAll("button")]).find((b) => keyOf(b) === had && !b.disabled);
    if (again) again.focus();
  }
}

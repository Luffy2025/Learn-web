// Sunrise World: the farm window's ranch (docs/design/GARDEN_FARM_PRD.md, "The contract: stage 5", stage 5a1), a module
// of its own (farm.js and panels.js are long):
// - the Shop's Ranch tab (panels.js draws it with its own buttons and calls, one at a time): the paddock (from level 15,
//   only with room beside your field), the animals open at your level and the next one, grass seeds and a bale (only once
//   you have the paddock: nobody buys food for animals they don't have);
// - the Ranch view (farm.js's Field / Big bed / Ranch): the paddock's picture with its hay at the trough's level, the
//   trough's words and Feed, Collect all, a card for each animal in the paddock (its picture, name, the favourite's star,
//   "3 eggs ready" or "Grown in 2 days"; Collect, Pet, Name from the list, Favourite), the meadow with Swap; a friend's
//   ranch: only Pet;
// - after a grass harvest, a small card: Put it in the trough.
// What a player sees is worked out from the server's settled values with grow.js's ranchSettle (goods built up since);
// every change is the server's (update 49). Never a sad animal: no "hungry" anywhere (a Node check); an empty trough says
// only "Trough empty: grow grass to fill it".
//   ranchShop(box, ctx, kit), merchantShop(box, ctx, kit), ranchView(box, ctx, say, redraw, seeing), ranchStatus(ctx, data), ranchOf(data),
//   troughCard(dialog, ctx, say, redraw), forgetRanch()

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
};
// (a farm's ranch, from its answer (yours or a friend's): null before the paddock, or before update 49)
export const ranchOf = (data) => (data && data.ranch) || null;
// (the ranch now: the server's settled values, settled on to the farm's clock)
function settled(ctx, data) {
  const r = ranchOf(data);
  if (!r) return null;
  const G = ctx.G;
  const kinds = G.kindRates(ctx.state().rows);
  const now = Math.floor(ctx.now() / 1000);
  const known = r.animals.filter((a) => kinds[a.kind]); // (a kind the page doesn't know yet: left out, never an error)
  const st = G.ranchSettle({ trough: Number(r.trough), settled_at: Number(r.settled_at), trough_out: r.trough_out === null ? null : Number(r.trough_out), animals: known.map((a) => Object.assign({}, a, { grown_at: Number(a.grown_at), progress: Number(a.progress), goods: Number(a.goods) })) }, kinds, now);
  return { st, kinds, now, room: Number(r.room), decos: decosHad(ctx, r) };
}
// (stage 5b2: the decorations a ranch has, as their rows, in order (one the page doesn't know yet: left out))
const decosHad = (ctx, r) => ctx.G.decorationsOf(ctx.state().rows).filter((d) => (r.decorations || []).includes(d.id));
// ("a flower box, bunting and a bench")
const listWords = (xs) => (xs.length < 2 ? xs.join("") : xs.slice(0, -1).join(", ") + " and " + xs[xs.length - 1]);
const kindOf = (ctx, kind) => (ctx.state().rows.kinds || []).find((k) => k.kind === kind) || { kind, name: kind, good: "goods." + kind, good_name: "Goods" };
const goodOf = (ctx, good) => (ctx.state().rows.kinds || []).find((k) => k.good === good) || { good, good_name: "Goods" };
const lower = (k) => k.name.toLowerCase();
// (the switch's word for the ranch: "Ranch: 5 ready", "Ranch")
export function ranchStatus(ctx, data) {
  const now = settled(ctx, data);
  const n = now ? now.st.animals.reduce((t, a) => t + a.goods, 0) : 0;
  return n ? "Ranch: " + n + " ready" : "Ranch";
}

// ----- The Shop's Ranch tab (kit: panels.js's own button(words, action, cls), run(call, words), pic(crop)) -----
export function ranchShop(box, ctx, kit) {
  const G = ctx.G;
  const s = ctx.state();
  const d = s.data;
  const level = d.farm.level;
  const gold = Number(d.wallet.gold || 0);
  const mine = ranchOf(d);
  const kinds = G.animalsOf(s.rows);
  const animal = (k) => kit.pic({ id: "animal." + k.kind, kind: "animal", name: k.name });
  box.append(el("h4", "", "The paddock"));
  if (!mine) {
    const row = el("div", "farmRowItem farmPaddockItem" + (level < G.RANCH.level ? " locked" : ""));
    row.dataset.item = "paddock";
    const about = el("span", "farmItemAbout");
    const first = kinds.slice(0, 2);
    about.append(el("b", "", "The paddock"), document.createTextNode(" · beside your field, for " + first.map((k) => G.animalsWord(k)).join(" and ") + ": they turn the grass you grow into " + first.map((k) => k.good_name.toLowerCase()).join(" and ") + ". Room for " + G.RANCH.room + "; more live in a meadow. Twice as big where your island has room."));
    const pics = el("span", "farmGiantPics");
    for (const k of first) pics.append(animal(k));
    row.append(pics, about);
    if (level < G.RANCH.level) row.append(el("span", "farmItemPrice", "From level " + G.RANCH.level));
    else {
      const room = ctx.paddockRoom();
      row.append(el("span", "farmItemPrice", G.full(G.RANCH.price) + " farm gold"));
      const b = kit.button("Buy it", async () => {
        const ok = await ctx.askYesNo("Buy the paddock for " + G.full(G.RANCH.price) + " farm gold?", { words: "It goes beside your field, with " + G.RANCH.start + " grass in its trough to start. Then buy animals here.", yes: "Buy it", no: "Not now" });
        if (!ok) return;
        await kit.run(() => ctx.buyPaddock(), "The paddock is yours: it's beside your field, with " + G.RANCH.start + " grass in its trough.");
      }, "farmBuyPaddock");
      b.disabled = room !== true || G.RANCH.price > gold;
      b.setAttribute("aria-label", "Buy it: the paddock for " + G.full(G.RANCH.price) + " farm gold");
      row.append(b);
      if (room === null) row.append(el("span", "farmItemNote", "Buy it from the Garden on your island."));
      else if (room === "checking") row.append(el("span", "farmItemNote", "Looking for room beside your field…"));
      else if (room === false) row.append(el("span", "farmItemNote", "Make room beside your field in Build first (about 5 × 4 m)."));
    }
    box.append(row);
  } else {
    const inside = mine.animals.filter((a) => a.place === "paddock").length;
    box.append(el("p", "farmAbout", "Your paddock is beside your field: " + inside + " of " + Number(mine.room) + " places taken" + (inside >= Number(mine.room) ? (G.hasF2(s.rows) ? " (it's full: to buy another, let an animal go in the Ranch view, or buy more room)." : " (new animals live in the meadow: swap them in the Ranch view).") : ".")));
  }
  // (the animals: those open at your level, then the next, with its level)
  box.append(el("h4", "", "Animals"));
  const list = el("div", "farmList");
  const later = kinds.filter((k) => k.level > level);
  for (const k of kinds.filter((x) => x.level <= level).concat(later.slice(0, 1))) {
    const row = el("div", "farmRowItem farmAnimalItem" + (k.level > level ? " locked" : ""));
    row.dataset.item = "animal." + k.kind;
    const about = el("span", "farmItemAbout");
    const perDay = Math.round(86400 / Number(k.every));
    about.append(el("b", "", k.name), document.createTextNode(" · " + perDay + " " + k.good_name.toLowerCase() + " a day while there's grass, each " + G.full(Number(k.sell)) + " farm gold · grown 3 days after you buy it"));
    row.append(animal(k), about);
    if (k.level > level) row.append(el("span", "farmItemPrice", "From level " + k.level));
    else {
      row.append(el("span", "farmItemPrice", G.full(Number(k.price)) + " farm gold"));
      const full = mine && mine.animals.filter((a) => a.place === "paddock").length >= Number(mine.room);
      const f2 = G.hasF2(s.rows); // (stage F2, update 70: only with room in the paddock; asked first)
      const b = kit.button("Buy 1", async () => {
        if (f2 && !(await ctx.askYesNo("Buy " + (/^[aeiou]/.test(lower(k)) ? "an " : "a ") + lower(k) + " for " + G.full(Number(k.price)) + " farm gold?", { words: "It lives in your paddock, grown in 3 days.", yes: "Buy it", no: "Not now" }))) return;
        await kit.run(() => ctx.buyAnimal(k.kind), (a) => {
          const got = a && a.animal;
          if (!got) return "";
          return got.place === "meadow" ? got.name + " the " + lower(k) + " is yours: the paddock's full, so " + got.name + " lives in the meadow (swap in the Ranch view)." : got.name + " the " + lower(k) + " is yours, in the paddock: grown in 3 days.";
        });
      }, "farmBuyAnimal");
      b.dataset.n = "1";
      b.disabled = !mine || Number(k.price) > gold || Boolean(f2 && full);
      b.setAttribute("aria-label", "Buy 1 " + lower(k) + " for " + G.full(Number(k.price)) + " farm gold" + (full ? (f2 ? ": your paddock's full" : ": it'll live in the meadow") : ""));
      row.append(b);
      if (!mine) row.append(el("span", "farmItemNote", "Get the paddock first."));
      else if (f2 && full) row.append(el("span", "farmItemNote", "Your paddock's full: let an animal go or buy more room."));
    }
    list.append(row);
  }
  box.append(list);
  if (!mine) return;
  // (stage 5a2: room: the next step (its name, 2 more places, its level and price; asked first), the ones bought listed;
  // never a bigger paddock: things you see in it)
  if (G.hasRoom(s.rows)) {
    const step = G.roomStep(mine.room);
    box.append(el("h4", "", "Room"));
    const rl = el("div", "farmList");
    const had = G.ROOMS.slice(0, step).map((r) => r.name.toLowerCase().replace(/^a /, "the "));
    if (had.length) rl.append(el("p", "farmAbout", "In your paddock: " + had.join(", ") + " (" + Number(mine.room) + " places)."));
    const next = G.nextRoom(step);
    if (!next) rl.append(el("p", "farmAbout", "Your paddock has all the room it can: " + G.roomOf(G.ROOMS.length) + " places."));
    else {
      const row = el("div", "farmRowItem farmRoomItem" + (next.level > level ? " locked" : ""));
      row.dataset.item = "room" + next.n;
      const about = el("span", "farmItemAbout");
      about.append(el("b", "", next.name), document.createTextNode(" · " + next.add + " more places in your paddock (" + G.roomOf(next.n) + " in all); you'll see it there. Animals waiting in the meadow move in."));
      const icon = el("span", "farmPic farmRoomIcon");
      icon.setAttribute("aria-hidden", "true");
      icon.append(ctx.icon("house"));
      row.append(icon, about);
      if (next.level > level) row.append(el("span", "farmItemPrice", "From level " + next.level));
      else {
        row.append(el("span", "farmItemPrice", G.full(next.price) + " farm gold"));
        const b = kit.button("Buy it", async () => {
          const ok = await ctx.askYesNo("Buy " + next.name.toLowerCase() + " for " + G.full(next.price) + " farm gold?", { words: "Your paddock gets " + next.add + " more places (" + G.roomOf(next.n) + " in all). Animals in the meadow move in.", yes: "Buy it", no: "Not now" });
          if (!ok) return;
          await kit.run(() => ctx.buyRoom(), (a) => {
            const moved = (a && a.moved_in) || [];
            return next.name + " is in your paddock: " + G.roomOf(next.n) + " places." + (moved.length ? " " + moved.join(" and ") + " moved in from the meadow." : "");
          });
        }, "farmBuyRoom");
        b.disabled = next.price > gold;
        b.setAttribute("aria-label", "Buy it: " + next.name.toLowerCase() + " for " + G.full(next.price) + " farm gold, " + next.add + " more places");
        row.append(b);
      }
      rl.append(row);
    }
    box.append(rl);
  }
  // (grass: its seeds (a once-a-day crop cut 3 times), and a bale for when you forgot (dearer than its goods sell for))
  box.append(el("h4", "", "Grass"));
  // (stage 5b1: and long grass: a week's crop, a week's grass a cut, for those who come less often)
  const grasses = s.rows.crops.filter((c) => c.special === "feed").sort((a, b) => a.sort - b.sort);
  const grass = grasses[0];
  const glist = el("div", "farmList");
  for (const g of grasses) {
    const long = g.rhythm !== "day";
    const word = long ? "long grass" : "grass";
    const row = el("div", "farmRowItem farmGrassItem");
    row.dataset.seed = g.id;
    const about = el("span", "farmItemAbout");
    about.append(el("b", "", long ? "Long grass seeds" : "Grass seeds"), document.createTextNode(" · on your field: " + (long ? "ready in a week" : "ready in a day") + ", cut " + g.harvests + " times, about " + g.fruit + " grass a cut, for the trough" + (long ? " (for when you come less often)" : "") + " · you have " + Number(d.items["seed." + g.id] || 0)));
    row.append(kit.pic(g), about, el("span", "farmItemPrice", G.full(Number(g.seed)) + " a seed"));
    for (const n of [1, 5]) {
      const b = kit.button("Buy " + n, () => kit.run(() => ctx.buy(g.id, n), "Bought " + n + " × " + word + " seeds: plant them on your field."), "farmBuyGrass");
      b.dataset.n = String(n);
      b.disabled = Number(g.seed) * n > gold;
      b.setAttribute("aria-label", "Buy " + n + " " + word + " " + (n === 1 ? "seed" : "seeds") + " for " + G.full(Number(g.seed) * n) + " farm gold");
      row.append(b);
    }
    glist.append(row);
  }
  const bale = G.hasF2(s.rows) ? G.RANCH.bale : { grass: 12, price: 59000 }; // (update 70: before it, 49's price)
  const row = el("div", "farmRowItem farmBaleItem");
  row.dataset.item = "bale";
  const about = el("span", "farmItemAbout");
  about.append(el("b", "", "A bale of grass"), document.createTextNode(" · " + bale.grass + " grass straight into the trough. Grass you grow costs far less: a bale is for when you forgot."));
  row.append(kit.pic(grass || { id: "veg.grass", kind: "veg" }), about, el("span", "farmItemPrice", G.full(bale.price) + " farm gold"));
  const b = kit.button("Buy 1", () => kit.run(() => ctx.trough("bale", 1), (a) => (a ? bale.grass + " grass in the trough." : "")), "farmBuyBale");
  b.dataset.n = "1";
  b.disabled = bale.price > gold;
  b.setAttribute("aria-label", "Buy 1 bale of grass for " + G.full(bale.price) + " farm gold");
  row.append(b);
  glist.append(row);
  box.append(glist);
}

// ----- The Shop's Merchant tab (stage 5b1; kit: panels.js's own button, run, pic): the travelling merchant (stage M: by the
// clock, the server's; before update 53, by the days you open your farm): here (its stock: a rare seed for acorns, asked
// first, one held at a time; stage 5b2: a decoration for the paddock, once, for acorns and eggs or duck eggs, in turn) or
// away; what it brings next always shown; never a countdown, a badge or "last chance" -----
export function merchantShop(box, ctx, kit) {
  const G = ctx.G;
  const s = ctx.state();
  const d = s.data;
  const m = d.merchant;
  const acorns = Number(d.wallet.acorns || 0);
  const cropOf = (id) => s.rows.crops.find((c) => c.id === id) || { id, name: id };
  const seedName = (id) => "Rare " + (cropOf(id).one || cropOf(id).name).toLowerCase() + " seeds";
  const aSeed = (id) => "a rare " + (cropOf(id).one || cropOf(id).name).toLowerCase() + " seed";
  box.append(el("h4", "", "The travelling merchant"));
  // (stage M: by the clock once update 53's there (its answer says `until`, empty while it's away); before it, 5b1's days)
  const byClock = "until" in m;
  const into = (m.day - 1) % G.MERCHANT.every;
  box.append(el("p", "farmAbout farmMerchantWhen", byClock ? G.merchantWords(m.here) : m.here ? (into === 0 ? "Here today and the next day you play." : "Here today.") : "Away today: back the next day you play."));
  box.append(el("p", "farmAbout", byClock ? "It trades for acorns (from giant goods)." : "It comes on 2 of every 3 days you open your farm, and trades for acorns (from giant goods)."));
  const holding = Object.entries(d.items).some(([k, n]) => /^seed\..*~rare$/.test(k) && n > 0);
  const list = el("div", "farmList");
  const card = (it, buyable) => {
    const row = el("div", "farmRowItem farmMerchantItem");
    row.dataset.item = it.thing;
    const picture = kit.pic(cropOf(it.crop));
    picture.classList.add("rare");
    const about = el("span", "farmItemAbout");
    about.append(el("b", "", seedName(it.crop)), document.createTextNode(" · a rare seed: its crop sells for twice as much, and may turn golden (golden beans)" + (G.hasFood(d) ? "" : " · one held at a time")));
    row.append(picture, about, el("span", "farmItemPrice", it.acorns + " acorns"));
    if (buyable) {
      const b = kit.button("Buy 1", async () => {
        const ok = await ctx.askYesNo("Buy " + aSeed(it.crop) + " for " + it.acorns + " acorns?", { words: "You'll have " + (acorns - it.acorns) + " acorns left. Plant it on your field" + (G.hasFood(d) ? "." : "; one rare seed held at a time."), yes: "Buy it", no: "Not now" });
        if (!ok) return;
        // (refused (the merchant gone past midnight, not in stock): the farm read again, so the tab shows what's true)
        await kit.run(() => ctx.merchantBuy(it.thing).catch(async (problem) => {
          await ctx.reload().catch(() => null);
          throw problem;
        }), "Bought " + aSeed(it.crop) + ": plant it on your field.");
      }, "farmMerchantBuy");
      b.dataset.n = "1";
      b.disabled = acorns < it.acorns || (holding && !G.hasFood(d)); // (stage F1: as many as you like on update 69 (it comes with 68's page: 68's sign stands in))
      b.setAttribute("aria-label", "Buy 1 " + aSeed(it.crop).replace(/^a /, "") + " for " + it.acorns + " acorns");
      row.append(b);
      if (holding && !G.hasFood(d)) row.append(el("span", "farmItemNote", "You have a rare seed: plant it first."));
      else if (acorns < it.acorns) row.append(el("span", "farmItemNote", "You have " + acorns + " acorns."));
    }
    return row;
  };
  // (stage 5b2: a decoration for the paddock: its own picture, its acorns and goods, what you have of each; asked first)
  const kinds = G.animalsOf(s.rows);
  const goodsOf = (it) => Number(d.items[it.good] || 0);
  const goodsName = (it) => {
    const k = kinds.find((x) => x.good === it.good);
    return k ? k.good_name.toLowerCase() : "goods";
  };
  const theOne = (it) => "the " + it.name.toLowerCase();
  const decoCard = (it, buyable) => {
    const row = el("div", "farmRowItem farmMerchantItem farmMerchantDeco");
    row.dataset.item = it.thing;
    row.append(decoPic(it.deco));
    const about = el("span", "farmItemAbout");
    about.append(el("b", "", it.name), document.createTextNode(" · for your paddock, to see in it (looks only) · once"));
    row.append(about, el("span", "farmItemPrice", G.decoWords(it, kinds)));
    if (buyable) {
      const short = acorns < it.acorns || goodsOf(it) < it.goods;
      const b = kit.button("Buy", async () => {
        const ok = await ctx.askYesNo("Buy " + theOne(it) + " for " + G.decoWords(it, kinds) + "?", { words: "You'll have " + (acorns - it.acorns) + " acorns and " + (goodsOf(it) - it.goods) + " " + goodsName(it) + " left. It goes in your paddock.", yes: "Buy it", no: "Not now" });
        if (!ok) return;
        await kit.run(() => ctx.merchantBuy(it.thing).catch(async (problem) => {
          await ctx.reload().catch(() => null);
          throw problem;
        }), it.name + " bought: it's in your paddock.");
      }, "farmMerchantBuy");
      b.disabled = short;
      b.setAttribute("aria-label", "Buy " + theOne(it) + " for " + G.decoWords(it, kinds));
      row.append(b);
      // (what you have of each, always: the stage review's m7)
      row.append(el("span", "farmItemNote", "You have " + acorns + " acorns and " + goodsOf(it) + " " + goodsName(it) + "."));
    }
    return row;
  };
  // (its picture: that part of the window's picture of it in the paddock)
  const decoPic = (id) => {
    const r = ctx.state && ctx.state().data && ctx.state().data.ranch;
    const look = ctx.field && ctx.field() && ((r && r.big && ctx.field().paddock_big) || ctx.field().paddock);
    const boxOf = look && look.deco_boxes && look.deco_boxes[id];
    const p = el("span", "farmPic farmDecoPic");
    p.setAttribute("aria-hidden", "true");
    if (boxOf && look.decos[id]) {
      const [x0, y0, x1, y1] = boxOf;
      const n = 32; // (a row's picture: css/farm.css)
      const k = n / Math.max(x1 - x0, y1 - y0, 1);
      p.style.backgroundImage = "url(" + JSON.stringify(look.decos[id]) + ")";
      p.style.backgroundSize = Math.round(look.px[0] * k) + "px " + Math.round(look.px[1] * k) + "px";
      p.style.backgroundPosition = Math.round(-x0 * k + (n - (x1 - x0) * k) / 2) + "px " + Math.round(-y0 * k + (n - (y1 - y0) * k) / 2) + "px";
    }
    return p;
  };
  // (stage 5b3a: a ware, a farm thing for Build (earned by play: decision 0012): its picture, acorns and goods, what you
  // have; asked first; once yours, it's in Build. Only the kinds this page knows (things; stage 5b3b: rare looks))
  const known = (it) => it && G.WARE_KINDS.includes(it.kind);
  const gold = Number(d.wallet.gold || 0);
  // (a ware's own row (its id, item, level), from the merchant's card or a turn's entry (which say `ware`, not `id`))
  const wareRow = (it) => G.waresOf(s.rows).find((x) => x.id === it.ware) || Object.assign({ id: it.ware }, it);
  // (stage 5b3b: a rare look: a young animal of its kind with its own colouring, for its acorns and its kind's gold;
  // where it goes said (the paddock if there's room, else the meadow); outside your 30 animals)
  // (stage F2, update 70: a look only with room in the paddock)
  const f2 = G.hasF2(s.rows);
  const ranchNow = d.ranch;
  const paddockFull = Boolean(f2 && ranchNow && ranchNow.animals.filter((a) => a.place === "paddock").length >= Number(ranchNow.room));
  const lookCard = (it, buyable) => {
    const x = wareRow(it);
    const kindName = (kinds.find((k) => k.kind === G.lookKind(x)) || { name: "animal" }).name.toLowerCase();
    const row = el("div", "farmRowItem farmMerchantItem farmMerchantWare farmMerchantLook");
    row.dataset.item = it.thing;
    row.append(kit.pic({ id: G.lookCell(x), kind: "animal", name: it.name }));
    const about = el("span", "farmItemAbout");
    about.append(el("b", "", it.name), document.createTextNode(" · a rare " + kindName + ": its own colouring, the same goods as any " + kindName + " · beyond your 30 animals · once" + (it.asked ? " · you asked for it" : "")));
    const price = G.wareWords(x, kinds);
    row.append(about, el("span", "farmItemPrice", price));
    if (buyable) {
      const g = G.lookGold(x, kinds) || 0;
      const b = kit.button("Buy", async () => {
        const ok = await ctx.askYesNo("Buy " + theOne(it) + " for " + price + "?", { words: "You'll have " + (acorns - it.acorns) + " acorns and " + G.full(gold - g) + " farm gold left. A young " + kindName + ", grown in 3 days: " + (f2 ? "in your paddock." : "in your paddock if there's room, else the meadow."), yes: "Buy it", no: "Not now" });
        if (!ok) return;
        await kit.run(() => ctx.merchantBuy(it.thing).catch(async (problem) => {
          await ctx.reload().catch(() => null);
          throw problem;
        }), (a) => {
          const got = a && a.animal;
          if (!got) return it.name + " bought: it's in your ranch.";
          return got.place === "meadow" ? got.name + " the " + it.name.toLowerCase() + " is yours: the paddock's full, so " + got.name + " lives in the meadow (swap in the Ranch view)." : got.name + " the " + it.name.toLowerCase() + " is yours, in the paddock: grown in 3 days.";
        });
      }, "farmMerchantBuy");
      b.disabled = acorns < it.acorns || gold < g || paddockFull;
      b.setAttribute("aria-label", "Buy " + theOne(it) + " for " + price + (paddockFull ? ": your paddock's full" : ""));
      row.append(b, el("span", "farmItemNote", paddockFull ? "Your paddock's full: let an animal go or buy more room." : "You have " + acorns + " acorns and " + G.full(gold) + " farm gold."));
    }
    return row;
  };
  const wareCard = (it, buyable) => {
    if (G.isLook(it)) return lookCard(it, buyable);
    const row = el("div", "farmRowItem farmMerchantItem farmMerchantWare");
    row.dataset.item = it.thing;
    row.append(kit.pic({ id: "ware." + it.ware, kind: "thing" }));
    const about = el("span", "farmItemAbout");
    about.append(el("b", "", it.name), document.createTextNode(" · for your island: put it down in Build as often as you like · once" + (it.asked ? " · you asked for it" : "")));
    row.append(about, el("span", "farmItemPrice", G.decoWords(it, kinds)));
    if (buyable) {
      const short = acorns < it.acorns || goodsOf(it) < it.goods;
      const b = kit.button("Buy", async () => {
        const ok = await ctx.askYesNo("Buy " + theOne(it) + " for " + G.decoWords(it, kinds) + "?", { words: "You'll have " + (acorns - it.acorns) + " acorns and " + (goodsOf(it) - it.goods) + " " + goodsName(it) + " left. It's yours in Build: Outdoors, then Garden.", yes: "Buy it", no: "Not now" });
        if (!ok) return;
        await kit.run(() => ctx.merchantBuy(it.thing).catch(async (problem) => {
          await ctx.reload().catch(() => null);
          throw problem;
        }), it.name + " bought: find it in Build, under Outdoors, then Garden, to put on your island."); // (the product owner couldn't find a well: where, in words)
      }, "farmMerchantBuy");
      b.disabled = short;
      b.setAttribute("aria-label", "Buy " + theOne(it) + " for " + G.decoWords(it, kinds));
      row.append(b, el("span", "farmItemNote", "You have " + acorns + " acorns and " + goodsOf(it) + " " + goodsName(it) + "."));
    }
    return row;
  };
  // (stage 6t: the travel berry seed: one each visit (a missed visit's waits), for farm gold; asked first)
  if (m.here && m.berry && G.hasFood(d)) {
    const bc = m.berry;
    const gold = Number(d.wallet.gold || 0);
    const row = el("div", "farmRowItem farmMerchantItem farmMerchantBerry");
    row.dataset.item = "berry";
    row.append(kit.pic(cropOf(G.TRIP_FOOD)));
    const about = el("span", "farmItemAbout");
    about.append(el("b", "", "Travel berry seed"), document.createTextNode(" · " + G.BERRY_SEED_WORDS.replace(/^A travel berry seed: /, "") + " It grows " + G.TRIP.harvest + " travel berries: a day trip takes " + G.foodOf(20) + "."));
    row.append(about, el("span", "farmItemPrice", G.full(Number(bc.price)) + " farm gold"));
    const b = kit.button("Buy 1", async () => {
      const ok = await ctx.askYesNo("Buy a travel berry seed for " + G.full(Number(bc.price)) + " farm gold?", { words: "Plant it on your field: it grows " + G.TRIP.harvest + " travel berries in about a day, for your pet's trips.", yes: "Buy it", no: "Not now" });
      if (!ok) return;
      await kit.run(() => ctx.merchantBerry().catch(async (problem) => {
        await ctx.reload().catch(() => null);
        throw problem;
      }), "Bought a travel berry seed: plant it on your field.");
    }, "farmMerchantBerryBuy");
    b.disabled = !bc.waiting || gold < Number(bc.price);
    b.setAttribute("aria-label", "Buy 1 travel berry seed for " + G.full(Number(bc.price)) + " farm gold");
    row.append(b, el("span", "farmItemNote", G.berryWaitingWords(Number(bc.waiting), Boolean(bc.had)) + (bc.waiting && gold < Number(bc.price) ? " You have " + G.full(gold) + " farm gold." : "")));
    list.append(row);
  }
  // (update 52: the decoration in fields of its own: `deco`, `deco_next`; 55: the ware too)
  if (m.here) for (const it of m.stock) list.append(card(it, true));
  if (m.here && m.deco) list.append(decoCard(m.deco, true));
  if (m.here && known(m.ware)) list.append(wareCard(m.ware, true));
  box.append(list);
  if ((m.next && m.next.length) || m.deco_next || known(m.ware_next)) {
    box.append(el("h4", "", m.here ? "Its next visit brings" : "Next time it brings"));
    const nl = el("div", "farmList");
    for (const it of m.next || []) nl.append(card(it, false));
    if (m.deco_next) nl.append(decoCard(m.deco_next, false));
    if (known(m.ware_next)) nl.append(wareCard(m.ware_next, false));
    box.append(nl);
  }
  // (stage 5b3a: every ware left in its turn, a locked one with its level; ask for one to come next, once a visit)
  const turn = (m.wares_turn || []).filter(known);
  if (turn.length) {
    box.append(el("h4", "", turn.some(G.isLook) ? "Things for your island and rare animals it brings in turn" : "Things for your island it brings in turn"));
    const tl = el("div", "farmList farmWareTurn");
    const level = Number(d.farm.level);
    for (const x of turn) {
      const row = el("div", "farmRowItem farmWareTurnItem");
      row.dataset.item = "turn:" + x.ware;
      const xr = wareRow(x);
      row.append(G.isLook(x) ? kit.pic({ id: G.lookCell(xr), kind: "animal", name: x.name }) : kit.pic({ id: "ware." + x.ware, kind: "thing" }));
      row.append(el("span", "farmItemAbout", x.name + (G.isLook(x) && G.lookKind(xr) ? " (a rare " + ((kinds.find((k) => k.kind === G.lookKind(xr)) || { name: "animal" }).name.toLowerCase()) + ")" : "") + " · " + G.wareWhere(xr, m, level, Number(m.wares_left || turn.length)).replace(/\.$/, "")));
      const here = m.here && m.ware && m.ware.ware === x.ware;
      const next = m.ware_next && m.ware_next.ware === x.ware;
      if (!here && !next && x.level <= level) {
        const ask = kit.button("Ask for it next", () => kit.run(() => ctx.merchantAsk(x.ware), "Asked: its next visit brings the " + x.name.toLowerCase() + "."), "farmWareAsk");
        ask.disabled = Boolean(m.ware_asked_now);
        ask.setAttribute("aria-label", "Ask for the " + x.name.toLowerCase() + " next");
        row.append(ask);
      }
      tl.append(row);
    }
    box.append(tl);
    if (m.ware_asked_now) box.append(el("p", "farmAbout", "You've asked for one this visit: its next visit brings it."));
  }
  // (the decorations' turn, in words; all had: said)
  if (m.decos_left !== undefined) {
    const shown = Boolean(m.deco || m.deco_next);
    box.append(el("p", "farmAbout farmDecoTurn", m.decos_left === 0 ? "You have every decoration for your paddock." : shown ? "It brings a decoration for your paddock each visit. " + G.decoRoundWords(m.decos_left) : "More decorations for your paddock come as your level rises."));
  }
}

// ----- The Ranch view -----
let calling = false; // (a call in flight: the view's buttons wait)
let naming = null; // (the animal whose names are shown, and which four: { id, page })
let swapping = null; // (stage 5a2: the meadow animal whose "who goes to the meadow" list is shown)
let drawn = ""; // (what the view showed last: drawn again only when it changes (the window's timer redraws every 15 s; focus and a screen reader's place stay))
export function forgetRanch() {
  naming = null;
  swapping = null;
  drawn = "";
}
// (a call to the server, one at a time: what happened said; a refusal said in its own words; drawn again; focus back
// on the button pressed (by its key), else its card's first, else the view's first)
async function run(ctx, say, redraw, key, call, words) {
  if (calling) return null;
  calling = true;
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
  drawn = "";
  redraw();
  focusKey(key);
  return answer;
}
function focusKey(key) {
  const view = document.querySelector("#worldFarm .farmRanch");
  if (!view || !key) return;
  const card = key.split(":")[1];
  const again = /** @type {HTMLButtonElement} */ (view.querySelector('[data-rkey="' + key + '"]'));
  const near = /** @type {HTMLButtonElement} */ (view.querySelector('[data-rcard="' + card + '"] button:not(:disabled)'));
  const back = (again && !again.disabled ? again : null) || near || /** @type {HTMLElement} */ (view.querySelector("button:not(:disabled)")) || /** @type {HTMLElement} */ (document.querySelector('#worldFarm .farmBedTab[data-view="ranch"]'));
  if (back) back.focus();
}
function button(words, key, cls, action) {
  const b = el("button", cls || "", words);
  b.type = "button";
  if (key) b.dataset.rkey = key;
  b.addEventListener("click", () => {
    if (!calling) action();
  });
  return b;
}
// (over: a rare look's cell, painted over the kind's (a sheet without it keeps the kind's))
const picture = (ctx, name, cls, over) => {
  const p = el("span", "farmPic " + (cls || ""));
  p.dataset.stage = "ripe";
  p.dataset.kind = "animal";
  p.setAttribute("aria-hidden", "true");
  if (ctx.paint) ctx.paint(p, name, "ripe");
  if (ctx.paint && over) ctx.paint(p, over, "ripe");
  return p;
};
function collectedWords(ctx, a) {
  const got = (a && a.collected) || [];
  if (!got.length) return "Nothing ready yet.";
  const firsts = [...new Set(got.filter((x) => x.first).map((x) => ctx.G.goodWord(goodOf(ctx, x.good), 1)))];
  // (stage 5b1: giants named in one line, with their acorns and the odds)
  const giants = got.filter((x) => x.giants > 0);
  const acorns = giants.reduce((t, x) => t + Number(x.acorns || 0), 0);
  const giantLine = giants.length ? " " + giants.map((x) => (x.giants === 1 ? "A giant " + ctx.G.goodWord(goodOf(ctx, x.good), 1) : x.giants + " giant " + ctx.G.goodWord(goodOf(ctx, x.good), 2)) + " from " + x.name).join(", ") + "! +" + acorns + (acorns === 1 ? " acorn" : " acorns") + "." + (giants.some((x) => x.giant_first) ? " Your first giant: kept on the Crop book's shelf." : "") + " (" + ctx.G.giantGoodWords(ctx.G.hasBrushes(ranchOf(ctx.state().data))) + ")" : "";
  return "Collected: " + got.map((x) => ctx.G.goodsWords(goodOf(ctx, x.good), Number(x.n)) + " from " + x.name).join(", ") + ". They're in your warehouse." + (firsts.length ? " Your first " + firsts.join(" and your first ") + ": kept on the Crop book's shelf." : "") + giantLine;
}
// (stage 5b1: giants in a collect: one calm card naming them all, the odds on it (as a lucky harvest's); for the eye only,
// the said line says it)
function giantCard(ctx, a) {
  const giants = ((a && a.collected) || []).filter((x) => x.giants > 0);
  if (!giants.length || !ctx.toast) return;
  const G = ctx.G;
  const acorns = giants.reduce((t, x) => t + Number(x.acorns || 0), 0);
  const words = giants.map((x) => (x.giants === 1 ? "A giant " + G.goodWord(goodOf(ctx, x.good), 1) : x.giants + " giant " + G.goodWord(goodOf(ctx, x.good), 2))).join(", ") + "! +" + acorns + (acorns === 1 ? " acorn" : " acorns");
  ctx.toast(giants[0].good, "sparkles", words, G.giantGoodWords(G.hasBrushes(ranchOf(ctx.state().data))));
}
// seeing: a friend's farm ({ id, name, data }), or null: yours
export function ranchView(box, ctx, say, redraw, seeing) {
  const G = ctx.G;
  const data = seeing ? seeing.data : ctx.state().data;
  const now = settled(ctx, data);
  if (!now) {
    if (drawn !== "none") (box.textContent = ""), box.append(el("p", "farmEmpty", seeing ? seeing.name + " has no ranch yet." : "No paddock yet: it's in the Shop's Ranch tab.")), (drawn = "none");
    return;
  }
  const st = now.st;
  const lasts = G.troughLasts(st, now.kinds, now.now);
  const hay = G.troughEmpty(st, now.kinds, now.now) ? "none" : lasts !== Infinity && lasts < 86400 ? "half" : "full";
  const trough = G.troughWords(st, now.kinds, now.now) + ".";
  const paddock = st.animals.filter((a) => a.place === "paddock").sort((a, b) => Number(b.favourite) - Number(a.favourite) || a.id - b.id);
  const meadow = st.animals.filter((a) => a.place === "meadow");
  const waiting = paddock.concat(meadow).reduce((t, a) => t + a.goods, 0);
  const grass = seeing ? 0 : Number(data.items["veg.grass"] || 0) + Number(data.items["veg.long_grass"] || 0); // (stage 5b1: both grasses)
  const status = (a) => {
    const k = kindOf(ctx, a.kind);
    if (a.grown_at > now.now) return "Grown " + G.grownIn(a.grown_at - now.now); // (words that change at most hourly)
    return a.goods ? ctx.G.goodsWords(k, a.goods) + " ready" : "Grown: " + (a.place === "meadow" ? "grazing in the meadow" : "nothing ready yet");
  };
  // (drawn again only when what it shows changes; stage 5c3: each cloud's state too)
  // (the farm rework, stage 2c2: your paddock can be twice as big beside your field (World's answer; none on the Dashboard))
  const bigger = !seeing && ctx.paddockBigger ? ctx.paddockBigger() : null;
  const sig = JSON.stringify([seeing && seeing.id, bigger, Boolean(data.ranch && data.ranch.big), hay, trough, waiting, grass, st.trough_out, now.room, naming, swapping, data.merchant && data.merchant.here, data.giant_since, now.decos.map((d) => d.id), st.animals.map((a) => [a.id, a.name, a.favourite, a.place, status(a), a.look || null, a.coat || null, ((data.ranch && data.ranch.coats) || []).join(), Boolean(a.brushed || a.brushed_by), a.brushed_by || null, a.boosted || 0, G.cloudState(a, kindOf(ctx, a.kind), now.now), Boolean(a.clouded)]), seeing && seeing.data.ranch_me, seeing ? Number(ctx.state().data.items["veg.grass"] || 0) + Number(ctx.state().data.items["veg.long_grass"] || 0) : null]);
  if (sig === drawn && box.childElementCount) return;
  drawn = sig;
  // (drawn again (the window's timer, an answer): focus kept on the same button, else its card's first, never lost to the
  // page; quietly: no scrolling)
  const was = /** @type {HTMLElement} */ (document.activeElement);
  const inCard = was && box.contains(was) ? /** @type {HTMLElement} */ (was.closest("[data-rcard]")) : null;
  const had = was && box.contains(was) ? { key: was.dataset.rkey || null, card: inCard ? inCard.dataset.rcard : null } : null;
  box.textContent = "";
  // (the paddock's picture, its hay by the trough's grass: full (a day or more), half, none)
  // (stage 2c2: the big paddock's picture when that farm's paddock is the big one (update 90's `big`))
  const look = (data.ranch && data.ranch.big && ctx.field().paddock_big) || ctx.field().paddock;
  if (look) {
    // (stage 5a2: the room bought laid over it, from the same camera)
    const wrap = el("div", "farmPaddockView");
    wrap.setAttribute("aria-hidden", "true");
    const img = /** @type {HTMLImageElement} */ (el("img", "farmPaddockPic"));
    img.alt = "";
    img.draggable = false;
    img.src = look[hay];
    img.dataset.hay = hay;
    wrap.append(img);
    const step = G.roomStep(now.room);
    if (step && look.rooms && look.rooms[step]) {
      const over = /** @type {HTMLImageElement} */ (el("img", "farmPaddockRoom"));
      over.alt = "";
      over.draggable = false;
      over.src = look.rooms[step];
      over.dataset.room = String(step);
      wrap.append(over);
    }
    // (stage 5b2: each decoration had laid over the room's, from the same camera, back to front)
    for (const id of look.deco_order || []) {
      if (!now.decos.some((d) => d.id === id) || !look.decos || !look.decos[id]) continue;
      const over = /** @type {HTMLImageElement} */ (el("img", "farmPaddockRoom farmPaddockDeco"));
      over.alt = "";
      over.draggable = false;
      over.src = look.decos[id];
      over.dataset.deco = id;
      wrap.append(over);
    }
    box.append(wrap);
  }
  // (stage 2c2: making it the big one: asked before it's moved (the product owner); after "Keep it here", asked for again)
  if (bigger === "offer") {
    const ask = el("div", "farmPaddockBigger");
    // (the final review: the question and its two answers one group, named by the question)
    const q = el("p", "farmAbout", "Your paddock can be twice as big beside your field: move it there? Your animals, room and decorations go with it.");
    q.id = "farmPaddockBiggerQ";
    ask.setAttribute("role", "group");
    ask.setAttribute("aria-labelledby", q.id);
    ask.append(q);
    const move = button("Move it", "bigger:move", "farmPaddockMove", async () => {
      // (the final review: said while it works (it can take a moment), pressed once)
      if (move.disabled) return;
      move.disabled = true;
      say("Moving your paddock…");
      const ok = await ctx.paddockMove();
      const now = ctx.paddockBigger();
      say(ok || now === "big" ? "Your paddock is twice as big now, beside your field." : now === "offer" ? "It couldn't move just now: try again in a moment." : "There's no room beside your field for a bigger one now.");
      redraw();
    });
    const keep = button("Keep it here", "bigger:keep", "farmPaddockKeep", () => {
      ctx.paddockKeep();
      say("Your paddock stays where it is. You can make it bigger here any time.");
      redraw();
    });
    ask.append(move, keep);
    box.append(ask);
  } else if (bigger === "kept") {
    box.append(button("Make it twice as big", "bigger:ask", "farmPaddockAsk", async () => {
      say("Looking for room beside your field…");
      await ctx.paddockAsk();
      const now = ctx.paddockBigger();
      say(now === "big" ? "Your paddock is twice as big now." : now === "offer" ? "" : "No room beside your field for a bigger one yet.");
      redraw();
    }));
  }
  // (stage 5b2: the decorations had, in words (never empty slots))
  if (now.decos.length) box.append(el("p", "farmAbout farmDecoList", "Decorations: " + listWords(now.decos.map((d) => d.one)) + "."));
  // (the trough: its words; Feed; when it last ran out, and what was laid while it lasted (never "hungry"))
  const t = el("div", "farmTrough");
  t.dataset.rcard = "trough";
  // (yours: "Grass for about a day."; a friend's: "Alex's trough: grass for about a day.", "Alex's trough is empty.")
  const empty = G.troughEmpty(st, now.kinds, now.now);
  t.append(el("p", "farmTroughWords", !seeing ? trough : empty ? seeing.name + "'s trough is empty." : seeing.name + "'s trough: " + trough.replace(/^\w/, (x) => x.toLowerCase())));
  if (!seeing && st.trough_out !== null) {
    const day = new Date(st.trough_out * 1000).toLocaleDateString("en-AU", { weekday: "long" });
    t.append(el("p", "farmTroughOut", "The trough ran out on " + day + (waiting ? ": " + waiting + " ready from while the grass lasted." : ".")));
  }
  // (stage 5c1: a real friend's trough: your own grass, 5 or all (all asked first, with your own trough's time); your
  // thanks said: XP and a thank-you egg every 10)
  if (seeing && G.hasBrushes(ranchOf(seeing.data)) && seeing.data.real) {
    const mine = ctx.state().data;
    const myGrass = Number(mine.items["veg.grass"] || 0) + Number(mine.items["veg.long_grass"] || 0);
    const fed = (a) => {
      if (!a) return "";
      Object.assign(seeing.data, a);
      return "You put " + a.fed + " grass in " + seeing.name + "'s trough (+" + a.xp + " XP). " + (a.eggs ? (a.eggs === 1 ? "A thank-you egg for you!" : a.eggs + " thank-you eggs for you!") : G.feedShareWords(a.grass_n) + ".");
    };
    if (!myGrass) t.append(el("p", "farmAbout farmFeedNone", "You have no grass to give: grow grass on your field."));
    if (myGrass > 5) {
      const five = button("Feed 5", "feed5:trough", "farmFeedFriend", () => run(ctx, say, redraw, "feed5:trough", () => ctx.feedFriend(seeing.id, 5), fed));
      five.setAttribute("aria-label", "Put 5 of your " + myGrass + " grass in " + seeing.name + "'s trough");
      t.append(five);
    }
    if (myGrass) {
      const all = button("Feed all (" + myGrass + ")", "feedall:trough", "farmFeedFriend", async () => {
        const own = settled(ctx, mine);
        const ownWords = !own ? "You have no paddock of your own." : G.troughEmpty(own.st, own.kinds, own.now) ? "Your own trough is empty." : "Your own trough: " + G.troughWords(own.st, own.kinds, own.now).replace(/^\w/, (x) => x.toLowerCase()) + ".";
        const ok = await ctx.askYesNo("Put all " + myGrass + " of your grass in " + seeing.name + "'s trough?", { words: ownWords, yes: "Put it in", no: "Not now" });
        if (ok) run(ctx, say, redraw, "feedall:trough", () => ctx.feedFriend(seeing.id, null), fed);
      });
      all.setAttribute("aria-label", "Put all " + myGrass + " of your grass in " + seeing.name + "'s trough");
      t.append(all);
    }
  }
  if (!seeing) {
    const feed = button(grass ? "Feed " + grass + " grass" : "No grass yet", "feed:trough", "farmFeed", () => run(ctx, say, redraw, "feed:trough", () => ctx.trough("grass", null), (a) => (a ? a.fed + " grass in the trough." : "")));
    feed.disabled = !grass;
    feed.setAttribute("aria-label", grass ? "Put all " + grass + " grass from your warehouse in the trough" : "No grass in your warehouse: grow grass on your field");
    t.append(feed);
    // (or some: 5 at a time, the rest kept for later)
    if (grass > 5) {
      const some = button("Feed 5", "feed5:trough", "farmFeedSome", () => run(ctx, say, redraw, "feed5:trough", () => ctx.trough("grass", 5), (a) => (a ? a.fed + " grass in the trough; " + (grass - 5) + " kept in your warehouse." : "")));
      some.setAttribute("aria-label", "Put 5 of your " + grass + " grass in the trough");
      t.append(some);
    }
    if (ctx.openPanel) t.append(button("A bale in the Shop", "bale:trough", "farmToBale", () => ctx.openPanel("shop:ranch")));
  }
  box.append(t);
  if (waiting && !seeing) box.append(button("Collect all (" + waiting + ")", "all:all", "primary farmCollectAll", () => run(ctx, say, redraw, "all:all", () => ctx.collect(null), (a) => collectedWords(ctx, a)).then((a) => giantCard(ctx, a))));
  // (stage 5b1: the merchant's here (a line for phones, where the Shop's tab row scrolls); each kind's sure giant, plainly)
  if (!seeing && data.merchant && data.merchant.here) box.append(el("p", "farmAbout farmMerchantHere", "The travelling merchant is here: in the Shop's Merchant tab."));
  if (!seeing && G.hasGiantGoods(ctx.state().rows) && data.giant_since) {
    const kinds = [...new Set(paddock.map((a) => a.kind))].map((kind) => kindOf(ctx, kind));
    if (kinds.length) box.append(el("p", "farmAbout farmGiantCounts", kinds.map((k) => G.animalsWord(k).replace(/^\w/, (x) => x.toUpperCase()) + ": a giant " + G.goodWord(k, 1) + " for sure within " + G.giantGoodSureIn(data.giant_since[k.kind]) + " more").join(". ") + "."));
  }
  // (a card for each animal in the paddock: the favourite first)
  box.append(el("h4", "", "In the paddock: " + paddock.length + " of " + now.room));
  if (!paddock.length) box.append(el("p", "farmEmpty", seeing ? "No animals yet." : "No animals yet: chickens are in the Shop's Ranch tab."));
  const list = el("div", "farmAnimals");
  for (const a of paddock) list.append(card(ctx, say, redraw, a, status(a), seeing));
  box.append(list);
  // (the meadow: animals beyond the paddock's room live there happily (they don't eat the trough's grass); swap any time)
  if (meadow.length) {
    box.append(el("h4", "", "In the meadow: " + meadow.length));
    box.append(el("p", "farmAbout", "Animals in the meadow graze and play; only the paddock's animals eat from the trough and lay. Swap any time."));
    const ml = el("div", "farmAnimals");
    for (const a of meadow) {
      const c = card(ctx, say, redraw, a, status(a), seeing);
      if (!seeing) {
        const row = el("div", "farmAnimalButtons farmSwaps");
        if (paddock.length < now.room) row.append(button("Into the paddock", "in:" + a.id, "farmSwap", () => run(ctx, say, redraw, "in:" + a.id, () => ctx.swapAnimal(a.id, null), a.name + " is in the paddock now.")));
        else {
          // (stage 5a2's task review, m6: one Swap in a card; who goes to the meadow chosen in its own list, as names are)
          const sw = button("Swap in", "swapin:" + a.id, "farmSwapIn", () => {
            swapping = swapping === a.id ? null : a.id;
            drawn = "";
            redraw();
            focusKey(swapping ? "out0:" + a.id : "swapin:" + a.id);
          });
          sw.setAttribute("aria-expanded", String(swapping === a.id));
          row.append(sw);
        }
        c.append(row);
        if (swapping === a.id && paddock.length >= now.room) {
          const pick = el("div", "farmNames farmSwapPick");
          pick.setAttribute("role", "group");
          pick.setAttribute("aria-label", "Who goes to the meadow for " + a.name);
          pick.append(el("span", "farmAbout", "Who goes to the meadow?"));
          paddock.forEach((out, i) =>
            pick.append(
              button(out.name + " (" + G.animalKindName(out, ctx.state().rows).toLowerCase() + ")", "out" + i + ":" + a.id, "farmSwap", () => {
                swapping = null;
                run(ctx, say, redraw, "swapin:" + a.id, () => ctx.swapAnimal(a.id, out.id), a.name + " is in the paddock; " + out.name + " went to the meadow.");
              }),
            ),
          );
          c.append(pick);
        }
      }
      ml.append(c);
    }
    box.append(ml);
  }
  if (had) {
    const again = /** @type {HTMLButtonElement} */ ((had.key && box.querySelector('[data-rkey="' + had.key + '"]')) || (had.card && box.querySelector('[data-rcard="' + had.card + '"] button:not(:disabled)')) || box.querySelector("button:not(:disabled)"));
    if (again && !again.disabled) again.focus({ preventScroll: true });
  }
}
function card(ctx, say, redraw, a, status, seeing) {
  const G = ctx.G;
  const k = kindOf(ctx, a.kind);
  // (stage 5b3b: a rare look: its own picture and name ("Speckled hen"), a friend's too)
  const look = G.lookOf(ctx.state().rows, a);
  const what = look ? look.name : k.name;
  const c = el("div", "farmAnimalCard" + (a.favourite ? " favourite" : "") + (look ? " rare" : ""));
  c.dataset.rcard = String(a.id);
  c.setAttribute("role", "group");
  c.setAttribute("aria-label", a.name + " the " + what.toLowerCase() + (look ? " (rare)" : "") + (a.favourite ? ", the favourite" : "") + ": " + status);
  const head = el("div", "farmAnimalHead");
  head.append(picture(ctx, "animal." + a.kind, a.grown_at > Math.floor(ctx.now() / 1000) ? "young" : "", look || a.coat ? G.animalCell(a) : null)); // (stage 7c2a: or its coat)
  const words = el("span", "farmAnimalWords");
  const name = el("b", "farmAnimalName", a.name);
  if (a.favourite) {
    const star = el("span", "farmStar");
    star.append(ctx.icon("star"));
    star.title = "The favourite: it comes to the fence";
    name.append(star);
  }
  const coat = a.coat ? ((ctx.state().rows.coats || []).find((x) => x.id === a.coat) || { name: "coat" }) : null; // (stage 7c2a)
  words.append(name, el("span", "farmAnimalKind", (look ? what + " · rare" : what) + (coat ? " · " + coat.name : "")), el("span", "farmAnimalStatus", status));
  // (stage 5c1: a friend's brush waiting (who: to you only), the goods made after one, ready)
  const brushed = a.brushed || a.brushed_by;
  if (!seeing && brushed) words.append(el("span", "farmAnimalBrushed", G.brushedWords(a.brushed_by || "a friend", k)));
  if (!seeing && a.boosted) words.append(el("span", "farmAnimalBrushed", G.boostedWords(a.boosted, k)));
  // (stage 5c3: a cloud of mosquitoes on it: its words (who, to the owner only; "a friend's" to a visitor; its sender's own))
  const mosq = G.hasMosquitoes(ctx.state().rows) && a.half !== undefined; // (the server's update 61: its kinds' XP, and this farm's animals carrying their clouds)
  const cloud = mosq ? G.cloudState(a, k, Math.floor(ctx.now() / 1000)) : null;
  const cloudOn = cloud === "time" || cloud === "held";
  if (cloudOn) {
    // (its picture: the 3D bubble's, for the eye only (the words say it))
    const line = el("span", "farmAnimalCloud");
    const pic = el("span", "farmCloudPic");
    pic.setAttribute("aria-hidden", "true");
    if (ctx.paintBubble) ctx.paintBubble(pic, "mosquitoes");
    line.append(pic, el("span", "", G.cloudWords(a, k, ctx.now())));
    words.append(line);
  }
  head.append(words);
  c.append(head);
  const row = el("div", "farmAnimalButtons");
  if (!seeing && a.goods) row.append(button("Collect", "collect:" + a.id, "primary farmCollect", () => run(ctx, say, redraw, "collect:" + a.id, () => ctx.collect([a.id]), (ans) => collectedWords(ctx, ans)).then((ans) => giantCard(ctx, ans))));
  row.append(button("Pet", "pet:" + a.id, "farmPet", () => say(a.name + " is happy to see you.")));
  // (stage 5c3: waving mosquitoes off: yours (your reward, in time or late) or, as help, a friend's (a tenth; never your
  // own mosquitoes))
  if (cloudOn && !a.mosquito_mine) {
    row.append(button("Wave them off", "wave:" + a.id, "farmWave", () =>
      run(ctx, say, redraw, "wave:" + a.id, () => ctx.wave(seeing ? seeing.id : null, a.id), (ans) => {
        if (!ans) return "";
        if (seeing) Object.assign(seeing.data, ans);
        const r = ans.reward || { xp: 0, gold: 0 };
        return "You waved the mosquitoes off " + a.name + (seeing ? " for " + seeing.name : "") + ": +" + r.xp + " XP and " + G.full(r.gold) + " farm gold.";
      }),
    ));
  }
  // (stage 5c3: a real friend's grown animal in their paddock: Put mosquitoes, from your bag; one between their collects)
  if (mosq && seeing && seeing.data.real && a.place === "paddock" && a.grown_at <= Math.floor(ctx.now() / 1000)) {
    const have = Number(ctx.state().data.items[G.TRICK_ITEMS.mosquitoes] || 0);
    const b = button("Put mosquitoes (" + have + ")", "mosq:" + a.id, "farmMosquito", () => {
      if (!have) return say("You have no mosquitoes: they're in the Shop's Tricks part.");
      return run(ctx, say, redraw, "mosq:" + a.id, () => ctx.mosquito(seeing.id, a.id), (ans) => {
        if (!ans) return "";
        Object.assign(seeing.data, ans);
        const r = ans.reward || { xp: 0, gold: 0 };
        return "+" + r.xp + " XP and " + G.full(r.gold) + " farm gold. " + seeing.name + " has till " + G.clockWords(Date.parse(r.until), ctx.now()) + " to wave them off before " + a.name + " slows down.";
      });
    });
    b.disabled = cloudOn || Boolean(a.clouded);
    b.setAttribute("aria-label", "Put mosquitoes on " + a.name + " (you have " + have + ")" + (cloudOn ? ": it has mosquitoes already" : a.clouded ? ": it's had mosquitoes since it was last collected" : ""));
    row.append(b);
    if (!cloudOn && a.clouded) row.append(el("span", "farmItemNote", a.name + "'s had mosquitoes since it was last collected."));
  }
  // (stage 5c1: a real friend's grown animal in their paddock: Brush, once a day from you, one waiting at a time; said
  // why when it can't be)
  if (seeing && G.hasBrushes(ranchOf(seeing.data)) && seeing.data.real && a.place === "paddock" && a.grown_at <= Math.floor(ctx.now() / 1000)) {
    const today = ((seeing.data.ranch_me && seeing.data.ranch_me.brushed) || []).includes(a.id);
    const b = button("Brush", "brush:" + a.id, "farmBrush", () =>
      run(ctx, say, redraw, "brush:" + a.id, () => ctx.brush(seeing.id, a.id), (ans) => {
        if (!ans) return "";
        Object.assign(seeing.data, ans);
        const sh = ans.share || {};
        return "You brushed " + a.name + ": the next " + G.goodWord(k, 1) + " it makes has a 1 in " + Math.round(1 / G.BRUSH.chance) + " chance of coming out giant (+" + ans.xp + " XP). " + (sh.given ? (/^[aeiou]/.test(G.goodWord(k, 1)) ? "An " : "A ") + G.goodWord(k, 1) + " of your own!" : G.brushShareWords(sh.n, k) + ".");
      }),
    );
    b.disabled = today || Boolean(brushed);
    b.setAttribute("aria-label", "Brush " + a.name + (today ? ": you brushed it today" : brushed ? ": brushed already" : ""));
    row.append(b);
    if (today) row.append(el("span", "farmItemNote", "You brushed " + a.name + " today."));
    else if (brushed) row.append(el("span", "farmItemNote", "Brushed already: its next " + G.goodWord(k, 1) + " has the better chance."));
  }
  if (!seeing) {
    const nm = button("Name", "name:" + a.id, "farmNameIt", () => {
      naming = naming && naming.id === a.id ? null : { id: a.id, page: 0 };
      drawn = "";
      redraw();
      focusKey(naming ? "nm0:" + a.id : "name:" + a.id);
    });
    nm.setAttribute("aria-expanded", String(Boolean(naming && naming.id === a.id)));
    row.append(nm);
    if (!a.favourite) row.append(button("Favourite", "fav:" + a.id, "farmFavourite", () => run(ctx, say, redraw, "fav:" + a.id, () => ctx.nameAnimal(a.id, null, true), a.name + " is your favourite now: it comes to the fence when you're by.")));
    // (stage 7c2a: a coat from an event's premium side, for its kind: on, or off again (never a new animal))
    if (ctx.animalCoat)
      for (const ct of G.coatsFor(ctx.state().rows, ctx.state().data, a.kind)) {
        const on = a.coat === ct.id;
        row.append(button(on ? "Take off the coat" : "Put on the " + ctx.G.coatName(ct), "coat:" + a.id, "farmCoat", () => run(ctx, say, redraw, "coat:" + a.id, () => ctx.animalCoat(a.id, on ? null : ct.id), on ? a.name + "'s " + ctx.G.coatName(ct) + " is off." : a.name + " is wearing the " + ctx.G.coatName(ct) + " now: " + ct.words + ".")));
      }
    // (stage F2, update 70: let it go, asked first: its goods collected first; it leaves the ranch (never sold))
    if (ctx.letGo && G.hasF2(ctx.state().rows))
      row.append(
        button("Let go", "go:" + a.id, "farmLetGo", async () => {
          const what = lower(kindOf(ctx, a.kind));
          const words = "Its goods are collected first. " + a.name + " leaves your ranch for good: it isn't sold" + (a.place === "paddock" ? ", and its place in the paddock is free for another." : ".") + (a.look ? " A rare look let go is gone too (the merchant may bring it again)." : "");
          if (!(await ctx.askYesNo("Let " + a.name + " the " + what + " go?", { words, yes: "Let it go", no: "Keep it" }))) return;
          run(ctx, say, redraw, "go:" + a.id, () => ctx.letGo(a.id), (ans) => a.name + " the " + what + " has gone to a new home." + ((ans && ans.collected || []).some((x) => Number(x.n) > 0) ? " Its goods are in your warehouse." : ""));
        }),
      );
  }
  c.append(row);
  // (names chosen from the list, never typed (friends see them): four at a time; More names for others)
  if (!seeing && naming && naming.id === a.id) {
    const names = G.namesOf(ctx.state().rows).filter((n) => n !== a.name);
    const page = names.slice(naming.page * 4, naming.page * 4 + 4);
    const box = el("div", "farmNames");
    box.setAttribute("role", "group");
    box.setAttribute("aria-label", "A new name for " + a.name);
    page.forEach((n, i) =>
      box.append(
        button(n, "nm" + i + ":" + a.id, "farmNameChoice", () => {
          naming = null;
          run(ctx, say, redraw, "name:" + a.id, () => ctx.nameAnimal(a.id, n, null), a.name + " is called " + n + " now.");
        }),
      ),
    );
    box.append(
      button("More names", "more:" + a.id, "farmNameMore", () => {
        naming = { id: a.id, page: (naming.page + 1) * 4 >= names.length ? 0 : naming.page + 1 };
        drawn = "";
        redraw();
        focusKey("nm0:" + a.id);
      }),
    );
    c.append(box);
  }
  return c;
}

// ----- After a grass harvest (your own farm, with the paddock): a small card, like a level up's: Put it in the trough -----
export function troughCard(dialog, ctx, say, redraw) {
  const have = Number(ctx.state().data.items["veg.grass"] || 0) + Number(ctx.state().data.items["veg.long_grass"] || 0); // (stage 5b1: both grasses)
  if (!dialog || !have || !ranchOf(ctx.state().data)) return;
  let c = dialog.querySelector(".farmTroughCard");
  if (!c) {
    c = el("div", "farmTroughCard");
    c.setAttribute("role", "group");
    c.setAttribute("aria-label", "Grass for the trough");
    const main = dialog.querySelector(".farmMain"); // (the rework: at the top of the place's content)
    if (main) main.prepend(c);
    else dialog.querySelector(".farmTop").after(c);
  }
  c.textContent = "";
  c.append(ctx.icon("leaf"), el("span", "", " " + have + " grass in your warehouse."));
  const put = el("button", "primary farmTroughPut", "Put it in the trough");
  put.type = "button";
  const back = () => {
    const to = dialog.querySelector('.farmPlot[tabindex="0"]') || dialog.querySelector(".farmBedTab");
    if (to) /** @type {HTMLElement} */ (to).focus();
  };
  put.addEventListener("click", async () => {
    if (calling) return;
    calling = true;
    put.disabled = true;
    let done = false;
    try {
      const a = await ctx.trough("grass", null);
      say(a.fed + " grass in the trough.");
      done = true;
    } catch (problem) {
      say(ctx.words(problem));
      put.disabled = false;
    } finally {
      calling = false;
    }
    if (!done) return;
    c.remove();
    drawn = "";
    redraw();
    back();
  });
  const no = el("button", "farmTroughLater", "Not now");
  no.type = "button";
  no.addEventListener("click", () => {
    c.remove();
    back();
  });
  c.append(put, no);
}

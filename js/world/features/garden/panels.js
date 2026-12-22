// Sunrise World: the farm screen's panels (docs/design/GARDEN_FARM_PRD.md R1, R4, R8, R9, R16, R20, R20a): the
// warehouse (your seed bag, produce and fertiliser; selling), the Shop (seeds open at your level; the next plot), Sunrise
// coins (changing farm gold into them, within the room), Tasks (the main task, the daily tasks waiting a week, the day's
// gift), Friends (stage 3a, R21, R25: your friends' farms to visit, your farm's log and a Thank you). Drawn inside the
// farm window (farm.js) from the same context (never World's `game`); every change is the server's (updates 38, 39), and
// what happened is said in the farm's live region.
//   drawPanel(name, box, ctx, say, redraw): fills box with the panel `name`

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
  const row = /** @type {HTMLElement} */ (b.closest("[data-item],[data-seed],[data-day],[data-task],[data-friend],[data-log]"));
  const r = row ? row.dataset.item || row.dataset.seed || row.dataset.day || row.dataset.task || row.dataset.friend || row.dataset.log : "";
  return b.className + "|" + (b.dataset.n || "") + "|" + r;
}
const cropOf = (ctx, id) => ctx.state().rows.crops.find((c) => c.id === id) || { id, name: id, kind: "veg" };
let paintWith = null; // (the context's paint: the crop's picture from the sprite sheet)
const pic = (crop) => {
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
  const box = from && from.closest(".farmPanel");
  if (box) box.querySelectorAll("button").forEach((b) => (/** @type {HTMLButtonElement} */ (b).disabled = true));
  try {
    const answer = await call();
    say(typeof words === "function" ? words(answer) : words);
    if (answer && answer.levels && answer.levels.length && ctx.levelUp) ctx.levelUp(answer.levels);
  } catch (problem) {
    say(ctx.words(problem));
  } finally {
    calling = false;
  }
  redraw();
  const now = document.querySelector("#worldFarm .farmPanel");
  if (!now || !key) return;
  const all = /** @type {HTMLButtonElement[]} */ ([...now.querySelectorAll("button")]);
  const back = all.find((b) => keyOf(b) === key && !b.disabled) || all.find((b) => !b.disabled) || document.querySelector('#worldFarm .farmNav [aria-pressed="true"]');
  if (back) /** @type {HTMLElement} */ (back).focus();
}

// ----- The warehouse: produce (sell), the seed bag, fertiliser -----
function warehouse(box, ctx, say, redraw) {
  const G = ctx.G;
  const d = ctx.state().data;
  const items = Object.entries(d.items).filter(([, n]) => n > 0);
  const produce = items.filter(([k]) => !k.startsWith("seed.") && k !== "fertiliser");
  const seeds = items.filter(([k]) => k.startsWith("seed."));
  box.append(el("h4", "", "Produce"));
  if (!produce.length) box.append(el("p", "farmEmpty", "Nothing to sell yet: harvest your crops."));
  const list = el("div", "farmList");
  for (const [id, n] of produce) {
    const c = cropOf(ctx, id);
    const row = el("div", "farmRowItem");
    row.dataset.item = id;
    row.append(pic(c), el("span", "farmItemName", c.name + " × " + n), el("span", "farmItemPrice", G.full(c.sell) + " each"));
    row.append(
      button("Sell 1", () => run(ctx, say, redraw, () => ctx.sell({ [id]: 1 }), (a) => "Sold 1 × " + c.name + " for " + G.full(a.gold) + " farm gold."), "farmSellOne"),
      button("Sell all " + n, () => run(ctx, say, redraw, () => ctx.sell({ [id]: n }), (a) => "Sold " + n + " × " + c.name + " for " + G.full(a.gold) + " farm gold."), "farmSellKind")
    );
    list.append(row);
  }
  box.append(list);
  if (produce.length > 1) {
    const all = Object.fromEntries(produce);
    box.append(button("Sell all produce", () => run(ctx, say, redraw, () => ctx.sell(all), (a) => "Sold " + a.sold + " things for " + G.full(a.gold) + " farm gold."), "primary farmSellAll"));
  }
  box.append(el("h4", "", "Seed bag"));
  if (!seeds.length) box.append(el("p", "farmEmpty", "No seeds: buy some in the Shop."));
  const bag = el("div", "farmList");
  for (const [k, n] of seeds) {
    const c = cropOf(ctx, k.slice(5));
    const row = el("div", "farmRowItem");
    row.dataset.item = k;
    row.append(pic(c), el("span", "farmItemName", c.name + " seeds × " + n), el("span", "farmItemPrice", c.label || ""));
    bag.append(row);
  }
  box.append(bag);
  box.append(el("p", "farmBags", "Fertiliser: " + (d.items.fertiliser || 0) + (d.items.fertiliser === 1 ? " bag" : " bags") + " (from the day's gift and tasks)."));
}

// ----- The Shop: seeds open at your level (and the next ones, locked), the next plot -----
function shop(box, ctx, say, redraw) {
  const G = ctx.G;
  const s = ctx.state();
  const d = s.data;
  const gold = Number(d.wallet.gold || 0);
  const level = d.farm.level;
  box.append(el("h4", "", "Seeds"));
  const list = el("div", "farmList");
  const forSale = s.rows.crops.filter((c) => c.for_sale).sort((a, b) => a.level - b.level || a.sort - b.sort);
  for (const c of forSale) {
    const row = el("div", "farmRowItem" + (c.level > level ? " locked" : ""));
    row.dataset.seed = c.id;
    const about = el("span", "farmItemAbout");
    about.append(el("b", "", c.name), document.createTextNode(" · " + c.label + " · grows in " + hours(c.grow)));
    row.append(pic(c), about);
    if (c.level > level) {
      row.append(el("span", "farmItemPrice", "From level " + c.level));
    } else {
      row.append(el("span", "farmItemPrice", c.seed ? G.full(c.seed) + " a seed" : "Free"));
      for (const n of [1, 5]) {
        const b = button("Buy " + n, () => run(ctx, say, redraw, () => ctx.buy(c.id, n), "Bought " + n + " × " + c.name + " seeds."), "farmBuy");
        b.dataset.n = String(n);
        b.disabled = c.seed * n > gold;
        b.setAttribute("aria-label", "Buy " + n + " " + c.name.toLowerCase() + " seeds for " + G.full(c.seed * n) + " farm gold");
        row.append(b);
      }
    }
    list.append(row);
  }
  box.append(list);
  box.append(el("h4", "", "Land"));
  if (d.farm.plots >= 24) {
    box.append(el("p", "", "Your farm has all 24 plots."));
    return;
  }
  const land = s.rows.land.find((l) => l.plot === d.farm.plots);
  const row = el("div", "farmRowItem farmLand");
  row.append(el("span", "farmItemAbout", "Plot " + (land.plot + 1) + ": " + G.full(land.price) + " farm gold, from level " + land.level));
  const b = button("Buy it", () => run(ctx, say, redraw, () => ctx.buyPlot(), "Plot " + (land.plot + 1) + " is yours."), "farmBuyPlot");
  b.disabled = land.level > level || land.price > gold;
  if (land.level > level) row.append(el("span", "farmItemPrice", "At level " + land.level));
  row.append(b);
  box.append(row);
}

// ----- Sunrise coins: farm gold into them, within the room (it fills by the hour, saves up a week) -----
function coins(box, ctx, say, redraw) {
  const G = ctx.G;
  const d = ctx.state().data;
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
// (what can be claimed now: gifts waiting, daily tasks done, the main task done: the Tasks button's dot)
export function claimable(ctx) {
  const d = ctx.state() && ctx.state().data;
  if (!d) return 0;
  const main = d.main && d.main.done >= d.main.target ? 1 : 0;
  return (d.gifts || []).length + (d.tasks || []).filter((t) => t.done >= t.target).length + main;
}
function tasks(box, ctx, say, redraw) {
  const G = ctx.G;
  const s = ctx.state();
  const d = s.data;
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
    row.append(ctx.icon("gift"), el("span", "farmItemAbout", dayName(g.day, today, G) + ": " + GIFT_WORDS[g.gift]));
    row.append(button("Open", () => run(ctx, say, redraw, () => ctx.claim("gift:" + g.day), "Opened " + dayName(g.day, today, G).toLowerCase() + "'s gift: " + GIFT_WORDS[g.gift] + "."), "farmOpenGift"));
    gifts.append(row);
  }
  if (!(d.gifts || []).length) gifts.append(el("p", "farmEmpty", "No gifts waiting: one comes each day, and they wait a week."));
  box.append(gifts);
  const ahead = el("p", "farmAhead");
  const SHORT = { seeds: "seeds", fertiliser: "fertiliser", gold: "farm gold", gems: "10 gems" };
  ahead.textContent = "Coming: " + [1, 2, 3, 4, 5, 6].map((i) => dayName(G.addDays(today, i), today, G) + " " + SHORT[G.giftOf(G.addDays(today, i))]).join(" · ");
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

// ----- Friends: your friends' farms (visit, and help there), your farm's log (7 days) and a Thank you for help -----
let friendsRead = null; // ({ list, log, at, problem }: read when the place opens, and again after 20 seconds)
let friendsAsking = false;
const LOG_WORDS = { visit: "visited your farm", help: "helped with your crops", thanks: "said thank you for your help", pick: "picked some of your crops", trick: "played a trick on your crops", caught: "was caught by your dog" };
function friends(box, ctx, say, redraw) {
  const G = ctx.G;
  const today = ctx.state().data.day;
  if (!friendsRead || Date.now() - friendsRead.at > 20000) {
    if (!friendsRead) box.append(el("p", "farmEmpty", "Looking for your friends' farms…"));
    if (!friendsAsking) {
      friendsAsking = true;
      Promise.all([ctx.friends(), ctx.log()]).then(
        ([list, log]) => (friendsRead = { list: list || [], log: log || [], at: Date.now(), problem: null }),
        (problem) => (friendsRead = { list: [], log: [], at: Date.now(), problem: problem && problem.notReady ? problem.message : ctx.words(problem) }),
      ).then(() => {
        friendsAsking = false;
        if (box.isConnected) redraw();
      });
    }
    if (!friendsRead) return;
  }
  if (friendsRead.problem) {
    const p = el("p", "farmEmpty", friendsRead.problem);
    p.setAttribute("role", "alert");
    box.append(p);
    return;
  }
  // (their farms)
  box.append(el("h4", "", "Your friends' farms"));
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
    const b = button("Visit", () => ctx.visit && ctx.visit(f.id), "farmVisit");
    b.setAttribute("aria-label", "Visit " + f.name + "'s farm" + (f.needs_help ? ": it needs a hand" : ""));
    row.append(b);
    list.append(row);
  }
  if (!friendsRead.list.length) list.append(el("p", "farmEmpty", "None of your Sunrise friends has a farm yet."));
  box.append(list);
  // (your farm's log: the last 7 days)
  box.append(el("h4", "", "Your farm's log"));
  const log = el("div", "farmList");
  for (const x of friendsRead.log) {
    const row = el("div", "farmRowItem farmLog");
    row.dataset.log = x.who + ":" + x.what + ":" + x.at;
    const when = dayName(G.farmDay(Date.parse(x.at)), today, G);
    const what = x.what === "help" && x.n > 1 ? "helped with your crops (" + x.n + " problems fixed)" : LOG_WORDS[x.what] || x.what;
    const about = el("span", "farmItemAbout");
    about.append(el("b", "", x.name), document.createTextNode(" " + what + " · " + when));
    row.append(about);
    if (x.can_thank) {
      const b = button("Thank you", () => run(ctx, say, redraw, () => ctx.thank(x.who).then((a) => {
        friendsRead.log.forEach((y) => y.who === x.who && (y.can_thank = false));
        return a;
      }), "You thanked " + x.name + "."), "farmThank");
      b.setAttribute("aria-label", "Thank " + x.name + " for helping");
      row.append(b);
    }
    log.append(row);
  }
  if (!friendsRead.log.length) log.append(el("p", "farmEmpty", "Nobody's visited this week: when friends visit or help, it shows here for 7 days."));
  box.append(log);
}
// (the Friends place read again next time it opens: after a visit, the signs have changed)
export function forgetFriends() {
  friendsRead = null;
}

const PANELS = { warehouse, shop, coins, tasks, friends };
export function drawPanel(name, box, ctx, say, redraw) {
  paintWith = ctx.paint || null;
  box.textContent = "";
  if (PANELS[name]) PANELS[name](box, ctx, say, redraw);
}

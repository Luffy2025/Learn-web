// Sunrise World: the farm window's Admin panel (GARDEN_FARM_PRD.md, "Stage M", and "stage A"): for the farm's testers only
// (the server says who: farm_is_tester; every change is the server's farm_tester, refused to everyone else), beside the
// Crop book. For a tester it changes only their own farm: set your level; give yourself money, an item or a decoration;
// bring the merchant or send it away; move time on. For Sunrise's admin (stage A: sunrise_is_admin) a row at its top
// chooses who: **Me** (as before), **Username** (one player) or **Everyone**; for the two others only what adds (give,
// level up, the merchant here), each a gift that each farm opens itself, asked first; and a **big message**, and what
// you've sent with Take back. One of the window's own modules (the layer check: it imports nothing of World's).
//   testerPanel(box, ctx, kit)   kit: panels.js's own { button, say, run }
//   forgetAdmin()                the window opened again: Me chosen, nothing typed

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
};
// (a labelled field: its label's words always shown, never a placeholder alone (UI.md))
function field(label, input) {
  const wrap = el("label", "farmTesterField");
  wrap.append(el("span", "farmTesterLabel", label), input);
  return wrap;
}
function numberInput(value, min, max) {
  const i = /** @type {HTMLInputElement} */ (el("input", "farmTesterInput"));
  i.type = "number";
  i.min = String(min);
  i.max = String(max);
  i.step = "1";
  i.value = String(value);
  i.inputMode = "numeric";
  return i;
}
function select(options) {
  const s = /** @type {HTMLSelectElement} */ (el("select", "farmTesterInput"));
  for (const [value, words] of options) {
    const o = /** @type {HTMLOptionElement} */ (el("option", "", words));
    o.value = value;
    s.append(o);
  }
  return s;
}
const whole = (input) => Number(/** @type {HTMLInputElement} */ (input).value);
const chosenText = (s) => s.options[s.selectedIndex].text;

// ----- Stage A: whose the tools are for, kept while the window is open (every action draws the panel again) -----
export const BIG_MAX = 300; // (a big message's letters, as the server's)
// (update 77, the product owner: money as much as you like, for yourself, a player or everyone: up to a thousand million
// million (one gift's most), the admin's only (update 82: other testers 1,000,000); things keep their limits: OTHERS_THINGS
// of a thing for others)
export const MONEY_MAX = 1e15;
export const OTHERS_THINGS = 1000;
/** @type {{ who: string, name: string, draft: string, check: any, checking: string, accounts: number, noPaddock: number, sent: any[] | null, stale: boolean, timer: any, recheck: any }} */
const admin = { who: "me", name: "", draft: "", check: null, checking: "", accounts: 0, noPaddock: 0, sent: null, stale: true, timer: 0, recheck: null };
export function forgetAdmin() {
  clearTimeout(admin.timer);
  Object.assign(admin, { who: "me", name: "", draft: "", check: null, checking: "", accounts: 0, noPaddock: 0, sent: null, stale: true, timer: 0, recheck: null });
}
// (a big message's length as the server counts it: by characters, an emoji one)
export const lettersOf = (text) => Array.from(String(text || "")).length;
// (the line under the row: who gets what you do)
export function forWords(who, name, check, accounts) {
  if (who === "everyone") return "For every player" + (accounts ? " (about " + accounts.toLocaleString("en") + " accounts)" : "") + ".";
  if (who !== "user") return "For you.";
  const n = String(name || "").trim().toLowerCase();
  if (!n) return "Type a username.";
  if (!check || check.asked !== n) return "Looking for " + n + "…";
  if (check.error) return "Couldn't look up " + n + " just now: it's tried again when you give or send.";
  if (!check.found) return "There's nobody called " + n + ".";
  return "For " + check.username + " (" + check.name + ")." + (check.farm ? "" : " They haven't opened their farm yet: they get it when they do.");
}
// (who an action is for, in the question's words)
const whoWords = () => (admin.who === "everyone" ? "every player" + (admin.accounts ? " (about " + admin.accounts.toLocaleString("en") + " accounts)" : "") : admin.check ? admin.check.username + " (" + admin.check.name + ")" : admin.name);
const target = () => (admin.who === "everyone" ? "everyone" : admin.who === "user" ? { user: admin.name.trim().toLowerCase() } : "me");

export function testerPanel(box, ctx, kit) {
  const s = ctx.state();
  const d = s.data;
  const rows = s.rows;
  const isAdmin = Boolean(ctx.isAdmin && ctx.isAdmin());
  if (!isAdmin) admin.who = "me";
  box.append(el("h3", "", "Admin panel"));
  const top = Math.max(1, ...(rows.levels || []).map((l) => Number(l.level)));
  const tools = el("div", "farmAdminTools");
  const draw = () => {
    tools.textContent = "";
    if (admin.who === "me") ownTools(tools, ctx, kit, d, rows, top);
    else othersTools(tools, ctx, kit, rows, top);
    if (isAdmin) bigMessage(tools, ctx, kit);
    if (isAdmin) sentList(tools, ctx, kit);
  };
  if (isAdmin) whoRow(box, ctx, draw);
  else box.append(el("p", "farmAbout", "For the farm's testers: these change your own farm only. Money given shows in your farm's history as Testing."));
  box.append(tools);
  draw();
}

// ----- The row: Me | Username: [box] | Everyone (three radios drawn as boxes; the chosen one outlined green, with its dot) -----
function whoRow(box, ctx, redrawTools) {
  const set = el("fieldset", "farmAdminWho");
  set.append(el("legend", "farmAdminLegend", "Who it's for"));
  const line = el("p", "farmAdminFor");
  line.setAttribute("aria-live", "polite");
  const radios = {};
  const boxes = {};
  const say = () => (line.textContent = forWords(admin.who, admin.name, admin.check, admin.accounts));
  const mark = () => {
    for (const k of Object.keys(radios)) {
      radios[k].checked = admin.who === k;
      boxes[k].classList.toggle("chosen", admin.who === k);
    }
    say();
  };
  const accounts = () => {
    if (admin.accounts) return;
    ctx.adminWho("").then((a) => {
      if (a && a.accounts) admin.accounts = Number(a.accounts);
      if (a && a.no_paddock !== undefined) admin.noPaddock = Number(a.no_paddock); // (stage F1: for the gifts' warning)
      say();
    }, () => {});
  };
  const check = () => {
    clearTimeout(admin.timer);
    const n = admin.name.trim().toLowerCase();
    if (!n) {
      admin.check = null;
      return say();
    }
    say();
    admin.timer = setTimeout(() => {
      admin.checking = n;
      ctx.adminWho(n).then((a) => {
        if (admin.checking !== n || admin.name.trim().toLowerCase() !== n) return; // (a stale answer: dropped)
        admin.check = Object.assign({ asked: n }, a || {});
        say();
      }, () => {
        if (admin.checking !== n || admin.name.trim().toLowerCase() !== n) return;
        admin.check = { asked: n, error: true }; // (a blip: said, and tried again from the next give or send)
        if (admin.who === "user") say();
      });
    }, 400);
  };
  admin.recheck = check;
  const choose = (who) => {
    if (admin.who === who) return;
    admin.who = who;
    mark();
    if (who === "everyone") accounts();
    if (who === "user") check();
    redrawTools();
  };
  const name = /** @type {HTMLInputElement} */ (el("input", "farmTesterInput farmAdminName"));
  name.type = "text";
  name.maxLength = 20;
  name.autocomplete = "off";
  name.spellcheck = false;
  name.setAttribute("aria-label", "Username");
  name.value = admin.name;
  name.addEventListener("focus", () => choose("user"));
  name.addEventListener("input", () => {
    admin.name = name.value;
    admin.check = null;
    if (admin.who !== "user") choose("user");
    else check();
  });
  for (const [who, words] of [["me", "Me"], ["user", "Username:"], ["everyone", "Everyone"]]) {
    const wrap = el("div", "farmAdminChoice");
    const label = el("label", "farmAdminPick");
    const r = /** @type {HTMLInputElement} */ (el("input"));
    r.type = "radio";
    r.name = "farmAdminWho";
    r.value = who;
    r.addEventListener("change", () => r.checked && choose(who));
    label.append(r, el("span", "", words));
    wrap.append(label);
    if (who === "user") wrap.append(name);
    radios[who] = r;
    boxes[who] = wrap;
    set.append(wrap);
  }
  box.append(set, line);
  mark();
  if (admin.who === "everyone") accounts();
  if (admin.who === "user" && admin.name && !admin.check) check();
}

// (an action for a player or everyone: the name must be a real one; asked first, the safe choice first)
async function askFirst(ctx, say, question, words, yes) {
  if (admin.who === "user") {
    const n = admin.name.trim().toLowerCase();
    if (!n) return say("Type a username first."), false;
    if (admin.check && admin.check.asked === n && admin.check.error && admin.recheck) admin.recheck();
    if (!admin.check || admin.check.asked !== n || admin.check.error) return say("Still looking for " + n + ": try again in a moment."), false;
    if (!admin.check.found) return say("There's nobody called " + n + "."), false;
  }
  return ctx.askYesNo(question, { words, yes, no: "Cancel", danger: true });
}
// (stage F1: a gift that needs the paddock (a decoration, a rare animal, a merchant visit): said truly first, before it's sent)
export const paddockWords = (who, check, noPaddock) => who === "everyone" ? (noPaddock ? " " + noPaddock.toLocaleString("en") + (noPaddock === 1 ? " farm has" : " farms have") + " no paddock yet: theirs waits till they buy one (up to 30 days)." : "") : check && check.found && check.paddock !== true ? " " + check.username + " has no paddock yet: it waits till they buy one (up to 30 days)." : "";
const paddockNote = () => paddockWords(admin.who, admin.check, admin.noPaddock);
const later = () => (admin.who === "everyone" ? "Each player gets it the next time they open their farm, within 30 days. You can take it back until they do." : "They get it the next time they open their farm, within 30 days. You can take it back until then.");
const sentWords = (a) => {
  admin.stale = true;
  const w = a && a.sent ? a.sent.words : "it";
  return admin.who === "everyone" ? "Sent to every player: " + w + ". Each gets it when they next open their farm." : "Sent to " + (a && a.sent ? a.sent.to : admin.name) + ": " + w + ". They get it when they next open their farm.";
};

// ----- Your own farm (Me): every tool, as stage M's -----
function ownTools(box, ctx, kit, d, rows, top) {
  // ----- your crops (update 54): every plant grown now, nothing else moved -----
  const gr = el("div", "farmTesterRow");
  gr.dataset.item = "grow";
  gr.append(el("span", "farmAbout", "Every crop on your field and big bed ripe now (animals, the trough and the merchant stay as they are)."));
  gr.append(kit.button("Grow every plant now", () => kit.run(() => ctx.tester("grow", {}), (a) => (a && a.grown ? "Grown: " + a.grown + (a.grown === 1 ? " plant is" : " plants are") + " ready now." : "Every plant is ready already.")), "farmTesterGo"));
  box.append(gr);
  // ----- your pet's trip (update 63): home now -----
  const out = d.trip && d.trip.out;
  if (d.trip && out && !out.home && Date.parse(out.back_at) > ctx.now()) {
    const tr = el("div", "farmTesterRow");
    tr.dataset.item = "trip";
    tr.append(el("span", "farmAbout", "Your pet's away on a trip: bring it home now (its postcards with it)."));
    tr.append(kit.button("Pet home now", () => kit.run(() => ctx.tester("trip", {}), "Your pet's home now."), "farmTesterGo"));
    box.append(tr);
  }

  // ----- your level -----
  const lv = el("div", "farmTesterRow");
  lv.dataset.item = "level";
  const level = numberInput(d.farm.level, 1, top);
  lv.append(field("Your level (1 to " + top + ")", level));
  lv.append(kit.button("Set level", () => kit.run(() => ctx.tester("level", { n: whole(level) }), "You're level " + whole(level) + " now."), "farmTesterGo"));
  box.append(lv);

  // ----- give yourself -----
  box.append(el("h4", "", "Give yourself"));
  giveRows(box, ctx, kit, rows, true);

  // ----- the merchant -----
  if (d.merchant) {
    box.append(el("h4", "", "The travelling merchant"));
    const mr = el("div", "farmTesterRow");
    mr.dataset.item = "merchant";
    mr.append(el("span", "farmAbout", d.merchant.here ? "It's here now." : "It's away now."));
    mr.append(kit.button("Bring it now", () => kit.run(() => ctx.tester("merchant", { to: "here" }), "The merchant is here now."), "farmTesterGo"));
    mr.append(kit.button("Send it away", () => kit.run(() => ctx.tester("merchant", { to: "away" }), "The merchant has gone."), "farmTesterGo"));
    box.append(mr);
  }

  // ----- stage 7c1: the next event on your farm only (its own dates: the real one for everyone else is never touched) -----
  if (ctx.G.hasEvents(d, rows) && ctx.testerEvent) {
    const ev = d.event;
    box.append(el("h4", "", "Events"));
    const er = el("div", "farmTesterRow");
    er.dataset.item = "event";
    er.append(el("span", "farmAbout", ev ? ev.name + ": " + (ev.state === "on" ? "on" : ev.state === "coming" ? "coming" : "over, a step to claim") + " (" + ctx.G.eventDates(ev.first_day, ev.last_day) + ")." : "None on or coming."));
    // (stage 7f, update 83: which year: every year's banner, line and lantern tried on your own farm; the next first)
    const cal = (rows.events || []).slice().sort((a, b) => String(a.first_day).localeCompare(String(b.first_day)));
    const today = new Date().toISOString().slice(0, 10);
    const pickable = cal.some((x) => x.animal || x.colour);
    const year = pickable ? select(cal.map((x) => [x.id, x.name + " " + x.year + (x.animal ? " (the " + x.animal + ")" : x.colour ? " (" + x.colour + ")" : "")])) : null;
    if (year) {
      year.value = (ev && ev.id) || (cal.find((x) => String(x.last_day) >= today) || cal[0]).id;
      er.append(field("Year", year));
    }
    er.append(kit.button("Start it now", () => kit.run(() => ctx.testerEvent("start", year ? year.value : null), year ? (cal.find((x) => x.id === year.value) || {}).name + " " + ((cal.find((x) => x.id === year.value) || {}).year || "") + " is on for your farm now, for its days." : "The next event is on for your farm now, for its days."), "farmTesterGo"));
    // (ended: the farm read again, so its change into farm gold comes now, said once)
    er.append(kit.button("End it now", () => kit.run(() => ctx.testerEvent("end").then(() => ctx.reload()), "The event's over for your farm."), "farmTesterGo"));
    er.append(kit.button("Reset", () => kit.run(() => ctx.testerEvent("reset"), "The event's reset for your farm: its " + ((ev && ev.token_many) || "red lanterns") + ", steps and dates gone."), "farmTesterGo"));
    box.append(er);
  }

  // ----- update 82, the product owner: start over at level 1 with nothing (your own farm only, asked first) -----
  box.append(el("h4", "", "Start over"));
  const so = el("div", "farmTesterRow");
  so.dataset.item = "start_over";
  so.append(el("span", "farmAbout", "Your farm made new at level 1, as a first visit makes it: everything on it goes."));
  so.append(kit.button("Start over", async () => {
    const ok = await ctx.askYesNo("Start your farm over at level 1?", { words: "Everything on your farm goes: crops, seeds, farm gold, gems, acorns, animals, decorations, achievements, trips, postcards and the things it earned for Build. You start again with a new farm's gold and seeds. This can't be undone.", yes: "Start over", no: "Keep my farm", danger: true });
    if (!ok) return;
    return kit.run(() => ctx.tester("start_over", {}), "Your farm has started over at level 1.");
  }, "farmTesterGo farmStartOver"));
  box.append(so);

  // ----- time -----
  box.append(el("h4", "", "Move time on"));
  box.append(el("p", "farmAbout", "Your farm's own times move back, so crops, animals and the merchant go on as if that time had passed. Days stay the real ones: the day's gift, daily tasks and the week's rare seed."));
  const tr = el("div", "farmTesterRow");
  tr.dataset.item = "time";
  const hours = (h) => (h === 1 ? "an hour" : h === 24 ? "a day" : h + " hours");
  for (const h of [1, 6, 24]) tr.append(kit.button(h === 24 ? "A day on" : h + (h === 1 ? " hour on" : " hours on"), () => kit.run(() => ctx.tester("time", { hours: String(h) }), "Time moved on " + hours(h) + "."), "farmTesterGo"));
  tr.append(kit.button("Until every crop is ripe", () => kit.run(() => ctx.tester("time", { to: "ripe" }), (a) => (a && a.hours > 0 ? "Time moved on " + (Math.round(a.hours * 10) / 10) + " hours: every crop is ripe." : "Every crop is ripe already.")), "farmTesterGo"));
  box.append(tr);
}

// ----- For a player or everyone: only what adds (stage A), each asked first -----
function othersTools(box, ctx, kit, rows, top) {
  const them = admin.who === "everyone" ? "every player" : admin.name.trim().toLowerCase() || "a player";
  box.append(el("p", "farmAbout farmAdminOwnOnly", "Growing, moving time on, sending the merchant away and lowering a level are for your own farm: on a player's farm they could cost them fruit or progress."));
  // ----- level up -----
  const lv = el("div", "farmTesterRow");
  lv.dataset.item = "level";
  const level = numberInput(Math.min(10, top), 1, top);
  lv.append(field("Level up to (1 to " + top + ")", level));
  lv.append(kit.button("Level up", async () => {
    const n = whole(level);
    // (stage F1: a player already at or past it: said, nothing sent)
    if (admin.who !== "everyone" && admin.check && admin.check.found && Number(admin.check.level) >= n) return kit.say(admin.check.username + " is level " + Number(admin.check.level) + " already: nothing to send.");
    const ok = await askFirst(ctx, kit.say, "Level " + whoWords() + " up to level " + n + "?", "A farm below level " + n + " goes up to it, with each level's farm gold and gems, as in play. Nobody goes down. " + later(), admin.who === "everyone" ? "Level up everyone" : "Level them up");
    if (ok) return kit.run(() => ctx.tester("level", { n, target: target() }), sentWords);
  }, "farmTesterGo"));
  box.append(lv);
  // ----- give -----
  box.append(el("h4", "", "Give " + them));
  giveRows(box, ctx, kit, rows, false);
  // ----- the merchant -----
  const mr = el("div", "farmTesterRow");
  mr.dataset.item = "merchant";
  mr.append(el("span", "farmAbout", "The travelling merchant, here now on their farm (once they have the paddock)."));
  mr.append(kit.button("Bring the merchant", async () => {
    const ok = await askFirst(ctx, kit.say, "Bring the merchant to " + whoWords() + "?", "A new two-day visit starts when they open their farm (with the paddock). " + later() + paddockNote(), admin.who === "everyone" ? "Bring it to everyone" : "Bring it");
    if (ok) return kit.run(() => ctx.tester("merchant", { to: "here", target: target() }), sentWords);
  }, "farmTesterGo"));
  box.append(mr);
}

// ----- The give rows: money, an item, a decoration, a Build thing or a rare animal (yours: as stage M's; others': the
// caps, no weeds or bugs for tricks, each asked first) -----
function giveRows(box, ctx, kit, rows, own) {
  // (a thing's question: "Give 2,000 farm gold to pia (Pia)?"; one of a kind (a decoration, a Build thing):
  // "Give pia (Pia) a garden bench?")
  const ask = async (thing, arg, one) => {
    if (own) return kit.run(() => ctx.tester("give", arg), "Given: " + thing + ".");
    const needsPaddock = Boolean(arg && (arg.deco || (arg.ware && ctx.G.isLook((rows.wares || []).find((x) => x.id === arg.ware) || {}))));
    const ok = await askFirst(ctx, kit.say, one ? "Give " + whoWords() + " " + one + "?" : "Give " + thing + " to " + whoWords() + "?", later() + (needsPaddock ? paddockNote() : ""), admin.who === "everyone" ? "Give to everyone" : "Give it");
    if (ok) return kit.run(() => ctx.tester("give", Object.assign({ target: target() }, arg)), sentWords);
  };
  const maxMoney = ctx.isAdmin && ctx.isAdmin() ? MONEY_MAX : 1000000; // (update 82: as much as you like is the admin's; other testers 1,000,000)
  const maxThings = own ? 1000000 : OTHERS_THINGS;
  const money = el("div", "farmTesterRow");
  money.dataset.item = "money";
  const which = select([["gold", "Farm gold"], ["gems", "Gems"], ["acorns", "Acorns"]]);
  const many = numberInput(10000, 1, maxMoney);
  money.append(field("Money", which), field("How much (1 to " + maxMoney.toLocaleString("en") + ")", many));
  const moneyWords = (n, m) => ctx.G.full(n) + " " + (m === "gold" ? "farm gold" : n === 1 ? m.replace(/s$/, "") : m);
  money.append(kit.button("Give", () => ask(moneyWords(whole(many), which.value), { money: which.value, n: whole(many) }), "farmTesterGo"));
  box.append(money);
  const crops = (rows.crops || []).slice().sort((a, b) => a.sort - b.sort);
  const goods = (rows.kinds || []).slice().sort((a, b) => a.sort - b.sort);
  const items = [["bean.golden", "Golden beans"], ["fertiliser", "Fertiliser"], ["fertiliser.fast", "Fast fertiliser"]]
    .concat(own ? [["trick.weed", "Weeds (for tricks)"], ["trick.bug", "Bugs (for tricks)"]].concat(ctx.G.hasMosquitoes(rows) ? [["trick.mosquito", "Mosquitoes (for tricks)"]] : []) : [])
    .concat(crops.map((c) => ["seed." + c.id, c.name + " seeds"]))
    .concat(crops.filter((c) => c.harvests === 1 && !c.special).map((c) => ["seed." + c.id + "~rare", "Rare " + c.name.toLowerCase() + " seeds"])) // (stage F1: only rare seeds that can be planted)
    .concat(crops.map((c) => [c.id, c.name]))
    .concat(goods.map((k) => [k.good, k.good_name]))
    .concat(goods.map((k) => [k.good + "~giant", "Giant " + k.good_name.toLowerCase()]));
  const thing = el("div", "farmTesterRow");
  thing.dataset.item = "item";
  const item = select(items);
  const count = numberInput(10, 1, maxThings);
  thing.append(field("Item", item), field("How many (1 to " + maxThings.toLocaleString("en") + ")", count));
  thing.append(kit.button("Give", () => ask(ctx.G.full(whole(count)) + " × " + chosenText(item), { item: item.value, n: whole(count) }), "farmTesterGo"));
  box.append(thing);
  const decos = (rows.decorations || []).slice().sort((a, b) => a.sort - b.sort);
  if (decos.length) {
    const dr = el("div", "farmTesterRow");
    dr.dataset.item = "deco";
    const deco = select(decos.map((x) => [x.id, x.name]));
    dr.append(field(own ? "A decoration for your paddock" : "A decoration for their paddock", deco));
    const oneOf = (id) => (decos.find((x) => x.id === id) || {}).one || "a decoration";
    dr.append(kit.button("Give", () => (own ? kit.run(() => ctx.tester("give", { deco: deco.value }), chosenText(deco) + " is in your paddock.") : ask(oneOf(deco.value), { deco: deco.value }, oneOf(deco.value))), "farmTesterGo"));
    box.append(dr);
  }
  // (update 55: a farm thing for Build, as the merchant gives it; update 56: or a rare animal (a young one, in the paddock
  // if there's room, else the meadow; given twice: still one))
  const wares = ctx.G.waresOf(rows);
  if (wares.length) {
    const wr = el("div", "farmTesterRow");
    wr.dataset.item = "ware";
    const looks = wares.some(ctx.G.isLook);
    const ware = select(wares.map((x) => [x.id, x.name + (ctx.G.isLook(x) ? " (a rare animal)" : "")]));
    wr.append(field(looks ? "A thing for Build or a rare animal" : "A thing for Build", ware));
    wr.append(kit.button("Give", () => {
      const x = wares.find((y) => y.id === ware.value);
      if (!own) return ask(x ? x.one || x.name.toLowerCase() : "it", { ware: ware.value }, x ? x.one || "a " + x.name.toLowerCase() : "a thing for Build");
      return kit.run(() => ctx.tester("give", { ware: ware.value }), x && ctx.G.isLook(x) ? x.name + " is yours: in your paddock, or the meadow if it's full." : x.name + " is yours in Build.");
    }, "farmTesterGo"));
    box.append(wr);
  }
}

// ----- A big message: to you (to see it), a player or everyone; at most 300 letters -----
function bigMessage(box, ctx, kit) {
  box.append(el("h4", "", "A big message"));
  const row = el("div", "farmAdminMessage");
  row.dataset.item = "message";
  const text = /** @type {HTMLTextAreaElement} */ (el("textarea", "farmTesterInput farmAdminText"));
  text.rows = 3;
  text.value = admin.draft;
  const count = el("span", "farmTesterLabel farmAdminCount");
  const counted = () => {
    const n = lettersOf(text.value);
    count.textContent = n + " of " + BIG_MAX;
    count.classList.toggle("over", n > BIG_MAX);
  };
  text.addEventListener("input", () => {
    admin.draft = text.value;
    counted();
  });
  counted();
  const label = el("label", "farmTesterField farmAdminTextField");
  label.append(el("span", "farmTesterLabel", "Your words (they show big, once, on the player's screen)"), text);
  row.append(label, count);
  row.append(el("p", "farmAbout", "Keep it kind and calm: no hurry, no links, never ask anyone for details."));
  row.append(kit.button("Send", async () => {
    const words = text.value.trim();
    if (!words) return kit.say("Write your message first.");
    if (lettersOf(words) > BIG_MAX) return kit.say("A big message is at most " + BIG_MAX + " letters.");
    if (admin.who !== "me") {
      const ok = await askFirst(ctx, kit.say, "Send this big message to " + whoWords() + "?", "It shows big, once, the next time they're on Sunrise and free (within 7 days). You can take it back until they've seen it.", admin.who === "everyone" ? "Send to everyone" : "Send it");
      if (!ok) return;
    }
    return kit.run(() => ctx.bigMessageSend(target(), words), (a) => {
      admin.draft = "";
      admin.stale = true;
      return a && a.to === "me" ? "Sent to you: it shows when you close this window." : a && a.to === "everyone" ? "Sent to everyone." : "Sent to " + (a ? a.to : admin.name) + ".";
    });
  }, "farmTesterGo"));
  box.append(row);
}

// ----- What you've sent: the last 20 gifts and big messages, each with Take back -----
function sentList(box, ctx, kit) {
  box.append(el("h4", "", "What you've sent"));
  const list = el("ul", "farmAdminSent");
  box.append(list);
  const fill = () => {
    list.textContent = "";
    const all = admin.sent || [];
    if (!all.length) {
      list.append(el("li", "farmAbout", admin.sent ? "Nothing yet." : "Looking…"));
      return;
    }
    for (const x of all) {
      const li = el("li", "farmAdminSentItem");
      const when = new Date(x.at).toLocaleString(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
      const to = x.to === "everyone" ? "everyone" : x.to === "me" ? "you" : x.to;
      const opened = x.kind === "gift" ? (x.to === "everyone" ? x.opened + " opened" : x.opened ? "opened" : "not opened yet") : x.to === "everyone" ? x.opened + " seen" : x.opened ? "seen" : "not seen yet";
      li.append(el("span", "", when + ": " + (x.kind === "gift" ? "a gift, " : "a big message, ") + "to " + to + ": " + x.words + " (" + (x.back ? "taken back" : opened) + ")"));
      if (!x.back && !(x.to !== "everyone" && x.opened)) {
        li.append(kit.button("Take back", async () => {
          const ok = await ctx.askYesNo("Take this " + (x.kind === "gift" ? "gift" : "big message") + " back?", { words: "Nobody who hasn't " + (x.kind === "gift" ? "opened" : "seen") + " it yet will get it.", yes: "Take it back", no: "Keep it", danger: true });
          if (!ok) return;
          return kit.run(() => ctx.adminTakeBack(x.kind, x.id), (a) => {
            if (Array.isArray(a)) admin.sent = a;
            return "Taken back.";
          });
        }, "farmTesterGo"));
      }
      list.append(li);
    }
  };
  fill();
  if (admin.stale || !admin.sent) {
    admin.stale = false;
    ctx.adminSent().then((a) => {
      admin.sent = Array.isArray(a) ? a : [];
      if (list.isConnected) fill();
    }, () => {
      admin.sent = admin.sent || [];
      if (list.isConnected) fill();
    });
  }
}

// Sunrise World: the farm window's Testing place (GARDEN_FARM_PRD.md, "Stage M"): for the farm's testers only (the server
// says who: farm_is_tester; every change is the server's farm_tester, refused to everyone else), beside the Crop book. It
// changes only your own farm: set your level; give yourself money, an item or a decoration; bring the merchant or send
// it away; move time on. One of the window's own modules (the layer check: it imports nothing of World's).
//   testerPanel(box, ctx, kit)   kit: panels.js's own { button, run }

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

export function testerPanel(box, ctx, kit) {
  const s = ctx.state();
  const d = s.data;
  const rows = s.rows;
  box.append(el("h3", "", "Testing"));
  box.append(el("p", "farmAbout", "For the farm's testers: these change your own farm only. Money given shows in your farm's history as Testing."));
  const top = Math.max(1, ...(rows.levels || []).map((l) => Number(l.level)));

  // ----- your crops (update 54): every plant grown now, nothing else moved -----
  const gr = el("div", "farmTesterRow");
  gr.dataset.item = "grow";
  gr.append(el("span", "farmAbout", "Every crop on your field and big bed ripe now (animals, the trough and the merchant stay as they are)."));
  gr.append(kit.button("Grow every plant now", () => kit.run(() => ctx.tester("grow", {}), (a) => (a && a.grown ? "Grown: " + a.grown + (a.grown === 1 ? " plant is" : " plants are") + " ready now." : "Every plant is ready already.")), "farmTesterGo"));
  box.append(gr);

  // ----- your level -----
  const lv = el("div", "farmTesterRow");
  lv.dataset.item = "level";
  const level = numberInput(d.farm.level, 1, top);
  lv.append(field("Your level (1 to " + top + ")", level));
  lv.append(kit.button("Set level", () => kit.run(() => ctx.tester("level", { n: whole(level) }), "You're level " + whole(level) + " now."), "farmTesterGo"));
  box.append(lv);

  // ----- give yourself -----
  box.append(el("h4", "", "Give yourself"));
  const money = el("div", "farmTesterRow");
  money.dataset.item = "money";
  const which = select([["gold", "Farm gold"], ["gems", "Gems"], ["acorns", "Acorns"]]);
  const many = numberInput(10000, 1, 1000000);
  money.append(field("Money", which), field("How much (1 to 1,000,000)", many));
  money.append(kit.button("Give", () => kit.run(() => ctx.tester("give", { money: which.value, n: whole(many) }), "Given: " + ctx.G.full(whole(many)) + " " + which.options[which.selectedIndex].text.toLowerCase() + "."), "farmTesterGo"));
  box.append(money);
  const crops = (rows.crops || []).slice().sort((a, b) => a.sort - b.sort);
  const goods = (rows.kinds || []).slice().sort((a, b) => a.sort - b.sort);
  const items = [["bean.golden", "Golden beans"], ["fertiliser", "Fertiliser"], ["fertiliser.fast", "Fast fertiliser"], ["trick.weed", "Weeds (for tricks)"], ["trick.bug", "Bugs (for tricks)"]]
    .concat(crops.map((c) => ["seed." + c.id, c.name + " seeds"]))
    .concat(crops.map((c) => ["seed." + c.id + "~rare", "Rare " + c.name.toLowerCase() + " seeds"]))
    .concat(crops.map((c) => [c.id, c.name]))
    .concat(goods.map((k) => [k.good, k.good_name]))
    .concat(goods.map((k) => [k.good + "~giant", "Giant " + k.good_name.toLowerCase()]));
  const thing = el("div", "farmTesterRow");
  thing.dataset.item = "item";
  const item = select(items);
  const count = numberInput(10, 1, 1000000);
  thing.append(field("Item", item), field("How many", count));
  thing.append(kit.button("Give", () => kit.run(() => ctx.tester("give", { item: item.value, n: whole(count) }), "Given: " + ctx.G.full(whole(count)) + " × " + item.options[item.selectedIndex].text + "."), "farmTesterGo"));
  box.append(thing);
  const decos = (rows.decorations || []).slice().sort((a, b) => a.sort - b.sort);
  if (decos.length) {
    const dr = el("div", "farmTesterRow");
    dr.dataset.item = "deco";
    const deco = select(decos.map((x) => [x.id, x.name]));
    dr.append(field("A decoration for your paddock", deco));
    dr.append(kit.button("Give", () => kit.run(() => ctx.tester("give", { deco: deco.value }), deco.options[deco.selectedIndex].text + " is in your paddock."), "farmTesterGo"));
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
      return kit.run(() => ctx.tester("give", { ware: ware.value }), x && ctx.G.isLook(x) ? x.name + " is yours: in your paddock, or the meadow if it's full." : x.name + " is yours in Build.");
    }, "farmTesterGo"));
    box.append(wr);
  }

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

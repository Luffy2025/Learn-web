// Sunrise World: the farm screen (docs/design/GARDEN_FARM_PRD.md, R1; decision 0011): a large window (a sheet on
// phones) of plain buttons. It takes a context from the garden feature (the farm's calls, the farm state, saying
// things, icons, the server's clock) and never World's `game`, so Sunrise's main menu can open it later (stage 3).
//   openFarm(ctx): opens it (or draws it again from ctx.state()); closeFarm(): closes it
// ctx.state(): { rows, data, ready, problem } (data: the server's farm, as farm_get answers)
// The field: 4 plots across, 6 down, in four beds of 6 (grow.js's cellOf); one Tab stop, arrow keys between plots
// (WAI-ARIA's grid). Each plot says what's growing, what it needs (a picture and a word), when it's ready. Tap a plot
// (or Enter) and it does the obvious thing: empty: the seed picker; a problem: tend; ripe: harvest; growing: how it's
// doing. What you did shows at once; taps within 0.3 s go to the server together; what happened is said politely.
// The tools (seeds, trowel, fertiliser): tap the tool, then tap plots, or drag it across plots (WCAG 2.5.7: dragging is
// never the only way); Tend all and Harvest all (keys T and H).

import { drawPanel, claimable } from "./panels.js";

let ctx = null;
let dialog = null;
let panel = null; // (the panel showing instead of the field: "warehouse", "shop", "coins", "tasks"; null: the field)
let timers = [];
let focusPlot = 0; // (the plot the grid's Tab stop is on)
let pending = null; // (taps waiting to go together: { what, crop, plots, timer })
let lastSeed = null; // (the seed you planted last: first in the picker)
const busy = new Set(); // (plots acted on, waiting for the server's answer: drawn as done already)
let held = null; // (the tool you're holding: { what: "plant" | "dig" | "feed", crop })
let dragging = null; // (a drag with a tool: the plots it has crossed)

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

function make() {
  const d = el("dialog", "worldFarm");
  d.id = "worldFarm";
  d.setAttribute("aria-labelledby", "worldFarmTitle");
  const head = el("div", "farmTop");
  const title = el("h3", "farmTitle");
  title.id = "worldFarmTitle";
  title.append(ctx.icon("sprout"), document.createTextNode(" Your farm"));
  head.append(title, el("div", "farmStats"));
  const field = el("div", "farmField noSheetPull");
  field.setAttribute("role", "grid");
  field.setAttribute("aria-label", "Your field: 4 plots across, 6 down");
  field.addEventListener("keydown", keys);
  field.addEventListener("click", (event) => {
    const b = event.target.closest && event.target.closest(".farmPlot");
    if (b) tap(Number(b.dataset.plot));
  });
  field.addEventListener("pointerdown", dragStart);
  field.addEventListener("pointermove", dragMove);
  field.addEventListener("pointerup", dragEnd);
  field.addEventListener("pointercancel", dragEnd);
  const picker = el("div", "farmPicker");
  picker.hidden = true;
  const nav = el("div", "farmNav");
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
  d.append(closeX(d), head, nav, note, tools, picker, field, box, said);
  // (keys: T tend all, H harvest all; Escape puts down what you're holding before it closes the window)
  d.addEventListener("keydown", (event) => {
    if (event.target.closest && event.target.closest("input, textarea, select")) return;
    if (event.ctrlKey || event.metaKey || event.altKey || panel) return; // (the keys are the field's)
    if (event.key === "t" || event.key === "T") (event.preventDefault(), tendAll());
    if (event.key === "h" || event.key === "H") (event.preventDefault(), harvestAll());
  });
  d.addEventListener("cancel", (event) => {
    // (Escape: the seed picker closes first, then what you're holding goes down, then the window closes)
    if (!picker.hidden) {
      event.preventDefault();
      picker.hidden = true;
      const back = d.querySelector('.farmPlot[data-plot="' + focusPlot + '"]');
      if (back) /** @type {HTMLElement} */ (back).focus();
      return;
    }
    if (!held) return;
    event.preventDefault();
    hold(null);
  });
  d.addEventListener("close", () => {
    if (pending) flush();
    held = null;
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
  timers.push(setInterval(() => dialog === d && ctx.state() && ctx.state().ready && ctx.reload().then(() => dialog === d && refreshField(), () => null), 60000));
  return d;
}

// ----- What a plot shows and says -----
function plotInfo(n) {
  const s = ctx.state();
  const d = s.data;
  const G = ctx.G;
  const row = d.plots.find((p) => p.plot === n);
  if (!row) {
    // (not bought: the next one is for sale; the rest wait for their level)
    const land = s.rows.land.find((l) => l.plot === n);
    const next = n === d.farm.plots;
    const words = next ? "For sale: " + G.full(land.price) + " farm gold, from level " + land.level : "From level " + (land ? land.level : "?");
    return { plot: n, state: next ? "sale" : "locked", name: next ? "For sale" : "Locked", line: next ? G.short(land.price) + " · level " + land.level : "Level " + (land ? land.level : "?"), label: "Plot " + (n + 1) + ": " + words };
  }
  if (!row.crop) return { plot: n, state: "empty", name: "Empty", line: "Plant", label: "Plot " + (n + 1) + ": empty" };
  const crop = s.rows.crops.find((c) => c.id === row.crop) || { name: row.crop, grow: 1, regrow: 0 };
  const p = Object.assign({}, row, { started: ms(row.started) });
  const now = ctx.now();
  const stage = G.stageAt(p, crop, now);
  const ripe = stage === "ripe";
  // (what it needs, each kind once; a ripe crop's problems are settled (they took their share): it just says Ripe)
  const needs = ripe ? [] : [...new Set((row.problems || []).filter((x) => !x.fixed).map((x) => x.kind))];
  const at = G.ripeAt(p, crop);
  const clock = new Date(at - (now - Date.now())).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  const when = ripe ? "Ripe" : "ready at " + clock + ", " + G.readyIn(at - now);
  const needWords = needs.map((k) => (NEEDS[k] || [null, k])[1]);
  return {
    plot: n,
    state: ripe ? "ripe" : "growing",
    crop,
    stage,
    needs,
    name: crop.name,
    line: ripe ? "Ripe" : G.readyIn(at - now),
    label: "Plot " + (n + 1) + ": " + crop.name.toLowerCase() + ", " + (ripe ? "ripe" : stage + ", " + when) + (needWords.length ? ", " + needWords.join(", ").toLowerCase() : ""),
  };
}

function plotButton(info) {
  const b = el("button", "farmPlot " + info.state + (busy.has(info.plot) ? " busy" : ""));
  if (busy.has(info.plot)) b.setAttribute("aria-busy", "true");
  b.type = "button";
  b.dataset.plot = String(info.plot);
  b.tabIndex = info.plot === focusPlot ? 0 : -1;
  b.setAttribute("aria-label", info.label);
  const pic = el("span", "farmPic");
  if (info.crop) {
    pic.dataset.stage = info.stage;
    pic.dataset.kind = info.crop.kind || "veg";
    if (ctx.paint) ctx.paint(pic, info.crop.id, info.stage);
  }
  b.append(pic, el("span", "farmName", info.name));
  const need = el("span", "farmNeed");
  if (info.state === "ripe") need.append(ctx.icon("sparkles"), document.createTextNode(" Ripe"));
  for (const k of info.needs || []) if (NEEDS[k]) need.append(ctx.icon(NEEDS[k][0]), document.createTextNode(" " + NEEDS[k][1] + " "));
  if (need.childNodes.length) b.append(need);
  if (info.state !== "ripe") b.append(el("span", "farmTime", info.line));
  return b;
}

// ----- The top bar: level and XP, farm gold, gems -----
function drawStats(box) {
  const s = ctx.state();
  const d = s.data;
  const G = ctx.G;
  box.textContent = "";
  const lv = G.levelOf(Number(d.farm.xp), s.rows.levels);
  const level = el("span", "farmLevel", "Level " + lv.level);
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
}

// ----- The field: 6 rows of 4, the beds 2 × 3 in a 2 × 2 block -----
function drawField(field) {
  const G = ctx.G;
  const byCell = {};
  for (let p = 0; p < 24; p++) {
    const c = G.cellOf(p);
    byCell[c.row + "," + c.col] = p;
  }
  const had = document.activeElement && document.activeElement.closest && document.activeElement.closest(".farmPlot");
  field.textContent = "";
  for (let r = 0; r < 6; r++) {
    const row = el("div", "farmRow");
    row.setAttribute("role", "row");
    for (let c = 0; c < 4; c++) {
      const cell = el("div", "farmCell");
      cell.setAttribute("role", "gridcell");
      cell.dataset.col = String(c);
      cell.dataset.row = String(r);
      cell.append(plotButton(plotInfo(byCell[r + "," + c])));
      row.append(cell);
    }
    field.append(row);
  }
  if (had) {
    const again = field.querySelector('[data-plot="' + focusPlot + '"]');
    if (again) /** @type {HTMLElement} */ (again).focus();
  }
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
const cropOf = (id) => ctx.state().rows.crops.find((c) => c.id === id) || { id, name: id };
function tap(n) {
  const s = ctx.state();
  if (!s || !s.ready) return;
  focusPlot = n;
  const info = plotInfo(n);
  if (busy.has(n)) return;
  if (held) return useHeld(n, info);
  if (info.state === "sale") return showPanel("shop");
  if (info.state === "locked") return sayInFarm(info.label.replace(/^Plot \d+: /, "This plot comes ").replace("From level", "at level") + ".");
  if (info.state === "empty") return pick(n);
  if (info.state === "ripe") return queue("harvest", null, n);
  if (info.needs && info.needs.length) return queue("tend", null, n);
  sayInFarm(info.crop.name + ": " + info.stage + ", " + info.label.split(", ").slice(2).join(", ") + ".");
}
// (the seed picker: your seed bag, the last seed first; "Buy seeds" when it's empty)
function pick(n) {
  const picker = dialog.querySelector(".farmPicker");
  const s = ctx.state();
  const holding = n === null; // (the Seeds tool: choose the seeds to hold)
  const words = holding ? "Hold seeds:" : "Plant in plot " + (n + 1) + ":";
  picker.textContent = "";
  picker.hidden = false;
  picker.setAttribute("role", "group");
  picker.setAttribute("aria-label", words.replace(":", ""));
  picker.append(el("span", "farmPickerTitle", words));
  const seeds = Object.entries(s.data.items).filter(([k, c]) => k.startsWith("seed.") && c > 0).map(([k, c]) => ({ crop: cropOf(k.slice(5)), count: c }));
  seeds.sort((a, b) => Number(b.crop.id === lastSeed) - Number(a.crop.id === lastSeed) || (a.crop.sort || 0) - (b.crop.sort || 0));
  for (const { crop, count } of seeds) {
    const b = el("button", "farmSeed");
    b.type = "button";
    b.dataset.seed = crop.id;
    b.append(el("span", "farmPic"), el("span", "", crop.name + " × " + count));
    b.querySelector(".farmPic").dataset.stage = "ripe";
    b.querySelector(".farmPic").dataset.kind = crop.kind || "veg";
    if (ctx.paint) ctx.paint(b.querySelector(".farmPic"), crop.id, "ripe");
    b.setAttribute("aria-label", "Plant " + crop.name.toLowerCase() + " (" + count + " seeds, " + crop.label + ")");
    if (crop.level > ctx.state().data.farm.level) {
      // (seeds you can't plant yet (a reward ahead of your level): shown, waiting)
      b.disabled = true;
      b.append(el("span", "farmItemPrice", " · from level " + crop.level));
      b.setAttribute("aria-label", crop.name + " seeds: from level " + crop.level);
    }
    b.addEventListener("click", () => {
      picker.hidden = true;
      lastSeed = crop.id;
      if (holding) {
        hold({ what: "plant", crop: crop.id });
        const tool = dialog && dialog.querySelector('[data-tool="plant"]');
        if (tool) /** @type {HTMLElement} */ (tool).focus();
      } else {
        queue("plant", crop.id, n);
        const back = dialog && dialog.querySelector('.farmPlot[data-plot="' + n + '"]');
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
      if (ctx.openPanel) ctx.openPanel("shop");
      else sayInFarm("Buy seeds in the Shop.");
    });
    picker.append(el("span", "", "Your seed bag is empty. "), buy);
  }
  const cancel = el("button", "farmCancel", "Cancel");
  cancel.type = "button";
  cancel.addEventListener("click", () => {
    picker.hidden = true;
    const back = dialog.querySelector(holding ? '[data-tool="plant"]' : '.farmPlot[data-plot="' + n + '"]');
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
  // (digging up crops that have sprouted: asked first, as their seeds don't come back)
  const sprouted = p.what === "dig" ? p.plots.filter((n) => plotInfo(n).stage && plotInfo(n).stage !== "seed") : [];
  if (sprouted.length) {
    const one = plotInfo(sprouted[0]).crop.name.toLowerCase();
    const ok = await ctx.askYesNo(sprouted.length === 1 ? "Dig up the " + one + "?" : "Dig up " + sprouted.length + " crops?", "Seeds come back only before they sprout.");
    if (!ok) {
      p.plots.forEach((n) => busy.delete(n));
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
// (what happened, in words: said in the live region)
function report(p, a) {
  const G = ctx.G;
  const done = (a && a.done) || [];
  const said = [];
  if (p.what === "plant" && done.length) said.push("Planted " + done.length + " × " + cropOf(p.crop).name + ".");
  if (p.what === "harvest" && done.length) {
    const by = {};
    let xp = 0;
    for (const x of done) (by[x.crop] = (by[x.crop] || 0) + x.fruit), (xp += Number(x.xp || 0));
    said.push("Harvested " + Object.entries(by).map(([id, n]) => n + " × " + cropOf(id).name).join(", ") + " (+" + Math.round(xp * 100) / 100 + " XP).");
    const lost = done.reduce((n, x) => n + (x.lost || 0), 0);
    if (lost) said.push(lost + " lost to weeds, bugs or dry soil: tend crops while they grow.");
  }
  if (p.what === "tend" && done.length) said.push("Tended " + done.length + (done.length === 1 ? " plot." : " plots."));
  if (p.what === "dig" && done.length) said.push(done.every((x) => x.seed) ? "Dug up: the seed's back in your bag." : "Dug up.");
  if (p.what === "feed" && done.length) said.push("Fertilised: " + done.map((x) => G.readyIn(x.skip * 1000).replace("in ", "")).join(", ") + " sooner.");
  for (const x of (a && a.skipped) || []) said.push("Plot " + (x.plot + 1) + ": " + x.why + ".");
  for (const l of (a && a.levels) || []) said.push("Level " + l.level + "! +" + G.full(l.gold) + " farm gold, +" + l.gems + " gems.");
  if (said.length) sayInFarm(said.join(" "));
  if (a && a.levels && a.levels.length) levelUp(a.levels);
}

// ----- The tools: hold one, then tap or drag across plots -----
function hold(tool) {
  held = tool;
  if (!dialog) return;
  dialog.querySelector(".farmField").classList.toggle("holding", Boolean(held));
  drawTools(dialog.querySelector(".farmTools"));
  if (held) {
    const what = held.what === "plant" ? cropOf(held.crop).name + " seeds: tap or drag across empty plots" : held.what === "dig" ? "the trowel: tap or drag across crops to dig them up" : "fertiliser: tap growing crops";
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
}
// (a drag with a tool: every plot it crosses, once)
function dragStart(event) {
  if (!held) return;
  const b = event.target.closest && event.target.closest(".farmPlot");
  if (!b) return;
  dragging = new Set([Number(b.dataset.plot)]);
  try {
    event.currentTarget.setPointerCapture(event.pointerId);
  } catch (problem) {
    // (no capture: the drag still works over the plots)
  }
  tap(Number(b.dataset.plot));
}
function dragMove(event) {
  if (!dragging || !held) return;
  const under = document.elementFromPoint(event.clientX, event.clientY);
  const b = /** @type {HTMLElement | null} */ (under && under.closest ? under.closest(".farmPlot") : null);
  if (!b || !dialog || !dialog.contains(b)) return;
  const n = Number(b.dataset.plot);
  if (dragging.has(n)) return;
  dragging.add(n);
  tap(n);
}
function dragEnd() {
  dragging = null;
}
// (Tend all and Harvest all: one call each)
function allWhere(test) {
  const out = [];
  for (let n = 0; n < 24; n++) if (!busy.has(n) && test(plotInfo(n))) out.push(n);
  return out;
}
function tendAll() {
  if (!ctx.state() || !ctx.state().ready) return;
  const plots = allWhere((i) => i.state === "growing" && i.needs && i.needs.length > 0);
  if (!plots.length) return sayInFarm("Nothing needs tending.");
  if (pending) flush();
  plots.forEach((n) => queue("tend", null, n));
  flush();
}
function harvestAll() {
  if (!ctx.state() || !ctx.state().ready) return;
  const plots = allWhere((i) => i.state === "ripe");
  if (!plots.length) return sayInFarm("Nothing's ripe yet.");
  if (pending) flush();
  plots.forEach((n) => queue("harvest", null, n));
  flush();
}
function toolButton(key, icon, words, run, pressed) {
  const b = el("button", "farmTool");
  b.type = "button";
  b.dataset.tool = key;
  b.append(ctx.icon(icon), el("span", "", words));
  if (pressed !== undefined) b.setAttribute("aria-pressed", String(pressed));
  b.addEventListener("click", run);
  return b;
}
function drawTools(box) {
  if (!box) return;
  const s = ctx.state();
  const had = document.activeElement && box.contains(document.activeElement) ? /** @type {HTMLElement} */ (document.activeElement).dataset.tool : null;
  box.textContent = "";
  if (!s || !s.ready) return;
  const bags = s.data.items.fertiliser || 0;
  const holding = (what) => Boolean(held && held.what === what);
  box.append(
    toolButton("plant", "sprout", holding("plant") ? cropOf(held.crop).name + " seeds" : "Seeds", () => (holding("plant") ? hold(null) : pick(null)), holding("plant")),
    toolButton("dig", "shovel", "Trowel", () => hold(holding("dig") ? null : { what: "dig" }), holding("dig")),
    toolButton("feed", "sparkle", "Fertiliser × " + bags, () => (bags || holding("feed") ? hold(holding("feed") ? null : { what: "feed" }) : sayInFarm("No fertiliser: it comes in the day's gift and from tasks.")), holding("feed")),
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
  const fresh = ctx.state().rows.crops.filter((c) => c.for_sale && c.level >= from && c.level <= last.level).map((c) => c.name);
  let card = dialog.querySelector(".farmLevelUp");
  if (!card) {
    card = el("div", "farmLevelUp");
    card.setAttribute("role", "group");
    card.setAttribute("aria-label", "Level up");
    dialog.querySelector(".farmTop").after(card);
  }
  card.textContent = "";
  const gold = levels.reduce((n, l) => n + Number(l.gold), 0);
  const gems = levels.reduce((n, l) => n + Number(l.gems), 0);
  card.append(ctx.icon("party-popper"), el("b", "", " Level " + last.level + "!"), el("span", "", " +" + ctx.G.full(gold) + " farm gold, +" + gems + " gems." + (fresh.length ? " New seeds in the Shop: " + fresh.join(", ") + "." : "")));
  const ok = el("button", "farmLevelOk", "Lovely");
  ok.type = "button";
  ok.addEventListener("click", () => card.remove());
  card.append(ok);
}

// ----- The places: the field, or a panel (panels.js) -----
const PLACES = [
  ["field", "sprout", "Field"],
  ["warehouse", "package", "Warehouse"],
  ["shop", "store", "Shop"],
  ["coins", "arrow-left-right", "Sunrise coins"],
  ["tasks", "list-checks", "Tasks"],
];
function showPanel(name) {
  panel = name && name !== "field" ? name : null;
  if (!dialog) return;
  const picker = dialog.querySelector(".farmPicker");
  if (picker) picker.hidden = true;
  if (panel && held) hold(null);
  draw();
  const now = dialog.querySelector('.farmNav [aria-pressed="true"]');
  if (now) /** @type {HTMLElement} */ (now).focus();
}
function drawNav(nav) {
  nav.textContent = "";
  for (const [key, icon, words] of PLACES) {
    const b = el("button", "farmPlace");
    b.type = "button";
    b.dataset.place = key;
    b.setAttribute("aria-pressed", String((panel || "field") === key));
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
    b.addEventListener("click", () => showPanel(key));
    nav.append(b);
  }
}

// (the timers' redraw: the field's times and stages and the top bar, only while the field shows)
function refreshField() {
  const farm = ctx.state();
  if (!dialog || !farm || !farm.ready || panel) return;
  drawStats(dialog.querySelector(".farmStats"));
  drawField(dialog.querySelector(".farmField"));
}

// Draws the window from the farm state
function draw() {
  const farm = ctx.state() || {};
  const note = dialog.querySelector(".farmNote");
  const field = dialog.querySelector(".farmField");
  const stats = dialog.querySelector(".farmStats");
  const nav = dialog.querySelector(".farmNav");
  const tools = dialog.querySelector(".farmTools");
  const box = dialog.querySelector(".farmPanel");
  note.textContent = "";
  note.removeAttribute("role");
  if (farm.problem || !farm.ready) {
    note.textContent = farm.problem || "Loading your farm…";
    if (farm.problem) note.setAttribute("role", "alert");
    field.hidden = true;
    box.hidden = true;
    nav.textContent = "";
    tools.textContent = "";
    stats.textContent = "";
    return;
  }
  drawStats(stats);
  drawNav(nav);
  // (no level, clear place for the field by the cottage: what to do)
  if (farm.noRoom) note.textContent = "Your farm's field needs a level, clear space about 6 × 7 m near your cottage. Make room in Build: when you're back to playing, it will appear.";
  field.hidden = Boolean(panel);
  tools.hidden = Boolean(panel);
  box.hidden = !panel;
  if (panel) {
    drawPanel(panel, box, ctx, sayInFarm, () => dialog && draw());
    return;
  }
  drawTools(tools);
  drawField(field);
}

// (said in the window's live region, politely: focus stays where it is)
export function sayInFarm(words) {
  const said = dialog && dialog.querySelector(".farmSaid");
  if (said) said.textContent = words;
}

export function openFarm(context) {
  ctx = context;
  ctx.openPanel = showPanel;
  ctx.levelUp = levelUp;
  if (!dialog) {
    // (a new window: nothing left over from the last one)
    busy.clear();
    if (pending) clearTimeout(pending.timer);
    pending = null;
    held = null;
    panel = null;
    dialog = make();
  }
  draw();
  if (!dialog.open) /** @type {HTMLDialogElement} */ (dialog).showModal();
}

export function closeFarm() {
  if (dialog && dialog.open) /** @type {HTMLDialogElement} */ (dialog).close();
}

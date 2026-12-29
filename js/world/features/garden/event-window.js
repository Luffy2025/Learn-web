// Sunrise World: the farm window's Event place (stage 7c1: docs/design/GARDEN_FARM_PRD.md, "The contract: stage 7c";
// update 76): an event on a fixed calendar, back every year (Lunar New Year first). Shown while it's on, from 14 days
// before (never a countdown, nothing outside the farm), and after it while a step waits to be claimed. Its banner, name
// and dates; its two crops (their seeds bought here while it's on, priced by your level); your red lanterns (earned in
// all, held); the ten steps (Claim, one or all); the stall (red lanterns for things, asked first); the end's rules. Below
// its level: only "from level 5". Every change is the server's; drawn from the farm's `event` and the rows.
//   eventPanel(box, ctx, kit): fills box; kit: { button, say, run } (the panels' own, so a call waits and focus comes back)

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
};
const MONTH = (day) => {
  const [, m, d] = String(day).split("-").map(Number);
  return d + " " + ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][m - 1];
};

export function eventPanel(box, ctx, kit) {
  const { button, run } = kit;
  const G = ctx.G;
  const s = ctx.state();
  const d = s.data;
  const rows = s.rows;
  const ev = d.event;
  if (!ev) {
    box.append(el("p", "farmAbout", "No event on now. Events come back every year: the next is shown here two weeks before it starts."));
    return;
  }
  const level = d.farm.level;
  const lv = rows.levels.find((l) => l.level === level) || rows.levels[0];
  // (stage 7f: the year's own banner, its animal's (update 83); a picture that won't load, or a server before it: the
  // event's first one)
  const first = ctx.picture ? ctx.picture("event_" + ev.kind + ".webp") : null;
  const src = ev.animal && ctx.picture ? ctx.picture("event_" + ev.kind + "_" + ev.animal + ".webp") : first;
  if (src) {
    const img = /** @type {HTMLImageElement} */ (el("img", "farmEventBanner"));
    img.dataset.animal = ev.animal || "";
    img.onerror = () => {
      if (!first || img.src.endsWith(first)) return;
      img.onerror = null;
      img.src = first;
    };
    img.src = src;
    img.alt = ""; // (its words say what it is: the picture is for the eye)
    img.width = 720;
    img.height = 240;
    img.decoding = "async";
    box.append(img);
  }
  box.append(el("h4", "farmEventName", ev.name + ": " + G.eventDates(ev.first_day, ev.last_day)));
  const when = ev.state === "on" ? "On now, till " + MONTH(ev.last_day) + "." : ev.state === "coming" ? "Coming soon." : "Over for this year: the steps you reached are still yours to claim.";
  box.append(el("p", "farmEventWhen", when + " Back every year."));
  const yl = G.yearLine(ev);
  if (yl) box.append(el("p", "farmEventYear", yl)); // (stage 7f: "2028 is the year of the monkey.")
  if (!ev.open) {
    box.append(el("p", "farmAbout", ev.name + ": from level " + ev.level + "."));
    return;
  }
  // ----- its crops: planted only while it's on; their seeds here, by your level -----
  // (stage 7c2a: a premium plant only once its premium step's unlocked it (yours for good))
  const crops = G.eventCropsOf(rows, ev.kind).filter((c) => !c.premium || (ev.unlocked || []).includes(c.id));
  if (ev.state !== "ended" && crops.length) {
    box.append(el("h4", "", "Its crops"));
    box.append(el("p", "farmAbout", ev.state === "on" ? "Plant them while it's on: each harvest gives red lanterns as well as its fruit." : "Their seeds come on " + MONTH(ev.first_day) + ": each harvest gives red lanterns as well as its fruit."));
    const gold = Number((d.wallet && d.wallet.gold) || 0);
    const list = el("div", "farmList");
    for (const c of crops) {
      const price = G.eventPriceOf(rows, c, level);
      const row = el("div", "farmRowItem farmEventCrop");
      row.dataset.crop = c.id;
      const p = el("span", "farmPic");
      p.dataset.stage = "ripe";
      p.dataset.kind = c.kind || "veg";
      p.dataset.crop = c.id;
      if (ctx.paint) ctx.paint(p, c.id, "ripe");
      const about = el("span", "farmItemAbout");
      const have = Number((d.items && d.items["seed." + c.id]) || 0);
      about.append(el("b", "", c.name), document.createTextNode(" · " + c.label + " · " + c.lanterns + (Number(c.lanterns) === 1 ? " red lantern" : " red lanterns") + " a crop · sells for " + G.full(price.sell) + " each · " + G.full(price.seed) + " farm gold a seed" + (ev.state === "on" ? " · you have " + have : "")));
      row.append(p, about);
      if (ev.state === "on") {
        const buys = el("div", "farmBuyButtons");
        for (const n of [1, 5, 10]) {
          const b = button("Buy " + n, () => run(() => ctx.buy(c.id, n), "Bought " + n + " " + G.seedWord(c.id) + (n === 1 ? " seed" : " seeds") + ": " + (n === 1 ? "it's" : "they're") + " with your seeds."), "farmBuy farmEventSeed");
          b.dataset.n = String(n);
          b.disabled = price.seed * n > gold;
          b.setAttribute("aria-label", "Buy " + n + " " + G.seedWord(c.id) + (n === 1 ? " seed" : " seeds") + " for " + G.full(price.seed * n) + " farm gold");
          buys.append(b);
        }
        row.append(buys);
      }
      list.append(row);
    }
    box.append(list);
  }
  // ----- your red lanterns -----
  const held = Number(ev.held || 0);
  box.append(el("p", "farmEventLanterns", "Red lanterns: " + G.full(Number(ev.earned || 0)) + " earned in all" + (ev.state === "ended" ? "" : " · " + G.full(held) + " to spend at the stall") + "."));
  // ----- the steps -----
  const steps = G.eventSteps(rows, ev);
  const prem = G.hasPremium(ev, rows); // (stage 7c2a: the premium side: each step's second reward)
  const pOf = (x) => (prem ? G.premiumStep(rows, ev, x) : { list: [], claimed: false, ready: false });
  const ready = steps.filter((x) => (x.reached && !x.claimed) || pOf(x).ready);
  const next = steps.find((x) => !x.reached);
  box.append(el("h4", "", "Steps"));
  box.append(el("p", "farmAbout", "Each step comes with red lanterns earned in all (spending them never takes a step back)." + (ev.state === "ended" ? "" : next ? " Next: step " + next.step + ", " + G.full(next.lanterns - Number(ev.earned || 0)) + " more red lanterns." : " Every step reached!")));
  if (prem) premiumPart(box, ctx, kit, ev, rows);
  if (ready.length > 1) {
    const all = button("Claim all " + ready.length, () => run(() => ctx.eventClaim(ev.id, null), (a) => claimWords(a, G, lv, rows)), "primary farmEventClaimAll");
    box.append(all);
  }
  const list = el("div", "farmList farmEventSteps");
  const lastStep = steps.length ? steps[steps.length - 1].step : 0;
  // (stage 7f: the last step's words with the year's lantern: "(yours already)" when it's had)
  const stepWords = (x) => G.eventStepWords(x, lv.task_gold, rows) + (x.step === lastStep && ev.thing ? " and " + G.eventStepWords({ what: "thing", item: ev.thing }, lv.task_gold, rows) + (ev.thing_had && !x.claimed ? " (yours already)" : "") : "");
  for (const x of steps) {
    const row = el("div", "farmRowItem farmEventStep" + (x.claimed ? " farmEventStepGot" : x.reached ? " farmEventStepReady" : ""));
    row.dataset.item = "step:" + x.step;
    const about = el("span", "farmItemAbout");
    about.append(el("b", "", "Step " + x.step), document.createTextNode(" · " + G.full(x.lanterns) + " red lanterns · " + stepWords(x) + (x.claimed ? " · Claimed" : "")));
    // (stage 7c2a: its premium reward, in words: "Premium" (never greyed); yours already; claimed)
    const ps = pOf(x);
    if (ps.list.length) {
      const had = ps.list.every((q) => (ev.premium_had || []).includes(q.item));
      const pw = el("span", "farmEventPremium" + (ev.premium ? " farmEventPremiumOn" : ""));
      pw.append(el("b", "", "Premium: "), document.createTextNode(ps.list.map((q) => G.premiumWords(q, rows)).join(" and ") + (ps.claimed ? " · Claimed" : had && !ev.premium ? " · Yours already" : ev.premium && x.reached && ps.waiting ? " · Ready once you have the paddock" : "")));
      about.append(pw);
    }
    row.append(about);
    if ((x.reached && !x.claimed) || ps.ready) {
      const named = "Claim step " + x.step + ": " + [!x.claimed ? stepWords(x) : "", ps.ready ? ps.list.map((q) => G.premiumWords(q, rows)).join(" and ") : ""].filter(Boolean).join(" and ");
      const b = button("Claim", () => run(() => ctx.eventClaim(ev.id, x.step), (a) => claimWords(a, G, lv, rows)), "primary farmEventClaim");
      b.setAttribute("aria-label", named);
      b.title = named;
      row.append(b);
    }
    list.append(row);
  }
  box.append(list);
  // ----- the stall: while it's on, as often as you have red lanterns (the post once) -----
  if (ev.state === "on") {
    box.append(el("h4", "", "The stall"));
    const wares = ((rows.eventWares || []).filter((w) => w.kind === ev.kind && w.what !== "zodiac")).sort((a, b) => a.sort - b.sort);
    const stall = el("div", "farmList farmEventStall");
    for (const w of wares) {
      const mine = w.once && (ev.bought || []).includes(w.ware);
      const row = el("div", "farmRowItem farmEventWare");
      row.dataset.item = "ware:" + w.ware;
      const about = el("span", "farmItemAbout");
      about.append(el("b", "", w.name), document.createTextNode(" · " + (mine ? "Yours: it's in Build" : G.full(Number(w.lanterns)) + " red lanterns" + (w.once ? " · once" : ""))));
      row.append(about);
      if (!mine) {
        const b = button("Buy", async () => {
          const ok = await ctx.askYesNo("Buy " + w.name.replace(/^A /, "a ").replace(/^(\d)/, "$1") + " for " + G.full(Number(w.lanterns)) + " red lanterns?", { words: "You'll have " + G.full(held - Number(w.lanterns)) + " red lanterns left to spend. Your steps stay as they are.", yes: "Buy it", no: "Not now" });
          if (!ok) return;
          await run(() => ctx.eventBuy(w.ware), (a) => boughtWords(a, G));
        }, "primary farmEventBuy");
        b.disabled = held < Number(w.lanterns);
        b.setAttribute("aria-label", "Buy " + w.name.replace(/^A /, "a ") + " for " + G.full(Number(w.lanterns)) + " red lanterns");
        row.append(b);
      }
      stall.append(row);
    }
    // (stage 7f, the product owner: each earlier year's lantern you haven't, once each, the newest first)
    const zw = (rows.eventWares || []).find((w) => w.kind === ev.kind && w.what === "zodiac");
    for (const l of zw ? ev.lanterns_left || [] : []) {
      const name = "the " + l.animal + " lantern";
      const price = Number(zw.lanterns);
      const row = el("div", "farmRowItem farmEventWare farmEventLantern");
      row.dataset.item = "ware:zodiac:" + l.id;
      const about = el("span", "farmItemAbout");
      about.append(el("b", "", "The " + l.animal + " lantern"), document.createTextNode(" · from " + l.year + " · " + G.full(price) + " red lanterns · once"));
      row.append(about);
      const b = button("Buy", async () => {
        const ok = await ctx.askYesNo("Buy " + name + " for " + G.full(price) + " red lanterns?", { words: "You'll have " + G.full(held - price) + " red lanterns left to spend. Your steps stay as they are.", yes: "Buy it", no: "Not now" });
        if (!ok) return;
        await run(() => ctx.eventBuy("zodiac:" + l.id), (a) => boughtWords(a, G));
      }, "primary farmEventBuy");
      b.disabled = held < price;
      b.setAttribute("aria-label", "Buy " + name + " from " + l.year + " for " + G.full(price) + " red lanterns");
      row.append(b);
      stall.append(row);
    }
    box.append(stall);
  }
  box.append(el("p", "farmAbout farmEventRules", "Red lanterns only come from harvesting its crops: never from gems or fast fertiliser. When it ends, the red lanterns you haven't spent and its seeds still in your bag turn into farm gold; crops still growing stay, their red lanterns paid in farm gold. Its seeds and stall come back next year."));
}

// (a claim's words: "Step 3: 27,000 farm gold." / "Steps 1 and 2: 6 carrot seeds, 3 bags of fertiliser.")
// (stage 7c2a: the premium side: what it is and its price; Get it (asked first: what you'd get new, what you'll have
// left); bought; short of gems (no route to buy, no nag); not ready for players till every row's there)
function premiumPart(box, ctx, kit, ev, rows) {
  const G = ctx.G;
  const gems = Number((ctx.state().data.wallet && ctx.state().data.wallet.gems) || 0);
  const all = G.premiumOf(rows, ev);
  const fresh = Number(ev.premium_new || 0);
  const line = el("p", "farmAbout farmEventPremiumLine");
  line.dataset.item = "premium";
  if (ev.premium) line.textContent = "The premium side is yours this year: its rewards come with the same steps.";
  else if (!fresh) line.textContent = "You have every premium thing already.";
  else if (ev.state === "ended") line.textContent = "The premium side came with the event: it's back next year.";
  else if (!ev.premium_ready) line.textContent = "The premium side isn't ready yet: it comes before the event.";
  else if (ev.state !== "on") line.textContent = "The premium side: " + G.PREMIUM_GEMS + " gems while it's on, for " + fresh + (fresh === 1 ? " more thing" : " more things") + " on its steps.";
  else {
    line.textContent = "The premium side: " + G.PREMIUM_GEMS + " gems for " + fresh + (fresh === 1 ? " more thing" : " more things") + " on steps 2 to 10, reached by the same red lanterns. Gems never buy steps." + (gems < G.PREMIUM_GEMS ? " You have " + G.full(gems) + " gems; it's " + G.PREMIUM_GEMS + "." : "");
    const b = kit.button("Get the premium side", async () => {
      const had = all.length - fresh;
      const ok = await ctx.askYesNo("Get " + ev.name + "'s premium side for " + G.PREMIUM_GEMS + " gems?", { words: "You'll get " + fresh + (fresh === 1 ? " new thing" : " new things") + (had ? ": you have the other " + had : "") + ". You'll have " + G.full(gems - G.PREMIUM_GEMS) + " gems left. Gems never buy steps: the same red lanterns reach them, and every step you've reached gives its premium reward now.", yes: "Get it", no: "Not now" });
      if (!ok) return;
      await kit.run(() => ctx.eventPremiumBuy(ev.id), "The premium side is yours: claim each step's premium reward as you reach it.");
    }, "primary farmEventPremiumBuy");
    b.disabled = gems < G.PREMIUM_GEMS;
    line.append(document.createTextNode(" "), b);
  }
  box.append(line);
}
function claimWords(a, G, lv, rows) {
  const got = (a && a.claimed) || [];
  if (!got.length) return "Claimed.";
  const words = got.map((x) => (x.premium ? "premium: " + G.premiumWords(x, rows) + (x.had ? " (yours already)" : "") : x.what === "seeds" && x.crop ? x.n + " " + G.seedWord(x.crop) + " seeds" : G.eventStepWords(x, lv.task_gold, rows) + (x.had ? " (yours already)" : ""))); // (stage 7f: the border or lantern had: said so)
  const names = [...new Set(got.map((x) => x.step))];
  const head = names.length === 1 ? "Step " + names[0] : "Steps " + names.slice(0, -1).join(", ") + " and " + names[names.length - 1];
  const fresh = got.filter((x) => !x.had);
  const where = [fresh.some((x) => (x.what === "deco" && !x.premium) || (x.premium && x.what === "field")) ? "It's in the Shop's Field tab: choose it there to show it." : "", fresh.some((x) => x.premium && x.what === "coat") ? "Put the coat on one of your sheep in the ranch." : "", fresh.some((x) => x.premium && x.what === "thing") ? "The lion's in Build now." : "", fresh.some((x) => !x.premium && x.what === "thing") ? "The lantern's in Build now." : "", fresh.some((x) => x.premium && x.what === "crop") ? "Its seeds are with the event's crops here." : ""].filter(Boolean);
  const list = words.length > 1 ? words.slice(0, -1).join(", ") + " and " + words[words.length - 1] : words[0]; // (stage 7f: "… and the goat lantern for Build")
  return head + ": " + list + "." + (where.length ? " " + where.join(" ") : "");
}
function boughtWords(a, G) {
  const b = a && a.bought;
  if (!b) return "Bought.";
  if (b.ware === "rare" && b.crop) return "A rare " + G.seedWord(b.crop) + " seed: it's with your seeds.";
  if (b.ware === "post") return "The red lantern post is yours: it's in Build.";
  if (/^zodiac:/.test(b.ware)) return b.name + " is yours: it's in Build."; // (stage 7f)
  return "Bought: " + b.name.replace(/^A /, "a ") + ".";
}

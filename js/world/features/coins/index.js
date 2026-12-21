// Sunrise World's feature: coins (the coin pill), quests and the shop (the
// coins window: Quests, Shop, History; the Shop side button), and the quest
// list under the little map. The data is the core's (game.owned: coins, what
// you own, prices); the server counts and pays: this only shows.

let game = null; // (the game: set up once)
// (what these functions keep on themselves between calls)
worldQuestCard.ready = undefined;
const app = () => game.app;

// ----- Coins: quests and the shop (update 31) -----
// The server counts and pays: the app only shows. (If update 31 isn't on
// the server yet, there are no coins, and everything is free, as before.)
// (game.coinData: { coins, owned: Set, shop, board }: World's state, kept by the
// core: js/world/core/owned.js, game.owned; the old name: core/compat.js)
let coinsProblemSaid = false; // (said once a visit to World)
async function worldLoadCoins() {
  await game.owned.load();
  // (coins couldn't load (not update 31 missing: a real error): said, once, so it can be told and fixed)
  const problem = game.owned.problem;
  if (problem && !coinsProblemSaid && !/could not find the function|does not exist|schema cache/i.test(String(problem.message || problem))) {
    coinsProblemSaid = true;
    app().say("Coins couldn't load: " + (app().friendlyError ? app().friendlyError(problem) : String(problem.message || problem)), false, true);
  }
  worldShowCoins();
  game.ui.refresh(game); // (the Shop button: shown once there are coins)
  game.emit("owned:changed", {}); // (your coins and things: Build's tray shows its locks again)
}
async function worldRefreshQuests() {
  if (await game.owned.refreshQuests()) worldShowCoins();
}
function worldShowCoins() {
  const pill = document.getElementById("worldCoins");
  if (!pill) return;
  pill.hidden = !game.coinData || Boolean((Boolean(game.map) && game.session !== "own")); // (your coins: at home)
  if (!game.coinData) return;
  pill.querySelector(".worldCoinsNumber").textContent = String(game.coinData.coins);
  worldQuestCard();
  const ready = game.owned.questsReady();
  const dot = pill.querySelector(".worldCoinsDot");
  dot.hidden = !ready;
  dot.textContent = String(ready);
  pill.setAttribute("aria-label", game.coinData.coins + " coins" + (ready ? ", " + ready + " quest" + (ready > 1 ? "s" : "") + " ready to collect" : "") + ". Quests and the shop");
  const open = document.getElementById("worldCoinsDialog");
  if (open && /** @type {HTMLDialogElement} */ (open).open) open.querySelector(".worldCoinsTitle").textContent = game.coinData.coins + " coins";
}
// Buy something (asks first). The server checks the price and your coins.
async function worldBuy(id) {
  const item = game.owned.item(id);
  if (!item || !game.coinData) return false;
  if (game.coinData.coins < item.price) {
    await app().tellUser("Not enough coins yet", { words: item.name + " costs " + item.price + " coins, and you have " + game.coinData.coins + ". Do quests to get more (the coin button)." });
    return false;
  }
  if (!(await app().askYesNo("Buy " + item.name + "?", { words: "It costs " + item.price + " coins (you have " + game.coinData.coins + ").", yes: "Buy it" }))) return false;
  try {
    game.owned.setCoins(await app().Server.buyItem(id));
    game.coinData.owned.add(id);
    worldShowCoins();
    game.emit("owned:changed", {});
    return true;
  } catch (problem) {
    await app().tellUser("Couldn't buy it", { words: app().friendlyError(problem) });
    // (the server knows best: ask it again)
    worldLoadCoins();
    return false;
  }
}
async function worldClaim(id) {
  try {
    game.owned.setCoins(await app().Server.claimQuest(id));
  } catch (problem) {
    app().say(app().friendlyError(problem), false, true);
    setTimeout(() => app().say(""), 4000);
  }
  await worldRefreshQuests();
}

// The coins window: Quests, Shop, History
function worldOpenCoins(tab, focusId) {
  if (!game.coinData) return;
  let dialog = document.getElementById("worldCoinsDialog");
  if (dialog) dialog.remove();
  dialog = document.createElement("dialog");
  dialog.id = "worldCoinsDialog";
  const h = document.createElement("h3");
  h.className = "worldCoinsHead";
  const title = document.createElement("span");
  title.className = "worldCoinsTitle";
  title.textContent = game.coinData.coins + " coins";
  h.append(app().iconElement("coins"), title);
  const about = document.createElement("p");
  about.className = "makerAddAbout";
  about.textContent = "Coins are just for fun: do quests to get them, spend them in the shop. (Never real money.)";
  const tabs = document.createElement("div");
  tabs.className = "worldCoinsTabs";
  tabs.setAttribute("role", "group");
  const body = document.createElement("div");
  body.className = "worldCoinsBody";
  const show = function (name) {
    tabs.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.tab === name)));
    body.textContent = "";
    if (name === "quests") worldCoinsQuests(body);
    if (name === "shop") worldCoinsShop(body, focusId);
    if (name === "seeds") game.ask("garden").fillSeedShop(body); // (the garden's: its seeds, drawn by it)
    if (name === "history") worldCoinsHistory(body);
  };
  // (Seeds: only where there's a garden (your island, update 37 on the server))
  let garden = false;
  try {
    garden = Boolean(game.ask("garden").available());
  } catch (problem) {
    garden = false;
  }
  for (const [name, words, icon] of [["quests", "Quests", "target"], ["shop", "Shop", "package"], ["seeds", "Seeds", "sprout"], ["history", "History", "history"]]) {
    if (name === "seeds" && !garden) continue;
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.tab = name;
    b.append(app().iconElement(icon), document.createTextNode(" " + words));
    b.addEventListener("click", () => show(name));
    tabs.appendChild(b);
  }
  const close = document.createElement("div");
  close.className = "askButtons";
  const done = document.createElement("button");
  done.type = "button";
  done.className = "primary";
  done.textContent = "Close";
  done.addEventListener("click", () => /** @type {HTMLDialogElement} */ (dialog).close());
  close.appendChild(done);
  dialog.append(h, about, tabs, body, close);
  dialog.addEventListener("close", () => dialog.remove());
  document.body.appendChild(dialog);
  /** @type {HTMLDialogElement} */ (dialog).showModal();
  /** @type {any} */ (dialog).worldShow = show;
  show(tab || "quests");
  // (the newest from the server: a quest you've just finished)
  Promise.all([app().Server.myCoins(), app().Server.questBoard()])
    .then(function ([coins, board]) {
      if (!game.coinData || !dialog.isConnected) return;
      game.owned.setCoins(coins);
      game.coinData.board = board;
      worldShowCoins();
      const now = tabs.querySelector('[aria-pressed="true"]');
      if (now && now.dataset.tab === "quests") show("quests");
    })
    .catch(() => {});
}
function worldCoinsQuests(body) {
  const again = () => body.isConnected && worldCoinsQuests(body);
  body.textContent = "";
  for (const [period, heading] of [["day", "Today"], ["week", "This week"], ["once", "Once"]]) {
    const list = game.coinData.board.filter((q) => q.period === period);
    if (!list.length) continue;
    const h = document.createElement("h4");
    h.textContent = heading;
    const ul = document.createElement("ul");
    ul.className = "worldQuests";
    for (const q of list) {
      const li = document.createElement("li");
      li.dataset.quest = q.id;
      li.className = q.claimed ? "got" : q.progress >= q.goal ? "ready" : "";
      const words = document.createElement("span");
      words.className = "worldQuestWords";
      const name = document.createElement("b");
      name.textContent = q.name;
      const small = document.createElement("small");
      small.textContent = q.about;
      const bar = document.createElement("span");
      bar.className = "worldQuestBar";
      bar.setAttribute("aria-label", q.progress + " of " + q.goal);
      const fill = document.createElement("span");
      fill.style.setProperty("--done", Math.round((100 * q.progress) / q.goal) + "%");
      bar.appendChild(fill);
      const count = document.createElement("small");
      count.className = "worldQuestCount";
      count.textContent = q.progress + " / " + q.goal;
      words.append(name, small, bar, count);
      let end;
      if (q.claimed) {
        end = document.createElement("span");
        end.className = "worldQuestGot";
        end.append(app().iconElement("check"), document.createTextNode(" Got " + q.reward));
      } else if (q.progress >= q.goal) {
        end = document.createElement("button");
        end.type = "button";
        end.className = "worldClaim";
        end.append(app().iconElement("coins"), document.createTextNode(" Get " + q.reward));
        end.addEventListener("click", async function () {
          end.disabled = true;
          await worldClaim(q.id);
          again();
        });
      } else {
        end = document.createElement("span");
        end.className = "worldQuestReward";
        end.append(app().iconElement("coins"), document.createTextNode(" " + q.reward));
      }
      li.append(words, end);
      ul.appendChild(li);
    }
    body.append(h, ul);
  }
}
async function worldCoinsShop(body, focusId) {
  const again = () => body.isConnected && worldCoinsShop(body);
  body.textContent = "";
  const things = game.coinData.shop.filter((s) => s.kind === "thing");
  const outfits = game.coinData.shop.filter((s) => s.kind === "outfit");
  const section = function (heading, items, picture) {
    const h = document.createElement("h4");
    h.textContent = heading;
    const grid = document.createElement("div");
    grid.className = "worldShop";
    for (const item of items) {
      const card = document.createElement("div");
      card.className = "worldShopItem" + (game.owned.owns(item.id) ? " owned" : "") + (item.id === focusId ? " focus" : "");
      card.dataset.shop = item.id;
      const pic = picture(item);
      const name = document.createElement("b");
      name.textContent = item.name;
      const buy = document.createElement("button");
      buy.type = "button";
      if (game.owned.owns(item.id)) {
        buy.disabled = true;
        buy.append(app().iconElement("check"), document.createTextNode(" Yours"));
      } else {
        buy.append(app().iconElement("coins"), document.createTextNode(" " + item.price));
        buy.setAttribute("aria-label", "Buy " + item.name + " for " + item.price + " coins");
        buy.addEventListener("click", async function () {
          if (await worldBuy(item.id)) {
            app().say(item.kind === "thing" ? item.name + " is yours! Find it in Build (the hammer)." : item.name + " is yours! Wear it in Your look (the person button).");
            setTimeout(() => app().say(""), 5000);
          }
          again();
        });
      }
      card.append(pic, name, buy);
      grid.appendChild(card);
    }
    body.append(h, grid);
  };
  let build = null;
  try {
    build = await app().module("features/build/build.js");
  } catch (problem) {
    // (no pictures: names still)
  }
  if (!body.isConnected) return;
  section("For your island", things, function (item) {
    const img = document.createElement("img");
    img.alt = "";
    img.width = 64;
    img.height = 64;
    if (build && game.shown) app().module("render/assets.js").then((a) => a.loadRegistry(game.parts.assetsBase)).then((r) => build.pictureOf(game.shown, item.id, (r.byId[item.id] || {}).w)).then((url) => url && (img.src = url)).catch(() => {});
    return img;
  });
  section("For your avatar", outfits, function (item) {
    const dot = document.createElement("span");
    const hex = (game.parts && (game.parts.avatar.shopCapes[item.id] || game.parts.avatar.shopHats[item.id])) || "#ccc";
    dot.className = "worldShopDot" + (hex === "rainbow" ? " rainbow" : "");
    if (hex !== "rainbow") dot.style.setProperty("--swatch", hex);
    return dot;
  });
  const focus = focusId && body.querySelector('[data-shop="' + focusId + '"]');
  if (focus) focus.scrollIntoView({ block: "center" });
}
async function worldCoinsHistory(body) {
  body.textContent = "";
  let rows = [];
  try {
    rows = await app().Server.coinHistory();
  } catch (problem) {
    body.textContent = app().friendlyError(problem);
    return;
  }
  if (!body.isConnected) return;
  if (!rows.length) {
    const p = document.createElement("p");
    p.className = "makerAddAbout";
    p.textContent = "Nothing yet: your coins in and out will show here.";
    body.appendChild(p);
    return;
  }
  const ul = document.createElement("ul");
  ul.className = "worldHistory";
  for (const r of rows) {
    const li = document.createElement("li");
    const amount = document.createElement("b");
    amount.className = r.amount > 0 ? "in" : "out";
    amount.textContent = (r.amount > 0 ? "+" : "−") + Math.abs(r.amount);
    const what = document.createElement("span");
    const quest = game.coinData.board.find((q) => q.id === r.ref);
    const item = game.owned.item(r.ref);
    what.textContent = r.reason + (quest ? ": " + quest.name : item ? ": " + item.name : "");
    const when = document.createElement("small");
    when.textContent = new Date(r.at).toLocaleDateString();
    li.append(amount, what, when);
    ul.appendChild(li);
  }
  body.appendChild(ul);
}

// ----- The quest list (top left, under the little map): this island's quests, then your coin quests -----
function worldQuestCard() {
  const box = document.getElementById("worldQuests");
  if (!box) return;
  const island = game.ask("adventures").islandQuests() || [];
  const visiting = Boolean((Boolean(game.map) && game.session !== "own"));
  // (coin quests: the ones ready to collect first, then the closest to done; three at most)
  const coins = game.coinData && !visiting
    ? game.coinData.board
        .filter((q) => !q.claimed)
        .sort((a, b) => Number(b.progress >= b.goal) - Number(a.progress >= a.goal) || b.progress / b.goal - a.progress / a.goal)
        .slice(0, 3)
    : [];
  box.hidden = game.mode === "build" || (!island.length && !coins.length);
  const left = island.filter((q) => !q.done).length + coins.length;
  const head = document.getElementById("worldQuestsHead");
  // (closed or open: as you left it; on a phone it starts closed, there's not much room)
  const kept = game.device.get("quests");
  const closed = kept === "closed" || (!kept && window.matchMedia("(max-width: 599px), (max-height: 560px)").matches);
  head.textContent = "";
  const title = document.createElement("span");
  title.className = "worldQuestsTitle";
  title.textContent = "Quests (" + left + ")";
  head.append(app().iconElement("flag"), title, app().iconElement(closed ? "chevron-down" : "chevron-up"));
  head.setAttribute("aria-expanded", String(!closed));
  document.getElementById("worldQuestsBody").hidden = closed;
  if (!worldQuestCard.ready) {
    worldQuestCard.ready = true;
    head.addEventListener("click", function () {
      try {
        game.device.set("quests", document.getElementById("worldQuestsBody").hidden ? "open" : "closed");
      } catch (problem) {
        // (private browsing)
      }
      worldQuestCard();
    });
  }
  const ul = box.querySelector(".worldQuestIsland");
  ul.textContent = "";
  for (const q of island) {
    const li = document.createElement("li");
    li.className = q.done ? "done" : "";
    li.append(app().iconElement(q.done ? "circle-check" : "circle"), document.createTextNode(" " + q.text));
    ul.appendChild(li);
  }
  const mine = box.querySelector(".worldQuestCoins");
  mine.textContent = "";
  for (const q of coins) {
    const li = document.createElement("li");
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.quest = q.id;
    const ready = q.progress >= q.goal;
    b.className = ready ? "ready" : "";
    const words = document.createElement("span");
    words.className = "worldQuestWords";
    const name = document.createElement("b");
    name.textContent = q.name;
    const count = document.createElement("small");
    count.textContent = ready ? "Ready: get " + q.reward + " coins" : Math.min(q.progress, q.goal) + " / " + q.goal;
    words.append(name, count);
    b.append(app().iconElement(ready ? "circle-check" : "circle"), words);
    b.title = q.about;
    b.addEventListener("click", () => worldOpenCoins("quests"));
    li.appendChild(b);
    mine.appendChild(li);
  }
}


export default {
  name: "coins",
  setup(g) {
    game = g;
    g.ui.sideButton({ id: "worldShop", label: "Shop", title: "Shop", ariaLabel: "Shop", className: "worldSideButton", icon: "store", run: () => worldOpenCoins("shop"), order: 50, when: (g) => g.mode !== "build" && Boolean(g.coinData) && !(Boolean(g.map) && g.session !== "own") });
    g.events.on("world:saved", () => worldRefreshQuests()); // (building can finish a quest; even when your avatar couldn't load: for good, not only while it's open)
    g.events.on("quests:changed", () => worldQuestCard()); // (this island's quests: features/adventures)
    g.events.on("owned:changed", () => worldShowCoins()); // (coins changed elsewhere: a garden sale, seeds bought)
  },
  // (its own parts on the screen as they should be now: game.redraw)
  redraw() {
    worldShowCoins();
    worldQuestCard();
  },
  // (what the page and the tests ask of it: world-names.js's old names)
  load: () => worldLoadCoins(),
  refresh: () => worldRefreshQuests(),
  show: () => worldShowCoins(),
  questCard: () => worldQuestCard(),
  openCoins: (tab, focusId) => worldOpenCoins(tab, focusId),
  buy: (id) => worldBuy(id),
  claim: (id) => worldClaim(id),
};

// Sunrise World: coins, quests and the shop, the quest list and the hotbar.
// One of World's parts (js/world/world.js and the world-*.js next to it):
// ordinary scripts that share their names, loaded in order by hello.html.

// ----- Coins: quests and the shop (update 31) -----
// The server counts and pays: the app only shows. (If update 31 isn't on
// the server yet, there are no coins, and everything is free, as before.)
let worldCoins = null; // { coins, owned: Set, shop: [{ id, kind, name, price }], board: [quests] }
async function worldLoadCoins() {
  try {
    const [coins, owned, shop, board] = await Promise.all([Server.myCoins(), Server.myInventory(), Server.shopItems(), Server.questBoard()]);
    worldCoins = { coins, owned: new Set(owned), shop, board };
  } catch (problem) {
    worldCoins = null;
  }
  worldShowCoins();
  if (worldBuilder && worldShowTray.now) worldShowTray(worldShowTray.now); // (the tray's locks)
}
async function worldRefreshQuests() {
  if (!worldCoins) return;
  try {
    worldCoins.board = await Server.questBoard();
    worldShowCoins();
  } catch (problem) {
    // (next time)
  }
}
const worldShopItem = (id) => (worldCoins && worldCoins.shop.find((s) => s.id === id)) || null;
const worldOwns = (id) => !worldShopItem(id) || worldCoins.owned.has(id);
const worldQuestsReady = () => (worldCoins ? worldCoins.board.filter((q) => q.progress >= q.goal && !q.claimed).length : 0);
function worldShowCoins() {
  const pill = document.getElementById("worldCoins");
  if (!pill) return;
  pill.hidden = !worldCoins || Boolean(worldNow && worldNow.visiting); // (your coins: at home)
  if (!worldCoins) return;
  pill.querySelector(".worldCoinsNumber").textContent = String(worldCoins.coins);
  worldQuestCard();
  const ready = worldQuestsReady();
  const dot = pill.querySelector(".worldCoinsDot");
  dot.hidden = !ready;
  dot.textContent = String(ready);
  pill.setAttribute("aria-label", worldCoins.coins + " coins" + (ready ? ", " + ready + " quest" + (ready > 1 ? "s" : "") + " ready to collect" : "") + ". Quests and the shop");
  const open = document.getElementById("worldCoinsDialog");
  if (open && open.open) open.querySelector(".worldCoinsTitle").textContent = worldCoins.coins + " coins";
}
// Buy something (asks first). The server checks the price and your coins.
async function worldBuy(id) {
  const item = worldShopItem(id);
  if (!item || !worldCoins) return false;
  if (worldCoins.coins < item.price) {
    await tellUser("Not enough coins yet", { words: item.name + " costs " + item.price + " coins, and you have " + worldCoins.coins + ". Do quests to get more (the coin button)." });
    return false;
  }
  if (!(await askYesNo("Buy " + item.name + "?", { words: "It costs " + item.price + " coins (you have " + worldCoins.coins + ").", yes: "Buy it" }))) return false;
  try {
    worldCoins.coins = await Server.buyItem(id);
    worldCoins.owned.add(id);
    worldShowCoins();
    if (worldBuilder && worldShowTray.now) worldShowTray(worldShowTray.now);
    return true;
  } catch (problem) {
    await tellUser("Couldn't buy it", { words: friendlyError(problem) });
    // (the server knows best: ask it again)
    worldLoadCoins();
    return false;
  }
}
async function worldClaim(id) {
  try {
    worldCoins.coins = await Server.claimQuest(id);
  } catch (problem) {
    worldSays(friendlyError(problem), false, true);
    setTimeout(() => worldSays(""), 4000);
  }
  await worldRefreshQuests();
}

// The coins window: Quests, Shop, History
function worldOpenCoins(tab, focusId) {
  if (!worldCoins) return;
  let dialog = document.getElementById("worldCoinsDialog");
  if (dialog) dialog.remove();
  dialog = document.createElement("dialog");
  dialog.id = "worldCoinsDialog";
  const h = document.createElement("h3");
  h.className = "worldCoinsHead";
  const title = document.createElement("span");
  title.className = "worldCoinsTitle";
  title.textContent = worldCoins.coins + " coins";
  h.append(iconElement("coins"), title);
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
    if (name === "history") worldCoinsHistory(body);
  };
  for (const [name, words, icon] of [["quests", "Quests", "target"], ["shop", "Shop", "package"], ["history", "History", "history"]]) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.tab = name;
    b.append(iconElement(icon), document.createTextNode(" " + words));
    b.addEventListener("click", () => show(name));
    tabs.appendChild(b);
  }
  const close = document.createElement("div");
  close.className = "askButtons";
  const done = document.createElement("button");
  done.type = "button";
  done.className = "primary";
  done.textContent = "Close";
  done.addEventListener("click", () => dialog.close());
  close.appendChild(done);
  dialog.append(h, about, tabs, body, close);
  dialog.addEventListener("close", () => dialog.remove());
  document.body.appendChild(dialog);
  dialog.showModal();
  dialog.worldShow = show;
  show(tab || "quests");
  // (the newest from the server: a quest you've just finished)
  Promise.all([Server.myCoins(), Server.questBoard()])
    .then(function ([coins, board]) {
      if (!worldCoins || !dialog.isConnected) return;
      worldCoins.coins = coins;
      worldCoins.board = board;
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
    const list = worldCoins.board.filter((q) => q.period === period);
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
        end.append(iconElement("check"), document.createTextNode(" Got " + q.reward));
      } else if (q.progress >= q.goal) {
        end = document.createElement("button");
        end.type = "button";
        end.className = "worldClaim";
        end.append(iconElement("coins"), document.createTextNode(" Get " + q.reward));
        end.addEventListener("click", async function () {
          end.disabled = true;
          await worldClaim(q.id);
          again();
        });
      } else {
        end = document.createElement("span");
        end.className = "worldQuestReward";
        end.append(iconElement("coins"), document.createTextNode(" " + q.reward));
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
  const things = worldCoins.shop.filter((s) => s.kind === "thing");
  const outfits = worldCoins.shop.filter((s) => s.kind === "outfit");
  const section = function (heading, items, picture) {
    const h = document.createElement("h4");
    h.textContent = heading;
    const grid = document.createElement("div");
    grid.className = "worldShop";
    for (const item of items) {
      const card = document.createElement("div");
      card.className = "worldShopItem" + (worldOwns(item.id) ? " owned" : "") + (item.id === focusId ? " focus" : "");
      card.dataset.shop = item.id;
      const pic = picture(item);
      const name = document.createElement("b");
      name.textContent = item.name;
      const buy = document.createElement("button");
      buy.type = "button";
      if (worldOwns(item.id)) {
        buy.disabled = true;
        buy.append(iconElement("check"), document.createTextNode(" Yours"));
      } else {
        buy.append(iconElement("coins"), document.createTextNode(" " + item.price));
        buy.setAttribute("aria-label", "Buy " + item.name + " for " + item.price + " coins");
        buy.addEventListener("click", async function () {
          if (await worldBuy(item.id)) {
            worldSays(item.kind === "thing" ? item.name + " is yours! Find it in Build (the hammer)." : item.name + " is yours! Wear it in Your look (the person button).");
            setTimeout(() => worldSays(""), 5000);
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
    build = await worldModule("build.js");
  } catch (problem) {
    // (no pictures: names still)
  }
  if (!body.isConnected) return;
  section("For your island", things, function (item) {
    const img = document.createElement("img");
    img.alt = "";
    img.width = 64;
    img.height = 64;
    if (build && worldShown) worldModule("assets.js").then((a) => a.loadRegistry(worldParts.assetsBase)).then((r) => build.pictureOf(worldShown, item.id, (r.byId[item.id] || {}).w)).then((url) => url && (img.src = url)).catch(() => {});
    return img;
  });
  section("For your avatar", outfits, function (item) {
    const dot = document.createElement("span");
    const hex = (worldParts && (worldParts.avatar.shopCapes[item.id] || worldParts.avatar.shopHats[item.id])) || "#ccc";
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
    rows = await Server.coinHistory();
  } catch (problem) {
    body.textContent = friendlyError(problem);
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
    const quest = worldCoins.board.find((q) => q.id === r.ref);
    const item = worldShopItem(r.ref);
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
  const island = worldShowQuests.island || [];
  const visiting = Boolean(worldNow && worldNow.visiting);
  // (coin quests: the ones ready to collect first, then the closest to done; three at most)
  const coins = worldCoins && !visiting
    ? worldCoins.board
        .filter((q) => !q.claimed)
        .sort((a, b) => Number(b.progress >= b.goal) - Number(a.progress >= a.goal) || b.progress / b.goal - a.progress / a.goal)
        .slice(0, 3)
    : [];
  box.hidden = worldMode === "build" || (!island.length && !coins.length);
  const left = island.filter((q) => !q.done).length + coins.length;
  const head = document.getElementById("worldQuestsHead");
  // (closed or open: as you left it; on a phone it starts closed, there's not much room)
  const kept = localStorage.getItem("sunrise-world-quests");
  const closed = kept === "closed" || (!kept && window.matchMedia("(max-width: 599px), (max-height: 560px)").matches);
  head.textContent = "";
  const title = document.createElement("span");
  title.className = "worldQuestsTitle";
  title.textContent = "Quests (" + left + ")";
  head.append(iconElement("flag"), title, iconElement(closed ? "chevron-down" : "chevron-up"));
  head.setAttribute("aria-expanded", String(!closed));
  document.getElementById("worldQuestsBody").hidden = closed;
  if (!worldQuestCard.ready) {
    worldQuestCard.ready = true;
    head.addEventListener("click", function () {
      try {
        localStorage.setItem("sunrise-world-quests", document.getElementById("worldQuestsBody").hidden ? "open" : "closed");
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
    li.append(iconElement(q.done ? "circle-check" : "circle"), document.createTextNode(" " + q.text));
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
    b.append(iconElement(ready ? "circle-check" : "circle"), words);
    b.title = q.about;
    b.addEventListener("click", () => worldOpenCoins("quests"));
    li.appendChild(b);
    mine.appendChild(li);
  }
}

// ----- The hotbar: your things, ready to put down (tap one, or press 1 to 9) -----
// The things you last picked in Build (this device; your island and your home each have their own)
const worldHotbarFirst = {
  island: [["nature.tree", "Tree", 1], ["nature.flowers", "Flowers", 1], ["nature.bush", "Bush", 1], ["sunrise.lantern", "Garden lantern", 1], ["kit.bench", "Cosy bench", 1], ["kit.fence", "Fence", 1], ["kit.bed_tulips", "Tulip bed", 1], ["kit.bed_hydrangea", "Hydrangeas", 1], ["kit.arch_roses", "Rose arch", 1]],
  home: [["furniture.table_small", "Small table", 0.9], ["furniture.chair_A_wood", "Wood chair", 0.72], ["furniture.rug_oval_B", "Rug", 2.55], ["furniture.shelf_A_small", "Shelf", 0.85], ["furniture.bed_single_B", "Bed", 2.1], ["furniture.lamp_table", "Table lamp", 0.85], ["furniture.cactus_small_A", "Cactus", 0.42], ["furniture.pictureframe_standing_A", "Picture frame", 0.42], ["furniture.book_set", "Books", 0.66]],
};
const worldHotbarKey = () => (worldNow ? worldNow.id + (worldNow.inside ? ":home" : "") : "");
function worldHotbarList() {
  let kept = null;
  try {
    kept = (JSON.parse(localStorage.getItem("sunrise-world-hotbar") || "{}") || {})[worldHotbarKey()];
  } catch (problem) {
    kept = null;
  }
  const first = worldHotbarFirst[worldNow && worldNow.inside ? "home" : "island"].map(([id, name, w]) => ({ id, name, w }));
  const list = Array.isArray(kept) ? kept.filter((i) => i && typeof i.id === "string") : [];
  for (const i of first) if (list.length < 9 && !list.some((x) => x.id === i.id)) list.push(i);
  return list.slice(0, 9);
}
function worldHotbarRemember(item) {
  if (!item || item.shows || item.maker || item.example || !worldNow) return;
  try {
    const all = JSON.parse(localStorage.getItem("sunrise-world-hotbar") || "{}") || {};
    const list = worldHotbarList().filter((i) => i.id !== item.id);
    list.unshift({ id: item.id, name: item.name, w: item.w });
    all[worldHotbarKey()] = list.slice(0, 9);
    localStorage.setItem("sunrise-world-hotbar", JSON.stringify(all));
  } catch (problem) {
    // (private browsing)
  }
  worldHotbarShow.made = "";
  worldHotbarShow(); // (in Build on a computer: it's showing, so it changes straight away)
}
function worldHotbarShow() {
  const bar = document.getElementById("worldHotbar");
  if (!bar) return;
  const visiting = Boolean(worldNow && worldNow.visiting);
  bar.hidden = !worldShown || !worldWalk || (visiting && !worldNow.canBuild); // (in Build too, on a computer: css/world.css)
  if (bar.hidden) return;
  const list = worldHotbarList();
  const made = worldHotbarKey() + "|" + list.map((i) => i.id).join();
  if (worldHotbarShow.made === made && bar.childElementCount) return;
  worldHotbarShow.made = made;
  bar.textContent = "";
  const shown = worldShown;
  // (each thing's real size, from the models' list: so its little picture fits)
  let pictures = worldModule("assets.js")
    .then((a) => a.loadRegistry(worldParts.assetsBase))
    .then((r) => (worldHotbarShow.sizes = Object.fromEntries(r.items.map((i) => [i.id, i.w]))))
    .catch(() => null);
  list.forEach(function (item, n) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "worldSlot";
    b.dataset.item = item.id;
    b.title = item.name + " (" + (n + 1) + ")";
    b.setAttribute("aria-label", "Put down: " + item.name + " (key " + (n + 1) + ")");
    const img = document.createElement("img");
    img.alt = "";
    img.width = 48;
    img.height = 48;
    const key = document.createElement("span");
    key.className = "worldSlotKey";
    key.textContent = String(n + 1);
    b.append(img, key);
    const sale = worldShopItem(item.id);
    if (sale && !worldOwns(item.id)) b.classList.add("locked");
    b.addEventListener("click", () => worldHotbarUse(n));
    bar.appendChild(b);
    pictures = pictures.then(async function () {
      if (shown !== worldShown) return;
      try {
        const url = await (await worldModule("build.js")).pictureOf(shown, item.id, worldHotbarSize(item));
        if (url) img.src = url;
      } catch (problem) {
        // (no picture: the number still shows)
      }
    });
  });
}
// (a thing's size: as the models' list has it, like the tray; things made in code: as kept)
const worldHotbarSize = (item) => (worldHotbarShow.sizes && item.id in worldHotbarShow.sizes ? worldHotbarShow.sizes[item.id] : item.w);
// Use slot n: into Build mode with that thing picked (tap where it goes)
async function worldHotbarUse(n) {
  const item = worldHotbarList()[n];
  if (!item || !worldShown || (worldNow.visiting && !worldNow.canBuild)) return;
  if (worldShopItem(item.id) && !worldOwns(item.id)) return worldOpenCoins("shop", item.id);
  if (worldMode !== "build") await worldEnterBuild();
  if (!worldBuilder) return;
  const w = worldHotbarSize(item);
  worldBuilder.pickTray({ id: item.id, w, name: item.name });
  worldHotbarRemember(Object.assign({}, item, { w }));
}
document.addEventListener("keydown", function (e) {
  const app = document.getElementById("worldApp");
  if (!app || app.hidden || !worldShown || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  if (!/^Digit[1-9]$/.test(e.code) || document.querySelector("dialog[open]")) return;
  const t = e.target;
  if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
  e.preventDefault();
  worldHotbarUse(Number(e.code.slice(5)) - 1);
});

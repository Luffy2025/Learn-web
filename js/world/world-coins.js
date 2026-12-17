// Sunrise World: the hotbar (and the coins' old names: features/coins).
// One of World's parts (js/world/world.js and the world-*.js next to it):
// ordinary scripts that share their names, loaded in order by hello.html.

// ----- Coins: quests and the shop: the Coins feature (features/coins) -----
// (the old names, for Build, your things, the screen and the tests, until they move)
// (the rules are the core's; before World has shown anything there's no shop: nothing for sale, everything yours)
const worldShopItem = (id) => (worldGame ? worldGame.owned.item(id) : null);
const worldOwns = (id) => (worldGame ? worldGame.owned.owns(id) : true);
const worldCoinsFeature = () => (worldGame ? worldGame.feature("coins") : null);
const worldLoadCoins = async () => worldCoinsFeature() && worldCoinsFeature().load();
const worldShowCoins = () => worldCoinsFeature() && worldCoinsFeature().show();
const worldQuestCard = () => worldCoinsFeature() && worldCoinsFeature().questCard();
const worldOpenCoins = (tab, focusId) => worldCoinsFeature() && worldCoinsFeature().openCoins(tab, focusId);
const worldBuy = (id) => (worldCoinsFeature() ? worldCoinsFeature().buy(id) : false);
const worldClaim = (id) => worldCoinsFeature() && worldCoinsFeature().claim(id);

// ----- The hotbar: your things, ready to put down (tap one, or press 1 to 9) -----
// The things you last picked in Build (this device; your island and your home each have their own)
const worldHotbarFirst = {
  island: [["nature.tree", "Tree", 1], ["nature.flowers", "Flowers", 1], ["nature.bush", "Bush", 1], ["sunrise.lantern", "Garden lantern", 1], ["kit.bench", "Cosy bench", 1], ["kit.fence", "Fence", 1], ["kit.bed_tulips", "Tulip bed", 1], ["kit.bed_hydrangea", "Hydrangeas", 1], ["kit.arch_roses", "Rose arch", 1]],
  home: [["furniture.table_small", "Small table", 0.9], ["furniture.chair_A_wood", "Wood chair", 0.72], ["furniture.rug_oval_B", "Rug", 2.55], ["furniture.shelf_A_small", "Shelf", 0.85], ["furniture.bed_single_B", "Bed", 2.1], ["furniture.lamp_table", "Table lamp", 0.85], ["furniture.cactus_small_A", "Cactus", 0.42], ["furniture.pictureframe_standing_A", "Picture frame", 0.42], ["furniture.book_set", "Books", 0.66]],
};
const worldHotbarKey = () => (worldNow ? worldNow.id + (worldMap().indoor ? ":home" : "") : "");
function worldHotbarList() {
  let kept = null;
  try {
    kept = (JSON.parse(localStorage.getItem("sunrise-world-hotbar") || "{}") || {})[worldHotbarKey()];
  } catch (problem) {
    kept = null;
  }
  const first = worldHotbarFirst[worldMap().indoor ? "home" : "island"].map(([id, name, w]) => ({ id, name, w }));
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
  const visiting = Boolean(worldVisiting());
  bar.hidden = !worldShown || !worldWalk || (visiting && !worldGame.canBuild); // (in Build too, on a computer: css/world.css)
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
  if (!item || !worldShown || (worldVisiting() && !worldGame.canBuild)) return;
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

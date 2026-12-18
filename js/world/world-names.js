// Sunrise World: the old names (ordinary scripts' names from before the
// redesign), each a one-line stand-in for where it lives now: the core
// (game.screen, game.maps…) or a feature (game.feature(name)). Kept for the
// tests (docs/design/WORLD_REDESIGN_TASKS.md, Inventory: their names) and the
// previews' screens (world-island.js, world-things.js) until they move;
// nothing new uses them (docs/WORLD-ARCHITECTURE.md → Building onward).

// ----- The screen (core/screen.js) -----
const worldShow = () => worldGame.screen.show();
const worldShowStats = () => worldGame && worldGame.screen.showStats();
const worldSaveSoon = () => worldGame && worldGame.save.soon();
const worldSaveNow = async () => worldGame && (await worldGame.save.now());
window.addEventListener("pagehide", () => worldSaveNow());
document.addEventListener("visibilitychange", () => document.hidden && worldSaveNow());
// Picture quality and how far you see: the core's rules (core/settings.js)
const worldQuality = () => worldGame.device.quality();
const worldPickDistance = () => worldGame.choices.pickDistance();

// ----- Where you are: the maps (js/world/maps/, the map manager: core/maps.js) -----
// Your land (an island of 128 × 128 m, yours to change), your home, the big
// world (1 × 1 km, the same for everyone, to explore and meet people in) and
// the previews. Which one is open, and as whom you're there, is the core's:
// game.map, game.session, game.canBuild (no flags on worldNow).
const worldMap = () => (worldGame && worldGame.map) || {};
const worldAt = (id) => worldMap().id === id;
const worldVisiting = () => Boolean(worldGame && worldGame.map && worldGame.session !== "own"); // (not your own: a friend's island, the big world, a preview)
// The big world: no one's, the same for everyone; you're there as yourself, to look round
function worldGoBig() {
  if (!currentUser || !worldNow || worldMap().big) return;
  return worldGame.go("bigWorld", { world: worldGame.maps.get("bigWorld").world(), session: "visiting", canBuild: false, say: "Off to the big world…" });
}
// The nature preview (docs/SUNRISE_NATURE_ART.md, section 17): a little place
// laid out by hand, to walk round and try things in (Build works; nothing is
// saved, it's the same fresh place each time; in My Land's own look, B)
function worldGoBench() {
  if (!currentUser || !worldNow) return;
  return worldGame.go("naturePreview", { world: worldGame.maps.get("naturePreview").world(), session: "preview", canBuild: true, say: "Off to the nature preview…" });
}
// Back to your own land, from anywhere (the big world, a friend's island)
async function worldGoHome() {
  await worldFade(true);
  await openWorld();
  worldFade(false);
}
// ----- Build: the Build feature (features/build) -----
// (the old names, for the screen and the tests, until the screen moves)
const worldBuildFeature = () => (worldGame ? worldGame.feature("build") : null);
const worldModeShown = (mode) => worldBuildFeature() && worldBuildFeature().modeShown(mode);
const worldEnterBuild = () => worldBuildFeature().enter();
const worldLeaveBuild = () => worldBuildFeature().leave();
function worldShowTray(cat) {
  return worldBuildFeature().showTray(cat);
}
Object.defineProperty(worldShowTray, "now", { get: () => (worldBuildFeature() ? worldBuildFeature().trayNow : undefined) });
const worldBuildPanelSetUp = () => worldBuildFeature().panelSetUp();
const worldAddGarden = () => worldBuildFeature().addGarden();
const worldCanGarden = () => Boolean(worldBuildFeature() && worldBuildFeature().canGarden());
const worldBuildChanged = (s) => worldBuildFeature().changed(s);
const worldHotbarShow = () => worldBuildFeature() && worldBuildFeature().hotbarShow();

// ----- Coins: quests and the shop: the Coins feature (features/coins) -----
// (the old names, for Build, your things, the screen and the tests, until they move)
// (the rules are the core's; before World has shown anything there's no shop: nothing for sale, everything yours)
const worldShopItem = (id) => (worldGame ? worldGame.owned.item(id) : null);
const worldCoinsFeature = () => (worldGame ? worldGame.feature("coins") : null);
const worldLoadCoins = async () => worldCoinsFeature() && worldCoinsFeature().load();
const worldShowCoins = () => worldCoinsFeature() && worldCoinsFeature().show();
const worldQuestCard = () => worldCoinsFeature() && worldCoinsFeature().questCard();
const worldOpenCoins = (tab, focusId) => worldCoinsFeature() && worldCoinsFeature().openCoins(tab, focusId);
const worldBuy = (id) => (worldCoinsFeature() ? worldCoinsFeature().buy(id) : false);
const worldClaim = (id) => worldCoinsFeature() && worldCoinsFeature().claim(id);


// ----- Together: the Together feature (features/together) -----
// (the old names, for the screen and the tests, until the screen moves)
const worldTogetherFeature = () => (worldGame ? worldGame.feature("together") : null);
const worldJoin = () => worldTogetherFeature() && worldTogetherFeature().join();
const worldSendWhereIAm = (force, dt) => worldTogetherFeature().sendWhereIAm(force, dt);
const worldEveryoneHere = (list) => worldTogetherFeature().everyoneHere(list);
const worldEveryoneMoved = (m) => worldTogetherFeature().everyoneMoved(m);
const worldPickNear = () => worldTogetherFeature().pickNear();
const worldPickGesture = (event) => worldTogetherFeature().pickGesture(event);
const worldGesture = (id) => worldTogetherFeature().gesture(id);
const worldCleanForVisitor = (chunks, settings) => worldTogetherFeature().cleanForVisitor(chunks, settings);
const worldPickFriendWorld = () => worldTogetherFeature().pickFriendWorld();
const worldOpenVisitors = () => worldTogetherFeature().openVisitors();

// ----- Your home: the Home feature (features/home) -----
// (the old names, for the screen and the tests, until the screen moves)
const worldHomeFeature = () => (worldGame ? worldGame.feature("home") : null);
const worldGoInside = () => worldHomeFeature().goInside();
const worldGoOutside = () => worldHomeFeature().goOutside();
const worldGoRoom = (cx) => worldHomeFeature().goRoom(cx);
const worldRoomsShow = () => worldHomeFeature() && worldHomeFeature().roomsShow();
const worldAddRoom = (kindId) => worldHomeFeature().addRoom(kindId);
const worldRemoveRoom = () => worldHomeFeature().removeRoom();
const worldBuildForPlace = () => worldHomeFeature() && worldHomeFeature().buildForPlace();
const worldComfort = () => worldHomeFeature().comfort();


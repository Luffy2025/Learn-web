// Sunrise World: your Sunrise things on your island, your own models, and rules.
// One of World's parts (js/world/world.js and the world-*.js next to it):
// ordinary scripts that share their names, loaded in order by hello.html.

// ----- Your Sunrise things: the Things feature (features/things) -----
// (the old names, for the screen, Build and adventures, until they move)
let worldUseNow = null; // (the thing you're next to that you can use: the Play button)
const worldThingsFeature = () => (worldGame ? worldGame.feature("things") : null);
const worldLink = (ref, id) => worldThingsFeature().link(ref, id);
const worldLinkedItem = (id) => (worldThingsFeature() ? worldThingsFeature().linkedItem(id) : null);
const worldChooseLink = (id, current) => worldThingsFeature().chooseLink(id, current);
const worldChangeLink = () => worldThingsFeature().changeLink();
const worldPlayArcade = (use) => worldThingsFeature().playArcade(use);

// ----- Your own models: the Model Maker feature (features/model-maker) -----
const worldModelsFeature = () => (worldGame ? worldGame.feature("model-maker") : null);
const worldModels = () => worldModelsFeature().models();
const worldModelData = (id) => worldModelsFeature().modelData(id);
const worldOpenModelMaker = (editId) => worldModelsFeature().openModelMaker(editId);

// ----- Adventures: the Adventures feature (features/adventures) -----
const worldAdventuresFeature = () => (worldGame ? worldGame.feature("adventures") : null);
const worldStartAdventure = () => worldAdventuresFeature() && worldAdventuresFeature().start();
const worldStopAdventure = () => worldAdventuresFeature() && worldAdventuresFeature().stop();
const worldUseThing = (u) => worldAdventuresFeature().use(u);
const worldTalk = (name, words, buttons) => worldAdventuresFeature().talk(name, words, buttons);
const worldBanner = (words) => worldAdventuresFeature() && worldAdventuresFeature().banner(words);
const worldOpenRules = (e) => worldAdventuresFeature().openRules(e);
const worldPlaceTreasureHunt = () => worldAdventuresFeature().placeTreasureHunt();

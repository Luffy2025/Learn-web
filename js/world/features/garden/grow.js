// Sunrise World: the garden's growth sums (docs/design/CORE_GARDEN_PRD.md). Plain data, no page: tested in Node
// (tests/node/garden.mjs). The server (supabase/updates/update-37-garden.sql) does the same sums and is the one that
// counts; the page uses these only to draw a plant's stage between the server's answers, with the server's clock.
//
// A plant grows only while it's watered: a watering lasts a day. Its watered growth (`grown`, seconds) is brought up to
// date whenever someone looks or acts (no ticking): the time since it was last counted that fell inside its watering.
// Its stage is that against its kind's stages; a fruiting kind has fruit once grown; after the owner harvests, it goes
// back `regrow` seconds and fruits again when it's grown that much more.
//   plant: { grown, counted_at, watered_at, fruit, fruit_since } (times in ms, the server's clock)
//   kind: { kind: "veg" | "fruit" | "flower" | "tree", stages: [sprout, young, grown] (seconds), yield, regrow }

export const WATER_LASTS = 24 * 60 * 60; // (seconds: one watering, a day: no coming back at set times)
export const OWNERS_HOUR = 60 * 60; // (seconds after fruit ripens that only the owner may pick)
export const STAGES = ["seed", "sprout", "young", "grown"];
const fruits = (kind) => kind.kind === "fruit" || kind.kind === "tree";

// (how many seconds of [from, to] fall inside [a, b])
const overlap = (from, to, a, b) => Math.max(0, Math.min(to, b) - Math.max(from, a)) / 1000;

export function bringUpToDate(plant, kind, now) {
  const p = Object.assign({}, plant);
  const from = p.counted_at;
  const lastsTo = p.watered_at === null || p.watered_at === undefined ? -Infinity : p.watered_at + WATER_LASTS * 1000;
  const added = p.watered_at === null || p.watered_at === undefined ? 0 : overlap(from, now, p.watered_at, lastsTo);
  const before = p.grown;
  p.grown = before + added;
  p.counted_at = now;
  // (a fruiting kind ripening: its fruit, from the moment it crossed the last stage)
  const ripe = kind.stages[kind.stages.length - 1];
  if (fruits(kind) && !p.fruit && before < ripe && p.grown >= ripe) {
    p.fruit = kind.yield;
    p.fruit_since = Math.max(from, p.watered_at) + (ripe - before) * 1000;
  }
  return p;
}
export function stageOf(plant, kind) {
  let s = 0;
  kind.stages.forEach((at, i) => plant.grown >= at && (s = i + 1));
  return STAGES[s];
}
export const grown = (plant, kind) => plant.grown >= kind.stages[kind.stages.length - 1];
export const wilted = (plant, now) => plant.watered_at === null || plant.watered_at === undefined || now > plant.watered_at + WATER_LASTS * 1000;
export const wateredFor = (plant, now) => (wilted(plant, now) ? 0 : (plant.watered_at + WATER_LASTS * 1000 - now) / 1000);
export function water(plant, kind, now) {
  const p = bringUpToDate(plant, kind, now);
  p.watered_at = now;
  return p;
}
// (the owner's harvest: a fruiting kind keeps growing, back `regrow` seconds; a vegetable is gone (null))
export function afterHarvest(plant, kind, now) {
  const p = bringUpToDate(plant, kind, now);
  if (!fruits(kind) || !kind.regrow) return null;
  p.grown = kind.stages[kind.stages.length - 1] - kind.regrow;
  p.fruit = 0;
  p.fruit_since = null;
  return p;
}
// (a visitor may pick: fruit only, ripe for over the owner's hour, picking allowed, the owner keeping at least half)
export function canPick(plant, kind, now) {
  if (!fruits(kind) || !plant.fruit || !plant.fruit_since) return false;
  if (now < plant.fruit_since + OWNERS_HOUR * 1000) return false;
  return plant.fruit - 1 >= Math.ceil(kind.yield / 2);
}
// The server's clock: the page keeps how far its own clock is from the server's (from every answer's `now`)
export function clockFrom(serverNow, pageNow) {
  return serverNow - pageNow;
}

// Sunrise's Dashboard: the farm window outside World (docs/design/GARDEN_FARM_PRD.md R2, stage 3c): your farm, played in
// the same window World's Garden button opens, made from Sunrise's own services (context.js): no 3D, no World paused,
// nothing of World made. A friend's farm visits in the window as in World. world.js's Farm card loads this module only
// when it's tapped.
//   openFarmOutside(services): opens the window (one at a time: a second tap while it's open does nothing)
import { createFarm } from "./context.js";

let farm = null; // (your farm, kept while the page is: opening again reads it again)

export async function openFarmOutside(services) {
  if (document.getElementById("worldFarm")) return; // (already open: one window)
  if (!farm) farm = createFarm(services, {});
  await farm.open(null);
}

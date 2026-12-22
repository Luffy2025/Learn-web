// Sunrise's Dashboard: the farm window outside World (docs/design/GARDEN_FARM_PRD.md R2, stage 3c): your farm, played in
// the same window World's Garden button opens, made from Sunrise's own services (context.js): no 3D, no World paused,
// nothing of World made. A friend's farm visits in the window as in World. world.js's Farm card loads this module only
// when it's tapped.
//   openFarmOutside(services): opens the window (one at a time: a second tap while it's open does nothing)
import { createFarm } from "./context.js";

export async function openFarmOutside(services) {
  if (document.getElementById("worldFarm")) return; // (already open: one window)
  // (made fresh each time: whoever's signed in now, never the last child's farm on a shared tablet)
  await createFarm(services, {}).open(null);
}

// Lantern Cove's three landmarks (docs/design/lantern-cove/section-12/): the windmill on the western meadow's shoulder,
// the picnic table on the south-west knoll, the market stall at the top of Sunrise Beach. Plain data (land/: no
// drawing). In the island's drawing coordinates (u east, v south, metres from the map's north-west corner), at the spots
// Section 01 kept for them (lantern-cove.js: SPOTS), fitted to the island as built.
//   landmarkThings() → the things to put down: [{ a, u, v, r, w }]
// Only for Lantern Cove: nobody else's island changes.

const round2 = (v) => Math.round(v * 100) / 100;
// (the windmill: Section 01's spot on level turf west of the meadows, the coast 10 m further west; the game's windmill
// (10 m: render/actors.js, its hub 6.1 m up, its sails 3.4 m long, turning) with its door and sails facing east, to the
// lawn; the walk "to the windmill" (lantern-cove.js) ends at its door)
export const MILL = { at: [22, 84], r: Math.PI / 2 };
// (the picnic table: on the knoll's level crest (3 m), its length north-north-east to south-south-west so one bench
// looks south-east down to the dock and the boat (section 11))
export const PICNIC = { at: [51.5, 141.5], r: 1.06, w: 2 };
// (the stall: on dry grass at the top of Sunrise Beach, east of the flat middle and north of the walk to the beach
// (kept for Section 13); its counter turned to the south-south-east, to people coming up from the beach bench; the sand
// 4 to 5 m east of it, a walking strip of grass between)
export const STALL = { at: [156.5, 92], r: 0.6, w: 3 };

export function landmarkThings() {
  const out = [];
  /** @param {string} a @param {number} u @param {number} v @param {number} w @param {number} r */
  const put = (a, u, v, w, r) => out.push({ a, u: round2(u), v: round2(v), r: round2(r), w: round2(w) });
  put("sunrise.windmill_cove", MILL.at[0], MILL.at[1], 1, MILL.r); // (its cap terracotta, as the brief asks (21 December 2026))
  // (two low, uneven flower groups at its foot, either side of the door; the door and 1.8 m in front of it clear)
  put("nature.flowers@lavender", 23.4, 81.3, 0.8, 0.4);
  put("nature.flowers@tulip", 22.0, 81.0, 0.6, 1.9);
  put("nature.flowers@lavender", 23.9, 86.8, 0.65, 2.7);
  put("nature.flowers@tulip", 24.8, 86.2, 0.55, 0.9);
  put("garden.picnic_cove", PICNIC.at[0], PICNIC.at[1], PICNIC.w, PICNIC.r);
  put("landmark.market_stall_cove", STALL.at[0], STALL.at[1], STALL.w, STALL.r);
  // (flowers by its two back posts: behind it, the view down the beach left open)
  const back = (side, out1) => [STALL.at[0] - Math.sin(STALL.r) * out1 + side * Math.cos(STALL.r) * 1.5, STALL.at[1] - Math.cos(STALL.r) * out1 - side * Math.sin(STALL.r) * 1.5];
  const [lu, lv] = back(-1, 1.1);
  const [ru, rv] = back(1, 1.2);
  put("nature.flowers@lavender", lu, lv, 0.7, 1.2);
  put("nature.flowers@tulip", ru, rv, 0.6, 2.2);
  return out;
}

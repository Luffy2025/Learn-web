// A development link straight into Sunrise World (docs/design/CORE_DEV_TOOLS_PRD.md, R1): on your own computer only
// (localhost), hello.html?world=islandPreview&template=lantern&at=42,-47 opens World on that map, standing there
// (at: x,z in the scene's metres, as spot() gives; face: radians; maps: myLand, islandPreview, explorePreview,
// naturePreview, bigWorld).
// Read here, before server.js's setAppMode tidies the address; kept in the address (rebuilt from the checked values,
// never the link's own text) so a refresh opens it again; opened after you log in (accounts.js → openWorldLink,
// js/world/world.js). Anywhere else, or anything not right: nothing (as before).

// The maps a link may open: your land, the previews, the big world (not your home: going in the first time makes a
// room on the server)
const WORLD_LINK_MAPS = ["myLand", "islandPreview", "explorePreview", "naturePreview", "bigWorld"];

// The link in an address (search: "?world=…", host: the page's hostname), checked; or null
function worldLinkFrom(search, host) {
  if (!["localhost", "127.0.0.1", "::1", "[::1]"].includes(String(host || ""))) return null;
  let here;
  try {
    here = new URLSearchParams(String(search || ""));
  } catch (problem) {
    return null;
  }
  const world = here.get("world");
  if (!world) return null;
  const link = { world, x: null, z: null, face: null, template: null, seed: null, problem: "" };
  const number = (text) => (text !== null && /^-?\d+(\.\d+)?$/.test(text.trim()) ? Number(text) : NaN);
  if (!WORLD_LINK_MAPS.includes(world)) link.problem = "There's no World map by that name.";
  const at = here.get("at");
  if (at !== null) {
    const parts = at.split(",");
    const [x, z] = parts.map(number);
    if (parts.length !== 2 || !Number.isFinite(x) || !Number.isFinite(z) || Math.abs(x) > 5000 || Math.abs(z) > 5000) link.problem = link.problem || "The place in that World link isn't right.";
    else [link.x, link.z] = [x, z];
  }
  const face = here.get("face");
  if (face !== null) {
    const f = number(face);
    if (!Number.isFinite(f) || Math.abs(f) > 7) link.problem = link.problem || "The way to face in that World link isn't right."; // (radians, as walking uses: -7 to 7)
    else link.face = f;
  }
  const template = here.get("template");
  if (template !== null) {
    if (!["meadow", "lantern"].includes(template)) link.problem = link.problem || "That World link's island isn't one there is.";
    else link.template = template;
  }
  const seed = here.get("seed");
  if (seed !== null) {
    const s = number(seed);
    if (!Number.isInteger(s) || s < 1 || s > 4294967295) link.problem = link.problem || "That World link's island number isn't right.";
    else link.seed = s;
  }
  if ((link.template || link.seed) && world !== "islandPreview") link.problem = link.problem || "Only the island preview takes an island and a number.";
  return link;
}

// The link again as an address's part (from its checked values only), for keeping it in the address
function worldLinkQuery(link) {
  if (!link || link.problem) return "";
  const parts = ["world=" + encodeURIComponent(link.world)];
  if (link.template) parts.push("template=" + link.template);
  if (link.seed) parts.push("seed=" + link.seed);
  if (link.x !== null) parts.push("at=" + link.x + "," + link.z);
  if (link.face !== null) parts.push("face=" + link.face);
  return parts.join("&");
}

let worldLinkToOpen = typeof location !== "undefined" ? worldLinkFrom(location.search, location.hostname) : null;

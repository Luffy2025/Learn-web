// Sunrise World: the development link (docs/design/CORE_DEV_TOOLS_PRD.md R1): after logging in, a link opens its map in
// one show, standing where it says (on a cliff's top, near its edge too); leaving World drops it from the address; a bad
// link reaches the dashboard with a plain message. (Reading the address is tests/node/world-link.mjs's: here the link is
// read the same way, from a string, as the test page's own address has no link.)
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
(async () => {
  try {
    window.confirm = () => true;
    window.sunriseNoTour = true;
    localStorage.setItem("sunrise-world-follow", "off");
    const told = [];
    const realTell = tellUser;
    tellUser = async (title, o) => { told.push(title + ": " + ((o && o.words) || "")); return realTell(title, o); };
    FB.me = addUser("lin", "lin@drawlab.invalid", "password1");
    // ----- A link to Lantern Cove, on the cliff top -----
    worldLinkToOpen = worldLinkFrom("?world=islandPreview&template=lantern&at=42,-47", "localhost");
    await afterLogIn();
    check(await until(() => worldShown && worldGame.map && worldGame.map.id === "islandPreview" && worldWalk && worldShown.settled(), 120000), "the link opens Lantern Cove straight after logging in");
    check(worldShown.topAt(42, -44) > 6.5 && worldShown.entries.some((e) => e.a === "sunrise.cottage"), "the cliff is there and you can stand on it, every model loaded (its top " + worldShown.topAt(42, -44) + "; the cottage: " + worldShown.entries.some((e) => e.a === "sunrise.cottage") + ")");
    const a = worldWalk.spot();
    check(worldGame.mapOptions.template === "lantern" && Math.abs(a.x - 42) < 0.6 && Math.abs(a.z + 47) < 0.6 && a.y > 7, "standing where the link says, on the cliff's top (" + JSON.stringify(a) + ")");
    check(/world=islandPreview/.test(location.search) && /at=42,-47/.test(location.search), "the address keeps the link while you're there (" + location.search + ")");
    // ----- Near the cliff's edge (1.5 m behind its face): still on top, not moved to its foot -----
    worldLinkToOpen = worldLinkFrom("?world=islandPreview&template=lantern&at=42,-44", "localhost");
    await openWorldLink(worldLinkToOpen);
    check(await until(() => worldShown && worldShown.settled() && worldWalk.spot().z > -45, 120000), "a second link opens");
    const b = worldWalk.spot();
    check(b.y > 6.5 && Math.abs(b.z + 44) < 0.8, "1.5 m from the cliff's edge: on its top, not at its foot (" + JSON.stringify(b) + "; its top " + worldShown.topAt(42, -44) + ")");
    // ----- Leaving World: the link goes from the address -----
    await closeWorld();
    check(await until(() => !/world=/.test(location.search), 8000), "leaving World drops the link from the address (" + location.search + ")");
    // ----- A bad link: the dashboard, a plain message, never the link's words -----
    const bad = worldLinkFrom("?world=castle<b>", "localhost");
    await openWorldLink(bad);
    check(await until(() => told.length > 0, 8000) && currentScreen !== "world", "a bad link: the dashboard and a message (" + told.join(" | ") + ")");
    check(!told.join(" ").includes("castle") && !told.join(" ").includes("<b>"), "the message never repeats the link's words");
    log("DONE");
  } catch (e) {
    log("ERROR " + e.message + "\n" + e.stack);
  }
})();

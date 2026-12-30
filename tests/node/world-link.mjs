// The development link into World (js/online/worldlink.js; docs/design/CORE_DEV_TOOLS_PRD.md R1): read and checked
// right, only on localhost, and kept in the address only from its checked values. Node only, in a moment.
import { readFileSync } from "node:fs";

const code = readFileSync(new URL("../../js/online/worldlink.js", import.meta.url), "utf8");
const { worldLinkFrom, worldLinkQuery } = new Function(code + "\nreturn { worldLinkFrom, worldLinkQuery };")();
let failed = 0;
let checks = 0;
const check = (ok, what) => {
  checks++;
  if (!ok) {
    failed++;
    console.log("FAIL " + what);
  }
};
const at = (search, host = "localhost") => worldLinkFrom(search, host);

// (a good link, every part)
const good = at("?world=islandPreview&template=lantern&seed=3&at=42,-47&face=1.5");
check(good && !good.problem && good.world === "islandPreview" && good.template === "lantern" && good.seed === 3 && good.x === 42 && good.z === -47 && good.face === 1.5, "a good link is read");
check(worldLinkQuery(good) === "world=islandPreview&template=lantern&seed=3&at=42,-47&face=1.5", "it's kept in the address from its checked values");
for (const host of ["127.0.0.1", "::1", "[::1]"]) check(at("?world=myLand", host) && !at("?world=myLand", host).problem, host + " is your computer too");
// (round trip: the address it keeps reads back the same)
const back = at("?" + worldLinkQuery(good));
check(JSON.stringify(back) === JSON.stringify(good), "the kept address reads back the same link");
// (not your computer, or no link: nothing, as before)
check(at("?world=myLand", "sunrise.example.com") === null, "the live site: no link");
check(["localhost.evil.com", "192.168.1.5", "", "sunriseonline.pages.dev", "0.0.0.0", "localhost."].every((h) => at("?world=myLand", h) === null), "a look-alike host, a home network address, a file, the live site, 0.0.0.0, \"localhost.\": no link");
check(at("?app=dashboard") === null, "no world=: no link");
// (anything not right: a problem, and nothing kept in the address)
for (const [search, why] of [
  ["?world=someoneElse", "an unknown map"],
  ["?world=myLand&at=1", "at with one number"],
  ["?world=myLand&at=1,2,3", "at with three numbers"],
  ["?world=myLand&at=9999,0", "at outside any map"],
  ["?world=myLand&at=<b>,1", "at not numbers"],
  ["?world=islandPreview&template=castle", "an unknown island"],
  ["?world=islandPreview&seed=0", "a seed of 0"],
  ["?world=islandPreview&seed=1.5", "a seed not whole"],
  ["?world=myLand&face=left", "face not a number"],
  ["?world=myLand&face=1000000000000000000000", "face past a turn either way"],
  ["?world=home", "your home (it makes a room on the server)"],
  ["?world=myLand&template=lantern", "an island on a map that takes none"],
]) {
  const link = at(search);
  check(link && link.problem && worldLinkQuery(link) === "", why + ": refused, not kept");
}
// (its message never has the link's own words)
check(!at("?world=<script>x</script>").problem.includes("script"), "the message never repeats the link");
console.log(failed ? failed + " of " + checks + " World link checks failed" : "World link: " + checks + " checks passed");
process.exit(failed ? 1 : 0);

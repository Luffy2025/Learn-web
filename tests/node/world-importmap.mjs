// Every World module has its line in hello.html's import map, with the
// version (?v=), and every line points at a file that's there: a module
// without one loads without its version (an old copy after an update), and
// a line without a file breaks World (docs/WORLD-ARCHITECTURE.md → The folders).
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve, join, relative, sep } from "node:path";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const page = readFileSync(join(ROOT, "hello.html"), "utf8");
const map = JSON.parse(/<script type="importmap">([\s\S]*?)<\/script>/.exec(page)[1]).imports;
const CLASSIC = /^world(-[a-z]+)?\.js$|^compat\.js$/; // (ordinary scripts: loaded by a script tag)
const files = (dir) => readdirSync(dir).flatMap((n) => (statSync(join(dir, n)).isDirectory() ? files(join(dir, n)) : n.endsWith(".js") && !CLASSIC.test(n) ? [join(dir, n)] : []));
const problems = [];
for (const f of files(join(ROOT, "js", "world"))) {
  const key = "./" + relative(ROOT, f).split(sep).join("/");
  if (!map[key]) problems.push(key + ": no line in the import map");
  else if (!/\?v=/.test(map[key])) problems.push(key + ": its line has no version (?v=)");
}
for (const [key, to] of Object.entries(map)) if (key.startsWith("./js/") && !existsSync(join(ROOT, to.split("?")[0]))) problems.push(key + ": points at a file that isn't there");
// (world.js loads modules by name with its own version (worldModule): the import map's must be the same, or a module would load twice)
const tag = /<script src="js\/world\/world\.js\?v=([^"]+)"/.exec(page);
if (!tag) problems.push("hello.html: no world.js script tag with a version");
else for (const [key, to] of Object.entries(map)) if (key.startsWith("./js/world/") && !to.endsWith("?v=" + tag[1])) problems.push(key + ": its version isn't world.js's (" + tag[1] + ")");
if (problems.length) {
  console.error("hello.html's import map:\n  " + problems.join("\n  "));
  process.exit(1);
}
console.log("World import map: every module listed, with world.js's version");

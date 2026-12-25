// Supabase's migrations, run by Supabase's GitHub link on every push to main (docs/SETUP-ONLINE.md, "Updates by
// themselves"): each farm update from 59 on (supabase/updates/update-NN-*.sql, the one source) copied word for word into
// supabase/migrations/20261225000NNN_update_NN.sql (applied in that order, each once: Supabase keeps which in
// supabase_migrations.schema_migrations). Updates 38 to 58 and the fixes were run by hand before the link.
//   node tools/migrations.mjs          (writes them)
//   node tools/migrations.mjs --check  (says if one is missing or out of date; npm run check's garden test does too)
import fs from "node:fs";

export const FIRST = 59; // (the first update the link runs)
const updates = new URL("../supabase/updates/", import.meta.url);
const migrations = new URL("../supabase/migrations/", import.meta.url);
export function migrationFiles() {
  return fs.readdirSync(updates).map((f) => /^update-(\d+)-[a-z0-9-]+\.sql$/.exec(f)).filter((m) => m && Number(m[1]) >= FIRST)
    .sort((a, b) => Number(a[1]) - Number(b[1]))
    .map((m) => ({ from: m[0], to: "20261225" + String(m[1]).padStart(6, "0") + "_update_" + m[1] + ".sql", text: fs.readFileSync(new URL(m[0], updates), "utf8") }));
}
if (process.argv[1] && /migrations\.mjs$/.test(process.argv[1])) {
  const list = migrationFiles();
  const have = fs.existsSync(migrations) ? fs.readdirSync(migrations).filter((f) => f.endsWith(".sql")) : [];
  const extra = have.filter((f) => !list.some((x) => x.to === f));
  if (process.argv.includes("--check")) {
    const bad = list.filter((x) => !have.includes(x.to) || fs.readFileSync(new URL(x.to, migrations), "utf8") !== x.text).map((x) => x.to);
    console.log(bad.length || extra.length ? "Supabase's migrations: out of date (node tools/migrations.mjs): " + bad.concat(extra.map((f) => f + " (no update)")).join(", ") : "Supabase's migrations: " + list.length + " up to date");
    if (bad.length || extra.length) process.exit(1);
  } else {
    fs.mkdirSync(migrations, { recursive: true });
    for (const x of list) fs.writeFileSync(new URL(x.to, migrations), x.text);
    console.log("wrote " + list.length + " migrations" + (extra.length ? "; not from an update (left): " + extra.join(", ") : ""));
  }
}

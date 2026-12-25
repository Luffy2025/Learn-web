// Writes the pets' shapes and colours (js/world/people/pet-shapes.js) as tools/blender/pets.json, for the farm's
// postcards painted in Blender (stage 6a1: tools/blender/pets_kit.py). Run it after changing pet-shapes.js:
//   node tools/pets-json.mjs          (writes it)
//   node tools/pets-json.mjs --check  (says if it's out of date: npm run check's garden test does too)
import fs from "node:fs";
import { PET_COLOURS, PET_FIXED, PET_SCALE, PET_TAIL, petParts, petTailTilt } from "../js/world/people/pet-shapes.js";

export function petsJson() {
  const hex = (n) => "#" + n.toString(16).padStart(6, "0");
  const kinds = Object.keys(PET_COLOURS);
  return {
    note: "Written by tools/pets-json.mjs from js/world/people/pet-shapes.js: don't edit by hand",
    scale: PET_SCALE,
    tail: PET_TAIL,
    colours: Object.fromEntries(kinds.map((k) => [k, { fur: hex(PET_COLOURS[k][0]), light: hex(PET_COLOURS[k][1]), black: hex(PET_FIXED.black), pink: hex(PET_FIXED.pink) }])),
    pets: Object.fromEntries(kinds.map((k) => [k, { parts: petParts(k), tailTilt: petTailTilt(k) }])),
  };
}
const file = new URL("./blender/pets.json", import.meta.url);
if (process.argv[1] && /pets-json\.mjs$/.test(process.argv[1])) {
  const text = JSON.stringify(petsJson(), null, 1) + "\n";
  if (process.argv.includes("--check")) {
    const same = fs.existsSync(file) && fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n") === text;
    console.log(same ? "Pets for Blender: up to date" : "Pets for Blender: out of date (node tools/pets-json.mjs)");
    if (!same) process.exit(1);
  } else {
    fs.writeFileSync(file, text);
    console.log("wrote tools/blender/pets.json");
  }
}

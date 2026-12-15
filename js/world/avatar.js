// Sunrise World: your avatar (docs/WORLD-PLAN.md, phase 2)
//
// The people are KayKit Adventurers (Kay Lousberg, CC0), made slim for
// Sunrise: no swords, shields or crossbows (they were taken out of the
// files), and all of them share one file of moves (they have the same
// skeleton). Your look: who you are, a hat or not, a cape or not, and the
// cape's colour. It's saved with your island (worlds.settings.avatar).
//   const me = await makeAvatar(base, look) → { root, play(name), update(dt), … }

import { THREE } from "./engine3d.js";
import { GLTFLoader } from "../vendor/three/GLTFLoader.js";
import * as SkeletonUtils from "../vendor/three/SkeletonUtils.js";

export const looks = [
  { id: "rogue", name: "Explorer", file: "rogue.glb", hat: null, cape: "Rogue_Cape" },
  { id: "rogue_hooded", name: "Hooded explorer", file: "rogue_hooded.glb", hat: null, cape: "Rogue_Cape" },
  { id: "mage", name: "Wizard", file: "mage.glb", hat: "Mage_Hat", cape: "Mage_Cape" },
  { id: "knight", name: "Knight", file: "knight.glb", hat: "Knight_Helmet", cape: "Knight_Cape" },
  { id: "barbarian", name: "Viking", file: "barbarian.glb", hat: "Barbarian_Hat", cape: "Barbarian_Cape" },
];
// (the first: the cape as it comes)
export const capeColours = [
  { name: "As it comes", hex: null },
  { name: "Sunrise orange", hex: "#ff7e5f" },
  { name: "Sunshine yellow", hex: "#ffd43b" },
  { name: "Leaf green", hex: "#51cf66" },
  { name: "Sky blue", hex: "#4dabf7" },
  { name: "Lavender", hex: "#b197fc" },
  { name: "Pink", hex: "#f783ac" },
];

// From the shop (phase 4: update 31 sells them; you wear one once it's yours)
export const shopCapes = {
  "cape.gold": "#f2b705",
  "cape.red": "#e03131",
  "cape.mint": "#63e6be",
  "cape.navy": "#1c3d7a",
  "cape.white": "#f8f9fa",
  "cape.rainbow": "rainbow",
};
export const shopHats = {
  "hat.gold": "#f2b705",
  "hat.pink": "#f783ac",
  "hat.sky": "#4dabf7",
  "hat.green": "#51cf66",
};

// A look from anywhere (saved settings, a friend's island later): always a good one
// colour: a free colour (its number) or a shop cape ("cape.gold"); hatColour: null or a shop hat
export function cleanLook(look) {
  const l = look && typeof look === "object" ? look : {};
  const kind = looks.find((k) => k.id === l.c) || looks[0];
  const colour = typeof l.colour === "string" ? l.colour : Number(l.colour);
  return {
    c: kind.id,
    hat: l.hat !== false,
    cape: l.cape !== false,
    colour: shopCapes[colour] || (Number.isInteger(colour) && colour >= 0 && colour < capeColours.length) ? colour : 0,
    hatColour: shopHats[l.hatColour] ? l.hatColour : null,
    pet: ["cat", "dog", "bunny"].includes(l.pet) ? l.pet : null, // (phase 9: a pet that follows you)
  };
}
// The shop things a look uses (to check they're yours)
export const shopIdsIn = (look) => [look && look.colour, look && look.hatColour].filter((v) => typeof v === "string");

// (the rainbow cape's stripes, drawn once)
let rainbow = null;
function rainbowTexture() {
  if (rainbow) return rainbow;
  const c = document.createElement("canvas");
  c.width = 8;
  c.height = 64;
  const p = c.getContext("2d");
  ["#ff6b6b", "#ff922b", "#ffd43b", "#51cf66", "#4dabf7", "#845ef7"].forEach((hex, n) => {
    p.fillStyle = hex;
    p.fillRect(0, (n * 64) / 6, 8, 64 / 6 + 1);
  });
  rainbow = new THREE.CanvasTexture(c);
  rainbow.colorSpace = THREE.SRGBColorSpace;
  return rainbow;
}
const paint = (hex) =>
  hex === "rainbow" ? new THREE.MeshStandardMaterial({ map: rainbowTexture(), roughness: 0.85, metalness: 0 }) : new THREE.MeshStandardMaterial({ color: hex, roughness: 0.85, metalness: 0 });

const HEIGHT = 1.25; // (tiles: a little taller than a chair)
const loader = new GLTFLoader();
const files = {};
const load = (url) => (files[url] = files[url] || loader.loadAsync(url));

export async function makeAvatar(base, look) {
  look = cleanLook(look);
  const kind = looks.find((k) => k.id === look.c);
  const folder = (base || "assets/world/") + "kaykit-characters/";
  const [person, moves] = await Promise.all([load(folder + kind.file), load(folder + "moves.glb")]);
  const body = SkeletonUtils.clone(person.scene);
  body.traverse(function (o) {
    if (!o.isMesh) return;
    o.castShadow = true;
    o.frustumCulled = false; // (the moves take parts outside the resting shape)
    if (o.material && o.material.isMeshStandardMaterial && !o.material.userData.soft) {
      o.material.roughness = Math.max(o.material.roughness, 0.8);
      o.material.metalness = 0;
      o.material.userData.soft = true;
    }
  });
  const size = new THREE.Box3().setFromObject(body).getSize(new THREE.Vector3());
  body.scale.setScalar(HEIGHT / size.y);
  const root = new THREE.Group();
  root.add(body);

  // The moves
  const mixer = new THREE.AnimationMixer(body);
  const clips = Object.fromEntries(moves.animations.map((c) => [c.name, c]));
  const actions = {};
  const action = (name) => (actions[name] = actions[name] || mixer.clipAction(clips[name]));
  let now = null;
  let nowName = "";
  let finished = "";
  mixer.addEventListener("finished", (e) => (finished = e.action.getClip().name));
  // play("Running_A") — smoothly from what it was doing; once: stops at the end
  function play(name, options) {
    const o = options || {};
    const a = action(name);
    a.timeScale = o.speed || 1;
    if (a === now) return;
    a.reset();
    a.setLoop(o.once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity);
    a.clampWhenFinished = Boolean(o.once);
    a.play();
    if (now) now.crossFadeTo(a, o.fade === undefined ? 0.18 : o.fade, false);
    now = a;
    nowName = name;
    if (finished === name) finished = "";
  }

  // How high the hips are when sitting on a chair (to put you on the seat)
  const hips = body.getObjectByName("hips");
  const hipsIn = function (name) {
    const m = new THREE.AnimationMixer(body);
    m.clipAction(clips[name]).play();
    m.update(0);
    root.updateMatrixWorld(true);
    const y = hips ? hips.getWorldPosition(new THREE.Vector3()).y - root.position.y : HEIGHT * 0.3;
    m.stopAllAction();
    m.uncacheRoot(body);
    return y;
  };
  const seatGap = hipsIn("Sit_Chair_Idle") - HEIGHT * 0.07;
  play("Idle", { fade: 0 });

  // Hat (and its colour), cape, the cape's colour
  const plain = new Map();
  const colourIn = function (part, hex) {
    part.traverse(function (o) {
      if (!o.isMesh) return;
      if (!plain.has(o)) plain.set(o, o.material);
      o.material = hex ? paint(hex) : plain.get(o);
    });
  };
  function dress(l) {
    look = cleanLook(Object.assign({}, look, l, { c: kind.id }));
    const hat = kind.hat && body.getObjectByName(kind.hat);
    if (hat) {
      hat.visible = look.hat;
      colourIn(hat, shopHats[look.hatColour] || null);
    }
    const cape = body.getObjectByName(kind.cape);
    if (!cape) return;
    cape.visible = look.cape;
    colourIn(cape, typeof look.colour === "string" ? shopCapes[look.colour] : capeColours[look.colour].hex);
  }
  dress(look);

  return {
    root,
    body,
    height: HEIGHT,
    seatGap,
    look: () => Object.assign({}, look),
    dress,
    play,
    playing: () => nowName,
    done: (name) => finished === name,
    update: (dt) => mixer.update(dt),
    stop() {
      mixer.stopAllAction();
      root.removeFromParent();
    },
  };
}

// Sunrise World: your avatar (docs/WORLD-PLAN.md, phase 2)
//
// The people are KayKit Adventurers (Kay Lousberg, CC0), made slim for
// Sunrise: no swords, shields or crossbows (they were taken out of the
// files), and all of them share one file of moves (they have the same
// skeleton). Your look: who you are, a hat or not, a cape or not, and the
// cape's colour. It's saved with your island (worlds.settings.avatar).
//   const me = await makeAvatar(base, look) → { root, play(name), update(dt), … }

import { THREE } from "../render/engine3d.js";
import { GLTFLoader } from "../../vendor/three/GLTFLoader.js";
import * as SkeletonUtils from "../../vendor/three/SkeletonUtils.js";

export const looks = [
  { id: "rogue", name: "Explorer", file: "rogue.glb", hat: null, cape: "Rogue_Cape" },
  { id: "rogue_hooded", name: "Hooded explorer", file: "rogue_hooded.glb", hat: null, cape: "Rogue_Cape" },
  { id: "mage", name: "Wizard", file: "mage.glb", hat: "Mage_Hat", cape: "Mage_Cape" },
  { id: "knight", name: "Knight", file: "knight.glb", hat: "Knight_Helmet", cape: "Knight_Cape" },
  { id: "barbarian", name: "Viking", file: "barbarian.glb", hat: "Barbarian_Hat", cape: "Barbarian_Cape" },
  // (Sunrise's own, made in Blender on the same skeleton, so the same moves: tools/blender/models/avatar.py;
  // her "hat" is a bow and her "cape" is her skirt)
  {
    id: "pastel",
    name: "Pastel",
    file: "../sunrise/avatar_pastel.glb",
    ours: true,
    hat: "Bow",
    hatName: "Bow",
    // (her outfits are all in her file: one shows at a time. Each has a main piece your colour
    // colours (her "cape"); it's always worn, it's half the outfit)
    capeAlways: true,
    outfits: [
      { id: "sailor", name: "Sailor dress", cape: "Skirt", capeName: "Skirt" },
      { id: "pinafore", name: "Strawberry pinafore", cape: "Pinafore", capeName: "Dress" },
      { id: "hoodie", name: "Cosy hoodie", cape: "Hoodie", capeName: "Hoodie" },
      { id: "overalls", name: "Overalls", cape: "Overalls", capeName: "Overalls" },
    ],
    hairColours: true,
    // (her own proportions: the same bones, moved: the moves are fitted to her, fitMoves)
    ownShape: true,
  },
];
// Hair colours (for people with hairColours: true; the first: as it comes)
export const hairColours = [
  { name: "Strawberry blonde", hex: null },
  { name: "Candy pink", hex: "#f4a7c3" },
  { name: "Lavender", hex: "#c3aef0" },
  { name: "Mint", hex: "#9fdcc4" },
  { name: "Sky blue", hex: "#9cc6f2" },
  { name: "Honey", hex: "#e9b45c" },
  { name: "Chestnut", hex: "#9a5b3c" },
  { name: "Dark brown", hex: "#4e342e" },
  { name: "Silver", hex: "#e3e4ec" },
];
// (what someone wears: their outfit (or none), and the main piece's name and what it's called)
export const outfitOf = (kind, look) => (kind.outfits ? kind.outfits.find((o) => o.id === (look && look.outfit)) || kind.outfits[0] : null);
// (Sunrise's own models get this file's version, ?v=… from hello.html: the offline helper
// keeps a saved copy of a file for good, so a rebuilt model needs a new address)
const modelVersion = new URL(import.meta.url).search;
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
  const hair = Number(l.hair);
  return {
    c: kind.id,
    hat: l.hat !== false,
    cape: kind.capeAlways ? true : l.cape !== false,
    // (people with outfits and hair colours: which ones)
    ...(kind.outfits ? { outfit: outfitOf(kind, l).id } : {}),
    ...(kind.hairColours ? { hair: Number.isInteger(hair) && hair >= 0 && hair < hairColours.length ? hair : 0 } : {}),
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
// (a file that didn't load is forgotten, so the next ask tries again)
const load = (url) =>
  (files[url] =
    files[url] ||
    loader.loadAsync(url).catch((problem) => {
      delete files[url];
      throw problem;
    }));

export async function makeAvatar(base, look) {
  look = cleanLook(look);
  const kind = looks.find((k) => k.id === look.c);
  const folder = (base || "assets/world/") + "kaykit-characters/";
  // (someone made in VRoid Studio: their own way in, the same controls)
  if (kind.vrm) return makeVrmAvatar(base, look, kind, await load(folder + "moves.glb"));
  const [person, moves] = await Promise.all([load(folder + kind.file + (kind.ours ? modelVersion : "")), load(folder + "moves.glb")]);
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

  // The moves (fitted to her, for someone with their own proportions)
  const mixer = new THREE.AnimationMixer(body);
  const clips = kind.ownShape ? fitMoves(kind, moves, body) : Object.fromEntries(moves.animations.map((c) => [c.name, c]));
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
      const was = plain.get(o);
      o.material = hex ? paint(hex) : was;
      if (hex) o.material.side = was.side; // (a skirt seen from inside too keeps that)
    });
  };
  function dress(l) {
    look = cleanLook(Object.assign({}, look, l, { c: kind.id }));
    const hat = kind.hat && body.getObjectByName(kind.hat);
    if (hat) {
      hat.visible = look.hat;
      colourIn(hat, shopHats[look.hatColour] || null);
    }
    // (an outfit: only its pieces show)
    const outfit = outfitOf(kind, look);
    if (kind.outfits)
      for (const o of kind.outfits) {
        const on = o === outfit;
        for (const name of ["Outfit_" + o.id, o.cape]) {
          const part = body.getObjectByName(name);
          if (part) part.visible = on;
        }
      }
    // (hair: its colour)
    if (kind.hairColours) {
      const hex = hairColours[look.hair || 0].hex;
      body.traverse(function (o) {
        if (!o.isMesh || !/^hair/.test((plain.get(o) || o.material).name || "")) return;
        if (!plain.has(o)) plain.set(o, o.material);
        const was = plain.get(o);
        if (!hex) o.material = was;
        else {
          o.material = was.clone();
          o.material.color.set(hex);
        }
      });
    }
    const cape = body.getObjectByName(outfit ? outfit.cape : kind.cape);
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

// The moves, for someone on the same skeleton with their own proportions
// (Pastel: a shorter body, longer legs…; tools/blender/models/avatar.py). Her
// bones point the same ways, so the moves' turns fit as they are; the few
// moves that move a bone (the hips, the tops of the arms and legs) are shifted
// to her joints, and the hips' movement scaled to her height. Once each.
const fitted = {};
function fitMoves(kind, moves, body) {
  if (fitted[kind.id]) return fitted[kind.id];
  const ours = (name) => body.getObjectByName(name);
  const theirs = (name) => moves.scene.getObjectByName(name);
  const scale = ours("hips").position.length() / theirs("hips").position.length();
  const clips = {};
  for (const clip of moves.animations) {
    const tracks = clip.tracks.map(function (t) {
      const [name, property] = t.name.split(".");
      const a = ours(name);
      const b = theirs(name);
      if (property !== "position" || !a || !b) return t;
      const values = t.values.slice();
      for (let i = 0; i < values.length; i += 3) {
        values[i] = a.position.x + (values[i] - b.position.x) * scale;
        values[i + 1] = a.position.y + (values[i + 1] - b.position.y) * scale;
        values[i + 2] = a.position.z + (values[i + 2] - b.position.z) * scale;
      }
      return new THREE.VectorKeyframeTrack(t.name, t.times, values);
    });
    clips[clip.name] = new THREE.AnimationClip(clip.name, clip.duration, tracks);
  }
  fitted[kind.id] = clips;
  return clips;
}

// Someone made in VRoid Studio (a VRM file: docs/VROID.md): their toon look,
// swinging hair and skirt and blinking come with them; they use everyone's
// moves (js/world/vrm.js turns them into theirs). The same controls as above.
async function makeVrmAvatar(base, look, kind, moves) {
  const V = await import("./vrm.js"); // (only loaded for VRM people)
  const url = (base || "assets/world/") + kind.vrm + modelVersion;
  const vrm = await V.loadVrm(url);
  const clips = V.movesFor(url, vrm, moves);
  const body = vrm.scene;
  const size = new THREE.Box3().setFromObject(body).getSize(new THREE.Vector3());
  body.scale.setScalar(HEIGHT / size.y);
  const root = new THREE.Group();
  root.add(body);
  const mixer = new THREE.AnimationMixer(body);
  const actions = {};
  const action = (name) => (actions[name] = actions[name] || mixer.clipAction(clips[name]));
  let now = null;
  let nowName = "";
  let finished = "";
  mixer.addEventListener("finished", (e) => (finished = e.action.getClip().name));
  function play(name, options) {
    const o = options || {};
    if (!clips[name]) return;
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
  // (how high the hips are when sitting on a chair: to put you on the seat)
  const hips = vrm.humanoid.getNormalizedBoneNode("hips");
  const m = new THREE.AnimationMixer(body);
  m.clipAction(clips.Sit_Chair_Idle).play();
  m.update(0);
  root.updateMatrixWorld(true);
  const seatGap = (hips ? hips.getWorldPosition(new THREE.Vector3()).y - root.position.y : HEIGHT * 0.3) - HEIGHT * 0.07;
  m.stopAllAction();
  m.uncacheRoot(body);
  play("Idle", { fade: 0 });
  return {
    root,
    body,
    vrm,
    height: HEIGHT,
    seatGap,
    look: () => Object.assign({}, look),
    dress(l) {
      look = cleanLook(Object.assign({}, look, l, { c: kind.id }));
    },
    play,
    playing: () => nowName,
    done: (name) => finished === name,
    update(dt) {
      mixer.update(dt);
      V.tick(vrm, dt);
    },
    stop() {
      mixer.stopAllAction();
      root.removeFromParent();
      V.throwAway(vrm);
    },
  };
}


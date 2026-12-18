// Sunrise World: things that do things (docs/WORLD-PLAN.md, phase 7)
//
// A treasure chest (its lid opens), a door (it opens, and you can walk
// through), a lamp (on and off), a portal (it swirls; with a rule it takes
// you somewhere), and people (the avatar people, standing about, turning
// to face you when you talk to them). Any thing on the island can have
// rules (Maker's blocks: js/world/adventure.js); these can also open,
// light up, spin and hop.
//   makeActor(id, assetsBase) → { object, ready (a Promise), open(on),
//     light(on), spin(), hop(), face(x, z), tick(dt) }
//   actorBumps(id, open) → where you can't walk (like kits.js)

import { THREE } from "./engine3d.js";
import { cottageTextures } from "./cottage.js";
import { mergeByMaterial } from "../util/geometry.js";
import { makeAvatar } from "../people/avatar.js";
import { animalItems, isAnimal, makeAnimal } from "./animals.js";
import { GLTFLoader } from "../../vendor/three/GLTFLoader.js";

// The windmill made in Blender (Build's sunrise.windmill, and the Explore
// world's farm's) is the farm's, tools/blender/models/farm.py:
// landmarks.py's windmill built FARM_SCALE × bigger, 10 m (docs/SIZES.md: 8-14 m).
// Its body, and its sails, whose pivot is the hub: WINDMILL_HUB (HUB in
// landmarks.py, Blender's -y being the game's +z) × FARM_SCALE. Loaded once,
// then copied; if they can't load, the windmill made in code stays.
const WINDMILL_HUB = [0, 2.78, 0.86];
const FARM_SCALE = 2.2;
const modelVersion = new URL(import.meta.url).search;
let windmillModels = null;
// (the garden lantern made in Blender, tools/blender/models/lantern.py: 2.3 m,
// docs/SIZES.md's 1.8 to 2.6 m; its glass is the material "glow")
let lanternModel = null;
function loadLantern(assetsBase) {
  const file = (assetsBase || "assets/world/") + "sunrise/lantern.glb" + modelVersion;
  lanternModel = lanternModel || new GLTFLoader().loadAsync(file).then((got) => mergeByMaterial(got.scene));
  return lanternModel;
}
function loadWindmill(assetsBase) {
  const base = (assetsBase || "assets/world/") + "sunrise/";
  const load = (file) => new GLTFLoader().loadAsync(base + file + modelVersion).then((got) => mergeByMaterial(got.scene));
  windmillModels = windmillModels || Promise.all([load("farm_windmill.glb"), load("farm_windmill_sails.glb")]);
  return windmillModels;
}

/** @type {Array<{ id: string, name: string, category: string, person?: string, vehicle?: string, animal?: boolean }>} */
export const actorItems = [
  { id: "sunrise.chest", name: "Treasure chest", category: "adventure" },
  { id: "sunrise.door", name: "Door", category: "adventure" },
  { id: "sunrise.lamp", name: "Lamp", category: "adventure" },
  { id: "sunrise.lantern", name: "Garden lantern", category: "decorations" },
  { id: "sunrise.lantern_ground", name: "Little lantern", category: "decorations" },
  { id: "sunrise.windmill", name: "Windmill", category: "outdoors" },
  { id: "sunrise.portal", name: "Portal", category: "adventure" },
  { id: "sunrise.person_knight", name: "Knight", category: "adventure", person: "knight" },
  { id: "sunrise.person_mage", name: "Wizard", category: "adventure", person: "mage" },
  { id: "sunrise.person_rogue", name: "Explorer", category: "adventure", person: "rogue" },
  { id: "sunrise.person_hooded", name: "Hooded explorer", category: "adventure", person: "rogue_hooded" },
  { id: "sunrise.person_barbarian", name: "Viking", category: "adventure", person: "barbarian" },
  { id: "sunrise.boat", name: "Boat", category: "adventure", vehicle: "boat" },
  { id: "sunrise.kart", name: "Go-kart", category: "adventure", vehicle: "kart" },
  ...animalItems, // (animals that wander about: animals.js)
];
// (phase 9: things you can ride: a boat on the sea, a go-kart on land)
export const vehicleOf = (id) => (actorItems.find((a) => a.id === id) || {}).vehicle || null;
export const isActor = (id) => actorItems.some((a) => a.id === id);
// (lamps and lanterns: they light up by themselves at night)
export const glowsAtNight = (id) => id === "sunrise.lamp" || id === "sunrise.lantern" || id === "sunrise.lantern_ground";

const WALL = -0.5 + 0.06; // (a door stands on its tile's back edge, like a wall)
export function actorBumps(id, open) {
  if (id === "sunrise.chest") return [{ x: 0, z: 0, hx: 0.36, hz: 0.24, top: 0.55 }];
  if (id === "sunrise.lamp") return [{ x: 0, z: 0, hx: 0.1, hz: 0.1, top: 1.8 }];
  // (the garden lantern: its post and foot, and its hanging basket, at head height, out on its arm)
  if (id === "sunrise.lantern") return [{ x: 0, z: 0, hx: 0.18, hz: 0.18, top: 2.3 }, { x: 0.34, z: 0, hx: 0.12, hz: 0.12, top: 1.5 }];
  if (id === "sunrise.lantern_ground") return [{ x: 0, z: 0, hx: 0.15, hz: 0.15, top: 0.45 }];
  if (id === "sunrise.windmill") return [{ x: 0, z: 0, hx: 1.8, hz: 1.8, top: 9 }];
  if (id === "sunrise.door")
    return [{ x: -0.465, z: WALL, hx: 0.035, hz: 0.06, top: 1.8 }, { x: 0.465, z: WALL, hx: 0.035, hz: 0.06, top: 1.8 }].concat(open ? [] : [{ x: 0, z: WALL, hx: 0.43, hz: 0.06, top: 1.8 }]);
  if (/^sunrise\.person_/.test(id)) return [{ x: 0, z: 0, hx: 0.22, hz: 0.22, top: 1.3 }];
  if (id === "sunrise.kart") return [{ x: 0, z: 0, hx: 0.36, hz: 0.55, top: 0.55 }];
  return []; // (a portal: walk into it)
}

let mats = null;
function materials() {
  if (mats) return mats;
  const t = cottageTextures();
  mats = {
    wood: new THREE.MeshStandardMaterial({ map: t.wood, roughness: 0.85 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x6b4226, roughness: 0.8 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xf2b705, roughness: 0.3, metalness: 0.7 }),
    stone: new THREE.MeshStandardMaterial({ map: t.stone, roughness: 0.95 }),
    plaster: new THREE.MeshStandardMaterial({ map: t.plaster, roughness: 0.9 }),
    metal: new THREE.MeshStandardMaterial({ color: 0x3b3b48, roughness: 0.4, metalness: 0.6 }),
    cream: new THREE.MeshStandardMaterial({ color: 0xf3ead8, roughness: 0.8 }),
    brass: new THREE.MeshStandardMaterial({ color: 0xc9a227, roughness: 0.35, metalness: 0.6 }),
    lavender: new THREE.MeshStandardMaterial({ color: 0xb197fc, roughness: 0.7 }),
    sail: new THREE.MeshStandardMaterial({ color: 0xfff5f8, roughness: 0.8, side: THREE.DoubleSide }),
    glass: new THREE.MeshStandardMaterial({ color: 0xbfe6ff, roughness: 0.2, emissive: 0x2a3a48, emissiveIntensity: 0.2 }),
  };
  return mats;
}
const mesh = (geometry, material, x, y, z) => {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x || 0, y || 0, z || 0);
  m.castShadow = m.receiveShadow = true;
  return m;
};

export function makeActor(id, assetsBase) {
  if (isAnimal(id)) return makeAnimal(id, assetsBase);
  const m = materials();
  const object = new THREE.Group();
  const a = { object, ready: Promise.resolve(), isOpen: false, isLit: false };
  let hinge = null; // (what turns when it opens)
  let openTo = 0;
  let glow = null;
  let swirl = null;
  let person = null;
  let spinLeft = 0;
  let hopTime = -1;
  const body = new THREE.Group(); // (what spins and hops)
  object.add(body);

  if (id === "sunrise.chest") {
    body.add(mesh(new THREE.BoxGeometry(0.72, 0.34, 0.46), m.wood, 0, 0.17, 0));
    for (const x of [-0.3, 0.3]) body.add(mesh(new THREE.BoxGeometry(0.05, 0.36, 0.48), m.gold, x, 0.18, 0));
    // the treasure inside (seen when it's open)
    const coins = mesh(new THREE.BoxGeometry(0.6, 0.05, 0.36), m.gold, 0, 0.33, 0);
    body.add(coins);
    hinge = new THREE.Group();
    hinge.position.set(0, 0.34, -0.23);
    const lid = mesh(new THREE.BoxGeometry(0.74, 0.12, 0.48), m.wood, 0, 0.06, 0.23);
    hinge.add(lid);
    hinge.add(mesh(new THREE.BoxGeometry(0.1, 0.08, 0.04), m.gold, 0, 0.02, 0.48));
    body.add(hinge);
    openTo = -1.6;
  } else if (id === "sunrise.door") {
    // a doorway in a wall, with a door in it
    for (const x of [-0.465, 0.465]) body.add(mesh(new THREE.BoxGeometry(0.07, 1.8, 0.14), m.wood, x, 0.9, WALL));
    body.add(mesh(new THREE.BoxGeometry(1.0, 0.38, 0.12), m.plaster, 0, 1.61, WALL));
    body.add(mesh(new THREE.BoxGeometry(1.0, 0.08, 0.15), m.wood, 0, 1.42, WALL));
    hinge = new THREE.Group();
    hinge.position.set(-0.43, 0, WALL);
    hinge.add(mesh(new THREE.BoxGeometry(0.86, 1.4, 0.06), m.dark, 0.43, 0.7, 0));
    hinge.add(mesh(new THREE.SphereGeometry(0.04, 8, 6), m.gold, 0.76, 0.7, 0.05));
    body.add(hinge);
    openTo = 1.5;
  } else if (id === "sunrise.lamp") {
    body.add(mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.08, 12), m.metal, 0, 0.04, 0));
    body.add(mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.5, 8), m.metal, 0, 0.8, 0));
    body.add(mesh(new THREE.ConeGeometry(0.24, 0.2, 12, 1, true), m.metal, 0, 1.62, 0));
    glow = new THREE.MeshStandardMaterial({ color: 0xfff3bf, emissive: 0xffd43b, emissiveIntensity: 0, roughness: 0.4 });
    body.add(mesh(new THREE.SphereGeometry(0.11, 14, 10), glow, 0, 1.5, 0));
  } else if (id === "sunrise.lantern" || id === "sunrise.lantern_ground") {
    // a cosy lantern: brass corners, warm glass, a little roof (on a cream post, or on the ground)
    const ground = id === "sunrise.lantern_ground";
    const k = ground ? 1.45 : 1;
    const y0 = ground ? 0 : 1.08;
    if (!ground) {
      body.add(mesh(new THREE.BoxGeometry(0.24, 0.1, 0.24), m.cream, 0, 0.05, 0));
      body.add(mesh(new THREE.BoxGeometry(0.09, 1.0, 0.09), m.cream, 0, 0.55, 0));
      body.add(mesh(new THREE.BoxGeometry(0.16, 0.04, 0.16), m.cream, 0, 1.06, 0));
    }
    const w = 0.17 * k;
    const h = 0.24 * k;
    body.add(mesh(new THREE.BoxGeometry(w + 0.04, 0.03, w + 0.04), m.brass, 0, y0 + 0.015, 0));
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) body.add(mesh(new THREE.BoxGeometry(0.02 * k, h, 0.02 * k), m.brass, (x * w) / 2, y0 + 0.03 + h / 2, (z * w) / 2));
    glow = new THREE.MeshStandardMaterial({ color: 0xfff1d0, emissive: 0xffb347, emissiveIntensity: 0, roughness: 0.3, transparent: true, opacity: 0.92 });
    body.add(mesh(new THREE.BoxGeometry(w - 0.01, h - 0.02, w - 0.01), glow, 0, y0 + 0.03 + h / 2, 0));
    const roof = mesh(new THREE.ConeGeometry(w * 0.85, 0.1 * k, 4), m.brass, 0, y0 + 0.03 + h + 0.05 * k, 0);
    roof.rotation.y = Math.PI / 4;
    body.add(roof);
    const ring = mesh(new THREE.TorusGeometry(0.03 * k, 0.008 * k, 6, 12), m.brass, 0, y0 + 0.03 + h + 0.12 * k, 0);
    body.add(ring);
    // (its still parts joined by material: the cream post and the brass frame two things to draw, not
    // ten; the glass stays its own, it lights up at night)
    const still = new THREE.Group();
    for (const part of [...body.children]) if (part.material !== glow) (body.remove(part), still.add(part));
    for (const part of mergeByMaterial(still).children) body.add(part);
    still.traverse((o) => o.isMesh && o.geometry.dispose()); // (the pieces, now joined)
    // (the standing one: the model made in Blender when it's loaded, in place of the code one;
    // its glass, its own copy, is what lights up)
    if (!ground)
      a.ready = loadLantern(assetsBase)
        .then(function (model) {
          for (const part of [...body.children]) {
            body.remove(part);
            part.traverse((o) => o.isMesh && o.geometry.dispose()); // (the code one's own shapes; its materials are shared)
          }
          const copy = model.clone();
          copy.traverse(function (o) {
            if (!o.isMesh) return;
            o.castShadow = o.receiveShadow = true;
            if (o.material.name !== "glow") return;
            o.material = o.material.clone();
            o.material.emissive.set(0xffb347);
            o.material.emissiveIntensity = a.isLit ? 1.6 : 0;
            o.castShadow = false;
            glow = o.material;
          });
          body.add(copy);
        })
        .catch((problem) => console.warn("Couldn't load the lantern model: showing the one made in code", problem));
  } else if (id === "sunrise.windmill") {
    // a cream windmill with a lavender cap and four sails that turn in the breeze
    const tower = mesh(new THREE.CylinderGeometry(0.5, 0.75, 2.6, 16), m.cream, 0, 1.3, 0);
    body.add(tower);
    body.add(mesh(new THREE.CylinderGeometry(0.78, 0.8, 0.12, 16), m.wood, 0, 0.06, 0));
    const cap = mesh(new THREE.ConeGeometry(0.66, 0.8, 16), m.lavender, 0, 3.0, 0);
    body.add(cap);
    const band = mesh(new THREE.TorusGeometry(0.55, 0.05, 8, 24), m.wood, 0, 2.6, 0);
    band.rotation.x = Math.PI / 2;
    body.add(band);
    // a door and two little windows
    body.add(mesh(new THREE.BoxGeometry(0.36, 0.6, 0.06), m.dark, 0, 0.32, 0.7));
    for (const y of [1.3, 2.0]) body.add(mesh(new THREE.CircleGeometry(0.12, 16), m.glass, 0, y, 0.62 - (y - 1.3) * 0.12));
    hinge = new THREE.Group(); // (here: the sails, turning round their middle)
    hinge.position.set(0, 2.45, 0.68);
    body.add(hinge);
    hinge.add(mesh(new THREE.SphereGeometry(0.1, 12, 8), m.wood, 0, 0, 0));
    for (let n = 0; n < 4; n++) {
      const arm = new THREE.Group();
      arm.rotation.z = (n / 4) * Math.PI * 2;
      arm.add(mesh(new THREE.BoxGeometry(0.06, 1.2, 0.04), m.wood, 0, 0.65, 0));
      arm.add(mesh(new THREE.BoxGeometry(0.32, 0.95, 0.02), m.sail, 0.17, 0.72, 0.02));
      hinge.add(arm);
    }
    a.windmill = true;
    // (Build's windmill is the farm's too: 10 m, docs/SIZES.md's 8 to 14 m; the 4.5 m one was too small)
    body.scale.setScalar(FARM_SCALE); // (the code one, grown; the Blender one is its own size)
    // (the one made in Blender, when it's loaded: in place of the code one, the sails on the same hinge)
    a.ready = loadWindmill(assetsBase)
      .then(function ([tower, sails]) {
        for (const part of [...body.children]) if (part !== hinge) body.remove(part);
        hinge.clear();
        body.add(tower.clone());
        const k = FARM_SCALE;
        body.scale.setScalar(1);
        hinge.position.set(WINDMILL_HUB[0] * k, WINDMILL_HUB[1] * k, WINDMILL_HUB[2] * k);
        hinge.add(sails.clone());
        object.traverse((o) => o.isMesh && (o.castShadow = o.receiveShadow = true));
      })
      .catch((problem) => console.warn("Couldn't load the windmill model: showing the one made in code", problem));
  } else if (id === "sunrise.portal") {
    const ring = mesh(new THREE.TorusGeometry(0.62, 0.11, 10, 28), m.stone, 0, 0.78, 0);
    body.add(ring);
    body.add(mesh(new THREE.BoxGeometry(0.5, 0.12, 0.3), m.stone, 0, 0.06, 0));
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const p = c.getContext("2d");
    const g = p.createRadialGradient(64, 64, 4, 64, 64, 64);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(0.35, "#b197fc");
    g.addColorStop(1, "#4dabf7");
    p.fillStyle = g;
    p.fillRect(0, 0, 128, 128);
    p.strokeStyle = "rgba(255,255,255,0.6)";
    p.lineWidth = 5;
    for (let n = 0; n < 4; n++) {
      p.beginPath();
      p.arc(64, 64, 14 + n * 12, n, n + 3.5);
      p.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    swirl = new THREE.Mesh(new THREE.CircleGeometry(0.55, 32), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.85, side: THREE.DoubleSide, toneMapped: false }));
    swirl.position.set(0, 0.78, 0);
    body.add(swirl);
  } else if (id === "sunrise.boat") {
    // a little rowing boat (it floats: its middle is at sea level)
    const outline = new THREE.Shape();
    outline.moveTo(0, 0.95);
    outline.quadraticCurveTo(0.55, 0.55, 0.5, -0.55);
    outline.lineTo(0.42, -0.85);
    outline.lineTo(-0.42, -0.85);
    outline.lineTo(-0.5, -0.55);
    outline.quadraticCurveTo(-0.55, 0.55, 0, 0.95);
    const hull = new THREE.ExtrudeGeometry(outline, { depth: 0.32, bevelEnabled: false });
    hull.rotateX(Math.PI / 2);
    const red = new THREE.MeshStandardMaterial({ color: 0xe03131, roughness: 0.7 });
    const h = mesh(hull, red, 0, 0.2, 0);
    body.add(h);
    body.add(mesh(new THREE.BoxGeometry(0.86, 0.04, 1.4), m.wood, 0, 0.12, -0.05));
    body.add(mesh(new THREE.BoxGeometry(0.86, 0.06, 0.22), m.wood, 0, 0.2, -0.4));
    body.add(mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.1, 6), m.dark, 0, 0.7, 0.35));
    const flag = mesh(new THREE.BoxGeometry(0.02, 0.22, 0.34), new THREE.MeshStandardMaterial({ color: 0xffd43b, roughness: 0.6 }), 0, 1.1, 0.2);
    body.add(flag);
  } else if (id === "sunrise.kart") {
    const red = new THREE.MeshStandardMaterial({ color: 0xff6b6b, roughness: 0.5 });
    body.add(mesh(new THREE.BoxGeometry(0.62, 0.18, 1.0), red, 0, 0.22, 0));
    body.add(mesh(new THREE.BoxGeometry(0.5, 0.3, 0.08), red, 0, 0.42, -0.36));
    body.add(mesh(new THREE.BoxGeometry(0.44, 0.08, 0.36), m.metal, 0, 0.33, -0.15));
    body.add(mesh(new THREE.BoxGeometry(0.6, 0.12, 0.2), m.metal, 0, 0.26, 0.45));
    const wheel = new THREE.CylinderGeometry(0.14, 0.14, 0.1, 14);
    wheel.rotateZ(Math.PI / 2);
    for (const [x, z] of [[-0.36, 0.34], [0.36, 0.34], [-0.36, -0.34], [0.36, -0.34]]) body.add(mesh(wheel, m.metal, x, 0.14, z));
    const steer = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.015, 6, 14), m.metal);
    steer.position.set(0, 0.48, 0.2);
    steer.rotation.x = -0.9;
    body.add(steer);
  } else {
    const kind = actorItems.find((x) => x.id === id);
    if (!kind || !kind.person) throw new Error("No such thing: " + id);
    a.ready = makeAvatar(assetsBase, { c: kind.person, hat: true, cape: true }).then(function (me) {
      person = me;
      body.add(me.root);
      me.play("Idle", { fade: 0 });
    });
  }
  object.traverse((o) => o.isMesh && (o.castShadow = o.receiveShadow = true));
  let lidAt = 0;

  a.open = function (on) {
    a.isOpen = Boolean(on);
  };
  a.light = function (on) {
    a.isLit = on === "switch" ? !a.isLit : Boolean(on);
    if (glow) glow.emissiveIntensity = a.isLit ? 1.6 : 0;
  };
  a.spin = () => (spinLeft = Math.PI * 2);
  a.hop = () => (hopTime = 0);
  // (people turn to look at you)
  let faceTo = null;
  a.face = function (x, z) {
    faceTo = { x, z };
  };
  a.tick = function (dt) {
    if (a.windmill) hinge.rotation.z -= dt * 0.9; // (the sails: always turning, slowly)
    else if (hinge) {
      const want = a.isOpen ? openTo : 0;
      lidAt += (want - lidAt) * Math.min(1, dt * 6);
      if (id === "sunrise.door") hinge.rotation.y = lidAt;
      else hinge.rotation.x = lidAt;
    }
    if (swirl) swirl.rotation.z -= dt * 1.5;
    if (spinLeft > 0) {
      const step = Math.min(spinLeft, dt * 8);
      body.rotation.y += step;
      spinLeft -= step;
      if (spinLeft <= 0) body.rotation.y = 0;
    }
    if (hopTime >= 0) {
      hopTime += dt;
      body.position.y = Math.max(0, Math.sin((hopTime / 0.45) * Math.PI) * 0.35);
      if (hopTime > 0.45) {
        hopTime = -1;
        body.position.y = 0;
      }
    }
    if (person) {
      if (faceTo) {
        const world = object.getWorldPosition(new THREE.Vector3());
        const want = Math.atan2(faceTo.x - world.x, faceTo.z - world.z) - object.parent.rotation.y;
        let d = want - body.rotation.y;
        while (d > Math.PI) d -= Math.PI * 2;
        while (d < -Math.PI) d += Math.PI * 2;
        body.rotation.y += d * Math.min(1, dt * 6);
      }
      person.update(dt);
    }
  };
  a.dispose = () => person && person.stop();
  return a;
}

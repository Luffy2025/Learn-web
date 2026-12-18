// Sunrise World: animals that live on your island (real animated models,
// CC0: Quaternius; the duck and the little bird by Isa Lousberg). Each wanders gently round
// the spot where you put it: stands about, eats, walks a little way, and
// stays where it can be (land animals on land, at the same height; ducks
// on the water). They don't get in your way.
//   animalItems: the tray's animals
//   makeAnimal(id, assetsBase) → { object, ready, tick(dt), setWorld(groundAt), … }
//   (assets/world/animals/, CREDITS.txt beside them; docs/WORLD-ASSETS.md)

import { THREE } from "./engine3d.js";
import { GLTFLoader } from "../../vendor/three/GLTFLoader.js";
import * as SkeletonUtils from "../../vendor/three/SkeletonUtils.js";

// (how tall each is next to you: you're 1.25; how fast it walks; how far it goes)
const kinds = {
  "animal.sheep": { name: "Sheep", file: "sheep.glb", tall: 0.75, speed: 0.45, roam: 2.4 },
  "animal.cow": { name: "Cow", file: "cow.glb", tall: 1.15, speed: 0.4, roam: 2.8 },
  "animal.pig": { name: "Pig", file: "pig.glb", tall: 0.6, speed: 0.5, roam: 2.4 },
  "animal.horse": { name: "Horse", file: "horse.glb", tall: 1.45, speed: 0.55, roam: 3.2 },
  "animal.chick": { name: "Little bird", file: "chick.glb", tall: 0.3, speed: 0.6, roam: 1.8 },
  "animal.fox": { name: "Fox", file: "fox.glb", tall: 0.55, speed: 0.6, roam: 2.8 },
  "animal.deer": { name: "Deer", file: "deer.glb", tall: 1.15, speed: 0.5, roam: 3.2 },
  "animal.shiba": { name: "Shiba dog", file: "shiba.glb", tall: 0.55, speed: 0.65, roam: 2.6 },
  "animal.alpaca": { name: "Alpaca", file: "alpaca.glb", tall: 1.1, speed: 0.4, roam: 2.4 },
  "animal.pug": { name: "Pug", file: "pug.glb", tall: 0.36, speed: 0.5, roam: 1.8 },
  "animal.frog": { name: "Frog", file: "frog.glb", tall: 0.22, speed: 0.45, roam: 1.6 },
  "animal.duck": { name: "Duck", file: "duck.glb", tall: 0.32, speed: 0.3, roam: 2.2, water: true },
  // (ours: made in Blender, in assets/world/sunrise/: tools/blender/models/harbour.py)
  "animal.swan": { name: "Swan", file: "swan.glb", ours: true, tall: 0.8, speed: 0.25, roam: 3, water: true },
};
// (our own models' addresses carry this file's version: the offline helper keeps every file for good)
const modelVersion = new URL(import.meta.url).search;
export const animalItems = Object.entries(kinds).map(([id, k]) => ({ id, name: k.name, category: "animals", animal: true }));
export const isAnimal = (id) => Boolean(kinds[id]);
export const animalOnWater = (id) => Boolean(kinds[id] && kinds[id].water);
// (its size before it's loaded, for the footprint: about right)
export const animalBox = (id) => {
  const k = kinds[id];
  const w = k.tall * 0.8;
  return new THREE.Box3(new THREE.Vector3(-w / 2, 0, -w), new THREE.Vector3(w / 2, k.tall, w));
};

const loader = new GLTFLoader();
const files = {};
const load = (url) => (files[url] = files[url] || loader.loadAsync(url));

export function makeAnimal(id, assetsBase) {
  const k = kinds[id];
  const object = new THREE.Group();
  const body = new THREE.Group(); // (what walks about, round the spot)
  object.add(body);
  const a = { object, isOpen: false, isLit: false, animal: true };
  let mixer = null;
  const moves = {};
  let playing = null;
  let groundAt = null; // (the island's height at a spot; null: the sea)
  let home = null; // (where it stands: the height it keeps to)
  let target = null;
  let wait = 1 + Math.random() * 3;
  let bob = Math.random() * 6;
  let inner = null; // (the model inside: it bounces, wobbles and bows its head when it's got no moves of its own)
  let gait = 0; // (where it is in its bounce)
  let eating = false;
  // (put away: taken off the island, or far behind you in the big world; its moves stopped)
  let gone = false;
  a.dispose = function () {
    gone = true;
    if (mixer) mixer.stopAllAction();
    mixer = null;
    if (object.parent) object.parent.remove(object);
  };
  const play = function (name) {
    eating = name === "Eat";
    const next = moves[name] || moves.Idle;
    if (!next || next === playing) return;
    next.reset().fadeIn(0.3).play();
    if (playing) playing.fadeOut(0.3);
    playing = next;
  };
  a.ready = load((assetsBase || "assets/world/") + (k.ours ? "sunrise/" + k.file + modelVersion : "animals/" + k.file)).then(function (file) {
    if (gone) return; // (put away before it came)
    const model = SkeletonUtils.clone(file.scene);
    model.traverse(function (o) {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
        o.frustumCulled = false; // (skinned: its box doesn't follow its moves)
      }
    });
    // (the right size, feet on the ground, in the middle; an animated one is
    // measured in its standing pose, so its bones have to be set first)
    const measure = function () {
      model.updateMatrixWorld(true);
      model.traverse((o) => o.isSkinnedMesh && o.skeleton.update());
      return new THREE.Box3().setFromObject(model);
    };
    const box = measure();
    const s = k.tall / Math.max(0.0001, box.max.y - box.min.y);
    model.scale.multiplyScalar(s);
    const box2 = measure();
    model.position.set(-(box2.min.x + box2.max.x) / 2, -box2.min.y, -(box2.min.z + box2.max.z) / 2);
    inner = new THREE.Group();
    inner.add(model);
    body.add(inner);
    if (file.animations && file.animations.length) {
      mixer = new THREE.AnimationMixer(model);
      for (const clip of file.animations) moves[clip.name] = mixer.clipAction(clip);
      play("Idle");
    }
  });
  // (the island, so it knows where it can go)
  a.setWorld = (fn) => (groundAt = fn);
  const spot = new THREE.Vector3();
  const canGo = function (x, z) {
    if (!groundAt) return Math.hypot(x, z) < 0.01;
    spot.set(x, 0, z);
    object.localToWorld(spot);
    const g = groundAt(spot.x, spot.z);
    if (k.water) return g === null;
    if (g === null) return false;
    if (home === null) home = g;
    return Math.abs(g - home) < 0.2;
  };
  a.tick = function (dt) {
    if (mixer) mixer.update(dt);
    // (no walk of its own: a soft bounce and a wobble as it goes; no eat: it bows its head)
    if (inner) {
      if (target && !moves.Walk && !k.water) { // (on the water: it glides, no bounce)
        gait += dt * (6 + k.speed * 8);
        inner.position.y = Math.abs(Math.sin(gait)) * 0.05 * k.tall * 2;
        inner.rotation.z = Math.sin(gait) * 0.06;
      } else {
        inner.position.y *= 0.85;
        inner.rotation.z *= 0.85;
      }
      const bow = eating && !moves.Eat ? 0.35 : 0;
      inner.rotation.x += (bow - inner.rotation.x) * Math.min(1, dt * 4);
    }
    if (k.water) {
      // (a duck bobs on the water)
      bob += dt * 2;
      body.position.y = Math.sin(bob) * 0.025;
    }
    if (!target) {
      wait -= dt;
      if (wait > 0) return;
      // somewhere near its spot, that it can get to
      for (let n = 0; n < 6 && !target; n++) {
        const ang = Math.random() * Math.PI * 2;
        const far = 0.6 + Math.random() * k.roam;
        const tx = Math.sin(ang) * far;
        const tz = Math.cos(ang) * far;
        if (canGo(tx, tz)) target = { x: tx, z: tz };
      }
      if (!target) wait = 2;
      else play("Walk");
      return;
    }
    const dx = target.x - body.position.x;
    const dz = target.z - body.position.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.05) {
      target = null;
      wait = 2 + Math.random() * 5;
      play(Math.random() < 0.6 && !k.water ? "Eat" : "Idle");
      return;
    }
    // (turn towards it, then walk)
    const want = Math.atan2(dx, dz);
    let turn = want - body.rotation.y;
    while (turn > Math.PI) turn -= Math.PI * 2;
    while (turn < -Math.PI) turn += Math.PI * 2;
    body.rotation.y += turn * Math.min(1, dt * 5);
    const step = Math.min(d, k.speed * dt);
    const nx = body.position.x + (dx / d) * step;
    const nz = body.position.z + (dz / d) * step;
    if (!canGo(nx, nz)) {
      target = null;
      wait = 1;
      play("Idle");
      return;
    }
    body.position.x = nx;
    body.position.z = nz;
    // (up and down a little with the ground)
    if (!k.water && groundAt && home !== null) {
      spot.set(nx, 0, nz);
      object.localToWorld(spot);
      const g = groundAt(spot.x, spot.z);
      if (g !== null) body.position.y = g - home;
    }
  };
  // (rules can make any thing spin or hop; animals just carry on)
  a.open = () => {};
  a.light = () => {};
  a.spin = () => {};
  a.hop = () => {};
  a.face = () => {};
  return a;
}

// Sunrise World: official assets (assets/world/registry.json)
// Each model is loaded once, then copied for every place it's used.
// Everything gets the Sunrise touch: soft shadows, gently rough materials.

import { THREE } from "./engine3d.js";
import { GLTFLoader } from "../../vendor/three/GLTFLoader.js";
import { collisionOf } from "../physics/shapes.js";

let registry = null;
let registryComing = null; // (being fetched: asked for twice at once, it's still one list)
// (the list and Sunrise's own models get this file's version, ?v=… from hello.html:
// the offline helper keeps a saved copy of a file for good, so a new list or a
// rebuilt model needs a new address to reach people)
const version = new URL(import.meta.url).search;
const loaded = {}; // id → a Promise of the model
const loader = new GLTFLoader();
// (each file is fetched once, even if many models use it: a pack's colour picture)
THREE.Cache.enabled = true;
// One material per pack and name, shared by all its models: one texture on
// the graphics card instead of one per model (a big saving on phones)
const sharedMaterials = {};

export function loadRegistry(base) {
  if (registry) return Promise.resolve(registry);
  registryComing = registryComing || fetchRegistry(base).finally(() => (registryComing = null)); // (failed: the next ask tries again)
  return registryComing;
}
async function fetchRegistry(base) {
  const response = await fetch((base || "assets/world/") + "registry.json" + version);
  if (!response.ok) throw new Error("Couldn't load World's things.");
  const list = await response.json();
  list.base = base || "assets/world/";
  list.byId = Object.fromEntries(list.items.map((i) => [i.id, i]));
  registry = list;
  return registry;
}

// A model by its registry id: a new copy each time (they share their
// shapes and materials, so copies are cheap)
export async function model(id) {
  const item = registry && registry.byId[id];
  if (!item) throw new Error("No such thing: " + id);
  if (!loaded[id])
    // (a model whose picture is another's (`picture`: the farm's crop looks share their ripe model's, tools/share-pictures.mjs):
    // that one first, so its material, picture and all, is the shared one this model takes by name; if it can't load,
    // this one still comes, plain)
    loaded[id] = (item.picture && item.picture !== id && registry.byId[item.picture] ? model(item.picture).catch(() => null) : Promise.resolve()).then(() => loader.loadAsync(registry.base + item.file + (/^sunrise\//.test(item.file) ? version : ""))).then(function (gltf) {
      const root = gltf.scene;
      // (its built-in collision (COL_ parts, made with the model: docs/COLLISION.md): kept as shapes, never drawn)
      root.updateMatrixWorld(true);
      const cols = [];
      root.traverse((o) => o.isMesh && /^COL_/.test(o.name) && cols.push(o));
      const v = new THREE.Vector3();
      collisions[id] = collisionOf(cols.map((o) => {
        const at = o.geometry.attributes.position;
        const points = [];
        for (let i = 0; i < at.count; i++) {
          v.fromBufferAttribute(at, i).applyMatrix4(o.matrixWorld);
          points.push(v.x, v.y, v.z);
        }
        return { name: o.name, points };
      }));
      for (const o of cols) o.removeFromParent();
      const pack = item.file.split("/")[0];
      root.traverse(function (o) {
        if (!o.isMesh) return;
        o.castShadow = true;
        o.receiveShadow = true;
        if (!o.material || !o.material.isMeshStandardMaterial) return;
        const key = pack + "/" + o.material.name;
        if (sharedMaterials[key]) {
          o.material.dispose();
          if (o.material.map) o.material.map.dispose();
          if (o.material.emissiveMap) o.material.emissiveMap.dispose(); // (stage 7h: the lanterns' glow pictures)
          o.material = sharedMaterials[key];
          return;
        }
        // (its picture is another model's that didn't load: used as it is, never kept as the shared one, so that model, when
        // it comes, still brings its picture)
        if (item.picture && !o.material.map) return;
        // (the Sunrise touch: soft, not shiny)
        o.material.roughness = Math.max(o.material.roughness, 0.75);
        o.material.metalness = 0;
        if (o.material.map) o.material.map.anisotropy = 4;
        sharedMaterials[key] = o.material;
      });
      // its size, for placing it and bumping into it
      const box = new THREE.Box3().setFromObject(root);
      item.size = box.getSize(new THREE.Vector3()).toArray().map((v) => Math.round(v * 100) / 100);
      return root;
    }, function (problem) {
      // (a file that didn't load (a slow first connection): forgotten too, so the next ask really tries again (the full
      // review: a kept failure was answered at once, never fetched again))
      delete loaded[id];
      throw problem;
    });
  return (await loaded[id]).clone();
}

// A model as parts to draw many at once (phase 3: every chair of the same
// kind is drawn in one go): its shapes, materials and where each sits,
// and its box (at its own size)
const templates = {};
const collisions = {}; // (each model's built-in collision, in its own metres)
export function template(id) {
  if (!templates[id])
    templates[id] = model(id).then(function (root) {
      root.updateMatrixWorld(true);
      const parts = [];
      root.traverse((o) => o.isMesh && parts.push({ geometry: o.geometry, material: o.material, matrix: o.matrixWorld.clone() }));
      // (its collision: built into its file, or for a bought model, kept in the registry: tools/kaykit-collision.mjs)
      const item = registry.byId[id];
      const own = collisions[id] && collisions[id].length ? collisions[id] : item && Array.isArray(item.collision) && item.collision.length ? item.collision : null;
      return { parts, box: new THREE.Box3().setFromObject(root), item, collision: own };
    }, function (problem) {
      // (a model that didn't load (a slow first connection): forgotten, so the next ask tries again)
      delete templates[id];
      throw problem;
    });
  return templates[id];
}

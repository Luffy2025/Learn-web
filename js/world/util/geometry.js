// Sunrise World: little helpers for 3D shapes, used by several parts
// (docs/WORLD-ARCHITECTURE.md: util, the bottom layer: Three.js straight
// from vendor, nothing from World's own files).

import * as THREE from "../../vendor/three/three.module.js";
import { mergeGeometries } from "../../vendor/three/BufferGeometryUtils.js";

// Many little pieces → one shape per material (it looks the same, but the
// graphics card draws it in a few goes instead of dozens: important on phones)
export function mergeByMaterial(group) {
  group.updateMatrixWorld(true);
  const byMaterial = new Map();
  group.traverse(function (o) {
    if (!o.isMesh) return;
    if (/^COL_/.test(o.name)) return; // (a model's built-in collision (docs/COLLISION.md): never drawn; tools/collide.mjs reads it)
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const name of Object.keys(g.attributes)) if (!["position", "normal", "uv"].includes(name)) g.deleteAttribute(name);
    if (!g.attributes.uv) g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.applyMatrix4(o.matrixWorld);
    if (!byMaterial.has(o.material)) byMaterial.set(o.material, []);
    byMaterial.get(o.material).push(g);
  });
  const merged = new THREE.Group();
  for (const [material, list] of byMaterial) {
    const mesh = new THREE.Mesh(mergeGeometries(list, false), material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    merged.add(mesh);
  }
  merged.userData = group.userData;
  return merged;
}

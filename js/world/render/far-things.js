// Sunrise World: the landmarks seen from far off (docs/design/EXPLORE_WORLD_PRD.md,
// stage 3; docs/PERFORMANCE.md: a cheap stand-in for what's far away). The
// castle, the clock tower, the lighthouse, the waterfalls… each made once from
// its own blocks, in plain colours, all joined into one mesh: one thing to
// draw for every landmark. Where the land near you is shown properly, its own
// landmarks are drawn up close instead, so the stand-ins there are left out.
//   const far = makeFarThings(list, { height(x, z), half })   list: [{ a, x, z, r }] in tiles
//   far.mesh, far.hole(loaded(cx, cz)), far.dispose()
import { THREE } from "./engine3d.js";
import { kit } from "./kits.js";
import { mergeGeometries } from "../../vendor/three/BufferGeometryUtils.js";
import { CHUNK } from "../land/terrain.js";

// (one landmark's blocks as one geometry, each corner coloured by its material, placed in the scene)
function landmarkGeometry(e, y, half) {
  const k = kit(e.a);
  k.group.updateMatrixWorld(true);
  const place = new THREE.Matrix4().compose(new THREE.Vector3(e.x - half, y, e.z - half), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), e.r || 0), new THREE.Vector3(1, 1, 1));
  const list = [];
  k.group.traverse(function (o) {
    if (!o.isMesh) return;
    const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(new THREE.Matrix4().multiplyMatrices(place, o.matrixWorld));
    for (const name of Object.keys(g.attributes)) if (name !== "position" && name !== "normal") g.deleteAttribute(name);
    const colour = (Array.isArray(o.material) ? o.material[0] : o.material).color || new THREE.Color(0xcccccc);
    const n = g.attributes.position.count;
    const colours = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) colours.set([colour.r, colour.g, colour.b], i * 3);
    g.setAttribute("color", new THREE.BufferAttribute(colours, 3));
    list.push(g);
  });
  return list.length ? mergeGeometries(list, false) : null;
}

export function makeFarThings(list, options) {
  const o = options || {};
  const half = o.half || 0;
  const items = [];
  for (const e of list) {
    const geometry = landmarkGeometry(e, o.height ? o.height(e.x, e.z) : 0, half);
    if (geometry) items.push({ cx: Math.floor(e.x / CHUNK), cz: Math.floor(e.z / CHUNK), geometry });
  }
  const material = new THREE.MeshLambertMaterial({ vertexColors: true });
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), material);
  mesh.name = "farThings";
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.frustumCulled = false;
  let shownKey = null;
  return {
    mesh,
    count: () => (shownKey === null ? 0 : shownKey.split("").filter((c) => c === "1").length),
    // The ones to draw: all but those on the pieces shown up close (loaded(cx, cz) → true). Joined again only when that changes
    hole(loaded) {
      const on = items.map((it) => !loaded(it.cx, it.cz));
      const key = on.map((v) => (v ? "1" : "0")).join("");
      if (key === shownKey) return;
      shownKey = key;
      const parts = items.filter((it, k) => on[k]).map((it) => it.geometry);
      mesh.geometry.dispose();
      mesh.geometry = parts.length ? mergeGeometries(parts, false) || new THREE.BufferGeometry() : new THREE.BufferGeometry();
      mesh.visible = parts.length > 0;
    },
    dispose() {
      mesh.geometry.dispose();
      for (const it of items) it.geometry.dispose();
      material.dispose();
    },
  };
}

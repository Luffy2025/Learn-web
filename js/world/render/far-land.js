// Sunrise World: the far-off land, drawn (Three.js): one light mesh, out to
// the edge of the fog, worked out from the land (land/terrain.js). Moved out
// of terrain.js (T2.1) so the land stays plain data with no drawing code.
import { THREE } from "./engine3d.js";
import { CHUNK } from "../land/terrain.js";

// ----- The far-off land: one light mesh, a piece of land (16 tiles) a square,
// out to the edge of the fog; the pieces near you have a hole in it (they're
// drawn properly). Worked out again when you've gone a long way.
const farColours = {
  ".": new THREE.Color(0xd9c59a),
  s: new THREE.Color(0xf2d9a6),
  p: new THREE.Color(0xdcd5dc),
  k: new THREE.Color(0x8f877f),
  w: new THREE.Color(0xf4f7fb),
  d: new THREE.Color(0x9c6b45),
};
const farRock = new THREE.Color(0x6e665f); // (steep mountain sides: bare rock)
export const biomeTints = {
  f: new THREE.Color(0x3f8f55), // (forest: deep green)
  d: new THREE.Color(0xc9c36a), // (dry: golden)
  c: new THREE.Color(0x79b39a), // (cold: blue-green)
  a: new THREE.Color(0x8fa88a), // (high up: grey-green)
};
export function makeFarLand(land, options) {
  const o = options || {};
  const step = o.step || CHUNK; // (tiles a square: 16, or 8 for finer hills)
  const per = CHUNK / step; // (squares a piece)
  const cells = Math.round((o.cells || 64) / (2 * per)) * 2 * per; // (squares each way)
  const grass = new THREE.Color(o.grass || 0x93d873);
  const n = cells + 1;
  const positions = new Float32Array(n * n * 3);
  const colours = new Float32Array(n * n * 3);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(colours, 3));
  const material = new THREE.MeshLambertMaterial({ vertexColors: true });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.receiveShadow = false;
  mesh.castShadow = false;
  mesh.frustumCulled = false;
  mesh.name = "farLand";
  let middle = null; // [cx, cz]: the piece in the middle
  const c = new THREE.Color();
  const looks = [];
  // (the land's look at each point, kept: moving on only works out the new edge, not all of it again
  // (docs/PERFORMANCE.md: no big job in one frame); the points no longer in it are let go)
  let known = new Map();
  // Centre it on a piece (heights worked out again); half: the scene's offset
  function centre(cx, cz, half) {
    middle = [cx, cz];
    const keep = new Map();
    for (let b = 0; b < n; b++)
      for (let a = 0; a < n; a++) {
        const k = b * n + a;
        const x = cx * CHUNK + (a - cells / 2) * step;
        const z = cz * CHUNK + (b - cells / 2) * step;
        const key = x * 65536 + z;
        const look = (looks[k] = known.get(key) || land.look(x, z));
        keep.set(key, look);
        positions[k * 3] = (a - cells / 2) * step;
        positions[k * 3 + 1] = look.h - 0.12;
        positions[k * 3 + 2] = (b - cells / 2) * step;
      }
    for (let b = 0; b < n; b++)
      for (let a = 0; a < n; a++) {
        const k = b * n + a;
        const look = looks[k];
        if (look.t === "g") c.copy(grass).lerp(biomeTints[look.b] || grass, look.b === "m" ? 0 : 0.7).offsetHSL(0.01, 0.16, -0.12); // (the same deeper green as up close)
        else c.copy(farColours[look.t] || farColours.s);
        // (steep mountain sides: rock showing through, as up close)
        const h = look.h;
        const sx = Math.abs(looks[b * n + Math.min(n - 1, a + 1)].h - h) + Math.abs(looks[b * n + Math.max(0, a - 1)].h - h);
        const sz = Math.abs(looks[Math.min(n - 1, b + 1) * n + a].h - h) + Math.abs(looks[Math.max(0, b - 1) * n + a].h - h);
        const steep = (sx + sz) / (4 * step);
        if (h > 0.08 && steep > 0.25 && look.t !== "w") c.lerp(farRock, Math.min(0.9, (steep - 0.25) * 2.5));
        colours[k * 3] = c.r;
        colours[k * 3 + 1] = c.g;
        colours[k * 3 + 2] = c.b;
      }
    known = keep;
    geometry.attributes.position.needsUpdate = true;
    geometry.attributes.color.needsUpdate = true;
    mesh.position.set(cx * CHUNK - half, 0, cz * CHUNK - half);
  }
  // The squares to draw: all but the pieces that are shown up close (loaded(cx, cz) → true)
  function hole(loaded) {
    if (!middle) return;
    const index = [];
    for (let b = 0; b < cells; b++)
      for (let a = 0; a < cells; a++) {
        const pa = middle[0] + Math.floor((a - cells / 2) / per);
        const pb = middle[1] + Math.floor((b - cells / 2) / per);
        if (loaded(pa, pb) || !land.inside(pa, pb)) continue;
        const p = b * n + a;
        index.push(p, p + n, p + n + 1, p, p + n + 1, p + 1);
      }
    geometry.setIndex(index);
    geometry.computeVertexNormals();
  }
  return {
    mesh,
    centre,
    hole,
    middle: () => middle,
    reach: (cells / 2) * step, // (tiles from the middle to the edge)
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}

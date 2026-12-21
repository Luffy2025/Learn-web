// Sunrise World: Model Maker's shapes as editable meshes (docs/design/CORE_MODEL_EDIT_MODE_PRD.md, R1). Plain data:
// given a shape's triangles (its geometry's numbers, from modelmaker.js), the mesh Edit Mode starts from, the same
// shape: points at the same place merged, two flat triangles making a square (or any four-sided face) joined back into
// one face, the part's size folded into the points, and its smooth angle (Blender's "smooth by angle"): the edges
// that were sharp before (where the shape had split normals) stay sharp, the smooth ones smooth.
//   meshOfTriangles({ positions, normals, index }, size) → { mesh, angle, mismatched }
//     positions, normals: flat [x, y, z, …] per corner; index: flat [a, b, c, …] or null (every three corners a
//     triangle); size: [x, y, z] (the part's k); angle in degrees; mismatched: edges the angle can't keep as they were

const KEY = 1e4; // (points closer than 0.1 mm are one)
const FLAT = 0.9995; // (two triangles this nearly facing the same way are one flat face)
const SAME = 0.999; // (normals this close are the same: an edge smooth across)

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => {
  const l = Math.hypot(a[0], a[1], a[2]);
  return l > 1e-12 ? [a[0] / l, a[1] / l, a[2] / l] : [0, 0, 0];
};

export function meshOfTriangles(g, size) {
  const k = size || [1, 1, 1];
  const n = g.positions.length / 3;
  const order = g.index ? Array.from(g.index) : [...Array(n).keys()];
  // (the points, merged)
  const points = [];
  const byKey = new Map();
  const merged = new Array(n);
  for (let i = 0; i < n; i++) {
    const p = [g.positions[i * 3] * k[0], g.positions[i * 3 + 1] * k[1], g.positions[i * 3 + 2] * k[2]];
    const key = p.map((v) => Math.round(v * KEY)).join(",");
    if (!byKey.has(key)) {
      byKey.set(key, points.length);
      points.push(p);
    }
    merged[i] = byKey.get(key);
  }
  // (the triangles, without the ones that are only a line or a point; each corner's original normal kept)
  const tris = [];
  for (let t = 0; t < order.length; t += 3) {
    const c = [order[t], order[t + 1], order[t + 2]];
    const v = c.map((i) => merged[i]);
    if (v[0] === v[1] || v[1] === v[2] || v[0] === v[2]) continue;
    const face = unit(cross(sub(points[v[1]], points[v[0]]), sub(points[v[2]], points[v[0]])));
    if (!face[0] && !face[1] && !face[2]) continue;
    const normals = c.map((i) => (g.normals ? unit([g.normals[i * 3] / k[0], g.normals[i * 3 + 1] / k[1], g.normals[i * 3 + 2] / k[2]]) : face));
    tris.push({ v, face, normals, with: -1 });
  }
  // (each edge's triangles: "a,b" with a < b)
  const edgeKey = (a, b) => (a < b ? a + "," + b : b + "," + a);
  const byEdge = new Map();
  tris.forEach((t, i) => {
    for (let c = 0; c < 3; c++) {
      const e = edgeKey(t.v[c], t.v[(c + 1) % 3]);
      if (!byEdge.has(e)) byEdge.set(e, []);
      byEdge.get(e).push(i);
    }
  });
  const normalAt = (t, point) => t.normals[t.v.indexOf(point)];
  // (an edge smooth before: both its triangles had the same normals at both its ends)
  const smoothBefore = (a, b, t1, t2) => dot(normalAt(t1, a), normalAt(t2, a)) > SAME && dot(normalAt(t1, b), normalAt(t2, b)) > SAME;
  // (a flat fan of triangles all round one point (a cylinder's or a cone's cap) is one face with many corners, its middle
  // point gone, as Blender's cylinder: so loops run round its edge)
  const around = new Map();
  tris.forEach((t, i) => t.v.forEach((v) => (around.has(v) ? around.get(v).push(i) : around.set(v, [i]))));
  const caps = [];
  for (const [centre, list] of around) {
    if (list.length < 5 || list.length > 32 || list.some((i) => tris[i].with !== -1)) continue;
    if (list.some((i) => dot(tris[i].face, tris[list[0]].face) < FLAT)) continue;
    // (each triangle's outer edge, the way round it runs; chained, they must close in one ring using every triangle)
    const next = new Map();
    for (const i of list) {
      const v = tris[i].v;
      const c = v.indexOf(centre);
      next.set(v[(c + 1) % 3], v[(c + 2) % 3]);
    }
    if (next.size !== list.length) continue;
    const ring = [next.keys().next().value];
    while (ring.length <= list.length && next.has(ring[ring.length - 1]) && next.get(ring[ring.length - 1]) !== ring[0]) ring.push(next.get(ring[ring.length - 1]));
    if (ring.length !== list.length || next.get(ring[ring.length - 1]) !== ring[0]) continue;
    list.forEach((i) => (tris[i].with = -2)); // (used by the cap)
    caps.push(ring);
  }
  // (joining pairs: each triangle with the one across its longest edge, if that one's longest edge is the same one,
  // they lie flat together and the edge was smooth: how a four-sided face is split in two)
  const longest = (t) => {
    let best = 0;
    let len = -1;
    for (let c = 0; c < 3; c++) {
      const l = dot(sub(points[t.v[(c + 1) % 3]], points[t.v[c]]), sub(points[t.v[(c + 1) % 3]], points[t.v[c]]));
      if (l > len + 1e-12) (len = l), (best = c);
    }
    return edgeKey(t.v[best], t.v[(best + 1) % 3]);
  };
  tris.forEach((t, i) => {
    if (t.with !== -1) return;
    const e = longest(t);
    const pair = byEdge.get(e);
    if (!pair || pair.length !== 2) return;
    const j = pair[0] === i ? pair[1] : pair[0];
    const u = tris[j];
    if (u.with !== -1 || longest(u) !== e || dot(t.face, u.face) < FLAT) return;
    const [a, b] = e.split(",").map(Number);
    if (!smoothBefore(a, b, t, u)) return;
    t.with = j;
    u.with = i;
  });
  const faces = caps.slice();
  tris.forEach((t, i) => {
    if (t.with === -2) return; // (in a cap)
    if (t.with < 0) return faces.push(t.v.slice());
    if (t.with < i) return; // (the pair's other half already made it)
    const u = tris[t.with];
    // (the four corners in order: this triangle's, with the other's corner not on the shared edge put in between)
    const far = u.v.find((x) => !t.v.includes(x));
    for (let c = 0; c < 3; c++) {
      const a = t.v[c];
      const b = t.v[(c + 1) % 3];
      if (u.v.includes(a) && u.v.includes(b)) {
        const quad = [];
        for (let d = 0; d < 3; d++) {
          quad.push(t.v[(c + 1 + d) % 3]);
          if (d === 2) quad.push(far);
        }
        return faces.push(quad);
      }
    }
  });
  // (the smooth angle: between the steepest smooth edge and the gentlest sharp one)
  let steepestSmooth = 0;
  let gentlestSharp = 180;
  const edges = [];
  for (const [e, list] of byEdge) {
    if (list.length !== 2) continue;
    const [a, b] = e.split(",").map(Number);
    const t1 = tris[list[0]];
    const t2 = tris[list[1]];
    if (t1.with === list[1] || (t1.with === -2 && t2.with === -2)) continue; // (inside a joined face or a cap)
    const angle = (Math.acos(Math.max(-1, Math.min(1, dot(t1.face, t2.face)))) * 180) / Math.PI;
    const smooth = smoothBefore(a, b, t1, t2);
    edges.push({ angle, smooth });
    if (smooth) steepestSmooth = Math.max(steepestSmooth, angle);
    else gentlestSharp = Math.min(gentlestSharp, angle);
  }
  const angle = steepestSmooth < gentlestSharp ? Math.round(((steepestSmooth + gentlestSharp) / 2) * 10) / 10 : Math.round(steepestSmooth * 10) / 10 + 0.1;
  const mismatched = edges.filter((e) => (e.angle > angle) === e.smooth).length;
  // (points no face uses: dropped, the faces' numbers moved down)
  const used = [...new Set(faces.flat())].sort((a, b) => a - b);
  const renumber = new Map(used.map((v, i) => [v, i]));
  return { mesh: { points: used.map((v) => points[v]), faces: faces.map((f) => f.map((v) => renumber.get(v))) }, angle, mismatched };
}

// Sunrise World: Model Maker's editable mesh (docs/design/CORE_MODEL_EDIT_MODE_PRD.md). Plain data: no Three.js, no
// page, so it's tested in Node (tests/node/model-mesh.mjs).
//
// A mesh is { points: [[x, y, z], …] (metres, in its part's own space), faces: [[i, j, k, …], …] (each face's corners,
// anticlockwise seen from outside, 3 to 32 of them) }. Every tool makes a new mesh (so undo keeps the old one).
// For finding neighbours it's read as half-edges, the way Blender's BMesh is: each edge two half-edges, one per side
// (from → to, its face, the next one round that face, its twin the other way), a missing twin where the edge is open.
//   fromFaces(points, faces) → a mesh (copied)          whole(mesh) → { ok, why }
//   halfEdges(mesh) → { list, at(from, to) }              count(mesh) → { points, faces, triangles }
//   encode(mesh) → { mv, mf } (saved: base64 text)        decode({ mv, mf }) → a mesh, or null if anything's wrong
// Saved: the points as whole millimetres, 16-bit, x y z each; the faces as each one's number of corners then its
// points' numbers, 16-bit; both little-endian, then base64. Only numbers once read, every one checked.

export const MOST_POINTS = 4000; // (in a model's edited parts together: the PRD's R10)
export const MOST_TRIANGLES = 8000;
export const MOST_CORNERS = 32; // (a face)
const REACH = 16000; // (millimetres: a point at most 16 m from its part's middle)

export const fromFaces = (points, faces) => ({ points: points.map((p) => [p[0], p[1], p[2]]), faces: faces.map((f) => f.slice()) });

export function count(mesh) {
  let triangles = 0;
  for (const f of mesh.faces) triangles += f.length - 2;
  return { points: mesh.points.length, faces: mesh.faces.length, triangles };
}

// The half-edges: one per face corner (from this corner to the next), keyed "from>to"; twin = the key the other way
export function halfEdges(mesh) {
  const list = [];
  const byKey = new Map();
  mesh.faces.forEach((f, face) => {
    const first = list.length;
    for (let c = 0; c < f.length; c++) {
      const h = { from: f[c], to: f[(c + 1) % f.length], face, corner: c, next: first + ((c + 1) % f.length), prev: first + ((c + f.length - 1) % f.length), twin: -1 };
      byKey.set(h.from + ">" + h.to, list.length);
      list.push(h);
    }
  });
  for (const h of list) {
    const t = byKey.get(h.to + ">" + h.from);
    h.twin = t === undefined ? -1 : t;
  }
  return { list, at: (from, to) => byKey.get(from + ">" + to) };
}

// Whole: every face 3 to 32 corners, its points real and different; each edge in one or two faces, and if two, the
// faces running opposite ways along it (both seen from outside); no two faces with the same points
export function whole(mesh) {
  const n = mesh.points.length;
  for (const p of mesh.points) if (!Array.isArray(p) || p.length !== 3 || !p.every(Number.isFinite)) return { ok: false, why: "a point isn't three numbers" };
  const used = new Set();
  const directed = new Set();
  const shapes = new Set();
  for (let i = 0; i < mesh.faces.length; i++) {
    const f = mesh.faces[i];
    if (!Array.isArray(f) || f.length < 3 || f.length > MOST_CORNERS) return { ok: false, why: "face " + i + " has " + (f && f.length) + " corners" };
    if (new Set(f).size !== f.length) return { ok: false, why: "face " + i + " uses a point twice" };
    for (const v of f) {
      if (!Number.isInteger(v) || v < 0 || v >= n) return { ok: false, why: "face " + i + " uses a point that isn't there" };
      used.add(v);
    }
    const key = f.slice().sort((a, b) => a - b).join(",");
    if (shapes.has(key)) return { ok: false, why: "face " + i + " repeats another face" };
    shapes.add(key);
    for (let c = 0; c < f.length; c++) {
      const e = f[c] + ">" + f[(c + 1) % f.length];
      if (directed.has(e)) return { ok: false, why: "an edge is used the same way by two faces (faces turned the wrong way, or three faces on one edge)" };
      directed.add(e);
    }
  }
  if (used.size !== n) return { ok: false, why: n - used.size + " point(s) in no face" };
  return { ok: true, why: "" };
}

// ----- Saved form -----
const B64 = /^[A-Za-z0-9+/]*={0,2}$/;
function toBase64(u16) {
  const bytes = new Uint8Array(u16.length * 2);
  for (let i = 0; i < u16.length; i++) {
    bytes[i * 2] = u16[i] & 255;
    bytes[i * 2 + 1] = (u16[i] >> 8) & 255;
  }
  let text = "";
  for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192));
  return btoa(text);
}
function fromBase64(text, most) {
  if (typeof text !== "string" || text.length % 4 !== 0 || text.length > Math.ceil((most * 2) / 3) * 4 + 4 || !B64.test(text)) return null;
  let raw;
  try {
    raw = atob(text);
  } catch (e) {
    return null;
  }
  if (raw.length % 2) return null;
  const out = new Array(raw.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = raw.charCodeAt(i * 2) | (raw.charCodeAt(i * 2 + 1) << 8);
  return out;
}

export function encode(mesh) {
  const mv = [];
  for (const p of mesh.points) for (const v of p) mv.push(Math.max(-REACH, Math.min(REACH, Math.round(v * 1000))) & 0xffff);
  const mf = [];
  for (const f of mesh.faces) mf.push(f.length, ...f);
  return { mv: toBase64(mv), mf: toBase64(mf) };
}

export function decode(saved) {
  if (!saved || typeof saved !== "object") return null;
  const mv = fromBase64(saved.mv, MOST_POINTS * 3);
  const mf = fromBase64(saved.mf, MOST_TRIANGLES * 3 + MOST_TRIANGLES);
  if (!mv || !mf || mv.length % 3 || !mv.length) return null;
  const points = [];
  for (let i = 0; i < mv.length; i += 3) {
    const p = [mv[i], mv[i + 1], mv[i + 2]].map((u) => (u > 32767 ? u - 65536 : u));
    if (p.some((v) => v < -REACH || v > REACH)) return null;
    points.push(p.map((v) => v / 1000));
  }
  if (points.length > MOST_POINTS) return null;
  const faces = [];
  for (let i = 0; i < mf.length; ) {
    const n = mf[i];
    if (n < 3 || n > MOST_CORNERS || i + 1 + n > mf.length) return null;
    faces.push(mf.slice(i + 1, i + 1 + n));
    i += 1 + n;
  }
  const mesh = { points, faces };
  if (count(mesh).triangles > MOST_TRIANGLES || !whole(mesh).ok) return null;
  return mesh;
}

// ----- Selecting (T1.8): a selection is { mode: "point" | "edge" | "face", items: Set } (points by number, edges by
// "a,b" with a < b, faces by number), kept per mode as Blender keeps them; switching mode carries it across -----
//   edgeKey(a, b)  edgesOf(mesh) → [[a, b], …]  pointsOf(mesh, sel) → Set of points (what tools move)
//   convert(mesh, sel, mode) → the selection in another mode
//   edgeLoop(mesh, a, b) → { points, edges } of the loop through edge a–b: across four-sided faces through points with
//     four edges, and along a face with more than four corners (a cylinder's cap) where it meets one; stopping at the
//     mesh's open edge or anywhere else (as Blender's alt-click)
//   grow, shrink, invert (mesh, sel) → a new selection; middle(mesh, points) → [x, y, z]
export const edgeKey = (a, b) => (a < b ? a + "," + b : b + "," + a);
export function edgesOf(mesh) {
  const seen = new Map();
  for (const f of mesh.faces) for (let c = 0; c < f.length; c++) seen.set(edgeKey(f[c], f[(c + 1) % f.length]), [Math.min(f[c], f[(c + 1) % f.length]), Math.max(f[c], f[(c + 1) % f.length])]);
  return [...seen.values()];
}
function neighbours(mesh) {
  const near = mesh.points.map(() => new Set());
  for (const f of mesh.faces)
    for (let c = 0; c < f.length; c++) {
      near[f[c]].add(f[(c + 1) % f.length]);
      near[f[(c + 1) % f.length]].add(f[c]);
    }
  return near;
}
export function pointsOf(mesh, sel) {
  const out = new Set();
  if (sel.mode === "point") sel.items.forEach((v) => out.add(v));
  else if (sel.mode === "edge") sel.items.forEach((e) => e.split(",").forEach((v) => out.add(Number(v))));
  else sel.items.forEach((i) => mesh.faces[i] && mesh.faces[i].forEach((v) => out.add(v)));
  return out;
}
export function convert(mesh, sel, mode) {
  if (sel.mode === mode) return { mode, items: new Set(sel.items) };
  const pts = pointsOf(mesh, sel);
  if (mode === "point") return { mode, items: pts };
  if (mode === "edge") {
    // (from faces: their edges; from points: the edges with both ends picked)
    const items = new Set();
    if (sel.mode === "face") sel.items.forEach((i) => mesh.faces[i].forEach((v, c, f) => items.add(edgeKey(v, f[(c + 1) % f.length]))));
    else for (const [a, b] of edgesOf(mesh)) if (pts.has(a) && pts.has(b)) items.add(edgeKey(a, b));
    return { mode, items };
  }
  const edges = sel.mode === "edge" ? sel.items : null;
  const items = new Set();
  mesh.faces.forEach((f, i) => {
    if (edges ? f.every((v, c) => edges.has(edgeKey(v, f[(c + 1) % f.length]))) : f.every((v) => pts.has(v))) items.add(i);
  });
  return { mode, items };
}
export function edgeLoop(mesh, a, b) {
  const near = neighbours(mesh);
  const facesAt = new Map(); // (an edge's faces)
  mesh.faces.forEach((f, i) => f.forEach((v, c) => {
    const k = edgeKey(v, f[(c + 1) % f.length]);
    if (!facesAt.has(k)) facesAt.set(k, []);
    facesAt.get(k).push(i);
  }));
  const points = new Set([a, b]);
  const edges = new Set([edgeKey(a, b)]);
  const walk = (prev, cur) => {
    for (let steps = 0; steps < mesh.points.length; steps++) {
      const faces = facesAt.get(edgeKey(prev, cur)) || [];
      let next = -1;
      const big = faces.find((i) => mesh.faces[i].length > 4);
      if (big !== undefined) {
        // (along the big face's edge, the same way round)
        const f = mesh.faces[big];
        const c = f.indexOf(cur);
        next = f[(c + 1) % f.length] === prev ? f[(c + f.length - 1) % f.length] : f[(c + 1) % f.length];
      } else if (near[cur].size === 4 && faces.length === 2) {
        // (straight across: of cur's four neighbours, the one sharing no face with the edge we came along)
        const used = new Set(faces.flatMap((i) => mesh.faces[i]));
        const options = [...near[cur]].filter((n) => n !== prev && !used.has(n));
        if (options.length === 1) next = options[0];
      }
      if (next < 0 || edges.has(edgeKey(cur, next))) return;
      edges.add(edgeKey(cur, next));
      if (points.has(next)) return; // (round to where it started)
      points.add(next);
      prev = cur;
      cur = next;
    }
  };
  walk(a, b);
  walk(b, a);
  return { points, edges };
}
const allOf = (mesh, mode) => (mode === "point" ? mesh.points.map((_, i) => i) : mode === "edge" ? edgesOf(mesh).map(([a, b]) => edgeKey(a, b)) : mesh.faces.map((_, i) => i));
export function grow(mesh, sel) {
  // (one ring further: points: every point joined by an edge; edges and faces: every one touching a picked point, as
  // Blender's "Select More" with its "face step")
  const pts = pointsOf(mesh, sel);
  if (sel.mode === "point") {
    const near = neighbours(mesh);
    const out = new Set(pts);
    pts.forEach((v) => near[v].forEach((n) => out.add(n)));
    return { mode: "point", items: out };
  }
  const out = new Set(sel.items);
  if (sel.mode === "edge") for (const [a, b] of edgesOf(mesh)) (pts.has(a) || pts.has(b)) && out.add(edgeKey(a, b));
  else mesh.faces.forEach((f, i) => f.some((v) => pts.has(v)) && out.add(i));
  return { mode: sel.mode, items: out };
}
export function shrink(mesh, sel) {
  // (the ring at the selection's edge let go: points: those with an unpicked neighbour; edges and faces: those touching
  // an unpicked one)
  if (sel.mode === "point") {
    const near = neighbours(mesh);
    return { mode: "point", items: new Set([...sel.items].filter((v) => [...near[v]].every((n) => sel.items.has(n)))) };
  }
  const all = allOf(mesh, sel.mode);
  const outside = pointsOf(mesh, { mode: sel.mode, items: new Set(all.filter((x) => !sel.items.has(x))) });
  return { mode: sel.mode, items: new Set([...sel.items].filter((x) => [...pointsOf(mesh, { mode: sel.mode, items: new Set([x]) })].every((v) => !outside.has(v)))) };
}
export const invert = (mesh, sel) => ({ mode: sel.mode, items: new Set(allOf(mesh, sel.mode).filter((x) => !sel.items.has(x))) });
export function middle(mesh, points) {
  const m = [0, 0, 0];
  for (const v of points) for (let k = 0; k < 3; k++) m[k] += mesh.points[v][k];
  return points.size ? m.map((x) => x / points.size) : m;
}

// ----- Stage 2's tools (docs/design/CORE_MODEL_EDIT_MODE_PRD.md, "The contract: stage 2"): each takes the mesh and
// what's picked and gives back { mesh, sel } (the new shape and what's picked after) or { why } (a refusal in plain
// words: nothing changes). Every result is whole (whole()), inside the room left in the model's limits (`room`:
// { points, triangles }, the model's other edited parts already taken off) and never turned inside out.
//   extrude(mesh, sel, { distance, each, room })   faces (regions together, or each on its own), or open edges
//   inset(mesh, sel, { thickness, each, room })      remove(mesh, sel, { room })
//   merge(mesh, sel, { room })                       fill(mesh, sel, { room })
//   startAmount(mesh, sel, tool) → the distance or thickness a tool starts at
const ROOM = { points: MOST_POINTS, triangles: MOST_TRIANGLES };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const times = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const length = (a) => Math.hypot(a[0], a[1], a[2]);
const unit = (a) => {
  const l = length(a);
  return l > 1e-12 ? times(a, 1 / l) : [0, 0, 0];
};
// (a face's direction times twice its area: Newell's sum, right for faces with any number of corners, bent or not)
export function faceArea(mesh, f) {
  const n = [0, 0, 0];
  for (let c = 0; c < f.length; c++) {
    const p = mesh.points[f[c]];
    const q = mesh.points[f[(c + 1) % f.length]];
    n[0] += (p[1] - q[1]) * (p[2] + q[2]);
    n[1] += (p[2] - q[2]) * (p[0] + q[0]);
    n[2] += (p[0] - q[0]) * (p[1] + q[1]);
  }
  return n;
}
// (the points no face uses taken out, the faces renumbered)
function compact(mesh) {
  const used = new Map();
  const points = [];
  const faces = mesh.faces.map((f) =>
    f.map((v) => {
      if (!used.has(v)) {
        used.set(v, points.length);
        points.push(mesh.points[v]);
      }
      return used.get(v);
    }),
  );
  return { mesh: { points, faces }, map: used };
}
function fits(mesh, room) {
  const r = room || ROOM;
  const n = count(mesh);
  if (n.points > r.points) return "That would be over the points this model can have (" + MOST_POINTS.toLocaleString() + " in its edited parts).";
  if (n.triangles > r.triangles) return "That would be over the triangles this model can have (" + MOST_TRIANGLES.toLocaleString() + " in its edited parts).";
  if (mesh.points.some((p) => p.some((x) => Math.abs(x) > REACH / 1000))) return "That goes too far from the part's middle.";
  return "";
}
function done(mesh, sel, room, broken) {
  const over = fits(mesh, room);
  if (over) return { why: over };
  if (!whole(mesh).ok) return { why: broken };
  return { mesh, sel };
}
// (the picked faces in groups: faces sharing an edge are one region; `each`: every face on its own)
function regions(mesh, faces, each) {
  const list = [...faces];
  if (each) return list.map((f) => [f]);
  const inSet = new Set(list);
  const byEdge = new Map();
  for (const i of list) mesh.faces[i].forEach((v, c, f) => {
    const k = edgeKey(v, f[(c + 1) % f.length]);
    if (!byEdge.has(k)) byEdge.set(k, []);
    byEdge.get(k).push(i);
  });
  const seen = new Set();
  const out = [];
  for (const start of list) {
    if (seen.has(start)) continue;
    const group = [];
    const todo = [start];
    seen.add(start);
    while (todo.length) {
      const i = todo.pop();
      group.push(i);
      mesh.faces[i].forEach((v, c, f) => {
        for (const j of byEdge.get(edgeKey(v, f[(c + 1) % f.length])) || []) if (inSet.has(j) && !seen.has(j)) (seen.add(j), todo.push(j));
      });
    }
    out.push(group);
  }
  return out;
}
// (a group's outline: its faces' half-edges a→b whose other side isn't in the group)
function outline(mesh, group) {
  const inGroup = new Set(group);
  const he = halfEdges(mesh);
  const out = [];
  for (const i of group) {
    const f = mesh.faces[i];
    for (let c = 0; c < f.length; c++) {
      const a = f[c];
      const b = f[(c + 1) % f.length];
      const t = he.at(b, a);
      if (t === undefined || !inGroup.has(he.list[t].face)) out.push({ a, b, face: i });
    }
  }
  return out;
}
// (the shared step under extrude and inset: each group's points copied (all of them, or only its outline's), its faces
// pointed at the copies, a side face on each outline edge, wound [a, b, b′, a′] from the picked face's own a→b)
function lift(mesh, groups, all) {
  const points = mesh.points.map((p) => p.slice());
  const faces = mesh.faces.map((f) => f.slice());
  const copies = [];
  for (const group of groups) {
    const edge = outline(mesh, group);
    const copy = new Map();
    const want = all ? new Set(group.flatMap((i) => mesh.faces[i])) : new Set(edge.map((e) => e.a));
    for (const v of want) {
      copy.set(v, points.length);
      points.push(mesh.points[v].slice());
    }
    for (const i of group) faces[i] = mesh.faces[i].map((v) => (copy.has(v) ? copy.get(v) : v));
    for (const e of edge) faces.push([e.a, e.b, copy.get(e.b), copy.get(e.a)]);
    copies.push({ group, edge, copy });
  }
  return { points, faces, copies };
}
const facesOf = (mesh, sel) => (sel.mode === "face" ? new Set(sel.items) : convert(mesh, sel, "face").items);
export function extrude(mesh, sel, opts = {}) {
  const distance = Number(opts.distance) || 0;
  const faces = facesOf(mesh, sel);
  if (!faces.size) return extrudeEdges(mesh, sel, distance, opts.room);
  const groups = regions(mesh, faces, opts.each);
  for (const g of groups) {
    const n = g.reduce((s, i) => add3(s, faceArea(mesh, mesh.faces[i])), [0, 0, 0]);
    const size = g.reduce((s, i) => s + length(faceArea(mesh, mesh.faces[i])), 0);
    if (!outline(mesh, g).length || length(n) < 0.05 * size) return { why: "These faces close the shape: move them instead." };
  }
  const out = lift(mesh, groups, true);
  for (const { group, copy } of out.copies) {
    const way = times(unit(group.reduce((s, i) => add3(s, faceArea(mesh, mesh.faces[i])), [0, 0, 0])), distance);
    for (const [, c] of copy) out.points[c] = add3(out.points[c], way);
  }
  const { mesh: next, map } = compact({ points: out.points, faces: out.faces });
  void map;
  return done(next, { mode: "face", items: new Set(faces) }, opts.room, "These faces can't be pulled out here.");
}
function extrudeEdges(mesh, sel, distance, room) {
  if (sel.mode === "face" || !sel.items.size) return { why: "Pick faces, or open edges, to extrude." };
  const he = halfEdges(mesh);
  const pts = pointsOf(mesh, sel);
  const picked = sel.mode === "edge" ? [...sel.items].map((k) => k.split(",").map(Number)) : edgesOf(mesh).filter(([a, b]) => pts.has(a) && pts.has(b));
  const open = [];
  for (const [x, y] of picked) {
    const h1 = he.at(x, y);
    const h2 = he.at(y, x);
    if ((h1 !== undefined) === (h2 !== undefined)) return { why: "Pick faces, or open edges, to extrude." }; // (closed, or no such edge)
    const h = he.list[h1 !== undefined ? h1 : h2];
    open.push({ a: h.from, b: h.to, face: h.face });
  }
  if (!open.length) return { why: "Pick faces, or open edges, to extrude." };
  // (each point out along the sum of its edges' outward lines, each in that edge's own face)
  const way = new Map();
  for (const e of open) {
    const out = unit(cross(sub(mesh.points[e.b], mesh.points[e.a]), unit(faceArea(mesh, mesh.faces[e.face]))));
    for (const v of [e.a, e.b]) way.set(v, add3(way.get(v) || [0, 0, 0], out));
  }
  const points = mesh.points.map((p) => p.slice());
  const copy = new Map();
  for (const [v, w] of way) {
    const u = unit(w);
    if (!length(u)) return { why: "These edges can't be pulled out here." };
    copy.set(v, points.length);
    points.push(add3(mesh.points[v], times(u, distance)));
  }
  const faces = mesh.faces.map((f) => f.slice());
  for (const e of open) faces.push([e.b, e.a, copy.get(e.a), copy.get(e.b)]);
  const items = new Set(open.map((e) => edgeKey(copy.get(e.a), copy.get(e.b))));
  return done({ points, faces }, { mode: "edge", items }, room, "These edges can't be pulled out here.");
}
export function inset(mesh, sel, opts = {}) {
  const thickness = Math.max(0, Number(opts.thickness) || 0);
  const faces = facesOf(mesh, sel);
  if (!faces.size) return { why: "Pick faces to inset." };
  const groups = regions(mesh, faces, opts.each);
  for (const g of groups) {
    const edge = outline(mesh, g);
    if (!edge.length) return { why: "These faces close the shape: they have no edge to inset from." };
    if (new Set(edge.map((e) => e.a)).size !== edge.length) return { why: "These faces can't be inset: their outline touches itself." };
  }
  const out = lift(mesh, groups, false);
  for (const { edge, copy } of out.copies) {
    const into = new Map(edge.map((e) => [e.b, e])); // (the outline edge coming into each point)
    for (const e of edge) {
      const v = e.a;
      const before = into.get(v);
      const lineIn = (x) => unit(cross(unit(faceArea(mesh, mesh.faces[x.face])), sub(mesh.points[x.b], mesh.points[x.a])));
      const in1 = lineIn(before);
      const in2 = lineIn(e);
      const d = unit(add3(in1, in2));
      if (!length(d)) return { why: "These faces can't be inset here." };
      const stretch = 1 / Math.max(1 / 3, dot(d, in1));
      out.points[copy.get(v)] = add3(mesh.points[v], times(d, thickness * stretch));
    }
  }
  const next = { points: out.points, faces: out.faces };
  // (too thick: an inner edge running backwards (its corners crossed over), a picked face turned over or squeezed flat)
  for (const { edge, copy } of out.copies)
    for (const e of edge) if (dot(sub(next.points[copy.get(e.b)], next.points[copy.get(e.a)]), sub(mesh.points[e.b], mesh.points[e.a])) <= 0) return { why: "Too thick for these faces." };
  for (const i of faces) {
    const was = faceArea(mesh, mesh.faces[i]);
    const now = faceArea(next, next.faces[i]);
    if (dot(was, now) <= 1e-9 * length(was) * length(was)) return { why: "Too thick for these faces." };
  }
  return done(next, { mode: "face", items: new Set(faces) }, opts.room, "These faces can't be inset here.");
}
export function remove(mesh, sel, opts = {}) {
  if (!sel.items.size) return { why: "Nothing picked to delete." };
  const pts = pointsOf(mesh, sel);
  const gone = (f, i) =>
    sel.mode === "face" ? sel.items.has(i) : sel.mode === "edge" ? f.some((v, c) => sel.items.has(edgeKey(v, f[(c + 1) % f.length]))) : f.some((v) => pts.has(v));
  const faces = mesh.faces.filter((f, i) => !gone(f, i));
  if (faces.length === mesh.faces.length) return { why: "Nothing picked to delete." };
  if (!faces.length) return { why: "That's the whole shape: delete the part instead." };
  return done(compact({ points: mesh.points, faces }).mesh, { mode: sel.mode, items: new Set() }, opts.room, "That can't be deleted here.");
}
export function merge(mesh, sel, opts = {}) {
  const pts = pointsOf(mesh, sel);
  if (pts.size < 2) return { why: "Pick two or more points to merge." };
  const m = mesh.points.length;
  const points = mesh.points.concat([middle(mesh, pts)]);
  const faces = [];
  for (const f of mesh.faces) {
    let g = f.map((v) => (pts.has(v) ? m : v));
    g = g.filter((v, c) => v !== g[(c + g.length - 1) % g.length] || g.length === 1); // (repeats side by side: one corner)
    if (g.length < 3) continue;
    if (new Set(g).size !== g.length) return { why: "These can't be merged here." };
    faces.push(g);
  }
  // (two faces now on the same points: facing opposite ways they're a squeezed-flat pair, both go; else it's broken)
  const byShape = new Map();
  faces.forEach((f, i) => {
    const k = f.slice().sort((a, b) => a - b).join(",");
    if (!byShape.has(k)) byShape.set(k, []);
    byShape.get(k).push(i);
  });
  const drop = new Set();
  for (const list of byShape.values()) if (list.length === 2) list.forEach((i) => drop.add(i));
  else if (list.length > 2) return { why: "These can't be merged here." };
  const kept = faces.filter((_, i) => !drop.has(i));
  if (!kept.length) return { why: "That would merge away the whole shape." };
  const { mesh: next, map } = compact({ points, faces: kept });
  const items = new Set(map.has(m) ? [map.get(m)] : []);
  return done(next, { mode: "point", items }, opts.room, "These can't be merged here.");
}
export function fill(mesh, sel, opts = {}) {
  const why = "Pick all the edges round one hole to fill it.";
  if (sel.mode === "face" || !sel.items.size) return { why };
  const pts = pointsOf(mesh, sel);
  const he = halfEdges(mesh);
  // (the picked open edges; the new face goes the other way along each: from b back to a)
  const next = new Map();
  for (const h of he.list) {
    if (h.twin !== -1) continue;
    const picked = sel.mode === "edge" ? sel.items.has(edgeKey(h.from, h.to)) : pts.has(h.from) && pts.has(h.to);
    if (!picked) continue;
    if (next.has(h.to)) return { why };
    next.set(h.to, h.from);
  }
  if (!next.size) return { why };
  const shapes = new Set(mesh.faces.map((f) => f.slice().sort((a, b) => a - b).join(",")));
  const faces = mesh.faces.map((f) => f.slice());
  const made = [];
  const seen = new Set();
  for (const start of next.keys()) {
    if (seen.has(start)) continue;
    const face = [];
    let v = start;
    while (!seen.has(v)) {
      seen.add(v);
      face.push(v);
      v = next.get(v);
      if (v === undefined) return { why };
    }
    if (v !== start) return { why };
    if (face.length > MOST_CORNERS) return { why: "That hole has too many corners to fill (up to " + MOST_CORNERS + ")." };
    if (face.length < 3 || shapes.has(face.slice().sort((a, b) => a - b).join(","))) return { why };
    made.push(faces.length);
    faces.push(face);
  }
  return done({ points: mesh.points, faces }, { mode: "face", items: new Set(made) }, opts.room, why);
}
export function startAmount(mesh, sel, tool) {
  const round = (x) => Math.max(0.01, Math.round(x * 1000) / 1000);
  if (tool === "inset") {
    const faces = facesOf(mesh, sel);
    let shortest = Infinity;
    for (const g of regions(mesh, faces, false)) for (const e of outline(mesh, g)) shortest = Math.min(shortest, length(sub(mesh.points[e.b], mesh.points[e.a])));
    return Number.isFinite(shortest) ? round(shortest / 4) : 0.05;
  }
  const pts = pointsOf(mesh, sel);
  if (!pts.size) return 0.1;
  const lo = [Infinity, Infinity, Infinity];
  const hi = [-Infinity, -Infinity, -Infinity];
  for (const v of pts) for (let k = 0; k < 3; k++) (lo[k] = Math.min(lo[k], mesh.points[v][k])), (hi[k] = Math.max(hi[k], mesh.points[v][k]));
  return round(Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 10);
}

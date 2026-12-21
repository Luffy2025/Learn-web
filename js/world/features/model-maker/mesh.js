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

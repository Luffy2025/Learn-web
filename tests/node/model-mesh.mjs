// Model Maker's editable mesh (docs/design/CORE_MODEL_EDIT_MODE_PRD.md): its structure, its checks and its saved form
// (js/world/features/model-maker/mesh.js). Plain data: run in Node.
import "./lib/page-stub.mjs";
import * as M from "../../js/world/features/model-maker/mesh.js";
import * as MM from "../../js/world/features/model-maker/modelmaker.js";
import { meshOfTriangles } from "../../js/world/features/model-maker/shapes-to-mesh.js";

let failed = 0;
let passed = 0;
const check = (ok, what) => (ok ? passed++ : (failed++, console.log("FAIL " + what)));

// (a cube: 8 points, 6 four-sided faces, anticlockwise from outside)
const cube = () =>
  M.fromFaces(
    [[-0.5, -0.5, -0.5], [0.5, -0.5, -0.5], [0.5, 0.5, -0.5], [-0.5, 0.5, -0.5], [-0.5, -0.5, 0.5], [0.5, -0.5, 0.5], [0.5, 0.5, 0.5], [-0.5, 0.5, 0.5]],
    [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [2, 3, 7, 6], [1, 2, 6, 5], [0, 4, 7, 3]],
  );
// (a cylinder: n sides, two n-cornered caps)
function cylinder(n) {
  const points = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    points.push([Math.cos(a) * 0.5, -0.5, Math.sin(a) * 0.5], [Math.cos(a) * 0.5, 0.5, Math.sin(a) * 0.5]);
  }
  const faces = [];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    faces.push([2 * i, 2 * i + 1, 2 * j + 1, 2 * j]);
  }
  faces.push([...Array(n).keys()].map((i) => 2 * i)); // (the bottom)
  faces.push([...Array(n).keys()].reverse().map((i) => 2 * i + 1)); // (the top)
  return M.fromFaces(points, faces);
}
// (an open grid of w × h squares, each split into two triangles if `tri`)
function grid(w, h, tri) {
  const points = [];
  for (let j = 0; j <= h; j++) for (let i = 0; i <= w; i++) points.push([i / w - 0.5, 0, j / h - 0.5]);
  const faces = [];
  const at = (i, j) => j * (w + 1) + i;
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      if (tri) faces.push([at(i, j), at(i, j + 1), at(i + 1, j + 1)], [at(i, j), at(i + 1, j + 1), at(i + 1, j)]);
      else faces.push([at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)]);
    }
  return M.fromFaces(points, faces);
}

// ----- T1.1: the structure and its checks -----
const c = cube();
check(M.whole(c).ok, "a cube is whole: " + M.whole(c).why);
check(JSON.stringify(M.count(c)) === JSON.stringify({ points: 8, faces: 6, triangles: 12 }), "a cube's counts");
const he = M.halfEdges(c);
check(he.list.length === 24 && he.list.every((h) => h.twin >= 0), "a cube: 24 half-edges, every one with a twin (closed)");
check(he.list.every((h) => he.list[h.twin].twin === he.list.indexOf(h)), "twins are each other's");
check(he.list.every((h) => he.list[h.next].from === h.to), "next starts where this ends");
const cyl = cylinder(16);
check(M.whole(cyl).ok && M.count(cyl).triangles === 16 * 2 + 14 * 2, "a 16-sided cylinder with 16-cornered caps is whole");
const plane = grid(4, 4, false);
check(M.whole(plane).ok, "an open grid is whole");
check(M.halfEdges(plane).list.filter((h) => h.twin < 0).length === 16, "an open 4 × 4 grid has 16 open edges");
const bad = (mesh, what) => check(!M.whole(mesh).ok, what + " is refused");
bad(M.fromFaces(c.points, c.faces.concat([[0, 1]])), "a two-cornered face");
bad(M.fromFaces(c.points, c.faces.concat([[0, 1, 1, 2]])), "a face using a point twice");
bad(M.fromFaces(c.points, c.faces.map((f, i) => (i ? f : [0, 3, 2, 99]))), "a face with a missing point");
bad(M.fromFaces(c.points, c.faces.map((f, i) => (i ? f : f.slice().reverse()))), "a face turned the wrong way");
bad(M.fromFaces(c.points.concat([[9, 9, 9]]), c.faces), "a point in no face");
bad(M.fromFaces(c.points, c.faces.concat([[3, 2, 1, 0]])), "the same face twice (the other way round)");
bad(M.fromFaces(cylinder(40).points, cylinder(40).faces), "a 40-cornered face");

// ----- T1.2: the saved form -----
for (const [name, mesh] of [["cube", c], ["cylinder", cyl], ["grid", plane]]) {
  const saved = M.encode(mesh);
  const back = M.decode(saved);
  check(back && JSON.stringify(back.faces) === JSON.stringify(mesh.faces), name + ": the faces come back the same");
  check(back && back.points.every((p, i) => p.every((v, k) => Math.abs(v - mesh.points[i][k]) <= 0.0005)), name + ": the points within half a millimetre");
  check(back && JSON.stringify(M.encode(back)) === JSON.stringify(saved), name + ": saved again, the same text");
}
const good = M.encode(c);
const refused = (saved, what) => check(M.decode(saved) === null, what + " is refused");
refused(null, "nothing");
refused({ mv: good.mv }, "no faces");
refused({ mv: good.mv + "<", mf: good.mf }, "letters that aren't base64");
refused({ mv: good.mv.slice(0, -4), mf: good.mf }, "points cut short (a face's point missing)");
refused({ mv: "AAA=", mf: good.mf }, "an odd number of bytes");
refused({ mv: 42, mf: good.mf }, "a number instead of text");
const enc16 = (values) => btoa(String.fromCharCode(...values.flatMap((v) => [v & 255, (v >> 8) & 255])));
refused({ mv: enc16([20000].concat(c.points.flat().slice(1).map((v) => Math.round(v * 1000) & 0xffff))), mf: good.mf }, "a point 20 m away");
refused(M.encode(M.fromFaces(c.points, c.faces.map((f, i) => (i ? f : f.slice().reverse())))), "a saved mesh that isn't whole");
// (a face claiming 33 corners)
const many = M.encode(cylinder(16));
const raw = atob(many.mf);
refused({ mv: many.mv, mf: btoa(String.fromCharCode(33, 0) + raw.slice(2)) }, "a face with 33 corners");
refused({ mv: many.mv, mf: btoa(String.fromCharCode(2, 0) + raw.slice(2)) }, "a face with 2 corners");

// (the worst saved size: about 4,000 points in triangles, the most faces' worth of numbers; measured as the database
// measures it: the part as jsonb text, which adds a space after each ":" and ",")
const worst = grid(62, 63, true); // (63 × 64 = 4,032 points: over the limit by a little, so 62 × 62)
const most = grid(62, 61, true);
check(M.count(most).points <= M.MOST_POINTS && M.count(most).triangles <= M.MOST_TRIANGLES, "the worst case is within the limits");
check(M.decode(M.encode(worst)) === null, "a mesh over 4,000 points is refused");
const part = Object.assign({ s: "mesh", p: [0, 0.5, 0], r: [0, 0, 0], k: [1, 1, 1], c: "#a5d8ff", m: "plain", ma: 30 }, M.encode(most));
const jsonbText = JSON.stringify(part).replace(/([:,])/g, "$1 ").length;
console.log("the worst saved mesh (" + M.count(most).points + " points, " + M.count(most).triangles + " triangles): " + Math.round(jsonbText / 100) / 10 + " KB as jsonb text");
check(jsonbText < 200000, "the worst saved mesh under 200 KB (the task's Stop)");

// ----- T1.3: every shape as a mesh: whole, within the limits, the same surface (its area the same) -----
const area = (pts, faces) => faces.reduce((sum, f) => {
  let n = [0, 0, 0];
  for (let i = 0; i < f.length; i++) {
    const a = pts[f[i]];
    const b = pts[f[(i + 1) % f.length]];
    n = [n[0] + (a[1] - b[1]) * (a[2] + b[2]), n[1] + (a[2] - b[2]) * (a[0] + b[0]), n[2] + (a[0] - b[0]) * (a[1] + b[1])];
  }
  return sum + Math.hypot(...n) / 2;
}, 0);
for (const s of MM.shapes) {
  const q = { s: s.id, k: s.k || [0.5, 0.7, 0.4], e: [[-0.4, -0.4], [0.4, -0.4], [0.4, 0.3], [0, 0.45], [-0.4, 0.3]] };
  const g = MM.geometryOf(q);
  const pos = g.attributes.position.array;
  const out = meshOfTriangles({ positions: pos, normals: g.attributes.normal && g.attributes.normal.array, index: g.index && g.index.array }, q.k);
  const n = M.count(out.mesh);
  check(M.whole(out.mesh).ok, s.id + " as a mesh is whole: " + M.whole(out.mesh).why);
  check(n.points <= M.MOST_POINTS && n.triangles <= M.MOST_TRIANGLES, s.id + " within the limits");
  const order = g.index ? Array.from(g.index.array) : [...Array(pos.length / 3).keys()];
  const corner = (i) => [pos[i * 3] * q.k[0], pos[i * 3 + 1] * q.k[1], pos[i * 3 + 2] * q.k[2]];
  let before = 0;
  for (let t = 0; t < order.length; t += 3) before += area([corner(order[t]), corner(order[t + 1]), corner(order[t + 2])], [[0, 1, 2]]);
  const after = area(out.mesh.points, out.mesh.faces);
  check(Math.abs(after - before) <= before * 0.002, s.id + ": the same surface (" + before.toFixed(4) + " m² before, " + after.toFixed(4) + " after)");
  check(M.decode(M.encode(out.mesh)), s.id + " saves and comes back");
}

// ----- T1.4: Model Maker keeps, draws and counts mesh parts; drops broken or too-big ones; old models the same -----
const meshPart = (shape, extra) => {
  const g = MM.geometryOf({ s: shape, k: [0.5, 0.5, 0.5] });
  const out = meshOfTriangles({ positions: g.attributes.position.array, normals: g.attributes.normal.array, index: g.index && g.index.array }, [0.5, 0.5, 0.5]);
  return Object.assign({ s: "mesh", p: [0, 0.25, 0], r: [0, 0, 0], k: [1, 1, 1], c: "#a5d8ff", m: "wood", ma: out.angle }, M.encode(out.mesh), extra || {});
};
const withMesh = MM.cleanModel({ parts: [meshPart("box"), { s: "ball", p: [0, 1, 0], k: [0.3, 0.3, 0.3] }] });
check(withMesh.parts.length === 2 && withMesh.parts[0].s === "mesh" && withMesh.parts[0].mv && withMesh.parts[0].ma === 45, "a mesh part is kept, with its points, faces and angle");
check(JSON.stringify(MM.cleanModel(withMesh)) === JSON.stringify(withMesh), "cleaning a model with a mesh part twice changes nothing");
check(MM.cleanModel({ parts: [meshPart("box", { mv: "!!!!" })] }).parts.length === 0, "a mesh part with broken points is dropped");
check(MM.cleanModel({ parts: [meshPart("box", { mf: undefined })] }).parts.length === 0, "a mesh part with no faces is dropped");
const pillows = MM.cleanModel({ parts: [meshPart("pillow"), meshPart("pillow"), meshPart("pillow")] });
check(pillows.parts.length === 2, "the third edited pillow (over 4,000 points together) is dropped");
const geo = MM.geometryOf(withMesh.parts[0]);
check(geo.attributes.position.count === 36 && geo.attributes.normal && geo.attributes.uv, "a mesh cube draws as 12 triangles, with normals and texture places");
const n0 = [geo.attributes.normal.getX(0), geo.attributes.normal.getY(0), geo.attributes.normal.getZ(0)];
check([0, 1, 2].every((k) => Math.abs(Math.abs(n0[k]) - (Math.abs(n0[k]) > 0.5 ? 1 : 0)) < 1e-6), "a mesh cube is shaded flat (its sharp edges kept)");
const ball = MM.cleanModel({ parts: [meshPart("ball")] }).parts[0];
const bg = MM.geometryOf(ball);
let flatOnes = 0;
for (let t = 0; t < bg.attributes.normal.count; t += 3) {
  const a = [bg.attributes.normal.getX(t), bg.attributes.normal.getY(t), bg.attributes.normal.getZ(t)];
  const b = [bg.attributes.normal.getX(t + 1), bg.attributes.normal.getY(t + 1), bg.attributes.normal.getZ(t + 1)];
  if (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < 1e-6) flatOnes++;
}
check(flatOnes < bg.attributes.normal.count / 3 / 10, "a mesh ball is shaded smooth");
check(MM.modelInfo(withMesh).tris === 12 + MM.modelInfo({ parts: [{ s: "ball", p: [0, 1, 0], k: [0.3, 0.3, 0.3] }] }).tris, "modelInfo counts a mesh part's triangles");
check(MM.buildModel(withMesh).children.length === 2, "a model with a mesh part builds");
for (const t of MM.templates) check(JSON.stringify(MM.cleanModel(MM.cleanModel(t.model))) === JSON.stringify(MM.cleanModel(t.model)) && !JSON.stringify(MM.cleanModel(t.model)).includes('"mv"'), "the template " + t.id + " cleans the same as before");

// ----- T1.8: selecting: an edge loop, grow, shrink, invert, switching mode -----
const cy = cylinder(12);
const loop = M.edgeLoop(cy, 0, 2); // (a bottom edge: along the bottom cap's edge, round)
check(loop.points.size === 12 && [...loop.points].every((v) => v % 2 === 0) && loop.edges.size === 12, "the edge loop round a cylinder's bottom: its 12 points and 12 edges");
check(M.edgeLoop(cy, 0, 1).points.size === 2, "an upright edge's loop stops at the caps' corners (three edges each)");
const g4 = grid(4, 4, false);
const row = M.edgeLoop(g4, 6, 7); // (a row across the middle of a 4 × 4 grid)
check(row.points.size === 5 && [...row.points].every((v) => v >= 5 && v < 10), "the edge loop across a grid: its whole row (5 points), stopping at the open edge");
const one = { mode: "face", items: new Set([5]) };
const nine = M.grow(g4, one);
check(nine.items.size === 9, "growing one grid face: the 9 round it");
const g6 = grid(6, 6, false);
const middleFace = { mode: "face", items: new Set([14]) }; // (2 across, 2 down: in the middle, away from the open edge)
check(M.shrink(g6, M.grow(g6, middleFace)).items.size === 1 && M.shrink(g6, M.grow(g6, middleFace)).items.has(14), "shrinking the 9 round a middle face gives it back (as Blender: faces by the open edge stay)");
check(M.invert(g4, one).items.size === 15 && !M.invert(g4, one).items.has(5), "inverting one face: the other 15");
check(M.invert(c, { mode: "point", items: new Set([0]) }).items.size === 7, "inverting one point of a cube: the other 7");
check(M.grow(c, { mode: "point", items: new Set([0]) }).items.size === 4, "growing a cube's point: it and its 3 neighbours");
const plus = M.grow(g6, { mode: "point", items: new Set([24]) }); // (a point in the middle of a 6 × 6 grid, grown: a plus of 5)
check(plus.items.size === 5 && M.shrink(g6, plus).items.size === 1 && M.shrink(g6, plus).items.has(24), "points: grown to a plus of 5, shrunk back to the one");
check(M.convert(c, { mode: "face", items: new Set([0]) }, "edge").items.size === 4 && M.convert(c, { mode: "face", items: new Set([0]) }, "point").items.size === 4, "a face as edges: its 4; as points: its 4");
check(M.convert(c, { mode: "point", items: new Set([0, 1, 2, 3]) }, "face").items.size === 1, "four points of a face, as faces: that face");
check(M.middle(c, M.pointsOf(c, { mode: "face", items: new Set([1]) })).every((v, k) => Math.abs(v - [0, 0, 0.5][k]) < 1e-9), "the middle of a cube's front face");

// (how long each step takes on the biggest allowed mesh, in Node: written in the stage's Result)
{
  const big = grid(62, 61, false);
  const time = (what, fn) => { const t = performance.now(); for (let k = 0; k < 5; k++) fn(); return what + " " + ((performance.now() - t) / 5).toFixed(1) + " ms"; };
  const all = { mode: "face", items: new Set(big.faces.map((_, i) => i).slice(0, 400)) };
  console.log("on " + M.count(big).points + " points: " + [time("whole", () => M.whole(big)), time("save", () => M.encode(big)), time("read", () => M.decode(M.encode(big))), time("grow", () => M.grow(big, all)), time("shrink", () => M.shrink(big, all)), time("invert", () => M.invert(big, all)), time("loop", () => M.edgeLoop(big, 70, 71)), time("as points", () => M.convert(big, all, "point"))].join(", "));
}

// ----- Stage 2: extrude, inset, delete, merge, fill (each refuses with words, nothing changed, instead of breaking) -----
{
  const F = (items) => ({ mode: "face", items: new Set(items) });
  const E = (keys) => ({ mode: "edge", items: new Set(keys) });
  const P = (items) => ({ mode: "point", items: new Set(items) });
  const ok = (r) => r && r.mesh && M.whole(r.mesh).ok;
  const n = (r) => (r.mesh ? [M.count(r.mesh).points, M.count(r.mesh).faces].join("/") : r.why);
  const top = 3; // (the cube's face at y = +0.5)
  const openEdges = (m) => { const h = M.halfEdges(m); return M.edgesOf(m).filter(([a, b]) => h.at(a, b) === undefined || h.at(b, a) === undefined).map(([a, b]) => M.edgeKey(a, b)); };
  // (extrude)
  const ex = M.extrude(cube(), F([top]), { distance: 0.1 });
  const up = ex.mesh && [...M.pointsOf(ex.mesh, ex.sel)].map((v) => ex.mesh.points[v][1]);
  check(ok(ex) && n(ex) === "12/10" && up.length === 4 && up.every((y) => Math.abs(y - 0.6) < 1e-9) && ex.sel.mode === "face" && ex.sel.items.has(top), "a cube's top pulled out 0.1 m: 12 points, 10 faces, the new top picked (" + n(ex) + ")");
  const two = M.extrude(cube(), F([3, 4]), { distance: 0.1 });
  const twoEach = M.extrude(cube(), F([3, 4]), { distance: 0.1, each: true });
  check(ok(two) && n(two) === "14/12" && ok(twoEach) && n(twoEach) === "16/14", "two touching faces: together (14 points, 12 faces) and each on its own (16, 14)");
  const minus = M.extrude(cube(), F([top]), { distance: -0.2 });
  check(ok(minus) && [...M.pointsOf(minus.mesh, minus.sel)].every((v) => Math.abs(minus.mesh.points[v][1] - 0.3) < 1e-9), "a minus extrude pushes the top in (whole, its walls facing into the hole)");
  check(/close the shape/.test(M.extrude(cube(), F([0, 1, 2, 3, 4, 5]), { distance: 0.1 }).why || "") && /close the shape/.test(M.extrude(cube(), F([0, 3]), { distance: 0.1 }).why || "") === false, "every face of a closed shape refused (\"close the shape\")");
  const g = grid(3, 3, false);
  const ring = M.extrude(g, F([0, 1, 2, 3, 5, 6, 7, 8]), { distance: 0.1 }); // (a region with a hole: the grid less its middle square)
  const corner = M.extrude(g, F([0, 4]), { distance: 0.1 }); // (two squares touching only at a corner: two regions)
  check(ok(ring) && ok(corner) && n(corner) === "24/17", "a region with a hole, and faces touching only at a corner, extrude whole (" + n(ring) + ", " + n(corner) + ")");
  const box = M.remove(cube(), F([top])).mesh;
  const rim = M.extrude(box, E(openEdges(box)), { distance: 0.2 });
  check(ok(rim) && n(rim) === "12/9" && rim.sel.mode === "edge" && rim.sel.items.size === 4 && openEdges(rim.mesh).every((k) => rim.sel.items.has(k)), "an open box's rim grows a strip: the new open edges picked, so E works again (" + n(rim) + ")");
  check(/open edges/.test(M.extrude(cube(), E(["0,1"]), { distance: 0.1 }).why || "") && /open edges/.test(M.extrude(cube(), P([0]), { distance: 0.1 }).why || ""), "a closed edge, or a point alone, refused (\"Pick faces, or open edges\")");
  check(/open edges/.test(M.extrude(cube(), E(["0,6"]), { distance: 0.1 }).why || ""), "an edge that isn't there (an old pick after the points were renumbered) refused, never a crash");
  check(ok(M.extrude(cube(), E(["2,3", "3,7", "6,7", "2,6"]), { distance: 0.1 })) && n(M.extrude(cube(), E(["2,3", "3,7", "6,7", "2,6"]), { distance: 0.1 })) === "12/10", "edges round a whole face: that face is extruded (as Blender)");
  // (inset)
  const ins = M.inset(cube(), F([top]), { thickness: 0.1 });
  const inner = ins.mesh && [...M.pointsOf(ins.mesh, ins.sel)].map((v) => ins.mesh.points[v]);
  check(ok(ins) && n(ins) === "12/10" && inner.every((p) => Math.abs(Math.abs(p[0]) - 0.4) < 1e-9 && Math.abs(Math.abs(p[2]) - 0.4) < 1e-9 && Math.abs(p[1] - 0.5) < 1e-9), "a cube's top inset 0.1: a smaller face (0.8 wide) ringed by four (" + n(ins) + ")");
  check(ok(M.inset(cube(), F([3, 4]), { thickness: 0.1 })) && n(M.inset(cube(), F([3, 4]), { thickness: 0.1 })) === "14/12" && n(M.inset(cube(), F([3, 4]), { thickness: 0.1, each: true })) === "16/14", "two faces inset together (14, 12) and each on its own (16, 14)");
  check(/Too thick/.test(M.inset(cube(), F([top]), { thickness: 0.5 }).why || "") && /Too thick/.test(M.inset(cube(), F([top]), { thickness: 0.7 }).why || "") && ok(M.inset(cube(), F([top]), { thickness: 0.45 })), "inset too thick refused (0.5 and 0.7 on a 1 m face; 0.45 fine)");
  check(/no edge to inset/.test(M.inset(cube(), F([0, 1, 2, 3, 4, 5]), { thickness: 0.1 }).why || ""), "a whole closed shape can't be inset");
  // (delete)
  const dF = M.remove(cube(), F([top]));
  const dE = M.remove(cube(), E(["2,3"]));
  const dP = M.remove(cube(), P([6]));
  check(ok(dF) && n(dF) === "8/5" && ok(dE) && n(dE) === "8/4" && ok(dP) && n(dP) === "7/3", "delete: a face (8/5), an edge's two faces (8/4), a point's three faces and the point (7/3)");
  check(/whole shape/.test(M.remove(cube(), P([0, 1, 2, 3, 4, 5, 6, 7])).why || "") && /Nothing picked/.test(M.remove(cube(), F([])).why || ""), "never the whole shape; nothing picked, nothing deleted");
  // (merge)
  const mg = M.merge(cube(), E(["2,3"]));
  check(ok(mg) && n(mg) === "7/6" && mg.sel.mode === "point" && mg.sel.items.size === 1, "a cube's edge merged: 7 points, 6 faces, the new point picked (" + n(mg) + ")");
  check(/merged here/.test(M.merge(cube(), P([0, 2])).why || "") && /two or more/.test(M.merge(cube(), P([0])).why || ""), "a merge that would break the shape refused; one point refused");
  // (fill)
  const fE = M.fill(box, E(openEdges(box)));
  const fP = M.fill(box, P([...new Set(openEdges(box).flatMap((k) => k.split(",").map(Number)))]));
  check(ok(fE) && n(fE) === "8/6" && ok(fP) && n(fP) === "8/6" && Math.sign(M.faceArea(fE.mesh, fE.mesh.faces[5])[1]) === 1, "an open box's hole filled from its edges and from its points, facing out (8/6)");
  const tube = M.remove(cube(), F([2, 3])).mesh; // (two holes? no: one hole of 6 corners)
  const both = M.remove(cube(), F([0, 1])).mesh; // (a cube without two opposite faces: two holes)
  const fBoth = M.fill(both, E(openEdges(both)));
  check(ok(M.fill(tube, E(openEdges(tube)))) && ok(fBoth) && n(fBoth) === "8/6" && fBoth.sel.items.size === 2, "a six-cornered hole filled; two holes picked: one face each");
  check(/Pick all the edges/.test(M.fill(box, E(openEdges(box).slice(0, 3))).why || ""), "an open chain refused");
  const big = cylinder(33);
  const noCap = M.fromFaces(big.points, big.faces.slice(0, 33).concat([big.faces[34]]));
  check(/too many corners/.test(M.fill(noCap, E(openEdges(noCap))).why || ""), "a 33-cornered hole refused");
  const tri = M.fromFaces([[0, 0, 0], [1, 0, 0], [0, 1, 0]], [[0, 1, 2]]);
  check(/Pick all the edges/.test(M.fill(tri, P([0, 1, 2])).why || ""), "a lone triangle's back never filled (it would copy the face)");
  // (adjusting redoes from the shape before: the same as doing it with that number first)
  const a1 = M.extrude(cube(), F([top]), { distance: 0.1 });
  const a2 = M.extrude(cube(), F([top]), { distance: 0.35 });
  check(JSON.stringify(M.extrude(cube(), F([top]), { distance: 0.35 }).mesh) === JSON.stringify(a2.mesh) && JSON.stringify(a1.mesh) !== JSON.stringify(a2.mesh), "redoing extrude with 0.35 gives exactly extruding with 0.35");
  // (the limits: points and triangles left in the model)
  check(/points this model/.test(M.extrude(cube(), F([top]), { distance: 0.1, room: { points: 11, triangles: 999 } }).why || "") && /triangles this model/.test(M.extrude(cube(), F([top]), { distance: 0.1, room: { points: 99, triangles: 19 } }).why || "") && ok(M.extrude(cube(), F([top]), { distance: 0.1, room: { points: 12, triangles: 20 } })), "refused past the points or triangles left (exactly at them fine)");
  check(/too far/.test(M.extrude(cube(), F([top]), { distance: 17 }).why || ""), "too far from the part's middle refused");
  check(M.startAmount(cube(), F([top]), "extrude") === 0.1 && M.startAmount(cube(), F([top]), "inset") === 0.25, "extrude starts at a tenth of the picked faces' size, inset at a quarter of their shortest edge");
}

// ----- Stage 3a: loop cut and subdivide (every result whole, its open edges as long as before, nothing turned over) -----
{
  const F = (items) => ({ mode: "face", items: new Set(items) });
  const E = (keys) => ({ mode: "edge", items: new Set(keys) });
  const n = (r) => (r.mesh ? [M.count(r.mesh).points, M.count(r.mesh).faces].join("/") : r.why);
  const open = (m) => M.halfEdges(m).list.filter((h) => h.twin < 0).reduce((t, h) => t + Math.hypot(...[0, 1, 2].map((k) => m.points[h.to][k] - m.points[h.from][k])), 0);
  const sound = (before, r) => r && r.mesh && M.whole(r.mesh).ok && Math.abs(open(r.mesh) - open(before)) < 1e-9;
  const c = cube();
  const lc = M.loopCut(c, E(["0,1"]), {});
  check(sound(c, lc) && n(lc) === "12/10" && lc.sel.mode === "edge" && lc.sel.items.size === 4, "loop cut round a cube: 12 points, 10 faces, the new ring's 4 edges picked (" + n(lc) + ")");
  const lc3 = M.loopCut(c, E(["0,1"]), { cuts: 3 });
  check(sound(c, lc3) && n(lc3) === "20/18", "3 cuts: 20 points, 18 faces");
  const sl = M.loopCut(c, E(["0,1"]), { slide: 0.5 });
  check(sound(c, sl) && sl.mesh.points.slice(8).every((p) => Math.abs(p[0] - 0.25) < 1e-9), "a slide of 0.5 moves the whole ring the same way (every new point at x 0.25)");
  const cy = cylinder(8);
  const up = M.loopCut(cy, E(["0,1"]), {});
  check(sound(cy, up) && n(up) === "24/18" && up.mesh.faces[8].length === 8 && up.mesh.faces[9].length === 8 && up.sel.items.size === 8, "round a cylinder's side from an upright edge: a closed ring of 8 new points, the caps untouched");
  const rim = M.loopCut(cy, E(["0,2"]), {});
  check(sound(cy, rim) && rim.mesh.faces[8].length === 9 && rim.mesh.faces[9].length === 9, "from a rim edge: cut from the side face only, both caps gaining its new points (9 corners)");
  check(/too many corners/.test(M.loopCut(cylinder(28), E(["0,2"]), { cuts: 5 }).why || ""), "a rim edge with 5 cuts on a 28-sided cylinder refused (a 33-cornered cap)");
  const g = grid(3, 1, false);
  const tg = M.fromFaces(g.points.concat([[2, 0, 0]]), g.faces.concat([[3, 7, 8]]));
  const stop = M.loopCut(tg, E(["0,4"]), {});
  check(sound(tg, stop) && stop.mesh.faces[3].length === 4, "a ring stopping at a triangle: the triangle gains the new point (4 corners), open edges as long");
  check(/Pick one edge/.test(M.loopCut(cy, E(["0,2", "2,4"]), {}).why || "") && /Pick one edge/.test(M.loopCut(M.fromFaces([[0, 0, 0], [1, 0, 0], [0, 1, 0]], [[0, 1, 2]]), E(["0,1"]), {}).why || ""), "two edges, or no four-sided face, refused");
  check(/points this model/.test(M.loopCut(c, E(["0,1"]), { room: { points: 11, triangles: 999 } }).why || ""), "loop cut past the limits refused");
  M.loopCut(c, E(["0,1"]), { cuts: 5, slide: -0.4 }); // (the card first at other numbers, from the same shape)
  check(JSON.stringify(M.loopCut(c, E(["0,1"]), { cuts: 2, slide: 0.3 }).mesh) === JSON.stringify(M.loopCut(cube(), E(["0,1"]), { cuts: 2, slide: 0.3 }).mesh) && JSON.stringify(c) === JSON.stringify(cube()), "adjusting a loop cut gives exactly cutting with those numbers first, and never changes the shape before");
  // (subdivide)
  const sd = M.subdivide(c, F([3]), {});
  check(sound(c, sd) && n(sd) === "13/9" && sd.mesh.faces.filter((f) => f.length === 5).length === 4 && sd.sel.items.size === 4, "subdivide a cube's top: 4 faces, its 4 neighbours gaining a point each (" + n(sd) + ")");
  check(sound(c, M.subdivide(c, F([3]), { cuts: 2 })) && n(M.subdivide(c, F([3]), { cuts: 2 })) === "20/14", "cuts 2: a 3 × 3 grid");
  const tri = M.fromFaces([[0, 0, 0], [1, 0, 0], [0, 1, 0]], [[0, 1, 2]]);
  check(sound(tri, M.subdivide(tri, F([0]), {})) && n(M.subdivide(tri, F([0]), {})) === "6/4" && n(M.subdivide(tri, F([0]), { cuts: 2 })) === "10/9", "a triangle: 4, then 9 triangles");
  const cap = M.subdivide(cy, F([8]), {});
  check(sound(cy, cap) && n(cap) === "25/25", "a cylinder's cap: its edges cut, a fan of 16 triangles round its middle, the sides gaining points");
  const all = M.subdivide(c, F([0, 1, 2, 3, 4, 5]), {});
  check(sound(c, all) && n(all) === "26/24", "a whole cube subdivided: 26 points, 24 faces, nothing coming apart");
  check(/Pick faces/.test(M.subdivide(c, F([]), {}).why || ""), "nothing picked: refused");
  const big = cylinder(30);
  check(/too many corners/.test(M.subdivide(big, F([0]), { cuts: 2 }).why || "") === false, "subdividing a side face beside a 30-cornered cap: the cap gains 2 points (32 corners), fine");
  check(/too many corners/.test(M.subdivide(big, F([0, 1]), { cuts: 2 }).why || ""), "…two side faces: the cap would have 34 corners: refused");
  // (the drawing: the smooth angle decides the shading; a face with corners in a line drawn whole; a twisted face never
  // drawn with a hole)
  const normals = (g) => new Set([...Array(g.attributes.normal.count).keys()].map((i) => [0, 1, 2].map((k) => g.attributes.normal.array[i * 3 + k].toFixed(3)).join(","))).size;
  check(normals(MM.geometryOfMesh(c, 0)) === 6 && normals(MM.geometryOfMesh(c, 180)) === 8, "a cube drawn with smooth angle 0: 6 flat sides; with 180: smooth at its 8 corners");
  const lined = sd.mesh.faces.findIndex((f) => f.length === 5);
  const gl = MM.geometryOfMesh(M.fromFaces(sd.mesh.points, [sd.mesh.faces[lined]]), 30);
  check(gl.userData.faceTris[0] >= 2 && gl.attributes.position.count === gl.userData.faceTris[0] * 3, "a face with a corner in a straight line drawn whole, its triangles counted as drawn (" + gl.userData.faceTris[0] + ")");
  const bow = MM.geometryOfMesh(M.fromFaces([[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0]], [[0, 1, 2, 3]]), 30);
  check(bow.userData.faceTris[0] === 2, "a twisted (bow-tie) face: drawn as a whole fan (2 triangles), never with a hole");
  // (times on a big mesh: a 40 × 40 grid, 1,681 points)
  const g40 = grid(40, 40, false);
  const t0 = Date.now();
  const lcBig = M.loopCut(g40, E(["0,1"]), { cuts: 2 });
  const t1 = Date.now();
  M.loopCut(g40, E(["0,1"]), { cuts: 3 }); // (a second time from the same shape: the card's redo)
  const t2 = Date.now();
  const sdBig = M.subdivide(g40, F([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]), { cuts: 2 });
  const t3 = Date.now();
  check(lcBig.mesh && sdBig.mesh, "loop cut and subdivide on a 1,681-point grid");
  console.log("on a 1,681-point grid: loop cut " + (t1 - t0) + " ms, again from the same shape " + (t2 - t1) + " ms, subdivide 10 faces " + (t3 - t2) + " ms");
}

// ----- Stage 3b: bevel (every result whole, no open edges made, nothing turned over) -----
{
  const F = (items) => ({ mode: "face", items: new Set(items) });
  const E = (keys) => ({ mode: "edge", items: new Set(keys) });
  const P = (items) => ({ mode: "point", items: new Set(items) });
  const n = (r) => (r.mesh ? [M.count(r.mesh).points, M.count(r.mesh).faces].join("/") : r.why);
  const closed = (m) => M.halfEdges(m).list.every((h) => h.twin >= 0);
  const ok = (r) => r && r.mesh && M.whole(r.mesh).ok && closed(r.mesh);
  const c = cube();
  const one = M.bevel(c, E(["2,3"]), { width: 0.1 });
  check(ok(one) && n(one) === "10/7" && one.sel.items.size === 1 && one.mesh.faces.filter((f) => f.length === 5).length === 2, "one cube edge bevelled, 1 step: 10 points, 7 faces, the two end faces gaining a corner each (" + n(one) + ")");
  const one3 = M.bevel(c, E(["2,3"]), { width: 0.1, steps: 3 });
  check(ok(one3) && n(one3) === "14/9" && one3.mesh.faces.filter((f) => f.length === 7).length === 2, "…3 steps: a strip of 3, the end faces gaining the curve (7 corners each) (" + n(one3) + ")");
  const ring = M.bevel(c, E(["2,3", "3,7", "6,7", "2,6"]), { width: 0.1 });
  check(ok(ring) && n(ring) === "12/10" && ok(M.bevel(c, E(["2,3", "3,7", "6,7", "2,6"]), { width: 0.1, steps: 2 })), "a chain of four edges round the top: the strips join at the corners (12 points, 10 faces), with 2 steps too");
  const corner = M.bevel(c, E(["2,3", "3,7", "0,3"]), { width: 0.1 });
  check(ok(corner) && n(corner) === "13/10" && corner.mesh.faces.some((f) => f.length === 3), "a corner where three bevelled edges meet: closed by one face (a triangle) (" + n(corner) + ")");
  check(ok(M.bevel(c, E(["2,3", "3,7", "0,3"]), { width: 0.1, steps: 3 })), "…with 3 steps: one curved face round the strips' ends");
  const all = M.bevel(c, F([0, 1, 2, 3, 4, 5]), { width: 0.1 });
  check(ok(all) && n(all) === "24/26", "every edge of a cube (faces mode): 24 points, 26 faces, as Blender's");
  // (a band through points where four edges meet: a cube cut round its middle, the cut's ring bevelled)
  const banded = M.loopCut(c, E(["0,4"]), {}).mesh;
  const band = M.bevel(banded, E([...M.loopCut(c, E(["0,4"]), {}).sel.items]), { width: 0.05 });
  check(ok(band), "a band of edges through four-edged points bevelled whole (" + n(band) + ")");
  check(/Too wide/.test(M.bevel(c, E(["2,3"]), { width: 1 }).why || "") && /Too wide/.test(M.bevel(c, E(["2,3", "3,7", "6,7", "2,6"]), { width: 0.6 }).why || "") && ok(M.bevel(c, E(["2,3", "3,7", "6,7", "2,6"]), { width: 0.45 })), "too wide refused (an edge slid from both ends past half; past its length)");
  const box = M.remove(c, F([top3()])).mesh;
  function top3() { return 3; }
  const rimKey = M.edgesOf(box).map(([a, b]) => M.edgeKey(a, b)).find((k) => { const [a, b] = k.split(",").map(Number); const h = M.halfEdges(box); return h.at(a, b) === undefined || h.at(b, a) === undefined; });
  check(/can't be bevelled/.test(M.bevel(box, E([rimKey]), { width: 0.1 }).why || ""), "an open edge refused");
  const pyramid = M.fromFaces([[0, 1, 0], [-1, 0, -1], [1, 0, -1], [1, 0, 1], [-1, 0, 1]], [[0, 2, 1], [0, 3, 2], [0, 4, 3], [0, 1, 4], [1, 2, 3, 4]]);
  check(/can't be bevelled/.test(M.bevel(pyramid, E(["0,1"]), { width: 0.1 }).why || ""), "an edge ending at a point where four edges meet (not straight through) refused");
  const pt = M.bevel(c, P([6]), { width: 0.2 });
  check(ok(pt) && n(pt) === "10/7" && pt.mesh.faces.some((f) => f.length === 3), "a cube's corner point bevelled: a triangle where it was (10 points, 7 faces)");
  check(/Too wide/.test(M.bevel(c, P([6, 7]), { width: 0.6 }).why || "") && ok(M.bevel(c, P([6, 7]), { width: 0.4 })), "two points on one edge: each at most half of it");
  M.bevel(c, E(["2,3"]), { width: 0.35, steps: 5 });
  check(JSON.stringify(M.bevel(c, E(["2,3"]), { width: 0.2, steps: 2 }).mesh) === JSON.stringify(M.bevel(cube(), E(["2,3"]), { width: 0.2, steps: 2 }).mesh) && JSON.stringify(c) === JSON.stringify(cube()), "adjusting a bevel gives exactly bevelling with those numbers first, and never changes the shape before");
  check(/points this model/.test(M.bevel(c, F([0, 1, 2, 3, 4, 5]), { width: 0.1, room: { points: 23, triangles: 999 } }).why || ""), "bevel past the limits refused");
  check(M.startAmount(c, E(["2,3"]), "bevel") === 0.1, "bevel starts at a tenth of the shortest edge touching what's picked");
  // (the review's: a cylinder's whole rim evenly (the cap in as far as the side comes down); a true quarter circle on a
  // box's edge; a point where five edges meet refused; times)
  const cy16 = cylinder(16);
  const rimEdges = cy16.faces[17].map((v, i, f) => M.edgeKey(v, f[(i + 1) % f.length]));
  const rr = M.bevel(cy16, E(rimEdges), { width: 0.05 });
  const capFace = rr.mesh && rr.mesh.faces.find((f) => f.length === 16 && f.every((v) => Math.abs(rr.mesh.points[v][1] - 0.5) < 1e-9));
  const R1 = capFace && Math.hypot(rr.mesh.points[capFace[0]][0], rr.mesh.points[capFace[0]][2]);
  const sideTop = rr.mesh && Math.max(...rr.mesh.points.filter((p) => Math.abs(Math.hypot(p[0], p[2]) - 0.5) < 1e-6).map((p) => p[1]));
  check(ok(rr) && capFace && Math.abs(R1 - (0.5 - 0.05 / Math.cos(Math.PI / 16))) < 1e-6 && Math.abs(sideTop - 0.45) < 1e-6, "a 16-sided cylinder's whole rim bevelled 5 cm: the side comes down 5 cm and the cap comes in 5 cm from each edge (" + (capFace ? R1.toFixed(4) : "no cap") + ")");
  check(ok(M.bevel(cy16, E(rimEdges), { width: 0.1 })), "…and 10 cm is fine (it was \"too wide\" at half a rim edge)");
  const arc = M.bevel(c, E(["2,3"]), { width: 0.1, steps: 2 });
  const corner23 = [0.5, 0.5, -0.5]; // (point 2's corner: the edge 2–3 runs along x at y 0.5, z −0.5)
  const centre = [0, 0.4, -0.4];
  const mids = arc.mesh.points.filter((p) => Math.abs(Math.hypot(p[1] - centre[1], p[2] - centre[2]) - 0.1) < 1e-9 && p[1] > 0.4 + 1e-9 && p[2] < -0.4 - 1e-9);
  check(ok(arc) && mids.length === 2, "2 steps on a box's edge: the middle points on a quarter circle of the width's radius");
  void corner23;
  const pent = M.fromFaces([[0, 1, 0]].concat([0, 1, 2, 3, 4].map((i) => [Math.cos((i * 2 * Math.PI) / 5), 0, Math.sin((i * 2 * Math.PI) / 5)])), [0, 1, 2, 3, 4].map((i) => [0, 1 + ((i + 1) % 5), 1 + i]).concat([[1, 2, 3, 4, 5]]));
  check(M.whole(pent).ok && /can't be bevelled/.test(M.bevel(pent, E(["0,1"]), { width: 0.1 }).why || ""), "an edge ending where five edges meet refused");
  const t0 = Date.now();
  const allBig = M.bevel(cylinder(28), F([...Array(30).keys()]), { width: 0.02, steps: 3 });
  console.log("bevel every edge of a 28-sided cylinder, 3 steps: " + (Date.now() - t0) + " ms (" + (allBig.mesh ? M.count(allBig.mesh).points + " points" : allBig.why) + ")");
}

// ----- The final review's: inside out, too small, an outline touching itself, a pinched point, every tool's result
// saved and read back -----
{
  const F = (items) => ({ mode: "face", items: new Set(items) });
  const E = (keys) => ({ mode: "edge", items: new Set(keys) });
  const P = (items) => ({ mode: "point", items: new Set(items) });
  const vol = (m) => { let v = 0; for (const f of m.faces) for (let i = 1; i < f.length - 1; i++) { const [a, b, c] = [m.points[f[0]], m.points[f[i]], m.points[f[i + 1]]]; v += a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]); } return v / 6; };
  const c = cube();
  const inside = M.fromFaces(c.points, c.faces.map((f) => f.slice().reverse()));
  check(M.whole(inside).ok && vol(inside) < 0 && vol(c) > 0, "a cube with every face reversed is still \"whole\" (so the tools check which way out a shape is: its volume)");
  const results = [M.extrude(c, F([3]), { distance: 0.2 }), M.extrude(c, F([3]), { distance: -0.2 }), M.inset(c, F([3]), { thickness: 0.1 }), M.loopCut(c, E(["0,1"]), { cuts: 3 }), M.subdivide(c, F([0, 1, 2, 3, 4, 5]), { cuts: 2 }), M.bevel(c, F([0, 1, 2, 3, 4, 5]), { width: 0.1, steps: 3 }), M.bevel(c, P([0, 6]), { width: 0.2 })];
  check(results.every((r) => r.mesh && vol(r.mesh) > 0), "every closed result stays the right way out (its volume positive): extrude out and in, inset, loop cut, subdivide, bevel edges and points");
  check(results.every((r) => { const back = M.decode(M.encode(r.mesh)); return back && back.faces.length === r.mesh.faces.length && back.points.every((p, i) => p.every((x, k) => Math.abs(x - r.mesh.points[i][k]) < 0.0006)); }), "every tool's result saves and reads back the same (to the millimetre)");
  check(/too small/.test(M.loopCut(c, E(["0,1"]), { cuts: 10, slide: 0.9 }).why || "") === false && /too small/.test(M.extrude(c, F([3]), { distance: 0.001 }).why || ""), "a new edge under 2 mm refused (\"too small\"): extruding 1 mm");
  const g3 = grid(3, 3, false);
  check(/outline touches itself/.test(M.inset(g3, F([1, 2, 5, 8, 7, 6, 3]), { thickness: 0.05 }).why || ""), "an inset whose outline touches itself (a ring with one corner face missing) refused");
  const pinched = M.merge(c, P([0, 6]));
  const pin = [...pinched.sel.items][0];
  const pinEdge = M.edgesOf(pinched.mesh).find(([a, b]) => a === pin || b === pin);
  check(/can't be bevelled/.test(M.bevel(pinched.mesh, P([pin]), { width: 0.1 }).why || "") && /can't be bevelled/.test(M.bevel(pinched.mesh, E([M.edgeKey(pinEdge[0], pinEdge[1])]), { width: 0.1 }).why || ""), "a pinched point (two opposite corners merged) refused by bevel in words, never a crash");
  check(/too small/.test(M.extrude(c, F([3]), { distance: 0 }).why || "") && /too small|Too thick/.test(M.inset(c, F([3]), { thickness: 0 }).why || ""), "extrude or inset by nothing refused (it would make edges of no length)");
}

console.log((failed ? "Model mesh: " + failed + " failed, " : "Model mesh: ") + passed + " checks passed");
if (failed) process.exit(1);

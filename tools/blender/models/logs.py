"""Logs, stumps and fallen wood for the forest floor (game: nature.log and
nature.stump, mixed with forest.py's log and stump). A Model Script: see
docs/BLENDER.md and docs/SUNRISE_NATURE_ART.md. Makes:

  log_mossy      a big old log, a blanket of moss along its top, a few mushrooms
  log_hollow     a hollow log: you can see into it; moss, a little toadstool
  branch_fallen  a fallen branch: forks, broken twigs, a few dry leaves
  log_pile       cut logs stacked: three below, two on top
  stump_roots    a stump with big roots spreading over the ground
  stump_broken   a stump broken off, not cut: a splintered top, bracket fungi

Logs lie along x, about 1.6 m long and under half a metre high (like
forest.py's log), stumps about half a metre (like its stump): the game
gives them the same room to stand in. Bark and the cut ends are painted
pictures (sunrise_kit's paint_bark and paint_rings).

Build them:  tools\\blender\\make-model.ps1 logs
"""

import math
import os
import random
import sys

import bmesh
import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402

opts = k.args()
X = Vector((1, 0, 0))
UP = Vector((0, 0, 1))


def materials(name, seed, moss=0.4, bark=("#76563C", "#47331F", "#9C7A58")):
    m = {
        "bark": k.picture_material("bark", k.paint_bark(name + "_bark", 256, *bark, seed=seed, style="ridged", moss=moss), cutout=False, rough=0.92, two_sided=False),
        "rings": k.picture_material("rings", k.paint_rings(name + "_rings", 256, seed=seed), cutout=False, two_sided=False),
        "moss": k.material("moss", "#6A8F45", "leaves", rough=0.95),
        "cap": k.material("cap_brown", "#A9744C", "ceramic", rough=0.6),
        "stem": k.material("mushroom_stem", "#F4EAD8", "painted"),
    }
    return m


def mushroom(at, tall, cap_r, cap, stem):
    x, y, z = at
    sr = cap_r * 0.3
    k.lathe([(0, 0), (sr * 1.15, 0), (sr * 0.95, tall * 0.5), (sr * 0.8, tall), (0, tall)], stem, at=(x, y, z), sides=6)
    zc = z + tall * 0.92
    hc = cap_r * 0.65
    k.lathe([(0, zc + 0.004), (cap_r, zc), (cap_r * 0.92, zc + hc * 0.45), (cap_r * 0.55, zc + hc * 0.88), (0, zc + hc)], cap, at=(x, y, 0), sides=9)


def moss_blanket(rng, mat, x0, x1, z, R, lumps=6, y=0.0):
    """Soft lumpy cushions of moss along the top of a log."""
    for i in range(lumps):
        x = x0 + (x1 - x0) * (i + rng.uniform(0.2, 0.8)) / lumps
        k.sphere(R * rng.uniform(0.5, 0.75), mat, at=(x, y + rng.uniform(-0.04, 0.04) * R * 5, z), segments=10, rings=5, scale=(1.5, 1.15, 0.38))


def lying(L, R, z, bulge=0.04, seed=1, n=6):
    """A log's path along x and its radii (a little uneven), standing on the ground."""
    rng = random.Random(seed)
    pts = [Vector((-L / 2 + L * i / n, rng.uniform(-0.02, 0.02), z)) for i in range(n + 1)]
    radii = [R * (1 + rng.uniform(-bulge, bulge)) for _ in range(n + 1)]
    return pts, radii


# --- a big mossy log -------------------------------------------------------------
k.empty_scene()
rng = random.Random(31)
m = materials("log_mossy", 31, moss=0.7, bark=("#6E5440", "#41301F", "#937660"))
L, R = 1.7, 0.21
pts, radii = lying(L, R, R, seed=31)
k.branch(pts, radii, m["bark"], sides=12, tile=0.9, u_wraps=2, up=UP)
k.cut_end(pts[0] - X * 0.002, -X, radii[0] * 0.97, m["rings"], sides=12, seed=1)
k.cut_end(pts[-1] + X * 0.002, X, radii[-1] * 0.97, m["rings"], sides=12, seed=2)
moss_blanket(rng, m["moss"], -L * 0.42, L * 0.35, R * 1.85, R, lumps=6)
# moss creeping down one side, and a cushion where it meets the ground
k.sphere(R * 0.6, m["moss"], at=(-0.2, -R * 0.85, R * 0.9), segments=10, rings=5, scale=(1.6, 0.5, 0.9))
k.sphere(R * 0.7, m["moss"], at=(0.35, R * 0.95, 0.05), segments=10, rings=5, scale=(1.5, 1.0, 0.35))
for x, y, tall, cap in ((0.62, -0.2, 0.09, 0.055), (0.7, -0.16, 0.065, 0.04), (0.55, -0.24, 0.05, 0.035)):
    mushroom((x, y, 0), tall, cap, m["cap"], m["stem"])
k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
k.finish("log_mossy", opts, budget=1300, smooth_angle=55)

# --- a hollow log ----------------------------------------------------------------
k.empty_scene()
rng = random.Random(32)
m = materials("log_hollow", 32, moss=0.45)
dark = k.material("wood_dark", "#3E2C1E", "wood", rough=1.0)
L, R, T = 1.6, 0.22, 0.06  # (T: how thick its wall is)
pts, radii = lying(L, R, R, seed=32, bulge=0.03)
k.branch(pts, radii, m["bark"], sides=12, tile=0.9, u_wraps=2, up=UP)
# the inside: a tube facing in, dark, shading darker deeper in (only its ends show)
inner = k.branch(pts, [r - T for r in radii], dark, sides=12, tile=0.9, up=UP)
for f in inner.data.polygons:
    f.flip()
# the ends: rings of wood round the hole (a flat ring, the rings picture on it)
for end, sx in ((pts[0], -1), (pts[-1], 1)):
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    n = 14
    outer_r, inner_r = R * 0.98, R - T
    ring_o = [bm.verts.new(end + Vector((0, math.cos(2 * math.pi * i / n), math.sin(2 * math.pi * i / n))) * outer_r) for i in range(n)]
    ring_i = [bm.verts.new(end + Vector((0, math.cos(2 * math.pi * i / n), math.sin(2 * math.pi * i / n))) * inner_r) for i in range(n)]
    for i in range(n):
        j = (i + 1) % n
        quad = (ring_o[i], ring_o[j], ring_i[j], ring_i[i]) if sx > 0 else (ring_o[j], ring_o[i], ring_i[i], ring_i[j])
        f = bm.faces.new(quad)
        for loop in f.loops:
            p = loop.vert.co - end
            loop[uv].uv = (0.5 + 0.5 * p.y / R, 0.5 + 0.5 * p.z / R)
    me = bpy.data.meshes.new("hollow_end")
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new("hollow_end", me)
    bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(m["rings"])
    # (and a dark disc a little way in, so you can't see right through)
    k.cut_end(end - X * sx * 0.25, X * sx, inner_r * 1.02, dark, sides=12)
moss_blanket(rng, m["moss"], -L * 0.3, L * 0.3, R * 1.85, R, lumps=4)
k.sphere(R * 0.6, m["moss"], at=(-0.55, R * 0.9, 0.04), segments=10, rings=5, scale=(1.5, 1.0, 0.35))
mushroom((0.15, -0.26, 0), 0.08, 0.05, k.material("cap_red", "#E2604F", "ceramic", rough=0.5), m["stem"])
mushroom((0.22, -0.23, 0), 0.055, 0.035, k.material("cap_red", "#E2604F", "ceramic", rough=0.5), m["stem"])
k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
k.finish("log_hollow", opts, budget=1300, smooth_angle=55)

# --- a fallen branch ------------------------------------------------------------
k.empty_scene()
rng = random.Random(33)
m = materials("branch_fallen", 33, moss=0.2, bark=("#7C6048", "#4A3828", "#A08468"))
# (a few dry leaves ("foliage_dry": not "leaves", so the game keeps their own browns): little cards with a painted cluster, in their own autumn browns)
c = k.Canvas(256)
for i in range(9):
    a = rng.uniform(0, 2 * math.pi)
    r = rng.uniform(0, 70)
    col = [(0.55, 0.28, 0.07), (0.62, 0.4, 0.1), (0.45, 0.2, 0.06)][i % 3]
    c.leaf(128 + math.cos(a) * r, 128 + math.sin(a) * r, rng.uniform(0, 6.3), 70, 32, tuple(v * 0.7 for v in col), col)
dry = k.picture_material("foliage_dry", c.image("branch_dry_leaves"))
main = [Vector((-0.8, 0.0, 0.07)), Vector((-0.4, 0.05, 0.08)), Vector((0.0, 0.02, 0.075)), Vector((0.4, -0.05, 0.065)), Vector((0.8, -0.02, 0.05))]
k.branch(main, [0.075, 0.068, 0.06, 0.05, 0.04], m["bark"], sides=8, tile=0.6, up=UP, cap=True)
k.cut_end(main[0] - X * 0.002, -X, 0.073, m["rings"], sides=8, seed=3, wobble=0.15)
# forks and broken twigs
for at, d, L, r in (
    (0.1, Vector((0.6, 0.8, 0.15)), 0.55, 0.035),
    (-0.3, Vector((0.5, -0.85, 0.1)), 0.45, 0.032),
    (0.5, Vector((0.7, 0.6, 0.35)), 0.3, 0.025),
    (-0.6, Vector((0.3, 0.6, 0.7)), 0.18, 0.028),
):
    base = Vector((at, 0, 0.07))
    d = d.normalized()
    mid = base + d * L * 0.5 + Vector((0, 0, 0.02))
    tip = base + d * L
    tip.z = max(tip.z, r * 0.5)
    k.branch([base, mid, tip], [r, r * 0.75, r * 0.4], m["bark"], sides=6, tile=0.6, up=UP, cap=True)
    if L > 0.4:
        side = Vector((-d.y, d.x, 0.3)).normalized()
        k.branch([mid, mid + side * 0.2 + Vector((0, 0, 0.04))], [r * 0.6, r * 0.25], m["bark"], sides=5, tile=0.6, up=UP)
# the dry leaves, lying about on it and beside it
for x, y, z, s in ((0.35, 0.3, 0.06, 0.17), (-0.15, -0.3, 0.03, 0.15), (0.65, -0.2, 0.03, 0.13), (-0.5, 0.15, 0.1, 0.14)):
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new("UVMap")
    a = rng.uniform(0, 6.3)
    ca, sa = math.cos(a), math.sin(a)
    corners = [Vector((x + (ca * u - sa * v) * s, y + (sa * u + ca * v) * s, z + rng.uniform(0, 0.02))) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    f = bm.faces.new([bm.verts.new(p) for p in corners])
    for loop, st in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))):
        loop[uvl].uv = st
    me = bpy.data.meshes.new("dry")
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new("dry", me)
    bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(dry)
k.sphere(0.07, m["moss"], at=(-0.25, 0.02, 0.13), segments=10, rings=5, scale=(1.8, 1.0, 0.4))
k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
k.finish("branch_fallen", opts, budget=1100, smooth_angle=55)

# --- a pile of cut logs -----------------------------------------------------------
k.empty_scene()
rng = random.Random(34)
m = materials("log_pile", 34, moss=0.1, bark=("#7E5C40", "#4C3523", "#A6825E"))
R = 0.12
spots = [(-R * 2.05, R), (0, R), (R * 2.05, R), (-R * 1.03, R * 2.75), (R * 1.03, R * 2.75)]
for n, (y, z) in enumerate(spots):
    L = rng.uniform(1.25, 1.45)
    r = R * rng.uniform(0.92, 1.02)
    off = rng.uniform(-0.06, 0.06)
    a, b = Vector((-L / 2 + off, y, z)), Vector((L / 2 + off, y, z))
    k.branch([a, (a + b) / 2, b], [r, r * 1.02, r], m["bark"], sides=10, tile=0.8, up=UP)
    k.cut_end(a - X * 0.002, -X, r * 0.97, m["rings"], sides=10, seed=n)
    k.cut_end(b + X * 0.002, X, r * 0.97, m["rings"], sides=10, seed=n + 7)
k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
k.finish("log_pile", opts, budget=1000, smooth_angle=55)

# --- a stump with big roots ----------------------------------------------------------
k.empty_scene()
rng = random.Random(35)
m = materials("stump_roots", 35, moss=0.5)
R, H = 0.28, 0.46
k.branch([Vector((0, 0, 0)), Vector((0, 0, H * 0.35)), Vector((0.01, 0, H))], [R * 1.25, R * 1.02, R], m["bark"], sides=14, tile=0.8, u_wraps=2, up=(1, 0, 0))
k.cut_end(Vector((0.01, 0, H + 0.002)), UP, R * 0.98, m["rings"], sides=14, seed=5, wobble=0.04)
for j in range(6):
    a = j / 6 * 2 * math.pi + rng.uniform(-0.3, 0.3)
    out = Vector((math.cos(a), math.sin(a), 0))
    L = rng.uniform(0.2, 0.32)
    r = R * rng.uniform(0.36, 0.46)
    # (out of the stump's side, arching down and sinking into the ground)
    pts = [out * R * 0.55 + UP * H * 0.6, out * R * 1.0 + UP * r * 1.3, out * (R + L * 0.55) + UP * r * 0.75, out * (R + L) + UP * r * 0.3]
    k.branch(pts, [r, r * 0.92, r * 0.7, r * 0.45], m["bark"], sides=7, tile=0.8, up=UP, cap=True)
for j in range(3):
    a = rng.uniform(0, 2 * math.pi)
    k.sphere(0.1, m["moss"], at=(math.cos(a) * R * 1.2, math.sin(a) * R * 1.2, 0.04), segments=10, rings=5, scale=(1.4, 1.1, 0.4), rot=(0, 0, a))
k.sphere(0.1, m["moss"], at=(R * 0.4, -R * 0.2, H + 0.005), segments=10, rings=5, scale=(1.4, 1.2, 0.25))
mushroom((-R * 1.05, R * 0.55, 0), 0.08, 0.05, m["cap"], m["stem"])
mushroom((-R * 1.15, R * 0.35, 0), 0.055, 0.035, m["cap"], m["stem"])
k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
k.finish("stump_roots", opts, budget=1300, smooth_angle=55)

# --- a broken stump ------------------------------------------------------------------
k.empty_scene()
rng = random.Random(36)
m = materials("stump_broken", 36, moss=0.45, bark=("#6C5644", "#3E3024", "#917A64"))
inner = k.material("wood_inner", "#B59873", "wood", rough=0.9)
fungus = k.material("fungus", "#D8B48A", "painted", rough=0.8)
R, H = 0.25, 0.42
k.branch([Vector((0, 0, 0)), Vector((0, 0, H * 0.3)), Vector((0, 0.01, H))], [R * 1.28, R * 1.03, R], m["bark"], sides=12, tile=0.8, u_wraps=2, up=(1, 0, 0))
k.cut_end(Vector((0, 0.01, H - 0.05)), UP, R * 0.97, m["rings"], sides=12, seed=6, wobble=0.05)
# the splintered top: tall jagged splinters on one side, short ones round the rest
for j in range(10):
    a = j / 10 * 2 * math.pi + rng.uniform(-0.15, 0.15)
    out = Vector((math.cos(a), math.sin(a), 0))
    h = (0.2 if j in (2, 3) else 0.08) * rng.uniform(0.6, 1.15)
    base = Vector((0, 0.01, H - 0.06)) + out * R * 0.82
    k.branch([base, base + out * 0.005 + UP * h * 0.55, base + out * 0.01 + UP * h], [R * 0.28, R * 0.18, 0.0], inner if j % 3 == 1 else m["bark"], sides=4, tile=0.8)
for h, a, r in ((0.2, 3.6, 0.1), (0.3, 3.9, 0.08), (0.14, 4.2, 0.07)):
    c = Vector((math.cos(a) * R * 1.05, math.sin(a) * R * 1.05, h))
    k.lathe([(0, 0.022), (r, 0.008), (r * 1.02, -0.004), (r * 0.8, -0.018), (0, -0.014)], fungus, at=tuple(c), sides=10, arc=(math.degrees(a) - 85, math.degrees(a) + 85))
for j in range(3):
    a = rng.uniform(0, 2 * math.pi)
    k.sphere(0.09, m["moss"], at=(math.cos(a) * R * 1.25, math.sin(a) * R * 1.25, 0.035), segments=10, rings=5, scale=(1.4, 1.1, 0.4), rot=(0, 0, a))
k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
k.finish("stump_broken", opts, budget=1100, smooth_angle=55)

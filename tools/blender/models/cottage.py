"""The starter cottage (game id: sunrise.cottage). A Model Script: see docs/BLENDER.md.

A cosy cottage: cream plaster walls with oak corner posts and beams, half-
timbered gables, a stone base, a terracotta shingle roof with deep eaves and
bargeboards, a stone chimney, a round-topped oak door with a little round
window and a lantern, windows with sage shutters and flower boxes.

The same footprint as the one made in code (js/world/cottage.js), so walking
round it, its door (Go in) and saved islands stay the same: walls 3.6 x 2.8,
on a stone base, the door in the middle of the front (Blender -y, the game's
+z), the step in front of it; (0, 0, 0) is the middle of the walls, at the
ground (keep_origin).

Build it:  tools\\blender\\make-model.ps1 cottage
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
k.empty_scene()
rng = random.Random(21)

W, D = 3.6, 2.8        # the walls (x, y)
BASE, WALL, RISE = 0.3, 1.8, 1.25
TOP = BASE + WALL      # the top of the walls
OVER_X, OVER_Y = 0.3, 0.3   # the roof's overhang: at the gables, at the eaves


# --- the painted pictures ------------------------------------------------------------
def plaster_picture():
    c = k.Canvas(256)
    c.fill((0.96, 0.92, 0.84))
    for _ in range(140):  # (soft, uneven plaster)
        t = rng.uniform(-0.035, 0.03)
        c.oval(rng.uniform(0, 256), rng.uniform(0, 256), rng.uniform(10, 34), rng.uniform(8, 26), (0.96 + t, 0.92 + t, 0.84 + t), soft=14)
    return k.picture_material("plaster", c.image("plaster"), cutout=False, rough=0.9)


def stone_picture():
    c = k.Canvas(256)
    c.fill((0.55, 0.52, 0.5))
    y = 0
    while y < 256 + 30:
        h = rng.uniform(26, 38)
        x = rng.uniform(-30, 0)
        while x < 256 + 30:
            w = rng.uniform(34, 58)
            g = rng.uniform(0.72, 0.88)
            c.oval(x + w / 2, y + h / 2, w / 2 - 2.5, h / 2 - 2.5, (g, g * 0.97, g * 0.93), soft=3)
            x += w
        y += h
    return k.picture_material("stone", c.image("stone"), cutout=False, rough=0.95)


def shingle_picture():
    c = k.Canvas(256)
    c.fill((0.55, 0.25, 0.2))
    rows = 8
    rh = 256 / rows
    for r in range(rows + 1, -1, -1):  # (from the top down: lower rows lap over upper ones)
        y = r * rh
        off = (r % 2) * rh * 0.6
        x = -rh + off
        while x < 256 + rh:
            t = rng.uniform(-0.05, 0.05)
            c.oval(x, y, rh * 0.62, rh * 0.95, (0.84 + t, 0.45 + t, 0.34 + t), soft=2.2)
            c.oval(x, y + rh * 0.25, rh * 0.45, rh * 0.5, (0.89 + t, 0.53 + t, 0.4 + t), soft=10)
            x += rh * 1.2
    return k.picture_material("roof_tiles", c.image("roof_tiles"), cutout=False, rough=0.8)


plaster, stone, tiles = plaster_picture(), stone_picture(), shingle_picture()
oak = k.material("oak", "oak", "wood")
oak_dark = k.material("oak_dark", "#7E5A3C", "wood")
white = k.material("frame_white", "#FBF8F3", "painted")
sage = k.material("shutter_sage", "#8DB59A", "painted")
glass = k.material("window_glass", "#BFE0F2", "glass", rough=0.15, emit="#2A3A48", emit_strength=0.4)
gold = k.material("gold", "gold", "metal")
ridge_mat = k.material("roof_ridge", "#A8503A", "ceramic")
glow = k.material("glow", "#FFF1D0", "glass", emit="#FFB347", emit_strength=1.0, alpha=0.9)

# --- flat faces with the pictures at their real size -----------------------------------
faces = {}


def face(points, mat, tile=0.9):
    """A flat face (points round it, anticlockwise seen from outside), its
    picture repeated every `tile` metres along it."""
    faces.setdefault(mat.name, (mat, []))[1].append(([Vector(p) for p in points], tile))


def build_faces():
    for name, (mat, items) in faces.items():
        bm = bmesh.new()
        uv = bm.loops.layers.uv.new("UVMap")
        for pts, tile in items:
            n = (pts[1] - pts[0]).cross(pts[2] - pts[1]).normalized()
            u = n.cross(Vector((0, 0, 1)))
            u = u.normalized() if u.length > 1e-6 else Vector((1, 0, 0))
            v = u.cross(n) * -1
            f = bm.faces.new([bm.verts.new(p) for p in pts])
            for loop in f.loops:
                p = loop.vert.co
                loop[uv].uv = (p.dot(u) / tile, p.dot(v) / tile)
        me = bpy.data.meshes.new(name)
        bm.to_mesh(me)
        bm.free()
        o = bpy.data.objects.new(name, me)
        bpy.context.scene.collection.objects.link(o)
        o.data.materials.append(mat)


def box_sides(x0, x1, y0, y1, z0, z1, mat, tile):
    face([(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)], mat, tile)  # front (-y)
    face([(x1, y1, z0), (x0, y1, z0), (x0, y1, z1), (x1, y1, z1)], mat, tile)  # back
    face([(x1, y0, z0), (x1, y1, z0), (x1, y1, z1), (x1, y0, z1)], mat, tile)  # right
    face([(x0, y1, z0), (x0, y0, z0), (x0, y0, z1), (x0, y1, z1)], mat, tile)  # left


# --- base, walls, gables -------------------------------------------------------------------
bw, bd = W / 2 + 0.1, D / 2 + 0.1
box_sides(-bw, bw, -bd, bd, 0, BASE, stone, 0.7)
face([(-bw, -bd, BASE), (bw, -bd, BASE), (bw, bd, BASE), (-bw, bd, BASE)], stone, 0.7)  # its top edge
box_sides(-W / 2, W / 2, -D / 2, D / 2, BASE, TOP, plaster, 1.2)
for sx in (-1, 1):  # the gables (triangles at each end, under the roof)
    x = sx * W / 2
    pts = [(x, -D / 2, TOP), (x, D / 2, TOP), (x, 0, TOP + RISE)]
    face(pts if sx > 0 else [pts[1], pts[0], pts[2]], plaster, 1.2)
# the step in front of the door
k.box((1.2, 0.5, 0.14), stone, at=(0, -(D / 2 + 0.27), 0.07), bevel=0.03, segments=2)

# --- timber: corner posts, a beam round the top, half-timbering on the gables -------------
for sx in (-1, 1):
    for sy in (-1, 1):
        k.box((0.12, 0.12, WALL - 0.16), oak, at=(sx * (W / 2 - 0.02), sy * (D / 2 - 0.02), BASE + (WALL - 0.16) / 2), bevel=0.02, segments=1)
for sy in (-1, 1):
    k.box((W + 0.08, 0.1, 0.12), oak, at=(0, sy * (D / 2 + 0.01), TOP - 0.16), bevel=0.02, segments=1)  # (under the eaves: not up through the roof)
for sx in (-1, 1):
    k.box((0.1, D + 0.08, 0.12), oak, at=(sx * (W / 2 + 0.01), 0, TOP - 0.05), bevel=0.02, segments=1)
    x = sx * (W / 2 + 0.02)
    # an upright and two braces in each gable
    k.box((0.07, 0.08, RISE * 0.8), oak_dark, at=(x, 0, TOP + RISE * 0.4), bevel=0.012, segments=1)
    for sy in (-1, 1):
        a = math.atan2(RISE * 0.55, D * 0.3)
        k.box((0.07, D * 0.34, 0.07), oak_dark, at=(x, sy * D * 0.16, TOP + RISE * 0.27), rot=(-sy * a, 0, 0), bevel=0.012, segments=1)

# --- the roof: shingled slopes with deep eaves, bargeboards, a ridge -----------------------
X = W / 2 + OVER_X
slope = RISE / (D / 2)
ye = D / 2 + OVER_Y
ze = TOP - OVER_Y * slope
zr = TOP + RISE + 0.04
for sy in (-1, 1):
    eave, peak = (sy * ye, ze), (0, zr)
    top_face = [(-X, eave[0], eave[1]), (X, eave[0], eave[1]), (X, 0, zr), (-X, 0, zr)]
    if sy > 0:
        top_face = [top_face[1], top_face[0], top_face[3], top_face[2]]
    face(top_face, tiles, 0.75)
    # its underside (seen from below the eaves) and its thick front edge
    under = [(p[0], p[1], p[2] - 0.12) for p in top_face]
    face([under[1], under[0], under[3], under[2]], oak_dark, 1.0)
    edge = [(-X, eave[0], eave[1] - 0.12), (X, eave[0], eave[1] - 0.12), (X, eave[0], eave[1]), (-X, eave[0], eave[1])]
    face(edge if sy < 0 else [edge[1], edge[0], edge[3], edge[2]], oak, 1.0)
for sx in (-1, 1):  # bargeboards along the gable edges
    for sy in (-1, 1):
        k.tube([Vector((sx * (X + 0.01), sy * (ye + 0.02), ze - 0.06)), Vector((sx * (X + 0.01), 0, zr - 0.06))], [0.07, 0.07], white, sides=4, flatten=0.35, up=(1, 0, 0))
k.cylinder(0.09, 2 * X + 0.06, ridge_mat, at=(0, 0, zr + 0.02), rot=(0, math.pi / 2, 0), sides=12)

# --- the chimney -------------------------------------------------------------------------
cx, cy = W / 2 - 0.75, D / 4
box_sides(cx - 0.24, cx + 0.24, cy - 0.24, cy + 0.24, TOP + 0.3, TOP + RISE + 0.6, stone, 0.6)
k.box((0.6, 0.6, 0.1), stone, at=(cx, cy, TOP + RISE + 0.65), bevel=0.02, segments=1)
k.cylinder(0.08, 0.16, k.material("pot_clay", "#B5653F", "ceramic"), at=(cx, cy, TOP + RISE + 0.78), sides=10)

# --- the door: round-topped, a lantern beside it (the eaves shelter it) ------------------
FY = -D / 2
dw, dh = 0.72, 1.0
k.box((dw + 0.14, 0.08, dh + 0.06), white, at=(0, FY - 0.02, BASE + (dh + 0.06) / 2), bevel=0.02, segments=1)
k.cylinder((dw + 0.14) / 2, 0.08, white, at=(0, FY - 0.02, BASE + dh + 0.06), rot=(math.pi / 2, 0, 0), sides=24)
k.box((dw, 0.06, dh), oak, at=(0, FY - 0.05, BASE + dh / 2), bevel=0.012, segments=1)
k.cylinder(dw / 2, 0.06, oak, at=(0, FY - 0.05, BASE + dh), rot=(math.pi / 2, 0, 0), sides=24)
for n in (-1, 0, 1):  # planks
    k.box((0.012, 0.01, dh * 0.95), oak_dark, at=(n * 0.18, FY - 0.085, BASE + dh * 0.5), segments=1)
k.sphere(0.04, gold, at=(0.24, FY - 0.1, BASE + 0.65), segments=10, rings=6)
k.cylinder(0.09, 0.012, glass, at=(0, FY - 0.08, BASE + dh + 0.08), rot=(math.pi / 2, 0, 0), sides=16)  # a little round window
# the lantern
LX = 0.66
k.box((0.17, 0.17, 0.04), gold, at=(LX, FY - 0.16, BASE + 1.12), bevel=0.01, segments=1)
k.box((0.13, 0.13, 0.2), glow, at=(LX, FY - 0.16, BASE + 1.24))
k.cylinder(0.12, 0.08, gold, at=(LX, FY - 0.16, BASE + 1.38), sides=4, radius_top=0.0, rot=(0, 0, math.pi / 4))
k.box((0.03, 0.14, 0.03), gold, at=(LX, FY - 0.08, BASE + 1.3), segments=1)


# --- windows: frames, glass, shutters, flower boxes -----------------------------------
def window(cx, cy, cz, facing):
    """A window on a wall. facing: (dx, dy) the way out of the wall."""
    ox, oy = facing
    across = Vector((-oy, ox, 0))  # (along the wall)
    out = Vector((ox, oy, 0))
    base = Vector((cx, cy, cz))

    def put(size, along, outward, up, mat, bevel=0.0):
        s = (abs(across.x) * size[0] + abs(out.x) * size[1], abs(across.y) * size[0] + abs(out.y) * size[1], size[2])
        k.box(s, mat, at=tuple(base + across * along + out * outward + Vector((0, 0, up))), bevel=bevel, segments=1)

    put((0.66, 0.08, 0.7), 0, 0.03, 0, white, 0.015)
    put((0.54, 0.09, 0.58), 0, 0.04, 0, glass)
    put((0.035, 0.1, 0.58), 0, 0.05, 0, white)
    put((0.54, 0.1, 0.035), 0, 0.05, 0.03, white)
    for side in (-1, 1):
        put((0.26, 0.05, 0.66), side * 0.5, 0.04, 0, sage, 0.012)
        for z in (-0.18, 0.0, 0.18):  # (the shutters' slats)
            put((0.2, 0.06, 0.018), side * 0.5, 0.05, z, white)
    put((0.72, 0.2, 0.14), 0, 0.1, -0.42, oak, 0.02)
    flowers = [k.material("bloom_pink", "#F49AB5", "cloth"), k.material("bloom_yellow", "#FFD66B", "cloth"), k.material("bloom_lilac", "#BFA9F0", "cloth"), k.material("leaf_box", "#5FB85A", "leaves")]
    for n in range(7):
        p = base + across * (-0.28 + n * 0.093) + out * 0.12 + Vector((0, 0, -0.32 + rng.uniform(0, 0.03)))
        k.sphere(0.055, flowers[3] if n % 2 else flowers[(n // 2) % 3], at=tuple(p), segments=8, rings=6, squash=0.85)


WZ = BASE + 1.1
window(-1.05, FY - 0.0, WZ, (0, -1))
window(1.05, FY - 0.0, WZ, (0, -1))
window(W / 2, 0, WZ, (1, 0))
window(-W / 2, 0, WZ, (-1, 0))
window(-0.9, D / 2, WZ, (0, 1))
window(0.9, D / 2, WZ, (0, 1))

build_faces()
k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
k.finish("cottage", opts, budget=15000, smooth_angle=30, keep_origin=True)

"""Landmarks for the village (the Object Library's first page). A Model
Script: see docs/BLENDER.md. Makes several models:

  windmill          a tapered cream windmill on a round stone foot, a brown
                    shingled cap, a door and round windows, 4.5 m: farm.py builds
                    it 2.2 x bigger (farm_windmill, 10 m), which is what the game
                    shows for sunrise.windmill and farm.windmill (keep it 4.5 m here)
  windmill_sails    its four lattice sails with cream canvas, pivot at the hub
                    (the hub is at HUB below, in the windmill's own space)
  gazebo            a white six-column gazebo on a stone floor, railings (open at
                    the front), a blue dome with gold ribs and a gold top, a
                    lantern hanging inside (kit.gazebo: same size as the code one)
  market_stall      a wooden market stall: a counter with crates of fruit and
                    vegetables, a pink-and-cream striped awning with a scalloped
                    edge, a chalkboard, baskets and pumpkins in front
  market_stall_cove Lantern Cove's (section 12): the same stall, no sign or
                    things in front, three crates: tomatoes, greens, carrots
  clock_tower       a square village clock tower: a stone foot, cream plaster,
                    stone corners, a clock on each side, an open belfry with a
                    bell, a pointed tiled roof
  ruin_arch         an old stone arch: block pillars, a ring of wedge stones
                    with a keystone, moss on top, ivy hanging, fallen stones
  banner            a tall banner pole: a purple banner with a gold sun
  bridge_stone      a humped stone bridge with parapets and cobbles (the game
                    lets you walk over it: js/world/view.js)

Blender's -y is the front (the game's +z). Sizes in metres.

Build them:  tools\\blender\\make-model.ps1 landmarks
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
import building_kit as b  # noqa: E402

opts = k.args()
UP = Vector((0, 0, 1))
HUB = (0.0, -0.86, 2.78)  # (the windmill's sails turn round this point; js/world/actors.js uses it too)


def grow(s):
    """Make everything in the scene s times bigger, round the origin (to its size in docs/SIZES.md)."""
    for o in bpy.data.objects:
        o.location = o.location * s
        o.scale = o.scale * s
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)


def lin(hex_colour):
    return tuple(k.colour(hex_colour)[:3])


def mesh_from(name, verts, faces, mat, uvs=None):
    """A mesh from lists (faces: lists of vertex indices; uvs: one (u, v) per face corner)."""
    bm = bmesh.new()
    vs = [bm.verts.new(v) for v in verts]
    layer = bm.loops.layers.uv.new("UVMap")
    for fi, f in enumerate(faces):
        face = bm.faces.new([vs[i] for i in f])
        if uvs:
            for loop, uv in zip(face.loops, uvs[fi]):
                loop[layer].uv = uv
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(mat)
    return o


def taper(house, cx, cy, r0, r1, z0, z1, sides, mat, tile=1.0):
    """A tapered many-sided tower (r0 at z0 to r1 at z1), one flat side to the front."""
    a0 = -math.pi / 2 + math.pi / sides
    ring = [(math.cos(a0 + 2 * math.pi * i / sides), math.sin(a0 + 2 * math.pi * i / sides)) for i in range(sides)]
    for i in range(sides):
        (ax, ay), (bx, by) = ring[i], ring[(i + 1) % sides]
        house._outward([(cx + ax * r0, cy + ay * r0, z0), (cx + bx * r0, cy + by * r0, z0), (cx + bx * r1, cy + by * r1, z1), (cx + ax * r1, cy + ay * r1, z1)],
                       (cx, cy, (z0 + z1) / 2), mat, tile)


def block(size, mat, at, rng, tilt=0.03, bevel=0.03):
    """A rough stone block, a little askew."""
    return k.box(size, mat, at=at, rot=(rng.uniform(-tilt, tilt), rng.uniform(-tilt, tilt), rng.uniform(-tilt, tilt)), bevel=bevel, segments=1)


def paint_stone_blocks(name, seed, base=(0.78, 0.74, 0.68)):
    """Weathered stone that repeats: soft lighter and darker patches, specks."""
    rng = random.Random(seed)
    c = k.Canvas(256)
    c.fill(base)
    for _ in range(60):
        t = rng.uniform(-0.09, 0.07)
        x, y = rng.uniform(0, 256), rng.uniform(0, 256)
        for dx in (-256, 0, 256):
            for dy in (-256, 0, 256):
                c.oval(x + dx, y + dy, rng.uniform(14, 40), rng.uniform(10, 30), tuple(v + t for v in base), soft=18)
    for _ in range(140):
        t = rng.uniform(-0.15, 0.08)
        c.disc(rng.uniform(0, 256), rng.uniform(0, 256), rng.uniform(1, 2.5), tuple(v + t for v in base), soft=2)
    return k.picture_material(name, c.image(name), cutout=False, rough=0.95, two_sided=False)


def paint_leaves(name, seed, dark="#2E6A2C", light="#7DBE4E", ivy=False):
    """A spray of leaves: ivy (three-pointed) or plain."""
    rng = random.Random(seed)
    c = k.Canvas(256)
    m = 128
    d, l = lin(dark), lin(light)
    for layer in range(2):
        for i in range(11):
            a = rng.uniform(0, 2 * math.pi)
            r = rng.uniform(10, 70)
            x, y = m + math.cos(a) * r, m + math.sin(a) * r
            L = rng.uniform(34, 50)
            mix = rng.uniform(0.2, 1.0) * (1.15 if layer else 1)
            base = tuple(dv + (lv - dv) * mix * 0.4 for dv, lv in zip(d, l))
            tip = tuple(dv + (lv - dv) * min(1, mix) for dv, lv in zip(d, l))
            ang = rng.uniform(0, 2 * math.pi)
            if ivy:
                for spread in (-0.75, 0.0, 0.75):
                    c.leaf(x, y, ang + spread, L * (1.0 if spread == 0 else 0.75), L * 0.55, base, tip, vein=spread == 0)
            else:
                c.leaf(x, y, ang, L, L * 0.55, base, tip)
    return k.picture_material(name, c.image(name), rough=0.75)


class Cards:
    """Many little squares showing a picture (leaves), in one mesh."""

    def __init__(self, name, mat):
        self.bm = bmesh.new()
        self.uv = self.bm.loops.layers.uv.new("UVMap")
        self.name, self.mat = name, mat

    def card(self, p, normal, half, spin=0.0):
        n = Vector(normal).normalized()
        t1 = n.cross(UP if abs(n.z) < 0.95 else Vector((1, 0, 0))).normalized()
        t2 = n.cross(t1)
        t1, t2 = t1 * math.cos(spin) + t2 * math.sin(spin), -t1 * math.sin(spin) + t2 * math.cos(spin)
        p = Vector(p)
        f = self.bm.faces.new([self.bm.verts.new(q) for q in (p - t1 * half - t2 * half, p + t1 * half - t2 * half, p + t1 * half + t2 * half, p - t1 * half + t2 * half)])
        for loop, st in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))):
            loop[self.uv].uv = st

    def done(self):
        me = bpy.data.meshes.new(self.name)
        self.bm.to_mesh(me)
        self.bm.free()
        o = bpy.data.objects.new(self.name, me)
        bpy.context.scene.collection.objects.link(o)
        o.data.materials.append(self.mat)


# ---------------------------------------------------------------------------
# The windmill (body) and its sails

def windmill(cap=(0.56, 0.38, 0.27), name="windmill", sails=True):
    """The windmill: its body, then its sails. cap: its roof tiles' colour (Build's and the farm's: brown shingles;
    Lantern Cove's: terracotta, its Section 12 brief); name: the body's model (its materials named after it, so a
    different cap never shares a material with this one); sails=False: the body only (the sails are the same)."""
    k.empty_scene()
    house = b.Builder(61, tiles=cap, tag=name)
    # the round stone foot, a cream tower narrowing as it goes up
    flat = house.tower(0, 0, 0.84, 0.0, 0.62, sides=12, tile=0.7)
    house.face([(0.84 * math.cos(a), 0.84 * math.sin(a), 0.62) for a in (-math.pi / 2 + math.pi / 12 + 2 * math.pi * i / 12 for i in range(12))], house.stone, 0.7)
    taper(house, 0, 0, 0.7, 0.5, 0.62, 3.0, 8, house.plaster, 1.2)
    k.cylinder(0.76, 0.08, house.oak_dark, at=(0, 0, 0.66), sides=8, rot=(0, 0, math.pi / 8))
    # a wooden ring where the cap sits, the cap: a pointed shingled roof
    k.cylinder(0.58, 0.12, house.oak, at=(0, 0, 3.02), sides=8, rot=(0, 0, math.pi / 8), bevel=0.02, segments=1)
    house.cone_roof(0, 0, 0.5, 3.08, 1.0, sides=8, over=0.14)
    # the axle's housing, out the front of the cap
    k.box((0.36, 0.34, 0.34), house.oak, at=(0, -0.58, HUB[2]), bevel=0.03, segments=1)
    k.cylinder(0.08, 0.3, house.oak_dark, at=(0, -0.74, HUB[2]), rot=(math.pi / 2, 0, 0), sides=10)
    # a door in the stone foot, round windows up the tower, a little flower box
    house.door(0, -flat, 0.0, w=0.5, h=0.62, lantern=True, lantern_side=1)
    for z in (1.35, 2.2):
        r = 0.7 + (0.5 - 0.7) * (z - 0.62) / 2.38
        house.round_window(0, -r * math.cos(math.pi / 8) - 0.01, z, (0, -1), r=0.15)
    for z, side in ((1.8, 1), (1.8, -1)):
        r = 0.7 + (0.5 - 0.7) * (z - 0.62) / 2.38
        house.window(side * r * math.cos(math.pi / 8) * 0.98, 0, z, (side, 0), w=0.34, h=0.4, shutters=True, box=False)
    house.done()
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    k.finish(name, opts, budget=5000, keep_origin=True)
    if not sails:
        return

    # the sails: four arms, each a lattice frame with cream canvas, turning round the hub
    k.empty_scene()
    oak = k.material("sail_wood", "#8A6142", "wood")
    canvas = k.material("sail_canvas", "#F4EAD6", "cloth", rough=0.85, two_sided=True)
    k.cylinder(0.13, 0.12, oak, at=(0, -0.06, 0), rot=(math.pi / 2, 0, 0), sides=10, bevel=0.02, segments=1)
    k.sphere(0.07, oak, at=(0, -0.13, 0), segments=10, rings=6)
    L = 1.55
    for n in range(4):
        a = n * math.pi / 2 + 0.3
        d = Vector((math.cos(a), 0, math.sin(a)))
        s = Vector((-math.sin(a), 0, math.cos(a)))  # (across the arm, the side its sail is on)
        rot = (0, -a + math.pi / 2, 0)
        k.box((0.07, 0.06, L), oak, at=tuple(d * (L / 2 + 0.05) + Vector((0, -0.02, 0))), rot=rot, bevel=0.012, segments=1)
        # (the frame: an outer rail, and bars across every 15 cm)
        k.box((0.035, 0.035, L - 0.35), oak, at=tuple(d * (L / 2 + 0.22) + s * 0.4 + Vector((0, -0.04, 0))), rot=rot, segments=1)
        n_bars = 9
        for i in range(n_bars):
            t = 0.42 + (L - 0.42) * i / (n_bars - 1)
            k.box((0.42, 0.03, 0.03), oak, at=tuple(d * t + s * 0.2 + Vector((0, -0.045, 0))), rot=rot, segments=1)
        # (the canvas, a little behind the frame, billowing a hair)
        k.box((0.38, 0.012, L - 0.45), canvas, at=tuple(d * (L / 2 + 0.24) + s * 0.2 + Vector((0, -0.01, 0))), rot=rot)
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    k.finish("windmill_sails", opts, budget=2500, keep_origin=True)


# ---------------------------------------------------------------------------
# The gazebo (kit.gazebo: columns at R = 1.15, open at the front)

def gazebo():
    k.empty_scene()
    rng = random.Random(71)
    R = 1.15
    stone = k.material("gazebo_stone", "#E9E0D0", "stone", rough=0.9)
    white = k.material("gazebo_white", "#FBF8F2", "painted", rough=0.7)
    dome = k.material("gazebo_dome", "#6F9BD9", "ceramic", rough=0.55)
    gold = k.material("gazebo_gold", "gold", "metal")
    glow = k.material("glow", "#FFF1D0", "glass", emit="#FFB347", emit_strength=1.0, alpha=0.9)
    leaf = k.material("gazebo_leaf", "#5DAE52", "leaves", rough=0.9)
    blooms = [k.material("gazebo_pink", "#F59ABD", "cloth"), k.material("gazebo_lilac", "#C2A8F0", "cloth")]
    # (the columns' places: the game's own sin/cos round its middle, so the gap faces the front)
    cols = [(math.sin((n + 0.5) / 6 * 2 * math.pi) * R, -math.cos((n + 0.5) / 6 * 2 * math.pi) * R) for n in range(6)]
    # the floor: a hexagon with a step round it
    k.lathe([(0, 0), (R + 0.32, 0), (R + 0.32, 0.07), (R + 0.2, 0.07), (R + 0.2, 0.14), (0, 0.14)], stone, sides=6)
    k.lathe([(R + 0.2, 0.14), (R + 0.22, 0.15), (0, 0.15)], white, sides=6)  # (a pale floor)
    for x, y in cols:
        k.box((0.2, 0.2, 0.1), stone, at=(x, y, 0.2), bevel=0.015, segments=1)
        k.lathe([(0.075, 0.25), (0.07, 1.82), (0.09, 1.9), (0.12, 1.98), (0.0, 1.98)], white, at=(x, y, 0), sides=10)
    # railings between the columns, not at the front
    for n in range(6):
        if n == 0:
            continue  # (the gap: the way in, at the front)
        (x0, y0), (x1, y1) = cols[n - 1], cols[n]
        p0, p1 = Vector((x0, y0, 0)), Vector((x1, y1, 0))
        d = p1 - p0
        rot = (0, 0, math.atan2(d.y, d.x))
        mid = (p0 + p1) / 2
        for z in (0.28, 0.78):
            k.box((d.length - 0.12, 0.06, 0.05), white, at=(mid.x, mid.y, z), rot=rot, bevel=0.01, segments=1)
        for i in range(1, 6):
            p = p0 + d * (i / 6)
            k.lathe([(0.022, 0.3), (0.035, 0.45), (0.02, 0.6), (0.022, 0.76), (0, 0.76)], white, at=(p.x, p.y, 0), sides=6)
    # the ring beam on top, the dome
    k.lathe([(R - 0.12, 1.98), (R + 0.22, 1.98), (R + 0.24, 2.06), (R + 0.2, 2.14), (R - 0.12, 2.14), (R - 0.12, 1.98)], white, sides=6)
    prof = [(R + 0.26, 2.12)]
    for i in range(1, 11):
        t = i / 10
        prof.append(((R + 0.26) * math.cos(t * math.pi / 2) ** 0.9, 2.12 + 0.86 * math.sin(t * math.pi / 2)))
    k.lathe(prof, dome, sides=24)
    k.lathe([(R + 0.26, 2.12), (R + 0.3, 2.1), (R + 0.3, 2.06), (R - 0.1, 2.06)], dome, sides=24)  # (its lip)
    # gold ribs over the dome, at the columns
    for n in range(6):
        a = (n + 0.5) / 6 * 2 * math.pi
        ca, sa = math.sin(a), -math.cos(a)
        pts = []
        for i in range(10):
            t = i / 9 * 0.92
            r = (R + 0.27) * math.cos(t * math.pi / 2) ** 0.9
            pts.append((ca * r, sa * r, 2.13 + 0.87 * math.sin(t * math.pi / 2)))
        k.tube(pts, [0.025] * len(pts), gold, sides=4)
    k.sphere(0.11, gold, at=(0, 0, 3.02), segments=12, rings=8)
    k.cylinder(0.05, 0.25, gold, at=(0, 0, 3.2), sides=8, radius_top=0.0)
    # a lantern hanging inside
    k.cylinder(0.008, 0.5, gold, at=(0, 0, 1.85), sides=4)
    k.box((0.16, 0.16, 0.03), gold, at=(0, 0, 1.6), segments=1)
    k.box((0.12, 0.12, 0.18), glow, at=(0, 0, 1.5))
    k.cylinder(0.12, 0.08, gold, at=(0, 0, 1.38), sides=4, radius_top=0.02, rot=(math.pi, 0, math.pi / 4))
    # flowers round its foot (not at the front)
    for n in range(14):
        a = n / 14 * 2 * math.pi + 0.2
        x, y = math.sin(a) * (R + 0.5), -math.cos(a) * (R + 0.5)
        if y < -R * 0.75 and abs(x) < 0.7:
            continue
        k.sphere(0.13, leaf, at=(x, y, 0.06), segments=8, rings=5, squash=0.75)
        for _ in range(3):
            k.sphere(0.045, blooms[rng.randrange(2)], at=(x + rng.uniform(-0.08, 0.08), y + rng.uniform(-0.08, 0.08), 0.15), segments=6, rings=4)
    # (its collision, built in: docs/COLLISION.md; the lantern hanging in the middle (gold and glow) left out: you walk
    # under it, as you would in any game, not into it; the gold trim's on the roof, over your head)
    k.collide_parts(skip=("gazebo_gold", "glow"))
    k.finish("gazebo", opts, budget=7000, keep_origin=True)


# ---------------------------------------------------------------------------
# The market stall

def market_stall(cove=False):
    k.empty_scene()
    rng = random.Random(81)
    house = b.Builder(81, tag="market")
    oak, dark = house.oak, house.oak_dark
    # the awning's picture: pink and cream stripes, each 25 cm
    c = k.Canvas(128)
    rose, cream = ("#EEB9B3", "#F8EFE3") if cove else ("#EE7FA6", "#FBEFE0")  # (Lantern Cove's: 12C's faded rose and cream)
    c.fill(lin(cream))
    for x0 in (0, 64):
        for y in range(0, 128, 4):
            c.stroke(x0 + 2, y, x0 + 2, y + 4, 0, 0, (0, 0, 0))  # (nothing: keeps the stripes' edges soft)
    import numpy as np  # (stripes: the left half pink)
    c.img[:, :64, :3] = np.array(lin(rose), np.float32)
    tag = "awning_cove" if cove else "awning_market"
    awning = k.picture_material(tag, c.image(tag), cutout=False, rough=0.85)
    W, D = 2.1, 0.8
    # the counter: a frame, planks down the front, a top board
    k.box((W, D, 0.06), oak, at=(0, 0, 0.86), bevel=0.012, segments=1)
    for i in range(9):
        x = -W / 2 + 0.12 + i * (W - 0.24) / 8
        k.box(((W - 0.24) / 8 - 0.015, 0.04, 0.78), oak if i % 2 else dark, at=(x, -D / 2 + 0.04, 0.41), bevel=0.006, segments=1)
    k.box((W - 0.1, D - 0.1, 0.78), dark, at=(0, 0.03, 0.41))
    # the posts, the awning sloping down to the front
    for sx in (-1, 1):
        for sy, h in ((-1, 2.0), (1, 2.3)):
            k.box((0.09, 0.09, h), oak, at=(sx * (W / 2 + 0.02), sy * (D / 2 + 0.05), h / 2), bevel=0.012, segments=1)
    zf, zb = 2.0, 2.3
    yf, yb = -D / 2 - 0.45, D / 2 + 0.1
    s = (zb - zf) / (yb - (-D / 2))
    zfront = zf - (-D / 2 - yf) * s
    house.face([(-W / 2 - 0.15, yf, zfront), (W / 2 + 0.15, yf, zfront), (W / 2 + 0.15, yb, zb + 0.02), (-W / 2 - 0.15, yb, zb + 0.02)], awning, 0.5)
    house.face([(W / 2 + 0.15, yf, zfront - 0.005), (-W / 2 - 0.15, yf, zfront - 0.005), (-W / 2 - 0.15, yb, zb + 0.015), (W / 2 + 0.15, yb, zb + 0.015)], awning, 0.5)
    # the scalloped edge along the front and sides
    house.face([(-W / 2 - 0.15, yf, zfront - 0.18), (W / 2 + 0.15, yf, zfront - 0.18), (W / 2 + 0.15, yf, zfront), (-W / 2 - 0.15, yf, zfront)], awning, 0.5)
    pinks = [k.material("awning_rose" if cove else "awning_pink", rose, "cloth"), k.material("awning_cove_cream" if cove else "awning_cream", cream, "cloth")]
    n = 10
    for i in range(n):
        x = -W / 2 - 0.15 + (i + 0.5) * (W + 0.3) / n
        k.cylinder((W + 0.3) / n / 2, 0.02, pinks[(i + 1) % 2], at=(x, yf + 0.005, zfront - 0.18), rot=(math.pi / 2, 0, 0), sides=12)
    red = k.material("fruit_red", "#E0453E", "cloth", rough=0.45)
    green = k.material("fruit_green", "#7CC14B", "leaves", rough=0.6)
    if cove:
        # (Lantern Cove's (section 12, 12C-stall.png): no sign, nothing in front; three crates on the counter, tomatoes,
        # leafy greens and carrots from left to right, a little tilted to the front)
        carrot = k.material("veg_carrot", "#E8792E", "cloth", rough=0.55)
        leafy = k.material("veg_leafy", "#9CCB63", "leaves", rough=0.7)
        for i, cx in enumerate((-0.62, 0.0, 0.62)):
            k.box((0.54, 0.44, 0.04), dark, at=(cx, -0.1, 0.91), rot=(-0.12, 0, 0), segments=1)
            for sx in (-1, 1):
                k.box((0.03, 0.44, 0.16), oak, at=(cx + sx * 0.255, -0.1, 0.97), rot=(-0.12, 0, 0), bevel=0.006, segments=1)
            for sy in (-1, 1):
                k.box((0.54, 0.03, 0.16), oak, at=(cx, -0.1 + sy * 0.205, 0.97 - sy * 0.025), rot=(-0.12, 0, 0), bevel=0.006, segments=1)
            for j in range(12 if i != 1 else 6):
                cols = 4 if i != 1 else 3
                x = cx - 0.18 + (j % cols) * (0.36 / (cols - 1)) + rng.uniform(-0.02, 0.02)
                y = -0.24 + (j // cols) * (0.28 / max(1, (11 if i != 1 else 5) // cols)) + rng.uniform(-0.02, 0.02)
                z = 1.04 - (y + 0.1) * 0.12
                if i == 0:
                    k.sphere(0.06, red, at=(x, y, z), segments=8, rings=5, scale=(1, 1, 0.85))
                    k.sphere(0.018, green, at=(x, y, z + 0.05), segments=5, rings=3, scale=(1.4, 1.4, 0.5))
                elif i == 1:
                    k.sphere(0.1, leafy, at=(x, y, z + 0.02), segments=8, rings=6, scale=(1, 1, 0.8))
                    k.sphere(0.075, green, at=(x + 0.02, y - 0.02, z + 0.07), segments=7, rings=5, scale=(1.1, 0.8, 0.7))
                else:
                    k.cylinder(0.028, 0.2, carrot, at=(x, y + 0.04, z), rot=(math.pi / 2 - 0.25, 0, rng.uniform(-0.3, 0.3)), sides=6)
                    k.sphere(0.04, green, at=(x, y - 0.06, z + 0.06), segments=5, rings=3, scale=(0.8, 0.8, 1.5))
        house.done()
        grow(1.25)  # (2.6 × 1.6 m: the brief's 2.5 × 1.8; docs/SIZES.md, a market stall 2.5 to 3.5 m)
        k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
        k.finish("market_stall_cove", opts, budget=8000, keep_origin=True)
        return
    # a sign over the front: "Fresh!"... a wooden board with an apple painted on it
    k.box((0.7, 0.04, 0.24), oak, at=(0, yf - 0.02, zfront - 0.38), bevel=0.015, segments=1)
    k.cylinder(0.006, 0.2, house.gold, at=(-0.25, yf - 0.02, zfront - 0.21), sides=4)
    k.cylinder(0.006, 0.2, house.gold, at=(0.25, yf - 0.02, zfront - 0.21), sides=4)
    k.sphere(0.07, red, at=(0, yf - 0.05, zfront - 0.38), segments=10, rings=6, scale=(1, 0.3, 0.95))
    k.sphere(0.03, green, at=(0.04, yf - 0.05, zfront - 0.29), segments=6, rings=4, scale=(1.4, 0.3, 0.6))
    # crates of fruit and vegetables on the counter, a little tilted to the front
    orange = k.material("fruit_orange", "#F39A2B", "cloth", rough=0.5)
    yellow = k.material("fruit_yellow", "#F6D451", "cloth", rough=0.5)
    cabbage = k.material("veg_green", "#8CCB5E", "leaves", rough=0.7)
    purple = k.material("veg_purple", "#7C4F9E", "cloth", rough=0.4)
    for i, (mat, r, per) in enumerate(((red, 0.045, 9), (orange, 0.048, 9), (cabbage, 0.075, 4), (yellow, 0.04, 10), (purple, 0.05, 6))):
        cx = -0.82 + i * 0.41
        k.box((0.36, 0.42, 0.12), dark, at=(cx, -0.12, 0.95), rot=(-0.12, 0, 0), bevel=0.01, segments=1)
        for j in range(per):
            cols = 3 if per >= 9 else 2
            x = cx - 0.11 + (j % cols) * (0.22 / max(1, cols - 1)) + rng.uniform(-0.015, 0.015)
            y = -0.25 + (j // cols) * 0.12 + rng.uniform(-0.015, 0.015)
            z = 1.0 + r * 0.6 - (y + 0.12) * 0.12
            k.sphere(r, mat, at=(x, y, z), segments=8, rings=5, scale=(1, 1, 0.92 if mat is not purple else 1.5))
    # a chalkboard leaning on the counter, baskets and pumpkins in front
    k.box((0.42, 0.03, 0.55), k.material("chalkboard", "#2F3A36", "painted", rough=0.9), at=(0.75, -D / 2 - 0.25, 0.3), rot=(0.18, 0, 0))
    k.box((0.48, 0.035, 0.61), oak, at=(0.75, -D / 2 - 0.235, 0.3), rot=(0.18, 0, 0), bevel=0.01, segments=1)
    chalk = k.material("chalk", "#F2EEE4", "painted")
    for j in range(3):
        k.box((0.26 - j * 0.05, 0.01, 0.025), chalk, at=(0.75, -D / 2 - 0.27 - 0.03 * (0.3 - j * 0.12), 0.43 - j * 0.12), rot=(0.18, 0, 0), segments=1)
    wicker = k.material("wicker", "#C99A5B", "wood", rough=0.9)
    for x, mat in ((-0.7, red), (-0.25, yellow)):
        k.lathe([(0.0, 0.0), (0.16, 0.0), (0.2, 0.16), (0.21, 0.18), (0.17, 0.18), (0.0, 0.05)], wicker, at=(x, -D / 2 - 0.32, 0), sides=12)
        for j in range(5):
            a = j / 5 * 2 * math.pi
            k.sphere(0.05, mat, at=(x + math.cos(a) * 0.08, -D / 2 - 0.32 + math.sin(a) * 0.08, 0.17), segments=8, rings=5)
    pumpkin = k.material("pumpkin", "#EE8A2E", "cloth", rough=0.6)
    for x, y, r in ((1.2, -0.55, 0.15), (1.35, -0.25, 0.11)):
        k.lathe([(0, 0), (r * 0.7, 0.01), (r, r * 0.6), (r * 0.8, r * 1.1), (0.0, r * 1.15)], pumpkin, at=(x, y, 0), sides=16, wave=(8, 0.07))
        k.cylinder(0.018, 0.07, k.material("stalk", "#6C7A34", "wood"), at=(x, y, r * 1.2), sides=5)
    house.done()
    grow(1.25)  # (2.9 m: docs/SIZES.md, a market stall 2.5 to 3.5 m)
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    k.finish("market_stall", opts, budget=8000, keep_origin=True)


# ---------------------------------------------------------------------------
# The clock tower

def clock(house, cx, cy, cz, facing, r=0.42):
    """A clock face on a wall facing `facing` (one of the four sides)."""
    ox, oy = facing
    out = Vector((ox, oy, 0))
    across = Vector((-oy, ox, 0))
    rot = (math.pi / 2, 0, math.atan2(oy, ox) + math.pi / 2)
    base = Vector((cx, cy, cz))
    face_mat = k.material("clock_face", "#FBF5E6", "painted", rough=0.6)
    ink = k.material("clock_ink", "#2D2A33", "painted", rough=0.6)
    k.cylinder(r + 0.07, 0.06, house.gold, at=tuple(base + out * 0.03), rot=rot, sides=24)
    k.cylinder(r, 0.07, face_mat, at=tuple(base + out * 0.04), rot=rot, sides=24)
    def orient(o, y_axis, z_axis):
        """Turn a box so its own y points along y_axis and its z along z_axis."""
        from mathutils import Matrix
        yv, zv = Vector(y_axis).normalized(), Vector(z_axis).normalized()
        xv = yv.cross(zv)
        o.rotation_mode = "QUATERNION"
        o.rotation_quaternion = Matrix((xv, yv, zv)).transposed().to_quaternion()

    for i in range(12):
        a = i / 12 * 2 * math.pi
        radial = across * math.sin(a) + UP * math.cos(a)
        big = i % 3 == 0
        o = k.box((0.035 if big else 0.022, 0.01, 0.08 if big else 0.05), ink, at=tuple(base + out * 0.08 + radial * r * 0.8))
        orient(o, out, radial)
    # the hands: ten past ten
    for a, L, w in ((-math.pi / 3, r * 0.55, 0.035), (math.pi / 3, r * 0.75, 0.025)):
        radial = across * math.sin(a) + UP * math.cos(a)
        o = k.box((w, 0.012, L), ink, at=tuple(base + out * 0.09 + radial * L / 2))
        orient(o, out, radial)
    k.sphere(0.035, house.gold, at=tuple(base + out * 0.1), segments=8, rings=5)


def clock_tower():
    k.empty_scene()
    house = b.Builder(91, plaster=(0.97, 0.93, 0.85), tiles=(0.36, 0.42, 0.58), tag="clock")
    H = 1.0  # (half its width)
    house.base(-H, H, -H, H, 0.9, out=0.1)
    house.walls(-H, H, -H, H, 0.9, 6.4)
    # stone corners (quoins), long and short in turn
    for sx in (-1, 1):
        for sy in (-1, 1):
            for i in range(11):
                z = 0.95 + i * 0.5
                long = i % 2 == 0
                lx, ly = (0.36, 0.2) if long else (0.2, 0.36)
                k.box((lx, ly, 0.42), house.stone, at=(sx * (H + 0.01 - lx / 2 + 0.03), sy * (H + 0.01 - ly / 2 + 0.03), z + 0.21), bevel=0.02, segments=1)
    # a door, narrow arched windows, a band of stone under the clocks
    house.door(0, -H, 0.9, w=0.85, h=1.45, lantern=True, lantern_side=1)
    for facing in ((0, -1), (1, 0), (-1, 0), (0, 1)):
        cx, cy = facing[0] * H, facing[1] * H
        if facing != (0, -1):
            house.window(cx, cy, 2.2, facing, w=0.45, h=0.8, shutters=False, box=False, arch=True)
        house.window(cx, cy, 3.8, facing, w=0.45, h=0.8, shutters=False, box=False, arch=True)
    k.box((2 * H + 0.16, 2 * H + 0.16, 0.16), house.stone, at=(0, 0, 4.75), bevel=0.03, segments=1)
    for facing in ((0, -1), (1, 0), (-1, 0), (0, 1)):
        clock(house, facing[0] * H, facing[1] * H, 5.6, facing)
    # the cornice, the open belfry, a bell
    k.box((2 * H + 0.22, 2 * H + 0.22, 0.18), house.stone, at=(0, 0, 6.49), bevel=0.04, segments=1)
    for sx in (-1, 1):
        for sy in (-1, 1):
            k.box((0.3, 0.3, 1.2), house.plaster, at=(sx * (H - 0.15), sy * (H - 0.15), 7.18))
    for facing in ((0, -1), (1, 0), (-1, 0), (0, 1)):  # (round-topped openings: a white arch each side)
        ox, oy = facing
        rot = (math.pi / 2, 0, math.atan2(oy, ox) + math.pi / 2)
        k.lathe([(0.5, 0), (0.62, 0), (0.62, 0.18), (0.5, 0.18)], house.white, at=(ox * (H - 0.09), oy * (H - 0.09), 7.12), sides=16, arc=(0, 180), rot=rot)
        k.box((2 * H - 0.6, 0.2, 0.12), house.stone, at=(ox * (H - 0.08), oy * (H - 0.08), 6.66), rot=(0, 0, math.atan2(oy, ox) + math.pi / 2))
    bronze = k.material("bell_bronze", "#C8913E", "metal", rough=0.35)
    k.lathe([(0.0, 7.45), (0.12, 7.43), (0.17, 7.3), (0.2, 7.12), (0.3, 6.98), (0.28, 6.96), (0.0, 6.99)], bronze, sides=16)
    k.box((0.9, 0.08, 0.08), house.oak_dark, at=(0, 0, 7.5), segments=1)
    k.box((2 * H + 0.1, 2 * H + 0.1, 0.16), house.stone, at=(0, 0, 7.86), bevel=0.03, segments=1)
    # the roof: four-sided, pointed, a gold weathervane on top
    house.cone_roof(0, 0, H * math.sqrt(2), 7.94, 2.3, sides=4, over=0.25)
    house.done()
    grow(1.4)  # (15 m, its door 2 m: docs/SIZES.md, a clock tower 12 to 18 m)
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    k.finish("clock_tower", opts, budget=9000, keep_origin=True)


# ---------------------------------------------------------------------------
# The old stone arch

def ruin_arch():
    k.empty_scene()
    rng = random.Random(101)
    stone = paint_stone_blocks("ruin_stone", 7, base=(0.5, 0.47, 0.43))
    moss = k.material("ruin_moss", "#6FA84A", "leaves", rough=0.95)
    ivy = paint_leaves("ruin_ivy", 9, dark="#28602E", light="#6CB24A", ivy=True)
    vine = k.material("ruin_vine", "#5A5A2C", "wood")
    PX, PW, PH, D = 1.0, 0.5, 2.0, 0.55  # (a pillar's middle, width, height; how deep)
    # the pillars: a wide foot, blocks stacked, a capital
    for sx in (-1, 1):
        block((PW + 0.16, D + 0.16, 0.3), stone, (sx * PX, 0, 0.15), rng, 0.01)
        z = 0.3
        i = 0
        while z < PH - 0.05:
            h = min(rng.uniform(0.3, 0.42), PH - z)
            block((PW + rng.uniform(-0.03, 0.02), D + rng.uniform(-0.03, 0.02), h - 0.015), stone, (sx * PX + rng.uniform(-0.01, 0.01), 0, z + h / 2), rng)
            z += h
            i += 1
        block((PW + 0.12, D + 0.1, 0.14), stone, (sx * PX, 0, PH + 0.07), rng, 0.01)
    # the arch: wedge stones round from one pillar to the other, a big keystone
    r0, r1 = PX - PW / 2, PX + PW / 2 + 0.05
    zc = PH + 0.14
    n = 11
    for i in range(n):
        a0 = math.pi * i / n + 0.008
        a1 = math.pi * (i + 1) / n - 0.008
        key = i == n // 2
        o0, o1 = r0, r1 + (0.12 if key else rng.uniform(-0.03, 0.02))
        verts = []
        for y in (-D / 2, D / 2):
            for a, r in ((a0, o0), (a1, o0), (a1, o1), (a0, o1)):
                verts.append((math.cos(a) * r, y, zc + math.sin(a) * r))
        faces = [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]
        uvs = [((0, 0), (1, 0), (1, 1), (0, 1))] * 6
        o = mesh_from("wedge", verts, faces, stone, uvs)
        bm = bmesh.new()
        bm.from_mesh(o.data)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(o.data)
        bm.free()
        o.location.y = (0.06 if key else rng.uniform(-0.015, 0.015))
        mod = o.modifiers.new("bevel", "BEVEL")
        mod.width, mod.segments = 0.025, 1
    # moss over the top, ivy hanging down one side and over the arch
    for i in range(9):
        a = math.pi * (0.15 + 0.7 * i / 8)
        r = r1 + 0.02
        k.sphere(rng.uniform(0.1, 0.15), moss, at=(math.cos(a) * r, rng.uniform(-0.15, 0.15), zc + math.sin(a) * r), segments=8, rings=5, squash=0.45)
    for sx in (-1, 1):
        k.sphere(0.2, moss, at=(sx * PX, rng.uniform(-0.1, 0.1), PH + 0.15), segments=8, rings=5, squash=0.4)
    cards = Cards("ruin_ivy", ivy)
    for side, length in ((-1, 1.9), (1, 1.1)):
        for front in (-1, 1):
            path = []
            for i in range(14):
                t = i / 13
                a = math.pi * (0.5 + side * 0.5 * min(1, t * 1.4))
                if t * 1.4 <= 1:
                    p = Vector((math.cos(a) * (r1 + 0.03), front * (D / 2 + 0.03), zc + math.sin(a) * (r1 + 0.03)))
                else:
                    p = Vector((math.cos(math.pi * (0.5 + side * 0.5)) * (r1 + 0.03), front * (D / 2 + 0.03), zc - (t * 1.4 - 1) / 0.4 * length))
                path.append(p)
            k.tube([tuple(p) for p in path], [0.012] * len(path), vine, sides=4)
            for p in path:
                for _ in range(2):
                    q = p + Vector((rng.uniform(-0.08, 0.08), front * rng.uniform(0.0, 0.06), rng.uniform(-0.08, 0.08)))
                    cards.card(q, (Vector((rng.uniform(-0.4, 0.4), front, rng.uniform(-0.2, 0.5)))), rng.uniform(0.09, 0.13), rng.uniform(0, 6.3))
    # ivy climbing the foot of the left pillar too
    for i in range(16):
        q = Vector((-PX + rng.uniform(-0.3, 0.3), rng.choice((-1, 1)) * (D / 2 + 0.04), rng.uniform(0.1, 0.9)))
        cards.card(q, Vector((rng.uniform(-0.3, 0.3), q.y, 0.3)), rng.uniform(0.09, 0.12), rng.uniform(0, 6.3))
    cards.done()
    # fallen stones and a broken block in the grass
    block((0.42, 0.34, 0.26), stone, (1.75, -0.45, 0.12), rng, 0.25)
    block((0.3, 0.26, 0.2), stone, (-1.65, 0.5, 0.09), rng, 0.3)
    for _ in range(5):
        block((rng.uniform(0.1, 0.18),) * 2 + (0.08,), stone, (rng.uniform(-2, 2), rng.uniform(-0.7, 0.7), 0.035), rng, 0.4)
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    k.finish("ruin_arch", opts, budget=5000, keep_origin=True)


# ---------------------------------------------------------------------------
# The banner

def banner():
    k.empty_scene()
    oak = k.material("banner_pole", "#7E5A3C", "wood")
    gold = k.material("gold", "gold", "metal")
    stone = k.material("banner_stone", "#CFC6B6", "stone")
    # the banner's picture: purple, a gold border, a gold sun, a swallowtail (see-through) end
    S = 256
    c = k.Canvas(S)
    purple, deep, goldc = lin("#7A55C8"), lin("#5A3B9E"), lin("#F2C14E")
    import numpy as np
    yy, xx = np.mgrid[0:S, 0:S].astype(np.float32) + 0.5
    notch = (yy < 70 - np.abs(xx - S / 2) * (70 / (S / 2)))  # (the V cut at the bottom)
    c.img[..., :3] = np.array(purple, np.float32)
    c.img[..., 3] = 1.0
    c.img[..., :3] = np.where(((xx < 14) | (xx > S - 14) | (yy > S - 14))[..., None], np.array(goldc, np.float32), c.img[..., :3])
    edge = (yy < 84 - np.abs(xx - S / 2) * (70 / (S / 2))) & ~notch
    c.img[..., :3] = np.where(edge[..., None], np.array(goldc, np.float32), c.img[..., :3])
    c.img[..., 3] = np.where(notch, 0.0, 1.0)
    for i in range(12):  # (the sun: rays round a disc)
        a = i / 12 * 2 * math.pi
        c.stroke(S / 2, 150, S / 2 + math.cos(a) * 62, 150 + math.sin(a) * 62, 16, 4, goldc)
    c.disc(S / 2, 150, 36, goldc)
    c.disc(S / 2, 150, 26, lin("#FFD978"))
    c.oval(S / 2, 112, 70, 4, deep)
    cloth = k.picture_material("banner_cloth", c.image("banner_cloth"), cutout=True, rough=0.85)
    # the pole on a stone foot, a crossbar, a gold top
    k.box((0.36, 0.36, 0.2), stone, at=(0, 0, 0.1), bevel=0.03, segments=1)
    k.cylinder(0.05, 3.2, oak, at=(0, 0, 1.75), sides=8)
    k.cylinder(0.07, 0.08, gold, at=(0, 0, 0.24), sides=10)
    k.sphere(0.08, gold, at=(0, 0, 3.4), segments=10, rings=6)
    k.cylinder(0.04, 0.24, gold, at=(0, 0, 3.58), sides=6, radius_top=0.0)
    k.cylinder(0.025, 0.9, oak, at=(0, -0.08, 3.05), rot=(0, math.pi / 2, 0), sides=6)
    for sx in (-1, 1):
        k.sphere(0.04, gold, at=(sx * 0.46, -0.08, 3.05), segments=8, rings=5)
    # the cloth: 0.8 wide, 1.7 long, hanging from the crossbar with a gentle ripple
    W, L = 0.8, 1.7
    nx, nz = 6, 10
    verts, faces, uvs = [], [], []
    for j in range(nz + 1):
        for i in range(nx + 1):
            u, v = i / nx, j / nz
            x = (u - 0.5) * W
            z = 3.02 - (1 - v) * L
            y = -0.08 - 0.04 * math.sin(u * math.pi * 2 + v * 2) * (1 - v)
            verts.append((x, y, z))
    for j in range(nz):
        for i in range(nx):
            a = j * (nx + 1) + i
            faces.append((a, a + 1, a + nx + 2, a + nx + 1))
            uvs.append(((i / nx, j / nz), ((i + 1) / nx, j / nz), ((i + 1) / nx, (j + 1) / nz), (i / nx, (j + 1) / nz)))
    mesh_from("banner_cloth", verts, faces, cloth, uvs)
    for i in range(4):  # (rings holding it to the bar)
        k.torus(0.035, 0.008, gold, at=(-0.3 + i * 0.2, -0.08, 3.04), rot=(0, math.pi / 2, 0), sides=10, ring_sides=4)
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    k.finish("banner", opts, budget=1500, keep_origin=True)


# ---------------------------------------------------------------------------
# The stone bridge (walkable: the game knows its hump, BRIDGE_* in view.js)

BRIDGE_LEN, BRIDGE_W, BRIDGE_END, BRIDGE_RISE = 6.0, 1.9, 0.16, 0.8


def deck(x):
    """How high the bridge's top is, x along it (the game uses the same)."""
    t = x / (BRIDGE_LEN / 2)
    return BRIDGE_END + BRIDGE_RISE * (1 - t * t)


def bridge_stone():
    k.empty_scene()
    rng = random.Random(111)
    house = b.Builder(111)
    stone = house.stone
    # the cobbles' picture: rounded stones, smaller and greyer than a wall's
    c = k.Canvas(256)
    c.fill((0.45, 0.43, 0.41))
    for row in range(10):
        y = row * 25.6 + 12
        x = (row % 2) * 14 - 10
        while x < 270:
            w = rng.uniform(22, 30)
            g = rng.uniform(0.68, 0.82)
            c.oval(x + w / 2, y, w / 2 - 2, 11, (g, g * 0.97, g * 0.92), soft=3)
            x += w
    cobbles = k.picture_material("bridge_cobbles", c.image("bridge_cobbles"), cutout=False, rough=0.95)
    cap = k.material("bridge_cap", "#C9BCA6", "stone")
    moss = k.material("bridge_moss", "#6FA84A", "leaves", rough=0.95)
    L, W = BRIDGE_LEN / 2, BRIDGE_W / 2
    SPAN, ARCH_H = 1.5, 0.62
    xs = [-L + 2 * L * i / 24 for i in range(25)]

    def bottom(x):
        return ARCH_H * math.sqrt(max(0.0, 1 - (x / SPAN) ** 2)) if abs(x) < SPAN else 0.0

    xs = sorted(set(xs + [-SPAN, SPAN] + [SPAN * math.cos(math.pi * i / 16) for i in range(17)]))
    for x0, x1 in zip(xs, xs[1:]):
        t0, t1, b0, b1 = deck(x0), deck(x1), bottom(x0), bottom(x1)
        house.face([(x0, -W, b0), (x1, -W, b1), (x1, -W, t1), (x0, -W, t0)], stone, 0.7)  # (the front side)
        house.face([(x1, W, b1), (x0, W, b0), (x0, W, t0), (x1, W, t1)], stone, 0.7)      # (the back)
        house.face([(x0, -W, t0), (x1, -W, t1), (x1, W, t1), (x0, W, t0)], cobbles, 0.8)  # (the top)
        if b0 > 0 or b1 > 0:
            house.face([(x1, -W, b1), (x0, -W, b0), (x0, W, b0), (x1, W, b1)], stone, 0.7)  # (under the arch)
    for x in (-L, L):  # (the ends)
        pts = [(x, -W, 0), (x, W, 0), (x, W, deck(x)), (x, -W, deck(x))]
        house.face(pts if x > 0 else pts[::-1], stone, 0.7)
    # the arch's ring of wedge stones on both faces
    for y in (-W - 0.03, W + 0.03):
        for i in range(13):
            a0, a1 = math.pi * i / 13 + 0.01, math.pi * (i + 1) / 13 - 0.01
            verts = []
            for yy in (y - 0.04, y + 0.04):
                for a, r in ((a0, 1.0), (a1, 1.0), (a1, 1.24), (a0, 1.24)):
                    verts.append((math.cos(a) * r * SPAN, yy, math.sin(a) * r * ARCH_H))
            # (wedges follow the flattened arch: squash the ring's height)
            o = mesh_from("wedge", verts, [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], cap, [((0, 0), (1, 0), (1, 1), (0, 1))] * 6)
            bm = bmesh.new()
            bm.from_mesh(o.data)
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
            bm.to_mesh(o.data)
            bm.free()
    # the parapets: low walls on both sides following the hump, a cap on top
    P = 0.2
    for side in (-1, 1):
        y0, y1 = side * W, side * (W - P)
        for x0, x1 in zip(xs, xs[1:]):
            t0, t1 = deck(x0), deck(x1)
            h = 0.5
            outer = [(x0, y0, t0), (x1, y0, t1), (x1, y0, t1 + h), (x0, y0, t0 + h)]
            inner = [(x1, y1, t1), (x0, y1, t0), (x0, y1, t0 + h), (x1, y1, t1 + h)]
            house.face(outer if side < 0 else outer[::-1], stone, 0.7)
            house.face(inner if side < 0 else inner[::-1], stone, 0.7)
            cap_pts = [(x0, y0 + side * 0.03, t0 + h), (x1, y0 + side * 0.03, t1 + h), (x1, y1 - side * 0.03, t1 + h), (x0, y1 - side * 0.03, t0 + h)]
            house.face(cap_pts if side < 0 else [cap_pts[1], cap_pts[0], cap_pts[3], cap_pts[2]], cap, 0.6)
        for x in (-L, L):
            # (a square post at each end, with a ball on top)
            k.box((0.32, 0.32, deck(x) + 0.75), cap, at=(x - math.copysign(0.12, x), side * (W - 0.1), (deck(x) + 0.75) / 2), bevel=0.03, segments=1)
            k.sphere(0.12, cap, at=(x - math.copysign(0.12, x), side * (W - 0.1), deck(x) + 0.86), segments=10, rings=6)
    for _ in range(10):  # (moss in tufts along the bottom and the parapets)
        x = rng.uniform(-L + 0.3, L - 0.3)
        side = rng.choice((-1, 1))
        if rng.random() < 0.5:
            k.sphere(rng.uniform(0.08, 0.14), moss, at=(x, side * (W - 0.1), deck(x) + 0.5), segments=8, rings=4, squash=0.4)
        elif abs(x) > SPAN + 0.1:
            k.sphere(rng.uniform(0.1, 0.16), moss, at=(x, side * (W + 0.02), 0.05), segments=8, rings=4, squash=0.6)
    house.done()
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    k.finish("bridge_stone", opts, budget=6000, keep_origin=True)


which = os.environ.get("SUNRISE_ONLY", "")
for name, fn in (("windmill", windmill), ("gazebo", gazebo), ("market_stall", market_stall), ("market_stall_cove", lambda: market_stall(cove=True)), ("clock_tower", clock_tower), ("ruin_arch", ruin_arch), ("banner", banner), ("bridge_stone", bridge_stone)):
    if not which or name in which.split(","):
        fn()

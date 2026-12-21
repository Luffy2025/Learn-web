"""The Farm Fields (the Explore world, docs/design/EXPLORE_WORLD_PRD.md,
stage 5), like the picture: a red barn, a windmill, golden wheat, a vegetable
patch, a scarecrow, hay. A Model Script: see docs/BLENDER.md. Makes:

  farm_windmill        landmarks.py's windmill built 2.2 x bigger: 10 m
  farm_windmill_cove   Lantern Cove's: the same, its cap terracotta (Section 12)
  farm_windmill_sails  (docs/SIZES.md: a windmill is 8-14 m; Build's is 4.5 m and
                       stays as it is). Its sails turn round the hub, 2.2 x
                       landmarks.py's HUB (FARM_HUB in js/world/actors.js).
  barn                 a red barn, 14 x 10 m, its walls 5 m, a gambrel roof to
                       8.5 m (kit.barn; kit.block_barn's footprint): white trim,
                       big doors with white crossed braces, a hayloft door, a
                       little weathervane.
  scarecrow            a scarecrow, 1.9 m: a post, a straw hat, a blue shirt.
  hay_bale             a round hay bale, 1.5 m across.
  wheat_patch          6 x 6 m of golden wheat, about 1 m tall: painted cards
                       (one picture), cheap enough to cover the fields.
  veg_patch            6 x 6 m of vegetables in rows: cabbages and carrot tops.

Blender's -y is the front (the game's +z). Sizes in metres.

Build them:  tools\\blender\\make-model.ps1 farm
"""

import math
import os
import random
import sys

import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
sys.path.insert(0, HERE)
import sunrise_kit as k  # noqa: E402
import building_kit as b  # noqa: E402

opts = k.args()
S = 2.2  # (the farm's windmill: landmarks.py's, this much bigger)


def grow(s):
    """Make everything in the scene s times bigger, round the origin."""
    for o in bpy.data.objects:
        o.location = o.location * s
        o.scale = o.scale * s
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)


def farm_windmill(cove=False):
    # (landmarks.py's windmill, its two models saved as farm_… after being made S times bigger; cove: Lantern Cove's,
    # its body only, with the terracotta cap its Section 12 brief asks for (the sails are the same))
    os.environ["SUNRISE_ONLY"] = "(none)"  # (importing landmarks.py builds nothing by itself)
    import landmarks

    finish = k.finish

    def bigger(name, o, **kw):
        grow(S)
        k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
        finish("farm_" + name, o, **kw)

    k.finish = bigger
    try:
        if cove:
            landmarks.windmill(cap=(0.84, 0.45, 0.34), name="windmill_cove", sails=False)
        else:
            landmarks.windmill()
    finally:
        k.finish = finish


def barn():
    k.empty_scene()
    house = b.Builder(401, plaster=(0.72, 0.27, 0.22), tiles=(0.42, 0.36, 0.34), tag="barn", ridge="#4A3B36")
    red = house.plaster
    trim = house.white
    W, D, H = 7.0, 5.0, 5.0  # (half its width and depth; its walls' height)
    house.base(-W, W, -D, D, 0.4, out=0.08)
    house.walls(-W, W, -D, D, 0.4, H, mat=red, tile=1.6)
    # the gambrel roof: a steep lower slope, a gentle upper one, along x
    yk, zk, zr = 3.0, 7.2, 8.5  # (the knee: how far in, how high; the ridge)
    o = 0.35  # (the eaves' overhang)
    for side in (-1, 1):
        lo = [(-W - o, side * (D + o), H - 0.2), (W + o, side * (D + o), H - 0.2), (W + o, side * yk, zk), (-W - o, side * yk, zk)]
        hi = [(-W - o, side * yk, zk), (W + o, side * yk, zk), (W + o, 0, zr), (-W - o, 0, zr)]
        for quad in (lo, hi):
            house.face(quad if side < 0 else [quad[1], quad[0], quad[3], quad[2]], house.tiles, 0.8)
            under = [(p[0], p[1], p[2] - 0.12) for p in quad]
            house.face(under[::-1] if side < 0 else [under[2], under[3], under[0], under[1]][::-1][::-1], house.oak_dark, 1.0)
    for x in (-W, W):  # (the gable ends, up to the roof)
        pts = [(x, -D, H), (x, D, H), (x, yk, zk), (x, 0, zr), (x, -yk, zk)]
        house.face(pts if x > 0 else pts[::-1], red, 1.6)
    k.cylinder(0.1, 2 * W + 0.8, house.ridge, at=(0, 0, zr + 0.02), rot=(0, math.pi / 2, 0), sides=8)
    # white trim at the corners and along the eaves
    for x in (-W, W):
        for y in (-D, D):
            k.box((0.25, 0.25, H - 0.4), trim, at=(x, y, 0.4 + (H - 0.4) / 2))
    for y in (-D, D):
        k.box((2 * W + 0.2, 0.18, 0.25), trim, at=(0, y, H - 0.1))
    # the big doors at the front (-y): two leaves, white crossed braces, a white frame
    dw, dh = 4.0, 4.0
    k.box((dw + 0.5, 0.12, dh + 0.3), trim, at=(0, -D - 0.04, 0.4 + (dh + 0.3) / 2))
    for sx in (-1, 1):
        cx = sx * dw / 4
        k.box((dw / 2 - 0.08, 0.1, dh), red, at=(cx, -D - 0.1, 0.4 + dh / 2))
        for a in (1, -1):
            k.box((0.18, 0.06, math.hypot(dw / 2, dh) - 0.3), trim, at=(cx, -D - 0.17, 0.4 + dh / 2), rot=(0, a * math.atan2(dw / 2, dh), 0))
        k.box((dw / 2 - 0.08, 0.06, 0.18), trim, at=(cx, -D - 0.17, 0.4 + dh - 0.1))
        k.box((dw / 2 - 0.08, 0.06, 0.18), trim, at=(cx, -D - 0.17, 0.5))
    # the hayloft door above, and a beam with a pulley
    k.box((1.7, 0.12, 1.5), trim, at=(-0.0, -D - 0.04, 6.3) if False else (0, -D - 0.04, 5.9))
    k.box((1.4, 0.1, 1.2), red, at=(0, -D - 0.1, 5.9))
    k.box((0.16, 1.2, 0.16), house.oak_dark, at=(0, -D - 0.5, 7.3))
    # windows down the sides, with white frames
    for x in (-4.0, 4.0):
        for y in (-D, D):
            house.window(x, y, 2.4, (0, -1 if y < 0 else 1), w=1.0, h=0.9, shutters=False, box=False)
    # a little weathervane on the ridge: a gold rooster's arrow
    k.cylinder(0.03, 1.0, house.gold, at=(0, 0, zr + 0.5), sides=6)
    k.box((0.9, 0.04, 0.06), house.gold, at=(0, 0, zr + 0.85))
    k.box((0.25, 0.03, 0.25), house.gold, at=(0.4, 0, zr + 0.85), rot=(0, math.pi / 4, 0))
    house.done()
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    k.finish("barn", opts, budget=8000, keep_origin=True)


def scarecrow():
    k.empty_scene()
    wood = k.material("oak", "oak", "wood")
    straw = k.material("straw", "#E8C66A", "cloth")
    shirt = k.material("scarecrow_shirt", "#6C9BD2", "cloth")
    sack = k.material("sack", "#D9C29A", "cloth")
    hat = k.material("straw_hat", "#C9A24E", "cloth")
    k.cylinder(0.05, 1.9, wood, at=(0, 0, 0.95), sides=8)
    k.cylinder(0.04, 1.5, wood, at=(0, 0, 1.35), rot=(0, math.pi / 2, 0), sides=8)
    k.box((0.55, 0.3, 0.6), shirt, at=(0, 0, 1.15), bevel=0.06)
    for sx in (-1, 1):
        k.box((0.5, 0.18, 0.18), shirt, at=(sx * 0.48, 0, 1.35), bevel=0.04)
        k.cylinder(0.09, 0.18, straw, at=(sx * 0.8, 0, 1.35), rot=(0, math.pi / 2, 0), sides=8, radius_top=0.14)
    k.sphere(0.2, sack, at=(0, 0, 1.62), segments=12, rings=8)
    k.cylinder(0.36, 0.04, hat, at=(0, 0, 1.76), sides=16)
    k.cylinder(0.18, 0.2, hat, at=(0, 0, 1.86), sides=16, radius_top=0.12)
    k.cylinder(0.1, 0.25, straw, at=(0, 0, 0.75), sides=8, radius_top=0.2)
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    k.finish("scarecrow", opts, budget=1500, keep_origin=True)


def hay_bale():
    k.empty_scene()
    hay = k.material("hay", "#E2BC5E", "cloth", rough=0.95)
    end = k.material("hay_end", "#D4A94C", "cloth", rough=0.95)
    k.cylinder(0.75, 1.2, hay, at=(0, 0, 0.75), rot=(math.pi / 2, 0, 0), sides=16, bevel=0.08, segments=2)
    for y in (-0.61, 0.61):
        k.torus(0.45, 0.03, end, at=(0, y, 0.75), rot=(math.pi / 2, 0, 0), sides=16, ring_sides=4)
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    k.finish("hay_bale", opts, budget=800, keep_origin=True)


def wheat_picture():
    """Wheat stalks with golden heads, painted on a card (see-through between)."""
    c = k.Canvas(256)
    rng = random.Random(5)
    for i in range(110):
        x = rng.uniform(4, 252)
        top = rng.uniform(26, 60)
        lean = rng.uniform(-10, 10)
        col = (0.86 + rng.uniform(-0.05, 0.04), 0.70 + rng.uniform(-0.06, 0.05), 0.30 + rng.uniform(-0.05, 0.05))
        c.stroke(x, 256, x + lean, top + 24, 2.6, 1.6, (col[0] * 0.9, col[1] * 0.9, col[2] * 0.8))
        c.oval(x + lean, top + 12, 6.5, 18, col, angle=lean * 0.02)
        for j in range(3):  # (a few whiskers)
            c.stroke(x + lean, top + 4 + j * 6, x + lean + rng.uniform(-6, 6), top - 8 + j * 6, 0.8, 0.5, col)
    return c.image("wheat_picture")


def wheat_patch():
    k.empty_scene()
    import bmesh

    picture = k.picture_material("wheat", wheat_picture(), cutout=True, rough=0.9, two_sided=True)
    size, tall, rows = 6.0, 1.05, 10
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    for along in ("x", "y"):
        for i in range(rows):
            t = -size / 2 + size * (i + 0.5) / rows
            ends = ((-size / 2, t), (size / 2, t)) if along == "x" else ((t, -size / 2), (t, size / 2))
            (x0, y0), (x1, y1) = ends
            vs = [bm.verts.new(p) for p in ((x0, y0, 0), (x1, y1, 0), (x1, y1, tall), (x0, y0, tall))]
            f = bm.faces.new(vs)
            # (the picture's first row is its top: the ears up)
            for loop, (u, v) in zip(f.loops, ((0, 1), (size / 2, 1), (size / 2, 0), (0, 0))):
                loop[uv].uv = (u, v)
    me = bpy.data.meshes.new("wheat")
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new("wheat", me)
    bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(picture)
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    k.finish("wheat_patch", opts, budget=200, keep_origin=True)


def veg_patch():
    k.empty_scene()
    rng = random.Random(9)
    cabbage = k.material("cabbage", "#7FB46A", "leaves", rough=0.8)
    carrot = k.material("carrot_tops", "#5F9E4A", "leaves", rough=0.8)
    soil = k.material("veg_soil", "#7A5A40", "stone", rough=1.0)
    for r in range(5):
        y = -2.4 + r * 1.2
        k.box((5.8, 0.6, 0.12), soil, at=(0, y, 0.06))
        for i in range(8):
            x = -2.6 + i * 0.74 + rng.uniform(-0.08, 0.08)
            if r % 2 == 0:
                k.sphere(0.22, cabbage, at=(x, y, 0.28), segments=6, rings=4, squash=0.8)
            else:
                k.cylinder(0.12, 0.3, carrot, at=(x, y, 0.27), sides=4, radius_top=0.2)
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    k.finish("veg_patch", opts, budget=3000, keep_origin=True)


if os.environ.get("SUNRISE_FARM_ONLY", "") == "windmill_cove":
    farm_windmill(cove=True)  # (only Lantern Cove's windmill: the others unchanged)
else:
    farm_windmill()
    farm_windmill(cove=True)
    barn()
    scarecrow()
    hay_bale()
    wheat_patch()
    veg_patch()
